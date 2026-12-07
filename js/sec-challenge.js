/* 8. Desafios */
(function () {
  'use strict';

  const LEVELS = [
    { text: 'Gire a figura 90° no sentido anti-horário.', T: [[0, -1], [1, 0]], hint: 'î = (1,0) deve ir para (0,1) e ĵ = (0,1) para (−1,0).' },
    { text: 'Espelhe a figura em relação ao eixo y.', T: [[-1, 0], [0, 1]], hint: 'î inverte o sentido; ĵ fica parado.' },
    { text: 'Dobre o tamanho da figura (sem girar).', T: [[2, 0], [0, 2]], hint: 'Escala uniforme: os dois vetores-base dobram.' },
    { text: 'Aplique um cisalhamento: incline a figura para a direita.', T: [[1, 1], [0, 1]], hint: 'î fica em (1,0); ĵ desliza para (1,1).' },
    { text: 'Achate tudo sobre o eixo x (projeção).', T: [[1, 0], [0, 0]], hint: 'ĵ vai para a origem. det = 0!' },
    { text: 'Reflita a figura na reta y = x.', T: [[0, 1], [1, 0]], hint: 'î e ĵ trocam de lugar.' },
    { text: 'Gire 180°.', T: [[-1, 0], [0, -1]], hint: 'Os dois vetores invertem o sentido. É o mesmo que escalar por −1.' },
    { text: 'Estique ×3 na horizontal e encolha pela metade na vertical.', T: [[3, 0], [0, 0.5]], hint: 'Matriz diagonal: î → (3,0), ĵ → (0, 0.5).' },
    { text: 'Matriz com autovetores (1,1) e (1,−1), e autovalores 3 e 1.', T: [[2, 1], [1, 2]], hint: 'A = P·D·P⁻¹. Tente î → (2,1) e ĵ → (1,2).' },
    { text: 'Gire 90° no sentido horário e depois dobre o tamanho.', T: [[0, 2], [-2, 0]], hint: 'Composição: 2I · R(−90°). î → (0,−2).' },
    { text: 'Desafio livre: descubra a matriz misteriosa.', T: [[1, -1], [1, 1]], hint: 'É uma rotação de 45° combinada com escala √2.' },
    { text: 'Último: matriz que inverte a orientação e tem det = −2.', T: [[1, 1], [2, 0]], hint: 'î → (1,2), ĵ → (1,0). det = 1·0 − 1·2 = −2.' }
  ];

  window.initChallenge = function () {
    let level = 0;
    let A = LA.I();
    const done = new Set(JSON.parse(localStorage.getItem('mv-ch-done') || '[]'));
    let won = false;

    const plane = new Plane($('cv-ch'), {
      range: 4.5,
      onDraw(p) {
        const T = LEVELS[level].T;
        p.baseGrid();
        p.grid(A, { color: 'rgba(96,140,255,0.4)' });
        p.polygon(F_SHAPE.map(q => LA.apply(T, q)), 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.85)', 2.5, [7, 5]);
        p.polygon(F_SHAPE.map(q => LA.apply(A, q)), won ? 'rgba(61,220,132,0.35)' : COLORS.shape, won ? COLORS.i : COLORS.x, 2);
        p.arrow(LA.col(A, 0), COLORS.i, { width: 4, label: 'î' });
        p.arrow(LA.col(A, 1), COLORS.j, { width: 4, label: 'ĵ' });
        if (won) p.text(14, 28, '✓ Perfeito!', COLORS.i, '800 20px system-ui');
      }
    });
    plane.addHandle({ color: COLORS.i, get: () => LA.col(A, 0), set: (w) => { A = LA.fromCols(w, LA.col(A, 1)); check(); } });
    plane.addHandle({ color: COLORS.j, get: () => LA.col(A, 1), set: (w) => { A = LA.fromCols(LA.col(A, 0), w); check(); } });

    const ed = matrixEditor($('ed-ch'), () => A, (M) => { A = M; check(); }, { name: 'A' });

    function check() {
      won = LA.dist(A, LEVELS[level].T) < 0.02;
      if (won) { done.add(level); localStorage.setItem('mv-ch-done', JSON.stringify([...done])); }
      const st = $('ch-status');
      st.className = 'status' + (won ? ' win' : '');
      st.innerHTML = won ? `Acertou! A = ${matHTML(A)} &nbsp; det = ${fmt(LA.det(A))}` :
        `Distância até a resposta: ${fmt(LA.dist(A, LEVELS[level].T), 2)}`;
      ed.update(); progress(); plane.request();
    }
    function progress() {
      $('ch-progress').innerHTML = LEVELS.map((_, k) => `<span class="${done.has(k) ? 'done' : ''} ${k === level ? 'cur' : ''}" title="Nível ${k + 1}"></span>`).join('');
    }
    function load(k) {
      level = (k + LEVELS.length) % LEVELS.length;
      A = LA.I();
      $('ch-level').textContent = `Nível ${level + 1} de ${LEVELS.length}`;
      $('ch-text').textContent = LEVELS[level].text;
      $('ch-hint-text').innerHTML = '';
      check();
    }
    $('ch-prev').addEventListener('click', () => load(level - 1));
    $('ch-next').addEventListener('click', () => load(level + 1));
    $('ch-reset').addEventListener('click', () => load(level));
    $('ch-hint').addEventListener('click', () => {
      const L = LEVELS[level];
      const shown = $('ch-hint-text').innerHTML;
      $('ch-hint-text').innerHTML = !shown ? `<div class="note">💡 ${L.hint}</div>` :
        `<div class="note">💡 ${L.hint}</div><div class="eq">Resposta: ${matHTML(L.T, { colorCols: true })}</div>`;
    });
    load(0);
  };
})();
