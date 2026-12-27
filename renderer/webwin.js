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

  // teia abandonada (estrago grande): com o movimento dos fios ligado, ela despenca e some em vez
  // de sumir de uma vez (a janela fica mais uns instantes na tela para isso)
  let caindo = null, guardada = null;
  api.on('web-set', (m) => {
    const antes = web, antesBox = box;
    web = m ? Web.from(m.data, m.W, m.H) : null;
    // teia guardada à mostra junto da temporária (fica parada, desenhada embaixo)
    guardada = m && m.guardada ? Web.from(m.guardada.data, m.guardada.W, m.guardada.H) : null;
    box = m ? m.box : null;
    if (web) { web.fisOn = fisOn; web.passoFisica(0); }
    caindo = !m && antes && antesBox && fisOn && antes.fisOn !== false ? { web: antes, box: antesBox, t: 0 } : null;
    brokenKey = '';
    dirty = true;
  });
  let fisOn = true;
  // ponteiro passando rápido perto da teia
  api.on('web-vento', (v) => { if (web && v && Number.isFinite(v.x) && Number.isFinite(v.y)) web.soprar(v.x, v.y, +v.vx || 0, +v.vy || 0); });

  api.on('web-progress', (p) => {
    if (!web || !p) return;
    const key = (p.broken || []).map((b) => b[0]).join(',');
    // fio rompido ou consertado, ou progresso voltou: redesenha a teia inteira
    if (key !== brokenKey || p.idx < web.idx) { web.cache = null; brokenKey = key; }
    web.broken = new Map(p.broken || []);
    web.idx = p.idx;
    web.frac = p.frac || 0;
    web.rfrac = p.rfrac || 0;
    web.ri = Number.isInteger(p.ri) ? p.ri : null;
    web.rrev = !!p.rrev;
    if (p.fisica != null) fisOn = web.fisOn = p.fisica !== false;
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
    // pontas recuando, fiapos caindo, vento: redesenha enquanto algo se mexe
    const fis = web ? web.passoFisica(dt) : false;
    if (!dirty && !mexeu && !fis && !caindo) return;
    dirty = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (caindo && !web) {
      // a teia abandonada despenca: desce acelerando, estica um pouco e some em ~1,6 s
      caindo.t += dt;
      const t = caindo.t, a = 1 - t / 1.6;
      if (a <= 0) { caindo = null; return; }
      const b = caindo.box, wb = caindo.web.bbox;
      ctx.setTransform(dpr, 0, 0, dpr, -b.x * dpr, -b.y * dpr);
      ctx.globalAlpha = a * a;
      ctx.translate(0, 40 * t * t);
      ctx.translate(0, wb.y); ctx.scale(1, 1 + 0.12 * t); ctx.translate(0, -wb.y);
      caindo.web.draw(ctx, dpr);
      ctx.globalAlpha = 1;
      return;
    }
    if (!web || !box) return;
    ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
    if (guardada) guardada.draw(ctx, dpr);
    // com peso ou vento, ao vivo (já inclui o fio sendo tecido e o conserto); sem eles, o cache
    const vento = web.pesosVento();
    if (pesos.length || vento.length) web.drawPulled(ctx, vento.length ? pesos.concat(vento) : pesos);
    else web.draw(ctx, dpr);
  }
  requestAnimationFrame(frame);
})();
