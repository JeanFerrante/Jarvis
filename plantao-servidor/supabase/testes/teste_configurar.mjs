// Testes do configurar_supabase.mjs contra uma Management API falsa (servidor local + PGlite).
// O script de verdade roda como outro processo, apontado para cá com SUPABASE_API, e grava numa cópia
// do config.js. Confere: cria o projeto, aplica as migrações, publica a função sem verificação de JWT,
// ajusta o login, preenche só a chave pública, roda de novo sem refazer nada e liga/desliga a cobrança.
// Como rodar (nesta pasta):  npm i --no-save @electric-sql/pglite  &&  node teste_configurar.mjs
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';

let falhou = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) falhou++; };

const SCRIPT = new URL('../../configurar_supabase.mjs', import.meta.url).pathname;
const FUNCAO = fs.readFileSync(new URL('../functions/pagamento-webhook/index.ts', import.meta.url), 'utf8');
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-'));
const CONFIG = path.join(pasta, 'config.js');
// cópia do config.js de verdade, com o Supabase em branco (como antes de ligar)
fs.writeFileSync(CONFIG, fs.readFileSync(new URL('../../../plantao/js/config.js', import.meta.url), 'utf8')
  .replace(/(supabaseUrl\s*:\s*)'[^']*'/, "$1''").replace(/(supabaseChave\s*:\s*)'[^']*'/, "$1''"));

const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
`);

const REF = 'abcdefghijklmnopqrst';
const ANON = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.chave-anon';
const SERVICE = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.NAO-PODE-VAZAR';
const E = {
  projetos: [], criacoes: 0, olhadas: 0, funcao: null, segredos: {}, auth: { site_url: 'http://localhost:3000', uri_allow_list: '', mailer_autoconfirm: false },
  deployQuebrado: false, semToken: 0, pedidos: []
};

const srv = http.createServer(async (req, res) => {
  const partes = [];
  for await (const p of req) partes.push(p);
  const bruto = Buffer.concat(partes);
  const u = new URL(req.url, 'http://x');
  const rota = `${req.method} ${u.pathname}`;
  E.pedidos.push(rota);
  if (req.headers.authorization !== 'Bearer sbp_' + '0'.repeat(40)) E.semToken++;
  const manda = (st, o) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(o === undefined ? '' : JSON.stringify(o)); };
  const json = () => JSON.parse(bruto.toString() || 'null');
  try {
    const base = `/v1/projects/${REF}`;
    if (rota === 'GET /v1/projects') return manda(200, E.projetos);
    if (rota === 'GET /v1/organizations') return manda(200, [{ id: 'org-teste', slug: 'org-teste', name: 'Org de teste' }]);
    if (rota === 'POST /v1/projects') {
      const b = json();
      // esta API falsa só aceita organization_slug (para testar a segunda tentativa do script)
      if (!b.organization_slug) return manda(400, { message: 'organization_slug is required' });
      if (b.region !== 'sa-east-1' || !b.db_pass || b.db_pass.length < 20) return manda(400, { message: 'pedido ruim' });
      E.criacoes++;
      E.projetos.push({ id: REF, ref: REF, name: b.name, region: b.region, status: 'COMING_UP' });
      return manda(201, E.projetos.at(-1));
    }
    if (rota === `GET ${base}`) {
      const p = E.projetos[0];
      if (++E.olhadas > 2) p.status = 'ACTIVE_HEALTHY';
      return manda(200, p);
    }
    if (rota === `POST ${base}/database/query`) {
      const r = await db.exec(json().query);
      return manda(201, (r.at(-1) && r.at(-1).rows) || []);
    }
    if (rota === `POST ${base}/functions/deploy`) {
      if (E.deployQuebrado) return manda(404, { message: 'Not Found' });
      const fd = await new Request('http://x', { method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body: bruto }).formData();
      const meta = JSON.parse(fd.get('metadata'));
      const arq = fd.get('file');
      if (u.searchParams.get('slug') !== 'pagamento-webhook' || meta.entrypoint_path !== 'index.ts' || !arq || arq.name !== 'index.ts') return manda(400, { message: 'deploy ruim' });
      E.funcao = { slug: 'pagamento-webhook', version: (E.funcao?.version || 0) + 1, status: 'ACTIVE', verify_jwt: meta.verify_jwt !== false, codigo: await arq.text(), caminho: 'deploy' };
      return manda(201, E.funcao);
    }
    if (rota === `GET ${base}/functions/pagamento-webhook`) return E.funcao ? manda(200, E.funcao) : manda(404, { message: 'Not Found' });
    if (rota === `POST ${base}/functions`) {
      const b = json();
      E.funcao = { slug: b.slug, version: 1, status: 'ACTIVE', verify_jwt: b.verify_jwt !== false, codigo: b.body, caminho: 'antigo' };
      return manda(201, E.funcao);
    }
    if (rota === `PATCH ${base}/functions/pagamento-webhook`) {
      const b = json();
      if (!E.funcao) return manda(404, { message: 'Not Found' });
      if (b.body) Object.assign(E.funcao, { codigo: b.body, version: E.funcao.version + 1, caminho: 'antigo' });
      if ('verify_jwt' in b) E.funcao.verify_jwt = b.verify_jwt;
      return manda(200, E.funcao);
    }
    if (rota === `GET ${base}/secrets`) return manda(200, Object.keys(E.segredos).map(name => ({ name, value: 'digest' })));
    if (rota === `POST ${base}/secrets`) { json().forEach(s => { E.segredos[s.name] = s.value; }); return manda(201); }
    if (rota === `GET ${base}/config/auth`) return manda(200, E.auth);
    if (rota === `PATCH ${base}/config/auth`) { Object.assign(E.auth, json()); return manda(200, E.auth); }
    if (rota === `GET ${base}/api-keys`) return manda(200, [
      { name: 'anon', api_key: ANON, type: 'legacy' },
      { name: 'service_role', api_key: SERVICE, type: 'legacy' },
      { name: 'default', api_key: 'sb_publishable_teste', type: 'publishable' }
    ]);
    return manda(404, { message: 'rota falsa não existe: ' + rota });
  } catch (e) {
    return manda(500, { message: String(e.message || e) });
  }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${srv.address().port}`;

const roda = (args = [], env = {}) => new Promise(resolve => {
  const p = spawn(process.execPath, [SCRIPT, '--config', CONFIG, ...args], {
    env: { ...process.env, SUPABASE_API: env.SUPABASE_API || API, PAUSA_MS: '20', SUPABASE_ACCESS_TOKEN: '', ...env }
  });
  let saida = '';
  p.stdout.on('data', d => { saida += d; });
  p.stderr.on('data', d => { saida += d; });
  p.on('close', codigo => resolve({ codigo, saida }));
});
const tabela = async t => (await db.query(`select to_regclass('${t}') is not null as ok`)).rows[0].ok;
const marca0003 = async () => /^notas de 0 a 100/.test((await db.query(`select coalesce(obj_description(to_regprocedure('public.finalizar_partida(uuid,integer,integer,integer,integer,integer,integer)'), 'pg_proc'), '') as c`)).rows[0].c);

// ------------------------------------------------------------------ primeira vez: faz tudo
let r = await roda();
ok(r.codigo === 0, 'primeira rodada termina sem erro' + (r.codigo ? '\n' + r.saida : ''));
ok(E.criacoes === 1 && E.projetos[0].name === 'plantao-na-upa' && E.projetos[0].region === 'sa-east-1', 'cria o projeto plantao-na-upa em São Paulo (tentando o outro formato do pedido)');
ok(E.olhadas >= 3, 'espera o projeto ficar ACTIVE_HEALTHY antes de mexer');
ok(await tabela('public.perfis') && await tabela('public.eventos_pagamento') && await tabela('public.ajustes'), 'migrações 0001 e 0002 aplicadas no banco');
ok(await marca0003(), 'migração 0003 (notas de 0 a 100) aplicada no banco');
ok(E.funcao && E.funcao.caminho === 'deploy' && E.funcao.codigo === FUNCAO, 'função publicada pelo deploy com o index.ts de verdade');
ok(E.funcao && E.funcao.verify_jwt === false, 'função com verificação de JWT desligada');
ok(E.auth.site_url === 'https://jeanferrante.github.io/Jarvis/plantao/', 'login: endereço do site é o do plantao/');
ok(E.auth.uri_allow_list.split(',').includes('https://jeanferrante.github.io/Jarvis/plantao/**'), 'login: volta permitida para as páginas do plantao/');
ok(E.auth.mailer_autoconfirm === true, 'login: sem SMTP próprio, cadastro por e-mail sem confirmação');
const cfg = fs.readFileSync(CONFIG, 'utf8');
ok(cfg.includes(`supabaseUrl: 'https://${REF}.supabase.co'`) && cfg.includes(`supabaseChave: '${ANON}'`), 'config.js recebe a URL e a chave anon');
ok(!cfg.includes(SERVICE) && !r.saida.includes(SERVICE), 'a service_role não vai para o config.js nem aparece na tela');
ok(cfg.includes("vitalicio: 'https://pay.hotmart.com/G109051937C?off=j9vhvxp4'") && cfg.includes('testeGratis: 1'), 'o resto do config.js fica igual');
ok(cfg.includes('google: false'), 'sem Google ligado no Supabase, o botão do Google fica escondido');
ok(r.saida.includes(`https://${REF}.supabase.co/functions/v1/pagamento-webhook`), 'mostra a URL do webhook para a Hotmart');
ok(r.saida.includes('HOTMART_HOTTOK'), 'avisa que falta o hottok');
ok(E.semToken === 0, 'manda o token (de mentira, trocado pelo proxy) em todo pedido');

// ------------------------------------------------------------------ de novo: não refaz
const pedidosAntes = E.pedidos.length;
r = await roda();
ok(r.codigo === 0 && E.criacoes === 1, 'segunda rodada não cria outro projeto');
ok((r.saida.match(/já aplicada/g) || []).length === 3, 'segunda rodada não roda as migrações de novo');
ok(E.funcao.version === 2 && E.funcao.verify_jwt === false, 'segunda rodada republica a função (versão nova), ainda sem JWT');
ok(E.pedidos.length > pedidosAntes, '(conferência) a segunda rodada falou com a API');

// ------------------------------------------------------------------ verificar e cobrança
r = await roda(['--verificar']);
ok(r.codigo === 0 && /nenhum aviso de pagamento/.test(r.saida) && /HOTMART_HOTTOK: FALTA/.test(r.saida), '--verificar: sem avisos e sem hottok');
r = await roda(['--ligar-cobranca']);
ok(r.codigo === 1 && /Enviar teste/.test(r.saida), '--ligar-cobranca recusa antes de chegar algum aviso da Hotmart');
ok((await db.query('select exigir_plano from public.ajustes')).rows[0].exigir_plano === false, 'cobrança continua desligada');
await db.exec(`insert into public.eventos_pagamento (provedor, evento_id, tipo, acao, resultado) values ('hotmart', 'teste:abc', 'teste:PURCHASE_APPROVED', 'ignorar', 'ignorado')`);
r = await roda(['--verificar']);
ok(r.codigo === 0 && /hotmart\s+teste:PURCHASE_APPROVED/.test(r.saida), '--verificar mostra o aviso de teste da Hotmart');
r = await roda(['--ligar-cobranca']);
ok(r.codigo === 0 && (await db.query('select exigir_plano from public.ajustes')).rows[0].exigir_plano === true, '--ligar-cobranca liga depois do teste');
r = await roda(['--desligar-cobranca']);
ok(r.codigo === 0 && (await db.query('select exigir_plano from public.ajustes')).rows[0].exigir_plano === false, '--desligar-cobranca desliga');

// ------------------------------------------------------------------ hottok pelo ambiente, caminho antigo, SMTP
E.deployQuebrado = true;
E.auth.smtp_host = 'smtp.exemplo.com';
E.auth.external_google_enabled = true;
r = await roda([], { HOTMART_HOTTOK: 'hottok-secreto-123' });
ok(r.codigo === 0 && E.segredos.HOTMART_HOTTOK === 'hottok-secreto-123', 'HOTMART_HOTTOK do ambiente vai para os segredos da função');
ok(!r.saida.includes('hottok-secreto-123'), 'o hottok não aparece na tela');
ok(E.funcao.caminho === 'antigo' && E.funcao.codigo === FUNCAO && E.funcao.verify_jwt === false, 'sem o deploy por arquivos, usa o caminho antigo da API (ainda sem JWT)');
ok(E.auth.mailer_autoconfirm === false, 'com SMTP próprio, o cadastro volta a pedir confirmação');
ok(fs.readFileSync(CONFIG, 'utf8').includes('google: true'), 'com o Google ligado no Supabase, o botão do Google aparece');
ok(!/HOTMART_HOTTOK com o hottok/.test(r.saida), 'com o hottok configurado, não pede de novo');

// ------------------------------------------------------------------ config.js apontando para projeto que não existe
const cfgAntes = fs.readFileSync(CONFIG, 'utf8');
fs.writeFileSync(CONFIG, cfgAntes.replace(`https://${REF}.supabase.co`, 'https://zzzzzzzzzzzzzzzzzzzz.supabase.co'));
r = await roda(['--verificar']);
ok(r.codigo === 1 && /zzzzzzzzzzzzzzzzzzzz/.test(r.saida) && E.criacoes === 1, 'config.js com projeto desconhecido: para sem criar outro');
fs.writeFileSync(CONFIG, cfgAntes);
r = await roda(['--verificar']);
ok(r.codigo === 0 && r.saida.includes(`do config.js (${REF})`), 'com o config.js preenchido, acha o projeto pelo endereço');

// ------------------------------------------------------------------ sem conexão
r = await roda(['--verificar'], { SUPABASE_API: 'http://127.0.0.1:9' });
ok(r.codigo === 1 && /sem conexão/.test(r.saida), 'sem conexão: para com uma mensagem clara');

srv.close();
fs.rmSync(pasta, { recursive: true, force: true });
console.log(falhou ? `\n${falhou} FALHA(S)` : '\nTUDO OK');
process.exit(falhou ? 1 : 0);
