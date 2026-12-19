-- =====================================================================================
-- Plantão na UPA · plataforma: perfis, partidas (ranking), assinaturas e salas (fase 3)
-- Rodar uma vez no Supabase: SQL Editor → New query → colar tudo → Run. Depois, a 0002 (pagamentos).
-- Plano completo em docs/PLATAFORMA.md.
--
-- Segurança: todas as tabelas com RLS. O navegador usa só a chave pública (anon) e só
-- consegue o que as políticas e as funções abaixo permitem. A chave service_role (que
-- ignora a RLS) fica apenas nas Edge Functions, nunca no site.
-- =====================================================================================

-- ------------------------------------------------------------------------- perfis
create table if not exists public.perfis (
  id                uuid primary key references auth.users (id) on delete cascade,
  apelido           text not null check (apelido ~ '^[A-Za-z0-9_.]{3,20}$'),
  nome              text check (char_length(nome) <= 80),
  faculdade         text check (char_length(faculdade) <= 60),
  semestre          smallint check (semestre between 1 and 12),
  aceitou_termos_em timestamptz,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
-- apelido único sem diferenciar maiúsculas
create unique index if not exists perfis_apelido_unico on public.perfis (lower(apelido));

-- ------------------------------------------------------------------------- partidas
create table if not exists public.partidas (
  id              uuid primary key default gen_random_uuid(),
  usuario         uuid not null references auth.users (id) on delete cascade,
  dur             smallint not null check (dur in (360, 720)),
  ritmo           text not null default '1' check (ritmo in ('0.5', '0.75', '1', '1.5', '2', 'auto')),
  versao_jogo     text not null default '' check (char_length(versao_jogo) <= 20),
  iniciada_em     timestamptz not null default now(),
  finalizada_em   timestamptz,
  pontos          integer,
  atendimentos    integer,
  media           integer,
  obitos          integer,
  evasoes         integer,
  rce             integer,
  valida          boolean not null default false,
  motivo_invalida text
);
create index if not exists partidas_ranking on public.partidas (dur, pontos desc) where valida;
create index if not exists partidas_usuario on public.partidas (usuario, iniciada_em desc);

-- ------------------------------------------------------------------------- assinaturas
-- Escrita só pelo webhook do pagamento (service_role). Se a conta for apagada, o registro
-- da compra fica sem dono (obrigação fiscal), sem dado pessoal.
create table if not exists public.assinaturas (
  id            uuid primary key default gen_random_uuid(),
  usuario       uuid references auth.users (id) on delete set null,
  plano         text not null check (plano in ('mensal', 'anual', 'vitalicio')),
  status        text not null check (status in ('pendente', 'ativa', 'cancelada', 'expirada', 'estornada')),
  provedor      text not null,
  ref_externa   text not null,
  inicio        timestamptz not null default now(),
  fim           timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (provedor, ref_externa)
);
create index if not exists assinaturas_usuario on public.assinaturas (usuario);

-- ------------------------------------------------------------------------- salas (fase 3)
-- Reservadas para o multijogador; criar e entrar será por função, na fase 3.
create table if not exists public.salas (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null unique check (codigo ~ '^[A-Z0-9]{6}$'),
  anfitriao   uuid not null references auth.users (id) on delete cascade,
  dur         smallint not null check (dur in (360, 720)),
  ritmo       text not null default '1',
  estado      text not null default 'aberta' check (estado in ('aberta', 'jogando', 'encerrada')),
  max_membros smallint not null default 4 check (max_membros between 2 and 4),
  criada_em   timestamptz not null default now()
);
create table if not exists public.sala_membros (
  sala     uuid not null references public.salas (id) on delete cascade,
  usuario  uuid not null references auth.users (id) on delete cascade,
  entrou_em timestamptz not null default now(),
  primary key (sala, usuario)
);

-- ------------------------------------------------------------------------- privilégios
-- O Supabase dá tudo a anon e authenticated por padrão; aqui fica só o necessário.
revoke all on public.perfis, public.partidas, public.assinaturas, public.salas, public.sala_membros from anon;
revoke all on public.perfis, public.partidas, public.assinaturas, public.salas, public.sala_membros from authenticated;
grant select on public.perfis, public.partidas, public.assinaturas, public.salas, public.sala_membros to authenticated;
-- no perfil, a pessoa só edita estes campos (o resto é do sistema)
grant update (apelido, nome, faculdade, semestre) on public.perfis to authenticated;

-- ------------------------------------------------------------------------- RLS
alter table public.perfis       enable row level security;
alter table public.partidas     enable row level security;
alter table public.assinaturas  enable row level security;
alter table public.salas        enable row level security;
alter table public.sala_membros enable row level security;

drop policy if exists "perfil: ler o próprio" on public.perfis;
create policy "perfil: ler o próprio" on public.perfis
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "perfil: editar o próprio" on public.perfis;
create policy "perfil: editar o próprio" on public.perfis
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "partidas: ler as próprias" on public.partidas;
create policy "partidas: ler as próprias" on public.partidas
  for select to authenticated using (usuario = (select auth.uid()));

drop policy if exists "assinaturas: ler as próprias" on public.assinaturas;
create policy "assinaturas: ler as próprias" on public.assinaturas
  for select to authenticated using (usuario = (select auth.uid()));

-- membro de sala (função para não cair em recursão de RLS)
create or replace function public.eh_membro(p_sala uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sala_membros m where m.sala = p_sala and m.usuario = (select auth.uid()))
      or exists (select 1 from public.salas s where s.id = p_sala and s.anfitriao = (select auth.uid()));
$$;
drop policy if exists "salas: membros leem" on public.salas;
create policy "salas: membros leem" on public.salas
  for select to authenticated using (public.eh_membro(id));
drop policy if exists "sala_membros: membros leem" on public.sala_membros;
create policy "sala_membros: membros leem" on public.sala_membros
  for select to authenticated using (public.eh_membro(sala));

-- ------------------------------------------------------------------------- gatilhos
-- Perfil criado sozinho no cadastro (e-mail ou Google). O apelido vem do formulário de
-- cadastro; sem ele (Google), nasce "plantonista_1234". Nunca usa e-mail nem nome no apelido.
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  base text := left(regexp_replace(coalesce(new.raw_user_meta_data ->> 'apelido', ''), '[^A-Za-z0-9_.]', '', 'g'), 20);
  tentativa text;
  n int := 0;
begin
  if char_length(base) < 3 then base := 'plantonista'; end if;
  tentativa := base;
  if base = 'plantonista' then tentativa := base || '_' || (1000 + floor(random() * 9000))::int; end if;
  while exists (select 1 from public.perfis p where lower(p.apelido) = lower(tentativa)) loop
    n := n + 1;
    if n > 25 then tentativa := 'p_' || substr(replace(new.id::text, '-', ''), 1, 12); exit; end if;
    tentativa := left(base, 15) || '_' || (1000 + floor(random() * 9000))::int;
  end loop;
  insert into public.perfis (id, apelido, aceitou_termos_em)
  values (new.id, tentativa,
          case when (new.raw_user_meta_data ->> 'aceitou_termos') = 'true' then now() end);
  return new;
end;
$$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

create or replace function public.marca_atualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;
drop trigger if exists perfis_atualizado on public.perfis;
create trigger perfis_atualizado before update on public.perfis
  for each row execute function public.marca_atualizado();
drop trigger if exists assinaturas_atualizado on public.assinaturas;
create trigger assinaturas_atualizado before update on public.assinaturas
  for each row execute function public.marca_atualizado();

-- ------------------------------------------------------------------------- funções (RPC)
-- Começa uma partida com o relógio do servidor. Até 40 largadas por dia por pessoa.
create or replace function public.iniciar_partida(p_dur int, p_ritmo text default '1', p_versao text default '')
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid());
  novo uuid;
begin
  if eu is null then raise exception 'É preciso entrar na conta.' using errcode = '28000'; end if;
  if p_dur not in (360, 720) then raise exception 'Duração inválida.' using errcode = '22023'; end if;
  if coalesce(p_ritmo, '1') not in ('0.5', '0.75', '1', '1.5', '2', 'auto') then
    raise exception 'Ritmo inválido.' using errcode = '22023';
  end if;
  if (select count(*) from public.partidas p where p.usuario = eu and p.iniciada_em > now() - interval '1 day') >= 40 then
    raise exception 'Limite de plantões por dia atingido.' using errcode = '54000';
  end if;
  insert into public.partidas (usuario, dur, ritmo, versao_jogo)
  values (eu, p_dur, coalesce(p_ritmo, '1'), left(coalesce(p_versao, ''), 20))
  returning id into novo;
  return novo;
end;
$$;

-- Melhor partida válida de cada pessoa que aceitou os termos, já com a posição (uso interno das funções abaixo).
create or replace function public._melhores(p_dur int, p_periodo text)
returns table (posicao bigint, usuario uuid, pontos int, atendimentos int, media int, ritmo text, data timestamptz)
language sql stable security definer set search_path = '' as $$
  with m as (
    select distinct on (p.usuario) p.usuario, p.pontos, p.atendimentos, p.media, p.ritmo, p.finalizada_em
      from public.partidas p
      join public.perfis pf on pf.id = p.usuario and pf.aceitou_termos_em is not null
     where p.valida and p.dur = p_dur
       and (p_periodo is distinct from 'mes'
            or p.finalizada_em >= (date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'))
     order by p.usuario, p.pontos desc, p.media desc, p.finalizada_em asc
  )
  select row_number() over (order by m.pontos desc, m.media desc, m.finalizada_em asc),
         m.usuario, m.pontos, m.atendimentos, m.media, m.ritmo, m.finalizada_em
    from m;
$$;

-- Fecha a partida uma vez só, confere os números e devolve a posição no ranking geral.
create or replace function public.finalizar_partida(
  p_id uuid, p_pontos int, p_atendimentos int, p_media int, p_obitos int, p_evasoes int, p_rce int)
returns table (valida boolean, motivo text, posicao bigint, melhor int, total bigint)
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := (select auth.uid());
  pt public.partidas;
  seg double precision;
  max_at int;
  ok boolean := true;
  mot text := null;
  v_pos bigint;
  v_melhor int;
  v_total bigint;
begin
  if eu is null then raise exception 'É preciso entrar na conta.' using errcode = '28000'; end if;
  select * into pt from public.partidas p where p.id = p_id and p.usuario = eu for update;
  if not found then raise exception 'Partida não encontrada.' using errcode = 'P0002'; end if;
  if pt.finalizada_em is not null then raise exception 'Partida já finalizada.' using errcode = '55000'; end if;

  seg := extract(epoch from (now() - pt.iniciada_em));
  max_at := case when pt.dur = 720 then 60 else 30 end;
  if p_pontos is null or p_atendimentos is null or p_media is null
     or p_obitos is null or p_evasoes is null or p_rce is null then
    ok := false; mot := 'dados incompletos';
  elsif seg < pt.dur / 2.0 * 0.9 then
    ok := false; mot := 'plantão rápido demais';
  elsif seg > 3 * 86400 then
    ok := false; mot := 'plantão aberto por mais de 3 dias';
  elsif p_atendimentos < 0 or p_atendimentos > max_at then
    ok := false; mot := 'número de atendimentos fora do possível';
  elsif p_obitos < 0 or p_evasoes < 0 or p_rce < 0 or p_obitos > 30 or p_evasoes > 60 or p_rce > 20 then
    ok := false; mot := 'contagens fora do possível';
  elsif p_media < -60 or p_media > 110 then
    ok := false; mot := 'nota média fora do possível';
  elsif p_pontos > 110 * p_atendimentos + 30 * p_rce then
    ok := false; mot := 'pontuação acima do máximo possível';
  elsif p_pontos < -100 * (p_atendimentos + p_obitos + p_evasoes + 1) then
    ok := false; mot := 'pontuação abaixo do mínimo possível';
  end if;

  update public.partidas p
     set finalizada_em = now(), pontos = p_pontos, atendimentos = p_atendimentos, media = p_media,
         obitos = p_obitos, evasoes = p_evasoes, rce = p_rce, valida = ok, motivo_invalida = mot
   where p.id = p_id;

  select r.posicao, r.pontos into v_pos, v_melhor from public._melhores(pt.dur, 'geral') r where r.usuario = eu;
  select count(*) into v_total from public._melhores(pt.dur, 'geral');
  return query select ok, mot, v_pos, v_melhor, v_total;
end;
$$;

-- Ranking público: só apelido, faculdade, semestre e números. Nunca e-mail nem nome.
create or replace function public.ranking(p_dur int, p_periodo text default 'geral', p_limite int default 100)
returns table (posicao bigint, apelido text, faculdade text, semestre smallint,
               pontos int, atendimentos int, media int, ritmo text, data timestamptz, eu boolean)
language sql stable security definer set search_path = '' as $$
  select r.posicao, pf.apelido, pf.faculdade, pf.semestre, r.pontos, r.atendimentos, r.media, r.ritmo, r.data,
         r.usuario = (select auth.uid())
    from public._melhores(p_dur, p_periodo) r
    join public.perfis pf on pf.id = r.usuario
   order by r.posicao
   limit greatest(1, least(coalesce(p_limite, 100), 200));
$$;

create or replace function public.minha_posicao(p_dur int, p_periodo text default 'geral')
returns table (posicao bigint, pontos int, total bigint)
language sql stable security definer set search_path = '' as $$
  select r.posicao, r.pontos, (select count(*) from public._melhores(p_dur, p_periodo))
    from public._melhores(p_dur, p_periodo) r
   where r.usuario = (select auth.uid());
$$;

-- Assinatura que dá acesso agora: ativa dentro do prazo (o vitalício não tem prazo) ou cancelada
-- que ainda está no período já pago. Estornada, expirada ou pendente não dá acesso.
create or replace function public._assinatura_vale(p_status text, p_fim timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((p_status = 'ativa' and (p_fim is null or p_fim > now()))
               or (p_status = 'cancelada' and p_fim > now()), false);
$$;

create or replace function public.meu_plano()
returns table (plano text, status text, fim timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.plano, a.status, a.fim
    from public.assinaturas a
   where a.usuario = (select auth.uid()) and public._assinatura_vale(a.status, a.fim)
   order by (a.plano = 'vitalicio') desc, (a.status = 'ativa') desc, a.fim desc nulls first
   limit 1;
$$;

create or replace function public.apelido_livre(p_apelido text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_apelido, '') ~ '^[A-Za-z0-9_.]{3,20}$'
     and not exists (select 1 from public.perfis p
                      where lower(p.apelido) = lower(p_apelido) and p.id is distinct from (select auth.uid()));
$$;

create or replace function public.aceitar_termos() returns void
language sql security definer set search_path = '' as $$
  update public.perfis set aceitou_termos_em = now() where id = (select auth.uid());
$$;

-- Direito de exclusão (LGPD): apaga a conta; perfil e partidas vão junto (on delete cascade).
create or replace function public.apagar_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid());
begin
  if eu is null then raise exception 'É preciso entrar na conta.' using errcode = '28000'; end if;
  delete from auth.users where id = eu;
end;
$$;

-- Quem pode chamar o quê
revoke execute on function public.eh_membro(uuid), public.novo_usuario(), public.marca_atualizado(),
  public.iniciar_partida(int, text, text), public._melhores(int, text),
  public.finalizar_partida(uuid, int, int, int, int, int, int), public.ranking(int, text, int),
  public.minha_posicao(int, text), public._assinatura_vale(text, timestamptz), public.meu_plano(),
  public.apelido_livre(text), public.aceitar_termos(), public.apagar_minha_conta()
  from public, anon, authenticated;
grant execute on function public.ranking(int, text, int), public.apelido_livre(text) to anon, authenticated;
grant execute on function public.eh_membro(uuid), public.iniciar_partida(int, text, text),
  public.finalizar_partida(uuid, int, int, int, int, int, int), public.minha_posicao(int, text),
  public.meu_plano(), public.aceitar_termos(), public.apagar_minha_conta()
  to authenticated;
