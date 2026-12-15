/* Plantão na UPA — minijogo de reanimação cardiopulmonar (ACLS simplificado):
   ciclos de 2 min, compressões no ritmo, análise de ritmo, choque, adrenalina e amiodarona. */
(() => {
  'use strict';
  const U = window.UPA;
  if (!U || U.falhou) return;
  const $ = U.$, Som = U.Som, esc = U.esc;
  const CICLO = 12; // segundos reais por ciclo (representam 2 minutos)
  const MAX_CICLOS = 7;
  const PEROLA_AESP = 'AESP e assistolia não são chocáveis: RCP de alta qualidade e adrenalina 1 mg o quanto antes, repetida a cada 3–5 min. Procure e trate as causas reversíveis (5 H e 5 T): hipovolemia, hipóxia, H+ (acidose), hipo/hipercalemia, hipotermia; tensão no tórax (pneumotórax), tamponamento, toxinas, trombose pulmonar e trombose coronária.';
  let R = null;
  U.rcpAtivo = p => !!R && (!p || R.p === p);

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
  };

  U.abreRCP = p => {
    if (R) return;
    const c = U.CASO[p.caso];
    R = {
      p, ciclo: 1, fase: 'ritmo', t: 0, comps: [], amostras: 0, boas: 0, totAm: 0, totBoas: 0, choques: 0,
      adren: [], amio: 0, erros: [], acertos: 0, ritmo: p.pcr.ritmo, mostra: p.pcr.ritmo, rce: false, fim: false,
      drogaCiclo: {}, tmon: 0, mx: 0, my: 150, tAm: 0, tMet: 0, perola: p.pcr.ritmo === 'fv' ? U.CASO.pcr.perola : PEROLA_AESP, caso: c
    };
    $('#rcp-tit').textContent = `Código azul · ${p.nome}`;
    $('#rcp-sub').textContent = `${p.idade} anos · ${U.local(p)} · sem pulso central e sem respiração. Monitor conectado.`;
    $('#rcp-log').innerHTML = '';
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
      if (R.ciclo < 5) erro('Esforços encerrados cedo demais (menos de 10 minutos e sem avaliar causas reversíveis).');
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
    const base = ok ? 12 * q + 2 * r.acertos : 8 * q + r.acertos;
    const pts = Math.round(U.clamp(base - 5 * r.erros.length, 0, ok ? 30 : 15));
    U.fimRCP(r.p, ok, pts);
    const itens = [
      { t: `Compressões no alvo (100–120/min) em ${Math.round(q * 100)}% do tempo`, pts: Math.round(12 * q), cls: q >= 0.6 ? 'ok' : q >= 0.35 ? 'meio' : 'erro' },
      { t: `Choques: ${r.choques} · adrenalina: ${r.adren.length} dose(s) · amiodarona: ${r.amio}`, pts: 0, cls: 'meio' },
      { t: `Decisões corretas: ${r.acertos}`, pts: 0, cls: 'ok' },
      ...r.erros.map(e => ({ t: e, pts: -5, cls: 'erro' }))
    ];
    if (ok) itens.push({ t: 'Agora: estabilize, peça ECG e exames, e solicite vaga em UTI pela regulação.', pts: 0, cls: 'meio' });
    U.mostraResultado(ok ? 'Retorno da circulação!' : 'Óbito', `${r.p.nome} · ${ok ? 'RCE após ' + (r.ciclo - 1) + ' ciclo(s)' : 'reanimação sem sucesso'}`,
      pts, ok ? 'RCP eficaz' : 'Sem RCE', itens, r.perola, () => {}, U.refsDoCaso('pcr'));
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
