-- =====================================================================================
-- Plantão na UPA · notas de 0 a 100
-- Rodar DEPOIS da 0001 e da 0002, do mesmo jeito: SQL Editor → New query → colar tudo → Run.
-- Pode rodar de novo sem estragar nada.
--
-- Desde esta versão cada atendimento tem nota de 0 a 100 (óbito e evasão valem 0) e a reanimação
-- soma até 30 pontos ao plantão (até 15 sem retorno da circulação, e aí o paciente vira óbito).
-- A conferência do ranking passa a contar essa reanimação sem retorno no máximo possível:
-- antes, um plantão curto com um caso perfeito e uma parada sem retorno podia ser recusado.
-- Continua aceitando os plantões da escala antiga (−60 a 110), de quem estiver com o jogo aberto.
-- =====================================================================================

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
  elsif p_pontos > 110 * p_atendimentos + 30 * p_rce + 15 * p_obitos then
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

comment on function public.finalizar_partida(uuid, int, int, int, int, int, int) is
  'notas de 0 a 100 (migração 0003): confere e fecha a partida, uma vez só';

revoke execute on function public.finalizar_partida(uuid, int, int, int, int, int, int) from public, anon, authenticated;
grant execute on function public.finalizar_partida(uuid, int, int, int, int, int, int) to authenticated;
