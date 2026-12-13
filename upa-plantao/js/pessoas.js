/* Plantão na UPA — personagens low-poly (corpo articulado, rosto em textura),
   poses, animação de caminhada, marcadores sobre a cabeça e veículos. */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const PI = Math.PI;
  U.PELES = ['#f2cfae', '#e3b48a', '#c98d5e', '#a46a43', '#7b4b2c', '#5b3520'];
  U.CORES_CARRO = [0xb8bcc0, 0x2b2f36, 0x8c1d1d, 0x1d3f7a, 0xe8e8e2, 0x5a6b3a, 0x9a7b2c, 0x6a6f75, 0x3b6e8f];
  const CABELOS = ['#1b1511', '#33221a', '#4f3420', '#7a5a33', '#262626', '#a8814a'];
  const ROUPAS = [0xc0392b, 0x2e86c1, 0x27ae60, 0xf1c40f, 0x8e44ad, 0xe67e22, 0x34495e, 0xecf0f1, 0x16a085, 0xd35400, 0x7f8c8d, 0xb03a5b, 0x5d6d7e, 0x1f618d];
  const CALCAS = [0x2c3e66, 0x1c2331, 0x3b3b3b, 0x6b5a45, 0x41566e, 0x24324a];

  // ---------------------------------------------------------------- rosto
  const rostos = {};
  const texRosto = (pele, expr, sexo, idoso) => {
    const k = `${pele}|${expr}|${sexo}|${idoso ? 1 : 0}`;
    if (rostos[k]) return rostos[k];
    const c = U.tela(64, 64), g = c.getContext('2d');
    g.fillStyle = pele;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(0,0,0,.10)';
    g.fillRect(0, 54, 64, 10);
    g.fillStyle = 'rgba(255,255,255,.06)';
    g.fillRect(0, 0, 64, 14);
    const esc = '#24180f';
    // sobrancelhas
    g.strokeStyle = esc;
    g.lineWidth = 3;
    g.lineCap = 'round';
    const sob = expr === 'dor' ? [[13, 21, 26, 17], [38, 17, 51, 21]] : [[13, 19, 26, 18], [38, 18, 51, 19]];
    for (const [a, b, cc, d] of sob) { g.beginPath(); g.moveTo(a, b); g.lineTo(cc, d); g.stroke(); }
    // olhos
    if (expr === 'fecha' || expr === 'dor') {
      g.lineWidth = 2.5;
      for (const x of [19, 45]) { g.beginPath(); g.moveTo(x - 6, 27); g.lineTo(x + 6, 27); g.stroke(); }
    } else {
      for (const x of [19, 45]) {
        g.fillStyle = '#f4f1ea';
        g.fillRect(x - 6, 23, 12, 7);
        g.fillStyle = '#2b1d12';
        g.fillRect(x - 3, 23, 6, 7);
        g.fillStyle = '#000';
        g.fillRect(x - 1, 25, 3, 3);
      }
      if (sexo === 'F') { g.fillStyle = esc; g.fillRect(12, 21, 14, 2); g.fillRect(38, 21, 14, 2); }
    }
    // nariz
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(30, 31, 5, 10);
    g.fillRect(28, 40, 9, 2);
    // boca
    g.strokeStyle = sexo === 'F' ? '#9b3b3b' : '#6e3326';
    g.fillStyle = '#3a1414';
    g.lineWidth = 3;
    g.beginPath();
    if (expr === 'sorri') { g.arc(32, 44, 9, 0.15 * PI, 0.85 * PI); g.stroke(); }
    else if (expr === 'dor') { g.ellipse(32, 49, 7, 4, 0, 0, 2 * PI); g.fill(); }
    else { g.moveTo(24, 49); g.lineTo(40, 49); g.stroke(); }
    if (idoso) {
      g.strokeStyle = 'rgba(0,0,0,.18)';
      g.lineWidth = 1.5;
      for (const y of [8, 12]) { g.beginPath(); g.moveTo(16, y); g.lineTo(48, y); g.stroke(); }
    }
    const t = U.texDe(c);
    rostos[k] = new THREE.MeshLambertMaterial({ map: t });
    return rostos[k];
  };

  // ---------------------------------------------------------------- aparência
  U.aparencia = (sexo, idade) => {
    const idoso = idade >= 62;
    const estilos = sexo === 'F' ? ['longo', 'coque', 'rabo', 'longo'] : ['curto', 'curto', 'careca', 'curto'];
    return {
      sexo, idoso,
      pele: U.pick(U.PELES),
      cabelo: U.pick(estilos),
      corCabelo: idoso ? U.pick(['#cfcfcf', '#a9a9a9', '#e6e6e6']) : U.pick(CABELOS),
      roupa: U.pick(ROUPAS),
      calca: sexo === 'F' && Math.random() < 0.3 ? U.pick(ROUPAS) : U.pick(CALCAS),
      alt: sexo === 'F' ? U.rnd(0.92, 0.99) : U.rnd(0.96, 1.05),
      barriga: idade > 35 && Math.random() < 0.3
    };
  };
  U.aparenciaMedico = (sexo, pele) => ({
    sexo, pele, cabelo: sexo === 'F' ? 'rabo' : 'curto', corCabelo: '#2a1d14', roupa: 0x5b7fae, calca: 0x2b3440,
    alt: sexo === 'F' ? 0.97 : 1.01, jaleco: true, esteto: true, cracha: true
  });
  U.aparenciaEquipe = (tipo, sexo) => {
    const base = { sexo: sexo || U.pick(['F', 'M']), pele: U.pick(U.PELES), corCabelo: U.pick(CABELOS), alt: U.rnd(0.94, 1.02) };
    base.cabelo = base.sexo === 'F' ? U.pick(['coque', 'rabo']) : U.pick(['curto', 'careca']);
    if (tipo === 'enf') return Object.assign(base, { roupa: 0x3a8f86, calca: 0x3a8f86, cracha: true });
    if (tipo === 'recep') return Object.assign(base, { roupa: 0x2c4a7a, calca: 0x2b2b30, cracha: true });
    if (tipo === 'vigia') return Object.assign(base, { sexo: 'M', cabelo: 'careca', roupa: 0x1f2226, calca: 0x1f2226 });
    if (tipo === 'socorr') return Object.assign(base, { roupa: 0x27406e, calca: 0x27406e, faixa: true });
    return base;
  };

  // ---------------------------------------------------------------- corpo
  const GB = new THREE.BoxGeometry(1, 1, 1);
  const caixa = (pai, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(GB, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    pai.add(m);
    return m;
  };
  const grupo = (pai, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    pai.add(g);
    return g;
  };
  const corHex = c => (typeof c === 'string' ? new THREE.Color(c).getHex() : c);

  U.humano = o => {
    const mc = h => U.matCor(corHex(h));
    const pele = mc(o.pele), cab = mc(o.corCabelo || '#222'), roupa = mc(o.roupa), calca = mc(o.calca);
    const sapato = mc(0x1c1c1e);
    const root = new THREE.Group();
    root.scale.setScalar(o.alt || 1);
    const corpo = grupo(root, 0, 0, 0);
    const quadril = grupo(corpo, 0, 0.92, 0);
    caixa(quadril, 0.34, 0.16, 0.21, 0, 0, 0, calca);
    const torso = grupo(quadril, 0, 0.08, 0);
    caixa(torso, 0.37, 0.5, 0.21, 0, 0.25, 0, roupa);
    if (o.barriga) caixa(torso, 0.33, 0.24, 0.1, 0, 0.16, 0.1, roupa);
    if (o.jaleco) {
      const branco = mc(0xf2f4f3);
      caixa(torso, 0.4, 0.62, 0.235, 0, 0.19, 0, branco);
      caixa(torso, 0.1, 0.4, 0.01, 0, 0.3, 0.12, roupa);
      caixa(quadril, 0.38, 0.22, 0.235, 0, -0.12, 0, branco);
    }
    if (o.faixa) caixa(torso, 0.385, 0.05, 0.22, 0, 0.12, 0, mc(0xd6dd3a));
    if (o.esteto) {
      const e = mc(0x262a30);
      caixa(torso, 0.04, 0.22, 0.02, -0.08, 0.38, 0.125, e);
      caixa(torso, 0.04, 0.22, 0.02, 0.08, 0.38, 0.125, e);
      caixa(torso, 0.06, 0.06, 0.03, 0.06, 0.25, 0.13, mc(0xb9c0c6));
    }
    if (o.cracha) caixa(torso, 0.07, 0.09, 0.01, -0.12, 0.33, o.jaleco ? 0.123 : 0.111, mc(0xf7f7f7));
    caixa(torso, 0.1, 0.07, 0.1, 0, 0.53, 0, pele);
    const cabeca = grupo(torso, 0, 0.58, 0);
    const temCabelo = o.cabelo !== 'careca';
    const matsCab = [pele, pele, temCabelo ? cab : pele, pele, texRosto(o.pele, 'neutro', o.sexo, o.idoso), temCabelo ? cab : pele];
    const cabMesh = new THREE.Mesh(GB, matsCab);
    cabMesh.scale.set(0.22, 0.26, 0.23);
    cabMesh.position.y = 0.13;
    cabeca.add(cabMesh);
    if (temCabelo) {
      caixa(cabeca, 0.235, 0.07, 0.245, 0, 0.27, -0.005, cab);
      caixa(cabeca, 0.235, 0.16, 0.05, 0, 0.18, -0.105, cab);
      if (o.cabelo === 'longo') { caixa(cabeca, 0.25, 0.34, 0.07, 0, 0.06, -0.11, cab); caixa(cabeca, 0.03, 0.2, 0.18, 0.12, 0.12, -0.03, cab); caixa(cabeca, 0.03, 0.2, 0.18, -0.12, 0.12, -0.03, cab); }
      if (o.cabelo === 'coque') caixa(cabeca, 0.12, 0.1, 0.1, 0, 0.24, -0.15, cab);
      if (o.cabelo === 'rabo') caixa(cabeca, 0.07, 0.22, 0.06, 0, 0.1, -0.15, cab);
    }
    const braco = s => {
      const om = grupo(torso, s * 0.235, 0.46, 0);
      caixa(om, 0.1, 0.3, 0.1, 0, -0.14, 0, o.jaleco ? mc(0xf2f4f3) : roupa);
      const cot = grupo(om, 0, -0.29, 0);
      caixa(cot, 0.085, 0.27, 0.085, 0, -0.13, 0, o.jaleco ? mc(0xf2f4f3) : pele);
      caixa(cot, 0.08, 0.09, 0.08, 0, -0.3, 0, pele);
      om.rotation.z = s * 0.06;
      return [om, cot];
    };
    const [omE, cotE] = braco(1), [omD, cotD] = braco(-1);
    const perna = s => {
      const cx = grupo(quadril, s * 0.095, -0.02, 0);
      caixa(cx, 0.14, 0.44, 0.15, 0, -0.21, 0, calca);
      const jo = grupo(cx, 0, -0.43, 0);
      caixa(jo, 0.12, 0.42, 0.12, 0, -0.2, 0, calca);
      caixa(jo, 0.12, 0.07, 0.25, 0, -0.43, 0.05, sapato);
      return [cx, jo];
    };
    const [coE, joE] = perna(1), [coD, joD] = perna(-1);
    const sombra = U.sombra(0.7, 0.7);
    root.add(sombra);
    const H = {
      o, root, corpo, quadril, torso, cabeca, matsCab, sombra,
      om: [omE, omD], cot: [cotE, cotD], coxa: [coE, coD], joelho: [joE, joD],
      ph: Math.random() * 6, pose: 'pe', expr: 'neutro', h: 0, marc: null, maca: null, lencol: null
    };
    U.scene.add(root);
    return H;
  };

  U.exprHumano = (H, expr) => {
    if (H.expr === expr) return;
    H.expr = expr;
    H.matsCab[4] = texRosto(H.o.pele, expr, H.o.sexo, H.o.idoso);
  };

  const zera = H => {
    H.corpo.position.set(0, 0, 0);
    H.corpo.rotation.set(0, 0, 0);
    H.torso.rotation.set(0, 0, 0);
    H.cabeca.rotation.set(0, 0, 0);
    for (let i = 0; i < 2; i++) {
      H.om[i].rotation.set(0, 0, (i ? -1 : 1) * 0.06);
      H.cot[i].rotation.set(0, 0, 0);
      H.coxa[i].rotation.set(0, 0, 0);
      H.joelho[i].rotation.set(0, 0, 0);
    }
  };

  // Gurney para transporte deitado (SAMU e transferências).
  const fazMaca = H => {
    const g = new THREE.Group();
    const s = 1 / (H.o.alt || 1);
    const m = U.matCor(0xb9c0c6), v = U.matCor(0x3f6f8f), e = U.matCor(0x23272b);
    caixa(g, 0.62, 0.06, 1.95, 0, U.ALT_MACA - 0.1, 0, m);
    caixa(g, 0.58, 0.08, 1.9, 0, U.ALT_MACA - 0.04, 0, v);
    for (const [x, z] of [[-0.26, -0.85], [0.26, -0.85], [-0.26, 0.85], [0.26, 0.85]]) {
      caixa(g, 0.04, U.ALT_MACA - 0.2, 0.04, x, (U.ALT_MACA - 0.2) / 2 + 0.08, z, m);
      caixa(g, 0.07, 0.08, 0.07, x, 0.04, z, e);
    }
    g.scale.setScalar(s);
    H.root.add(g);
    return g;
  };
  const fazLencol = H => {
    const s = 1 / (H.o.alt || 1);
    const m = new THREE.Mesh(GB, U.matCor(0xf3f5f2));
    m.scale.set(0.62 * s, 0.24 * s, 1.92 * s);
    H.root.add(m);
    return m;
  };

  // pose: 'pe' | 'sent' | 'deit' | 'maca' | 'obito'
  U.poseHumano = (H, pose, h = 0) => {
    H.pose = pose;
    H.h = h;
    zera(H);
    const a = H.o.alt || 1;
    if (H.maca) H.maca.visible = pose === 'maca';
    if (H.lencol) H.lencol.visible = pose === 'obito';
    H.corpo.visible = pose !== 'obito';
    H.sombra.visible = pose === 'pe' || pose === 'maca';
    if (pose === 'sent') {
      H.corpo.position.set(0, (h + 0.07) / a - 0.92, -0.15);
      for (let i = 0; i < 2; i++) {
        H.coxa[i].rotation.x = -PI / 2;
        H.joelho[i].rotation.x = PI / 2;
        H.om[i].rotation.x = -0.35;
        H.cot[i].rotation.x = -0.95;
      }
    } else if (pose === 'deit' || pose === 'maca' || pose === 'obito') {
      if (pose === 'maca' && !H.maca) H.maca = fazMaca(H);
      if (pose === 'obito' && !H.lencol) { H.lencol = fazLencol(H); H.lencol.visible = true; }
      const hh = pose === 'maca' ? U.ALT_MACA : h;
      H.corpo.rotation.x = -PI / 2;
      H.corpo.position.set(0, (hh + 0.12) / a, 0.86);
      if (H.lencol) H.lencol.position.set(0, (hh + 0.12) / a, 0);
      for (let i = 0; i < 2; i++) H.om[i].rotation.z = (i ? -1 : 1) * 0.12;
    }
  };

  U.animaHumano = (H, dt, vel, x = {}) => {
    if (H.pose === 'pe') {
      if (vel > 0.05) {
        const corre = vel > 3;
        H.ph += dt * vel * (corre ? 3.4 : 4.6);
        const amp = corre ? 0.85 : 0.5, s = Math.sin(H.ph);
        for (let i = 0; i < 2; i++) {
          const sg = i ? -1 : 1;
          H.coxa[i].rotation.x = sg * s * amp;
          H.joelho[i].rotation.x = Math.max(0, -sg * Math.cos(H.ph)) * (corre ? 1.3 : 0.75);
          H.om[i].rotation.x = -sg * s * amp * 0.85;
          H.cot[i].rotation.x = corre ? -1.1 : -0.25;
        }
        H.corpo.position.y = Math.abs(Math.cos(H.ph)) * (corre ? 0.06 : 0.03);
        H.torso.rotation.x = corre ? 0.18 : 0.03;
      } else {
        H.ph += dt;
        for (let i = 0; i < 2; i++) {
          H.coxa[i].rotation.x *= 0.8;
          H.joelho[i].rotation.x *= 0.8;
          H.om[i].rotation.x = Math.sin(H.ph * 1.3 + i) * 0.03;
          H.cot[i].rotation.x = -0.12;
        }
        if (x.dor) { H.om[1].rotation.x = -0.55; H.cot[1].rotation.x = -1.35; H.torso.rotation.x = 0.12; }
        else H.torso.rotation.x = 0;
        H.corpo.position.y = 0;
      }
    } else if (H.pose === 'sent') {
      H.ph += dt;
      H.torso.rotation.x = x.dor ? 0.22 + Math.sin(H.ph * 2) * 0.03 : Math.sin(H.ph * 1.1) * 0.015;
      H.cabeca.rotation.x = x.dor ? 0.25 : 0;
    } else if (H.pose === 'deit' || H.pose === 'maca') {
      H.ph += dt;
      if (x.tremor) {
        for (let i = 0; i < 2; i++) {
          H.om[i].rotation.x = U.rnd(-0.5, 0.5);
          H.cot[i].rotation.x = U.rnd(-0.8, 0);
          H.coxa[i].rotation.x = U.rnd(-0.2, 0.2);
        }
        H.cabeca.rotation.y = U.rnd(-0.25, 0.25);
      } else {
        H.torso.scale.y = 1 + Math.sin(H.ph * (x.dispneia ? 6 : 2)) * (x.dispneia ? 0.03 : 0.01);
      }
    }
  };

  // ---------------------------------------------------------------- marcadores
  const marcTex = {};
  const texMarcador = tipo => {
    if (marcTex[tipo]) return marcTex[tipo];
    const c = U.tela(64, 96), g = c.getContext('2d');
    const cores = { vermelho: '#e02424', laranja: '#f47b20', amarelo: '#f2c200', verde: '#2e9e44', azul: '#1f6fd1', branco: '#e8e8e8', pronto: '#ffd21f', rcp: '#ff2b3d', chama: '#4fd18b' };
    g.lineWidth = 6;
    g.strokeStyle = '#0b0d10';
    g.fillStyle = cores[tipo] || '#fff';
    if (tipo === 'pronto' || tipo === 'rcp' || tipo === 'chama') {
      g.beginPath(); g.arc(32, 36, 26, 0, 2 * PI); g.fill(); g.stroke();
      g.fillStyle = tipo === 'pronto' ? '#111' : '#fff';
      g.font = `700 ${tipo === 'rcp' ? 22 : 38}px ${U.HUDF}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(tipo === 'pronto' ? '!' : tipo === 'rcp' ? 'RCP' : 'E', 32, 38);
      g.beginPath(); g.moveTo(22, 64); g.lineTo(42, 64); g.lineTo(32, 84); g.closePath(); g.fill(); g.stroke();
    } else {
      g.beginPath(); g.moveTo(32, 6); g.lineTo(56, 44); g.lineTo(32, 90); g.lineTo(8, 44); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.moveTo(32, 12); g.lineTo(48, 42); g.lineTo(32, 42); g.closePath(); g.fill();
    }
    marcTex[tipo] = U.texDe(c);
    return marcTex[tipo];
  };
  const marcMats = {};
  U.marcador = (H, tipo) => {
    if (!tipo) { if (H.marc) H.marc.visible = false; return; }
    const sempre = tipo === 'pronto' || tipo === 'rcp' || tipo === 'chama' || tipo === 'vermelho';
    const k = tipo + (sempre ? 's' : '');
    if (!marcMats[k]) marcMats[k] = new THREE.SpriteMaterial({ map: texMarcador(tipo), depthTest: !sempre, depthWrite: false, transparent: true, fog: false });
    if (!H.marc) {
      H.marc = new THREE.Sprite(marcMats[k]);
      H.marc.renderOrder = 10;
      H.root.add(H.marc);
    }
    H.marc.material = marcMats[k];
    H.marc.visible = true;
    H.marcTipo = tipo;
  };
  U.posMarcador = (H, t) => {
    if (!H.marc || !H.marc.visible) return;
    const s = 1 / (H.o.alt || 1);
    const deit = H.pose === 'deit' || H.pose === 'maca' || H.pose === 'obito';
    // acima da etiqueta de nome (HTML) que fica logo sobre a cabeça
    const base = deit ? (H.pose === 'maca' ? U.ALT_MACA : H.h) + 1.25 : H.pose === 'sent' ? H.h + 1.75 : 2.5;
    H.marc.position.set(0, (base + Math.sin(t * 3) * 0.06) * s, deit ? -0.4 * s : 0);
    const e = (H.marcTipo === 'rcp' || H.marcTipo === 'pronto' ? 0.42 : 0.3) * s;
    H.marc.scale.set(e, e * 1.5, 1);
  };

  // ---------------------------------------------------------------- veículos
  // Peças: [w, h, d, ox, oy, oz, cor]; frente do carro em +z.
  const pecasCarro = cor => {
    const vid = 0x1a222c, esc = 0x18191b, cinz = 0x5f6368;
    return [
      [1.78, 0.6, 4.2, 0, 0.55, 0, cor],
      [1.58, 0.5, 2.0, 0, 1.08, -0.3, vid],
      [1.5, 0.07, 1.85, 0, 1.36, -0.3, cor],
      [1.8, 0.16, 0.12, 0, 0.36, 2.1, cinz],
      [1.8, 0.16, 0.12, 0, 0.36, -2.1, cinz],
      [0.25, 0.6, 0.6, 0.8, 0.3, 1.35, esc], [0.25, 0.6, 0.6, -0.8, 0.3, 1.35, esc],
      [0.25, 0.6, 0.6, 0.8, 0.3, -1.35, esc], [0.25, 0.6, 0.6, -0.8, 0.3, -1.35, esc],
      [0.34, 0.14, 0.03, 0.62, 0.66, 2.105, 0xfff3c2], [0.34, 0.14, 0.03, -0.62, 0.66, 2.105, 0xfff3c2],
      [0.3, 0.12, 0.03, 0.64, 0.68, -2.105, 0x9b1010], [0.3, 0.12, 0.03, -0.64, 0.68, -2.105, 0x9b1010]
    ];
  };
  U.carroLote = (L, x, z, ry, cor) => {
    for (const [w, h, d, ox, oy, oz, c] of pecasCarro(cor)) U.peca(L, x, z, ry, w, h, d, ox, oy, oz, c, false);
    U.bloqObj(x, z, ry, 1.9, 4.35);
  };
  U.carro = cor => {
    const L = new U.Lote(0.62);
    for (const [w, h, d, ox, oy, oz, c] of pecasCarro(cor)) L.caixa(ox, oy, oz, w, h, d, c, 0, false);
    const g = new THREE.Group();
    g.add(L.malha());
    for (const s of [-1, 1]) {
      const f = U.corona(0xfff0c0, 1.5);
      f.position.set(s * 0.62, 0.66, 2.3);
      g.add(f);
      const t = U.corona(0xff2020, 0.8);
      t.position.set(s * 0.64, 0.68, -2.25);
      g.add(t);
    }
    const sb = U.sombra(2.2, 4.6);
    g.add(sb);
    U.scene.add(g);
    return g;
  };
  U.ambulancia = () => {
    const L = new U.Lote(0.75), LB = new U.Lote(1);
    const br = 0xf2f2ee, ve = 0xc62828, vid = 0x1a222c, esc = 0x18191b;
    L.caixa(0, 1.42, -0.7, 2.06, 2.2, 3.7, br);
    L.caixa(0, 1.05, 1.95, 2.0, 1.45, 1.6, br);
    L.caixa(0, 0.62, 2.95, 1.96, 0.6, 0.5, br);
    L.caixa(0, 1.45, 2.6, 1.86, 0.62, 0.32, vid);
    L.caixa(1.005, 1.45, 1.9, 0.02, 0.55, 1.1, vid);
    L.caixa(-1.005, 1.45, 1.9, 0.02, 0.55, 1.1, vid);
    L.caixa(0, 1.25, -0.7, 2.08, 0.28, 3.72, ve);
    L.caixa(0, 0.7, 1.95, 2.02, 0.16, 1.62, ve);
    L.caixa(0, 1.45, -2.56, 0.04, 2.0, 0.03, 0x9a9a9a);
    for (const [x, z] of [[0.92, 1.95], [-0.92, 1.95], [0.92, -1.6], [-0.92, -1.6]]) L.caixa(x, 0.36, z, 0.28, 0.72, 0.72, esc);
    L.caixa(0, 2.62, 1.6, 1.5, 0.16, 0.35, 0x9a9a9a);
    LB.caixa(-0.45, 2.75, 1.6, 0.55, 0.12, 0.3, 0xff3030);
    LB.caixa(0.45, 2.75, 1.6, 0.55, 0.12, 0.3, 0xf0f0ff);
    LB.caixa(0.7, 0.68, 3.21, 0.3, 0.14, 0.02, 0xfff3c2);
    LB.caixa(-0.7, 0.68, 3.21, 0.3, 0.14, 0.02, 0xfff3c2);
    const g = new THREE.Group();
    g.add(L.malha());
    g.add(LB.malha(new THREE.MeshBasicMaterial({ vertexColors: true })));
    const lado = U.placa('AMBULÂNCIA', { w: 512, h: 96, fundo: '#f2f2ee', cor: '#c62828' });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshLambertMaterial({ map: lado }));
      p.position.set(s * 1.035, 1.85, -0.7);
      p.rotation.y = s * PI / 2;
      g.add(p);
    }
    const c = U.tela(512, 96), cg = c.getContext('2d');
    cg.fillStyle = '#f2f2ee'; cg.fillRect(0, 0, 512, 96);
    cg.translate(512, 0); cg.scale(-1, 1);
    cg.fillStyle = '#c62828'; cg.font = `700 64px ${U.HUDF}`; cg.textAlign = 'center'; cg.textBaseline = 'middle';
    cg.fillText('AMBULÂNCIA', 256, 50);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.3), new THREE.MeshLambertMaterial({ map: U.texDe(c) }));
    fr.position.set(0, 1.0, 3.205);
    g.add(fr);
    const luzes = [];
    for (const [x, cor] of [[-0.45, 0xff2020], [0.45, 0xffffff], [-0.9, 0xff2020], [0.9, 0xff2020]]) {
      const s = U.corona(cor, 2.2);
      s.position.set(x, 2.78, x === -0.9 || x === 0.9 ? -2.5 : 1.6);
      g.add(s);
      luzes.push(s);
    }
    for (const s of [-1, 1]) {
      const f = U.corona(0xfff0c0, 1.6);
      f.position.set(s * 0.7, 0.68, 3.35);
      g.add(f);
    }
    g.add(U.sombra(2.4, 6.0));
    U.scene.add(g);
    return { g, luzes };
  };
})();
