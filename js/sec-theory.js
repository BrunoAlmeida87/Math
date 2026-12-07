/* 9. Resumo teórico */
(function () {
  'use strict';

  const CARDS = [
    {
      t: 'O que é uma matriz', go: ['transformacoes', [[3, 1], [0, 2]]],
      items: [
        'Tabela de números m×n (m linhas, n colunas).',
        'Uma matriz m×n representa uma <b>transformação linear</b> de ℝⁿ em ℝᵐ.',
        'As <b>colunas</b> são as imagens dos vetores da base canônica.',
        'Linear significa: A(u + v) = Au + Av e A(k·u) = k·Au.'
      ]
    },
    {
      t: 'Tipos especiais', go: ['transformacoes', [[2, 1], [1, 2]]],
      items: [
        '<b>Identidade I</b>: 1 na diagonal; não muda nada (AI = IA = A).',
        '<b>Diagonal</b>: estica cada eixo separadamente.',
        '<b>Triangular</b>: zeros acima ou abaixo da diagonal; autovalores = diagonal.',
        '<b>Simétrica</b> (A = Aᵀ): autovalores reais e autovetores ortogonais.',
        '<b>Ortogonal</b> (QᵀQ = I): rotações e reflexões; preserva comprimentos e ângulos.',
        '<b>Singular</b>: det = 0, não tem inversa.',
        '<b>Idempotente</b> (A² = A): projeções.'
      ]
    },
    {
      t: 'Operações', go: ['multiplicacao', null],
      items: [
        '<b>Soma</b>: elemento a elemento (mesmo tamanho).',
        '<b>Produto</b> (m×n)·(n×p) = m×p; entrada (i,j) = linha i · coluna j.',
        'AB ≠ BA em geral (a ordem das transformações importa).',
        '(AB)C = A(BC) — associativa.',
        '<b>Transposta</b>: (AB)ᵀ = BᵀAᵀ.',
        '<b>Inversa</b>: (AB)⁻¹ = B⁻¹A⁻¹ (desfazer na ordem contrária, como tirar meias e sapatos).'
      ]
    },
    {
      t: 'Determinante', go: ['determinante', [[2, 1], [1, 1.5]]],
      items: [
        'Fator de escala de <b>área</b> (2D) ou <b>volume</b> (3D), com sinal.',
        '2×2: det = ad − bc. 3×3: regra de Sarrus ou cofatores.',
        'det(AB) = det(A)·det(B); det(Aᵀ) = det(A); det(A⁻¹) = 1/det(A).',
        'det < 0: inverte orientação. det = 0: achata (colunas dependentes).',
        'Trocar duas linhas troca o sinal; multiplicar uma linha por k multiplica o det por k.'
      ]
    },
    {
      t: 'Inversa e sistemas lineares', go: ['calculadora', null],
      items: [
        'A⁻¹ existe ⇔ det(A) ≠ 0 ⇔ posto completo ⇔ núcleo = {0}.',
        '2×2: A⁻¹ = (1/det)·[d −b; −c a].',
        'Sistema Ax = b: se A é invertível, x = A⁻¹b (solução única).',
        'Na prática resolve-se por <b>eliminação de Gauss</b> (escalonamento).',
        'Sem inversa: o sistema é impossível ou tem infinitas soluções.'
      ]
    },
    {
      t: 'Posto, imagem e núcleo', go: ['determinante', [[1, 2], [0.5, 1]]],
      items: [
        '<b>Imagem</b> (espaço coluna): todos os vetores Ax possíveis.',
        '<b>Núcleo</b> (kernel): todos os x com Ax = 0.',
        '<b>Posto</b> = dimensão da imagem = nº de pivôs.',
        '<b>Teorema do posto-nulidade</b>: posto + dim(núcleo) = nº de colunas.'
      ]
    },
    {
      t: 'Autovalores e autovetores', go: ['autovalores', [[2, 1], [1, 2]]],
      items: [
        'A·v = λ·v com v ≠ 0: v não muda de direção, só escala por λ.',
        'λ são as raízes de det(A − λI) = 0 (polinômio característico).',
        'Soma dos λ = traço; produto dos λ = determinante.',
        'λ complexos ⇒ a matriz gira (sem direções invariantes reais).',
        'Autovetores de λ distintos são linearmente independentes.',
        '<b>Cayley-Hamilton</b>: toda matriz satisfaz seu polinômio característico: A² − tr(A)·A + det(A)·I = 0.'
      ]
    },
    {
      t: 'Diagonalização', go: ['decomposicao', [[3, 1], [0, 2]]],
      items: [
        'Se há n autovetores independentes: A = P·D·P⁻¹.',
        'P tem os autovetores nas colunas; D tem os autovalores na diagonal.',
        'Facilita potências: Aᵏ = P·Dᵏ·P⁻¹ (sistemas dinâmicos, Fibonacci, cadeias de Markov).',
        '<b>Teorema espectral</b>: simétrica ⇒ A = QΛQᵀ com Q ortogonal.'
      ]
    },
    {
      t: 'SVD — Decomposição em valores singulares', go: ['decomposicao', [[1, 1], [0, 1]]],
      items: [
        'Toda matriz: A = U·Σ·Vᵀ (rotação/reflexão · escala · rotação/reflexão).',
        'σᵢ = √(autovalores de AᵀA), sempre ≥ 0.',
        'Círculo unitário → elipse de semi-eixos σ₁, σ₂.',
        'Usos: compressão de imagem, PCA, mínimos quadrados, pseudo-inversa.'
      ]
    },
    {
      t: 'Onde isso aparece', go: null,
      items: [
        '<b>Computação gráfica</b>: rotacionar, escalar e projetar objetos 3D.',
        '<b>Google PageRank</b>: autovetor dominante de uma matriz de links.',
        '<b>Machine learning</b>: redes neurais são multiplicações de matrizes.',
        '<b>Física</b>: tensores de inércia, mecânica quântica (autovalores = energias).',
        '<b>Estatística</b>: matriz de covariância e PCA.',
        '<b>Engenharia</b>: vibrações (modos = autovetores), circuitos, estruturas.'
      ]
    }
  ];

  window.initTheory = function () {
    const box = $('theory');
    box.innerHTML = CARDS.map((c, k) => `
      <div class="card">
        <h4>${c.t}</h4>
        <ul>${c.items.map(i => `<li>${i}</li>`).join('')}</ul>
        ${c.go ? `<div class="ex"><a data-k="${k}">▶ ver em ação</a></div>` : ''}
      </div>`).join('');
    box.querySelectorAll('a[data-k]').forEach(a => a.addEventListener('click', () => {
      const [sec, M] = CARDS[+a.dataset.k].go;
      if (M) Store.set(M, 'theory');
      showSection('sec-' + sec);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
  };
})();
