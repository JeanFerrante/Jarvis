#!/usr/bin/env node
// Plantão na UPA · liga o Supabase sozinho, pela Management API (api.supabase.com).
//
// O que faz, nesta ordem. Pode rodar de novo quantas vezes quiser: o que já está pronto é pulado.
//   1. acha o projeto "plantao-na-upa" (ou cria, em São Paulo: sa-east-1) e espera ele ficar no ar;
//   2. cria as tabelas e funções do banco (migrações 0001 a 0003), só as que ainda faltam;
//   3. publica a função pagamento-webhook com a verificação de JWT desligada (a Hotmart não manda JWT);
//   4. ajusta o login: endereço do site, páginas de volta e, sem SMTP próprio, cadastro sem e-mail de
//      confirmação (o e-mail padrão do Supabase só entrega para a equipe do projeto);
//   5. preenche supabaseUrl e supabaseChave (a chave PÚBLICA) em plantao/js/config.js;
//   6. diz o que falta: o hottok da Hotmart e o cadastro do webhook.
//
// Uso (Node 20 ou mais novo, sem instalar nada), nesta pasta:
//   node configurar_supabase.mjs                     faz tudo
//   node configurar_supabase.mjs --verificar         só mostra a situação e os últimos avisos de pagamento
//   node configurar_supabase.mjs --ligar-cobranca    passa a exigir plano (só depois do teste da Hotmart)
//   node configurar_supabase.mjs --desligar-cobranca volta a deixar todo mundo jogar
// Opções: --projeto NOME   --site URL (com domínio próprio)   --regiao sa-east-1   --config CAMINHO
//         --confirmar-email   pede confirmação por e-mail no cadastro (só depois de ligar um SMTP próprio)
//
// Token: variável SUPABASE_ACCESS_TOKEN (supabase.com → Account → Access Tokens). Numa sessão do
// Claude Code na nuvem, o token fica nos segredos de rede do ambiente para api.supabase.com e o proxy
// coloca ele sozinho; o script manda um valor de mentira no lugar.
// Opcional, só no seu computador: HOTMART_HOTTOK no ambiente grava o segredo direto na função.
// Nada secreto é impresso nem gravado em arquivo: nem o token, nem a service_role, nem a senha do banco.

import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// O fetch do Node só usa o proxy da sessão (HTTPS_PROXY) com NODE_USE_ENV_PROXY=1: roda de novo assim.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' }
  });
  process.exit(r.status ?? 1);
}

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opc = (n, padrao) => {
  const i = args.indexOf('--' + n);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : padrao;
};
const tem = n => args.includes('--' + n);

const API = (process.env.SUPABASE_API || 'https://api.supabase.com').replace(/\/+$/, '');
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN || 'sbp_' + '0'.repeat(40);
const NOME = opc('projeto', 'plantao-na-upa');
const REGIAO = opc('regiao', 'sa-east-1');
const SITE = opc('site', 'https://jeanferrante.github.io/Jarvis/plantao/').replace(/\/*$/, '/');
const CONFIG = path.resolve(opc('config', path.join(AQUI, '..', 'plantao', 'js', 'config.js')));
const MIGRACOES = path.join(AQUI, 'supabase', 'migrations');
const FUNCAO = path.join(AQUI, 'supabase', 'functions', 'pagamento-webhook', 'index.ts');
const SLUG = 'pagamento-webhook';
const PAUSA = Number(process.env.PAUSA_MS || 10000); // entre uma olhada e outra enquanto o projeto sobe

// Cada migração e o que só existe depois dela (para não rodar de novo à toa): uma tabela (marca)
// ou uma consulta que responde ok (confere).
const MIGRACOES_LISTA = [
  { arquivo: '0001_plataforma.sql', marca: 'public.perfis' },
  { arquivo: '0002_pagamentos.sql', marca: 'public.eventos_pagamento' },
  {
    arquivo: '0003_notas_0_a_100.sql',
    descricao: 'a nova conferência do ranking',
    confere: `select coalesce(obj_description(to_regprocedure('public.finalizar_partida(uuid,integer,integer,integer,integer,integer,integer)'), 'pg_proc'), '') like 'notas de 0 a 100%' as ok`
  }
];

const dorme = ms => new Promise(r => setTimeout(r, ms));
const passo = t => console.log('\n› ' + t);
const info = t => console.log('  ' + t);
class Falha extends Error {}

async function api(metodo, caminho, corpo, { aceita = [] } = {}) {
  const headers = { Authorization: 'Bearer ' + TOKEN, Accept: 'application/json' };
  let body;
  if (corpo instanceof FormData) body = corpo;
  else if (corpo !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(corpo); }
  let r;
  for (let tentativa = 1; ; tentativa++) {
    try {
      r = await fetch(API + caminho, { method: metodo, headers, body });
    } catch (e) {
      if (tentativa < 4) { await dorme(1500 * tentativa); continue; }
      throw new Falha(`sem conexão com ${API} (${(e.cause && e.cause.code) || e.message}). ` +
        'Numa sessão na nuvem: o segredo de rede para api.supabase.com foi salvo e a sessão é nova?');
    }
    if ((r.status === 429 || r.status >= 500) && tentativa < 4) { await dorme(3000 * tentativa); continue; }
    break;
  }
  const texto = await r.text();
  let json = null;
  try { json = texto ? JSON.parse(texto) : null; } catch (e) { /* resposta sem JSON */ }
  if (!r.ok && !aceita.includes(r.status)) {
    const msg = (json && (json.message || json.error || json.msg)) || texto.slice(0, 300);
    const dica = r.status === 401 && API === 'https://api.supabase.com'
      ? '\n  O Supabase não aceitou o token. Ele precisa ser o da CONTA (Account → Access Tokens, começa com sbp_) e o' +
        '\n  segredo de rede precisa ter o valor "Bearer sbp_..." (um Bearer só). Um segredo salvo ou trocado depois' +
        '\n  de a sessão começar só vale numa sessão nova.'
      : '';
    const e = new Falha(`${metodo} ${caminho.split('?')[0]} → ${r.status}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}${dica}`);
    e.status = r.status;
    throw e;
  }
  return { status: r.status, json };
}

const sql = async (ref, query) => (await api('POST', `/v1/projects/${ref}/database/query`, { query })).json || [];
const refDe = p => p.ref || p.id;

// ------------------------------------------------------------------ 1. projeto
// Projeto já ligado ao site: o endereço gravado no config.js manda (o nome só vale para criar ou com --projeto).
async function refDoConfig() {
  try {
    const m = (await readFile(CONFIG, 'utf8')).match(/supabaseUrl\s*:\s*'https:\/\/([a-z0-9]{20})\.supabase\.co/);
    return m ? m[1] : null;
  } catch (e) { return null; }
}

async function achaProjeto() {
  const lista = (await api('GET', '/v1/projects')).json || [];
  const ref = opc('projeto') ? null : await refDoConfig();
  if (ref) {
    const p = lista.find(x => refDe(x) === ref);
    if (p) return p;
    throw new Falha(`o config.js aponta para o projeto ${ref}, que esta conta não encontra. Use --projeto NOME.`);
  }
  return lista.find(p => p.name === NOME) || null;
}

async function criaProjeto() {
  const orgs = (await api('GET', '/v1/organizations')).json || [];
  if (!orgs.length) throw new Falha('a conta não tem organização no Supabase: crie uma em supabase.com/dashboard e rode de novo.');
  const org = orgs.find(o => o.id === opc('org') || o.slug === opc('org')) || orgs[0];
  if (orgs.length > 1 && !opc('org')) info(`várias organizações; usando "${org.name}" (escolha outra com --org ID).`);
  // A senha do banco não é usada pelo site; fica só no Supabase. Para ver ou trocar: Project Settings → Database.
  const base = { name: NOME, db_pass: randomBytes(24).toString('base64url') };
  const tentativas = [
    { ...base, organization_id: org.id, region: REGIAO },
    { ...base, organization_slug: org.slug || org.id, region: REGIAO },
    { ...base, organization_slug: org.slug || org.id, region_selection: { type: 'specific', code: REGIAO } }
  ];
  let ultimo;
  for (const corpo of tentativas) {
    try {
      return (await api('POST', '/v1/projects', corpo)).json;
    } catch (e) {
      ultimo = e;
      if (e.status !== 400 && e.status !== 422) throw e; // só tenta o outro formato se o problema for o pedido
    }
  }
  throw ultimo;
}

async function esperaNoAr(ref) {
  for (let i = 0; i < 90; i++) {
    const p = (await api('GET', `/v1/projects/${ref}`)).json || {};
    if (p.status === 'ACTIVE_HEALTHY') return p;
    if (/PAUSED|INACTIVE/.test(p.status || '')) throw new Falha(`o projeto está pausado (${p.status}): reative no painel do Supabase.`);
    if (i % 3 === 0) info(`esperando o projeto subir (${p.status || '...'})`);
    await dorme(PAUSA);
  }
  throw new Falha('o projeto demorou demais para subir; rode de novo daqui a pouco.');
}

// ------------------------------------------------------------------ 2. banco
async function existe(ref, tabela) {
  const r = await sql(ref, `select to_regclass('${tabela}') is not null as ok`);
  return !!(r[0] && r[0].ok);
}

async function aplicada(ref, m) {
  if (m.marca) return existe(ref, m.marca);
  const r = await sql(ref, m.confere);
  return !!(r[0] && r[0].ok);
}

async function aplicaMigracoes(ref) {
  for (const m of MIGRACOES_LISTA) {
    if (await aplicada(ref, m)) { info(`${m.arquivo}: já aplicada`); continue; }
    await sql(ref, await readFile(path.join(MIGRACOES, m.arquivo), 'utf8'));
    if (!(await aplicada(ref, m))) throw new Falha(`${m.arquivo} rodou, mas ${m.marca || m.descricao} não apareceu.`);
    info(`${m.arquivo}: aplicada`);
  }
  const aj = (await sql(ref, 'select exigir_plano, demo_meio_plantao from public.ajustes where id'))[0] || {};
  info(`cobrança ${aj.exigir_plano ? 'LIGADA (exige plano)' : 'desligada (todo mundo joga)'}; meio plantão grátis: ${aj.demo_meio_plantao ? 'sim' : 'não'}`);
}

// ------------------------------------------------------------------ 3. função do webhook
async function publicaFuncao(ref) {
  const codigo = await readFile(FUNCAO, 'utf8');
  const form = new FormData();
  form.append('metadata', JSON.stringify({ entrypoint_path: 'index.ts', name: SLUG, verify_jwt: false }));
  form.append('file', new Blob([codigo], { type: 'application/typescript' }), 'index.ts');
  try {
    await api('POST', `/v1/projects/${ref}/functions/deploy?slug=${SLUG}`, form);
  } catch (e) {
    if (e.status !== 404 && e.status !== 400) throw e;
    // caminho antigo da API: criar ou atualizar mandando o código como texto
    info('publicação por arquivos recusada; usando o caminho antigo da API.');
    const ja = await api('GET', `/v1/projects/${ref}/functions/${SLUG}`, undefined, { aceita: [404] });
    if (ja.status === 404) await api('POST', `/v1/projects/${ref}/functions`, { slug: SLUG, name: SLUG, body: codigo, verify_jwt: false });
    else await api('PATCH', `/v1/projects/${ref}/functions/${SLUG}`, { body: codigo, verify_jwt: false });
  }
  // garante a verificação de JWT desligada, qualquer que tenha sido o caminho
  await api('PATCH', `/v1/projects/${ref}/functions/${SLUG}`, { verify_jwt: false });
  const f = (await api('GET', `/v1/projects/${ref}/functions/${SLUG}`)).json || {};
  if (f.verify_jwt) throw new Falha('a função ficou com verify_jwt ligado; desligue em Edge Functions → pagamento-webhook → Details.');
  info(`função publicada (versão ${f.version ?? '?'}, ${f.status || 'ativa'}), verificação de JWT desligada`);
}

async function segredos(ref) {
  if (process.env.HOTMART_HOTTOK) {
    await api('POST', `/v1/projects/${ref}/secrets`, [{ name: 'HOTMART_HOTTOK', value: process.env.HOTMART_HOTTOK }]);
    info('HOTMART_HOTTOK gravado na função (valor não mostrado).');
  }
  const nomes = ((await api('GET', `/v1/projects/${ref}/secrets`)).json || []).map(s => s.name);
  return { hottok: nomes.includes('HOTMART_HOTTOK'), planos: nomes.includes('PLANOS') };
}

// ------------------------------------------------------------------ 4. login
async function ajustaLogin(ref) {
  const atual = (await api('GET', `/v1/projects/${ref}/config/auth`)).json || {};
  const smtpProprio = !!atual.smtp_host;
  const lista = new Set(String(atual.uri_allow_list || '').split(',').map(s => s.trim()).filter(Boolean));
  [SITE + '**', 'http://localhost:8000/**', 'http://127.0.0.1:8000/**'].forEach(u => lista.add(u));
  const mudar = { site_url: SITE, uri_allow_list: [...lista].join(','), external_email_enabled: true };
  // Sem SMTP próprio, o Supabase só manda e-mail para a equipe do projeto (e poucos por hora): pedir
  // confirmação travaria todo cadastro por e-mail. Com SMTP próprio, ou com --confirmar-email, pede.
  mudar.mailer_autoconfirm = !(smtpProprio || tem('confirmar-email'));
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    Object.assign(mudar, { external_google_enabled: true, external_google_client_id: process.env.GOOGLE_CLIENT_ID, external_google_secret: process.env.GOOGLE_CLIENT_SECRET });
  }
  await api('PATCH', `/v1/projects/${ref}/config/auth`, mudar);
  info(`site ${SITE}; volta permitida para ${SITE}** (e localhost:8000 para testes)`);
  info(mudar.mailer_autoconfirm
    ? 'cadastro por e-mail sem confirmação (sem SMTP próprio). Ligue um SMTP e rode com --confirmar-email.'
    : 'cadastro por e-mail pede confirmação (SMTP próprio ligado).');
  const google = mudar.external_google_enabled || atual.external_google_enabled;
  info(google ? 'login com Google: ligado' : 'login com Google: ainda não (precisa do cliente OAuth do Google; veja LANCAMENTO.md)');
  return { smtpProprio, google: !!google };
}

// ------------------------------------------------------------------ 5. config.js
async function chavePublica(ref) {
  const chaves = (await api('GET', `/v1/projects/${ref}/api-keys`)).json || [];
  // só as públicas: a "anon" antiga (JWT) ou a nova "publishable". Nunca a service_role / secret.
  const anon = chaves.find(k => k.name === 'anon' && k.api_key && !/secret|service/i.test(k.type || ''));
  const pub = chaves.find(k => k.type === 'publishable' && k.api_key);
  const k = anon || pub;
  if (!k) throw new Falha('não achei a chave pública (anon/publishable) do projeto.');
  if (/service_role|sb_secret_/.test(k.api_key) || JSON.stringify(k).includes('"role":"service_role"')) throw new Falha('a chave escolhida não é pública; parei.');
  return k.api_key;
}

async function gravaConfig(url, chave, google) {
  let s = await readFile(CONFIG, 'utf8');
  const troca = (campo, valor) => {
    const re = new RegExp(`(${campo}\\s*:\\s*)'[^']*'`);
    if (!re.test(s)) throw new Falha(`não achei ${campo} em ${CONFIG}`);
    s = s.replace(re, `$1'${valor}'`);
  };
  troca('supabaseUrl', url);
  troca('supabaseChave', chave);
  // botão do Google na página de entrar: só aparece com o Google ligado no Supabase
  if (/google\s*:\s*(true|false)/.test(s)) s = s.replace(/(google\s*:\s*)(true|false)/, `$1${google ? 'true' : 'false'}`);
  await writeFile(CONFIG, s);
  info(`${path.relative(process.cwd(), CONFIG) || CONFIG}: supabaseUrl e supabaseChave preenchidos; botão do Google ${google ? 'visível' : 'escondido até ligar o Google'}`);
}

// ------------------------------------------------------------------ verificar e interruptor
async function mostraAvisos(ref) {
  const ev = await sql(ref, `select provedor, tipo, acao, resultado, to_char(recebido_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') as quando
    from public.eventos_pagamento order by id desc limit 10`);
  if (!ev.length) { info('nenhum aviso de pagamento recebido ainda.'); return ev; }
  info('últimos avisos de pagamento (mais novo primeiro):');
  ev.forEach(e => info(`  ${e.quando}  ${e.provedor}  ${e.tipo}  → ${e.acao} / ${e.resultado}`));
  const ass = (await sql(ref, `select plano, count(*)::int n from public.assinaturas
    where status in ('ativa','cancelada') and (fim is null or fim > now()) group by plano order by plano`));
  info('planos valendo agora: ' + (ass.length ? ass.map(a => `${a.plano} ${a.n}`).join(', ') : 'nenhum'));
  return ev;
}

async function interruptor(ref, ligar) {
  if (ligar) {
    const ev = await sql(ref, `select count(*)::int n from public.eventos_pagamento where provedor = 'hotmart'`);
    if (!(ev[0] && ev[0].n) && !tem('mesmo-sem-teste')) {
      throw new Falha('nenhum aviso da Hotmart chegou ainda. Faça o "Enviar teste" no webhook da Hotmart antes ' +
        '(ou rode com --mesmo-sem-teste se tiver certeza).');
    }
  }
  await sql(ref, `update public.ajustes set exigir_plano = ${ligar ? 'true' : 'false'} where id`);
  info(ligar ? 'cobrança LIGADA: sem plano, só o meio plantão grátis (1 por navegador).' : 'cobrança desligada: todo mundo joga.');
}

// ------------------------------------------------------------------ principal
async function principal() {
  console.log(`Plantão na UPA · Supabase (${API === 'https://api.supabase.com' ? 'api.supabase.com' : API})`);
  passo(`projeto ${opc('projeto') || !(await refDoConfig()) ? `"${NOME}"` : `do config.js (${await refDoConfig()})`}`);
  let p = await achaProjeto();
  if (!p && (tem('verificar') || tem('ligar-cobranca') || tem('desligar-cobranca'))) throw new Falha(`não existe projeto "${NOME}". Rode sem opções para criar.`);
  if (!p) { info(`não existe; criando em ${REGIAO}...`); p = await criaProjeto(); }
  const ref = refDe(p);
  p = await esperaNoAr(ref);
  const URL_PROJETO = `https://${ref}.supabase.co`;
  info(`no ar: ${URL_PROJETO}`);

  if (tem('ligar-cobranca') || tem('desligar-cobranca')) {
    passo('cobrança');
    await interruptor(ref, tem('ligar-cobranca'));
    return;
  }
  if (tem('verificar')) {
    passo('banco');
    await aplicaMigracoes(ref).catch(e => info('banco: ' + e.message));
    passo('função e segredos');
    const f = (await api('GET', `/v1/projects/${ref}/functions/${SLUG}`, undefined, { aceita: [404] }));
    info(f.status === 404 ? 'função pagamento-webhook: NÃO publicada' : `função pagamento-webhook: versão ${f.json.version ?? '?'}, verify_jwt ${f.json.verify_jwt ? 'LIGADO (errado)' : 'desligado'}`);
    const s = await segredos(ref);
    info(`HOTMART_HOTTOK: ${s.hottok ? 'configurado' : 'FALTA'}`);
    passo('pagamentos');
    await mostraAvisos(ref);
    return;
  }

  passo('banco: tabelas e funções');
  await aplicaMigracoes(ref);
  passo('função pagamento-webhook');
  await publicaFuncao(ref);
  const s = await segredos(ref);
  passo('login');
  const login = await ajustaLogin(ref);
  passo('site');
  await gravaConfig(URL_PROJETO, await chavePublica(ref), login.google);

  const webhook = `${URL_PROJETO}/functions/v1/${SLUG}`;
  console.log('\nPronto. O que falta (LANCAMENTO.md explica cada um):');
  const faltas = [];
  if (!s.hottok) faltas.push('Supabase → Edge Functions → Secrets: criar HOTMART_HOTTOK com o hottok da Hotmart (Ferramentas → Webhook).');
  faltas.push(`Hotmart → Ferramentas → Webhook (versão 2.0.0): URL ${webhook} e os eventos de compra e assinatura; depois "Enviar teste".`);
  faltas.push('Conferir o teste: node configurar_supabase.mjs --verificar (o aviso aparece como "teste:PURCHASE_...").');
  faltas.push('Commit e push do plantao/js/config.js (o site passa a mostrar os botões de compra).');
  faltas.push('Ligar a cobrança: node configurar_supabase.mjs --ligar-cobranca');
  if (!login.google) faltas.push('Login com Google (opcional, recomendado): cliente OAuth no Google Cloud, colado em Authentication → Providers → Google.');
  if (!login.smtpProprio) faltas.push('E-mails de conta (recuperar senha): SMTP próprio (Resend ou Brevo) em Authentication → SMTP Settings.');
  faltas.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
  console.log(`\nURL do webhook: ${webhook}`);
}

principal().catch(e => {
  console.error('\nParou: ' + (e instanceof Falha ? e.message : (e && e.stack) || e));
  process.exit(1);
});
