// Janela da teia: fica só sobre o canto onde a teia está e redesenha apenas quando ela muda.
// A simulação acontece na janela da aranha; aqui chegam a teia (pela semente) e o progresso.
(function () {
  const api = window.aracne;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let dpr = 1, web = null, box = null, dirty = true, brokenKey = '';
  // pesos sobre a teia (aranha, insetos presos): chegam ~20×/s. O desenho persegue o último valor
  // suavemente (sem degraus a cada mensagem) e, quando um peso some, a teia volta ao lugar devagar.
  // Com os pesos parados (ela descansando no centro), não redesenha nada.
  let alvo = [], alvoT = 0, pesos = [];
  const ok = (q) => q && Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.s);
  api.on('web-pull', (p) => { alvo = Array.isArray(p) ? p.filter(ok) : []; alvoT = performance.now(); });

  // aproxima os pesos desenhados dos recebidos; devolve se algo mudou o bastante para redesenhar
  function suavizar(dt) {
    const k = 1 - Math.exp(-dt * 20), solta = 1 - Math.exp(-dt * 9);
    const usados = new Set(), novos = [];
    let mudou = false;
    for (const a of alvo) {
      // o mesmo peso do quadro anterior: o mais perto (a aranha anda, o inseto fica no lugar)
      let ant = null, bd = 60 * 60;
      for (const p of pesos) {
        if (usados.has(p)) continue;
        const d = (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
        if (d < bd) { bd = d; ant = p; }
      }
      if (ant) usados.add(ant);
      const p = ant || { x: a.x, y: a.y, s: 0 };
      const n = { x: p.x + (a.x - p.x) * k, y: p.y + (a.y - p.y) * k, s: p.s + (a.s - p.s) * k };
      if (!ant || Math.abs(n.x - p.x) + Math.abs(n.y - p.y) > 0.02 || Math.abs(n.s - p.s) > 0.002) mudou = true;
      novos.push(n);
    }
    // os que sumiram: a teia assenta
    for (const p of pesos) {
      if (usados.has(p)) continue;
      mudou = true;
      const s = p.s * (1 - solta);
      if (s > 0.003) novos.push({ x: p.x, y: p.y, s });
    }
    pesos = novos;
    return mudou;
  }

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

  let ultimo = 0, ultimoTick = 0, rafIv = 1000 / 60, ticks = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    // num divisor inteiro da taxa do monitor, ~60 qps ou mais (como a janela da aranha: ela anda
    // em cima da teia e as duas precisam se mexer no mesmo ritmo)
    const iv = now - ultimoTick;
    ultimoTick = now;
    if (iv > 2 && iv < 40) rafIv += (iv - rafIv) * 0.05;
    if (++ticks < Math.max(1, Math.floor(1000 / rafIv / 60 + 0.05))) return;
    ticks = 0;
    const dt = Math.min(0.1, (now - ultimo) / 1000);
    ultimo = now;
    // sem notícia dos pesos há um tempo: a teia volta ao lugar
    if (alvo.length && now - alvoT > 400) alvo = [];
    const mexeu = alvo.length || pesos.length ? suavizar(dt) : false;
    if (!dirty && !mexeu) return;
    dirty = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!web || !box) return;
    ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
    // com peso em cima, ao vivo (já inclui o fio sendo tecido e o conserto); sem peso, o cache
    if (pesos.length) web.drawPulled(ctx, pesos);
    else web.draw(ctx, dpr);
  }
  requestAnimationFrame(frame);
})();
