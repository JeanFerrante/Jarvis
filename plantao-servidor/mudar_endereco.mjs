#!/usr/bin/env node
// Troca o endereço do site pago para o domínio próprio, depois que ele já abre na Cloudflare Pages.
//
//   node mudar_endereco.mjs https://plantaonaupa.com.br/
//
// O que faz (e pode rodar de novo sem problema):
//   1. plantao/index.html: canonical, og:url e og:image passam a usar o endereço novo;
//   2. plantao/js/config.js: preenche "endereco", e quem abrir o endereço antigo (github.io) vai para o novo,
//      na mesma página;
//   3. plantao/robots.txt e plantao/sitemap.xml: criados com o endereço novo (para o Google);
//   4. configurar_supabase.mjs: o endereço novo vira o padrão (para nenhuma rodada futura voltar ao antigo);
//   5. Supabase: roda o configurar_supabase.mjs --site com o endereço novo. O login passa a voltar para o
//      domínio novo, e o antigo continua permitido (quem estiver no meio de um login não se perde).
// Depois: commit e push, e trocar os três endereços na Hotmart (o script mostra quais).
//
// Opções: --sem-supabase  só mexe nos arquivos (o passo 5 fica para depois)
//         --raiz CAMINHO  pasta do repositório (padrão: a pasta acima desta; usado nos testes)
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opc = (n, padrao) => {
  const i = args.indexOf('--' + n);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : padrao;
};
const tem = n => args.includes('--' + n);
const RAIZ = path.resolve(opc('raiz', path.join(AQUI, '..')));
const SITE = path.join(RAIZ, 'plantao');
const info = m => console.log('  ' + m);
const sai = m => { console.error('\nNão deu: ' + m); process.exit(1); };

// ------------------------------------------------------------------ endereço novo
const bruto = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--raiz');
if (!bruto) sai('diga o endereço novo, por exemplo: node mudar_endereco.mjs https://plantaonaupa.com.br/');
let url;
try { url = new URL(/^https?:\/\//.test(bruto) ? bruto : 'https://' + bruto); } catch { sai(`"${bruto}" não é um endereço.`); }
if (url.protocol !== 'https:') sai('o endereço precisa começar com https://');
if (url.pathname !== '/' || url.search || url.hash) sai('use só o domínio, sem pasta: o site fica na raiz (ex.: https://plantaonaupa.com.br/).');
if (/github\.io$/.test(url.hostname)) sai('esse é o endereço antigo; use o domínio próprio.');
const NOVO = url.origin + '/';

const le = f => readFile(path.join(RAIZ, f), 'utf8');
const grava = async (f, s, antes) => {
  if (s === antes) { info(`${f}: já estava certo`); return; }
  await writeFile(path.join(RAIZ, f), s);
  info(`${f}: ${antes === null ? 'criado' : 'atualizado'}`);
};
console.log(`Plantão na UPA · trocando o endereço do site para ${NOVO}`);

// 1. index.html: o endereço atual vem do canonical (assim funciona de novo, para qualquer troca)
const INDEX = 'plantao/index.html';
const html = await le(INDEX);
const atual = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
if (!atual) sai(`não achei <link rel="canonical"> em ${INDEX}.`);
await grava(INDEX, html.split(atual).join(NOVO), html);

// 2. config.js: o campo "endereco" liga o redirecionamento do endereço antigo
const CONFIG = 'plantao/js/config.js';
const cfg = await le(CONFIG);
if (!/endereco\s*:\s*'[^']*'/.test(cfg)) sai(`não achei o campo endereco em ${CONFIG}.`);
await grava(CONFIG, cfg.replace(/(endereco\s*:\s*)'[^']*'/, `$1'${NOVO}'`), cfg);

// 3. robots.txt e sitemap.xml: só as páginas abertas ao Google (sem "noindex")
const paginas = [];
for (const pasta of ['', 'jogo/']) {
  for (const f of (await readdir(path.join(SITE, pasta))).filter(f => f.endsWith('.html')).sort()) {
    const s = await readFile(path.join(SITE, pasta, f), 'utf8');
    if (/name="robots" content="[^"]*noindex/.test(s)) continue;
    // endereço limpo, como a Cloudflare serve (ela tira o .html e o index.html com um redirecionamento)
    paginas.push(pasta + (f === 'index.html' ? '' : f.replace(/\.html$/, '')));
  }
}
paginas.sort((a, b) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b)));
const robots = `User-agent: *\nAllow: /\n\nSitemap: ${NOVO}sitemap.xml\n`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  paginas.map(p => `  <url><loc>${NOVO}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
for (const [f, s] of [['plantao/robots.txt', robots], ['plantao/sitemap.xml', sitemap]]) {
  const antes = existsSync(path.join(RAIZ, f)) ? await le(f) : null;
  await grava(f, s, antes);
}

// 4. configurar_supabase.mjs: o endereço novo vira o padrão de --site
const CFG_SUPA = 'plantao-servidor/configurar_supabase.mjs';
const sc = await le(CFG_SUPA);
const re = /(const SITE = opc\('site', ')[^']*(')/;
if (!re.test(sc)) sai(`não achei o endereço padrão em ${CFG_SUPA}.`);
await grava(CFG_SUPA, sc.replace(re, `$1${NOVO}$2`), sc);

// 5. Supabase: endereço do login
if (tem('sem-supabase')) {
  info('Supabase: não mexi (--sem-supabase). Para ajustar o login: node configurar_supabase.mjs');
} else {
  console.log('\nAjustando o login no Supabase (configurar_supabase.mjs)...');
  const r = spawnSync(process.execPath, [path.join(RAIZ, CFG_SUPA), '--site', NOVO], { stdio: 'inherit', cwd: path.join(RAIZ, 'plantao-servidor') });
  if (r.status !== 0) sai('o configurar_supabase.mjs falhou (veja acima). Os arquivos já foram trocados; rode-o de novo quando resolver.');
}

console.log(`
Pronto. Falta:
  1. Commit e push (o redirecionamento do endereço antigo só passa a valer depois do push).
  2. Na Hotmart, nos dois produtos (Produtos → Meus produtos → Configurações):
     - página de vendas:        ${NOVO}
     - área de membros externa: ${NOVO}perfil
     - página de obrigado:      ${NOVO}perfil?compra=ok
  3. No Google Search Console (opcional): adicionar ${NOVO} e enviar ${NOVO}sitemap.xml.
Os links de checkout e o webhook não mudam.`);
