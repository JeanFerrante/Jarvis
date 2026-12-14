/* Plantão na UPA — procedimentos guiados em 3D.
   Sutura de ferimento, intubação orotraqueal em sequência rápida e apendicectomia
   aberta (treino de centro cirúrgico). Cada procedimento é uma sequência de passos:
   o jogador escolhe a próxima ação na bandeja e faz a parte manual na cena (pintar a
   antissepsia, infiltrar, dar os pontos, laringoscopia, incisão, ligaduras).
   A cena tem cena e câmera próprias e é desenhada pelo mesmo renderizador do jogo.
   Medidas em centímetros. */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const $ = U.$, esc = U.esc, Som = U.Som, PI = Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const sst = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const embaralha = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pesoDe = p => p.peso || (p.sexo === 'F' ? 62 : 76) + ((p.id || 3) * 37) % 15 - 7;
  const corPeleDe = p => (p.ap && p.ap.pele) || '#d9a77f';

  // ---------------------------------------------------------------- cena de fora
  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, 0.5, 1400);
  cena.add(new THREE.HemisphereLight(0xeef4ff, 0x30383a, 0.8));
  cena.add(new THREE.AmbientLight(0x3c4248, 0.32));
  const foco = new THREE.DirectionalLight(0xfff4e6, 0.78);
  foco.position.set(-20, 120, 40);
  cena.add(foco);
  const salaMat = new THREE.MeshLambertMaterial({ color: 0x6d8f96, side: THREE.BackSide });
  const sala = new THREE.Mesh(new THREE.BoxGeometry(900, 420, 900), salaMat);
  sala.position.y = 120;
  cena.add(sala);
  const pisoMat = new THREE.MeshLambertMaterial({ color: 0x55666a });
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), pisoMat);
  piso.rotation.x = -PI / 2;
  piso.position.y = -88;
  cena.add(piso);
  {
    // foco cirúrgico pendurado
    const lamp = new THREE.Group();
    const metal = new THREE.MeshLambertMaterial({ color: 0xc9d0d4 });
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 90, 8), metal);
    haste.position.y = 45;
    lamp.add(haste);
    const cupula = new THREE.Mesh(new THREE.CylinderGeometry(22, 30, 10, 20), metal);
    lamp.add(cupula);
    const vidro = new THREE.Mesh(new THREE.CircleGeometry(26, 20), new THREE.MeshBasicMaterial({ color: 0xfffbe8 }));
    vidro.rotation.x = PI / 2;
    vidro.position.y = -5.2;
    lamp.add(vidro);
    lamp.position.set(30, 175, -40);
    cena.add(lamp);
  }
  const raiz = new THREE.Group();
  cena.add(raiz);

  // ---------------------------------------------------------------- cena da laringoscopia
  const cenaL = new THREE.Scene();
  cenaL.background = new THREE.Color(0x040203);
  const camL = new THREE.PerspectiveCamera(62, 1, 0.05, 60);
  cenaL.add(camL);
  cenaL.add(new THREE.AmbientLight(0x6a4448, 0.6));
  const luzL = new THREE.PointLight(0xfff0dc, 1.5, 14, 1.3);
  cenaL.add(luzL);
  const farol = new THREE.PointLight(0xffe8d8, 0.7, 20, 1);
  camL.add(farol);
  farol.position.set(0, 0.3, 0);
  let FAR = null;

  // ---------------------------------------------------------------- utilidades 3D
  const M = (cor, o) => new THREE.MeshLambertMaterial(Object.assign({ color: cor }, o || {}));
  const MP = (cor, o) => new THREE.MeshPhongMaterial(Object.assign({ color: cor, shininess: 70, specular: 0x5a4040 }, o || {}));
  const METAL = () => MP(0xcfd6da, { shininess: 110, specular: 0xffffff });
  const malha = (geo, mat, pai, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (pai || raiz).add(m); return m; };
  const caixa = (w, h, d, mat, pai, x, y, z) => malha(new THREE.BoxGeometry(w, h, d), mat, pai, x, y, z);
  const cil = (r1, r2, h, seg, mat, pai, x, y, z) => malha(new THREE.CylinderGeometry(r1, r2, h, seg), mat, pai, x, y, z);
  const esf = (r, mat, pai, x, y, z, ws = 12, hs = 9) => malha(new THREE.SphereGeometry(r, ws, hs), mat, pai, x, y, z);
  const grupo = (pai, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); (pai || raiz).add(g); return g; };
  const tuboPor = (pts, r, mat, pai, seg = 24) => malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8, false), mat, pai);
  const limpa = g => {
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    });
    while (g.children.length) g.remove(g.children[0]);
  };
  // alinha o eixo y de um objeto com a direção d
  const apontaY = (o, d) => o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());

  // Plano de pele com textura de canvas: base, camada de tinta (antissepsia), desenho por cima e furos.
  const criaPele = (w, d, corBase, desenhos) => {
    const cw = 512, ch = Math.round((512 * d) / w);
    const cv = U.tela(cw, ch), g = cv.getContext('2d');
    const tinta = U.tela(cw, ch), gt = tinta.getContext('2d');
    const base = U.tela(cw, ch), gb = base.getContext('2d');
    gb.fillStyle = corBase;
    gb.fillRect(0, 0, cw, ch);
    for (let i = 0; i < 1600; i++) {
      gb.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.035)';
      gb.fillRect(Math.random() * cw, Math.random() * ch, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
    const tex = new THREE.CanvasTexture(cv);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5 }));
    mesh.rotation.x = -PI / 2;
    const e = cw / w;
    const P = {
      mesh, e, w, d, g, gt, furos: [],
      px: (x, z) => [(x - (mesh.position.x - w / 2)) * e, (z - (mesh.position.z - d / 2)) * e],
      redesenha() {
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, cw, ch);
        g.drawImage(base, 0, 0);
        if (desenhos.base) desenhos.base(g, P.px, e);
        g.drawImage(tinta, 0, 0);
        if (desenhos.topo) desenhos.topo(g, P.px, e);
        if (P.furos.length) {
          g.globalCompositeOperation = 'destination-out';
          for (const f of P.furos) f(g, P.px, e);
          g.globalCompositeOperation = 'source-over';
        }
        tex.needsUpdate = true;
      },
      pinta(x, z, r, cor) {
        const [a, b] = P.px(x, z);
        gt.fillStyle = cor;
        gt.beginPath();
        gt.arc(a, b, r * e, 0, 2 * PI);
        gt.fill();
      }
    };
    return P;
  };

  // ---------------------------------------------------------------- animação
  let anims = [];
  const anima = (dur, f) => new Promise(res => { anims.push({ t: 0, dur: Math.max(0.001, dur), f, res }); });
  const espera = s => anima(s, () => {});

  // ---------------------------------------------------------------- interface
  const raizUI = document.createElement('section');
  raizUI.id = 'proc';
  raizUI.hidden = true;
  raizUI.setAttribute('aria-label', 'Procedimento guiado');
  raizUI.innerHTML = `
    <div id="proc-palco"></div>
    <div id="proc-visor" hidden></div>
    <header id="proc-topo">
      <div class="pt-tit"><small id="proc-local"></small><h2 id="proc-tit"></h2><p id="proc-pac"></p></div>
      <div id="proc-placar"></div>
      <button type="button" id="proc-sair">Sair</button>
    </header>
    <aside id="proc-passos"></aside>
    <div id="proc-mon" hidden>
      <div><span>FC</span><b data-m="fc">--</b></div>
      <div><span>SpO₂</span><b data-m="spo2">--</b></div>
      <div><span>PA</span><b data-m="pa">--</b></div>
      <div><span>EtCO₂</span><b data-m="etco2">--</b></div>
      <canvas id="proc-onda" width="300" height="56"></canvas>
    </div>
    <div id="proc-msg" aria-live="polite"></div>
    <div id="proc-fb" aria-live="polite"></div>
    <div id="proc-ctrl" hidden></div>
    <div id="proc-quiz" hidden></div>
    <nav id="proc-bandeja" aria-label="Bandeja de ações"></nav>
    <div id="proc-fim" class="modal" hidden><div class="cartao" role="dialog" aria-modal="true" aria-labelledby="pf-tit">
      <h2 id="pf-tit"></h2><p id="pf-sub"></p>
      <div class="nota-g"><b id="pf-nota"></b><span id="pf-conc"></span></div>
      <ul class="itens" id="pf-itens"></ul>
      <div class="perola" id="pf-perola"></div>
      <div class="botoes"><button type="button" class="primario" id="pf-ok">Concluir</button></div>
    </div></div>`;
  document.body.appendChild(raizUI);
  const ui = {};
  ['palco', 'visor', 'topo', 'local', 'tit', 'pac', 'placar', 'sair', 'passos', 'mon', 'onda', 'msg', 'fb', 'ctrl', 'quiz', 'bandeja', 'fim'].forEach(k => { ui[k] = document.getElementById('proc-' + k); });
  // posições que dependem da altura do título e da bandeja
  const layout = () => {
    if (raizUI.hidden) return;
    raizUI.style.setProperty('--topo-h', ui.topo.offsetHeight + 'px');
    raizUI.style.setProperty('--bh', ui.bandeja.offsetHeight + 'px');
  };
  addEventListener('resize', () => { if (R) layout(); });
  const og = ui.onda.getContext('2d');

  let R = null;
  U.procAtivo = () => !!R;
  // ganchos para os testes automáticos
  U._proc = () => R;
  U._procProj = (x, y, z, lar) => {
    const v = V3(x, y, z).project(lar ? camL : cam);
    const r = ui.palco.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  };

  const msg = h => { ui.msg.innerHTML = h || ''; ui.msg.hidden = !h; };
  const fb = (t, tipo) => {
    const el = document.createElement('p');
    el.className = 'pfb ' + (tipo || '');
    el.textContent = t;
    ui.fb.prepend(el);
    while (ui.fb.children.length > 3) ui.fb.lastChild.remove();
    setTimeout(() => el.remove(), tipo === 'erro' ? 8000 : 5000);
  };
  const placar = () => { ui.placar.innerHTML = `<b>${Math.max(0, Math.round(R.pts))}%</b><span>acerto</span>`; };
  const errar = (t, pts) => {
    if (!R) return;
    R.pts -= pts;
    R.erros.push({ t, pts });
    fb(t, 'erro');
    Som.falha();
    placar();
  };
  const listaPassos = () => {
    const feitos = R.feitos.map(t => `<li>${esc(t)}</li>`).join('');
    ui.passos.innerHTML = `<h3>${R.i < R.total ? `Passo ${R.i + 1} de ${R.total}` : 'Concluído'}</h3><ol>${feitos}</ol>`;
    ui.passos.scrollTop = ui.passos.scrollHeight;
  };
  const montaBandeja = () => {
    ui.bandeja.innerHTML = R.ordem.map(it => `<button type="button" data-id="${it.id}" class="${R.usados.has(it.id) ? 'usado' : ''}">${esc(it.n)}</button>`).join('');
    layout();
  };
  // botões de controle (seguráveis) da etapa manual
  const ctrl = bts => {
    R.hold = {};
    if (!bts || !bts.length) { ui.ctrl.hidden = true; ui.ctrl.innerHTML = ''; R.ctrlFn = null; return; }
    R.ctrlFn = {};
    ui.ctrl.innerHTML = bts.map(b => `<button type="button" data-k="${b.k}" class="${b.cls || ''}"${b.oculto ? ' hidden' : ''}>${esc(b.t)}</button>`).join('');
    bts.forEach(b => { if (b.fn) R.ctrlFn[b.k] = b.fn; });
    ui.ctrl.hidden = false;
  };
  ui.ctrl.addEventListener('pointerdown', e => {
    const b = e.target.closest('button[data-k]');
    if (!b || !R) return;
    e.preventDefault();
    const k = b.dataset.k;
    if (R.ctrlFn && R.ctrlFn[k]) { Som.clique(); R.ctrlFn[k](); return; }
    R.hold[k] = true;
    b.classList.add('ativo');
    try { b.setPointerCapture(e.pointerId); } catch (er) { /* sem captura */ }
  });
  const soltaCtrl = e => {
    const b = e.target.closest('button[data-k]');
    if (!b || !R || !R.hold) return;
    R.hold[b.dataset.k] = false;
    b.classList.remove('ativo');
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => ui.ctrl.addEventListener(t, soltaCtrl));
  ui.ctrl.addEventListener('click', e => {
    // teclado: Enter/Espaço num botão de ação imediata
    const b = e.target.closest('button[data-k]');
    if (b && R && R.ctrlFn && R.ctrlFn[b.dataset.k] && e.detail === 0) R.ctrlFn[b.dataset.k]();
  });

  // ---------------------------------------------------------------- escolha na bandeja, perguntas e checklists
  const escolha = ps => new Promise(res => {
    R.esp = { ps, res, erros: 0 };
    msg(`<b>${esc(ps.pede || 'Qual é o próximo passo?')}</b><span>Escolha na bandeja.</span>`);
    ui.bandeja.classList.add('ativa');
    ui.bandeja.querySelectorAll('.dica').forEach(b => b.classList.remove('dica'));
  });
  const escolhe = id => {
    if (!R) return;
    const e = R.esp;
    if (!e) { fb('Termine a etapa atual primeiro.', 'info'); return; }
    Som.clique();
    const ps = e.ps, it = R.itens[id];
    if (ps.ok.includes(id)) {
      R.esp = null;
      ui.bandeja.classList.remove('ativa');
      R.usados.add(id);
      montaBandeja();
      e.res(id);
      return;
    }
    if (R.usados.has(id)) { fb(`“${it.n}” já foi feito.`, 'info'); return; }
    if (ps.suave && ps.suave[id]) { fb(ps.suave[id], 'info'); return; }
    const porque = (ps.erro && ps.erro[id]) || it.porque || `Ainda não é a hora de “${it.n.toLowerCase()}”. ${ps.dica || ''}`;
    if (e.erros < 2) errar(porque, it.grave || 3);
    else fb(porque, 'erro');
    e.erros++;
    if (e.erros >= 2) {
      ps.ok.forEach(k => { const b = ui.bandeja.querySelector(`[data-id="${k}"]`); if (b) b.classList.add('dica'); });
      msg(`<b>${esc(ps.pede || 'Qual é o próximo passo?')}</b><span>${esc(ps.dica || '')} A ação certa está destacada.</span>`);
    }
  };
  ui.bandeja.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) escolhe(b.dataset.id); });

  const quiz = q => new Promise(res => {
    const r0 = R;
    const ops = q.fixa ? q.ops : embaralha(q.ops);
    R.quizOps = ops;
    ui.quiz.innerHTML = `<div class="pq"><p>${esc(q.t)}</p>${q.sub ? `<small>${esc(q.sub)}</small>` : ''}<div class="pq-ops">${ops.map((o, i) => `<button type="button" data-i="${i}">${esc(o.t)}</button>`).join('')}</div></div>`;
    ui.quiz.hidden = false;
    let tent = 0;
    ui.quiz.onclick = ev => {
      const b = ev.target.closest('button[data-i]');
      if (!b || b.disabled || R !== r0) return;
      const o = ops[+b.dataset.i];
      if (o.ok) {
        b.classList.add('certo');
        Som.aviso();
        if (o.msg) fb(o.msg, 'ok');
        ui.quiz.onclick = null;
        setTimeout(() => { if (R !== r0) return; ui.quiz.hidden = true; res(o); }, 650);
      } else {
        b.classList.add('errado');
        b.disabled = true;
        tent++;
        errar(o.msg || 'Não é a melhor escolha.', o.pts ?? (tent > 1 ? 2 : 4));
      }
    };
    setTimeout(() => { const b = ui.quiz.querySelector('button'); if (b && !document.body.classList.contains('toque')) b.focus({ preventScroll: true }); }, 30);
  });

  const lista = q => new Promise(res => {
    const r0 = R;
    const itens = embaralha(q.itens), sel = new Set();
    R.listaItens = itens;
    let tentou = false;
    ui.quiz.innerHTML = `<div class="pq"><p>${esc(q.t)}</p><small>Marque o que precisa estar pronto antes de começar e confirme.</small><div class="pq-chk">${itens.map((it, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(it.t)}</button>`).join('')}</div><button type="button" class="primario" data-ok>Confirmar</button></div>`;
    ui.quiz.hidden = false;
    ui.quiz.onclick = ev => {
      const b = ev.target.closest('button');
      if (!b || R !== r0) return;
      if (b.dataset.i != null) {
        const i = +b.dataset.i;
        if (sel.has(i)) sel.delete(i); else sel.add(i);
        b.setAttribute('aria-pressed', String(sel.has(i)));
        Som.clique();
        return;
      }
      if (!b.hasAttribute('data-ok')) return;
      const falta = itens.filter((it, i) => it.ess && !sel.has(i));
      const demais = itens.filter((it, i) => it.errado && sel.has(i));
      if (!falta.length && !demais.length) {
        ui.quiz.onclick = null;
        ui.quiz.hidden = true;
        Som.aviso();
        const extra = itens.filter((it, i) => it.bom && sel.has(i));
        if (extra.length) fb(`Bom: ${extra.map(it => it.t.toLowerCase()).join('; ')}.`, 'ok');
        res();
        return;
      }
      const t = [falta.length ? `Falta: ${falta.map(it => it.t.toLowerCase()).join('; ')}.` : '', ...demais.map(it => it.errado)].join(' ').trim();
      if (!tentou) errar(t, Math.min(8, 2 * (falta.length + demais.length)));
      else fb(t, 'erro');
      tentou = true;
    };
  });

  // ---------------------------------------------------------------- interações na cena
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const acerta = (ev, alvos, camera) => {
    const r = ui.palco.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera || cam);
    return ray.intersectObjects(alvos, false)[0] || null;
  };
  ui.palco.addEventListener('pointerdown', e => {
    if (!R || !R.ptr) return;
    e.preventDefault();
    try { ui.palco.setPointerCapture(e.pointerId); } catch (er) { /* sem captura */ }
    R.apertado = true;
    if (R.ptr.down) R.ptr.down(e);
  });
  ui.palco.addEventListener('pointermove', e => { if (R && R.ptr && R.ptr.move) R.ptr.move(e, R.apertado); });
  const solta = e => { if (!R) return; const era = R.apertado; R.apertado = false; if (era && R.ptr && R.ptr.up) R.ptr.up(e); };
  ui.palco.addEventListener('pointerup', solta);
  ui.palco.addEventListener('pointercancel', solta);
  ui.palco.addEventListener('wheel', e => { if (R && R.ptr && R.ptr.roda) { e.preventDefault(); R.ptr.roda(e.deltaY); } }, { passive: false });

  // Pintar a pele (antissepsia): arrastar sobre a pele até cobrir a área ao redor do alvo.
  const pintar = o => new Promise(res => {
    const amostras = [];
    for (let i = 0; i < 140; i++) {
      const a = Math.random() * 2 * PI, rr = Math.sqrt(lerp(o.rIn * o.rIn, o.rOut * o.rOut, Math.random()));
      amostras.push({ x: o.cx + Math.cos(a) * rr * (o.sx || 1), z: o.cz + Math.sin(a) * rr, ok: false });
    }
    let feito = 0, ult = null;
    const passa = h => {
      if (!h) return;
      const p = h.point;
      const pts = ult ? Math.max(1, Math.ceil(ult.distanceTo(p) / (o.pincel * 0.5))) : 1;
      for (let i = 1; i <= pts; i++) {
        const q = ult ? ult.clone().lerp(p, i / pts) : p;
        o.pele.pinta(q.x, q.z, o.pincel, o.cor);
        for (const s of amostras) if (!s.ok && Math.hypot(s.x - q.x, s.z - q.z) < o.pincel) { s.ok = true; feito++; }
      }
      ult = p.clone();
      o.pele.redesenha();
      const k = feito / amostras.length;
      msg(`<b>${esc(o.titulo)}</b><span>${esc(o.instr)} Cobertura: ${Math.round(Math.min(1, k / o.meta) * 100)}%</span>`);
      if (k >= o.meta) { R.ptr = null; Som.aviso(); res(); }
    };
    msg(`<b>${esc(o.titulo)}</b><span>${esc(o.instr)} Cobertura: 0%</span>`);
    R.ptr = {
      down: e => { ult = null; passa(acerta(e, [o.pele.mesh])); },
      move: (e, ap) => { if (ap) passa(acerta(e, [o.pele.mesh])); },
      up: () => { ult = null; }
    };
  });

  // Cliques em alvos da cena (infiltrar, dar pontos, ligar estruturas).
  const cliques = o => new Promise(res => {
    const r0 = R;
    let n = 0, ocup = false;
    const fim = () => { R.ptr = null; ctrl(null); res(); };
    R.ptr = {
      down: async e => {
        if (ocup || R !== r0) return;
        const h = acerta(e, o.alvos, o.camera);
        if (!h) { if (o.fora) fb(o.fora, 'info'); return; }
        const v = o.valida ? o.valida(h) : { ok: true };
        if (!v.ok) { if (v.pts) errar(v.msg, v.pts); else fb(v.msg, 'info'); return; }
        ocup = true;
        if (o.apos) await o.apos(h, v);
        if (R !== r0) return;
        ocup = false;
        n++;
        if (o.prog) o.prog(n);
        if (o.n && n >= o.n) fim();
      }
    };
    if (o.terminar) {
      ctrl([{ k: 'fim', t: o.terminar.t, cls: 'forte', fn: () => {
        if (ocup) return;
        const v = o.terminar.valida();
        if (!v.ok) { if (v.pts) errar(v.msg, v.pts); else fb(v.msg, 'info'); return; }
        fim();
      } }]);
    }
  });

  // Segurar (botão, Espaço ou pressionar a cena) até completar.
  const segurar = o => new Promise(res => {
    let k = 0;
    ctrl([{ k: 'seg', t: o.rotulo, cls: 'forte' }]);
    R.ptr = { down: () => { R.hold.cena = true; }, up: () => { R.hold.cena = false; } };
    R.tickInt = dt => {
      const ativo = R.hold.seg || R.hold.cena || R.tec.Space;
      if (ativo) k = Math.min(1, k + dt / o.seg);
      if (o.tick) o.tick(k, dt, ativo);
      msg(`<b>${esc(o.titulo)}</b><span>${esc(o.instr)} ${o.prog ? o.prog(k) : Math.round(k * 100) + '%'}</span>`);
      if (k >= 1) { R.tickInt = null; R.ptr = null; ctrl(null); Som.aviso(); res(); }
    };
  });

  // Arrastar uma linha sobre a pele (incisão).
  const linha = o => new Promise(res => {
    let a = null, b = null;
    msg(`<b>${esc(o.titulo)}</b><span>${esc(o.instr)}</span>`);
    R.ptr = {
      down: e => { const h = acerta(e, [o.pele.mesh]); a = h ? h.point.clone() : null; b = null; },
      move: (e, ap) => {
        if (!ap || !a) return;
        const h = acerta(e, [o.pele.mesh]);
        if (!h) return;
        b = h.point.clone();
        o.previa(a, b);
      },
      up: () => {
        if (!a || !b) { o.previa(null, null); return; }
        const v = o.valida(a, b);
        if (!v.ok) { o.previa(null, null); if (v.pts) errar(v.msg, v.pts); else fb(v.msg, 'info'); a = b = null; return; }
        R.ptr = null;
        res({ a, b });
      }
    };
  });

  // ---------------------------------------------------------------- monitor (intubação)
  let monT = 0, bipT = 0, ondaX = 0;
  const desenhaMonitor = dt => {
    const m = R.mon;
    if (!m) return;
    monT -= dt;
    bipT -= dt;
    if (bipT <= 0 && m.bip) {
      bipT = 60 / Math.max(30, m.fc);
      Som.tom(420 + clamp(m.spo2 - 70, 0, 30) * 16, 0.05, 'sine', 0.025);
    }
    // onda de capnografia
    const W = ui.onda.width, H = ui.onda.height;
    const passo = dt * 90;
    for (let i = 0; i < passo; i++) {
      ondaX = (ondaX + 1) % W;
      og.fillStyle = '#07110c';
      og.fillRect(ondaX, 0, 6, H);
      let y = H - 6;
      if (m.capno > 0) {
        const fase = (R.tempo * (m.fr / 60)) % 1;
        const plato = fase < 0.45 ? sst(0, 0.08, fase) : 1 - sst(0.45, 0.52, fase);
        y = H - 6 - plato * (H - 16) * clamp(m.capno / 45, 0, 1.1);
      }
      og.fillStyle = '#f2d14b';
      og.fillRect(ondaX, y, 2, 2);
    }
    if (monT > 0) return;
    monT = 0.15;
    const set = (k, v, alarme) => { const el = ui.mon.querySelector(`[data-m="${k}"]`); el.textContent = v; el.classList.toggle('alarme', !!alarme); };
    set('fc', Math.round(m.fc), m.fc < 50 || m.fc > 130);
    set('spo2', Math.round(m.spo2), m.spo2 < 90);
    set('pa', m.pa, m.pas < 90);
    set('etco2', m.capno > 0 ? Math.round(m.capno) : '--', false);
  };

  // ---------------------------------------------------------------- abrir, rodar e fechar
  const FAB = {};
  U.abreProcedimento = (tipo, ctx) => {
    if (R || !FAB[tipo]) return false;
    const def = FAB[tipo](ctx);
    R = {
      tipo, def, ctx, p: ctx.p, pts: 100, erros: [], feitos: [], usados: new Set(), itens: {}, ordem: [],
      i: 0, total: 0, visao: 'fora', esp: null, ptr: null, tickInt: null, mon: null, hold: {}, tec: {},
      tempo: 0, apertado: false, ctrlFn: null, drogas: []
    };
    def.bandeja.forEach(it => { R.itens[it.id] = it; });
    R.ordem = embaralha(def.bandeja);
    anims = [];
    limpa(raiz);
    salaMat.color.set(def.sala || 0x6d8f96);
    ui.mon.hidden = true;
    def.monta();
    cam.position.copy(def.cam.p);
    R.cam = { p: def.cam.p.clone(), a: def.cam.a.clone(), olha: def.cam.a.clone() };
    cam.lookAt(R.cam.a);
    ui.local.textContent = def.local || '';
    ui.tit.textContent = def.titulo;
    ui.pac.textContent = def.sub || '';
    ui.visor.hidden = true;
    ui.fim.hidden = true;
    ui.quiz.hidden = true;
    ui.fb.innerHTML = '';
    ui.sair.textContent = 'Sair';
    ui.sair.classList.remove('confirma');
    ctrl(null);
    placar();
    montaBandeja();
    raizUI.hidden = false;
    raizUI.classList.remove('lar');
    document.body.classList.add('em-proc');
    layout();
    if (document.pointerLockElement) document.exitPointerLock();
    executa();
    return true;
  };
  const enquadra = (p, a) => { R.cam.p.copy(p); R.cam.a.copy(a); };

  const executa = async () => {
    const r = R, def = r.def;
    const ativos = def.passos.filter(ps => !ps.cond || ps.cond());
    r.total = ativos.length;
    for (let i = 0; i < ativos.length; i++) {
      if (R !== r) return;
      const ps = ativos[i];
      r.i = i;
      listaPassos();
      if (ps.cam) enquadra(ps.cam.p, ps.cam.a);
      const id = await escolha(ps);
      if (R !== r) return;
      if (ps.faz) await ps.faz(id);
      if (R !== r) return;
      r.feitos.push(ps.feito || r.itens[id].n);
      if (ps.okMsg) fb(ps.okMsg, 'ok');
    }
    r.i = ativos.length;
    listaPassos();
    msg('');
    termina();
  };

  const termina = () => {
    const pct = clamp(Math.round(R.pts), 0, 100);
    const conc = pct >= 90 ? 'Excelente' : pct >= 75 ? 'Bom' : pct >= 55 ? 'Regular' : 'Precisa treinar';
    R.pct = pct;
    Som.sucesso();
    ui.fim.querySelector('#pf-tit').textContent = `${R.def.titulo}: concluída`;
    ui.fim.querySelector('#pf-sub').textContent = R.def.sub || '';
    ui.fim.querySelector('#pf-nota').textContent = `${pct}%`;
    ui.fim.querySelector('#pf-conc').textContent = conc;
    const itens = R.erros.length
      ? R.erros.map(e => `<li class="erro"><span>${esc(e.t)}</span><i>−${e.pts}</i></li>`).join('')
      : '<li class="ok"><span>Sem erros: sequência e técnica corretas.</span><i>✓</i></li>';
    ui.fim.querySelector('#pf-itens').innerHTML = itens;
    ui.fim.querySelector('#pf-perola').innerHTML = `<b>Pérola</b>${esc(R.def.perola)}`;
    ui.fim.querySelector('#pf-ok').textContent = R.ctx.treino ? 'Voltar' : 'Voltar ao plantão';
    ui.fim.hidden = false;
    ui.bandeja.classList.remove('ativa');
    setTimeout(() => { const b = ui.fim.querySelector('#pf-ok'); if (b) b.focus({ preventScroll: true }); }, 40);
  };
  const fecha = res => {
    const r = R;
    if (!r) return;
    R = null;
    anims = [];
    limpa(raiz);
    raizUI.hidden = true;
    document.body.classList.remove('em-proc');
    ui.quiz.onclick = null;
    if (r.ctx.aoFim) r.ctx.aoFim(Object.assign({ titulo: r.def.titulo, min: r.def.min, drogas: r.drogas }, res));
    const c = document.getElementById('cena');
    if (c) c.focus({ preventScroll: true });
  };
  ui.fim.querySelector('#pf-ok').addEventListener('click', () => { if (R) fecha({ pct: R.pct }); });
  const pedeSair = () => {
    if (!R) return;
    if (!ui.fim.hidden) { fecha({ pct: R.pct }); return; }
    if (ui.sair.classList.contains('confirma')) { fecha({ abortado: true }); return; }
    ui.sair.classList.add('confirma');
    ui.sair.textContent = 'Sair sem concluir?';
    setTimeout(() => { if (R) { ui.sair.classList.remove('confirma'); ui.sair.textContent = 'Sair'; } }, 3500);
  };
  ui.sair.addEventListener('click', pedeSair);

  const TECLAS = ['Space', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyV'];
  addEventListener('keydown', e => {
    if (!R) return;
    const a = document.activeElement;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); pedeSair(); return; }
    if (TECLAS.includes(e.code)) {
      if (e.code === 'Space' && a && a.tagName === 'BUTTON' && !ui.palco.contains(a) && (R.tickInt === null)) return;
      e.preventDefault();
      R.tec[e.code] = true;
    }
    e.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', e => { if (R && TECLAS.includes(e.code)) R.tec[e.code] = false; }, true);
  addEventListener('blur', () => { if (R) { R.tec = {}; R.hold = {}; } });

  const olhaTmp = new THREE.Vector3();
  U.procTick = dt => {
    if (!R) return;
    R.tempo += dt;
    const lista2 = anims;
    for (const a of lista2.slice()) {
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.f(k);
      if (k >= 1) { const i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); a.res(); }
    }
    if (!R) return;
    if (R.tickInt) R.tickInt(dt);
    if (R && R.def.tick) R.def.tick(dt);
    if (!R) return;
    const k = 1 - Math.exp(-dt * 3.5);
    cam.position.lerp(R.cam.p, k);
    R.cam.olha.lerp(R.cam.a, k);
    olhaTmp.copy(R.cam.olha);
    cam.lookAt(olhaTmp);
    if (R.mon && !ui.mon.hidden) desenhaMonitor(dt);
  };
  // Em tela baixa (celular deitado) o título, a mensagem e a bandeja ocupam
  // boa parte da altura: desloca o centro da cena para a faixa livre entre
  // eles e afasta um pouco a câmera. Em tela em pé, abre o campo de visão.
  const enq = { y: 0, z: 1 };
  const ajustaTela = (c, laringe) => {
    const W = innerWidth, H = innerHeight;
    let y = 0, z = W / H < 1.5 ? Math.max(0.5, W / H / 1.5) : 1;
    if (!laringe && H <= 520) {
      const topo = ui.topo.getBoundingClientRect().bottom;
      let base = H - ui.bandeja.offsetHeight;
      if (!ui.ctrl.hidden) base = Math.min(base, ui.ctrl.getBoundingClientRect().top);
      if (!ui.msg.hidden) base = Math.min(base, ui.msg.getBoundingClientRect().top);
      base = Math.max(base, topo + 80);
      y = H / 2 - (topo + base) / 2;
      z *= clamp((base - topo) / (H * 0.62), 0.62, 1);
    }
    const k = laringe ? 1 : 0.2;
    enq.y += (y - enq.y) * k;
    enq.z += (z - enq.z) * k;
    const mudou = Math.abs(c.aspect - W / H) > 1e-3 || Math.abs(c.zoom - enq.z) > 1e-3 ||
      !c.view || Math.abs(c.view.offsetY - enq.y) > 0.3 || c.view.fullWidth !== W || c.view.fullHeight !== H;
    if (!mudou) return;
    c.aspect = W / H;
    c.zoom = enq.z;
    c.setViewOffset(W, H, 0, enq.y, W, H);
    c.updateProjectionMatrix();
  };
  U.procRender = renderer => {
    if (!R) return;
    const laringe = R.visao === 'laringe';
    const c = laringe ? camL : cam;
    ajustaTela(c, laringe);
    renderer.render(laringe ? cenaL : cena, c);
  };

  // ================================================================ SUTURA
  FAB.sutura = ctx => {
    const p = ctx.p;
    const peso = pesoDe(p);
    const C = V3(-10.2, 3.42, 1.9), ANG = 0.44, LEN = 3.0;
    const dir = V3(Math.cos(ANG), 0, Math.sin(ANG)), nor = V3(-Math.sin(ANG), 0, Math.cos(ANG));
    const ponto = t => C.clone().addScaledVector(dir, (t - 0.5) * LEN);
    const st = { pontos: [], blebs: [], suj: 1, abre: 1, corpo: !!ctx.treino && Math.random() < 0.5 };
    const SUJ = Array.from({ length: 26 }, () => ({ t: Math.random(), o: (Math.random() - 0.5) * 1.1, r: 0.06 + Math.random() * 0.12 }));
    const o = {};
    const VISTA = { p: V3(-9.0, 22, 16), a: V3(-8.0, 2.5, 0.8) };
    const PERTO = { p: V3(-10.8, 15, 10.5), a: V3(-10.2, 3.4, 1.85) };
    const desenhaFerida = (g, px, e) => {
      for (const b of st.blebs) {
        const [x, y] = px(b.x, b.z);
        g.fillStyle = 'rgba(255,236,226,.3)';
        g.beginPath();
        g.arc(x, y, 0.36 * e, 0, 2 * PI);
        g.fill();
      }
      const N = 30;
      const larg = t => {
        let w = 0.17 * st.abre;
        for (const tp of st.pontos) w *= 1 - 0.9 * Math.exp(-((((t - tp) * LEN) / 0.33) ** 2));
        return Math.max(0.012, w * Math.sin(PI * clamp(t, 0.02, 0.98)) ** 0.35);
      };
      // halo de pele irritada
      const [hx, hy] = px(C.x, C.z);
      g.save();
      g.translate(hx, hy);
      g.rotate(ANG);
      g.fillStyle = `rgba(190,70,70,${0.18 + 0.12 * st.suj})`;
      g.beginPath();
      g.ellipse(0, 0, (LEN / 2 + 0.25) * e, 0.45 * e, 0, 0, 2 * PI);
      g.fill();
      g.restore();
      const lado = s => { const pts = []; for (let i = 0; i <= N; i++) { const t = i / N, q = ponto(t), w = larg(t) * s; pts.push(px(q.x + nor.x * w, q.z + nor.z * w)); } return pts; };
      const pts = [...lado(1), ...lado(-1).reverse()];
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = '#5a0a12';
      g.fill();
      g.lineWidth = 0.05 * e;
      g.strokeStyle = 'rgba(160,48,56,.95)';
      g.stroke();
      if (st.suj > 0.02) {
        for (const s of SUJ) {
          const q = ponto(s.t);
          const [x, y] = px(q.x + nor.x * s.o, q.z + nor.z * s.o);
          g.fillStyle = `rgba(58,40,26,${0.8 * st.suj})`;
          g.fillRect(x, y, s.r * e, s.r * e * 0.7);
        }
        g.fillStyle = `rgba(120,10,18,${0.45 * st.suj})`;
        const [bx, by] = px(ponto(0.7).x + nor.x * 0.4, ponto(0.7).z + nor.z * 0.4);
        g.beginPath();
        g.ellipse(bx, by, 0.5 * e, 0.28 * e, ANG, 0, 2 * PI);
        g.fill();
      }
    };
    const montaPonto = t => {
      const q = ponto(t);
      const gp = grupo(raiz, q.x, 3.44, q.z);
      gp.rotation.y = -ANG;
      const fio = M(0x1b2a4a);
      const ponte = caixa(0.05, 0.05, 0.9, fio, gp, 0, 0.02, 0);
      ponte.scale.set(1, 1, 0.01);
      const no = esf(0.07, fio, gp, 0.03, 0.05, 0.34, 6, 5);
      no.visible = false;
      const r1 = cil(0.018, 0.018, 0.3, 4, fio, gp, 0.15, 0.07, 0.36);
      r1.rotation.z = 1.4;
      const r2 = cil(0.018, 0.018, 0.28, 4, fio, gp, -0.1, 0.07, 0.42);
      r2.rotation.z = -1.35;
      r1.visible = r2.visible = false;
      return { gp, ponte, no, r1, r2 };
    };
    return {
      titulo: 'Sutura de ferimento', local: 'Sala de procedimentos', min: 15, sala: 0x7f9ea8,
      sub: `${p.nome}, ${p.idade} anos · corte de 3 cm na mão (eminência tenar), há 1 hora`,
      cam: VISTA,
      monta() {
        R.dbg = { o, st, C, dir, nor, LEN };
        const pele = new THREE.Color(corPeleDe(p));
        const mPele = M(pele);
        caixa(80, 3, 30, M(0x3d6f8a), raiz, -15, -1.5, 0);
        caixa(90, 70, 40, M(0x8a96a0), raiz, -15, -38, 0);
        const ante = cil(2.6, 3.1, 30, 12, mPele, raiz, -29, 2.1, 0);
        ante.rotation.z = PI / 2;
        cil(2.5, 2.6, 3, 12, mPele, raiz, -13.8, 2.0, 0).rotation.z = PI / 2;
        caixa(9.6, 3.0, 8.4, mPele, raiz, -8.3, 1.9, 0);
        o.pele = criaPele(9.6, 8.4, corPeleDe(p), {
          base: (g, px, e) => {
            g.strokeStyle = 'rgba(90,50,40,.28)';
            g.lineWidth = 0.05 * e;
            const linhaP = (a, b, c2) => { g.beginPath(); g.moveTo(...px(a[0], a[1])); g.quadraticCurveTo(...px(b[0], b[1]), ...px(c2[0], c2[1])); g.stroke(); };
            linhaP([-12.5, 3.6], [-9.5, -0.5], [-4.6, -2.2]);
            linhaP([-8.5, 3.9], [-6.5, 0.6], [-4.0, 0.2]);
            linhaP([-11.6, -2.9], [-8.0, -1.6], [-4.0, -3.4]);
          },
          topo: desenhaFerida
        });
        o.pele.mesh.position.set(-8.3, 3.41, 0);
        raiz.add(o.pele.mesh);
        o.pele.redesenha();
        // dedos (palma para cima)
        const dedos = [[3.0, [4.0, 2.6, 2.0], 1.8], [1.0, [4.5, 2.8, 2.2], 1.85], [-1.05, [4.2, 2.7, 2.1], 1.8], [-3.05, [3.3, 2.1, 1.8], 1.6]];
        for (const [z, ls, w] of dedos) {
          let pai = grupo(raiz, -3.5, 2.0, z);
          ls.forEach((L, i) => {
            caixa(L, 1.7 - i * 0.12, w - i * 0.08, mPele, pai, L / 2, 0, 0);
            const j = grupo(pai, L, 0, 0);
            j.rotation.z = 0.1;
            pai = j;
          });
        }
        const pol = grupo(raiz, -11.4, 2.0, 3.5);
        pol.rotation.y = -0.85;
        caixa(4.2, 2.2, 2.3, mPele, pol, 2.1, 0, 0);
        const pol2 = grupo(pol, 4.2, 0, 0);
        pol2.rotation.y = -0.25;
        caixa(3.0, 2.0, 2.1, mPele, pol2, 1.5, 0, 0);
        // mesa auxiliar com o material
        caixa(24, 0.8, 16, METAL(), raiz, 16, 6, -4);
        cil(0.6, 0.6, 24, 6, METAL(), raiz, 16, -6, -4);
        caixa(6, 0.4, 4, M(0x2e7d5f), raiz, 10, 6.6, -6);
        cil(1.6, 1.4, 0.8, 14, METAL(), raiz, 22, 6.8, -1);
        // seringa
        o.seringa = grupo(raiz, 18, 7.2, -8);
        const s = o.seringa;
        // corpo transparente, êmbolo, aletas e agulha (a ponta da agulha fica na origem do grupo)
        cil(0.55, 0.55, 6, 10, MP(0xf3f6f8, { transparent: true, opacity: 0.8 }), s, 0, 4.4, 0);
        cil(0.18, 0.18, 4, 6, MP(0xffffff), s, 0, 8.6, 0);
        caixa(1.6, 0.15, 0.6, MP(0xffffff), s, 0, 7.3, 0);
        cil(0.05, 0.05, 0.6, 6, MP(0x3f7fd0), s, 0, 1.4 - 0.3 + 0.1, 0);
        cil(0.025, 0.025, 1.2, 4, METAL(), s, 0, 0.6, 0);
        s.rotation.set(0, 0, PI / 2);
        // porta-agulha com agulha curva
        o.porta = grupo(raiz, 12, 7, -10);
        const pa = o.porta;
        caixa(0.35, 0.25, 12, METAL(), pa, -0.18, 0, -6.2).rotation.y = 0.03;
        caixa(0.35, 0.25, 12, METAL(), pa, 0.18, 0, -6.2).rotation.y = -0.03;
        malha(new THREE.TorusGeometry(1, 0.16, 5, 12), METAL(), pa, -0.9, 0, -12.6).rotation.x = PI / 2;
        malha(new THREE.TorusGeometry(1, 0.16, 5, 12), METAL(), pa, 0.9, 0, -12.6).rotation.x = PI / 2;
        o.agulha = malha(new THREE.TorusGeometry(0.5, 0.045, 4, 14, PI), METAL(), raiz, 0, -50, 0);
        // pinça
        o.pinca = grupo(raiz, 20, 7, 4);
        caixa(0.25, 0.2, 10, METAL(), o.pinca, -0.25, 0, -5).rotation.y = 0.05;
        caixa(0.25, 0.2, 10, METAL(), o.pinca, 0.25, 0, -5).rotation.y = -0.05;
        // campo fenestrado (aparece depois)
        const forma = new THREE.Shape();
        forma.moveTo(-40, -30); forma.lineTo(40, -30); forma.lineTo(40, 30); forma.lineTo(-40, 30); forma.lineTo(-40, -30);
        const furo = new THREE.Path();
        furo.absellipse(C.x, -C.z, 2.9, 2.2, 0, 2 * PI, true, ANG);
        forma.holes.push(furo);
        o.campo = malha(new THREE.ShapeGeometry(forma, 24), M(0x22686a, { side: THREE.DoubleSide }), raiz, 0, 60, 0);
        o.campo.rotation.x = -PI / 2;
        o.campo.visible = false;
        // corpo estranho (caco de vidro)
        o.caco = caixa(0.55, 0.12, 0.22, MP(0xbfe8e0, { transparent: true, opacity: 0.85, emissive: 0x113322 }), raiz, C.x + dir.x * 0.3, 3.36, C.z + dir.z * 0.3);
        o.caco.rotation.y = -ANG + 0.3;
        o.caco.visible = false;
        // gaze
        o.gaze = caixa(4.4, 0.35, 3.0, M(0xf4f4ef), raiz, C.x, 30, C.z);
        o.gaze.rotation.y = -ANG;
        o.gaze.visible = false;
        o.fita = [];
        for (const s2 of [-1, 1]) {
          const f = caixa(0.9, 0.08, 6.0, M(0xe8dcc4), raiz, C.x + dir.x * 1.6 * s2, 3.85, C.z + dir.z * 1.6 * s2);
          f.rotation.y = -ANG;
          f.visible = false;
          o.fita.push(f);
        }
        // gotas de soro
        o.gotas = [];
        const mg = MP(0xcfe8ff, { transparent: true, opacity: 0.6, shininess: 120 });
        for (let i = 0; i < 22; i++) { const g = esf(0.055, mg, raiz, 0, -50, 0, 8, 6); g.userData.f = Math.random(); o.gotas.push(g); }
      },
      bandeja: [
        { id: 'luvas', n: 'Higienizar as mãos e calçar luvas estéreis' },
        { id: 'antissepsia', n: 'Antissepsia da pele ao redor do corte' },
        { id: 'campo', n: 'Campo estéril fenestrado' },
        { id: 'anestesia', n: 'Anestesia local com lidocaína' },
        { id: 'irrigar', n: 'Irrigar com soro fisiológico sob pressão' },
        { id: 'explorar', n: 'Explorar a ferida' },
        { id: 'suturar', n: 'Suturar com pontos simples' },
        { id: 'curativo', n: 'Curativo' },
        { id: 'orientar', n: 'Orientações e retorno' },
        { id: 'alcool', n: 'Álcool 70% dentro do corte', porque: 'Álcool dentro da ferida lesa o tecido e arde muito: o antisséptico vai na pele ao redor, e o corte se lava com soro.', grave: 4 },
        { id: 'aguaox', n: 'Água oxigenada no corte', porque: 'Água oxigenada é tóxica para as células e atrasa a cicatrização: a limpeza da ferida é com soro fisiológico em volume.', grave: 4 },
        { id: 'pomada', n: 'Pomada antibiótica dentro do corte', porque: 'Pomada antibiótica dentro da ferida não substitui a lavagem e não é rotina num corte limpo.' }
      ],
      passos: [
        {
          ok: ['luvas'], pede: 'Paciente deitado, mão apoiada na mesa de braço. Por onde começar?', dica: 'Comece pela biossegurança.',
          feito: 'Mãos higienizadas e luvas estéreis',
          faz: async () => { fb('Mãos higienizadas e luvas estéreis calçadas.', 'ok'); await espera(0.4); }
        },
        {
          ok: ['antissepsia'], pede: 'Pele ainda suja ao redor do corte.', dica: 'Antes do campo e da anestesia, faça a antissepsia da pele ao redor.',
          feito: 'Antissepsia da pele ao redor',
          faz: async () => {
            enquadra(VISTA.p, VISTA.a);
            await pintar({ pele: o.pele, cx: C.x, cz: C.z, rIn: 0.9, rOut: 3.4, pincel: 0.75, cor: 'rgba(196,96,70,.08)', meta: 0.82,
              titulo: 'Antissepsia com clorexidina', instr: 'Arraste sobre a pele ao redor do corte, do centro para fora, sem encharcar a ferida.' });
          }
        },
        {
          ok: ['campo'], dica: 'Depois da antissepsia, isole a área com campo estéril.', feito: 'Campo fenestrado',
          faz: async () => {
            o.campo.visible = true;
            await anima(0.8, k => { o.campo.position.y = lerp(40, 5.4, k * k); });
          }
        },
        {
          ok: ['anestesia'], dica: 'Anestesie antes de manipular a ferida.', feito: 'Anestesia local (lidocaína 2%)',
          suave: { irrigar: 'Dá para irrigar antes, mas a irrigação vigorosa dói: anestesie primeiro e lave depois.' },
          faz: async () => {
            const max = Math.round((peso * 4.5) / 20);
            await quiz({
              t: `Lidocaína 2% sem vasoconstritor para um corte de 3 cm. Que volume? (paciente com ~${peso} kg)`,
              ops: [
                { t: '3 a 5 mL', ok: true, msg: `Suficiente para infiltrar as bordas. A dose máxima sem vasoconstritor é 4,5 mg/kg: cerca de ${max} mL a 2% para ${peso} kg.` },
                { t: '20 mL', msg: `20 mL de lidocaína 2% são 400 mg: passa da dose máxima (4,5 mg/kg, cerca de ${max} mL para ${peso} kg) e arrisca toxicidade (gosto metálico, convulsão, arritmia).` },
                { t: '0,5 mL', msg: 'Meio mililitro não anestesia 3 cm de borda: o paciente vai sentir a sutura.' }
              ]
            });
            R.drogas.push('lidocaina');
            enquadra(PERTO.p, PERTO.a);
            msg('<b>Infiltração</b><span>Clique em 4 pontos ao longo das bordas do corte, dos dois lados, para infiltrar a lidocaína.</span>');
            const lados = new Set();
            await cliques({
              alvos: [o.pele.mesh], n: 4,
              valida: h => {
                const q = h.point, rel = q.clone().sub(C), t = rel.dot(dir) / LEN + 0.5, d = rel.dot(nor);
                if (t < -0.15 || t > 1.15 || Math.abs(d) > 1.3) return { ok: false, msg: 'Infiltre na borda do corte, a até 1 cm dele.' };
                if (Math.abs(d) < 0.15) return { ok: false, msg: 'Um pouco para o lado: a agulha entra pela borda, não no meio do corte.' };
                if (st.blebs.some(b => Math.hypot(b.x - q.x, b.z - q.z) < 0.6)) return { ok: false, msg: 'Já infiltrou aqui: espalhe pelos dois lados.' };
                return { ok: true, lado: Math.sign(d) };
              },
              apos: async (h, v) => {
                lados.add(v.lado);
                const q = h.point, s = o.seringa;
                s.rotation.set(-0.45, 0, 0.45);
                await anima(0.35, k => { s.position.set(q.x + lerp(-1.3, 0, k), q.y + lerp(2.4, 0.05, k), q.z + lerp(-1.2, 0, k)); });
                st.blebs.push({ x: q.x, z: q.z });
                o.pele.redesenha();
                Som.clique();
                await anima(0.3, k => { s.position.set(q.x - 1.3 * k, q.y + 0.05 + 2.4 * k, q.z - 1.2 * k); });
              },
              prog: n => msg(`<b>Infiltração</b><span>${n} de 4 pontos.${n === 3 && lados.size < 2 ? ' Falta o outro lado do corte.' : ''}</span>`)
            });
            if (lados.size < 2) errar('A anestesia ficou só de um lado do corte: infiltre as duas bordas.', 3);
            o.seringa.position.set(18, 7.2, -8);
            o.seringa.rotation.set(0, 0, PI / 2);
          }
        },
        {
          ok: ['irrigar'], dica: 'Lave bem antes de explorar e suturar: soro em volume é o que mais previne infecção.', feito: 'Irrigação com soro fisiológico',
          faz: async () => {
            const s = o.seringa;
            const ponta = V3(C.x - 1.0, C.y + 1.6, C.z + 0.75);
            s.position.copy(ponta);
            s.rotation.set(-0.5, 0, 0.75);
            await segurar({
              seg: 4.2, rotulo: 'Irrigar (segure)', titulo: 'Irrigação',
              instr: 'Segure o botão, a tecla Espaço ou o clique na cena para lavar o corte com soro sob pressão.',
              prog: k => `${Math.round(k * 300)} de 300 mL`,
              tick: (k, dt, ativo) => {
                st.suj = 1 - k;
                for (const g of o.gotas) {
                  if (!ativo) { g.position.y = -50; continue; }
                  g.userData.f = (g.userData.f + dt * 3.2) % 1;
                  const f = g.userData.f, alvo = ponto(0.2 + (g.id % 7) / 10);
                  g.position.set(lerp(ponta.x, alvo.x, f), lerp(ponta.y, alvo.y, f) + Math.sin(f * PI) * 0.4, lerp(ponta.z, alvo.z, f));
                }
                if (ativo && Math.random() < 0.25) o.pele.redesenha();
              }
            });
            for (const g of o.gotas) g.position.y = -50;
            st.suj = 0;
            o.pele.redesenha();
            s.position.set(18, 7.2, -8);
            s.rotation.set(0, 0, PI / 2);
          }
        },
        {
          ok: ['explorar'], dica: 'Antes de fechar, procure corpo estranho e lesão de tendão.', feito: 'Exploração da ferida',
          faz: async () => {
            enquadra(PERTO.p, PERTO.a);
            const pc = o.pinca;
            pc.position.set(C.x + 3, C.y + 6, C.z + 3);
            pc.rotation.set(-0.9, 0.5, 0);
            await anima(0.5, k => { pc.position.set(C.x + lerp(3, 0.9, k), C.y + lerp(6, 1.8, k), C.z + lerp(3, 1.4, k)); });
            await anima(0.5, k => { st.abre = 1 + 1.4 * k; o.pele.redesenha(); });
            if (st.corpo) {
              o.caco.visible = true;
              fb('Há um fragmento brilhante no fundo do corte.', 'info');
              msg('<b>Exploração</b><span>Retire o corpo estranho: clique nele.</span>');
              await cliques({
                alvos: [o.caco], n: 1, fora: 'Clique no fragmento brilhante dentro do corte.',
                apos: async () => {
                  await anima(0.6, k => { o.caco.position.y = 3.36 + k * 5; o.caco.position.x = C.x + 0.3 * dir.x + k * 8; });
                  o.caco.visible = false;
                }
              });
              fb('Fragmento de vidro retirado. Sem outros corpos estranhos.', 'ok');
            } else fb('Sem corpo estranho no fundo do corte.', 'ok');
            await anima(0.4, k => { st.abre = 2.4 - 1.4 * k; o.pele.redesenha(); });
            pc.position.set(20, 7, 4);
            pc.rotation.set(0, 0, 0);
            await quiz({
              t: 'O paciente flete e estende todos os dedos contra resistência; sensibilidade e enchimento capilar normais. Sem exposição de tendão. Conduta?',
              ops: [
                { t: 'Suturar aqui na UPA', ok: true, msg: 'Sem lesão de tendão, nervo ou vaso: sutura primária.' },
                { t: 'Encaminhar para cirurgia de mão', msg: 'Com função tendínea, sensibilidade e perfusão normais, não há indicação de cirurgia de mão: a sutura simples resolve.' },
                { t: 'Deixar aberto para fechar por segunda intenção', msg: 'Corte limpo, recente (menos de 6–8 h) e lavado: feche primariamente.' }
              ]
            });
          }
        },
        {
          ok: ['suturar'], dica: 'Ferida limpa e explorada: hora de fechar.', feito: 'Sutura com pontos simples',
          faz: async () => {
            await quiz({
              t: 'Qual fio para a pele da palma da mão?',
              ops: [
                { t: 'Náilon 4-0', ok: true, msg: 'Monofilamentar inabsorvível, de calibre adequado para mão.' },
                { t: 'Náilon 2-0', msg: 'Fio 2-0 é grosso demais para a mão: deixa marca. Reserve para couro cabeludo ou dorso.' },
                { t: 'Categute 3-0', msg: 'Fio absorvível na pele dá mais reação inflamatória e cicatriz pior: na pele, use náilon.' },
                { t: 'Náilon 6-0', msg: '6-0 é para a face; na palma, que tem tensão, ele pode romper. Use 4-0 ou 5-0.' }
              ]
            });
            enquadra(PERTO.p, PERTO.a);
            const instr = 'Clique sobre o corte para dar cada ponto, de uma ponta à outra, a cada 5–8 mm. Depois, “Terminar sutura”.';
            msg(`<b>Sutura</b><span>${instr}</span>`);
            const pa = o.porta, ag = o.agulha;
            await cliques({
              alvos: [o.pele.mesh],
              valida: h => {
                const rel = h.point.clone().sub(C), t = rel.dot(dir) / LEN + 0.5, d = rel.dot(nor);
                if (Math.abs(d) > 0.6 || t < -0.12 || t > 1.12) return { ok: false, msg: 'Clique em cima do corte: o ponto cruza as duas bordas.' };
                const tc = clamp(t, 0.03, 0.97);
                if (st.pontos.some(tp => Math.abs(tp - tc) * LEN < 0.38)) return { ok: false, msg: 'Muito perto de outro ponto: deixe uns 5 mm entre eles.' };
                if (st.pontos.length >= 8) return { ok: false, msg: 'Pontos demais: muitos pontos aumentam a reação e a isquemia da borda.' };
                return { ok: true, t: tc };
              },
              apos: async (h, v) => {
                const q = ponto(v.t);
                const pt = montaPonto(v.t);
                // agulha curva atravessa as duas bordas
                ag.position.set(q.x, 3.25, q.z);
                ag.rotation.set(0, -ANG + PI / 2, 0);
                pa.rotation.set(-0.4, -ANG - 0.9, 0);
                await anima(0.7, k => {
                  ag.rotation.z = lerp(-PI * 0.95, 0, k);
                  const ang = ag.rotation.z + PI;
                  const tip = V3(Math.cos(ang) * 0.5, Math.sin(ang) * 0.5, 0).applyEuler(ag.rotation).add(ag.position);
                  pa.position.set(tip.x - 0.8, tip.y + 1.2, tip.z + 0.6);
                  pt.ponte.scale.z = Math.max(0.01, k);
                });
                pt.no.visible = pt.r1.visible = pt.r2.visible = true;
                st.pontos.push(v.t);
                await anima(0.25, k => { o.pele.redesenha(); pt.no.scale.setScalar(0.4 + 0.6 * k); });
                Som.clique();
                ag.position.y = -50;
                pa.position.set(12, 7, -10);
                pa.rotation.set(0, 0, 0);
              },
              prog: n => msg(`<b>Sutura</b><span>${n} ponto${n > 1 ? 's' : ''}. ${instr}</span>`),
              terminar: {
                t: 'Terminar sutura',
                valida: () => {
                  const ts = st.pontos.slice().sort((a, b) => a - b);
                  if (ts.length < 3) return { ok: false, msg: 'Ainda há corte aberto: 3 cm pedem uns 4 a 5 pontos.' };
                  const gaps = [ts[0] * LEN, ...ts.slice(1).map((t, i) => (t - ts[i]) * LEN), (1 - ts[ts.length - 1]) * LEN];
                  const ends = [gaps[0], gaps[gaps.length - 1]], meio = gaps.slice(1, -1);
                  const pior = Math.max(...meio, 0);
                  if (ends.some(g => g > 0.75)) return { ok: false, msg: 'Uma ponta do corte ficou aberta: dê um ponto perto de cada extremidade.' };
                  if (pior > 1.05) return { ok: false, msg: `Ficou um trecho de ${Math.round(pior * 10)} mm sem ponto: a borda vai abrir. Complete.` };
                  if (meio.length && Math.max(...meio) - Math.min(...meio) > 0.55) fb('Pontos com espaçamento irregular: tente manter a mesma distância.', 'info');
                  return { ok: true };
                }
              }
            });
            fb(`Sutura com ${st.pontos.length} pontos simples, bordas coaptadas.`, 'ok');
            enquadra(VISTA.p, VISTA.a);
          }
        },
        {
          ok: ['curativo'], dica: 'Proteja a sutura.', feito: 'Curativo',
          faz: async () => {
            o.gaze.visible = true;
            await anima(0.6, k => { o.gaze.position.y = lerp(20, 3.75, k * k); });
            o.fita.forEach(f => { f.visible = true; });
            await espera(0.3);
          }
        },
        {
          ok: ['orientar'], dica: 'Feche o atendimento com orientações.', feito: 'Orientações, retirada dos pontos e antitetânica',
          faz: async () => {
            await quiz({
              t: 'Em quantos dias tirar os pontos da mão?',
              ops: [
                { t: '10 a 14 dias', ok: true, msg: 'Mão e regiões com tensão: 10 a 14 dias. Face: 3 a 5; couro cabeludo e tronco: 7 a 10.' },
                { t: '3 a 5 dias', msg: 'Esse é o prazo da face. Na mão, a borda abre se tirar tão cedo.' },
                { t: '21 dias', msg: 'Ponto que fica tempo demais deixa marca e aumenta o risco de infecção do trajeto.' }
              ]
            });
            await quiz({
              t: 'Ferimento limpo; última dose de vacina contra tétano há mais de 10 anos. Profilaxia?',
              ops: [
                { t: 'Vacina dT agora', ok: true, msg: 'Ferimento de baixo risco com reforço vencido: só a vacina.' },
                { t: 'Vacina dT e soro antitetânico', msg: 'Soro ou imunoglobulina só em ferimento de alto risco com vacinação incompleta ou desconhecida.' },
                { t: 'Nada, o corte é limpo', msg: 'Mesmo limpo, o reforço vencido há mais de 10 anos pede vacina dT.' }
              ]
            });
            R.drogas.push('dt');
            fb('Orientado: manter seco nas primeiras 24–48 h, sinais de infecção (vermelhidão, pus, febre) e retorno para retirar os pontos.', 'ok');
          }
        }
      ],
      perola: 'Sequência da sutura: biossegurança, antissepsia da pele (não dentro do corte), campo, anestesia pelas bordas (lidocaína sem vasoconstritor até 4,5 mg/kg; com vasoconstritor até 7 mg/kg), irrigação abundante com soro, exploração (corpo estranho, tendão, nervo), pontos simples com fio adequado à região, curativo e orientação. Antes de anestesiar, teste a sensibilidade: depois, não dá mais.'
    };
  };

  // ================================================================ INTUBAÇÃO (sequência rápida)
  const montaFaringe = () => {
    // Vista do operador pela boca: anterior para cima (lâmina e língua no alto), posterior para baixo (esôfago).
    const g = new THREE.Group();
    cenaL.add(g);
    const muc = c => new THREE.MeshLambertMaterial({ color: c });
    const parede = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.1, 15.5, 22, 4, true), new THREE.MeshLambertMaterial({ color: 0xb05560, side: THREE.BackSide }));
    parede.rotation.x = PI / 2;
    parede.position.z = -7.2;
    g.add(parede);
    const fundo = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshBasicMaterial({ color: 0x1a0507 }));
    fundo.position.z = -14.8;
    g.add(fundo);
    // rosto e lábios em volta da boca
    malha(new THREE.RingGeometry(3.3, 40, 28, 1), muc(0x8a5a4a), g, 0, 0, 0.6);
    malha(new THREE.TorusGeometry(3.25, 0.45, 8, 28), muc(0xa4555a), g, 0, 0, 0.5);
    const dentes = [];
    for (let i = -2; i <= 2; i++) {
      const d = caixa(0.5, 0.75, 0.34, MP(0xf3ecd8, { shininess: 90 }), g, i * 0.52, 2.45 - Math.abs(i) * 0.1, -0.45);
      d.userData.y0 = d.position.y;
      dentes.push(d);
      caixa(0.48, 0.6, 0.3, MP(0xeee6cf, { shininess: 70 }), g, i * 0.5, -2.5 + Math.abs(i) * 0.08, -0.6);
    }
    caixa(3.2, 0.5, 1.3, muc(0xc26a73), g, 0, 2.95, -0.5);
    caixa(3.2, 0.5, 1.3, muc(0xc26a73), g, 0, -2.95, -0.6);
    const lingua = esf(1, muc(0xc8646e), g, 0, -0.1, -4.6, 18, 14);
    lingua.scale.set(2.2, 1.7, 2.4);
    const valecula = esf(0.6, muc(0x9a3c44), g, 0, 1.3, -8.35);
    valecula.scale.set(1.3, 0.28, 0.3);
    // epiglote: folha presa no alto; rodada para baixo cobre a glote, rodada para cima a revela
    const epi = grupo(g, 0, 1.0, -8.6);
    const fo = new THREE.Shape();
    fo.moveTo(-0.38, 0);
    fo.bezierCurveTo(-0.95, -0.55, -0.85, -1.6, 0, -1.95);
    fo.bezierCurveTo(0.85, -1.6, 0.95, -0.55, 0.38, 0);
    fo.lineTo(-0.38, 0);
    const folha = malha(new THREE.ShapeGeometry(fo, 12), new THREE.MeshLambertMaterial({ color: 0xd88f96, side: THREE.DoubleSide }), epi, 0, 0, 0);
    // glote: fenda triangular com o ápice (comissura anterior) para cima
    const tri = new THREE.Shape();
    tri.moveTo(0, 0.55); tri.lineTo(-0.62, -0.75); tri.lineTo(0.62, -0.75); tri.lineTo(0, 0.55);
    const glote = malha(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: 0x0b0204 }), g, 0, 0, -9.6);
    const corda = MP(0xf4efe6, { shininess: 80 });
    const ang = Math.atan2(0.62, 1.3);
    caixa(0.16, 1.45, 0.12, corda, g, -0.31, -0.1, -9.55).rotation.z = -ang;
    caixa(0.16, 1.45, 0.12, corda, g, 0.31, -0.1, -9.55).rotation.z = ang;
    const falsa = muc(0xd98b92);
    caixa(0.24, 1.55, 0.14, falsa, g, -0.62, -0.05, -9.5).rotation.z = -ang;
    caixa(0.24, 1.55, 0.14, falsa, g, 0.62, -0.05, -9.5).rotation.z = ang;
    esf(0.33, muc(0xd98088), g, -0.55, -0.98, -9.45);
    esf(0.33, muc(0xd98088), g, 0.55, -0.98, -9.45);
    {
      const pr = new THREE.Shape();
      pr.absarc(0, 0, 2.6, 0, 2 * PI, false);
      const hg = new THREE.Path();
      hg.moveTo(0, 0.62); hg.lineTo(-0.7, -0.82); hg.lineTo(0.7, -0.82); hg.lineTo(0, 0.62);
      pr.holes.push(hg);
      const he = new THREE.Path();
      he.absellipse(0, -1.75, 0.62, 0.24, 0, 2 * PI, true, 0);
      pr.holes.push(he);
      malha(new THREE.ShapeGeometry(pr, 24), muc(0xb9626c), g, 0, 0, -9.72);
    }
    for (let i = 0; i < 4; i++) malha(new THREE.TorusGeometry(0.5, 0.07, 5, 16), muc(0xe7c9c4), g, 0, -0.1, -10.1 - i * 0.6);
    const esof = malha(new THREE.CircleGeometry(0.62, 16), new THREE.MeshBasicMaterial({ color: 0x220609 }), g, 0, -1.75, -9.8);
    esof.scale.set(1, 0.38, 1);
    malha(new THREE.TorusGeometry(0.64, 0.12, 5, 16), muc(0xc9707a), g, 0, -1.75, -9.75).scale.set(1, 0.4, 1);
    // lâmina de Macintosh: corre pelo alto da boca até a valécula
    const lamina = new THREE.Group();
    g.add(lamina);
    const lm = MP(0xd6dde2, { shininess: 120, specular: 0xffffff });
    caixa(1.0, 0.12, 1, lm, lamina, 0, 0, 0.5);
    caixa(0.14, 0.5, 1, lm, lamina, 0.5, 0.22, 0.5);
    const lampada = esf(0.14, new THREE.MeshBasicMaterial({ color: 0xfffbe0 }), g, 0, 0, 0);
    // tubo orotraqueal (aparece na passagem)
    const tubo = cil(0.33, 0.33, 1, 10, MP(0xfaf6ee, { transparent: true, opacity: 0.88 }), g, 0, -50, 0);
    const cuff = esf(0.5, MP(0xffffff, { transparent: true, opacity: 0.55 }), g, 0, -50, 0);
    return { g, dentes, lingua, epi, folha, glote, esof, lamina, lampada, tubo, cuff, valecula };
  };
  const posLamina = (F2, L, V) => {
    const base = V3(0.35 + L.x * 0.6, 2.05 + L.lift * 0.35, 1.2);
    const pz = L.d <= 0.8 ? lerp(-1.2, -8.4, L.d / 0.8) : -8.4 - (L.d - 0.8) * 6;
    const ponta = V3(L.x * 0.45, 1.05 + 1.3 * V + 0.25 * L.lift, pz);
    F2.lamina.position.copy(base);
    F2.lamina.lookAt(ponta);
    F2.lamina.scale.set(1, 1, Math.max(0.05, base.distanceTo(ponta)));
    F2.lampada.position.copy(ponta).add(V3(0.2, -0.12, 0.6));
    luzL.position.copy(ponta).add(V3(0, -0.2, 1.0));
  };

  FAB.iot = ctx => {
    const p = ctx.p, caso = p.caso || '';
    const peso = pesoDe(p), F = p.sexo === 'F';
    const alt = F ? 160 : 172, pp = Math.round((F ? 45.5 : 50) + 0.91 * (alt - 152.4));
    const trauma = ['tce', 'trauma'].includes(caso);
    const choque = ['trauma', 'sepse'].includes(caso) || p.posPCR;
    const hipox = ['tce', 'intox', 'sepse', 'eap', 'pcr', 'dpoc', 'pneumotorax', 'tep'].includes(caso) || p.posPCR;
    const sv0 = (U.vitaisDe && U.CASO[caso] && U.vitaisDe(p)) || {};
    const pa0 = typeof sv0.pa === 'string' ? sv0.pa : '124x78';
    const pas0 = parseInt(pa0, 10) || 124;
    const s0 = typeof sv0.sat === 'number' ? sv0.sat : 95;
    const st = { esof: false, tent: 0, dente: false, alv: 0, apneia: false, tA: 0, seguro: hipox ? 15 : 26, alvoPre: hipox ? Math.min(97, s0 + 8) : 100, alarm: false, grave: false, fasc: 0, olhos: 1, tubo: false, vent: false, coxim: 0 };
    const o = {};
    const VISTA = { p: V3(0, 52, 50), a: V3(0, 12, -8) };
    const TORAX = { p: V3(0, 84, 8), a: V3(0, 16, -34) };
    const corPele = corPeleDe(p);
    const rosto = U.tela(128, 168), gr = rosto.getContext('2d');
    const texRosto = new THREE.CanvasTexture(rosto);
    const desenhaRosto = () => {
      gr.fillStyle = corPele;
      gr.fillRect(0, 0, 128, 168);
      gr.fillStyle = 'rgba(0,0,0,.06)';
      gr.fillRect(0, 0, 128, 18);
      // a boca fica no alto da textura (lado do queixo)
      gr.fillStyle = '#9a4a48';
      gr.beginPath();
      gr.ellipse(64, 40, 24, st.tubo ? 11 : 8, 0, 0, 2 * PI);
      gr.fill();
      gr.fillStyle = st.tubo ? '#2a0c10' : '#4a1a1c';
      gr.beginPath();
      gr.ellipse(64, 40, 17, st.tubo ? 7 : 2.5, 0, 0, 2 * PI);
      gr.fill();
      gr.fillStyle = 'rgba(0,0,0,.18)';
      gr.fillRect(56, 56, 16, 20);
      const olho = x => {
        if (st.olhos > 0.5) {
          gr.fillStyle = '#f4f1ea'; gr.fillRect(x - 10, 92, 20, 9);
          gr.fillStyle = '#3b2a20'; gr.fillRect(x - 4, 93, 8, 7);
        } else { gr.fillStyle = 'rgba(40,20,15,.7)'; gr.fillRect(x - 10, 97, 20, 2); }
      };
      olho(40); olho(88);
      gr.fillStyle = '#3a2a20';
      gr.fillRect(28, 108, 24, 4);
      gr.fillRect(76, 108, 24, 4);
      gr.fillStyle = p.sexo === 'F' ? '#2d1f18' : '#33241b';
      gr.fillRect(0, 138, 128, 30);
      texRosto.needsUpdate = true;
    };
    const vent = on => { st.vent = on; if (R && R.mon) { R.mon.capno = on && !st.esof ? (trauma ? 36 : 38) : 0; } };
    // laringoscopia interativa
    const laringoscopia = () => new Promise(res => {
      const r0 = R;
      if (!FAR) FAR = montaFaringe();
      const L = { d: 0, x: 0.55, lift: 0, ventila: 0, pronto: false };
      const F2 = FAR;
      R.lar = L;
      R.far = F2;
      F2.tubo.position.y = -50;
      F2.cuff.position.y = -50;
      F2.dentes.forEach(d => { d.rotation.z = 0; d.position.y = d.userData.y0; });
      L.vis = 0;
      R.visao = 'laringe';
      ui.visor.hidden = false;
      raizUI.classList.add('lar');
      layout();
      st.tent++;
      ctrl([
        { k: 'rec', t: 'Recuar' }, { k: 'av', t: 'Avançar' }, { k: 'esq', t: '◀' }, { k: 'dir', t: '▶' },
        { k: 'lev', t: 'Levantar (segure)', cls: 'forte' },
        { k: 'vent', t: 'Ventilar com bolsa (V)', cls: 'perigo', oculto: true }
      ]);
      const instr = 'Avançar/Recuar: W e S (ou roda do mouse) · centralizar: A e D · levantar: segure Espaço · com as cordas vocais à vista, clique na fenda entre elas.';
      let passando = false;
      R.ptr = {
        roda: dy => { L.d = clamp(L.d + (dy > 0 ? 0.06 : -0.06), 0, 1); },
        down: async e => {
          if (passando || R !== r0) return;
          const h = acerta(e, [F2.lingua, F2.folha, F2.glote, F2.esof], camL);
          const V = L.vis;
          if (!h) { fb('Mire na fenda escura entre as cordas vocais (as faixas brancas).', 'info'); return; }
          if (h.object === F2.lingua) { fb('A língua está na frente: avance a lâmina até a valécula e levante o cabo.', 'info'); return; }
          if (h.object === F2.folha) { fb('A epiglote cobre a glote: com a ponta da lâmina na valécula, levante mais o cabo.', 'info'); return; }
          if (h.object === F2.glote && V < 0.45) { fb('As cordas ainda não aparecem bem: com a ponta da lâmina na valécula, levante mais o cabo.', 'info'); return; }
          if (h.object === F2.esof && V < 0.25) { fb('Ainda não há visão da laringe.', 'info'); return; }
          passando = true;
          st.esof = h.object === F2.esof;
          const alvo = h.object === F2.esof ? V3(0, -1.75, -9.9) : V3(0, -0.15, -9.7);
          const ini = camL.localToWorld(V3(0.9, -0.6, -1.2));
          const t = F2.tubo;
          await anima(0.75, k => {
            const fim = ini.clone().lerp(alvo, k);
            const meio = ini.clone().add(fim).multiplyScalar(0.5);
            t.position.copy(meio);
            apontaY(t, fim.clone().sub(ini));
            t.scale.set(1, Math.max(0.01, ini.distanceTo(fim)), 1);
          });
          if (R !== r0) return;
          F2.cuff.position.copy(alvo).add(V3(0, 0, -0.6));
          Som.clique();
          await espera(0.4);
          if (R !== r0) return;
          R.tickInt = null;
          R.ptr = null;
          ctrl(null);
          R.visao = 'fora';
          ui.visor.hidden = true;
          raizUI.classList.remove('lar');
          layout();
          st.tubo = true;
          o.tuboFora.visible = true;
          desenhaRosto();
          res();
        }
      };
      R.tickInt = dt => {
        const T = R.tec, H = R.hold;
        if (L.ventila > 0) {
          L.ventila -= dt;
          R.mon.spo2 = Math.min(st.alvoPre - 1, R.mon.spo2 + dt * 6);
          msg('<b>Ventilando com bolsa-válvula-máscara</b><span>Recuperando a saturação antes de nova tentativa…</span>');
          if (L.ventila <= 0) {
            st.tA = 0;
            st.seguro *= 0.75;
            st.alarm = false;
            st.tent++;
            L.d = 0; L.lift = 0; L.x = 0.55;
            errar('Tentativa interrompida por dessaturação: cada nova tentativa aumenta o risco. Prepare plano B (bougie, dispositivo supraglótico).', 4);
          }
          return;
        }
        const av = T.KeyW || T.ArrowUp || H.av, rec = T.KeyS || T.ArrowDown || H.rec;
        const esq = T.KeyA || T.ArrowLeft || H.esq, dir = T.KeyD || T.ArrowRight || H.dir;
        if (av) L.d = Math.min(1, L.d + dt * 0.32);
        if (rec) L.d = Math.max(0, L.d - dt * 0.4);
        if (esq) L.x = Math.max(-1, L.x - dt * 0.9);
        if (dir) L.x = Math.min(1, L.x + dt * 0.9);
        const levanta = T.Space || H.lev;
        L.lift = levanta ? Math.min(1, L.lift + dt * 1.2) : Math.max(0, L.lift - dt * 0.8);
        if ((T.KeyV || H.vent) && R.mon.spo2 < 93) { L.ventila = 2.6; L.lift = 0; return; }
        // alavanca nos dentes
        if (L.lift > 0.35 && L.d < 0.42) st.alv += dt; else st.alv = Math.max(0, st.alv - dt);
        if (st.alv > 0.7 && !st.dente) {
          st.dente = true;
          F2.dentes[1].rotation.z = 0.5;
          F2.dentes[1].position.y -= 0.25;
          errar('Alavanca nos incisivos superiores: com a lâmina ainda rasa, você girou o cabo e lascou um dente. Levante o cabo para cima e para a frente, sem girar o punho.', 8);
        }
        const E = L.lift * sst(0.55, 0.76, L.d) * (1 - 0.35 * sst(0.93, 1, L.d));
        const G = 1 - sst(0.22, 0.65, Math.abs(L.x));
        L.vis = E * G;
        const V = L.vis;
        camL.position.set(L.x * 0.7, 0.25 + 0.2 * L.lift, lerp(1.9, -0.6, L.d));
        camL.lookAt(L.x * 0.2, -0.25 + 0.35 * V, -10);
        F2.lingua.position.set(0.35 * L.x - 1.2 * sst(0.1, 0.6, L.d) * (1 - 0.5 * Math.abs(L.x)), lerp(-0.1, 2.6, V) + 0.4 * L.lift * (1 - V), -4.6);
        F2.lingua.scale.y = lerp(1.7, 0.95, V);
        F2.epi.rotation.x = lerp(0.9, 2.5, clamp(V * 1.25, 0, 1));
        posLamina(F2, L, V);
        const cl = L.vis > 0.75 ? 1 : L.vis > 0.5 ? 2 : L.vis > 0.25 ? 3 : 4;
        const dicaPos = L.d < 0.55 ? 'Avance a lâmina pela base da língua.' : L.d > 0.93 ? 'Funda demais: recue até a valécula.' : Math.abs(L.x) > 0.4 ? 'Centralize a lâmina (a língua fica à esquerda).' : L.lift < 0.5 ? 'Na valécula: agora levante o cabo.' : 'Boa visão: clique na glote.';
        msg(`<b>Laringoscopia · tentativa ${st.tent}</b><span>Visão: Cormack-Lehane ${cl}. ${dicaPos}</span><span class="pm-instr">${instr}</span>`);
        const bv = ui.ctrl.querySelector('[data-k="vent"]');
        if (bv) bv.hidden = R.mon.spo2 >= 93;
      };
    });
    const ausculta = () => {
      enquadra(TORAX.p, TORAX.a);
      o.alvos.forEach(a => { a.visible = true; a.material.color.set(0xffd23f); });
      const ouvidos = new Set();
      msg('<b>Ausculta</b><span>Clique com o estetoscópio no epigástrio e nos dois hemitórax.</span>');
      return cliques({
        alvos: o.alvos, n: 3,
        valida: h => (ouvidos.has(h.object.name) ? { ok: false, msg: 'Esse ponto já foi auscultado.' } : { ok: true }),
        apos: async h => {
          const n = h.object.name;
          ouvidos.add(n);
          h.object.material.color.set(0x3fb3a2);
          const txt = n === 'epi'
            ? (st.esof ? 'Epigástrio: borbulhamento a cada ventilação.' : 'Epigástrio: silencioso.')
            : `${n === 'd' ? 'Hemitórax direito' : 'Hemitórax esquerdo'}: ${st.esof ? 'murmúrio ausente, tórax não expande.' : 'murmúrio presente, expansão simétrica.'}`;
          fb(txt, st.esof ? 'erro' : 'ok');
          await espera(0.35);
        }
      }).then(() => { o.alvos.forEach(a => { a.visible = false; }); enquadra(VISTA.p, VISTA.a); });
    };
    const dose = (nome, porKg, txtOk, faixa) => {
      const d = x => `${Math.round(x * peso)} mg`;
      return quiz({
        t: `Dose de ${nome} para ${peso} kg?`,
        ops: [
          { t: d(porKg), ok: true, msg: txtOk },
          { t: d(porKg * faixa[0]), msg: `Dose baixa demais: o paciente pode não ficar inconsciente ou relaxado, e a laringoscopia vira luta.` },
          { t: d(porKg * faixa[1]), msg: `Dose alta demais: mais instabilidade hemodinâmica e efeito prolongado.` }
        ]
      });
    };
    return {
      titulo: 'Intubação em sequência rápida', local: 'Sala vermelha', min: 10, sala: 0x7c8fa0,
      sub: `${p.nome}, ${p.idade} anos, ~${peso} kg${ctx.cenario ? ' · ' + ctx.cenario : ''} · SpO₂ ${s0}% · PA ${pa0}`,
      cam: VISTA,
      monta() {
        R.dbg = { o, st };
        const mPele = M(corPele);
        caixa(72, 10, 200, M(0x8b98a3), raiz, 0, -11, -70);
        caixa(66, 6, 196, M(0x2f4a5c), raiz, 0, -3, -70);
        o.torax = caixa(40, 18, 56, M(0x9cc3d8), raiz, 0, 9, -42);
        caixa(9, 14, 46, mPele, raiz, -25, 7, -40);
        caixa(9, 14, 46, mPele, raiz, 25, 7, -40);
        const pesc = cil(6, 6.5, 11, 10, mPele, raiz, 0, 8.5, -9);
        pesc.rotation.x = PI / 2;
        o.coxim = caixa(24, 4, 18, M(0xf2f2ee), raiz, 0, -20, 6);
        o.cab = grupo(raiz, 0, 0, -4);
        desenhaRosto();
        const lado = M(corPele);
        const mats = [lado, lado, new THREE.MeshLambertMaterial({ map: texRosto }), lado, M(0x33241b), lado];
        o.cabeca = malha(new THREE.BoxGeometry(15, 13, 20), mats, o.cab, 0, 9.5, 10);
        caixa(3, 2.6, 4, mPele, o.cab, 0, 17, 7.8);
        caixa(3.4, 4, 4, mPele, o.cab, -8.2, 10, 9);
        caixa(3.4, 4, 4, mPele, o.cab, 8.2, 10, 9);
        // eletrodos
        for (const [x, z] of [[-12, -22], [12, -22], [-10, -60]]) cil(1.3, 1.3, 0.4, 10, M(0xffffff), raiz, x, 18.2, z);
        // máscara com reservatório
        o.mascara = grupo(raiz, 0, 60, 6);
        malha(new THREE.ConeGeometry(4.4, 3.6, 12, 1, true), MP(0x9fe0b8, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), o.mascara, 0, 0, 0);
        esf(1, MP(0x8fd4a8, { transparent: true, opacity: 0.55 }), o.mascara, 0, 2, -9).scale.set(3, 2, 4);
        // tubo fora da boca (depois da intubação)
        // a boca fica a ~4,8 cm do queixo, na face de cima da cabeça
        o.tuboFora = grupo(o.cab, 0, 0, 0);
        tuboPor([V3(0, 15.8, 4.8), V3(0, 21, 5.2), V3(-2.5, 25, 7.4), V3(-7, 26.5, 10.4)], 0.55, MP(0xf6f2ea, { transparent: true, opacity: 0.92 }), o.tuboFora);
        esf(0.9, MP(0x5fa8e0), o.tuboFora, -5.5, 24, 8.4);
        o.fita = caixa(16, 0.2, 2.2, M(0xe9dfc8), o.tuboFora, 0, 16.2, 4.8);
        o.fita.visible = false;
        o.tuboFora.visible = false;
        // alvos de ausculta
        o.alvos = [['epi', 0, -50], ['d', -10, -26], ['e', 10, -26]].map(([n, x, z]) => {
          const a = malha(new THREE.CircleGeometry(3.2, 18), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.7 }), raiz, x, 18.15, z);
          a.rotation.x = -PI / 2;
          a.name = n;
          a.visible = false;
          return a;
        });
        // material na mesa auxiliar
        caixa(28, 1, 18, METAL(), raiz, 52, 10, 0);
        const lar = grupo(raiz, 46, 12, -2);
        cil(1.6, 1.6, 12, 10, MP(0x3a3f44), lar, 0, 0, 0).rotation.z = PI / 2;
        caixa(1.2, 0.3, 11, METAL(), lar, -6, 1.2, -5).rotation.x = 0.25;
        tuboPor([V3(54, 11, -6), V3(57, 12, 0), V3(55, 11.5, 6)], 0.5, MP(0xf6f2ea, { transparent: true, opacity: 0.9 }), raiz);
        esf(1, MP(0x2b9e5b), raiz, 60, 13, -2).scale.set(3.5, 2.5, 5);
        R.mon = { fc: sv0.fc || 92, spo2: s0, pa: pa0, pas: pas0, capno: 0, fr: 14, bip: true };
        ui.mon.hidden = false;
      },
      tick: dt => {
        const m = R.mon;
        if (!m) return;
        if (st.apneia) {
          st.tA += dt;
          if (st.tA > st.seguro) m.spo2 = Math.max(55, m.spo2 - dt * (0.9 + 0.08 * (st.tA - st.seguro)));
          if (m.spo2 < 90 && !st.alarm) {
            st.alarm = true;
            Som.alerta();
            fb('SpO₂ abaixo de 90%: interrompa a tentativa e ventile com a bolsa-válvula-máscara (botão Ventilar ou tecla V).', 'erro');
          }
          if (m.spo2 < 80 && !st.grave) {
            st.grave = true;
            errar('Dessaturação abaixo de 80% durante a tentativa: o limite é 90%. Pare, ventile e só então tente de novo.', 12);
          }
        }
        if (st.vent && !st.esof && st.tubo) m.spo2 = Math.min(st.alvoPre, m.spo2 + dt * 2.5);
        if (st.fasc > 0) {
          st.fasc -= dt;
          o.torax.position.x = Math.sin(R.tempo * 90) * 0.25 * Math.min(1, st.fasc);
        } else o.torax.position.x = 0;
        o.torax.scale.y = st.vent ? 1 + 0.03 * Math.max(0, Math.sin(R.tempo * 2 * PI * (m.fr / 60))) : 1;
        m.fc += ((st.apneia && m.spo2 < 88 ? 128 : choque ? 118 : 96) - m.fc) * dt * 0.3;
      },
      bandeja: [
        { id: 'preparar', n: 'Preparar material, drogas e equipe' },
        { id: 'posicionar', n: 'Posicionar a cabeça' },
        { id: 'preox', n: 'Pré-oxigenar por 3 minutos' },
        { id: 'inducao', n: 'Hipnótico de indução' },
        { id: 'bnm', n: 'Bloqueador neuromuscular' },
        { id: 'laringo', n: 'Laringoscopia e passagem do tubo' },
        { id: 'cuff', n: 'Insuflar o cuff e retirar o fio-guia' },
        { id: 'confirmar', n: 'Confirmar a posição do tubo' },
        { id: 'fixar', n: 'Fixar o tubo' },
        { id: 'vm', n: 'Ajustar a ventilação mecânica' },
        { id: 'sedacao', n: 'Sedação e analgesia contínuas' },
        { id: 'rx', n: 'Raio-X de tórax de controle' },
        { id: 'ventilar', n: 'Ventilar com força com a bolsa antes da indução', porque: 'Ventilar com pressão alta antes da intubação enche o estômago de ar e aumenta o risco de vômito e aspiração. Na sequência rápida, pré-oxigene; ventile com volumes baixos só se a saturação cair.', grave: 4 },
        { id: 'sellick', n: 'Compressão cricoide de rotina (Sellick)', porque: 'A compressão cricoide não é mais recomendada de rotina: pode piorar a visão da laringe e não prova proteger contra aspiração.' },
        { id: 'sng', n: 'Passar sonda nasogástrica antes', porque: 'Sonda nasogástrica não faz parte da sequência rápida; se precisar, passa depois da intubação.' }
      ],
      passos: [
        {
          ok: ['preparar'], pede: 'Indicação de via aérea definitiva. Por onde começar?', dica: 'Nenhuma droga antes de tudo pronto: material, monitor e equipe.', feito: 'Material e equipe preparados',
          faz: () => lista({
            t: 'Checklist antes da sequência rápida',
            itens: [
              { t: 'Monitor, oxímetro e acesso venoso pérvio', ess: true },
              { t: 'Aspirador ligado com sonda rígida', ess: true },
              { t: 'Bolsa-válvula-máscara com O₂ a 15 L/min', ess: true },
              { t: 'Laringoscópio com a luz testada', ess: true },
              { t: `Tubo ${F ? '7,0–7,5' : '7,5–8,0'} com cuff testado e fio-guia`, ess: true },
              { t: 'Capnógrafo', ess: true },
              { t: 'Drogas aspiradas e identificadas', ess: true },
              { t: 'Bougie e dispositivo supraglótico de resgate', bom: true },
              { t: 'Sonda vesical', errado: 'Sonda vesical não faz parte do preparo da intubação.' },
              { t: 'Cânula de traqueostomia', errado: 'Traqueostomia não é plano de resgate na emergência: o resgate cirúrgico é a cricotireoidostomia.' }
            ]
          })
        },
        {
          ok: ['posicionar'], dica: 'Com tudo pronto, posicione a cabeça antes da pré-oxigenação e das drogas.', feito: trauma ? 'Estabilização manual da coluna cervical' : 'Posição olfativa com coxim',
          suave: { preox: 'Pré-oxigenar é essencial, mas posicione primeiro: a máscara veda melhor com a cabeça alinhada.' },
          faz: async () => {
            if (trauma) {
              await quiz({
                t: 'Paciente de trauma com colar cervical. Como posicionar para intubar?',
                ops: [
                  { t: 'Abrir a parte da frente do colar e manter alguém segurando a cabeça em posição neutra', ok: true, msg: 'Estabilização manual em linha: protege a coluna e libera a abertura da boca.' },
                  { t: 'Coxim e extensão do pescoço para ver melhor', msg: 'No trauma, a coluna cervical é lesada até prova em contrário: nada de extensão.', pts: 8 },
                  { t: 'Intubar com o colar fechado', msg: 'Com o colar fechado a boca quase não abre: a laringoscopia falha. Abra a frente e estabilize manualmente.' }
                ]
              });
            } else {
              await quiz({
                t: 'Como posicionar a cabeça do adulto?',
                ops: [
                  { t: 'Coxim sob a cabeça, alinhando o canal do ouvido com o esterno (posição olfativa)', ok: true, msg: 'A posição olfativa alinha os eixos e melhora a visão da laringe.' },
                  { t: 'Coxim sob os ombros e cabeça bem estendida', msg: 'Coxim sob os ombros é para lactentes, que têm o occipício grande. No adulto, o coxim vai sob a cabeça.' },
                  { t: 'Cabeça reta, sem coxim', msg: 'Sem coxim, os eixos oral, faríngeo e laríngeo ficam desalinhados e a visão piora.' }
                ]
              });
              o.coxim.position.y = -20;
              await anima(0.6, k => { o.coxim.position.y = lerp(-20, 2, k); o.cab.position.y = lerp(0, 4, k); o.cab.rotation.x = lerp(0, -0.12, k); });
            }
          }
        },
        {
          ok: ['preox'], dica: 'Antes das drogas, encha os pulmões de oxigênio.', feito: 'Pré-oxigenação',
          faz: async () => {
            const mk = o.mascara;
            await anima(0.5, k => { mk.position.set(0, lerp(60, 18.5 + o.cab.position.y, k), 2.4); });
            const ini = R.mon.spo2;
            await segurar({
              seg: 3.5, rotulo: 'Pré-oxigenar (segure)', titulo: 'Pré-oxigenação',
              instr: `Segure para manter a máscara bem vedada com O₂ a 15 L/min.${hipox ? ' Paciente grave: a saturação sobe menos e cai mais rápido.' : ''}`,
              prog: k => `${Math.round(k * 3)} de 3 min`,
              tick: k => { R.mon.spo2 = lerp(ini, st.alvoPre, k); }
            });
            await anima(0.4, k => { mk.position.y = lerp(18.5 + o.cab.position.y, 60, k); });
          }
        },
        {
          ok: ['inducao'], dica: 'Com o paciente pré-oxigenado, primeiro o hipnótico.', feito: 'Indução', erro: { bnm: 'Bloqueador antes do hipnótico paralisa um paciente acordado: primeiro induza, depois bloqueie, em sequência imediata.' },
          faz: async () => {
            const q = await quiz({
              t: `Qual hipnótico? PA ${pa0} mmHg${trauma ? ', trauma' : ''}${choque ? ', sinais de choque' : ''}.`,
              ops: [
                { t: 'Etomidato 0,3 mg/kg', ok: true, id: 'etomidato', msg: 'Etomidato mantém a pressão: ótimo na emergência.' },
                { t: 'Cetamina 1,5 mg/kg', ok: true, id: 'cetamina', msg: 'Cetamina mantém a pressão e a respiração; boa no choque e no broncoespasmo.' },
                choque || trauma
                  ? { t: 'Propofol 2 mg/kg', msg: 'Propofol derruba a pressão: no choque e no trauma de crânio, hipotensão piora o prognóstico. Prefira etomidato ou cetamina.', pts: 6 }
                  : { t: 'Propofol 1,5 mg/kg', ok: true, id: 'propofol', msg: 'Propofol serve no paciente estável, mas pode baixar a pressão: tenha vasopressor à mão.' },
                { t: 'Midazolam 0,3 mg/kg', msg: 'Midazolam demora a agir e baixa a pressão: não é o hipnótico ideal para sequência rápida.' }
              ]
            });
            R.drogas.push(q.id);
            const D = { etomidato: [0.3, 'Etomidato', [0.33, 3]], cetamina: [1.5, 'Cetamina', [0.2, 3]], propofol: [1.5, 'Propofol', [0.3, 3]] }[q.id];
            await dose(D[1].toLowerCase(), D[0], 'Dose certa: inconsciência em 30 a 60 segundos.', D[2]);
            await anima(0.8, k => { st.olhos = 1 - k; if (k > 0.5) desenhaRosto(); });
            if (q.id === 'propofol') { R.mon.pa = '102x60'; R.mon.pas = 102; }
            R.mon.fr = 0;
          }
        },
        {
          ok: ['bnm'], dica: 'Logo depois do hipnótico, o bloqueador neuromuscular.', feito: 'Bloqueio neuromuscular',
          faz: async () => {
            const hiperK = caso === 'hipercalemia', organo = caso === 'intox';
            const q = await quiz({
              t: 'Qual bloqueador neuromuscular?',
              sub: hiperK ? 'Potássio 7,6 mEq/L.' : organo ? 'Intoxicação por chumbinho (inibidor da colinesterase).' : '',
              ops: [
                hiperK
                  ? { t: 'Succinilcolina 1,5 mg/kg', id: 'succinilcolina', msg: 'Succinilcolina sobe o potássio em cerca de 0,5 mEq/L: com K de 7,6, pode parar o coração. Use rocurônio.', pts: 15 }
                  : organo
                    ? { t: 'Succinilcolina 1,5 mg/kg', id: 'succinilcolina', msg: 'Quem degrada a succinilcolina é a colinesterase, que o chumbinho inibe: o bloqueio pode durar horas. Use rocurônio.', pts: 10 }
                    : { t: 'Succinilcolina 1,5 mg/kg', ok: true, id: 'succinilcolina', msg: 'Ação em 45–60 s e curta duração. Contraindicada em hipercalemia, queimado ou imobilizado há mais de 48–72 h e história de hipertermia maligna.' },
                { t: 'Rocurônio 1,2 mg/kg', ok: true, id: 'rocuronio', msg: 'Rocurônio em dose alta dá condições de intubação em ~60 s, sem efeito no potássio.' },
                { t: 'Atracúrio 0,5 mg/kg', msg: 'Atracúrio demora a agir: não serve para sequência rápida.' },
                { t: 'Sem bloqueador, só o hipnótico', msg: 'Sem bloqueio neuromuscular a laringoscopia é mais difícil e com mais trauma: na sequência rápida, use bloqueador.' }
              ]
            });
            R.drogas.push(q.id);
            await dose(q.id === 'rocuronio' ? 'rocurônio' : 'succinilcolina', q.id === 'rocuronio' ? 1.2 : 1.5, 'Dose de sequência rápida.', [0.3, 3]);
            st.apneia = true;
            st.tA = 0;
            if (q.id === 'succinilcolina') { st.fasc = 1.8; fb('Fasciculações: o bloqueio está fazendo efeito.', 'info'); }
            msg('<b>Aguardando o bloqueio</b><span>45 a 60 segundos sem ventilar…</span>');
            await espera(2.2);
          }
        },
        {
          ok: ['laringo'], dica: 'Paciente inconsciente e relaxado: hora da laringoscopia.', feito: 'Laringoscopia e passagem do tubo',
          faz: async () => {
            await laringoscopia();
            if (st.tent === 1 && !st.esof) fb('Tubo passado na primeira tentativa.', 'ok');
          }
        },
        {
          ok: ['cuff'], dica: 'Com o tubo passado, insufle o balonete.', feito: 'Cuff insuflado',
          faz: async () => {
            await quiz({
              t: 'Pressão do cuff?',
              ops: [
                { t: '20 a 30 cmH₂O, medida com cufômetro', ok: true, msg: 'Veda sem isquemiar a mucosa da traqueia.' },
                { t: '50 a 60 cmH₂O, para garantir', msg: 'Acima de 30 cmH₂O o cuff comprime os capilares da traqueia: isquemia e estenose.' },
                { t: 'Não insuflar, só ventilar', msg: 'Sem cuff o ar escapa e não há proteção contra aspiração.' }
              ]
            });
          }
        },
        {
          ok: ['confirmar'], dica: 'Antes de fixar, confirme que o tubo está na traqueia.', feito: 'Posição do tubo confirmada',
          faz: async () => {
            for (;;) {
              vent(true);
              R.mon.fr = 14;
              if (!st.esof) st.apneia = false;
              fb(st.esof ? 'Capnografia: linha reta, sem curva.' : 'Capnografia: curva quadrada em todas as ventilações.', st.esof ? 'erro' : 'ok');
              await ausculta();
              if (!st.esof) break;
              await quiz({
                t: 'Capnografia sem curva, borbulhamento no epigástrio e tórax parado. O que fazer?',
                ops: [
                  { t: 'Retirar o tubo, ventilar com bolsa e repetir a laringoscopia', ok: true, msg: 'Intubação esofágica: na dúvida, tire. "Sem traço, tubo no esôfago."' },
                  { t: 'Manter o tubo: a saturação ainda está aceitável', msg: 'Tubo no esôfago não ventila: a saturação vai despencar. Capnografia sem curva é tubo fora da traqueia até prova em contrário.', pts: 20 },
                  { t: 'Empurrar o tubo mais 3 cm', msg: 'O tubo está no esôfago, não raso na traqueia: precisa sair.' }
                ]
              });
              errar('Intubação esofágica: o tubo entrou na fenda de baixo (esôfago), atrás das aritenoides.', 6);
              vent(false);
              st.tubo = false;
              o.tuboFora.visible = false;
              desenhaRosto();
              msg('<b>Ventilando com bolsa-válvula-máscara</b><span>Recuperando a saturação…</span>');
              await anima(2, k => { R.mon.spo2 = lerp(R.mon.spo2, st.alvoPre - 1, k * 0.2); });
              st.tA = 0;
              st.alarm = false;
              st.apneia = true;
              await laringoscopia();
              await quiz({ t: 'Pressão do cuff?', fixa: true, ops: [{ t: '20 a 30 cmH₂O', ok: true }, { t: '50 a 60 cmH₂O', msg: 'Acima de 30 cmH₂O isquemia a mucosa da traqueia.' }] });
            }
            st.apneia = false;
            fb(`EtCO₂ ${R.mon.capno} mmHg com curva sustentada: tubo na traqueia.`, 'ok');
          }
        },
        {
          ok: ['fixar'], dica: 'Tubo confirmado: fixe antes que se desloque.', feito: 'Tubo fixado',
          faz: async () => {
            await quiz({
              t: `Em que marca fixar o tubo na comissura labial deste ${F ? 'paciente (mulher)' : 'paciente (homem)'}?`,
              ops: F
                ? [{ t: '21 cm', ok: true, msg: 'Mulher adulta: em torno de 21 cm na comissura labial.' }, { t: '27 cm', msg: 'Fundo demais: o tubo entra no brônquio direito e só ventila um pulmão.' }, { t: '16 cm', msg: 'Raso demais: o cuff fica nas cordas vocais e o tubo sai com facilidade.' }]
                : [{ t: '23 cm', ok: true, msg: 'Homem adulto: em torno de 23 cm na comissura labial.' }, { t: '29 cm', msg: 'Fundo demais: o tubo entra no brônquio direito e só ventila um pulmão.' }, { t: '17 cm', msg: 'Raso demais: o cuff fica nas cordas vocais e o tubo sai com facilidade.' }]
            });
            o.fita.visible = true;
            await espera(0.3);
          }
        },
        {
          ok: ['vm'], dica: 'Paciente intubado precisa de ventilação mecânica.', feito: 'Ventilação mecânica protetora',
          faz: async () => {
            const vc = Math.round((pp * 6) / 10) * 10;
            await quiz({
              t: `Parâmetros iniciais do ventilador (peso predito pela altura: ${pp} kg)?`,
              ops: [
                { t: `Volume corrente ${vc} mL (6 mL/kg do peso predito), PEEP 5, FR 14–16, FiO₂ 100% e depois reduzir`, ok: true, msg: `Ventilação protetora. ${trauma ? 'No TCE, mire pCO₂ de 35 a 40 mmHg.' : 'Ajuste pela gasometria e pela saturação.'}` },
                { t: `Volume corrente ${Math.round(peso * 12 / 10) * 10} mL (12 mL/kg do peso real), PEEP 0`, msg: 'Volume alto calculado pelo peso real lesa o pulmão (volutrauma). Use 6–8 mL/kg do peso predito, com PEEP.' },
                { t: 'FR 30 com volume alto, para baixar bem o CO₂', msg: 'Hiperventilar causa vasoconstrição cerebral, auto-PEEP e queda da pressão. Mantenha normocapnia.' }
              ]
            });
            R.mon.fr = 16;
          }
        },
        {
          ok: ['sedacao'], dica: 'O efeito do hipnótico de indução passa em minutos.', feito: 'Sedação e analgesia contínuas',
          faz: async () => {
            await quiz({
              t: 'E agora, a sedação?',
              ops: [
                { t: 'Fentanil e midazolam (ou propofol) em bomba, ajustados pela escala de sedação', ok: true, id: 'fentanil', msg: 'Analgesia primeiro, sedação ajustada (RASS). Reavalie a pressão.' },
                { t: 'Não precisa: o bloqueador ainda está agindo', msg: 'Bloqueado e sem sedação o paciente fica paralisado e acordado: experiência terrível. O etomidato dura 5 a 10 minutos.', pts: 10 },
                { t: 'Só dipirona de horário', msg: 'Dipirona não seda nem trata a dor do tubo: precisa de opioide e sedativo contínuos.' }
              ]
            });
            R.drogas.push('fentanil');
          }
        },
        {
          ok: ['rx'], dica: 'Para terminar, confira a altura do tubo na imagem.', feito: 'Raio-X de controle',
          faz: async () => { await espera(0.5); fb('Raio-X: ponta do tubo 3 cm acima da carina, pulmões expandidos.', 'ok'); }
        }
      ],
      perola: 'Sequência rápida: preparar (material, drogas, monitor, plano B), posicionar, pré-oxigenar 3 min, induzir e bloquear em sequência (etomidato 0,3 mg/kg ou cetamina 1,5 mg/kg; succinilcolina 1,5 mg/kg ou rocurônio 1,2 mg/kg), laringoscopia com a ponta da lâmina na valécula e tração para cima e para a frente, confirmar com capnografia (sem curva é esôfago), fixar e iniciar ventilação protetora e sedação contínua. SpO₂ abaixo de 90% durante a tentativa: pare e ventile.'
    };
  };

  // ================================================================ APENDICECTOMIA (treino)
  FAB.apendice = ctx => {
    const p = ctx.p;
    const corPele = corPeleDe(p);
    const UMB = { x: 0, z: 0 }, EIAS = { x: -13, z: 10 };
    const MB = { x: EIAS.x + (UMB.x - EIAS.x) / 3, z: EIAS.z + (UMB.z - EIAS.z) / 3 };
    const st = { marca: null, prev: null, inc: null, furoPele: 0, fechada: 0, pontosPele: [], antissepsia: false };
    const o = {};
    const VISTA = { p: V3(-40, 58, 30), a: V3(-5, 14, 4) };
    const PERTO = () => ({ p: V3(st.inc.c.x - 11, 31, st.inc.c.z + 9), a: V3(st.inc.c.x, 14.5, st.inc.c.z) });
    // Planos da parede abdominal: cada um é uma placa com espessura e um furo em fenda que se abre,
    // formando os degraus da ferida (pele, gordura, aponeurose, músculo, peritônio).
    const CAMADAS = [
      { n: 'gordura', y: 14.6, h: 1.38, ha: 0.96, abre: 1.6, tex: 'gordura' },
      { n: 'aponeurose', y: 14.3, h: 0.3, ha: 0.9, abre: 1.4, tex: 'apo' },
      { n: 'musculo', y: 13.3, h: 1.0, ha: 0.84, abre: 1.22, tex: 'musc' },
      { n: 'peritonio', y: 13.1, h: 0.2, ha: 0.78, abre: 1.05, cor: 0xe7b8b0 }
    ];
    const lenteGeo = (L, cm, furo) => {
      const s = new THREE.Shape();
      s.absellipse(0, 0, L / 2 + 3, 4.5, 0, 2 * PI, false, 0);
      if (furo > 0.04) { const h = new THREE.Path(); h.absellipse(0, 0, (L / 2) * cm.ha, furo, 0, 2 * PI, true, 0); s.holes.push(h); }
      return new THREE.ExtrudeGeometry(s, { depth: cm.h, bevelEnabled: false, curveSegments: 28 });
    };
    const texCamada = tipo => {
      const c = U.tela(128, 128), g = c.getContext('2d');
      if (tipo === 'gordura') {
        g.fillStyle = '#e8c25a'; g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 70; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,240,170,.55)' : 'rgba(190,140,40,.35)'; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 7, 0, 2 * PI); g.fill(); }
      } else {
        const apo = tipo === 'apo';
        g.fillStyle = apo ? '#eceae0' : '#a3303a'; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = apo ? 'rgba(150,150,140,.45)' : 'rgba(60,0,10,.35)'; g.lineWidth = apo ? 1.5 : 2.5;
        const ang = apo ? 0.6 : -0.5;
        for (let i = -128; i < 256; i += apo ? 5 : 7) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + Math.tan(ang) * 128, 128); g.stroke(); }
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(0.3, 0.3);
      return t;
    };
    const abreCamada = (cm, alvo) => anima(0.9, k => {
      cm.furo = lerp(cm.furo, alvo, k);
      cm.mesh.geometry.dispose();
      cm.mesh.geometry = lenteGeo(st.inc.L, cm.def, cm.furo);
    });
    const desenhaBase = (g, px, e) => {
      // umbigo e relevos
      const [ux, uy] = px(UMB.x, UMB.z);
      g.fillStyle = 'rgba(80,40,30,.45)';
      g.beginPath(); g.ellipse(ux, uy, 0.9 * e, 0.6 * e, 0, 0, 2 * PI); g.fill();
      g.fillStyle = 'rgba(40,20,15,.55)';
      g.beginPath(); g.ellipse(ux, uy, 0.4 * e, 0.25 * e, 0, 0, 2 * PI); g.fill();
      const [ex, ey] = px(EIAS.x, EIAS.z);
      const gr = g.createRadialGradient(ex, ey, 0, ex, ey, 2.4 * e);
      gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(ex, ey, 2.4 * e, 0, 2 * PI); g.fill();
      g.font = `600 ${Math.round(0.95 * e)}px Inter, sans-serif`;
      g.fillStyle = 'rgba(30,30,40,.75)';
      g.fillText('umbigo', ux + 1.2 * e, uy - 0.9 * e);
      g.fillText('EIAS direita', ex - 3.2 * e, ey + 2.6 * e);
      g.strokeStyle = 'rgba(40,40,60,.35)';
      g.setLineDash([0.4 * e, 0.4 * e]);
      g.lineWidth = 0.12 * e;
      g.beginPath(); g.moveTo(ex, ey); g.lineTo(ux, uy); g.stroke();
      g.setLineDash([]);
    };
    const desenhaTopo = (g, px, e) => {
      if (st.marca) {
        const [x, y] = px(st.marca.x, st.marca.z);
        g.fillStyle = '#6b2fa8';
        g.beginPath(); g.arc(x, y, 0.35 * e, 0, 2 * PI); g.fill();
      }
      if (st.prev) {
        g.strokeStyle = 'rgba(107,47,168,.9)'; g.lineWidth = 0.15 * e; g.setLineDash([0.5 * e, 0.3 * e]);
        g.beginPath(); g.moveTo(...px(st.prev[0].x, st.prev[0].z)); g.lineTo(...px(st.prev[1].x, st.prev[1].z)); g.stroke();
        g.setLineDash([]);
      }
      if (st.inc) {
        const { a, b } = st.inc;
        g.strokeStyle = '#7a1018'; g.lineWidth = 0.14 * e;
        g.beginPath(); g.moveTo(...px(a.x, a.z)); g.lineTo(...px(b.x, b.z)); g.stroke();
        for (const t of st.pontosPele) {
          const q = a.clone().lerp(b, t), v = st.inc.v;
          g.strokeStyle = '#1b2a4a'; g.lineWidth = 0.1 * e;
          g.beginPath(); g.moveTo(...px(q.x + v.x * 0.5, q.z + v.z * 0.5)); g.lineTo(...px(q.x - v.x * 0.5, q.z - v.z * 0.5)); g.stroke();
        }
      }
    };
    const furoPele = (g, px, e) => {
      if (!st.inc || st.furoPele < 0.02) return;
      const [x, y] = px(st.inc.c.x, st.inc.c.z);
      g.beginPath();
      g.ellipse(x, y, (st.inc.L / 2) * e, st.furoPele * e, Math.atan2(st.inc.u.z, st.inc.u.x), 0, 2 * PI);
      g.fill();
    };
    const pickCamada = n => o.camadas.find(c => c.n === n);
    const clicaNa = (alvo, texto) => cliques({ alvos: [alvo], n: 1, fora: texto });
    return {
      titulo: 'Apendicectomia aberta', local: 'Centro cirúrgico · treino', min: 0, sala: 0x5f9483,
      sub: 'Apendicite aguda não complicada · incisão de McBurney (treino fora do plantão: na UPA não se opera)',
      cam: VISTA,
      monta() {
        R.dbg = { o, st, MB, EIAS, UMB };
        const mPele = M(corPele);
        caixa(60, 6, 210, M(0x3b4a55), raiz, -2, -3, 10);
        const invis = new THREE.MeshBasicMaterial({ visible: false });
        malha(new THREE.BoxGeometry(44, 16, 74), [mPele, mPele, invis, mPele, mPele, mPele], raiz, -2, 8, 2);
        o.pele = criaPele(44, 74, corPele, { base: desenhaBase, topo: desenhaTopo });
        o.pele.mesh.position.set(-2, 16.02, 2);
        o.pele.furos.push(furoPele);
        raiz.add(o.pele.mesh);
        o.pele.redesenha();
        caixa(34, 18, 60, M(0x2f7f86), raiz, -2, 9, -62);
        caixa(46, 14, 90, M(0x2f7f86), raiz, -2, 6, 84);
        // arco de narcose com campo
        caixa(70, 40, 1, M(0x2f7f86, { side: THREE.DoubleSide }), raiz, -2, 36, -38);
        // campos operatórios (aparecem depois)
        o.campos = [[-28.5, 2.5, 23, 90], [17.5, 2.5, 25, 90], [-6, -23, 22, 36], [-6, 31.5, 22, 29]].map(([x, z, w, d]) => {
          const c = caixa(w, 0.4, d, M(0x2a7a80), raiz, x, 60, z);
          c.visible = false;
          return c;
        });
        // mesa de instrumentos e cuba
        caixa(36, 1, 24, METAL(), raiz, 34, 16, 10);
        o.cuba = cil(5, 4, 1.6, 18, METAL(), raiz, 30, 17.3, 16);
        caixa(1, 0.4, 12, METAL(), raiz, 38, 16.8, 4);
        caixa(0.6, 0.4, 14, METAL(), raiz, 41, 16.8, 6);
        // incisão (montada depois do corte)
        o.inc = grupo(raiz, 0, 0, 0);
        o.camadas = [];
        o.cav = null;
        // órgãos (sobem pela incisão)
        o.org = grupo(raiz, 0, -40, 0);
        const ceco = U.tela(128, 64), gc = ceco.getContext('2d');
        gc.fillStyle = '#e2a597'; gc.fillRect(0, 0, 128, 64);
        gc.fillStyle = 'rgba(250,228,214,.9)';
        for (const u of [10, 52, 94]) gc.fillRect(u, 0, 6, 64);
        gc.strokeStyle = 'rgba(170,50,60,.28)'; gc.lineWidth = 1;
        for (let i = 0; i < 10; i++) { gc.beginPath(); const y = Math.random() * 64; gc.moveTo(0, y); gc.bezierCurveTo(30, y + 6, 70, y - 6, 128, y + 3); gc.stroke(); }
        const mCeco = MP(0xffffff, { map: new THREE.CanvasTexture(ceco), shininess: 80 });
        o.ceco = esf(1, mCeco, o.org, 0, 0, 0, 22, 16);
        o.ceco.scale.set(2.4, 3.6, 2.1);
        o.ceco.rotation.x = PI / 2;
        o.ceco.name = 'ceco';
        cil(1.2, 1.2, 8, 12, MP(0xe0a59a), o.org, 5, 0.8, -1.5).rotation.z = PI / 2;
        const curva = new THREE.CatmullRomCurve3([V3(-0.4, -1.2, 2.6), V3(-1.4, -1.3, 5.0), V3(-2.6, -0.3, 7.0), V3(-3.0, 0.9, 8.6)]);
        o.curva = curva;
        const sub = (t0, t1) => new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => curva.getPoint(lerp(t0, t1, i / 7))));
        o.coto = malha(new THREE.TubeGeometry(sub(0, 0.17), 8, 0.62, 10, false), MP(0xd98080), o.org);
        o.apDist = grupo(o.org);
        o.apendice = malha(new THREE.TubeGeometry(sub(0.15, 1), 24, 0.74, 10, false), MP(0xc0392f, { emissive: 0x2a0606 }), o.apDist);
        o.apendice.name = 'apendice';
        const ponta = curva.getPoint(1);
        esf(0.92, MP(0xb8322a, { emissive: 0x2a0606 }), o.apDist, ponta.x, ponta.y, ponta.z);
        // mesoapêndice com a artéria apendicular
        const R0 = V3(0.8, -1.9, 2.8), R1 = V3(0.6, -2.0, 6.0);
        const pos = [], arts = [];
        const N = 8;
        for (let i = 0; i <= N; i++) {
          const a = curva.getPoint(lerp(0.2, 0.95, i / N)), b = R0.clone().lerp(R1, i / N);
          a.y -= 0.45;
          pos.push(a, b);
          arts.push(b.clone().lerp(a, 0.45));
        }
        const vs = [];
        for (let i = 0; i < N; i++) {
          const [a0, b0, a1, b1] = [pos[i * 2], pos[i * 2 + 1], pos[i * 2 + 2], pos[i * 2 + 3]];
          vs.push(a0.x, a0.y, a0.z, b0.x, b0.y, b0.z, a1.x, a1.y, a1.z, b0.x, b0.y, b0.z, b1.x, b1.y, b1.z, a1.x, a1.y, a1.z);
        }
        const gm = new THREE.BufferGeometry();
        gm.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3));
        gm.computeVertexNormals();
        o.meso = malha(gm, MP(0xe8c460, { side: THREE.DoubleSide, transparent: true, opacity: 0.95 }), o.org);
        o.meso.name = 'meso';
        o.arteria = tuboPor(arts, 0.13, MP(0xb3132a), o.org, 16);
        o.ligs = [];
      },
      bandeja: [
        { id: 'timeout', n: 'Checklist de cirurgia segura (time-out)' },
        { id: 'atb', n: 'Antibiótico profilático' },
        { id: 'anestesia', n: 'Anestesia' },
        { id: 'antissepsia', n: 'Antissepsia do abdome' },
        { id: 'campos', n: 'Campos operatórios estéreis' },
        { id: 'marcar', n: 'Marcar o ponto de McBurney' },
        { id: 'incisao', n: 'Incisão da pele' },
        { id: 'subcut', n: 'Abrir o subcutâneo e colocar afastadores' },
        { id: 'aponeurose', n: 'Abrir a aponeurose do oblíquo externo' },
        { id: 'divulsao', n: 'Divulsionar os músculos oblíquo interno e transverso' },
        { id: 'peritonio', n: 'Pinçar e abrir o peritônio' },
        { id: 'ceco', n: 'Achar o ceco pelas tênias e exteriorizar' },
        { id: 'meso', n: 'Ligar e seccionar o mesoapêndice' },
        { id: 'base', n: 'Ligar a base do apêndice' },
        { id: 'secao', n: 'Seccionar o apêndice' },
        { id: 'coto', n: 'Tratar o coto e revisar a hemostasia' },
        { id: 'devolver', n: 'Devolver o ceco à cavidade' },
        { id: 'fechar', n: 'Fechar por planos (peritônio e aponeurose)' },
        { id: 'pele', n: 'Fechar a pele' },
        { id: 'curativo', n: 'Curativo' },
        { id: 'cortarmusc', n: 'Seccionar os músculos com bisturi', porque: 'Na incisão de McBurney os músculos são divulsionados no sentido das fibras, não cortados: menos dor e menos hérnia.', grave: 4 },
        { id: 'lavar', n: 'Lavar a cavidade com 5 litros de soro', porque: 'Em apendicite não perfurada, sem pus, lavar a cavidade não traz benefício.' },
        { id: 'dreno', n: 'Deixar dreno na cavidade', porque: 'Dreno não é rotina na apendicite não complicada: não reduz abscesso e aumenta complicações.' }
      ],
      passos: [
        {
          ok: ['timeout'], pede: 'Paciente na mesa, equipe na sala. O que vem primeiro?', dica: 'Antes de qualquer coisa: o checklist de cirurgia segura.', feito: 'Time-out',
          faz: () => lista({
            t: 'Time-out: o que se confere em voz alta antes da incisão?',
            itens: [
              { t: 'Identidade do paciente', ess: true },
              { t: 'Procedimento e lado (direito)', ess: true },
              { t: 'Alergias', ess: true },
              { t: 'Antibiótico profilático nos últimos 60 minutos', ess: true },
              { t: 'Apresentação da equipe e materiais', ess: true },
              { t: 'Pular o checklist porque é urgência', errado: 'Urgência não dispensa o checklist: ele leva 1 minuto e evita erros graves.' }
            ]
          })
        },
        {
          ok: ['atb'], dica: 'O antibiótico profilático vai até 60 minutos antes da incisão.', feito: 'Antibiótico profilático',
          faz: () => quiz({
            t: 'Qual antibiótico profilático?',
            ops: [
              { t: 'Cefazolina 2 g + metronidazol 500 mg EV', ok: true, msg: 'Cobre pele e flora intestinal (gram-negativos e anaeróbios). Alternativa: cefoxitina 2 g.' },
              { t: 'Vancomicina 1 g EV', msg: 'Vancomicina não cobre gram-negativos nem anaeróbios do intestino.' },
              { t: 'Amoxicilina 500 mg VO', msg: 'Paciente em jejum e profilaxia é por via venosa, com cobertura de anaeróbios.' },
              { t: 'Sem antibiótico', msg: 'Cirurgia potencialmente contaminada: profilaxia reduz infecção do sítio cirúrgico.' }
            ]
          })
        },
        {
          ok: ['anestesia'], dica: 'Paciente precisa estar anestesiado antes de preparar o campo.', feito: 'Anestesia',
          faz: () => quiz({
            t: 'Que anestesia para apendicectomia aberta?',
            ops: [
              { t: 'Raquianestesia', ok: true, msg: 'Boa opção na cirurgia aberta de abdome inferior.' },
              { t: 'Anestesia geral com intubação', ok: true, msg: 'Também adequada (obrigatória na via laparoscópica).' },
              { t: 'Anestesia local só na pele', msg: 'Anestesia local não permite tracionar o peritônio e as alças com segurança.' }
            ]
          })
        },
        {
          ok: ['antissepsia'], dica: 'Prepare a pele antes dos campos.', feito: 'Antissepsia do abdome',
          faz: async () => {
            await pintar({ pele: o.pele, cx: -5, cz: 4, rIn: 0, rOut: 11, sx: 1.2, pincel: 2.4, cor: 'rgba(170,90,40,.1)', meta: 0.8,
              titulo: 'Antissepsia com clorexidina alcoólica', instr: 'Arraste para pintar o quadrante inferior direito e o umbigo, do centro para fora.' });
          }
        },
        {
          ok: ['campos'], dica: 'Isole o campo operatório.', feito: 'Campos estéreis',
          faz: async () => {
            o.campos.forEach(c => { c.visible = true; });
            await anima(0.9, k => { o.campos.forEach(c => { c.position.y = lerp(60, 16.4, k * k); }); });
          }
        },
        {
          ok: ['marcar'], dica: 'Antes de cortar, localize o ponto da incisão.', feito: 'Ponto de McBurney marcado',
          faz: async () => {
            msg('<b>Ponto de McBurney</b><span>Clique no ponto a 1/3 da distância entre a espinha ilíaca anterossuperior direita (EIAS) e o umbigo.</span>');
            let errou = 0;
            await cliques({
              alvos: [o.pele.mesh], n: 1,
              valida: h => {
                const d = Math.hypot(h.point.x - MB.x, h.point.z - MB.z);
                if (d > 3.2) {
                  errou++;
                  const msgE = 'Longe do ponto de McBurney: ele fica na linha entre a EIAS direita e o umbigo, a um terço do caminho a partir da EIAS.';
                  return errou <= 2 ? { ok: false, msg: msgE, pts: 3 } : { ok: false, msg: msgE };
                }
                return { ok: true, d };
              },
              apos: async (h, v) => {
                st.marca = { x: h.point.x, z: h.point.z };
                o.pele.redesenha();
                fb(v.d < 1.8 ? 'Ponto de McBurney bem marcado.' : 'Marcado, um pouco fora do ponto ideal.', v.d < 1.8 ? 'ok' : 'info');
                await espera(0.3);
              }
            });
          }
        },
        {
          ok: ['incisao'], dica: 'Ponto marcado: hora de abrir a pele.', feito: 'Incisão da pele',
          faz: async () => {
            const perp = V3(0.61, 0, 0.79), transv = V3(1, 0, 0);
            const r = await linha({
              pele: o.pele, titulo: 'Incisão com bisturi',
              instr: 'Arraste para cortar a pele passando pela marca: oblíqua, perpendicular à linha EIAS–umbigo (McBurney), ou transversal na prega (Rocky-Davis), com 5 a 7 cm.',
              previa: (a, b) => { st.prev = a && b ? [a, b] : null; o.pele.redesenha(); },
              valida: (a, b) => {
                const L = a.distanceTo(b), u = b.clone().sub(a).normalize();
                const ref = st.marca || MB;
                const ab = b.clone().sub(a), ap = V3(ref.x - a.x, 0, ref.z - a.z);
                const t = clamp(ap.dot(ab) / ab.lengthSq(), 0, 1);
                const d = Math.hypot(a.x + ab.x * t - ref.x, a.z + ab.z * t - ref.z);
                if (L < 3.5) return { ok: false, msg: 'Incisão curta demais: 5 a 7 cm dão espaço para trabalhar.' };
                if (L > 9.5) return { ok: false, msg: 'Incisão longa demais para apendicite não complicada.', pts: 2 };
                if (d > 1.8) return { ok: false, msg: 'A incisão precisa passar pelo ponto marcado.', pts: 2 };
                const ok = Math.abs(u.dot(perp)) > 0.85 || Math.abs(u.dot(transv)) > 0.9;
                if (!ok) return { ok: false, msg: 'Direção errada: corte oblíquo perpendicular à linha EIAS–umbigo, ou transversal na prega da pele.', pts: 2 };
                return { ok: true };
              }
            });
            st.prev = null;
            const a = r.a.clone(), b = r.b.clone();
            a.y = b.y = 16;
            const u = b.clone().sub(a).normalize(), v = V3(-u.z, 0, u.x);
            st.inc = { a, b, u, v, c: a.clone().add(b).multiplyScalar(0.5), L: a.distanceTo(b) };
            o.pele.redesenha();
            Som.clique();
            o.inc.position.set(st.inc.c.x, 0, st.inc.c.z);
            o.inc.rotation.y = Math.atan2(-u.z, u.x);
            CAMADAS.forEach(cd => {
              const mat = cd.tex ? MP(0xffffff, { map: texCamada(cd.tex), shininess: cd.tex === 'apo' ? 90 : 40 }) : MP(cd.cor, { shininess: 90 });
              const mesh = malha(lenteGeo(st.inc.L, cd, 0), mat, o.inc, 0, cd.y, 0);
              mesh.rotation.x = -PI / 2;
              o.camadas.push({ n: cd.n, mesh, furo: 0, def: cd });
            });
            o.cav = malha(new THREE.CircleGeometry(1, 24), MP(0x5a1820), o.inc, 0, 12.4, 0);
            o.cav.scale.set(st.inc.L / 2, 1.6, 1);
            o.cav.rotation.x = -PI / 2;
            // afastadores de Farabeuf: lâmina dentro da ferida, cabo para fora
            o.afast = [1, -1].map(s => {
              const g = grupo(o.inc, 0, 0, 0);
              const mt = MP(0x9aa4aa, { shininess: 100, specular: 0xffffff });
              caixa(st.inc.L * 0.36, 0.12, 1.5, mt, g, 0, 15.3, s * 1.7).rotation.x = -s * 1.0;
              caixa(st.inc.L * 0.36, 0.12, 0.9, mt, g, 0, 16.0, s * 2.3);
              caixa(0.45, 0.18, 4.5, mt, g, 0, 16.4, s * 4.9).rotation.x = s * 0.18;
              g.visible = false;
              return g;
            });
            enquadra(PERTO().p, PERTO().a);
          }
        },
        {
          ok: ['subcut'], dica: 'Abra a próxima camada: o tecido subcutâneo.', feito: 'Subcutâneo aberto',
          faz: async () => {
            msg('<b>Subcutâneo</b><span>Clique sobre a incisão para aprofundar com o bisturi elétrico.</span>');
            await cliques({
              alvos: [o.pele.mesh], n: 1, fora: 'Clique sobre a linha da incisão.',
              valida: h => {
                const rel = h.point.clone().sub(st.inc.c);
                return Math.abs(rel.dot(st.inc.v)) < 1.4 && Math.abs(rel.dot(st.inc.u)) < st.inc.L / 2 + 0.5 ? { ok: true } : { ok: false, msg: 'Clique sobre a linha da incisão.' };
              }
            });
            await anima(0.8, k => { st.furoPele = 1.8 * k; o.pele.redesenha(); });
            await abreCamada(pickCamada('gordura'), 1.6);
            o.afast.forEach(g => { g.visible = true; });
            fb('Gordura afastada: aparece a aponeurose brilhante do oblíquo externo.', 'info');
          }
        },
        {
          ok: ['aponeurose'], dica: 'Debaixo da gordura, a aponeurose.', feito: 'Aponeurose do oblíquo externo aberta',
          faz: async () => {
            msg('<b>Aponeurose</b><span>Clique na aponeurose branca para abri-la com tesoura, no sentido das fibras.</span>');
            await clicaNa(pickCamada('aponeurose').mesh, 'Clique na camada branca no fundo da incisão.');
            await abreCamada(pickCamada('aponeurose'), 1.4);
          }
        },
        {
          ok: ['divulsao'], dica: 'Agora os músculos: separe, não corte.', feito: 'Músculos divulsionados',
          faz: async () => {
            msg('<b>Divulsão muscular</b><span>Clique no músculo para afastar as fibras com a pinça e os afastadores.</span>');
            await clicaNa(pickCamada('musculo').mesh, 'Clique no músculo vermelho no fundo da incisão.');
            await abreCamada(pickCamada('musculo'), 1.22);
          }
        },
        {
          ok: ['peritonio'], dica: 'Última camada antes da cavidade.', feito: 'Peritônio aberto',
          faz: async () => {
            msg('<b>Peritônio</b><span>Clique no peritônio: pince com duas pinças, confira que não há alça presa e abra com tesoura.</span>');
            await clicaNa(pickCamada('peritonio').mesh, 'Clique na membrana rosada no fundo da incisão.');
            await abreCamada(pickCamada('peritonio'), 1.05);
            fb('Cavidade aberta: saída de pouco líquido claro, sem pus.', 'info');
          }
        },
        {
          ok: ['ceco'], dica: 'Na cavidade, ache o ceco e traga-o para fora.', feito: 'Ceco exteriorizado',
          erro: { meso: 'O apêndice ainda está dentro: primeiro exteriorize o ceco seguindo as tênias.' },
          faz: async () => {
            msg('<b>Exteriorizar o ceco</b><span>Clique na cavidade para tracionar o ceco: as três tênias convergem na base do apêndice.</span>');
            await clicaNa(o.cav, 'Clique no fundo da incisão.');
            const c = st.inc.c;
            o.org.position.set(c.x, 10, c.z - 2);
            o.org.scale.setScalar(0.5);
            await anima(1.3, k => { o.org.position.y = lerp(10, 19.5, k); o.org.scale.setScalar(lerp(0.5, 1, k)); });
            enquadra(V3(c.x - 16, 36, c.z + 18), V3(c.x - 1, 18, c.z + 3));
            fb('Apêndice inflamado, edemaciado e hiperemiado, sem perfuração.', 'info');
          }
        },
        {
          ok: ['meso'], dica: 'Antes de cortar o apêndice, controle a artéria dele, que corre no mesoapêndice.', feito: 'Mesoapêndice ligado e seccionado',
          erro: { secao: 'Cortar o apêndice antes de ligar a artéria apendicular faz sangrar: comece pelo mesoapêndice.', base: 'Primeiro o mesoapêndice: liberar o apêndice e controlar a artéria.' },
          faz: async () => {
            msg('<b>Mesoapêndice</b><span>Clique na membrana amarela (onde corre a artéria apendicular) para pinçar, ligar e seccionar.</span>');
            await clicaNa(o.meso, 'Clique na membrana amarela entre o apêndice e o ceco.');
            const mid = o.curva.getPoint(0.3).add(V3(1.2, -1.4, 0));
            const kelly = grupo(o.org, mid.x, mid.y, mid.z);
            caixa(0.25, 0.25, 9, METAL(), kelly, -0.2, 0, 4.5).rotation.y = 0.04;
            caixa(0.25, 0.25, 9, METAL(), kelly, 0.2, 0, 4.5).rotation.y = -0.04;
            malha(new THREE.TorusGeometry(0.9, 0.15, 5, 12), METAL(), kelly, -0.9, 0, 9.4).rotation.x = PI / 2;
            malha(new THREE.TorusGeometry(0.9, 0.15, 5, 12), METAL(), kelly, 0.9, 0, 9.4).rotation.x = PI / 2;
            kelly.rotation.set(0.6, -0.8, 0);
            kelly.scale.setScalar(0.01);
            await anima(0.5, k => kelly.scale.setScalar(Math.max(0.01, k)));
            const no = malha(new THREE.TorusGeometry(0.3, 0.09, 5, 10), M(0x1b2a4a), o.org, 1.1, -2.2, 3.6);
            no.rotation.y = 0.6;
            await anima(0.8, k => { o.meso.material.opacity = 0.95 * (1 - k); o.arteria.scale.setScalar(1 - k * 0.6); });
            o.meso.visible = false;
            o.arteria.visible = false;
            await anima(0.3, k => kelly.scale.setScalar(Math.max(0.01, 1 - k)));
            kelly.visible = false;
            fb('Artéria apendicular ligada; mesoapêndice seccionado.', 'ok');
          }
        },
        {
          ok: ['base'], dica: 'Apêndice livre: ligue a base, junto ao ceco.', feito: 'Base do apêndice ligada',
          erro: { secao: 'Antes de seccionar, ligue a base: senão o conteúdo do ceco extravasa.' },
          faz: async () => {
            msg('<b>Ligadura da base</b><span>Clique no apêndice, perto da base (junto ao ceco), para passar a ligadura com fio absorvível.</span>');
            await cliques({
              alvos: [o.apendice, o.coto], n: 1,
              valida: h => {
                const q = o.org.worldToLocal(h.point.clone());
                let best = 1, bd = 1e9;
                for (let i = 0; i <= 20; i++) { const d = o.curva.getPoint(i / 20).distanceTo(q); if (d < bd) { bd = d; best = i / 20; } }
                return best <= 0.32 ? { ok: true } : { ok: false, msg: 'Mais perto da base: a ligadura fica a poucos milímetros do ceco.' };
              }
            });
            for (const t of [0.06, 0.24]) {
              const pnt = o.curva.getPoint(t), tg = o.curva.getTangent(t);
              const ring = malha(new THREE.TorusGeometry(0.78, 0.12, 6, 16), M(0x6c4b2a), o.org, pnt.x, pnt.y, pnt.z);
              ring.lookAt(o.org.localToWorld(pnt.clone().add(tg)));
              ring.scale.setScalar(1.6);
              await anima(0.35, k => ring.scale.setScalar(lerp(1.6, 1, k)));
              o.ligs.push(ring);
            }
          }
        },
        {
          ok: ['secao'], dica: 'Base ligada: retire o apêndice.', feito: 'Apêndice seccionado',
          faz: async () => {
            msg('<b>Secção</b><span>Clique no apêndice, entre as duas ligaduras, para cortar.</span>');
            await clicaNa(o.apendice, 'Clique no apêndice.');
            o.ligs[1].removeFromParent();
            o.apDist.add(o.ligs[1]);
            const ini = o.apDist.position.clone();
            const dest = o.org.worldToLocal(V3(30, 19, 16));
            await anima(1.1, k => { o.apDist.position.lerpVectors(ini, dest, k); o.apDist.position.y += Math.sin(k * PI) * 6; o.apDist.rotation.z = k * 1.2; });
            Som.clique();
            await quiz({
              t: 'O que fazer com o apêndice retirado?',
              ops: [
                { t: 'Enviar para exame anatomopatológico', ok: true, msg: 'Sempre: em cerca de 1% há tumor (como o neuroendócrino) que muda o seguimento.' },
                { t: 'Descartar, o diagnóstico já é óbvio', msg: 'Toda peça vai para anatomopatológico: há achados inesperados, como tumores.' }
              ]
            });
          }
        },
        {
          ok: ['coto'], dica: 'Cuide do coto antes de devolver o ceco.', feito: 'Coto tratado e hemostasia revisada',
          faz: async () => {
            msg('<b>Coto</b><span>Clique no coto para cauterizar a mucosa e revisar a hemostasia.</span>');
            await clicaNa(o.coto, 'Clique no coto, junto à ligadura da base.');
            const m = o.coto.material;
            await anima(0.6, k => { m.emissive.setRGB(Math.sin(k * PI) * 0.8, Math.sin(k * PI) * 0.6, 0.1); });
            m.color.set(0x8e5a4a);
            m.emissive.setRGB(0, 0, 0);
            fb('Sem sangramento no mesoapêndice nem no coto.', 'ok');
          }
        },
        {
          ok: ['devolver'], dica: 'Tudo seco: devolva o ceco.', feito: 'Ceco devolvido',
          faz: async () => {
            await anima(1, k => { o.org.position.y = lerp(19.5, 10, k); o.org.scale.setScalar(lerp(1, 0.5, k)); });
            o.org.visible = false;
            enquadra(PERTO().p, PERTO().a);
          }
        },
        {
          ok: ['fechar'], dica: 'Feche por planos, de dentro para fora.', feito: 'Peritônio e aponeurose fechados',
          suave: { pele: 'Antes da pele, feche os planos profundos: peritônio e aponeurose.' },
          faz: async () => {
            for (const n of ['peritonio', 'musculo', 'aponeurose']) await abreCamada(pickCamada(n), 0);
            fb('Peritônio e aponeurose fechados com fio absorvível; músculos voltam ao lugar.', 'ok');
          }
        },
        {
          ok: ['pele'], dica: 'Por último, a pele.', feito: 'Pele fechada',
          faz: async () => {
            o.afast.forEach(g => { g.visible = false; });
            await abreCamada(pickCamada('gordura'), 0);
            await anima(0.6, k => { st.furoPele = 1.8 * (1 - k); o.pele.redesenha(); });
            for (let i = 1; i <= 6; i++) { st.pontosPele.push(i / 7); o.pele.redesenha(); Som.clique(); await espera(0.18); }
          }
        },
        {
          ok: ['curativo'], dica: 'Proteja a ferida.', feito: 'Curativo',
          faz: async () => {
            const c = st.inc.c;
            const gz = caixa(st.inc.L + 2, 0.4, 3.5, M(0xf4f4ef), o.inc, 0, 30, 0);
            await anima(0.6, k => { gz.position.y = lerp(30, 16.3, k * k); });
            fb(`Cirurgia concluída. Alta em 24–48 h se aceitar dieta, sem febre. Peça: anatomopatológico.${c ? '' : ''}`, 'ok');
          }
        }
      ],
      perola: 'Apendicectomia aberta: time-out, antibiótico profilático (cefazolina + metronidazol), incisão no ponto de McBurney (1/3 da EIAS ao umbigo), abertura por planos (pele, subcutâneo, aponeurose do oblíquo externo, divulsão do oblíquo interno e transverso, peritônio), ceco localizado pelas tênias, ligadura do mesoapêndice (artéria apendicular) antes da base, secção entre ligaduras, peça sempre para anatomopatológico e fechamento por planos. Hoje a via laparoscópica é a preferida quando disponível. Na UPA, o papel do plantonista é suspeitar, analgesiar, deixar em jejum e regular a vaga cirúrgica.'
    };
  };
})();
