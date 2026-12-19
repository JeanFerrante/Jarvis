// Plantão na UPA · plataforma: cliente Supabase, sessão e o código de cada página
// (landing, entrar, nova senha, perfil e ranking). Página escolhida por <body data-pagina>.
{
  const C = window.UPA_PLATAFORMA || {};
  const P = (window.Plataforma = {});
  const configurada = !!(C.supabaseUrl && C.supabaseChave);
  P.ligada = false;
  // a biblioteca do Supabase só é baixada quando a plataforma está configurada
  const carregaLib = () => new Promise(res => {
    if (window.supabase && window.supabase.createClient) return res();
    const s = document.createElement('script');
    s.src = 'vendor/supabase.js';
    s.onload = s.onerror = () => res();
    document.head.appendChild(s);
  });
  let cliente = null;
  P.cli = () => (P.ligada ? cliente || (cliente = window.supabase.createClient(C.supabaseUrl, C.supabaseChave)) : null);
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  P.esc = esc;
  // endereço absoluto dentro da pasta da plataforma (para os links de e-mail e do Google)
  const url = p => new URL(p, new URL('./', location.href)).href;
  // destino depois do login: só páginas deste mesmo site
  const volta = () => {
    const v = new URLSearchParams(location.search).get('volta');
    if (!v) return 'perfil.html';
    try {
      const u = new URL(v, location.href);
      return u.origin === location.origin ? u.href : 'perfil.html';
    } catch (e) {
      return 'perfil.html';
    }
  };
  const sessao = async () => {
    const c = P.cli();
    if (!c) return null;
    const { data } = await c.auth.getSession();
    return data && data.session;
  };
  P.sessao = sessao;
  const msg = (el, tipo, texto) => {
    if (typeof el === 'string') el = $(el);
    if (!el) return;
    el.hidden = !texto;
    el.className = 'msg ' + (tipo || 'info');
    el.textContent = texto || '';
  };
  const ERROS = [
    [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
    [/email not confirmed/i, 'Confirme o e-mail pelo link que enviamos antes de entrar.'],
    [/already registered|already been registered|user already exists/i, 'Já existe uma conta com este e-mail. Entre ou use “Esqueci a senha”.'],
    [/password should be at least|weak password|password is too short/i, 'A senha precisa de pelo menos 8 caracteres.'],
    [/same.*password|should be different/i, 'A nova senha precisa ser diferente da anterior.'],
    [/rate limit|too many|security purposes/i, 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'],
    [/invalid.*email|unable to validate email|email address .* is invalid/i, 'Confira o e-mail digitado.'],
    [/perfis_apelido_unico|duplicate key/i, 'Esse apelido já está em uso. Escolha outro.'],
    [/apelido_check|violates check constraint/i, 'Apelido: de 3 a 20 letras, números, ponto ou _.'],
    [/failed to fetch|network|load failed/i, 'Sem conexão com o servidor. Confira a internet e tente de novo.'],
    [/jwt|session.*(missing|expired)|not authenticated|auth session/i, 'Sua sessão expirou. Entre de novo.']
  ];
  const erroPt = e => {
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
    for (const [re, t] of ERROS) if (re.test(m)) return t;
    return /[ãçéêíóõú]/i.test(m) ? m : 'Algo deu errado. Tente de novo em instantes.';
  };
  P.erroPt = erroPt;
  const RITMOS = { '0.5': 'bem devagar', '0.75': 'devagar', 1: 'normal', '1.5': 'rápido', 2: 'muito rápido', auto: 'automático' };
  const nomeRitmo = r => RITMOS[r] || 'normal';
  const data = d => (d ? new Date(d).toLocaleDateString('pt-BR') : '');
  const DUR = { 360: 'Meio plantão', 720: 'Plantão inteiro' };
  const desligada = sel => {
    msg(sel, 'info', 'As contas ainda estão sendo ativadas. Enquanto isso, o jogo continua aberto e gratuito, sem login.');
    $$('form input, form button, form select, [data-precisa-conta]').forEach(e => { e.disabled = true; e.setAttribute('aria-disabled', 'true'); });
  };

  // topo: "Entrar" vira "Minha conta" para quem já entrou
  const topo = async () => {
    const a = $('[data-conta]');
    if (!a || !P.ligada) return;
    const s = await sessao().catch(() => null);
    if (s) { a.textContent = 'Minha conta'; a.href = 'perfil.html'; }
  };

  // ------------------------------------------------------------------ planos e pagamento
  // Nome da plataforma de pagamento: a Hotmart (a escolhida), a não ser que o checkout seja da Kiwify.
  const provedor = () => {
    const l = Object.values(C.checkout || {}).find(Boolean) || '';
    return /kiwify/i.test(l) ? 'Kiwify' : 'Hotmart';
  };
  P.provedor = provedor;
  // Link do checkout com o e-mail preenchido e o id da conta (xcod na Hotmart, sck na Kiwify): é assim
  // que o aviso de pagamento chega dizendo de quem é a compra. Só endereços https.
  const linkCompra = (base, s) => {
    let u;
    try { u = new URL(base); } catch (e) { return null; }
    if (u.protocol !== 'https:') return null;
    if (s && s.user) {
      u.searchParams.set('xcod', s.user.id);
      u.searchParams.set('sck', s.user.id);
      if (s.user.email && !u.searchParams.has('email')) u.searchParams.set('email', s.user.email);
    }
    return u.href;
  };
  P.linkCompra = linkCompra;
  const N_PLANO = { mensal: 'Mensal', anual: 'Anual', vitalicio: 'Vitalício' };

  // ------------------------------------------------------------------ landing
  const landing = async () => {
    // celular: a barra fixa de baixo só aparece depois que os botões do topo saem da tela
    const barra = $('.barra-movel'), topo = $('.heroi .bts');
    if (barra && topo && 'IntersectionObserver' in window) {
      document.body.classList.add('barra-auto');
      new IntersectionObserver(([e]) => barra.classList.toggle('vis', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(topo);
    }
    const ck = C.checkout || {};
    const s = P.ligada ? await sessao().catch(() => null) : null;
    const escolhido = new URLSearchParams(location.search).get('plano');
    let algum = false;
    $$('[data-plano]').forEach(b => {
      const plano = b.dataset.plano;
      // só vende com as contas ligadas: sem o banco, o aviso de pagamento não teria onde cair
      const link = P.ligada && ck[plano] ? linkCompra(ck[plano], s) : null;
      if (!link) {
        b.removeAttribute('href');
        b.setAttribute('aria-disabled', 'true');
        b.textContent = 'Em breve';
        return;
      }
      algum = true;
      b.removeAttribute('aria-disabled');
      b.textContent = plano === 'vitalicio' ? 'Comprar' : 'Assinar';
      if (P.ligada && !s) {
        // sem conta, a compra ficaria solta: primeiro entrar (ou criar a conta) e voltar a este plano
        b.href = 'entrar.html?volta=' + encodeURIComponent(`index.html?plano=${plano}#planos`) + '#criar';
        b.removeAttribute('rel');
      } else {
        b.href = link;
        b.rel = 'noopener';
      }
      if (escolhido === plano && s) { b.closest('article')?.classList.add('escolhido'); setTimeout(() => b.focus(), 300); }
    });
    $$('[data-provedor]').forEach(e => { e.textContent = provedor(); });
    const n = $('#planos-nota');
    if (!n) return;
    n.hidden = false;
    if (!algum) n.textContent = 'As assinaturas abrem em breve. Enquanto isso, o jogo está aberto: comece pelo meio plantão grátis.';
    else if (P.ligada && !s) n.innerHTML = 'Para o plano ficar na sua conta, <a href="entrar.html?volta=index.html%23planos">entre</a> ou <a href="entrar.html?volta=index.html%23planos#criar">crie a conta grátis</a> antes de pagar.';
    else if (s) n.innerHTML = `Você vai pagar com a conta <b>${esc(s.user.email || '')}</b>. O plano aparece no seu <a href="perfil.html">perfil</a> assim que o pagamento for aprovado.`;
    else n.textContent = 'Use no pagamento o mesmo e-mail que você usa (ou vai usar) na sua conta.';
  };

  // ------------------------------------------------------------------ entrar / criar conta / esqueci a senha
  const entrar = async () => {
    const abas = $$('[data-aba]');
    const mostra = a => {
      abas.forEach(b => b.setAttribute('aria-selected', String(b.dataset.aba === a)));
      $$('[data-painel]').forEach(f => { f.hidden = f.dataset.painel !== a; });
      msg('#e-msg', '', '');
    };
    abas.forEach(b => b.addEventListener('click', () => { mostra(b.dataset.aba); history.replaceState(null, '', '#' + b.dataset.aba); }));
    mostra(['criar', 'esqueci'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'entrar');
    if (!P.ligada) return desligada('#e-msg');
    const c = P.cli();
    if (await sessao()) return location.replace(volta());
    const ocupa = (form, on) => form.querySelectorAll('button, input').forEach(e => { e.disabled = on; });

    // Google só aparece depois de ligado no Supabase (config.js, google: true); antes, daria erro ao clicar
    if (C.google === false) {
      $('#e-google').hidden = true;
      const ou = $('#e-google').nextElementSibling;
      if (ou && ou.classList.contains('ou')) ou.hidden = true;
    }
    $('#e-google').addEventListener('click', async () => {
      const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: volta() === 'perfil.html' ? url('perfil.html') : volta() } });
      if (error) msg('#e-msg', 'erro', erroPt(error));
    });

    $('#f-entrar').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget;
      ocupa(f, true);
      const { error } = await c.auth.signInWithPassword({ email: $('#en-email').value.trim(), password: $('#en-senha').value });
      ocupa(f, false);
      if (error) return msg('#e-msg', 'erro', erroPt(error));
      location.replace(volta());
    });

    const apelido = $('#cr-apelido');
    const confereApelido = async () => {
      const v = apelido.value.trim();
      const d = $('#cr-apelido-dica');
      if (!/^[A-Za-z0-9_.]{3,20}$/.test(v)) { d.textContent = 'De 3 a 20 caracteres: letras, números, ponto ou _. Aparece no ranking.'; return false; }
      const { data: livre, error } = await c.rpc('apelido_livre', { p_apelido: v });
      if (error) { d.textContent = 'Não deu para conferir agora; tentamos de novo ao criar a conta.'; return true; }
      d.textContent = livre ? `“${v}” está livre.` : `“${v}” já está em uso. Escolha outro.`;
      return !!livre;
    };
    apelido.addEventListener('change', confereApelido);

    $('#f-criar').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget;
      if (!$('#cr-termos').checked) return msg('#e-msg', 'erro', 'Para criar a conta, aceite os termos de uso e a política de privacidade.');
      if ($('#cr-senha').value.length < 8) return msg('#e-msg', 'erro', 'A senha precisa de pelo menos 8 caracteres.');
      if (!(await confereApelido())) return msg('#e-msg', 'erro', 'Escolha um apelido válido e livre.');
      ocupa(f, true);
      const { data: d, error } = await c.auth.signUp({
        email: $('#cr-email').value.trim(),
        password: $('#cr-senha').value,
        options: { emailRedirectTo: url('perfil.html'), data: { apelido: apelido.value.trim(), aceitou_termos: 'true' } }
      });
      ocupa(f, false);
      if (error) return msg('#e-msg', 'erro', erroPt(error));
      // com confirmação de e-mail ligada, um e-mail já cadastrado volta sem identidades
      if (d && d.user && Array.isArray(d.user.identities) && !d.user.identities.length) {
        return msg('#e-msg', 'erro', 'Já existe uma conta com este e-mail. Entre ou use “Esqueci a senha”.');
      }
      if (d && d.session) return location.replace(volta());
      f.reset();
      msg('#e-msg', 'ok', 'Conta criada. Enviamos um link de confirmação para o seu e-mail: abra-o para entrar.');
    });

    $('#f-esqueci').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.currentTarget;
      ocupa(f, true);
      const { error } = await c.auth.resetPasswordForEmail($('#es-email').value.trim(), { redirectTo: url('nova-senha.html') });
      ocupa(f, false);
      if (error) return msg('#e-msg', 'erro', erroPt(error));
      msg('#e-msg', 'ok', 'Se houver uma conta com este e-mail, enviamos um link para criar uma nova senha.');
    });
  };

  // ------------------------------------------------------------------ nova senha (link do e-mail)
  const novaSenha = async () => {
    if (!P.ligada) return desligada('#n-msg');
    const c = P.cli();
    const f = $('#f-nova');
    const libera = () => { f.querySelectorAll('input, button').forEach(e => { e.disabled = false; }); msg('#n-msg', '', ''); };
    f.querySelectorAll('input, button').forEach(e => { e.disabled = true; });
    msg('#n-msg', 'info', 'Conferindo o link…');
    let pronto = false;
    c.auth.onAuthStateChange((ev, s) => { if (s && !pronto) { pronto = true; libera(); } });
    if (await sessao()) { pronto = true; libera(); }
    setTimeout(() => { if (!pronto) msg('#n-msg', 'erro', 'Este link é inválido ou expirou. Peça outro em “Esqueci a senha”.'); }, 4000);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const s1 = $('#n-senha').value, s2 = $('#n-senha2').value;
      if (s1.length < 8) return msg('#n-msg', 'erro', 'A senha precisa de pelo menos 8 caracteres.');
      if (s1 !== s2) return msg('#n-msg', 'erro', 'As duas senhas não conferem.');
      const { error } = await c.auth.updateUser({ password: s1 });
      if (error) return msg('#n-msg', 'erro', erroPt(error));
      f.hidden = true;
      msg('#n-msg', 'ok', 'Senha trocada. Você já está dentro da sua conta.');
      $('#n-depois').hidden = false;
    });
  };

  // ------------------------------------------------------------------ perfil
  const perfil = async () => {
    if (!P.ligada) return desligada('#p-msg');
    const c = P.cli();
    const s = await sessao();
    if (!s) return location.replace('entrar.html?volta=' + encodeURIComponent('perfil.html' + location.search));
    const eu = s.user.id;
    $('#p-email').textContent = s.user.email || '';
    $('#p-conteudo').hidden = false;
    const { data: pf, error } = await c.from('perfis').select('apelido,nome,faculdade,semestre,aceitou_termos_em').eq('id', eu).single();
    if (error) return msg('#p-msg', 'erro', erroPt(error));
    $('#p-titulo').textContent = pf.apelido;
    $('#pf-apelido').value = pf.apelido || '';
    $('#pf-nome').value = pf.nome || '';
    $('#pf-faculdade').value = pf.faculdade || '';
    $('#pf-semestre').value = pf.semestre ? String(pf.semestre) : '';
    $('#p-termos').hidden = !!pf.aceitou_termos_em;
    $('#p-aceitar').addEventListener('click', async () => {
      if (!$('#p-termos-ok').checked) return msg('#p-msg', 'erro', 'Marque a caixa para aceitar.');
      const { error: e2 } = await c.rpc('aceitar_termos');
      if (e2) return msg('#p-msg', 'erro', erroPt(e2));
      $('#p-termos').hidden = true;
      msg('#p-msg', 'ok', 'Obrigado! Termos aceitos.');
    });
    $('#f-perfil').addEventListener('submit', async e => {
      e.preventDefault();
      const ap = $('#pf-apelido').value.trim();
      if (!/^[A-Za-z0-9_.]{3,20}$/.test(ap)) return msg('#p-msg', 'erro', 'Apelido: de 3 a 20 letras, números, ponto ou _.');
      const sem = $('#pf-semestre').value;
      const { error: e2 } = await c.from('perfis').update({
        apelido: ap, nome: $('#pf-nome').value.trim() || null, faculdade: $('#pf-faculdade').value.trim() || null, semestre: sem ? +sem : null
      }).eq('id', eu);
      if (e2) return msg('#p-msg', 'erro', erroPt(e2));
      $('#p-titulo').textContent = ap;
      msg('#p-msg', 'ok', 'Perfil salvo.');
    });
    // plano
    const mostraPlano = p => {
      const nome = p ? N_PLANO[p.plano] || p.plano : '';
      $('#p-plano').textContent = !p ? 'Nenhum plano'
        : p.status === 'cancelada' ? `${nome} · cancelado, acesso até ${data(p.fim)}`
        : p.fim ? `${nome} · ativo, válido até ${data(p.fim)}` : `${nome} · ativo, sem vencimento`;
      $('#p-plano-dica').hidden = !!p;
      const g = $('#p-plano-gerir');
      if (g) {
        g.hidden = !p || p.plano === 'vitalicio' || p.status === 'cancelada';
        g.textContent = `A assinatura renova sozinha e a data avança a cada pagamento. Para cancelar ou trocar o cartão, use a área de compras da ${provedor()} (link no e-mail da compra).`;
      }
      return p;
    };
    const lePlano = () => c.rpc('meu_plano').then(({ data: pl }) => mostraPlano(pl && pl[0]));
    lePlano();
    // de volta do checkout (página de obrigado → perfil.html?compra=ok): espera o aviso do pagamento chegar
    if (new URLSearchParams(location.search).has('compra')) {
      history.replaceState(null, '', 'perfil.html');
      msg('#p-msg', 'info', 'Pagamento enviado! Assim que a plataforma confirmar, o plano aparece aqui. Cartão e Pix costumam levar menos de um minuto; boleto, até 3 dias úteis.');
      let n = 0;
      const espera = setInterval(async () => {
        const p = await lePlano().catch(() => null);
        if (p) { clearInterval(espera); msg('#p-msg', 'ok', `Plano ${N_PLANO[p.plano] || ''} ativo. Bom plantão!`); }
        else if (++n >= 24) clearInterval(espera);
      }, 5000);
    }
    // posições
    for (const d of [360, 720]) {
      c.rpc('minha_posicao', { p_dur: d, p_periodo: 'geral' }).then(({ data: r }) => {
        const x = r && r[0];
        $(`#p-pos-${d}`).textContent = x ? `${x.posicao}º` : '—';
        $(`#p-pos-${d}-d`).textContent = x ? `de ${x.total} · melhor: ${x.pontos} pontos` : 'Ainda sem plantão válido';
      });
    }
    // histórico
    const { data: ps } = await c.from('partidas').select('dur,ritmo,pontos,atendimentos,media,valida,motivo_invalida,iniciada_em,finalizada_em').order('iniciada_em', { ascending: false }).limit(20);
    const fin = (ps || []).filter(p => p.finalizada_em);
    $('#p-hist').innerHTML = fin.length
      ? fin.map(p => `<tr><td>${esc(data(p.finalizada_em))}</td><td>${esc(DUR[p.dur] || p.dur)}</td><td>${esc(nomeRitmo(p.ritmo))}</td><td class="n">${esc(p.pontos)}</td><td class="n">${esc(p.atendimentos)}</td><td class="n">${esc(p.media)}</td><td>${p.valida ? 'no ranking' : 'fora do ranking: ' + esc(p.motivo_invalida || '')}</td></tr>`).join('')
      : '<tr><td colspan="7" class="vazio">Nenhum plantão registrado ainda. Entre no jogo com a conta aberta e termine um plantão.</td></tr>';
    $('#p-sair').addEventListener('click', async () => { await c.auth.signOut(); location.replace('index.html'); });
    $('#f-apagar').addEventListener('submit', async e => {
      e.preventDefault();
      if ($('#ap-confirma').value.trim() !== $('#pf-apelido').value.trim()) return msg('#ap-msg', 'erro', 'Digite o seu apelido exatamente como está para confirmar.');
      const { error: e2 } = await c.rpc('apagar_minha_conta');
      if (e2) return msg('#ap-msg', 'erro', erroPt(e2));
      await c.auth.signOut().catch(() => {});
      location.replace('index.html?conta=apagada');
    });
  };

  // ------------------------------------------------------------------ ranking
  const ranking = async () => {
    const q = new URLSearchParams(location.search);
    let dur = q.get('dur') === '720' ? 720 : 360, per = q.get('periodo') === 'mes' ? 'mes' : 'geral';
    const marca = () => {
      $$('[data-dur]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.dur === dur)));
      $$('[data-periodo]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.periodo === per)));
      $('#r-titulo').textContent = `${DUR[dur]} · ${per === 'mes' ? 'este mês' : 'geral'}`;
    };
    const corpo = $('#r-corpo');
    const carrega = async () => {
      marca();
      history.replaceState(null, '', `?dur=${dur}&periodo=${per}`);
      if (!P.ligada) {
        corpo.innerHTML = '<tr><td colspan="8" class="vazio">O ranking abre quando as contas forem ativadas. Enquanto isso, jogue à vontade: o jogo está aberto.</td></tr>';
        return;
      }
      corpo.innerHTML = '<tr><td colspan="8" class="vazio">Carregando…</td></tr>';
      const c = P.cli();
      const { data: r, error } = await c.rpc('ranking', { p_dur: dur, p_periodo: per, p_limite: 100 });
      if (error) { corpo.innerHTML = `<tr><td colspan="8" class="vazio">${esc(erroPt(error))}</td></tr>`; return; }
      corpo.innerHTML = r && r.length
        ? r.map(x => `<tr${x.eu ? ' class="eu"' : ''}><td class="pos">${esc(x.posicao)}º</td><td>${esc(x.apelido)}${x.eu ? ' (você)' : ''}</td><td>${esc([x.faculdade, x.semestre ? x.semestre + 'º sem.' : ''].filter(Boolean).join(' · '))}</td><td class="n"><b>${esc(x.pontos)}</b></td><td class="n">${esc(x.atendimentos)}</td><td class="n">${esc(x.media)}</td><td>${esc(nomeRitmo(x.ritmo))}</td><td>${esc(data(x.data))}</td></tr>`).join('')
        : `<tr><td colspan="8" class="vazio">Ninguém pontuou ${per === 'mes' ? 'neste mês' : 'ainda'}. Termine um ${DUR[dur].toLowerCase()} logado e seja o primeiro.</td></tr>`;
      const s = await sessao();
      const minha = $('#r-minha');
      minha.hidden = true;
      if (s && !(r || []).some(x => x.eu)) {
        const { data: m } = await c.rpc('minha_posicao', { p_dur: dur, p_periodo: per });
        if (m && m[0]) { minha.hidden = false; minha.textContent = `Sua melhor posição: ${m[0].posicao}º de ${m[0].total}, com ${m[0].pontos} pontos.`; }
      }
      if (!s) { minha.hidden = false; minha.innerHTML = 'Quer aparecer aqui? <a href="entrar.html#criar">Crie sua conta grátis</a> e termine um plantão logado.'; }
    };
    $$('[data-dur]').forEach(b => b.addEventListener('click', () => { dur = +b.dataset.dur; carrega(); }));
    $$('[data-periodo]').forEach(b => b.addEventListener('click', () => { per = b.dataset.periodo; carrega(); }));
    carrega();
  };

  // tabelas .stack no celular: cada célula ganha o nome da coluna
  new MutationObserver(() => {
    for (const c of document.querySelectorAll('.stack td:not([data-l]):not(.vazio)')) {
      let i = 0, p = c;
      while ((p = p.previousElementSibling)) i += p.colSpan;
      const h = c.closest('table').rows[0].cells[i];
      c.dataset.l = h ? h.textContent : '';
    }
  }).observe(document, { childList: true, subtree: true });

  const PAGINAS = { landing, entrar, 'nova-senha': novaSenha, perfil, ranking };
  const ini = async () => {
    if (configurada) await carregaLib();
    P.ligada = configurada && !!(window.supabase && window.supabase.createClient);
    topo();
    const f = PAGINAS[document.body.dataset.pagina];
    if (f) Promise.resolve(f()).catch(e => { console.error(e); const m = $('.msg'); if (m) msg(m, 'erro', erroPt(e)); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ini);
  else ini();
}
