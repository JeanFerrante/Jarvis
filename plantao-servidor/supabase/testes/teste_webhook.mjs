// Testes da função pagamento-webhook (Hotmart e Kiwify) de ponta a ponta: a função de verdade
// (supabase/functions/pagamento-webhook/index.ts) recebe avisos montados no formato das plataformas,
// confere hottok/assinatura e grava pelo PostgREST simulado, no banco local com as migrações 0001 e 0002.
// Os avisos de exemplo seguem os campos que as bibliotecas públicas de integração usam; antes de vender,
// confira com o botão de "enviar teste" da plataforma (docs/PLATAFORMA.md, seção 9).
// Como rodar (nesta pasta, Node 22.18 ou mais novo, que lê TypeScript direto):  npm i --no-save @electric-sql/pglite  &&  node teste_webhook.mjs
import http from 'node:http';
import crypto from 'node:crypto';
import { criaBanco } from './falso.mjs';

const W = await import('../functions/pagamento-webhook/index.ts');
let falhou = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) falhou++; };
const perto = (a, b, ms = 5000) => a && b && Math.abs(new Date(a) - new Date(b)) < ms;

// ------------------------------------------------------------------ partes puras
const P = (o, m = {}) => W.descobrePlano(Object.assign({ assinatura: true, codigos: [], nomes: [], periodos: [], valor: null }, o), m);
ok(P({ nomes: ['Plano mensal'] }) === 'mensal', 'plano pelo nome: "Plano mensal"');
ok(P({ nomes: ['Plano anual'] }) === 'anual', 'plano pelo nome: "Plano anual" ("Plano" não vira "ano")');
ok(P({ nomes: ['Acesso por 12 meses'] }) === 'anual', 'plano pelo nome: "12 meses" é anual');
ok(P({ assinatura: false, nomes: ['Plantão na UPA · Vitalício'] }) === 'vitalicio', 'plano pelo nome: vitalício');
ok(P({ nomes: ['Vitalício'] }) === 'mensal', 'assinatura nunca vira vitalício pelo nome');
ok(P({ nomes: ['Plantão na UPA'], periodos: ['monthly'] }) === 'mensal' && P({ periodos: [365] }) === 'anual', 'plano pela periodicidade');
ok(P({ valor: 17.42 }) === 'mensal' && P({ valor: 123.47 }) === 'anual' && P({ assinatura: false, valor: 197.36 }) === 'vitalicio', 'plano pelo preço (17,42, 123,47 e 197,36)');
ok(P({ assinatura: false, valor: 123.47 }) === 'anual', 'pagamento único de R$ 123,47 é o anual, não o vitalício');
ok(P({ valor: 7 }) === 'mensal', 'preço antigo do mensal (R$ 7) continua mensal');
ok(P({ nomes: ['Anual'], valor: 27 }) === 'anual' && P({ codigos: ['3n24s3pp'], valor: 27 }, W.OFERTAS) === 'anual', 'anual no preço antigo (R$ 27): o nome e a oferta decidem antes do preço');
ok(P({ assinatura: false, valor: 153.3 }) === 'anual' && P({ assinatura: false, valor: 245.06 }) === 'vitalicio', 'parcelado com juros: anual (R$ 153,30) e vitalício (R$ 245,06) continuam certos');
ok(P({ valor: 245.06 }) === 'anual' && P({ valor: 13.07 }) === 'mensal', 'assinatura cara não vira vitalício; mensal com cupom de 25% continua mensal');
ok(P({ codigos: ['OFR27'], nomes: ['Assinatura'] }, { OFR27: 'anual' }) === 'anual', 'tabela PLANOS manda primeiro');
ok(P({}) === 'mensal' && P({ assinatura: false }) === 'vitalicio', 'sem pista nenhuma: assinatura → mensal; avulso → vitalício');
ok(Object.keys(W.lePlanos('{quebrado')).length === 0, 'PLANOS inválido não derruba a função');
ok((await W.hmacSha1('segredo', 'abc')) === crypto.createHmac('sha1', 'segredo').update('abc').digest('hex'), 'HMAC-SHA1 igual ao do Node');
ok((await W.iguais('abc', 'abc')) && !(await W.iguais('abc', 'abd')) && !(await W.iguais(null, 'abc')), 'comparação de segredos');

// ------------------------------------------------------------------ banco + PostgREST simulado
const db = await criaBanco();
const su = async (q, p) => { await db.exec('reset role;'); return (await db.query(q, p)).rows; };
const como = async (uid, q, p) => {
  await db.exec('reset role;');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid || '']);
  await db.exec(uid ? 'set role authenticated;' : 'set role anon;');
  try { return (await db.query(q, p)).rows; } finally { await db.exec('reset role;'); }
};
const CHAVE = 'chave-servico-teste';
let fila = Promise.resolve();
const pedidos = [];
const srv = http.createServer((req, res) => {
  let b = '';
  req.on('data', c => (b += c));
  req.on('end', () => (fila = fila.then(async () => {
    pedidos.push({ url: req.url, apikey: req.headers.apikey, auth: req.headers.authorization || null });
    const chaveOk = req.headers.apikey === CHAVE.replace(/^/, '') || req.headers.apikey === 'sb_secret_teste';
    if (!chaveOk || req.url !== '/rest/v1/rpc/registrar_pagamento') { res.writeHead(401); return res.end('{}'); }
    const corpo = JSON.parse(b);
    const nomes = Object.keys(corpo);
    try {
      await db.exec('reset role; set role service_role;');
      const r = await db.query(`select * from public.registrar_pagamento(${nomes.map((n, i) => `${n} => $${i + 1}`).join(', ')})`, nomes.map(n => corpo[n]));
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(r.rows));
    } catch (e) {
      res.writeHead(400, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: e.message }));
    } finally { await db.exec('reset role;'); }
  })));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BANCO = `http://127.0.0.1:${srv.address().port}`;
const amb = o => ({ get: n => Object.assign({ SUPABASE_URL: BANCO, SUPABASE_SERVICE_ROLE_KEY: CHAVE, HOTMART_HOTTOK: 'hottok-teste', KIWIFY_TOKEN: 'token-kiwify-teste' }, o)[n] });
const ENV = amb({});
const URLF = 'https://projeto.supabase.co/functions/v1/pagamento-webhook';
const logs = [];
const logOrig = console.log;
const chama = async (corpo, { headers = {}, url = URLF, env = ENV, metodo = 'POST', banco } = {}) => {
  const req = new Request(url, { method: metodo, headers: Object.assign({ 'content-type': 'application/json' }, headers), body: metodo === 'GET' ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
  console.log = (...a) => logs.push(a.join(' '));
  try {
    const r = await W.trata(req, env, banco);
    return { status: r.status, json: await r.json() };
  } finally { console.log = logOrig; }
};
const hot = (corpo, extra = {}) => chama(corpo, Object.assign({ headers: { 'x-hotmart-hottok': 'hottok-teste' } }, extra));
const kiw = async (corpo, extra = {}) => {
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const sig = crypto.createHmac('sha1', extra.token || 'token-kiwify-teste').update(extra.assinarTexto || texto).digest('hex');
  return chama(texto, Object.assign({ url: URLF + '?signature=' + sig }, extra));
};
const plano = async uid => (await como(uid, 'select * from public.meu_plano()'))[0];
const assin = async ref => (await su('select * from public.assinaturas where ref_externa = $1', [ref]))[0];

const [U1] = await su(`insert into auth.users (email, raw_user_meta_data) values ('ana@x.com', '{"apelido":"ana"}') returning id`);
const [U2] = await su(`insert into auth.users (email, raw_user_meta_data) values ('Bruno@Gmail.com', '{"apelido":"bruno"}') returning id`);
const [U3] = await su(`insert into auth.users (email, raw_user_meta_data) values ('caio@x.com', '{"apelido":"caio"}') returning id`);
const agora = Date.now();
const DIA = 86400e3;

// ------------------------------------------------------------------ Hotmart
const hAprovada = (o = {}) => ({
  id: o.id || crypto.randomUUID(), creation_date: o.quando || agora, event: o.evento || 'PURCHASE_APPROVED', version: '2.0.0',
  data: {
    product: { id: o.idProduto ?? 1234567, ucode: 'u-1', name: o.produto || 'Plantão na UPA' },
    buyer: { email: o.email || 'comprador.hotmart@exemplo.com', name: 'Fulana de Tal', document: '00000000000', checkout_phone: '11999990000' },
    purchase: Object.assign({
      transaction: o.transacao || 'HP000111', status: 'APPROVED', approved_date: o.quando || agora,
      price: { value: o.valor ?? 17.42, currency_value: 'BRL' }, offer: { code: o.oferta || 'ofr17' },
      origin: { xcod: o.xcod ?? U1.id, sck: '' }
    }, o.semAssinatura ? {} : { date_next_charge: o.proxima || agora + 30 * DIA, recurrence_number: o.recorrencia || 1 }),
    ...(o.semAssinatura ? {} : { subscription: { status: 'ACTIVE', plan: { id: 111, name: o.nomePlano ?? 'Mensal' }, subscriber: { code: o.assinante || 'SUBS-1' } } })
  }
});

let r = await chama(null, { metodo: 'GET' });
ok(r.status === 200 && r.json.ok, 'GET responde (para testar se a função está no ar)');
r = await chama(hAprovada());
ok(r.status === 401, 'aviso sem hottok nem assinatura é recusado (401)');
r = await chama(hAprovada(), { headers: { 'x-hotmart-hottok': 'errado' } });
ok(r.status === 401, 'hottok errado é recusado (401)');
r = await hot(hAprovada(), { env: amb({ HOTMART_HOTTOK: '' }) });
ok(r.status === 500, 'sem HOTMART_HOTTOK configurado: 500 (a Hotmart tenta de novo depois)');
ok((await su('select count(*)::int n from public.assinaturas'))[0].n === 0, 'nada gravado pelos avisos recusados');

const ev1 = crypto.randomUUID();
r = await hot(hAprovada({ id: ev1 }));
let a = await assin('assinatura:SUBS-1');
ok(r.status === 200 && r.json.resultado === 'ativada', 'Hotmart: compra aprovada gravada');
ok(a && a.usuario === U1.id && a.plano === 'mensal' && a.provedor === 'hotmart', 'Hotmart: ligada à conta pelo xcod do link, plano mensal pelo nome');
ok(perto(a.fim, new Date(agora + 33 * DIA)), 'Hotmart: vale até a próxima cobrança + 3 dias');
ok((await plano(U1.id))?.plano === 'mensal', 'Hotmart: o perfil já mostra o plano');
ok(a.email_compra === null, 'Hotmart: e-mail do comprador não fica guardado quando a conta é conhecida');
r = await hot(hAprovada({ id: ev1 }));
ok(r.status === 200 && r.json.resultado === 'repetido', 'Hotmart: o mesmo aviso reenviado não é aplicado de novo');
r = await hot(hAprovada({ quando: agora + 30 * DIA, proxima: agora + 60 * DIA, recorrencia: 2, transacao: 'HP000222' }));
ok(r.json.resultado === 'ativada' && perto((await assin('assinatura:SUBS-1')).fim, new Date(agora + 63 * DIA)), 'Hotmart: renovação estende o prazo');
r = await hot({ id: crypto.randomUUID(), creation_date: agora + 31 * DIA, event: 'SUBSCRIPTION_CANCELLATION', version: '2.0.0',
  data: { date_next_charge: agora + 60 * DIA, cancellation_date: agora + 31 * DIA, product: { id: 1234567, name: 'Plantão na UPA' },
    subscriber: { code: 'SUBS-1', name: 'Fulana', email: 'comprador.hotmart@exemplo.com' }, subscription: { id: 99, status: 'CANCELLED_BY_CUSTOMER' } } });
a = await assin('assinatura:SUBS-1');
ok(r.json.resultado === 'cancelada' && a.status === 'cancelada' && perto(a.fim, new Date(agora + 60 * DIA)), 'Hotmart: cancelamento mantém o acesso até a próxima cobrança');
ok((await plano(U1.id))?.status === 'cancelada', 'Hotmart: perfil mostra "cancelada" com acesso até o fim do período');

r = await hot(hAprovada({ assinante: 'SUBS-2', nomePlano: 'Plano anual', valor: 123.47, proxima: agora + 365 * DIA, xcod: U2.id, transacao: 'HP000333' }));
ok((await assin('assinatura:SUBS-2')).plano === 'anual', 'Hotmart: "Plano anual" vira anual');
r = await hot(hAprovada({ assinante: 'SUBS-3', nomePlano: 'Assinatura', valor: 123.47, oferta: 'ofr27', xcod: U3.id, transacao: 'HP000444' }), { env: amb({ PLANOS: '{"ofr27":"anual"}' }) });
ok((await assin('assinatura:SUBS-3')).plano === 'anual', 'Hotmart: tabela PLANOS pelo código da oferta');
r = await hot(hAprovada({ assinante: 'SUBS-4', nomePlano: 'Assinatura', valor: 17.42, xcod: U3.id, transacao: 'HP000555' }));
ok((await assin('assinatura:SUBS-4')).plano === 'mensal', 'Hotmart: sem nome claro, R$ 17,42 vira mensal');
r = await hot(hAprovada({ assinante: 'SUBS-5', nomePlano: 'Assinatura', valor: 7, oferta: '3n24s3pp', xcod: U3.id, transacao: 'HP000556' }));
ok((await assin('assinatura:SUBS-5')).plano === 'anual', 'Hotmart: oferta 3n24s3pp do lançamento é o anual, mesmo sem PLANOS e com preço de cupom');
ok(W.OFERTAS['5zsbpic5'] === 'mensal' && W.OFERTAS['3n24s3pp'] === 'anual' && W.OFERTAS['j9vhvxp4'] === 'vitalicio', 'as três ofertas dos links de checkout estão na função');

r = await hot(hAprovada({ semAssinatura: true, transacao: 'HP-VIT-1', valor: 197.36, xcod: '', email: 'bruno@gmail.com', produto: 'Plantão na UPA · Vitalício' }));
a = await assin('compra:HP-VIT-1');
ok(a && a.plano === 'vitalicio' && a.fim === null && a.usuario === U2.id, 'Hotmart: vitalício (pagamento único) ligado pelo e-mail da conta confirmada');
r = await hot(hAprovada({ evento: 'PURCHASE_REFUNDED', semAssinatura: true, transacao: 'HP-VIT-1', quando: agora + DIA, xcod: '' }));
ok(r.json.resultado === 'estornada' && (await plano(U2.id))?.plano === 'anual', 'Hotmart: reembolso do vitalício tira só ele (o anual continua)');

r = await hot(hAprovada({ semAssinatura: true, transacao: 'HP-SEM-CONTA', valor: 197.36, xcod: '', email: 'Nova.Pessoa@Exemplo.com' }));
a = await assin('compra:HP-SEM-CONTA');
ok(a.usuario === null && a.email_compra === 'nova.pessoa@exemplo.com', 'Hotmart: quem pagou sem conta fica guardado pelo e-mail');
const [U4] = await su(`insert into auth.users (email, raw_user_meta_data) values ('nova.pessoa@exemplo.com', '{"apelido":"nova"}') returning id`);
ok((await plano(U4.id))?.plano === 'vitalicio' && (await assin('compra:HP-SEM-CONTA')).email_compra === null, 'Hotmart: ao criar a conta com o mesmo e-mail (confirmado), o plano aparece e o e-mail sai');

r = await hot({ id: crypto.randomUUID(), creation_date: agora, event: 'PURCHASE_OUT_OF_SHOPPING_CART', version: '2.0.0', data: { buyer: { email: 'x@y.com' }, product: { id: 1 } } });
ok(r.status === 200 && r.json.resultado === 'ignorado', 'Hotmart: carrinho abandonado é ignorado (200)');
r = await hot('hottok=abc&status=approved');
ok(r.status === 400, 'Hotmart: corpo que não é JSON (webhook antigo) → 400 pedindo a versão 2.0.0');
r = await hot('{"a":"' + 'x'.repeat(600 * 1024) + '"}');
ok(r.status === 413, 'aviso grande demais é recusado');
r = await hot(hAprovada({ assinante: 'SUBS-ERRO' }), { banco: async () => { throw new Error('banco fora do ar'); } });
ok(r.status === 500, 'banco fora do ar: 500, para a plataforma reenviar');

// envio de teste do painel da Hotmart: passa por tudo, mas não cria nem muda plano
ok(W.ehTeste('testeComprador271101postman15@example.com') && W.ehTeste('a@sub.example.org') && W.ehTeste('a@loja.test')
  && W.ehTeste(null, '0') && !W.ehTeste('a@exemplo.com') && !W.ehTeste('a@example.com.br') && !W.ehTeste('a@gmail.com') && !W.ehTeste(null),
  'teste reconhecido por e-mail de domínio reservado (example.com, .test...) ou produto 0; e-mails reais não');
const nAssin = async () => (await su('select count(*)::int n from public.assinaturas'))[0].n;
const antesTeste = await nAssin();
const planoU1 = (await plano(U1.id))?.plano ?? null;
const evT = crypto.randomUUID();
const hTeste = () => hAprovada({ id: evT, email: 'testeComprador271101postman15@example.com', assinante: 'SUBS-TESTE', nomePlano: 'Anual', valor: 123.47, xcod: '' });
r = await hot(hTeste());
ok(r.status === 200 && r.json.resultado === 'teste' && r.json.seria?.acao === 'ativar' && r.json.seria?.plano === 'anual' && r.json.banco === 'ignorado',
  'Hotmart: botão de teste responde "teste" e diz o que um aviso de verdade faria (ativar anual)');
ok(await nAssin() === antesTeste && !(await assin('assinatura:SUBS-TESTE')), 'Hotmart: o teste não cria assinatura');
const [regT] = await su('select tipo, resultado, ref_externa from public.eventos_pagamento where evento_id = $1', ['teste:' + evT]);
ok(regT && regT.tipo === 'teste:PURCHASE_APPROVED' && regT.resultado === 'ignorado' && regT.ref_externa === null,
  'Hotmart: o teste fica no registro de avisos, marcado como teste e sem dados da compra');
r = await hot(hTeste());
ok(r.status === 200 && r.json.resultado === 'teste' && r.json.banco === 'repetido', 'Hotmart: apertar o teste de novo não dá erro');
r = await hot(hAprovada({ idProduto: 0, assinante: 'SUBS-T0', nomePlano: 'Vitalício', evento: 'PURCHASE_REFUNDED' }));
ok(r.json.resultado === 'teste' && r.json.seria?.acao === 'estornar' && !(await assin('assinatura:SUBS-T0')) && ((await plano(U1.id))?.plano ?? null) === planoU1,
  'Hotmart: teste com produto 0 e o xcod de uma conta não mexe no plano dela');
r = await hot(hAprovada({ id: evT, email: 'teste@example.com' }), { headers: { 'x-hotmart-hottok': 'errado' } });
ok(r.status === 401, 'Hotmart: teste com hottok errado continua 401 (mostra no histórico que o segredo está errado)');
ok(!logs.join('\n').includes('@'), 'o registro da função não tem e-mail de ninguém');

// ------------------------------------------------------------------ Kiwify
const kPedido = (o = {}) => ({
  order_id: o.pedido || 'ord-1', order_ref: 'AbC123', order_status: o.status || 'paid', webhook_event_type: 'evento' in o ? o.evento : 'order_approved',
  product_type: 'membership', payment_method: 'credit_card', store_id: 'loja',
  Product: { product_id: 'prod-1', product_name: o.produto || 'Plantão na UPA', product_offer_id: o.oferta || 'off-1', product_offer_name: o.nomeOferta ?? 'Mensal' },
  Customer: { full_name: 'Fulano de Tal', email: o.email || 'comprador.kiwify@exemplo.com', mobile: '+5511999990000', CPF: '00000000000' },
  Commissions: { charge_amount: o.centavos ?? 1742, currency: 'BRL' },
  ...(o.semAssinatura ? {} : {
    Subscription: { id: o.assinatura || 'ksub-1', status: 'active', start_date: '2026-12-18 10:00', next_payment: o.proxima || '2027-01-18 10:00', plan: { id: 'pl-1', name: o.nomePlano ?? 'Mensal', frequency: o.freq || 'monthly' } },
    subscription_id: o.assinatura || 'ksub-1'
  }),
  TrackingParameters: { src: null, sck: o.sck ?? U3.id, utm_source: null },
  created_at: o.criado || '2026-12-18 10:00', updated_at: o.atualizado || '2026-12-18 10:01', approved_date: '2026-12-18 10:01'
});
r = await kiw(kPedido(), { token: 'outro' });
ok(r.status === 401, 'Kiwify: assinatura errada é recusada (401)');
r = await kiw(kPedido(), { env: amb({ KIWIFY_TOKEN: '' }) });
ok(r.status === 500, 'Kiwify: sem KIWIFY_TOKEN configurado: 500');
r = await kiw(kPedido());
a = await assin('assinatura:ksub-1');
ok(r.status === 200 && r.json.resultado === 'ativada' && a.provedor === 'kiwify' && a.usuario === U3.id && a.plano === 'mensal', 'Kiwify: pedido aprovado, ligado à conta pelo sck do link');
ok(perto(a.fim, new Date('2027-01-21T13:00:00Z')), 'Kiwify: data da próxima cobrança no horário de Brasília + 3 dias');
r = await kiw(kPedido());
ok(r.json.resultado === 'repetido', 'Kiwify: o mesmo aviso reenviado não é aplicado de novo');
const bonito = JSON.stringify(kPedido({ pedido: 'ord-2', assinatura: 'ksub-2', nomePlano: 'Plano anual', nomeOferta: 'Anual', freq: 'yearly', centavos: 12347 }), null, 2);
r = await kiw(bonito, { assinarTexto: JSON.stringify(JSON.parse(bonito)) });
ok(r.status === 200 && (await assin('assinatura:ksub-2')).plano === 'anual', 'Kiwify: aceita a assinatura feita sobre o JSON reescrito; plano anual');
r = await kiw(kPedido({ evento: 'subscription_renewed', pedido: 'ord-3', proxima: '2027-02-18 10:00', atualizado: '2027-01-18 10:02' }));
ok(r.json.resultado === 'ativada' && perto((await assin('assinatura:ksub-1')).fim, new Date('2027-02-21T13:00:00Z')), 'Kiwify: renovação estende o prazo');
r = await kiw(kPedido({ evento: 'subscription_canceled', pedido: 'ord-3', atualizado: '2027-01-20 09:00' }));
ok(r.json.resultado === 'cancelada', 'Kiwify: cancelamento da assinatura');
r = await kiw(kPedido({ evento: 'order_refunded', status: 'refunded', pedido: 'ord-2', assinatura: 'ksub-2', atualizado: '2026-12-20 09:00' }));
ok(r.json.resultado === 'estornada' && (await assin('assinatura:ksub-2')).status === 'estornada', 'Kiwify: reembolso');
r = await kiw(kPedido({ evento: 'pix_created', status: 'waiting_payment', pedido: 'ord-4', semAssinatura: true, centavos: 19736, nomeOferta: '', sck: U1.id, atualizado: '2026-12-18 11:00' }));
ok(r.json.resultado === 'pendente' && (await assin('compra:ord-4')).status === 'pendente', 'Kiwify: Pix gerado fica pendente');
r = await kiw(kPedido({ evento: 'order_approved', pedido: 'ord-4', semAssinatura: true, centavos: 19736, nomeOferta: '', sck: U1.id, atualizado: '2026-12-18 11:05' }));
a = await assin('compra:ord-4');
ok(r.json.resultado === 'ativada' && a.plano === 'vitalicio' && a.fim === null, 'Kiwify: Pix pago de R$ 197,36 (pagamento único) vira vitalício');
r = await kiw(kPedido({ evento: null, status: 'refused', pedido: 'ord-5', semAssinatura: true, atualizado: '2026-12-18 12:00' }));
ok(r.json.resultado === 'sem_assinatura', 'Kiwify: aviso só com order_status (recusado) também é entendido');
r = await kiw(kPedido({ pedido: 'ord-t', assinatura: 'ksub-t', email: 'cliente@example.com', atualizado: '2026-12-18 12:30' }));
ok(r.json.resultado === 'teste' && !(await assin('assinatura:ksub-t')), 'Kiwify: teste com e-mail @example.com também não cria plano');
r = await kiw({ id: 'cart-1', status: 'abandoned', email: 'x@y.com', product_name: 'Plantão na UPA' });
ok(r.status === 200 && r.json.resultado === 'ignorado', 'Kiwify: carrinho abandonado é ignorado');

// chave nova do Supabase (sb_secret_...): vai só no cabeçalho apikey
pedidos.length = 0;
r = await kiw(kPedido({ pedido: 'ord-6', assinatura: 'ksub-6', atualizado: '2026-12-18 13:00' }), { env: amb({ SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_teste' }) });
ok(r.status === 200 && pedidos[0].apikey === 'sb_secret_teste' && pedidos[0].auth === null, 'chave nova (sb_secret) vai só no apikey');
pedidos.length = 0;
await kiw(kPedido({ pedido: 'ord-7', assinatura: 'ksub-7', atualizado: '2026-12-18 13:05' }));
ok(pedidos[0].auth === 'Bearer ' + CHAVE, 'chave antiga (JWT) vai no apikey e no Authorization');

const regs = await su(`select provedor, tipo, resultado from public.eventos_pagamento`);
ok(regs.length >= 20 && regs.every(x => x.resultado !== 'processando'), `registro de avisos completo (${regs.length} avisos)`);

srv.close();
console.log(falhou ? `${falhou} FALHA(S)` : 'TUDO OK');
process.exit(falhou ? 1 : 0);
