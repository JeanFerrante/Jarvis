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
  const cfgPadrao = { sexo: 'M', pele: U.PELES[1], dur: 360 };
  let cfg = Object.assign({}, cfgPadrao, U.guarda.ler('upa-cfg', {}));
  const modalAberto = () => !$('#resultado').hidden || !$('#pausa').hidden || !$('#fim').hidden || !$('#inicio').hidden;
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
    if (!$('#pausa').hidden) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); despausa(); }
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
    teclas[e.code] = true;
    if (e.key === 'Shift') teclas.Shift = true;
    if (e.code === 'KeyE' || e.key === 'Enter') { if (!e.repeat) agir(); e.preventDefault(); }
    else if (e.code === 'KeyT') { if (!e.repeat) alternaTempo(); }
    else if (e.key === 'Tab') { e.preventDefault(); $('#fila').hidden = !$('#fila').hidden; }
    else if (e.code === 'KeyM') { Som.alterna(); U.aviso(Som.ligado ? 'Som ligado' : 'Som desligado'); }
    else if (e.key === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pausa(); }
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => { teclas[e.code] = false; if (e.key === 'Shift') teclas.Shift = false; });
  addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });

  // câmera: arrastar e roda
  const cena = $('#cena');
  const arr = new Map();
  cena.addEventListener('pointerdown', e => {
    Som.init();
    arr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cena.setPointerCapture(e.pointerId);
  });
  cena.addEventListener('pointermove', e => {
    const a = arr.get(e.pointerId);
    if (!a || tela !== 'jogo' || U.fichaAtual()) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    a.x = e.clientX;
    a.y = e.clientY;
    cam().yaw -= dx * 0.0065;
    cam().pitch = U.clamp(cam().pitch + dy * 0.004, 0.02, 1.2);
    ultArraste = tReal;
  });
  const solta = e => arr.delete(e.pointerId);
  cena.addEventListener('pointerup', solta);
  cena.addEventListener('pointercancel', solta);
  cena.addEventListener('wheel', e => {
    if (tela !== 'jogo') return;
    e.preventDefault();
    cam().dist = U.clamp(cam().dist * (1 + e.deltaY * 0.0012), 1.8, 9);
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
    let ix = (teclas.KeyD || teclas.ArrowRight ? 1 : 0) - (teclas.KeyA || teclas.ArrowLeft ? 1 : 0) + joy.x;
    let iy = (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0) + joy.y;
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
      if (tReal - ultArraste > 1.2 && iy > -0.3) cam().yaw += U.angDif(cam().yaw, j.ry + PI) * Math.min(1, dt * 1.1);
    }
    JOG.root.position.set(j.x, 0, j.z);
    JOG.root.rotation.y = j.ry;
    U.animaHumano(JOG, dt, vel);
  };
  let passoAc = 0;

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
    if (!p.cor) return { txt: `${U.primeiro(p)} ainda vai passar pela classificação de risco`, ok: false };
    if (U.naEspera(p)) {
      if (U.ocupado('cons')) return { txt: 'Consultório ocupado: libere-o antes de chamar', cor, ok: false };
      return { txt: `Chamar ${U.primeiro(p)} para o Consultório 1`, cor, ok: true, fn: () => U.chamar(p) };
    }
    if (U.atendivel(p)) return { txt: `${p.fin ? 'Rever ficha de' : 'Atender'} ${p.nome}`, cor, ok: true, fn: () => U.abreFicha(p) };
    return { txt: `${U.primeiro(p)}: ${U.status(p).toLowerCase()}`, cor, ok: false };
  };
  let acaoAgora = null;
  const agir = () => {
    if (tela !== 'jogo' || modalAberto() || U.fichaAtual() || U.rcpAtivo()) return;
    Som.init();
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
  const _alvo = new THREE.Vector3(), _des = new THREE.Vector3(), _tmp = new THREE.Vector3();
  let camIni = true, offAtivo = false;
  const marcha = (alvo, des) => {
    _tmp.subVectors(des, alvo);
    const L = _tmp.length();
    _tmp.normalize();
    let ok = 0;
    for (let d = 0.1; d <= L; d += 0.08) {
      const x = alvo.x + _tmp.x * d, y = alvo.y + _tmp.y * d, z = alvo.z + _tmp.z * d;
      if (U.bloqueiaCamera(x, y, z) || U.bloqueiaCamera(x + 0.12, y, z) || U.bloqueiaCamera(x - 0.12, y, z) || U.bloqueiaCamera(x, y, z + 0.12) || U.bloqueiaCamera(x, y, z - 0.12)) break;
      ok = d;
    }
    return Math.max(0.35, ok - 0.05);
  };
  const atualizaCamera = dt => {
    const s = U.S, j = s.jog, c = s.cam;
    const fp = U.fichaAtual();
    const largo = innerWidth > 760;
    let yaw = c.yaw, pitch = c.pitch, dist = c.dist;
    if (fp && largo) {
      _alvo.set(fp.x, fp.postura === 'deit' ? (U.ASSENTOS[fp.seat] ? U.ASSENTOS[fp.seat].h + 0.35 : 1) : fp.postura === 'sent' ? 1.05 : 1.45, fp.z);
      yaw = fp.ry + (fp.postura === 'deit' ? 0.9 : 0.5);
      pitch = fp.postura === 'deit' ? 0.62 : 0.22;
      dist = fp.postura === 'deit' ? 2.6 : 2.2;
    } else _alvo.set(j.x, 1.5, j.z);
    _des.set(_alvo.x + Math.sin(yaw) * Math.cos(pitch) * dist, _alvo.y + Math.sin(pitch) * dist, _alvo.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    const L = marcha(_alvo, _des);
    _des.sub(_alvo).normalize().multiplyScalar(L).add(_alvo);
    if (camIni) { camera.position.copy(_des); camIni = false; }
    const atual = camera.position.distanceTo(_alvo);
    if (L < atual - 0.05) camera.position.copy(_des);
    else camera.position.lerp(_des, 1 - Math.exp(-dt * 10));
    camera.lookAt(_alvo);
    const quer = !!(fp && largo);
    if (quer) {
      const fw = Math.min(600, innerWidth * 0.5);
      camera.setViewOffset(innerWidth, innerHeight, fw / 2, 0, innerWidth, innerHeight);
      offAtivo = true;
    } else if (offAtivo) { camera.clearViewOffset(); offAtivo = false; }
  };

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
    if (tela !== 'jogo' || modalAberto() || U.fichaAtual() || U.rcpAtivo()) { pr.hidden = true; acaoAgora = null; return; }
    acaoAgora = acaoDe(alvoAtual());
    if (!acaoAgora) { pr.hidden = true; return; }
    pr.hidden = false;
    pr.classList.toggle('inativo', !acaoAgora.ok);
    const k = document.body.classList.contains('toque') ? 'Agir' : 'E';
    const html = `<kbd>${k}</kbd>${acaoAgora.cor ? `<span class="cor" style="background:${acaoAgora.cor}"></span>` : ''}<span>${esc(acaoAgora.txt)}</span>`;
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
    marca('#op-dur', cfg.dur);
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
  escolhe('#op-pele', 'pele', v => v);
  escolhe('#op-dur', 'dur', v => +v);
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
    if (JOG) { U.scene.remove(JOG.root); JOG = null; }
    U.S = U.estadoNovo(cfg);
    U.S.agenda = [];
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
    JOG = U.humano(U.aparenciaMedico(s.cfg.sexo, s.cfg.pele));
    camIni = true;
    ultMin = -1;
    $('#turno').textContent = `Plantão noturno · até ${U.hora(s.dur)}`;
    if (!retomado) {
      banner(`PLANTÃO NOTURNO<small>UPA 24h Vila Esperança · ${U.hora(0)} às ${U.hora(s.dur)}</small>`, 4);
      setTimeout(() => U.dica('inicio', 'Sua mesa fica no Consultório 1 (ponto branco no radar). Pacientes da espera são chamados de lá com E. Os graves vão direto para leito.'), 1200);
    }
    cena.focus();
  };
  $('#comecar').addEventListener('click', () => {
    Som.init();
    Som.chamada();
    U.S = U.estadoNovo(cfg);
    comeca(false);
  });
  const pausa = () => {
    if (tela !== 'jogo' || modalAberto()) return;
    $('#p-som').textContent = `Som: ${Som.ligado ? 'ligado' : 'desligado'}`;
    $('#p-graf').textContent = `Gráficos: ${U.graf === 'retro' ? 'retrô' : 'nítidos'}`;
    $('#pausa').hidden = false;
    setTimeout(() => $('#p-voltar').focus(), 30);
  };
  const despausa = () => { $('#pausa').hidden = true; cena.focus(); };
  $('#p-voltar').addEventListener('click', despausa);
  $('#p-som').addEventListener('click', () => { Som.init(); Som.alterna(); $('#p-som').textContent = `Som: ${Som.ligado ? 'ligado' : 'desligado'}`; });
  $('#p-graf').addEventListener('click', () => {
    U.graf = U.graf === 'retro' ? 'nitido' : 'retro';
    U.guarda.gravar('upa-graf', U.graf);
    U.ajustaTamanho();
    $('#p-graf').textContent = `Gráficos: ${U.graf === 'retro' ? 'retrô' : 'nítidos'}`;
  });
  $('#p-reiniciar').addEventListener('click', () => mostraInicio());
  $('#fim-novo').addEventListener('click', () => mostraInicio());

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
    $('#fim-sub').textContent = `${U.hora(s.dur)}: hora de passar o plantão. ${conc}${novoRec && s.pontos > 0 ? ' Novo recorde!' : ''}${restam ? ` ${restam} paciente${restam > 1 ? 's' : ''} em atendimento passa${restam > 1 ? 'm' : ''} para o próximo plantonista.` : ''}`;
    const num = [[s.pontos, 'pontos'], [s.st.atend, 'atendimentos'], [media, 'nota média'], [s.st.obitos, 'óbitos'], [s.st.evasoes, 'evasões'], [s.st.rce, 'RCE']];
    $('#fim-num').innerHTML = num.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('');
    $('#fim-reg').innerHTML = s.log.length
      ? s.log.map(l => `<li><i style="background:${l.cor ? D.CORES[l.cor].hex : '#888'}"></i><span>${esc(l.nome)} · ${esc(l.dx)} · ${esc(l.desf)}</span><b>${l.nota > 0 ? '+' : ''}${l.nota}</b></li>`).join('')
      : '<li><i></i><span>Nenhum atendimento finalizado.</span><b></b></li>';
    $('#fim').hidden = false;
    Som.chamada();
    setTimeout(() => $('#fim-novo').focus(), 50);
  };

  // ---------------------------------------------------------------- laço
  let ultimo = performance.now(), fichaT = 0, monT = 0, ang = 0;
  const loop = agora => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    tReal += dt;
    if (tela === 'carregando') return;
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
      atualizaRelogio();
      atualizaPrompt();
      atualizaCodigo();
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
