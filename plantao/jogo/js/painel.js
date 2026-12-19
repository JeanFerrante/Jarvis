/* Plantão na UPA — painel de desempenho e lista de estudos.
   Funciona em dois lugares: no fim do plantão (index.html), para salvar o plantão e copiar
   a lista de estudos, e na página painel.html, que mostra tudo o que o estudante acertou e
   errou. Não depende do motor 3D: só de window.UPA_DADOS (casos) e window.UPA_REFS.
   Os plantões ficam só neste navegador (localStorage, os últimos 8); sem armazenamento,
   o link do painel leva os dados no próprio endereço (#d=...).
   Expõe window.UPA_PAINEL = { registro, salva, historico, apaga, link, ler, resumo, estudos, texto, textoTema, copiar, monta }. */
window.UPA_PAINEL = (() => {
  'use strict';
  const CHAVE = 'upa-painel', MAX = 8;
  const MANCHESTER = 'Mackway-Jones K, Marsden J, Windle J (orgs.). Emergency Triage: Manchester Triage Group. 3ª ed. Wiley-Blackwell, 2014 (Sistema Manchester de Classificação de Risco).';
  const RITMOS = { 0.5: 'bem devagar', 0.75: 'devagar', 1: 'normal', 1.5: 'rápido', 2: 'muito rápido', auto: 'automático' };
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = () => window.UPA_DADOS;
  const REFS = () => window.UPA_REFS || { casos: {} };
  let IDX = null;
  const ind = () => IDX || (IDX = {
    caso: Object.fromEntries(D().CASOS.map(c => [c.id, c])),
    med: Object.fromEntries(D().MEDS.map(m => [m.id, m.n])),
    exa: Object.fromEntries(D().EXAMES.map(e => [e.id, e.n]))
  });
  const caso = id => ind().caso[id];
  const finalizado = l => l.conc !== 'Óbito' && l.conc !== 'Evasão';
  const ehErro = i => i.cls === 'erro' || i.pts < 0;
  const sinal = n => `${n > 0 ? '+' : ''}${n}`;

  // ---------------------------------------------------------------- registro e armazenamento
  const registro = (s, x) => ({
    v: 1, id: Date.now().toString(36), data: new Date().toISOString(), dur: s.dur, ritmo: s.cfg && s.cfg.ritmo != null ? s.cfg.ritmo : 1,
    pontos: s.pontos, media: x.media, restam: x.restam || 0, st: { ...s.st },
    casos: s.log.map(l => ({ ...l })), rcps: (s.rcps || []).map(r => ({ ...r }))
  });
  const historico = () => {
    try { const v = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  };
  // Guarda no começo da lista; se faltar espaço, descarta os mais antigos. Devolve se conseguiu.
  const salva = reg => {
    let h;
    try { h = [reg, ...historico().filter(r => r.id !== reg.id)].slice(0, MAX); } catch (e) { return false; }
    while (h.length) {
      try { localStorage.setItem(CHAVE, JSON.stringify(h)); return JSON.parse(localStorage.getItem(CHAVE))[0].id === reg.id; } catch (e) { h.pop(); }
    }
    return false;
  };
  const apaga = () => { try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ } };
  const b64 = txt => {
    const by = new TextEncoder().encode(txt);
    let s = '';
    for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const deB64 = t => {
    const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)));
  };
  const link = (reg, salvo, base = 'painel.html') => salvo ? `${base}#p=${reg.id}` : `${base}#d=${b64(JSON.stringify(reg))}`;
  // Plantão pedido pelo endereço (#p=id ou #d=dados); sem nada, o mais recente.
  const ler = (hash = location.hash) => {
    const h = historico();
    const m = /^#([pd])=(.+)$/.exec(hash || '');
    if (m && m[1] === 'd') { try { return { reg: JSON.parse(deB64(m[2])), hist: h }; } catch (e) { /* endereço quebrado */ } }
    if (m && m[1] === 'p') { const r = h.find(x => x.id === m[2]); if (r) return { reg: r, hist: h }; }
    return { reg: h[0] || null, hist: h };
  };

  // ---------------------------------------------------------------- números do painel
  const AREAS = [
    ['dx', 'Diagnóstico correto', 'atendimentos'],
    ['req', 'Medicações essenciais prescritas', 'medicações'],
    ['ex', 'Exames essenciais pedidos', 'exames'],
    ['dest', 'Destino adequado', 'atendimentos'],
    ['espera', 'Atendido dentro da meta de espera', 'atendimentos'],
    ['seg', 'Sem conduta perigosa', 'atendimentos'],
    ['desn', 'Sem exame desnecessário', 'atendimentos'],
    ['rcp', 'Decisões certas na reanimação', 'decisões']
  ];
  const resumo = reg => {
    const fins = reg.casos.filter(finalizado);
    const conta = {};
    for (const [k] of AREAS) conta[k] = { a: 0, n: 0 };
    for (const l of fins) {
      const it = l.itens || [];
      for (const i of it) if (i.n != null && conta[i.k] && i.k !== 'seg' && i.k !== 'desn') { conta[i.k].a += i.a; conta[i.k].n += i.n; }
      for (const k of ['seg', 'desn']) { conta[k].n++; if (!it.some(i => i.k === k && i.pts < 0)) conta[k].a++; }
    }
    for (const r of reg.rcps || []) for (const i of r.itens || []) if (i.k === 'decisoes') { conta.rcp.a += i.a; conta.rcp.n += i.n; }
    const cores = {};
    for (const l of fins) { const k = l.cor || (caso(l.caso) || {}).cor; const c = cores[k] || (cores[k] = { n: 0, soma: 0 }); c.n++; c.soma += l.nota; }
    const ordem = ['vermelho', 'laranja', 'amarelo', 'verde', 'azul'];
    return {
      areas: AREAS.map(([k, n, u]) => ({ k, n: n, u, a: conta[k].a, tot: conta[k].n })),
      cores: ordem.filter(c => cores[c]).map(c => ({ cor: c, n: cores[c].n, media: Math.round(cores[c].soma / cores[c].n) })),
      fins
    };
  };

  // ---------------------------------------------------------------- lista de estudos
  const GERAIS = {
    fila: {
      titulo: 'Classificação de risco e controle da fila',
      explicacao: 'No Sistema Manchester, vermelho é atendimento imediato, laranja em até 10 min, amarelo em até 60 min, verde em até 120 min e azul em até 240 min. Pacientes graves pioram enquanto esperam: chame primeiro vermelhos e laranjas, reavalie quem passou da meta e não deixe a sala vermelha sem médico.',
      conduta: ['Olhe a fila e o radar a cada atendimento finalizado.', 'Vermelho e laranja primeiro; quem passou da meta sobe na prioridade.', 'Paciente grave piorando no corredor: atenda já, antes que pare.'],
      refs: [MANCHESTER]
    },
    espera: {
      titulo: 'Tempo de espera e evasão',
      explicacao: 'Quem espera além da meta da sua cor pode piorar ou ir embora sem atendimento, e quem sai sem avaliação costuma voltar pior. Atenda pela gravidade, resolva os casos simples rapidamente e use a observação para liberar a porta.',
      conduta: ['Casos verdes e azuis resolvidos em poucos minutos liberam a fila.', 'Mantenha um olho na sala de espera mesmo durante casos longos.'],
      refs: [MANCHESTER]
    }
  };
  const nomesGrupos = (gs, idx) => gs.map(g => [].concat(g).map(id => idx[id] || id).join(' ou ')).join('; ');
  const condutaDo = c => {
    const I = ind(), Dd = D();
    const melhor = Object.keys(c.destino).sort((a, b) => c.destino[b] - c.destino[a])[0];
    const l = [
      `Medicações essenciais: ${c.req.length ? nomesGrupos(c.req, I.med) : 'nenhuma obrigatória'}.`,
      `Exames essenciais: ${c.essEx.length ? nomesGrupos(c.essEx, I.exa) : 'nenhum obrigatório'}.`,
      `Destino: ${Dd.DESTINOS[melhor] || melhor}.`
    ];
    const ruins = Object.keys(c.ruim || {});
    if (ruins.length) l.push(`Evitar: ${ruins.map(id => `${I.med[id] || id} (${c.ruim[id][1].replace(/\.$/, '')})`).join('; ')}.`);
    return l;
  };
  const estudos = reg => {
    const temas = new Map();
    const tema = (id, base) => {
      if (!temas.has(id)) temas.set(id, { id, porque: [], peso: 0, ...base });
      return temas.get(id);
    };
    const doCaso = (c, motivos, peso) => {
      const t = tema('caso:' + c.id, { tipo: 'caso', titulo: c.dx, explicacao: c.perola, conduta: condutaDo(c), ddx: c.ddx || [], refs: (REFS().casos[c.id] || []).slice(0, 3) });
      for (const m of motivos) if (!t.porque.includes(m)) t.porque.push(m);
      t.peso = Math.max(t.peso, peso);
    };
    const geral = (k, motivo, peso) => {
      const t = tema('geral:' + k, { tipo: 'geral', ...GERAIS[k], ddx: [] });
      t.porque.push(motivo);
      t.peso = Math.max(t.peso, peso);
    };
    for (const l of reg.casos) {
      const c = caso(l.caso);
      if (!c) continue;
      if (l.conc === 'Evasão') { geral('espera', `${l.nome} (${c.dx}) foi embora sem atendimento.`, 2); continue; }
      if (l.conc === 'Óbito') {
        if (/sem atendimento/i.test(l.desf)) geral('fila', `${l.nome} parou sem atendimento a tempo (${c.dx}).`, 3);
        doCaso(c, [`Óbito: ${l.desf.toLowerCase()}.`], 3);
        continue;
      }
      const erros = (l.itens || []).filter(ehErro).map(i => i.t);
      if (erros.length) doCaso(c, erros, l.nota < 40 ? 2 : 1 + (100 - Math.max(0, l.nota)) / 200);
    }
    for (const r of reg.rcps || []) {
      const erros = (r.itens || []).filter(ehErro).map(i => i.t);
      if (!erros.length && r.ok) continue;
      const fv = r.ritmo === 'fv';
      const t = tema('rcp:' + r.caso, {
        tipo: 'rcp', titulo: `Reanimação: PCR em ${fv ? 'FV/TV sem pulso' : 'AESP/assistolia'} (${r.dx})`, explicacao: r.perola,
        conduta: [
          'Ciclos de 2 min: compressões de 100 a 120/min, 5 a 6 cm, retorno completo do tórax e mínimo de pausas.',
          fv ? 'Ritmo chocável: choque, RCP imediata, adrenalina depois do 2º choque e amiodarona depois do 3º.' : 'Ritmo não chocável: sem choque, adrenalina 1 mg o quanto antes, repetida a cada 3 a 5 min.',
          `Causas reversíveis deste paciente: ${r.causas && r.causas.length ? r.causas.join(', ') : 'nenhuma evidente'}.`
        ],
        ddx: [], refs: (REFS().casos.pcr || []).slice(0, 3)
      });
      if (!r.ok) t.porque.push(`${r.nome}: sem retorno da circulação.`);
      for (const e of erros) if (!t.porque.includes(e)) t.porque.push(e);
      t.peso = Math.max(t.peso, r.ok ? 1.5 : 2.5);
    }
    return [...temas.values()].sort((a, b) => b.peso - a.peso);
  };

  const dataBR = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR'); };
  const horaBR = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
  const cabecalho = reg => `Plantão de ${reg.dur >= 720 ? '12 h' : '6 h'} em ${dataBR(reg.data)} · ${reg.pontos} pontos · nota média ${reg.media} · ${reg.st.atend} atendimento${reg.st.atend === 1 ? '' : 's'}`;
  const textoTema = (t, i) => {
    const l = [`${i + 1}) ${t.titulo}`];
    if (t.porque.length) { l.push('Por que estudar:'); for (const p of t.porque) l.push(`• ${p}`); }
    if (t.explicacao) l.push('Explicação:', t.explicacao);
    if (t.conduta && t.conduta.length) { l.push('Conduta esperada:'); for (const c of t.conduta) l.push(`• ${c}`); }
    if (t.ddx && t.ddx.length) l.push(`Diagnósticos diferenciais: ${t.ddx.join(', ')}.`);
    if (t.refs && t.refs.length) { l.push('Para ler:'); for (const r of t.refs) l.push(`- ${r}`); }
    return l.join('\n');
  };
  const texto = (reg, temas = estudos(reg)) => {
    const l = ['LISTA DE ESTUDOS · Plantão na UPA', cabecalho(reg), ''];
    if (temas.length) {
      l.push(`${temas.length} tema${temas.length > 1 ? 's' : ''} para estudar, do mais urgente para o menos urgente.`, '');
      temas.forEach((t, i) => l.push(textoTema(t, i), ''));
    } else {
      l.push('Nenhum erro registrado neste plantão. Revisão rápida das pérolas dos casos atendidos:', '');
      const vistos = new Set();
      for (const x of reg.casos) {
        const c = caso(x.caso);
        if (!c || vistos.has(c.id)) continue;
        vistos.add(c.id);
        l.push(`• ${c.dx}: ${c.perola}`, '');
      }
    }
    l.push('Casos fictícios, para fins educativos: as condutas não substituem os protocolos da sua instituição.');
    return l.join('\n');
  };

  // Copia para a área de transferência (com plano B para navegadores e molduras sem permissão).
  const copiar = async txt => {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(txt); return true; }
    } catch (e) { /* tenta o plano B */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
      const foco = document.activeElement;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (foco && foco.focus) foco.focus({ preventScroll: true });
      return ok;
    } catch (e) { return false; }
  };

  // ---------------------------------------------------------------- página do painel
  const COR = c => (D().CORES[c] || { hex: '#888', n: c }).hex;
  const NOMECOR = c => (D().CORES[c] || { n: 'Sem classificação' }).n;
  // paciente que parou antes da classificação de risco: usa a cor do caso
  const corDe = l => l.cor || (caso(l.caso) || {}).cor;
  const icone = cls => cls === 'ok' ? '<b class="ic ok" aria-label="acerto">✓</b>' : cls === 'erro' ? '<b class="ic erro" aria-label="erro">✕</b>' : '<b class="ic meio" aria-label="observação">•</b>';
  const itensHtml = it => `<ul class="itens">${it.map(i => `<li class="${i.cls}">${icone(i.cls)}<span>${esc(i.t)}</span><i>${i.pts ? sinal(i.pts) : ''}</i></li>`).join('')}</ul>`;
  const temaHtml = (t, i) => `<article class="tema" id="tema-${i + 1}">
      <header><h3><span>${i + 1}</span>${esc(t.titulo)}</h3><button type="button" class="sec" data-copia="${i}">Copiar este tema</button></header>
      ${t.porque.length ? `<h4>Por que estudar</h4><ul>${t.porque.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      ${t.explicacao ? `<h4>Explicação</h4><p>${esc(t.explicacao)}</p>` : ''}
      ${t.conduta && t.conduta.length ? `<h4>Conduta esperada</h4><ul>${t.conduta.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      ${t.ddx && t.ddx.length ? `<h4>Diagnósticos diferenciais</h4><p>${esc(t.ddx.join(', '))}.</p>` : ''}
      ${t.refs && t.refs.length ? `<h4>Para ler</h4><ol class="refs">${t.refs.map(r => `<li>${esc(r)}</li>`).join('')}</ol>` : ''}
    </article>`;

  // Tema: automático (segue o aparelho), claro ou escuro; o mesmo que se escolhe no jogo.
  const TEMAS = ['auto', 'light', 'dark'], NOMETEMA = { auto: 'automático', light: 'claro', dark: 'escuro' };
  const temaAtual = () => document.documentElement.dataset.theme || 'auto';
  const botaoTema = () => `<button type="button" class="sec" id="pn-tema" title="Trocar entre automático, claro e escuro">Tema: ${NOMETEMA[temaAtual()]}</button>`;
  const ligaTema = raiz => {
    const b = raiz.querySelector('#pn-tema');
    b.addEventListener('click', () => {
      const t = TEMAS[(TEMAS.indexOf(temaAtual()) + 1) % TEMAS.length];
      if (t === 'auto') delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = t;
      try { localStorage.setItem('upa-tema', JSON.stringify(t)); } catch (e) { /* sem armazenamento */ }
      b.textContent = `Tema: ${NOMETEMA[t]}`;
    });
  };

  const monta = raiz => {
    const { reg, hist } = ler();
    if (!reg) {
      raiz.innerHTML = `<section class="vazio"><h1>Painel de desempenho</h1><p>Nenhum plantão salvo neste navegador. Termine um plantão e abra o painel pelo botão da passagem de plantão.</p><p><a class="btn" href="index.html">Ir para o jogo</a> ${botaoTema()}</p></section>`;
      ligaTema(raiz);
      return;
    }
    const R = resumo(reg), temas = estudos(reg), txt = texto(reg, temas);
    const fins = R.fins, comErro = reg.casos.filter(l => !finalizado(l) || (l.itens || []).some(ehErro));
    const perdas = reg.casos.filter(l => !finalizado(l));
    const k = [[reg.pontos, 'pontos'], [reg.st.atend, 'atendimentos'], [reg.media, 'nota média'], [reg.st.obitos, 'óbitos'], [reg.st.evasoes, 'evasões'], [reg.st.rce, 'retornos da circulação']];
    const pct = (a, n) => n ? Math.round((100 * a) / n) : null;
    const areas = R.areas.filter(a => a.tot).map(a => {
      const p = pct(a.a, a.tot);
      return `<div class="barra" tabindex="0" data-tip="${esc(`${a.n}: ${a.a} de ${a.tot} ${a.u} (${p}%)`)}"><span class="rot">${esc(a.n)}</span><span class="trilho"><i style="width:${p}%"></i></span><span class="val">${p}%<small>${a.a} de ${a.tot}</small></span></div>`;
    }).join('') || '<p class="suave">Sem atendimentos finalizados neste plantão.</p>';
    const cores = R.cores.map(c => `<div class="barra" tabindex="0" data-tip="${esc(`${NOMECOR(c.cor)}: nota média ${c.media} em ${c.n} atendimento${c.n > 1 ? 's' : ''}`)}"><span class="rot"><i class="chip" style="background:${COR(c.cor)}"></i>${esc(NOMECOR(c.cor))}</span><span class="trilho"><i style="width:${Math.max(0, Math.min(100, c.media))}%;background:${COR(c.cor)}"></i></span><span class="val">${c.media}<small>${c.n} atend.</small></span></div>`).join('');
    const casoHtml = l => {
      const c = caso(l.caso), it = l.itens || [];
      const ok = it.filter(i => i.cls === 'ok').length, er = it.filter(ehErro).length;
      const f = ['todos', !finalizado(l) ? 'perda' : '', !finalizado(l) || er ? 'erro' : ''].join(' ');
      const refs = c ? (REFS().casos[c.id] || []) : [];
      return `<details class="caso" data-f="${f}"><summary><i class="chip" style="background:${COR(corDe(l))}" title="${esc(NOMECOR(corDe(l)))}"></i>
        <span class="quem"><b>${esc(l.nome)}</b>${l.idade ? `, ${l.idade} anos` : ''} · ${esc(l.dx)}<small>${esc(l.conc)} · ${esc(l.desf)}</small></span>
        <span class="cont"><b class="ic ok">✓</b>${ok} <b class="ic erro">✕</b>${er}</span><b class="nota ${l.nota >= 65 ? 'boa' : l.nota >= 40 ? 'media' : 'ruim'}">${sinal(l.nota)}</b></summary>
        <div class="corpo">${itensHtml(it)}
        ${c && finalizado(l) ? `<div class="perola"><b>Pérola clínica</b>${esc(c.perola)}</div>` : ''}
        ${refs.length ? `<details class="refs-c"><summary>Referências deste caso (${refs.length})</summary><ol>${refs.map(r => `<li>${esc(r)}</li>`).join('')}</ol></details>` : ''}</div></details>`;
    };
    const rcpHtml = r => `<details class="caso"><summary><i class="chip" style="background:${COR(corDe(r))}" title="${esc(NOMECOR(corDe(r)))}"></i>
        <span class="quem"><b>${esc(r.nome)}</b> · ${r.ritmo === 'fv' ? 'FV/TV sem pulso' : 'AESP/assistolia'}<small>${esc(r.dx)} · ${r.ok ? `retorno da circulação após ${r.ciclos} ciclo(s)` : 'sem retorno da circulação'}</small></span>
        <span class="cont">${r.causas && r.causas.length ? esc(r.causas.join(', ')) : 'sem causa evidente'}</span><b class="nota ${r.ok ? 'boa' : 'ruim'}">${sinal(r.pts)}</b></summary>
        <div class="corpo">${itensHtml(r.itens || [])}<div class="perola"><b>Pérola clínica</b>${esc(r.perola)}</div></div></details>`;
    const opcoes = hist.length > 1 || (hist.length && hist[0].id !== reg.id)
      ? `<label class="hist">Plantões salvos neste navegador <select id="pn-hist">${(hist.some(h => h.id === reg.id) ? hist : [reg, ...hist]).map(h => `<option value="${h.id}"${h.id === reg.id ? ' selected' : ''}>${dataBR(h.data)} ${horaBR(h.data)} · ${h.dur >= 720 ? '12 h' : '6 h'} · ${h.pontos} pts</option>`).join('')}</select></label>` : '';
    raiz.innerHTML = `
      <header class="topo"><div><p class="marca">Plantão na UPA</p><h1>Painel de desempenho</h1>
        <p class="sub">${esc(cabecalho(reg))} · chegada de pacientes ${esc(RITMOS[reg.ritmo] || 'normal')} · terminou às ${horaBR(reg.data)}</p></div>
        <nav>${opcoes}${botaoTema()}<a class="btn sec" href="index.html">Voltar ao jogo</a><a class="btn" href="#estudos">Lista de estudos</a></nav></header>
      <section class="kpis">${k.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</section>
      <div class="duas">
        <section class="bloco"><h2>Desempenho por área</h2><p class="suave">Quanto do esperado você fez em cada parte do atendimento.</p>${areas}</section>
        <section class="bloco"><h2>Nota média por classificação de risco</h2><p class="suave">De −60 a 110 pontos por atendimento; a barra vai de 0 a 100.</p>${cores || '<p class="suave">Sem atendimentos finalizados.</p>'}</section>
      </div>
      <section class="bloco"><h2>Atendimentos</h2>
        <div class="filtros" role="group" aria-label="Filtrar atendimentos">
          <button type="button" class="seg" data-f="todos" aria-pressed="true">Todos (${reg.casos.length})</button>
          <button type="button" class="seg" data-f="erro" aria-pressed="false">Com erros (${comErro.length})</button>
          <button type="button" class="seg" data-f="perda" aria-pressed="false">Óbitos e evasões (${perdas.length})</button>
          <button type="button" class="seg" id="pn-abre" aria-pressed="false">Abrir todos</button>
        </div>
        <div id="pn-casos">${reg.casos.length ? reg.casos.map(casoHtml).join('') : '<p class="suave">Nenhum atendimento finalizado.</p>'}</div>
        ${reg.restam ? `<p class="suave">${reg.restam} paciente${reg.restam > 1 ? 's' : ''} em atendimento passou${reg.restam > 1 ? 'aram' : ''} para o próximo plantonista.</p>` : ''}
      </section>
      ${(reg.rcps || []).length ? `<section class="bloco"><h2>Reanimações</h2>${reg.rcps.map(rcpHtml).join('')}</section>` : ''}
      <section class="bloco" id="estudos"><h2>Lista de estudos</h2>
        <p>${temas.length ? `${temas.length} tema${temas.length > 1 ? 's' : ''} a partir dos seus erros, do mais urgente para o menos urgente, já com a explicação. Copie e cole onde quiser: caderno, Notion, WhatsApp.` : 'Nenhum erro registrado: a lista traz as pérolas dos casos atendidos para revisão.'}</p>
        <div class="acoes"><button type="button" id="pn-copiar">Copiar lista de estudos</button><button type="button" class="sec" id="pn-baixar">Baixar como texto (.txt)</button><span id="pn-msg" role="status"></span></div>
        <textarea id="pn-texto" class="texto" readonly hidden aria-label="Lista de estudos em texto"></textarea>
        ${temas.map(temaHtml).join('')}
      </section>
      <footer class="rodape"><p>Os plantões ficam salvos só neste navegador (os últimos ${MAX}). Casos fictícios, para fins educativos: as condutas não substituem os protocolos da sua instituição.</p>
        <button type="button" class="sec" id="pn-apaga">Apagar os plantões salvos</button></footer>
      <div id="pn-tip" class="tip" role="tooltip" hidden></div>`;

    // filtros
    const $ = s => raiz.querySelector(s);
    raiz.querySelector('.filtros').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'pn-abre') {
        const abrir = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(abrir));
        b.textContent = abrir ? 'Fechar todos' : 'Abrir todos';
        for (const d of raiz.querySelectorAll('#pn-casos > details:not([hidden])')) d.open = abrir;
        return;
      }
      for (const x of raiz.querySelectorAll('.filtros [data-f]')) x.setAttribute('aria-pressed', String(x === b));
      for (const d of raiz.querySelectorAll('#pn-casos > details')) d.hidden = !d.dataset.f.split(' ').includes(b.dataset.f);
    });
    // copiar e baixar
    const msg = t => { $('#pn-msg').textContent = t; };
    const mostraTexto = t => { const ta = $('#pn-texto'); ta.value = t; ta.hidden = false; ta.focus(); ta.select(); };
    $('#pn-copiar').addEventListener('click', async () => {
      if (await copiar(txt)) msg('Lista copiada: cole onde quiser.');
      else { mostraTexto(txt); msg('Não deu para copiar sozinho: o texto está selecionado, use Ctrl+C (ou toque e segure).'); }
    });
    raiz.addEventListener('click', async e => {
      const b = e.target.closest('[data-copia]');
      if (!b) return;
      const t = textoTema(temas[+b.dataset.copia], +b.dataset.copia);
      const ok = await copiar(t);
      b.textContent = ok ? 'Copiado!' : 'Não copiou';
      if (!ok) { mostraTexto(t); msg('Selecionei o texto do tema: use Ctrl+C.'); }
      setTimeout(() => { b.textContent = 'Copiar este tema'; }, 1800);
    });
    $('#pn-baixar').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' }));
      a.download = `estudos-plantao-${dataBR(reg.data).split('/').reverse().join('-')}.txt`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      msg('Arquivo de texto baixado.');
    });
    raiz.querySelector('a[href="#estudos"]').addEventListener('click', e => { e.preventDefault(); $('#estudos').scrollIntoView({ behavior: 'smooth' }); $('#pn-copiar').focus({ preventScroll: true }); });
    ligaTema(raiz);
    const sel = $('#pn-hist');
    if (sel) sel.addEventListener('change', () => { location.hash = 'p=' + sel.value; });
    $('#pn-apaga').addEventListener('click', () => {
      if (!confirm('Apagar todos os plantões salvos neste navegador?')) return;
      apaga();
      history.replaceState(null, '', location.pathname);
      monta(raiz);
    });
    // dica ao passar o mouse ou focar uma barra
    const tip = $('#pn-tip');
    const mostra = el => {
      tip.textContent = el.dataset.tip;
      tip.hidden = false;
      const r = el.querySelector('.trilho').getBoundingClientRect(), t = tip.getBoundingClientRect();
      tip.style.left = `${Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2)) + scrollX}px`;
      tip.style.top = `${r.top + scrollY - t.height - 8}px`;
    };
    for (const el of raiz.querySelectorAll('.barra[data-tip]')) {
      el.addEventListener('pointerenter', () => mostra(el));
      el.addEventListener('focus', () => mostra(el));
      el.addEventListener('pointerleave', () => { tip.hidden = true; });
      el.addEventListener('blur', () => { tip.hidden = true; });
    }
    document.title = `Painel de desempenho · ${dataBR(reg.data)} · Plantão na UPA`;
  };

  return { registro, salva, historico, apaga, link, ler, resumo, estudos, texto, textoTema, copiar, monta };
})();
