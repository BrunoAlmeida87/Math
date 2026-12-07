/* 6. SVD e diagonalização */
(function () {
  'use strict';

  window.initDecomp = function () {
    let mode = 'svd';
    let t = 3;
    let anim = null;

    function factors() {
      const A = Store.A;
      if (mode === 'svd') {
        const s = LA.svd(A);
        const theta = LA.wrapAngle(s.theta), phi = LA.wrapAngle(s.phi);
        return {
          ok: true,
          names: ['Vᵀ', 'Σ', 'U'],
          desc: ['girar', 'esticar', 'girar'],
          mats: [LA.rot(theta), LA.diag(s.sx, s.sy), LA.rot(phi)],
          stage: [
            (u) => LA.rot(theta * u),
            (u) => LA.lerp(LA.I(), LA.diag(s.sx, s.sy), u),
            (u) => LA.rot(phi * u)
          ],
          s, theta, phi
        };
      }
      const e = LA.eig(A);
      if (e.type === 'complex' || e.type === 'defective') return { ok: false, e };
      const v = e.type === 'scalar' ? [[1, 0], [0, 1]] : e.vectors.map(LA.normalize);
      const P = LA.fromCols(v[0], v[1]);
      const Pi = LA.inv(P);
      const D = LA.diag(e.values[0], e.values[1]);
      return {
        ok: true, e, P, Pi, D, v,
        names: ['P⁻¹', 'D', 'P'],
        desc: ['ir p/ base de autovetores', 'escalar eixos', 'voltar'],
        mats: [Pi, D, P],
        stage: [(u) => LA.interp(Pi, u), (u) => LA.lerp(LA.I(), D, u), (u) => LA.interp(P, u)]
      };
    }

    function cur(F) {
      let M = LA.I();
      for (let k = 0; k < 3; k++) {
        const u = Math.max(0, Math.min(1, t - k));
        if (u <= 0) break;
        M = LA.mul(F.stage[k](u), M);
      }
      return M;
    }

    const plane = new Plane($('cv-dc'), {
      range: 5,
      onDraw(p) {
        const F = factors();
        p.baseGrid();
        if (!F.ok) {
          p.grid(Store.A, { color: 'rgba(96,140,255,0.35)' });
          p.text(14, 26, F.e.type === 'complex' ? 'Autovalores complexos: não diagonalizável nos reais' : 'Matriz defectiva: não diagonalizável', '#ffb4b4', '700 15px system-ui');
          return;
        }
        const M = cur(F);
        p.grid(M, { color: 'rgba(96,140,255,0.45)' });
        p.circle(LA.I(), null, 'rgba(255,255,255,0.25)', 1, 1.2, [4, 4]);
        p.circle(M, 'rgba(255,209,102,0.10)', COLORS.x, 1, 2);
        if (mode === 'svd') {
          const th = F.theta;
          const v1 = [Math.cos(th), -Math.sin(th)], v2 = [Math.sin(th), Math.cos(th)];
          const w1 = LA.apply(M, v1), w2 = LA.apply(M, v2);
          p.arrow(w1, COLORS.eig, { width: 4, label: t >= 3 ? `σ₁u₁ (σ₁ = ${fmt(LA.norm(w1))})` : 'v₁' });
          p.arrow(w2, COLORS.eig2, { width: 4, label: t >= 3 ? `σ₂u₂ (σ₂ = ${fmt(LA.norm(w2))})` : 'v₂' });
        } else {
          F.v.forEach((v, k) => {
            const col = k ? COLORS.eig2 : COLORS.eig;
            p.arrow(LA.apply(M, v), col, { width: 4, label: `v${k ? '₂' : '₁'}` });
          });
        }
        p.arrow(LA.apply(M, [1, 0]), COLORS.i, { width: 2.5, alpha: 0.8, label: 'î' });
        p.arrow(LA.apply(M, [0, 1]), COLORS.j, { width: 2.5, alpha: 0.8, label: 'ĵ' });
        const k = Math.min(2, Math.floor(t));
        if (t < 3) p.text(14, 26, `Passo ${k + 1}: ${F.names[k]} — ${F.desc[k]}`, COLORS.x, '700 15px system-ui');
        else p.text(14, 26, `Resultado: ${F.names[2]}·${F.names[1]}·${F.names[0]} = A`, COLORS.x, '700 15px system-ui');
      }
    });

    const setT = (v) => { t = v; $('t-dc').value = v; plane.request(); markStages(); };
    function markStages() { $('stg-dc').querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', t > k && t <= k + 1)); }
    const stop = () => { if (anim) { anim.stop(); anim = null; } };
    $('t-dc').addEventListener('input', (e) => { stop(); setT(parseFloat(e.target.value)); });
    $('play-dc').addEventListener('click', () => {
      stop(); setT(0);
      const run = (k) => {
        if (k > 2) { anim = null; return; }
        anim = animate(k, k + 1, 1200, setT, () => setTimeout(() => run(k + 1), 300));
      };
      run(0);
    });

    function stageBtns() {
      const F = factors();
      const box = $('stg-dc');
      if (!F.ok) { box.innerHTML = ''; return; }
      box.innerHTML = F.names.map((n, k) => `<button type="button" class="btn${t > k && t <= k + 1 ? ' on' : ''}" data-k="${k}">${k + 1}. ${n} <span class="note">(${F.desc[k]})</span></button>`).join('');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.k; stop();
        anim = animate(k, k + 1, 1100, setT, () => { anim = null; });
      }));
    }

    document.querySelectorAll('#sec-decomposicao .seg button').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode;
      document.querySelectorAll('#sec-decomposicao .seg button').forEach(x => x.classList.toggle('active', x === b));
      stop(); info(); setT(3);
    }));

    const ed = matrixEditor($('ed-dc'), () => Store.A, (A) => Store.set(A, 'dc'), { name: 'A' });
    presetButtons($('pre-dc'), (M) => { Store.set(M, 'dc'); });

    function info() {
      const F = factors();
      const A = Store.A;
      stageBtns();
      if (mode === 'svd') {
        $('lg-dc').innerHTML = '<span class="te">● v₁ → σ₁u₁</span><span class="tc">● v₂ → σ₂u₂</span><span class="tx">● círculo → elipse</span>';
        const { s, theta, phi } = F;
        const s1 = s.sx, s2 = Math.abs(s.sy);
        $('info-dc').innerHTML = `
          <div class="eq"><b>A</b> = ${matHTML(F.mats[2])}${matHTML(F.mats[1])}${matHTML(F.mats[0])}</div>
          <div class="note" style="margin-top:-4px">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;U (gira ${fmt(phi * 180 / Math.PI, 1)}°) · Σ · Vᵀ (gira ${fmt(theta * 180 / Math.PI, 1)}°)</div>
          <div class="kv"><span>σ₁ (maior esticamento)</span><b>${fmt(s1, 3)}</b></div>
          <div class="kv"><span>σ₂ (menor esticamento)</span><b>${fmt(s2, 3)}</b></div>
          <div class="kv"><span>σ₁·σ₂ = |det A|</span><b>${fmt(s1 * s2, 3)} = ${fmt(Math.abs(LA.det(A)), 3)}</b></div>
          <div class="kv"><span>número de condição σ₁/σ₂</span><b>${s2 < 1e-9 ? '∞' : fmt(s1 / s2, 2)}</b></div>
          ${s.sy < 0 ? '<div class="note">det &lt; 0: aqui o 2º fator de Σ aparece negativo (uma reflexão). Na SVD padrão usa-se σ₂ = |…| e o sinal vai para U.</div>' : ''}
          <div class="note">Os valores singulares são as raízes quadradas dos autovalores de AᵀA.</div>`;
      } else {
        $('lg-dc').innerHTML = '<span class="te">● v₁ (autovetor)</span><span class="tc">● v₂ (autovetor)</span><span class="ti">● î</span><span class="tj">● ĵ</span>';
        if (!F.ok) {
          $('info-dc').innerHTML = F.e.type === 'complex'
            ? '<div class="note">λ complexos ⇒ não há base real de autovetores. (Nos complexos, ela é diagonalizável!) Use a SVD, que funciona para <b>qualquer</b> matriz.</div>'
            : '<div class="note">Autovalor repetido com apenas uma direção própria. Não há base de autovetores, então A não é diagonalizável (forma de Jordan).</div>';
          return;
        }
        const sym = Math.abs(A[0][1] - A[1][0]) < 1e-9;
        $('info-dc').innerHTML = `
          <div class="eq"><b>A</b> = ${matHTML(F.P)}${matHTML(F.D)}${matHTML(F.Pi)}</div>
          <div class="note" style="margin-top:-4px">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P (autovetores nas colunas) · D (autovalores) · P⁻¹</div>
          <div class="note">Na base de autovetores, A é só uma escala: ×${fmt(F.e.values[0])} numa direção e ×${fmt(F.e.values[1])} na outra.</div>
          <div class="note"><b>Potências ficam fáceis:</b> Aⁿ = P·Dⁿ·P⁻¹, por exemplo A¹⁰ = ${matHTML(LA.mul(LA.mul(F.P, LA.diag(Math.pow(F.e.values[0], 10), Math.pow(F.e.values[1], 10))), F.Pi), { dp: 1 })}</div>
          ${sym ? '<div class="tag">Simétrica ⇒ P é ortogonal (autovetores perpendiculares)</div>' : ''}`;
      }
    }

    Store.subscribe(() => { ed.update(); info(); plane.request(); });
    info();
  };
})();
