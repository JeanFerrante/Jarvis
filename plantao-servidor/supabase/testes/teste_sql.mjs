// Testes do banco da plataforma: roda as migrações 0001 a 0003 num Postgres local (PGlite), com auth.users e
// auth.uid() simulados como no Supabase, e confere RLS, funções, anti-trapaça, ranking e apagar conta.
// Como rodar (nesta pasta):  npm i --no-save @electric-sql/pglite  &&  node teste_sql.mjs
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const MIGS = ['0001_plataforma.sql', '0002_pagamentos.sql', '0003_notas_0_a_100.sql'].map(f => new URL('../migrations/' + f, import.meta.url));
let falhou = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) falhou++; };
const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`);
const sql = MIGS.map(m => fs.readFileSync(m, 'utf8'));
for (const q of sql) await db.exec(q);
ok(true, 'migrações 0001 a 0003 rodam sem erro');
for (const q of sql) await db.exec(q);
ok(true, 'migrações rodam de novo sem erro (idempotentes)');

const su = async (q, p) => { await db.exec('reset role; select set_config(\'request.jwt.claim.sub\', \'\', false);'); return (await db.query(q, p)).rows; };
const como = async (uid, q, p) => {
  await db.exec('reset role;');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid || '']);
  await db.exec(uid ? 'set role authenticated;' : 'set role anon;');
  try { return (await db.query(q, p)).rows; } finally { await db.exec('reset role;'); }
};
const erro = async (f) => { try { await f(); return null; } catch (e) { return e.message; } };

// cadastro
const [A] = await su(`insert into auth.users (email, raw_user_meta_data) values ('a@x.com', '{"apelido":"joao.med","aceitou_termos":"true"}') returning id`);
const [B] = await su(`insert into auth.users (email, raw_user_meta_data) values ('b@gmail.com', '{"full_name":"Maria Souza"}') returning id`);
const [C] = await su(`insert into auth.users (email, raw_user_meta_data) values ('c@x.com', '{"apelido":"Joao.Med"}') returning id`);
const [Dz] = await su(`insert into auth.users (email, raw_user_meta_data) values ('d@x.com', '{"apelido":"a b<script>"}') returning id`);
const perf = await su('select id, apelido, aceitou_termos_em is not null as aceitou from public.perfis');
const ap = id => perf.find(p => p.id === id);
ok(ap(A.id).apelido === 'joao.med' && ap(A.id).aceitou, 'perfil criado com o apelido do cadastro e o aceite dos termos');
ok(/^plantonista_\d{4}$/.test(ap(B.id).apelido) && !ap(B.id).aceitou, 'login Google sem apelido vira plantonista_NNNN (sem nome nem e-mail): ' + ap(B.id).apelido);
ok(/^Joao\.Med_\d{4}$/.test(ap(C.id).apelido), 'apelido repetido (maiúsculas) ganha sufixo: ' + ap(C.id).apelido);
ok(ap(Dz.id).apelido === 'abscript', 'caracteres proibidos saem do apelido: ' + ap(Dz.id).apelido);

// termos: quem entrou pelo Google aceita no perfil
await como(B.id, `select public.aceitar_termos()`);
await como(C.id, `select public.aceitar_termos()`);
ok((await su(`select aceitou_termos_em is not null a from public.perfis where id = $1`, [B.id]))[0].a, 'aceitar_termos grava a data');

// RLS de perfis
let r = await como(A.id, 'select id from public.perfis');
ok(r.length === 1 && r[0].id === A.id, 'cada um só lê o próprio perfil');
r = await como(A.id, `update public.perfis set faculdade = 'UFX', semestre = 6 where id = $1 returning faculdade`, [A.id]);
ok(r.length === 1 && r[0].faculdade === 'UFX', 'edita faculdade e semestre do próprio perfil');
r = await como(A.id, `update public.perfis set faculdade = 'hack' where id = $1 returning id`, [B.id]);
ok(r.length === 0, 'não edita o perfil dos outros');
ok(/permission denied/.test(await erro(() => como(A.id, `update public.perfis set aceitou_termos_em = null where id = $1`, [A.id]))), 'não mexe em campos do sistema (aceite, datas)');
ok(/permission denied/.test(await erro(() => como(A.id, `insert into public.perfis (id, apelido) values (gen_random_uuid(), 'xx_x')`))), 'não cria perfil na mão');
ok(/violates check|check constraint/.test(await erro(() => como(A.id, `update public.perfis set apelido = 'ab' where id = $1`, [A.id]))), 'apelido curto demais é recusado');
const apC = ap(C.id).apelido;
ok(/duplicate|unique/.test(await erro(() => como(A.id, `update public.perfis set apelido = $2 where id = $1`, [A.id, apC.toLowerCase()]))), 'apelido de outra pessoa (mesmo com outra caixa) é recusado');
ok((await como(null, `select public.apelido_livre('JOAO.MED') as l`))[0].l === false, 'apelido_livre: ocupado');
ok((await como(null, `select public.apelido_livre('novo_nome') as l`))[0].l === true, 'apelido_livre: livre');
ok((await como(A.id, `select public.apelido_livre('joao.med') as l`))[0].l === true, 'apelido_livre: o próprio apelido conta como livre para o dono');
ok((await como(null, `select public.apelido_livre('a') as l`))[0].l === false, 'apelido_livre: formato inválido');
ok((await como(null, 'select * from public.perfis').catch(e => e.message)).toString().includes('permission denied'), 'visitante não lê perfis');

// partidas
ok(/permission denied/.test(await erro(() => como(A.id, `insert into public.partidas (usuario, dur) values ($1, 360)`, [A.id]))), 'não insere partida direto (só pela função)');
ok(/permission denied/.test(await erro(() => como(null, `select public.iniciar_partida(360)`))), 'visitante não inicia partida');
ok(/Duração inválida/.test(await erro(() => como(A.id, `select public.iniciar_partida(500)`))), 'duração inválida recusada');
ok(/Ritmo inválido/.test(await erro(() => como(A.id, `select public.iniciar_partida(360, 'turbo')`))), 'ritmo inválido recusado');
const nova = async (u, dur = 360, ritmo = '1') => (await como(u, `select public.iniciar_partida($1, $2, 'r15') as id`, [dur, ritmo]))[0].id;
const fin = (u, id, v) => como(u, `select * from public.finalizar_partida($1, $2, $3, $4, $5, $6, $7)`, [id, ...v]);
const envelhece = (id, s) => su(`update public.partidas set iniciada_em = now() - make_interval(secs => $2) where id = $1`, [id, s]);

let p1 = await nova(A.id);
r = await fin(A.id, p1, [300, 4, 75, 0, 0, 0]);
ok(r[0].valida === false && r[0].motivo === 'plantão rápido demais' && r[0].posicao === null, 'plantão rápido demais não entra no ranking');
ok(/já finalizada/.test(await erro(() => fin(A.id, p1, [300, 4, 75, 0, 0, 0]))), 'não finaliza duas vezes');
p1 = await nova(A.id); await envelhece(p1, 200);
ok(/não encontrada/.test(await erro(() => fin(B.id, p1, [300, 4, 75, 0, 0, 0]))), 'não finaliza a partida de outra pessoa');
r = await fin(A.id, p1, [420, 6, 70, 0, 1, 0]);
ok(r[0].valida === true && Number(r[0].posicao) === 1 && r[0].melhor === 420 && Number(r[0].total) === 1, 'partida válida: 1º lugar com 420');
let p2 = await nova(B.id); await envelhece(p2, 400);
r = await fin(B.id, p2, [610, 7, 87, 0, 0, 1]);
ok(r[0].valida === true && Number(r[0].posicao) === 1, 'B passa A: 1º lugar');
let p3 = await nova(A.id); await envelhece(p3, 300);
r = await fin(A.id, p3, [380, 6, 63, 0, 0, 0]);
ok(r[0].valida && Number(r[0].posicao) === 2 && r[0].melhor === 420, 'partida pior não derruba a melhor de A (2º com 420)');
let p4 = await nova(A.id); await envelhece(p4, 300);
r = await fin(A.id, p4, [5000, 6, 90, 0, 0, 0]);
ok(!r[0].valida && /acima do máximo/.test(r[0].motivo), 'pontuação impossível recusada');
// 0003: nota de 0 a 100 por caso; reanimação sem retorno soma até 15 e o paciente vira óbito
let pN = await nova(A.id); await envelhece(pN, 300);
r = await fin(A.id, pN, [115, 1, 100, 1, 0, 0]);
ok(r[0].valida === true, 'escala 0 a 100: um caso perfeito e uma parada sem retorno (115 pontos) valem');
pN = await nova(A.id); await envelhece(pN, 300);
r = await fin(A.id, pN, [131, 1, 100, 1, 0, 0]);
ok(!r[0].valida && /acima do máximo/.test(r[0].motivo), 'escala 0 a 100: acima de 100 + 15 por óbito, recusada');
pN = await nova(A.id); await envelhece(pN, 300);
r = await fin(A.id, pN, [-40, 2, -20, 1, 1, 0]);
ok(r[0].valida === true, 'escala antiga (notas negativas) ainda vale para quem estava com o jogo aberto');
ok((await su(`select obj_description('public.finalizar_partida(uuid,integer,integer,integer,integer,integer,integer)'::regprocedure, 'pg_proc') as c`))[0].c.startsWith('notas de 0 a 100'), 'a 0003 deixa a marca que o script confere');
let p5 = await nova(A.id); await envelhece(p5, 300);
r = await fin(A.id, p5, [400, 31, 90, 0, 0, 0]);
ok(!r[0].valida && /atendimentos/.test(r[0].motivo), 'atendimentos demais no meio plantão recusados');
let p6 = await nova(A.id); await envelhece(p6, 4 * 86400);
r = await fin(A.id, p6, [400, 6, 90, 0, 0, 0]);
ok(!r[0].valida && /3 dias/.test(r[0].motivo), 'partida aberta há dias recusada');
let p7 = await nova(C.id, 720, 'auto'); await envelhece(p7, 400);
r = await fin(C.id, p7, [900, 12, 80, 1, 0, 1]);
ok(r[0].valida && Number(r[0].posicao) === 1, 'plantão inteiro tem ranking separado');
let p8 = await nova(C.id, 720); await envelhece(p8, 300);
r = await fin(C.id, p8, [100, 2, 60, 0, 0, 0]);
ok(!r[0].valida && r[0].motivo === 'plantão rápido demais', 'plantão inteiro exige mais tempo (324 s)');

// ranking público
r = await como(null, `select * from public.ranking(360)`);
ok(r.length === 2 && r[0].apelido === ap(B.id).apelido && r[0].pontos === 610 && r[1].apelido === 'joao.med' && r[1].faculdade === 'UFX', 'ranking do meio plantão: B 610, A 420');
ok(!('usuario' in r[0]) && !('email' in r[0]) && !('nome' in r[0]), 'ranking não expõe id, e-mail nem nome');
ok(r.every(x => x.eu === false || x.eu === null), 'visitante: nenhuma linha marcada como "eu"');
r = await como(A.id, `select * from public.ranking(360)`);
ok(r.find(x => x.apelido === 'joao.med').eu === true, 'logado: a própria linha vem marcada');
r = await como(null, `select * from public.ranking(720, 'geral', 1000)`);
ok(r.length === 1 && r[0].ritmo === 'auto', 'ranking do plantão inteiro mostra o ritmo');
// mês: joga a melhor de B para o ano passado
await su(`update public.partidas set finalizada_em = now() - interval '400 days' where id = $1`, [p2]);
r = await como(null, `select * from public.ranking(360, 'mes')`);
ok(r.length === 1 && r[0].apelido === 'joao.med', 'ranking do mês ignora partidas antigas');
r = await como(A.id, `select * from public.minha_posicao(360, 'mes')`);
ok(r.length === 1 && Number(r[0].posicao) === 1 && Number(r[0].total) === 1, 'minha_posicao do mês');
ok(/permission denied/.test(await erro(() => como(null, `select * from public.minha_posicao(360)`))), 'visitante não chama minha_posicao');
ok(/permission denied/.test(await erro(() => como(A.id, `select * from public._melhores(360, 'geral')`))), 'função interna _melhores não é pública');
r = await como(A.id, `select count(*)::int n from public.partidas`);
const meus = await su(`select count(*)::int n from public.partidas where usuario = $1`, [A.id]);
ok(r[0].n === meus[0].n, 'cada um só lê as próprias partidas');

// sem aceite dos termos: plantão válido, mas fora do ranking até aceitar
let pz = await nova(Dz.id); await envelhece(pz, 300);
r = await fin(Dz.id, pz, [700, 8, 80, 0, 0, 0]);
ok(r[0].valida === true && r[0].posicao === null, 'sem aceite dos termos: plantão válido, sem posição');
ok(!(await como(null, `select * from public.ranking(360)`)).some(x => x.apelido === 'abscript'), 'sem aceite dos termos: fora do ranking público');
await como(Dz.id, `select public.aceitar_termos()`);
r = await como(null, `select * from public.ranking(360)`);
ok(r[0].apelido === 'abscript' && r[0].pontos === 700, 'depois do aceite: entra no ranking');

// assinaturas
await su(`insert into public.assinaturas (usuario, plano, status, provedor, ref_externa, fim) values ($1, 'anual', 'ativa', 'teste', 'compra-1', now() + interval '1 year')`, [A.id]);
await su(`insert into public.assinaturas (usuario, plano, status, provedor, ref_externa, fim) values ($1, 'mensal', 'ativa', 'teste', 'compra-2', now() - interval '1 day')`, [B.id]);
r = await como(A.id, `select * from public.meu_plano()`);
ok(r.length === 1 && r[0].plano === 'anual', 'meu_plano: A tem o anual');
r = await como(B.id, `select * from public.meu_plano()`);
ok(r.length === 0, 'meu_plano: mensal vencido não conta');
r = await como(B.id, `select * from public.assinaturas`);
ok(r.length === 1 && r[0].plano === 'mensal', 'cada um só vê as próprias compras');
ok(/permission denied/.test(await erro(() => como(A.id, `insert into public.assinaturas (usuario, plano, status, provedor, ref_externa) values ($1, 'vitalicio', 'ativa', 'eu', 'fake')`, [A.id]))), 'ninguém se dá um plano pelo navegador');
await db.exec('reset role; set role service_role;');
await db.query(`insert into public.assinaturas (usuario, plano, status, provedor, ref_externa) values ($1, 'vitalicio', 'ativa', 'teste', 'compra-3')`, [B.id]);
await db.exec('reset role;');
r = await como(B.id, `select * from public.meu_plano()`);
ok(r.length === 1 && r[0].plano === 'vitalicio' && r[0].fim === null, 'webhook (service_role) ativa o vitalício');

// salas (fase 3): sem acesso a salas alheias
await su(`insert into public.salas (codigo, anfitriao, dur) values ('ABC123', $1, 360)`, [A.id]);
ok((await como(A.id, 'select * from public.salas')).length === 1, 'anfitrião vê a própria sala');
ok((await como(B.id, 'select * from public.salas')).length === 0, 'quem não é membro não vê a sala');

// limite diário
await su(`insert into public.partidas (usuario, dur) select $1, 360 from generate_series(1, 40)`, [Dz.id]);
ok(/Limite de plantões/.test(await erro(() => nova(Dz.id))), 'limite de 40 largadas por dia');

// apagar conta (LGPD)
await como(C.id, 'select public.apagar_minha_conta()');
const sobra = await su(`select (select count(*) from auth.users where id = $1)::int u, (select count(*) from public.perfis where id = $1)::int p, (select count(*) from public.partidas where usuario = $1)::int pa`, [C.id]);
ok(sobra[0].u === 0 && sobra[0].p === 0 && sobra[0].pa === 0, 'apagar_minha_conta remove usuário, perfil e partidas');
await su(`delete from auth.users where id = $1`, [B.id]);
const comp = await su(`select count(*)::int n from public.assinaturas where ref_externa in ('compra-2','compra-3') and usuario is null`);
ok(comp[0].n === 2, 'compras ficam sem dono (registro fiscal) quando a conta some');
r = await como(null, `select * from public.ranking(720)`);
ok(r.length === 0, 'quem apagou a conta sai do ranking');

// ------------------------------------------------------------------ pagamentos (0002)
const servico = async (q, p) => {
  await db.exec('reset role; set role service_role;');
  try { return (await db.query(q, p)).rows; } finally { await db.exec('reset role;'); }
};
const dia = n => new Date(Date.now() + n * 86400e3).toISOString();
let nEv = 0;
const paga = (o) => servico(
  `select * from public.registrar_pagamento(p_provedor => $1, p_evento_id => $2, p_tipo => $3, p_acao => $4, p_ref_externa => $5,
     p_plano => $6, p_email => $7, p_conta => $8, p_quando => $9, p_fim => $10)`,
  [o.prov || 'hotmart', o.ev || 'ev-' + ++nEv, o.tipo || 'TESTE', o.acao, o.ref ?? null, o.plano ?? null, o.email ?? null, o.conta ?? null, o.quando ?? null, o.fim ?? null]
).then(r => r[0]);
const assin = async ref => (await su(`select * from public.assinaturas where ref_externa = $1`, [ref]))[0];
const [E] = await su(`insert into auth.users (email, raw_user_meta_data) values ('e@x.com', '{"apelido":"eva","aceitou_termos":"true"}') returning id`);
const [F] = await su(`insert into auth.users (email, raw_user_meta_data) values ('F@Gmail.com', '{"apelido":"fabio"}') returning id`);

ok(/permission denied/.test(await erro(() => como(E.id, `select * from public.registrar_pagamento('hotmart','x','T','ativar','r1','mensal')`))), 'navegador logado não chama registrar_pagamento');
ok(/permission denied/.test(await erro(() => como(null, `select * from public.registrar_pagamento('hotmart','x','T','ativar','r1','mensal')`))), 'navegador anônimo não chama registrar_pagamento');
ok(/permission denied/.test(await erro(() => como(E.id, `select * from public.eventos_pagamento`))), 'ninguém do navegador lê o registro de avisos');
ok(/permission denied/.test(await erro(() => como(E.id, `update public.ajustes set exigir_plano = false`))), 'ninguém do navegador mexe nos ajustes');
const colsEv = (await su(`select string_agg(column_name, ',') c from information_schema.columns where table_name = 'eventos_pagamento'`))[0].c;
ok(!/email|nome|cpf|fone|telefone/i.test(colsEv), 'registro de avisos sem dado pessoal: ' + colsEv);

// compra mensal com o id da conta no link (xcod/sck)
let x = await paga({ ev: 'h-1', tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'assinatura:S1', plano: 'mensal', email: 'outro@x.com', conta: E.id, quando: dia(0), fim: dia(30) });
let a = await assin('assinatura:S1');
ok(x.resultado === 'ativada' && a.usuario === E.id && a.status === 'ativa' && a.email_compra === null, 'aprovação liga a compra à conta do link, sem guardar e-mail');
ok(Math.abs(new Date(a.fim) - new Date(dia(33))) < 5000, 'mensal vale até a próxima cobrança + 3 dias de folga');
r = await como(E.id, `select * from public.meu_plano()`);
ok(r.length === 1 && r[0].plano === 'mensal' && r[0].status === 'ativa', 'meu_plano mostra o mensal');
x = await paga({ ev: 'h-1', tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'assinatura:S1', plano: 'mensal', conta: E.id, quando: dia(0), fim: dia(30) });
ok(x.resultado === 'repetido', 'aviso repetido não é aplicado de novo');
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'assinatura:S1', plano: 'mensal', conta: E.id, quando: dia(30), fim: dia(60) });
a = await assin('assinatura:S1');
ok(x.resultado === 'ativada' && Math.abs(new Date(a.fim) - new Date(dia(63))) < 5000, 'renovação estende o prazo');
x = await paga({ tipo: 'PURCHASE_REFUNDED', acao: 'estornar', ref: 'assinatura:S1', quando: dia(10) });
a = await assin('assinatura:S1');
ok(x.resultado === 'antigo' && a.status === 'ativa', 'aviso atrasado (mais antigo que o último) não desfaz o mais novo');
x = await paga({ tipo: 'PURCHASE_COMPLETE', acao: 'confirmar', ref: 'assinatura:S1', quando: dia(40) });
ok(x.resultado === 'sem_mudanca' && (await assin('assinatura:S1')).status === 'ativa', 'fim da garantia não muda a assinatura existente');
x = await paga({ tipo: 'SUBSCRIPTION_CANCELLATION', acao: 'cancelar', ref: 'assinatura:S1', quando: dia(31), fim: dia(60) });
a = await assin('assinatura:S1');
r = await como(E.id, `select * from public.meu_plano()`);
ok(x.resultado === 'cancelada' && a.status === 'cancelada' && r.length === 1 && r[0].status === 'cancelada', 'cancelada: o acesso continua até o fim do período pago');
await su(`update public.assinaturas set fim = now() - interval '1 minute' where ref_externa = 'assinatura:S1'`);
ok((await como(E.id, `select * from public.meu_plano()`)).length === 0, 'cancelada e vencida: sem plano');

// estorno corta na hora
x = await paga({ tipo: 'order_approved', prov: 'kiwify', acao: 'ativar', ref: 'assinatura:K1', plano: 'anual', conta: E.id, quando: dia(0), fim: dia(365) });
ok((await como(E.id, `select * from public.meu_plano()`))[0]?.plano === 'anual', 'anual ativo pela Kiwify');
x = await paga({ tipo: 'order_refunded', prov: 'kiwify', acao: 'estornar', ref: 'assinatura:K1', quando: dia(1) });
ok(x.resultado === 'estornada' && (await como(E.id, `select * from public.meu_plano()`)).length === 0, 'reembolso tira o acesso na hora');

// vitalício sem prazo
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:V1', plano: 'vitalicio', conta: E.id, fim: dia(30) });
a = await assin('compra:V1');
ok(a.plano === 'vitalicio' && a.fim === null, 'vitalício não tem prazo (ignora data de cobrança)');
x = await paga({ tipo: 'SUBSCRIPTION_CANCELLATION', acao: 'cancelar', ref: 'compra:V1', quando: dia(1) });
ok((await assin('compra:V1')).status === 'cancelada' && (await como(E.id, `select * from public.meu_plano()`)).length === 0, 'vitalício cancelado não dá acesso');

// boleto/Pix: pendente → aprovado; pendente → vencido
x = await paga({ tipo: 'PURCHASE_BILLET_PRINTED', acao: 'pendente', ref: 'compra:B1', plano: 'anual', conta: F.id, quando: dia(0) });
ok(x.resultado === 'pendente' && (await como(F.id, `select * from public.meu_plano()`)).length === 0, 'boleto gerado: pendente, ainda sem acesso');
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:B1', plano: 'anual', conta: F.id, quando: dia(2) });
a = await assin('compra:B1');
ok(x.resultado === 'ativada' && Math.abs(new Date(a.fim) - new Date(Date.now() + 2 * 86400e3 + 365 * 86400e3 + 3 * 86400e3)) < 2 * 86400e3, 'boleto pago: anual sem data de cobrança vale 1 ano + folga');
x = await paga({ tipo: 'PURCHASE_BILLET_PRINTED', acao: 'pendente', ref: 'compra:B1', quando: dia(3) });
ok(x.resultado === 'sem_mudanca' && (await assin('compra:B1')).status === 'ativa', 'novo boleto não rebaixa um plano ativo');
await paga({ tipo: 'pix_created', prov: 'kiwify', acao: 'pendente', ref: 'compra:P1', plano: 'mensal', conta: F.id, quando: dia(0) });
x = await paga({ tipo: 'order_rejected', prov: 'kiwify', acao: 'falhou', ref: 'compra:P1', quando: dia(1) });
ok(x.resultado === 'expirada' && (await assin('compra:P1')).status === 'expirada', 'Pix vencido ou cartão recusado: expirada');
x = await paga({ tipo: 'SWITCH_PLAN', acao: 'atualizar', ref: 'compra:B1', plano: 'mensal', quando: dia(4) });
ok(x.resultado === 'atualizada' && (await assin('compra:B1')).plano === 'mensal', 'troca de plano atualiza o plano');

// pagou antes de ter conta: liga quando a conta com o mesmo e-mail é confirmada
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:G1', plano: 'vitalicio', email: '  Gabi@X.com ' });
a = await assin('compra:G1');
ok(a.usuario === null && a.email_compra === 'gabi@x.com', 'sem conta: compra guardada com o e-mail (só até ligar)');
const [G] = await su(`insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ('gabi@x.com', null, '{"apelido":"gabi"}') returning id`);
ok((await assin('compra:G1')).usuario === null, 'conta com e-mail ainda não confirmado não pega a compra');
await su(`update auth.users set email_confirmed_at = now() where id = $1`, [G.id]);
a = await assin('compra:G1');
ok(a.usuario === G.id && a.email_compra === null, 'ao confirmar o e-mail, a compra passa a ser da conta e o e-mail é apagado');
ok((await como(G.id, `select * from public.meu_plano()`))[0]?.plano === 'vitalicio', 'e o plano aparece para ela');
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:F2', plano: 'mensal', email: 'f@gmail.com' });
ok(x.conta === F.id && (await assin('compra:F2')).email_compra === null, 'e-mail de conta confirmada (sem diferenciar maiúsculas) liga direto');
const [H] = await su(`insert into auth.users (email, email_confirmed_at) values ('h@x.com', null) returning id`);
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:H1', plano: 'mensal', email: 'h@x.com' });
ok(x.conta === null, 'e-mail de conta não confirmada não liga');
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:Z1', plano: 'mensal', conta: '00000000-0000-0000-0000-000000000000' });
ok(x.conta === null && x.resultado === 'ativada', 'id de conta inexistente no link: compra fica sem dono');
x = await paga({ tipo: 'PURCHASE_APPROVED', acao: 'ativar', ref: 'compra:Z2', plano: 'mensal', conta: "x'; drop table public.perfis; --" });
ok(x.conta === null && (await su(`select count(*)::int n from public.perfis`))[0].n > 0, 'id de conta malformado é ignorado');

// confirmar sem aprovação anterior cria; ignorar só registra; erros de dados
x = await paga({ tipo: 'PURCHASE_COMPLETE', acao: 'confirmar', ref: 'compra:C1', plano: 'mensal', conta: F.id });
ok(x.resultado === 'ativada', 'fim da garantia de compra que não chegou aqui ativa');
x = await paga({ tipo: 'PURCHASE_OUT_OF_SHOPPING_CART', acao: 'ignorar', ref: 'compra:C2' });
ok(x.resultado === 'ignorado' && !(await assin('compra:C2')), 'carrinho abandonado só fica no registro');
x = await paga({ tipo: 'PURCHASE_REFUNDED', acao: 'estornar', ref: 'compra:nunca' });
ok(x.resultado === 'sem_assinatura' && !(await assin('compra:nunca')), 'estorno de compra desconhecida não cria nada');
ok(/plano inválido/.test(await erro(() => paga({ acao: 'ativar', ref: 'compra:X', plano: 'semanal' }))), 'plano desconhecido é recusado');
ok(/ação inválida/.test(await erro(() => paga({ acao: 'apagar', ref: 'compra:X' }))), 'ação desconhecida é recusada');
const regs = await su(`select resultado, count(*)::int n from public.eventos_pagamento group by 1`);
ok(regs.some(g => g.resultado === 'antigo') && !regs.some(g => g.resultado === 'processando'), 'cada aviso fica registrado com o resultado');

// trava de plano (ajustes) e regras do jogo
r = await como(null, `select * from public.regras_do_jogo()`);
ok(r[0].exigir_plano === false && r[0].demo_meio_plantao === true && r[0].tenho_plano === false, 'regras: cobrança desligada por padrão');
await su(`update public.ajustes set exigir_plano = true`);
const [I] = await su(`insert into auth.users (email, raw_user_meta_data) values ('i@x.com', '{"apelido":"ivo"}') returning id`);
ok(/plano ativo/.test(await erro(() => como(I.id, `select public.iniciar_partida(720)`))), 'cobrança ligada: plantão inteiro sem plano é recusado');
ok(!(await erro(() => como(I.id, `select public.iniciar_partida(360)`))), 'cobrança ligada: meio plantão segue grátis (demonstração)');
ok(!(await erro(() => como(G.id, `select public.iniciar_partida(720)`))), 'cobrança ligada: quem tem plano joga o plantão inteiro');
r = await como(G.id, `select * from public.regras_do_jogo()`);
ok(r[0].exigir_plano === true && r[0].tenho_plano === true, 'regras: o jogo sabe que a cobrança está ligada e que a pessoa tem plano');
await su(`update public.ajustes set demo_meio_plantao = false`);
ok(/plano ativo/.test(await erro(() => como(I.id, `select public.iniciar_partida(360)`))), 'sem demonstração: meio plantão também pede plano');
await su(`update public.ajustes set exigir_plano = false, demo_meio_plantao = true`);
ok(!(await erro(() => como(I.id, `select public.iniciar_partida(720)`))), 'cobrança desligada de novo: todo mundo joga');

console.log(falhou ? `${falhou} FALHA(S)` : 'TUDO OK');
process.exit(falhou ? 1 : 0);
