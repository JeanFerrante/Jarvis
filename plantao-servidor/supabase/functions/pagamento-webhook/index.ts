// Plantão na UPA · pagamento-webhook (Supabase Edge Function)
//
// Recebe os avisos de pagamento da Hotmart (webhook versão 2.0.0), confere que vieram mesmo de lá e
// grava o plano da pessoa com a função registrar_pagamento (migração 0002). A Hotmart é a plataforma
// escolhida; o caminho da Kiwify fica pronto, mas só funciona se KIWIFY_TOKEN for configurado.
// Um arquivo só, sem dependências: dá para colar no editor de funções do painel do Supabase.
//
// Segredos (Supabase → Edge Functions → Secrets). Nunca no repositório:
//   HOTMART_HOTTOK  o "hottok" da sua conta Hotmart (Ferramentas → Webhook → Autenticação)
//   KIWIFY_TOKEN    só se um dia trocar para a Kiwify (Apps → Webhooks). Sem ele, avisos da Kiwify são recusados.
//   PLANOS          opcional: JSON que acrescenta ou corrige códigos de oferta, plano ou produto, por
//                   exemplo {"abc123": "mensal"}. As três ofertas do lançamento já estão em OFERTAS,
//                   abaixo. Sem código conhecido, o plano sai do nome ("Mensal", "Anual",
//                   "Vitalício"), da periodicidade ou do preço.
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem em toda Edge Function.
//
// Publicar com a verificação de JWT DESLIGADA (a Hotmart não manda JWT):
//   supabase functions deploy pagamento-webhook --no-verify-jwt
// Endereço para cadastrar na Hotmart: https://<seu-projeto>.supabase.co/functions/v1/pagamento-webhook
// O botão de teste do webhook na Hotmart é reconhecido: responde "teste" e não cria plano (veja ehTeste).
// Passo a passo: plantao-servidor/LANCAMENTO.md (e docs/PLATAFORMA.md, seção 9).

export type Acao = 'ativar' | 'confirmar' | 'pendente' | 'falhou' | 'cancelar' | 'estornar' | 'atualizar' | 'ignorar';
export type Plano = 'mensal' | 'anual' | 'vitalicio';
export type Aviso = {
  provedor: 'hotmart' | 'kiwify';
  evento_id: string | null;
  tipo: string;
  acao: Acao;
  ref_externa: string | null;
  plano: Plano | null;
  email: string | null;
  conta: string | null;
  quando: string | null;
  fim: string | null;
  teste: boolean; // envio de teste do painel da plataforma: não cria nem muda plano
};
export type Ambiente = { get(nome: string): string | undefined };
export type Resultado = { resultado: string; assinatura: string | null; conta: string | null };
type Obj = Record<string, unknown>;

const LIMITE_CORPO = 512 * 1024;

// ---------------------------------------------------------------------------------- utilidades
const obj = (v: unknown): Obj => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const txt = (...vs: unknown[]): string | null => {
  for (const v of vs) {
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return null;
};
const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const iso = (d: Date): string | null => (Number.isNaN(d.getTime()) ? null : d.toISOString());
// Hotmart manda datas em milissegundos desde 1970
const deEpoch = (v: unknown): string | null => {
  const n = num(v);
  return n === null ? null : iso(new Date(n < 1e11 ? n * 1000 : n));
};
// Kiwify manda "AAAA-MM-DD HH:mm[:ss]" no horário de Brasília (ou ISO com fuso)
const deTexto = (v: unknown): string | null => {
  const t = txt(v);
  if (t === null) return null;
  if (/^\d{11,13}$/.test(t)) return deEpoch(t);
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d:\d\d(?::\d\d)?))?$/.exec(t) || null;
  if (m) return iso(new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] || '00:00'}${m[4] && m[4].length === 5 ? ':00' : ''}-03:00`));
  const br = /^(\d\d)\/(\d\d)\/(\d{4})(?: (\d\d:\d\d(?::\d\d)?))?$/.exec(t);
  if (br) return iso(new Date(`${br[3]}-${br[2]}-${br[1]}T${br[4] || '00:00'}${br[4] && br[4].length === 5 ? ':00' : ''}-03:00`));
  return /^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:?\d\d)$/.test(t) ? iso(new Date(t)) : null;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const conta = (...vs: unknown[]): string | null => {
  for (const v of vs) {
    const t = txt(v);
    if (t && UUID.test(t)) return t.toLowerCase();
  }
  return null;
};
// Envio de teste do painel: o comprador tem e-mail num domínio reservado para exemplos (RFC 2606 e
// 6761), que não existe para gente de verdade, ou o produto vem com código 0.
const DOMINIO_TESTE = /@(?:[^@\s]+\.)?(?:example\.(?:com|net|org)|example|test|invalid|localhost)$/i;
export const ehTeste = (email: string | null, produto: string | null = null): boolean =>
  (!!email && DOMINIO_TESTE.test(email)) || produto === '0';
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ---------------------------------------------------------------------------------- plano
const RE = {
  vitalicio: /vitalici|lifetime|para sempre/,
  anual: /\banual\b|\bannual\b|\byearly\b|\banuidade\b|\b12 meses\b|\b1 ano\b|\bum ano\b/,
  mensal: /\bmensal\b|\bmonthly\b|\bmensalidade\b|\b1 mes\b|\bum mes\b|\bpor mes\b/
};
const porNome = (nome: string | null): Plano | null => {
  if (!nome) return null;
  const n = semAcento(nome);
  if (RE.vitalicio.test(n)) return 'vitalicio';
  const a = RE.anual.test(n), m = RE.mensal.test(n);
  return a && !m ? 'anual' : m && !a ? 'mensal' : null;
};
const porPeriodo = (v: unknown): Plano | null => {
  const t = txt(v);
  if (t === null) return null;
  const n = Number(t);
  if (Number.isFinite(n)) return n === 1 || (n >= 28 && n <= 31) ? 'mensal' : n === 12 || (n >= 360 && n <= 366) ? 'anual' : null;
  const s = semAcento(t);
  if (/month|mensal|mes$/.test(s)) return 'mensal';
  if (/year|annual|anual|ano$/.test(s)) return 'anual';
  return null;
};
export type Pistas = {
  assinatura: boolean;
  codigos: (string | null)[];
  nomes: (string | null)[];
  periodos: unknown[];
  valor: number | null;
};
// Ordem: tabela PLANOS → nome do plano/oferta/produto → periodicidade → preço → padrão.
// Na dúvida, dá o plano MENOR (nunca o vitalício por engano numa assinatura).
export function descobrePlano(p: Pistas, mapa: Record<string, string>): Plano {
  for (const c of [...p.codigos, ...p.nomes]) {
    if (!c) continue;
    const v = mapa[c] ?? mapa[c.toLowerCase()];
    if (v === 'mensal' || v === 'anual' || v === 'vitalicio') return v;
  }
  for (const n of p.nomes) {
    const v = porNome(n);
    if (v && !(v === 'vitalicio' && p.assinatura)) return v;
  }
  for (const x of p.periodos) {
    const v = porPeriodo(x);
    if (v) return v;
  }
  if (p.valor !== null && p.valor > 0) {
    // Último recurso, pelos preços de 22/12/2026 (mensal R$ 17,42, anual R$ 123,47, vitalício R$ 197,36), com
    // folga para cupom e parcelamento com juros. Antes dele vêm a oferta e o nome do plano, que decidem as
    // compras de verdade (inclusive as feitas nos preços antigos).
    if (p.valor <= 50) return 'mensal';
    if (p.valor <= 160 || p.assinatura) return 'anual';
    return 'vitalicio';
  }
  return p.assinatura ? 'mensal' : 'vitalicio';
}
export function lePlanos(json: string | undefined): Record<string, string> {
  if (!json) return {};
  try {
    const o = JSON.parse(json);
    return o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, string>) : {};
  } catch {
    console.error('PLANOS não é um JSON válido; usando nome, periodicidade e preço.');
    return {};
  }
}
// Ofertas da Hotmart do lançamento (o "off=" de cada link de checkout em plantao/js/config.js).
// Não é segredo: o código aparece no próprio link de pagamento.
export const OFERTAS: Record<string, Plano> = {
  '5zsbpic5': 'mensal', // Q109049723F · Assinatura, plano Mensal (R$ 17,42)
  '3n24s3pp': 'anual', // Q109049723F · Assinatura, plano Anual (R$ 123,47)
  'j9vhvxp4': 'vitalicio' // G109051937C · Vitalício (R$ 197,36)
};
const precisaPlano = (a: Acao) => a === 'ativar' || a === 'confirmar' || a === 'pendente' || a === 'atualizar';

// ---------------------------------------------------------------------------------- Hotmart (webhook 2.0.0)
const HOTMART: Record<string, Acao> = {
  PURCHASE_APPROVED: 'ativar',
  PURCHASE_COMPLETE: 'confirmar', // fim da garantia: confirma o que já foi aprovado
  PURCHASE_BILLET_PRINTED: 'pendente',
  PURCHASE_CANCELED: 'falhou', // recusado ou cancelado antes de pagar
  PURCHASE_EXPIRED: 'falhou',
  PURCHASE_REFUNDED: 'estornar',
  PURCHASE_CHARGEBACK: 'estornar',
  SUBSCRIPTION_CANCELLATION: 'cancelar',
  SWITCH_PLAN: 'atualizar',
  UPDATE_SUBSCRIPTION_CHARGE_DATE: 'atualizar'
  // PURCHASE_PROTEST (pedido de reembolso aberto), PURCHASE_DELAYED (atraso), carrinho abandonado e
  // outros: só ficam no registro. Se o reembolso sair, vem PURCHASE_REFUNDED; se o atraso não for
  // pago, o acesso acaba sozinho no fim do período.
};
export function hotmart(raw: Obj, mapa: Record<string, string>): Aviso {
  const tipo = txt(raw.event) || 'desconhecido';
  const d = obj(raw.data);
  const compra = obj(d.purchase);
  const sub = obj(d.subscription);
  const assinante = d.subscriber ? obj(d.subscriber) : obj(sub.subscriber);
  const planos = Array.isArray(d.plans) ? (d.plans as unknown[]).map(obj) : [];
  const atual = planos.find(p => p.current === true);
  const plano = atual || obj(sub.plan);
  const produto = d.product ? obj(d.product) : obj(sub.product);
  const oferta = obj(compra.offer);
  const preco = obj(compra.price);
  const precoCheio = obj(compra.full_price);
  const codAssinatura = txt(assinante.code, sub.subscriber_code);
  const transacao = txt(compra.transaction);
  const acao = HOTMART[tipo] || 'ignorar';
  const moeda = txt(preco.currency_value, precoCheio.currency_value);
  const valor = moeda && moeda !== 'BRL' ? null : num(preco.value ?? precoCheio.value);
  const email = txt(obj(d.buyer).email, assinante.email, obj(sub.user).email);
  return {
    provedor: 'hotmart',
    evento_id: txt(raw.id),
    tipo,
    acao,
    ref_externa: codAssinatura ? 'assinatura:' + codAssinatura : transacao ? 'compra:' + transacao : null,
    plano: precisaPlano(acao)
      ? descobrePlano({
          assinatura: !!codAssinatura,
          codigos: [txt(oferta.code), txt(obj(atual?.offer).key, obj(atual?.offer).code), txt(plano.id), txt(produto.id)],
          nomes: [txt(plano.name), txt(oferta.name), txt(produto.name)],
          periodos: [plano.recurrence_period, plano.periodicity, plano.frequency],
          valor
        }, mapa)
      : null,
    email,
    conta: conta(obj(compra.origin).xcod, obj(compra.origin).sck),
    quando: deEpoch(raw.creation_date),
    fim: deEpoch(compra.date_next_charge ?? d.date_next_charge ?? sub.date_next_charge),
    teste: ehTeste(email, txt(produto.id))
  };
}

// ---------------------------------------------------------------------------------- Kiwify
const KIWIFY: Record<string, Acao> = {
  order_approved: 'ativar',
  subscription_renewed: 'ativar',
  billet_created: 'pendente',
  pix_created: 'pendente',
  order_rejected: 'falhou',
  order_refunded: 'estornar',
  chargeback: 'estornar',
  subscription_canceled: 'cancelar',
  subscription_plan_changed: 'atualizar'
  // subscription_late (atraso), testes grátis e carrinho abandonado: só ficam no registro.
};
const KIWIFY_STATUS: Record<string, Acao> = {
  paid: 'ativar', waiting_payment: 'pendente', refused: 'falhou', refunded: 'estornar', chargedback: 'estornar'
};
export function kiwify(raw: Obj, mapa: Record<string, string>): Aviso {
  const evento = txt(raw.webhook_event_type);
  const status = txt(raw.order_status);
  const tipo = evento || (status ? 'order_status:' + status : txt(raw.status) || 'desconhecido');
  const acao = (evento ? KIWIFY[evento] : status ? KIWIFY_STATUS[status] : undefined) || 'ignorar';
  const sub = obj(raw.Subscription);
  const troca = obj(raw.plan_change);
  const plano = raw.plan_change ? obj(troca.new_plan) : obj(sub.plan);
  const produto = obj(raw.Product);
  const pedido = txt(raw.order_id);
  const idAssinatura = txt(raw.subscription_id, sub.id);
  const rastreio = obj(raw.TrackingParameters);
  const centavos = num(obj(raw.Commissions).charge_amount ?? raw.product_base_price);
  const quando = deTexto(raw.updated_at) || deTexto(raw.approved_date) || deTexto(raw.created_at);
  // a Kiwify não manda um id por aviso: pedido + tipo + hora identifica o reenvio do mesmo aviso
  const base = pedido || idAssinatura;
  const email = txt(obj(raw.Customer).email);
  return {
    provedor: 'kiwify',
    evento_id: base ? [base, tipo, txt(raw.updated_at, raw.approved_date, raw.created_at) || ''].join(':') : null,
    tipo,
    acao,
    ref_externa: idAssinatura ? 'assinatura:' + idAssinatura : pedido ? 'compra:' + pedido : null,
    plano: precisaPlano(acao)
      ? descobrePlano({
          assinatura: !!idAssinatura,
          codigos: [txt(produto.product_offer_id), txt(plano.id), txt(produto.product_id)],
          nomes: [txt(plano.name), txt(produto.product_offer_name), txt(produto.product_name)],
          periodos: [plano.frequency, plano.recurrence, plano.periodicity, plano.interval],
          valor: centavos === null ? null : centavos / 100
        }, mapa)
      : null,
    email,
    conta: conta(rastreio.sck, rastreio.src, rastreio.s1),
    quando,
    fim: deTexto(sub.next_payment),
    teste: ehTeste(email)
  };
}

// ---------------------------------------------------------------------------------- conferência
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
// new Uint8Array(...) copia para um ArrayBuffer comum (aceito por qualquer versão do TypeScript)
const bytes = (t: string | Uint8Array) => new Uint8Array(typeof t === 'string' ? enc.encode(t) : t);
async function sha256(t: string | Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(t)));
}
// compara pelo hash, para o tempo da resposta não revelar o segredo
export async function iguais(a: string | null, b: string): Promise<boolean> {
  if (a === null) return false;
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let dif = 0;
  for (let i = 0; i < x.length; i++) dif |= x[i] ^ y[i];
  return dif === 0;
}
export async function hmacSha1(segredo: string, dados: string | Uint8Array): Promise<string> {
  const k = await crypto.subtle.importKey('raw', bytes(segredo), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, bytes(dados)));
}

// ---------------------------------------------------------------------------------- banco
export async function chamaBanco(env: Ambiente, a: Aviso): Promise<Resultado> {
  const url = env.get('SUPABASE_URL');
  const chave = env.get('SUPABASE_SERVICE_ROLE_KEY') || env.get('CHAVE_SERVICO');
  if (!url || !chave) throw new Error('SUPABASE_URL ou a chave de serviço não estão disponíveis');
  const h: Record<string, string> = { 'content-type': 'application/json', apikey: chave };
  if (!chave.startsWith('sb_')) h.authorization = 'Bearer ' + chave; // chave antiga (JWT)
  const r = await fetch(url.replace(/\/$/, '') + '/rest/v1/rpc/registrar_pagamento', {
    method: 'POST',
    headers: h,
    body: JSON.stringify({
      p_provedor: a.provedor, p_evento_id: a.evento_id, p_tipo: a.tipo, p_acao: a.acao, p_ref_externa: a.ref_externa,
      p_plano: a.plano, p_email: a.email, p_conta: a.conta, p_quando: a.quando, p_fim: a.fim
    })
  });
  if (!r.ok) throw new Error(`banco respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const linhas = await r.json();
  return (Array.isArray(linhas) ? linhas[0] : linhas) as Resultado;
}

// ---------------------------------------------------------------------------------- servidor
const resposta = (status: number, corpo: Obj) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

export async function trata(req: Request, env: Ambiente, banco = chamaBanco): Promise<Response> {
  if (req.method === 'GET') return resposta(200, { ok: true, servico: 'pagamento-webhook' });
  if (req.method !== 'POST') return resposta(405, { erro: 'use POST' });
  const corpo = new Uint8Array(await req.arrayBuffer());
  if (corpo.length > LIMITE_CORPO) return resposta(413, { erro: 'aviso grande demais' });
  const texto = new TextDecoder().decode(corpo);

  // de onde veio: o cabeçalho da Hotmart ou a assinatura da Kiwify no endereço
  const hottok = req.headers.get('x-hotmart-hottok');
  const assinatura = new URL(req.url).searchParams.get('signature');
  let provedor: 'hotmart' | 'kiwify';
  let json: unknown;
  const leJson = () => {
    try { json = JSON.parse(texto); return true; } catch { return false; }
  };
  if (hottok !== null) {
    const segredo = env.get('HOTMART_HOTTOK');
    if (!segredo) return resposta(500, { erro: 'HOTMART_HOTTOK não configurado' });
    if (!(await iguais(hottok, segredo))) return resposta(401, { erro: 'hottok não confere' });
    provedor = 'hotmart';
    if (!leJson()) return resposta(400, { erro: 'corpo não é JSON: use o webhook versão 2.0.0' });
  } else if (assinatura !== null) {
    const segredo = env.get('KIWIFY_TOKEN');
    if (!segredo) return resposta(500, { erro: 'KIWIFY_TOKEN não configurado' });
    const dada = assinatura.trim().toLowerCase();
    let ok = await iguais(dada, await hmacSha1(segredo, corpo));
    // algumas integrações assinam o JSON reescrito, não o corpo cru: aceita os dois
    if (!ok && leJson()) ok = await iguais(dada, await hmacSha1(segredo, JSON.stringify(json)));
    if (!ok) return resposta(401, { erro: 'assinatura não confere' });
    provedor = 'kiwify';
    if (json === undefined && !leJson()) return resposta(400, { erro: 'corpo não é JSON' });
  } else {
    return resposta(401, { erro: 'aviso sem identificação da Hotmart ou da Kiwify' });
  }
  if (json === null || typeof json !== 'object' || Array.isArray(json)) return resposta(400, { erro: 'esperava um objeto JSON' });

  const mapa = { ...OFERTAS, ...lePlanos(env.get('PLANOS')) };
  const aviso = provedor === 'hotmart' ? hotmart(json as Obj, mapa) : kiwify(json as Obj, mapa);
  if (!aviso.evento_id) aviso.evento_id = 'sha256:' + hex(await sha256(corpo));
  // Envio de teste do painel: vai até o banco (confere a ligação toda), mas só fica no registro de
  // avisos, sem criar nem mudar plano. A resposta diz o que um aviso igual de verdade faria.
  let seria: Obj | null = null;
  if (aviso.teste) {
    seria = { acao: aviso.acao, plano: aviso.plano };
    Object.assign(aviso, {
      evento_id: 'teste:' + aviso.evento_id, tipo: 'teste:' + aviso.tipo, acao: 'ignorar',
      ref_externa: null, plano: null, email: null, conta: null, fim: null
    });
  }
  try {
    const r = await banco(env, aviso);
    // registro sem dado pessoal: nada de e-mail nem nome
    console.log(JSON.stringify({ provedor, tipo: aviso.tipo, acao: aviso.acao, plano: aviso.plano, ref: aviso.ref_externa, resultado: r && r.resultado }));
    if (seria) return resposta(200, { ok: true, resultado: 'teste', seria, banco: r ? r.resultado : null });
    return resposta(200, { ok: true, resultado: r ? r.resultado : null });
  } catch (e) {
    console.error('pagamento-webhook:', e instanceof Error ? e.message : e);
    // 500: a plataforma tenta de novo mais tarde
    return resposta(500, { erro: 'não deu para gravar agora' });
  }
}

type DenoMin = { serve(f: (r: Request) => Response | Promise<Response>): unknown; env: Ambiente };
const D = (globalThis as { Deno?: DenoMin }).Deno;
if (D && typeof D.serve === 'function') D.serve(req => trata(req, D.env));
