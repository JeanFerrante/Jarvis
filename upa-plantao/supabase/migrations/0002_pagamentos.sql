-- =====================================================================================
-- Plantão na UPA · pagamentos (Hotmart ou Kiwify) e a trava de plano
-- Rodar DEPOIS da 0001, do mesmo jeito: SQL Editor → New query → colar tudo → Run.
-- Pode rodar de novo sem estragar nada. Plano completo em docs/PLATAFORMA.md, seção 9.
--
-- Quem escreve as compras é só a função pagamento-webhook, com a chave de serviço, depois de
-- conferir que o aviso veio mesmo da Hotmart ou da Kiwify. O navegador só lê o próprio plano.
-- =====================================================================================

-- ------------------------------------------------------------------------- assinaturas: colunas novas
-- email_compra: e-mail usado no pagamento, guardado só enquanto a compra não está ligada a uma
-- conta (por exemplo, quem pagou antes de criar a conta). Ao ligar, é apagado.
alter table public.assinaturas add column if not exists email_compra text check (char_length(email_compra) <= 254);
-- último aviso aplicado: avisos atrasados (mais antigos que este) não desfazem os mais novos
alter table public.assinaturas add column if not exists ultimo_evento text check (char_length(ultimo_evento) <= 60);
alter table public.assinaturas add column if not exists ultimo_evento_em timestamptz;
create index if not exists assinaturas_sem_dono on public.assinaturas (lower(email_compra)) where usuario is null;

-- ------------------------------------------------------------------------- avisos recebidos
-- Um registro por aviso, SEM dado pessoal (nada de e-mail, nome, CPF ou telefone). Serve para
-- não aplicar o mesmo aviso duas vezes (as plataformas reenviam) e para conferir o que houve.
create table if not exists public.eventos_pagamento (
  id          bigint generated always as identity primary key,
  provedor    text not null check (provedor ~ '^[a-z]{2,20}$'),
  evento_id   text not null check (char_length(evento_id) <= 200),
  tipo        text not null check (char_length(tipo) <= 60),
  acao        text not null,
  ref_externa text check (char_length(ref_externa) <= 200),
  resultado   text not null,
  recebido_em timestamptz not null default now(),
  unique (provedor, evento_id)
);

-- ------------------------------------------------------------------------- ajustes (interruptores)
-- Uma linha só. Para começar a cobrar: Table Editor → ajustes → exigir_plano = true.
-- demo_meio_plantao: com a cobrança ligada, o meio plantão continua grátis como demonstração.
create table if not exists public.ajustes (
  id                boolean primary key default true check (id),
  exigir_plano      boolean not null default false,
  demo_meio_plantao boolean not null default true,
  atualizado_em     timestamptz not null default now()
);
insert into public.ajustes (id) values (true) on conflict (id) do nothing;
drop trigger if exists ajustes_atualizado on public.ajustes;
create trigger ajustes_atualizado before update on public.ajustes
  for each row execute function public.marca_atualizado();

-- ------------------------------------------------------------------------- privilégios e RLS
-- Ninguém do navegador lê nem escreve estas tabelas; só as funções abaixo.
revoke all on public.eventos_pagamento, public.ajustes from anon, authenticated;
alter table public.eventos_pagamento enable row level security;
alter table public.ajustes           enable row level security;

-- ------------------------------------------------------------------------- funções
create or replace function public._tem_plano(p_usuario uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assinaturas a
                  where a.usuario = p_usuario and public._assinatura_vale(a.status, a.fim));
$$;

-- O jogo pergunta as regras antes de começar (só quando a plataforma está configurada).
create or replace function public.regras_do_jogo()
returns table (exigir_plano boolean, demo_meio_plantao boolean, tenho_plano boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(aj.exigir_plano, false), coalesce(aj.demo_meio_plantao, true),
         coalesce((select auth.uid()) is not null and public._tem_plano((select auth.uid())), false)
    from (select 1) um
    left join public.ajustes aj on aj.id;
$$;

-- Trava no servidor: com a cobrança ligada, só entra no ranking quem tem plano (ou o meio
-- plantão de demonstração). Não depende do navegador, que pode ser alterado.
create or replace function public.confere_plano() returns trigger
language plpgsql security definer set search_path = '' as $$
declare aj public.ajustes;
begin
  select * into aj from public.ajustes where id;
  if found and aj.exigir_plano and not public._tem_plano(new.usuario)
     and not (aj.demo_meio_plantao and new.dur = 360) then
    raise exception 'É preciso um plano ativo para este plantão.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists partidas_confere_plano on public.partidas;
create trigger partidas_confere_plano before insert on public.partidas
  for each row execute function public.confere_plano();

-- Quem pagou antes de ter conta: quando a conta com o mesmo e-mail é confirmada, a compra é dela.
create or replace function public.liga_compras() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is not null and new.email_confirmed_at is not null then
    update public.assinaturas s set usuario = new.id, email_compra = null
     where s.usuario is null and lower(s.email_compra) = lower(new.email);
  end if;
  return new;
end;
$$;
drop trigger if exists ao_confirmar_email on auth.users;
create trigger ao_confirmar_email after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.liga_compras();

-- Aplica um aviso de pagamento já conferido pela função pagamento-webhook.
--   p_acao: ativar (pagamento aprovado ou renovado), confirmar (fim da garantia: só cria se faltar),
--           pendente (boleto ou Pix gerado), falhou (recusado ou vencido), cancelar (assinatura
--           cancelada: o acesso vai até o fim do período pago), estornar (reembolso ou chargeback:
--           o acesso acaba na hora), atualizar (troca de plano ou de data), ignorar.
--   p_fim:  data da próxima cobrança (ou do fim do período pago), quando o aviso traz.
--   p_conta: id da conta que veio no link do checkout; p_email: e-mail do pagamento.
-- Devolve o que foi feito, para o registro da função.
create or replace function public.registrar_pagamento(
  p_provedor text, p_evento_id text, p_tipo text, p_acao text, p_ref_externa text,
  p_plano text default null, p_email text default null, p_conta text default null,
  p_quando timestamptz default null, p_fim timestamptz default null)
returns table (resultado text, assinatura uuid, conta uuid)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_quando timestamptz := coalesce(p_quando, now());
  v_email  text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_plano  text;
  v_fim    timestamptz;
  v_dono   uuid;
  v_ev     bigint;
  v_res    text;
  a        public.assinaturas;
  folga    constant interval := interval '3 days';  -- tolerância para a renovação chegar
begin
  if coalesce(p_provedor, '') !~ '^[a-z]{2,20}$' then raise exception 'provedor inválido' using errcode = '22023'; end if;
  if coalesce(p_evento_id, '') = '' then raise exception 'aviso sem identificação' using errcode = '22023'; end if;
  if coalesce(p_acao, '') not in ('ativar', 'confirmar', 'pendente', 'falhou', 'cancelar', 'estornar', 'atualizar', 'ignorar') then
    raise exception 'ação inválida: %', p_acao using errcode = '22023';
  end if;
  if p_plano is not null and p_plano not in ('mensal', 'anual', 'vitalicio') then
    raise exception 'plano inválido: %', p_plano using errcode = '22023';
  end if;

  -- aviso repetido: a plataforma reenviou o mesmo aviso. Nada muda.
  insert into public.eventos_pagamento (provedor, evento_id, tipo, acao, ref_externa, resultado)
  values (p_provedor, left(p_evento_id, 200), left(coalesce(p_tipo, ''), 60), p_acao, left(p_ref_externa, 200), 'processando')
  on conflict (provedor, evento_id) do nothing
  returning id into v_ev;
  if v_ev is null then
    return query select 'repetido'::text, null::uuid, null::uuid;
    return;
  end if;

  if p_acao = 'ignorar' or coalesce(p_ref_externa, '') = '' then
    update public.eventos_pagamento e set resultado = 'ignorado' where e.id = v_ev;
    return query select 'ignorado'::text, null::uuid, null::uuid;
    return;
  end if;

  -- de quem é: primeiro a conta que veio no link do checkout; senão, a conta com o mesmo
  -- e-mail, se o e-mail já foi confirmado (assim ninguém "pega" a compra de outra pessoa)
  if coalesce(p_conta, '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select u.id into v_dono from auth.users u where u.id = p_conta::uuid;
  end if;
  if v_dono is null and v_email is not null then
    select u.id into v_dono from auth.users u
     where lower(u.email) = v_email and u.email_confirmed_at is not null
     limit 1;
  end if;

  select * into a from public.assinaturas s
   where s.provedor = p_provedor and s.ref_externa = p_ref_externa
   for update;

  if not found then
    if p_acao in ('ativar', 'confirmar', 'pendente') then
      v_plano := coalesce(p_plano, 'mensal');
      v_fim := case
        when v_plano = 'vitalicio' then null
        when p_fim is not null then p_fim + folga
        when v_plano = 'anual' then v_quando + interval '1 year' + folga
        else v_quando + interval '1 month' + folga end;
      insert into public.assinaturas (usuario, plano, status, provedor, ref_externa, inicio, fim,
                                      email_compra, ultimo_evento, ultimo_evento_em)
      values (v_dono, v_plano, case when p_acao = 'pendente' then 'pendente' else 'ativa' end,
              p_provedor, p_ref_externa, v_quando, v_fim,
              case when v_dono is null then v_email end, left(p_tipo, 60), v_quando)
      returning * into a;
      v_res := case when p_acao = 'pendente' then 'pendente' else 'ativada' end;
    else
      -- cancelamento ou estorno de uma compra que nunca chegou aqui: só fica no registro
      v_res := 'sem_assinatura';
    end if;
  elsif p_acao = 'confirmar' then
    v_res := 'sem_mudanca';
  elsif a.ultimo_evento_em is not null and v_quando < a.ultimo_evento_em then
    v_res := 'antigo';
  else
    case p_acao
      when 'ativar' then
        a.plano := coalesce(p_plano, a.plano);
        -- renovação: o prazo só cresce; reativação depois de estorno ou cancelamento: prazo novo
        a.fim := case
          when a.plano = 'vitalicio' then null
          else greatest(case when a.status = 'ativa' then coalesce(a.fim, '-infinity') else '-infinity' end,
                        coalesce(p_fim, v_quando + case when a.plano = 'anual' then interval '1 year' else interval '1 month' end) + folga) end;
        a.status := 'ativa';
        v_res := 'ativada';
      when 'pendente' then
        if a.status in ('pendente', 'expirada') then a.status := 'pendente'; v_res := 'pendente'; else v_res := 'sem_mudanca'; end if;
      when 'falhou' then
        if a.status = 'pendente' then a.status := 'expirada'; v_res := 'expirada'; else v_res := 'sem_mudanca'; end if;
      when 'cancelar' then
        if a.status = 'ativa' then
          a.status := 'cancelada';
          a.fim := case when a.plano = 'vitalicio' then a.fim else coalesce(p_fim, a.fim) end;
          v_res := 'cancelada';
        elsif a.status = 'pendente' then a.status := 'expirada'; v_res := 'expirada';
        else v_res := 'sem_mudanca'; end if;
      when 'estornar' then
        a.status := 'estornada';
        a.fim := least(coalesce(a.fim, now()), now());
        v_res := 'estornada';
      when 'atualizar' then
        a.plano := coalesce(p_plano, a.plano);
        if p_fim is not null and a.status = 'ativa' and a.plano <> 'vitalicio' then
          a.fim := greatest(coalesce(a.fim, '-infinity'), p_fim + folga);
        end if;
        if a.plano = 'vitalicio' and a.status = 'ativa' then a.fim := null; end if;
        v_res := 'atualizada';
    end case;
    a.ultimo_evento := left(p_tipo, 60);
    a.ultimo_evento_em := v_quando;
  end if;

  if a.id is not null and v_res not in ('antigo') then
    -- liga a compra à conta (e esquece o e-mail); sem conta ainda, guarda o e-mail para ligar depois
    if a.usuario is null and v_dono is not null then
      a.usuario := v_dono; a.email_compra := null;
    elsif a.usuario is null and v_email is not null then
      a.email_compra := v_email;
    end if;
    update public.assinaturas s
       set plano = a.plano, status = a.status, fim = a.fim, usuario = a.usuario, email_compra = a.email_compra,
           ultimo_evento = a.ultimo_evento, ultimo_evento_em = a.ultimo_evento_em
     where s.id = a.id;
  end if;

  update public.eventos_pagamento e set resultado = v_res where e.id = v_ev;
  return query select v_res, a.id, a.usuario;
end;
$$;

-- ------------------------------------------------------------------------- quem pode chamar o quê
revoke execute on function public._tem_plano(uuid), public.regras_do_jogo(), public.confere_plano(),
  public.liga_compras(),
  public.registrar_pagamento(text, text, text, text, text, text, text, text, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.regras_do_jogo() to anon, authenticated;
grant execute on function public.registrar_pagamento(text, text, text, text, text, text, text, text, timestamptz, timestamptz)
  to service_role;
