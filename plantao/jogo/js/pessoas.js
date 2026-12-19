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
    // desenhado em 128 px com coordenadas de 64 (escala 2)
    const c = U.tela(128, 128), g = c.getContext('2d');
    g.scale(2, 2);
    g.fillStyle = pele;
    g.fillRect(0, 0, 64, 64);
    let gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,.07)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0)');
    gr.addColorStop(0.85, 'rgba(0,0,0,.06)');
    gr.addColorStop(1, 'rgba(0,0,0,.16)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    // bochechas
    for (const x of [15, 49]) {
      gr = g.createRadialGradient(x, 38, 0, x, 38, 9);
      gr.addColorStop(0, sexo === 'F' ? 'rgba(214,92,92,.22)' : 'rgba(190,90,70,.12)');
      gr.addColorStop(1, 'rgba(214,92,92,0)');
      g.fillStyle = gr;
      g.fillRect(x - 10, 28, 20, 20);
    }
    const esc = idoso ? '#7d756c' : '#2a1c12';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // sobrancelhas
    g.strokeStyle = esc;
    g.lineWidth = sexo === 'F' ? 1.8 : 2.6;
    const sob = expr === 'dor' ? [[12, 20, 19, 16, 26, 16], [38, 16, 45, 16, 52, 20]] : [[12, 19, 19, 15.5, 26, 17.5], [38, 17.5, 45, 15.5, 52, 19]];
    for (const [a, b, cx, cy, d, e] of sob) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(cx, cy, d, e); g.stroke(); }
    // olhos
    if (expr === 'fecha' || expr === 'dor') {
      g.strokeStyle = '#2a1c12';
      g.lineWidth = 1.6;
      for (const x of [19, 45]) { g.beginPath(); g.moveTo(x - 6, 26); g.quadraticCurveTo(x, expr === 'dor' ? 24 : 28.5, x + 6, 26); g.stroke(); }
    } else {
      for (const x of [19, 45]) {
        g.fillStyle = 'rgba(0,0,0,.10)';
        g.beginPath(); g.ellipse(x, 25.2, 7.2, 4.6, 0, 0, 2 * PI); g.fill();
        g.fillStyle = '#f6f3ec';
        g.beginPath(); g.ellipse(x, 26, 6.2, 3.6, 0, 0, 2 * PI); g.fill();
        g.fillStyle = '#5a3a22';
        g.beginPath(); g.arc(x, 26, 3.1, 0, 2 * PI); g.fill();
        g.fillStyle = '#120b06';
        g.beginPath(); g.arc(x, 26, 1.5, 0, 2 * PI); g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)';
        g.beginPath(); g.arc(x + 1.1, 24.9, 0.8, 0, 2 * PI); g.fill();
        // pálpebra superior
        g.strokeStyle = sexo === 'F' ? '#120b06' : 'rgba(40,25,15,.75)';
        g.lineWidth = sexo === 'F' ? 1.4 : 1;
        g.beginPath(); g.ellipse(x, 26, 6.2, 3.6, 0, PI * 1.08, PI * 1.92); g.stroke();
      }
    }
    // nariz: sombra lateral e narinas
    gr = g.createLinearGradient(28, 0, 36, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.7, 'rgba(0,0,0,.13)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(28, 28, 8, 12);
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath(); g.ellipse(29.5, 40.5, 1.6, 1, 0, 0, 2 * PI); g.ellipse(34.5, 40.5, 1.6, 1, 0, 0, 2 * PI); g.fill();
    g.fillStyle = 'rgba(255,255,255,.10)';
    g.fillRect(31, 30, 2, 8);
    // boca
    const labio = sexo === 'F' ? '#a8434a' : 'rgba(120,52,40,.85)';
    if (expr === 'sorri') {
      g.fillStyle = '#4a1a16';
      g.beginPath(); g.moveTo(24, 47); g.quadraticCurveTo(32, 56, 40, 47); g.quadraticCurveTo(32, 50, 24, 47); g.fill();
      g.strokeStyle = labio; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(24, 47); g.quadraticCurveTo(32, 56, 40, 47); g.stroke();
    } else if (expr === 'dor') {
      g.fillStyle = '#3a1210';
      g.beginPath(); g.ellipse(32, 49, 6, 3.6, 0, 0, 2 * PI); g.fill();
      g.strokeStyle = labio; g.lineWidth = 1.2; g.stroke();
    } else {
      g.strokeStyle = labio;
      g.lineWidth = sexo === 'F' ? 2.6 : 2;
      g.beginPath(); g.moveTo(25, 49); g.quadraticCurveTo(32, 50.6, 39, 49); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(25.5, 48.6); g.quadraticCurveTo(32, 49.8, 38.5, 48.6); g.stroke();
    }
    if (idoso) {
      g.strokeStyle = 'rgba(0,0,0,.16)';
      g.lineWidth = 0.9;
      for (const y of [8, 11.5]) { g.beginPath(); g.moveTo(18, y); g.quadraticCurveTo(32, y - 2, 46, y); g.stroke(); }
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 7, 42); g.quadraticCurveTo(32 + s * 10, 46, 32 + s * 9, 51); g.stroke(); }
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
  // Altura e peso do plantonista (menu inicial). Os padrões dão o corpo de sempre (IMC ~22,5).
  U.CORPO_PADRAO = { M: { altura: 174, peso: 68 }, F: { altura: 167, peso: 63 } };
  U.imc = (altura, peso) => Math.round((peso / Math.pow(altura / 100, 2)) * 10) / 10;
  U.faixaIMC = imc => imc < 18.5 ? 'baixo peso' : imc < 25 ? 'peso normal' : imc < 30 ? 'sobrepeso'
    : imc < 35 ? 'obesidade grau I' : imc < 40 ? 'obesidade grau II' : 'obesidade grau III';
  U.aparenciaMedico = (sexo, pele, corpo) => {
    const pad = U.CORPO_PADRAO[sexo === 'F' ? 'F' : 'M'], c = corpo || {};
    const altura = U.clamp(+c.altura || pad.altura, 140, 210), peso = U.clamp(+c.peso || pad.peso, 35, 200);
    return {
      sexo, pele, cabelo: sexo === 'F' ? 'rabo' : 'curto', corCabelo: '#2a1d14', roupa: 0x5b7fae, calca: 0x2b3440,
      alt: altura / 172, imc: U.imc(altura, peso), gravida: sexo === 'F' && !!c.gravida,
      jaleco: true, esteto: true, cracha: true
    };
  };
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
  const caixaRedonda = U.caixaRedonda;
  const GBOLA = new THREE.SphereGeometry(0.5, 10, 8);
  const GPESCOCO = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, true);
  const capsulas = {};
  // cápsula com raio e altura total dados (sem escala, para as pontas ficarem redondas)
  const capsula = (r, h) => {
    const k = `${r}|${h}`;
    return capsulas[k] || (capsulas[k] = new THREE.CapsuleGeometry(r, Math.max(0.01, h - 2 * r), 3, 9));
  };
  const peca = (pai, geo, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    pai.add(m);
    return m;
  };
  // caixa arredondada; raio automático pelo menor lado (peças finas ficam caixas simples)
  const caixa = (pai, w, h, d, x, y, z, mat, r, k, afina) => {
    const rr = r != null ? r : Math.min(0.05, Math.min(w, h, d) * 0.32);
    const kk = k != null ? k : Math.max(w, h, d) < 0.14 ? 1 : 2;
    return peca(pai, caixaRedonda(w, h, d, rr, kk, afina), 1, 1, 1, x, y, z, mat);
  };
  const bola = (pai, w, h, d, x, y, z, mat) => peca(pai, GBOLA, w, h, d, x, y, z, mat);
  const membro = (pai, r, h, x, y, z, mat) => peca(pai, capsula(r, h), 1, 1, 1, x, y, z, mat);
  // Junta as peças de cor lisa de cada parte do corpo numa malha só, com a cor nos vértices:
  // a pessoa passa de ~35 para ~12 desenhos por quadro (e outro tanto na sombra).
  const matVC = new THREE.MeshLambertMaterial({ vertexColors: true });
  const funde = grupo => {
    const pecas = grupo.children.filter(c => c.isMesh && !Array.isArray(c.material) && !c.material.map && !c.material.transparent);
    if (pecas.length < 2) return;
    const P = [], N = [], C = [];
    for (const m of pecas) {
      m.updateMatrix();
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
      const p = g.attributes.position.array, n = g.attributes.normal.array, c = m.material.color;
      for (let i = 0; i < p.length; i += 3) {
        P.push(p[i], p[i + 1], p[i + 2]);
        N.push(n[i], n[i + 1], n[i + 2]);
        C.push(c.r, c.g, c.b);
      }
      g.dispose();
      grupo.remove(m);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, matVC);
    m.castShadow = m.receiveShadow = true;
    m.userData.proprio = true;
    grupo.add(m);
  };
  // Tira a pessoa da cena e libera a geometria que é só dela.
  U.descartaHumano = H => {
    if (!H) return;
    U.scene.remove(H.root);
    H.root.traverse(o => { if (o.isMesh && o.userData.proprio) o.geometry.dispose(); });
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
    const sapato = mc(o.jaleco ? 0x2a2c30 : U.pick([0x1c1c1e, 0x3b2a1e, 0x2b2f3a, 0xe9e9e4])), sola = mc(0xd8d6d0);
    // Corpo pelo IMC (só o plantonista traz imc): g = 0 no IMC 22,5, o corpo de sempre. Abaixo disso
    // afina; acima, alarga tronco e quadril, engrossa braços e pernas e, do sobrepeso em diante, faz barriga.
    const g0 = o.imc ? U.clamp((o.imc - 22.5) / 10, -0.65, 1.9) : 0, g = Math.abs(g0) < 0.03 ? 0 : g0;
    const kx = 1 + 0.22 * g, kz = 1 + 0.2 * g, kq = 1 + 0.16 * g, kl = 1 + 0.2 * g;
    const engrossa = m => { m.scale.x *= kl; m.scale.z *= kl; return m; };
    const root = new THREE.Group();
    root.scale.setScalar(o.alt || 1);
    const corpo = grupo(root, 0, 0, 0);
    const quadril = grupo(corpo, 0, 0.92, 0);
    caixa(quadril, 0.33, 0.18, 0.21, 0, 0, 0, calca, 0.05);
    const torso = grupo(quadril, 0, 0.08, 0);
    caixa(torso, 0.37, 0.52, 0.215, 0, 0.25, 0, roupa, 0.075, 2, 0.16);
    if (o.barriga) bola(torso, 0.32, 0.27, 0.16, 0, 0.13, 0.05, roupa);
    // barriga: com jaleco, as abas brancas abraçam a barriga e a roupa aparece só no meio
    const barriga = (w, h, d, y, z) => {
      if (!o.jaleco) return bola(torso, w, h, d, 0, y, z, roupa);
      bola(torso, w, h, d * 0.9, 0, y, z - d * 0.04, mc(0xf2f4f3));
      bola(torso, w * 0.5, h * 0.97, d, 0, y, z, roupa);
    };
    if (g > 0.15) {
      const b = g - 0.15;
      barriga(0.34 + 0.06 * b, 0.28 + 0.05 * b, 0.15 + 0.06 * b, 0.1, 0.05 + 0.015 * b);
    }
    // gestação de terceiro trimestre
    if (o.gravida) barriga(0.3, 0.32, 0.29, 0.08, 0.1);
    if (o.sexo === 'F' && !o.jaleco) bola(torso, 0.27, 0.11, 0.08, 0, 0.36, 0.075, roupa);
    // gola
    if (!o.jaleco && !o.faixa) caixa(torso, 0.17, 0.035, 0.13, 0, 0.505, 0.035, roupa);
    if (o.jaleco) {
      const branco = mc(0xf2f4f3);
      caixa(torso, 0.4, 0.63, 0.24, 0, 0.19, 0, branco, 0.075, 2, 0.13);
      caixa(torso, 0.11, 0.4, 0.012, 0, 0.3, 0.121, roupa);
      // lapelas
      for (const sx of [-1, 1]) {
        const l = caixa(torso, 0.06, 0.2, 0.012, sx * 0.07, 0.4, 0.124, branco);
        l.rotation.z = sx * 0.35;
      }
      caixa(quadril, 0.385, 0.26, 0.245, 0, -0.11, 0, branco, 0.04);
      // bolso com caneta
      caixa(torso, 0.09, 0.08, 0.012, 0.11, 0.25, 0.122, mc(0xe2e6e5));
      caixa(torso, 0.012, 0.07, 0.012, 0.09, 0.29, 0.13, mc(0x1f4e9a));
    }
    if (o.faixa) caixa(torso, 0.39, 0.05, 0.225, 0, 0.12, 0, mc(0xd6dd3a));
    if (o.esteto) {
      const e = mc(0x262a30);
      for (const sx of [-1, 1]) {
        const t = caixa(torso, 0.025, 0.24, 0.025, sx * 0.075, 0.39, 0.125, e);
        t.rotation.z = sx * 0.12;
      }
      caixa(torso, 0.12, 0.025, 0.12, 0, 0.5, 0.02, e);
      bola(torso, 0.06, 0.06, 0.025, 0.06, 0.25, 0.132, mc(0xb9c0c6));
    }
    if (o.cracha) {
      caixa(torso, 0.075, 0.095, 0.012, -0.12, 0.31, o.jaleco ? 0.124 : 0.113, mc(0xf7f7f7));
      caixa(torso, 0.06, 0.025, 0.013, -0.12, 0.335, o.jaleco ? 0.125 : 0.114, mc(0x0d6b5f));
    }
    peca(torso, GPESCOCO, 0.1, 0.09, 0.1, 0, 0.535, 0, pele);
    const cabeca = grupo(torso, 0, 0.58, 0);
    const temCabelo = o.cabelo !== 'careca';
    const matsCab = [pele, pele, temCabelo ? cab : pele, pele, texRosto(o.pele, 'neutro', o.sexo, o.idoso), temCabelo ? cab : pele];
    caixa(cabeca, 0.215, 0.265, 0.235, 0, 0.13, 0, matsCab, 0.098, 3);
    // orelhas
    for (const sx of [-1, 1]) bola(cabeca, 0.03, 0.065, 0.05, sx * 0.108, 0.12, -0.005, pele);
    if (temCabelo) {
      // calota e nuca, um pouco maiores que a cabeça
      bola(cabeca, 0.235, 0.14, 0.255, 0, 0.245, -0.014, cab);
      caixa(cabeca, 0.225, 0.17, 0.08, 0, 0.17, -0.085, cab);
      if (o.cabelo === 'curto') caixa(cabeca, 0.2, 0.035, 0.05, 0, 0.255, 0.085, cab);
      if (o.cabelo === 'longo') {
        caixa(cabeca, 0.25, 0.36, 0.08, 0, 0.05, -0.1, cab);
        for (const sx of [-1, 1]) caixa(cabeca, 0.035, 0.26, 0.16, sx * 0.115, 0.1, -0.02, cab);
        caixa(cabeca, 0.21, 0.04, 0.05, 0, 0.245, 0.09, cab);
      }
      if (o.cabelo === 'coque') bola(cabeca, 0.12, 0.11, 0.11, 0, 0.24, -0.14, cab);
      if (o.cabelo === 'rabo') {
        bola(cabeca, 0.06, 0.06, 0.06, 0, 0.2, -0.13, cab);
        membro(cabeca, 0.035, 0.22, 0, 0.08, -0.15, cab);
      }
    }
    const manga = o.jaleco ? mc(0xf2f4f3) : roupa;
    const braco = s => {
      const om = grupo(torso, s * 0.228 * kx, 0.46, 0);
      engrossa(bola(om, 0.105, 0.095, 0.105, 0, -0.025, 0, manga));
      engrossa(membro(om, 0.052, 0.32, 0, -0.14, 0, manga));
      const cot = grupo(om, 0, -0.29, 0);
      engrossa(membro(cot, 0.044, 0.29, 0, -0.13, 0, o.jaleco ? manga : pele));
      if (o.jaleco) membro(cot, 0.04, 0.06, 0, -0.245, 0, pele);
      bola(cot, 0.07, 0.1, 0.055, 0, -0.31, 0.005, pele);
      om.rotation.z = s * 0.06;
      return [om, cot];
    };
    const [omE, cotE] = braco(1), [omD, cotD] = braco(-1);
    const perna = s => {
      const cx = grupo(quadril, s * 0.092 * kq, -0.02, 0);
      engrossa(membro(cx, 0.074, 0.47, 0, -0.21, 0, calca));
      const jo = grupo(cx, 0, -0.43, 0);
      engrossa(membro(jo, 0.062, 0.45, 0, -0.2, 0, calca));
      caixa(jo, 0.115, 0.075, 0.25, 0, -0.43, 0.045, sapato);
      caixa(jo, 0.118, 0.02, 0.255, 0, -0.462, 0.045, sola);
      return [cx, jo];
    };
    const [coE, joE] = perna(1), [coD, joD] = perna(-1);
    if (g) {
      // alarga só as peças do tronco e do quadril (não a cabeça nem os membros, que são grupos filhos)
      const alarga = (gr, sx, sz) => gr.children.forEach(m => {
        if (!m.isMesh) return;
        m.position.x *= sx; m.position.z *= sz;
        m.scale.x *= sx; m.scale.z *= sz;
      });
      alarga(torso, kx, kz);
      alarga(quadril, kq, kz);
    }
    [quadril, torso, cabeca, omE, cotE, omD, cotD, coE, joE, coD, joD].forEach(funde);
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
    const m = new THREE.Mesh(caixaRedonda(0.62, 0.24, 1.92, 0.1, 3), U.matCor(0xf3f5f2));
    m.scale.setScalar(s);
    m.castShadow = m.receiveShadow = true;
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
    if (!marcMats[k]) marcMats[k] = new THREE.SpriteMaterial({ map: texMarcador(tipo), depthTest: !sempre, depthWrite: false, transparent: true, fog: false, toneMapped: false });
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
  // Carroceria arredondada, vidros, para-choques e rodas de verdade; frente do carro em +z.
  const R = U.caixaRedonda;
  const GRODA = new THREE.CylinderGeometry(0.33, 0.33, 0.23, 16).rotateZ(PI / 2);
  const GCALOTA = new THREE.CylinderGeometry(0.2, 0.2, 0.245, 12).rotateZ(PI / 2);
  const GRODA_AMB = new THREE.CylinderGeometry(0.37, 0.37, 0.27, 16).rotateZ(PI / 2);
  const GCALOTA_AMB = new THREE.CylinderGeometry(0.22, 0.22, 0.285, 12).rotateZ(PI / 2);
  const rodas = (L, base, pos, gR, gC) => {
    for (const [x, y, z] of pos) {
      L.pecaM(base, gR, x, y, z, 0x16171a);
      L.pecaM(base, gC, x, y, z, 0x9aa0a6);
    }
  };
  const carroGeo = (L, base, cor) => {
    const vid = 0x243241, cinz = 0x4c5156, esc = 0x15161a;
    L.pecaM(base, R(1.8, 0.58, 4.25, 0.17, 3), 0, 0.6, 0, cor, true);
    L.pecaM(base, R(1.36, 0.5, 2.05, 0.13, 3, -0.15), 0, 1.13, -0.3, vid);
    L.pecaM(base, R(1.4, 0.07, 1.7, 0.03), 0, 1.385, -0.34, cor);
    L.pecaM(base, R(1.84, 0.17, 0.16, 0.07), 0, 0.38, 2.1, cinz);
    L.pecaM(base, R(1.84, 0.17, 0.16, 0.07), 0, 0.38, -2.1, cinz);
    L.pecaM(base, R(1.2, 0.14, 0.04, 0.015), 0, 0.62, 2.13, esc);
    for (const s of [-1, 1]) {
      L.pecaM(base, R(0.36, 0.14, 0.05, 0.03), s * 0.62, 0.68, 2.11, 0xfff3c2);
      L.pecaM(base, R(0.32, 0.12, 0.05, 0.03), s * 0.64, 0.7, -2.11, 0x9b1010);
      // retrovisor
      L.pecaM(base, R(0.12, 0.09, 0.16, 0.03), s * 0.95, 0.98, 0.62, cor);
    }
    rodas(L, base, [[0.8, 0.33, 1.35], [-0.8, 0.33, 1.35], [0.8, 0.33, -1.35], [-0.8, 0.33, -1.35]], GRODA, GCALOTA);
  };
  const _pc = new THREE.Vector3(), _qc = new THREE.Quaternion(), _um = new THREE.Vector3(1, 1, 1), _yc = new THREE.Vector3(0, 1, 0);
  U.carroLote = (L, x, z, ry, cor) => {
    carroGeo(L, new THREE.Matrix4().compose(_pc.set(x, 0, z), _qc.setFromAxisAngle(_yc, ry), _um), cor);
    U.bloqObj(x, z, ry, 1.9, 4.35);
  };
  U.carro = cor => {
    const L = new U.Lote(0.62);
    carroGeo(L, new THREE.Matrix4(), cor);
    const g = new THREE.Group();
    g.add(U.comSombra(L.malha()));
    for (const s of [-1, 1]) {
      const f = U.corona(0xfff0c0, 1.5);
      f.position.set(s * 0.62, 0.68, 2.3);
      g.add(f);
      const t = U.corona(0xff2020, 0.8);
      t.position.set(s * 0.64, 0.7, -2.25);
      g.add(t);
    }
    const sb = U.sombra(2.2, 4.6);
    g.add(sb);
    U.scene.add(g);
    return g;
  };
  U.ambulancia = () => {
    const L = new U.Lote(0.75), LB = new U.Lote(1), b = new THREE.Matrix4();
    const br = 0xf2f2ee, ve = 0xc62828, vid = 0x1f2b38, esc = 0x18191b;
    L.pecaM(b, R(2.06, 2.2, 3.7, 0.14, 3), 0, 1.42, -0.7, br, true);
    L.pecaM(b, R(2.0, 1.45, 1.6, 0.16, 3), 0, 1.05, 1.95, br, true);
    L.pecaM(b, R(1.96, 0.6, 0.5, 0.14, 3), 0, 0.62, 2.95, br, true);
    L.pecaM(b, R(1.84, 0.6, 0.3, 0.08), 0, 1.45, 2.62, vid);
    L.pecaM(b, R(0.03, 0.55, 1.1, 0.01), 1.005, 1.45, 1.9, vid);
    L.pecaM(b, R(0.03, 0.55, 1.1, 0.01), -1.005, 1.45, 1.9, vid);
    L.pecaM(b, R(2.09, 0.28, 3.72, 0.05), 0, 1.25, -0.7, ve);
    L.pecaM(b, R(2.03, 0.16, 1.62, 0.05), 0, 0.7, 1.95, ve);
    L.pecaM(b, R(0.04, 2.0, 0.03, 0.01), 0, 1.45, -2.565, 0x9a9a9a);
    L.pecaM(b, R(2.1, 0.18, 0.16, 0.07), 0, 0.36, 3.22, 0x4c5156);
    L.pecaM(b, R(2.1, 0.18, 0.16, 0.07), 0, 0.36, -2.6, 0x4c5156);
    rodas(L, b, [[0.92, 0.37, 1.95], [-0.92, 0.37, 1.95], [0.92, 0.37, -1.6], [-0.92, 0.37, -1.6]], GRODA_AMB, GCALOTA_AMB);
    L.pecaM(b, R(1.5, 0.16, 0.35, 0.06), 0, 2.62, 1.6, 0x9a9a9a);
    LB.pecaM(b, R(0.55, 0.12, 0.3, 0.05), -0.45, 2.75, 1.6, 0xff3030);
    LB.pecaM(b, R(0.55, 0.12, 0.3, 0.05), 0.45, 2.75, 1.6, 0xf0f0ff);
    LB.pecaM(b, R(0.3, 0.14, 0.04, 0.02), 0.7, 0.68, 3.21, 0xfff3c2);
    LB.pecaM(b, R(0.3, 0.14, 0.04, 0.02), -0.7, 0.68, 3.21, 0xfff3c2);
    const g = new THREE.Group();
    g.add(U.comSombra(L.malha()));
    g.add(LB.malha(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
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
    fr.position.set(0, 1.0, 2.785);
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
