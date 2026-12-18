/* Plantão na UPA — ponte opcional entre o jogo e a conta (ranking e plano).
   Sem a URL e a chave em plataforma/js/config.js, não faz nada: nenhuma requisição, nenhum botão novo,
   e o jogo segue exatamente como antes. Configurada, o login continua opcional: quem não entra joga igual;
   quem entra tem o plantão registrado e vê a posição no ranking no fim.
   Cobrança: só vale quando ligada no servidor (tabela ajustes, exigir_plano). Aí o plantão inteiro pede
   um plano ativo e o meio plantão segue grátis como demonstração (se demo_meio_plantao estiver ligado).
   Se o servidor não responder, o jogo libera. Plano: docs/PLATAFORMA.md. */
(() => {
  const U = window.UPA, C = window.UPA_PLATAFORMA || {};
  if (!U || !C.supabaseUrl || !C.supabaseChave) return;
  const BASE = new URL('plataforma/', location.href).href;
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

  // Antes de começar: com a cobrança ligada, o plantão inteiro (ou tudo, sem demonstração) pede plano.
  U.podeComecar = async cfg => {
    if (!(await carrega())) return true;
    const r = await pegaRegras().catch(() => null);
    if (!r || !r.exigir_plano || r.tenho_plano) return true;
    if (r.demo_meio_plantao && cfg.dur === 360) return true;
    const el = $('#conta-linha');
    if (el) {
      const planos = `<a href="${BASE}index.html#planos">escolha um plano</a>`;
      const demo = r.demo_meio_plantao ? ' O meio plantão continua grátis.' : '';
      el.hidden = false;
      el.classList.add('aviso');
      const alvo = r.demo_meio_plantao ? 'o plantão inteiro' : 'o plantão';
      el.innerHTML = sessao
        ? `Seu plano não está ativo. Para jogar ${alvo}, ${planos}.${demo}`
        : `Para jogar ${alvo}, <a href="${BASE}entrar.html?volta=${encodeURIComponent(location.pathname)}">entre na sua conta</a> e ${planos}.${demo}`;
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
    const mostra = html => { if (el) { el.innerHTML = html; el.hidden = false; } };
    if (!(await carrega())) return;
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
