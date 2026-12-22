/* Plantão na UPA — lógica clínica: chegada e fluxo dos pacientes, classificação,
   piora, parada, prontuário (ficha), conduta e pontuação. Estado em U.S (JSON puro). */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const D = U.D, $ = U.$, esc = U.esc, Som = U.Som;
  const CORES = D.CORES;
  const RT = (U.RT = U.RT || {});

  // ---------------------------------------------------------------- estado novo e agenda
  // Casos já vistos em plantões anteriores (guardados no navegador) vão para o fim do baralho.
  const vistos = () => new Set(U.guarda.ler('upa-vistos', []));
  const marcaVisto = id => {
    let v = U.guarda.ler('upa-vistos', []);
    if (v.includes(id)) return;
    v.push(id);
    const via = U.CASO[id].via;
    const total = D.CASOS.filter(c => c.via === via).length;
    if (v.filter(x => U.CASO[x] && U.CASO[x].via === via).length >= total) v = v.filter(x => U.CASO[x] && U.CASO[x].via !== via).concat(id);
    U.guarda.gravar('upa-vistos', v);
  };
  const baralho = ids => {
    const vs = vistos();
    return U.embaralha(ids.filter(id => !vs.has(id))).concat(U.embaralha(ids.filter(id => vs.has(id))));
  };
  // Pela porta, os pacientes chegam um a um (U.passoPorta), no ritmo escolhido; a agenda guarda só o SAMU.
  U.geraAgenda = dur => {
    const samu = baralho(D.CASOS.filter(c => c.via === 'samu').map(c => c.id));
    if (U.CASO[samu[0]].chegaEmPCR) samu.push(samu.shift());
    const ag = [];
    const nS = dur >= 720 ? 3 : 2;
    for (let i = 0; i < nS; i++) ag.push({ t: Math.round(48 + (i * (dur - 110)) / nS + U.rint(0, 22)), caso: samu[i % samu.length] });
    ag.sort((a, b) => a.t - b.t);
    return ag;
  };

  // ---------------------------------------------------------------- ritmo de chegada pela porta
  // cfg.ritmo: multiplicador (1 = normal) ou 'auto', que acelera com a espera vazia e freia quando ela enche.
  U.RITMOS = [
    { v: 0.5, n: 'Bem devagar' }, { v: 0.75, n: 'Devagar' }, { v: 1, n: 'Normal' },
    { v: 1.5, n: 'Rápido' }, { v: 2, n: 'Muito rápido' }, { v: 'auto', n: 'Automático' }
  ];
  U.nomeRitmo = r => (U.RITMOS.find(x => String(x.v) === String(r)) || U.RITMOS[2]).n;
  const SAIU = new Set(['saindo', 'embarque', 'obito']);
  // pacientes da porta que ainda não foram vistos pelo médico (recepção, triagem e sala de espera)
  U.semAtender = s => s.pac.filter(p => p.via === 'porta' && !p.fin && !SAIU.has(p.fase) && p.atendidoEm == null).length;
  const AUTO = [1.8, 1.35, 1, 0.7, 0.45];
  U.fatorRitmo = s => {
    const r = s.cfg && s.cfg.ritmo;
    if (r === 'auto') return AUTO[Math.min(U.semAtender(s), AUTO.length - 1)];
    return +r > 0 ? +r : 1;
  };
  const tiraPorta = (s, filtro) => {
    if (!s.deck || !s.deck.length) s.deck = baralho(D.CASOS.filter(c => c.via === 'porta').map(c => c.id));
    let i = filtro ? s.deck.findIndex(id => filtro(U.CASO[id])) : 0;
    if (i < 0) i = 0;
    return s.deck.splice(i, 1)[0];
  };
  // Intervalo-base entre chegadas (min, no ritmo normal): o 1º logo no início, o 2º em 16–24 min, depois 30–52.
  // O ritmo divide o intervalo na hora de decidir; mudar o ritmo no meio do plantão vale já para a próxima chegada.
  U.passoPorta = () => {
    const s = S(), pt = s.porta;
    if (!pt || s.t > s.dur - 35 || s.t < pt.de + pt.int / U.fatorRitmo(s)) return;
    const leve = c => c.facil || c.cor === 'verde' || c.cor === 'azul';
    chegaPorta(tiraPorta(s, pt.n === 0 ? c => c.facil : pt.n < 3 ? leve : null));
    pt.n++;
    pt.de = s.t;
    pt.int = pt.n === 1 ? U.rint(16, 24) : U.rint(30, 52);
  };

  U.estadoNovo = cfg => ({
    v: 1, cfg, t: 0, dur: cfg.dur, pontos: 0, pac: [], prox: 1, agenda: U.geraAgenda(cfg.dur),
    porta: { de: 0, int: 1.5, n: 0 }, deck: [],
    log: [], rcps: [], st: { atend: 0, obitos: 0, evasoes: 0, rce: 0, transf: 0 }, dicas: {}, sel: null,
    jog: { x: U.INICIO.x, z: U.INICIO.z, ry: U.INICIO.ry }, cam: { yaw: 0, pitch: 0.3, dist: 4.4 },
    amb: [], ambProx: 1, acel: false, fim: false
  });

  const S = () => U.S;
  const caso = p => U.CASO[p.caso];
  const aviso = (t, tipo, dur) => U.aviso && U.aviso(t, tipo, dur);
  U.dica = (k, txt) => {
    if (S().dicas[k]) return;
    S().dicas[k] = true;
    aviso(txt, 'dica', 11);
  };

  const novoPac = casoId => {
    const c = U.CASO[casoId], s = S();
    const idade = U.rint(c.idade[0], c.idade[1]);
    let nome;
    do {
      const s1 = U.pick(D.NOMES.S);
      let s2 = '';
      if (Math.random() < 0.4) do s2 = U.pick(D.NOMES.S); while (s2 === s1);
      nome = `${U.pick(D.NOMES[c.sexo])} ${s1}${s2 ? ' ' + s2 : ''}`;
    } while (s.pac.some(q => q.nome.split(' ')[0] === nome.split(' ')[0] || q.nome === nome));
    const p = {
      id: s.prox++, caso: casoId, nome, idade, sexo: c.sexo, cor: null, via: c.via, ap: U.aparencia(c.sexo, idade),
      x: 0, z: 0, ry: 0, fase: '', postura: 'pe', transp: false, seat: null, alvo: null, depois: null, tm: s.t,
      stab: 100, chegada: null, atendidoEm: null, ex: {}, exAv: {}, exVisto: {}, rx: {}, aplic: {}, ef: [],
      dxOrd: U.embaralha([c.dx, ...c.ddx]), dx: null, dest: null, fin: false, hgt: U.rint(86, 112),
      melhorou: false, posPCR: false, pcr: null, reclamou: false, piora: false, altaT: null, vagaT: null,
      ambPedida: false, criado: s.t, antesErro: [], convulsiona: !!c.convulsiona, rcpPts: null, resp: {}, dano: 0
    };
    s.pac.push(p);
    marcaVisto(casoId);
    return p;
  };

  // ---------------------------------------------------------------- assentos e movimento
  const ocupado = id => S().pac.some(q => q.seat === id && q.fase !== 'saindo' && q.fase !== 'embarque');
  U.ocupado = ocupado;
  const livres = area => Object.values(U.ASSENTOS).filter(a => a.area === area && !ocupado(a.id));
  const cadeiraEspera = () => {
    const l = livres('espera');
    return l.length ? U.pick(l).id : null;
  };
  const pontoEspera = () => ({ x: U.rnd(17.5, 26.5), z: U.rnd(20.5, 23.5) });
  const saida = () => ({ x: U.rnd(3, 40), z: 41.2 });

  // Áreas de atendimento: quem é chamado ao consultório, mandado à medicação ou à
  // sala de procedimentos, ou vai para um leito (sala vermelha, corredor, observação)
  // vai correndo, para não segurar o atendimento.
  const LEITOS = new Set(['sv', 'corr', 'obs']);
  const comPressa = (a, depois) => depois === 'consulta' || depois === 'medicacao' ||
    ((depois === 'aguarda' || depois === 'internado' || depois === 'vaga') && !!a && LEITOS.has(a.area));
  U.vaiPara = (p, seatId, depois, alvo) => {
    const a = seatId ? U.ASSENTOS[seatId] : null;
    p.segura = false;
    p.pressa = comPressa(a, depois);
    p.seat = seatId || null;
    p.alvo = a ? { x: a.ax, z: a.az } : alvo || pontoEspera();
    p.depois = depois;
    p.fase = 'movendo';
    p.postura = p.transp ? 'maca' : 'pe';
    if (RT[p.id]) RT[p.id].cam = null;
  };
  // Chamado pelos atores quando o paciente chega ao destino.
  U.chegou = p => {
    const a = p.seat && U.ASSENTOS[p.seat];
    if (a) {
      p.x = a.x;
      p.z = a.z;
      p.ry = a.ry;
      p.postura = a.tipo === 'pe' ? 'pe' : a.tipo === 'leito' || a.tipo === 'maca' ? 'deit' : 'sent';
    } else p.postura = p.transp ? 'maca' : 'pe';
    if (a && p.transp) p.transp = false;
    p.fase = p.depois;
    p.depois = null;
    p.tm = S().t;
    // O relógio da espera (meta da cor) só começa quando o paciente chega ao local
    // de atendimento: cadeira da espera, leito da sala vermelha, corredor ou observação.
    if (p.fase === 'aguarda' && p.cor && p.chegada == null) p.chegada = S().t;
    aoChegar(p);
  };
  const aoChegar = p => {
    const c = caso(p);
    if (p.fase === 'aguarda' && p.via === 'samu' && c.chegaEmPCR && !p.pcr && !p.posPCR) iniciaPCR(p, 90, true);
    if (p.fase === 'consulta') U.dica('consultorio', `${U.primeiro(p)} chegou ao consultório. Vá até a cadeira do paciente e aperte E para abrir a ficha.`);
  };

  // ---------------------------------------------------------------- chegada
  const chegaPorta = casoId => {
    const p = novoPac(casoId);
    p.x = U.rnd(4, 36);
    p.z = 40.7;
    p.ry = Math.PI;
    if (!ocupado('balcao')) U.vaiPara(p, 'balcao', 'balcao');
    else {
      const ch = cadeiraEspera();
      U.vaiPara(p, ch, 'esp_balcao');
    }
    U.dica('porta', 'Paciente novo entrando. Não precisa esperar a ficha e a triagem: chegue perto e aperte E para atender ali mesmo (você classifica na hora), ou Q para mandar direto ao consultório, à sala vermelha, à observação ou à medicação.');
  };
  const chegaSamu = casoId => {
    const p = novoPac(casoId), c = caso(p);
    p.fase = 'a_caminho';
    p.cor = 'vermelho';
    const s = S();
    s.amb.push({ id: s.ambProx++, tipo: 'chegada', pid: p.id, estado: 'vindo', prog: 0, sirene: true });
    s.acel = false;
    Som.alerta();
    Som.sino();
    const eta = U.etaSamu ? U.etaSamu().find(e => e.pid === p.id) : null;
    aviso(`SAMU a caminho: ${c.resumo}. Chegada em cerca de ${eta ? eta.min : 8} min pela entrada de ambulâncias.`, 'alerta', 9);
    U.dica('samu', 'Emergências do SAMU entram pela porta lateral da Sala Vermelha. Receba a maca na porta: dá para atender ainda na maca (E) e escolher o leito (Q).');
  };
  // A ambulância chegou ao pátio: desembarca o paciente.
  U.ambNoPatio = job => {
    const p = S().pac.find(q => q.id === job.pid);
    if (!p) { job.pronto = true; return; }
    if (job.tipo === 'chegada') {
      p.x = 43.1;
      p.z = 15.4;
      p.ry = Math.PI;
      p.transp = true;
      // O relógio clínico começa no desembarque: dá para examinar, pedir exames e medicar ainda na maca.
      p.chegada = S().t;
      p.atendidoEm = null;
      p.stab = 70;
      const s = leitoPara(p);
      U.vaiPara(p, s ? s.id : null, 'aguarda', s ? null : { x: 40, z: 9 });
      aviso(`${p.nome} chegou com o SAMU${s ? `. Vai para ${s.nome}` : ', mas não há leito livre: fica na maca até vagar um'}. Dá para atender já na maca.`, 'alerta');
    } else if (job.tipo === 'transf') {
      p.transp = true;
      U.vaiPara(p, null, 'embarque', { x: 43.1, z: 15.6 });
    }
  };

  // ---------------------------------------------------------------- filas internas
  const filaPara = (fase, seat, depois) => {
    if (ocupado(seat)) return;
    const q = S().pac.filter(p => p.fase === fase && !p.segura).sort((a, b) => a.criado - b.criado)[0];
    if (q) U.vaiPara(q, seat, depois);
  };
  const stabInicial = cor => (cor === 'vermelho' ? 72 : cor === 'laranja' ? 80 : 90);
  // Leito livre conforme a gravidade: vermelho (e quem vem do SAMU) na sala vermelha; laranja na observação.
  const leitoPara = p => {
    const ordemA = p.cor === 'laranja' ? ['obs', 'corr', 'sv'] : ['sv', 'corr', 'obs'];
    for (const k of ordemA) { const l = livres(k)[0]; if (l) return l; }
    return null;
  };
  const classifica = p => {
    const c = caso(p), s = S();
    p.cor = c.cor;
    p.chegada = null;
    p.stab = stabInicial(p.cor);
    let seat = null;
    if (p.cor === 'vermelho' || p.cor === 'laranja') seat = leitoPara(p);
    if (!seat) { const ch = cadeiraEspera(); seat = ch && U.ASSENTOS[ch]; }
    U.vaiPara(p, seat ? seat.id : null, 'aguarda');
    const cor = CORES[p.cor];
    const grave = p.cor === 'vermelho' || p.cor === 'laranja';
    aviso(`Triagem: ${p.nome}, ${p.idade} anos, classificação ${cor.n.toLowerCase()} (${cor.s.toLowerCase()})${grave ? ` → ${seat ? seat.nome : 'sala de espera'}` : ''}.`, grave ? 'alerta' : '');
    if (grave) { Som.alerta(); s.acel = false; } else Som.aviso();
    U.dica('classif', p.cor === 'vermelho' || p.cor === 'laranja'
      ? 'Pacientes graves vão direto para leito: atenda-os onde estão. A cor da pulseira diz o tempo máximo de espera.'
      : 'Pacientes da sala de espera precisam ser chamados: vá à sua mesa no Consultório 1 e aperte E, ou chegue perto do paciente (E chama ou atende ali, Q encaminha).');
  };
  // Classificação feita pelo próprio médico, quando ele assume o paciente antes da triagem.
  const assume = p => {
    const s = S();
    if (!p.cor) {
      p.cor = caso(p).cor;
      p.stab = stabInicial(p.cor);
      const cor = CORES[p.cor], grave = p.cor === 'vermelho' || p.cor === 'laranja';
      aviso(`Você classificou ${p.nome}: ${cor.n.toLowerCase()} (${cor.s.toLowerCase()}).`, grave ? 'alerta' : '');
      if (grave) s.acel = false;
    }
    if (p.chegada == null) p.chegada = s.t;
  };

  // ---------------------------------------------------------------- chamar e atender
  const ordem = p => (p.cor ? CORES[p.cor].ordem : 9);
  // Na sala de espera, ainda sem médico (quem está na maca do SAMU nunca conta como espera).
  const naEspera = p => p.fase === 'aguarda' && !p.transp && p.atendidoEm == null && (!p.seat || U.ASSENTOS[p.seat].area === 'espera');
  U.naEspera = naEspera;
  const areaDe = p => { const a = p.seat && U.ASSENTOS[p.seat]; return a ? a.area : null; };
  const PRE = new Set(['balcao', 'esp_balcao', 'triagem', 'esp_triagem']);
  // Ainda fora de um local de atendimento e sem médico: entrando, na recepção, na triagem,
  // na sala de espera ou a caminho dela. O médico pode atendê-lo ali mesmo ou encaminhá-lo.
  const foraDoAtendimento = p => {
    if (p.atendidoEm != null || p.transp || p.fin) return false;
    if (PRE.has(p.fase)) return true;
    if (p.fase === 'movendo') return PRE.has(p.depois) || (p.depois === 'aguarda' && (!p.seat || areaDe(p) === 'espera'));
    return naEspera(p);
  };
  U.podeAtenderAqui = foraDoAtendimento;
  U.prioridade = (a, b) => ordem(a) - ordem(b) || (a.chegada ?? 1e9) - (b.chegada ?? 1e9);
  U.proximoDaFila = () => {
    const s = S(), sel = s.pac.find(p => p.id === s.sel && naEspera(p));
    return sel || s.pac.filter(naEspera).sort(U.prioridade)[0];
  };
  U.chamar = p => {
    if (ocupado('cons')) {
      aviso('O consultório está ocupado. Finalize o paciente que está lá ou feche a ficha para mandá-lo à Medicação.', 'alerta');
      return false;
    }
    U.vaiPara(p, 'cons', 'consulta');
    if (p.atendidoEm == null) p.atendidoEm = S().t;
    Som.chamada();
    U.painel(p.nome, 'Consultório 1');
    aviso(`Chamando ${p.nome} ao Consultório 1.`, 'bom');
    return true;
  };
  // Atendível: já num local de atendimento, ou a caminho de um (inclusive na maca do SAMU,
  // antes de chegar ao leito, e quem foi chamado e ainda está andando até o consultório).
  const DEST_ATEND = new Set(['consulta', 'medicacao', 'aguarda', 'internado', 'vaga']);
  U.atendivel = p => ['consulta', 'medicacao', 'internado', 'vaga'].includes(p.fase) || (p.fase === 'aguarda' && !naEspera(p)) ||
    (p.fase === 'movendo' && DEST_ATEND.has(p.depois) && (p.transp || p.atendidoEm != null || LEITOS.has(areaDe(p))));
  // Atender ali mesmo: na recepção, na triagem, na espera ou no caminho. O médico classifica na
  // hora, o paciente para onde está e a ficha abre. Ao fechar a ficha, ele segue para o lugar certo.
  U.atendeAqui = p => {
    const s = S();
    assume(p);
    if (p.fase === 'movendo') {
      p.seat = null;
      p.alvo = null;
      p.depois = null;
      p.postura = 'pe';
      if (RT[p.id]) RT[p.id].cam = null;
    }
    p.fase = 'aguarda';
    p.tm = s.t;
    p.aqui = true;
    if (p.postura === 'pe' && s.jog) p.ry = Math.atan2(s.jog.x - p.x, s.jog.z - p.z);
    U.abreFicha(p);
  };
  // Depois de atendido fora de um local de atendimento: grave vai para leito; com exame ou
  // medicação pendente, para a Medicação; senão aguarda a reavaliação na sala de espera.
  const segueDepois = p => {
    p.aqui = false;
    const a = p.seat && U.ASSENTOS[p.seat];
    const pend = Object.keys(p.ex).length || Object.keys(p.rx).length;
    let l = null, depois = 'aguarda';
    if (p.cor === 'vermelho' || p.cor === 'laranja') l = leitoPara(p);
    if (!l && pend) { l = livres('med')[0] || null; if (l) depois = 'medicacao'; }
    if (!l) {
      if (a && a.area === 'espera') return;
      const ch = cadeiraEspera();
      l = ch ? U.ASSENTOS[ch] : null;
    }
    U.vaiPara(p, l ? l.id : null, depois);
    aviso(`${U.primeiro(p)} foi ${l ? `para ${l.area === 'espera' ? 'a sala de espera' : l.nome}` : 'aguardar na sala de espera'}${pend ? '. Volte quando os resultados saírem' : ''}.`, '');
  };
  // Encaminhar (tecla Q): leva o paciente a outro setor sem passar pela fila da recepção.
  const SETORES = [['cons', 'Consultório 1'], ['sv', 'Sala vermelha'], ['corr', 'Maca do corredor'], ['obs', 'Observação'], ['med', 'Medicação']];
  const FASES_ENC = new Set(['aguarda', 'consulta', 'medicacao', 'movendo', ...PRE]);
  U.opcoesEncaminhar = p => {
    if (!p || p.fin || !FASES_ENC.has(p.fase)) return [];
    if ((p.fase === 'movendo' && !(PRE.has(p.depois) || DEST_ATEND.has(p.depois))) || ['internado', 'vaga'].includes(p.depois)) return [];
    const c = caso(p);
    if (p.transp && c.chegaEmPCR && !p.posPCR) return [];
    const deitado = p.transp || (p.postura === 'deit' && p.fase !== 'movendo');
    const atual = areaDe(p), ops = [];
    if (!deitado && foraDoAtendimento(p)) ops.push({ k: 'aqui', txt: 'Atender aqui', ok: true });
    for (const [k, n] of SETORES) {
      if (deitado && !LEITOS.has(k)) continue;
      if (k === atual) continue;
      const livre = k === 'cons' ? (ocupado('cons') ? 0 : 1) : livres(k).length;
      ops.push({ k, txt: !livre ? `${n} (ocupado)` : k === 'cons' ? n : `${n} (${livre} ${livre > 1 ? 'livres' : 'livre'})`, ok: livre > 0 });
    }
    return ops;
  };
  U.encaminha = (p, k) => {
    const o = U.opcoesEncaminhar(p).find(x => x.k === k);
    if (!o || !o.ok) { Som.falha(); return false; }
    if (k === 'aqui') { U.atendeAqui(p); return true; }
    assume(p);
    p.aqui = false;
    if (k === 'cons') return U.chamar(p);
    const s = S(), j = s.jog;
    const l = livres(k).sort((a, b) => (j ? Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z) : 0))[0];
    if (p.postura === 'deit' && p.fase !== 'movendo') p.transp = true; // de leito para leito, vai de maca
    U.vaiPara(p, l.id, k === 'med' ? 'medicacao' : 'aguarda');
    Som.chamada();
    aviso(`${p.nome} → ${l.nome}.`, 'bom');
    return true;
  };

  // ---------------------------------------------------------------- parada e óbito
  const iniciaPCR = (p, seg, chegou) => {
    const c = caso(p), s = S();
    const a = p.seat && U.ASSENTOS[p.seat];
    if (!a || a.area !== 'sv') {
      const l = livres('sv')[0];
      if (l) { p.seat = l.id; p.x = l.x; p.z = l.z; p.ry = l.ry; }
      else if (!a || (a.tipo !== 'leito' && a.tipo !== 'maca')) {
        const o = livres('corr')[0] || livres('obs')[0];
        if (o) { p.seat = o.id; p.x = o.x; p.z = o.z; p.ry = o.ry; }
      }
    }
    p.postura = 'deit';
    p.transp = false;
    p.fase = 'pcr';
    p.convulsiona = false;
    p.pcr = { rest: seg, ritmo: c.ritmo || 'aesp', chegou: !!chegou };
    p.aqui = false;
    if (U.fichaAtual && U.fichaAtual() === p) U.fechaFicha(true);
    s.acel = false;
    Som.alerta();
    aviso(`CÓDIGO AZUL: ${p.nome} em parada cardiorrespiratória (${U.local(p)}). Vá até o leito e inicie a RCP!`, 'alerta', 9);
    U.dica('rcp', 'Na parada: aperte E ao lado do leito. Comprima no ritmo (Espaço), analise o ritmo a cada ciclo e decida choque e drogas.');
  };
  U.iniciaPCR = iniciaPCR;
  // Registro de cada desfecho. caso e itens alimentam o painel de desempenho e a lista de estudos.
  const registra = (p, nota, conc, desf, itens) => {
    S().log.push({ nome: p.nome, idade: p.idade, cor: p.cor, dx: caso(p).dx, nota, conc, desf, t: S().t, caso: p.caso, marcou: p.dx || null, rcp: p.rcpPts ?? null, itens: itens || [{ t: desf, pts: nota, cls: 'erro', k: 'desfecho' }] });
  };
  // Óbito: o atendimento fecha com nota 0 (a escala de cada caso vai de 0 a 100).
  const obito = (p, motivo) => {
    const s = S();
    p.fase = 'obito';
    p.postura = 'obito';
    p.tObito = s.t;
    s.st.obitos++;
    registra(p, 0, 'Óbito', motivo);
    aviso(`Óbito: ${p.nome}. ${motivo}.`, 'alerta', 8);
    Som.falha();
    if (U.fichaAtual() === p) U.fechaFicha(true);
  };
  // Resultado do minijogo de RCP.
  U.fimRCP = (p, rce, pts) => {
    const s = S();
    p.rcpPts = pts;
    s.pontos += pts;
    if (rce) {
      s.st.rce++;
      p.posPCR = true;
      p.melhorou = false;
      p.stab = 50;
      p.piora = false;
      p.fase = 'aguarda';
      if (p.fin) {
        // Já tinha conduta definida: a regulação passa a buscar vaga de UTI.
        p.dest = 'transf';
        p.fase = 'vaga';
        p.altaT = null;
        if (p.vagaT == null || p.vagaT > s.t + 45) p.vagaT = s.t + U.rint(20, 45);
      }
      if (p.atendidoEm == null) p.atendidoEm = s.t;
      p.pcr = null;
    } else {
      obito(p, 'Parada sem retorno da circulação após a reanimação');
    }
  };

  // ---------------------------------------------------------------- passo do relógio clínico
  const fracReq = p => {
    const c = caso(p);
    if (!c.req.length) return 1;
    let ok = 0;
    for (const g of c.req) if ((Array.isArray(g) ? g : [g]).some(id => p.aplic[id] != null)) ok++;
    return ok / c.req.length;
  };
  U.fracReq = fracReq;

  // ---------------------------------------------------------------- aplicação e resposta clínica
  // Itens que não mudam a fisiologia por si (contam para o tratamento, mas não movem os sinais).
  const NEUTRO = new Set(['mov', 'jejum']);
  const fracTer = p => {
    const gs = caso(p).req.filter(g => ![].concat(g).every(id => NEUTRO.has(id)));
    if (!gs.length) return 0;
    const ap = p.aplic || {};
    let ok = 0;
    for (const g of gs) if ([].concat(g).some(id => ap[id] != null)) ok++;
    return ok / gs.length;
  };
  const bomFeitos = p => (caso(p).bom || []).filter(id => p.aplic && p.aplic[id] != null && !NEUTRO.has(id)).length;
  // Sala vermelha: a equipe está no leito e faz na hora. Em outros lugares, a enfermagem leva alguns minutos.
  const naSalaVermelha = p => {
    const a = p.seat && U.ASSENTOS[p.seat];
    return (!!a && a.area === 'sv' && p.fase !== 'movendo') || (p.transp && p.via === 'samu');
  };
  U.naSalaVermelha = naSalaVermelha;
  const atrasoEnf = (p, m) => (naSalaVermelha(p) ? 0 : m.t ?? 2);
  const checaMelhora = p => {
    const c = caso(p);
    if (p.melhorou || !Object.keys(p.aplic).length || fracReq(p) < 1) return false;
    p.melhorou = true;
    p.stab = Math.min(100, p.stab + 20);
    if (c.pos || p.cor === 'vermelho' || p.cor === 'laranja') aviso(`${p.nome} melhorou após o tratamento.`, 'bom');
    return true;
  };
  const difVitais = (a, b) => {
    const nomes = { pa: 'PA', fc: 'FC', sat: 'SpO₂', fr: 'FR' };
    const out = [];
    for (const k of ['pa', 'fc', 'sat', 'fr']) {
      if (a[k] == null || b[k] == null || String(a[k]) === String(b[k])) continue;
      out.push(`${nomes[k]} ${a[k]}${k === 'sat' ? '%' : ''} → ${b[k]}${k === 'sat' ? '%' : ''}`);
    }
    return out.join(' · ');
  };
  // Resposta imediata a cada item aplicado: melhora, ajuda parcial, nenhum efeito ou piora.
  const resposta = (p, id, antes) => {
    const c = caso(p), m = U.MED[id];
    const ruim = c.ruim && c.ruim[id];
    const emReq = c.req.some(g => [].concat(g).includes(id));
    let tipo = 'nada', dStab = 0;
    if (ruim) {
      const grave = ruim[0] <= -10;
      tipo = grave ? 'piora' : 'inutil';
      dStab = grave ? -18 : -4;
      if (grave) p.dano = Math.min(3, (p.dano || 0) + 1);
    } else if (emReq) { tipo = NEUTRO.has(id) ? 'feito' : 'melhora'; dStab = 10; }
    else if ((c.bom || []).includes(id)) { tipo = NEUTRO.has(id) ? 'feito' : 'parcial'; dStab = 4; }
    if (!p.posPCR) p.stab = U.clamp(p.stab + dStab, 0, 100);
    const virou = checaMelhora(p);
    if (tipo === 'feito') return;
    const dif = difVitais(antes, vitais(p));
    const nome = m.n;
    let txt;
    if (tipo === 'piora') txt = `Piorou logo após ${nome}${dif ? ': ' + dif : ''}.`;
    else if (tipo === 'inutil') txt = `Sem melhora após ${nome}${dif ? ' (' + dif + ')' : ''}.`;
    else if (tipo === 'melhora' || tipo === 'parcial') {
      txt = dif ? `${tipo === 'melhora' ? 'Respondeu' : 'Ajudou um pouco'}: ${dif}.` : `${tipo === 'melhora' ? 'Feito. Ainda sem mudança nos sinais vitais: falta tratamento.' : 'Feito, sem mudança importante nos sinais.'}`;
      if (virou && c.pos && c.pos.ef) txt += ' ' + Object.values(c.pos.ef)[0];
    } else txt = dif ? `Sem efeito sobre o quadro (${dif}).` : 'Sem mudança no quadro.';
    if (tipo === 'melhora' && virou) tipo = 'melhorou';
    p.resp[id] = { tipo, txt };
    if (tipo === 'piora') { Som.alerta(); aviso(`${p.nome} piorou após ${nome}.`, 'alerta', 6); }
    else if (tipo === 'melhora' && naSalaVermelha(p) && dif) aviso(`${p.nome}: ${dif}.`, 'bom');
  };
  const aplica = (p, id) => {
    if (p.aplic[id] != null) return;
    const antes = vitais(p);
    p.aplic[id] = S().t;
    const c = U.CASO[p.caso];
    if ((c.paraCrise || ['diazepam', 'midazolam']).includes(id)) p.convulsiona = false;
    resposta(p, id, antes);
  };
  U.aplicaRx = aplica;
  const ATIVOS = new Set(['aguarda', 'consulta', 'medicacao', 'movendo', 'internado', 'vaga']);
  U.passoClinico = (dtReal, dtMin) => {
    const s = S();
    // agenda
    while (s.agenda.length && s.agenda[0].t <= s.t) {
      const ev = s.agenda.shift();
      if (U.CASO[ev.caso].via === 'samu') chegaSamu(ev.caso);
      else chegaPorta(ev.caso);
    }
    U.passoPorta();
    filaPara('esp_balcao', 'balcao', 'balcao');
    filaPara('esp_triagem', 'triagem', 'triagem');
    for (const p of s.pac.slice()) {
      const c = caso(p);
      if (p.segura) { /* o médico está decidindo para onde mandar */ } else if (p.fase === 'balcao' && s.t - p.tm > 1.3) {
        if (!ocupado('triagem')) U.vaiPara(p, 'triagem', 'triagem');
        else U.vaiPara(p, cadeiraEspera(), 'esp_triagem');
      } else if (p.fase === 'triagem' && s.t - p.tm > 2.6) classifica(p);
      if (p.fase === 'obito' && s.t - p.tObito > 30) { U.remove(p); continue; }
      if (p.fase === 'aguarda' && p.transp && !p.seat && !p.segura) {
        const l = leitoPara(p);
        if (l) { U.vaiPara(p, l.id, 'aguarda'); aviso(`Leito livre: ${p.nome} vai da maca para ${l.nome}.`, ''); }
      }
      if (p.fase === 'pcr') {
        if (!U.rcpAtivo || !U.rcpAtivo(p)) {
          p.pcr.rest -= dtReal;
          if (p.pcr.rest <= 0) obito(p, 'Parada sem atendimento a tempo');
        }
        continue;
      }
      if (!p.cor || !ATIVOS.has(p.fase) || p.chegada == null) continue;
      // exames e medicações
      for (const id in p.ex) {
        if (!p.exAv[id] && s.t >= p.ex[id].pronto) {
          p.exAv[id] = true;
          aviso(`Resultado pronto: ${U.EXA[id].n}, de ${p.nome} (${U.local(p)}).`, '');
          Som.aviso();
        }
      }
      for (const id in p.rx) {
        if (p.aplic[id] == null && s.t >= p.rx[id].adm) {
          aplica(p, id);
          if (U.enfermagemVai) U.enfermagemVai(p);
        }
      }
      checaMelhora(p);
      // estabilidade
      const cor = CORES[p.cor];
      if (p.melhorou) p.stab = Math.min(100, p.stab + 0.6 * dtMin);
      else p.stab = Math.max(cor.piso, p.stab - cor.decai * (1 - 0.8 * fracReq(p)) * dtMin);
      if (p.stab < 35 && !p.piora && cor.piso < 35) {
        p.piora = true;
        s.acel = false;
        Som.alerta();
        aviso(`${p.nome} está piorando (${U.local(p)}). Sinais vitais em queda!`, 'alerta', 8);
      }
      if (p.stab <= 0 && cor.piso === 0 && p.fase !== 'movendo') { iniciaPCR(p, 60, false); continue; }
      // espera e evasão
      if (p.atendidoEm == null) {
        const esp = s.t - p.chegada, tol = Math.max(8, cor.meta * 0.25);
        if (!p.reclamou && p.cor !== 'vermelho' && esp > cor.meta + tol) {
          p.reclamou = true;
          aviso(`${p.nome} (${cor.n.toLowerCase()}) espera há ${Math.round(esp)} min e reclama da demora.`, '');
        }
        if ((p.cor === 'verde' || p.cor === 'azul') && naEspera(p) && esp > cor.meta * 2) {
          s.st.evasoes++;
          registra(p, 0, 'Evasão', 'Foi embora sem atendimento');
          aviso(`${p.nome} cansou de esperar e foi embora sem atendimento (nota 0).`, 'alerta');
          U.vaiPara(p, null, 'saindo', saida());
          p.fin = true;
        }
      }
      // observação e vaga
      if (p.fase === 'internado' && p.altaT != null && s.t >= p.altaT) {
        aviso(`${p.nome} recebeu alta da observação e foi para casa.`, 'bom');
        U.vaiPara(p, null, 'saindo', saida());
      }
      if (p.fase === 'vaga' && p.vagaT != null && s.t >= p.vagaT && !p.ambPedida) {
        p.ambPedida = true;
        s.amb.push({ id: s.ambProx++, tipo: 'transf', pid: p.id, estado: 'vindo', prog: 0, sirene: p.cor === 'vermelho' || p.posPCR });
        aviso(`Vaga liberada no Hospital Regional para ${p.nome}. Ambulância a caminho.`, 'bom');
      }
    }
  };
  // Paciente chegou ao fim da caminhada de saída ou embarcou.
  U.saiu = p => {
    if (p.fase === 'embarque') {
      S().st.transf++;
      const j = S().amb.find(a => a.pid === p.id);
      if (j) j.pronto = true;
      aviso(`${p.nome} foi transferido para o Hospital Regional.`, 'bom');
    }
    U.remove(p);
  };
  U.remove = p => {
    const s = S();
    s.pac = s.pac.filter(q => q !== p);
    if (s.sel === p.id) s.sel = null;
    if (U.removeAtor) U.removeAtor(p.id);
  };

  // ---------------------------------------------------------------- textos de situação
  U.local = p => {
    if (p.fase === 'a_caminho') return 'a caminho no SAMU';
    if (p.fase === 'movendo' && p.depois === 'saindo') return 'saindo';
    const a = p.seat && U.ASSENTOS[p.seat];
    if (a) return a.nome;
    if (p.transp) return 'na maca do SAMU';
    if (p.aqui) return 'Recepção';
    if (p.fase === 'movendo') return 'em deslocamento';
    return 'sala de espera';
  };
  U.status = p => {
    const s = S();
    switch (p.fase) {
      case 'a_caminho': return 'SAMU a caminho';
      case 'chegando': case 'esp_balcao': case 'balcao': return 'Fazendo a ficha na recepção';
      case 'esp_triagem': case 'triagem': return 'Aguardando classificação';
      case 'pcr': return 'PARADA CARDIORRESPIRATÓRIA';
      case 'obito': return 'Óbito';
      case 'internado': return `Em observação · alta ${U.hora(p.altaT)}`;
      case 'vaga': return p.ambPedida ? 'Ambulância a caminho' : 'Aguardando vaga na regulação';
      case 'embarque': return 'Embarcando na ambulância';
      default: break;
    }
    if (p.fase === 'movendo' && p.depois === 'saindo') return 'Indo embora';
    if (p.transp && p.fase === 'movendo' && p.depois === 'aguarda') return `Na maca do SAMU, indo para ${p.seat ? U.ASSENTOS[p.seat].nome : 'a Sala vermelha'}`;
    if (p.transp && p.fase === 'aguarda' && !p.seat) return 'Na maca, aguardando leito';
    if (p.fase === 'movendo' && p.seat === 'cons') return 'Indo ao consultório';
    if (p.fase === 'movendo' && !p.cor) return 'Chegando à recepção';
    const prontos = Object.keys(p.ex).filter(id => s.t >= p.ex[id].pronto && !p.exVisto[id]).length;
    const pend = Object.keys(p.ex).filter(id => s.t < p.ex[id].pronto).length;
    if (prontos) return `${prontos} resultado${prontos > 1 ? 's' : ''} pronto${prontos > 1 ? 's' : ''}`;
    if (pend) return `${U.local(p)} · aguardando exames`;
    if (p.atendidoEm == null && naEspera(p)) return `Na espera há ${Math.round(s.t - p.chegada)} min`;
    if (p.atendidoEm == null) return `${U.local(p)} · aguardando médico`;
    if (p.fase === 'aguarda' && !p.fin && areaDe(p) === 'espera') return 'Sala de espera · aguardando reavaliação';
    return U.local(p);
  };
  // leitos com monitor multiparamétrico
  const LEITO_MON = new Set(['sv', 'corr', 'obs']);
  U.prazo = p => {
    if (!p.cor || p.chegada == null || p.atendidoEm != null) return null;
    const r = CORES[p.cor].meta - (S().t - p.chegada);
    return Math.round(r);
  };

  // ---------------------------------------------------------------- sinais vitais atuais
  // Sinais vitais: andam da chegada (sv) para o alvo pós-tratamento (pos.sv, ou valores
  // normalizados) conforme o tratamento essencial é aplicado; pioram com a instabilidade
  // e com condutas que fazem mal.
  const paDe = v => { const m = /^(\d+)x(\d+)$/.exec(String(v)); return m ? [+m[1], +m[2]] : null; };
  const normaliza = sv => {
    const o = {};
    if (typeof sv.fc === 'number') o.fc = sv.fc > 100 ? Math.max(84, Math.round(sv.fc * 0.7)) : sv.fc < 50 ? 66 : sv.fc;
    if (typeof sv.fr === 'number') o.fr = sv.fr > 20 ? 18 : sv.fr < 10 ? 14 : sv.fr;
    if (typeof sv.sat === 'number') o.sat = sv.sat < 94 ? 95 : sv.sat;
    const pa = paDe(sv.pa);
    if (pa) o.pa = pa[0] < 90 ? '104x66' : pa[0] >= 180 ? '156x92' : sv.pa;
    if (typeof sv.hgt === 'number') o.hgt = sv.hgt < 70 ? 118 : sv.hgt > 250 ? 214 : sv.hgt;
    return o;
  };
  const mistura = (a, b, f) => {
    const o = Object.assign({}, a);
    for (const k in b) {
      const x = a[k], y = b[k];
      if (typeof x === 'number' && typeof y === 'number') o[k] = k === 't' ? Math.round((x + (y - x) * f) * 10) / 10 : Math.round(x + (y - x) * f);
      else if (paDe(x) && paDe(y)) { const [s1, d1] = paDe(x), [s2, d2] = paDe(y); o[k] = `${Math.round(s1 + (s2 - s1) * f)}x${Math.round(d1 + (d2 - d1) * f)}`; }
      else if (f >= 0.5 || x == null) o[k] = y;
    }
    return o;
  };
  const vitais = p => {
    const c = caso(p);
    let sv = Object.assign({}, c.sv);
    if (p.posPCR) Object.assign(sv, D.POS_PCR.sv);
    else {
      const alvo = c.pos && c.pos.sv ? c.pos.sv : normaliza(c.sv);
      const f = p.melhorou ? 1 : Math.min(0.85, fracTer(p) * 0.7 + Math.min(2, bomFeitos(p)) * 0.08);
      if (f > 0) sv = mistura(c.sv, alvo, f);
    }
    const ruimK = (!p.melhorou && !p.posPCR && p.stab < 40 ? 1 : 0) + (p.dano || 0) * (p.melhorou ? 0.5 : 1);
    if (ruimK > 0) {
      if (typeof sv.fc === 'number') sv.fc = Math.round(sv.fc + 16 * ruimK);
      if (typeof sv.fr === 'number') sv.fr = Math.round(sv.fr + 5 * ruimK);
      if (typeof sv.sat === 'number') sv.sat = Math.max(70, Math.round(sv.sat - 4 * ruimK));
      const pa = paDe(sv.pa), kd = p.dano || 0;
      if (pa && kd) sv.pa = `${Math.max(54, pa[0] - 14 * kd)}x${Math.max(30, pa[1] - 9 * kd)}`;
    }
    sv.hgt = sv.hgt ?? p.hgt;
    return sv;
  };
  U.vitaisDe = vitais;
  const alterado = (k, v) => {
    if (typeof v === 'string' && k === 'pa') { const n = parseInt(v, 10); return n >= 160 || n < 90; }
    if (k === 'fc') return v > 100 || v < 50;
    if (k === 'fr') return v > 20 || v < 10;
    if (k === 'sat') return v < 94;
    if (k === 't') return v >= 37.8 || v < 35.5;
    if (k === 'hgt') return v < 70 || v > 250;
    return false;
  };
  const exameFisico = (p, sis) => {
    const c = caso(p);
    if (p.posPCR && D.POS_PCR.ef[sis]) return D.POS_PCR.ef[sis];
    if (p.melhorou && c.pos && c.pos.ef && c.pos.ef[sis]) return c.pos.ef[sis];
    if (p.convulsiona && sis === 'neuro') return c.ef.neuro || 'Em crise tônico-clônica generalizada.';
    return c.ef[sis] || D.NORMAL_EF[sis](p.sexo);
  };
  const resultadoExame = (p, id) => {
    const c = caso(p);
    if (id === 'hgt') return `Glicemia capilar: ${vitais(p).hgt} mg/dL.`;
    if (c.ex[id]) return c.ex[id];
    if (id === 'ecg') return `Ritmo sinusal, FC ${vitais(p).fc} bpm, eixo normal, sem alterações de repolarização.`;
    // angiotomografia sem laudo próprio: vasos normais, e o pulmão e a pleura mostram o mesmo que o raio-X do caso
    if (id === 'angiotc' && c.ex.rx) return `Aorta e artérias pulmonares sem alterações: sem dissecção e sem tromboembolismo pulmonar. Parênquima e pleura com os mesmos achados do raio-X: ${c.ex.rx}`;
    const n = D.NORMAL_EX[id];
    return typeof n === 'function' ? n(p) : n;
  };

  // ---------------------------------------------------------------- avaliação
  U.avaliar = p => {
    const c = caso(p), s = S(), it = [];
    // k: área do item no painel de desempenho · a/n: acertos e total, quando o item conta
    const add = (t, pts, cls, k, a, n) => it.push({ t, pts, cls: cls || (pts > 0 ? 'ok' : pts < 0 ? 'erro' : 'meio'), k, ...(n != null ? { a, n } : {}) });
    let n = 0;
    if (p.dx === c.dx) { n += 30; add(`Diagnóstico correto: ${c.dx}`, 30, 'ok', 'dx', 1, 1); }
    else add(`Diagnóstico: você marcou “${p.dx}”. O correto era ${c.dx}.`, 0, 'erro', 'dx', 0, 1);
    if (!c.req.length) { n += 30; add('Nenhuma medicação era obrigatória neste caso', 30, 'ok', 'req'); }
    else {
      const v = 30 / c.req.length;
      for (const g of c.req) {
        const alts = Array.isArray(g) ? g : [g];
        const nomes = alts.map(id => U.MED[id].n).join(' ou ');
        if (alts.some(id => p.rx[id])) { n += v; add(`Prescreveu ${nomes}`, Math.round(v), 'ok', 'req', 1, 1); }
        else add(`Faltou: ${nomes}`, 0, 'erro', 'req', 0, 1);
      }
    }
    if (c.essEx.length) {
      // Cada item de essEx é um exame ou uma lista de alternativas (qualquer uma vale).
      const grupos = c.essEx.map(g => [].concat(g));
      const feito = g => g.some(id => p.ex[id]);
      const v = Math.round((20 * grupos.filter(feito).length) / grupos.length);
      n += v;
      const falta = grupos.filter(g => !feito(g)).map(g => g.map(id => U.EXA[id].n).join(' ou '));
      const ok = grupos.map(g => g.filter(id => p.ex[id]).map(id => U.EXA[id].n).join(' e '));
      add(falta.length ? `Exame essencial não pedido: ${falta.join('; ')}` : `Pediu os exames essenciais (${ok.join(', ')})`, v, falta.length ? 'erro' : 'ok', 'ex', grupos.length - falta.length, grupos.length);
    } else { n += 20; add('Nenhum exame era essencial', 20, 'ok', 'ex'); }
    const dv = c.destino[p.dest] ?? 0;
    n += dv;
    add(`Destino: ${D.DESTINOS[p.dest]}`, dv, null, 'dest', dv > 0 ? 1 : 0, 1);
    if (p.posPCR && p.dest !== 'transf') { n -= 20; add('Paciente pós-parada precisa de vaga em UTI (transferência)', -20, null, 'dest'); }
    const bons = c.bom.filter(id => p.rx[id]).slice(0, 3);
    if (bons.length) { n += bons.length * 2; add(`Boas condutas extras: ${bons.map(id => U.MED[id].n).join(', ')}`, bons.length * 2, null, 'extra'); }
    for (const id in c.ruim) if (p.rx[id]) { n += c.ruim[id][0]; add(`${U.MED[id].n}: ${c.ruim[id][1]}`, c.ruim[id][0], null, 'seg'); }
    for (const id of p.antesErro) { const a = c.antes[id]; n += a.pts; add(a.msg[0].toUpperCase() + a.msg.slice(1), a.pts, null, 'seg'); }
    if (c.bonus && c.bonus.ecg10 && p.ex.ecg && p.ex.ecg.pedido - p.chegada <= 10) { n += 5; add('ECG em até 10 minutos da chegada', 5, null, 'tempo'); }
    if (c.bonus && c.bonus.atb60 && p.rx.ceftriaxona && p.rx.ceftriaxona.presc - p.chegada <= 60) { n += 5; add('Antibiótico na primeira hora', 5, null, 'tempo'); }
    const uteis = new Set([...c.essEx.flat(), ...c.uteis]);
    const desn = Object.keys(p.ex).filter(id => !uteis.has(id));
    if (desn.length) { const v = -Math.min(8, desn.length * 2); n += v; add(`Exames sem indicação: ${desn.map(id => U.EXA[id].n).join(', ')}`, v, null, 'desn'); }
    const reqIot = c.req.flat().includes('iot');
    if (p.posPCR && !reqIot) {
      if (p.rx.iot) { n += 5; add('Via aérea definitiva no pós-parada em coma', 5, null, 'extra'); }
      else { n -= 8; add('Pós-parada com Glasgow 7 sem via aérea definitiva: precisava intubar', -8, null, 'seg'); }
    }
    if (p.rx.iot && !reqIot && !c.bom.includes('iot') && !p.posPCR && !(c.ruim && c.ruim.iot)) { n -= 10; add('Intubação sem indicação: o paciente protegia a via aérea e oxigenava', -10, null, 'seg'); }
    const todos = new Set([...c.req.flat(), ...c.bom, ...Object.keys(c.ruim || {})]);
    for (const [id, txt] of [['drenagem', 'Drenagem torácica sem pneumotórax nem hemotórax: procedimento invasivo sem indicação'], ['descompressao', 'Punção de alívio sem pneumotórax hipertensivo: risco de criar um pneumotórax'], ['cardioversao', 'Cardioversão elétrica sem taquiarritmia instável']]) {
      if (p.rx[id] && !todos.has(id)) { n -= 15; add(txt, -15, null, 'seg'); }
    }
    const cor = CORES[p.cor], tol = Math.max(8, cor.meta * 0.25);
    const esp = (p.atendidoEm ?? s.t) - p.chegada;
    if (esp > cor.meta + 3 * tol) { n -= 10; add(`Espera de ${Math.round(esp)} min, muito acima da meta (${cor.meta} min)`, -10, null, 'espera', 0, 1); }
    else if (esp > cor.meta + tol) { n -= 5; add(`Espera de ${Math.round(esp)} min, acima da meta (${cor.meta} min)`, -5, null, 'espera', 0, 1); }
    else add(`Atendido em ${Math.max(0, Math.round(esp))} min (meta: ${cor.meta ? cor.meta + ' min' : 'imediato'})`, 0, 'ok', 'espera', 1, 1);
    // Nota de 0 a 100: diagnóstico 30 + medicações 30 + exames essenciais 20 + destino 20 = 100 no caso
    // perfeito. Extras compensam descontos, mas a nota não passa de 100 nem fica abaixo de 0.
    const bruto = Math.round(n);
    const nota = U.clamp(bruto, 0, 100);
    if (bruto > 100) add(`Nota máxima: 100 (a soma dos itens deu ${bruto})`, 0, 'meio');
    else if (bruto < 0) add(`Nota mínima: 0 (a soma dos itens deu ${bruto})`, 0, 'meio');
    const conc = nota >= 85 ? 'Excelente' : nota >= 65 ? 'Bom' : nota >= 40 ? 'Regular' : 'Precisa melhorar';
    return { nota, conc, itens: it, perola: c.perola };
  };

  // ---------------------------------------------------------------- modal de resultado
  let aoFecharResultado = null;
  // Referências e diretrizes do caso, no fim do resultado. Aberto ou fechado: o jogo lembra a última escolha.
  U.refsDoCaso = id => {
    const R = window.UPA_REFS;
    return R && R.casos[id] ? [...R.casos[id], ...R.comum] : [];
  };
  const refsEl = $('#r-refs');
  refsEl.addEventListener('toggle', () => { try { localStorage.setItem('upa-refs', refsEl.open ? '1' : '0'); } catch (e) { /* sem armazenamento */ } });
  U.mostraResultado = (tit, sub, nota, conc, itens, perola, fn, refs) => {
    $('#r-tit').textContent = tit;
    $('#r-sub').textContent = sub;
    $('#r-nota').textContent = `${nota}/100`;
    $('#r-conc').textContent = conc;
    // linha só de aviso (amarela, sem pontos) não mostra o 0
    $('#r-itens').innerHTML = itens.map(i => `<li class="${i.cls}"><span>${esc(i.t)}</span><i>${i.pts === 0 && i.cls === 'meio' ? '' : `${i.pts > 0 ? '+' : ''}${i.pts}`}</i></li>`).join('');
    $('#r-perola').innerHTML = perola ? `<b>Pérola clínica</b>${esc(perola)}` : '';
    $('#r-perola').hidden = !perola;
    refsEl.hidden = !(refs && refs.length);
    if (refs && refs.length) {
      let aberto = false;
      try { aberto = localStorage.getItem('upa-refs') === '1'; } catch (e) { /* sem armazenamento */ }
      refsEl.innerHTML = `<summary>Referências e diretrizes deste caso (${refs.length})</summary><ol>${refs.map(r => `<li>${esc(r)}</li>`).join('')}</ol>` +
        (window.UPA_REFS && window.UPA_REFS.nota ? `<p>${esc(window.UPA_REFS.nota)}</p>` : '');
      refsEl.open = aberto;
    }
    aoFecharResultado = fn;
    $('#resultado').hidden = false;
    $('#resultado .cartao').scrollTop = 0;
    setTimeout(() => { $('#r-ok').focus({ preventScroll: true }); $('#resultado .cartao').scrollTop = 0; }, 30);
  };
  $('#r-ok').addEventListener('click', () => {
    $('#resultado').hidden = true;
    const f = aoFecharResultado;
    aoFecharResultado = null;
    if (f) f();
    $('#cena').focus();
  });

  const finaliza = p => {
    if (!p.dx || !p.dest) { aviso('Escolha o diagnóstico e o destino antes de finalizar.', 'alerta'); return; }
    const s = S(), c = caso(p);
    if (p.atendidoEm == null) p.atendidoEm = s.t;
    const r = U.avaliar(p);
    p.fin = true;
    s.pontos += r.nota;
    s.st.atend++;
    registra(p, r.nota, r.conc, D.DESTINOS[p.dest], r.itens);
    U.fechaFicha(true);
    if (r.nota >= 65) Som.sucesso(); else Som.falha();
    U.mostraResultado(p.nome, `${c.dx} · ${D.DESTINOS[p.dest]}`, r.nota, r.conc, r.itens, r.perola, () => aplicaDestino(p), U.refsDoCaso(c.id));
  };
  const aplicaDestino = p => {
    const s = S(), a = p.seat && U.ASSENTOS[p.seat], noLeito = a && (a.area === 'sv' || a.area === 'obs' || a.area === 'corr');
    if (p.dest === 'alta') { U.vaiPara(p, null, 'saindo', saida()); return; }
    if (p.dest === 'obs') p.altaT = s.t + U.rint(90, 160);
    else p.vagaT = s.t + (p.cor === 'vermelho' || p.posPCR ? U.rint(20, 45) : U.rint(45, 100));
    const fase = p.dest === 'obs' ? 'internado' : 'vaga';
    p.aqui = false;
    if (noLeito) { p.fase = fase; return; }
    const l = livres('obs')[0] || livres('corr')[0] || livres('sv')[0];
    if (l) U.vaiPara(p, l.id, fase);
    // sem leito: não fica preso no balcão nem na triagem
    else if (!a || a.area === 'balcao' || a.area === 'triagem') U.vaiPara(p, cadeiraEspera(), fase);
    else p.fase = fase;
  };

  // ---------------------------------------------------------------- ficha (prontuário)
  let fichaP = null, aba = 'anamnese';
  const busca = { exames: '', prescricao: '' };
  const catAbertas = new Set();
  // Busca sem acento, por início de palavra, em nome, descrição, sinônimos e nomes comerciais.
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const termos = q => norm(q).split(/[^a-z0-9]+/).filter(Boolean);
  const casa = (qs, t) => {
    if (!qs.length) return true;
    const ps = norm(t).split(/[^a-z0-9]+/);
    return qs.every(q => ps.some(w => w.startsWith(q)));
  };
  const textoMed = m => `${m.n} ${m.d} ${m.k || ''} ${m.id} ${m.c}`;
  const textoEx = e => `${e.n} ${e.d || ''} ${e.k || ''} ${e.id} ${e.c}`;
  const campoBusca = (qual, ph) => `<div class="busca-fixa"><input type="search" class="busca" id="f-busca" data-qual="${qual}" placeholder="${ph}" aria-label="${ph}" value="${esc(busca[qual])}" autocomplete="off" spellcheck="false" enterkeyhint="done"></div>`;
  const focaBusca = () => {
    if (document.body.classList.contains('toque')) return;
    setTimeout(() => { const i = $('#f-busca'); if (i) { i.focus({ preventScroll: true }); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) { /* sem seleção */ } } }, 30);
  };
  U.fichaAtual = () => fichaP;
  U.abreFicha = p => {
    fichaP = p;
    S().fichaDe = p.id;
    if (p.atendidoEm == null) p.atendidoEm = S().t;
    // com resultado novo, a ficha já abre nos exames
    const novo = Object.keys(p.ex).some(id => S().t >= p.ex[id].pronto && !p.exVisto[id]);
    aba = novo ? 'exames' : p.fin ? 'conduta' : 'anamnese';
    busca.exames = busca.prescricao = '';
    $('#ficha').hidden = false;
    document.body.classList.add('ficha-aberta');
    renderTudo();
    U.Som.clique();
    U.dica('ficha', 'Na ficha: leia a anamnese, examine, peça exames e prescreva. O tempo corre mais devagar com a ficha aberta. Esc fecha.');
    setTimeout(() => { const b = $(`#f-abas [data-aba="${aba}"]`); if (b) b.focus(); }, 30);
  };
  U.fechaFicha = (silencio) => {
    const p = fichaP;
    if (U.fechaVisor) U.fechaVisor();
    fichaP = null;
    if (U.S) U.S.fichaDe = null;
    $('#ficha').hidden = true;
    document.body.classList.remove('ficha-aberta');
    if (!p || silencio) return;
    if (p.aqui && p.fase === 'aguarda' && !p.fin) segueDepois(p);
    if (p.fase === 'consulta' && !p.fin) {
      const pend = Object.keys(p.ex).length || Object.keys(p.rx).length;
      if (pend) {
        const l = livres('med');
        if (l.length) {
          U.vaiPara(p, l[0].id, 'medicacao');
          aviso(`${U.primeiro(p)} foi aguardar na ${l[0].nome}. Volte quando os resultados saírem.`, '');
          U.dica('med', 'Pacientes com exames ou medicação pendentes esperam na sala de Medicação. O ! sobre a cabeça indica resultado pronto.');
        }
      }
    }
    $('#cena').focus();
  };
  U.abaFicha = a => {
    if (!fichaP) return;
    aba = a;
    renderTudo();
    if (a === 'prescricao' || a === 'exames') focaBusca();
  };

  // linha do monitor no cabeçalho da ficha, para quem está monitorizado
  const monitorLinha = p => {
    const a = p.seat && U.ASSENTOS[p.seat];
    if (p.fase === 'pcr' || !(a && LEITO_MON.has(a.area)) && !(p.transp && p.via === 'samu') && p.aplic.mov == null) return '';
    const sv = vitais(p);
    const v = (k, txt) => `<span class="${alterado(k, sv[k]) ? 'alt' : ''}">${txt}</span>`;
    return `<div class="monitor" aria-label="Monitor">${v('pa', `PA ${sv.pa}`)}${v('fc', `FC ${sv.fc}`)}${v('sat', `SpO₂ ${sv.sat}%`)}${v('fr', `FR ${sv.fr}`)}</div>`;
  };
  const renderCab = () => {
    const p = fichaP, c = caso(p), s = S(), cor = p.cor ? CORES[p.cor] : null;
    const cab = $('#f-cab');
    cab.style.setProperty('--cor', cor ? cor.hex : '#888');
    const st = p.stab, corB = st > 66 ? '#2e9e44' : st > 40 ? '#f2c200' : st > 20 ? '#f47b20' : '#e02424';
    const estado = p.posPCR ? 'Pós-parada, grave' : p.dano && !p.melhorou ? (st > 35 ? 'Instável, piorou com a conduta' : 'Grave, piorando')
      : st > 80 ? 'Estável' : st > 55 ? 'Estável, com queixas' : st > 35 ? 'Instável' : 'Grave, piorando';
    const esp = p.chegada != null ? Math.round((p.atendidoEm ?? s.t) - p.chegada) : 0;
    cab.innerHTML = `<div class="linha1"><div><h2>${esc(p.nome)}</h2>
      <div class="meta">${p.idade} anos · ${p.sexo === 'F' ? 'feminino' : 'masculino'} · ${esc(U.local(p))}</div></div>
      ${cor ? `<span class="tag${p.cor === 'amarelo' ? ' escuro' : ''}">${cor.n} · ${cor.s}</span>` : ''}</div>
      <div class="meta">${p.via === 'samu' ? 'Trazido pelo SAMU' : 'Aguardando'} desde ${U.hora(p.chegada ?? s.t)} · esperou ${esp} min pelo atendimento${cor ? ` (meta ${cor.meta ? cor.meta + ' min' : 'imediato'})` : ''}${p.fin ? ' · atendimento finalizado' : ''}</div>
      <div class="barra" role="img" aria-label="Estabilidade ${Math.round(st)}%"><i style="width:${Math.max(3, st)}%;background:${corB}"></i></div>
      <div class="estado"><span>Estado: ${estado}</span><span>${p.melhorou ? 'Melhorando após o tratamento' : c.req.length && !p.posPCR ? (fracTer(p) > 0 ? 'Respondendo, mas o tratamento está incompleto' : 'Sem o tratamento necessário') : ''}</span></div>${monitorLinha(p)}`;
    const novos = Object.keys(p.ex).filter(id => s.t >= p.ex[id].pronto && !p.exVisto[id]).length;
    document.querySelectorAll('#f-abas [data-aba]').forEach(b => {
      const k = b.dataset.aba;
      b.setAttribute('aria-selected', k === aba ? 'true' : 'false');
      b.tabIndex = k === aba ? 0 : -1;
      const nomes = { anamnese: 'Anamnese', sinais: 'Sinais vitais', exame: 'Exame físico', exames: 'Exames', prescricao: 'Prescrição', conduta: 'Conduta' };
      b.innerHTML = nomes[k] + (k === 'exames' && novos ? `<span class="n">${novos}</span>` : '');
    });
  };

  const itemExame = (p, e) => {
    const r = p.ex[e.id], s = S();
    const info = `${e.d ? esc(e.d) + ' · ' : ''}`;
    if (!r) return `<div class="item"><div><b>${e.n}</b><small>${info}resultado em ~${e.t} min</small></div><button type="button" class="acao" data-ex="${e.id}">Solicitar</button></div>`;
    if (s.t < r.pronto) return `<div class="item"><div><b>${e.n}</b><small>Pedido às ${U.hora(r.pedido)}</small></div><span class="status">Em andamento · ${Math.ceil(r.pronto - s.t)} min</span></div>`;
    const novo = !p.exVisto[e.id];
    p.exVisto[e.id] = true;
    const vs = vistasDe(p, e.id);
    const imgs = vs.length ? `<div class="imgs">${vs.map((v, i) => `<button type="button" class="mini" data-img="${e.id}" data-i="${i}" aria-label="Ampliar imagem: ${esc(v.tit)}"><img data-mk="${esc(chaveMini(p, e.id, i))}" ${srcMini(p, e.id, i)} alt=""><span>${esc(v.tit)}</span></button>`).join('')}</div>` : '';
    return `<div class="item"><div><b>${e.n}</b><small>Liberado às ${U.hora(r.pronto)}${vs.length ? ` · ${vs.length > 1 ? vs.length + ' imagens' : '1 imagem'}, toque para ampliar` : ''}</small></div><span class="status ok">Pronto</span><div class="res${novo ? ' novo' : ''}">${esc(resultadoExame(p, e.id))}</div>${imgs}</div>`;
  };
  // ---------------------------------------------------------------- imagens dos exames (js/imagens.js)
  const IMG = window.UPA_IMG;
  const vistasDe = (p, id) => {
    if (!IMG) return [];
    try { return IMG.vistas(p.caso, id, p.sexo); } catch (err) { console.error(err); return []; }
  };
  const chaveMini = (p, id, i) => `${p.caso}|${id}|${p.sexo}|${i}`;
  const miniUrl = (p, id, i) => { try { return IMG.temMini(p.caso, id, p.sexo, i); } catch (err) { console.error(err); return ''; } };
  const srcMini = (p, id, i) => { const u = miniUrl(p, id, i); return u ? `src="${u}"` : ''; };
  const visor = { p: null, ex: null, i: 0, ach: false, volta: null, tok: 0 };
  const fotos = new Map();
  const carregaFoto = src => {
    if (!fotos.has(src)) fotos.set(src, new Promise((ok, erro) => { const el = new Image(); el.onload = () => ok(el); el.onerror = () => { fotos.delete(src); erro(new Error('imagem não carregou: ' + src)); }; el.src = src; }));
    return fotos.get(src);
  };
  const desenhaVisor = () => {
    const { p, ex } = visor, vs = vistasDe(p, ex), n = vs.length;
    visor.i = (visor.i + n) % n;
    const i = visor.i;
    let im = null;
    try { im = IMG.imagem(p.caso, ex, p.sexo, i); } catch (err) { console.error(err); }
    const cv = $('#v-cv'), c = cv.getContext('2d'), tok = ++visor.tok;
    $('#visor .v-tela').classList.toggle('carregando', !!(im && im.real));
    if (im && im.real) {
      carregaFoto(im.src).then(el => {
        if (tok !== visor.tok || $('#visor').hidden) return;
        // imagens pequenas (512 px dos bancos) são ampliadas para a tela e para as marcações ficarem legíveis
        const k = Math.min(3, Math.max(1, 960 / el.naturalWidth, 720 / el.naturalHeight));
        cv.width = Math.round(el.naturalWidth * k); cv.height = Math.round(el.naturalHeight * k);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(el, 0, 0, cv.width, cv.height);
        if (visor.ach && im.ach.length) IMG.anota(c, im.ach, cv.width, cv.height);
        $('#visor .v-tela').classList.remove('carregando');
      }).catch(err => {
        console.error(err);
        if (tok !== visor.tok) return;
        $('#visor .v-tela').classList.remove('carregando');
        c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#ccd'; c.font = '20px sans-serif'; c.fillText('Não deu para abrir esta imagem.', 24, 40);
      });
    }
    const cred = $('#v-cred');
    if (im && im.real) {
      const lic = im.licUrl ? `<a href="${esc(im.licUrl)}" target="_blank" rel="noopener">${esc(im.lic)}</a>` : esc(im.lic);
      const fonte = im.url ? `<a href="${esc(im.url)}" target="_blank" rel="noopener">${esc(im.banco)}</a>` : esc(im.banco);
      cred.innerHTML = `Imagem real de banco didático (outro paciente): ${esc(im.autor)} · ${fonte} · ${lic}`;
    } else cred.textContent = '';
    const nAch = im ? im.ach.length : 0;
    $('#v-tit').textContent = U.EXA[ex].n;
    $('#v-sub').textContent = `${n > 1 ? `Imagem ${i + 1} de ${n} · ` : ''}${vs[i].tit} · ${p.nome}, ${p.idade} anos`;
    $('#v-dica').textContent = !visor.ach
      ? 'Procure a alteração antes de ligar os achados.'
      : nAch ? `${nAch} achado${nAch > 1 ? 's' : ''} marcado${nAch > 1 ? 's' : ''} em amarelo.` : 'Sem achados anormais nesta imagem.';
    $('#v-ach').checked = visor.ach;
    $('#visor .ant').hidden = $('#visor .prox').hidden = n < 2;
    $('#v-minis').innerHTML = n > 1 ? vs.map((v, k) => `<button type="button" data-vi="${k}" aria-label="Imagem ${k + 1}: ${esc(v.tit)}"${k === i ? ' aria-current="true"' : ''}><img data-mk="${esc(chaveMini(p, ex, k))}" ${srcMini(p, ex, k)} alt=""></button>`).join('') : '';
    $('#v-laudo').innerHTML = `<b>Laudo:</b> ${esc(resultadoExame(p, ex))}` +
      (im && im.real && im.orig ? `<span class="v-orig"><b>Descrição original da imagem</b> (${esc(im.origDe || 'banco')}, traduzida): ${esc(im.orig)}</span>` : '');
  };
  const abreVisor = (p, ex, i) => {
    if (!vistasDe(p, ex).length) return;
    Object.assign(visor, { p, ex, i, volta: { ex, i } });
    $('#visor').hidden = false;
    desenhaVisor();
    Som.clique();
    U.dica('visor', 'Imagem ampliada: use as setas para trocar de imagem e ligue “Mostrar achados” para ver o sinal marcado. Esc fecha.');
    setTimeout(() => $('#visor .v-x').focus(), 20);
  };
  const fechaVisor = () => {
    if ($('#visor').hidden) return;
    $('#visor').hidden = true;
    const v = visor.volta;
    visor.p = null;
    if (v) { const b = document.querySelector(`#f-corpo [data-img="${v.ex}"][data-i="${v.i}"]`); if (b) b.focus({ preventScroll: true }); }
  };
  U.visorAberto = () => !$('#visor').hidden;
  U.fechaVisor = fechaVisor;
  U.visorPasso = d => { if (U.visorAberto()) { visor.i += d; desenhaVisor(); } };
  $('#visor').addEventListener('click', e => {
    if (e.target === e.currentTarget) { fechaVisor(); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.v === 'fechar') fechaVisor();
    else if (b.dataset.v === 'ant') { visor.i--; desenhaVisor(); }
    else if (b.dataset.v === 'prox') { visor.i++; desenhaVisor(); }
    else if (b.dataset.vi) { visor.i = +b.dataset.vi; desenhaVisor(); }
  });
  $('#v-ach').addEventListener('change', e => { visor.ach = e.target.checked; desenhaVisor(); });
  // Procedimentos do médico (quem: 'med') são feitos por você, na hora.
  // O resto a enfermagem aplica: na hora na sala vermelha, em poucos minutos nas outras salas.
  const itemMed = (p, m, comGrupo) => {
    const r = p.rx[m.id], s = S(), med = m.quem === 'med';
    let st;
    if (!r) {
      st = med ? `<button type="button" class="acao" data-direto="${m.id}">Fazer agora</button>`
        : `<button type="button" class="acao" data-rx="${m.id}">${naSalaVermelha(p) ? 'Dar agora' : 'Prescrever'}</button>`;
    } else if (p.aplic[m.id] != null) st = `<span class="status ok">${r.med ? 'Feito por você' : 'Feito'} às ${U.hora(p.aplic[m.id])}</span>`;
    else st = `<span class="status">Enfermagem: ${Math.max(1, Math.ceil(r.adm - s.t))} min</span>`;
    const dica = !r && med ? ' · procedimento do médico, feito na hora' : '';
    const rp = p.resp && p.resp[m.id];
    const resp = rp ? `<p class="resp ${rp.tipo}">${esc(rp.txt)}</p>` : '';
    return `<div class="item"><div><b>${esc(m.n)}</b><small>${esc(m.d)}${comGrupo ? ' · ' + esc(m.c) : ''}${dica}</small></div>${st}${resp}</div>`;
  };
  const renderCorpo = () => {
    const p = fichaP, c = caso(p), s = S(), corpo = $('#f-corpo');
    corpo.style.setProperty('--cor', p.cor ? CORES[p.cor].hex : '#888');
    let h = '';
    if (aba === 'anamnese') {
      if (p.posPCR) h += `<p class="pend-aviso"><b>Pós-parada:</b> retorno da circulação após RCP, Glasgow 7. Precisa de via aérea definitiva (intubação), suporte e vaga em UTI.</p>`;
      if (p.via === 'samu') h += `<p class="pend-aviso">Relato do SAMU: ${esc(c.resumo)}.</p>`;
      h += `<h3>Queixa</h3><p class="fala">“${esc(c.fala)}”</p><p class="quem">— ${esc(c.quem || 'Paciente')}</p>
        <dl class="dados"><dt>História da doença atual</dt><dd>${esc(c.hda)}</dd><dt>Antecedentes</dt><dd>${esc(c.ant)}</dd>
        <dt>Medicações em uso</dt><dd>${esc(c.uso)}</dd><dt>Alergias</dt><dd>${esc(c.alergia)}</dd></dl>`;
    } else if (aba === 'sinais') {
      const sv = vitais(p), hgtOk = p.ex.hgt && s.t >= p.ex.hgt.pronto;
      const it = [['pa', 'Pressão arterial', sv.pa, 'mmHg'], ['fc', 'Freq. cardíaca', sv.fc, 'bpm'], ['fr', 'Freq. respiratória', sv.fr, 'irpm'], ['sat', 'Saturação O₂', sv.sat, '%'], ['t', 'Temperatura', typeof sv.t === 'number' ? sv.t.toFixed(1).replace('.', ',') : sv.t, '°C']];
      h += '<h3>Sinais vitais</h3><div class="vitais">' + it.map(([k, n, v, u]) => `<div><span>${n}</span><b class="${alterado(k, k === 't' ? sv.t : v) ? 'alt' : ''}">${esc(v)}${typeof v === 'number' || k === 't' ? ' ' + u : ''}</b></div>`).join('') +
        `<div><span>Glicemia capilar</span>${hgtOk ? `<b class="${alterado('hgt', sv.hgt) ? 'alt' : ''}">${sv.hgt} mg/dL</b>` : '<b class="pend">Peça HGT na aba Exames</b>'}</div></div>`;
      h += `<p class="pend-aviso" style="margin-top:12px">${p.melhorou || p.posPCR ? 'Valores reavaliados após o tratamento.' : p.stab < 40 ? 'Atenção: sinais em deterioração.' : 'Aferidos na classificação de risco.'}</p>`;
    } else if (aba === 'exame') {
      h += '<h3>Exame físico</h3><p class="pend-aviso">Examine cada sistema. Achados normais também ajudam a descartar diagnósticos.</p>';
      h += D.SISTEMAS.map(([k, n]) => p.ef.includes(k)
        ? `<div class="item"><div><b>${n}</b></div><span class="status ok">Examinado</span><div class="res">${esc(exameFisico(p, k))}</div></div>`
        : `<div class="item"><div><b>${n}</b></div><button type="button" class="acao" data-ef="${k}">Examinar</button></div>`).join('');
      if (p.ef.length < D.SISTEMAS.length) h += `<div class="botoes"><button type="button" class="secundario" data-ef="*">Examinar todos os sistemas</button></div>`;
    } else if (aba === 'exames') {
      h += campoBusca('exames', 'Buscar exame: ultrassom, raio-x, ECG, troponina…');
      const qs = termos(busca.exames);
      // Sem busca, o que já foi pedido fica no topo (como o “Prescrito neste atendimento”):
      // primeiro os resultados, do mais recente ao mais antigo, depois o que ainda está saindo.
      const pedidos = qs.length ? [] : D.EXAMES.filter(e => p.ex[e.id]);
      const prontos = pedidos.filter(e => s.t >= p.ex[e.id].pronto).sort((a, b) => p.ex[b.id].pronto - p.ex[a.id].pronto);
      const andamento = pedidos.filter(e => s.t < p.ex[e.id].pronto).sort((a, b) => p.ex[a.id].pronto - p.ex[b.id].pronto);
      if (prontos.length) h += `<h3 class="topo-ex">Resultados <span>${prontos.length}</span></h3>` + prontos.map(e => itemExame(p, e)).join('');
      if (andamento.length) h += `<h3 class="topo-ex">Aguardando resultado <span>${andamento.length}</span></h3>` + andamento.map(e => itemExame(p, e)).join('');
      if (!qs.length) h += `<p class="pend-aviso">${pedidos.length ? 'Pedir mais: ' : ''}os resultados saem com o tempo do plantão. Peça só o que muda a conduta: exames sem indicação tiram pontos.</p>`;
      let algum = false;
      for (const grupo of ['Beira-leito', 'Laboratório', 'Imagem']) {
        const es = D.EXAMES.filter(e => e.c === grupo && casa(qs, textoEx(e)) && !pedidos.includes(e));
        if (!es.length) continue;
        algum = true;
        h += `<h3>${grupo}</h3>` + es.map(e => itemExame(p, e)).join('');
      }
      if (!algum && qs.length) h += '<p class="pend-aviso">Nenhum exame com esse nome. Tente “ultrassom”, “raio” ou “tomografia”.</p>';
    } else if (aba === 'prescricao') {
      h += campoBusca('prescricao', 'Buscar remédio ou procedimento: dipirona, soro, tala…');
      const qs = termos(busca.prescricao);
      if (qs.length) {
        const ms = D.MEDS.filter(m => casa(qs, textoMed(m)));
        const livres = ms.filter(m => !p.rx[m.id]).length;
        h += ms.length
          ? `<p class="dica-busca">${ms.length} resultado${ms.length > 1 ? 's' : ''}${livres === 1 ? ' · Enter prescreve' : ''}</p>` + ms.map(m => itemMed(p, m, true)).join('')
          : '<p class="pend-aviso">Nada encontrado. Tente o princípio ativo, o nome comercial ou parte dele.</p>';
      } else {
        const feitas = D.MEDS.filter(m => p.rx[m.id]);
        if (feitas.length) h += '<h3>Prescrito neste atendimento</h3>' + feitas.map(m => itemMed(p, m)).join('');
        h += `<h3>Por grupo</h3>`;
        for (const cat of [...new Set(D.MEDS.map(m => m.c))]) {
          const ms = D.MEDS.filter(m => m.c === cat);
          const n = ms.filter(m => p.rx[m.id]).length;
          h += `<details class="grupo" data-cat="${esc(cat)}"${catAbertas.has(cat) ? ' open' : ''}><summary><b>${esc(cat)}</b><span>${ms.length} itens${n ? ` · ${n} prescrito${n > 1 ? 's' : ''}` : ''}</span></summary>${ms.map(m => itemMed(p, m)).join('')}</details>`;
        }
      }
    } else if (aba === 'conduta') {
      if (p.fin) {
        h += `<h3>Atendimento finalizado</h3><p>Diagnóstico: <b>${esc(p.dx)}</b><br>Destino: <b>${esc(D.DESTINOS[p.dest])}</b></p>`;
        if (p.fase === 'internado') h += `<p class="pend-aviso">Alta prevista da observação às ${U.hora(p.altaT)}.</p>`;
        if (p.fase === 'vaga') h += `<p class="pend-aviso">${p.ambPedida ? 'Vaga liberada, ambulância a caminho.' : 'Aguardando vaga na central de regulação.'} Você ainda pode prescrever e acompanhar.</p>`;
      } else {
        const pendEx = Object.keys(p.ex).filter(id => s.t < p.ex[id].pronto).map(id => U.EXA[id].n);
        const pendRx = Object.keys(p.rx).filter(id => p.aplic[id] == null).map(id => U.MED[id].n);
        h += '<h3>Diagnóstico principal</h3>' + p.dxOrd.map((d, i) => `<label class="opc"><input type="radio" name="f-dx" value="${i}"${p.dx === d ? ' checked' : ''}><span>${esc(d)}</span></label>`).join('');
        h += '<h3>Destino</h3>' + Object.keys(D.DESTINOS).map(k => `<label class="opc"><input type="radio" name="f-dest" value="${k}"${p.dest === k ? ' checked' : ''}><span>${esc(D.DESTINOS[k])}</span></label>`).join('');
        if (pendEx.length) h += `<p class="pend-aviso">Exames em andamento: ${esc(pendEx.join(', '))}. Dá para finalizar, mas você decide sem esses resultados.</p>`;
        if (pendRx.length) h += `<p class="pend-aviso">Medicação ainda não feita: ${esc(pendRx.join(', '))}.</p>`;
        h += `<div class="botoes"><button type="button" class="primario" data-acao="finalizar">Finalizar atendimento</button></div>`;
      }
    }
    corpo.innerHTML = h;
    const inp = $('#f-busca');
    if (inp) {
      const qual = inp.dataset.qual;
      inp.addEventListener('input', () => {
        busca[qual] = inp.value;
        const pos = inp.selectionStart;
        corpo.scrollTop = 0;
        renderCorpo();
        const i2 = $('#f-busca');
        i2.focus({ preventScroll: true });
        try { i2.setSelectionRange(pos, pos); } catch (e) { /* campo de busca sem seleção */ }
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Escape' && inp.value) {
          e.preventDefault();
          e.stopPropagation();
          inp.value = '';
          inp.dispatchEvent(new Event('input'));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          // Com um único item ainda não pedido na busca, Enter pede esse item.
          const bs = corpo.querySelectorAll(qual === 'prescricao' ? '[data-rx]' : '[data-ex]');
          if (bs.length === 1 && inp.value.trim()) {
            bs[0].click();
            // pronto para a próxima busca
            busca[qual] = '';
            renderCorpo();
            $('#f-busca').focus({ preventScroll: true });
          } else if (inp.value.trim()) U.Som.falha();
        }
      });
    }
  };
  const renderTudo = () => { if (fichaP) { renderCab(); renderCorpo(); } };
  U.renderFicha = renderTudo;
  // Atualização periódica (não mexe na aba com campo de busca em uso).
  U.atualizaFicha = () => {
    if (!fichaP) return;
    if (!S().pac.includes(fichaP)) { U.fechaFicha(true); return; }
    renderCab();
    if ((aba === 'exames' || aba === 'sinais' || aba === 'prescricao') && document.activeElement !== $('#f-busca')) {
      const y = $('#f-corpo').scrollTop;
      renderCorpo();
      $('#f-corpo').scrollTop = y;
    }
  };

  $('#f-abas').addEventListener('click', e => {
    const b = e.target.closest('[data-aba]');
    if (b) { U.abaFicha(b.dataset.aba); Som.clique(); }
  });
  // Lembra quais grupos da prescrição estão abertos (o evento toggle não borbulha).
  $('#f-corpo').addEventListener('toggle', e => {
    const d = e.target;
    if (!d.dataset || !d.dataset.cat) return;
    if (d.open) catAbertas.add(d.dataset.cat); else catAbertas.delete(d.dataset.cat);
  }, true);
  $('#f-abas').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const bs = [...document.querySelectorAll('#f-abas [data-aba]')];
    const i = bs.findIndex(b => b.dataset.aba === aba);
    const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length];
    aba = n.dataset.aba;
    renderTudo();
    n.focus();
    e.preventDefault();
  });
  $('#f-pe').addEventListener('click', e => { if (e.target.closest('[data-acao="fechar"]')) U.fechaFicha(); });
  $('#f-corpo').addEventListener('change', e => {
    const p = fichaP;
    if (!p) return;
    if (e.target.name === 'f-dx') p.dx = p.dxOrd[+e.target.value];
    if (e.target.name === 'f-dest') p.dest = e.target.value;
  });
  $('#f-corpo').addEventListener('click', e => {
    const p = fichaP, s = S();
    if (!p) return;
    const b = e.target.closest('button');
    if (!b) return;
    const y = $('#f-corpo').scrollTop;
    if (b.dataset.ef) {
      if (b.dataset.ef === '*') D.SISTEMAS.forEach(([k]) => { if (!p.ef.includes(k)) p.ef.push(k); });
      else if (!p.ef.includes(b.dataset.ef)) p.ef.push(b.dataset.ef);
      Som.clique();
    } else if (b.dataset.ex) {
      const e2 = U.EXA[b.dataset.ex];
      p.ex[e2.id] = { pedido: s.t, pronto: s.t + e2.t };
      Som.clique();
      // o exame pedido sobe para “Aguardando resultado”: o próximo da lista fica onde estava, sem pular
      const corpo = $('#f-corpo'), item = b.closest('.item');
      let viz = item && item.nextElementSibling;
      while (viz && !viz.querySelector('[data-ex]')) viz = viz.nextElementSibling;
      const ref = viz && viz.querySelector('[data-ex]').dataset.ex, topo0 = viz && viz.getBoundingClientRect().top;
      renderTudo();
      corpo.scrollTop = y;
      const viz2 = ref && corpo.querySelector(`[data-ex="${ref}"]`);
      if (viz2) corpo.scrollTop += viz2.closest('.item').getBoundingClientRect().top - topo0;
      return;
    } else if (b.dataset.rx || b.dataset.direto) {
      const id = b.dataset.rx || b.dataset.direto, c = caso(p), m = U.MED[id], direto = !!b.dataset.direto;
      const atraso = direto ? 0 : atrasoEnf(p, m);
      p.rx[id] = { presc: s.t, adm: s.t + atraso, med: direto };
      const a = c.antes && c.antes[id];
      if (a) {
        const ex = p.ex[a.ex];
        const ok = a.pronto ? ex && s.t >= ex.pronto : !!ex;
        if (!ok && !p.antesErro.includes(id)) p.antesErro.push(id);
      }
      Som.clique();
      if (atraso <= 0) {
        aplica(p, id);
        if (!direto && U.enfermagemVai) U.enfermagemVai(p);
      }
      // o tempo que você passou fazendo o procedimento
      if (direto && m.t) U.avancaRelogio(m.t);
    } else if (b.dataset.img) { abreVisor(p, b.dataset.img, +b.dataset.i); return; }
    else if (b.dataset.acao === 'finalizar') { finaliza(p); return; }
    else return;
    renderTudo();
    $('#f-corpo').scrollTop = y;
  });
})();
