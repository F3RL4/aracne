// Janela da teia: fica só sobre o canto onde a teia está e redesenha apenas quando ela muda.
// A simulação acontece na janela da aranha; aqui chegam a teia (pela semente) e o progresso.
(function () {
  const api = window.aracne;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let dpr = 1, web = null, box = null, dirty = true, brokenKey = '';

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
    if (dirty) {
      dirty = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (web && box) {
        ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
        web.draw(ctx, dpr);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
