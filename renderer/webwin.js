// Janela da teia: fica só sobre o canto onde a teia está e redesenha apenas quando ela muda.
// A simulação acontece na janela da aranha; aqui chegam a teia (pela semente) e o progresso.
(function () {
  const api = window.aracne;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let dpr = 1, web = null, box = null, dirty = true, brokenKey = '';
  // pesos sobre a teia (aranha, insetos presos): enquanto houver, desenha ao vivo; depois volta ao normal
  let pulls = [], pullsT = 0, amort = 0, lastPulls = null;
  api.on('web-pull', (p) => { pulls = Array.isArray(p) ? p : []; pullsT = performance.now(); if (pulls.length) amort = 1; dirty = true; });

  function resize() {
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    if (web) web.cache = null;
    dirty = true;
  }
  addEventListener('resize', resize);
  resize();

  api.on('web-set', (m) => {
    web = m ? Web.from(m.data, m.W, m.H) : null;
    box = m ? m.box : null;
    brokenKey = '';
    dirty = true;
  });

  api.on('web-progress', (p) => {
    if (!web || !p) return;
    const key = (p.broken || []).map((b) => b[0]).join(',');
    // fio rompido ou consertado, ou progresso voltou: redesenha a teia inteira
    if (key !== brokenKey || p.idx < web.idx) { web.cache = null; brokenKey = key; }
    web.broken = new Map(p.broken || []);
    web.idx = p.idx;
    web.frac = p.frac || 0;
    web.rfrac = p.rfrac || 0;
    dirty = true;
  });

  function frame() {
    // sem notícia dos pesos há um tempo: a teia volta ao lugar devagar
    if (pulls.length && performance.now() - pullsT > 400) pulls = [];
    const vivo = web && box && (pulls.length || amort > 0.02);
    if (dirty || vivo) {
      dirty = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (web && box) {
        ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
        if (vivo) {
          if (!pulls.length) amort *= 0.86; // assentando
          const lista = pulls.length ? pulls : (lastPulls || []).map((p) => ({ ...p, s: p.s * amort }));
          if (pulls.length) lastPulls = pulls;
          web.drawPulled(ctx, lista);
          if (web.repairing && web.rfrac > 0) web.drawSeg(ctx, web.segs[web.repairIdx()], web.rfrac);
        } else web.draw(ctx, dpr);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
