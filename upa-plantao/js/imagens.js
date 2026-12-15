/* Plantão na UPA — imagens dos exames.
   Raio-X, tomografia e ultrassom desenhados no próprio navegador (canvas 2D), de
   acordo com o laudo de cada caso, cada um com o seu achado típico. São desenhos
   originais e esquemáticos, feitos para ensino: não são imagens de pacientes reais.
   Não depende do motor 3D: expõe window.UPA_IMG. */
window.UPA_IMG = (() => {
  'use strict';

  // ================================================================ utilidades
  // sorteio com semente: a mesma imagem sai igual toda vez
  let sem = 1;
  const rnd = () => {
    sem = (sem + 0x6d2b79f5) | 0;
    let t = Math.imul(sem ^ (sem >>> 15), 1 | sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const semeia = txt => {
    let h = 2166136261;
    for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); }
    sem = h | 0;
  };
  const r = (a, b) => a + rnd() * (b - a);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.732;
  const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

  const tela = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };
  const camada = (W, H) => { const c = tela(W, H); return [c, c.getContext('2d')]; };
  const cz = (v, a = 1) => { const g = Math.round(lim(v) * 255); return `rgba(${g},${g},${g},${a})`; };

  // Desfoque por redução e ampliação (o Safari não tem ctx.filter).
  const desfoca = (cv, n = 1) => {
    if (n <= 0) return cv;
    let src = cv;
    const pilha = [];
    for (let i = 0; i < n; i++) {
      const t = tela(Math.max(1, src.width >> 1), Math.max(1, src.height >> 1));
      const c = t.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(src, 0, 0, t.width, t.height);
      pilha.push(t);
      src = t;
    }
    for (let i = n - 2; i >= -1; i--) {
      const alvo = i >= 0 ? pilha[i] : cv;
      const c = alvo.getContext('2d');
      c.save();
      c.globalCompositeOperation = 'copy';
      c.imageSmoothingQuality = 'high';
      c.drawImage(src, 0, 0, alvo.width, alvo.height);
      c.restore();
      src = alvo;
    }
    return cv;
  };
  // desfoque leve, de fator livre (1.3 a 2)
  const suaviza = (cv, f) => {
    const t = tela(Math.max(1, Math.round(cv.width / f)), Math.max(1, Math.round(cv.height / f)));
    const c = t.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(cv, 0, 0, t.width, t.height);
    const k = cv.getContext('2d');
    k.save();
    k.globalCompositeOperation = 'copy';
    k.imageSmoothingQuality = 'high';
    k.drawImage(t, 0, 0, cv.width, cv.height);
    k.restore();
    return cv;
  };
  // ruído de baixa frequência (manchas) por cima, em modo "overlay"
  const manchas = (cv, esc, amp, modo = 'overlay') => {
    const w = Math.max(2, Math.round(cv.width / esc)), h = Math.max(2, Math.round(cv.height / esc));
    const t = tela(w, h), c = t.getContext('2d'), d = c.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = lim(0.5 + gauss() * amp) * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
    const k = cv.getContext('2d');
    k.save();
    k.globalCompositeOperation = modo;
    k.imageSmoothingQuality = 'high';
    k.drawImage(t, 0, 0, cv.width, cv.height);
    k.restore();
  };
  // textura multiplicativa de baixa frequência que preserva a transparência da camada
  const texturiza = (cv, esc, amp) => {
    const W = cv.width, H = cv.height;
    const w = Math.max(2, Math.round(W / esc)), h = Math.max(2, Math.round(H / esc));
    const t = tela(w, h), tc = t.getContext('2d'), d = tc.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = lim(0.5 + gauss() * amp) * 255; d.data[i + 3] = 255; }
    tc.putImageData(d, 0, 0);
    const g = tela(W, H), gc = g.getContext('2d');
    gc.imageSmoothingQuality = 'high';
    gc.drawImage(t, 0, 0, W, H);
    const n = gc.getImageData(0, 0, W, H).data;
    const c = cv.getContext('2d'), im = c.getImageData(0, 0, W, H), p = im.data;
    for (let i = 0; i < p.length; i += 4) {
      const k = n[i] / 127.5;
      p[i] = Math.min(255, p[i] * k); p[i + 1] = Math.min(255, p[i + 1] * k); p[i + 2] = Math.min(255, p[i + 2] * k);
    }
    c.putImageData(im, 0, 0);
  };
  // grão fino + curva de contraste, pixel a pixel
  const grao = (cv, amp, gama = 1, ganho = 1) => {
    const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      let v = p[i] / 255;
      if (gama !== 1) v = Math.pow(v, gama);
      v = v * 255 * ganho + gauss() * amp;
      v = v < 0 ? 0 : v > 255 ? 255 : v;
      p[i] = p[i + 1] = p[i + 2] = v;
      p[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
  };

  // Curva suave (Catmull-Rom) por pontos [x, y, quina]; quina = canto vivo.
  const curva = (P, fecha = true) => {
    const n = P.length, path = new Path2D();
    const get = i => (fecha ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
    path.moveTo(P[0][0], P[0][1]);
    const m = fecha ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const k1 = p1[2] ? 0 : 1 / 6, k2 = p2[2] ? 0 : 1 / 6;
      path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1,
        p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2, p2[0], p2[1]);
    }
    if (fecha) path.closePath();
    return path;
  };
  const elipse = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); };
  const bolha = (c, x, y, raio, v, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, raio);
    g.addColorStop(0, cz(v, a));
    g.addColorStop(1, cz(v, 0));
    c.fillStyle = g;
    c.fillRect(x - raio, y - raio, raio * 2, raio * 2);
  };
  // árvore que se ramifica (vasos, brônquios)
  const arvore = (c, x, y, ang, len, larg, nivel, o = {}) => {
    const curv = o.curv ?? 0.25, abre = o.abre ?? 0.42, enc = o.enc ?? 0.74;
    const a2 = ang + r(-curv, curv) * 0.5;
    const x2 = x + Math.cos(a2) * len, y2 = y + Math.sin(a2) * len;
    c.lineWidth = Math.max(0.6, larg);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5, x2, y2);
    c.stroke();
    if (nivel <= 0 || len < 4) return;
    const k = o.ramos ?? 2;
    for (let i = 0; i < k; i++) {
      const lado = k === 1 ? 0 : (i / (k - 1)) * 2 - 1;
      arvore(c, x2, y2, a2 + lado * abre * r(0.6, 1.2), len * enc * r(0.85, 1.1), larg * 0.72, nivel - 1, o);
    }
  };
  const texto = (c, t, x, y, tam, cor = '#fff', alinha = 'left', peso = '600') => {
    c.font = `${peso} ${tam}px Inter, Arial, sans-serif`;
    c.textAlign = alinha;
    c.textBaseline = 'top';
    c.fillStyle = cor;
    c.fillText(t, x, y);
  };

  // ================================================================ RAIO-X DE TÓRAX (PA, em pé)
  // u, v: coordenadas de 0 a 1 na imagem. Lado D do paciente = esquerda da tela.
  const rxTorax = (o = {}) => {
    const W = 560, H = 680, ach = [];
    const pnx = o.pnx || null, tensao = pnx && pnx.tensao;
    const desv = tensao ? (pnx.lado === 'E' ? -0.07 : 0.07) : 0;
    const hiper = o.hiper || 0;
    const L = {
      D: { s: -1, cp: 0.785 + hiper * 0.04, h: 0.09 - hiper * 0.026, esp: 0.06 + hiper * 0.002 },
      E: { s: 1, cp: 0.81 + hiper * 0.04, h: 0.085 - hiper * 0.026, esp: 0.06 + hiper * 0.002 }
    };
    for (const k in L) L[k].pk0 = L[k].cp - L[k].h; // posição normal (coração usa esta)
    if (tensao) { const T = L[pnx.lado]; T.cp += 0.05; T.h = 0.004; T.esp = 0.066; T.tensao = true; }
    for (const k in L) L[k].pk = L[k].cp - L[k].h;
    const X = (S, du, med) => (0.5 + S.s * du + (med ? desv : 0)) * W;
    const Y = v => v * H;
    // contorno lateral do hemitórax (para costelas e derrames)
    const BORDA = [[0.104, 0.2], [0.122, 0.27], [0.172, 0.33], [0.25, 0.366], [0.35, 0.384], [0.47, 0.391], [0.59, 0.389], [0.69, 0.383], [0.85, 0.372]];
    const largura = v => {
      if (v <= BORDA[0][0]) return BORDA[0][1];
      for (let i = 1; i < BORDA.length; i++) if (v <= BORDA[i][0]) {
        const [v0, d0] = BORDA[i - 1], [v1, d1] = BORDA[i];
        return d0 + ((d1 - d0) * (v - v0)) / (v1 - v0);
      }
      return BORDA[BORDA.length - 1][1];
    };
    const hemiPts = S => {
      const cp = S.cp, pk = S.pk, h = S.h;
      return [
        [0.2, 0.104], [0.27, 0.122], [0.33, 0.172], [0.366, 0.25], [0.384, 0.35], [0.391, 0.47], [0.389, 0.59], [0.383, 0.69],
        [0.372, cp, 1], [0.33, cp - h * 0.5], [0.27, pk + h * 0.12], [0.2, pk], [0.14, pk + h * 0.1], [S.tensao ? 0.15 : 0.095, pk + h * 0.4 + 0.012, 0, 1],
        [0.072, Math.min(0.62, pk - 0.02), 0, 1], [0.078, 0.52, 0, 1], [0.072, 0.43, 0, 1], [0.058, 0.33, 0, 1], [0.058, 0.22, 0, 1], [0.07, 0.145, 0, 1], [0.12, 0.106]
      ];
    };
    // hemitórax (cavidade pleural) e pulmão; no pneumotórax o pulmão encolhe em direção ao hilo
    const hemi = {}, pulm = {}, hilo = {};
    for (const k of ['D', 'E']) {
      const S = L[k], pts = hemiPts(S);
      hemi[k] = curva(pts.map(p => [X(S, p[0], p[3]), Y(p[1]), p[2]]));
      hilo[k] = [X(S, k === 'D' ? 0.11 : 0.1, true), Y(k === 'D' ? 0.43 : 0.405)];
      if (pnx && pnx.lado === k) {
        const c = tensao ? [X(S, 0.175, true), Y(0.43)] : [X(S, 0.1, true), Y(S.cp - 0.005)];
        const kx = tensao ? 0.27 : 0.8, ky = tensao ? 0.32 : 0.85;
        S.col = { c, kx, ky };
        if (tensao) {
          const lob = [];
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2, rr = r(0.82, 1.12);
            lob.push([c[0] + Math.cos(a) * W * 0.06 * rr, c[1] + Math.sin(a) * H * 0.105 * rr]);
          }
          pulm[k] = curva(lob);
        } else pulm[k] = curva(pts.map(p => [c[0] + (X(S, p[0], p[3]) - c[0]) * kx, c[1] + (Y(p[1]) - c[1]) * ky, p[2]]));
      } else pulm[k] = hemi[k];
    }
    const cv = tela(W, H), c = cv.getContext('2d');
    // ---- corpo (partes moles)
    c.fillStyle = cz(0.03);
    c.fillRect(0, 0, W, H);
    const corpo = [];
    for (const k of ['D', 'E']) {
      const S = L[k], lado = [[0.115, -0.02], [0.125, 0.05], [0.2, 0.075], [0.33, 0.082], [0.46, 0.1], [0.52, 0.16], [0.52, 0.33], [0.452, 0.38], [0.445, 0.6], [0.447, 1.02]];
      const pts = lado.map(p => [X(S, p[0]), Y(p[1])]);
      if (k === 'D') corpo.push(...pts.reverse()); else corpo.push(...pts);
    }
    const gCorpo = c.createLinearGradient(0, Y(0.5), 0, H);
    gCorpo.addColorStop(0, cz(0.4));
    gCorpo.addColorStop(0.35, cz(0.5));
    gCorpo.addColorStop(1, cz(0.66));
    c.fillStyle = gCorpo;
    c.fill(curva(corpo));
    // braços nas bordas
    for (const k of ['D', 'E']) {
      const S = L[k];
      c.fillStyle = cz(0.3);
      c.beginPath();
      c.moveTo(X(S, 0.47), Y(0.11)); c.lineTo(X(S, 0.56), Y(0.09)); c.lineTo(X(S, 0.56), Y(0.62)); c.lineTo(X(S, 0.475), Y(0.6));
      c.closePath(); c.fill();
    }
    // parede torácica: faixa de gordura mais escura sob a pele
    for (const k of ['D', 'E']) {
      const S = L[k];
      c.strokeStyle = cz(0.28, 0.55);
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(X(S, 0.432), Y(0.4)); c.lineTo(X(S, 0.434), Y(1)); c.stroke();
    }
    desfoca(cv, 1);
    // ---- campos pulmonares
    const [lp, lc] = camada(W, H);
    for (const k of ['D', 'E']) {
      const S = L[k];
      const escuro = 0.13 - hiper * 0.02;
      if (pnx && pnx.lado === k) {
        lc.fillStyle = cz(0.055);
        lc.fill(hemi[k]);
      }
      const g = lc.createRadialGradient(X(S, 0.24), Y(0.42), 10, X(S, 0.22), Y(0.46), W * 0.36);
      const base = pnx && pnx.lado === k ? (tensao ? 0.4 : 0.15) : escuro;
      g.addColorStop(0, cz(base));
      g.addColorStop(0.7, cz(base + 0.04));
      g.addColorStop(1, cz(base + 0.12));
      lc.fillStyle = g;
      lc.fill(pulm[k]);
      // bases um pouco mais claras (partes moles sobrepostas)
      const gb = lc.createLinearGradient(0, Y(S.pk - 0.2), 0, Y(S.cp));
      gb.addColorStop(0, cz(1, 0));
      gb.addColorStop(1, cz(1, 0.09));
      lc.save(); lc.clip(pulm[k]); lc.fillStyle = gb; lc.fillRect(0, 0, W, H); lc.restore();
    }
    desfoca(lp, 1);
    c.drawImage(lp, 0, 0);
    // bolha gástrica sob a cúpula esquerda
    if (!(tensao && pnx.lado === 'E')) {
      const [gl, gc] = camada(W, H);
      gc.fillStyle = cz(0.2);
      elipse(gc, X(L.E, 0.19), Y(L.E.pk + 0.055), W * 0.055, H * 0.026);
      gc.fill();
      gc.fillStyle = cz(0.46);
      gc.fillRect(X(L.E, 0.25), Y(L.E.pk + 0.062), W * 0.12, H * 0.03);
      desfoca(gl, 2);
      c.drawImage(gl, 0, 0);
    }
    // ---- mamas
    if (o.fem) {
      const [ml, mc] = camada(W, H);
      for (const k of ['D', 'E']) {
        const S = L[k];
        mc.fillStyle = cz(1, 0.7);
        elipse(mc, X(S, 0.25), Y(S.pk - 0.015), W * 0.15, H * 0.085, S.s * 0.25);
        mc.fill();
      }
      desfoca(ml, 3);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16; c.drawImage(ml, 0, 0); c.restore();
    }
    // ---- ossos: costelas, clavículas, coluna, úmeros
    const [ol, oc] = camada(W, H);
    oc.lineCap = 'round';
    oc.lineJoin = 'round';
    const tracos = []; // [path, largura]
    const costelas = {};
    for (const k of ['D', 'E']) {
      const S = L[k];
      costelas[k] = [];
      for (let i = 1; i <= 11; i++) {
        const v = 0.062 + i * S.esp;
        const lat = Math.min(0.4, largura(v + 0.06) + 0.012) * (i === 1 ? 0.92 : 1);
        const post = [[0.03, v + 0.012], [0.085, v - 0.006], [lat * 0.6, v - 0.01], [lat * 0.9, v + 0.022], [lat, v + 0.068]];
        const ant = [[lat, v + 0.068], [lat * 0.95, v + 0.118], [lat * 0.78, v + 0.165], [lat * 0.56, v + 0.195]];
        const pp = curva(post.map(p => [X(S, p[0]), Y(p[1])]), false);
        const pa = curva(ant.map(p => [X(S, p[0]), Y(p[1])]), false);
        tracos.push([pp, H * 0.019, 1], [pa, H * 0.014, 0.55]);
        costelas[k].push({ post, lat, v });
      }
      // clavícula
      const cla = [[0.035, 0.148], [0.1, 0.132], [0.2, 0.12], [0.29, 0.101], [0.36, 0.09], [0.405, 0.098]];
      tracos.push([curva(cla.map(p => [X(S, p[0]), Y(p[1])]), false), H * 0.024, 1.25]);
      // úmero e glenoide
      oc.fillStyle = cz(1, 0.9);
      elipse(oc, X(S, 0.468), Y(0.142), W * 0.048, H * 0.044); oc.fill();
      oc.beginPath(); oc.moveTo(X(S, 0.44), Y(0.16)); oc.lineTo(X(S, 0.5), Y(0.16)); oc.lineTo(X(S, 0.51), Y(0.6)); oc.lineTo(X(S, 0.47), Y(0.6)); oc.closePath(); oc.fill();
      // escápula (borda lateral, discreta)
      tracos.push([curva([[0.41, 0.14], [0.385, 0.25], [0.36, 0.38]].map(p => [X(S, p[0]), Y(p[1])]), false), H * 0.012, 0.5]);
    }
    for (const [p, w, a] of tracos) {
      oc.globalAlpha = Math.min(1, a);
      oc.strokeStyle = cz(1);
      oc.lineWidth = w;
      oc.stroke(p);
    }
    oc.globalAlpha = 1;
    // cortical mais densa que a medular
    oc.globalCompositeOperation = 'destination-out';
    for (const [p, w] of tracos) { oc.strokeStyle = cz(1, 0.5); oc.lineWidth = w * 0.55; oc.stroke(p); }
    // fraturas de arcos costais
    if (o.fx) {
      const S = L[o.fx.lado];
      for (const n of o.fx.arcos) {
        const cs = costelas[o.fx.lado][n - 1];
        if (!cs) continue;
        const du = cs.lat * 0.95, vv = cs.v + 0.042;
        const x = X(S, du), y = Y(vv);
        oc.strokeStyle = cz(1, 1);
        oc.lineWidth = 3.2;
        oc.beginPath(); oc.moveTo(x - 9, y - 6); oc.lineTo(x + 2, y + 3); oc.lineTo(x + 9, y + 8); oc.stroke();
        ach.push({ t: 'seta', x: x / W, y: y / H, dx: -S.s * 0.16, dy: -0.03 + (n - o.fx.arcos[0]) * 0.07, txt: `Fratura do ${n}º arco` });
      }
    }
    oc.globalCompositeOperation = 'source-over';
    desfoca(ol, 1);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2; c.drawImage(ol, 0, 0); c.restore();

    // ---- vasos pulmonares (trama), saindo dos hilos
    const [vl, vc] = camada(W, H);
    vc.strokeStyle = cz(1, 0.2);
    vc.lineCap = 'round';
    for (const k of ['D', 'E']) {
      const S = L[k], col = S.col;
      vc.save();
      vc.clip(pulm[k]);
      if (col) { // vasos acompanham o pulmão colapsado
        vc.translate(col.c[0], col.c[1]); vc.scale(col.kx, col.ky); vc.translate(-col.c[0], -col.c[1]);
      }
      const angs = [-1.1, -0.65, -0.2, 0.22, 0.62, 0.98, 1.32];
      for (const a0 of angs) {
        const baixo = a0 > 0.1;
        const larg = (baixo ? 10 : 7.5) * (o.cefal && !baixo ? 1.5 : 1) * (o.cefal && baixo ? 0.85 : 1);
        const len = (baixo ? 0.1 : 0.085) * H * (hiper ? 0.8 : 1);
        const ang = S.s < 0 ? Math.PI - a0 : a0;
        arvore(vc, hilo[k][0], hilo[k][1], ang + r(-0.08, 0.08), len, larg, 3, { enc: 0.72, abre: 0.5, curv: 0.55 });
      }
      vc.restore();
    }
    desfoca(vl, 2);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = hiper ? 0.7 : 0.95; c.drawImage(vl, 0, 0); c.restore();
    // textura do parênquima
    const [tl, tc] = camada(W, H);
    for (const k of ['D', 'E']) { tc.save(); tc.clip(pulm[k]); tc.fillStyle = cz(1); tc.fillRect(0, 0, W, H); tc.restore(); }
    texturiza(tl, 6, 0.35);
    desfoca(tl, 1);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.06; c.drawImage(tl, 0, 0); c.restore();
    // hilos
    for (const k of ['D', 'E']) bolha(c, hilo[k][0], hilo[k][1], W * 0.09, 0.7, 0.24);
    // ---- mediastino e coração
    const rB = o.cardio ? 0.14 : hiper > 1 ? 0.08 : 0.098;
    const lB = o.cardio ? 0.315 : hiper > 1 ? 0.165 : 0.215;
    const pkD = L.D.pk0, pkE = L.E.pk0;
    const cor = [
      [-0.056, -0.01], [-0.058, 0.14], [-0.062, 0.25], [-0.066, 0.36], [-rB * 0.86, 0.44], [-rB, 0.53], [-rB * 0.97, 0.625], [-rB * 0.84, pkD + 0.03, 1],
      [0, Math.max(pkD, pkE) + 0.08], [lB * 0.72, pkE + 0.045], [lB, pkE + 0.008, 1], [lB * 0.985, pkE - 0.08], [lB * 0.87, pkE - 0.165], [lB * 0.64, 0.475],
      [0.092, 0.425], [0.083, 0.375], [0.106, 0.322], [0.1, 0.278], [0.066, 0.245], [0.05, 0.19], [0.044, 0.1], [0.042, -0.01]
    ];
    const ml = tela(W, H), mc = ml.getContext('2d');
    const corPath = curva(cor.map(p => [(0.5 + p[0] + desv) * W, Y(p[1]), p[2]]));
    mc.fillStyle = cz(0.74);
    mc.fill(corPath);
    // traqueia e brônquios principais (ar = mais escuro)
    const tx = v => (0.5 + desv * Math.min(1, Math.max(0, (v - 0.02) / 0.22))) * W;
    mc.strokeStyle = cz(0.34, 0.7);
    mc.lineCap = 'round';
    mc.lineWidth = W * 0.036;
    mc.beginPath(); mc.moveTo(tx(0), 0); mc.quadraticCurveTo(tx(0.15), Y(0.15), tx(0.33), Y(0.335)); mc.stroke();
    mc.lineWidth = W * 0.022;
    const car = [tx(0.33), Y(0.335)];
    mc.beginPath(); mc.moveTo(car[0], car[1]); mc.lineTo(car[0] - W * 0.05, Y(0.39)); mc.stroke();
    mc.beginPath(); mc.moveTo(car[0], car[1]); mc.quadraticCurveTo(car[0] + W * 0.04, Y(0.35), car[0] + W * 0.075, Y(0.385)); mc.stroke();
    desfoca(ml, 2);
    c.save(); c.globalAlpha = 0.96; c.drawImage(ml, 0, 0); c.restore();
    // coluna, vista de leve através do mediastino
    const [cl0, oc0] = camada(W, H);
    for (let v = 0.0; v < 1.0; v += 0.052) {
      const x = (0.5 + desv * 0.25) * W;
      oc0.fillStyle = cz(1, 0.2);
      oc0.beginPath(); oc0.roundRect(x - W * 0.038, Y(v), W * 0.076, H * 0.042, 6); oc0.fill();
      oc0.fillStyle = cz(1, 0.28);
      elipse(oc0, x - W * 0.03, Y(v + 0.015), 4, 6); oc0.fill();
      elipse(oc0, x + W * 0.03, Y(v + 0.015), 4, 6); oc0.fill();
    }
    desfoca(cl0, 2);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.09; c.drawImage(cl0, 0, 0); c.restore();
    // ---- achados
    // consolidação com broncograma aéreo
    for (const cs of o.consol || []) {
      const S = L[cs.lado], k = cs.lado;
      const [cl, cc] = camada(W, H);
      cc.save();
      cc.clip(hemi[k]);
      const cx = X(S, 0.235), cy = Y(S.pk - 0.075);
      for (let i = 0; i < 150; i++) {
        const x = cx + gauss() * W * 0.07, y = cy + gauss() * H * 0.05 + H * 0.02;
        bolha(cc, x, y, W * r(0.03, 0.065), 1, 0.2);
      }
      // a consolidação encosta na cúpula e apaga o contorno (sinal da silhueta)
      for (let i = 0; i < 26; i++) bolha(cc, X(S, r(0.14, 0.34)), Y(S.pk + r(-0.02, 0.02)), W * 0.04, 1, 0.25);
      // broncograma: o ar nos brônquios "recorta" a opacidade
      cc.globalCompositeOperation = 'destination-out';
      cc.strokeStyle = 'rgba(0,0,0,0.55)';
      cc.lineCap = 'round';
      const bx = X(S, 0.15), by = Y(S.pk - 0.15);
      for (const a of [0.9, 1.3]) arvore(cc, bx, by, S.s < 0 ? Math.PI - a : a, H * 0.07, 7, 2, { enc: 0.8, abre: 0.3, curv: 0.12 });
      cc.restore();
      desfoca(cl, 2);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.66; c.drawImage(cl, 0, 0); c.restore();
      ach.push({ t: 'circ', x: cx / W, y: (cy + H * 0.015) / H, rx: 0.15, ry: 0.085, txt: `Consolidação em lobo inferior ${k === 'D' ? 'direito' : 'esquerdo'}` });
      ach.push({ t: 'seta', x: (bx + S.s * W * 0.06) / W, y: (by + H * 0.05) / H, dx: S.s * 0.02, dy: -0.2, txt: 'Broncograma aéreo' });
      ach.push({ t: 'seta', x: X(S, 0.2) / W, y: Y(S.pk) / H, dx: S.s * 0.05, dy: 0.14, txt: 'Cúpula apagada (sinal da silhueta)' });
    }
    // derrame pleural: menisco no seio costofrênico
    for (const dr of o.derrame || []) {
      const S = L[dr.lado], k = dr.lado, a = dr.alt;
      const [dl, dc] = camada(W, H);
      dc.save();
      dc.clip(hemi[k]);
      // derrame volumoso (hemotórax): a opacidade sobe também junto ao mediastino e apaga a cúpula
      const grande = Math.max(0, a - 0.08);
      const topoLat = S.cp - a, topoMed = S.pk + 0.01 - grande * 0.8;
      dc.fillStyle = cz(grande ? 0.62 : 0.5);
      dc.beginPath();
      dc.moveTo(X(S, 0.41), Y(topoLat));
      if (grande) {
        // menisco largo: alto junto à parede, descendo em curva até o mediastino (atrás do coração)
        dc.bezierCurveTo(X(S, 0.33), Y(topoLat + 0.03), X(S, 0.22), Y(topoMed + 0.045), X(S, 0.05), Y(topoMed + 0.06));
        dc.lineTo(X(S, 0.05), H);
      } else {
        dc.bezierCurveTo(X(S, 0.36), Y(topoLat + a * 0.45), X(S, 0.28), Y(topoMed + 0.006), X(S, 0.12), Y(topoMed + 0.02));
        dc.lineTo(X(S, 0.12), H);
      }
      dc.lineTo(X(S, 0.42), H);
      dc.closePath(); dc.fill();
      dc.restore();
      desfoca(dl, grande ? 3 : 2);
      // 'lighten': o derrame só clareia o que é mais escuro que ele (o coração continua por cima)
      c.save(); c.globalCompositeOperation = 'lighten'; c.drawImage(dl, 0, 0); c.restore();
      if (!dr.semRotulo) ach.push({ t: 'seta', x: X(S, 0.355) / W, y: Y(S.cp - a * 0.45) / H, dx: S.s * 0.06, dy: -0.2, txt: `Derrame pleural ${k === 'D' ? 'à direita' : 'à esquerda'}: seio costofrênico velado (menisco)` });
    }
    // edema: asa de borboleta peri-hilar + linhas B de Kerley
    if (o.edema) {
      const [el, ec] = camada(W, H);
      for (const k of ['D', 'E']) {
        const S = L[k];
        ec.save(); ec.clip(hemi[k]);
        for (let i = 0; i < 110; i++) {
          const a = r(-1.3, 1.4), d = (0.45 + Math.abs(gauss()) * 0.9) * W * 0.085;
          const x = hilo[k][0] + S.s * Math.cos(a) * d, y = hilo[k][1] + Math.sin(a) * d * 1.25 + H * 0.025;
          bolha(ec, x, y, W * r(0.035, 0.07), 1, 0.09);
        }
        ec.restore();
      }
      ec.globalCompositeOperation = 'destination-out';
      ec.fill(corPath);
      desfoca(el, 3);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.45; c.drawImage(el, 0, 0); c.restore();
      ach.push({ t: 'circ', x: 0.5, y: 0.43, rx: 0.3, ry: 0.11, txt: 'Opacidades peri-hilares bilaterais ("asa de borboleta")' });
    }
    if (o.kerley) {
      c.save();
      c.strokeStyle = cz(0.8, 0.5);
      c.lineWidth = 1.8;
      for (const k of ['D', 'E']) {
        const S = L[k];
        c.save(); c.clip(hemi[k]);
        for (let i = 0; i < 8; i++) {
          const v = S.cp - 0.11 - i * 0.017, du = largura(v) - 0.002;
          c.beginPath(); c.moveTo(X(S, du), Y(v)); c.lineTo(X(S, du - r(0.025, 0.045)), Y(v + r(-0.002, 0.002))); c.stroke();
        }
        c.restore();
      }
      c.restore();
      ach.push({ t: 'seta', x: X(L.D, 0.36) / W, y: Y(L.D.cp - 0.15) / H, dx: 0.12, dy: -0.12, txt: 'Linhas B de Kerley' });
    }
    if (o.cefal) ach.push({ t: 'seta', x: X(L.E, 0.18) / W, y: 0.24, dx: 0.12, dy: -0.1, txt: 'Cefalização da trama vascular' });
    if (o.cardio) {
      const y = Y(pkE - 0.03);
      ach.push({ t: 'linha', x1: 0.5 - rB + desv, y1: y / H, x2: 0.5 + lB + desv, y2: y / H, txt: 'Cardiomegalia (índice cardiotorácico > 0,5)' });
    }
    // pneumotórax: linha pleural visceral, sem trama por fora
    if (pnx) {
      const S = L[pnx.lado], k = pnx.lado;
      c.save();
      c.beginPath(); c.rect(0, 0, W, Y(S.cp - 0.06)); c.clip();
      c.strokeStyle = cz(0.62, 0.85);
      c.lineWidth = 1.3;
      c.stroke(pulm[k]);
      c.restore();
      const col = S.col;
      const ap = [col.c[0] + (X(S, 0.2, false) - col.c[0]) * col.kx, col.c[1] + (Y(0.104) - col.c[1]) * col.ky];
      const latx = col.c[0] + (X(S, 0.389) - col.c[0]) * col.kx;
      if (tensao) {
        ach.push({ t: 'seta', x: (col.c[0] + S.s * W * 0.05) / W, y: col.c[1] / H, dx: S.s * 0.12, dy: -0.16, txt: 'Pulmão colapsado junto ao hilo' });
        ach.push({ t: 'seta', x: X(S, 0.3) / W, y: 0.36, dx: S.s * -0.02, dy: -0.2, txt: 'Hemitórax hipertransparente, sem trama' });
        ach.push({ t: 'seta', x: (0.5 + desv) , y: 0.25, dx: -S.s * 0.16, dy: -0.12, txt: 'Traqueia e mediastino desviados' });
        ach.push({ t: 'seta', x: X(S, 0.25) / W, y: Y(S.pk + 0.005) / H, dx: S.s * 0.02, dy: 0.12, txt: 'Cúpula rebaixada e retificada' });
      } else {
        ach.push({ t: 'seta', x: ap[0] / W, y: ap[1] / H, dx: -S.s * 0.04, dy: 0.17, txt: 'Linha pleural visceral' });
        ach.push({ t: 'linha', x1: ap[0] / W, y1: 0.104, x2: ap[0] / W, y2: ap[1] / H, txt: 'Ápice a ~4 cm da cúpula' });
        ach.push({ t: 'seta', x: (latx + S.s * W * 0.028) / W, y: 0.47, dx: S.s * 0.06, dy: 0.2, txt: 'Sem trama vascular por fora da linha' });
      }
    }
    if (hiper) {
      ach.push({ t: 'seta', x: X(L.D, 0.22) / W, y: Y(L.D.pk) / H, dx: 0.1, dy: 0.12, txt: 'Cúpulas rebaixadas e retificadas' });
      ach.push({ t: 'seta', x: X(L.E, 0.3) / W, y: 0.32, dx: 0.0, dy: -0.18, txt: hiper > 1 ? 'Hipertransparência; coração "em gota"' : 'Hipertransparência pulmonar' });
    }
    // ---- acabamento: grão, contraste e marcador de lado
    manchas(cv, 3, 0.05);
    grao(cv, 5, 1.05);
    c.save();
    c.fillStyle = cz(0.95);
    c.font = '700 30px Arial, sans-serif';
    c.textBaseline = 'top';
    c.fillText('D', W * 0.055, H * 0.035);
    c.restore();
    texto(c, 'PA · EM PÉ', W - 12, 12, 13, 'rgba(235,240,245,.85)', 'right');
    return { cv, ach };
  };

  // ================================================================ ossos (raio-X de membros e abdome)
  // osso longo: haste com as extremidades alargadas
  const ossoPath = (x1, y1, x2, y2, w, e1 = 1.5, e2 = 1.4) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    const meia = t => {
      const a = Math.max(0, 1 - t / 0.2), b = Math.max(0, 1 - (1 - t) / 0.2);
      return (w / 2) * (1 + (e1 - 1) * a * a + (e2 - 1) * b * b);
    };
    const P = [], n = 12;
    for (let i = 0; i <= n; i++) { const t = i / n, h = meia(t); P.push([x1 + dx * t + nx * h, y1 + dy * t + ny * h]); }
    for (let i = n; i >= 0; i--) { const t = i / n, h = meia(t); P.push([x1 + dx * t - nx * h, y1 + dy * t - ny * h]); }
    return curva(P);
  };
  // pinta um osso: medular mais clara que o fundo, cortical brilhante
  const pintaOsso = (c, path, dens = 1) => {
    c.fillStyle = cz(1, 0.5 * dens);
    c.fill(path);
    c.strokeStyle = cz(1, 0.95 * dens);
    c.lineWidth = 3.2;
    c.stroke(path);
  };
  const elipsePath = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; };

  // ================================================================ RAIO-X DE ABDOME
  // o: { obstr: true, empe: true }
  const rxAbdome = (o = {}) => {
    const W = 560, H = 680, ach = [];
    const cv = tela(W, H), c = cv.getContext('2d');
    c.fillStyle = cz(0.03);
    c.fillRect(0, 0, W, H);
    // partes moles: mais denso no centro
    const corpo = curva([[0.07, 0], [0.93, 0], [0.955, 0.3], [0.95, 0.62], [0.9, 0.85], [0.83, 1.01], [0.17, 1.01], [0.1, 0.85], [0.05, 0.62], [0.045, 0.3]].map(p => [p[0] * W, p[1] * H]));
    const g = c.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.55);
    g.addColorStop(0, cz(0.6)); g.addColorStop(0.75, cz(0.53)); g.addColorStop(1, cz(0.42));
    c.fillStyle = g;
    c.fill(corpo);
    // gordura pré-peritoneal nos flancos
    c.strokeStyle = cz(0.36, 0.6);
    c.lineWidth = 5;
    for (const u of [0.115, 0.885]) { c.beginPath(); c.moveTo(u * W, H * 0.3); c.quadraticCurveTo((u < 0.5 ? u - 0.01 : u + 0.01) * W, H * 0.55, (u < 0.5 ? u + 0.03 : u - 0.03) * W, H * 0.78); c.stroke(); }
    // fígado no hipocôndrio direito (esquerda da tela)
    c.fillStyle = cz(0.66, 0.6);
    c.fill(curva([[0.06, 0], [0.5, 0], [0.42, 0.12], [0.3, 0.27], [0.14, 0.34], [0.06, 0.3]].map(p => [p[0] * W, p[1] * H])));
    // bases pulmonares e cúpulas (incidência em pé)
    if (o.empe) {
      c.fillStyle = cz(0.2);
      for (const [a, b] of [[0.08, 0.46], [0.54, 0.92]]) {
        c.beginPath(); c.moveTo(a * W, 0); c.lineTo(b * W, 0); c.lineTo(b * W, H * 0.02);
        c.quadraticCurveTo(((a + b) / 2) * W, H * -0.03, a * W, H * 0.045); c.closePath(); c.fill();
      }
    }
    // psoas
    c.strokeStyle = cz(0.42, 0.55);
    c.lineWidth = 3;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo((0.5 + s * 0.06) * W, H * 0.18); c.lineTo((0.5 + s * 0.17) * W, H * 0.68); c.stroke(); }
    desfoca(cv, 1);
    // ---- gases
    const [gl, gc] = camada(W, H);
    gc.lineCap = 'round';
    gc.lineJoin = 'round';
    const val = []; // válvulas coniventes: [path, larg]
    const alca = (pts, d, nivel) => {
      const path = curva(pts.map(p => [p[0] * W, p[1] * H]), false);
      gc.save();
      if (nivel != null) { gc.beginPath(); gc.rect(0, 0, W, nivel * H); gc.clip(); }
      gc.strokeStyle = cz(1);
      gc.lineWidth = d * W;
      gc.stroke(path);
      gc.restore();
      val.push([path, d * W, nivel]);
    };
    if (o.obstr) {
      if (o.empe) {
        // alças em "U" invertido: gás em cima, nível líquido plano, em alturas diferentes (em escada)
        const alcas = [[0.27, 0.3, 0.2], [0.5, 0.27, 0.16], [0.6, 0.38, 0.2], [0.33, 0.43, 0.18], [0.5, 0.51, 0.2], [0.24, 0.56, 0.15], [0.42, 0.62, 0.17], [0.64, 0.6, 0.15]];
        for (const [u, v, l] of alcas) alca([[u, v + 0.035], [u + 0.01, v + 0.005], [u + l / 2, v - 0.012], [u + l - 0.01, v + 0.005], [u + l, v + 0.035]], 0.062, v + 0.018);
        ach.push({ t: 'seta', x: 0.6, y: 0.528, dx: 0.22, dy: 0.17, txt: 'Níveis hidroaéreos em escada' });
        ach.push({ t: 'seta', x: 0.37, y: 0.29, dx: -0.1, dy: -0.18, txt: 'Alças de delgado dilatadas (~4 cm)' });
      } else {
        const segs = [[[0.28, 0.3], [0.5, 0.28], [0.72, 0.31]], [[0.7, 0.4], [0.5, 0.385], [0.3, 0.41]], [[0.27, 0.49], [0.5, 0.47], [0.7, 0.5]], [[0.69, 0.585], [0.5, 0.57], [0.33, 0.59]]];
        for (const sg of segs) alca(sg, 0.065, null);
        ach.push({ t: 'seta', x: 0.5, y: 0.47, dx: 0.28, dy: -0.22, txt: 'Alças de delgado dilatadas e empilhadas, com válvulas coniventes' });
      }
      ach.push({ t: 'circ', x: 0.5, y: 0.84, rx: 0.1, ry: 0.06, txt: 'Sem gás no reto' });
      // bolha gástrica
      gc.fillStyle = cz(1);
      if (o.empe) { gc.beginPath(); gc.ellipse(W * 0.7, H * 0.12, W * 0.08, H * 0.05, 0, Math.PI, 0); gc.fill(); }
    } else {
      // distribuição habitual: gás no cólon e no reto, com haustrações
      const colon = [[0.24, 0.66], [0.22, 0.5], [0.24, 0.32], [0.33, 0.27], [0.5, 0.32], [0.66, 0.27], [0.77, 0.3], [0.79, 0.46], [0.77, 0.62], [0.68, 0.72], [0.56, 0.74], [0.5, 0.82]];
      const pc = curva(colon.map(p => [p[0] * W, p[1] * H]), false);
      gc.save();
      gc.setLineDash([22, 14, 30, 18, 12, 24]);
      gc.strokeStyle = cz(1, 0.85);
      gc.lineWidth = W * 0.05;
      gc.stroke(pc);
      gc.restore();
      // haustros: pregas incompletas
      gc.save();
      gc.globalCompositeOperation = 'destination-out';
      gc.strokeStyle = cz(1, 0.7);
      gc.lineWidth = 2.5;
      gc.setLineDash([3, 15]);
      gc.lineWidth = W * 0.032;
      gc.stroke(pc);
      gc.restore();
      gc.fillStyle = cz(1, 0.9);
      elipse(gc, W * 0.5, H * 0.85, W * 0.04, H * 0.03); gc.fill();
      gc.beginPath(); gc.ellipse(W * 0.68, H * 0.13, W * 0.06, H * 0.035, 0, 0, Math.PI * 2); gc.fill();
      // fezes: gás mosqueado no ceco
      for (let i = 0; i < 26; i++) { gc.fillStyle = cz(1, r(0.4, 0.8)); elipse(gc, W * r(0.2, 0.28), H * r(0.56, 0.7), r(2, 5), r(2, 5)); gc.fill(); }
    }
    // válvulas coniventes cruzando toda a luz da alça
    gc.globalCompositeOperation = 'destination-out';
    for (const [path, d, nivel] of val) {
      gc.save();
      if (nivel != null) { gc.beginPath(); gc.rect(0, 0, W, nivel * H); gc.clip(); }
      gc.setLineDash([2, 6.5]);
      gc.strokeStyle = cz(1, 0.5);
      gc.lineWidth = d * 0.97;
      gc.lineCap = 'butt';
      gc.stroke(path);
      gc.restore();
    }
    gc.globalCompositeOperation = 'source-over';
    desfoca(gl, 1);
    c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.68; c.drawImage(gl, 0, 0); c.restore();
    c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = cz(0.03); c.fillRect(0, 0, W, H); c.restore();
    // ---- ossos: coluna lombar, costelas baixas, pelve e fêmures
    const [ol, oc] = camada(W, H);
    for (let i = 0; i < 5; i++) {
      const y = H * (0.13 + i * 0.105), x = W * 0.5;
      const corpoV = new Path2D(); corpoV.roundRect(x - W * 0.065, y, W * 0.13, H * 0.078, 9);
      pintaOsso(oc, corpoV, 0.85);
      pintaOsso(oc, elipsePath(x - W * 0.042, y + H * 0.03, 7, 10), 0.8);
      pintaOsso(oc, elipsePath(x + W * 0.042, y + H * 0.03, 7, 10), 0.8);
      const tr = new Path2D(); tr.roundRect(x - W * (0.15 - i * 0.004), y + H * 0.028, W * (0.3 - i * 0.008), H * 0.02, 6);
      pintaOsso(oc, tr, 0.45);
      pintaOsso(oc, elipsePath(x, y + H * 0.045, 6, 13), 0.7);
    }
    // costelas baixas
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const p = curva([[0.5 + s * 0.08, 0.06 + i * 0.06], [0.5 + s * 0.25, 0.05 + i * 0.07], [0.5 + s * 0.4, 0.16 + i * 0.08]].map(q => [q[0] * W, q[1] * H]), false);
      oc.strokeStyle = cz(1, 0.55); oc.lineWidth = 11; oc.stroke(p);
    }
    // pelve: asas do ilíaco, sacro, ramos do púbis, cabeças femorais
    for (const s of [-1, 1]) {
      const Q = q => [(0.5 + s * q[0]) * W, q[1] * H];
      pintaOsso(oc, curva([[0.075, 0.72], [0.13, 0.655], [0.26, 0.622], [0.365, 0.655], [0.37, 0.7], [0.32, 0.78], [0.29, 0.85, 1], [0.2, 0.845], [0.12, 0.8], [0.085, 0.77]].map(Q)), 0.62);
      // linha arqueada (borda da pelve menor)
      oc.strokeStyle = cz(1, 0.7); oc.lineWidth = 3;
      oc.stroke(curva([[0.07, 0.75], [0.14, 0.8], [0.2, 0.86], [0.2, 0.92]].map(Q), false));
      // ramos do púbis com o forame obturado
      const ramo = curva([[0.27, 0.87], [0.14, 0.9], [0.02, 0.93], [0.02, 0.99], [0.13, 1.0], [0.22, 0.99]].map(Q));
      pintaOsso(oc, ramo, 0.55);
      oc.save(); oc.globalCompositeOperation = 'destination-out'; oc.fillStyle = cz(1, 0.85);
      elipse(oc, ...Q([0.12, 0.95]), W * 0.045, H * 0.03); oc.fill(); oc.restore();
      // cabeça e colo do fêmur no acetábulo
      pintaOsso(oc, elipsePath(...Q([0.29, 0.915]), W * 0.062, H * 0.052), 0.95);
      pintaOsso(oc, ossoPath(...Q([0.3, 0.93]), ...Q([0.4, 1.05]), W * 0.07, 1, 1.2), 0.85);
    }
    pintaOsso(oc, curva([[0.43, 0.675], [0.57, 0.675], [0.55, 0.8], [0.5, 0.875], [0.45, 0.8]].map(q => [q[0] * W, q[1] * H])), 0.7);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { oc.save(); oc.globalCompositeOperation = 'destination-out'; oc.fillStyle = cz(1, 0.5); elipse(oc, W * (0.5 + s * 0.03), H * (0.71 + i * 0.045), 5, 5); oc.fill(); oc.restore(); }
    desfoca(ol, 1);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.27; c.drawImage(ol, 0, 0); c.restore();
    manchas(cv, 3, 0.06);
    grao(cv, 5, 1.03);
    c.fillStyle = cz(0.95);
    c.font = '700 30px Arial, sans-serif';
    c.textBaseline = 'top';
    c.fillText('D', W * 0.05, H * 0.04);
    texto(c, o.empe ? 'ABDOME · EM PÉ' : 'ABDOME · DECÚBITO', W - 12, 12, 13, 'rgba(235,240,245,.85)', 'right');
    return { cv, ach };
  };

  // ================================================================ RAIO-X DE MEMBROS
  // o: { regiao: 'mao' | 'tornozelo', perfil, colles, edema }
  const rxMembro = (o = {}) => {
    const W = 520, H = 680, ach = [];
    const cv = tela(W, H), c = cv.getContext('2d');
    c.fillStyle = cz(0.02);
    c.fillRect(0, 0, W, H);
    const P = (u, v) => [u * W, v * H];
    const [ml, mc] = camada(W, H); // partes moles
    const [ol, oc] = camada(W, H); // ossos
    const osso = (a, b, w, e1, e2, d) => { const p = ossoPath(a[0] * W, a[1] * H, b[0] * W, b[1] * H, w * W, e1, e2); pintaOsso(oc, p, d); return p; };
    const carpo = (u, v, rx, ry, rot, d = 0.9) => pintaOsso(oc, elipsePath(u * W, v * H, rx * W, ry * H, rot), d);
    if (o.regiao === 'tornozelo') {
      // AP / mortise do tornozelo direito: fíbula (lateral) à esquerda da tela
      const perna = curva([[0.27, -0.02], [0.69, -0.02], [0.71, 0.45], [0.75, 0.66], [0.79, 0.8], [0.8, 1.02], [0.2, 1.02], [0.21, 0.8], o.edema ? [0.11, 0.7] : [0.23, 0.67], o.edema ? [0.15, 0.55] : [0.25, 0.45]].map(q => P(...q)));
      mc.fillStyle = cz(0.3);
      mc.fill(perna);
      if (o.edema) {
        bolha(mc, W * 0.2, H * 0.68, W * 0.13, 0.42, 0.7);
        ach.push({ t: 'seta', x: 0.15, y: 0.66, dx: -0.02, dy: -0.25, txt: 'Aumento de partes moles na face lateral' });
      }
      // tíbia com o pilão e o maléolo medial
      const tib = curva([[0.41, -0.02], [0.6, -0.02], [0.605, 0.36], [0.64, 0.5], [0.66, 0.585], [0.655, 0.69], [0.625, 0.7], [0.608, 0.64], [0.585, 0.612], [0.5, 0.602], [0.41, 0.608], [0.35, 0.6], [0.352, 0.5], [0.395, 0.36]].map(q => P(...q)));
      pintaOsso(oc, tib, 0.95);
      // fíbula, mais longa que o maléolo medial
      const fib = curva([[0.3, -0.02], [0.345, -0.02], [0.35, 0.42], [0.375, 0.55], [0.37, 0.66], [0.34, 0.75], [0.302, 0.735], [0.292, 0.63], [0.305, 0.52], [0.305, 0.42]].map(q => P(...q)));
      pintaOsso(oc, fib, 0.95);
      // tálus com a cúpula no encaixe; espaço articular regular em volta
      const tal = curva([[0.385, 0.645], [0.43, 0.623], [0.5, 0.616], [0.575, 0.624], [0.598, 0.648], [0.6, 0.7], [0.575, 0.775], [0.43, 0.79], [0.385, 0.745], [0.378, 0.69]].map(q => P(...q)));
      pintaOsso(oc, tal, 0.95);
      // calcâneo e retropé sobrepostos
      pintaOsso(oc, curva([[0.35, 0.8], [0.62, 0.79], [0.7, 0.88], [0.66, 1.02], [0.33, 1.02], [0.3, 0.9]].map(q => P(...q))), 0.55);
      pintaOsso(oc, elipsePath(W * 0.62, H * 0.83, W * 0.06, H * 0.04, 0.3), 0.5);
      ach.push({ t: 'circ', x: 0.48, y: 0.635, rx: 0.17, ry: 0.06, txt: 'Mortise preservada: espaço articular simétrico' });
      ach.push({ t: 'seta', x: 0.33, y: 0.72, dx: -0.02, dy: 0.19, txt: 'Maléolo lateral íntegro' });
      ach.push({ t: 'seta', x: 0.645, y: 0.68, dx: 0.12, dy: 0.18, txt: 'Maléolo medial íntegro' });
    } else if (o.perfil) {
      // perfil do punho: dorso à direita da tela
      const ang = o.colles ? 0.3 : 0; // angulação dorsal do fragmento distal
      const fx = [0.5, 0.74]; // altura do traço de fratura
      const rot = (q, a) => { const dx = q[0] - fx[0], dy = q[1] - fx[1]; return [fx[0] + dx * Math.cos(a) - dy * Math.sin(a) * 0.8, fx[1] + dx * Math.sin(a) * 1.2 + dy * Math.cos(a)]; };
      const dist = q => (o.colles ? rot([q[0] + 0.0, q[1]], ang) : q);
      const desl = o.colles ? 0.035 : 0;
      const silh = [[0.33, 1.02], [0.36, 0.78], [0.36, 0.7], [0.33, 0.55], [0.36, 0.3], [0.42, -0.02], [0.66, -0.02], [0.64, 0.3], [0.66, 0.55], [0.64, 0.72], [0.66, 0.82], [0.68, 1.02]];
      mc.fillStyle = cz(0.3);
      mc.fill(curva(silh.map(q => (q[1] < 0.74 ? dist([q[0] + desl * (0.74 - q[1]) * 3 * 0, q[1]]) : q)).map(q => P(q[0] + (q[1] < 0.74 ? desl : 0), q[1]))));
      // rádio e ulna superpostos
      osso([0.5, 1.03], [0.5, 0.75], 0.15, 1, 1.05, 0.9);
      osso([0.53, 1.03], [0.535, 0.78], 0.08, 1, 1.1, 0.6);
      // fragmento distal do rádio e carpo
      const frag = [[0.42, 0.75], [0.58, 0.75], [0.6, 0.7], [0.56, 0.675], [0.44, 0.67], [0.41, 0.7]].map(q => { const z = dist(q); return P(z[0] + desl, z[1]); });
      pintaOsso(oc, curva(frag), 0.95);
      // semilunar (crescente) encaixado no rádio, capitato acima, demais ossos do carpo sobrepostos
      const carp = [[0.42, 0.665], [0.5, 0.655], [0.585, 0.665], [0.6, 0.6], [0.575, 0.54], [0.5, 0.52], [0.43, 0.54], [0.4, 0.6]].map(q => { const z = dist(q); return P(z[0] + desl, z[1]); });
      pintaOsso(oc, curva(carp), 0.6);
      const lun = [[0.44, 0.66], [0.5, 0.672], [0.56, 0.66], [0.55, 0.625], [0.5, 0.635], [0.45, 0.625]].map(q => { const z = dist(q); return P(z[0] + desl, z[1]); });
      pintaOsso(oc, curva(lun), 0.8);
      const cm = dist([0.5, 0.575]);
      pintaOsso(oc, elipsePath(W * (cm[0] + desl), H * cm[1], W * 0.05, H * 0.035, ang), 0.75);
      for (let i = 0; i < 3; i++) {
        const a = dist([0.48 + i * 0.012, 0.49]), b = dist([0.47 + i * 0.02, 0.2]);
        osso([a[0] + desl, a[1]], [b[0] + desl, b[1]], 0.05, 1.3, 1.35, 0.55);
      }
      if (o.colles) {
        oc.save(); oc.globalCompositeOperation = 'destination-out';
        oc.strokeStyle = cz(1, 0.85); oc.lineWidth = 3.5;
        oc.beginPath(); oc.moveTo(W * 0.42, H * 0.752); oc.lineTo(W * 0.5, H * 0.745); oc.lineTo(W * 0.58, H * 0.755); oc.stroke();
        oc.restore();
        ach.push({ t: 'seta', x: 0.59, y: 0.7, dx: 0.2, dy: -0.06, txt: 'Fragmento distal angulado para o dorso ("dorso de garfo")' });
        ach.push({ t: 'seta', x: 0.43, y: 0.752, dx: -0.2, dy: 0.12, txt: 'Traço de fratura do rádio distal' });
      }
    } else {
      // mão e punho direitos em PA: polegar à esquerda da tela
      const silh = [[0.32, 1.02], [0.33, 0.8], [0.25, 0.66], [0.13, 0.5], [0.1, 0.42], [0.15, 0.4], [0.26, 0.52], [0.3, 0.47], [0.3, 0.24], [0.33, 0.07], [0.38, 0.065], [0.41, 0.24],
        [0.43, 0.04], [0.49, 0.03], [0.51, 0.24], [0.54, 0.06], [0.6, 0.06], [0.61, 0.26], [0.66, 0.13], [0.71, 0.14], [0.7, 0.33], [0.72, 0.5], [0.7, 0.66], [0.68, 0.8], [0.68, 1.02]];
      mc.fillStyle = cz(0.3);
      mc.fill(curva(silh.map(q => P(...q))));
      // rádio (lado do polegar) e ulna
      const desl = o.colles ? -0.012 : 0;
      osso([0.42, 1.03], [0.42, 0.83], 0.13, 1, 1, 0.9);
      const rad = curva([[0.355 + desl, 0.82], [0.48 + desl, 0.82], [0.5 + desl, 0.76], [0.48 + desl, 0.725], [0.4 + desl, 0.71], [0.33 + desl, 0.7], [0.34 + desl, 0.76]].map(q => P(...q)));
      pintaOsso(oc, rad, 0.95);
      osso([0.6, 1.03], [0.6, 0.76], 0.085, 1, 1.25, 0.9);
      // estiloide ulnar
      pintaOsso(oc, curva([[0.585, 0.745], [0.63, 0.745], [0.625, 0.72], [0.615, 0.705]].map(q => P(...q))), 0.85);
      // carpo: fileira proximal e distal
      carpo(0.385, 0.68, 0.05, 0.026, -0.6); carpo(0.47, 0.685, 0.04, 0.025, 0); carpo(0.55, 0.69, 0.035, 0.024, 0.3); carpo(0.59, 0.67, 0.02, 0.018, 0);
      carpo(0.36, 0.635, 0.035, 0.024, -0.4); carpo(0.42, 0.63, 0.025, 0.022, 0); carpo(0.49, 0.625, 0.034, 0.035, 0); carpo(0.56, 0.63, 0.033, 0.03, 0.2);
      // metacarpos e falanges
      const dedos = [[0.42, 0.59, 0.39, 0.38, 0.36, 0.25, 0.35, 0.16, 0.345, 0.09], [0.49, 0.585, 0.47, 0.37, 0.465, 0.23, 0.465, 0.13, 0.465, 0.055],
        [0.555, 0.59, 0.56, 0.38, 0.57, 0.25, 0.575, 0.15, 0.578, 0.08], [0.6, 0.6, 0.64, 0.42, 0.665, 0.3, 0.68, 0.22, 0.688, 0.16]];
      for (const d of dedos) {
        osso([d[0], d[1]], [d[2], d[3]], 0.042, 1.35, 1.4, 0.85);
        osso([d[2], d[3] - 0.012], [d[4], d[5]], 0.036, 1.4, 1.3, 0.85);
        osso([d[4], d[5] - 0.01], [d[6], d[7]], 0.03, 1.4, 1.3, 0.85);
        osso([d[6], d[7] - 0.008], [d[8], d[9]], 0.026, 1.4, 1.5, 0.85);
      }
      osso([0.35, 0.62], [0.26, 0.53], 0.042, 1.4, 1.4, 0.85);
      osso([0.25, 0.515], [0.19, 0.46], 0.036, 1.4, 1.3, 0.85);
      osso([0.18, 0.45], [0.14, 0.415], 0.03, 1.4, 1.5, 0.85);
      if (o.colles) {
        // traço transverso a ~2,5 cm da articulação, com impactação; estiloide ulnar destacado
        oc.save(); oc.globalCompositeOperation = 'destination-out';
        oc.strokeStyle = cz(1, 0.9); oc.lineWidth = 3.5;
        oc.beginPath(); oc.moveTo(W * 0.35, H * 0.805); oc.lineTo(W * 0.41, H * 0.8); oc.lineTo(W * 0.45, H * 0.81); oc.lineTo(W * 0.49, H * 0.803); oc.stroke();
        oc.lineWidth = 3;
        oc.beginPath(); oc.moveTo(W * 0.59, H * 0.738); oc.lineTo(W * 0.632, H * 0.742); oc.stroke();
        oc.restore();
        oc.strokeStyle = cz(1, 0.7); oc.lineWidth = 3;
        oc.beginPath(); oc.moveTo(W * 0.36, H * 0.82); oc.lineTo(W * 0.48, H * 0.818); oc.stroke();
        ach.push({ t: 'seta', x: 0.36, y: 0.805, dx: -0.2, dy: 0.1, txt: 'Fratura extra-articular do rádio distal' });
        ach.push({ t: 'seta', x: 0.618, y: 0.735, dx: 0.2, dy: 0.06, txt: 'Fratura do estiloide ulnar' });
      }
    }
    desfoca(ml, 2);
    c.drawImage(ml, 0, 0);
    texturiza(ol, 2.5, 0.075);
    suaviza(ol, 1.5);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.62; c.drawImage(ol, 0, 0); c.restore();
    grao(cv, 4, 1.05);
    c.fillStyle = cz(0.95);
    c.font = '700 30px Arial, sans-serif';
    c.textBaseline = 'top';
    c.fillText('D', W * 0.06, H * 0.035);
    texto(c, o.regiao === 'tornozelo' ? 'TORNOZELO · AP (MORTISE)' : o.perfil ? 'PUNHO · PERFIL' : 'MÃO E PUNHO · PA', W - 12, 12, 13, 'rgba(235,240,245,.85)', 'right');
    return { cv, ach };
  };

  // ================================================================ anotações dos achados
  // desenhadas por cima da imagem, no tamanho em que ela aparece
  const anota = (c, ach, W, H) => {
    const s = Math.max(0.7, Math.min(1.6, W / 560));
    const fonte = Math.round(15 * s);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const cor = '#ffd84d';
    const rotulo = (txt, x, y, alinha) => {
      c.font = `600 ${fonte}px Inter, Arial, sans-serif`;
      const maxw = W * 0.42, linhas = [];
      let lin = '';
      for (const p of txt.split(' ')) {
        const t = lin ? lin + ' ' + p : p;
        if (c.measureText(t).width > maxw && lin) { linhas.push(lin); lin = p; } else lin = t;
      }
      linhas.push(lin);
      const lh = fonte * 1.25, w = Math.max(...linhas.map(l => c.measureText(l).width)) + 12, h = linhas.length * lh + 8;
      let bx = alinha === 'right' ? x - w : alinha === 'center' ? x - w / 2 : x;
      let by = y - h / 2;
      bx = lim(bx, 4, W - w - 4); by = lim(by, 4, H - h - 4);
      c.fillStyle = 'rgba(8,10,14,0.78)';
      c.beginPath(); c.roundRect(bx, by, w, h, 6); c.fill();
      c.fillStyle = cor;
      c.textBaseline = 'top';
      c.textAlign = 'left';
      linhas.forEach((l, i) => c.fillText(l, bx + 6, by + 4 + i * lh));
    };
    for (const a of ach) {
      c.strokeStyle = cor;
      c.fillStyle = cor;
      c.lineWidth = 2.4 * s;
      c.shadowColor = 'rgba(0,0,0,.8)';
      c.shadowBlur = 3;
      if (a.t === 'seta') {
        const x = a.x * W, y = a.y * H, x0 = (a.x + a.dx) * W, y0 = (a.y + a.dy) * H;
        const ang = Math.atan2(y - y0, x - x0), cab = 11 * s;
        const xe = x - Math.cos(ang) * 4 * s, ye = y - Math.sin(ang) * 4 * s;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(xe, ye); c.stroke();
        c.beginPath(); c.moveTo(xe, ye);
        c.lineTo(xe - Math.cos(ang - 0.45) * cab, ye - Math.sin(ang - 0.45) * cab);
        c.lineTo(xe - Math.cos(ang + 0.45) * cab, ye - Math.sin(ang + 0.45) * cab);
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        rotulo(a.txt, x0 + (a.dx < 0 ? -6 : 6), y0, a.dx < -0.005 ? 'right' : a.dx > 0.005 ? 'left' : 'center');
      } else if (a.t === 'circ') {
        c.setLineDash([8 * s, 6 * s]);
        c.beginPath(); c.ellipse(a.x * W, a.y * H, a.rx * W, a.ry * H, 0, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        c.shadowBlur = 0;
        const em = a.y > 0.62;
        rotulo(a.txt, a.x * W, (a.y + (em ? -a.ry - 0.045 : a.ry + 0.045)) * H, 'center');
      } else if (a.t === 'linha') {
        const x1 = a.x1 * W, y1 = a.y1 * H, x2 = a.x2 * W, y2 = a.y2 * H;
        const ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * 7 * s, ny = Math.cos(ang) * 7 * s;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
        c.moveTo(x1 - nx, y1 - ny); c.lineTo(x1 + nx, y1 + ny);
        c.moveTo(x2 - nx, y2 - ny); c.lineTo(x2 + nx, y2 + ny);
        c.stroke();
        c.shadowBlur = 0;
        const vert = Math.abs(y2 - y1) > Math.abs(x2 - x1);
        if (vert) rotulo(a.txt, Math.max(x1, x2) + 12 * s, (y1 + y2) / 2, 'left');
        else rotulo(a.txt, (x1 + x2) / 2, Math.max(y1, y2) + 22 * s, 'center');
      }
    }
    c.restore();
  };

  // ================================================================ TOMOGRAFIA: utilidades
  const rotulosTC = (c, W, H, tit, janela, rodape) => {
    texto(c, tit, 10, 10, 13, 'rgba(230,236,242,.9)');
    texto(c, janela, W - 10, 10, 13, 'rgba(230,236,242,.9)', 'right');
    texto(c, 'D', 10, H / 2 - 8, 16, 'rgba(230,236,242,.9)', 'left', '700');
    texto(c, 'E', W - 10, H / 2 - 8, 16, 'rgba(230,236,242,.9)', 'right', '700');
    if (rodape) texto(c, rodape, 10, H - 24, 12, 'rgba(200,208,216,.8)');
  };
  // densificação da gordura: traves e névoa que só clareiam (não escurecem órgãos)
  const densifica = (c, W, H, cx, cy, raio, forca = 1) => {
    const [l, k] = camada(W, H);
    bolha(k, cx, cy, raio, 0.33, 0.55 * forca);
    k.strokeStyle = cz(0.36, 0.55 * forca);
    k.lineWidth = 1.6;
    for (let i = 0; i < 34; i++) {
      const a = r(0, Math.PI * 2), d = r(0.15, 1) * raio, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      const b = r(0, Math.PI);
      k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(b) * r(5, 14), y + Math.sin(b) * r(5, 14)); k.stroke();
    }
    suaviza(l, 1.5);
    c.save(); c.globalCompositeOperation = 'lighten'; c.drawImage(l, 0, 0); c.restore();
  };

  // ================================================================ TOMOGRAFIA DE CRÂNIO (sem contraste)
  // o: { nivel: 'ventriculos' | 'cisternas', extradural: true, desvio: 0.032, acmHiper: true, insula: true }
  const tcCranio = (o = {}) => {
    const S = 512, ach = [];
    const cv = tela(S, S), c = cv.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, S, S);
    const cist = o.nivel === 'cisternas';
    const CX = 0.5, CY = 0.52, RX = cist ? 0.335 : 0.355, RY = cist ? 0.405 : 0.43;
    const dv = o.desvio || 0;
    const P = (u, v) => [u * S, v * S];
    const ext = o.extradural ? { a0: Math.PI * 0.85, a1: Math.PI * 1.14, esp: 0.22 } : null; // lado D = esquerda da tela
    const fase = [r(0, 6), r(0, 6), r(0, 6)];
    const raio = (t, k) => k * (1 + 0.018 * Math.sin(3 * t + fase[0]) + 0.012 * Math.sin(5 * t + fase[1]));
    const cabeca = (k, extra) => {
      const pts = [];
      for (let i = 0; i < 90; i++) {
        const t = (i / 90) * Math.PI * 2;
        let kk = raio(t, k);
        if (extra) kk += extra(t);
        pts.push([(CX + Math.cos(t) * RX * kk) * S, (CY + Math.sin(t) * RY * kk * (Math.sin(t) > 0 ? 1.0 : 0.98)) * S]);
      }
      return curva(pts);
    };
    const bossa = t => { // hematoma subgaleal sobre a fratura
      if (!ext) return 0;
      const m = (ext.a0 + ext.a1) / 2, w = (ext.a1 - ext.a0) * 0.45, d = Math.abs(t - m);
      return d < w ? 0.06 * Math.cos((d / w) * Math.PI / 2) : 0;
    };
    // couro cabeludo, gordura, díploe
    c.fillStyle = cz(0.55); c.fill(cabeca(1.085, bossa));
    c.fillStyle = cz(0.16); c.fill(cabeca(1.062));
    c.fillStyle = cz(1); c.fill(cabeca(1.05));
    c.fillStyle = cz(0.8); c.fill(cabeca(1.032));
    c.fillStyle = cz(1); c.fill(cabeca(1.016));
    // espaço liquórico e parênquima
    c.fillStyle = cz(0.12); c.fill(cabeca(1.0));
    const [bl, bc] = camada(S, S);
    bc.fillStyle = cz(0.52);
    bc.fill(cabeca(0.985, t => 0.006 * Math.sin(t * 38 + fase[2])));
    // substância branca com dedos nos giros
    bc.fillStyle = cz(0.41);
    bc.fill(cabeca(0.84, t => 0.035 * Math.sin(t * 22 + fase[1]) + 0.015 * Math.sin(t * 41)));
    desfoca(bl, 1);
    c.drawImage(bl, 0, 0);
    // sulcos corticais (menos visíveis do lado comprimido)
    c.strokeStyle = cz(0.22);
    c.lineCap = 'round';
    for (let i = 0; i < 120; i++) {
      const t = r(0, Math.PI * 2);
      const comprimido = ext && t > ext.a0 - 0.25 && t < ext.a1 + 0.25;
      if (comprimido && rnd() < 0.85) continue;
      const k0 = raio(t, 0.985), k1 = k0 - r(0.04, 0.11);
      const x0 = CX + Math.cos(t) * RX * k0, y0 = CY + Math.sin(t) * RY * k0;
      const t2 = t + r(-0.05, 0.05);
      const x1 = CX + Math.cos(t2) * RX * k1, y1 = CY + Math.sin(t2) * RY * k1;
      c.lineWidth = r(1.1, 2);
      c.beginPath(); c.moveTo(x0 * S, y0 * S); c.quadraticCurveTo((x0 + x1) / 2 * S + r(-6, 6), (y0 + y1) / 2 * S + r(-6, 6), x1 * S, y1 * S); c.stroke();
    }
    // fissura inter-hemisférica com a foice
    const fiss = (y0, y1, xm) => {
      c.strokeStyle = cz(0.14); c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(CX * S, y0 * S); c.quadraticCurveTo(xm * S, ((y0 + y1) / 2) * S, xm * S, y1 * S); c.stroke();
      c.strokeStyle = cz(0.78); c.lineWidth = 1.3; c.stroke();
    };
    const ym = CY - RY * 0.985, yp = CY + RY * 0.985;
    if (cist) { fiss(ym, 0.37, CX); fiss(yp, 0.66, CX); }
    else { fiss(ym, 0.37, CX + dv * 0.6); fiss(yp, 0.7, CX + dv * 0.4); }
    const M = CX + dv; // linha média das estruturas profundas
    const lado = (s, pts, v, esc = 1) => {
      c.fillStyle = cz(v);
      c.fill(curva(pts.map(q => [(M + s * q[0] * esc) * S, q[1] * S, q[2]])));
    };
    if (!cist) {
      for (const s of [-1, 1]) {
        const comp = ext && s < 0 ? 0.55 : ext && s > 0 ? 1.12 : 1;
        // núcleos da base, tálamos e ínsula (cinzenta profunda)
        c.fillStyle = cz(0.5);
        elipse(c, (M + s * 0.072) * S, 0.425 * S, 0.03 * S, 0.042 * S); c.fill();
        elipse(c, (M + s * 0.15 * (ext && s < 0 ? 0.92 : 1)) * S, 0.49 * S, 0.038 * S, 0.068 * S, s * -0.25); c.fill();
        elipse(c, (M + s * 0.055) * S, 0.565 * S, 0.04 * S, 0.05 * S); c.fill();
        c.fillStyle = cz(0.52);
        elipse(c, (M + s * 0.215) * S, 0.48 * S, 0.012 * S, 0.075 * S, s * -0.12); c.fill();
        // fissura sylviana
        c.strokeStyle = cz(0.15); c.lineWidth = 3;
        c.beginPath(); c.moveTo((CX + s * RX * 0.99) * S, 0.47 * S); c.quadraticCurveTo((M + s * 0.27) * S, 0.465 * S, (M + s * 0.232) * S, 0.48 * S); c.stroke();
        // cornos frontais e átrios dos ventrículos laterais
        lado(s, [[0.011, 0.372], [0.042, 0.383], [0.058, 0.41], [0.05, 0.442], [0.026, 0.468], [0.011, 0.47]], 0.12, comp);
        lado(s, [[0.02, 0.6], [0.06, 0.598], [0.098, 0.63], [0.105, 0.68], [0.085, 0.72], [0.07, 0.695], [0.055, 0.655], [0.03, 0.635]], 0.12, comp);
        // plexo coroide calcificado
        c.fillStyle = cz(0.98);
        elipse(c, (M + s * 0.082 * comp) * S, 0.65 * S, 4, 5); c.fill();
      }
      // terceiro ventrículo e pineal
      c.fillStyle = cz(0.12);
      c.fillRect((M - 0.005) * S, 0.5 * S, 0.01 * S, 0.06 * S);
      c.fillStyle = cz(1);
      elipse(c, M * S, 0.605 * S, 3.5, 3.5); c.fill();
    } else {
      // cisterna suprasselar (estrela), fissuras sylvianas, mesencéfalo
      c.fillStyle = cz(0.11);
      c.fill(curva([[0.5, 0.415], [0.548, 0.445], [0.545, 0.5], [0.455, 0.5], [0.452, 0.445]].map(q => P(...q))));
      for (const s of [-1, 1]) {
        c.strokeStyle = cz(0.12); c.lineWidth = 6;
        c.beginPath(); c.moveTo((0.5 + s * 0.04) * S, 0.455 * S); c.quadraticCurveTo((0.5 + s * 0.13) * S, 0.43 * S, (0.5 + s * 0.235) * S, 0.445 * S); c.stroke();
        c.lineWidth = 3;
        c.beginPath(); c.moveTo((0.5 + s * 0.235) * S, 0.445 * S); c.lineTo((0.5 + s * 0.3) * S, 0.46 * S); c.stroke();
        // asa do esfenoide separando lobos frontal e temporal
        c.strokeStyle = cz(0.9, 0.9); c.lineWidth = 5;
        c.beginPath(); c.moveTo((0.5 + s * RX * 0.98) * S, 0.37 * S); c.quadraticCurveTo((0.5 + s * 0.27) * S, 0.38 * S, (0.5 + s * 0.22) * S, 0.395 * S); c.stroke();
        // corno temporal
        c.fillStyle = cz(0.13);
        elipse(c, (0.5 + s * 0.16) * S, 0.54 * S, 4, 9, s * 0.4); c.fill();
        // artéria cerebral média (M1) na fissura sylviana
        const hip = o.acmHiper && s > 0;
        c.strokeStyle = cz(hip ? 0.95 : 0.5); c.lineWidth = hip ? 4.2 : 2.6;
        c.beginPath(); c.moveTo((0.5 + s * 0.045) * S, 0.46 * S); c.quadraticCurveTo((0.5 + s * 0.12) * S, 0.437 * S, (0.5 + s * 0.2) * S, 0.444 * S); c.stroke();
        if (hip) ach.push({ t: 'seta', x: 0.63, y: 0.44, dx: 0.12, dy: -0.2, txt: 'ACM esquerda hiperdensa (trombo no M1)' });
      }
      // mesencéfalo com pedúnculos, aqueduto e cisternas em volta
      c.fillStyle = cz(0.12);
      elipse(c, 0.5 * S, 0.575 * S, 0.074 * S, 0.064 * S); c.fill();
      c.fillStyle = cz(0.48);
      c.fill(curva([[0.5, 0.535], [0.53, 0.515], [0.565, 0.54], [0.565, 0.6], [0.53, 0.63], [0.47, 0.63], [0.435, 0.6], [0.435, 0.54], [0.47, 0.515]].map(q => P(...q))));
      c.fillStyle = cz(0.12);
      elipse(c, 0.5 * S, 0.6 * S, 3, 3); c.fill();
      c.fillStyle = cz(0.12);
      elipse(c, 0.5 * S, 0.66 * S, 0.035 * S, 0.018 * S); c.fill();
    }
    // AVC: área sutil de hipodensidade na ínsula esquerda (ASPECTS 9)
    if (o.insula) {
      const [il, ic] = camada(S, S);
      ic.fillStyle = cz(0.34, 0.55);
      elipse(ic, (M + 0.205) * S, 0.48 * S, 0.035 * S, 0.06 * S, -0.12); ic.fill();
      desfoca(il, 3);
      c.drawImage(il, 0, 0);
      ach.push({ t: 'seta', x: 0.7, y: 0.48, dx: 0.12, dy: 0.22, txt: 'Discreto apagamento da ínsula esquerda (ASPECTS 9)' });
    }
    // hematoma extradural: lente biconvexa junto à tábua interna, com fratura e bossa por cima
    if (ext) {
      const pts = [], n = 24;
      for (let i = 0; i <= n; i++) {
        const t = ext.a0 + ((ext.a1 - ext.a0) * i) / n, k = raio(t, 1.0);
        pts.push([(CX + Math.cos(t) * RX * k) * S, (CY + Math.sin(t) * RY * k) * S]);
      }
      for (let i = n; i >= 0; i--) {
        const f = i / n, t = ext.a0 + (ext.a1 - ext.a0) * f, k = raio(t, 1.0) - ext.esp * Math.pow(Math.sin(Math.PI * f), 0.5);
        pts.push([(CX + Math.cos(t) * RX * k) * S, (CY + Math.sin(t) * RY * k) * S]);
      }
      const [hl, hc] = camada(S, S);
      hc.fillStyle = cz(0.88);
      hc.fill(curva(pts));
      hc.save(); hc.clip(curva(pts));
      for (let i = 0; i < 6; i++) bolha(hc, S * r(0.16, 0.24), S * r(0.42, 0.62), r(5, 10), 0.72, 0.6);
      hc.restore();
      suaviza(hl, 1.4);
      c.drawImage(hl, 0, 0);
      const tm = (ext.a0 + ext.a1) / 2 + 0.05;
      c.strokeStyle = cz(0.2); c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo((CX + Math.cos(tm) * RX * 1.0) * S, (CY + Math.sin(tm) * RY * 1.0) * S);
      c.lineTo((CX + Math.cos(tm + 0.02) * RX * 1.052) * S, (CY + Math.sin(tm + 0.02) * RY * 1.052) * S);
      c.stroke();
      const xm = CX + Math.cos(Math.PI) * RX * (1 - ext.esp * 0.5);
      ach.push({ t: 'seta', x: xm, y: CY + 0.05, dx: 0.1, dy: 0.3, txt: 'Hematoma extradural: lente biconvexa hiperdensa' });
      ach.push({ t: 'linha', x1: CX, y1: 0.43, x2: CX + dv, y2: 0.43, txt: `Desvio da linha média: ${Math.round(dv / 0.0053)} mm` });
      ach.push({ t: 'seta', x: CX + Math.cos(tm) * RX * 1.09, y: CY + Math.sin(tm) * RY * 1.09, dx: 0.02, dy: -0.34, txt: 'Traço de fratura e hematoma no couro cabeludo' });
      ach.push({ t: 'seta', x: CX - 0.045 + dv, y: 0.405, dx: 0.2, dy: -0.24, txt: 'Ventrículo direito comprimido' });
    }
    suaviza(cv, 1.25);
    grao(cv, 7, 1);
    rotulosTC(c, S, S, 'TC DE CRÂNIO · SEM CONTRASTE', 'W 80 · L 40', cist ? 'axial · nível das cisternas da base' : 'axial · nível dos ventrículos laterais');
    return { cv, ach };
  };

  // ================================================================ TOMOGRAFIA DE ABDOME
  // o: { nivel: 'sup' | 'panc' | 'renal' | 'inf' | 'pelve', contraste, fem, apendicite, calculoJUV, hidro,
  //      colecistite, pancreatite, esteatose, obstr, baco }
  const tcAbdome = (o = {}) => {
    const W = 600, H = 480, ach = [];
    const cv = tela(W, H), c = cv.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    const P = (u, v) => [u * W, v * H];
    const ct = o.contraste !== false, nv = o.nivel || 'renal';
    const V = {
      gord: 0.16, agua: 0.4, musc: 0.53, osso: 1,
      fig: ct ? (o.esteatose ? 0.45 : 0.67) : (o.esteatose ? 0.38 : 0.56), baco: ct ? 0.7 : 0.53,
      rim: ct ? 0.8 : 0.51, aorta: ct ? 0.84 : 0.5, cava: ct ? 0.73 : 0.5, panc: ct ? 0.6 : 0.5, alca: ct ? 0.64 : 0.52
    };
    const forma = (pts, v, k = c) => { k.fillStyle = cz(v); const p = curva(pts.map(q => P(q[0], q[1]))); k.fill(p); return p; };
    const circ = (u, v, rp, val, k = c) => { k.fillStyle = cz(val); elipse(k, u * W, v * H, rp, rp); k.fill(); };
    const oval = (u, v, rw, rh, val, rot = 0, k = c) => { k.fillStyle = cz(val); elipse(k, u * W, v * H, rw * W, rh * H, rot); k.fill(); };
    const larga = nv === 'pelve' || nv === 'inf';
    const contorno = [[0.5, 0.11], [0.68, 0.13], [0.84, 0.22], [0.93, 0.4], [0.94, 0.58], [0.88, 0.76], [0.72, 0.87], [0.5, 0.9], [0.28, 0.87], [0.12, 0.76], [0.06, 0.58], [0.07, 0.4], [0.16, 0.22], [0.32, 0.13]]
      .map(q => [0.5 + (q[0] - 0.5) * (larga ? 1.04 : 1), q[1]]);
    const esc = (k, dy = 0) => contorno.map(q => [0.5 + (q[0] - 0.5) * k, 0.52 + (q[1] - 0.52) * k + dy]);
    // pele, gordura subcutânea, parede muscular, gordura intra-abdominal
    forma(contorno, 0.52);
    forma(esc(0.985), V.gord);
    const parede = forma(esc(0.9), V.musc);
    forma(esc(0.865, 0.005), V.gord + 0.01);
    // linha alba
    c.fillStyle = cz(V.gord); c.fillRect(W * 0.49, H * 0.13, W * 0.02, H * 0.07);
    // musculatura posterior e psoas
    for (const s of [-1, 1]) {
      oval(0.5 + s * 0.085, 0.815, 0.06, 0.075, V.musc);
      if (nv !== 'pelve') oval(0.5 + s * 0.16, 0.76, 0.045, 0.05, V.musc * 0.98, s * 0.5);
      const ps = nv === 'sup' ? 0.018 : nv === 'panc' ? 0.026 : nv === 'renal' ? 0.034 : 0.042;
      if (nv !== 'pelve') oval(0.5 + s * (0.06 + ps), 0.7, ps, ps * 1.3, V.musc);
    }
    // vértebra (corpo, canal, elementos posteriores)
    const vy = nv === 'pelve' ? 0.8 : 0.725;
    const vertebra = (y, sacro) => {
      if (sacro) {
        forma([[0.4, y - 0.03], [0.5, y - 0.05], [0.6, y - 0.03], [0.66, y + 0.02], [0.6, y + 0.05], [0.5, y + 0.04], [0.4, y + 0.05], [0.34, y + 0.02]], 1);
        forma([[0.42, y - 0.015], [0.5, y - 0.033], [0.58, y - 0.015], [0.62, y + 0.018], [0.5, y + 0.025], [0.38, y + 0.018]], 0.84);
        circ(0.5, y + 0.07, 10, 0.42);
        return;
      }
      const arco = [[0.475, y + 0.05], [0.462, y + 0.08], [0.415, y + 0.082], [0.408, y + 0.1], [0.468, y + 0.118], [0.488, y + 0.135], [0.493, y + 0.19], [0.507, y + 0.19], [0.512, y + 0.135], [0.532, y + 0.118], [0.592, y + 0.1], [0.585, y + 0.082], [0.538, y + 0.08], [0.525, y + 0.05]];
      forma(arco, 0.95);
      circ(0.5, y + 0.093, 12, 0.42);
      circ(0.5, y, 33, 1);
      circ(0.5, y, 28, 0.86);
    };
    if (nv !== 'pelve' && nv !== 'inf') vertebra(vy);
    // costelas no andar superior
    if (nv === 'sup' || nv === 'panc') {
      for (const s of [-1, 1]) for (const [u, v] of [[0.43, 0.44], [0.415, 0.6], [0.36, 0.74], [0.27, 0.8], [0.4, 0.28]]) {
        oval(0.5 + s * u, v, 0.012, 0.022, 1, s * 0.6);
      }
    }
    // ---- órgãos por nível
    const delgado = lista => {
      for (const [u, v] of lista) {
        const rw = r(0.026, 0.042), rh = rw * r(0.8, 1.35), rot = r(0, 3);
        oval(u + r(-0.01, 0.01), v + r(-0.01, 0.01), rw, rh, V.alca, rot);
        oval(u, v, rw - 0.008, rh - 0.01, r(0.44, 0.5), rot);
        if (rnd() < 0.35) circ(u + r(-0.008, 0.008), v - rh * 0.4, r(2, 4), 0.03);
      }
      for (let i = 0; i < 16; i++) circ(r(0.32, 0.68), r(0.26, 0.5), r(1.5, 2.6), ct ? 0.78 : 0.5);
    };
    const vasos = (ay = 0.635) => {
      circ(0.537, ay, 14, V.aorta);
      oval(0.447, ay - 0.01, 0.026, 0.028, V.cava);
    };
    const estranha = [];
    if (nv === 'sup') {
      const fig = forma([[0.12, 0.3], [0.25, 0.2], [0.42, 0.18], [0.5, 0.22], [0.49, 0.3], [0.43, 0.37], [0.45, 0.5], [0.47, 0.6], [0.41, 0.72], [0.27, 0.77], [0.15, 0.69], [0.1, 0.5]], V.fig);
      if (ct) { c.save(); c.clip(fig); c.strokeStyle = cz(V.fig + 0.1, 0.9); c.lineCap = 'round'; for (const a of [3.0, 3.5, 2.5, 4.1]) arvore(c, W * 0.42, H * 0.5, a, 32, 7, 2, { enc: 0.8, abre: 0.45 }); c.restore(); }
      vasos(0.64);
      // estômago com ar anterior e nível
      forma([[0.53, 0.22], [0.66, 0.18], [0.78, 0.25], [0.77, 0.41], [0.65, 0.47], [0.55, 0.41]], 0.6);
      const luz = forma([[0.555, 0.235], [0.66, 0.2], [0.76, 0.265], [0.75, 0.4], [0.65, 0.445], [0.57, 0.395]], 0.43);
      c.save(); c.clip(luz);
      c.fillStyle = cz(0); c.fillRect(0, 0, W, H * 0.275);
      c.restore();
      const baco = forma([[0.75, 0.47], [0.84, 0.4], [0.9, 0.5], [0.88, 0.66], [0.8, 0.74], [0.74, 0.68], [0.77, 0.58]], V.baco);
      oval(0.35, 0.7, 0.032, 0.05, V.rim); oval(0.665, 0.69, 0.032, 0.05, V.rim);
      // pilares do diafragma em volta da aorta
      c.strokeStyle = cz(V.musc); c.lineWidth = 6;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(W * (0.537 + s * 0.035), H * 0.58); c.quadraticCurveTo(W * (0.537 + s * 0.045), H * 0.66, W * (0.52 + s * 0.04), H * 0.71); c.stroke(); }
      if (o.colecistite) {
        oval(0.355, 0.35, 0.075, 0.085, 0.62, 0.3);
        oval(0.355, 0.35, 0.058, 0.068, 0.41, 0.3);
        circ(0.395, 0.405, 11, 0.95);
        estranha.push([0.36, 0.33, 75]);
        ach.push({ t: 'seta', x: 0.29, y: 0.31, dx: -0.12, dy: -0.12, txt: 'Vesícula distendida com parede espessada' });
        ach.push({ t: 'seta', x: 0.395, y: 0.405, dx: 0.12, dy: 0.3, txt: 'Cálculo no infundíbulo' });
        ach.push({ t: 'circ', x: 0.355, y: 0.35, rx: 0.12, ry: 0.13, txt: 'Densificação da gordura adjacente' });
      } else oval(0.36, 0.34, 0.035, 0.045, V.agua, 0.3);
      if (o.baco) {
        // lacerações esplênicas até o hilo, hematoma periesplênico e hemoperitônio
        c.save(); c.clip(baco);
        c.strokeStyle = cz(0.44); c.lineCap = 'round';
        for (const [a, b, w] of [[[0.79, 0.45], [0.8, 0.6], 6], [[0.86, 0.5], [0.79, 0.58], 4], [[0.84, 0.66], [0.78, 0.6], 5], [[0.88, 0.58], [0.82, 0.55], 3]]) {
          c.lineWidth = w; c.beginPath(); c.moveTo(...P(...a)); c.quadraticCurveTo(...P((a[0] + b[0]) / 2 + 0.01, (a[1] + b[1]) / 2), ...P(...b)); c.stroke();
        }
        oval(0.81, 0.6, 0.025, 0.04, 0.46);
        c.restore();
        c.fillStyle = cz(0.56);
        c.fill(curva([[0.86, 0.38], [0.92, 0.46], [0.92, 0.62], [0.86, 0.74], [0.88, 0.6], [0.89, 0.48]].map(q => P(...q))));
        c.fillStyle = cz(0.49);
        c.fill(curva([[0.14, 0.28], [0.25, 0.19], [0.22, 0.24], [0.13, 0.35], [0.11, 0.5], [0.09, 0.44]].map(q => P(...q))));
        c.fill(curva([[0.35, 0.73], [0.42, 0.72], [0.4, 0.75], [0.33, 0.77]].map(q => P(...q))));
        ach.push({ t: 'seta', x: 0.8, y: 0.56, dx: -0.16, dy: -0.36, txt: 'Laceração esplênica profunda, até a cápsula' });
        ach.push({ t: 'seta', x: 0.9, y: 0.55, dx: 0.0, dy: 0.32, txt: 'Hematoma periesplênico' });
        ach.push({ t: 'seta', x: 0.12, y: 0.4, dx: 0.08, dy: -0.27, txt: 'Hemoperitônio peri-hepático' });
      }
    } else if (nv === 'panc') {
      forma([[0.12, 0.34], [0.26, 0.27], [0.38, 0.3], [0.42, 0.42], [0.43, 0.56], [0.37, 0.69], [0.24, 0.72], [0.13, 0.62], [0.1, 0.46]], V.fig);
      oval(0.84, 0.55, 0.045, 0.09, V.baco, 0.2);
      vasos(0.645);
      // rins com hilo
      for (const s of [-1, 1]) {
        oval(0.5 + s * 0.165, 0.665, 0.05, 0.085, V.rim, s * -0.45);
        oval(0.5 + s * 0.13, 0.655, 0.018, 0.03, V.gord, s * -0.45);
      }
      // jejuno e cólon transverso
      delgado([[0.6, 0.31], [0.69, 0.35], [0.62, 0.39], [0.72, 0.27], [0.66, 0.42]]);
      forma([[0.3, 0.22], [0.42, 0.19], [0.55, 0.2], [0.56, 0.25], [0.42, 0.25], [0.31, 0.27]], 0.5);
      for (let i = 0; i < 14; i++) circ(r(0.33, 0.54), r(0.21, 0.245), r(2, 5), 0.02);
      circ(0.42, 0.51, 14, 0.5);
      // pâncreas na frente da veia esplênica e da AMS
      const pts = [[0.43, 0.465], [0.48, 0.445], [0.56, 0.455], [0.64, 0.445], [0.71, 0.47], [0.72, 0.505], [0.65, 0.5], [0.57, 0.505], [0.5, 0.525], [0.465, 0.56], [0.425, 0.535]];
      const panc = o.pancreatite ? pts.map(q => [q[0], 0.49 + (q[1] - 0.49) * 1.55]) : pts;
      if (o.pancreatite) {
        const [pl, pc] = camada(W, H);
        forma(panc, 0.5, pc);
        suaviza(pl, 2);
        c.drawImage(pl, 0, 0);
        // coleção líquida no espaço pararrenal anterior esquerdo
        c.fillStyle = cz(0.41);
        c.fill(curva([[0.66, 0.53], [0.75, 0.54], [0.78, 0.6], [0.72, 0.58], [0.65, 0.56]].map(q => P(...q))));
        estranha.push([0.56, 0.48, 95], [0.68, 0.5, 70]);
        ach.push({ t: 'seta', x: 0.56, y: 0.47, dx: -0.06, dy: -0.32, txt: 'Pâncreas aumentado, com contornos borrados' });
        ach.push({ t: 'seta', x: 0.72, y: 0.56, dx: 0.12, dy: 0.25, txt: 'Líquido e densificação peripancreática' });
      } else forma(panc, V.panc);
      c.strokeStyle = cz(V.cava); c.lineWidth = 6;
      c.beginPath(); c.moveTo(...P(0.5, 0.545)); c.quadraticCurveTo(...P(0.6, 0.53), ...P(0.72, 0.525)); c.stroke();
      circ(0.53, 0.585, 9, V.gord); circ(0.53, 0.585, 5.5, V.aorta); circ(0.49, 0.575, 8, V.cava);
      if (o.esteatose) ach.push({ t: 'seta', x: 0.22, y: 0.5, dx: -0.02, dy: 0.32, txt: 'Esteatose: fígado mais escuro que o baço' });
    } else if (nv === 'renal') {
      vasos(0.645);
      forma([[0.1, 0.5], [0.16, 0.45], [0.25, 0.53], [0.24, 0.64], [0.14, 0.67]], V.fig);
      for (const s of [-1, 1]) {
        const rimE = s > 0;
        oval(0.5 + s * 0.17, 0.635, 0.052, 0.088, V.rim, s * -0.35);
        if (o.hidro && rimE) {
          // pelve renal e cálices dilatados
          oval(0.63, 0.63, 0.03, 0.04, 0.41, -0.35);
          for (const [u, v] of [[0.675, 0.58], [0.69, 0.64], [0.67, 0.69]]) oval(u, v, 0.012, 0.016, 0.41);
          estranha.push([0.67, 0.64, 60]);
          ach.push({ t: 'seta', x: 0.635, y: 0.63, dx: 0.16, dy: -0.34, txt: 'Hidronefrose leve à esquerda' });
          ach.push({ t: 'seta', x: 0.74, y: 0.68, dx: 0.1, dy: 0.2, txt: 'Densificação da gordura perirrenal' });
        } else oval(0.5 + s * 0.135, 0.625, 0.016, 0.025, V.gord, s * -0.35);
      }
      // cólons ascendente e descendente
      oval(0.21, 0.38, 0.045, 0.06, 0.5); for (let i = 0; i < 8; i++) circ(0.21 + gauss() * 0.012, 0.38 + gauss() * 0.018, r(2, 5), 0.02);
      oval(0.8, 0.52, 0.035, 0.05, 0.5); circ(0.8, 0.5, 8, 0.02);
      if (o.obstr) {
        // alças de delgado dilatadas, cheias de líquido, com nível hidroaéreo; ponto de transição
        const al = [[0.36, 0.3, 36], [0.52, 0.265, 40], [0.67, 0.315, 34], [0.44, 0.445, 38], [0.6, 0.455, 33], [0.3, 0.435, 30], [0.73, 0.44, 29]];
        for (const [u, v, rp] of al) {
          const x = u + r(-0.01, 0.01);
          c.fillStyle = cz(V.alca); elipse(c, x * W, v * H, rp + 3, (rp + 3) * r(0.85, 1)); c.fill();
          c.fillStyle = cz(0.42); elipse(c, x * W, v * H, rp, rp * 0.92); c.fill();
          c.save(); elipse(c, x * W, v * H, rp, rp * 0.92); c.clip();
          c.fillStyle = cz(0); c.fillRect(0, 0, W, v * H - rp * r(0.35, 0.6));
          c.restore();
        }
        for (let i = 0; i < 10; i++) circ(r(0.32, 0.68), r(0.28, 0.5), r(1.5, 2.5), 0.78);
        c.fillStyle = cz(V.alca);
        c.fill(curva([[0.26, 0.46], [0.3, 0.52], [0.31, 0.56], [0.33, 0.6], [0.315, 0.6], [0.29, 0.555], [0.25, 0.5]].map(q => P(...q))));
        ach.push({ t: 'seta', x: 0.52, y: 0.27, dx: 0.16, dy: -0.16, txt: 'Alças de delgado dilatadas com níveis hidroaéreos' });
        ach.push({ t: 'seta', x: 0.3, y: 0.56, dx: -0.18, dy: 0.22, txt: 'Ponto de transição (bico) no íleo' });
        ach.push({ t: 'seta', x: 0.8, y: 0.53, dx: 0.06, dy: 0.25, txt: 'Cólon colabado' });
      } else {
        delgado([[0.38, 0.3], [0.5, 0.27], [0.62, 0.31], [0.45, 0.4], [0.57, 0.41], [0.34, 0.43], [0.68, 0.43], [0.52, 0.5]]);
      }
    } else if (nv === 'inf') {
      // asas ilíacas, ilíaco e psoas, glúteos
      for (const s of [-1, 1]) {
        const Q = q => [0.5 + s * q[0], q[1]];
        forma([[0.18, 0.88], [0.27, 0.8], [0.37, 0.7], [0.43, 0.64], [0.44, 0.7], [0.38, 0.81], [0.27, 0.9]].map(Q), V.musc);
        forma([[0.15, 0.78], [0.2, 0.71], [0.28, 0.63], [0.37, 0.57], [0.395, 0.59], [0.31, 0.66], [0.24, 0.73], [0.18, 0.8]].map(Q), 1);
        forma([[0.165, 0.775], [0.21, 0.715], [0.285, 0.645], [0.365, 0.588], [0.375, 0.598], [0.3, 0.66], [0.235, 0.725], [0.18, 0.785]].map(Q), 0.84);
        forma([[0.17, 0.7], [0.23, 0.64], [0.31, 0.58], [0.355, 0.56], [0.3, 0.61], [0.24, 0.66], [0.19, 0.71]].map(Q), V.musc);
      }
      vertebra(0.76, true);
      for (const s of [-1, 1]) { oval(0.5 + s * 0.085, 0.64, 0.035, 0.05, V.musc); circ(0.5 + s * 0.03, 0.61, 9, V.aorta); circ(0.5 + s * 0.04, 0.665, 10, V.cava); }
      // ceco com fezes e ar; delgado; sigmoide
      oval(0.27, 0.5, 0.06, 0.08, 0.58);
      oval(0.27, 0.5, 0.05, 0.068, 0.46);
      for (let i = 0; i < 18; i++) circ(0.27 + gauss() * 0.02, 0.5 + gauss() * 0.025, r(2, 5), 0.03);
      delgado([[0.45, 0.3], [0.56, 0.31], [0.62, 0.42], [0.5, 0.43], [0.4, 0.39], [0.58, 0.52]]);
      oval(0.72, 0.5, 0.04, 0.05, 0.55); circ(0.72, 0.49, 10, 0.02);
      if (o.apendicite) {
        estranha.push([0.37, 0.56, 60]);
        circ(0.365, 0.565, 11, 0.7); circ(0.365, 0.565, 6, 0.42); circ(0.368, 0.56, 3.5, 1);
        ach.push({ t: 'seta', x: 0.38, y: 0.575, dx: 0.17, dy: 0.24, txt: 'Apêndice espessado com realce da parede' });
        ach.push({ t: 'seta', x: 0.368, y: 0.56, dx: -0.1, dy: -0.36, txt: 'Apendicolito' });
        ach.push({ t: 'circ', x: 0.37, y: 0.56, rx: 0.09, ry: 0.11, txt: 'Densificação da gordura periapendicular' });
      } else { circ(0.36, 0.56, 6, 0.6); circ(0.36, 0.56, 3, 0.2); }
    } else if (nv === 'pelve') {
      for (const s of [-1, 1]) {
        const Q = q => [0.5 + s * q[0], q[1]];
        forma([[0.12, 0.85], [0.28, 0.75], [0.4, 0.72], [0.44, 0.8], [0.34, 0.9]].map(Q), V.musc); // glúteos
        forma([[0.12, 0.62], [0.16, 0.5], [0.2, 0.47], [0.22, 0.58], [0.18, 0.68]].map(Q), V.musc); // obturador interno
        circ(0.5 + s * 0.3, 0.58, 36, 1); circ(0.5 + s * 0.3, 0.58, 31, 0.82);
        c.strokeStyle = cz(1); c.lineWidth = 10;
        c.beginPath(); c.arc(W * (0.5 + s * 0.3), H * 0.58, 45, s < 0 ? -1.1 : Math.PI - 1.1, s < 0 ? 1.1 : Math.PI + 1.1); c.stroke();
        c.lineWidth = 8; c.beginPath(); c.moveTo(...P(...Q([0.215, 0.5]))); c.lineTo(...P(...Q([0.235, 0.7]))); c.stroke();
        circ(0.5 + s * 0.17, 0.38, 8, V.aorta); circ(0.5 + s * 0.19, 0.41, 9, V.cava);
      }
      circ(0.5, 0.8, 24, 1); circ(0.5, 0.8, 19, 0.84);
      // bexiga, reto e órgãos entre eles
      oval(0.5, 0.43, 0.115, 0.13, 0.55);
      oval(0.5, 0.43, 0.105, 0.12, 0.41);
      oval(0.5, 0.68, 0.04, 0.05, 0.55); circ(0.5, 0.67, 9, 0.03);
      if (o.fem) oval(0.5, 0.58, 0.07, 0.045, 0.6); else { oval(0.46, 0.575, 0.04, 0.02, 0.5, 0.3); oval(0.54, 0.575, 0.04, 0.02, 0.5, -0.3); }
      if (o.calculoJUV) {
        circ(0.585, 0.53, 7.5, 0.56);
        circ(0.585, 0.53, 4.5, 1);
        ach.push({ t: 'seta', x: 0.588, y: 0.53, dx: 0.17, dy: -0.3, txt: 'Cálculo de 6 mm no ureter distal esquerdo (junção ureterovesical)' });
      }
    }
    for (const [u, v, rr] of estranha) densifica(c, W, H, u * W, v * H, rr);
    suaviza(cv, 1.22);
    grao(cv, 6.5, 1);
    rotulosTC(c, W, H, `TC DE ABDOME · ${ct ? 'FASE PORTAL' : 'SEM CONTRASTE'}`, 'W 400 · L 40',
      { sup: 'axial · fígado, vesícula e baço', panc: 'axial · nível do pâncreas', renal: 'axial · nível dos rins', inf: 'axial · fossas ilíacas', pelve: 'axial · pelve e bexiga' }[nv]);
    return { cv, ach };
  };

  // ================================================================ ULTRASSOM
  // Três passos: mapa de ecogenicidade desenhado com formas, speckle multiplicativo
  // (grãos alongados na lateral) com atenuação pela profundidade, e o leque com a moldura do aparelho.
  const UW = 640, UH = 480;
  const geo = (tipo, h = UH, x0 = 150, x1 = 490) => {
    if (tipo === 'linear') return { tipo, x0, x1, y0: 36, y1: h - 14, cm: 4.5 };
    if (tipo === 'setorial') return { tipo, ax: UW / 2, ay: 36, r0: 0, r1: h - 52, ang: 0.72, cm: 16 };
    if (tipo === 'endo') return { tipo, ax: UW / 2, ay: 40, r0: 18, r1: h - 56, ang: 0.85, cm: 10 };
    return { tipo: 'convexo', ax: UW / 2, ay: -100, r0: 136, r1: h + 80 - 52, ang: 0.5, cm: 16 };
  };
  const leque = g => {
    const p = new Path2D();
    if (g.tipo === 'linear') { p.rect(g.x0, g.y0, g.x1 - g.x0, g.y1 - g.y0); return p; }
    p.arc(g.ax, g.ay, g.r1, Math.PI / 2 - g.ang, Math.PI / 2 + g.ang, false);
    p.arc(g.ax, g.ay, g.r0, Math.PI / 2 + g.ang, Math.PI / 2 - g.ang, true);
    p.closePath();
    return p;
  };
  const prof = (g, x, y) => (g.tipo === 'linear' ? (y - g.y0) / (g.y1 - g.y0) : (Math.hypot(x - g.ax, y - g.ay) - g.r0) / (g.r1 - g.r0));
  // sombra acústica (ou reforço) que segue os feixes a partir de um objeto
  const feixe = (c, g, x, y, meia, cor, alfa, modo = 'source-over') => {
    const dir = px => { if (g.tipo === 'linear') return [0, 1]; const dx = px - g.ax, dy = y - g.ay, L = Math.hypot(dx, dy); return [dx / L, dy / L]; };
    const a = dir(x - meia), b = dir(x + meia);
    const gr = c.createLinearGradient(x, y, x, y + 420);
    gr.addColorStop(0, cor.replace('A', alfa));
    gr.addColorStop(1, cor.replace('A', alfa * 0.75));
    c.save();
    c.globalCompositeOperation = modo;
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(x - meia, y); c.lineTo(x - meia + a[0] * 900, y + a[1] * 900); c.lineTo(x + meia + b[0] * 900, y + b[1] * 900); c.lineTo(x + meia, y); c.closePath();
    c.fill();
    c.restore();
  };
  const sombraUS = (c, g, x, y, meia, alfa = 0.9) => feixe(c, g, x, y, meia, 'rgba(0,0,0,A)', alfa);
  const reforco = (c, g, x, y, meia, alfa = 0.14) => feixe(c, g, x, y, meia, 'rgba(255,255,255,A)', alfa, 'lighter');
  const pts = P => curva(P);
  const enche = (c, path, v) => { c.fillStyle = cz(v); c.fill(path); };
  const ov = (c, x, y, rx, ry, v, rot = 0) => { c.fillStyle = cz(v); elipse(c, x, y, rx, ry, rot); c.fill(); };
  const traco = (c, P, v, w, fecha = false) => { c.strokeStyle = cz(v); c.lineWidth = w; c.lineCap = 'round'; c.stroke(curva(P, fecha)); };
  // parede abdominal: pele, subcutâneo com septos, músculo estriado
  const paredeUS = (c, g, y0, ySub, yMus) => {
    c.fillStyle = cz(0.24); c.fillRect(0, y0, UW, ySub - y0);
    c.strokeStyle = cz(0.6); c.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) { const y = r(y0 + 6, ySub - 4); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(200, y + r(-6, 6), 420, y + r(-6, 6), UW, y + r(-5, 5)); c.stroke(); }
    c.fillStyle = cz(0.34); c.fillRect(0, ySub, UW, yMus - ySub);
    c.strokeStyle = cz(0.55); c.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { const y = ySub + (i + 0.5) * (yMus - ySub) / 7; c.beginPath(); c.moveTo(0, y + r(-2, 2)); c.lineTo(UW, y + r(-3, 3)); c.stroke(); }
    traco(c, [[0, ySub], [UW, ySub + r(-3, 3)]], 0.85, 3);
    traco(c, [[0, yMus], [UW, yMus + r(-3, 3)]], 0.9, 3);
    traco(c, [[0, y0 + 2], [UW, y0 + 2]], 0.9, 4);
  };
  // fígado: textura homogênea com vasos portais (paredes brilhantes) e veias hepáticas
  const figadoUS = (c, path, v = 0.46, vasos = true) => {
    enche(c, path, v);
    if (!vasos) return;
    c.save(); c.clip(path);
    for (let i = 0; i < 5; i++) {
      const x = r(100, 540), y = r(90, 330), rx = r(6, 14), ry = rx * r(0.5, 0.9), rot = r(0, 3);
      c.fillStyle = cz(0.03); elipse(c, x, y, rx, ry, rot); c.fill();
      c.strokeStyle = cz(i % 2 ? 0.85 : 0.5); c.lineWidth = 2.2; c.stroke();
    }
    c.restore();
  };
  // imagem final: speckle, atenuação, máscara do leque, moldura e textos
  const finalizaUS = (E, g, o = {}) => {
    const W = E.width, H = E.height;
    const gr = o.grao || 5.5;
    const sw = Math.max(8, Math.round(W / gr)), sh = Math.max(8, Math.round(H / (gr * 0.45)));
    const sp = tela(sw, sh), sc = sp.getContext('2d'), sd = sc.createImageData(sw, sh);
    for (let i = 0; i < sd.data.length; i += 4) { const u = Math.max(1e-6, rnd()); sd.data[i] = lim(Math.sqrt(-2 * Math.log(u)) * 0.36) * 255; sd.data[i + 3] = 255; }
    sc.putImageData(sd, 0, 0);
    const big = tela(W, H), bc = big.getContext('2d');
    bc.imageSmoothingQuality = 'high';
    bc.drawImage(sp, 0, 0, W, H);
    const S = bc.getImageData(0, 0, W, H).data;
    const ec = E.getContext('2d'), ed = ec.getImageData(0, 0, W, H), e = ed.data;
    const ganho = o.ganho || 1, atn = o.atn ?? 0.3;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const pr = lim(prof(g, x, y));
      const ev = e[i] / 255, s = S[i] / 255;
      let v = ev * (0.22 + 1.7 * s * (0.75 + 0.5 * rnd())) * (1 - atn * pr) * ganho * (1 + 0.12 * Math.exp(-pr * 12));
      v = Math.pow(lim(v), 0.9) * 255 + (rnd() - 0.5) * 6;
      e[i] = e[i + 1] = e[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v;
      e[i + 3] = 255;
    }
    ec.putImageData(ed, 0, 0);
    const cv = tela(W, H), c = cv.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    c.save(); c.clip(leque(g)); c.drawImage(E, 0, 0); c.restore();
    if (!o.semMoldura) molduraUS(c, g, o);
    return cv;
  };
  const molduraUS = (c, g, o) => {
    const W = c.canvas.width, H = c.canvas.height, cor = 'rgba(214,222,230,.88)';
    texto(c, 'UPA V. ESPERANÇA', 10, 8, 12, cor);
    texto(c, o.preset || 'ABDOME', 10, 24, 12, 'rgba(160,200,230,.9)');
    const sonda = g.tipo === 'linear' ? 'L12-4 · 10 MHz' : g.tipo === 'setorial' ? 'P4-2 · 2,5 MHz' : g.tipo === 'endo' ? 'EV9-4 · 6,5 MHz' : 'C5-1 · 3,5 MHz';
    texto(c, sonda, W - 10, 8, 12, cor, 'right');
    texto(c, `PROF ${String(o.cm || g.cm).replace('.', ',')} cm · G ${o.g || 56}`, W - 10, 24, 12, cor, 'right');
    if (o.rot) texto(c, o.rot, 10, H - 22, 13, 'rgba(240,244,248,.92)', 'left', '700');
    // marcador de orientação da sonda e escala de profundidade
    const topo = g.tipo === 'linear' ? [g.x0, g.y0] : [g.ax + Math.cos(Math.PI / 2 + g.ang) * g.r0, g.ay + Math.sin(Math.PI / 2 + g.ang) * g.r0];
    c.fillStyle = 'rgba(120,190,255,.95)';
    c.beginPath(); c.arc(topo[0] - 8, topo[1] + 4, 4, 0, Math.PI * 2); c.fill();
    const cm = o.cm || g.cm, x = W - 22;
    const y0 = g.tipo === 'linear' ? g.y0 : g.ay + g.r0, y1 = g.tipo === 'linear' ? g.y1 : g.ay + g.r1;
    c.fillStyle = cor;
    for (let i = 0; i <= cm; i++) {
      const y = y0 + ((y1 - y0) * i) / cm;
      c.fillRect(x - (i % 5 === 0 ? 7 : 3), y - 1, i % 5 === 0 ? 7 : 3, 2);
      if (i % 5 === 0 && i) texto(c, String(i), x - 10, y - 7, 11, cor, 'right');
    }
    // foco
    c.beginPath(); c.moveTo(x + 6, y0 + (y1 - y0) * (o.foco || 0.45)); c.lineTo(x + 12, y0 + (y1 - y0) * (o.foco || 0.45) - 5); c.lineTo(x + 12, y0 + (y1 - y0) * (o.foco || 0.45) + 5); c.fill();
    // barra de cinzas
    const gb = c.createLinearGradient(0, 60, 0, 200);
    gb.addColorStop(0, '#fff'); gb.addColorStop(1, '#000');
    c.fillStyle = gb; c.fillRect(12, 60, 7, 140);
  };
  const novoUS = (tipo, fundo = 0.32, h = UH) => {
    const g = geo(tipo, h);
    const [E, c] = camada(UW, h);
    c.fillStyle = cz(fundo);
    c.fillRect(0, 0, UW, h);
    return { g, E, c };
  };

  // ---------------------------------------------------------------- cenas de ultrassom (modo B)
  // rim em corte longitudinal; o.hidro: pelve e cálices dilatados
  const usRim = (o = {}) => {
    const { g, E, c } = novoUS('convexo', 0.3);
    paredeUS(c, g, 36, 52, 78);
    const esq = o.lado === 'E';
    if (esq) enche(c, pts([[60, 78], [400, 78], [470, 120], [420, 170], [260, 175], [120, 160], [40, 130]]), 0.42);
    else figadoUS(c, pts([[0, 78], [640, 78], [640, 150], [520, 190], [400, 175], [250, 190], [110, 230], [0, 300]]));
    // diafragma
    traco(c, [[40, 140], [80, 230], [110, 330], [120, 420]], 0.9, 5);
    const cx = 360, cy = 275, rot = -0.14;
    const rim = new Path2D(); rim.ellipse(cx, cy, 165, 72, rot, 0, Math.PI * 2);
    enche(c, rim, 0.27);
    c.save(); c.clip(rim);
    // pirâmides hipoecoicas em volta do seio
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, x = cx + Math.cos(a) * 118, y = cy + Math.sin(a) * 46;
      ov(c, x, y, 22, 14, 0.14, a);
    }
    // seio renal (gordura ecogênica)
    ov(c, cx, cy, 108, 30, 0.82, rot);
    if (o.hidro) {
      c.fillStyle = cz(0.02);
      elipse(c, cx - 5, cy + 4, 46, 17, rot); c.fill();
      for (const [dx, dy] of [[-70, -10], [-45, 22], [50, -18], [75, 6], [20, 26]]) {
        c.beginPath(); c.moveTo(cx - 5, cy + 4); c.lineTo(cx + dx, cy + dy); c.lineWidth = 9; c.strokeStyle = cz(0.02); c.stroke();
        elipse(c, cx + dx, cy + dy, 13, 10); c.fill();
      }
    }
    c.restore();
    c.strokeStyle = cz(0.9); c.lineWidth = 3; c.stroke(rim);
    reforco(c, g, cx, cy + 72, 60, 0.06);
    // músculos posteriores
    enche(c, pts([[120, 370], [600, 350], [640, 480], [80, 480]]), 0.28);
    const ach = o.hidro
      ? [{ t: 'seta', x: 0.55, y: 0.58, dx: 0.2, dy: 0.24, txt: 'Pelve e cálices dilatados, anecoicos (hidronefrose leve)' }]
      : [{ t: 'seta', x: 0.56, y: 0.57, dx: 0.2, dy: 0.26, txt: 'Seio renal ecogênico, sem dilatação' }, { t: 'seta', x: 0.36, y: 0.47, dx: -0.12, dy: -0.22, txt: 'Córtex preservado' }];
    return { cv: finalizaUS(E, g, { rot: `RIM ${esq ? 'E' : 'D'} · LONGITUDINAL`, preset: 'RENAL' }), ach };
  };
  // janela hepatorrenal (Morison) ou esplenorrenal; o.liquido, o.baco, o.esteatose
  const usFast = (o = {}) => {
    const { g, E, c } = novoUS('convexo', 0.3);
    paredeUS(c, g, 36, 50, 74);
    const baco = !!o.baco;
    const org = baco
      ? pts([[110, 74], [480, 74], [430, 140], [330, 175], [200, 190], [110, 170]])
      : pts([[0, 74], [640, 74], [600, 130], [470, 175], [330, 190], [200, 230], [90, 290], [0, 330]]);
    if (baco) enche(c, org, 0.44); else figadoUS(c, org, o.esteatose ? 0.74 : 0.46, !o.esteatose);
    // diafragma (à esquerda da tela, cranial)
    traco(c, [[30, 120], [70, 220], [100, 330], [110, 440]], o.esteatose ? 0.35 : 0.92, 5);
    const cx = baco ? 360 : 400, cy = baco ? 290 : 310;
    const rim = new Path2D(); rim.ellipse(cx, cy, 150, 64, -0.2, 0, Math.PI * 2);
    if (o.liquido) {
      // faixa anecoica entre o órgão e o rim, contornando o polo
      c.fillStyle = cz(0.02);
      c.beginPath(); c.ellipse(cx - 10, cy - 8, 168, 84, -0.2, Math.PI * 0.98, Math.PI * 2.08); c.lineTo(cx + 140, cy - 40); c.closePath(); c.fill();
      if (baco) { c.beginPath(); c.ellipse(190, 150, 90, 26, -0.4, 0, Math.PI * 2); c.fill(); }
    }
    enche(c, rim, 0.27);
    c.save(); c.clip(rim); ov(c, cx, cy, 98, 26, 0.8, -0.2); c.restore();
    c.strokeStyle = cz(0.9); c.lineWidth = 3; c.stroke(rim);
    enche(c, pts([[140, 400], [600, 380], [640, 480], [100, 480]]), 0.28);
    const ach = [];
    if (o.liquido) ach.push({ t: 'seta', x: (cx - 120) / UW, y: (cy - 50) / UH, dx: -0.06, dy: -0.28, txt: baco ? 'Líquido livre no espaço esplenorrenal e periesplênico' : 'Líquido livre no espaço hepatorrenal (Morison): FAST positivo' });
    else if (o.esteatose) ach.push({ t: 'seta', x: 0.4, y: 0.32, dx: -0.12, dy: -0.18, txt: 'Fígado bem mais ecogênico que o córtex renal (esteatose)' }, { t: 'seta', x: 0.15, y: 0.6, dx: 0.06, dy: 0.22, txt: 'Atenuação posterior: diafragma mal visto' });
    else ach.push({ t: 'seta', x: (cx - 125) / UW, y: (cy - 45) / UH, dx: -0.05, dy: -0.28, txt: 'Interface fígado-rim sem líquido livre' });
    return { cv: finalizaUS(E, g, { rot: baco ? 'QSE · ESPLENORRENAL' : o.esteatose ? 'FÍGADO · RIM D' : 'QSD · HEPATORRENAL', preset: o.esteatose ? 'ABDOME' : 'FAST', atn: o.esteatose ? 0.62 : 0.3 }), ach };
  };
  // pelve: bexiga com útero (F) ou próstata (M); o.liquido, o.debris
  const usPelve = (o = {}) => {
    const { g, E, c } = novoUS('convexo', 0.3);
    paredeUS(c, g, 36, 48, 68);
    const bex = pts([[220, 82], [420, 82], [450, 130], [440, 220], [400, 245], [240, 245], [200, 215], [195, 130]]);
    enche(c, bex, 0.02);
    c.strokeStyle = cz(0.85); c.lineWidth = 3; c.stroke(bex);
    reforco(c, g, 320, 248, 110, 0.16);
    if (o.fem) {
      enche(c, pts([[170, 270], [300, 252], [470, 262], [520, 300], [470, 345], [300, 350], [180, 330]]), 0.5);
      traco(c, [[200, 302], [320, 300], [460, 300]], 0.9, 7);
    } else ov(c, 320, 300, 62, 42, 0.33);
    enche(c, pts([[120, 390], [520, 380], [600, 480], [60, 480]]), 0.3);
    const ach = [];
    if (o.liquido) {
      // coleção em crescente atrás do útero/próstata (fundo de saco) e cunhas ao lado da bexiga
      const y0 = o.fem ? 350 : 340;
      const liq = curva([[175, y0 + 8], [250, y0 + 14], [330, y0 + 18], [420, y0 + 12], [500, y0 - 14], [535, y0 + 6], [500, y0 + 44], [400, y0 + 60], [300, y0 + 62], [210, y0 + 48], [160, y0 + 30]]);
      const cunha = curva([[448, 150], [470, 200, 1], [452, 238], [430, 236, 1], [446, 200]]);
      for (const L of [liq, cunha]) {
        enche(c, L, o.debris ? 0.08 : 0.015);
        if (o.debris) { c.save(); c.clip(L); for (let i = 0; i < 60; i++) ov(c, r(160, 540), r(150, 420), r(2, 5), r(1, 3), 0.22); c.restore(); }
      }
      ach.push({ t: 'seta', x: 0.5, y: (y0 + 38) / UH, dx: 0.12, dy: 0.1, txt: o.debris ? 'Líquido livre com debris (sangue) no fundo de saco' : 'Líquido livre na pelve (fundo de saco)' });
    } else ach.push({ t: 'seta', x: 0.5, y: 0.35, dx: 0.22, dy: -0.18, txt: 'Bexiga anecoica, sem líquido livre na pelve' });
    return { cv: finalizaUS(E, g, { rot: 'PELVE · SUPRAPÚBICO', preset: o.liquido ? 'FAST' : 'PELVE' }), ach };
  };
  // vesícula biliar: o.calculo, o.parede ('fina' | 'espessa' | 'edema'), o.peri, o.distendida
  const usVesicula = (o = {}) => {
    const { g, E, c } = novoUS('convexo', 0.3);
    paredeUS(c, g, 36, 50, 74);
    figadoUS(c, pts([[0, 74], [640, 74], [640, 420], [0, 420]]));
    const k = o.distendida ? 1.25 : 1;
    const ves = pts([[200, 220 - 40 * k], [330, 205 - 50 * k], [450, 220 - 38 * k], [500, 230], [450, 230 + 38 * k], [330, 238 + 46 * k], [220, 240 + 34 * k], [170, 235]]);
    if (o.peri) { c.save(); c.lineWidth = 26; c.strokeStyle = cz(0.02); c.stroke(ves); c.restore(); }
    if (o.parede === 'espessa' || o.parede === 'edema') {
      c.save(); c.lineWidth = 40; c.strokeStyle = cz(0.82); c.stroke(ves);
      c.lineWidth = 26; c.strokeStyle = cz(o.parede === 'edema' ? 0.08 : 0.3); c.stroke(ves);
      c.lineWidth = 8; c.strokeStyle = cz(0.75); c.stroke(ves);
      c.restore();
    }
    enche(c, ves, 0.02);
    c.strokeStyle = cz(0.88); c.lineWidth = 2.5; c.stroke(ves);
    reforco(c, g, 330, 240 + 40 * k, 120, 0.14);
    const ach = [];
    if (o.calculo) {
      c.fillStyle = cz(1);
      c.beginPath(); c.ellipse(215, 236, 30, 20, 0.2, Math.PI * 1.05, Math.PI * 2.05); c.lineWidth = 9; c.strokeStyle = cz(1); c.stroke();
      ov(c, 215, 238, 22, 13, 0.7, 0.2);
      sombraUS(c, g, 215, 246, 26, 0.88);
      ach.push({ t: 'seta', x: 0.335, y: 0.47, dx: -0.15, dy: 0.28, txt: 'Cálculo impactado no infundíbulo, com sombra acústica posterior' });
    }
    if (o.parede === 'espessa') ach.push({ t: 'seta', x: 0.6, y: 0.29, dx: 0.12, dy: -0.18, txt: 'Parede espessada (6 mm) e edemaciada' });
    if (o.parede === 'edema') ach.push({ t: 'seta', x: 0.6, y: 0.31, dx: 0.12, dy: -0.18, txt: 'Espessamento difuso da parede, em camadas (extravasamento plasmático)' });
    if (o.peri) ach.push({ t: 'seta', x: 0.74, y: 0.5, dx: 0.1, dy: 0.24, txt: 'Líquido perivesicular' });
    if (o.distendida) ach.push({ t: 'circ', x: 0.52, y: 0.48, rx: 0.3, ry: 0.2, txt: 'Vesícula distendida · Murphy ultrassonográfico positivo' });
    if (!ach.length) ach.push({ t: 'seta', x: 0.52, y: 0.47, dx: 0.12, dy: -0.25, txt: 'Vesícula de paredes finas, sem cálculos' });
    return { cv: finalizaUS(E, g, { rot: 'VESÍCULA · LONGITUDINAL' }), ach };
  };
  // apêndice em corte transversal (sonda linear, compressão gradual)
  const usApendice = () => {
    const { g, E, c } = novoUS('linear', 0.3);
    c.fillStyle = cz(0.22); c.fillRect(0, 36, UW, 90);
    c.strokeStyle = cz(0.62); c.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const y = r(46, 120); c.beginPath(); c.moveTo(150, y); c.bezierCurveTo(260, y + r(-8, 8), 380, y + r(-8, 8), 490, y + r(-6, 6)); c.stroke(); }
    traco(c, [[150, 38], [490, 38]], 0.95, 4);
    traco(c, [[150, 126], [490, 128]], 0.88, 4);
    c.fillStyle = cz(0.32); c.fillRect(0, 128, UW, 64);
    c.strokeStyle = cz(0.55); c.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) { const x = 150 + i * 36; c.beginPath(); c.moveTo(x, 130); c.lineTo(x + 40, 190); c.stroke(); }
    traco(c, [[150, 194], [490, 196]], 0.9, 3);
    // gordura inflamada (hiperecogênica) em volta e o apêndice em alvo
    const ax = 320, ay = 290;
    bolha(c, ax, ay, 120, 0.78, 0.85);
    ov(c, ax, ay, 47, 45, 0.86);
    ov(c, ax, ay, 44, 42, 0.12);
    ov(c, ax, ay, 26, 25, 0.75);
    ov(c, ax, ay, 21, 20, 0.2);
    ov(c, ax, ay, 9, 8, 0.02);
    reforco(c, g, ax, ay + 45, 36, 0.1);
    // vasos ilíacos e psoas ao fundo
    ov(c, 250, 425, 26, 24, 0.03); ov(c, 330, 432, 34, 22, 0.03);
    c.strokeStyle = cz(0.85); c.lineWidth = 3; elipse(c, 250, 425, 26, 24); c.stroke();
    const cv = finalizaUS(E, g, { rot: 'FID · TRANSVERSAL · COM COMPRESSÃO', preset: 'PARTES MOLES', cm: 5, grao: 2.6 });
    const k = cv.getContext('2d');
    k.strokeStyle = '#f3e36a'; k.lineWidth = 1.5;
    k.beginPath(); k.moveTo(ax - 46, ay); k.lineTo(ax + 46, ay); k.stroke();
    for (const x of [ax - 46, ax + 46]) { k.beginPath(); k.moveTo(x - 5, ay - 5); k.lineTo(x + 5, ay + 5); k.moveTo(x + 5, ay - 5); k.lineTo(x - 5, ay + 5); k.stroke(); }
    texto(k, 'D1 10 mm', 500, 60, 13, '#f3e36a');
    return { cv, ach: [
      { t: 'seta', x: (ax + 30) / UW, y: (ay - 30) / UH, dx: 0.17, dy: -0.18, txt: 'Apêndice não compressível, 10 mm (sinal do alvo)' },
      { t: 'seta', x: (ax - 85) / UW, y: (ay + 40) / UH, dx: -0.12, dy: 0.2, txt: 'Gordura inflamada, hiperecogênica' }
    ] };
  };
  // bexiga em corte transversal com cálculo na junção ureterovesical esquerda
  const usBexigaCalculo = () => {
    const { g, E, c } = novoUS('convexo', 0.3);
    paredeUS(c, g, 36, 48, 68);
    const bex = pts([[200, 85], [440, 85], [470, 150], [455, 250], [410, 280], [230, 280], [185, 250], [175, 150]]);
    enche(c, bex, 0.02);
    c.strokeStyle = cz(0.85); c.lineWidth = 3; c.stroke(bex);
    reforco(c, g, 300, 284, 90, 0.15);
    enche(c, pts([[120, 360], [540, 350], [600, 480], [60, 480]]), 0.3);
    ov(c, 402, 268, 11, 8, 1);
    sombraUS(c, g, 402, 276, 10, 0.85);
    return { cv: finalizaUS(E, g, { rot: 'BEXIGA · TRANSVERSAL', preset: 'RENAL' }), ach: [
      { t: 'seta', x: 402 / UW, y: 266 / UH, dx: 0.16, dy: -0.26, txt: 'Cálculo de 6 mm na junção ureterovesical esquerda' },
      { t: 'seta', x: 410 / UW, y: 360 / UH, dx: 0.14, dy: 0.14, txt: 'Sombra acústica posterior' }
    ] };
  };
  // pâncreas (epigástrio, transversal); o.edema: aumentado, hipoecoico, com líquido
  const usPancreas = (o = {}) => {
    const { g, E, c } = novoUS('convexo', 0.33);
    paredeUS(c, g, 36, 48, 70);
    figadoUS(c, pts([[0, 70], [640, 70], [600, 120], [420, 150], [250, 160], [80, 170], [0, 200]]), o.esteatose ? 0.7 : 0.46);
    const pan = o.edema
      ? pts([[160, 175], [300, 160], [470, 168], [530, 200], [470, 245], [300, 250], [170, 240]])
      : pts([[175, 185], [300, 175], [460, 182], [510, 200], [460, 222], [300, 226], [180, 220]]);
    enche(c, pan, o.edema ? 0.2 : 0.44);
    if (o.edema) {
      enche(c, pts([[300, 158], [420, 158], [500, 168], [440, 166], [330, 166]]), 0.03);
      enche(c, pts([[505, 190], [545, 205], [540, 240], [515, 232], [522, 210]]), 0.03);
    }
    // veia esplênica, AMS com halo de gordura, aorta, VCI e coluna
    traco(c, [[240, 250], [360, 246], [500, 236]], 0.03, 16);
    ov(c, 320, 282, 18, 16, 0.75); ov(c, 320, 282, 8, 8, 0.03);
    ov(c, 320, 335, 26, 25, 0.03); c.strokeStyle = cz(0.85); c.lineWidth = 3; elipse(c, 320, 335, 26, 25); c.stroke();
    ov(c, 225, 320, 30, 17, 0.03);
    c.strokeStyle = cz(1); c.lineWidth = 10; c.beginPath(); c.arc(320, 470, 75, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
    sombraUS(c, g, 320, 405, 60, 0.92);
    const ach = o.edema
      ? [{ t: 'seta', x: 0.5, y: 0.43, dx: 0.12, dy: -0.25, txt: 'Pâncreas aumentado e hipoecoico (edema)' }, { t: 'seta', x: 0.83, y: 0.45, dx: 0.06, dy: 0.24, txt: 'Líquido peripancreático' }]
      : [{ t: 'seta', x: 0.5, y: 0.41, dx: 0.12, dy: -0.25, txt: 'Pâncreas de dimensões e ecotextura normais' }];
    ach.push({ t: 'seta', x: 0.5, y: 0.7, dx: -0.2, dy: 0.12, txt: 'Aorta' });
    return { cv: finalizaUS(E, g, { rot: 'EPIGÁSTRIO · TRANSVERSAL' }), ach };
  };
  // transvaginal: útero sagital sem saco gestacional; o.liquido com debris
  const usUtero = (o = {}) => {
    const { g, E, c } = novoUS('endo', 0.3);
    const ut = pts([[130, 150], [260, 120], [420, 130], [520, 170], [510, 250], [420, 290], [260, 280], [140, 230]]);
    enche(c, ut, 0.5);
    traco(c, [[170, 200], [300, 196], [470, 205]], 0.92, o.gest ? 4 : 9);
    const G = o.gest === 2 ? 1.9 : 1; // 2: gestação de ~9 semanas, com embrião
    if (o.gest) {
      ov(c, 340, 200, 30 * G, 22 * G, 0.02); c.strokeStyle = cz(0.9); c.lineWidth = 4; elipse(c, 340, 200, 30 * G, 22 * G); c.stroke();
      if (G > 1) { ov(c, 352, 210, 17, 9, 0.62); c.strokeStyle = cz(0.85); c.lineWidth = 2; elipse(c, 312, 186, 7, 7); c.stroke(); }
    }
    const ach = [{ t: 'seta', x: 0.5, y: 0.42, dx: 0.0, dy: -0.28, txt: o.gest ? 'Saco gestacional dentro do útero (gestação tópica)' : o.liquido ? 'Útero sem saco gestacional, endométrio decidualizado' : 'Útero de aspecto normal' }];
    if (G > 1) ach.push({ t: 'seta', x: 352 / UW, y: 210 / UH, dx: 0.14, dy: 0.24, txt: 'Embrião com batimentos (CCN de 9 semanas)' }, { t: 'seta', x: 312 / UW, y: 186 / UH, dx: -0.16, dy: -0.12, txt: 'Vesícula vitelínica' });
    if (o.liquido) {
      const liq = pts([[300, 300], [470, 300], [580, 330], [560, 400], [420, 410], [320, 370]]);
      enche(c, liq, 0.1);
      c.save(); c.clip(liq); for (let i = 0; i < 90; i++) ov(c, r(300, 580), r(300, 410), r(2, 6), r(1, 3), 0.28); c.restore();
      ach.push({ t: 'seta', x: 0.7, y: 0.74, dx: 0.06, dy: 0.14, txt: 'Líquido livre com debris (hemoperitônio)' });
    }
    return { cv: finalizaUS(E, g, { rot: 'TV · ÚTERO SAGITAL', preset: 'GINECO', cm: 10 }), ach };
  };
  // transvaginal: anexo com anel tubário (gravidez ectópica)
  const usAnexo = () => {
    const { g, E, c } = novoUS('endo', 0.3);
    // ovário com folículos
    ov(c, 450, 200, 78, 56, 0.36);
    for (const [x, y, rr] of [[420, 190, 12], [470, 215, 9], [455, 175, 8], [495, 195, 7], [430, 225, 6]]) ov(c, x, y, rr, rr * 0.9, 0.02);
    // massa anexial com o anel ecogênico em volta de um pequeno saco
    const liq = pts([[120, 250], [300, 240], [400, 300], [380, 390], [220, 400], [110, 330]]);
    enche(c, liq, 0.1);
    c.save(); c.clip(liq); for (let i = 0; i < 80; i++) ov(c, r(110, 400), r(240, 400), r(2, 6), r(1, 3), 0.28); c.restore();
    ov(c, 250, 220, 58, 50, 0.55);
    ov(c, 250, 220, 40, 34, 0.86);
    ov(c, 250, 220, 18, 15, 0.02);
    return { cv: finalizaUS(E, g, { rot: 'TV · ANEXO DIREITO', preset: 'GINECO', cm: 10 }), ach: [
      { t: 'seta', x: 0.43, y: 0.43, dx: 0.12, dy: -0.28, txt: 'Anel tubário: anel ecogênico em volta de um pequeno saco, fora do útero' },
      { t: 'seta', x: 0.73, y: 0.4, dx: 0.12, dy: 0.32, txt: 'Ovário direito separado da massa' },
      { t: 'seta', x: 0.35, y: 0.72, dx: -0.12, dy: 0.15, txt: 'Líquido com debris' }
    ] };
  };
  // obstétrico: cabeça fetal no plano do DBP e placenta anterior
  const usFeto = () => {
    const { g, E, c } = novoUS('convexo', 0.03);
    paredeUS(c, g, 36, 50, 74);
    enche(c, pts([[0, 74], [640, 74], [640, 150], [460, 160], [300, 165], [150, 158], [0, 150]]), 0.5);
    traco(c, [[0, 151], [180, 160], [320, 166], [470, 161], [640, 151]], 0.9, 4);
    const fx = 330, fy = 310;
    ov(c, fx, fy, 112, 90, 0.95, -0.12);
    ov(c, fx, fy, 104, 82, 0.16, -0.12);
    traco(c, [[fx - 96, fy + 10], [fx, fy + 0], [fx + 96, fy - 14]], 0.75, 3);
    ov(c, fx - 30, fy + 3, 16, 7, 0.03, -0.12);
    ov(c, fx + 22, fy - 18, 26, 16, 0.1, -0.12); ov(c, fx + 22, fy + 16, 26, 16, 0.1, -0.12);
    sombraUS(c, g, fx + 10, fy + 92, 70, 0.55);
    // corpo fetal ao lado
    ov(c, 120, 330, 60, 80, 0.3, 0.2);
    const cv = finalizaUS(E, g, { rot: 'OBSTÉTRICO · DBP', preset: 'OBST', g: 52 });
    const k = cv.getContext('2d');
    const a = [fx - 6 - Math.sin(-0.12) * 0, fy - 90], b = [fx + 6, fy + 90];
    k.strokeStyle = '#f3e36a'; k.lineWidth = 1.5; k.setLineDash([5, 4]);
    k.beginPath(); k.moveTo(a[0] - 10, a[1] + 1); k.lineTo(b[0] + 10, b[1] - 1); k.stroke(); k.setLineDash([]);
    texto(k, 'DBP 8,4 cm · 33s2d', 470, 60, 13, '#f3e36a');
    texto(k, 'FCF 142 bpm', 470, 78, 13, '#f3e36a');
    return { cv, ach: [
      { t: 'seta', x: 0.5, y: 0.27, dx: 0.18, dy: -0.12, txt: 'Placenta anterior homogênea, sem hematoma retroplacentário' },
      { t: 'seta', x: fx / UW + 0.17, y: fy / UH, dx: 0.12, dy: 0.2, txt: 'Polo cefálico: biometria compatível com 33 semanas' },
      { t: 'seta', x: 0.2, y: 0.48, dx: -0.06, dy: -0.18, txt: 'Líquido amniótico normal' }
    ] };
  };
  // compressão venosa com Doppler colorido, em tela dividida
  const usVeia = (o = {}) => {
    const W = UW, H = UH, ach = [];
    const cv = tela(W, H), c = cv.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (const [i, comp] of [[0, false], [1, true]]) {
      const x0 = i ? 328 : 18, x1 = x0 + 294;
      const g = geo('linear', H, x0, x1);
      const [E, k] = camada(W, H);
      k.fillStyle = cz(0.3); k.fillRect(0, 0, W, H);
      const d = comp ? -26 : 0;
      k.fillStyle = cz(0.22); k.fillRect(0, 36, W, 70 + d);
      traco(k, [[x0, 38], [x1, 38]], 0.95, 4);
      traco(k, [[x0, 106 + d], [x1, 108 + d]], 0.85, 3);
      k.strokeStyle = cz(0.5); k.lineWidth = 1.2;
      for (let j = 0; j < 8; j++) { const y = 120 + d + j * 12; k.beginPath(); k.moveTo(x0, y); k.lineTo(x1, y + r(-3, 3)); k.stroke(); }
      const ax = x0 + 105, ay = 230 + d * 0.6, vx = x0 + 192, vy = 240 + d * 0.6;
      ov(k, ax, ay, 30, comp ? 27 : 30, 0.02);
      k.strokeStyle = cz(0.9); k.lineWidth = 3.5; elipse(k, ax, ay, 30, comp ? 27 : 30); k.stroke();
      const patente = !o.trombo;
      const vry = comp && patente ? 3 : 32;
      ov(k, vx, vy, comp && patente ? 46 : 44, vry, o.trombo ? 0.32 : 0.02);
      if (o.trombo) { k.save(); elipse(k, vx, vy, 44, 32); k.clip(); for (let j = 0; j < 30; j++) ov(k, vx + r(-40, 40), vy + r(-28, 28), r(3, 8), r(2, 5), r(0.2, 0.5)); k.restore(); }
      k.strokeStyle = cz(0.85); k.lineWidth = 2.5; elipse(k, vx, vy, comp && patente ? 46 : 44, vry); k.stroke();
      enche(k, pts([[x0, 360], [x1, 350], [x1, 480], [x0, 480]]), 0.3);
      const img = finalizaUS(E, g, { semMoldura: true, grao: 2.6 });
      c.save(); c.beginPath(); c.rect(x0, 36, x1 - x0, H - 50); c.clip(); c.drawImage(img, 0, 0); c.restore();
      // Doppler colorido no painel sem compressão
      if (!comp) {
        c.strokeStyle = 'rgba(120,230,140,.9)'; c.lineWidth = 1.5; c.strokeRect(x0 + 40, 150, 220, 180);
        const ga = c.createRadialGradient(ax, ay, 2, ax, ay, 28); ga.addColorStop(0, 'rgba(255,236,120,.95)'); ga.addColorStop(0.5, 'rgba(240,70,40,.9)'); ga.addColorStop(1, 'rgba(150,20,20,.85)');
        c.fillStyle = ga; elipse(c, ax, ay, 26, 26); c.fill();
        if (patente) { const gv = c.createRadialGradient(vx, vy, 2, vx, vy, 40); gv.addColorStop(0, 'rgba(120,220,255,.95)'); gv.addColorStop(0.6, 'rgba(30,90,230,.9)'); gv.addColorStop(1, 'rgba(10,30,150,.85)'); c.fillStyle = gv; elipse(c, vx, vy, 40, 28); c.fill(); }
        const gs = c.createLinearGradient(0, 150, 0, 330); gs.addColorStop(0, '#ffe27a'); gs.addColorStop(0.45, '#c2241c'); gs.addColorStop(0.5, '#000'); gs.addColorStop(0.55, '#1840c8'); gs.addColorStop(1, '#7fd7ff');
        c.fillStyle = gs; c.fillRect(x1 - 14, 150, 8, 180);
      }
      texto(c, comp ? 'COM COMPRESSÃO' : 'SEM COMPRESSÃO', x0 + 8, 44, 12, 'rgba(240,244,248,.92)', 'left', '700');
      texto(c, 'A', ax - 4, ay - 50, 12, '#f3e36a', 'left', '700');
      texto(c, 'V', vx - 4, vy - 52, 12, '#f3e36a', 'left', '700');
      if (comp) {
        ach.push(patente
          ? { t: 'seta', x: (vx) / W, y: (vy) / H, dx: 0.0, dy: 0.25, txt: 'Veia colaba totalmente: sem trombose' }
          : { t: 'seta', x: (vx + 20) / W, y: (vy) / H, dx: 0.0, dy: 0.26, txt: 'Veia não compressível, com trombo ecogênico' });
      } else if (o.trombo) ach.push({ t: 'seta', x: (vx) / W, y: (vy + 20) / H, dx: 0.04, dy: 0.24, txt: 'Sem fluxo ao Doppler colorido na veia' });
    }
    texto(c, 'UPA V. ESPERANÇA', 10, 8, 12, 'rgba(214,222,230,.88)');
    texto(c, 'L12-4 · 10 MHz · PROF 4 cm', W - 10, 8, 12, 'rgba(214,222,230,.88)', 'right');
    texto(c, o.local || 'V. FEMORAL COMUM E · TRANSVERSAL', 10, H - 22, 13, 'rgba(240,244,248,.92)', 'left', '700');
    return { cv, ach };
  };
  // pulmão em modo B; o.tipo: 'A' (linhas A), 'B' (linhas B), 'consolida', 'derrame'
  const usPulmao = (o = {}) => {
    const tipo = o.tipo || 'A', mold = o.semMoldura;
    const conv = tipo === 'consolida' || tipo === 'derrame';
    const { g, E, c } = novoUS(conv ? 'convexo' : 'linear', 0.3);
    const ach = [];
    if (!conv) {
      c.fillStyle = cz(0.24); c.fillRect(0, 36, UW, 40);
      c.fillStyle = cz(0.34); c.fillRect(0, 76, UW, 80);
      c.strokeStyle = cz(0.55); c.lineWidth = 1.2;
      for (let j = 0; j < 7; j++) { const y = 82 + j * 11; c.beginPath(); c.moveTo(150, y); c.lineTo(490, y + r(-3, 3)); c.stroke(); }
      traco(c, [[150, 38], [490, 38]], 0.95, 4);
      const yp = 172;
      c.fillStyle = cz(0.14); c.fillRect(0, yp, UW, UH - yp);
      // costelas com sombra (sinal do morcego)
      for (const x of [190, 450]) { c.fillStyle = cz(1); c.beginPath(); c.ellipse(x, 150, 42, 20, 0, Math.PI, 0); c.fill(); sombraUS(c, g, x, 150, 42, 0.96); }
      traco(c, [[232, yp], [408, yp]], 1, 4);
      if (tipo === 'A') {
        for (let k = 2; k <= 4; k++) { const y = 36 + (yp - 36) * k; if (y < UH) traco(c, [[236, y], [404, y]], 0.85 - k * 0.1, 3); }
        ach.push({ t: 'seta', x: 0.5, y: yp / UH, dx: 0.12, dy: -0.18, txt: 'Linha pleural' }, { t: 'seta', x: 0.6, y: (36 + (yp - 36) * 2) / UH, dx: 0.14, dy: 0.1, txt: 'Linhas A (artefatos de repetição)' });
      } else {
        for (const x of [262, 318, 380]) {
          const gr = c.createLinearGradient(x - 12, 0, x + 12, 0);
          gr.addColorStop(0, cz(1, 0)); gr.addColorStop(0.5, cz(1, 0.95)); gr.addColorStop(1, cz(1, 0));
          c.fillStyle = gr; c.beginPath(); c.moveTo(x - 7, yp); c.lineTo(x - 13, UH); c.lineTo(x + 13, UH); c.lineTo(x + 7, yp); c.closePath(); c.fill();
        }
        ach.push({ t: 'seta', x: 315 / UW, y: 0.62, dx: 0.17, dy: 0.12, txt: 'Linhas B: verticais, do pleura ao fundo, apagam as linhas A' });
      }
      return { cv: finalizaUS(E, g, { rot: tipo === 'A' ? 'PULMÃO · LINHAS A' : 'PULMÃO · LINHAS B DIFUSAS', preset: 'PULMÃO', cm: 6, grao: 3.6, semMoldura: mold }), ach };
    }
    paredeUS(c, g, 36, 50, 82);
    if (tipo === 'consolida') {
      // pulmão hepatizado com broncogramas aéreos
      const cons = pts([[110, 100], [520, 100], [560, 220], [470, 300], [380, 270], [300, 330], [210, 280], [120, 250]]);
      enche(c, cons, 0.46);
      c.save(); c.clip(cons);
      c.strokeStyle = cz(1); c.lineCap = 'round';
      for (const [x, y, a] of [[220, 140, 0.9], [330, 130, 1.3], [430, 150, 1.9]]) arvore(c, x, y, a, 42, 5, 2, { abre: 0.5 });
      for (let i = 0; i < 25; i++) ov(c, r(150, 500), r(120, 280), r(2, 4), r(2, 3), 1);
      c.restore();
      traco(c, [[110, 98], [520, 98]], 0.95, 3);
      ach.push({ t: 'seta', x: 0.55, y: 0.4, dx: 0.16, dy: -0.2, txt: 'Consolidação de aspecto "hepatizado"' }, { t: 'seta', x: 0.36, y: 0.32, dx: -0.12, dy: 0.32, txt: 'Broncograma aéreo (pontos e ramos brilhantes)' });
    } else {
      // corte coronal no flanco D: fígado à direita da tela (caudal), diafragma em cúpula, derrame anecoico acima
      const diaf = [[318, 82], [330, 150], [352, 225], [392, 295], [448, 352], [530, 398], [640, 422]];
      figadoUS(c, curva([[318, 82, 1], ...diaf.slice(1, -1), [640, 422, 1], [640, 82, 1]]));
      ov(c, 520, 220, 34, 26, 0.04); ov(c, 470, 150, 16, 12, 0.05); // veias hepáticas
      const liq = curva([[50, 82, 1], [318, 82, 1], ...diaf.slice(1, 5), [470, 380], [380, 428], [230, 440], [110, 420], [40, 320]]);
      enche(c, liq, 0.015);
      // pulmão atelectásico flutuando ("língua")
      const pul = curva([[46, 96], [150, 92], [228, 128], [262, 170], [222, 196], [140, 214], [70, 206], [36, 160]]);
      enche(c, pul, 0.5); c.save(); c.clip(pul); for (let i = 0; i < 14; i++) ov(c, r(60, 240), r(105, 200), r(3, 8), r(2, 4), r(0.55, 0.85)); c.restore();
      traco(c, diaf, 0.97, 7);
      // corpos vertebrais no campo distante, visíveis através do líquido
      for (let i = 0; i < 4; i++) {
        const x = 112 + i * 64, y = 372 - i * 3;
        c.fillStyle = cz(0.95); c.beginPath(); c.roundRect ? c.roundRect(x, y, 56, 12, 4) : c.rect(x, y, 56, 12); c.fill();
        sombraUS(c, g, x + 28, y + 12, 28, 0.9);
      }
      ach.push({ t: 'seta', x: 0.4, y: 0.5, dx: -0.04, dy: 0.1, txt: 'Derrame pleural anecoico acima do diafragma' },
        { t: 'seta', x: 0.42, y: 0.78, dx: 0.1, dy: 0.1, txt: 'Coluna visível acima do diafragma ("sinal da coluna")' },
        { t: 'seta', x: 0.22, y: 0.33, dx: 0.12, dy: -0.15, txt: 'Pulmão atelectásico flutuando no líquido' },
        { t: 'seta', x: 0.62, y: 0.6, dx: 0.14, dy: -0.12, txt: 'Diafragma' });
    }
    return { cv: finalizaUS(E, g, { rot: tipo === 'consolida' ? 'PULMÃO · BASE' : (o.lado === 'E' ? 'BASE E' : 'BASE D') + ' · DERRAME', preset: 'PULMÃO' }), ach };
  };
  // coração em eixo curto paraesternal; o.d (sinal do D), o.dilatado, o.hiper
  const usPSAX = (o = {}) => {
    const { g, E, c } = novoUS('setorial', 0.05);
    traco(c, [[200, 70], [440, 70]], 0.4, 20);
    const cx = 330, cy = 270;
    const rv = o.d ? 1.7 : 1;
    const rvp = pts([[cx - 135 * rv, cy - 20], [cx - 80, cy - 110 - 25 * (rv - 1)], [cx + 40, cy - 125 - 25 * (rv - 1)], [cx + 70, cy - 95], [cx - 20, cy - 75], [cx - 95, cy - 20 + (rv - 1) * 30]]);
    enche(c, rvp, 0.42);
    const lvR = o.dilatado ? 118 : o.hiper ? 80 : 98, lvE = o.dilatado ? 14 : o.hiper ? 36 : 26;
    const lv = new Path2D(); lv.ellipse(cx, cy, lvR, lvR * 0.95, 0, 0, Math.PI * 2);
    enche(c, lv, 0.46);
    c.save(); c.clip(rvp);
    const rvc = pts([[cx - 120 * rv, cy - 22], [cx - 80, cy - 96 - 25 * (rv - 1)], [cx + 35, cy - 110 - 25 * (rv - 1)], [cx + 58, cy - 92], [cx - 20, cy - 80], [cx - 88, cy - 26 + (rv - 1) * 30]]);
    enche(c, rvc, 0.02);
    c.restore();
    // cavidade do VE (em D quando o septo retifica)
    const cav = o.d
      ? pts([[cx - 60, cy - 50, 1], [cx + 50, cy - 62, 1], [cx + 72, cy], [cx + 45, cy + 62], [cx - 30, cy + 66], [cx - 66, cy + 15]])
      : (() => { const p = new Path2D(); p.ellipse(cx, cy, lvR - lvE, (lvR - lvE) * 0.95, 0, 0, Math.PI * 2); return p; })();
    enche(c, cav, 0.02);
    // músculos papilares
    ov(c, cx - (lvR - lvE) * 0.55, cy + (lvR - lvE) * 0.55, 13, 10, 0.5); ov(c, cx + (lvR - lvE) * 0.55, cy + (lvR - lvE) * 0.5, 13, 10, 0.5);
    const per = o.derrame ? 26 : 0;
    if (per) {
      // faixa anecoica entre o epicárdio e o pericárdio, maior atrás do VE
      const anel = new Path2D();
      anel.ellipse(cx - 10, cy - 4, lvR + 18 + per + (rv - 1) * 25, lvR + 12 + per, 0, -0.12, Math.PI * 1.06);
      anel.ellipse(cx - 10, cy - 10, lvR + 9 + (rv - 1) * 25, lvR + 5, 0, Math.PI * 1.06, -0.12, true);
      c.fillStyle = cz(0.015); c.fill(anel);
    }
    c.strokeStyle = cz(0.9); c.lineWidth = 5; c.beginPath(); c.ellipse(cx - 10, cy - 10 + (per ? 6 : 0), lvR + 18 + per + (rv - 1) * 25, lvR + 12 + per, 0, -0.15, Math.PI * 1.05); c.stroke();
    const ach = [];
    if (o.d) ach.push({ t: 'seta', x: (cx - 20) / UW, y: (cy - 58) / UH, dx: 0.18, dy: -0.15, txt: 'Septo retificado: VE em "D"' }, { t: 'seta', x: (cx - 110) / UW, y: (cy - 60) / UH, dx: -0.1, dy: 0.3, txt: 'VD dilatado' });
    else if (o.dilatado) ach.push({ t: 'seta', x: cx / UW, y: cy / UH, dx: 0.2, dy: 0.22, txt: 'VE dilatado, paredes finas' });
    else if (o.hiper) ach.push({ t: 'seta', x: cx / UW, y: cy / UH, dx: 0.2, dy: 0.22, txt: 'VE pequeno e hiperdinâmico' });
    else if (o.derrame) ach.push({ t: 'seta', x: cx / UW, y: (cy + lvR + 22) / UH, dx: 0.2, dy: 0.06, txt: 'Derrame pericárdico pequeno (faixa anecoica)' }, { t: 'seta', x: (cx - 30) / UW, y: cy / UH, dx: -0.22, dy: -0.2, txt: 'VE com contração preservada, sem colapso do VD' });
    else ach.push({ t: 'seta', x: cx / UW, y: cy / UH, dx: 0.2, dy: 0.22, txt: 'VE redondo, VD em crescente: proporção normal' }, { t: 'seta', x: (cx + 105) / UW, y: (cy + 60) / UH, dx: 0.06, dy: 0.18, txt: 'Pericárdio sem derrame' });
    return { cv: finalizaUS(E, g, { rot: 'PARAESTERNAL · EIXO CURTO', preset: 'CARDÍACO', foco: 0.55 }), ach };
  };
  // apical 4 câmaras; o.vd (VD dilatado)
  const usA4C = (o = {}) => {
    const { g, E, c } = novoUS('setorial', 0.05);
    const ax = 330, ay = 60;
    enche(c, pts([[ax - 10, ay], [ax + 150, 300], [ax + 140, 340], [ax - 160, 340], [ax - 170, 300]]), 0.45);
    const vd = o.vd ? 1.55 : 1;
    // VE à direita da tela, VD à esquerda
    enche(c, pts([[ax + 8, ay + 40], [ax + 105 / (o.vd ? 1.25 : 1), 230], [ax + 95, 318], [ax + 16, 320], [ax + 12, 200]]), 0.02);
    enche(c, pts([[ax - 14, ay + 70], [ax - 12, 200], [ax - 18, 320], [ax - 70 * vd - 20, 318], [ax - 78 * vd, 240]]), 0.02);
    // átrios
    enche(c, pts([[ax + 14, 352], [ax + 100, 350], [ax + 120, 410], [ax + 70, 445], [ax + 16, 430]]), 0.02);
    enche(c, pts([[ax - 14, 352], [ax - 90, 350], [ax - 115, 405], [ax - 70, 440], [ax - 16, 428]]), 0.02);
    // valvas mitral e tricúspide
    traco(c, [[ax + 18, 330], [ax + 48, 356]], 0.95, 4); traco(c, [[ax + 92, 330], [ax + 70, 357]], 0.95, 4);
    traco(c, [[ax - 20, 322], [ax - 46, 348]], 0.95, 4); traco(c, [[ax - 70 * vd - 10, 322], [ax - 64 * vd, 350]], 0.95, 4);
    traco(c, [[ax - 180, 350], [ax + 180, 350]], 0.3, 1);
    const ach = o.vd
      ? [{ t: 'seta', x: (ax - 60 * vd) / UW, y: 0.5, dx: -0.12, dy: -0.22, txt: 'VD dilatado: maior que o VE (VD/VE > 1)' }, { t: 'seta', x: (ax + 50) / UW, y: 0.5, dx: 0.18, dy: -0.18, txt: 'VE comprimido' }]
      : [{ t: 'seta', x: (ax + 50) / UW, y: 0.5, dx: 0.18, dy: -0.18, txt: 'VE maior que o VD: proporção normal' }];
    return { cv: finalizaUS(E, g, { rot: 'APICAL · 4 CÂMARAS', preset: 'CARDÍACO', foco: 0.5 }), ach };
  };
  // eixo longo paraesternal (usado no alto do modo M cardíaco)
  const usPLAX = (o = {}) => {
    const { g, E, c } = novoUS('setorial', 0.04);
    paredeUS(c, g, 36, 52, 92);
    const k = o.dilatado ? 1.35 : o.hiper ? 0.72 : 1;
    const sy = 172, py = sy + 38 + 70 * k; // septo e parede posterior
    enche(c, pts([[120, 104], [560, 92], [560, sy - 22], [120, sy - 8]]), 0.03); // VD
    enche(c, pts([[110, sy - 10], [430, sy - 22], [600, sy - 30], [600, sy - 4], [430, sy + 6], [110, sy + 26]]), 0.46); // septo e parede anterior da aorta
    enche(c, pts([[110, sy + 26], [430, sy + 6], [445, py - 10], [120, py + 10]]), 0.02); // VE
    enche(c, pts([[430, sy + 6], [600, sy - 4], [600, sy + 48], [440, sy + 52]]), 0.03); // raiz da aorta
    traco(c, [[470, sy + 8], [500, sy + 28]], 0.9, 2); traco(c, [[470, sy + 48], [500, sy + 30]], 0.9, 2);
    traco(c, [[430, sy + 52], [600, sy + 46]], 0.85, 5); // parede posterior da aorta
    enche(c, pts([[445, sy + 58], [600, sy + 52], [610, py + 30], [460, py + 34]]), 0.02); // AE
    traco(c, [[438, sy + 56], [400, sy + 58 + 22 * k]], 0.95, 4); // folheto anterior da mitral
    traco(c, [[455, py + 10], [415, py - 14]], 0.95, 4); // folheto posterior
    enche(c, pts([[120, py + 10], [445, py - 10], [460, py + 26], [125, py + 42]]), 0.48); // parede posterior do VE
    traco(c, [[110, py + 46], [460, py + 30], [600, py + 50]], 0.98, 6); // pericárdio
    ov(c, 470, py + 78, 20, 17, 0.02); // aorta descendente
    return { g, cv: finalizaUS(E, g, { rot: 'PARAESTERNAL · EIXO LONGO', preset: 'CARDÍACO', semMoldura: !!o.semMoldura }) };
  };
  // veia cava inferior em subcostal (usado no alto do modo M)
  const usVCIb = (o = {}) => {
    const { g, E, c } = novoUS('convexo', 0.3);
    figadoUS(c, pts([[0, 36], [640, 36], [640, 400], [0, 400]]));
    const d = o.pletorica ? 30 : 13;
    enche(c, pts([[60, 250 - d], [380, 240 - d], [520, 210 - d], [600, 205 - d], [600, 230 + d], [520, 240 + d], [380, 255 + d], [60, 262 + d]]), 0.02);
    traco(c, [[60, 250 - d], [380, 240 - d], [600, 205 - d]], 0.85, 3); traco(c, [[60, 262 + d], [380, 255 + d], [600, 230 + d]], 0.85, 3);
    traco(c, [[300, 120], [380, 200], [400, 240 - d]], 0.02, 14);
    return { g, cv: finalizaUS(E, g, { semMoldura: true }) };
  };

  // ---------------------------------------------------------------- modo M (tela dividida)
  // perfil(prof 0..1, tempo 0..1) → [eco, dinâmico 0..1]
  const modoM = (topo, cursorX, perfil, o = {}) => {
    const W = UW, H = UH, ach = [];
    const cv = tela(W, H), c = cv.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    // modo B no alto (recortado no leque), com a linha do cursor
    const [sx, sy, sw, sh] = o.recorte || [0, 30, UW, UH - 30];
    const bh = 214, bw = (sw / sh) * bh, bx = (W - bw) / 2, by = 8;
    c.drawImage(topo, sx, sy, sw, sh, bx, by, bw, bh);
    const cx = bx + ((cursorX * UW - sx) / sw) * bw;
    c.strokeStyle = 'rgba(120,200,255,.95)'; c.setLineDash([4, 4]); c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(cx, by + 4); c.lineTo(cx, by + bh); c.stroke(); c.setLineDash([]);
    // traçado do modo M
    const mx = 40, my = bh + 18, mw = W - 70, mh = H - my - 30;
    const im = c.createImageData(mw, mh), p = im.data;
    const linha = new Float32Array(mh);
    for (let y = 0; y < mh; y++) linha[y] = Math.max(0, gauss() * 0.35 + 0.6);
    for (let x = 0; x < mw; x++) {
      const t = x / mw;
      for (let y = 0; y < mh; y++) {
        const [e, din] = perfil(y / mh, t, x);
        const s = din > 0 ? (1 - din) * linha[y] + din * Math.max(0, gauss() * 0.4 + 0.6) : linha[y];
        const v = lim(e * s * 1.25) * 255;
        const i = (y * mw + x) * 4;
        p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255;
      }
    }
    c.putImageData(im, mx, my);
    c.strokeStyle = 'rgba(200,210,220,.5)'; c.lineWidth = 1; c.strokeRect(mx, my, mw, mh);
    // marcas de tempo e ECG
    c.fillStyle = 'rgba(214,222,230,.85)';
    for (let i = 0; i <= 4; i++) c.fillRect(mx + (mw * i) / 4, my + mh, 1, 6);
    if (o.ecg) {
      c.strokeStyle = '#4fd18b'; c.lineWidth = 1.6; c.beginPath();
      for (let x = 0; x < mw; x++) {
        const f = ((x / mw) * o.ecg) % 1;
        const y = my + mh - 14 - (f < 0.03 ? Math.sin((f / 0.03) * Math.PI) * 16 : f > 0.25 && f < 0.37 ? Math.sin(((f - 0.25) / 0.12) * Math.PI) * 4 : 0);
        x ? c.lineTo(mx + x, y) : c.moveTo(mx + x, y);
      }
      c.stroke();
    }
    texto(c, 'UPA V. ESPERANÇA', 10, 8, 12, 'rgba(214,222,230,.88)');
    texto(c, o.sonda || '', W - 10, 8, 12, 'rgba(214,222,230,.88)', 'right');
    texto(c, 'MODO M', W - 10, 24, 12, 'rgba(160,200,230,.9)', 'right');
    if (o.rot) texto(c, o.rot, 10, H - 22, 13, 'rgba(240,244,248,.92)', 'left', '700');
    return { cv, mx: mx / W, my: my / H, mw: mw / W, mh: mh / H };
  };
  // pulmão em modo M: 'praia' (deslizamento presente), 'codigo' (código de barras) ou 'ponto' (ponto pulmonar)
  const usMPulmao = (o = {}) => {
    const topo = usPulmao({ tipo: 'A', semMoldura: true }).cv;
    const yp = 0.3;
    const sem = t => o.tipo === 'codigo' || (o.tipo === 'ponto' && ((t > 0.28 && t < 0.52) || t > 0.8));
    const res = modoM(topo, 0.5, (y, t) => {
      if (y < 0.03) return [0.9, 0];
      if (y < 0.1) return [0.3 + 0.3 * (Math.sin(y * 300) > 0.6), 0];
      if (y < yp - 0.012) return [0.38 + 0.25 * (Math.sin(y * 210) > 0.7), 0];
      if (y < yp + 0.012) return [1, 0];
      const k = 1 - (y - yp) * 0.7;
      if (sem(t)) {
        const a = Math.abs(y - yp * 2) < 0.012 || Math.abs(y - yp * 3) < 0.012 ? 0.7 : 0;
        return [Math.max(a, 0.3 * k), 0];
      }
      return [0.5 * k, 1];
    }, { rot: o.tipo === 'codigo' ? 'PULMÃO · SEM DESLIZAMENTO' : o.tipo === 'ponto' ? 'PULMÃO · PONTO PULMONAR' : 'PULMÃO · DESLIZAMENTO PRESENTE', sonda: 'L12-4 · 10 MHz', recorte: [150, 36, 340, 430] });
    const yy = res.my + res.mh * 0.65;
    const ach = [{ t: 'seta', x: res.mx + res.mw * 0.12, y: res.my + res.mh * yp, dx: -0.0, dy: -0.12, txt: 'Linha pleural' }];
    if (o.tipo === 'codigo') ach.push({ t: 'seta', x: res.mx + res.mw * 0.6, y: yy, dx: 0.1, dy: -0.22, txt: 'Sinal do código de barras (estratosfera): sem deslizamento pleural' });
    else if (o.tipo === 'ponto') ach.push({ t: 'seta', x: res.mx + res.mw * 0.28, y: yy, dx: 0.05, dy: -0.24, txt: 'Ponto pulmonar: praia e código de barras se alternam (pneumotórax)' });
    else ach.push({ t: 'seta', x: res.mx + res.mw * 0.6, y: yy, dx: 0.1, dy: -0.22, txt: 'Sinal da praia: deslizamento pleural presente' });
    return { cv: res.cv, ach };
  };
  // VE em modo M (eixo longo paraesternal): o.septo e o.post = excursão relativa; o.dil, o.fc
  const usMVE = (o = {}) => {
    const plax = usPLAX({ dilatado: o.dil, hiper: o.hiper, semMoldura: true });
    const ciclos = (o.fc || 90) / 60 * 2.6;
    const cav = o.dil ? 0.36 : o.hiper ? 0.2 : 0.27;
    const res = modoM(plax.cv, 0.47, (y, t) => {
      const f = (t * ciclos) % 1, sis = f < 0.36 ? Math.sin((f / 0.36) * Math.PI) : 0;
      const s0 = 0.29 + (o.septo ?? 1) * 0.075 * sis;
      const p0 = 0.29 + 0.1 + cav - (o.post ?? 1) * 0.085 * sis;
      if (y < 0.1) return [0.42 + 0.3 * (Math.sin(y * 260) > 0.6), 0];
      if (y < 0.16) return [0.5, 0.2];
      if (y < s0) return [0.03, 0];
      if (y < s0 + 0.085) return [0.5, 0.15];
      if (y < p0) return [0.02, 0];
      if (y < p0 + 0.1) return [0.52, 0.15];
      if (y < p0 + 0.12) return [1, 0];
      return [0.2 * (1 - y), 0.3];
    }, { rot: 'VE · MODO M (EIXO LONGO)', sonda: 'P4-2 · 2,5 MHz', ecg: ciclos, recorte: [20, 36, 600, 430] });
    const X = k => res.mx + res.mw * k, Yp = k => res.my + res.mh * k;
    const sp = o.septo ?? 1, pp = o.post ?? 1, ach = [];
    // pontos no pico da sístole (fração 0,18 do 1º ciclo)
    const ts = 0.18 / ciclos + 1 / ciclos, ys = 0.29 + sp * 0.075 + 0.04, yq = 0.29 + 0.1 + cav - pp * 0.085 + 0.05;
    if (o.dil) {
      ach.push({ t: 'linha', x1: X(ts - 0.07), y1: Yp(0.36), x2: X(ts - 0.07), y2: Yp(0.29 + 0.1 + cav), txt: 'VE dilatado (DDVE ~6,5 cm)' });
      ach.push({ t: 'seta', x: X(ts + 0.22), y: Yp(ys), dx: 0.06, dy: -0.16, txt: 'Excursão global reduzida: FE baixa (~30%)' });
    } else if (o.hiper) {
      ach.push({ t: 'seta', x: X(ts), y: Yp((ys + yq) / 2), dx: 0.08, dy: -0.2, txt: 'VE hiperdinâmico: paredes quase se tocam na sístole' });
    } else {
      if (sp < 0.5) ach.push({ t: 'seta', x: X(ts + 0.1), y: Yp(ys - 0.02), dx: 0.07, dy: -0.17, txt: 'Septo quase imóvel: hipocinesia septal/anterior' });
      if (pp < 0.5) ach.push({ t: 'seta', x: X(ts + 0.1), y: Yp(yq), dx: 0.14, dy: -0.1, txt: 'Parede inferolateral acinética' });
      if (sp >= 0.5 && pp >= 0.5) ach.push({ t: 'seta', x: X(ts), y: Yp(ys), dx: 0.07, dy: -0.17, txt: 'Espessamento e excursão normais' });
    }
    return { cv: res.cv, ach, res };
  };
  // VCI subcostal em modo M: o.pletorica ou fina com colapso
  const usMVCI = (o = {}) => {
    const topo = usVCIb(o).cv;
    const res = modoM(topo, 0.42, (y, t) => {
      const resp = Math.max(0, Math.sin(t * Math.PI * 2 * 2.4));
      const base = o.pletorica ? 0.2 : 0.09, col = o.pletorica ? 0.06 : 0.72;
      const d = base * (1 - col * resp), cy = 0.5;
      if (Math.abs(y - (cy - d)) < 0.015 || Math.abs(y - (cy + d)) < 0.015) return [0.95, 0];
      if (Math.abs(y - cy) < d) return [0.02, 0];
      return [0.45, 0.25];
    }, { rot: 'VCI · SUBCOSTAL · MODO M', sonda: 'C5-1 · 3,5 MHz', recorte: [40, 36, 560, 430] });
    return { cv: res.cv, ach: [o.pletorica
      ? { t: 'seta', x: res.mx + res.mw * 0.4, y: res.my + res.mh * 0.5, dx: 0.12, dy: -0.25, txt: 'VCI pletórica (~2,4 cm), sem variação respiratória' }
      : { t: 'seta', x: res.mx + res.mw * 0.4, y: res.my + res.mh * 0.5, dx: 0.12, dy: -0.25, txt: 'VCI fina, com colapso inspiratório > 50%' }] };
  };

  // ==== DESENHOS: FIM ====

  // ==== QUAL IMAGEM CADA CASO MOSTRA ====
  // VIS[exame][caso] = lista de [desenho, opções, título]; '_' é o exame normal.
  const TX = 'Tórax PA', FAST_N = ['usFast', {}, 'FAST · janela hepatorrenal (Morison)'];
  const PRAIA = ['usMPulmao', { tipo: 'praia' }, 'Pulmão · modo M'];
  const VIS = {
    rx: {
      _: [['rxTorax', {}, TX]],
      pac: [['rxTorax', { consol: [{ lado: 'D' }] }, TX]],
      dengue: [['rxTorax', { derrame: [{ lado: 'D', alt: 0.04 }] }, TX]],
      asma: [['rxTorax', { hiper: 1 }, TX]],
      eap: [['rxTorax', { cardio: 1, edema: 1, kerley: 1, cefal: 1, derrame: [{ lado: 'D', alt: 0.03, semRotulo: 1 }, { lado: 'E', alt: 0.03, semRotulo: 1 }] }, TX]],
      sepse: [['rxTorax', { consol: [{ lado: 'E' }] }, TX]],
      pneumotorax: [['rxTorax', { pnx: { lado: 'D' } }, TX]],
      dpoc: [['rxTorax', { hiper: 2 }, TX]],
      trauma: [['rxTorax', { fx: { lado: 'E', arcos: [9, 10] } }, TX]],
      pnxhiper: [['rxTorax', { pnx: { lado: 'E', tensao: 1 } }, TX]],
      hemotorax: [['rxTorax', { derrame: [{ lado: 'E', alt: 0.27 }], fx: { lado: 'E', arcos: [6, 7, 8] } }, TX]]
    },
    rx_abd: {
      _: [['rxAbdome', {}, 'Abdome · deitado (AP)']],
      obstrucao: [['rxAbdome', { obstr: 1, empe: 1 }, 'Abdome · em pé'], ['rxAbdome', { obstr: 1 }, 'Abdome · deitado (AP)']]
    },
    rx_ext: {
      _: [['rxMembro', { regiao: 'mao' }, 'Mão e punho · PA']],
      ferimento: [['rxMembro', { regiao: 'mao' }, 'Mão · PA']],
      celulite: [['rxMembro', { regiao: 'tornozelo' }, 'Tornozelo · mortise']],
      escorpiao: [['rxMembro', { regiao: 'tornozelo' }, 'Tornozelo · mortise']],
      entorse: [['rxMembro', { regiao: 'tornozelo', edema: 1 }, 'Tornozelo D · mortise']],
      fratura: [['rxMembro', { regiao: 'mao', colles: 1 }, 'Punho D · PA'], ['rxMembro', { regiao: 'mao', colles: 1, perfil: 1 }, 'Punho D · perfil']]
    },
    tc_cranio: {
      _: [['tcCranio', {}, 'TC de crânio · ventrículos'], ['tcCranio', { nivel: 'cisternas' }, 'TC de crânio · cisternas']],
      tce: [['tcCranio', { extradural: 1, desvio: 0.032 }, 'TC de crânio · hematoma extradural']],
      avc: [['tcCranio', { nivel: 'cisternas', acmHiper: 1 }, 'TC de crânio · ACM hiperdensa'], ['tcCranio', { insula: 1 }, 'TC de crânio · núcleos da base e ínsula']]
    },
    tc_abd: {
      _: [['tcAbdome', { nivel: 'renal' }, 'TC de abdome · rins']],
      apendicite: [['tcAbdome', { nivel: 'inf', apendicite: 1 }, 'TC de abdome · fossa ilíaca D']],
      colica: [['tcAbdome', { nivel: 'pelve', contraste: false, calculoJUV: 1 }, 'TC sem contraste · pelve'], ['tcAbdome', { nivel: 'renal', contraste: false, hidro: 1 }, 'TC sem contraste · rins']],
      colecistite: [['tcAbdome', { nivel: 'sup', colecistite: 1 }, 'TC de abdome · vesícula']],
      pancreatite: [['tcAbdome', { nivel: 'panc', pancreatite: 1, esteatose: 1 }, 'TC de abdome · pâncreas']],
      obstrucao: [['tcAbdome', { nivel: 'renal', obstr: 1 }, 'TC de abdome · alças']],
      trauma: [['tcAbdome', { nivel: 'sup', baco: 1 }, 'TC de abdome · baço']]
    },
    usg_abd: {
      _: [FAST_N, ['usVesicula', {}, 'Vesícula biliar']],
      pielo: [['usRim', {}, 'Rim D · longitudinal'], ['usRim', { lado: 'E' }, 'Rim E · longitudinal']],
      apendicite: [['usApendice', {}, 'Fossa ilíaca D · apêndice']],
      colica: [['usRim', { lado: 'E', hidro: 1 }, 'Rim E · longitudinal'], ['usBexigaCalculo', {}, 'Bexiga · junção ureterovesical E']],
      dengue: [['usVesicula', { parede: 'edema' }, 'Vesícula biliar'], ['usPelve', { liquido: 1 }, 'Pelve · fundo de saco']],
      colecistite: [['usVesicula', { calculo: 1, parede: 'espessa', peri: 1, distendida: 1 }, 'Vesícula biliar']],
      pancreatite: [['usPancreas', { edema: 1 }, 'Epigástrio · pâncreas'], ['usFast', { esteatose: 1 }, 'Fígado · janela hepatorrenal']]
    },
    usg_pelv: {
      _: sexo => sexo === 'F' ? [['usUtero', {}, 'Útero · transvaginal']] : [['usPelve', {}, 'Pelve · bexiga e próstata']],
      ectopica: [['usUtero', { liquido: 1 }, 'Útero · transvaginal'], ['usAnexo', {}, 'Anexo D · transvaginal']],
      preeclampsia: [['usFeto', {}, 'Obstétrico · biometria']],
      hiperemese: [['usUtero', { gest: 2 }, 'Útero · gestação de 9 semanas']]
    },
    doppler: {
      _: [['usVeia', {}, 'V. femoral comum E · compressão']],
      tvp: [['usVeia', { trombo: 1, local: 'V. FEMORAL COMUM E · TRANSVERSAL' }, 'V. femoral comum E · compressão']],
      tep: [['usVeia', { trombo: 1, local: 'V. POPLÍTEA D · TRANSVERSAL' }, 'V. poplítea D · compressão']],
      tvpdistal: [['usVeia', { trombo: 1, local: 'VV. TIBIAIS POSTERIORES E' }, 'Vv. tibiais posteriores E · compressão']]
    },
    pocus: {
      _: [PRAIA, FAST_N],
      pac: [['usPulmao', { tipo: 'consolida' }, 'Pulmão · base D'], ['usPSAX', {}, 'Coração · eixo curto']],
      dengue: [['usMVCI', {}, 'Veia cava inferior · modo M'], ['usPelve', { liquido: 1 }, 'Pelve · líquido livre'], ['usPulmao', { tipo: 'derrame' }, 'Base D · derrame']],
      iam: [['usMVE', { septo: 0.15 }, 'VE · modo M'], PRAIA],
      eap: [['usPulmao', { tipo: 'B' }, 'Pulmão · linhas B'], ['usMVE', { dil: 1, septo: 0.35, post: 0.35 }, 'VE · modo M'], ['usMVCI', { pletorica: 1 }, 'Veia cava inferior · modo M']],
      sepse: [['usMVE', { hiper: 1, septo: 1.4, post: 1.3, fc: 120 }, 'VE · modo M'], ['usMVCI', {}, 'Veia cava inferior · modo M'], ['usPulmao', { tipo: 'consolida' }, 'Pulmão · base E']],
      pcr: [['usMVE', { post: 0 }, 'VE · modo M'], ['usPSAX', {}, 'Coração · eixo curto'], PRAIA],
      ectopica: [['usFast', { liquido: 1 }, 'FAST · janela hepatorrenal (Morison)'], ['usPelve', { liquido: 1, debris: 1 }, 'FAST · pelve']],
      tep: [['usPSAX', { d: 1 }, 'Coração · eixo curto'], ['usA4C', { vd: 1 }, 'Coração · apical 4 câmaras'], ['usVeia', { trombo: 1, local: 'V. POPLÍTEA D · TRANSVERSAL' }, 'V. poplítea D · compressão']],
      pneumotorax: [['usMPulmao', { tipo: 'codigo' }, 'Hemitórax D anterior · modo M'], ['usMPulmao', { tipo: 'ponto' }, 'Hemitórax D lateral · modo M']],
      dpoc: [PRAIA, ['usPulmao', { tipo: 'A' }, 'Pulmão · modo B']],
      trauma: [['usFast', { baco: 1, liquido: 1 }, 'FAST · janela esplenorrenal'], ['usPelve', { liquido: 1 }, 'FAST · pelve'], PRAIA],
      pnxhiper: [['usMPulmao', { tipo: 'codigo' }, 'Hemitórax E · modo M'], ['usMVCI', { pletorica: 1 }, 'Veia cava inferior · modo M']],
      hemotorax: [['usPulmao', { tipo: 'derrame', lado: 'E' }, 'Base E · derrame (hemotórax)'], FAST_N, PRAIA],
      pericardite: [['usPSAX', { derrame: 1 }, 'Coração · eixo curto']]
    }
  };
  // Imagens reais de bancos didáticos (js/exames_reais.js): REAL[id] = { src, mini, tit, banco, autor, lic,
  // licUrl, url, ach, orig }; VISR[exame][caso] = lista de vistas. '_' vale para todos; '_F'/'_M' pelo sexo.
  // Cada item da lista é o id de uma imagem real ou um número: a vista desenhada de mesmo índice em VIS.
  const REAL = () => (window.UPA_REAIS && window.UPA_REAIS.IMG) || {};
  const VISR = () => (window.UPA_REAIS && window.UPA_REAIS.VIS) || {};
  const desenhadas = (caso, ex, sexo) => {
    const t = VIS[ex];
    if (!t) return [];
    let L = t[caso] || t._;
    if (typeof L === 'function') L = L(sexo);
    return L.map(([fn, op, tit]) => ({ fn, op: Object.assign({ fem: sexo === 'F' }, op), tit }));
  };
  // Caso com img: 'outro' (ou { exame: 'outro' }) usa as vistas daquele caso; semImg: [exames] mostra só o laudo.
  const CASO = id => (window.UPA && window.UPA.CASO && window.UPA.CASO[id]) || null;
  const vistas = (caso, ex, sexo) => {
    const cs = CASO(caso);
    if (cs && cs.semImg && cs.semImg.includes(ex)) return [];
    const ali = cs && cs.img && (typeof cs.img === 'string' ? cs.img : cs.img[ex]);
    if (ali) caso = ali;
    const D = desenhadas(caso, ex, sexo), t = VISR()[ex];
    // Caso com desenho próprio (alterado) e sem imagem real própria: fica o desenho, e não a imagem real normal.
    if (t && !t[caso] && VIS[ex] && VIS[ex][caso]) return D;
    const L = t && (t[caso] || t[sexo === 'F' ? '_F' : '_M'] || t._);
    if (!L || !L.length) return D;
    const out = L.map(it => typeof it === 'number' ? D[it] : REAL()[it] && { real: it, tit: REAL()[it].tit });
    return out.every(Boolean) ? out : D;
  };
  // imagens grandes ficam num cache curto (cada uma ocupa ~1 MB); as miniaturas, num cache permanente.
  const grandes = new Map(), minis = new Map();
  const imagem = (caso, ex, sexo, i) => {
    const k = `${caso}|${ex}|${sexo}|${i}`;
    if (grandes.has(k)) { const v = grandes.get(k); grandes.delete(k); grandes.set(k, v); return v; }
    const v = vistas(caso, ex, sexo)[i];
    if (!v) return null;
    if (v.real) { const f = REAL()[v.real]; return Object.assign({ real: true, id: v.real, ach: [] }, f); }
    semeia(k);
    const r = DES[v.fn](v.op);
    const out = { cv: r.cv, ach: r.ach || [], tit: v.tit };
    grandes.set(k, out);
    while (grandes.size > 6) grandes.delete(grandes.keys().next().value);
    return out;
  };
  const miniatura = (caso, ex, sexo, i, larg = 132) => {
    const k = `${caso}|${ex}|${sexo}|${i}|${larg}`;
    if (minis.has(k)) return minis.get(k);
    const im = imagem(caso, ex, sexo, i);
    if (!im) return '';
    if (im.real) return im.mini || im.src;
    const h = Math.round((larg * im.cv.height) / im.cv.width), t = tela(larg, h), c = t.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(im.cv, 0, 0, larg, h);
    const url = t.toDataURL('image/jpeg', 0.8);
    minis.set(k, url);
    return url;
  };
  const temMini = (caso, ex, sexo, i, larg = 132) => {
    const v = vistas(caso, ex, sexo)[i];
    if (v && v.real) { const f = REAL()[v.real]; return f.mini || f.src; }
    return minis.get(`${caso}|${ex}|${sexo}|${i}|${larg}`) || '';
  };

  const DES = { rxTorax, rxAbdome, rxMembro, tcCranio, tcAbdome, usRim, usFast, usPelve, usVesicula, usApendice, usBexigaCalculo, usPancreas, usUtero, usAnexo, usFeto, usVeia, usPulmao, usPSAX, usA4C, usMPulmao, usMVE, usMVCI };
  return Object.assign({ anota, semeia, vistas, imagem, miniatura, temMini, VIS }, DES);
})();
