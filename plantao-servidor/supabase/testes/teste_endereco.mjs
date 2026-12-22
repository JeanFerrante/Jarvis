// Testes da troca para o domínio próprio: o mudar_endereco.mjs (numa cópia do site) e o redirecionamento do
// endereço antigo (jeanferrante.github.io/Jarvis/plantao/...) para o novo, no navegador. Os dois domínios
// são simulados pelo Playwright, servindo os arquivos da cópia; nada sai para a internet.
// Como rodar (nesta pasta):  npm i --no-save playwright  &&  node teste_endereco.mjs
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

let falhou = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) falhou++; };
const REPO = new URL('../../../', import.meta.url).pathname;
const SCRIPT = path.join(REPO, 'plantao-servidor', 'mudar_endereco.mjs');
const NOVO = 'https://plantaonaupa.com.br/';
const ANTIGO = 'https://jeanferrante.github.io/Jarvis/plantao/';

// ------------------------------------------------------------------ o script, numa cópia
const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'endereco-'));
fs.cpSync(path.join(REPO, 'plantao'), path.join(raiz, 'plantao'), { recursive: true });
fs.mkdirSync(path.join(raiz, 'plantao-servidor'));
fs.copyFileSync(path.join(REPO, 'plantao-servidor', 'configurar_supabase.mjs'), path.join(raiz, 'plantao-servidor', 'configurar_supabase.mjs'));
const roda = (...a) => spawnSync(process.execPath, [SCRIPT, ...a, '--raiz', raiz, '--sem-supabase'], { encoding: 'utf8' });
const le = f => fs.readFileSync(path.join(raiz, f), 'utf8');

let r = roda('plantaonaupa.com.br');
ok(r.status === 0, 'mudar_endereco: aceita o domínio sem https:// e termina sem erro');
const index = le('plantao/index.html');
ok(index.includes(`<link rel="canonical" href="${NOVO}">`) && index.includes(`content="${NOVO}img/og.jpg"`) && index.includes(`<meta property="og:url" content="${NOVO}">`), 'index.html: canonical, og:url e og:image no endereço novo');
ok(!index.includes('github.io'), 'index.html: nenhum github.io sobrou');
ok(le('plantao/js/config.js').includes(`endereco: '${NOVO}'`), 'config.js: endereco preenchido');
ok(le('plantao/robots.txt').includes(`Sitemap: ${NOVO}sitemap.xml`), 'robots.txt aponta para o sitemap');
const sm = le('plantao/sitemap.xml');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
ok(JSON.stringify(locs) === JSON.stringify([NOVO, NOVO + 'jogo/', NOVO + 'privacidade', NOVO + 'ranking', NOVO + 'termos']), 'sitemap.xml: só as páginas abertas ao Google, com endereço limpo');
ok(le('plantao-servidor/configurar_supabase.mjs').includes(`opc('site', '${NOVO}')`), 'configurar_supabase.mjs: o endereço novo vira o padrão');
ok(/Hotmart/.test(r.stdout) && r.stdout.includes(`${NOVO}perfil?compra=ok`), 'mostra os endereços para trocar na Hotmart');
r = roda('https://plantaonaupa.com.br/');
ok(r.status === 0 && (r.stdout.match(/já estava certo/g) || []).length === 5, 'rodar de novo não muda nada');
r = roda('https://outro.com.br');
ok(r.status === 0 && le('plantao/index.html').includes('href="https://outro.com.br/"') && le('plantao/js/config.js').includes("endereco: 'https://outro.com.br/'"), 'trocar de novo para outro domínio também funciona');
roda(NOVO);
for (const [u, m] of [['http://x.com.br', 'https'], ['https://x.com.br/plantao/', 'sem pasta'], ['https://jeanferrante.github.io/', 'antigo']]) {
  r = roda(u);
  ok(r.status === 1 && r.stderr.includes(m === 'https' ? 'https://' : m === 'sem pasta' ? 'sem pasta' : 'endereço antigo'), `recusa ${u}`);
}

// ------------------------------------------------------------------ o redirecionamento, no navegador
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml' };
const serve = pasta => async route => {
  const u = new URL(route.request().url());
  let rel = decodeURIComponent(u.pathname);
  rel = u.hostname === 'jeanferrante.github.io' ? rel.replace(/^\/Jarvis\/plantao\//, '') : rel.replace(/^\//, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const f = path.join(pasta, rel);
  if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'não existe' });
  route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || 'application/octet-stream' });
};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const abre = async (pasta, url) => {
  const ctx = await browser.newContext();
  const visitas = [];
  await ctx.route('**/*', route => {
    const h = new URL(route.request().url()).hostname;
    if (h === 'jeanferrante.github.io' || h === 'plantaonaupa.com.br') return serve(pasta)(route);
    return route.abort(); // Supabase, fontes etc.: fora do teste
  });
  const page = await ctx.newPage();
  page.on('framenavigated', f => { if (f === page.mainFrame()) visitas.push(f.url()); });
  await page.goto(url, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForTimeout(1500);
  const final = page.url();
  await ctx.close();
  return { final, visitas };
};
const SITE_NOVO = path.join(raiz, 'plantao');
let v = await abre(SITE_NOVO, ANTIGO);
ok(v.final === NOVO, 'endereço antigo (página inicial) vai para o domínio novo');
v = await abre(SITE_NOVO, ANTIGO + 'jogo/index.html?gratis=1');
ok(v.final === NOVO + 'jogo/index.html?gratis=1', 'link do meio plantão grátis antigo cai no jogo novo, com ?gratis=1');
v = await abre(SITE_NOVO, ANTIGO + 'nova-senha.html#access_token=abc&type=recovery');
ok(v.final.startsWith(NOVO + 'nova-senha.html') && v.visitas.some(u => u === NOVO + 'nova-senha.html#access_token=abc&type=recovery'), 'link antigo de nova senha leva junto o #access_token');
v = await abre(SITE_NOVO, ANTIGO + 'termos.html');
ok(v.final === NOVO + 'termos.html', 'outras páginas: mesma página no domínio novo');
v = await abre(SITE_NOVO, NOVO + 'termos.html');
ok(v.final === NOVO + 'termos.html' && v.visitas.length === 1, 'no domínio novo, nada de redirecionar (sem laço)');
v = await abre(SITE_NOVO, NOVO + 'jogo/index.html?gratis=1');
ok(v.visitas.length >= 1 && v.visitas.every(u => u.startsWith(NOVO + 'jogo/')), 'jogo no domínio novo fica no domínio novo');
v = await abre(path.join(REPO, 'plantao'), ANTIGO + 'jogo/index.html?gratis=1');
ok(v.final === ANTIGO + 'jogo/index.html?gratis=1', 'com o endereco vazio (como está hoje), o github.io continua servindo o site');
await browser.close();
fs.rmSync(raiz, { recursive: true, force: true });

console.log(falhou ? `${falhou} FALHA(S)` : 'TUDO OK');
process.exit(falhou ? 1 : 0);
