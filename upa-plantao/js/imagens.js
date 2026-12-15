/* Plantão na UPA — imagens dos exames.
   Só imagens reais de bancos didáticos (outros pacientes), com créditos e licenças: o catálogo
   e o mapa de vistas por caso estão em js/exames_reais.js (window.UPA_REAIS). Quando não há
   imagem real que combine com o achado do caso, o exame mostra só o laudo.
   Não depende do motor 3D: expõe window.UPA_IMG. */
window.UPA_IMG = (() => {
  'use strict';
  const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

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

  // ================================================================ qual imagem cada caso mostra
  // REAL[id] = { src, mini, tit, banco, autor, lic, licUrl, url, ach, orig }.
  // VISR[exame][caso] = lista de ids. Um caso listado com [] tem achado próprio sem imagem real: só laudo.
  // Casos não listados usam o exame normal: '_F' ou '_M' pelo sexo, senão '_'.
  const REAL = () => (window.UPA_REAIS && window.UPA_REAIS.IMG) || {};
  const VISR = () => (window.UPA_REAIS && window.UPA_REAIS.VIS) || {};
  const tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // Caso com img: 'outro' (ou { exame: 'outro' }) usa as vistas daquele caso; semImg: [exames] mostra só o laudo.
  const CASO = id => (window.UPA && window.UPA.CASO && window.UPA.CASO[id]) || null;
  const vistas = (caso, ex, sexo) => {
    const cs = CASO(caso);
    if (cs && cs.semImg && cs.semImg.includes(ex)) return [];
    const ali = cs && cs.img && (typeof cs.img === 'string' ? cs.img : cs.img[ex]);
    if (ali) caso = ali;
    const t = VISR()[ex];
    if (!t) return [];
    const L = tem(t, caso) ? t[caso] : t[sexo === 'F' ? '_F' : '_M'] || t._ || [];
    const R = REAL();
    return L.filter(id => tem(R, id)).map(id => ({ real: id, tit: R[id].tit }));
  };
  const imagem = (caso, ex, sexo, i) => {
    const v = vistas(caso, ex, sexo)[i];
    return v ? Object.assign({ real: true, id: v.real, ach: [] }, REAL()[v.real]) : null;
  };
  const miniatura = (caso, ex, sexo, i) => {
    const im = imagem(caso, ex, sexo, i);
    return im ? im.mini || im.src : '';
  };
  const temMini = miniatura;

  return { anota, vistas, imagem, miniatura, temMini };
})();
