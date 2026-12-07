/* 7. Calculadora n×n */
(function () {
  'use strict';

  window.initCalc = function () {
    const mats = {
      A: [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]],
      B: [[8], [-11], [-3]]
    };
    mats.B = [[1, 0, 2], [0, 1, 1], [1, 1, 0]];

    function sizeSelect(id, val, onChange) {
      const s = $(id);
      s.innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<option${n === val ? ' selected' : ''}>${n}</option>`).join('');
      s.addEventListener('change', () => onChange(+s.value));
    }
    function resize(name, r, c) {
      const M = mats[name];
      mats[name] = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => (M[i] && M[i][j] != null ? M[i][j] : 0)));
      render(name);
    }
    function render(name) {
      const M = mats[name];
      const g = $(name === 'A' ? 'ca-grid' : 'cb-grid');
      g.style.gridTemplateColumns = `repeat(${M[0].length}, auto)`;
      g.innerHTML = '';
      M.forEach((row, i) => row.forEach((x, j) => {
        const inp = document.createElement('input');
        inp.type = 'number'; inp.step = 'any'; inp.value = x;
        inp.setAttribute('aria-label', `${name} ${i + 1},${j + 1}`);
        inp.addEventListener('input', () => { const v = parseFloat(inp.value); mats[name][i][j] = isNaN(v) ? 0 : v; });
        g.appendChild(inp);
      }));
      $(name === 'A' ? 'ca-r' : 'cb-r').value = M.length;
      $(name === 'A' ? 'ca-c' : 'cb-c').value = M[0].length;
    }
    sizeSelect('ca-r', 3, (r) => resize('A', r, mats.A[0].length));
    sizeSelect('ca-c', 3, (c) => resize('A', mats.A.length, c));
    sizeSelect('cb-r', 3, (r) => resize('B', r, mats.B[0].length));
    sizeSelect('cb-c', 3, (c) => resize('B', mats.B.length, c));
    render('A'); render('B');

    document.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => {
      const n = b.dataset.fill;
      mats[n] = mats[n].map(r => r.map(() => Math.floor(Math.random() * 11) - 5));
      render(n);
    }));

    const out = $('calc-out');
    const F = () => ({ frac: $('calc-frac').checked, dp: 4 });
    const M = (X) => matHTML(X, F());
    const err = (msg) => { out.innerHTML = `<div class="err">⚠ ${msg}</div>`; };
    const square = (X) => X.length === X[0].length;

    const ops = {
      add() {
        const { A, B } = mats;
        if (A.length !== B.length || A[0].length !== B[0].length) return err('Para somar, A e B precisam ter o mesmo tamanho.');
        out.innerHTML = `<div class="eq">A + B = ${M(MX.add(A, B))}</div><div class="note">Soma-se elemento a elemento.</div>`;
      },
      sub() {
        const { A, B } = mats;
        if (A.length !== B.length || A[0].length !== B[0].length) return err('Para subtrair, A e B precisam ter o mesmo tamanho.');
        out.innerHTML = `<div class="eq">A − B = ${M(MX.sub(A, B))}</div>`;
      },
      mul() { prod(mats.A, mats.B, 'A', 'B'); },
      mulba() { prod(mats.B, mats.A, 'B', 'A'); },
      scal() {
        const k = parseFloat($('calc-k').value) || 0;
        out.innerHTML = `<div class="eq">${fmt(k, 4)} · A = ${M(MX.scale(mats.A, k))}</div>`;
      },
      tr() { out.innerHTML = `<div class="eq">Aᵀ = ${M(MX.transpose(mats.A))}</div><div class="note">Linhas viram colunas: (Aᵀ)ᵢⱼ = Aⱼᵢ.</div>`; },
      det() {
        const A = mats.A;
        if (!square(A)) return err('O determinante só existe para matrizes quadradas.');
        const d = MX.det(A);
        let extra = '';
        if (A.length === 3) {
          const [[a, b, c], [dd, e, f], [g, h, i]] = A;
          extra = `<div class="note">Regra de Sarrus: ${fmt(a)}·${fmt(e)}·${fmt(i)} + ${fmt(b)}·${fmt(f)}·${fmt(g)} + ${fmt(c)}·${fmt(dd)}·${fmt(h)} − ${fmt(c)}·${fmt(e)}·${fmt(g)} − ${fmt(a)}·${fmt(f)}·${fmt(h)} − ${fmt(b)}·${fmt(dd)}·${fmt(i)}</div>`;
        } else if (A.length === 2) {
          extra = `<div class="note">ad − bc = ${fmt(A[0][0])}·${fmt(A[1][1])} − ${fmt(A[0][1])}·${fmt(A[1][0])}</div>`;
        }
        out.innerHTML = `<div class="eq">det(A) = <b>${frac(Math.abs(d) < 1e-10 ? 0 : d)}</b></div>${extra}
          <div class="note">${Math.abs(d) < 1e-10 ? 'det = 0 ⇒ A é singular (não invertível); suas colunas são linearmente dependentes.' : `|det| = ${fmt(Math.abs(d), 4)} é o fator de mudança de ${A.length === 3 ? 'volume' : A.length === 2 ? 'área' : 'hipervolume'}.`}</div>`;
      },
      inv() {
        const A = mats.A;
        if (!square(A)) return err('Só matrizes quadradas podem ter inversa.');
        const I = MX.inverse(A);
        if (!I) return err('A é singular (det = 0): não existe inversa.');
        const n = A.length;
        const aug = A.map((r, i) => r.concat(MX.identity(n)[i]));
        out.innerHTML = `<div class="eq">A⁻¹ = ${M(I)}</div>
          <div class="eq note">Verificação A·A⁻¹ = ${matHTML(MX.clean(MX.mul(A, I), 1e-9), { frac: true })}</div>
          <div class="note">Método: escalonar [A | I] até virar [I | A⁻¹] (Gauss-Jordan):</div>` + stepsHTML(MX.rref(aug).steps, aug);
      },
      rank() {
        const r = MX.rref(mats.A);
        const n = mats.A[0].length;
        out.innerHTML = `<div class="eq">posto(A) = <b>${r.rank}</b></div>
          <div class="note">Número de pivôs na forma escalonada = número de linhas (ou colunas) linearmente independentes.
          Dimensão do núcleo = ${n} − ${r.rank} = ${n - r.rank}.</div><div class="eq">RREF = ${M(r.R)}</div>`;
      },
      rref() {
        const r = MX.rref(mats.A);
        out.innerHTML = `<div class="eq">Forma escalonada reduzida: ${M(r.R)}</div>
          <div class="note">Pivôs nas colunas ${r.pivots.map(p => p + 1).join(', ') || '—'} · posto ${r.rank}</div>` + stepsHTML(r.steps, mats.A);
      },
      trace() {
        if (!square(mats.A)) return err('O traço é definido para matrizes quadradas.');
        out.innerHTML = `<div class="eq">tr(A) = ${mats.A.map((r, i) => fmt(r[i], 4)).join(' + ')} = <b>${frac(MX.trace(mats.A))}</b></div><div class="note">O traço é a soma da diagonal e também a soma dos autovalores.</div>`;
      },
      pow() {
        const A = mats.A;
        if (!square(A)) return err('Potências só para matrizes quadradas.');
        let n = Math.round(parseFloat($('calc-k').value) || 0);
        let base = A;
        if (n < 0) { base = MX.inverse(A); if (!base) return err('Potência negativa exige inversa, e A é singular.'); n = -n; }
        let R = MX.identity(A.length);
        for (let k = 0; k < Math.min(n, 200); k++) R = MX.mul(R, base);
        out.innerHTML = `<div class="eq"><span>A<sup>${$('calc-k').value}</sup></span> = ${M(MX.clean(R, 1e-9))}</div>`;
      },
      eig() {
        const A = mats.A;
        if (!square(A)) return err('Autovalores só para matrizes quadradas.');
        const ev = MX.eigenvalues(A);
        const n = A.length;
        const rows = ev.map(l => {
          const re = Math.abs(l.re) < 1e-9 ? 0 : l.re;
          if (Math.abs(l.im) > 1e-7) return `<tr><td>${fmt(re, 4)} ${l.im > 0 ? '+' : '−'} ${fmt(Math.abs(l.im), 4)}i</td><td class="note">complexo</td></tr>`;
          const shifted = A.map((r, i) => r.map((x, j) => x - (i === j ? re : 0)));
          const ns = MX.nullspace(shifted, 1e-6);
          const vs = ns.map(v => {
            const m = v.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0) || 1;
            return '(' + v.map(x => frac(Math.abs(x / m) < 1e-9 ? 0 : x / m)).join(', ') + ')';
          }).join(', ');
          return `<tr><td>${frac(Math.round(re * 1e8) / 1e8)}</td><td>${vs || '—'}</td></tr>`;
        });
        out.innerHTML = `<div class="steps"><table><tr><th>autovalor λ</th><th>autovetor(es)</th></tr>${rows.join('')}</table></div>
          <div class="note">Soma dos λ = ${fmt(ev.reduce((s, l) => s + l.re, 0), 4)} (= traço ${fmt(MX.trace(A), 4)}) · calculado pelo algoritmo QR.</div>`;
        if (n > 1) out.innerHTML += `<div class="note">Os autovetores formam a base do núcleo de (A − λI).</div>`;
      },
      solve() {
        const A = mats.A, B = mats.B;
        if (B.length !== A.length) return err(`Use B como vetor b: B precisa ter ${A.length} linhas (a 1ª coluna de B é usada como b).`);
        const b = B.map(r => r[0]);
        const aug = A.map((r, i) => r.concat([b[i]]));
        const r = MX.rref(aug);
        const n = A[0].length;
        const R = r.R;
        const inconsistent = R.some(row => row.slice(0, n).every(x => Math.abs(x) < 1e-9) && Math.abs(row[n]) > 1e-9);
        let res;
        if (inconsistent) res = '<b class="tj">Sistema impossível</b> (uma linha virou 0 = c ≠ 0): b não está na imagem de A.';
        else if (r.pivots.filter(p => p < n).length < n) {
          const ns = MX.nullspace(A);
          res = `<b>Infinitas soluções</b> (sistema possível indeterminado): ${ns.length} variável(is) livre(s). Direções livres: ${ns.map(v => '(' + v.map(x => frac(x)).join(', ') + ')').join(', ')}`;
        } else {
          const x = new Array(n).fill(0);
          r.pivots.forEach((pc, i) => { if (pc < n) x[pc] = R[i][n]; });
          res = `<b class="ti">Solução única:</b> x = ${M(x.map(v => [v]))}`;
        }
        out.innerHTML = `<div class="eq">[A | b] = ${M(aug)} &nbsp; → &nbsp; ${M(R)}</div><div class="eq">${res}</div>` + stepsHTML(r.steps, aug);
      }
    };

    function prod(X, Y, nx, ny) {
      if (X[0].length !== Y.length) return err(`Para ${nx}·${ny}, o nº de colunas de ${nx} (${X[0].length}) deve ser igual ao nº de linhas de ${ny} (${Y.length}).`);
      const C = MX.mul(X, Y);
      const e = `c₁₁ = ${X[0].map((x, k) => `${fmt(x, 3)}·${fmt(Y[k][0], 3)}`).join(' + ')} = ${fmt(C[0][0], 4)}`;
      out.innerHTML = `<div class="eq">${nx}·${ny} = ${M(C)}</div>
        <div class="note">Tamanho: (${X.length}×${X[0].length})·(${Y.length}×${Y[0].length}) = ${C.length}×${C[0].length}. Cada entrada é linha × coluna. Ex.: ${e}</div>`;
    }

    function stepsHTML(steps, start) {
      if (!steps.length) return '<div class="note">Nenhuma operação necessária.</div>';
      return `<div class="rref-steps"><div><span class="op">início</span>${M(start)}</div>` +
        steps.map((s, k) => `<div><span class="op">${k + 1}. ${s.desc}</span>${M(s.M)}</div>`).join('') + '</div>';
    }

    let lastOp = null;
    document.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', () => { lastOp = b.dataset.op; ops[lastOp](); }));
    $('calc-frac').addEventListener('change', () => { if (lastOp) ops[lastOp](); });
    lastOp = 'rref'; ops.rref();
  };
})();
