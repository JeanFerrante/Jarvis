/* Plantão na UPA — ponte entre o jogo pago (plantao/jogo/) e a conta (ranking e plano).
   Sem a URL e a chave em plantao/js/config.js, não faz nada: nenhuma requisição, nenhum botão novo,
   e o jogo segue exatamente como antes. Configurada, o login continua opcional: quem não entra joga igual;
   quem entra tem o plantão registrado e vê a posição no ranking no fim.
   Cobrança: só vale quando ligada no servidor (tabela ajustes, exigir_plano). Aí o plantão inteiro pede
   um plano ativo e o meio plantão segue grátis como demonstração (se demo_meio_plantao estiver ligado).
   Se o servidor não responder, o jogo libera. Plano: plantao-servidor/docs/PLATAFORMA.md. */
(() => {
  const U = window.UPA, C = window.UPA_PLATAFORMA || {};
  if (!U || !C.supabaseUrl || !C.supabaseChave) return;
  // as páginas da conta ficam uma pasta acima do jogo (plantao/), junto da landing
  const BASE = new URL('../', location.href).href;
  const $ = s => document.querySelector(s);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const DUR = { 360: 'meio plantão', 720: 'plantão inteiro' };
  let cli = null, sessao = null, apelido = '', partida = null, pronto = null, regras = null, regrasEm = 0;

  // A biblioteca do Supabase só é baixada aqui, quando a plataforma está configurada.
  const carrega = () => pronto || (pronto = new Promise(res => {
    if (window.supabase && window.supabase.createClient) return res(true);
    const s = document.createElement('script');
    s.src = BASE + 'vendor/supabase.js';
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.head.appendChild(s);
  }).then(async ok => {
    if (!ok || !window.supabase) return false;
    cli = window.supabase.createClient(C.supabaseUrl, C.supabaseChave);
    const { data } = await cli.auth.getSession();
    await mudouSessao(data && data.session);
    cli.auth.onAuthStateChange((ev, s) => { if ((s && s.user && s.user.id) !== (sessao && sessao.user && sessao.user.id)) mudouSessao(s); });
    return true;
  }).catch(e => { console.warn('conta:', e); return false; }));

  const mudouSessao = async s => {
    sessao = s || null;
    apelido = '';
    regras = null;
    if (sessao) {
      const { data } = await cli.from('perfis').select('apelido').eq('id', sessao.user.id).maybeSingle();
      apelido = (data && data.apelido) || '';
    }
    linhaInicio();
    pegaRegras().catch(() => null);
  };

  // regras da cobrança (servidor); guardadas por 1 minuto
  const pegaRegras = async () => {
    if (regras && Date.now() - regrasEm < 60e3) return regras;
    const { data, error } = await cli.rpc('regras_do_jogo');
    if (error || !data || !data[0]) return null;
    regras = data[0];
    regrasEm = Date.now();
    return regras;
  };

  // linha discreta no menu inicial
  const linhaInicio = () => {
    const el = $('#conta-linha');
    if (!el) return;
    el.hidden = false;
    el.classList.remove('aviso');
    el.innerHTML = sessao
      ? `Jogando como <b>${esc(apelido || 'você')}</b>: seus plantões vão para o ranking. <a href="${BASE}perfil.html">Perfil</a> · <a href="${BASE}ranking.html">Ranking</a>`
      : `Opcional: <a href="${BASE}entrar.html?volta=${encodeURIComponent(location.pathname)}">entre na sua conta</a> para seus plantões irem para o ranking. <a href="${BASE}ranking.html">Ver ranking</a>`;
  };

  // Teste grátis: quantos meios plantões completos cada navegador joga sem plano (config.js, testeGratis;
  // 0 = sem limite). Conta só o plantão que chega ao fim. Fica no aparelho: quem limpar o navegador
  // ganha outro teste, e tudo bem; o ranking e o plantão inteiro continuam presos ao plano no servidor.
  const LIMITE = Number.isFinite(Number(C.testeGratis)) ? Math.max(0, Number(C.testeGratis)) : 1;
  const CHAVE_TESTE = 'upa-teste-gratis';
  const testesFeitos = () => { try { return Number(localStorage.getItem(CHAVE_TESTE)) || 0; } catch (e) { return 0; } };
  const marcaTeste = () => { try { localStorage.setItem(CHAVE_TESTE, String(testesFeitos() + 1)); } catch (e) { /* sem armazenamento */ } };
  const testeAcabou = () => LIMITE > 0 && testesFeitos() >= LIMITE;
  const semPlano = r => !!(r && r.exigir_plano && !r.tenho_plano);

  // Veio do botão "teste grátis" da landing: já deixa o meio plantão escolhido.
  if (/[?&]gratis\b/.test(location.search)) {
    const b = $('#op-dur [data-v="360"]');
    if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
  }

  // Antes de começar: com a cobrança ligada, o plantão inteiro (ou tudo, sem demonstração) pede plano,
  // e o meio plantão grátis vale enquanto o teste deste aparelho não acabou.
  U.podeComecar = async cfg => {
    if (!(await carrega())) return true;
    const r = await pegaRegras().catch(() => null);
    if (!semPlano(r)) return true;
    const demo = r.demo_meio_plantao && cfg.dur === 360;
    if (demo && !testeAcabou()) return true;
    const el = $('#conta-linha');
    if (el) {
      const planos = `<a href="${BASE}index.html#planos">escolha um plano</a>`;
      const entrar = `<a href="${BASE}entrar.html?volta=${encodeURIComponent(location.pathname)}">entre na sua conta</a>`;
      el.hidden = false;
      el.classList.add('aviso');
      if (demo) {
        const n = LIMITE === 1 ? 'Seu meio plantão grátis' : `Seus ${LIMITE} meios plantões grátis`;
        el.innerHTML = sessao
          ? `${n} neste aparelho já ${LIMITE === 1 ? 'foi usado' : 'foram usados'}. Para continuar treinando, ${planos} (a partir de R$ 10,29 por mês).`
          : `${n} neste aparelho já ${LIMITE === 1 ? 'foi usado' : 'foram usados'}. Já assinou? ${entrar}. Se não, ${planos} (a partir de R$ 10,29 por mês).`;
      } else {
        const resto = r.demo_meio_plantao && !testeAcabou() ? ' O meio plantão grátis continua liberado.' : '';
        const alvo = r.demo_meio_plantao ? 'o plantão inteiro' : 'o plantão';
        el.innerHTML = sessao
          ? `Seu plano não está ativo. Para jogar ${alvo}, ${planos}.${resto}`
          : `Para jogar ${alvo}, ${entrar} e ${planos}.${resto}`;
      }
    }
    return false;
  };

  U.aoComecar = cfg => {
    partida = null;
    if (C.rankingNoJogo === false) return;
    carrega().then(async ok => {
      if (!ok || !sessao) return;
      const r = cfg.ritmo == null ? '1' : String(cfg.ritmo);
      const { data, error } = await cli.rpc('iniciar_partida', { p_dur: cfg.dur, p_ritmo: r, p_versao: 'r16' });
      if (error) return console.warn('conta: plantão não registrado:', error.message);
      partida = data;
    });
  };

  U.aoTerminar = async res => {
    const el = $('#fim-rank');
    let convite = '';
    const mostra = html => { if (el) { el.innerHTML = convite + html; el.hidden = false; } };
    if (!(await carrega())) return;
    // fim do meio plantão grátis: conta o teste e convida a continuar (o convite fica acima do ranking)
    const rg = await pegaRegras().catch(() => null);
    if (semPlano(rg) && res.dur === 360) {
      marcaTeste();
      if (testeAcabou()) {
        mostra(`Esse foi o seu meio plantão grátis. Gostou? <a href="${BASE}index.html#planos">Continue com um plano</a> a partir de R$ 10,29 por mês: plantão inteiro, ranking e histórico.`);
        if (!sessao) return;
        convite = el ? el.innerHTML + '<br>' : '';
      }
    }
    if (!sessao) return mostra(`Quer entrar no ranking? <a href="${BASE}entrar.html?volta=${encodeURIComponent(location.pathname)}">Entre na sua conta</a> antes do próximo plantão.`);
    if (!partida) return;
    const id = partida;
    partida = null;
    mostra('Enviando para o ranking…');
    const { data, error } = await cli.rpc('finalizar_partida', {
      p_id: id, p_pontos: res.pontos, p_atendimentos: res.atend, p_media: res.media,
      p_obitos: res.obitos, p_evasoes: res.evasoes, p_rce: res.rce
    });
    const r = data && data[0];
    if (error || !r) return mostra('Não deu para enviar ao ranking agora. Seu resultado ficou só neste aparelho.');
    if (!r.valida) return mostra(`Este plantão ficou fora do ranking (${esc(r.motivo || 'dados inválidos')}).`);
    if (r.posicao == null) return mostra(`Plantão registrado. Para aparecer no ranking, aceite os termos no seu <a href="${BASE}perfil.html">perfil</a>.`);
    mostra(`Ranking do ${DUR[res.dur] || 'plantão'}: você está em <b>${esc(r.posicao)}º</b> de ${esc(r.total)}${r.melhor != null ? `, com sua melhor marca de ${esc(r.melhor)} pontos` : ''}. <a href="${BASE}ranking.html?dur=${res.dur}">Ver ranking</a>`);
  };

  carrega();
})();
