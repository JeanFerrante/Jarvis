/* Plantão na UPA — atores 3D: pacientes andando e deitando, equipe (enfermagem,
   recepção, triagem, vigia, socorristas), ambulância com sirene e trânsito da rua. */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const RT = (U.RT = U.RT || {});
  const PI = Math.PI;
  const S = () => U.S;
  const viraPara = (atual, alvo, k) => atual + U.angDif(atual, alvo) * Math.min(1, k);

  // Anda por um caminho; devolve true ao chegar.
  const segue = (o, r, alvo, dt, vel) => {
    if (!r.cam) { r.cam = U.caminho(o.x, o.z, alvo.x, alvo.z); r.ci = 0; }
    let rest = vel * dt;
    while (rest > 0 && r.ci < r.cam.length) {
      const a = r.cam[r.ci], dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz);
      if (d > 0.01) o.ry = viraPara(o.ry, Math.atan2(dx, dz), dt * 9);
      if (d <= rest) { o.x = a.x; o.z = a.z; rest -= d; r.ci++; }
      else { o.x += (dx / d) * rest; o.z += (dz / d) * rest; rest = 0; }
    }
    return r.ci >= r.cam.length;
  };

  // ---------------------------------------------------------------- pacientes
  const criaAtor = p => (RT[p.id] = { H: U.humano(p.ap), cam: null, ci: 0, postura: null, h: -1, soc: null, vel: 0 });
  U.removeAtor = id => {
    const r = RT[id];
    if (!r) return;
    U.scene.remove(r.H.root);
    if (r.soc) U.scene.remove(r.soc.root);
    delete RT[id];
  };
  U.limpaAtores = () => Object.keys(RT).forEach(U.removeAtor);
  const DISPNEIA = new Set(['asma', 'eap', 'anafilaxia', 'pac', 'sepse', 'tep', 'pneumotorax', 'dpoc', 'intox', 'trauma']);

  const marcaDe = (p, s) => {
    if (p.fase === 'pcr') return 'rcp';
    if (!p.cor || p.fase === 'obito' || p.fase === 'embarque' || (p.fase === 'movendo' && p.depois === 'saindo')) return null;
    // A cor da classificação aparece na etiqueta com nome e idade (jogo.js); aqui só os alertas.
    if (Object.keys(p.ex).some(id => s.t >= p.ex[id].pronto && !p.exVisto[id])) return 'pronto';
    return null;
  };

  U.atualizaPacientes = (dt, tReal, fator) => {
    const s = S();
    for (const p of s.pac.slice()) {
      if (p.fase === 'a_caminho') continue;
      const r = RT[p.id] || criaAtor(p), H = r.H, c = U.CASO[p.caso];
      let vel = 0;
      if (p.fase === 'movendo') {
        if (!p.alvo) p.alvo = { x: p.x, z: p.z };
        // com pressa: corre (a maca também), e não desacelera com a ficha aberta
        vel = p.pressa ? (p.transp ? 3.3 : p.idade >= 65 ? 3.6 : 5.4) * Math.max(1, fator)
          : (p.transp ? 1.45 : p.idade >= 65 ? 1.0 : 1.25) * fator;
        if (segue(p, r, p.alvo, dt, vel)) { r.cam = null; U.chegou(p); }
      }
      if (p.fase === 'saindo' || p.fase === 'embarque') { U.saiu(p); continue; }
      const seat = p.seat && U.ASSENTOS[p.seat];
      const h = p.fase === 'movendo' ? 0 : seat ? seat.h : 0;
      if (r.postura !== p.postura || r.h !== h) {
        U.poseHumano(H, p.postura, h);
        r.postura = p.postura;
        r.h = h;
      }
      H.root.position.set(p.x, 0, p.z);
      H.root.rotation.y = p.ry;
      const grave = (p.cor === 'vermelho' || p.cor === 'laranja' || p.cor === 'amarelo' || p.stab < 50) && !p.melhorou;
      const inconsciente = p.fase === 'pcr' || p.fase === 'obito' || p.convulsiona || (p.posPCR && !p.melhorou) || (p.caso === 'hipoglicemia' && !p.melhorou && p.cor);
      U.exprHumano(H, inconsciente ? 'fecha' : p.fin && p.dest === 'alta' ? 'sorri' : grave && p.cor ? 'dor' : 'neutro');
      U.animaHumano(H, dt, vel, {
        dor: grave && !!p.cor && !inconsciente,
        tremor: p.convulsiona && p.cor && p.fase !== 'movendo',
        dispneia: DISPNEIA.has(c.id) && !p.melhorou
      });
      const m = marcaDe(p, s);
      U.marcador(H, m);
      U.posMarcador(H, tReal);
      if (H.marc && s.sel === p.id && m) H.marc.scale.multiplyScalar(1.45);
      // socorrista empurrando a maca
      const leva = p.transp && p.fase === 'movendo';
      if (leva && !r.soc) { r.soc = U.humano(U.aparenciaEquipe('socorr')); U.poseHumano(r.soc, 'pe'); }
      if (!leva && r.soc) { U.scene.remove(r.soc.root); r.soc = null; }
      if (r.soc) {
        r.soc.root.position.set(p.x - Math.sin(p.ry) * 1.35, 0, p.z - Math.cos(p.ry) * 1.35);
        r.soc.root.rotation.y = p.ry;
        U.animaHumano(r.soc, dt, vel);
        r.soc.om[0].rotation.x = r.soc.om[1].rotation.x = -1.1;
      }
    }
  };

  // ---------------------------------------------------------------- equipe
  const EQ = { enf: [], fixos: {} };
  U.EQ = EQ;
  U.criaEquipe = () => {
    const fixo = (k, tipo, sexo, pose, h) => {
      const H = U.humano(U.aparenciaEquipe(tipo, sexo));
      const e = U.ESTATICOS[k];
      H.root.position.set(e.x, 0, e.z);
      H.root.rotation.y = e.ry;
      U.poseHumano(H, pose, h);
      EQ.fixos[k] = H;
    };
    fixo('recepcao', 'recep', 'F', 'sent', 0.47);
    fixo('triagem', 'enf', null, 'sent', 0.47);
    fixo('vigia', 'vigia', 'M', 'pe', 0);
    for (const c of U.PONTOS_ENF) {
      const H = U.humano(U.aparenciaEquipe('enf'));
      EQ.enf.push({ H, casa: c, x: c.x, z: c.z, ry: c.ry, tarefa: null, cam: null, ci: 0, t: 0 });
    }
  };
  U.enfermagemVai = p => {
    const a = p.seat && U.ASSENTOS[p.seat];
    const alvo = a ? { x: a.ax, z: a.az } : { x: p.x + 0.8, z: p.z + 0.8 };
    let melhor = null, md = 1e9;
    for (const n of EQ.enf) {
      if (n.tarefa) continue;
      const d = Math.hypot(n.x - alvo.x, n.z - alvo.z) + (a && a.area === n.casa.area ? -20 : 0);
      if (d < md) { md = d; melhor = n; }
    }
    if (!melhor) return;
    melhor.tarefa = { pid: p.id, alvo, fase: 'ida' };
    melhor.cam = null;
  };
  const atualizaEquipe = (dt, tReal, fator) => {
    const s = S();
    for (const n of EQ.enf) {
      let vel = 0;
      if (n.tarefa) {
        const t = n.tarefa;
        if (t.fase === 'ida' || t.fase === 'volta') {
          vel = 1.5 * Math.min(2.5, Math.max(1, fator));
          const alvo = t.fase === 'ida' ? t.alvo : n.casa;
          if (segue(n, n, alvo, dt, vel)) {
            n.cam = null;
            if (t.fase === 'ida') {
              t.fase = 'faz';
              n.t = 2.4;
              const p = s.pac.find(q => q.id === t.pid);
              if (p) n.ry = Math.atan2(p.x - n.x, p.z - n.z);
            } else { n.tarefa = null; n.ry = n.casa.ry; }
          }
        } else if (t.fase === 'faz') {
          n.t -= dt;
          if (n.t <= 0) { t.fase = 'volta'; n.cam = null; }
        }
      }
      n.H.root.position.set(n.x, 0, n.z);
      n.H.root.rotation.y = n.ry;
      U.animaHumano(n.H, dt, vel);
      if (n.tarefa && n.tarefa.fase === 'faz') {
        n.H.om[0].rotation.x = n.H.om[1].rotation.x = -0.9 + Math.sin(tReal * 4) * 0.1;
        n.H.cot[0].rotation.x = n.H.cot[1].rotation.x = -0.6;
      }
    }
    const rec = EQ.fixos.recepcao, tri = EQ.fixos.triagem;
    const ocupa = id => s.pac.some(p => p.seat === id && (p.fase === 'balcao' || p.fase === 'triagem'));
    for (const [H, id] of [[rec, 'balcao'], [tri, 'triagem']]) {
      U.animaHumano(H, dt, 0);
      if (ocupa(id)) { H.om[0].rotation.x = H.om[1].rotation.x = -0.75 + Math.sin(tReal * 9 + (id === 'balcao' ? 0 : 1)) * 0.06; H.cot[0].rotation.x = H.cot[1].rotation.x = -0.5; }
    }
    U.animaHumano(EQ.fixos.vigia, dt, 0);
  };

  // ---------------------------------------------------------------- ambulância
  const rota = pts => {
    const segs = [];
    let tot = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az, re] = pts[i - 1], [bx, bz] = pts[i];
      const d = Math.hypot(bx - ax, bz - az);
      segs.push({ ax, az, bx, bz, d, ini: tot, re: !!pts[i][2] });
      tot += d;
      void re;
    }
    return { segs, tot };
  };
  const ROTA_C = rota([[-150, 37], [38, 37], [42.2, 36.4], [44.3, 34.2], [44.8, 31], [44.8, 12.8]]);
  const ROTA_S = rota([[44.8, 12.8], [44.8, 33.6, 1], [46.6, 36.3], [52, 37], [160, 37]]);
  const ponto = (R, d) => {
    const s = R.segs.find(g => d <= g.ini + g.d) || R.segs[R.segs.length - 1];
    const k = U.clamp((d - s.ini) / s.d, 0, 1);
    const dx = s.bx - s.ax, dz = s.bz - s.az;
    return { x: s.ax + dx * k, z: s.az + dz * k, ry: s.re ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz) };
  };
  // Segundos (no ritmo normal) para percorrer a rota a partir de "de" metros.
  const tempoRota = (R, de) => {
    let t = 0;
    for (const g of R.segs) {
      const a = Math.max(de, g.ini), b = g.ini + g.d;
      if (b > a) t += (b - a) / (g.re || g.ax > 40 ? 5.5 : 13);
    }
    return t;
  };
  // Minutos de jogo até cada ambulância do SAMU chegar ao pátio. Há uma ambulância
  // só: as chamadas seguintes esperam a anterior desembarcar e ir embora.
  U.etaSamu = () => {
    const s = S(), out = [];
    let fila = 0;
    s.amb.forEach((j, i) => {
      let chega, livre;
      if (i === 0 && j.estado === 'vindo') { chega = tempoRota(ROTA_C, j.prog); livre = chega + 8 + tempoRota(ROTA_S, 0); }
      else if (i === 0 && j.estado === 'patio') { chega = 0; livre = 8 + tempoRota(ROTA_S, 0); }
      else if (i === 0) { chega = 0; livre = tempoRota(ROTA_S, j.prog); }
      else { chega = fila + tempoRota(ROTA_C, 0); livre = chega + 8 + tempoRota(ROTA_S, 0); }
      fila = livre;
      if (j.tipo === 'chegada' && j.estado === 'vindo') out.push({ pid: j.pid, min: Math.max(1, Math.ceil(chega * 0.5)) });
    });
    return out;
  };
  let AMB = null, ambRy = 0, flash = 0;
  U.posAmbulancia = () => (AMB && AMB.g.visible ? AMB.g.position : null);
  const atualizaAmbulancia = (dt, tReal, fator, jog) => {
    const s = S();
    const job = s.amb[0];
    if (!AMB) { AMB = U.ambulancia(); AMB.g.visible = false; }
    if (!job) {
      AMB.g.visible = false;
      U.luzAmb.intensity = 0;
      U.Som.sirene(0);
      return;
    }
    AMB.g.visible = true;
    const vel = (d, R) => {
      const s2 = R.segs.find(g => d <= g.ini + g.d);
      return s2 && (s2.re || s2.ax > 40) ? 5.5 : 13;
    };
    let pos;
    if (job.estado === 'vindo') {
      job.prog += vel(job.prog, ROTA_C) * dt * fator;
      if (job.prog >= ROTA_C.tot) { job.prog = ROTA_C.tot; job.estado = 'patio'; job.tPatio = 0; U.ambNoPatio(job); }
      pos = ponto(ROTA_C, job.prog);
    } else if (job.estado === 'patio') {
      pos = ponto(ROTA_C, ROTA_C.tot);
      job.tPatio += dt;
      const p = s.pac.find(q => q.id === job.pid);
      if (job.tipo === 'chegada' && (!p || !p.transp || job.tPatio > 45)) job.pronto = true;
      if (job.tipo === 'transf' && (!p || job.tPatio > 90)) job.pronto = true;
      if (job.pronto && job.tPatio > 2) { job.estado = 'saindo'; job.prog = 0; }
    } else {
      job.prog += vel(job.prog, ROTA_S) * dt * Math.max(1, fator);
      pos = ponto(ROTA_S, job.prog);
      if (job.prog >= ROTA_S.tot) { s.amb.shift(); return; }
    }
    if (AMB.job !== job.id) { AMB.job = job.id; ambRy = pos.ry; }
    ambRy = viraPara(ambRy, pos.ry, dt * 5);
    AMB.g.position.set(pos.x, 0, pos.z);
    AMB.g.rotation.y = ambRy;
    const piscando = job.estado !== 'saindo' ? true : job.tipo === 'transf' && job.sirene;
    const sirene = (job.estado === 'vindo' && job.sirene) || (job.estado === 'saindo' && job.tipo === 'transf' && job.sirene);
    flash += dt;
    const fase = Math.floor(flash * 6) % 4;
    AMB.luzes.forEach((l, i) => { l.visible = piscando && (fase + i) % 2 === 0; });
    U.luzAmb.position.set(pos.x, 3.2, pos.z);
    U.luzAmb.color.setHex(fase % 2 ? 0xff2020 : 0xffe0e0);
    U.luzAmb.intensity = piscando ? (fase % 2 ? 2.4 : 1.2) : 0;
    const d = Math.hypot(pos.x - jog.x, pos.z - jog.z);
    U.Som.sirene(sirene ? Math.pow(U.clamp(1 - d / 110, 0, 1), 1.4) : 0);
  };

  // ---------------------------------------------------------------- trânsito
  const CARROS = [];
  U.criaTransito = () => {
    for (let i = 0; i < 8; i++) {
      const faixa = i % 2;
      CARROS.push({ g: U.carro(U.pick(U.CORES_CARRO)), faixa, x: U.rnd(-130, 170), v: 10, vMax: U.rnd(8, 12.5), buz: 0, bloq: 0 });
    }
  };
  const atualizaTransito = (dt, gente) => {
    const amb = U.posAmbulancia();
    for (const c of CARROS) {
      const dir = c.faixa ? -1 : 1, z = c.faixa ? 35 : 37;
      let alvo = c.vMax, jogBloq = false;
      for (const g of gente) {
        if (Math.abs(g.z - z) > 1.5) continue;
        const ad = (g.x - c.x) * dir;
        if (ad > 1.5 && ad < 9) { alvo = 0; if (g.jog) jogBloq = true; }
      }
      for (const o of CARROS) {
        if (o === c || o.faixa !== c.faixa) continue;
        const ad = (o.x - c.x) * dir;
        if (ad > 0 && ad < 8) alvo = Math.min(alvo, ad < 5.5 ? 0 : o.v);
      }
      if (amb && Math.abs(amb.z - z) < 1.6) { const ad = (amb.x - c.x) * dir; if (ad > 0 && ad < 10) alvo = 0; }
      c.v += U.clamp(alvo - c.v, -14 * dt, 5 * dt);
      c.x += c.v * dir * dt;
      if (dir > 0 && c.x > 175) c.x = -135;
      if (dir < 0 && c.x < -135) c.x = 175;
      c.g.position.set(c.x, 0, z);
      c.g.rotation.y = dir > 0 ? PI / 2 : -PI / 2;
      c.bloq = jogBloq ? c.bloq + dt : 0;
      c.buz -= dt;
      if (c.bloq > 1.2 && c.buz <= 0) { U.Som.buzina(); c.buz = 4; }
    }
  };

  U.atualizaAtores = (dt, tReal, fator, jog) => {
    U.atualizaPacientes(dt, tReal, fator);
    atualizaEquipe(dt, tReal, fator);
    atualizaAmbulancia(dt, tReal, fator, jog);
    const gente = [{ x: jog.x, z: jog.z, jog: true }];
    for (const p of S().pac) if (p.fase !== 'a_caminho') gente.push({ x: p.x, z: p.z });
    for (const n of EQ.enf) gente.push({ x: n.x, z: n.z });
    atualizaTransito(dt, gente);
    return gente;
  };
})();
