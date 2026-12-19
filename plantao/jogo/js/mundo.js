/* Plantão na UPA — cenário: prédio da UPA 24h Vila Esperança, rua, estacionamento,
   comércio do outro lado da rua, céu noturno, letreiros, luzes e mapa do radar. */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const { mapa, Lote, peca } = U;
  const C = mapa.C, PI = Math.PI;
  const scene = U.scene;

  // ---------------------------------------------------------------- assentos e pontos
  U.ASSENTOS = {};
  const assento = (id, o) => (U.ASSENTOS[id] = Object.assign({ id }, o));
  U.ALT_LEITO = 0.68;
  U.ALT_MACA = 0.74;
  assento('cons', { x: 6.5, z: 6.6, ry: PI, h: 0.47, ax: 6.5, az: 7.7, tipo: 'cadeira', area: 'cons', nome: 'Consultório 1' });
  assento('proc', { x: 14.5, z: 6.6, ry: 0, h: U.ALT_MACA, ax: 15.55, az: 6.4, tipo: 'maca', area: 'proc', nome: 'Sala de procedimentos' });
  assento('triagem', { x: 5.5, z: 20.5, ry: PI, h: 0.47, ax: 5.5, az: 21.7, tipo: 'cadeira', area: 'triagem', nome: 'Triagem' });
  assento('balcao', { x: 13.5, z: 21.5, ry: -PI / 2, h: 0, ax: 14.3, az: 21.5, tipo: 'pe', area: 'balcao', nome: 'Recepção' });
  const COLS = [16, 19, 22, 25];
  COLS.forEach((cx, ci) => {
    for (let k = 0; k < 6; k++) {
      const z = 16.0 + k * 0.56 + (k >= 3 ? 0.45 : 0);
      assento(`e${ci}${k}`, { x: cx + 0.5, z, ry: PI / 2, h: 0.47, ax: cx + 1.35, az: z, tipo: 'cadeira', area: 'espera', nome: 'Sala de espera' });
    }
  });
  [20.0, 21.8, 23.6, 25.4, 27.2].forEach((x, i) => assento(`m${i + 1}`, { x, z: 3.85, ry: 0, h: 0.5, ax: x, az: 5.0, tipo: 'poltrona', area: 'med', nome: `Medicação ${i + 1}` }));
  [20.0, 21.4, 26.6, 28.0].forEach((x, i) => assento(`m${i + 6}`, { x, z: 10.15, ry: PI, h: 0.5, ax: x, az: 9.0, tipo: 'poltrona', area: 'med', nome: `Medicação ${i + 6}` }));
  assento('sv1', { x: 32.5, z: 4.25, ry: 0, h: U.ALT_LEITO, ax: 33.65, az: 4.9, tipo: 'leito', area: 'sv', nome: 'Sala vermelha 1' });
  assento('sv2', { x: 37.5, z: 4.25, ry: 0, h: U.ALT_LEITO, ax: 36.35, az: 4.9, tipo: 'leito', area: 'sv', nome: 'Sala vermelha 2' });
  assento('c1', { x: 27.0, z: 12.5, ry: PI / 2, h: U.ALT_MACA, ax: 27.0, az: 13.55, tipo: 'maca', area: 'corr', nome: 'Maca do corredor 1' });
  assento('c2', { x: 38.0, z: 12.5, ry: PI / 2, h: U.ALT_MACA, ax: 38.0, az: 13.55, tipo: 'maca', area: 'corr', nome: 'Maca do corredor 2' });
  [30.5, 33.5, 36.5, 39.5].forEach((x, i) => assento(`o${i + 1}`, { x, z: 23.9, ry: PI, h: U.ALT_LEITO, ax: x + 1.05, az: 23.3, tipo: 'leito', area: 'obs', nome: `Observação ${i + 1}` }));
  assento('o5', { x: 31.5, z: 16.1, ry: 0, h: U.ALT_LEITO, ax: 32.6, az: 16.7, tipo: 'leito', area: 'obs', nome: 'Observação 5' });
  assento('o6', { x: 38.5, z: 16.1, ry: 0, h: U.ALT_LEITO, ax: 37.4, az: 16.7, tipo: 'leito', area: 'obs', nome: 'Observação 6' });

  U.MESA = { x: 6.5, z: 4.7 };
  U.PONTOS_ENF = [
    { x: 20.15, z: 6.7, ry: -PI / 2, area: 'med' },
    { x: 34.5, z: 19.0, ry: 0, area: 'obs' },
    { x: 35.0, z: 7.4, ry: PI, area: 'sv' }
  ];
  U.ESTATICOS = {
    recepcao: { x: 11.4, z: 21.5, ry: PI / 2 },
    triagem: { x: 5.5, z: 18.65, ry: 0 },
    vigia: { x: 15.9, z: 27.2, ry: 0.3 }
  };
  U.PONTOS = { entrada: { x: 19, z: 27.2 }, ambPorta: { x: 44.8, z: 6.9 }, svPorta: { x: 40.2, z: 6.9 } };
  U.INICIO = { x: 20.6, z: 21.2, ry: PI };
  U.SALAS = [
    { n: 'CONSULT. 1', x0: 3, z0: 3, x1: 10, z1: 11 },
    { n: 'PROCED.', x0: 11, z0: 3, x1: 18, z1: 11 },
    { n: 'MEDICAÇÃO', x0: 19, z0: 3, x1: 29, z1: 11 },
    { n: 'S. VERMELHA', x0: 30, z0: 3, x1: 41, z1: 11 },
    { n: 'TRIAGEM', x0: 3, z0: 15, x1: 9, z1: 25 },
    { n: 'ESPERA', x0: 10, z0: 15, x1: 28, z1: 25 },
    { n: 'OBSERVAÇÃO', x0: 29, z0: 15, x1: 41, z1: 25 }
  ];

  // ---------------------------------------------------------------- grade
  const grade = () => {
    for (let z = 2; z <= 25; z++) {
      for (let x = 2; x <= 41; x++) mapa.set(x, z, x === 2 || x === 41 || z === 2 || z === 25 ? C.PAREDE : C.PISO);
    }
    for (let x = 3; x <= 40; x++) { mapa.set(x, 11, C.PAREDE); mapa.set(x, 14, C.PAREDE); }
    for (let z = 3; z <= 10; z++) [10, 18, 29].forEach(x => mapa.set(x, z, C.PAREDE));
    for (let z = 15; z <= 24; z++) [9, 28].forEach(x => mapa.set(x, z, C.PAREDE));
    [[6, 11], [14, 11], [23, 11], [24, 11], [34, 11], [35, 11], [5, 14], [34, 14], [35, 14], [9, 16], [9, 17]].forEach(([x, z]) => mapa.set(x, z, C.PORTA));
    for (let x = 13; x <= 24; x++) mapa.set(x, 14, C.PISO);
    for (let x = 17; x <= 20; x++) mapa.set(x, 25, C.AUTO);
    mapa.set(41, 6, C.AUTO);
    mapa.set(41, 7, C.AUTO);
    const vidro = (xs, z) => xs.forEach(x => mapa.set(x, z, C.VIDRO));
    const faixa = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    vidro([...faixa(4, 7), ...faixa(11, 15), ...faixa(22, 26), ...faixa(30, 39)], 25);
    vidro([...faixa(5, 7), ...faixa(13, 15), ...faixa(21, 26), ...faixa(32, 38)], 2);
    [[2, 12], [2, 13], [41, 12], [41, 13]].forEach(([x, z]) => mapa.set(x, z, C.VIDRO));
  };

  // ---------------------------------------------------------------- texturas procedurais
  const ruidoTex = (w, h, base, pontos, rep, extra) => {
    const c = U.tela(w, h), g = c.getContext('2d');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (const [cor, n, t] of pontos) {
      g.fillStyle = cor;
      for (let i = 0; i < n; i++) g.fillRect(Math.random() * w, Math.random() * h, t, t);
    }
    if (extra) extra(g, w, h);
    return U.texDe(c, rep);
  };
  const juntas = (passo, cor, lw = 2) => (g, w, h) => {
    g.strokeStyle = cor;
    g.lineWidth = lw;
    for (let x = 0; x <= w; x += passo) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += passo) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  };
  const plano = (w, d, x, y, z, mat, ry = 0, rx = -PI / 2) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.set(rx, ry, 0, 'YXZ');
    m.position.set(x, y, z);
    m.receiveShadow = rx < 0; // pisos recebem sombra; o forro, não
    scene.add(m);
    return m;
  };
  // Placa vertical voltada para a direção ry (0 = +z).
  const placaV = (tex, w, h, x, y, z, ry, cor = 0xffffff, transparente = false) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: cor, transparent: transparente, side: THREE.FrontSide, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  };
  const cartaz = (titulo, linhas, fundo, corT) => {
    const c = U.tela(256, 360), g = c.getContext('2d');
    g.fillStyle = fundo;
    g.fillRect(0, 0, 256, 360);
    g.fillStyle = corT;
    g.font = `700 30px ${U.HUDF}`;
    g.textAlign = 'center';
    titulo.split('\n').forEach((l, i) => g.fillText(l, 128, 46 + i * 34));
    linhas(g);
    return U.texDe(c);
  };

  // ---------------------------------------------------------------- mobília (lote interno)
  const COR = {
    parede: 0xeceee8, faixa: 0x83b8ad, friso: 0x2f7d70, madeira: 0xa57b52, branco: 0xeef0ec, cinza: 0x8e959b,
    metal: 0xbcc3c8, escuro: 0x2a2f35, lencol: 0xd3eae2, vinil: 0x3f6f8f, cadeira: 0x2d5f8f, verm: 0xc62828,
    fachada: 0xdedfd7, verde: 0x12806f, base: 0x4d5257
  };
  const leito = (L, a, maca) => {
    const { x, z, ry } = a, h = maca ? U.ALT_MACA : U.ALT_LEITO;
    for (const [ox, oz] of [[-0.38, -0.88], [0.38, -0.88], [-0.38, 0.88], [0.38, 0.88]]) {
      peca(L, x, z, ry, 0.05, h - 0.14, 0.05, ox, (h - 0.14) / 2, oz, COR.metal);
      peca(L, x, z, ry, 0.08, 0.1, 0.1, ox, 0.05, oz, COR.escuro);
    }
    peca(L, x, z, ry, 0.9, 0.08, 2.0, 0, h - 0.12, 0, maca ? COR.metal : COR.cinza);
    peca(L, x, z, ry, 0.84, 0.1, 1.94, 0, h - 0.04, 0, maca ? COR.vinil : COR.lencol);
    peca(L, x, z, ry, 0.5, 0.08, 0.32, 0, h + 0.04, -0.75, COR.branco);
    if (!maca) {
      peca(L, x, z, ry, 0.92, 0.55, 0.06, 0, h + 0.1, -1.02, COR.cinza);
      peca(L, x, z, ry, 0.92, 0.35, 0.06, 0, h, 1.02, COR.cinza);
      peca(L, x, z, ry, 0.04, 0.16, 0.9, 0.46, h + 0.06, 0.1, COR.metal);
      peca(L, x, z, ry, 0.04, 0.16, 0.9, -0.46, h + 0.06, 0.1, COR.metal);
    }
    U.bloqObj(x, z, ry, 0.95, 2.05);
  };
  const poltrona = (L, a) => {
    const { x, z, ry } = a;
    peca(L, x, z, ry, 0.66, 0.36, 0.6, 0, 0.18, 0, COR.escuro);
    peca(L, x, z, ry, 0.6, 0.12, 0.58, 0, 0.42, 0.02, COR.vinil);
    peca(L, x, z, ry, 0.6, 0.7, 0.16, 0, 0.72, -0.34, COR.vinil);
    peca(L, x, z, ry, 0.1, 0.2, 0.56, 0.36, 0.56, 0, COR.vinil);
    peca(L, x, z, ry, 0.1, 0.2, 0.56, -0.36, 0.56, 0, COR.vinil);
    // suporte de soro ao lado
    const c = Math.cos(ry), s = Math.sin(ry), px = x + 0.55 * c - 0.2 * s, pz = z - 0.55 * s - 0.2 * c;
    L.cil(px, 0, pz, 0.015, 0.015, 1.85, 5, COR.metal);
    L.base(px, 0, pz, 0.35, 0.04, 0.35, COR.escuro);
    L.caixa(px, 1.7, pz, 0.12, 0.2, 0.05, 0xdfeef5);
    U.bloqObj(x, z, ry, 0.72, 0.75);
  };
  const cadeira = (L, x, z, ry, cor = COR.cadeira) => {
    for (const [ox, oz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) peca(L, x, z, ry, 0.035, 0.44, 0.035, ox, 0.22, oz, COR.metal);
    peca(L, x, z, ry, 0.46, 0.05, 0.44, 0, 0.45, 0, cor);
    peca(L, x, z, ry, 0.46, 0.4, 0.05, 0, 0.7, -0.22, cor);
  };
  const mesa = (L, x, z, w, d, h = 0.76, cor = COR.madeira) => {
    L.base(x, h - 0.04, z, w, 0.04, d, cor);
    L.base(x - w / 2 + 0.03, 0, z, 0.05, h - 0.04, d - 0.06, cor);
    L.base(x + w / 2 - 0.03, 0, z, 0.05, h - 0.04, d - 0.06, cor);
    U.bloqRet(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  };
  const armario = (L, x, z, w, d, h, cor = COR.branco) => {
    L.base(x, 0, z, w, h, d, cor);
    L.base(x, h * 0.5, z + (d / 2) * Math.sign(14 - z), w * 0.96, 0.02, 0.02, COR.cinza);
    U.bloqRet(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  };
  const vaso = (L, x, z) => {
    L.cil(x, 0, z, 0.22, 0.17, 0.4, 7, 0x8a4f2c);
    const g = new THREE.IcosahedronGeometry(0.42, 0);
    const m = new THREE.Matrix4().makeTranslation(x, 0.85, z);
    L.geo(g, m, 0x2f7a3a);
    U.bloqRet(x - 0.25, z - 0.25, x + 0.25, z + 0.25);
  };

  // ---------------------------------------------------------------- monitores, relógio, painel, TV
  // Cada leito monitorizado tem o seu monitor, com os sinais do paciente que está nele.
  const ecg = f => {
    f %= 1;
    if (f < 0.1) return Math.sin(f / 0.1 * PI) * 0.08;
    if (f < 0.16) return 0;
    if (f < 0.18) return -0.12;
    if (f < 0.21) return 0.9;
    if (f < 0.24) return -0.25;
    if (f < 0.36) return 0;
    if (f < 0.5) return Math.sin((f - 0.36) / 0.14 * PI) * 0.2;
    return 0;
  };
  const MONS = [];
  const novoMonitor = seat => {
    const c = U.tela(256, 128), g = c.getContext('2d');
    const m = { seat, g, tex: U.texDe(c), x: 0, fase: 0, ultY: 44, chave: null };
    g.fillStyle = '#020604';
    g.fillRect(0, 0, 256, 128);
    MONS.push(m);
    return m;
  };
  const pacNoLeito = seat => {
    const s = U.S;
    if (!s || !s.pac) return null;
    return s.pac.find(p => p.seat === seat && p.fase !== 'movendo' && p.fase !== 'saindo' && p.fase !== 'embarque') || null;
  };
  const alarme = (k, v) => (k === 'sat' ? v < 90 : k === 'fc' ? v > 130 || v < 45 : k === 'pa' ? parseInt(v, 10) < 90 : false);
  const desenhaMon = (m, dt) => {
    const g = m.g, p = pacNoLeito(m.seat);
    if (!p) {
      if (m.chave === 'vazio') return;
      m.chave = 'vazio';
      g.fillStyle = '#020604';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#1d3a28';
      g.fillRect(0, 44, 256, 2);
      g.font = `600 28px ${U.HUDF}`;
      g.fillStyle = '#2c5a3c';
      g.fillText('FC --   SpO₂ --   PA --', 8, 118, 240);
      m.tex.needsUpdate = true;
      return;
    }
    if (m.chave !== p.id) { m.chave = p.id; g.fillStyle = '#020604'; g.fillRect(0, 0, 256, 128); m.x = 0; }
    const parada = p.fase === 'pcr' || p.fase === 'obito';
    const ritmo = p.fase === 'pcr' ? ((U.CASO[p.caso] && U.CASO[p.caso].ritmo) || 'fv') : 'nada';
    const sv = parada ? null : U.vitaisDe(p);
    const fc = parada ? (ritmo === 'aesp' ? 40 : 0) : typeof sv.fc === 'number' ? sv.fc : 80;
    const passos = Math.max(1, Math.round(dt * 120));
    for (let i = 0; i < passos; i++) {
      m.fase += fc / 60 / 120;
      g.fillStyle = '#020604';
      g.fillRect(m.x, 0, 8, 80);
      let y;
      if (parada && ritmo === 'fv') y = 44 + Math.sin(m.x * 0.42 + m.fase) * 11 + Math.sin(m.x * 0.17) * 7;
      else if (parada && ritmo !== 'aesp') y = 44 + (Math.random() - 0.5) * 1.5;
      else y = 44 - ecg(m.fase) * (parada ? 20 : 34);
      g.strokeStyle = parada ? '#ff5263' : '#38ff7a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(m.x - 1, m.ultY);
      g.lineTo(m.x, y);
      g.stroke();
      m.ultY = y;
      m.x = (m.x + 1) % 256;
      if (m.x === 0) m.ultY = y;
    }
    g.fillStyle = '#020604';
    g.fillRect(0, 84, 256, 44);
    g.font = `600 30px ${U.HUDF}`;
    if (parada) {
      g.fillStyle = (Date.now() % 800) < 400 ? '#ff5263' : '#7a1a22';
      g.fillText(p.fase === 'obito' ? 'ASSISTOLIA' : 'ALARME · SEM PULSO', 8, 118, 240);
    } else {
      const pisca = (Date.now() % 700) < 350;
      g.fillStyle = alarme('fc', sv.fc) && pisca ? '#ff5263' : '#38ff7a';
      g.fillText(`FC ${sv.fc}`, 6, 118, 86);
      g.fillStyle = alarme('sat', sv.sat) && pisca ? '#ff5263' : '#5ee8ff';
      g.fillText(`SpO₂ ${sv.sat}`, 94, 118, 92);
      g.fillStyle = alarme('pa', sv.pa) && pisca ? '#ff5263' : '#ffd34d';
      g.fillText(String(sv.pa).replace('x', '/'), 190, 118, 62);
    }
    m.tex.needsUpdate = true;
  };
  U.atualizaMonitores = dt => { for (const m of MONS) desenhaMon(m, dt); };

  const relC = U.tela(128, 128), relG = relC.getContext('2d');
  U.texRelogio = U.texDe(relC);
  U.atualizaRelogio = min => {
    const t = (19 * 60 + min) % 720;
    const g = relG;
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = '#f7f7f2';
    g.beginPath(); g.arc(64, 64, 60, 0, 2 * PI); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#22272c'; g.stroke();
    g.fillStyle = '#22272c';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI;
      g.fillRect(64 + Math.sin(a) * 48 - 2, 64 - Math.cos(a) * 48 - 2, 4, 4);
    }
    const ponteiro = (a, l, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * l, 64 - Math.cos(a) * l); g.stroke(); };
    g.lineCap = 'round';
    ponteiro((t / 720) * 2 * PI, 30, 6);
    ponteiro(((t % 60) / 60) * 2 * PI, 44, 4);
    U.texRelogio.needsUpdate = true;
  };

  const pnC = U.tela(512, 192), pnG = pnC.getContext('2d');
  U.texPainel = U.texDe(pnC);
  U.painel = (nome, local) => {
    const g = pnG;
    g.fillStyle = '#0c0b0a';
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = '#30302c';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 184);
    g.textAlign = 'center';
    g.fillStyle = '#ff5a3c';
    g.font = `600 30px ${U.HUDF}`;
    g.fillText(nome ? 'CHAMANDO' : 'PAINEL DE CHAMADA', 256, 48);
    g.fillStyle = '#ffcc33';
    g.font = `700 54px ${U.HUDF}`;
    g.fillText((nome || 'AGUARDE SER CHAMADO').toUpperCase(), 256, 112, 480);
    g.fillStyle = '#ff9a3c';
    g.font = `600 34px ${U.HUDF}`;
    g.fillText((local || 'ATENDIMENTO POR GRAVIDADE').toUpperCase(), 256, 162, 480);
    U.texPainel.needsUpdate = true;
  };

  const tvC = U.tela(256, 150), tvG = tvC.getContext('2d');
  U.texTV = U.texDe(tvC);
  let tvT = 0, tvCena = 0;
  const desenhaTV = () => {
    const g = tvG, cenas = [['#2a5d9e', '#86b7e8', 'FUTEBOL · 2º TEMPO'], ['#7a3d2a', '#e0a074', 'NOVELA DAS NOVE'], ['#1f3a2a', '#6fbf87', 'JORNAL DA NOITE'], ['#3c2a5c', '#a487d8', 'PREVISÃO: CHUVA']];
    const [a, b, t] = cenas[tvCena % cenas.length];
    g.fillStyle = a; g.fillRect(0, 0, 256, 150);
    g.fillStyle = b;
    if (tvCena % 4 === 0) { g.fillRect(0, 90, 256, 60); for (let i = 0; i < 6; i++) g.fillRect(30 + i * 36, 70 + (i % 2) * 6, 8, 22); }
    else { g.beginPath(); g.arc(90, 80, 34, 0, 2 * PI); g.fill(); g.fillRect(150, 50, 60, 80); }
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 118, 256, 32);
    g.fillStyle = '#fff'; g.font = `600 20px ${U.HUDF}`; g.fillText(t, 10, 141);
    U.texTV.needsUpdate = true;
  };

  // ---------------------------------------------------------------- construção
  U.PORTAS_AUTO = [];
  U.constroiMundo = () => {
    grade();
    const LI = new Lote(1.22); // interno, iluminado por lâmpadas fluorescentes
    const LE = new Lote(0.55); // externo, noite
    const LB = new Lote(1); // emissivo (sem iluminação)
    const vidros = new Lote(1);

    // -------- pisos e teto
    const texPiso = ruidoTex(256, 256, '#d9d5ca', [['#b9b4a8', 900, 2], ['#efece4', 600, 2], ['#8f8a80', 160, 2]], [20, 12], juntas(128, 'rgba(120,115,105,.45)'));
    plano(40, 24, 22, 0.004, 14, new THREE.MeshLambertMaterial({ map: texPiso, color: 0xa9a9a9 }));
    const texTeto = ruidoTex(128, 128, '#e9e9e3', [['#d2d2cb', 300, 1]], [64, 38], juntas(64, 'rgba(150,150,140,.6)', 2));
    plano(40, 24, 22, 3.0, 14, new THREE.MeshLambertMaterial({ map: texTeto, color: 0xb8b8b8 }), 0, PI / 2);
    const texConc = ruidoTex(128, 128, '#8c8981', [['#77746d', 400, 2], ['#a09d95', 300, 2]], [50, 30], juntas(128, 'rgba(60,58,54,.5)', 3));
    const texAsf = ruidoTex(256, 256, '#303236', [['#3d4045', 1800, 2], ['#25272a', 1200, 2], ['#55575b', 150, 1]], [1, 1]);
    const texGrama = ruidoTex(128, 128, '#1d3520', [['#284a2a', 700, 2], ['#142714', 500, 2]], [120, 90]);
    plano(480, 360, 22, -0.03, 20, new THREE.MeshLambertMaterial({ map: texGrama, color: 0x909090 }));
    plano(50, 30, 24, 0.0, 14.5, new THREE.MeshLambertMaterial({ map: texConc, color: 0x8a8a8a }));
    const asf = (w, d, x, z) => {
      const t = texAsf.clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(w / 6, d / 6);
      return plano(w, d, x, 0.006, z, new THREE.MeshLambertMaterial({ map: t, color: 0x8c8c8c }));
    };
    asf(460, 4, 25, 36); // rua
    asf(44, 5, 20, 31.5); // estacionamento
    asf(6.5, 34, 45.25, 17); // pátio das ambulâncias
    const calc = (w, d, x, z) => {
      const t = texConc.clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(w / 2, d / 2);
      return plano(w, d, x, 0.012, z, new THREE.MeshLambertMaterial({ map: t, color: 0x8a8a8a }));
    };
    calc(460, 3.8, 25, 39.9);
    calc(200, 5, -103, 31.5);
    calc(200, 5, 148.5, 31.5);
    // meio-fio e faixas
    LE.base(25, 0, 38.05, 460, 0.14, 0.18, 0x9a978f, 0, false);
    for (let x = -200; x < 250; x += 4) LB.caixa(x, 0.012, 36, 2.2, 0.004, 0.12, 0x8a7a30, 0, false);
    LB.caixa(25, 0.012, 34.15, 460, 0.004, 0.1, 0x6c6c66, 0, false);
    LB.caixa(25, 0.012, 37.85, 460, 0.004, 0.1, 0x6c6c66, 0, false);
    for (let x = 0; x <= 41; x += 2.6) LB.caixa(x, 0.012, 31.4, 0.08, 0.004, 4.2, 0x77776f, 0, false);
    // faixa de pedestres em frente à entrada
    for (let i = 0; i < 7; i++) LB.caixa(16.2 + i * 0.9, 0.013, 36, 0.5, 0.004, 3.6, 0x86867e, 0, false);
    // pátio da ambulância: hachura e texto
    for (let i = 0; i < 6; i++) LB.caixa(45, 0.013, 3.2 + i * 1.1, 4.6, 0.004, 0.18, 0x8a7420, 0.5, false);
    const txtAmb = U.placa('AMBULÂNCIA', { w: 512, h: 128, fundo: 'rgba(0,0,0,0)', cor: '#d8bb39' });
    const mAmb = plano(6, 1.5, 44.9, 0.014, 15, new THREE.MeshBasicMaterial({ map: txtAmb, transparent: true, color: 0x8a8a8a, toneMapped: false }), PI);
    mAmb.rotation.set(-PI / 2, 0, PI / 2);

    // -------- paredes
    const ext = (x, z) => x === 2 || x === 41 || z === 2 || z === 25;
    const lado = (x, z) => (z === 2 ? [0, -1] : z === 25 ? [0, 1] : x === 2 ? [-1, 0] : [1, 0]);
    const parede = (x, z, y0, y1, faixa = true) => {
      const cx = x + 0.5, cz = z + 0.5;
      if (faixa && y0 < 1.1) {
        LI.base(cx, y0, cz, 1, 1.1 - y0, 1, COR.faixa);
        LI.base(cx, 1.1, cz, 1.002, 0.08, 1.002, COR.friso);
        LI.base(cx, 1.18, cz, 1, y1 - 1.18, 1, COR.parede);
      } else LI.base(cx, y0, cz, 1, y1 - y0, 1, COR.parede);
    };
    const fachada = (x, z, y0, y1) => {
      const [dx, dz] = lado(x, z), cx = x + 0.5 + dx * 0.53, cz = z + 0.5 + dz * 0.53;
      const w = dx ? 0.06 : 1.0, d = dx ? 1.0 : 0.06;
      LE.base(cx, y0, cz, w, y1 - y0, d, COR.fachada, 0, y0 < 0.5);
      if (y0 < 0.4) LE.base(cx + dx * 0.01, 0, cz + dz * 0.01, w, 0.4, d, COR.base, 0, false);
      if (y1 > 3.1) LE.base(cx + dx * 0.015, 2.75, cz + dz * 0.015, w, 0.4, d, COR.verde, 0, false);
    };
    for (let z = 2; z <= 25; z++) {
      for (let x = 2; x <= 41; x++) {
        const v = mapa.get(x, z), e = ext(x, z), topo = e ? 3.45 : 3.0;
        if (v === C.PAREDE) {
          parede(x, z, 0, 3.0);
          if (e) { LE.base(x + 0.5, 3.0, z + 0.5, 1, 0.45, 1, COR.fachada); fachada(x, z, 0, topo); }
        } else if (v === C.VIDRO) {
          parede(x, z, 0, 0.9);
          LI.base(x + 0.5, 2.3, z + 0.5, 1, 0.7, 1, COR.parede);
          if (e) { LE.base(x + 0.5, 3.0, z + 0.5, 1, 0.45, 1, COR.fachada); fachada(x, z, 0, 0.9); fachada(x, z, 2.3, topo); }
          const hor = z === 2 || z === 25;
          vidros.caixa(x + 0.5, 1.6, z + 0.5, hor ? 1 : 0.04, 1.4, hor ? 0.04 : 1, 0xa9cbe0, 0, false);
          LE.caixa(x + (hor ? 0.02 : 0.5), 1.6, z + (hor ? 0.5 : 0.02), 0.05, 1.4, 0.05, COR.escuro, 0, false);
        } else if (v === C.PORTA) {
          LI.base(x + 0.5, 2.2, z + 0.5, 1, 0.8, 1, COR.parede);
          const hor = z === 11 || z === 14;
          const jamba = (o) => LI.base(x + 0.5 + (hor ? o : 0), 0, z + 0.5 + (hor ? 0 : o), hor ? 0.06 : 1.04, 2.2, hor ? 1.04 : 0.06, COR.cinza);
          if (mapa.get(x - 1, z) !== C.PORTA && hor) jamba(-0.47);
          if (mapa.get(x + 1, z) !== C.PORTA && hor) jamba(0.47);
          if (!hor && mapa.get(x, z - 1) !== C.PORTA) jamba(-0.47);
          if (!hor && mapa.get(x, z + 1) !== C.PORTA) jamba(0.47);
        } else if (v === C.AUTO) {
          LI.base(x + 0.5, 2.45, z + 0.5, 1, 0.55, 1, COR.cinza);
          LE.base(x + 0.5, 3.0, z + 0.5, 1, 0.45, 1, COR.fachada);
          fachada(x, z, 2.45, topo);
        }
      }
    }
    // laje / telhado e equipamentos
    LE.base(22, 3.3, 14, 38.9, 0.1, 22.9, 0x5d6266, 0, false);
    LE.cil(8, 3.4, 6, 0.08, 0.08, 0.6, 6, COR.escuro);
    LE.cil(8, 4.0, 6, 1.1, 1.25, 1.3, 10, 0x2f6a9c);
    LE.cil(8, 5.3, 6, 0.9, 1.1, 0.25, 10, 0x2f6a9c);
    for (const [x, z] of [[20, 5], [23, 5], [33, 19], [36, 19]]) {
      LE.base(x, 3.4, z, 1.0, 0.75, 0.55, 0xa9adb0);
      LE.cil(x, 3.6, z + 0.29, 0.25, 0.25, 0.02, 10, COR.escuro);
    }

    // -------- portas automáticas (vidro deslizante)
    const matVidroPorta = new THREE.MeshLambertMaterial({ color: 0x9cc4d8, transparent: true, opacity: 0.42, depthWrite: false });
    const matCaixilho = U.matCor(0x50565c);
    const painelPorta = (w, eixo) => {
      const g = new THREE.Group();
      const v = new THREE.Mesh(new THREE.BoxGeometry(eixo === 'x' ? w : 0.04, 2.38, eixo === 'x' ? 0.04 : w), matVidroPorta);
      v.position.y = 1.2;
      g.add(v);
      const fr = (a, b, c, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), matCaixilho); m.position.y = y; g.add(m); };
      fr(eixo === 'x' ? w : 0.06, 0.08, eixo === 'x' ? 0.06 : w, 0.04);
      fr(eixo === 'x' ? w : 0.06, 0.06, eixo === 'x' ? 0.06 : w, 2.38);
      scene.add(g);
      return g;
    };
    const portaAuto = (cx, cz, eixo, larg) => {
      const meia = larg / 2;
      const a = painelPorta(meia, eixo), b = painelPorta(meia, eixo);
      const p = { cx, cz, eixo, larg, abre: 0, a, b };
      U.PORTAS_AUTO.push(p);
      return p;
    };
    portaAuto(19, 25.5, 'x', 4);
    portaAuto(41.5, 7, 'z', 2);

    // -------- mobília interna
    // Consultório 1
    mesa(LI, 6.5, 5.5, 1.6, 0.8);
    LI.base(6.95, 0.76, 5.7, 0.5, 0.34, 0.05, COR.escuro);
    LB.caixa(6.95, 0.93, 5.67, 0.44, 0.26, 0.01, 0x5d8fd0);
    LI.base(6.3, 0.76, 5.45, 0.45, 0.03, 0.16, COR.escuro);
    cadeira(LI, 6.5, 4.55, 0, COR.escuro);
    cadeira(LI, 6.5, 6.6, PI);
    leito(LI, { x: 3.6, z: 8.6, ry: 0 }, true);
    armario(LI, 8.9, 3.35, 1.4, 0.6, 1.9);
    armario(LI, 4.1, 3.3, 1.0, 0.55, 0.9);
    LI.base(4.1, 0.9, 3.3, 0.5, 0.06, 0.35, 0x9aa6ad);
    // Procedimentos
    leito(LI, { x: 14.5, z: 6.6, ry: 0 }, true);
    mesa(LI, 16.4, 7.4, 0.7, 0.5, 0.9, COR.metal);
    armario(LI, 17.3, 3.35, 1.2, 0.55, 1.9);
    armario(LI, 12.0, 3.3, 1.4, 0.55, 0.9);
    LI.cil(14.5, 2.5, 6.4, 0.03, 0.03, 0.5, 5, COR.metal);
    LI.cil(14.5, 2.4, 6.4, 0.38, 0.3, 0.14, 10, COR.branco);
    LB.cil(14.5, 2.38, 6.4, 0.26, 0.26, 0.02, 10, 0xfffbe6);
    // Medicação
    Object.values(U.ASSENTOS).filter(a => a.area === 'med').forEach(a => poltrona(LI, a));
    LI.base(19.35, 0, 6.7, 0.65, 0.92, 2.2, COR.branco);
    LI.base(19.35, 0.92, 6.7, 0.7, 0.04, 2.24, 0x9aa6ad);
    U.bloqRet(19.0, 5.6, 19.7, 7.8);
    LI.base(19.5, 0.96, 6.3, 0.3, 0.2, 0.4, 0x6fa3c8);
    // Sala vermelha
    leito(LI, U.ASSENTOS.sv1);
    leito(LI, U.ASSENTOS.sv2);
    LI.base(35, 0, 3.5, 0.65, 0.95, 0.5, COR.verm);
    for (let i = 0; i < 4; i++) LI.base(35, 0.15 + i * 0.2, 3.76, 0.6, 0.01, 0.01, 0x7a1616);
    LI.base(35, 0.95, 3.5, 0.4, 0.25, 0.32, COR.escuro);
    U.bloqRet(34.65, 3.2, 35.35, 3.8);
    LI.base(39.9, 0, 3.6, 0.55, 1.3, 0.5, 0xd7dbe0);
    U.bloqRet(39.6, 3.3, 40.2, 3.9);
    LI.base(35, 1.35, 3.03, 9.6, 0.12, 0.05, 0x9aa6ad);
    armario(LI, 31.2, 10.35, 1.8, 0.6, 1.9);
    armario(LI, 38.6, 10.35, 1.6, 0.6, 1.9);
    // Observação
    ['o1', 'o2', 'o3', 'o4', 'o5', 'o6'].forEach(k => leito(LI, U.ASSENTOS[k]));
    const matCortina = new Lote(1.25);
    [32, 35, 38].forEach(x => {
      matCortina.caixa(x, 1.55, 23.6, 0.04, 2.3, 2.6, 0x9cc7d6, 0, false);
      LI.caixa(x, 2.85, 23.6, 0.04, 0.04, 2.8, COR.metal, 0, false);
      U.bloqRet(x - 0.05, 22.3, x + 0.05, 25);
    });
    matCortina.caixa(35, 1.55, 16.3, 0.04, 2.3, 2.6, 0x9cc7d6, 0, false);
    U.bloqRet(34.95, 15, 35.05, 17.6);
    scene.add(U.comSombra(matCortina.malha()));
    mesa(LI, 34.5, 19.8, 2.6, 0.7, 0.95, COR.branco);
    LI.base(34.0, 0.95, 19.9, 0.45, 0.3, 0.05, COR.escuro);
    cadeira(LI, 34.5, 19.0, 0, COR.escuro);
    // Triagem
    mesa(LI, 5.5, 19.55, 1.4, 0.7);
    LI.base(5.9, 0.76, 19.6, 0.3, 0.18, 0.22, 0xd8dde2);
    LB.caixa(5.9, 0.88, 19.72, 0.22, 0.1, 0.005, 0x38ff7a);
    cadeira(LI, 5.5, 18.65, 0, COR.escuro);
    cadeira(LI, 5.5, 20.5, PI);
    LI.base(3.55, 0, 23.9, 0.5, 0.08, 0.5, 0x9aa6ad);
    LI.base(3.55, 0, 24.35, 0.08, 1.4, 0.08, 0x9aa6ad);
    U.bloqRet(3.25, 23.6, 3.85, 24.6);
    armario(LI, 8.2, 24.4, 1.2, 0.55, 1.9);
    // Recepção e espera
    LI.base(12.5, 0, 21.5, 0.6, 1.05, 3.8, 0xc9b59a);
    LI.base(12.55, 1.05, 21.5, 0.75, 0.05, 3.9, 0x7a6450);
    U.bloqRet(12.2, 19.6, 12.85, 23.4);
    LI.base(12.1, 1.1, 20.8, 0.05, 0.34, 0.5, COR.escuro);
    LB.caixa(12.13, 1.27, 20.8, 0.005, 0.28, 0.44, 0x5d8fd0);
    cadeira(LI, 11.4, 21.5, PI / 2, COR.escuro);
    COLS.forEach(cx => {
      for (const z0 of [16.0, 18.13]) {
        LI.base(cx + 0.5, 0.36, z0 + 0.56, 0.06, 0.06, 1.8, COR.metal);
        for (const dz of [0.1, 1.0]) LI.base(cx + 0.5, 0, z0 + dz, 0.05, 0.36, 0.05, COR.metal);
        for (let k = 0; k < 3; k++) cadeira(LI, cx + 0.5, z0 + k * 0.56, PI / 2);
      }
      U.bloqRet(cx + 0.18, 15.7, cx + 0.62, 19.45);
    });
    LI.base(27.6, 0, 15.6, 0.45, 1.05, 0.4, COR.branco);
    U.bloqRet(27.35, 15.35, 27.95, 15.85);
    vaso(LI, 27.4, 24.4);
    vaso(LI, 10.6, 24.4);
    // lixeiras e álcool em gel
    [[9.6, 12.2], [28.6, 13.7], [40.5, 12.2], [17.5, 24.5]].forEach(([x, z]) => LI.cil(x, 0, z, 0.18, 0.16, 0.55, 7, 0xd9dcd5));
    [[8, 12.02], [20, 12.02], [32, 12.02]].forEach(([x, z]) => { LI.base(x, 1.25, z, 0.14, 0.24, 0.1, 0xe8eef2); LI.base(x, 1.2, z + 0.02, 0.1, 0.06, 0.1, 0x4ba3d8); });
    LI.cil(3.3, 0, 13.6, 0.1, 0.1, 0.6, 8, COR.verm);
    // linhas-guia no piso do corredor
    const guia = (z, x1, cor, porta) => {
      LI.caixa((13 + x1) / 2, 0.009, z, x1 - 13, 0.004, 0.09, cor, 0, false);
      LI.caixa(x1, 0.009, (z + porta) / 2, 0.09, 0.004, Math.abs(porta - z), cor, 0, false);
    };
    guia(12.55, 23.95, 0x2e9e44, 11.6);
    guia(12.85, 34.45, 0xf2c200, 14.4);
    guia(13.15, 35.05, 0xe02424, 11.6);

    // -------- luzes do teto (painéis + coronas)
    const luzes = [];
    for (let x = 4.5; x < 41; x += 3) {
      for (let z = 4.5; z < 25; z += 3) {
        const v = mapa.get(Math.floor(x), Math.floor(z));
        if (v !== C.PISO) continue;
        LB.caixa(x, 2.985, z, 1.2, 0.02, 0.32, 0xf4f8ff, 0, false);
        const c = U.corona(0x47505c, 1.3);
        c.position.set(x, 2.86, z);
        scene.add(c);
        luzes.push(c);
      }
    }
    for (let x = 4.5; x < 41; x += 3) {
      LB.caixa(x, 2.985, 13, 1.2, 0.02, 0.32, 0xf4f8ff, 0, false);
      const c = U.corona(0x47505c, 1.3);
      c.position.set(x, 2.86, 13);
      scene.add(c);
      luzes.push(c);
    }
    U.luzPisca = luzes.find(c => Math.abs(c.position.x - 37.5) < 0.1 && Math.abs(c.position.z - 13) < 0.1);

    // -------- placas e cartazes internos
    const sinal = (t, fundo, x, z, ry, w = 1.7) => placaV(U.placa(t, { w: 512, h: 112, fundo }), w, 0.37, x, 2.55, z, ry, 0xe6e6e6);
    sinal('CONSULTÓRIO 1', '#0d6b5f', 6.5, 12.015, 0);
    sinal('PROCEDIMENTOS', '#0d6b5f', 14.5, 12.015, 0);
    sinal('MEDICAÇÃO', '#2e9e44', 24, 12.015, 0);
    sinal('SALA VERMELHA', '#c62828', 35, 12.015, 0, 1.9);
    sinal('TRIAGEM', '#0d6b5f', 5.5, 13.985, PI);
    sinal('OBSERVAÇÃO', '#b88a00', 35, 13.985, PI);
    sinal('CLASSIFICAÇÃO DE RISCO', '#0d6b5f', 10.015, 16.5, PI / 2, 2.2);
    const pend = placaV(U.placa('SALA DE ESPERA', { w: 512, h: 112, fundo: '#0d6b5f' }), 2.2, 0.48, 19, 2.62, 14.5, 0, 0xe6e6e6);
    const pend2 = pend.clone();
    pend2.rotation.y = PI;
    scene.add(pend2);
    const saida = (x, y, z, ry) => {
      placaV(U.placa('SAÍDA', { w: 256, h: 96, fundo: '#14853b' }), 0.7, 0.26, x, y, z, ry);
      const c = U.corona(0x1d6e35, 1.1);
      c.position.set(x, y, z);
      scene.add(c);
    };
    saida(19, 2.7, 24.96, PI);
    saida(40.96, 2.65, 7, -PI / 2);
    const texManch = cartaz('CLASSIFICAÇÃO\nDE RISCO', g => {
      const rows = [['#e02424', 'EMERGÊNCIA', 'imediato'], ['#f47b20', 'MUITO URGENTE', '10 min'], ['#f2c200', 'URGENTE', '60 min'], ['#2e9e44', 'POUCO URGENTE', '120 min'], ['#1f6fd1', 'NÃO URGENTE', '240 min']];
      rows.forEach(([c, a, b], i) => {
        g.fillStyle = c; g.fillRect(20, 100 + i * 50, 216, 42);
        g.fillStyle = i === 2 ? '#111' : '#fff'; g.font = `600 19px ${U.HUDF}`; g.textAlign = 'left';
        g.fillText(a, 30, 127 + i * 50); g.textAlign = 'right'; g.fillText(b, 226, 127 + i * 50);
      });
    }, '#f4f4ee', '#0d3b35');
    placaV(texManch, 0.75, 1.05, 3.015, 1.75, 19.6, PI / 2, 0xdddddd);
    placaV(texManch, 0.75, 1.05, 10.015, 1.75, 23.2, PI / 2, 0xdddddd);
    const texAviso = U.placa('ATENDIMENTO POR\nCLASSIFICAÇÃO DE RISCO,\nNÃO POR ORDEM DE CHEGADA', { w: 512, h: 220, fundo: '#fbf6e4', cor: '#7a1c1c', borda: '#c62828' });
    placaV(texAviso, 1.8, 0.78, 22.5, 1.75, 24.985, PI, 0xdddddd);
    const texDengue = cartaz('DENGUE:\n10 MINUTOS\nCONTRA O MOSQUITO', g => {
      g.fillStyle = '#183a6b'; g.font = `500 21px ${U.HUDF}`; g.textAlign = 'center';
      ['Tampe caixas d’água', 'Vire garrafas', 'Limpe calhas', 'Areia nos pratos', 'de vasos de plantas'].forEach((t, i) => g.fillText(t, 128, 170 + i * 32));
    }, '#ffe86b', '#183a6b');
    placaV(texDengue, 0.7, 0.98, 15.6, 1.75, 24.985, PI, 0xdddddd);
    const texMaos = cartaz('HIGIENIZE\nAS MÃOS', g => {
      g.fillStyle = '#fff'; g.font = `500 21px ${U.HUDF}`; g.textAlign = 'left';
      ['1. Palma com palma', '2. Dorso das mãos', '3. Entre os dedos', '4. Polegares', '5. Pontas dos dedos'].forEach((t, i) => g.fillText(t, 26, 150 + i * 36));
    }, '#1b6fa8', '#ffffff');
    placaV(texMaos, 0.6, 0.84, 12.0, 1.7, 12.015, 0, 0xdddddd);
    placaV(texMaos, 0.6, 0.84, 30.0, 1.7, 13.985, PI, 0xdddddd);
    // relógio, painel de chamada, TV, monitores de parede
    U.atualizaRelogio(0);
    placaV(U.texRelogio, 0.5, 0.5, 11.5, 2.4, 15.015, 0, 0xffffff, true);
    U.painel('', '');
    LI.base(27.9, 2.0, 22.3, 0.12, 0.78, 1.9, COR.escuro);
    placaV(U.texPainel, 1.8, 0.66, 27.83, 2.39, 22.3, -PI / 2);
    desenhaTV();
    LI.base(27.92, 1.75, 18.6, 0.1, 0.8, 1.35, COR.escuro);
    placaV(U.texTV, 1.25, 0.72, 27.86, 2.15, 18.6, -PI / 2);
    for (const [x, z, ry, seat] of [[32.5, 3.04, 0, 'sv1'], [37.5, 3.04, 0, 'sv2'], [30.5, 24.96, PI, 'o1'], [33.5, 24.96, PI, 'o2'], [36.5, 24.96, PI, 'o3'], [39.5, 24.96, PI, 'o4'], [31.5, 15.04, 0, 'o5'], [38.5, 15.04, 0, 'o6']]) {
      LI.caixa(x + (ry ? -0.6 : 0.6), 1.85, z + (ry ? 0.04 : -0.02), 0.62, 0.42, 0.06, COR.escuro);
      placaV(novoMonitor(seat).tex, 0.54, 0.34, x + (ry ? -0.6 : 0.6), 1.85, z + (ry ? -0.01 : 0.02), ry);
    }
    U.atualizaMonitores(0.5);

    // -------- exterior
    // marquise da entrada
    LE.base(19, 2.85, 27.6, 8.4, 0.6, 3.4, 0xe4e4dc);
    LE.base(19, 2.85, 29.31, 8.4, 0.6, 0.02, COR.verde, 0, false);
    for (const x of [15.3, 22.7]) { LE.cil(x, 0, 29.0, 0.16, 0.16, 2.85, 8, 0xd8d8d0); U.bloqRet(x - 0.2, 28.8, x + 0.2, 29.2); }
    placaV(U.placa('UPA 24h  ·  PRONTO ATENDIMENTO', { w: 1024, h: 96, fundo: '#0d6b5f' }), 7.2, 0.5, 19, 3.15, 29.33, 0);
    LB.caixa(19, 2.84, 27.4, 5.0, 0.02, 0.3, 0xf4f8ff, 0, false);
    const cm = U.corona(0x8a8f96, 3.2);
    cm.position.set(19, 2.7, 27.4);
    scene.add(cm);
    const luzMarquise = new THREE.PointLight(0xfff1d8, 1.1, 11, 1);
    luzMarquise.position.set(19, 2.6, 27.6);
    scene.add(luzMarquise);
    // letreiro na platibanda
    LE.base(19, 3.45, 25.98, 15.4, 1.1, 0.25, 0xe9e9e2);
    placaV(U.placa('UPA 24h  ·  VILA ESPERANÇA', { w: 1024, h: 96, fundo: '#0d6b5f' }), 14.6, 0.85, 19, 4.0, 26.12, 0);
    const cl = U.corona(0x2a6e63, 9);
    cl.position.set(19, 4.0, 26.6);
    scene.add(cl);
    placaV(U.placa('ENTRADA DE AMBULÂNCIAS', { w: 768, h: 96, fundo: '#c62828' }), 3.2, 0.4, 42.04, 2.75, 7, PI / 2);
    // vigia e canteiro
    for (const [x0, x1] of [[3, 14], [24, 41]]) {
      LE.base((x0 + x1) / 2, 0, 27.4, x1 - x0, 0.3, 1.6, 0x6f6c66);
      LE.base((x0 + x1) / 2, 0.3, 27.4, x1 - x0 - 0.2, 0.02, 1.4, 0x22401f, 0, false);
      U.bloqRet(x0, 26.6, x1, 28.2);
    }
    // copa em quatro tufos facetados, em verdes diferentes
    const TUFOS = [[0, 3.0, 0, 1.25, 0x24572a], [0.6, 3.5, -0.35, 0.9, 0x2d6a33], [-0.55, 3.45, 0.4, 0.85, 0x2f7838], [0.05, 4.05, 0.15, 0.8, 0x357f3e]];
    const arvore = (x, z, s = 1) => {
      LE.cil(x, 0, z, 0.1 * s, 0.16 * s, 2.5 * s, 7, 0x4a3524);
      const gira = Math.random() * PI * 2, c = Math.cos(gira), sn = Math.sin(gira);
      for (const [ox, oy, oz, r, cor] of TUFOS) {
        const g = new THREE.IcosahedronGeometry(r * s, 1);
        const m = new THREE.Matrix4().makeScale(1, 0.86, 1).setPosition(x + (ox * c - oz * sn) * s, oy * s, z + (ox * sn + oz * c) * s);
        LE.geo(g, m, cor);
        g.dispose();
      }
      U.bloqRet(x - 0.2, z - 0.2, x + 0.2, z + 0.2, z < 42);
    };
    [[5, 27.4], [10, 27.4], [27, 27.4], [33, 27.4], [39, 27.4]].forEach(([x, z]) => arvore(x, z, 0.9));
    for (let x = -60; x < 110; x += 11) if (x < 26 || x > 34) arvore(x + 2.5, 41.2, 1.1);
    // postes de iluminação
    const luzesRua = [];
    const poste = (x, z, dir) => {
      LE.cil(x, 0, z, 0.08, 0.12, 7, 6, 0x5f6468);
      const [dx, dz] = dir;
      LE.caixa(x + dx * 0.9, 6.95, z + dz * 0.9, Math.abs(dx) * 1.8 + 0.08, 0.08, Math.abs(dz) * 1.8 + 0.08, 0x5f6468);
      LE.caixa(x + dx * 1.7, 6.85, z + dz * 1.7, 0.5, 0.14, 0.5, 0x3b3f43);
      LB.caixa(x + dx * 1.7, 6.77, z + dz * 1.7, 0.4, 0.02, 0.4, 0xffd9a0, 0, false);
      const c = U.corona(0xffa040, 4.2);
      c.position.set(x + dx * 1.7, 6.6, z + dz * 1.7);
      scene.add(c);
      const l = new THREE.PointLight(0xffb060, 1.5, 20, 1);
      l.position.set(x + dx * 1.7, 6.5, z + dz * 1.7);
      scene.add(l);
      luzesRua.push(l);
      if (z < 42) U.bloqRet(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
    };
    poste(8, 33.7, [0, 1]);
    poste(20, 33.7, [0, 1]);
    poste(32, 33.7, [0, 1]);
    poste(47.6, 18, [-1, 0]);
    // postes sem luz dinâmica mais distantes (só corona)
    for (const x of [-28, -12, 56, 72, 90]) {
      LE.cil(x, 0, 33.7, 0.08, 0.12, 7, 6, 0x5f6468);
      LE.caixa(x, 6.85, 35.4, 0.5, 0.14, 0.5, 0x3b3f43);
      const c = U.corona(0xffa040, 4.2);
      c.position.set(x, 6.6, 35.4);
      scene.add(c);
    }
    // muro de divisa
    LE.base(24, 0, -0.15, 48.6, 2.2, 0.3, 0x8d8a83);
    LE.base(-0.15, 0, 14.4, 0.3, 2.2, 29.1, 0x8d8a83);
    LE.base(48.35, 0, 14.4, 0.3, 2.2, 29.1, 0x8d8a83);
    LE.base(-0.15, 0, 31.5, 0.3, 0.6, 5, 0x8d8a83);
    // ponto de ônibus e orelhão
    LE.base(30, 2.4, 40.4, 4, 0.08, 1.6, 0x4f5559);
    for (const x of [28.2, 31.8]) LE.base(x, 0, 40.9, 0.08, 2.4, 0.08, 0x4f5559);
    LE.base(30, 0.42, 40.9, 3, 0.06, 0.4, 0x7a5c3c);
    LB.caixa(30, 1.3, 41.05, 1.4, 1.8, 0.05, 0xd9e3f0, 0, false);
    U.bloqRet(28, 40.6, 32, 41.2);
    LE.cil(6, 0, 40.6, 0.05, 0.05, 1.7, 5, 0x5f6468);
    const orelhao = new THREE.SphereGeometry(0.42, 8, 6, 0, 2 * PI, 0, PI / 2);
    LE.geo(orelhao, new THREE.Matrix4().makeRotationX(-0.25).setPosition(6, 1.55, 40.5), 0xe08a1c, false);
    U.bloqRet(5.7, 40.3, 6.3, 40.9);
    // carros estacionados
    const vagas = U.embaralha([0.7, 3.3, 5.9, 8.5, 11.1, 25.4, 28, 30.6, 33.2, 35.8, 38.4]).slice(0, 7);
    vagas.forEach(x => U.carroLote && U.carroLote(LE, x + 1.3, 31.6, U.rnd(-0.04, 0.04) + (Math.random() < 0.5 ? 0 : PI), U.pick(U.CORES_CARRO)));

    // -------- comércio do outro lado da rua
    const lojas = [
      ['PADARIA PÃO DOURADO', '#8a4b16', false, 0xc89b5d], ['DROGARIA VIDA 24h', '#1b7a3c', true, 0xd9d9d0], ['BAR DO TONHO', '#a32121', true, 0xb4553a],
      ['AÇAÍ DA PRAÇA', '#5b2a7a', false, 0x7c5a96], ['OFICINA DO BETO', '#2f4a6a', false, 0x6c7f93], ['MERCADINHO BOM PREÇO', '#c25a10', false, 0xd2b48a],
      ['CHAVEIRO E CÓPIAS', '#1f5c8a', false, 0x9fb4c8], ['BORRACHARIA', '#2b2b2b', false, 0x7a756d]
    ];
    const texPorta = ruidoTex(64, 64, '#7d8186', [], [3, 1], (g) => { g.fillStyle = '#5d6166'; for (let y = 0; y < 64; y += 6) g.fillRect(0, y, 64, 2); });
    const matPorta = new THREE.MeshLambertMaterial({ map: texPorta, color: 0x777777 });
    let x = -26;
    let li = 0;
    while (x < 78) {
      const [nome, fundo, aberta, corFach] = lojas[li % lojas.length];
      const w = U.rint(7, 10), h = U.rint(4, 7);
      LE.base(x + w / 2, 0, 46.5, w - 0.1, h, 9, corFach);
      LE.base(x + w / 2, h, 46.5, w - 0.1, 0.25, 9.1, 0x55524c);
      placaV(U.placa(nome, { w: 768, h: 128, fundo }), w * 0.8, 0.8, x + w / 2, 3.15, 41.98, 0);
      const cs = U.corona(new THREE.Color(fundo).getHex(), w * 0.7);
      cs.position.set(x + w / 2, 3.15, 41.6);
      cs.scale.y = 1.6;
      scene.add(cs);
      if (aberta) {
        LB.caixa(x + w / 2, 1.3, 41.99, w * 0.6, 2.4, 0.02, 0xffe7b0, 0, false);
        const cc = U.corona(0x7a6a40, w * 0.9);
        cc.position.set(x + w / 2, 1.3, 41.5);
        scene.add(cc);
      } else {
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.7, 2.5), matPorta);
        pm.position.set(x + w / 2, 1.25, 41.99);
        scene.add(pm);
      }
      if (h > 5) for (let k = 0; k < 3; k++) if (Math.random() < 0.5) LB.caixa(x + 1.2 + k * (w - 2.4) / 2, h - 1.3, 41.99, 1.0, 0.9, 0.02, 0xc9a85a, 0, false);
      x += w;
      li++;
    }
    // casas e prédios ao fundo
    const texJan = ruidoTex(64, 128, '#191c22', [], [1, 1], g => {
      for (let yy = 6; yy < 128; yy += 16) for (let xx = 6; xx < 64; xx += 14) {
        g.fillStyle = Math.random() < 0.35 ? '#e7c873' : '#262a31';
        g.fillRect(xx, yy, 8, 9);
      }
    });
    for (let i = 0; i < 46; i++) {
      const ang = Math.random() * 2 * PI, r = U.rnd(75, 170);
      const bx = 22 + Math.cos(ang) * r, bz = 18 + Math.sin(ang) * r;
      if (bz > 30 && bz < 60) continue;
      const w = U.rnd(8, 18), h = U.rnd(6, 34), d = U.rnd(8, 16);
      const t = texJan.clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(Math.round(w / 4), Math.round(h / 8));
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ map: t, color: 0xa0a0a0, toneMapped: false }));
      m.position.set(bx, h / 2, bz);
      m.rotation.y = U.rnd(-0.3, 0.3);
      scene.add(m);
    }
    for (let i = 0; i < 16; i++) {
      const bx = U.rnd(-30, 75), bz = U.rnd(-30, -6);
      LE.base(bx, 0, bz, U.rnd(6, 10), U.rnd(3, 6), U.rnd(6, 9), U.pick([0xb7a58c, 0x9fb0a1, 0xc4b59a, 0x8f9aa8]));
    }

    // -------- céu
    const ceu = new THREE.SphereGeometry(420, 24, 12);
    const cores = [];
    const pos = ceu.attributes.position;
    const cTop = new THREE.Color(0x060a15), cHor = new THREE.Color(0x2a3352), cx = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 420;
      cx.copy(cHor).lerp(cTop, Math.min(1, Math.max(0, y * 2.2)));
      cores.push(cx.r, cx.g, cx.b);
    }
    ceu.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    const mCeu = new THREE.Mesh(ceu, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    mCeu.position.set(22, 0, 20);
    mCeu.renderOrder = -10;
    scene.add(mCeu);
    U.ceu = mCeu;
    const est = [];
    for (let i = 0; i < 500; i++) {
      const a = Math.random() * 2 * PI, e = Math.asin(U.rnd(0.12, 1));
      est.push(Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380);
    }
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(est, 3));
    const pts = new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.6, sizeAttenuation: false, fog: false, toneMapped: false }));
    mCeu.add(pts);
    const lua = U.corona(0xdfe6ff, 40);
    lua.material = lua.material.clone();
    lua.material.fog = false;
    lua.position.set(-140, 170, -250);
    mCeu.add(lua);
    const lua2 = U.corona(0xffffff, 14);
    lua2.material = lua.material;
    lua2.position.copy(lua.position);
    mCeu.add(lua2);

    // -------- finaliza lotes
    // paredes e móveis projetam e recebem sombra; o externo (com a laje) só recebe
    scene.add(U.comSombra(LI.malha()));
    scene.add(U.comSombra(LE.malha(), false, true));
    scene.add(LB.malha(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
    const mv = vidros.malha(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.26, depthWrite: false, toneMapped: false }));
    mv.renderOrder = 2;
    scene.add(mv);

    // luz vermelha/branca da ambulância (sempre existe; intensidade varia)
    U.luzAmb = new THREE.PointLight(0xff2020, 0, 16, 1);
    scene.add(U.luzAmb);

    radar();
  };

  // ---------------------------------------------------------------- animação do cenário
  let tPisca = 0;
  U.atualizaMundo = (dt, tReal, gente) => {
    for (const p of U.PORTAS_AUTO) {
      let perto = false;
      for (const g of gente) if (Math.abs(g.x - p.cx) < (p.eixo === 'x' ? 3.2 : 2.4) && Math.abs(g.z - p.cz) < (p.eixo === 'x' ? 2.4 : 3.2)) { perto = true; break; }
      p.abre = U.clamp(p.abre + (perto ? 2.4 : -1.6) * dt, 0, 1);
      const q = p.larg / 4, desl = q + p.abre * (p.larg / 2 - 0.1);
      if (p.eixo === 'x') {
        p.a.position.set(p.cx - desl, 0, p.cz);
        p.b.position.set(p.cx + desl, 0, p.cz);
      } else {
        p.a.position.set(p.cx, 0, p.cz - desl);
        p.b.position.set(p.cx, 0, p.cz + desl);
      }
    }
    tPisca -= dt;
    if (U.luzPisca && tPisca < 0) {
      U.luzPisca.visible = !U.luzPisca.visible || Math.random() < 0.6;
      tPisca = U.luzPisca.visible ? U.rnd(0.3, 4) : U.rnd(0.04, 0.12);
    }
    tvT += dt;
    if (tvT > 6) { tvT = 0; tvCena++; desenhaTV(); }
  };

  // ---------------------------------------------------------------- mapa do radar
  const radar = () => {
    const k = 6, x0 = -14, z0 = -12, w = 76, h = 68;
    const c = U.tela(w * k, h * k), g = c.getContext('2d');
    const R = (x, z, ww, hh, cor) => { g.fillStyle = cor; g.fillRect((x - x0) * k, (z - z0) * k, ww * k, hh * k); };
    R(x0, z0, w, h, '#1f3326');
    R(0, 0, 48.5, 29, '#5d6463');
    R(-14, 34, w, 4, '#2c3034');
    R(-2, 29, 44, 5, '#2c3034');
    R(42, 0, 6.5, 34, '#2c3034');
    R(-14, 38, w, 3.8, '#6d7372');
    R(-14, 41.8, w, 20, '#3b3532');
    R(-14, 29, 12, 5, '#6d7372');
    R(48.5, 29, 20, 5, '#6d7372');
    for (let z = 2; z <= 25; z++) {
      for (let x = 2; x <= 41; x++) {
        const v = mapa.get(x, z);
        R(x, z, 1, 1, v === C.PAREDE ? '#1a1d21' : v === C.VIDRO ? '#7fb0c8' : '#d1cbbd');
      }
    }
    g.fillStyle = 'rgba(40,46,52,.85)';
    g.font = `600 ${k * 1.5}px ${U.HUDF}`;
    g.textAlign = 'center';
    for (const s of U.SALAS) g.fillText(s.n, ((s.x0 + s.x1) / 2 - x0) * k, ((s.z0 + s.z1) / 2 - z0) * k + 4);
    g.fillStyle = '#e02424';
    g.fillRect((41.5 - x0) * k - 3, (7 - z0) * k - 6, 6, 12);
    g.fillStyle = '#4fd18b';
    g.fillRect((19 - x0) * k - 12, (25.5 - z0) * k - 3, 24, 6);
    U.radarBase = { c, k, x0, z0 };
  };
})();
