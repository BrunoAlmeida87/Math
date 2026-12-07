/* ==========================================================
   Núcleo: estado compartilhado, componentes de UI, abas
   ========================================================== */
(function (global) {
  'use strict';

  /* ---------- Estado compartilhado: a matriz A ---------- */
  const Store = {
    A: [[3, 1], [0, 2]],
    _subs: [],
    set(A, src) {
      this.A = A.map(r => r.map(x => Math.round(x * 1000) / 1000));
      this._subs.forEach(fn => fn(this.A, src));
    },
    subscribe(fn) { this._subs.push(fn); }
  };

  /* ---------- Matrizes pré-definidas ---------- */
  const r45 = Math.SQRT1_2;
  const PRESETS = [
    { name: 'Identidade', M: [[1, 0], [0, 1]] },
    { name: 'Rotação 90°', M: [[0, -1], [1, 0]] },
    { name: 'Rotação 45°', M: [[r45, -r45], [r45, r45]] },
    { name: 'Escala ×2', M: [[2, 0], [0, 2]] },
    { name: 'Esticar em x', M: [[2, 0], [0, 1]] },
    { name: 'Cisalhamento', M: [[1, 1], [0, 1]] },
    { name: 'Reflexão (eixo x)', M: [[1, 0], [0, -1]] },
    { name: 'Reflexão (y = x)', M: [[0, 1], [1, 0]] },
    { name: 'Projeção (eixo x)', M: [[1, 0], [0, 0]] },
    { name: 'Singular (posto 1)', M: [[1, 2], [0.5, 1]] },
    { name: 'Simétrica', M: [[2, 1], [1, 2]] },
    { name: 'Triangular', M: [[3, 1], [0, 2]] },
    { name: 'λ complexos', M: [[1, -2], [1, 1]] },
    { name: 'λ repetido', M: [[2, 1], [0, 2]] },
    { name: 'λ negativo', M: [[-1, 1], [0, 2]] }
  ];

  /* ---------- HTML de matriz com colchetes ---------- */
  function matHTML(M, opts = {}) {
    const n = M[0].length;
    const f = opts.frac ? frac : (x => fmt(x, opts.dp == null ? 2 : opts.dp));
    let h = `<span class="mat${opts.cls ? ' ' + opts.cls : ''}" style="grid-template-columns:repeat(${n},auto)">`;
    M.forEach((row, i) => row.forEach((x, j) => {
      let cls = 'c';
      if (opts.colorCols && n === 2) cls += j === 0 ? ' ci' : ' cj';
      if (opts.hlRow === i) cls += ' hl';
      if (opts.hlCol === j) cls += ' hl';
      if (opts.hlCell && opts.hlCell[0] === i && opts.hlCell[1] === j) cls += ' hl2';
      h += `<span class="${cls}" data-i="${i}" data-j="${j}">${typeof x === 'string' ? x : f(x)}</span>`;
    }));
    return h + '</span>';
  }
  function vecHTML(v, opts = {}) { return matHTML(v.map(x => [x]), opts); }

  /* ---------- Editor de matriz 2×2 ---------- */
  function matrixEditor(container, get, set, opts = {}) {
    container.classList.add('mat-editor');
    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'mat edit';
    wrap.style.gridTemplateColumns = 'repeat(2,auto)';
    const inputs = [];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const inp = document.createElement('input');
      inp.type = 'number'; inp.step = '0.1';
      inp.className = opts.colorCols === false ? '' : (j === 0 ? 'ci' : 'cj');
      inp.setAttribute('aria-label', `${opts.name || 'A'} linha ${i + 1} coluna ${j + 1}`);
      inp.addEventListener('input', () => {
        const v = parseFloat(inp.value);
        if (isNaN(v)) return;
        const M = LA.clone(get());
        M[i][j] = v;
        set(M);
      });
      inputs.push(inp);
      wrap.appendChild(inp);
    }
    if (opts.name) {
      const lab = document.createElement('span');
      lab.className = 'mat-name';
      lab.textContent = opts.name + ' =';
      container.appendChild(lab);
    }
    container.appendChild(wrap);
    const update = () => {
      const M = get();
      inputs.forEach((inp, k) => {
        if (document.activeElement === inp) return;
        const v = M[k >> 1][k & 1];
        inp.value = Math.round(v * 1000) / 1000;
      });
    };
    update();
    return { update };
  }

  /* ---------- Botões de presets ---------- */
  function presetButtons(container, onPick, list = PRESETS) {
    container.classList.add('presets');
    container.innerHTML = '';
    list.forEach(p => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = p.name;
      b.addEventListener('click', () => onPick(LA.clone(p.M), p));
      container.appendChild(b);
    });
  }

  function presetSelect(select, onPick, list = PRESETS) {
    select.innerHTML = '<option value="">Pré-definidas…</option>' +
      list.map((p, k) => `<option value="${k}">${p.name}</option>`).join('');
    select.addEventListener('change', () => {
      if (select.value === '') return;
      onPick(LA.clone(list[+select.value].M));
      select.value = '';
    });
  }

  /* ---------- Animação de um parâmetro t ---------- */
  function animate(from, to, ms, onStep, onDone) {
    const t0 = performance.now();
    let stopped = false;
    const ease = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    function frame(now) {
      if (stopped) return;
      const u = Math.min(1, (now - t0) / ms);
      onStep(from + (to - from) * ease(u));
      if (u < 1) requestAnimationFrame(frame); else if (onDone) onDone();
    }
    requestAnimationFrame(frame);
    return { stop() { stopped = true; } };
  }

  /* ---------- Abas ---------- */
  function setupTabs() {
    const subBtns = document.querySelectorAll('[data-sub]');
    function show(id, push = true) {
      const sec = document.getElementById(id);
      if (!sec) return;
      document.querySelectorAll('.sub').forEach(s => s.classList.toggle('active', s.id === id));
      subBtns.forEach(b => b.classList.toggle('active', b.dataset.sub === id));
      if (push) history.replaceState(null, '', '#' + id.replace('sec-', ''));
      window.dispatchEvent(new Event('resize'));
    }
    subBtns.forEach(b => b.addEventListener('click', () => show(b.dataset.sub)));
    const hash = location.hash.slice(1);
    if (hash && document.getElementById('sec-' + hash)) show('sec-' + hash, false);
    global.showSection = show;
  }

  function checkbox(id) { return document.getElementById(id); }
  function $(id) { return document.getElementById(id); }

  global.Store = Store;
  global.PRESETS = PRESETS;
  global.matHTML = matHTML;
  global.vecHTML = vecHTML;
  global.matrixEditor = matrixEditor;
  global.presetButtons = presetButtons;
  global.presetSelect = presetSelect;
  global.animate = animate;
  global.setupTabs = setupTabs;
  global.$ = $;
  global.checkbox = checkbox;
})(window);
