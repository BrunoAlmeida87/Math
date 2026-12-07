/* 4. Multiplicação de matrizes = composição */
(function () {
  'use strict';

  window.initMultiply = function () {
    let B = [[0, -1], [1, 0]];
    let t = 2;
    let anim = null;
    let hover = [0, 0];

    /** matriz no instante t: primeiro "first" (0→1), depois "second" (1→2) */
    function compose(first, second, t) {
      if (t <= 1) return LA.interp(first, t);
      return LA.mul(LA.interp(second, t - 1), first);
    }

    function makePlane(id, getFirst, getSecond) {
      return new Plane($(id), {
        range: 5,
        onDraw(p) {
          const M = compose(getFirst(), getSecond(), t);
          p.baseGrid({ labels: false });
          p.grid(M, { color: 'rgba(96,140,255,0.45)' });
          p.polygon(F_SHAPE, null, 'rgba(255,209,102,0.25)', 1, [3, 4]);
          p.polygon(F_SHAPE.map(q => LA.apply(M, q)), COLORS.shape, COLORS.x, 2);
          p.arrow(LA.apply(M, [1, 0]), COLORS.i, { width: 4, label: 'î' });
          p.arrow(LA.apply(M, [0, 1]), COLORS.j, { width: 4, label: 'ĵ' });
        }
      });
    }
    const pAB = makePlane('cv-ab', () => B, () => Store.A);
    const pBA = makePlane('cv-ba', () => Store.A, () => B);

    const setT = (v) => {
      t = v; $('t-mm').value = v;
      $('tv-mm').textContent = v <= 1 ? `1º passo (${fmt(v * 100, 0)}%)` : `2º passo (${fmt((v - 1) * 100, 0)}%)`;
      $('lbl-ab').innerHTML = v <= 1 ? 'aplicando <b>B</b>…' : (v < 2 ? 'aplicando <b>A</b> (depois de B)…' : 'resultado: ' + matHTML(LA.mul(Store.A, B)));
      $('lbl-ba').innerHTML = v <= 1 ? 'aplicando <b>A</b>…' : (v < 2 ? 'aplicando <b>B</b> (depois de A)…' : 'resultado: ' + matHTML(LA.mul(B, Store.A)));
      pAB.request(); pBA.request();
    };
    const stop = () => { if (anim) { anim.stop(); anim = null; } };
    $('t-mm').addEventListener('input', (e) => { stop(); setT(parseFloat(e.target.value)); });
    $('play-mm').addEventListener('click', () => {
      stop(); setT(0);
      anim = animate(0, 1, 1300, setT, () => {
        setTimeout(() => { anim = animate(1, 2, 1300, setT, () => { anim = null; }); }, 350);
      });
    });

    const edA = matrixEditor($('ed-ma'), () => Store.A, (M) => Store.set(M, 'mm'), { name: 'A' });
    const edB = matrixEditor($('ed-mb'), () => B, (M) => { B = M; refresh(); }, { name: 'B' });
    presetSelect($('sel-ma'), (M) => Store.set(M, 'mm'));
    presetSelect($('sel-mb'), (M) => { B = M; edB.update(); refresh(); });

    function product() {
      const A = Store.A, C = LA.mul(A, B);
      const [i, j] = hover;
      $('prod-mm').innerHTML = `
        <span class="lbl">A</span>${matHTML(A, { hlRow: i })}
        <span>·</span>
        <span class="lbl">B</span>${matHTML(B, { hlCol: j })}
        <span>=</span>
        <span class="res">${matHTML(C, { hlCell: [i, j] })}</span>`;
      const ai = A[i], bj = [B[0][j], B[1][j]];
      $('prod-exp').innerHTML = `<div class="step"><span class="n">→</span>
        <span>(AB)<sub>${i + 1}${j + 1}</sub></span> = linha ${i + 1} de A · coluna ${j + 1} de B =
        ${fmt(ai[0])}·${fmt(bj[0])} + ${fmt(ai[1])}·${fmt(bj[1])} = <b class="tx">${fmt(C[i][j])}</b></div>
        <div class="note">Geometricamente: a coluna ${j + 1} de AB é <b>A aplicada à coluna ${j + 1} de B</b>, ou seja, para onde ${j ? 'ĵ' : 'î'} vai depois de B e depois de A.</div>`;
      $('prod-mm').querySelectorAll('.res .c').forEach(el => {
        el.addEventListener('mouseenter', () => {
          const h = [+el.dataset.i, +el.dataset.j];
          if (h[0] === hover[0] && h[1] === hover[1]) return;
          hover = h; product();
        });
        el.addEventListener('click', () => { hover = [+el.dataset.i, +el.dataset.j]; product(); });
      });
      const BA = LA.mul(B, A);
      const comm = LA.equal(C, BA, 1e-9);
      const dA = LA.det(A), dB = LA.det(B);
      const tA = LA.transpose(C), tB = LA.mul(LA.transpose(B), LA.transpose(A));
      $('prod-props').innerHTML = `
        <div class="step"><span class="n">≠</span> AB ${comm ? '<b class="ti">= BA</b> (estas matrizes comutam!)' : '<b class="tj">≠ BA</b>'} &nbsp; BA = ${matHTML(BA)}</div>
        <div class="step"><span class="n">×</span> det(AB) = ${fmt(LA.det(C))} = det(A)·det(B) = ${fmt(dA)} · ${fmt(dB)} ✓ <span class="note">(as áreas se multiplicam)</span></div>
        <div class="step"><span class="n">T</span> (AB)ᵀ = BᵀAᵀ ${LA.equal(tA, tB, 1e-9) ? '✓' : ''} ${matHTML(tA)}</div>
        <div class="step"><span class="n">⁻¹</span> (AB)⁻¹ = B⁻¹A⁻¹ ${LA.inv(C) ? matHTML(LA.inv(C)) : '<span class="note">(não existe: det = 0)</span>'}</div>`;
    }

    function refresh() { product(); setT(t); }
    Store.subscribe(() => { edA.update(); refresh(); });
    refresh();
  };
})();
