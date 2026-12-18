/* Plantão na UPA — opinião de quem testou, no fim de cada plantão (e na pausa).
   Nada é gravado em servidor: o jogo monta uma mensagem com as notas, os comentários e o
   resumo do plantão, e a pessoa escolhe mandar pelo WhatsApp, por e-mail ou copiar o texto.
   Assim funciona no link do Claude, no GitHub Pages ou aberto direto do arquivo. */
(() => {
  'use strict';
  const U = window.UPA;
  const $ = s => document.querySelector(s);

  // Número de WhatsApp de quem recebe as opiniões, só dígitos com DDI e DDD (ex.: '5511999999999').
  // Vazio: o WhatsApp abre a lista de contatos e a pessoa escolhe para quem mandar.
  const WHATS = '5511974560632';
  // E-mail de quem recebe (opcional). Vazio: o programa de e-mail abre sem destinatário.
  const EMAIL = 'jean.ferrante@unifesp.br';

  const NOTAS = [['diversao', 'Diversão'], ['realismo', 'Realismo clínico'], ['aprendizado', 'Aprendizado'], ['controles', 'Controles e câmera']];
  const DIFIC = ['Muito fácil', 'Fácil', 'Na medida', 'Difícil', 'Muito difícil'];

  // Resumo do plantão que vai junto com a opinião (sem dado pessoal: só o jogo).
  const resumo = fim => {
    const s = U.S;
    if (!s || !s.st) return '';
    const atend = s.log.filter(l => l.conc !== 'Óbito' && l.conc !== 'Evasão');
    const media = atend.length ? Math.round(atend.reduce((a, l) => a + l.nota, 0) / atend.length) : 0;
    const ritmo = s.cfg && s.cfg.ritmo != null && U.nomeRitmo ? U.nomeRitmo(s.cfg.ritmo).toLowerCase() : 'normal';
    const apar = document.body.classList.contains('toque') ? 'celular ou tablet' : 'computador';
    const linhas = [`Plantão ${fim ? 'completo' : 'até as ' + U.hora(s.t)} · ${s.pontos} pontos · ${s.st.atend} atendimentos · nota média ${media} · ${s.st.obitos} óbitos · ${s.st.evasoes} evasões`,
      `Chegada de pacientes: ${ritmo} · ${apar}`];
    if (s.log.length) {
      let casos = s.log.map(l => `${l.dx} (${l.nota > 0 ? '+' : ''}${l.nota})`).join('; ');
      if (casos.length > 700) casos = casos.slice(0, 697) + '…';
      linhas.push('Casos: ' + casos);
    }
    return linhas.join('\n');
  };

  // Monta o formulário dentro de `caixa`. `fim`: true no fim do plantão, false na pausa.
  const monta = (caixa, fim) => {
    const id = 'op' + Math.random().toString(36).slice(2, 7);
    const segs = (nome, ops) => ops.map((t, i) => `<button type="button" class="seg" data-g="${nome}" data-v="${i + 1}" aria-pressed="false">${t}</button>`).join('');
    caixa.innerHTML = `<div class="opiniao">
      <h3>Sua opinião sobre o jogo</h3>
      <p class="op-sub">Leva 1 minuto e ajuda a melhorar o jogo. Nada é enviado sozinho: no fim você escolhe para quem mandar.</p>
      <label class="op-campo" for="${id}-nome">Nome ou apelido <small>(opcional)</small></label>
      <input id="${id}-nome" class="op-txt" type="text" maxlength="40" autocomplete="nickname">
      <div class="opcoes">
        ${NOTAS.map(([k, n]) => `<fieldset><legend>${n} <small>(1 = ruim, 5 = ótimo)</small></legend>${segs(k, ['1', '2', '3', '4', '5'])}</fieldset>`).join('')}
        <fieldset><legend>Dificuldade</legend>${segs('dific', DIFIC)}</fieldset>
      </div>
      <label class="op-campo" for="${id}-bom">O que você mais gostou?</label>
      <textarea id="${id}-bom" class="op-txt" rows="2" maxlength="600"></textarea>
      <label class="op-campo" for="${id}-melhor">O que melhorar? Achou algum erro em caso, remédio, exame ou imagem?</label>
      <textarea id="${id}-melhor" class="op-txt" rows="3" maxlength="1000"></textarea>
      <div class="botoes op-env">
        <a class="primario op-whats" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>
        <button type="button" class="secundario op-copia">Copiar texto</button>
        <a class="secundario op-mail" target="_blank" rel="noopener">E-mail</a>
      </div>
      <p class="op-status" role="status" aria-live="polite"></p>
      <textarea class="op-texto" rows="6" readonly hidden aria-label="Texto da sua opinião"></textarea>
    </div>`;
    const val = {};
    const texto = () => {
      const nome = $(`#${id}-nome`).value.trim(), bom = $(`#${id}-bom`).value.trim(), melhor = $(`#${id}-melhor`).value.trim();
      const notas = NOTAS.filter(([k]) => val[k]).map(([k, n]) => `${n}: ${val[k]}/5`).join(' · ');
      const corpo = ['Opinião · Plantão na UPA', nome ? 'De: ' + nome : '', notas, val.dific ? 'Dificuldade: ' + DIFIC[val.dific - 1].toLowerCase() : '',
        bom ? 'Gostou: ' + bom : '', melhor ? 'Melhorar: ' + melhor : ''].filter(Boolean).join('\n');
      const r = resumo(fim);
      return r ? corpo + '\n\n' + r : corpo;
    };
    const vazio = () => !Object.keys(val).length && !$(`#${id}-bom`).value.trim() && !$(`#${id}-melhor`).value.trim();
    const atualiza = () => {
      const t = texto();
      caixa.querySelector('.op-whats').href = `https://wa.me/${WHATS}?text=${encodeURIComponent(t)}`;
      caixa.querySelector('.op-mail').href = `mailto:${EMAIL}?subject=${encodeURIComponent('Opinião sobre o Plantão na UPA')}&body=${encodeURIComponent(t)}`;
      const ta = caixa.querySelector('.op-texto');
      if (!ta.hidden) ta.value = t;
    };
    const status = msg => { caixa.querySelector('.op-status').textContent = msg; };
    caixa.addEventListener('click', e => {
      const b = e.target.closest('button.seg');
      if (b) {
        const g = b.dataset.g, v = +b.dataset.v;
        val[g] = val[g] === v ? undefined : v;
        if (val[g] === undefined) delete val[g];
        caixa.querySelectorAll(`button.seg[data-g="${g}"]`).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.v === val[g])));
        atualiza();
        return;
      }
      const env = e.target.closest('.op-whats, .op-mail');
      if (env) {
        if (vazio()) { e.preventDefault(); status('Dê pelo menos uma nota ou escreva um comentário antes de enviar.'); return; }
        atualiza();
        status(env.classList.contains('op-whats') ? 'Abrindo o WhatsApp: escolha a conversa e envie. Obrigado!' : 'Abrindo o e-mail. Obrigado!');
        return;
      }
      if (e.target.closest('.op-copia')) {
        if (vazio()) { status('Dê pelo menos uma nota ou escreva um comentário antes de copiar.'); return; }
        const t = texto(), ta = caixa.querySelector('.op-texto');
        const mostra = () => { ta.hidden = false; ta.value = t; ta.focus(); ta.select(); };
        const ok = () => status('Texto copiado. Cole na conversa com quem te mandou o jogo. Obrigado!');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(t).then(ok, () => { mostra(); status(document.execCommand && document.execCommand('copy') ? 'Texto copiado. Obrigado!' : 'Selecione o texto abaixo e copie.'); });
        } else { mostra(); status(document.execCommand && document.execCommand('copy') ? 'Texto copiado. Obrigado!' : 'Selecione o texto abaixo e copie.'); }
      }
    });
    caixa.addEventListener('input', atualiza);
    atualiza();
  };

  // Modal da pausa: a mesma opinião, com o plantão até aqui.
  U.abreOpiniao = () => {
    const m = $('#opiniao');
    monta($('#op-caixa'), false);
    m.hidden = false;
    setTimeout(() => { const b = m.querySelector('.seg'); if (b) b.focus(); }, 40);
  };
  U.fechaOpiniao = () => {
    $('#opiniao').hidden = true;
    const b = $('#p-opiniao');
    if (b && !$('#pausa').hidden) b.focus();
  };
  U.opiniaoAberta = () => !$('#opiniao').hidden;
  // Fim do plantão: o formulário já vem aberto na passagem de plantão.
  U.opiniaoNoFim = () => monta($('#fim-op'), true);
  U.textoResumoPlantao = resumo;

  $('#op-fechar').addEventListener('click', () => U.fechaOpiniao());
  $('#p-opiniao').addEventListener('click', () => U.abreOpiniao());
})();
