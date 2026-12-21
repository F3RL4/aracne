// Teia orbicular construída passo a passo pela aranha (moldura → raios → espiral).
// Segmentos já tecidos são desenhados uma única vez num canvas de cache.
(function () {
  const { rand, clamp, lerp, TAU } = U;
  // 'deco': enfeite de seda grossa e sem cola (módulos extras)
  const KIND = ['frame', 'radial', 'hub', 'spiral', 'move', 'deco'];
  const SPIRAL = KIND.indexOf('spiral');
  // nível de bagunça das teias: 0 = geometria perfeita, 1 = padrão, 2 = bem desleixada
  const BAGUNCA = 1;
  // jeitos de tecer de módulos extras (Web.ESTILOS[nome] = { raio, capricho, Lx, Ly, sagB, raios, folga, voltas, trecho }),
  // ou { gerar(a) } que devolve a teia inteira: { hub, frame, segs, spiralStart }
  const ESTILOS = {};
  // ganchos de módulos extras: cor(tipo, estilo, teia) troca o traço de um tipo de fio;
  // enfeite(ctx, teia, pesos) desenha algo por cima da teia (depois de draw e drawPulled)
  const EXT = {};
  // teia elástica: alcance de cada peso (px) e quanto o ponto embaixo dele cede com peso 1 (px)
  const PULL_R = 70, CEDE = 7;
  const TMP = [0, 0];
  let PTS = new Float64Array(64);

  // Deslocamento de um ponto da teia pelos pesos: puxado na direção de cada peso e cedendo
  // para baixo, mais forte quanto mais perto. Escreve em "o" (sem criar lista a cada ponto).
  function campo(x, y, P, o) {
    let dx = 0, dy = 0;
    for (let k = 0; k < P.length; k++) {
      const p = P[k];
      const ox = p.x - x, oy = p.y - y, d2 = ox * ox + oy * oy;
      if (d2 >= PULL_R * PULL_R) continue;
      const f = (1 - Math.sqrt(d2) / PULL_R) ** 2 * p.s;
      dx += ox * 0.35 * f;
      dy += oy * 0.35 * f + CEDE * f;
    }
    o[0] = dx; o[1] = dy;
    return o;
  }
  // distância de (x, y) ao segmento que sai de (ax, ay) com vetor (ex, ey)
  function distSeg(x, y, ax, ay, ex, ey) {
    const L2 = ex * ex + ey * ey || 1;
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / L2, 0, 1);
    return Math.hypot(ax + ex * t - x, ay + ey * t - y);
  }
  function gota(g, x, y) { g.moveTo(x + 0.75, y); g.arc(x, y, 0.75, 0, TAU); }

  // Acrescenta um fio (inteiro, ou só até "upTo", como drawSeg) ao caminho do tipo dele, deformado
  // pelos pesos P. Longe deles: a mesma curva com folga do cache. Perto: pontos a cada ~10 px ao
  // longo da curva, cada um deslocado pelo campo e ligados por curvas suaves; como o campo só
  // depende da posição, as pontas compartilhadas entre fios andam juntas e a malha não se abre.
  // Fio da espiral de captura leva as gotículas de cola, acompanhando a curva deformada.
  function fioAoVivo(path, gotas, s, upTo, P) {
    const ax = s[0], ay = s[1];
    const ex = (s[2] - s[0]) * upTo, ey = (s[3] - s[1]) * upTo;
    const L = Math.hypot(ex, ey);
    // folga: o meio do fio cai 4·t·(1−t)·L·sag (a curva de strokeThread)
    const sag = L > 4 ? (s[6] || 0) * upTo : 0;
    const cai = L * sag;
    let perto = false;
    for (let k = 0; k < P.length && !perto; k++) perto = distSeg(P[k].x, P[k].y, ax, ay, ex, ey) < PULL_R + cai;
    const nG = s[4] === SPIRAL ? Math.floor(L / 7) : 0;
    if (!perto) {
      path.moveTo(ax, ay);
      if (sag > 0) path.quadraticCurveTo(ax + ex / 2, ay + ey / 2 + cai * 2, ax + ex, ay + ey);
      else path.lineTo(ax + ex, ay + ey);
      for (let j = 1; j <= nG; j++) {
        const t = j / (nG + 1);
        gota(gotas, ax + ex * t, ay + ey * t + 4 * t * (1 - t) * cai);
      }
      return;
    }
    const n = clamp(Math.ceil(L / 10), 2, 40);
    if (PTS.length < 2 * (n + 1)) PTS = new Float64Array(2 * (n + 1));
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      const x = ax + ex * t, y = ay + ey * t + 4 * t * (1 - t) * cai;
      campo(x, y, P, TMP);
      PTS[2 * j] = x + TMP[0]; PTS[2 * j + 1] = y + TMP[1];
    }
    path.moveTo(PTS[0], PTS[1]);
    for (let j = 1; j < n; j++) path.quadraticCurveTo(PTS[2 * j], PTS[2 * j + 1], (PTS[2 * j] + PTS[2 * j + 2]) / 2, (PTS[2 * j + 1] + PTS[2 * j + 3]) / 2);
    path.lineTo(PTS[2 * n], PTS[2 * n + 1]);
    for (let j = 1; j <= nG; j++) {
      const t = j / (nG + 1);
      const x = ax + ex * t, y = ay + ey * t + 4 * t * (1 - t) * cai;
      campo(x, y, P, TMP);
      gota(gotas, x + TMP[0], y + TMP[1]);
    }
  }

  function rayPolygon(hx, hy, ang, poly) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let best = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      const ex = bx - ax, ey = by - ay;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - hx) * ey - (ay - hy) * ex) / den;
      const s = ((ax - hx) * dy - (ay - hy) * dx) / den;
      if (t > 0 && s >= 0 && s <= 1 && t < best) best = t;
    }
    return best === Infinity ? null : best;
  }

  class Web {
    constructor(data) {
      this.corner = data.corner;
      this.estilo = data.estilo || null;
      this.forma = data.forma || null;
      this.W = data.W; this.H = data.H;
      this.u = data.u; this.seed = data.seed;
      this.ox = data.ox || 0; this.oy = data.oy || 0;
      this.hub = data.hub;
      this.frame = data.frame;
      this.segs = data.segs;
      this.idx = data.idx || 0;
      this.frac = data.frac || 0;
      this.spiralStart = data.spiralStart || 0;
      // quando a teia foi começada (ms)
      this.criada = data.criada || Date.now();
      // marcas de módulos extras (ex.: outra cor de seda): vão junto para a janela da teia
      this.marcas = data.marcas || null;
      // fios rompidos: índice do segmento -> ponto (0..1) onde partiu
      this.broken = new Map(Array.isArray(data.broken) ? data.broken : []);
      this.rfrac = 0; // progresso do conserto do fio atual
      this.cache = null;
      this.cachedUpTo = 0;
      this.bbox = null;
      this.computeBBox();
    }

    // Teia de canto. As duas bordas da tela são as "paredes"; um fio-ponte diagonal,
    // levemente caído, fecha o triângulo. O centro fica no incentro (ponto equidistante
    // das três paredes), um pouco deslocado. Teia real nunca é perfeita, então:
    // raios com espaçamento irregular (e raios secundários onde abre buraco), espiral
    // mais larga por fora e mais densa por dentro, voltas de largura variável, um ou
    // outro trecho faltando e cada fio com sua própria folga (curva).
    // A forma inteira sai da semente: salvar { canto, semente, u } basta para recriar a mesma
    // teia (inclusive se a resolução mudar: ela continua presa ao mesmo canto).
    // (ox, oy): onde fica o monitor da teia dentro do mundo (vários monitores)
    // estilo: nome de um jeito de tecer registrado em Web.ESTILOS (módulos extras); cada um pode
    // trocar tamanho, proporções, número de raios, folgas, voltas da espiral e o traço de cada trecho
    // forma: { escala, espiral, raios } para cada teia nova sair diferente (tamanho, espiral mais
    // aberta ou mais fechada, raios a mais ou a menos). Fica fora da semente para as teias salvas
    // antes dela continuarem iguais.
    static create(corner, W, H, u, seed, ox = 0, oy = 0, estilo = null, forma = null) {
      const E = (estilo && ESTILOS[estilo]) || {};
      seed = seed != null ? seed >>> 0 : (Math.random() * 4294967295) >>> 0;
      const F = forma || {};
      const escala = F.escala || 1, espiral = F.espiral || 1, maisRaios = F.raios | 0;
      if (E.gerar) {
        const g = E.gerar({ corner, W, H, u, seed, ox, oy, R: clamp(95 * (u / 6.2), 80, 230) * (E.raio || 1) * escala });
        return new Web({ corner, W, H, u, seed, ox, oy, hub: g.hub, frame: g.frame, segs: g.segs, idx: 0, frac: 0, spiralStart: g.spiralStart, estilo, forma });
      }
      const rnd = U.rng(seed || 1);
      const rand = (a, b) => a + rnd() * (b - a);
      const left = corner === 'tl' || corner === 'bl';
      const top = corner === 'tl' || corner === 'tr';
      const Cx = ox + (left ? 0 : W), Cy = oy + (top ? 0 : H);
      const sxn = left ? 1 : -1, syn = top ? 1 : -1;
      const R = clamp(95 * (u / 6.2), 80, 230) * (E.raio || 1) * escala;
      // umas teias saem caprichadas, outras nem tanto (× nível de bagunça geral)
      const capricho = rand(0.6, 1.3) * BAGUNCA * (E.capricho || 1);
      const Lx = R * (E.Lx ? E.Lx(rand) : rand(1.9, 2.35)), Ly = R * (E.Ly ? E.Ly(rand) : rand(1.7, 2.15));
      const A = [Cx + sxn * Lx, Cy];
      const B = [Cx, Cy + syn * Ly];
      const sagB = E.sagB ? E.sagB(rand) : rand(0.05, 0.1);
      const Mb = [lerp(A[0], B[0], 0.5) - sxn * Lx * sagB, lerp(A[1], B[1], 0.5) - syn * Ly * sagB];
      const frame = [[Cx, Cy], A, Mb, B];
      // incentro do triângulo retângulo: r = (catetos − hipotenusa) / 2, a partir do canto
      const hyp = Math.hypot(Lx, Ly);
      const rin = (Lx + Ly - hyp) / 2;
      const hub = {
        x: Cx + sxn * rin * rand(0.92, 1.12),
        y: Cy + syn * rin * rand(0.92, 1.12),
      };

      // raios principais: volta completa, espaçamento irregular
      const n = Math.max(8, (E.raios ? E.raios(rnd) : 14 + ((rnd() * 6) | 0)) + maisRaios);
      const rays = [];
      const b0 = rand(0, TAU);
      for (let j = 0; j < n; j++) {
        const a = b0 + ((j + rand(-0.32, 0.32) * capricho) / n) * TAU;
        rays.push({ a: ((a % TAU) + TAU) % TAU, f0: 0 });
      }
      // raios de ancoragem: miram perto das pontas da ponte, para o leque cobrir o triângulo todo
      for (const t of [rand(0.1, 0.16), rand(0.84, 0.9)]) {
        const px = lerp(A[0], B[0], t), py = lerp(A[1], B[1], t);
        const a = Math.atan2(py - hub.y, px - hub.x);
        const na = ((a % TAU) + TAU) % TAU;
        // substitui o raio mais próximo (mantém a contagem)
        let k = 0, best = Infinity;
        rays.forEach((r, i) => { const d = Math.abs(Math.atan2(Math.sin(r.a - na), Math.cos(r.a - na))); if (d < best) { best = d; k = i; } });
        rays[k].a = na;
      }
      rays.sort((p, q) => p.a - q.a);
      // raios secundários: onde dois vizinhos ficaram muito afastados, nasce um no meio do caminho
      const mean = TAU / n;
      const extra = [];
      for (let j = 0; j < rays.length; j++) {
        const a1 = rays[j].a, a2 = j + 1 < rays.length ? rays[j + 1].a : rays[0].a + TAU;
        if (a2 - a1 > mean * 1.45) extra.push({ a: (a1 + (a2 - a1) * rand(0.42, 0.58)) % TAU, f0: rand(0.35, 0.55) });
      }
      const all = rays.concat(extra).sort((p, q) => p.a - q.a);
      for (const r of all) {
        r.len = rayPolygon(hub.x, hub.y, r.a, frame) || R;
        r.sag = E.folga ? E.folga(rand) : rand(0.008, 0.03);
      }
      const M = all.length;
      const maxLen = Math.max(...all.map((r) => r.len));

      const segs = [];
      let pos = A;
      const seg = (ax, ay, bx, by, kind, silk, sag = 0) => {
        segs.push([ax, ay, bx, by, KIND.indexOf(kind), silk ? 1 : 0, sag]);
        pos = [bx, by];
      };

      // 1) ponte entre as paredes
      seg(A[0], A[1], Mb[0], Mb[1], 'frame', true, rand(0.01, 0.03));
      seg(Mb[0], Mb[1], B[0], B[1], 'frame', true, rand(0.01, 0.03));
      // 2) raios (os secundários partem de onde o vizinho já passou)
      for (const r of all) {
        const sx0 = hub.x + Math.cos(r.a) * r.len * r.f0, sy0 = hub.y + Math.sin(r.a) * r.len * r.f0;
        seg(pos[0], pos[1], hub.x, hub.y, 'move', false);
        if (r.f0) seg(hub.x, hub.y, sx0, sy0, 'move', false);
        seg(sx0, sy0, hub.x + Math.cos(r.a) * r.len, hub.y + Math.sin(r.a) * r.len, 'radial', true, r.sag);
      }
      // ponto da espiral no raio j, no raio-alvo "want"; marca se encostaria na parede
      // ou se o raio ainda não existe ali (secundário)
      const at = (j, want) => {
        const rr = all[j];
        const lim = rr.len * 0.94;
        const r = Math.min(want, lim);
        const off = want > lim || want < rr.len * rr.f0;
        // o raio é desenhado caído (curva); o ponto da espiral acompanha a curva, não a reta
        const L = rr.len * (1 - rr.f0);
        const t = clamp((r - rr.len * rr.f0) / (L || 1), 0, 1);
        const drop = 4 * t * (1 - t) * L * rr.sag;
        return [hub.x + Math.cos(rr.a) * r, hub.y + Math.sin(rr.a) * r + drop, off];
      };
      // 3) espiral do centro, pequena e apertada
      const hubR = R * 0.17, hubStep = R * 0.032;
      seg(pos[0], pos[1], hub.x, hub.y, 'move', false);
      let hp = null;
      hubLoop: for (let k = 0; k < 6; k++) {
        for (let j = 0; j < M; j++) {
          const want = hubR - (k + j / M) * hubStep;
          if (want < R * 0.03) break hubLoop;
          const q = at(j, want);
          if (hp) seg(hp[0], hp[1], q[0], q[1], 'hub', true);
          else seg(pos[0], pos[1], q[0], q[1], 'move', false);
          hp = q;
        }
      }
      // 4) espiral de captura, de fora para dentro: espaçamento maior por fora (curva),
      // voltas de largura variável, trechos sobre a parede pulados e falhas ocasionais
      const rOut = maxLen * 0.93, rIn = R * 0.3;
      const turns = Math.max(4, Math.round((E.voltas ? E.voltas(rOut, rIn, R, clamp) : clamp((rOut - rIn) / (R * 0.075), 8, 40)) * espiral));
      const ph1 = rand(0, TAU), ph2 = rand(0, TAU);
      const spiralStart = segs.length;
      let prev = null;
      for (let k = 0; k < turns; k++) {
        for (let j = 0; j < M; j++) {
          const s = (k + j / M) / turns;
          if (s > 1) break;
          const wob = 1 + 0.08 * capricho * (Math.sin(s * 23 + ph1) + 0.6 * Math.sin(s * 57 + ph2));
          const want = rIn + (rOut - rIn) * Math.pow(1 - s, 1.25) * wob;
          const q = at(j, want);
          if (prev && !(prev[2] && q[2]) && !(rnd() < 0.015 * capricho)) {
            if (pos[0] !== prev[0] || pos[1] !== prev[1]) seg(pos[0], pos[1], prev[0], prev[1], 'move', false);
            if (E.trecho) E.trecho(seg, prev, q, hub, lerp);
            else seg(prev[0], prev[1], q[0], q[1], 'spiral', true, rand(0, 0.02));
          }
          prev = q;
        }
      }
      seg(pos[0], pos[1], hub.x, hub.y, 'move', false);

      return new Web({ corner, W, H, u, seed, ox, oy, hub, frame, segs, idx: 0, frac: 0, spiralStart, estilo, forma });
    }

    static from(data, W, H, ox, oy) {
      if (!data || !data.corner) return null;
      if (ox == null) ox = data.ox || 0;
      if (oy == null) oy = data.oy || 0;
      // formato atual: recria pela semente (mesma teia, presa ao canto, mesmo se a tela mudou)
      if (data.seed != null && data.u) {
        const w = Web.create(data.corner, W, H, data.u, data.seed, ox, oy, data.estilo || null, data.forma || null);
        const n = w.segs.length;
        w.idx = clamp(data.idx | 0, 0, n);
        w.frac = w.idx < n ? clamp(+data.frac || 0, 0, 1) : 0;
        w.broken = new Map((Array.isArray(data.broken) ? data.broken : []).filter(([i]) => i < w.idx));
        if (data.criada) w.criada = data.criada;
        if (data.marcas) w.marcas = data.marcas;
        return w;
      }
      // formato antigo (lista de segmentos): só serve se a tela não mudou
      if (!Array.isArray(data.segs) || !data.hub) return null;
      if (Math.abs(data.W - W) > 2 || Math.abs(data.H - H) > 2) return null;
      return new Web(data);
    }

    serialize() {
      const base = { corner: this.corner, W: this.W, H: this.H, idx: this.idx, frac: this.frac, broken: [...this.broken] };
      if (this.seed != null && this.u) return { ...base, u: this.u, seed: this.seed, ox: this.ox, oy: this.oy, criada: this.criada, ...(this.estilo ? { estilo: this.estilo } : {}), ...(this.forma ? { forma: this.forma } : {}), ...(this.marcas ? { marcas: this.marcas } : {}) };
      // teia antiga (sem semente): guarda a geometria inteira, como antes
      return { ...base, hub: this.hub, frame: this.frame, segs: this.segs, spiralStart: this.spiralStart };
    }

    // ---------- estragos e conserto ----------
    // Ponteiro atravessando a teia rápido: rompe os fios tecidos que cruzam o caminho dele.
    tear(x0, y0, x1, y1) {
      const b = this.bbox;
      const minX = Math.min(x0, x1), maxX = Math.max(x0, x1), minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
      if (maxX < b.x || minX > b.x + b.w || maxY < b.y || minY > b.y + b.h) return 0;
      const dx = x1 - x0, dy = y1 - y0;
      let hits = 0;
      const upTo = Math.min(this.idx, this.segs.length);
      for (let i = 0; i < upTo; i++) {
        const s = this.segs[i];
        if (!s[5] || this.broken.has(i)) continue;
        const ex = s[2] - s[0], ey = s[3] - s[1];
        const den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = ((s[0] - x0) * ey - (s[1] - y0) * ex) / den; // ao longo do ponteiro
        const v = ((s[0] - x0) * dy - (s[1] - y0) * dx) / den; // ao longo do fio
        if (t >= 0 && t <= 1 && v >= 0 && v <= 1) { this.broken.set(i, v); hits++; }
      }
      if (hits) this.cache = null;
      return hits;
    }
    // clique: rompe os fios tecidos que passam a até r pixels do ponto
    tearAt(x, y, r) {
      const b = this.bbox;
      if (x < b.x - r || x > b.x + b.w + r || y < b.y - r || y > b.y + b.h + r) return 0;
      let hits = 0;
      const upTo = Math.min(this.idx, this.segs.length);
      for (let i = 0; i < upTo; i++) {
        const s = this.segs[i];
        if (!s[5] || this.broken.has(i)) continue;
        const ex = s[2] - s[0], ey = s[3] - s[1];
        const L2 = ex * ex + ey * ey || 1;
        const t = clamp(((x - s[0]) * ex + (y - s[1]) * ey) / L2, 0, 1);
        if (Math.hypot(s[0] + ex * t - x, s[1] + ey * t - y) <= r) { this.broken.set(i, t); hits++; }
      }
      if (hits) this.cache = null;
      return hits;
    }
    // Inseto se soltando à força: rompe os fios tecidos mais perto do ponto (no máximo "max" deles,
    // a até r px). A teia fica marcada para conserto como no rasgo do ponteiro.
    tearNear(x, y, r, max = 2) {
      const b = this.bbox;
      if (x < b.x - r || x > b.x + b.w + r || y < b.y - r || y > b.y + b.h + r) return 0;
      const perto = [];
      const upTo = Math.min(this.idx, this.segs.length);
      for (let i = 0; i < upTo; i++) {
        const s = this.segs[i];
        if (!s[5] || this.broken.has(i)) continue;
        const ex = s[2] - s[0], ey = s[3] - s[1];
        const L2 = ex * ex + ey * ey || 1;
        const t = clamp(((x - s[0]) * ex + (y - s[1]) * ey) / L2, 0, 1);
        const d = Math.hypot(s[0] + ex * t - x, s[1] + ey * t - y);
        if (d <= r) perto.push([d, i, clamp(t, 0.08, 0.92)]);
      }
      perto.sort((p, q) => p[0] - q[0]);
      const n = Math.min(max, perto.length);
      for (let k = 0; k < n; k++) this.broken.set(perto[k][1], perto[k][2]);
      if (n) { this.cache = null; this.wasTorn = true; }
      return n;
    }
    // Ponto do fio da espiral de captura (já tecido e inteiro) a até d px de (x, y), ou null.
    // Devolve { x, y, i, t }: o ponto na curva do fio (com a folga), o segmento e onde nele (0 a 1).
    nearSilk(x, y, d) {
      const b = this.bbox;
      if (!b || x < b.x - d || x > b.x + b.w + d || y < b.y - d || y > b.y + b.h + d) return null;
      let best = null, bd = d * d;
      const upTo = Math.min(this.idx, this.segs.length);
      for (let i = this.spiralStart || 0; i < upTo; i++) {
        const s = this.segs[i];
        if (s[4] !== SPIRAL || !s[5] || this.broken.has(i)) continue;
        // descarte rápido pela caixa do fio (a folga só cai uns poucos px)
        if (x < Math.min(s[0], s[2]) - d || x > Math.max(s[0], s[2]) + d || y < Math.min(s[1], s[3]) - d || y > Math.max(s[1], s[3]) + d + 2) continue;
        const ex = s[2] - s[0], ey = s[3] - s[1], L2 = ex * ex + ey * ey || 1;
        const t = clamp(((x - s[0]) * ex + (y - s[1]) * ey) / L2, 0, 1);
        const L = Math.sqrt(L2);
        const qx = s[0] + ex * t, qy = s[1] + ey * t + (L > 4 ? 4 * t * (1 - t) * L * (s[6] || 0) : 0);
        const dd = (qx - x) ** 2 + (qy - y) ** 2;
        if (dd <= bd) { bd = dd; best = { x: qx, y: qy, i, t }; }
      }
      return best;
    }
    // Um ponto qualquer de um fio da espiral de captura já tecido e inteiro (ou null): a seda
    // reflete ultravioleta e atrai insetos, que às vezes vêm pousar nela.
    randomSilk() {
      const ini = this.spiralStart || 0, upTo = Math.min(this.idx, this.segs.length);
      for (let k = 0; k < 10 && upTo > ini; k++) {
        const i = ini + ((Math.random() * (upTo - ini)) | 0);
        const s = this.segs[i];
        if (s[4] !== SPIRAL || !s[5] || this.broken.has(i)) continue;
        const t = 0.2 + Math.random() * 0.6;
        return { x: s[0] + (s[2] - s[0]) * t, y: s[1] + (s[3] - s[1]) * t, i, t };
      }
      return null;
    }
    // Quanto um ponto da teia se desloca com os pesos (o mesmo campo de drawPulled): quem está
    // sobre a teia pode ser desenhado deslocado junto, para não ficar acima do fio que cedeu.
    deflect(x, y, pulls) {
      return campo(x, y, (pulls || []).filter((p) => p && p.s > 0), [0, 0]);
    }
    // fração dos fios tecidos que estão rompidos
    damage() {
      let silk = 0;
      const upTo = Math.min(this.idx, this.segs.length);
      for (let i = 0; i < upTo; i++) if (this.segs[i][5]) silk++;
      return silk ? this.broken.size / silk : 0;
    }
    get repairing() { return this.broken.size > 0; }
    // há trabalho: terminar de tecer ou consertar (sendo recolhida, não)
    get needsWork() { return !this.recolhendo && (!this.done || this.repairing); }
    // Recolhe a teia: desfaz "n" fios, do último tecido para o primeiro. Devolve se acabou.
    desfiar(n) {
      const p = Math.max(0, this.idx + this.frac - n);
      this.idx = Math.floor(p); this.frac = p - this.idx;
      for (const k of [...this.broken.keys()]) if (k >= this.idx) this.broken.delete(k);
      return p <= 0;
    }
    // próximo fio a consertar: na mesma ordem em que a teia foi tecida
    repairIdx() {
      let best = Infinity;
      for (const k of this.broken.keys()) if (k < best) best = k;
      return best;
    }

    computeBBox() {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const s of this.segs) {
        x0 = Math.min(x0, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]);
        x1 = Math.max(x1, s[0], s[2]); y1 = Math.max(y1, s[1], s[3]);
      }
      const m = 8;
      this.bbox = { x: Math.floor(x0 - m), y: Math.floor(y0 - m), w: Math.ceil(x1 - x0 + 2 * m), h: Math.ceil(y1 - y0 + 2 * m) };
    }

    get done() { return this.idx >= this.segs.length; }
    get progress() { return this.segs.length ? (this.idx + this.frac) / this.segs.length : 1; }
    // a teia só "gruda" insetos depois que a espiral de captura começou
    get sticky() { return this.idx > this.spiralStart + 20 || this.done; }

    current() {
      const s = this.repairing ? this.segs[this.repairIdx()] : this.segs[this.idx];
      if (!s) return null;
      return { kind: KIND[s[4]], silk: !!s[5] };
    }

    cursor() {
      if (this.repairing) {
        const s = this.segs[this.repairIdx()];
        return [s[0] + (s[2] - s[0]) * this.rfrac, s[1] + (s[3] - s[1]) * this.rfrac];
      }
      if (this.done) return [this.hub.x, this.hub.y];
      const s = this.segs[this.idx];
      return [s[0] + (s[2] - s[0]) * this.frac, s[1] + (s[3] - s[1]) * this.frac];
    }

    advance(dist) {
      // conserto primeiro: refaz o fio rompido de ponta a ponta
      if (this.repairing) {
        const ri = this.repairIdx();
        const s = this.segs[ri];
        const L = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1;
        this.rfrac += dist / L;
        const dirR = Math.atan2(s[3] - s[1], s[2] - s[0]);
        if (this.rfrac >= 1) { this.broken.delete(ri); this.rfrac = 0; this.cache = null; }
        const [x, y] = this.cursor();
        return [x, y, dirR];
      }
      let dir = null;
      while (dist > 0 && !this.done) {
        const s = this.segs[this.idx];
        const L = Math.hypot(s[2] - s[0], s[3] - s[1]);
        dir = Math.atan2(s[3] - s[1], s[2] - s[0]);
        const remaining = L * (1 - this.frac);
        if (L < 1e-6 || dist >= remaining) {
          dist -= remaining;
          this.idx++;
          this.frac = 0;
        } else {
          this.frac += dist / L;
          dist = 0;
        }
      }
      const [x, y] = this.cursor();
      return [x, y, dir];
    }

    contains(x, y) {
      const poly = this.frame;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }

    styleFor(kind) {
      const st = this.traco(kind);
      return EXT.cor ? EXT.cor(kind, st, this) || st : st;
    }
    traco(kind) {
      if (kind === 'deco') return { c: 'rgba(252,253,255,0.94)', w: 2.6 };
      if (kind === 'spiral') return { c: 'rgba(232,235,240,0.62)', w: 1.0 };
      if (kind === 'hub') return { c: 'rgba(232,235,240,0.68)', w: 0.9 };
      if (kind === 'frame') return { c: 'rgba(236,239,244,0.82)', w: 1.6 };
      return { c: 'rgba(236,239,244,0.75)', w: 1.25 };
    }

    // fio com folga: curva que cede para baixo (gravidade), proporcional ao comprimento
    strokeThread(g, ax, ay, bx, by, sagK, dx = 0, dy = 0) {
      const L = Math.hypot(bx - ax, by - ay);
      g.beginPath();
      g.moveTo(ax + dx, ay + dy);
      if (sagK > 0 && L > 4) g.quadraticCurveTo((ax + bx) / 2 + dx, (ay + by) / 2 + L * sagK * 2 + dy, bx + dx, by + dy);
      else g.lineTo(bx + dx, by + dy);
      g.stroke();
    }

    drawSeg(g, s, upTo = 1, offX = 0, offY = 0, brokenAt = null) {
      if (!s[5]) return;
      if (brokenAt != null) {
        // fio rompido: as duas pontas ficam penduradas, encolhidas e caídas
        const st = this.styleFor(KIND[s[4]]);
        const ax = s[0] - offX, ay = s[1] - offY, bx = s[2] - offX, by = s[3] - offY;
        const mx = lerp(ax, bx, brokenAt), my = lerp(ay, by, brokenAt);
        g.lineWidth = st.w * 0.85;
        g.strokeStyle = 'rgba(236,239,244,0.45)';
        const pa = [lerp(ax, mx, 0.7), lerp(ay, my, 0.7) + Math.hypot(mx - ax, my - ay) * 0.25];
        const pb = [lerp(bx, mx, 0.7), lerp(by, my, 0.7) + Math.hypot(mx - bx, my - by) * 0.25];
        this.strokeThread(g, ax, ay, pa[0], pa[1], 0.12);
        this.strokeThread(g, bx, by, pb[0], pb[1], 0.12);
        return;
      }
      const kind = KIND[s[4]];
      const sag = (s[6] || 0) * upTo;
      const ax = s[0] - offX, ay = s[1] - offY;
      const bx = ax + (s[2] - s[0]) * upTo, by = ay + (s[3] - s[1]) * upTo;
      const st = this.styleFor(kind);
      g.lineWidth = st.w;
      // sombra sutil (o fio fica um pouco acima da "parede")
      g.strokeStyle = 'rgba(0,0,0,0.13)';
      this.strokeThread(g, ax, ay, bx, by, sag, 2, 3);
      g.strokeStyle = st.c;
      this.strokeThread(g, ax, ay, bx, by, sag);
      if (kind === 'spiral') {
        // gotículas de cola ao longo do fio
        const L = Math.hypot(bx - ax, by - ay);
        const n = Math.floor(L / 7);
        g.fillStyle = 'rgba(242,245,250,0.55)';
        for (let i = 1; i <= n; i++) {
          const t = i / (n + 1);
          const yb = 4 * t * (1 - t) * L * sag; // segue a curva
          g.beginPath();
          g.arc(ax + (bx - ax) * t, ay + (by - ay) * t + yb, 0.75, 0, TAU);
          g.fill();
        }
      }
    }

    // Teia elástica: desenha ao vivo (sem cache) com os fios cedendo perto de cada "peso"
    // (a aranha pisando, um inseto se debatendo). pulls = [{ x, y, s }] com s de 0 a 1.
    // As pontas dos fios (compartilhadas entre eles) andam com o mesmo campo, então o centro desce
    // de verdade sob o peso. Inclui o fio sendo tecido, o que está sendo refeito e a cola.
    // É redesenhada a cada quadro: cada tipo de fio vai num caminho só (um traço por tipo).
    drawPulled(ctx, pulls) {
      const P = (pulls || []).filter((p) => p && p.s > 0.002);
      const upTo = Math.min(this.idx, this.segs.length);
      const paths = KIND.map(() => new Path2D());
      const gotas = new Path2D();
      const add = (s, ate) => { const p = paths[s[4]]; if (p && s[5]) fioAoVivo(p, gotas, s, ate, P); };
      for (let i = 0; i < upTo; i++) if (!this.broken.has(i)) add(this.segs[i], 1);
      // fio sendo tecido agora (até onde ela chegou) e o que está sendo refeito
      if (!this.done && this.frac > 0) add(this.segs[this.idx], this.frac);
      if (this.repairing && this.rfrac > 0) { const s = this.segs[this.repairIdx()]; if (s) add(s, this.rfrac); }
      ctx.save();
      ctx.lineCap = 'round';
      // fios rompidos: pontas penduradas, presas onde a teia estiver agora
      for (const [i, at] of this.broken) { const s = this.segs[i]; if (s && i < upTo && s[5]) this.drawBrokenLive(ctx, s, at, P); }
      // por tipo, na ordem em que são tecidos: sombra sutil (o fio fica um pouco acima da "parede") e o fio
      for (let k = 0; k < paths.length; k++) {
        if (KIND[k] === 'move') continue;
        const st = this.styleFor(KIND[k]);
        ctx.lineWidth = st.w;
        ctx.strokeStyle = 'rgba(0,0,0,0.13)';
        ctx.translate(2, 3); ctx.stroke(paths[k]); ctx.translate(-2, -3);
        ctx.strokeStyle = st.c;
        ctx.stroke(paths[k]);
      }
      // gotículas de cola ao longo da espiral de captura
      ctx.fillStyle = 'rgba(242,245,250,0.55)';
      ctx.fill(gotas);
      ctx.restore();
      if (EXT.enfeite) EXT.enfeite(ctx, this, P);
    }
    // fio rompido ao vivo: as duas pontas penduradas (como em drawSeg), presas onde a teia estiver agora
    drawBrokenLive(ctx, s, at, P) {
      const st = this.styleFor(KIND[s[4]]);
      const ax = s[0], ay = s[1], bx = s[2], by = s[3];
      const mx = lerp(ax, bx, at), my = lerp(ay, by, at);
      const q = [ax, ay, lerp(ax, mx, 0.7), lerp(ay, my, 0.7) + Math.hypot(mx - ax, my - ay) * 0.25,
        bx, by, lerp(bx, mx, 0.7), lerp(by, my, 0.7) + Math.hypot(mx - bx, my - by) * 0.25];
      for (let j = 0; j < 8; j += 2) { campo(q[j], q[j + 1], P, TMP); q[j] += TMP[0]; q[j + 1] += TMP[1]; }
      ctx.lineWidth = st.w * 0.85;
      ctx.strokeStyle = 'rgba(236,239,244,0.45)';
      this.strokeThread(ctx, q[0], q[1], q[2], q[3], 0.12);
      this.strokeThread(ctx, q[4], q[5], q[6], q[7], 0.12);
    }

    draw(ctx, dpr) {
      const b = this.bbox;
      // recolhendo (o progresso voltou): refaz o cache
      if (this.cachedUpTo > this.idx) this.cache = null;
      if (!this.cache || this.cacheDpr !== dpr) {
        this.cache = document.createElement('canvas');
        this.cache.width = Math.max(1, b.w * dpr);
        this.cache.height = Math.max(1, b.h * dpr);
        this.cacheDpr = dpr;
        this.cachedUpTo = 0;
      }
      if (this.cachedUpTo < this.idx) {
        const g = this.cache.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.lineCap = 'round';
        for (let i = this.cachedUpTo; i < Math.min(this.idx, this.segs.length); i++) {
          this.drawSeg(g, this.segs[i], 1, b.x, b.y, this.broken.has(i) ? this.broken.get(i) : null);
        }
        this.cachedUpTo = this.idx;
      }
      ctx.drawImage(this.cache, b.x, b.y, b.w, b.h);
      // fio sendo refeito agora
      if (this.repairing && this.rfrac > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        this.drawSeg(ctx, this.segs[this.repairIdx()], this.rfrac);
        ctx.restore();
      }
      if (!this.done && this.frac > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        this.drawSeg(ctx, this.segs[this.idx], this.frac);
        ctx.restore();
      }
      if (EXT.enfeite) EXT.enfeite(ctx, this, null);
    }
  }

  Web.ESTILOS = ESTILOS;
  Web.ext = EXT;
  Web.KIND = KIND;
  window.Web = Web;
})();
