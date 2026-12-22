// Testes das páginas da plataforma e da ponte do jogo, no navegador (Playwright), com a biblioteca real do
// Supabase falando com um Supabase falso (falso.mjs: o mesmo banco local + login simulado).
// 1) Configuração vazia: nada novo é carregado e o jogo segue igual. 2) Ligada: cadastro, login, Google,
// nova senha, perfil, ranking, envio da pontuação no fim do plantão, planos (checkout, perfil e trava) e apagar conta.
// Como rodar: sirva plantao/ (o site pago) em http://127.0.0.1:8765 (python3 -m http.server 8765) e, nesta pasta,
// npm i --no-save @electric-sql/pglite playwright  &&  node teste_paginas.mjs
import { createRequire } from 'node:module';
import os from 'node:os';
import fs from 'node:fs';
import { criaBanco, backend, URL_FALSA, CONFIG_LIGADA } from './falso.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = os.tmpdir() + '/';
const SITE = process.env.SITE || 'http://127.0.0.1:8765'; // SITE=http://127.0.0.1:8788 para testar na simulação da Cloudflare (wrangler pages dev)
const ARGS = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Na Cloudflare Pages os endereços chegam limpos (/perfil em vez de /perfil.html, / em vez de /index.html):
// U() faz as expressões dos endereços aceitarem as duas formas e a porta do site testado.
const PORTA = new URL(SITE).port;
const U = re => new RegExp(re.source.replace(/8765/g, PORTA).replace(/index\\\.html/g, '\u0000').replace(/\\\.html/g, '(?:\\.html)?').replace(/\u0000/g, '(?:index\\.html)?(?=$|[?#])'), re.flags);
let falhou = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA') + ' ' + m); if (!c) falhou++; };
const espera = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(100); } return false; };

const browser = await chromium.launch(ARGS);
const vigia = (page, erros, externas) => {
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) erros.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(SITE) && !/fonts\.(googleapis|gstatic)\.com/.test(u) && !u.startsWith('data:')) externas.push(u); });
};

// ============ 1) DESLIGADA: config com o Supabase em branco (como antes de ligar)
const CONFIG_VAZIA = fs.readFileSync(new URL('../../../plantao/js/config.js', import.meta.url), 'utf8')
  .replace(/(supabaseUrl\s*:\s*)'[^']*'/, "$1''").replace(/(supabaseChave\s*:\s*)'[^']*'/, "$1''");
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route(SITE + '/js/config.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: CONFIG_VAZIA }));
  const page = await ctx.newPage();
  const erros = [], externas = [], locais = [];
  vigia(page, erros, externas);
  page.on('request', r => locais.push(r.url()));
  await page.goto(SITE + '/index.html');
  await page.waitForLoadState('networkidle');
  ok(await page.$$eval('[data-plano]', bs => bs.every(b => b.getAttribute('aria-disabled') === 'true' && b.textContent === 'Em breve' && !b.href)), 'landing: planos mostram “Em breve” sem link');
  ok(await page.isVisible('#planos-nota'), 'landing: aviso de que as assinaturas abrem em breve');
  ok(await page.$$eval('a[href="jogo/index.html?gratis=1"]', as => as.length >= 2 && as.some(a => a.closest('.heroi'))), 'landing: botão do meio plantão grátis no topo (e repetido mais abaixo)');
  ok((await page.textContent('.planos')).includes('R$ 17,42') && (await page.textContent('.planos')).includes('R$ 123,47') && (await page.textContent('.planos')).includes('R$ 197,36') && (await page.textContent('.planos')).includes('R$ 10,29'), 'landing: preços 17,42, 123,47 e 197,36 (anual a R$ 10,29 por mês)');
  ok(!locais.some(u => u.includes('vendor/supabase.js')), 'landing: biblioteca do Supabase não é baixada sem configuração');
  await page.screenshot({ path: OUT + 'r15_landing.png', fullPage: false });
  await page.screenshot({ path: OUT + 'r15_landing_todo.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(300);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'landing: sem rolagem lateral em 390 px');
  await page.screenshot({ path: OUT + 'r15_landing_cel.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(SITE + '/entrar.html');
  await page.waitForLoadState('networkidle');
  ok(/sendo ativadas/.test(await page.textContent('#e-msg')) && await page.isDisabled('#en-email') && await page.isDisabled('#e-google'), 'entrar: avisa que as contas ainda não estão ativas e trava os campos');
  await page.goto(SITE + '/ranking.html');
  await page.waitForLoadState('networkidle');
  ok(/ranking abre quando/.test(await page.textContent('#r-corpo')), 'ranking: estado vazio explicado');
  await page.goto(SITE + '/perfil.html');
  await page.waitForLoadState('networkidle');
  ok(/sendo ativadas/.test(await page.textContent('#p-msg')), 'perfil: aviso sem configuração');
  for (const pg of ['termos.html', 'privacidade.html', 'nova-senha.html']) { await page.goto(SITE + '/' + pg); await page.waitForLoadState('networkidle'); }
  ok(true, 'termos, privacidade e nova senha abrem');
  // o jogo: nenhuma requisição nova, nenhuma linha de conta
  locais.length = 0;
  await page.goto(SITE + '/jogo/index.html');
  await page.waitForSelector('#inicio:not([hidden])', { timeout: 30000 });
  await sleep(500);
  ok(await page.$eval('#conta-linha', e => e.hidden), 'jogo: sem linha de conta no menu');
  ok(!locais.some(u => /supabase/.test(u)), 'jogo: nenhuma requisição ao Supabase');
  ok(await page.evaluate(() => !window.UPA.aoComecar && !window.UPA.aoTerminar && !window.UPA.podeComecar), 'jogo: ganchos da conta e trava de plano não instalados');
  await page.evaluate(() => localStorage.setItem('upa-graf2', 'leve'));
  await page.click('#comecar');
  ok(await page.isVisible('#hud') && await page.isHidden('#inicio'), 'jogo: “Começar plantão” começa na hora, como antes');
  ok(!externas.length, 'nenhuma requisição externa além das fontes' + (externas.length ? ': ' + externas.join(' ') : ''));
  ok(!erros.length, 'sem erros no console (desligada)' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await ctx.close();
}

// ============ 2) LIGADA a um Supabase falso
const db = await criaBanco();
const B = backend(db);
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
await ctx.route(SITE + '/js/config.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: CONFIG_LIGADA }));
await ctx.route(URL_FALSA + '/**', r => B.trata(r));
const page = await ctx.newPage();
const erros = [], externas = [];
vigia(page, erros, externas);
const texto = s => page.textContent(s);

// landing com checkout do anual configurado
await page.goto(SITE + '/index.html');
await page.waitForLoadState('networkidle');
await espera(async () => /entrar\.html/.test((await page.getAttribute('[data-plano="anual"]', 'href')) || ''));
ok(/^entrar\.html\?volta=index\.html%3Fplano%3Danual%23planos#criar$/.test(await page.getAttribute('[data-plano="anual"]', 'href')) && (await texto('[data-plano="anual"]')) === 'Assinar', 'landing sem login: “Assinar” leva a criar a conta antes de pagar');
ok(await page.getAttribute('[data-plano="mensal"]', 'aria-disabled') === 'true', 'landing: plano sem link continua “Em breve”');
ok(/antes de pagar/.test(await texto('#planos-nota')), 'landing sem login: explica que é preciso entrar antes de pagar');

// perfil sem sessão → entrar
await page.goto(SITE + '/perfil.html');
await page.waitForURL(U(/entrar\.html\?volta=perfil\.html/));
ok(true, 'perfil sem login manda para entrar');

// criar conta
await page.click('[data-aba="criar"]');
await page.fill('#cr-apelido', 'ana.plantao');
await page.fill('#cr-email', 'ana@exemplo.com');
await page.fill('#cr-senha', '123');
await page.check('#cr-termos');
await page.click('#f-criar button[type=submit]');
ok(/8 caracteres/.test(await texto('#e-msg')), 'criar: senha curta recusada em português');
await page.fill('#cr-senha', 'senha-boa-123');
await page.uncheck('#cr-termos');
await page.click('#f-criar button[type=submit]');
ok(/aceite os termos/.test(await texto('#e-msg')), 'criar: exige aceite dos termos');
await page.check('#cr-termos');
await page.click('#f-criar button[type=submit]');
await page.waitForURL(U(/perfil\.html/), { timeout: 15000 });
await page.waitForSelector('#p-conteudo:not([hidden])');
await espera(async () => (await texto('#p-titulo')) === 'ana.plantao');
ok((await texto('#p-titulo')) === 'ana.plantao' && (await texto('#p-email')) === 'ana@exemplo.com', 'criar conta → perfil com apelido e e-mail');
ok(await page.isHidden('#p-termos'), 'perfil: termos já aceitos no cadastro');
ok((await texto('[data-conta]')) === 'Minha conta', 'topo mostra “Minha conta”');
await espera(async () => (await texto('#p-plano')) !== '…');
ok((await texto('#p-plano')) === 'Nenhum plano', 'perfil: sem plano');
// editar perfil
await page.fill('#pf-faculdade', 'UNIFESP');
await page.selectOption('#pf-semestre', '9');
await page.click('#f-perfil button[type=submit]');
await espera(async () => /Perfil salvo/.test(await texto('#p-msg')));
const pf = (await B.su(`select faculdade, semestre from public.perfis where apelido = 'ana.plantao'`)).rows[0];
ok(pf.faculdade === 'UNIFESP' && pf.semestre === 9, 'perfil: faculdade e semestre salvos no banco');
// apelido repetido: outra conta com o mesmo apelido
await B.su(`insert into auth.users (email, raw_user_meta_data) values ('bia@x.com', '{"apelido":"bia_med"}')`);
await page.fill('#pf-apelido', 'BIA_MED');
await page.click('#f-perfil button[type=submit]');
await espera(async () => /em uso/.test(await texto('#p-msg')));
ok(/em uso/.test(await texto('#p-msg')), 'perfil: apelido de outra pessoa recusado com mensagem clara');
await page.fill('#pf-apelido', 'ana.plantao');

// sair; “Assinar” sem login leva a entrar e volta ao plano escolhido
await page.click('#p-sair');
await page.waitForURL(U(/8765\/index\.html/));
await espera(async () => /entrar\.html/.test((await page.getAttribute('[data-plano="anual"]', 'href')) || ''));
await page.click('[data-plano="anual"]');
await page.waitForURL(U(/entrar\.html\?volta=/));
await page.click('[data-aba="entrar"]');
await page.fill('#en-email', 'ana@exemplo.com');
await page.fill('#en-senha', 'errada-123');
await page.click('#f-entrar button[type=submit]');
await espera(async () => !(await page.isHidden('#e-msg')));
ok(/incorretos/.test(await texto('#e-msg')), 'entrar: senha errada em português');
await page.fill('#en-senha', 'senha-boa-123');
await page.click('#f-entrar button[type=submit]');
await page.waitForURL(U(/8765\/index\.html\?plano=anual#planos/));
ok(true, 'entrar com e-mail e senha volta ao plano escolhido');
const uidAna = B.senhas.get('ana@exemplo.com').id;
await espera(async () => /xcod=/.test((await page.getAttribute('[data-plano="anual"]', 'href')) || ''));
{
  const h = new URL(await page.getAttribute('[data-plano="anual"]', 'href'));
  ok(h.origin + h.pathname === 'https://pagamento.exemplo/anual' && h.searchParams.get('xcod') === uidAna && h.searchParams.get('sck') === uidAna && h.searchParams.get('email') === 'ana@exemplo.com',
    'landing logado: checkout com o e-mail e o id da conta (xcod/sck)');
}
ok(await page.$('.plano.escolhido [data-plano="anual"]') !== null, 'landing: o plano escolhido fica em destaque');
ok(/ana@exemplo\.com/.test(await texto('#planos-nota')), 'landing logado: diz com qual conta vai pagar');
await page.locator('#planos').screenshot({ path: OUT + 'r16_planos_logado.png' });
await page.goto(SITE + '/perfil.html');
await page.waitForSelector('#p-conteudo:not([hidden])');

// esqueci a senha
await page.click('#p-sair');
await page.waitForURL(U(/8765\/index\.html/));
await page.goto(SITE + '/entrar.html#esqueci');
await page.fill('#es-email', 'ana@exemplo.com');
await page.click('#f-esqueci button[type=submit]');
await espera(async () => /enviamos um link/.test(await texto('#e-msg')));
ok(/enviamos um link/.test(await texto('#e-msg')), 'esqueci a senha: confirmação enviada');
ok(B.log.some(l => l.startsWith('POST /auth/v1/recover')) && B.log.some(l => /redirect_to=.*nova-senha\.html/.test(decodeURIComponent(l))), 'esqueci a senha: link volta para nova-senha.html');

// nova senha pelo link do e-mail (tokens no hash, tipo recovery)
{
  const x = B.senhas.get('ana@exemplo.com');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const tok = `${Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: x.id, email: x.email, role: 'authenticated', aud: 'authenticated', exp })).toString('base64url')}.sig`;
  await page.goto(`${SITE}/nova-senha.html#access_token=${tok}&refresh_token=rt-${x.id}&expires_in=3600&expires_at=${exp}&token_type=bearer&type=recovery`);
  await espera(async () => !(await page.isDisabled('#n-senha')));
  await page.fill('#n-senha', 'nova-senha-456');
  await page.fill('#n-senha2', 'outra');
  await page.click('#f-nova button[type=submit]');
  ok(/não conferem/.test(await texto('#n-msg')), 'nova senha: confirmação diferente recusada');
  await page.fill('#n-senha2', 'nova-senha-456');
  await page.click('#f-nova button[type=submit]');
  await espera(async () => /Senha trocada/.test(await texto('#n-msg')));
  ok(B.senhas.get('ana@exemplo.com').senha === 'nova-senha-456', 'nova senha: senha trocada no servidor');
}

// o jogo logado com a cobrança ligada no servidor: plantão inteiro pede plano; meio plantão é demonstração
await B.su(`update public.ajustes set exigir_plano = true`);
await page.goto(SITE + '/jogo/index.html');
await page.waitForSelector('#inicio:not([hidden])', { timeout: 30000 });
await espera(async () => !(await page.$eval('#conta-linha', e => e.hidden)));
ok(/Jogando como ana\.plantao/.test(await texto('#conta-linha')), 'jogo: menu mostra “Jogando como ana.plantao”');
await page.evaluate(() => localStorage.setItem('upa-graf2', 'leve'));
await page.click('#op-dur [data-v="720"]');
await page.click('#comecar');
await espera(async () => /plano não está ativo/.test(await texto('#conta-linha')));
ok(/plano não está ativo/.test(await texto('#conta-linha')) && /meio plantão grátis continua/.test(await texto('#conta-linha')) && await page.isVisible('#inicio'), 'cobrança ligada: plantão inteiro sem plano fica no menu com o aviso');
await page.locator('#inicio').screenshot({ path: OUT + 'r16_trava.png' });
ok((await B.su(`select count(*)::int n from public.partidas`)).rows[0].n === 0, 'cobrança ligada: nada registrado no servidor');
await page.click('#op-dur [data-v="360"]');
await page.click('#comecar');
await espera(async () => (await B.su(`select count(*)::int n from public.partidas`)).rows[0].n === 1);
ok(await page.isVisible('#hud'), 'cobrança ligada: meio plantão começa (demonstração)');
await B.su(`update public.ajustes set exigir_plano = false`);
const part = (await B.su(`select id, dur, ritmo, versao_jogo from public.partidas`)).rows[0];
ok(part && part.dur === 360 && part.ritmo === '1' && part.versao_jogo === 'r16', 'jogo: plantão iniciado no servidor (meio plantão, ritmo normal)');
await B.su(`update public.partidas set iniciada_em = now() - interval '200 seconds'`);
await page.evaluate(() => { const U = window.UPA; U.S.pontos = 345; U.S.st.atend = 4; U.S.t = U.S.dur - 0.05; U.S.acel = true; });
await page.waitForSelector('#fim:not([hidden])', { timeout: 30000 });
await espera(async () => /você está em/.test(await texto('#fim-rank')));
ok(/você está em 1º de 1/.test(await texto('#fim-rank')), 'jogo: fim do plantão mostra a posição no ranking: ' + (await texto('#fim-rank')));
const fin = (await B.su(`select pontos, valida from public.partidas`)).rows[0];
ok(fin.pontos === 345 && fin.valida === true, 'jogo: pontuação gravada e válida');
await page.screenshot({ path: OUT + 'r15_fim_rank.png' });

// ranking
await page.goto(SITE + '/ranking.html');
await espera(async () => /ana\.plantao/.test(await texto('#r-corpo')));
ok(/ana\.plantao \(você\)/.test(await texto('#r-corpo')) && await page.$('tr.eu') !== null, 'ranking: linha da própria pessoa destacada');
ok(/UNIFESP · 9º sem\./.test(await texto('#r-corpo')), 'ranking: faculdade e semestre');
await page.screenshot({ path: OUT + 'r15_ranking.png' });
await page.click('[data-dur="720"]');
await espera(async () => /Ninguém pontuou/.test(await texto('#r-corpo')));
ok(/Ninguém pontuou/.test(await texto('#r-corpo')), 'ranking: plantão inteiro vazio com convite');
await page.setViewportSize({ width: 390, height: 844 });
await page.click('[data-dur="360"]');
await espera(async () => /ana\.plantao/.test(await texto('#r-corpo')));
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'ranking: cabe em 390 px');
await page.screenshot({ path: OUT + 'r15_ranking_cel.png', fullPage: true });
await page.setViewportSize({ width: 1280, height: 860 });

// histórico no perfil
await page.goto(SITE + '/perfil.html');
await espera(async () => /345/.test(await texto('#p-hist')));
ok(/Meio plantão/.test(await texto('#p-hist')) && /no ranking/.test(await texto('#p-hist')), 'perfil: histórico com o plantão');
await espera(async () => (await texto('#p-pos-360')) === '1º');
ok((await texto('#p-pos-360')) === '1º', 'perfil: posição no meio plantão');
await page.screenshot({ path: OUT + 'r15_perfil.png', fullPage: true });

// volta do checkout: o perfil espera o aviso do pagamento e mostra o plano sozinho
await page.goto(SITE + '/perfil.html?compra=ok');
await espera(async () => /Pagamento enviado/.test(await texto('#p-msg')));
ok(/Pagamento enviado/.test(await texto('#p-msg')) && U(/\/perfil\.html$/).test(page.url()), 'perfil: volta do checkout avisa e limpa o endereço');
await B.su(`select * from public.registrar_pagamento('kiwify', 'ev-pg-1', 'order_approved', 'ativar', 'assinatura:pg1', 'anual', null, $1, now(), now() + interval '365 days')`, [uidAna]);
await espera(async () => /Plano Anual ativo/.test(await texto('#p-msg')), 20000);
ok(/Plano Anual ativo/.test(await texto('#p-msg')), 'perfil: o plano aparece sozinho quando o pagamento é confirmado');
ok(/^Anual · ativo, válido até \d\d\/\d\d\/\d{4}$/.test(await texto('#p-plano')) && await page.isVisible('#p-plano-gerir') && await page.isHidden('#p-plano-dica'), 'perfil: plano anual ativo e como cancelar');
await page.locator('.bloco:has(#p-plano)').screenshot({ path: OUT + 'r16_perfil_plano.png' });
await B.su(`select * from public.registrar_pagamento('kiwify', 'ev-pg-2', 'subscription_canceled', 'cancelar', 'assinatura:pg1', null, null, null, now() + interval '1 minute', now() + interval '20 days')`);
await page.reload();
await espera(async () => /cancelado/.test(await texto('#p-plano')));
ok(/^Anual · cancelado, acesso até /.test(await texto('#p-plano')) && await page.isHidden('#p-plano-gerir'), 'perfil: assinatura cancelada mostra até quando vale');
// com plano, o plantão inteiro abre mesmo com a cobrança ligada
await B.su(`update public.ajustes set exigir_plano = true`);
await page.goto(SITE + '/jogo/index.html');
await page.waitForSelector('#inicio:not([hidden])', { timeout: 30000 });
await page.click('#op-dur [data-v="720"]');
await page.click('#comecar');
await espera(async () => (await B.su(`select count(*)::int n from public.partidas where dur = 720`)).rows[0].n === 1);
ok(await page.isVisible('#hud'), 'cobrança ligada: quem tem plano joga o plantão inteiro');
await B.su(`update public.ajustes set exigir_plano = false`);
await page.goto(SITE + '/perfil.html');
await page.waitForSelector('#p-conteudo:not([hidden])');

// apagar conta
await page.click('summary:has-text("Apagar minha conta")');
await page.fill('#ap-confirma', 'outro');
await page.click('#f-apagar button[type=submit]');
ok(/exatamente/.test(await texto('#ap-msg')), 'apagar: exige digitar o apelido');
await page.fill('#ap-confirma', 'ana.plantao');
await page.click('#f-apagar button[type=submit]');
await page.waitForURL(U(/index\.html\?conta=apagada/));
const sobra = (await B.su(`select (select count(*) from public.perfis where apelido = 'ana.plantao')::int p, (select count(*) from public.partidas)::int pa`)).rows[0];
ok(sobra.p === 0 && sobra.pa === 0, 'apagar: perfil e plantões removidos');

// Google
await page.goto(SITE + '/entrar.html');
await page.click('#e-google');
await page.waitForURL(U(/perfil\.html/), { timeout: 15000 });
await page.waitForSelector('#p-conteudo:not([hidden])');
await espera(async () => /^plantonista_\d{4}$/.test(await texto('#p-titulo')));
ok(/^plantonista_\d{4}$/.test(await texto('#p-titulo')), 'Google: conta criada com apelido automático (sem nome nem e-mail): ' + (await texto('#p-titulo')));
ok(B.log.some(l => /authorize\?provider=google/.test(l) && /redirect_to=.*perfil\.html/.test(decodeURIComponent(l))), 'Google: volta para o perfil');
ok(!(await page.isHidden('#p-termos')), 'Google: pede o aceite dos termos no perfil');
await page.check('#p-termos-ok');
await page.click('#p-aceitar');
await espera(async () => await page.isHidden('#p-termos'));
ok(await page.isHidden('#p-termos'), 'Google: termos aceitos');

// cadastro com confirmação de e-mail ligada
B.opcoes.confirmarEmail = true;
await page.click('#p-sair');
await page.waitForURL(U(/8765\/index\.html/));
await page.goto(SITE + '/entrar.html#criar');
await page.fill('#cr-apelido', 'caio.r1');
await page.fill('#cr-email', 'caio@exemplo.com');
await page.fill('#cr-senha', 'senha-boa-123');
await page.check('#cr-termos');
await page.click('#f-criar button[type=submit]');
await espera(async () => /link de confirmação/.test(await texto('#e-msg')));
ok(/link de confirmação/.test(await texto('#e-msg')), 'criar com confirmação de e-mail: pede para abrir o link');

// teste grátis: sem login, cobrança ligada, vindo do botão da landing
{
  await B.su(`update public.ajustes set exigir_plano = true`);
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await c2.route(SITE + '/js/config.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: CONFIG_LIGADA }));
  await c2.route(URL_FALSA + '/**', r => B.trata(r));
  const p2 = await c2.newPage();
  vigia(p2, erros, externas);
  const t2 = async s => (await p2.textContent(s)) || '';
  await p2.goto(SITE + '/jogo/index.html?gratis=1');
  await p2.waitForSelector('#inicio:not([hidden])', { timeout: 30000 });
  ok(await p2.getAttribute('#op-dur [data-v="360"]', 'aria-pressed') === 'true', 'teste grátis: o link da landing já escolhe o meio plantão');
  await p2.evaluate(() => localStorage.setItem('upa-graf2', 'leve'));
  await p2.click('#comecar');
  await espera(() => p2.isVisible('#hud'));
  ok(await p2.isVisible('#hud'), 'teste grátis: o meio plantão começa sem conta e sem plano');
  await p2.evaluate(() => { const U = window.UPA; U.S.t = U.S.dur - 0.05; U.S.acel = true; });
  await p2.waitForSelector('#fim:not([hidden])', { timeout: 30000 });
  await espera(async () => /meio plantão grátis/.test(await t2('#fim-rank')));
  ok(/Esse foi o seu meio plantão grátis/.test(await t2('#fim-rank')) && !!(await p2.$('#fim-rank a[href$="index.html#planos"]')), 'teste grátis: no fim, convite para os planos');
  ok(await p2.evaluate(() => localStorage.getItem('upa-teste-gratis')) === '1', 'teste grátis: fica marcado neste aparelho');
  await p2.locator('#fim').screenshot({ path: OUT + 'r20_fim_teste.png' });
  await p2.goto(SITE + '/jogo/index.html?gratis=1');
  await p2.waitForSelector('#inicio:not([hidden])', { timeout: 30000 });
  await p2.click('#comecar');
  await espera(async () => /já foi usado/.test(await t2('#conta-linha')));
  ok(/já foi usado/.test(await t2('#conta-linha')) && await p2.isVisible('#inicio') && !!(await p2.$('#conta-linha a[href$="index.html#planos"]')), 'teste grátis: o segundo meio plantão sem plano fica no menu com o convite');
  await p2.locator('#inicio').screenshot({ path: OUT + 'r20_teste_usado.png' });
  await c2.close();
  await B.su(`update public.ajustes set exigir_plano = false`);
}

// jogo sem login, mas ligada: convite discreto
await page.goto(SITE + '/jogo/index.html');
await page.waitForSelector('#inicio:not([hidden])', { timeout: 30000 });
await espera(async () => !(await page.$eval('#conta-linha', e => e.hidden)));
ok(/entre na sua conta/.test(await texto('#conta-linha')), 'jogo sem login: convite opcional para o ranking');
await page.screenshot({ path: OUT + 'r15_menu_conta.png' });

ok(!externas.filter(u => !u.startsWith(URL_FALSA) && !u.startsWith('https://pagamento.exemplo')).length, 'sem requisições externas inesperadas');
ok(!erros.filter(e => !/Failed to load resource.*(406|400|401|403|422)/.test(e)).length, 'sem erros de script' + (erros.length ? ': ' + erros.join(' | ') : ''));
await browser.close();
console.log(falhou ? `${falhou} FALHA(S)` : 'TUDO OK');
process.exit(falhou ? 1 : 0);
