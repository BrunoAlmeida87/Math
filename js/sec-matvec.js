/* 2. Matriz × vetor */
(function () {
  'use strict';

  window.initMatVec = function () {
    let x = [1.5, 1];
    const tg = (id) => $(id).checked;

    const plane = new Plane($('cv-mv'), {
      range: 5,
      onDraw(p) {
        const A = Store.A;
        p.baseGrid();
        if (tg('tg-mv-grid')) p.grid(A, { color: 'rgba(96,140,255,0.28)', axisColor: 'rgba(170,195,255,0.55)' });
        const a1 = LA.col(A, 0), a2 = LA.col(A, 1);
        const s1 = [a1[0] * x[0], a1[1] * x[0]];
        const s2 = [a2[0] * x[1], a2[1] * x[1]];
        const ax = [s1[0] + s2[0], s1[1] + s2[1]];

        if (tg('tg-mv-par')) {
          p.polygon([[0, 0], s1, ax, s2], 'rgba(255,159,67,0.08)', null);
          p.line(s2, ax, 'rgba(61,220,132,0.5)', 1.5, [5, 5]);
          p.arrow(s2, 'rgba(255,92,108,0.45)', { width: 2, dash: [5, 5] });
        }
        if (tg('tg-mv-in')) {
          // mesmo caminho na grade original: x1·î depois x2·ĵ
          p.polyline([[0, 0], [x[0], 0], x], 'rgba(255,209,102,0.45)', 2, [3, 4]);
          p.dot([x[0], 0], 'rgba(255,209,102,0.6)', 3);
        }
        // colunas de A (unitárias)
        p.arrow(a1, 'rgba(61,220,132,0.55)', { width: 2.5, label: 'col₁', labelOffset: [6, 16] });
        p.arrow(a2, 'rgba(255,92,108,0.55)', { width: 2.5, label: 'col₂', labelOffset: [6, 16] });
        // x de entrada
        p.arrow(x, COLORS.x, { width: 3, dash: [6, 5], label: `x = (${fmt(x[0], 1)}, ${fmt(x[1], 1)})`, labelOffset: [8, 18] });
        // caminho x1·col1 + x2·col2
        p.arrow(s1, COLORS.i, { width: 4, label: `${fmt(x[0], 1)}·col₁` });
        p.arrow(s2, COLORS.j, { width: 4, from: s1, label: `${fmt(x[1], 1)}·col₂` });
        p.arrow(ax, COLORS.ax, { width: 4.5, glow: 'rgba(255,159,67,0.6)', label: `Ax = (${fmt(ax[0])}, ${fmt(ax[1])})`, labelOffset: [10, -12] });
      }
    });

    plane.addHandle({ color: COLORS.x, get: () => x, set: (w) => { x = w; sync(); } });
    plane.addHandle({
      color: COLORS.i, get: () => LA.col(Store.A, 0),
      set: (w) => { const A = LA.clone(Store.A); A[0][0] = w[0]; A[1][0] = w[1]; Store.set(A, 'mv'); }
    });
    plane.addHandle({
      color: COLORS.j, get: () => LA.col(Store.A, 1),
      set: (w) => { const A = LA.clone(Store.A); A[0][1] = w[0]; A[1][1] = w[1]; Store.set(A, 'mv'); }
    });

    const ed = matrixEditor($('ed-mv'), () => Store.A, (A) => Store.set(A, 'mv'), { name: 'A' });
    presetButtons($('pre-mv'), (M) => Store.set(M, 'mv'));

    const ix1 = $('mv-x1'), ix2 = $('mv-x2');
    [ix1, ix2].forEach((inp, k) => inp.addEventListener('input', () => {
      const v = parseFloat(inp.value); if (isNaN(v)) return;
      x = k ? [x[0], v] : [v, x[1]];
      sync(true);
    }));
    document.querySelectorAll('#sec-matriz-vetor .toggles input').forEach(i => i.addEventListener('change', () => plane.request()));

    function sync(fromInput) {
      if (!fromInput || document.activeElement !== ix1) ix1.value = x[0];
      if (!fromInput || document.activeElement !== ix2) ix2.value = x[1];
      info();
      plane.request();
    }

    function info() {
      const A = Store.A;
      const [[a, b], [c, d]] = A;
      const ax = LA.apply(A, x);
      const X1 = fmt(x[0]), X2 = fmt(x[1]);
      $('info-mv').innerHTML = `
        <div><b>Visão por colunas</b></div>
        <div class="eq">${matHTML(A, { colorCols: true })}${vecHTML(x)} = <span class="tx">${X1}</span>${vecHTML([a, c], { cls: 'ti-m' })} + <span class="tx">${X2}</span>${vecHTML([b, d])}</div>
        <div class="eq">= ${vecHTML([a * x[0], c * x[0]])} + ${vecHTML([b * x[1], d * x[1]])} = <span class="tax">${vecHTML(ax)}</span></div>
        <div style="margin-top:6px"><b>Visão por linhas</b> (produto escalar)</div>
        <div class="note">linha 1 · x = ${fmt(a)}·${X1} + ${fmt(b)}·${X2} = <b class="tax">${fmt(ax[0])}</b></div>
        <div class="note">linha 2 · x = ${fmt(c)}·${X1} + ${fmt(d)}·${X2} = <b class="tax">${fmt(ax[1])}</b></div>
        <div class="kv" style="margin-top:6px"><span>|x| → |Ax|</span><b>${fmt(LA.norm(x))} → ${fmt(LA.norm(ax))}</b></div>`;
    }

    Store.subscribe(() => { ed.update(); info(); plane.request(); });
    sync();
  };
})();
