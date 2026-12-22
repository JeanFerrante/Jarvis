/* Plantão na UPA — minijogo de reanimação cardiopulmonar (ACLS simplificado):
   ciclos de 2 min, compressões no ritmo, análise de ritmo, choque, adrenalina e amiodarona,
   e a busca e correção das causas reversíveis (5 H e 5 T, dados em js/causas_pcr.js). */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const $ = U.$, Som = U.Som, esc = U.esc;
  const CICLO = 12; // segundos reais por ciclo (representam 2 minutos)
  const MAX_CICLOS = 7;
  const PEROLA_AESP = 'AESP e assistolia não são chocáveis: RCP de alta qualidade e adrenalina 1 mg o quanto antes, repetida a cada 3–5 min. Procure e trate as causas reversíveis (5 H e 5 T): hipovolemia, hipóxia, H+ (acidose), hipo/hipercalemia, hipotermia; tensão no tórax (pneumotórax), tamponamento, toxinas, trombose pulmonar e trombose coronária.';
  const CZ = window.UPA_CAUSAS;
  const ACAO = Object.fromEntries(CZ.acoes.map(a => [a.id, a]));
  let R = null;
  U.rcpAtivo = p => !!R && (!p || R.p === p);
  const virg = x => String(x).replace('.', ',');
  const num = (txt, re) => { const m = re.exec(txt || ''); return m ? parseFloat(m[1].replace(',', '.')) : null; };

  const mon = $('#rcp-mon'), mg = mon.getContext('2d');
  const log = (t, cls) => {
    const el = $('#rcp-log');
    el.insertAdjacentHTML('afterbegin', `<p${cls ? ` style="color:${cls}"` : ''}>${esc(t)}</p>`);
  };
  const erro = t => { R.erros.push(t); log('✕ ' + t, '#ff8a8a'); Som.falha(); };
  const acerto = () => { R.acertos++; };

  const botoes = () => {
    const bs = $('#rcp-bts');
    const ritmo = R.fase === 'ritmo' && !R.fim;
    bs.querySelector('[data-r="choque"]').disabled = !ritmo;
    bs.querySelector('[data-r="semchoque"]').disabled = !ritmo;
    bs.querySelector('[data-r="adrenalina"]').disabled = R.fase !== 'rcp' || R.drogaCiclo.adren || R.fim;
    bs.querySelector('[data-r="amiodarona"]').disabled = R.fase !== 'rcp' || R.drogaCiclo.amio || R.fim;
    bs.querySelector('[data-r="encerrar"]').disabled = R.fim;
    $('#rcp-comp').disabled = R.fase !== 'rcp' || R.fim;
    $('#rcp-ciclo').textContent = Math.min(R.ciclo, MAX_CICLOS);
    // POCUS só na pausa de análise do ritmo (menos de 10 s sem compressão)
    const pocus = $('#rcp-causas [data-i="pocus"]');
    pocus.disabled = R.fim || R.fase !== 'ritmo' || R.inv.pocus;
    pocus.title = R.fase !== 'ritmo' && !R.inv.pocus ? 'O ultrassom é feito na pausa para checar o ritmo' : '';
    $('#rcp-causas [data-i="gaso"]').disabled = R.fim || R.inv.gaso;
    for (const b of document.querySelectorAll('#rcp-causas [data-a]')) {
      b.disabled = R.fim || !!R.feito[b.dataset.a];
      b.setAttribute('aria-pressed', R.feito[b.dataset.a] ? 'true' : 'false');
    }
  };

  // ---------------------------------------------------------------- causas reversíveis (5 H e 5 T)
  // Painel montado uma vez: cada causa com o(s) botão(ões) que a corrigem.
  (() => {
    const linha = id => {
      const c = CZ.causas[id];
      const bts = CZ.acoes.filter(a => a.c === id).map(a => `<button type="button" data-a="${a.id}" aria-pressed="false">${esc(a.b)}</button>`).join('');
      return `<div class="c5"><span>${esc(c.n)}</span><div>${bts}</div></div>`;
    };
    const grupo = g => Object.keys(CZ.causas).filter(id => CZ.causas[id].g === g).map(linha).join('');
    $('#rcp-5').innerHTML = `<div><h4>5 H</h4>${grupo('H')}</div><div><h4>5 T</h4>${grupo('T')}</div>`;
  })();
  const achado = (tit, txt) => {
    const el = $('#rcp-achados');
    el.hidden = false;
    el.insertAdjacentHTML('beforeend', `<p><b>${esc(tit)}:</b> ${esc(txt)}</p>`);
  };
  // Achados do ultrassom na pausa: pela causa principal do caso (ou o texto próprio do caso).
  const textoPocus = () => {
    const k = R.cfg, c0 = k.c[0];
    if (k.pocus) return k.pocus;
    if (R.ritmo === 'fv') return CZ.POCUS.fv;
    return CZ.POCUS[c0] || CZ.POCUS.nada;
  };
  // Gasometria e eletrólitos à beira do leito, montados a partir dos exames do caso e da causa.
  const textoGaso = () => {
    const c = R.caso, k = R.cfg, hip = k.c[0] === 'hipoxia';
    const ph = Math.max(6.85, (num(c.ex.gaso, /pH\s*([\d,.]+)/) ?? 7.32) - 0.1);
    const hco3 = Math.max(4, Math.round((num(c.ex.gaso, /HCO₃\s*([\d,.]+)/) ?? 22) - 5));
    const kk = k.k ?? num(c.ex.bioq, /\bK\s*([\d,.]+)/) ?? 4.3;
    const glic = k.glic ?? num(c.ex.bioq, /Glicose\s*([\d.]+)/) ?? c.sv.hgt ?? 128;
    const mg = num(c.ex.bioq, /Mg\s*([\d,.]+)/);
    const cohb = /Carboxi-hemoglobina\s*([\d,]+%)/.exec(c.ex.gaso || '');
    return [`pH ${virg(ph.toFixed(2))}`, `pCO₂ ${hip ? 74 : 48} mmHg`, `pO₂ ${hip ? 41 : 86} mmHg`, `HCO₃ ${hco3} mEq/L`, 'lactato 9,4 mmol/L',
      `K ${virg(kk.toFixed(1))} mEq/L`, ...(mg != null ? [`Mg ${virg(mg.toFixed(1))} mg/dL`] : []), `Hb ${k.hb || '13,2 g/dL'}`, `glicose ${Math.round(glic)} mg/dL`,
      ...(cohb ? [`carboxi-hemoglobina ${cohb[1]}`] : [])].join(' · ');
  };
  const historia = (p, c) => {
    const h = c.resumo ? c.resumo[0].toUpperCase() + c.resumo.slice(1) + '.' : (c.hda.split(/(?<=\.)\s/)[0] || c.hda);
    return `História: ${h} Antecedentes: ${c.ant} Em uso: ${c.uso} Temperatura antes da parada: ${virg(c.sv.t ?? 36.5)} °C.`;
  };
  $('#rcp-causas').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !R || b.disabled) return;
    Som.clique();
    if (b.dataset.i === 'pocus') {
      R.inv.pocus = true;
      acerto();
      achado('POCUS na pausa', textoPocus());
      log('Ultrassom na pausa, em menos de 10 s: achados no quadro das causas.');
    } else if (b.dataset.i === 'gaso') {
      R.inv.gaso = true;
      acerto();
      achado('Gasometria e eletrólitos', textoGaso());
      log('Gasometria e eletrólitos à beira do leito: resultado no quadro das causas.');
    } else if (b.dataset.a) {
      const a = ACAO[b.dataset.a], k = R.cfg;
      R.feito[a.id] = R.ciclo;
      log(a.log);
      if (k.t.includes(a.id)) {
        // corrige uma causa do caso: o efeito aparece na próxima checagem de ritmo
        if (!R.tratou.includes(a.id)) R.tratou.push(a.id);
        acerto();
      } else if (a.dano && !k.neutro.includes(a.id)) {
        if (a.id === 'trombolise' && k.sangra) erro('Trombolítico com sangramento ativo, AVC hemorrágico ou dissecção de aorta: contraindicação absoluta.');
        else erro(a.dano);
      } else if (a.id !== 'via') R.semIndic.push(a.id);
    }
    botoes();
  });

  U.abreRCP = p => {
    if (R) return;
    const c = U.CASO[p.caso];
    R = {
      p, ciclo: 1, fase: 'ritmo', t: 0, comps: [], amostras: 0, boas: 0, totAm: 0, totBoas: 0, choques: 0,
      adren: [], amio: 0, erros: [], acertos: 0, ritmo: p.pcr.ritmo, mostra: p.pcr.ritmo, rce: false, fim: false,
      drogaCiclo: {}, tmon: 0, mx: 0, my: 150, tAm: 0, tMet: 0, perola: p.pcr.ritmo === 'fv' ? U.CASO.pcr.perola : PEROLA_AESP, caso: c,
      cfg: CZ.deCaso(c.id), inv: {}, feito: {}, tratou: [], semIndic: []
    };
    $('#rcp-tit').textContent = `Código azul · ${p.nome}`;
    $('#rcp-sub').textContent = `${p.idade} anos · ${U.local(p)} · sem pulso central e sem respiração. Monitor conectado.`;
    $('#rcp-log').innerHTML = '';
    $('#rcp-ctx').textContent = historia(p, c);
    $('#rcp-achados').innerHTML = '';
    $('#rcp-achados').hidden = true;
    mg.fillStyle = '#040806';
    mg.fillRect(0, 0, 1200, 300);
    $('#rcp').hidden = false;
    U.Som.alerta();
    analisa(true);
    botoes();
    setTimeout(() => { const b = $('#rcp-bts [data-r="choque"]'); if (b) b.focus(); }, 40);
  };

  // Checagem de ritmo ao fim de cada ciclo (ou no início).
  const analisa = inicio => {
    R.fase = 'ritmo';
    R.drogaCiclo = {};
    if (!inicio) {
      const q = R.amostras ? R.boas / R.amostras : 0;
      log(`Fim do ciclo ${R.ciclo}: compressões no alvo em ${Math.round(q * 100)}% do tempo.`);
      let chance = 0;
      if (R.ritmo === 'fv') {
        if (R.choques >= 2 && q >= 0.4) {
          chance = 0.2 + (R.adren.length ? 0.15 : 0) + (R.amio ? 0.15 : 0) + 0.25 * q;
          if (R.ciclo >= 4 && !R.erros.length && q >= 0.5) chance = Math.max(chance, 0.8);
        }
      } else if (R.adren.length && q >= 0.4) {
        chance = 0.25 + 0.3 * q + (R.adren.length >= 2 ? 0.15 : 0);
        if (R.ciclo >= 4 && !R.erros.length) chance = Math.max(chance, 0.75);
      } else chance = 0.03;
      // Causa reversível: corrigida, ajuda; decisiva e sem correção, o retorno é improvável.
      const k = R.cfg;
      if (k.c.length && R.tratou.length && chance > 0.03) {
        chance = Math.min(0.95, chance + (k.d ? 0.25 : 0.1));
        if (k.d && R.ciclo >= 3 && q >= 0.5) chance = Math.max(chance, 0.8);
      } else if (k.c.length && k.d) chance = Math.min(chance, 0.06);
      R.ciclo++;
      U.avancaRelogio && U.avancaRelogio(2);
      if (Math.random() < chance) {
        R.rce = true;
        R.mostra = 'sinus';
        log('Ritmo organizado e pulso central palpável: RETORNO DA CIRCULAÇÃO ESPONTÂNEA!', '#4fd18b');
        Som.sucesso();
        R.fim = true;
        botoes();
        setTimeout(() => fim(true), 2200);
        return;
      }
      if (R.ciclo > MAX_CICLOS) {
        log('Sem retorno da circulação após cerca de 14 minutos de reanimação.', '#ff8a8a');
        R.fim = true;
        botoes();
        setTimeout(() => fim(false), 1800);
        return;
      }
    }
    R.mostra = R.ritmo;
    log(R.ritmo === 'fv' ? 'Pausa para análise: traçado caótico, sem complexos QRS identificáveis. Pulso ausente.' : 'Pausa para análise: complexos organizados no monitor, mas sem pulso central.');
    Som.bip(true);
    botoes();
  };
  const iniciaCiclo = () => {
    R.fase = 'rcp';
    R.t = 0;
    R.amostras = 0;
    R.boas = 0;
    R.comps = [];
    log(`Ciclo ${R.ciclo}: compressões! Mantenha 100 a 120 por minuto.`);
    botoes();
    setTimeout(() => { const b = $('#rcp-comp'); if (b && !b.disabled) b.focus(); }, 30);
  };

  U.rcpComprime = () => {
    if (!R || R.fase !== 'rcp' || R.fim) return;
    const now = performance.now() / 1000;
    R.comps.push(now);
    if (R.comps.length > 6) R.comps.shift();
    R.ultComp = now;
    Som.compressao();
    const b = $('#rcp-comp');
    b.classList.add('bate');
    setTimeout(() => b.classList.remove('bate'), 70);
  };
  const freq = () => {
    if (!R.comps.length) return 0;
    const now = performance.now() / 1000;
    if (now - R.comps[R.comps.length - 1] > 1.3) return 0;
    if (R.comps.length < 3) return 0;
    const n = R.comps.length - 1;
    return Math.round((60 * n) / (R.comps[R.comps.length - 1] - R.comps[0]));
  };

  $('#rcp-comp').addEventListener('pointerdown', e => { e.preventDefault(); U.rcpComprime(); });
  $('#rcp-comp').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); U.rcpComprime(); } });
  $('#rcp-bts').addEventListener('click', e => {
    const b = e.target.closest('[data-r]');
    if (!b || !R || b.disabled) return;
    const r = b.dataset.r, fv = R.ritmo === 'fv';
    if (r === 'choque') {
      Som.choque();
      R.choques++;
      if (fv) { acerto(); log(`Choque ${R.choques} (200 J bifásico). Retome as compressões imediatamente.`, '#ffd34d'); }
      else erro('Choque em ritmo não chocável: AESP e assistolia não respondem à desfibrilação.');
      iniciaCiclo();
    } else if (r === 'semchoque') {
      if (fv) erro('FV é ritmo chocável: o choque deveria ter sido aplicado.');
      else { acerto(); log('Ritmo não chocável: RCP retomada sem choque.'); }
      iniciaCiclo();
    } else if (r === 'adrenalina') {
      const ult = R.adren[R.adren.length - 1];
      if (ult != null && R.ciclo - ult < 2) erro('Adrenalina repetida antes de 3 minutos (o intervalo é de 3 a 5 min).');
      else if (fv && R.choques < 2) erro('Na FV, a adrenalina entra depois do 2º choque.');
      else acerto();
      R.adren.push(R.ciclo);
      R.drogaCiclo.adren = true;
      log('Adrenalina 1 mg EV, seguida de 20 mL de soro e elevação do membro.');
      Som.clique();
    } else if (r === 'amiodarona') {
      if (!fv) erro('Amiodarona é para FV/TV sem pulso refratária, não para ritmo não chocável.');
      else if (R.choques < 3) erro('Amiodarona entra após o 3º choque.');
      else if (R.amio >= 2) erro('Dose máxima de amiodarona já feita (300 + 150 mg).');
      else acerto();
      R.amio++;
      R.drogaCiclo.amio = true;
      log(`Amiodarona ${R.amio === 1 ? '300' : '150'} mg EV em bolus.`);
      Som.clique();
    } else if (r === 'encerrar') {
      if (R.ciclo < 5) erro(`Esforços encerrados cedo demais (menos de 10 minutos${R.inv.pocus || R.inv.gaso || R.tratou.length ? '' : ' e sem procurar as causas reversíveis'}).`);
      R.fim = true;
      botoes();
      log('Esforços de reanimação encerrados.');
      setTimeout(() => fim(false), 900);
    }
    botoes();
  });

  const fim = ok => {
    if (!R) return;
    const r = R;
    R = null;
    $('#rcp').hidden = true;
    const q = r.totAm ? r.totBoas / r.totAm : 0;
    // Nota da reanimação de 0 a 100 (até 50 sem retorno da circulação). No total do plantão ela vale
    // até 30 pontos (até 15 sem RCE), para a parada nunca render mais do que tratar o paciente a tempo.
    const F = 100 / 30, pf = v => Math.round(v * F);
    const comp = (ok ? 12 : 8) * q, dec = (ok ? 2 : 1) * r.acertos;
    const base = comp + dec;
    // causas reversíveis: o que era, o que foi corrigido e o que ficou faltando
    const k = r.cfg, nomeC = id => CZ.causas[id].n;
    const corrigidas = [...new Set(r.tratou.map(id => ACAO[id].c))];
    const faltam = k.c.filter(id => !corrigidas.includes(id));
    const itCausa = [];
    let ptsCausa = 0;
    if (!k.c.length) itCausa.push({ t: 'Sem causa reversível evidente neste paciente: o que muda o desfecho é RCP de alta qualidade e adrenalina precoce.', pts: 0, cls: 'meio', k: 'causa' });
    else if (corrigidas.length) {
      ptsCausa = 4;
      itCausa.push({ t: `Causa reversível corrigida: ${corrigidas.map(nomeC).join(' e ')} (${r.tratou.map(id => ACAO[id].b).join(', ')})`, pts: pf(4), cls: 'ok', k: 'causa' });
      if (faltam.length) itCausa.push({ t: `Também pesava: ${faltam.map(id => `${nomeC(id)}, que se corrige com ${CZ.causas[id].trat}`).join('; ')}.`, pts: 0, cls: 'meio', k: 'causa' });
    } else {
      ptsCausa = -4;
      itCausa.push({ t: `Causa reversível não corrigida: ${k.c.map(nomeC).join(' e ')}. Correção: ${k.c.map(id => CZ.causas[id].trat).join('; ')}.`, pts: pf(-4), cls: 'erro', k: 'causa' });
    }
    if (r.inv.pocus || r.inv.gaso) itCausa.push({ t: `Procurou a causa: ${[r.inv.pocus && 'POCUS na pausa', r.inv.gaso && 'gasometria e eletrólitos'].filter(Boolean).join(' e ')}`, pts: 0, cls: 'ok', k: 'causa' });
    const semIndic = r.semIndic.map(id => ({ t: `Tratamento sem indicação neste paciente: ${ACAO[id].b} (tratar às cegas atrasa o que importa)`, pts: pf(-2), cls: 'meio', k: 'causa' }));
    const nota = Math.round(U.clamp((base + ptsCausa - 2 * semIndic.length - 5 * r.erros.length) * F, 0, ok ? 100 : 50));
    const pts = Math.round(nota * 0.3);
    U.fimRCP(r.p, ok, pts);
    const itens = [
      { t: `Compressões no alvo (100–120/min) em ${Math.round(q * 100)}% do tempo`, pts: pf(comp), cls: q >= 0.6 ? 'ok' : q >= 0.35 ? 'meio' : 'erro', k: 'comp' },
      { t: `Choques: ${r.choques} · adrenalina: ${r.adren.length} dose(s) · amiodarona: ${r.amio}`, pts: 0, cls: 'meio' },
      { t: `Decisões corretas: ${r.acertos}`, pts: pf(dec), cls: 'ok', k: 'decisoes', a: r.acertos, n: r.acertos + r.erros.length },
      ...itCausa,
      ...semIndic,
      ...r.erros.map(e => ({ t: e, pts: pf(-5), cls: 'erro', k: 'rcp' }))
    ];
    if (!ok) itens.push({ t: 'Sem retorno da circulação, a nota da reanimação vai até 50.', pts: 0, cls: 'meio' });
    itens.push({ t: `No total do plantão, a reanimação vale até ${ok ? 30 : 15} pontos: esta somou ${pts}.`, pts: 0, cls: 'meio' });
    if (ok) itens.push({ t: 'Agora: estabilize, peça ECG e exames, e solicite vaga em UTI pela regulação.', pts: 0, cls: 'meio' });
    let perola = r.perola + ` Neste paciente: ${k.por}.`;
    if (k.c.length) perola += ` Correção: ${CZ.causas[k.c[0]].trat}.`;
    if (k.gestante) perola += ' Na gestante, desloque o útero manualmente para a esquerda durante a RCP e, sem retorno da circulação em 4 a 5 min, prepare a cesárea perimortem.';
    const s = U.S;
    if (s) (s.rcps || (s.rcps = [])).push({ nome: r.p.nome, idade: r.p.idade, cor: r.p.cor, caso: r.caso.id, dx: r.caso.dx, ritmo: r.ritmo, ok, nota, pts, ciclos: r.ciclo - (ok ? 1 : 0), itens, perola, causas: k.c.map(nomeC), t: s.t });
    U.mostraResultado(ok ? 'Retorno da circulação!' : 'Óbito', `${r.p.nome} · ${ok ? 'RCE após ' + (r.ciclo - 1) + ' ciclo(s)' : 'reanimação sem sucesso'}`,
      nota, ok ? 'RCP eficaz' : 'Sem RCE', itens, perola, () => {}, U.refsDoCaso('pcr'));
  };

  // ---------------------------------------------------------------- monitor e relógio do ciclo
  const ecg = f => {
    f %= 1;
    if (f < 0.1) return Math.sin((f / 0.1) * Math.PI) * 0.1;
    if (f < 0.16) return 0;
    if (f < 0.18) return -0.15;
    if (f < 0.21) return 1;
    if (f < 0.24) return -0.3;
    if (f < 0.36) return 0;
    if (f < 0.5) return Math.sin(((f - 0.36) / 0.14) * Math.PI) * 0.25;
    return 0;
  };
  const aesp = f => {
    f %= 1;
    if (f < 0.08) return Math.sin((f / 0.08) * Math.PI) * 0.5;
    if (f < 0.16) return -Math.sin(((f - 0.08) / 0.08) * Math.PI) * 0.25;
    if (f < 0.4) return Math.sin(((f - 0.16) / 0.24) * Math.PI) * 0.12;
    return 0;
  };
  const valor = t => {
    let v = 0;
    if (R.mostra === 'fv') v = 0.32 * Math.sin(2 * Math.PI * 4.6 * t) + 0.22 * Math.sin(2 * Math.PI * 6.7 * t + 1.3) + 0.14 * Math.sin(2 * Math.PI * 2.3 * t + 2.1);
    else if (R.mostra === 'aesp') v = aesp(t * 0.75);
    else if (R.mostra === 'sinus') v = ecg(t * 1.6);
    if (R.fase === 'rcp' && R.ultComp) {
      const d = performance.now() / 1000 - R.ultComp;
      if (d < 0.5) v += Math.sin(Math.min(1, d / 0.25) * Math.PI) * 0.9;
    }
    return v + (Math.random() - 0.5) * 0.03;
  };
  U.rcpTick = dt => {
    if (!R) return;
    // monitor
    const passo = 240 * dt;
    const n = Math.max(1, Math.round(passo));
    for (let i = 0; i < n; i++) {
      R.tmon += dt / n;
      mg.fillStyle = '#040806';
      mg.fillRect(R.mx + 1, 0, 14, 300);
      const y = 150 - valor(R.tmon) * 110;
      mg.strokeStyle = '#38ff7a';
      mg.lineWidth = 3;
      mg.beginPath();
      mg.moveTo(R.mx, R.my);
      R.mx += 1;
      if (R.mx > 1200) { R.mx = 0; mg.moveTo(0, y); }
      mg.lineTo(R.mx, y);
      mg.stroke();
      R.my = y;
    }
    // ciclo
    const f = freq();
    $('#rcp-freq').textContent = f || '—';
    $('#rcp-ponteiro').style.left = `${U.clamp(((f || 60) - 60) / 100, 0, 1) * 100}%`;
    R.tMet += dt;
    const met = R.tMet % (60 / 110) < 0.12;
    $('#rcp-metro').classList.toggle('on', met && R.fase === 'rcp');
    if (R.fase !== 'rcp' || R.fim) {
      $('#rcp-tempo').textContent = R.fase === 'ritmo' ? 'análise' : '—';
      return;
    }
    R.t += dt;
    R.tAm += dt;
    if (R.tAm >= 0.25) {
      R.tAm = 0;
      R.amostras++;
      R.totAm++;
      if (f >= 98 && f <= 124) { R.boas++; R.totBoas++; }
    }
    const rest = Math.max(0, CICLO - R.t);
    const seg = Math.ceil((rest / CICLO) * 120);
    $('#rcp-tempo').textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
    if (R.t >= CICLO) analisa(false);
  };
  $('#rcp-alvo').style.left = '40%';
  $('#rcp-alvo').style.width = '20%';
})();
