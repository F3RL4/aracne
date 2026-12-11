// Modelos de teia da versão grátis além da orbicular de sempre (Web.ESTILOS): 'canto' (teia de canto
// clássica: centro perto do canto, raios retos em leque, cada trecho da espiral curvado para o centro) e
// 'irregular' (emaranhado no canto, com esconderijo e fios pendentes com cola na ponta).
// Carregado na página da aranha, no Ninho e na janela da teia (que recria a teia pela semente).
(function () {
  if (!window.Web || !window.U) return;
  const { lerp, clamp, TAU } = U;
  const ESTILOS = Web.ESTILOS;
  const K = { frame: 0, radial: 1, hub: 2, spiral: 3, move: 4, deco: 5 };

  ESTILOS.canto = {
    raio: 1.6, capricho: 0.45,
    Lx: (rand) => rand(2.4, 2.8), Ly: (rand) => rand(1.6, 1.9), sagB: (rand) => rand(0.04, 0.07),
    raios: (rnd) => 12 + ((rnd() * 3) | 0), folga: (rand) => rand(0.002, 0.008),
    voltas: (rOut, rIn, R, clamp) => Math.round(clamp((rOut - rIn) / (R * 0.2), 6, 13)),
    trecho(seg, prev, q, hub, lerp) {
      const cl = Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      let a0 = prev;
      for (let i = 1; i <= 3; i++) {
        const t = i / 3, x = lerp(prev[0], q[0], t), y = lerp(prev[1], q[1], t);
        const hx = hub.x - x, hy = hub.y - y, hd = Math.hypot(hx, hy) || 1, k = i < 3 ? 4 * t * (1 - t) * cl * 0.2 : 0;
        const b = [x + (hx / hd) * k, y + (hy / hd) * k];
        seg(a0[0], a0[1], b[0], b[1], 'spiral', true, 0);
        a0 = b;
      }
    },
  };

  // ---------- ferramentas dos geradores ----------
  // Coordenadas locais do canto: x se afasta da parede do lado, y se afasta da parede de cima (cantos de
  // cima) ou do chão (cantos de baixo).
  function kit(a) {
    const rnd = U.rng(a.seed || 1);
    const rand = (x, y) => x + rnd() * (y - x);
    const left = a.corner === 'tl' || a.corner === 'bl', top = a.corner === 'tl' || a.corner === 'tr';
    const Cx = a.ox + (left ? 0 : a.W), Cy = a.oy + (top ? 0 : a.H);
    const sx = left ? 1 : -1, sy = top ? 1 : -1;
    const P = (x, y) => [Cx + sx * x, Cy + sy * y];
    const segs = [];
    let pos = null;
    const seg = (ax, ay, bx, by, kind, silk, sag = 0) => { segs.push([ax, ay, bx, by, K[kind], silk ? 1 : 0, sag]); pos = [bx, by]; };
    // anda (sem seda) até p
    const ir = (p) => {
      if (!pos) { pos = p; return; }
      if (Math.abs(pos[0] - p[0]) > 0.01 || Math.abs(pos[1] - p[1]) > 0.01) seg(pos[0], pos[1], p[0], p[1], 'move', false);
    };
    // fio de seda de p a q (anda até p antes, se precisar)
    const fio = (p, q, kind, sag = 0) => { ir(p); seg(p[0], p[1], q[0], q[1], kind, true, sag); };
    const pick = (lista) => lista[(rnd() * lista.length) | 0];
    return { rnd, rand, pick, left, top, Cx, Cy, sx, sy, P, segs, seg, ir, fio };
  }

  // caixa dos fios como polígono (para "dentro da teia" nos modelos sem moldura fechada)
  function caixa(segs) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of segs) { x0 = Math.min(x0, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); x1 = Math.max(x1, s[0], s[2]); y1 = Math.max(y1, s[1], s[3]); }
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  }

  // Emaranhado: cada nó se liga ao vizinho mais perto e a mais 2 ou 3 nós sorteados a meia distância.
  function emaranhado(k, nos, ancoras, R, kind) {
    const { rand, rnd, fio } = k;
    const todos = nos.concat(ancoras);
    const feitos = new Set();
    const liga = (p, q) => {
      const key = [p, q].map((v) => v.join(',')).sort().join('|');
      if (p === q || feitos.has(key)) return;
      feitos.add(key);
      fio(p, q, kind, rand(0, 0.025));
    };
    for (const p of nos) {
      const dist = todos.filter((q) => q !== p).map((q) => [Math.hypot(q[0] - p[0], q[1] - p[1]), q]).sort((u, v) => u[0] - v[0]);
      if (dist.length) liga(p, dist[0][1]);
      const meio = dist.filter(([d]) => d > R * 0.3 && d < R * 1.3);
      for (let i = 0, n = 2 + ((rnd() * 2) | 0); i < n && meio.length; i++) liga(p, meio.splice((rnd() * meio.length) | 0, 1)[0][1]);
    }
  }

  // ---------- irregular ----------
  ESTILOS.irregular = {
    gerar(a) {
      const k = kit(a), R = a.R, { rand, rnd, P, fio, ir } = k;
      const X = R * rand(1.9, 2.5), Y = R * rand(1.9, 2.5);
      const anc = [];
      for (let i = 0; i < 4; i++) anc.push(P(X * rand(0.15, 1), 0), P(0, Y * rand(0.15, 1)));
      const nos = [];
      const nN = 22 + ((rnd() * 11) | 0);
      for (let i = 0; i < nN; i++) nos.push(P(X * (0.08 + 0.92 * rnd() ** 1.4), Y * (0.08 + 0.92 * rnd() ** 1.4)));
      const perto = (p, lista, n) => lista.filter((q) => q !== p).map((q) => [Math.hypot(q[0] - p[0], q[1] - p[1]), q]).sort((u, v) => u[0] - v[0]).slice(0, n).map((x) => x[1]);
      // amarras: cada ponto na parede vai até o nó mais perto
      for (const p of anc) fio(p, perto(p, nos, 1)[0], 'radial', rand(0, 0.01));
      // emaranhado de fios finos cruzados
      emaranhado(k, nos, anc, R, 'hub');
      // esconderijo: um nó mais denso perto do canto
      const hp = P(R * rand(0.32, 0.45), R * rand(0.32, 0.45));
      for (let i = 0; i < 18; i++) {
        const t = rand(0, TAU), r = R * rand(0.1, 0.24);
        fio(hp, [hp[0] + Math.cos(t) * r, hp[1] + Math.sin(t) * r], 'hub', rand(0, 0.03));
      }
      const spiralStart = k.segs.length;
      // fios pendentes com cola na ponta, dos nós mais baixos (no canto de baixo, chegam ao chão)
      const baixos = nos.slice().sort((p, q) => q[1] - p[1]).slice(0, 4 + ((rnd() * 4) | 0));
      for (const n of baixos) {
        const L = k.top ? R * rand(0.6, 1.4) : k.Cy - n[1];
        if (L < R * 0.25) continue;
        const fim = [n[0] + rand(-0.03, 0.03) * R, n[1] + L];
        const cola = [lerp(n[0], fim[0], 0.75), fim[1] - Math.min(L * 0.25, R * 0.25)];
        fio(n, cola, 'radial', 0);
        fio(cola, fim, 'spiral', 0);
      }
      ir(hp);
      return { hub: { x: hp[0], y: hp[1] }, frame: caixa(k.segs), segs: k.segs, spiralStart };
    },
  };

  // pontas sempre dentro da tela (amarras às vezes passam uns pixels da borda)
  const gerarIrr = ESTILOS.irregular.gerar;
  ESTILOS.irregular.gerar = (a) => {
    const g = gerarIrr(a);
    for (const f of g.segs) { f[0] = clamp(f[0], a.ox, a.ox + a.W); f[2] = clamp(f[2], a.ox, a.ox + a.W); f[1] = clamp(f[1], a.oy, a.oy + a.H); f[3] = clamp(f[3], a.oy, a.oy + a.H); }
    return g;
  };
  // ferramentas para outros módulos
  Web.ferramentas = { kit, caixa, emaranhado };
})();
