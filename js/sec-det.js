/* 5. Determinante, inversa, posto e núcleo */
(function () {
  'use strict';

  window.initDet = function () {
    let t = 1;
    let anim = null;
    const tg = (id) => $(id).checked;

    function cur() {
      const A = Store.A;
      if (t <= 1) return LA.interp(A, t);
      const Ai = LA.inv(A);
      if (!Ai) return A;
      return LA.mul(LA.interp(Ai, t - 1), A);
    }

    const plane = new Plane($('cv-dt'), {
      range: 5,
      onDraw(p) {
        const A = Store.A;
        const M = cur();
        p.baseGrid();
        p.grid(M, { color: 'rgba(96,140,255,0.4)' });
        const d = LA.det(M);
        if (tg('tg-dt-circ')) {
          p.circle(LA.I(), null, 'rgba(255,255,255,0.2)', 1, 1, [4, 4]);
          p.circle(M, 'rgba(34,211,238,0.10)', 'rgba(34,211,238,0.8)', 1, 1.8);
        }
        if (tg('tg-dt-sq')) {
          const pts = [[0, 0], [1, 0], [1, 1], [0, 1]].map(q => LA.apply(M, q));
          p.polygon(pts, d >= 0 ? COLORS.pos : COLORS.neg, d >= 0 ? 'rgba(80,160,255,0.95)' : 'rgba(255,150,70,0.95)', 2);
          if (Math.abs(d) > 0.05) p.label(LA.apply(M, [0.5, 0.5]), `det = ${fmt(d)}`, '#fff', [-30, 4]);
        }
        if (tg('tg-dt-ker') && t === 1) {
          const r = LA.rank(A);
          if (r === 1) {
            const ker = MX.nullspace(A)[0];
            p.spanLine(ker, COLORS.eig, 2.5, [8, 5]);
            p.label([ker[0] * 2 / LA.norm(ker), ker[1] * 2 / LA.norm(ker)], 'núcleo → 0', COLORS.eig);
            const img = LA.norm(LA.col(A, 0)) > 1e-9 ? LA.col(A, 0) : LA.col(A, 1);
            p.spanLine(img, COLORS.eig2, 3, null);
            p.label([img[0] * 3 / LA.norm(img), img[1] * 3 / LA.norm(img)], 'imagem', COLORS.eig2);
          }
        }
        p.arrow(LA.apply(M, [1, 0]), COLORS.i, { width: 4, label: 'î' });
        p.arrow(LA.apply(M, [0, 1]), COLORS.j, { width: 4, label: 'ĵ' });
        if (t > 1) p.text(14, 26, t < 2 ? 'aplicando A⁻¹…' : 'A⁻¹·A = I  ✓  (tudo voltou ao lugar)', COLORS.x, '700 15px system-ui');
      }
    });

    const setT = (v) => { t = v; $('t-dt').value = v; $('tv-dt').textContent = v <= 1 ? 'A' : 'A⁻¹·A'; plane.request(); };
    const stop = () => { if (anim) { anim.stop(); anim = null; } };
    const beginEdit = () => { stop(); if (t !== 1) setT(1); };

    plane.addHandle({ color: COLORS.i, get: () => LA.apply(cur(), [1, 0]), start: beginEdit,
      set: (w) => { const A = LA.clone(Store.A); A[0][0] = w[0]; A[1][0] = w[1]; Store.set(A, 'dt'); } });
    plane.addHandle({ color: COLORS.j, get: () => LA.apply(cur(), [0, 1]), start: beginEdit,
      set: (w) => { const A = LA.clone(Store.A); A[0][1] = w[0]; A[1][1] = w[1]; Store.set(A, 'dt'); } });

    $('t-dt').addEventListener('input', (e) => {
      stop();
      let v = parseFloat(e.target.value);
      if (!LA.inv(Store.A) && v > 1) v = 1;
      setT(v);
    });
    $('play-dt').addEventListener('click', () => {
      stop(); setT(0);
      anim = animate(0, 1, 1300, setT, () => {
        if (!LA.inv(Store.A)) { anim = null; return; }
        setTimeout(() => { anim = animate(1, 2, 1500, setT, () => { anim = null; }); }, 500);
      });
    });

    const ed = matrixEditor($('ed-dt'), () => Store.A, (A) => { beginEdit(); Store.set(A, 'dt'); }, { name: 'A' });
    presetButtons($('pre-dt'), (M) => { stop(); setT(1); Store.set(M, 'dt'); });
    document.querySelectorAll('#sec-determinante .toggles input').forEach(i => i.addEventListener('change', () => plane.request()));

    function info() {
      const A = Store.A;
      const [[a, b], [c, d]] = A;
      const dt = LA.det(A);
      const inv = LA.inv(A);
      const r = LA.rank(A);
      $('play-dt').disabled = false;
      let ker = '{ 0 } (só o vetor nulo)';
      let img = 'todo o plano ℝ²';
      if (r === 1) {
        const k = MX.nullspace(A)[0];
        ker = `reta gerada por (${fmt(k[0])}, ${fmt(k[1])})`;
        const cimg = LA.norm(LA.col(A, 0)) > 1e-9 ? LA.col(A, 0) : LA.col(A, 1);
        img = `reta gerada por (${fmt(cimg[0])}, ${fmt(cimg[1])})`;
      } else if (r === 0) { ker = 'todo o plano'; img = '{ 0 }'; }
      $('info-dt').innerHTML = `
        <div class="eq">det = ${fmt(a)}·${fmt(d)} − ${fmt(b)}·${fmt(c)} = <b>${fmt(dt)}</b></div>
        <div class="note">${Math.abs(dt) < 1e-9 ? 'det = 0: a área vira zero, o plano colapsa.' : dt < 0 ? `Áreas multiplicadas por ${fmt(-dt)}; o sinal negativo indica orientação invertida (como num espelho).` : `Toda área é multiplicada por ${fmt(dt)}.`}</div>
        <div class="eq">A⁻¹ = ${inv ? `<span>1/${fmt(dt)}</span> ${matHTML([[d, -b], [-c, a]])} = ${matHTML(inv, { frac: true })}` : '<b class="tj">não existe</b>'}</div>
        ${inv ? `<div class="eq note">Confira: A·A⁻¹ = ${matHTML(LA.mul(A, inv), { dp: 3 })} = I</div>` : '<div class="note">Não dá para “desfazer” um achatamento: vários vetores caíram no mesmo lugar.</div>'}
        <div class="kv"><span>posto</span><b>${r}</b></div>
        <div class="kv"><span>núcleo</span><b>${ker}</b></div>
        <div class="kv"><span>imagem</span><b>${img}</b></div>
        <div class="note">posto + dim(núcleo) = ${r} + ${2 - r} = 2 ✓</div>`;
    }

    Store.subscribe(() => { ed.update(); info(); if (!LA.inv(Store.A) && t > 1) setT(1); plane.request(); });
    info(); setT(1);
  };
})();
