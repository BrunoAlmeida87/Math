/* 1. Transformações lineares (playground principal) */
(function () {
  'use strict';

  function eigText(A) {
    const e = LA.eig(A);
    if (e.type === 'complex') return `${fmt(e.re)} ± ${fmt(e.im)}i <span class="note">(complexos: gira)</span>`;
    if (e.type === 'scalar') return `${fmt(e.values[0])} (duplo; todo vetor é autovetor)`;
    if (e.type === 'defective') return `${fmt(e.values[0])} (duplo; só 1 direção)`;
    return `λ₁ = ${fmt(e.values[0])}, λ₂ = ${fmt(e.values[1])}`;
  }
  window.eigText = eigText;

  /** desenha retas e vetores próprios */
  function drawEigen(p, A, opts = {}) {
    const e = LA.eig(A);
    if (e.type === 'complex' || e.type === 'scalar') return e;
    e.vectors.forEach((v, k) => {
      const col = k === 0 ? COLORS.eig : COLORS.eig2;
      p.spanLine(v, col, 1.6, [7, 6]);
      if (opts.vectors !== false) {
        const u = LA.normalize(v);
        const lam = e.values[k];
        const M = opts.M || A;
        p.arrow(u, col, { width: 2, alpha: 0.45, dash: [4, 4] });
        p.arrow(LA.apply(M, u), col, { width: 3.5, label: `λ${k ? '₂' : '₁'}=${fmt(lam)}`, glow: col });
      }
    });
    return e;
  }
  window.drawEigen = drawEigen;

  window.initTransform = function () {
    let t = 1;
    let x = [1.5, 1];
    let anim = null;
    const tg = (id) => $(id).checked;

    const cur = () => LA.interp(Store.A, t);

    const plane = new Plane($('cv-tr'), {
      range: 5,
      onDraw(p) {
        const M = cur();
        if (tg('tg-tr-orig')) p.baseGrid(); else p.baseGrid({ labels: false });
        if (tg('tg-tr-grid')) p.grid(M);
        if (tg('tg-tr-circ')) {
          p.circle(LA.I(), null, 'rgba(255,255,255,0.25)', 1, 1.5, [4, 4]);
          p.circle(M, 'rgba(34,211,238,0.12)', COLORS.eig2, 1, 2);
        }
        if (tg('tg-tr-sq')) {
          const d = LA.det(M);
          p.polygon([[0, 0], [1, 0], [1, 1], [0, 1]].map(q => LA.apply(M, q)), d >= 0 ? COLORS.pos : COLORS.neg,
            d >= 0 ? 'rgba(80,160,255,0.9)' : 'rgba(255,150,70,0.95)', 1.5);
          const c = LA.apply(M, [0.5, 0.5]);
          if (Math.abs(d) > 0.08) p.label(c, 'área ' + fmt(d), d >= 0 ? '#9cc7ff' : '#ffc08a', [-24, 4]);
        }
        if (tg('tg-tr-f')) {
          p.polygon(F_SHAPE, null, 'rgba(255,209,102,0.25)', 1, [3, 4]);
          p.polygon(F_SHAPE.map(q => LA.apply(M, q)), COLORS.shape, COLORS.x, 2);
        }
        if (tg('tg-tr-eig')) drawEigen(p, Store.A, { M });
        if (tg('tg-tr-x')) {
          p.arrow(x, 'rgba(255,209,102,0.55)', { width: 2, dash: [5, 5], label: `x = (${fmt(x[0], 1)}, ${fmt(x[1], 1)})`, labelOffset: [8, 18] });
          const ax = LA.apply(M, x);
          p.arrow(ax, COLORS.ax, { width: 3.5, label: `Ax = (${fmt(ax[0])}, ${fmt(ax[1])})` });
        }
        const ci = LA.apply(M, [1, 0]), cj = LA.apply(M, [0, 1]);
        p.arrow(ci, COLORS.i, { width: 4, label: 'î' });
        p.arrow(cj, COLORS.j, { width: 4, label: 'ĵ' });
      }
    });

    const setT = (v) => {
      t = v;
      $('t-tr').value = v;
      $('tv-tr').textContent = 't = ' + v.toFixed(2);
      plane.request();
    };

    const stopAnim = () => { if (anim) { anim.stop(); anim = null; } };
    const beginEdit = () => { stopAnim(); if (t !== 1) setT(1); };

    plane.addHandle({
      color: COLORS.i, get: () => LA.apply(cur(), [1, 0]),
      start: beginEdit,
      set: (w) => { const A = LA.clone(Store.A); A[0][0] = w[0]; A[1][0] = w[1]; Store.set(A, 'tr'); }
    });
    plane.addHandle({
      color: COLORS.j, get: () => LA.apply(cur(), [0, 1]),
      start: beginEdit,
      set: (w) => { const A = LA.clone(Store.A); A[0][1] = w[0]; A[1][1] = w[1]; Store.set(A, 'tr'); }
    });
    plane.addHandle({
      color: COLORS.x, get: () => x, visible: () => tg('tg-tr-x'),
      set: (w) => { x = w; }
    });

    const ed = matrixEditor($('ed-tr'), () => Store.A, (A) => { beginEdit(); Store.set(A, 'tr'); }, { name: 'A' });
    presetButtons($('pre-tr'), (M) => {
      stopAnim();
      Store.set(M, 'tr');
      setT(0);
      anim = animate(0, 1, 1400, setT, () => { anim = null; });
    });

    $('t-tr').addEventListener('input', (e) => { stopAnim(); setT(parseFloat(e.target.value)); });
    $('play-tr').addEventListener('click', () => {
      stopAnim();
      setT(0);
      anim = animate(0, 1, 1800, setT, () => { anim = null; });
    });
    document.querySelectorAll('#sec-transformacoes .toggles input').forEach(i => i.addEventListener('change', () => plane.request()));

    function info() {
      const A = Store.A;
      const d = LA.det(A);
      const inv = LA.inv(A);
      const dMeaning = Math.abs(d) < 1e-9 ? 'achata o plano' : d < 0 ? `áreas ×${fmt(Math.abs(d))} e orientação invertida` : `áreas ×${fmt(d)}`;
      $('info-tr').innerHTML = `
        <div class="kv"><span>det(A) = ad − bc</span><b>${fmt(d)}</b></div>
        <div class="note" style="margin-top:-6px">${dMeaning}</div>
        <div class="kv"><span>traço = a + d</span><b>${fmt(LA.trace(A))}</b></div>
        <div class="kv"><span>posto</span><b>${LA.rank(A)}</b></div>
        <div class="kv"><span>autovalores</span><b>${eigText(A)}</b></div>
        <div class="kv"><span>inversa</span>${inv ? matHTML(inv) : '<b>não existe (det = 0)</b>'}</div>
        <div>${LA.classify(A).map(s => `<span class="tag">${s}</span>`).join('')}</div>`;
    }

    Store.subscribe(() => { ed.update(); info(); plane.request(); });
    info();
  };
})();
