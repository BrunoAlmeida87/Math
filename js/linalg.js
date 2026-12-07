/* ==========================================================
   Álgebra linear: utilidades 2×2 (LA) e n×n (MX)
   ========================================================== */
(function (global) {
  'use strict';

  const LA = {
    I() { return [[1, 0], [0, 1]]; },
    clone(A) { return A.map(r => r.slice()); },
    mul(A, B) {
      return [
        [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
        [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]
      ];
    },
    apply(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]]; },
    add(A, B) { return [[A[0][0] + B[0][0], A[0][1] + B[0][1]], [A[1][0] + B[1][0], A[1][1] + B[1][1]]]; },
    scale(A, k) { return [[A[0][0] * k, A[0][1] * k], [A[1][0] * k, A[1][1] * k]]; },
    lerp(A, B, t) {
      return [
        [A[0][0] + (B[0][0] - A[0][0]) * t, A[0][1] + (B[0][1] - A[0][1]) * t],
        [A[1][0] + (B[1][0] - A[1][0]) * t, A[1][1] + (B[1][1] - A[1][1]) * t]
      ];
    },
    det(A) { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; },
    trace(A) { return A[0][0] + A[1][1]; },
    transpose(A) { return [[A[0][0], A[1][0]], [A[0][1], A[1][1]]]; },
    inv(A) {
      const d = LA.det(A);
      if (Math.abs(d) < 1e-10) return null;
      return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
    },
    rot(t) { const c = Math.cos(t), s = Math.sin(t); return [[c, -s], [s, c]]; },
    diag(a, b) { return [[a, 0], [0, b]]; },
    col(A, j) { return [A[0][j], A[1][j]]; },
    fromCols(u, v) { return [[u[0], v[0]], [u[1], v[1]]]; },
    equal(A, B, tol = 1e-9) {
      return Math.abs(A[0][0] - B[0][0]) < tol && Math.abs(A[0][1] - B[0][1]) < tol &&
        Math.abs(A[1][0] - B[1][0]) < tol && Math.abs(A[1][1] - B[1][1]) < tol;
    },
    dist(A, B) {
      return Math.hypot(A[0][0] - B[0][0], A[0][1] - B[0][1], A[1][0] - B[1][0], A[1][1] - B[1][1]);
    },
    norm(v) { return Math.hypot(v[0], v[1]); },
    normalize(v) { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; },
    dot(u, v) { return u[0] * v[0] + u[1] * v[1]; },
    cross(u, v) { return u[0] * v[1] - u[1] * v[0]; },
    rank(A, tol = 1e-9) {
      const zero = A.every(r => r.every(x => Math.abs(x) < tol));
      if (zero) return 0;
      return Math.abs(LA.det(A)) < tol ? 1 : 2;
    },

    /** Autovalores/autovetores de uma matriz 2×2 */
    eig(A) {
      const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
      const tr = a + d, det = a * d - b * c;
      const disc = tr * tr / 4 - det;
      const tol = 1e-9 * Math.max(1, tr * tr);
      if (disc < -tol) {
        return { type: 'complex', re: tr / 2, im: Math.sqrt(-disc), tr, det, disc };
      }
      const s = Math.sqrt(Math.max(0, disc));
      const l1 = tr / 2 + s, l2 = tr / 2 - s;
      const vecFor = (l) => {
        const r1 = [a - l, b], r2 = [c, d - l];
        const n1 = Math.hypot(r1[0], r1[1]), n2 = Math.hypot(r2[0], r2[1]);
        const r = n1 >= n2 ? r1 : r2;
        if (Math.max(n1, n2) < 1e-7) return null;
        return LA.nice([-r[1], r[0]]);
      };
      if (s < 1e-6) {
        const v = vecFor(l1);
        if (!v) return { type: 'scalar', values: [l1, l1], vectors: [[1, 0], [0, 1]], tr, det, disc };
        return { type: 'defective', values: [l1, l1], vectors: [v], tr, det, disc };
      }
      return { type: 'real', values: [l1, l2], vectors: [vecFor(l1), vecFor(l2)], tr, det, disc };
    },

    /** Vetor "bonito": maior componente = 1 (positiva) */
    nice(v) {
      const m = Math.abs(v[0]) >= Math.abs(v[1]) ? v[0] : v[1];
      if (Math.abs(m) < 1e-12) return [0, 0];
      return [v[0] / m, v[1] / m];
    },

    /**
     * SVD 2×2 em forma fechada:  A = Rot(phi) · diag(sx, sy) · Rot(theta)
     * sx >= |sy| >= 0 ; sy < 0 quando det(A) < 0 (reflexão).
     */
    svd(A) {
      const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
      const E = (a + d) / 2, F = (a - d) / 2, G = (c + b) / 2, H = (c - b) / 2;
      const Q = Math.hypot(E, H), R = Math.hypot(F, G);
      const sx = Q + R, sy = Q - R;
      const a1 = Math.atan2(G, F), a2 = Math.atan2(H, E);
      let theta = (a2 - a1) / 2, phi = (a2 + a1) / 2;
      return { phi, theta, sx, sy };
    },

    wrapAngle(a) {
      while (a > Math.PI) a -= 2 * Math.PI;
      while (a <= -Math.PI) a += 2 * Math.PI;
      return a;
    },

    /**
     * Interpolação suave de I até A (para animações).
     * Usa decomposição polar quando a interpolação linear "encolheria" demais
     * (ex.: rotações grandes), senão interpolação linear (estilo 3Blue1Brown).
     */
    interp(A, t) {
      if (t <= 0) return LA.I();
      if (t >= 1) return LA.clone(A);
      const I = LA.I();
      const dA = LA.det(A);
      if (dA > 1e-6) {
        let minDet = Infinity;
        for (let k = 1; k < 20; k++) minDet = Math.min(minDet, LA.det(LA.lerp(I, A, k / 20)));
        if (minDet < 0.6 * Math.min(1, dA)) {
          const { phi, theta } = LA.svd(A);
          const ang = LA.wrapAngle(phi + theta);
          const R = LA.rot(ang);
          const S = LA.mul(LA.transpose(R), A);
          return LA.mul(LA.rot(ang * t), LA.lerp(I, S, t));
        }
      }
      return LA.lerp(I, A, t);
    },

    /** Classificação textual da transformação */
    classify(A) {
      const tags = [];
      const [[a, b], [c, d]] = A;
      const tol = 1e-6;
      const det = LA.det(A);
      const AtA = LA.mul(LA.transpose(A), A);
      if (LA.equal(A, LA.I(), tol)) return ['Identidade (não muda nada)'];
      if (Math.abs(b) < tol && Math.abs(c) < tol) {
        if (Math.abs(a - d) < tol) tags.push(a === 0 ? 'Matriz nula' : 'Escala uniforme (homotetia) por ' + fmt(a));
        else tags.push('Diagonal: escala os eixos separadamente');
      }
      if (LA.equal(AtA, LA.I(), 1e-4)) {
        if (det > 0) tags.push('Ortogonal: rotação de ' + fmt(LA.wrapAngle(Math.atan2(c, a)) * 180 / Math.PI, 1) + '°');
        else tags.push('Ortogonal: reflexão');
      }
      if (Math.abs(b - c) < tol) tags.push('Simétrica (autovetores perpendiculares)');
      if (Math.abs(det) < tol) tags.push('Singular: achata o plano (não invertível)');
      else if (det < 0) tags.push('Inverte a orientação (det < 0)');
      if (Math.abs(det - 1) < tol && Math.abs(b) + Math.abs(c) > tol && (Math.abs(c) < tol || Math.abs(b) < tol) && Math.abs(a - 1) < tol && Math.abs(d - 1) < tol)
        tags.push('Cisalhamento (preserva área)');
      const P = LA.mul(A, A);
      if (LA.equal(P, A, 1e-6) && !LA.equal(A, LA.I(), tol) && Math.abs(det) < tol && LA.rank(A) > 0) tags.push('Projeção (A² = A)');
      if (!tags.length) tags.push('Transformação linear geral');
      return tags;
    }
  };

  /* ---------------- n × n ---------------- */
  const MX = {
    zeros(r, c) { return Array.from({ length: r }, () => new Array(c).fill(0)); },
    identity(n) { const M = MX.zeros(n, n); for (let i = 0; i < n; i++) M[i][i] = 1; return M; },
    clone(A) { return A.map(r => r.slice()); },
    rows(A) { return A.length; },
    cols(A) { return A[0].length; },
    add(A, B) { return A.map((r, i) => r.map((x, j) => x + B[i][j])); },
    sub(A, B) { return A.map((r, i) => r.map((x, j) => x - B[i][j])); },
    scale(A, k) { return A.map(r => r.map(x => x * k)); },
    mul(A, B) {
      const n = A.length, m = B[0].length, p = B.length;
      const C = MX.zeros(n, m);
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        let s = 0; for (let k = 0; k < p; k++) s += A[i][k] * B[k][j];
        C[i][j] = s;
      }
      return C;
    },
    transpose(A) { return A[0].map((_, j) => A.map(r => r[j])); },
    trace(A) { let s = 0; for (let i = 0; i < A.length; i++) s += A[i][i]; return s; },
    clean(A, tol = 1e-10) { return A.map(r => r.map(x => (Math.abs(x) < tol ? 0 : x))); },

    /** Forma escalonada reduzida, registrando cada operação elementar */
    rref(A0, tol = 1e-10) {
      const A = MX.clone(A0);
      const R = A.length, C = A[0].length;
      const steps = [];
      const pivots = [];
      let r = 0;
      for (let c = 0; c < C && r < R; c++) {
        let p = r;
        for (let i = r + 1; i < R; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
        if (Math.abs(A[p][c]) < tol) continue;
        if (p !== r) {
          [A[p], A[r]] = [A[r], A[p]];
          steps.push({ desc: `L${r + 1} ↔ L${p + 1}`, M: MX.clean(A) });
        }
        const pv = A[r][c];
        if (Math.abs(pv - 1) > tol) {
          for (let j = 0; j < C; j++) A[r][j] /= pv;
          steps.push({ desc: `L${r + 1} ← L${r + 1} ÷ ${fmtNum(pv)}`, M: MX.clean(A) });
        }
        for (let i = 0; i < R; i++) {
          if (i === r) continue;
          const f = A[i][c];
          if (Math.abs(f) < tol) continue;
          for (let j = 0; j < C; j++) A[i][j] -= f * A[r][j];
          steps.push({ desc: `L${i + 1} ← L${i + 1} ${f >= 0 ? '−' : '+'} ${fmtNum(Math.abs(f))}·L${r + 1}`, M: MX.clean(A) });
        }
        pivots.push(c);
        r++;
      }
      return { R: MX.clean(A), steps, pivots, rank: pivots.length };
    },
    rank(A) { return MX.rref(A).rank; },
    det(A0) {
      const A = MX.clone(A0), n = A.length;
      let det = 1;
      for (let c = 0; c < n; c++) {
        let p = c;
        for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
        if (Math.abs(A[p][c]) < 1e-12) return 0;
        if (p !== c) { [A[p], A[c]] = [A[c], A[p]]; det = -det; }
        det *= A[c][c];
        for (let i = c + 1; i < n; i++) {
          const f = A[i][c] / A[c][c];
          for (let j = c; j < n; j++) A[i][j] -= f * A[c][j];
        }
      }
      return det;
    },
    inverse(A) {
      const n = A.length;
      const aug = A.map((r, i) => r.concat(MX.identity(n)[i]));
      const { R, rank } = MX.rref(aug);
      for (let i = 0; i < n; i++) if (Math.abs(R[i][i] - 1) > 1e-8) return null;
      if (rank < n) return null;
      return MX.clean(R.map(r => r.slice(n)));
    },
    nullspace(A, tol = 1e-8) {
      const { R, pivots } = MX.rref(A, tol);
      const C = A[0].length;
      const free = [];
      for (let j = 0; j < C; j++) if (!pivots.includes(j)) free.push(j);
      return free.map(f => {
        const v = new Array(C).fill(0);
        v[f] = 1;
        pivots.forEach((pc, i) => { v[pc] = -R[i][f]; });
        return v;
      });
    },
    householderQR(A) {
      const n = A.length;
      const R = MX.clone(A), Q = MX.identity(n);
      for (let k = 0; k < n - 1; k++) {
        const x = [];
        for (let i = k; i < n; i++) x.push(R[i][k]);
        const nx = Math.hypot(...x);
        if (nx < 1e-14) continue;
        const alpha = x[0] > 0 ? -nx : nx;
        const v = x.slice(); v[0] -= alpha;
        const nv = Math.hypot(...v);
        if (nv < 1e-14) continue;
        for (let i = 0; i < v.length; i++) v[i] /= nv;
        for (let j = 0; j < n; j++) {
          let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * R[k + i][j];
          for (let i = 0; i < v.length; i++) R[k + i][j] -= 2 * v[i] * s;
        }
        for (let i = 0; i < n; i++) {
          let s = 0; for (let l = 0; l < v.length; l++) s += Q[i][k + l] * v[l];
          for (let l = 0; l < v.length; l++) Q[i][k + l] -= 2 * s * v[l];
        }
      }
      return { Q, R };
    },
    /** Autovalores por iteração QR (retorna {re, im}) */
    eigenvalues(A0) {
      const n = A0.length;
      if (n === 1) return [{ re: A0[0][0], im: 0 }];
      let A = MX.clone(A0);
      for (let it = 0; it < 3000; it++) {
        const { Q, R } = MX.householderQR(A);
        A = MX.mul(R, Q);
      }
      const out = [];
      let i = 0;
      while (i < n) {
        const scale = Math.abs(A[i][i]) + (i + 1 < n ? Math.abs(A[i + 1][i + 1]) : 0) + 1e-12;
        if (i + 1 < n && Math.abs(A[i + 1][i]) > 1e-6 * Math.max(1, scale)) {
          const a = A[i][i], b = A[i][i + 1], c = A[i + 1][i], d = A[i + 1][i + 1];
          const tr = a + d, dt = a * d - b * c, disc = tr * tr / 4 - dt;
          if (disc >= 0) {
            const s = Math.sqrt(disc);
            out.push({ re: tr / 2 + s, im: 0 }, { re: tr / 2 - s, im: 0 });
          } else {
            const s = Math.sqrt(-disc);
            out.push({ re: tr / 2, im: s }, { re: tr / 2, im: -s });
          }
          i += 2;
        } else {
          out.push({ re: A[i][i], im: 0 });
          i += 1;
        }
      }
      return out.sort((p, q) => (q.re - p.re) || (q.im - p.im));
    }
  };

  /* ---------------- formatação ---------------- */
  function fmt(x, dp = 2) {
    if (!isFinite(x)) return x > 0 ? '∞' : '−∞';
    const p = Math.pow(10, dp);
    let r = Math.round(x * p) / p;
    if (r === 0) r = 0; // remove -0
    return String(r).replace('-', '−');
  }
  function fmtNum(x) { return fmt(x, 3); }

  /** Tenta mostrar como fração (ex.: 1/3); senão decimal */
  function frac(x, maxDen = 100) {
    if (!isFinite(x)) return fmt(x);
    if (Math.abs(x - Math.round(x)) < 1e-9) return fmt(Math.round(x), 0);
    const sign = x < 0 ? '−' : '';
    const ax = Math.abs(x);
    for (let q = 2; q <= maxDen; q++) {
      const p = Math.round(ax * q);
      if (Math.abs(ax - p / q) < 1e-9) return `${sign}${p}/${q}`;
    }
    return fmt(x, 4);
  }

  global.LA = LA;
  global.MX = MX;
  global.fmt = fmt;
  global.fmtNum = fmtNum;
  global.frac = frac;
})(window);
