/* Plantão na UPA — base: utilidades, som, renderizador, texturas, geometria
   estática agrupada, mapa em grade, colisão e busca de caminho. */
(() => {
  'use strict';
  const U = (window.UPA = window.UPA || {});
  const carregando = document.getElementById('carregando');
  if (!window.THREE || !window.UPA_DADOS) {
    carregando.innerHTML = 'Não foi possível carregar o motor 3D.<small>Recarregue a página.</small>';
    U.falhou = true;
    return;
  }
  const D = (U.D = window.UPA_DADOS);
  // cores em sRGB convertidas para linear: iluminação e tone mapping corretos
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;

  // ---------------------------------------------------------------- utilidades
  U.$ = s => document.querySelector(s);
  U.rnd = (a, b) => a + Math.random() * (b - a);
  U.rint = (a, b) => Math.floor(U.rnd(a, b + 1));
  U.pick = a => a[Math.floor(Math.random() * a.length)];
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.embaralha = a => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };
  U.hora = m => {
    const t = (Math.floor(19 * 60 + m) % 1440 + 1440) % 1440;
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  };
  U.angDif = (a, b) => {
    let d = b - a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  };
  U.guarda = {
    ler(k, def) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? def : JSON.parse(v);
      } catch (e) {
        return def;
      }
    },
    gravar(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) { /* armazenamento indisponível: só não guarda */ }
    }
  };
  U.CASO = Object.fromEntries(D.CASOS.map(c => [c.id, c]));
  U.MED = Object.fromEntries(D.MEDS.map(m => [m.id, m]));
  U.EXA = Object.fromEntries(D.EXAMES.map(e => [e.id, e]));
  U.primeiro = p => p.nome.split(' ')[0];

  // ---------------------------------------------------------------- som
  const Som = (U.Som = {
    ctx: null, mestre: null, buf: null, sir: null,
    ligado: U.guarda.ler('upa-som', true),
    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      try {
        const C = window.AudioContext || window.webkitAudioContext;
        this.ctx = new C();
        this.mestre = this.ctx.createGain();
        this.mestre.gain.value = this.ligado ? 0.55 : 0;
        this.mestre.connect(this.ctx.destination);
        const n = this.ctx.sampleRate;
        this.buf = this.ctx.createBuffer(1, n, n);
        const d = this.buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) {
        this.ctx = null;
      }
    },
    alterna() {
      this.ligado = !this.ligado;
      U.guarda.gravar('upa-som', this.ligado);
      if (this.mestre) this.mestre.gain.value = this.ligado ? 0.55 : 0;
    },
    tom(f, dur, tipo = 'sine', vol = 0.2, quando = 0, fim = 0) {
      if (!this.ctx || !this.ligado) return;
      const c = this.ctx, t = c.currentTime + quando;
      const o = c.createOscillator(), g = c.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(f, t);
      if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.mestre);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    ruido(dur, vol, freq, q = 1, quando = 0) {
      if (!this.ctx || !this.ligado) return;
      const c = this.ctx, t = c.currentTime + quando;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.buf;
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(this.mestre);
      s.start(t, Math.random() * 0.5);
      s.stop(t + dur + 0.05);
    },
    passo() { this.ruido(0.07, 0.05, 500 + Math.random() * 300, 1.2); },
    clique() { this.tom(1100, 0.05, 'square', 0.04); },
    chamada() { this.tom(784, 0.7, 'sine', 0.2); this.tom(622, 1.0, 'sine', 0.2, 0.38); },
    aviso() { this.tom(660, 0.16, 'triangle', 0.14); this.tom(880, 0.22, 'triangle', 0.14, 0.12); },
    alerta() { for (let i = 0; i < 3; i++) this.tom(988, 0.12, 'square', 0.07, i * 0.17); },
    sino() { for (let i = 0; i < 2; i++) { this.tom(1568, 0.9, 'sine', 0.09, i * 0.42); this.tom(3136, 0.5, 'sine', 0.03, i * 0.42); this.tom(1175, 1.1, 'sine', 0.07, i * 0.42 + 0.21); } },
    sucesso() { [523, 659, 784, 1047].forEach((f, i) => this.tom(f, 0.28, 'triangle', 0.13, i * 0.09)); },
    falha() { this.tom(330, 0.5, 'sawtooth', 0.07, 0, 140); },
    bip(alto) { this.tom(alto ? 1250 : 980, 0.09, 'sine', 0.07); },
    compressao() { this.ruido(0.08, 0.14, 160, 0.8); },
    choque() { this.ruido(0.45, 0.35, 900, 0.6); this.tom(110, 0.4, 'sawtooth', 0.12, 0, 40); },
    buzina() { this.tom(415, 0.4, 'square', 0.05); this.tom(523, 0.4, 'square', 0.04); },
    sirene(v) {
      if (!this.ctx) return;
      const c = this.ctx;
      if (!this.sir) {
        if (v <= 0) return;
        const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
        const f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'square';
        o.frequency.value = 760;
        lfo.type = 'square';
        lfo.frequency.value = 1.15;
        lg.gain.value = 150;
        lfo.connect(lg).connect(o.frequency);
        f.type = 'lowpass';
        f.frequency.value = 2000;
        g.gain.value = 0;
        o.connect(f).connect(g).connect(this.mestre);
        o.start();
        lfo.start();
        this.sir = { o, g };
      }
      this.sir.g.gain.setTargetAtTime(this.ligado ? v * 0.045 : 0, c.currentTime, 0.15);
    }
  });

  // ---------------------------------------------------------------- renderizador
  const canvas = U.$('#cena');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    carregando.innerHTML = 'Este navegador não conseguiu iniciar o WebGL.<small>Tente outro navegador ou ative a aceleração de hardware.</small>';
    U.falhou = true;
    return;
  }
  U.renderer = renderer;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // qualidade: 'alta' (sombras em tempo real, resolução até 2x) ou 'leve' (sem sombras, 1x)
  U.graf = U.guarda.ler('upa-graf2', 'alta');
  if (U.graf !== 'leve') U.graf = 'alta';
  const scene = (U.scene = new THREE.Scene());
  scene.background = new THREE.Color(0x0b1120);
  scene.fog = new THREE.Fog(0x1a2131, 30, 140);
  const camera = (U.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.08, 520));

  // Luz de preenchimento (céu e chão) e uma luz principal de cima, que projeta as sombras.
  // A câmera de sombra acompanha o que está na tela, para as sombras ficarem nítidas.
  const hemi = (U.hemi = new THREE.HemisphereLight(0xe0e8ff, 0xa89f92, 1.0));
  scene.add(hemi);
  const sol = (U.sol = new THREE.DirectionalLight(0xfff3e2, 1.55));
  const DIR_SOL = new THREE.Vector3(0.16, 1, 0.1).normalize();
  const RAIO_SOMBRA = 17;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -RAIO_SOMBRA, right: RAIO_SOMBRA, top: RAIO_SOMBRA, bottom: -RAIO_SOMBRA, near: 1, far: 46 });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.03;
  scene.add(sol, sol.target);
  const _fwd = new THREE.Vector3();
  U.atualizaSol = () => {
    camera.getWorldDirection(_fwd);
    _fwd.y = 0;
    if (_fwd.lengthSq() < 1e-4) _fwd.set(0, 0, -1);
    _fwd.normalize();
    // centro: um pouco à frente da câmera, alinhado à grade de texels (sem tremular)
    const passo = (2 * RAIO_SOMBRA) / sol.shadow.mapSize.x;
    const cx = Math.round((camera.position.x + _fwd.x * 9) / passo) * passo;
    const cz = Math.round((camera.position.z + _fwd.z * 9) / passo) * passo;
    sol.target.position.set(cx, 0, cz);
    sol.position.set(cx + DIR_SOL.x * 30, DIR_SOL.y * 30, cz + DIR_SOL.z * 30);
  };
  U.atualizaSol();

  const aplicaQualidade = () => {
    const sombra = U.graf === 'alta';
    if (renderer.shadowMap.enabled !== sombra) {
      renderer.shadowMap.enabled = sombra;
      sol.castShadow = sombra;
      // os materiais precisam ser recompilados com ou sem sombra
      scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    }
    document.body.classList.toggle('graf-leve', !sombra);
    // com sombra de verdade, a sombra redonda sob os pés fica só como contato
    if (U.matSombra) U.matSombra.opacity = sombra ? 0.55 : 1;
  };
  U.ajustaTamanho = () => {
    const dpr = window.devicePixelRatio || 1;
    // leve: sem sombras e com 80% da resolução (o antisserrilhado disfarça)
    renderer.setPixelRatio(U.graf === 'leve' ? Math.min(dpr, 1) * 0.8 : Math.min(dpr, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    aplicaQualidade();
  };
  U.ajustaTamanho();
  // Lâmpadas, placas, céu e brilhos não passam pelo tone mapping: mantêm a cor exata.
  U.semTom = m => { m.toneMapped = false; return m; };
  // Objeto que projeta e recebe sombra (todas as malhas dentro dele).
  U.comSombra = (o, projeta = true, recebe = true) => {
    o.traverse(m => { if (m.isMesh) { m.castShadow = projeta; m.receiveShadow = recebe; } });
    return o;
  };

  U.fontes = (document.fonts && document.fonts.load
    ? Promise.race([
      Promise.all([document.fonts.load('700 40px Oswald'), document.fonts.load('600 40px Oswald'), document.fonts.load('600 20px Inter')]),
      new Promise(r => setTimeout(r, 1800))
    ]).catch(() => {})
    : Promise.resolve());

  // ---------------------------------------------------------------- texturas
  U.tela = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  U.texDe = (c, rep) => {
    const t = new THREE.CanvasTexture(c);
    if (rep) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep[0], rep[1]);
    }
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.encoding = THREE.sRGBEncoding;
    return t;
  };
  const HUDF = "'Oswald','Arial Narrow',Impact,sans-serif";
  U.HUDF = HUDF;
  // Placa com texto: fundo, texto centralizado, borda opcional.
  U.placa = (texto, o = {}) => {
    const w = o.w || 512, h = o.h || 128;
    const c = U.tela(w, h), g = c.getContext('2d');
    g.fillStyle = o.fundo || '#0d6b5f';
    g.fillRect(0, 0, w, h);
    if (o.borda) {
      g.strokeStyle = o.borda;
      g.lineWidth = Math.max(4, h * 0.06);
      g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    }
    g.fillStyle = o.cor || '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const linhas = String(texto).split('\n');
    let tam = o.tam || h * (linhas.length > 1 ? 0.36 : 0.56);
    g.font = `${o.peso || 700} ${tam}px ${o.fonte || HUDF}`;
    const maxw = Math.max(...linhas.map(l => g.measureText(l).width));
    if (maxw > w * 0.9) {
      tam *= (w * 0.9) / maxw;
      g.font = `${o.peso || 700} ${tam}px ${o.fonte || HUDF}`;
    }
    linhas.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (linhas.length - 1) / 2) * tam * 1.12));
    return U.texDe(c);
  };
  // Brilho (corona) e sombra redonda.
  const corC = U.tela(64, 64), cg = corC.getContext('2d');
  let gr = cg.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, 'rgba(255,255,255,.85)');
  gr.addColorStop(0.45, 'rgba(255,255,255,.22)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  cg.fillStyle = gr;
  cg.fillRect(0, 0, 64, 64);
  U.texCorona = U.texDe(corC);
  const somC = U.tela(64, 64), sg = somC.getContext('2d');
  gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.55)');
  gr.addColorStop(0.6, 'rgba(0,0,0,.35)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = gr;
  sg.fillRect(0, 0, 64, 64);
  U.texSombra = U.texDe(somC);
  const matSombra = (U.matSombra = new THREE.MeshBasicMaterial({ map: U.texSombra, transparent: true, depthWrite: false, toneMapped: false, opacity: U.graf === 'alta' ? 0.55 : 1 }));
  const geoSombra = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  U.sombra = (w, d) => {
    const m = new THREE.Mesh(geoSombra, matSombra);
    m.scale.set(w, 1, d);
    m.position.y = 0.025;
    m.renderOrder = -1;
    return m;
  };
  const coronaMats = {};
  U.corona = (cor, esc = 1, sempre = false) => {
    const k = cor + (sempre ? 's' : '');
    if (!coronaMats[k]) {
      coronaMats[k] = new THREE.SpriteMaterial({
        map: U.texCorona, color: cor, blending: THREE.AdditiveBlending,
        depthWrite: false, depthTest: !sempre, transparent: true, fog: true, toneMapped: false
      });
    }
    const s = new THREE.Sprite(coronaMats[k]);
    s.scale.set(esc, esc, 1);
    return s;
  };
  const mats = {};
  U.matCor = hex => mats[hex] || (mats[hex] = new THREE.MeshLambertMaterial({ color: hex }));

  // ---------------------------------------------------------------- peças arredondadas
  // Caixa de cantos arredondados no tamanho real (w x h x d, raio r em metros): a caixa
  // subdividida com mais vértices perto das quinas, levados para uma esfera, com normais
  // suaves. Mantém os grupos de material e o UV da caixa comum: o rosto continua na frente.
  const geos = {};
  const eixoRedondo = (meio, r, k) => {
    // posições ao longo de um eixo: zona curva com k segmentos (ângulos iguais), centro reto
    const lim = meio - r, lado = [];
    for (let j = k; j >= 1; j--) lado.push(lim + r * Math.tan((j / k) * Math.PI / 4));
    return [...lado.map(v => -v), -lim, ...(lim > 1e-4 ? [lim] : []), ...lado.reverse()];
  };
  U.caixaRedonda = (w, h, d, r, k = 2, afina = 0) => {
    const chave = [w, h, d, r, k, afina].map(v => Math.round(v * 1000)).join('|');
    if (geos[chave]) return geos[chave];
    r = Math.min(r, w / 2, h / 2, d / 2);
    if (r < 0.004) return (geos[chave] = new THREE.BoxGeometry(w, h, d));
    const ex = eixoRedondo(w / 2, r, k), ey = eixoRedondo(h / 2, r, k), ez = eixoRedondo(d / 2, r, k);
    const g = new THREE.BoxGeometry(1, 1, 1, ex.length - 1, ey.length - 1, ez.length - 1);
    const P = g.attributes.position, N = g.attributes.normal;
    const mapa = (u, e) => e[Math.round((u + 0.5) * (e.length - 1))];
    const lx = w / 2 - r, ly = h / 2 - r, lz = d / 2 - r;
    for (let i = 0; i < P.count; i++) {
      const x = mapa(P.getX(i), ex), y = mapa(P.getY(i), ey), z = mapa(P.getZ(i), ez);
      const ix = U.clamp(x, -lx, lx), iy = U.clamp(y, -ly, ly), iz = U.clamp(z, -lz, lz);
      let dx = x - ix, dy = y - iy, dz = z - iz;
      const L = Math.hypot(dx, dy, dz);
      let nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), px = x, py = y, pz = z;
      if (L > 1e-6) {
        dx /= L; dy /= L; dz /= L;
        px = ix + dx * r; py = iy + dy * r; pz = iz + dz * r;
        nx = dx; ny = dy; nz = dz;
      }
      // afina: mais estreito embaixo (tronco com ombros mais largos que a cintura)
      if (afina) px *= 1 - afina * (0.5 - py / h);
      P.setXYZ(i, px, py, pz);
      N.setXYZ(i, nx, ny, nz);
    }
    return (geos[chave] = g);
  };

  // ---------------------------------------------------------------- geometria agrupada
  const GB = new THREE.BoxGeometry(1, 1, 1);
  const _m2 = new THREE.Matrix4();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  const _eixoY = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
  class Lote {
    constructor(luz = 1) {
      this.p = [];
      this.n = [];
      this.c = [];
      this.luz = luz;
    }
    geo(g, m, cor, ao = true) {
      const gg = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
      const P = gg.attributes.position.array, N = gg.attributes.normal.array;
      _c.set(cor);
      for (let i = 0; i < P.length; i += 3) {
        let k = this.luz;
        if (ao) k *= 0.6 + 0.4 * Math.min(1, Math.max(0, P[i + 1]) / 1.1);
        if (N[i + 1] < -0.5) k *= 0.55;
        else if (N[i + 1] < 0.5) k *= 0.9;
        k = Math.pow(k, 2.2); // o mesmo escurecimento percebido de antes, agora em cor linear
        this.p.push(P[i], P[i + 1], P[i + 2]);
        this.n.push(N[i], N[i + 1], N[i + 2]);
        this.c.push(_c.r * k, _c.g * k, _c.b * k);
      }
      gg.dispose();
      return this;
    }
    // Caixa centrada em (x, y, z) com giro ry em torno do eixo vertical.
    caixa(x, y, z, w, h, d, cor, ry = 0, ao = true) {
      _q.setFromAxisAngle(_eixoY, ry);
      _m.compose(_v.set(x, y, z), _q, _s.set(w, h, d));
      return this.geo(GB, _m, cor, ao);
    }
    // Geometria qualquer posicionada por (base x deslocamento local), sem escurecer a base.
    pecaM(base, g, ox, oy, oz, cor, ao = false) {
      _m2.makeTranslation(ox, oy, oz);
      return this.geo(g, _m.multiplyMatrices(base, _m2), cor, ao);
    }
    // Caixa apoiada no chão (base em y0).
    base(x, y0, z, w, h, d, cor, ry = 0, ao = true) {
      return this.caixa(x, y0 + h / 2, z, w, h, d, cor, ry, ao);
    }
    cil(x, y0, z, rt, rb, h, seg, cor, ao = true) {
      const g = new THREE.CylinderGeometry(rt, rb, h, seg);
      _m.makeTranslation(x, y0 + h / 2, z);
      this.geo(g, _m, cor, ao);
      g.dispose();
      return this;
    }
    malha(material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere();
      return new THREE.Mesh(g, material || new THREE.MeshLambertMaterial({ vertexColors: true }));
    }
  }
  U.Lote = Lote;
  // Peça de um móvel girado: deslocamento (ox, oy, oz) no referencial do móvel.
  U.peca = (L, x, z, ry, w, h, d, ox, oy, oz, cor, ao = true) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    return L.caixa(x + ox * c + oz * s, oy, z - ox * s + oz * c, w, h, d, cor, ry, ao);
  };

  // ---------------------------------------------------------------- mapa em grade (1 m)
  const W = 48, H = 42;
  const C = { OUT: 0, PISO: 1, PAREDE: 2, VIDRO: 3, PORTA: 4, AUTO: 5, NADA: 9 };
  const M = new Uint8Array(W * H), B = new Uint8Array(W * H);
  const mapa = (U.mapa = {
    W, H, C, M, B,
    get: (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? C.NADA : M[j * W + i]),
    set: (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) M[j * W + i] = v; }
  });
  const solidoCod = v => v === C.PAREDE || v === C.VIDRO || v === C.NADA;
  U.solido = (x, z) => solidoCod(mapa.get(Math.floor(x), Math.floor(z)));
  U.anda = (i, j) => {
    if (i < 0 || j < 0 || i >= W || j >= H) return false;
    return !solidoCod(M[j * W + i]) && !B[j * W + i];
  };
  U.obst = [];
  // Obstáculo retangular (móveis, carros, postes): colisão do jogador e bloqueio de caminho.
  U.bloqRet = (x0, z0, x1, z1, marca = true) => {
    const a = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) };
    U.obst.push(a);
    if (marca) {
      for (let j = Math.floor(a.z0 - 0.3); j <= Math.ceil(a.z1 + 0.3); j++) {
        for (let i = Math.floor(a.x0 - 0.3); i <= Math.ceil(a.x1 + 0.3); i++) {
          const cx = i + 0.5, cz = j + 0.5;
          if (cx > a.x0 - 0.22 && cx < a.x1 + 0.22 && cz > a.z0 - 0.22 && cz < a.z1 + 0.22 && i >= 0 && j >= 0 && i < W && j < H) B[j * W + i] = 1;
        }
      }
    }
    return a;
  };
  // Obstáculo de um móvel girado (caixa w×d centrada em x,z).
  U.bloqObj = (x, z, ry, w, d, marca = true) => {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
    return U.bloqRet(x - hw, z - hd, x + hw, z + hd, marca);
  };
  U.desbloqueia = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z);
    if (i >= 0 && j >= 0 && i < W && j < H) B[j * W + i] = 0;
  };

  // Empurra um círculo (x, z, r) para fora de paredes e obstáculos.
  const empurra = (o, a, r) => {
    const px = U.clamp(o.x, a.x0, a.x1), pz = U.clamp(o.z, a.z0, a.z1);
    let dx = o.x - px, dz = o.z - pz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      o.x = px + (dx / d) * r;
      o.z = pz + (dz / d) * r;
    } else {
      const e = [o.x - a.x0, a.x1 - o.x, o.z - a.z0, a.z1 - o.z];
      const k = e.indexOf(Math.min(...e));
      if (k === 0) o.x = a.x0 - r;
      else if (k === 1) o.x = a.x1 + r;
      else if (k === 2) o.z = a.z0 - r;
      else o.z = a.z1 + r;
    }
  };
  const _cel = { x0: 0, z0: 0, x1: 0, z1: 0 };
  U.colide = (o, r) => {
    for (let it = 0; it < 2; it++) {
      const i0 = Math.floor(o.x - r - 1), i1 = Math.floor(o.x + r + 1);
      const j0 = Math.floor(o.z - r - 1), j1 = Math.floor(o.z + r + 1);
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          if (!solidoCod(mapa.get(i, j))) continue;
          _cel.x0 = i; _cel.x1 = i + 1; _cel.z0 = j; _cel.z1 = j + 1;
          empurra(o, _cel, r);
        }
      }
      for (const a of U.obst) {
        if (o.x + r < a.x0 || o.x - r > a.x1 || o.z + r < a.z0 || o.z - r > a.z1) continue;
        empurra(o, a, r);
      }
    }
    o.x = U.clamp(o.x, 0.3, W - 0.3);
    o.z = U.clamp(o.z, 0.3, H - 0.4);
  };

  // Câmera: parede, vidro ou teto (dentro do prédio) bloqueiam.
  U.PREDIO = { x0: 2, z0: 2, x1: 42, z1: 26 };
  U.dentro = (x, z) => x > 2 && x < 42 && z > 2 && z < 26;
  U.bloqueiaCamera = (x, y, z) => {
    if (y < 0.25) return true;
    const v = mapa.get(Math.floor(x), Math.floor(z));
    if (v === C.PAREDE || v === C.VIDRO) return y < 3.45;
    if (U.dentro(x, z)) return y > 2.82;
    return false;
  };

  // ---------------------------------------------------------------- caminho (A*, 8 direções)
  const custo = new Float32Array(W * H), veio = new Int32Array(W * H), fechado = new Uint8Array(W * H);
  const livreMaisPerto = (i, j) => {
    if (U.anda(i, j)) return [i, j];
    for (let r = 1; r < 6; r++) {
      let melhor = null, md = 1e9;
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !U.anda(i + di, j + dj)) continue;
          const d = di * di + dj * dj;
          if (d < md) { md = d; melhor = [i + di, j + dj]; }
        }
      }
      if (melhor) return melhor;
    }
    return [i, j];
  };
  U.linhaLivre = (ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    const n = Math.ceil(d / 0.2);
    for (let k = 1; k < n; k++) {
      const x = ax + (dx * k) / n, z = az + (dz * k) / n;
      for (const [ox, oz] of [[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) {
        if (!U.anda(Math.floor(x + ox), Math.floor(z + oz))) return false;
      }
    }
    return true;
  };
  U.caminho = (ax, az, bx, bz) => {
    const [si, sj] = livreMaisPerto(Math.floor(ax), Math.floor(az));
    const [gi, gj] = livreMaisPerto(Math.floor(bx), Math.floor(bz));
    const s = sj * W + si, g = gj * W + gi;
    custo.fill(1e9);
    veio.fill(-1);
    fechado.fill(0);
    custo[s] = 0;
    const heap = [[0, s]];
    const h = k => { const i = k % W, j = (k / W) | 0; const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const push = it => {
      heap.push(it);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    let achou = false;
    while (heap.length) {
      const [, k] = pop();
      if (fechado[k]) continue;
      fechado[k] = 1;
      if (k === g) { achou = true; break; }
      const i = k % W, j = (k / W) | 0;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di, nj = j + dj;
          if (!U.anda(ni, nj)) continue;
          if (di && dj && (!U.anda(i + di, j) || !U.anda(i, j + dj))) continue;
          const nk = nj * W + ni;
          const c = custo[k] + (di && dj ? 1.414 : 1);
          if (c < custo[nk]) {
            custo[nk] = c;
            veio[nk] = k;
            push([c + h(nk), nk]);
          }
        }
      }
    }
    if (!achou) return [{ x: bx, z: bz }];
    const cels = [];
    for (let k = g; k !== -1; k = veio[k]) cels.push({ x: (k % W) + 0.5, z: ((k / W) | 0) + 0.5 });
    cels.reverse();
    cels.push({ x: bx, z: bz });
    // Suaviza cortando cantos com linha de visada.
    const out = [];
    let cur = { x: ax, z: az }, idx = 0;
    while (idx < cels.length) {
      let far = idx;
      for (let k = cels.length - 1; k > idx; k--) {
        if (U.linhaLivre(cur.x, cur.z, cels[k].x, cels[k].z)) { far = k; break; }
      }
      out.push(cels[far]);
      cur = cels[far];
      idx = far + 1;
    }
    return out;
  };
})();
