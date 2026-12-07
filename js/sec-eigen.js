/* 3. Autovalores e autovetores */
(function () {
  'use strict';

  window.initEigen = function () {
    let x = [Math.cos(0.6) * 2, Math.sin(0.6) * 2];
    let sweep = null;
    const tg = (id) => $(id).checked;

    function alignment(A, v) {
      const av = LA.apply(A, v);
      const nv = LA.norm(v), na = LA.norm(av);
      if (nv < 1e-9) return { av, sin: 1, lam: 0 };
      if (na < 1e-6) return { av, sin: 0, lam: 0 };
      return { av, sin: LA.cross(v, av) / (nv * na), lam: LA.dot(v, av) / (nv * nv), cos: LA.dot(v, av) / (nv * na) };
    }

    /* ---------- plano principal ---------- */
    const plane = new Plane($('cv-ev'), {
      range: 5,
      onDraw(p) {
        const A = Store.A;
        p.baseGrid();
        if (tg('tg-ev-grid')) p.grid(A, { color: 'rgba(96,140,255,0.25)', axisColor: 'rgba(170,195,255,0.5)' });
        const r = LA.norm(x) || 1;
        p.circle(LA.I(), null, 'rgba(255,255,255,0.18)', r, 1.2, [4, 4]);
        if (tg('tg-ev-ell')) p.circle(A, 'rgba(255,159,67,0.06)', 'rgba(255,159,67,0.55)', r, 1.5);
        if (tg('tg-ev-field')) {
          const N = 40;
          for (let k = 0; k < N; k++) {
            const a = k / N * Math.PI * 2;
            const v = [r * Math.cos(a), r * Math.sin(a)];
            const al = alignment(A, v);
            const good = Math.abs(al.sin) < 0.06;
            p.line(v, al.av, good ? 'rgba(192,132,252,0.7)' : 'rgba(150,170,210,0.14)', good ? 2 : 1);
            p.dot(al.av, good ? COLORS.eig : 'rgba(255,159,67,0.45)', good ? 4 : 2.2);
            p.dot(v, 'rgba(255,209,102,0.45)', 2);
          }
        }
        if (tg('tg-ev-lines')) drawEigen(p, A, { vectors: false });

        const al = alignment(A, x);
        const hit = Math.abs(al.sin) < 0.025;
        p.spanLine(x, hit ? 'rgba(192,132,252,0.8)' : 'rgba(255,209,102,0.35)', hit ? 2 : 1.2, [6, 6]);
        p.arrow(al.av, hit ? COLORS.eig : COLORS.ax, { width: 4, glow: hit ? COLORS.eig : null, label: hit ? `Ax = ${fmt(al.lam)}·x` : 'Ax' });
        p.arrow(x, COLORS.x, { width: 4, glow: hit ? COLORS.eig : null, label: 'x', labelOffset: [8, 18] });
        if (hit) {
          p.text(14, 26, `✦ Autovetor encontrado! λ = ${fmt(al.lam)}`, COLORS.eig, '700 16px system-ui, sans-serif');
        }
        const ang = Math.acos(Math.max(-1, Math.min(1, al.cos == null ? 1 : al.cos))) * 180 / Math.PI;
        $('ang-ev').textContent = `ângulo(x, Ax) = ${fmt(ang, 1)}°`;
      }
    });
    plane.addHandle({ color: COLORS.x, get: () => x, start: () => stopSweep(), set: (w) => { x = w; } });

    function stopSweep() { if (sweep) { cancelAnimationFrame(sweep); sweep = null; $('sweep-ev').textContent = '⟳ Varrer direções'; } }
    $('sweep-ev').addEventListener('click', () => {
      if (sweep) return stopSweep();
      $('sweep-ev').textContent = '■ Parar';
      const r = LA.norm(x) || 2;
      let a = Math.atan2(x[1], x[0]);
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min(50, now - last); last = now;
        // desacelera perto de autovetores
        const al = alignment(Store.A, x);
        const speed = Math.abs(al.sin) < 0.08 ? 0.00025 : 0.0011;
        a += dt * speed;
        x = [r * Math.cos(a), r * Math.sin(a)];
        plane.request();
        sweep = requestAnimationFrame(step);
      };
      sweep = requestAnimationFrame(step);
    });

    const ed = matrixEditor($('ed-ev'), () => Store.A, (A) => Store.set(A, 'ev'), { name: 'A' });
    presetButtons($('pre-ev'), (M) => Store.set(M, 'ev'));
    document.querySelectorAll('#sec-autovalores .toggles input').forEach(i => i.addEventListener('change', () => plane.request()));

    /* ---------- polinômio característico ---------- */
    const cp = new Plane($('cv-cp'), {
      zoom: false,
      onDraw(p, ctx) {
        const A = Store.A;
        const tr = LA.trace(A), dt = LA.det(A);
        const e = LA.eig(A);
        const f = (l) => l * l - tr * l + dt;
        const cx = tr / 2;
        const spread = e.type === 'complex' ? Math.max(2, e.im * 1.5) : Math.max(2, Math.sqrt(Math.max(0, e.disc)) * 1.8 + 1);
        const x0 = cx - spread, x1 = cx + spread;
        const ymin0 = f(cx);
        const ymax0 = f(x1);
        const yPad = Math.max(1, (ymax0 - ymin0) * 0.1);
        const y0 = Math.min(ymin0, 0) - yPad, y1 = Math.max(ymax0, 0) + yPad;
        const W = p.w, H = p.h, m = 30;
        const X = (l) => m + (l - x0) / (x1 - x0) * (W - 2 * m);
        const Y = (v) => H - m - (v - y0) / (y1 - y0) * (H - 2 * m);
        // eixos
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(m, Y(0)); ctx.lineTo(W - m, Y(0)); ctx.stroke();
        if (x0 < 0 && x1 > 0) { ctx.beginPath(); ctx.moveTo(X(0), m); ctx.lineTo(X(0), H - m); ctx.stroke(); }
        // ticks
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        const stepT = Math.max(1, Math.round((x1 - x0) / 8));
        for (let l = Math.ceil(x0); l <= x1; l += stepT) {
          ctx.fillText(l, X(l), Y(0) + 14);
          ctx.beginPath(); ctx.moveTo(X(l), Y(0) - 3); ctx.lineTo(X(l), Y(0) + 3); ctx.stroke();
        }
        ctx.fillText('λ', W - m + 12, Y(0) + 4);
        // curva
        ctx.beginPath();
        for (let k = 0; k <= 200; k++) {
          const l = x0 + (x1 - x0) * k / 200;
          const px = X(l), py = Y(f(l));
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.strokeStyle = COLORS.eig2; ctx.lineWidth = 2.5; ctx.stroke();
        // raízes
        if (e.type !== 'complex') {
          const vals = e.values[0] === e.values[1] ? [e.values[0]] : e.values;
          vals.forEach((l, k) => {
            ctx.beginPath(); ctx.arc(X(l), Y(0), 6, 0, Math.PI * 2);
            ctx.fillStyle = k ? COLORS.eig2 : COLORS.eig; ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '600 12px system-ui';
            ctx.fillText(`λ${vals.length > 1 ? (k ? '₂' : '₁') : ''} = ${fmt(l)}`, X(l), Y(0) - 12);
          });
        } else {
          ctx.fillStyle = '#ffb4b4'; ctx.font = '600 12px system-ui';
          ctx.fillText('não cruza o eixo → λ complexos', W / 2, m - 8);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '12px ui-monospace, monospace';
        ctx.fillText(`p(λ) = λ² ${tr >= 0 ? '−' : '+'} ${fmt(Math.abs(tr))}λ ${dt >= 0 ? '+' : '−'} ${fmt(Math.abs(dt))}`, m, 18);
      }
    });

    function steps() {
      const A = Store.A;
      const [[a, b], [c, d]] = A;
      const e = LA.eig(A);
      const tr = e.tr, dt = e.det;
      const D = tr * tr - 4 * dt;
      let h = `
        <div class="step"><span class="n">1</span> A − λI = ${matHTML([[`${fmt(a)}−λ`, fmt(b)], [fmt(c), `${fmt(d)}−λ`]])}</div>
        <div class="step"><span class="n">2</span> det(A − λI) = (${fmt(a)}−λ)(${fmt(d)}−λ) − (${fmt(b)})(${fmt(c)}) = <b>λ² − ${fmt(tr)}λ + ${fmt(dt)}</b></div>
        <div class="step"><span class="n">3</span> Δ = tr² − 4·det = ${fmt(tr)}² − 4·${fmt(dt)} = <b>${fmt(D)}</b></div>`;
      if (e.type === 'complex') {
        h += `<div class="step"><span class="n">4</span> Δ &lt; 0 ⇒ λ = ${fmt(e.re)} ± ${fmt(e.im)}i. Sem autovetores reais: A “gira” todo vetor
          (módulo |λ| = ${fmt(Math.hypot(e.re, e.im))}, ângulo ${fmt(Math.atan2(e.im, e.re) * 180 / Math.PI, 1)}°).</div>`;
      } else {
        const l1 = e.values[0], l2 = e.values[1];
        h += `<div class="step"><span class="n">4</span> λ = (tr ± √Δ)/2 ⇒ <b class="te">λ₁ = ${fmt(l1)}</b>${e.type === 'real' ? `, <b class="tc">λ₂ = ${fmt(l2)}</b>` : ' (duplo)'}</div>`;
        if (e.type === 'scalar') {
          h += `<div class="step"><span class="n">5</span> A = ${fmt(l1)}·I: <b>todo</b> vetor não nulo é autovetor.</div>`;
        } else {
          e.vectors.forEach((v, k) => {
            const l = e.values[k];
            h += `<div class="step"><span class="n">${5 + k}</span> (A − ${fmt(l)}I)v = 0 ⇒ v${k ? '₂' : '₁'} = ${vecHTML(v)} <span class="note">(qualquer múltiplo serve)</span></div>`;
          });
          if (e.type === 'defective') h += `<div class="note">Matriz <b>defectiva</b>: autovalor duplo mas só uma direção própria ⇒ não é diagonalizável.</div>`;
        }
        h += `<div class="note">Confira: λ₁ + λ₂ = ${fmt(l1 + l2)} = traço ✓ &nbsp; λ₁·λ₂ = ${fmt(l1 * l2)} = det ✓</div>`;
      }
      $('steps-ev').innerHTML = h;
      $('info-ev').innerHTML = `
        <div class="kv"><span>traço</span><b>${fmt(tr)}</b></div>
        <div class="kv"><span>det</span><b>${fmt(dt)}</b></div>
        <div class="kv"><span>autovalores</span><b>${eigText(A)}</b></div>
        <div class="note">Dica: em matrizes triangulares os autovalores são os números da diagonal.</div>`;
    }

    /* ---------- método da potência ---------- */
    let pv0 = [1, 0.15];
    let iters = [pv0];
    let auto = null;
    const pw = new Plane($('cv-pw'), {
      range: 1.8,
      onDraw(p) {
        p.baseGrid({ labels: false });
        p.circle(LA.I(), null, 'rgba(255,255,255,0.2)', 1, 1, [3, 4]);
        const e = LA.eig(Store.A);
        if (e.type === 'real' || e.type === 'defective') {
          const k = e.type === 'real' && Math.abs(e.values[1]) > Math.abs(e.values[0]) ? 1 : 0;
          p.spanLine(e.vectors[k], 'rgba(192,132,252,0.6)', 1.5, [6, 5]);
        }
        const n = iters.length;
        iters.forEach((v, k) => {
          const last = k === n - 1;
          const alpha = last ? 1 : 0.15 + 0.6 * (k / n);
          p.arrow(v, last ? COLORS.x : 'rgba(255,159,67,1)', { width: last ? 3.5 : 2, alpha, label: last ? `v${sub(k)}` : (k < 4 ? `v${sub(k)}` : null) });
        });
      }
    });
    pw.addHandle({
      color: COLORS.x, get: () => iters[0], visible: () => iters.length === 1,
      set: (w) => { if (LA.norm(w) > 0.05) { pv0 = LA.normalize(w); iters = [pv0]; pwInfo(); } }
    });
    function sub(k) { return String(k).split('').map(ch => '₀₁₂₃₄₅₆₇₈₉'[+ch]).join(''); }
    function pwStep() {
      const v = iters[iters.length - 1];
      const w = LA.apply(Store.A, v);
      if (LA.norm(w) < 1e-9) { stopAuto(); $('pw-info').innerHTML += '<div class="note">A·v = 0 (v está no núcleo). Reinicie com outro vetor.</div>'; return; }
      iters.push(LA.normalize(w));
      if (iters.length > 40) iters.splice(1, 1);
      pwInfo(); pw.request();
    }
    function pwInfo() {
      const A = Store.A;
      const rows = iters.slice(-6).map((v, k, arr) => {
        const idx = iters.length - arr.length + k;
        const ray = LA.dot(v, LA.apply(A, v));
        return `<tr><td>${idx}</td><td>(${fmt(v[0], 3)}, ${fmt(v[1], 3)})</td><td>${fmt(ray, 4)}</td></tr>`;
      }).join('');
      const e = LA.eig(A);
      let tail = '';
      if (e.type === 'complex') tail = '<div class="note">Autovalores complexos: o vetor fica girando e nunca converge.</div>';
      else if (e.type === 'real' && Math.abs(Math.abs(e.values[0]) - Math.abs(e.values[1])) < 1e-6) tail = '<div class="note">|λ₁| = |λ₂|: não há autovalor dominante, o método não converge.</div>';
      else if (e.type === 'real') {
        const r = Math.min(Math.abs(e.values[0]), Math.abs(e.values[1])) / Math.max(Math.abs(e.values[0]), Math.abs(e.values[1]));
        tail = `<div class="note">Velocidade de convergência ≈ |λ₂/λ₁| = ${fmt(r, 3)} por passo (quanto menor, mais rápido).</div>`;
      }
      $('pw-info').innerHTML = `<table><tr><th>k</th><th>v_k (normalizado)</th><th>λ estimado (vᵀAv)</th></tr>${rows}</table>${tail}`;
    }
    function stopAuto() { if (auto) { clearInterval(auto); auto = null; $('pw-auto').textContent = '▶ Auto'; } }
    $('pw-step').addEventListener('click', pwStep);
    $('pw-reset').addEventListener('click', () => { stopAuto(); iters = [pv0]; pwInfo(); pw.request(); });
    $('pw-auto').addEventListener('click', () => {
      if (auto) return stopAuto();
      $('pw-auto').textContent = '■ Parar';
      auto = setInterval(() => { pwStep(); if (iters.length > 30) stopAuto(); }, 450);
    });

    Store.subscribe(() => { ed.update(); steps(); plane.request(); cp.request(); stopAuto(); iters = [pv0]; pwInfo(); pw.request(); });
    steps(); pwInfo();
  };
})();
