/* Inicialização */
(function () {
  'use strict';
  function boot() {
    setupTabs();
    const inits = [initTransform, initMatVec, initEigen, initMultiply, initDet, initDecomp, initCalc, initChallenge, initTheory];
    inits.forEach(fn => {
      try { fn(); } catch (e) { console.error('Erro ao iniciar seção:', fn.name, e); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
