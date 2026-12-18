/* Plantão na UPA — laço principal: câmera em terceira pessoa, controles (teclado,
   mouse e toque), HUD (relógio, fila, radar, avisos), telas de início, pausa e fim. */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const $ = U.$, Som = U.Som, D = U.D, PI = Math.PI, esc = U.esc;
  const camera = U.camera, renderer = U.renderer;

  // ---------------------------------------------------------------- avisos
  U.aviso = (txt, tipo = '', dur) => {
    const box = $('#avisos');
    const el = document.createElement('div');
    el.className = 'aviso' + (tipo ? ' ' + tipo : '');
    el.textContent = txt;
    box.appendChild(el);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => el.remove(), (dur || (tipo === 'dica' ? 10 : 6)) * 1000);
  };
  let bannerT = 0;
  const banner = (html, seg = 3.5) => {
    const b = $('#banner');
    b.innerHTML = html;
    b.hidden = false;
    bannerT = seg;
  };

  // ---------------------------------------------------------------- estado de tela
  let tela = 'carregando'; // carregando | inicio | jogo
  let JOG = null; // personagem do jogador
  const cfgPadrao = { sexo: 'M', pele: U.PELES[1], dur: 360, ritmo: 1 };
  let cfg = Object.assign({}, cfgPadrao, U.guarda.ler('upa-cfg', {}));
  // altura, peso e gestação guardados por sexo, para trocar de personagem sem perder o que foi escolhido
  const corpoDe = c => {
    const sx = c.sexo === 'F' ? 'F' : 'M';
    return Object.assign({}, U.CORPO_PADRAO[sx], c.corpo && c.corpo[sx]);
  };
  U.corpoJogador = () => corpoDe(cfg);
  const modalAberto = () => !$('#resultado').hidden || !$('#pausa').hidden || !$('#fim').hidden || !$('#inicio').hidden || !$('#opiniao').hidden;
  const ritmo = () => {
    if (tela !== 'jogo' || modalAberto() || U.rcpAtivo() || U.S.fim) return 0;
    if (U.fichaAtual()) return 0.2;
    return U.S.acel ? 2.0 : 0.5;
  };
  U.avancaRelogio = min => { U.S.t += min; U.passoClinico(0, min); };

  // ---------------------------------------------------------------- entrada
  const teclas = {};
  const joy = { x: 0, y: 0, id: null };
  let correToque = false;
  const cam = () => U.S.cam;
  let ultArraste = -10, tReal = 0;
  const digitando = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };

  addEventListener('keydown', e => {
    if (tela !== 'jogo') return;
    if (!$('#rcp').hidden) {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) U.rcpComprime(); }
      return;
    }
    if (!$('#resultado').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); $('#r-ok').click(); }
      return;
    }
    if (!$('#fim').hidden) return;
    if (!$('#opiniao').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); U.fechaOpiniao(); }
      return;
    }
    if (!$('#pausa').hidden) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); despausa(); }
      return;
    }
    if (U.visorAberto && U.visorAberto()) {
      if (e.key === 'Escape') { e.preventDefault(); U.fechaVisor(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); U.visorPasso(e.key === 'ArrowLeft' ? -1 : 1); }
      return;
    }
    if (U.fichaAtual()) {
      if (e.key === 'Escape') { e.preventDefault(); U.fechaFicha(); return; }
      if (!digitando() && /^[1-6]$/.test(e.key)) {
        U.abaFicha(['anamnese', 'sinais', 'exame', 'exames', 'prescricao', 'conduta'][+e.key - 1]);
        e.preventDefault();
      }
      return;
    }
    if (digitando()) return;
    if (encP && /^[1-9]$/.test(e.key)) {
      const b = menuEnc.querySelectorAll('button[data-k]')[+e.key - 1];
      if (b && !b.disabled && b.dataset.k !== 'x') escolheEnc(b.dataset.k);
      else Som.falha();
      e.preventDefault();
      return;
    }
    if (encP && e.key === 'Escape') { e.preventDefault(); fechaEnc(); return; }
    teclas[e.code] = true;
    if (e.key === 'Shift') teclas.Shift = true;
    if (e.code === 'KeyE' || e.key === 'Enter') { if (!e.repeat) agir(); e.preventDefault(); }
    else if (e.code === 'KeyQ') { if (!e.repeat) abreEnc(); }
    else if (e.code === 'KeyT') { if (!e.repeat) alternaTempo(); }
    else if (e.code === 'KeyC') { if (!e.repeat) recentra = true; }
    else if (e.key === 'Tab') { e.preventDefault(); $('#fila').hidden = !$('#fila').hidden; }
    else if (e.code === 'KeyM') { Som.alterna(); U.aviso(Som.ligado ? 'Som ligado' : 'Som desligado'); }
    else if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') { if (!e.repeat) passoRitmo(1); }
    else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') { if (!e.repeat) passoRitmo(-1); }
    else if (e.key === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pausa(); }
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => { teclas[e.code] = false; if (e.key === 'Shift') teclas.Shift = false; });
  addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });

  // câmera: arrastar (mouse ou dedo), mouse livre com clique duplo, roda e pinça para zoom
  const cena = $('#cena');
  const arr = new Map();
  let pinca = 0;
  const giraCam = (dx, dy, k) => {
    const c = cam();
    c.yaw -= dx * k;
    c.pitch = U.clamp(c.pitch + dy * k * 0.75, -0.12, 1.25);
    ultArraste = tReal;
  };
  cena.addEventListener('contextmenu', e => e.preventDefault());
  cena.addEventListener('pointerdown', e => {
    Som.init();
    arr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cena.setPointerCapture(e.pointerId); } catch (er) { /* ponteiro já solto */ }
    if (arr.size === 2) { const [a, b] = [...arr.values()]; pinca = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  cena.addEventListener('pointermove', e => {
    if (tela !== 'jogo' || U.fichaAtual()) return;
    if (document.pointerLockElement === cena) { giraCam(e.movementX, e.movementY, 0.0032); return; }
    const a = arr.get(e.pointerId);
    if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    a.x = e.clientX;
    a.y = e.clientY;
    if (arr.size === 2) {
      const [p1, p2] = [...arr.values()], d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      if (pinca > 0) cam().dist = U.clamp(cam().dist * (pinca / d), 1.6, 9);
      pinca = d;
      return;
    }
    giraCam(dx, dy, e.pointerType === 'touch' ? 0.008 : 0.0065);
  });
  const solta = e => { arr.delete(e.pointerId); if (arr.size < 2) pinca = 0; };
  cena.addEventListener('pointerup', solta);
  cena.addEventListener('pointercancel', solta);
  // Clique duplo prende o mouse (olhar livre, como nos jogos de PC); Esc solta.
  cena.addEventListener('dblclick', () => {
    if (tela !== 'jogo' || U.fichaAtual() || document.body.classList.contains('toque')) return;
    try {
      const r = cena.requestPointerLock && cena.requestPointerLock();
      if (r && r.catch) r.catch(() => U.aviso('Seu navegador não liberou o mouse livre aqui. Arraste para girar a câmera.'));
    } catch (er) { U.aviso('Seu navegador não liberou o mouse livre aqui. Arraste para girar a câmera.'); }
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === cena) U.dica('mouselivre', 'Mouse livre: mexa o mouse para olhar em volta. Esc solta o cursor.');
  });
  cena.addEventListener('wheel', e => {
    if (tela !== 'jogo') return;
    e.preventDefault();
    cam().dist = U.clamp(cam().dist * (1 + U.clamp(e.deltaY, -120, 120) * 0.0015), 1.6, 9);
  }, { passive: false });

  // toque
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('toque');
  const jEl = $('#joy'), jKnob = $('#joy i');
  jEl.addEventListener('pointerdown', e => {
    Som.init();
    joy.id = e.pointerId;
    jEl.setPointerCapture(e.pointerId);
    moveJoy(e);
  });
  const moveJoy = e => {
    if (joy.id !== e.pointerId) return;
    const r = jEl.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const m = Math.hypot(x, y), max = r.width * 0.36;
    if (m > max) { x *= max / m; y *= max / m; }
    jKnob.style.transform = `translate(${x}px,${y}px)`;
    joy.x = x / max;
    joy.y = -y / max;
  };
  jEl.addEventListener('pointermove', moveJoy);
  const soltaJoy = e => {
    if (joy.id !== e.pointerId) return;
    joy.id = null;
    joy.x = joy.y = 0;
    jKnob.style.transform = '';
  };
  jEl.addEventListener('pointerup', soltaJoy);
  jEl.addEventListener('pointercancel', soltaJoy);
  $('#bt-agir').addEventListener('click', () => agir());
  $('#bt-enc').addEventListener('click', () => abreEnc());
  $('#bt-correr').addEventListener('click', () => { correToque = !correToque; $('#bt-correr').classList.toggle('on', correToque); });
  $('#btn-fila').addEventListener('click', () => $('#fila').classList.toggle('aberta'));
  $('#btn-pausa').addEventListener('click', () => pausa());
  $('#lista').addEventListener('click', e => {
    const li = e.target.closest('li[data-id]');
    if (!li) return;
    const id = +li.dataset.id;
    U.S.sel = U.S.sel === id ? null : id;
    Som.clique();
    filaT = 0;
  });

  // ---------------------------------------------------------------- jogador
  const moveJogador = dt => {
    const j = U.S.jog;
    let ix = (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0) + joy.x;
    let iy = (teclas.KeyW ? 1 : 0) - (teclas.KeyS ? 1 : 0) + joy.y;
    // setas: girar e inclinar a câmera
    const gx = (teclas.ArrowRight ? 1 : 0) - (teclas.ArrowLeft ? 1 : 0), gy = (teclas.ArrowUp ? 1 : 0) - (teclas.ArrowDown ? 1 : 0);
    if (gx || gy) { cam().yaw -= gx * 2.4 * dt; cam().pitch = U.clamp(cam().pitch - gy * 1.2 * dt, -0.12, 1.25); }
    let m = Math.hypot(ix, iy);
    let vel = 0;
    if (m > 0.12) {
      if (m > 1) { ix /= m; iy /= m; m = 1; }
      const y = cam().yaw;
      const fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
      const dx = fx * iy + rx * ix, dz = fz * iy + rz * ix;
      const corre = teclas.Shift || teclas.ShiftLeft || teclas.ShiftRight || correToque;
      vel = (corre ? 5.4 : 2.6) * m;
      j.x += dx * vel * dt;
      j.z += dz * vel * dt;
      U.colide(j, 0.27);
      j.ry += U.angDif(j.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 12);
      passoAc += vel * dt;
      if (passoAc > (corre ? 1.1 : 0.8)) { passoAc = 0; Som.passo(); }
    }
    JOG.root.position.set(j.x, 0, j.z);
    JOG.root.rotation.y = j.ry;
    U.animaHumano(JOG, dt, vel);
  };
  let passoAc = 0, recentra = false;

  // ---------------------------------------------------------------- interação
  const alvoAtual = () => {
    const j = U.S.jog, s = U.S;
    let melhor = null, nota = 1e9;
    const fx = Math.sin(j.ry), fz = Math.cos(j.ry);
    for (const p of s.pac) {
      if (['a_caminho', 'saindo', 'embarque', 'obito'].includes(p.fase)) continue;
      if (p.fase === 'movendo' && p.depois === 'saindo') continue;
      const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz);
      const lim = p.postura === 'deit' || p.postura === 'obito' ? 2.25 : 1.55;
      if (d > lim) continue;
      const frente = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
      const n = d - frente * 0.5 + (p.fase === 'pcr' ? -1 : 0);
      if (n < nota) { nota = n; melhor = { p }; }
    }
    const dm = Math.hypot(U.MESA.x - j.x, U.MESA.z - j.z);
    if (dm < 1.25 && (!melhor || dm - 0.3 < nota)) melhor = { mesa: true };
    return melhor;
  };
  const acaoDe = a => {
    if (!a) return null;
    if (a.mesa) {
      if (U.ocupado('cons')) {
        const q = U.S.pac.find(p => p.seat === 'cons');
        return { txt: q && q.fase === 'consulta' ? `${U.primeiro(q)} está no consultório: atenda na cadeira` : 'Consultório ocupado', ok: false };
      }
      const prox = U.proximoDaFila();
      if (!prox) return { txt: 'Ninguém aguardando na sala de espera', ok: false };
      return { txt: `Chamar: ${prox.nome}`, cor: D.CORES[prox.cor].hex, ok: true, fn: () => U.chamar(prox) };
    }
    const p = a.p, cor = p.cor ? D.CORES[p.cor].hex : null;
    if (p.fase === 'pcr') return { txt: `Iniciar RCP em ${p.nome}`, cor: '#ff2b3d', ok: true, fn: () => U.abreRCP(p) };
    const c = U.CASO[p.caso];
    if (p.transp && c.chegaEmPCR && !p.posPCR) return { txt: `${U.primeiro(p)} chega em parada, com o SAMU fazendo RCP: vá junto até o leito`, cor, ok: false };
    // Q: encaminhar a outro setor (o menu só aparece se houver para onde levar)
    const enc = U.opcoesEncaminhar(p).length > 0 ? p : null;
    if (U.podeAtenderAqui(p)) {
      if (U.naEspera(p) && !U.ocupado('cons')) return { txt: `Chamar ${U.primeiro(p)} para o Consultório 1`, cor, ok: true, fn: () => U.chamar(p), enc };
      return { txt: `Atender ${p.nome} aqui`, cor, ok: true, fn: () => U.atendeAqui(p), enc };
    }
    if (U.atendivel(p)) {
      const onde = p.fin ? '' : p.transp ? ' na maca' : p.fase === 'movendo' ? ' no caminho' : '';
      return { txt: `${p.fin ? 'Rever ficha de' : 'Atender'} ${p.nome}${onde}`, cor, ok: true, fn: () => U.abreFicha(p), enc };
    }
    return { txt: `${U.primeiro(p)}: ${U.status(p).toLowerCase()}`, cor, ok: false, enc };
  };
  // ---------------------------------------------------------------- encaminhar (Q)
  let encP = null;
  const menuEnc = $('#encaminha');
  // Com o menu aberto, o paciente para e espera a decisão (a maca do SAMU também).
  const fechaEnc = () => { if (encP) encP.segura = false; encP = null; menuEnc.hidden = true; menuEnc.dataset.h = ''; };
  const pertoDe = p => U.S.pac.includes(p) && Math.hypot(p.x - U.S.jog.x, p.z - U.S.jog.z) < 2.6;
  const desenhaEnc = () => {
    const ops = encP ? U.opcoesEncaminhar(encP) : [];
    if (!ops.length) { fechaEnc(); return; }
    const tq = document.body.classList.contains('toque');
    const html = `<b>Encaminhar ${esc(U.primeiro(encP))}${encP.cor ? '' : ' (você classifica)'}</b>` +
      ops.map((o, i) => `<button type="button" data-k="${o.k}"${o.ok ? '' : ' disabled'}>${tq ? '' : `<kbd>${i + 1}</kbd>`}${esc(o.txt)}</button>`).join('') +
      (tq ? '' : '<button type="button" data-k="x" class="fechar"><kbd>Q</kbd>Fechar</button>'); // no toque, Levar de novo fecha
    if (menuEnc.dataset.h !== html) { menuEnc.innerHTML = html; menuEnc.dataset.h = html; }
    menuEnc.hidden = false;
  };
  const abreEnc = () => {
    if (!acaoAgora || !acaoAgora.enc) { if (acaoAgora) Som.falha(); return; }
    if (encP) { fechaEnc(); return; }
    Som.init();
    Som.clique();
    encP = acaoAgora.enc;
    encP.segura = true;
    desenhaEnc();
  };
  const escolheEnc = k => {
    const p = encP;
    if (!p) return;
    if (k === 'x') { fechaEnc(); return; }
    fechaEnc();
    U.encaminha(p, k);
  };
  menuEnc.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (!b || b.disabled) return;
    escolheEnc(b.dataset.k);
    $('#cena').focus();
  });
  let acaoAgora = null;
  const agir = () => {
    if (tela !== 'jogo' || modalAberto() || U.fichaAtual() || U.rcpAtivo()) return;
    Som.init();
    if (encP) fechaEnc();
    if (acaoAgora && acaoAgora.ok) acaoAgora.fn();
    else if (acaoAgora) Som.falha();
  };
  const alternaTempo = () => {
    const s = U.S;
    if (!s.acel) {
      const urg = s.pac.some(p => p.fase === 'pcr');
      if (urg) { U.aviso('Não dá para acelerar o tempo com um paciente em parada.', 'alerta'); return; }
    }
    s.acel = !s.acel;
    U.aviso(s.acel ? 'Tempo acelerado (×4). Qualquer emergência volta ao normal. T desliga.' : 'Tempo normal.');
  };

  // ---------------------------------------------------------------- câmera
  // Órbita em terceira pessoa: yaw, inclinação e distância suavizados; dentro do prédio a
  // câmera fica abaixo do forro (achata a inclinação em vez de encostar no jogador); na
  // colisão com paredes encurta na hora e volta devagar, sem trancos.
  const _alvo = new THREE.Vector3(), _des = new THREE.Vector3(), _tmp = new THREE.Vector3(), _v = new THREE.Vector3();
  let camIni = true, offAtivo = false;
  const cs = { yaw: 0, pitch: 0.3, dist: 4.4, ef: 4.4, ay: 1.5 };
  const TETO = 2.55;
  const marcha = (alvo, dir, L) => {
    let ok = 0;
    for (let d = 0.12; d <= L; d += 0.06) {
      const x = alvo.x + dir.x * d, y = alvo.y + dir.y * d, z = alvo.z + dir.z * d;
      if (U.bloqueiaCamera(x, y, z) || U.bloqueiaCamera(x + 0.09, y, z) || U.bloqueiaCamera(x - 0.09, y, z) || U.bloqueiaCamera(x, y, z + 0.09) || U.bloqueiaCamera(x, y, z - 0.09)) break;
      ok = d;
    }
    return Math.max(0.3, ok - 0.04);
  };
  const atualizaCamera = dt => {
    const s = U.S, j = s.jog, c = s.cam;
    const fp = U.fichaAtual();
    const largo = innerWidth > 760;
    let yaw = c.yaw, pitch = c.pitch, dist = c.dist, ay = 1.5;
    if (recentra) {
      c.yaw += U.angDif(c.yaw, j.ry + PI);
      c.pitch = 0.3;
      recentra = false;
      yaw = c.yaw; pitch = c.pitch;
    }
    if (fp && largo) {
      ay = fp.postura === 'deit' ? (U.ASSENTOS[fp.seat] ? U.ASSENTOS[fp.seat].h + 0.35 : 1) : fp.postura === 'sent' ? 1.05 : 1.45;
      _alvo.set(fp.x, ay, fp.z);
      yaw = fp.ry + (fp.postura === 'deit' ? 0.9 : 0.5);
      pitch = fp.postura === 'deit' ? 0.62 : 0.22;
      dist = fp.postura === 'deit' ? 2.6 : 2.2;
    } else _alvo.set(j.x, 1.5, j.z);
    // dentro do prédio: mantém a câmera abaixo do forro
    if (U.dentro(_alvo.x, _alvo.z)) {
      const lim = Math.asin(U.clamp((TETO - _alvo.y) / Math.max(0.5, dist), -1, 1));
      if (pitch > lim) pitch = lim;
    }
    const k = 1 - Math.exp(-dt * 12), kd = 1 - Math.exp(-dt * 8);
    if (camIni) { cs.yaw = yaw; cs.pitch = pitch; cs.dist = dist; cs.ef = dist; }
    cs.yaw += U.angDif(cs.yaw, yaw) * k;
    cs.pitch += (pitch - cs.pitch) * k;
    cs.dist += (dist - cs.dist) * kd;
    _tmp.set(Math.sin(cs.yaw) * Math.cos(cs.pitch), Math.sin(cs.pitch), Math.cos(cs.yaw) * Math.cos(cs.pitch));
    const L = marcha(_alvo, _tmp, cs.dist);
    if (camIni || L < cs.ef) cs.ef = L;
    else cs.ef += (L - cs.ef) * (1 - Math.exp(-dt * 3.5));
    camIni = false;
    camera.position.copy(_tmp).multiplyScalar(cs.ef).add(_alvo);
    camera.lookAt(_alvo);
    // câmera colada no jogador: esconde o próprio médico para não tapar a visão
    if (JOG) JOG.root.visible = !!fp || cs.ef > 0.85;
    const quer = !!(fp && largo);
    if (quer) {
      const fw = Math.min(600, innerWidth * 0.5);
      camera.setViewOffset(innerWidth, innerHeight, fw / 2, 0, innerWidth, innerHeight);
      offAtivo = true;
    } else if (offAtivo) { camera.clearViewOffset(); offAtivo = false; }
  };

  // ---------------------------------------------------------------- etiquetas sobre os pacientes
  // Nome, idade e cor da classificação, em HTML sobre a cena (texto nítido em qualquer resolução).
  const etqBox = $('#etiquetas'), etqs = new Map();
  const paredeEntre = (ax, az, bx, bz) => {
    const M = U.mapa, dx = bx - ax, dz = bz - az, n = Math.ceil(Math.hypot(dx, dz) / 0.25);
    for (let i = 1; i < n - 1; i++) if (M.get(Math.floor(ax + (dx * i) / n), Math.floor(az + (dz * i) / n)) === M.C.PAREDE) return true;
    return false;
  };
  const atualizaEtiquetas = () => {
    const s = U.S, fp = U.fichaAtual();
    const some = tela !== 'jogo' || modalAberto() || U.rcpAtivo();
    etqBox.hidden = some;
    if (some) return;
    const W = innerWidth, Hh = innerHeight, cx = camera.position.x, cz = camera.position.z, vivos = new Set();
    for (const p of s.pac) {
      const r = U.RT && U.RT[p.id];
      if (!r || p === fp || ['a_caminho', 'saindo', 'embarque', 'obito'].includes(p.fase) || (p.fase === 'movendo' && p.depois === 'saindo')) continue;
      const H = r.H, pose = H.pose, deit = pose === 'deit' || pose === 'maca' || pose === 'obito', alt = H.o.alt || 1;
      const y = deit ? (pose === 'maca' ? U.ALT_MACA : H.h || 0.7) + 0.62 : pose === 'sent' ? (H.h || 0.47) + 1.08 * alt : 1.93 * alt;
      const ox = deit ? -Math.sin(p.ry) * 0.45 : 0, oz = deit ? -Math.cos(p.ry) * 0.45 : 0;
      _v.set(p.x + ox, y, p.z + oz);
      const d = camera.position.distanceTo(_v);
      const sel = s.sel === p.id, pcr = p.fase === 'pcr';
      if (!pcr && !sel && (d > 17 || paredeEntre(cx, cz, p.x, p.z))) continue;
      _v.project(camera);
      if (_v.z > 1) continue;
      const sx = ((_v.x + 1) / 2) * W, sy = ((1 - _v.y) / 2) * Hh;
      if (sx < -150 || sx > W + 150 || sy < -60 || sy > Hh + 60) continue;
      let el = etqs.get(p.id);
      if (!el) { el = document.createElement('div'); el.className = 'etq'; etqBox.appendChild(el); etqs.set(p.id, el); }
      vivos.add(p.id);
      const cor = p.cor ? D.CORES[p.cor] : null;
      const pronto = Object.keys(p.ex).some(id => s.t >= p.ex[id].pronto && !p.exVisto[id]);
      const chave = `${p.nome}|${p.cor}|${pronto}|${pcr}|${sel}|${p.fin}`;
      if (el.dataset.k !== chave) {
        el.dataset.k = chave;
        el.className = 'etq' + (sel ? ' sel' : '') + (pcr ? ' pcr' : '') + (p.fin ? ' fin' : '');
        el.style.setProperty('--c', pcr ? '#ff2b3d' : cor ? cor.hex : '#7a838c');
        el.innerHTML = `<i></i><b>${esc(p.nome)}</b><em>${p.idade} anos</em>${cor && !pcr ? `<small>${cor.n}</small>` : ''}${pcr ? '<small>PARADA</small>' : ''}${pronto ? '<span class="bd" title="Resultado pronto">!</span>' : ''}${p.fin ? '<span class="ok">✓</span>' : ''}`;
      }
      const esc2 = U.clamp(7.5 / Math.max(d, 0.1), 0.58, 1.1);
      el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%) scale(${esc2.toFixed(3)})`;
      el.style.opacity = pcr || sel ? 1 : U.clamp((17 - d) / 4, 0, 1) * (p.fin ? 0.72 : 1);
      el.style.zIndex = String(2000 - Math.round(d * 20));
      el.hidden = false;
    }
    for (const [id, el] of etqs) {
      if (vivos.has(id)) continue;
      if (!s.pac.some(q => q.id === id)) { el.remove(); etqs.delete(id); } else el.hidden = true;
    }
  };
  const limpaEtiquetas = () => { for (const el of etqs.values()) el.remove(); etqs.clear(); };

  // ---------------------------------------------------------------- HUD
  let filaT = 0, radarT = 0;
  const atualizaFila = () => {
    const s = U.S;
    const vis = s.pac.filter(p => !['saindo', 'embarque', 'obito'].includes(p.fase) && !(p.fase === 'movendo' && p.depois === 'saindo'));
    const grupo = p => (p.fase === 'pcr' ? 0 : p.fase === 'a_caminho' ? 1 : !p.cor ? 4 : p.fin ? 3 : 2);
    vis.sort((a, b) => grupo(a) - grupo(b) || U.prioridade(a, b));
    const aguard = vis.filter(p => p.cor && !p.fin && p.atendidoEm == null).length;
    $('#nfila').textContent = vis.length ? `${vis.length} na unidade · ${aguard} sem atendimento` : '';
    if (!vis.length) { $('#lista').innerHTML = '<li class="vazia">Nenhum paciente no momento. Aproveite para tomar um café.</li>'; return; }
    $('#lista').innerHTML = vis.map(p => {
      const cor = p.fase === 'a_caminho' ? '#e02424' : p.cor ? D.CORES[p.cor].hex : '#7a838c';
      let em = '', cls = '';
      if (p.fase === 'pcr') { em = `${Math.max(0, Math.ceil(p.pcr.rest))} s`; cls = 'atr'; }
      else if (p.fin) { em = '✓'; cls = 'ok'; }
      else {
        const r = U.prazo(p);
        if (r != null) { em = r >= 0 ? `${r} min` : `+${-r} min`; cls = r < 0 ? 'atr' : ''; }
      }
      return `<li data-id="${p.id}" class="${s.sel === p.id ? 'sel' : ''}" title="Selecionar no radar"><i class="chip" style="background:${cor}"></i><div><b>${esc(p.nome)}, ${p.idade}</b><span>${esc(U.status(p))}</span></div><em class="${cls}">${em}</em></li>`;
    }).join('');
  };
  const rcv = $('#radar'), rg = rcv.getContext('2d');
  const desenhaRadar = () => {
    const s = U.S, j = s.jog, B = U.radarBase, K = 8;
    rg.save();
    rg.clearRect(0, 0, 352, 352);
    rg.beginPath();
    rg.arc(176, 176, 176, 0, 2 * PI);
    rg.clip();
    rg.fillStyle = '#16251b';
    rg.fillRect(0, 0, 352, 352);
    rg.translate(176, 176);
    rg.rotate(cam().yaw);
    rg.globalAlpha = 0.92;
    rg.drawImage(B.c, (B.x0 - j.x) * K, (B.z0 - j.z) * K, (B.c.width * K) / B.k, (B.c.height * K) / B.k);
    rg.globalAlpha = 1;
    const piscar = Math.floor(tReal * 4) % 2 === 0;
    const blip = (x, z, cor, r, borda, fixa) => {
      let bx = (x - j.x) * K, bz = (z - j.z) * K;
      const m = Math.hypot(bx, bz);
      if (m > 160) { if (!fixa) return; bx *= 160 / m; bz *= 160 / m; }
      rg.beginPath();
      rg.arc(bx, bz, r, 0, 2 * PI);
      rg.fillStyle = cor;
      rg.fill();
      rg.lineWidth = 3;
      rg.strokeStyle = borda || '#0b0d10';
      rg.stroke();
    };
    const pa = U.posAmbulancia();
    if (pa) blip(pa.x, pa.z, piscar ? '#ff3b3b' : '#ffffff', 9, '#0b0d10', true);
    for (const p of s.pac) {
      if (p.fase === 'a_caminho') continue;
      const sel = s.sel === p.id;
      if (p.fase === 'pcr') { blip(p.x, p.z, piscar ? '#ff2b3d' : '#ffffff', 11, '#0b0d10', true); continue; }
      const cor = p.cor ? D.CORES[p.cor].hex : '#9aa3ab';
      const pronto = Object.keys(p.ex).some(id => s.t >= p.ex[id].pronto && !p.exVisto[id]);
      blip(p.x, p.z, cor, sel ? 9 : 6.5, pronto ? '#ffd21f' : sel && piscar ? '#ffffff' : '#0b0d10', sel || p.cor === 'vermelho' || pronto);
    }
    blip(U.MESA.x, U.MESA.z, '#ffffff', 5, '#0d6b5f', true);
    // jogador
    rg.rotate(-j.ry + PI);
    rg.beginPath();
    rg.moveTo(0, -13);
    rg.lineTo(9, 9);
    rg.lineTo(0, 4);
    rg.lineTo(-9, 9);
    rg.closePath();
    rg.fillStyle = '#ffffff';
    rg.fill();
    rg.lineWidth = 3;
    rg.strokeStyle = '#0b0d10';
    rg.stroke();
    rg.restore();
    // norte da câmera: marcador "N" do prédio fica implícito; desenha a borda
    rg.beginPath();
    rg.arc(176, 176, 174, 0, 2 * PI);
    rg.lineWidth = 4;
    rg.strokeStyle = 'rgba(0,0,0,.6)';
    rg.stroke();
  };
  const atualizaPrompt = () => {
    const pr = $('#prompt');
    const btEnc = $('#bt-enc');
    if (tela !== 'jogo' || modalAberto() || U.fichaAtual() || U.rcpAtivo()) { pr.hidden = true; acaoAgora = null; btEnc.hidden = true; if (encP) fechaEnc(); return; }
    acaoAgora = acaoDe(alvoAtual());
    // o menu de encaminhar fecha se você se afastar do paciente
    if (encP && !pertoDe(encP)) fechaEnc();
    else if (encP) desenhaEnc();
    btEnc.hidden = !(acaoAgora && acaoAgora.enc);
    if (!acaoAgora) { pr.hidden = true; return; }
    pr.hidden = false;
    pr.classList.toggle('inativo', !acaoAgora.ok);
    const tq = document.body.classList.contains('toque');
    const k = tq ? 'Agir' : 'E';
    const q = acaoAgora.enc && !tq ? '<i class="sep"></i><kbd>Q</kbd><span>Encaminhar</span>' : '';
    const html = `<kbd>${k}</kbd>${acaoAgora.cor ? `<span class="cor" style="background:${acaoAgora.cor}"></span>` : ''}<span>${esc(acaoAgora.txt)}</span>${q}`;
    if (pr.dataset.h !== html) { pr.innerHTML = html; pr.dataset.h = html; }
  };
  const atualizaCodigo = () => {
    const el = $('#codigo');
    const p = tela === 'jogo' && !U.rcpAtivo() && U.S.pac.find(q => q.fase === 'pcr');
    if (!p || U.fichaAtual()) { el.hidden = true; return; }
    el.hidden = false;
    const r = Math.max(0, Math.ceil(p.pcr.rest));
    el.innerHTML = `CÓDIGO AZUL<small>${esc(p.nome)} · ${esc(U.local(p))} · ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}</small>`;
  };
  // Sino do SAMU: ambulância a caminho (com o tempo de chegada) ou paciente descendo para o leito.
  const atualizaSino = () => {
    const el = $('#sino'), s = U.S;
    const vindo = tela === 'jogo' && U.etaSamu ? U.etaSamu() : [];
    const descendo = tela === 'jogo' ? s.pac.filter(p => p.via === 'samu' && p.transp && p.fase === 'movendo' && p.depois === 'aguarda') : [];
    const n = vindo.length + descendo.length;
    if (!n) { if (!el.hidden) el.hidden = true; return; }
    const chegou = !vindo.length;
    const t = chegou ? 'chegou' : vindo[0].min <= 1 ? 'chegando' : `${vindo[0].min} min`;
    const chave = `${t}|${n}|${chegou}`;
    if (el.hidden || el.dataset.k !== chave) {
      el.dataset.k = chave;
      el.hidden = false;
      el.classList.toggle('chegou', chegou);
      $('#sino-t').textContent = t;
      $('#sino-n').hidden = n < 2;
      $('#sino-n').textContent = n;
      el.setAttribute('aria-label', chegou ? 'SAMU chegou: paciente a caminho do leito' : `SAMU a caminho, chegada em cerca de ${vindo[0].min} min${n > 1 ? `, ${n} pacientes` : ''}`);
    }
  };
  let ultMin = -1;
  const atualizaRelogio = () => {
    const s = U.S;
    $('#hora').textContent = U.hora(s.t);
    $('#pontos').textContent = `${s.pontos} pts`;
    $('#vel').hidden = !s.acel || !!U.fichaAtual();
    const m = Math.floor(s.t);
    if (m !== ultMin) { ultMin = m; U.atualizaRelogio(s.t); }
  };

  // ---------------------------------------------------------------- telas
  const montaInicio = () => {
    const pf = $('#op-pele');
    pf.querySelectorAll('.pele').forEach(b => b.remove());
    U.PELES.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pele';
      b.style.background = c;
      b.dataset.v = c;
      b.setAttribute('aria-label', `Tom de pele ${i + 1}`);
      b.setAttribute('aria-pressed', String(cfg.pele === c));
      pf.appendChild(b);
    });
    const marca = (sel, v) => document.querySelectorAll(`${sel} [data-v]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    marca('#op-sexo', cfg.sexo);
    const cp = corpoDe(cfg);
    $('#op-altura').value = cp.altura;
    $('#op-peso').value = cp.peso;
    mostraIMC();
    $('#op-gravida').hidden = cfg.sexo !== 'F';
    marca('#op-gravida', cp.gravida ? '1' : '0');
    marca('#op-dur', cfg.dur);
    marca('#op-ritmo', cfg.ritmo);
    const rec = U.guarda.ler('upa-recorde', null);
    $('#recorde').hidden = !rec;
    if (rec) $('#recorde').textContent = `Seu recorde: ${rec.pts} pontos (${rec.data}).`;
  };
  const escolhe = (sel, chave, conv) => $(sel).addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    cfg[chave] = conv(b.dataset.v);
    U.guarda.gravar('upa-cfg', cfg);
    montaInicio();
    Som.init();
    Som.clique();
  });
  escolhe('#op-sexo', 'sexo', v => v);
  // altura e peso: o IMC e a faixa aparecem na hora; o corpo do personagem segue o IMC
  const mostraIMC = () => {
    const a = +$('#op-altura').value, p = +$('#op-peso').value, imc = U.imc(a, p);
    $('#v-altura').textContent = `${a} cm`;
    $('#v-peso').textContent = `${p} kg`;
    $('#v-imc').innerHTML = `IMC <b>${String(imc).replace('.', ',')}</b> · ${U.faixaIMC(imc)}. Quanto maior o IMC, mais largo o personagem; quanto menor, mais magro.`;
  };
  const gravaCorpo = extra => {
    const sx = cfg.sexo === 'F' ? 'F' : 'M';
    cfg.corpo = Object.assign({}, cfg.corpo);
    cfg.corpo[sx] = Object.assign(corpoDe(cfg), { altura: +$('#op-altura').value, peso: +$('#op-peso').value }, extra);
    U.guarda.gravar('upa-cfg', cfg);
  };
  ['#op-altura', '#op-peso'].forEach(sel => {
    $(sel).addEventListener('input', mostraIMC);
    $(sel).addEventListener('change', () => gravaCorpo());
  });
  $('#op-gravida').addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    gravaCorpo({ gravida: b.dataset.v === '1' });
    montaInicio();
    Som.init();
    Som.clique();
  });
  escolhe('#op-pele', 'pele', v => v);
  escolhe('#op-dur', 'dur', v => +v);
  escolhe('#op-ritmo', 'ritmo', v => (v === 'auto' ? 'auto' : +v));
  const mostraInicio = () => {
    tela = 'inicio';
    U.fechaFicha(true);
    $('#hud').hidden = true;
    $('#inicio').hidden = false;
    $('#fim').hidden = true;
    $('#pausa').hidden = true;
    $('#resultado').hidden = true;
    $('#rcp').hidden = true;
    U.limpaAtores();
    limpaEtiquetas();
    $('#etiquetas').hidden = true;
    if (JOG) { U.descartaHumano(JOG); JOG = null; }
    U.S = U.estadoNovo(cfg);
    U.S.agenda = [];
    U.S.porta = null;
    U.painel('', '');
    camera.clearViewOffset();
    montaInicio();
    setTimeout(() => $('#comecar').focus(), 50);
  };
  const comeca = retomado => {
    tela = 'jogo';
    $('#inicio').hidden = true;
    $('#hud').hidden = false;
    $('#fila').hidden = false;
    const s = U.S;
    s.fichaDe = null;
    JOG = U.humano(U.aparenciaMedico(s.cfg.sexo, s.cfg.pele, corpoDe(s.cfg)));
    camIni = true;
    ultMin = -1;
    $('#turno').textContent = `Plantão noturno · até ${U.hora(s.dur)}`;
    marcaRitmo();
    if (!retomado) {
      banner(`PLANTÃO NOTURNO<small>UPA 24h Vila Esperança · ${U.hora(0)} às ${U.hora(s.dur)}</small>`, 4);
      setTimeout(() => U.dica('inicio', 'Sua mesa fica no Consultório 1 (ponto branco no radar): dali você chama a espera com E. Mas não precisa esperar ninguém sentar: perto de qualquer paciente, E atende ali mesmo e Q encaminha a outro setor.'), 1200);
    }
    cena.focus();
  };
  const largar = () => {
    Som.chamada();
    U.S = U.estadoNovo(cfg);
    comeca(false);
    // conta e ranking (js/conta.js): opcional, não faz nada sem configuração
    try { if (U.aoComecar) U.aoComecar(U.S.cfg); } catch (e) { console.warn(e); }
  };
  $('#comecar').addEventListener('click', () => {
    Som.init();
    // trava de plano (js/conta.js): só existe com a plataforma configurada; com a cobrança desligada
    // no servidor, libera na hora. Sem plataforma, começa exatamente como antes.
    if (!U.podeComecar) return largar();
    const b = $('#comecar');
    b.disabled = true;
    Promise.resolve().then(() => U.podeComecar(cfg)).catch(e => { console.warn(e); return true; })
      .then(pode => { b.disabled = false; if (pode && tela !== 'jogo') largar(); });
  });
  const pausa = () => {
    if (tela !== 'jogo' || modalAberto()) return;
    $('#p-som').textContent = `Som: ${Som.ligado ? 'ligado' : 'desligado'}`;
    $('#p-graf').textContent = `Gráficos: ${U.graf === 'alta' ? 'alta qualidade' : 'leves'}`;
    marcaRitmo();
    $('#pausa').hidden = false;
    setTimeout(() => $('#p-voltar').focus(), 30);
  };
  const despausa = () => { $('#pausa').hidden = true; cena.focus(); };

  // ---------------------------------------------------------------- ritmo de chegada (menu, pausa e teclas + / −)
  const ritmoAtual = () => (U.S && U.S.cfg && U.S.cfg.ritmo != null ? U.S.cfg.ritmo : cfg.ritmo ?? 1);
  const marcaRitmo = () => {
    const r = String(ritmoAtual());
    document.querySelectorAll('#p-ritmo [data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === r)));
    const el = $('#ritmo-hud');
    if (el) {
      el.hidden = r === '1';
      el.textContent = r === 'auto' ? 'Chegada automática' : `Chegada: ${U.nomeRitmo(r).toLowerCase()}`;
    }
  };
  const mudaRitmo = (v, avisar) => {
    cfg.ritmo = v;
    if (U.S && U.S.cfg) U.S.cfg.ritmo = v;
    U.guarda.gravar('upa-cfg', cfg);
    marcaRitmo();
    if (avisar) {
      const x = v === 'auto' ? 'automático: mais pacientes com a espera vazia, menos quando ela enche' : `${U.nomeRitmo(v).toLowerCase()} (×${String(v).replace('.', ',')})`;
      U.aviso(`Chegada de pacientes: ${x}. Teclas + e − ajustam.`);
    }
  };
  const NIVEIS = U.RITMOS.filter(r => r.v !== 'auto').map(r => r.v);
  const passoRitmo = d => {
    if (tela !== 'jogo') return;
    const r = ritmoAtual();
    const i = r === 'auto' ? NIVEIS.indexOf(1) : NIVEIS.indexOf(+r);
    const j = Math.max(0, Math.min(NIVEIS.length - 1, (i < 0 ? NIVEIS.indexOf(1) : i) + d));
    mudaRitmo(NIVEIS[j], true);
  };
  $('#p-ritmo').addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    Som.clique();
    mudaRitmo(b.dataset.v === 'auto' ? 'auto' : +b.dataset.v, false);
  });

  $('#p-voltar').addEventListener('click', despausa);
  $('#p-som').addEventListener('click', () => { Som.init(); Som.alterna(); $('#p-som').textContent = `Som: ${Som.ligado ? 'ligado' : 'desligado'}`; });
  // qualidade escolhida na pausa (ou já trocada sozinha uma vez): não muda mais sozinha
  let grafEscolhido = U.guarda.ler('upa-graf2', null) != null;
  $('#p-graf').addEventListener('click', () => {
    grafEscolhido = true;
    U.graf = U.graf === 'alta' ? 'leve' : 'alta';
    U.guarda.gravar('upa-graf2', U.graf);
    U.ajustaTamanho();
    $('#p-graf').textContent = `Gráficos: ${U.graf === 'alta' ? 'alta qualidade' : 'leves'}`;
  });
  $('#p-reiniciar').addEventListener('click', () => mostraInicio());
  // Tema das janelas: automático (segue o aparelho), claro ou escuro. O painel de desempenho usa o mesmo.
  const aplicaTema = t => {
    if (!['auto', 'light', 'dark'].includes(t)) t = 'auto';
    if (t === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    for (const b of document.querySelectorAll('.tema-esc [data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === t));
    return t;
  };
  aplicaTema(U.guarda.ler('upa-tema', 'auto'));
  for (const sel of ['#op-tema', '#p-tema']) $(sel).addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    U.guarda.gravar('upa-tema', aplicaTema(b.dataset.v));
    Som.init();
    Som.clique();
  });
  $('#fim-novo').addEventListener('click', () => mostraInicio());
  // Painel de desempenho: abre em outra aba; se o navegador bloquear, abre nesta mesma (o plantão já acabou).
  $('#fim-painel').addEventListener('click', e => {
    e.preventDefault();
    const href = $('#fim-painel').getAttribute('href');
    let w = null;
    try { w = window.open(href, '_blank'); } catch (er) { w = null; }
    if (w) { try { w.opener = null; } catch (er) { /* outra origem */ } } else location.href = href;
  });
  $('#fim-copiar').addEventListener('click', async () => {
    const P = window.UPA_PAINEL, reg = U.fimReg;
    if (!P || !reg) return;
    const ok = await P.copiar(P.texto(reg));
    $('#fim-copiado').textContent = ok ? 'Lista de estudos copiada: cole onde quiser.' : 'Não deu para copiar aqui: abra o painel e copie por lá.';
  });

  const fimPlantao = () => {
    const s = U.S;
    s.fim = true;
    s.acel = false;
    U.fechaFicha(true);
    const atend = s.log.filter(l => l.conc !== 'Óbito' && l.conc !== 'Evasão');
    const media = atend.length ? Math.round(atend.reduce((a, l) => a + l.nota, 0) / atend.length) : 0;
    const restam = s.pac.filter(p => !['saindo', 'embarque', 'obito'].includes(p.fase) && !p.fin && p.fase !== 'a_caminho').length;
    const rec = U.guarda.ler('upa-recorde', null);
    const novoRec = !rec || s.pontos > rec.pts;
    if (novoRec) U.guarda.gravar('upa-recorde', { pts: s.pontos, data: new Date().toLocaleDateString('pt-BR') });
    const conc = media >= 85 ? 'Plantão exemplar.' : media >= 65 ? 'Bom plantão.' : media >= 40 ? 'Plantão regular: revise as pérolas clínicas.' : 'Plantão difícil: revise as condutas e tente de novo.';
    const rit = s.cfg && s.cfg.ritmo != null && String(s.cfg.ritmo) !== '1' ? ` Chegada de pacientes: ${U.nomeRitmo(s.cfg.ritmo).toLowerCase()}.` : '';
    $('#fim-sub').textContent = `${U.hora(s.dur)}: hora de passar o plantão. ${conc}${rit}${novoRec && s.pontos > 0 ? ' Novo recorde!' : ''}${restam ? ` ${restam} paciente${restam > 1 ? 's' : ''} em atendimento passa${restam > 1 ? 'm' : ''} para o próximo plantonista.` : ''}`;
    const num = [[s.pontos, 'pontos'], [s.st.atend, 'atendimentos'], [media, 'nota média'], [s.st.obitos, 'óbitos'], [s.st.evasoes, 'evasões'], [s.st.rce, 'RCE']];
    $('#fim-num').innerHTML = num.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('');
    $('#fim-reg').innerHTML = s.log.length
      ? s.log.map(l => `<li><i style="background:${l.cor ? D.CORES[l.cor].hex : '#888'}"></i><span>${esc(l.nome)} · ${esc(l.dx)} · ${esc(l.desf)}</span><b>${l.nota > 0 ? '+' : ''}${l.nota}</b></li>`).join('')
      : '<li><i></i><span>Nenhum atendimento finalizado.</span><b></b></li>';
    $('#fim-rank').hidden = true;
    // painel de desempenho e lista de estudos deste plantão
    const P = window.UPA_PAINEL;
    U.fimReg = null;
    $('#fim-copiado').textContent = '';
    if (P) {
      try {
        const reg = P.registro(s, { media, restam });
        U.fimReg = reg;
        $('#fim-painel').setAttribute('href', P.link(reg, P.salva(reg)));
        const temas = P.estudos(reg);
        const nomes = [...new Set(temas.map(t => t.tipo === 'rcp' ? 'reanimação (ACLS e 5 H/5 T)' : t.titulo))];
        $('#fim-temas').textContent = temas.length
          ? `${temas.length} tema${temas.length > 1 ? 's' : ''} para estudar: ${nomes.slice(0, 3).join('; ')}${nomes.length > 3 ? `; e mais ${nomes.length - 3}` : ''}. O painel mostra cada acerto e erro, e a lista vem com a explicação.`
          : 'Nenhum erro registrado. O painel mostra cada atendimento, e a lista traz as pérolas dos casos para revisão.';
      } catch (e) { console.warn(e); }
    }
    $('.fim-estudo').hidden = !U.fimReg;
    try {
      if (U.aoTerminar) U.aoTerminar({ dur: s.dur, pontos: s.pontos, atend: s.st.atend, media, obitos: s.st.obitos, evasoes: s.st.evasoes, rce: s.st.rce });
    } catch (e) { console.warn(e); }
    if (U.opiniaoNoFim) U.opiniaoNoFim();
    $('#fim').hidden = false;
    Som.chamada();
    setTimeout(() => $('#fim-novo').focus(), 50);
  };

  // ---------------------------------------------------------------- laço
  let ultimo = performance.now(), fichaT = 0, monT = 0, ang = 0;
  // Desempenho: se o aparelho não segurar a qualidade alta, passa sozinho para a leve
  // (uma vez, e só se a pessoa ainda não escolheu na pausa).
  let fpsT = 0, fpsN = 0, fpsRuim = 0;
  const medeDesempenho = dtReal => {
    if (tela !== 'jogo' || U.graf !== 'alta' || dtReal > 0.5 || grafEscolhido) return;
    fpsT += dtReal;
    fpsN++;
    if (fpsT < 3) return;
    fpsRuim = fpsN / fpsT < 26 ? fpsRuim + 1 : 0;
    fpsT = fpsN = 0;
    if (fpsRuim < 2) return;
    grafEscolhido = true;
    U.graf = 'leve';
    U.guarda.gravar('upa-graf2', 'leve');
    U.ajustaTamanho();
    U.aviso('Gráficos leves ligados para o jogo rodar liso. Na pausa (Esc) dá para voltar à alta qualidade.', '', 9);
  };
  const loop = agora => {
    requestAnimationFrame(loop);
    const dtReal = (agora - ultimo) / 1000;
    const dt = Math.min(0.05, dtReal);
    ultimo = agora;
    tReal += dt;
    if (tela === 'carregando') return;
    medeDesempenho(dtReal);
    const s = U.S;
    if (tela === 'inicio') {
      ang += dt * 0.07;
      const sx = Math.sin(ang);
      camera.position.set(24 + sx * 20, 3.6 + Math.cos(ang * 0.6) * 1.0, 40.6);
      camera.lookAt(24 + sx * 9, 2.6, 24);
      const gente = U.atualizaAtores(dt, tReal, 1, { x: 19, z: 30 });
      U.atualizaMundo(dt, tReal, gente);
    } else {
      const r = ritmo();
      const dtMin = r * dt;
      if (r > 0) {
        s.t += dtMin;
        U.passoClinico(dt, dtMin);
      }
      const livre = r > 0 && !U.fichaAtual();
      if (livre) moveJogador(dt);
      else if (JOG) { U.animaHumano(JOG, dt, 0); JOG.root.position.set(s.jog.x, 0, s.jog.z); }
      const dtA = r > 0 ? dt : 0;
      const gente = U.atualizaAtores(dtA, tReal, U.clamp(r / 0.5, 0.4, 4), s.jog);
      U.atualizaMundo(dt, tReal, gente);
      U.rcpTick(dt);
      atualizaCamera(dt);
      atualizaEtiquetas();
      atualizaRelogio();
      atualizaSino();
      atualizaPrompt();
      atualizaCodigo();
      // mouse livre não combina com ficha, modais e RCP (precisam do cursor)
      if (document.pointerLockElement && (U.fichaAtual() || modalAberto() || U.rcpAtivo())) document.exitPointerLock();
      filaT -= dt;
      if (filaT <= 0) { filaT = 0.4; atualizaFila(); }
      radarT -= dt;
      if (radarT <= 0) { radarT = 1 / 30; desenhaRadar(); }
      fichaT -= dt;
      if (fichaT <= 0) { fichaT = 1; U.atualizaFicha(); }
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('#banner').hidden = true; }
      if (!s.fim && s.t >= s.dur && !U.rcpAtivo() && $('#resultado').hidden) fimPlantao();
      if (s.dicas.inicio && !s.dicas.acel && s.st.atend >= 1) U.dica('acel', 'Sem urgências na fila? Aperte T para acelerar o tempo. Ele volta ao normal sozinho quando algo grave acontece.');
    }
    monT -= dt;
    if (monT <= 0) { monT = 1 / 30; U.atualizaMonitores(1 / 30); }
    if (renderer.shadowMap.enabled) U.atualizaSol();
    renderer.render(U.scene, camera);
  };

  addEventListener('resize', () => U.ajustaTamanho());

  // ---------------------------------------------------------------- início
  const boot = async data => {
    await U.fontes;
    U.constroiMundo();
    U.criaEquipe();
    U.criaTransito();
    $('#carregando').hidden = true;
    const salvo = data && data.S;
    if (salvo && salvo.v === 1 && !salvo.fim && salvo.pac) {
      U.S = salvo;
      cfg = Object.assign({}, cfg, salvo.cfg);
      comeca(true);
    } else mostraInicio();
    requestAnimationFrame(t => { ultimo = t; loop(t); });
  };
  window.claude?.hot?.snapshot?.(() => ({ S: U.S }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
  else boot(window.claude?.hot?.data ?? {});
})();
