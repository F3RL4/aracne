// Insetos atraídos pelo uso do PC: voam, pousam, fogem e podem grudar na teia.
(function () {
  const { rand, clamp, chance, angDiff, TAU, px, py, sx, sy, wobble } = U;

  // raridade: 0 comum · 1 incomum · 2 rara · 3 raríssima. "cor" tinge a pele da muda daquele nível.
  const TYPES = {
    mosquito: { label: 'um mosquito', speed: 95, size: 0.9, xp: 2, food: 0.15, weight: 44, rarity: 0, cor: '#9aa3ab' },
    mosca: { label: 'uma mosca', speed: 170, size: 1.0, xp: 3, food: 0.25, weight: 32, rarity: 0, cor: '#5f8f96' },
    joaninha: { label: 'uma joaninha', speed: 70, size: 0.95, xp: 4, food: 0.3, weight: 13, rarity: 1, cor: '#c8432f' },
    mariposa: { label: 'uma mariposa', speed: 115, size: 1.6, xp: 6, food: 0.45, weight: 8, rarity: 2, cor: '#a5784c' },
    vagalume: { label: 'um vaga-lume', speed: 60, size: 1.0, xp: 12, food: 0.8, weight: 2, rarity: 3, cor: '#b9d65a' },
  };
  Object.assign(TYPES, {
    // walker: só anda (não voa) · hopper: pousado, anda e dá pulos · flutter: voo ondulado
    // darter: para no ar e dispara · hard: casca dura (demora a comer) · sting: ferroa se o bote falhar
    varejeira: { label: 'uma varejeira', speed: 190, size: 1.1, xp: 3, food: 0.3, weight: 10, rarity: 0, cor: '#2fa36a' },
    formiga: { label: 'uma formiga', speed: 34, size: 1.0, xp: 2, food: 0.12, weight: 14, rarity: 0, cor: '#5a2616', walker: true },
    abelha: { label: 'uma abelha', speed: 130, size: 1.1, xp: 5, food: 0.35, weight: 6, rarity: 1, cor: '#e8b830', sting: true },
    besouro: { label: 'um besouro', speed: 60, size: 1.3, xp: 6, food: 0.5, weight: 5, rarity: 1, cor: '#3a7a4a', hard: true },
    gafanhoto: { label: 'um gafanhoto', speed: 90, size: 1.5, xp: 7, food: 0.55, weight: 5, rarity: 1, cor: '#7aa83c', hopper: true },
    borboleta: { label: 'uma borboleta', speed: 70, size: 1.9, xp: 9, food: 0.5, weight: 5, rarity: 2, cor: '#e8761e', flutter: true },
    libelula: { label: 'uma libélula', speed: 230, size: 2.1, xp: 14, food: 0.9, weight: 1.2, rarity: 3, cor: '#2f7fd0', darter: true },
  });
  const ORDEM = ['mosquito', 'mosca', 'varejeira', 'formiga', 'joaninha', 'abelha', 'besouro', 'gafanhoto', 'mariposa', 'borboleta', 'vagalume', 'libelula'];

  function pickType() { return drawKind({}); }

  // Sorteio com garantia e bônus de companhia:
  // - depois de 12 comuns seguidos, vem pelo menos um incomum; depois de 35 sem rara, vem uma rara ou melhor
  // - com 30 min de companhia contínua, incomuns e melhores ficam 1,5× mais prováveis; com 1 h, 2×
  // - o vaga-lume aparece mais à noite
  function drawKind(pity = {}, companhia = 0) {
    const min = (pity.semRara || 0) >= 35 ? 2 : (pity.semIncomum || 0) >= 12 ? 1 : 0;
    const bonus = companhia >= 3600 ? 2 : companhia >= 1800 ? 1.5 : 1;
    const hora = new Date().getHours();
    const noite = hora >= 19 || hora < 5;
    const pool = ORDEM.filter((k) => TYPES[k].rarity >= min);
    const w = pool.map((k) => TYPES[k].weight * (TYPES[k].rarity >= 1 ? bonus : 1) * (k === 'vagalume' && noite ? 2.5 : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { if ((r -= w[i]) < 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  function applyPity(pity, k) {
    const r = TYPES[k] ? TYPES[k].rarity : 0;
    pity.semIncomum = r >= 1 ? 0 : (pity.semIncomum || 0) + 1;
    pity.semRara = r >= 2 ? 0 : (pity.semRara || 0) + 1;
    return pity;
  }

  // ---------- ferramentas de desenho ----------
  // oval com volume: brilho do lado da luz (L), borda escura, reflexo especular
  function oval(ctx, x, y, rx, ry, rot, cores, L, brilho) {
    const lx = L ? L[0] : -0.6, ly = L ? L[1] : -0.8;
    const ox = lx * rx * 0.45, oy = ly * ry * 0.45;
    const g = ctx.createRadialGradient(x + ox, y + oy, Math.min(rx, ry) * 0.05, x, y, Math.max(rx, ry) * 1.05);
    g.addColorStop(0, cores[0]); g.addColorStop(0.5, cores[1]); g.addColorStop(1, cores[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
    if (brilho > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + brilho + ')';
      ctx.beginPath(); ctx.ellipse(x + ox * 1.1, y + oy * 1.1, Math.max(0.3, rx * 0.26), Math.max(0.25, ry * 0.14), Math.atan2(ly, lx) + Math.PI / 2, 0, TAU); ctx.fill();
    }
  }
  // pata em segmentos (pontos em unidades de s), afinando para a ponta
  function pata(ctx, s, pts, cor, w) {
    ctx.strokeStyle = cor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.lineWidth = Math.max(0.35, s * w * (1 - i * 0.25));
      ctx.beginPath(); ctx.moveTo(pts[i][0] * s, pts[i][1] * s); ctx.lineTo(pts[i + 1][0] * s, pts[i + 1][1] * s); ctx.stroke();
    }
  }
  // asa membranosa translúcida com nervuras (base em x,y em unidades de s; ângulo a)
  function membrana(ctx, s, x, y, comp, larg, a, tinta, veia, nervuras) {
    ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(a);
    const c = comp * s, l = larg * s;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(c * 0.3, -l * 0.9, c * 0.85, -l * 0.75, c, -l * 0.1);
    ctx.bezierCurveTo(c * 1.02, l * 0.25, c * 0.6, l * 0.55, 0, l * 0.12);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, c, 0);
    g.addColorStop(0, tinta + '0.55)'); g.addColorStop(0.6, tinta + '0.3)'); g.addColorStop(1, tinta + '0.22)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = veia; ctx.lineWidth = Math.max(0.25, s * 0.018); ctx.stroke();
    for (let i = 0; i < nervuras; i++) {
      const t = (i + 1) / (nervuras + 1);
      ctx.beginPath(); ctx.moveTo(c * 0.04, 0); ctx.quadraticCurveTo(c * 0.5, -l * (0.55 - t * 0.8), c * (0.95 - t * 0.12), -l * (0.12 - t * 0.5)); ctx.stroke();
    }
    ctx.restore();
  }
  // asa traseira do gafanhoto, aberta em leque (rosada, com nervuras radiais)
  function leque(ctx, s, x, y, comp, a) {
    ctx.save(); ctx.translate(x * s, y * s); ctx.rotate(a);
    const c = comp * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, c, -0.75, 0.75); ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, c);
    g.addColorStop(0, 'rgba(240,120,140,0.75)'); g.addColorStop(0.7, 'rgba(235,150,160,0.5)'); g.addColorStop(1, 'rgba(60,40,40,0.55)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,40,0.45)'; ctx.lineWidth = Math.max(0.25, s * 0.015);
    for (let i = -5; i <= 5; i++) { const b = i * 0.14; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(b) * c, Math.sin(b) * c); ctx.stroke(); }
    ctx.restore();
  }
  // cerdas curtas espalhadas (mosca)
  function cerdas(ctx, s, seed, n, faixaX, larg, cor) {
    const r = U.rng(Math.floor(seed * 1000));
    ctx.strokeStyle = cor; ctx.lineWidth = Math.max(0.2, s * 0.015);
    for (let i = 0; i < n; i++) {
      const x = (faixaX[0] + r() * (faixaX[1] - faixaX[0])) * s, y = (r() - 0.5) * 2 * larg * s * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * 0.06, y + (y > 0 ? 1 : -1) * s * 0.05); ctx.stroke();
    }
  }
  // pelos finos dentro de uma elipse (abelha, mariposa)
  function pelos(ctx, s, seed, n, cx, cy, rx, ry, cores, comp) {
    const r = U.rng(Math.floor((seed + 11) * 777));
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.2, s * 0.02);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = Math.sqrt(r());
      const x = (cx + Math.cos(a) * rx * d) * s, y = (cy + Math.sin(a) * ry * d) * s;
      ctx.strokeStyle = cores[(r() * cores.length) | 0];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * comp * s, y + Math.sin(a) * comp * s); ctx.stroke();
    }
  }
  // asa da borboleta-monarca: laranja, nervuras pretas, borda preta com pintas brancas
  function asaBorboleta(ctx, s) {
    const forma = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0] * s, pts[0][1] * s); for (let i = 1; i < pts.length; i += 2) ctx.quadraticCurveTo(pts[i][0] * s, pts[i][1] * s, pts[i + 1][0] * s, pts[i + 1][1] * s); ctx.closePath(); };
    const ant = [[0.15, 0.05], [0.95, 0.85], [0.62, 1.5], [0.1, 1.25], [-0.18, 0.14]];
    const pos = [[-0.05, 0.08], [-0.05, 1.05], [-0.68, 1.02], [-0.95, 0.55], [-0.42, 0.06]];
    for (const pts of [pos, ant]) {
      forma(pts); ctx.fillStyle = '#16100c'; ctx.fill();
      ctx.save(); forma(pts); ctx.clip();
      ctx.save(); ctx.translate(-s * 0.02, s * 0.02); ctx.scale(0.84, 0.84);
      forma(pts);
      const g = ctx.createRadialGradient(0, s * 0.5, s * 0.1, 0, s * 0.6, s * 1.2);
      g.addColorStop(0, '#ffb34a'); g.addColorStop(0.6, '#f07a1a'); g.addColorStop(1, '#c4520a');
      ctx.fillStyle = g; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(22,16,12,0.9)'; ctx.lineWidth = Math.max(0.3, s * 0.03);
      const alvo = pts === ant ? [[0.75, 1.05], [0.5, 1.3], [0.25, 1.2], [0.85, 0.7], [0.55, 0.62]] : [[-0.25, 0.95], [-0.55, 0.92], [-0.8, 0.6], [-0.65, 0.35]];
      for (const [x, y] of alvo) { ctx.beginPath(); ctx.moveTo(0, s * 0.1); ctx.quadraticCurveTo(x * s * 0.5, y * s * 0.45, x * s, y * s); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#f6f2e8';
      const borda = pts === ant ? [[0.66, 1.36], [0.48, 1.42], [0.82, 1.08], [0.9, 0.92], [0.3, 1.3]] : [[-0.72, 0.95], [-0.88, 0.72], [-0.5, 1.0], [-0.25, 1.02]];
      for (const [x, y] of borda) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.035, 0, TAU); ctx.fill(); }
    }
  }
  // asa de mariposa: marrom manchado; pousada fica em "telhado" sobre o corpo
  function asaMariposa(ctx, s, seed, pousada) {
    ctx.beginPath();
    if (pousada) { ctx.moveTo(s * 0.35, 0); ctx.quadraticCurveTo(s * 0.1, s * 0.62, -s * 0.85, s * 0.42); ctx.quadraticCurveTo(-s * 0.95, s * 0.12, -s * 0.9, 0); ctx.closePath(); }
    else { ctx.moveTo(s * 0.3, 0); ctx.quadraticCurveTo(s * 0.25, s * 1.3, -s * 0.45, s * 1.2); ctx.quadraticCurveTo(-s * 0.95, s * 0.55, -s * 0.6, 0); ctx.closePath(); }
    const g = ctx.createLinearGradient(0, 0, 0, s * (pousada ? 0.6 : 1.3));
    g.addColorStop(0, '#9c8a6e'); g.addColorStop(0.6, '#7d6a52'); g.addColorStop(1, '#5a4a38');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    const r = U.rng(Math.floor((seed + 3) * 991));
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(60,46,32,0.35)' : 'rgba(205,190,160,0.3)';
      ctx.beginPath(); ctx.ellipse((r() * 1.3 - 0.95) * s, r() * s * (pousada ? 0.6 : 1.2), s * (0.03 + r() * 0.08), s * (0.02 + r() * 0.05), r() * 3, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(50,38,26,0.55)'; ctx.lineWidth = Math.max(0.3, s * 0.03);
    ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.05); ctx.quadraticCurveTo(-s * 0.3, s * (pousada ? 0.3 : 0.6), -s * 0.15, s * (pousada ? 0.5 : 1.05)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.03); ctx.quadraticCurveTo(-s * 0.6, s * (pousada ? 0.25 : 0.55), -s * 0.55, s * (pousada ? 0.42 : 0.95)); ctx.stroke();
    ctx.fillStyle = 'rgba(40,30,20,0.6)'; ctx.beginPath(); ctx.arc(-s * 0.22, s * (pousada ? 0.28 : 0.6), s * 0.06, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // asa de libélula: longa, transparente, cheia de nervuras, com o pterostigma escuro perto da ponta
  function asaLibelula(ctx, s) {
    const c = s * 1.55, l = s * 0.2;
    ctx.beginPath(); ctx.moveTo(0, -l * 0.3);
    ctx.bezierCurveTo(c * 0.4, -l * 1.1, c * 0.9, -l * 0.9, c, -l * 0.1);
    ctx.bezierCurveTo(c * 0.98, l * 0.6, c * 0.4, l * 1.0, 0, l * 0.4); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, c, 0);
    g.addColorStop(0, 'rgba(200,170,110,0.45)'); g.addColorStop(0.15, 'rgba(220,232,245,0.35)'); g.addColorStop(1, 'rgba(225,235,248,0.28)');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(60,70,85,0.45)'; ctx.lineWidth = Math.max(0.2, s * 0.012);
    for (const y of [-0.6, -0.25, 0.1, 0.45]) { ctx.beginPath(); ctx.moveTo(0, y * l); ctx.quadraticCurveTo(c * 0.5, y * l * 1.15, c, y * l * 0.4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(60,70,85,0.25)';
    for (let i = 1; i < 26; i++) { const x = (i / 26) * c; ctx.beginPath(); ctx.moveTo(x, -l); ctx.lineTo(x + s * 0.02, l); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,70,85,0.6)'; ctx.lineWidth = Math.max(0.25, s * 0.016);
    ctx.beginPath(); ctx.moveTo(0, -l * 0.3); ctx.bezierCurveTo(c * 0.4, -l * 1.1, c * 0.9, -l * 0.9, c, -l * 0.1); ctx.stroke();
    ctx.fillStyle = 'rgba(40,35,30,0.75)'; ctx.beginPath(); ctx.ellipse(c * 0.86, -l * 0.62, s * 0.06, s * 0.025, -0.15, 0, TAU); ctx.fill();
  }

  class Insect {
    constructor(type, x, y, W, H) {
      this.type = TYPES[type] ? type : pickType();
      const T = TYPES[this.type];
      this.T = T;
      this.label = T.label; this.xp = T.xp; this.food = T.food;
      this.x = x; this.y = y; this.z = rand(30, 60);
      this.heading = Math.atan2(H / 2 - y, W / 2 - x) + rand(-0.6, 0.6);
      this.state = 'fly';
      this.st = 0;
      this.alive = true;
      this.taken = false;
      this.life = rand(70, 150);
      this.seed = Math.random() * 100;
      this.t = 0;
      this.leaving = false;
      this.hop = null; this.hopIn = rand(1.5, 4); this.panic = 0;
      this.darting = false; this.dartT = rand(0.3, 1);
      if (T.walker) { this.state = 'land'; this.z = 0; this.landDur = Infinity; }
    }

    onThreat(s) {
      const longe = s ? Math.atan2(this.y - s.y, this.x - s.x) : this.heading;
      if (this.T.walker) { this.panic = 1.5; this.heading = longe; return; }
      if (this.T.hopper && this.state === 'land' && !this.hop && chance(0.5)) { this.heading = longe + rand(-0.5, 0.5); this.startHop(1.4); return; }
      // chance de perceber o salto e escapar
      if (this.state === 'land' && chance(0.3)) this.takeoff();
    }
    startHop(k = 1) {
      this.hop = { t: 0, dur: rand(0.35, 0.55), d: rand(50, 110) * k };
      this.hopIn = rand(2, 5);
    }
    // anda pelo chão (formiga; gafanhoto entre um pulo e outro)
    walkGround(dt, W, H) {
      if (this.hop) {
        const h = this.hop;
        h.t += dt;
        const k = Math.min(1, h.t / h.dur);
        const v = h.d / h.dur;
        this.x += Math.cos(this.heading) * v * dt;
        this.y += Math.sin(this.heading) * v * dt;
        this.z = Math.sin(Math.PI * k) * 16;
        if (k >= 1) { this.hop = null; this.z = 0; }
        return;
      }
      this.z = Math.max(0, this.z - dt * 80);
      this.panic = Math.max(0, this.panic - dt);
      this.heading += wobble(this.t * 0.9, this.seed) * dt * 2.2;
      const m = 40;
      let want = null;
      if (this.leaving && this.T.walker) {
        // vai embora pela borda mais perto
        const d = [this.x, W - this.x, this.y, H - this.y], i = d.indexOf(Math.min(...d));
        want = [Math.PI, 0, -Math.PI / 2, Math.PI / 2][i];
      } else if (this.x < m || this.x > W - m || this.y < m || this.y > H - m) want = Math.atan2(H / 2 - this.y, W / 2 - this.x);
      if (want != null) this.heading += angDiff(this.heading, want) * dt * 3;
      let v;
      if (this.T.walker) v = this.T.speed * (this.panic > 0 ? 2.4 : Math.sin(this.t * 0.8 + this.seed) > -0.55 ? 1 : 0);
      else {
        v = Math.sin(this.t * 0.6 + this.seed) > 0.4 ? 12 : 0;
        this.hopIn -= dt;
        if (this.hopIn <= 0) { this.heading += rand(-0.8, 0.8); this.startHop(); }
      }
      this.walking = v > 0;
      this.x += Math.cos(this.heading) * v * dt;
      this.y += Math.sin(this.heading) * v * dt;
      if (this.leaving && (this.x < -60 || this.x > W + 60 || this.y < -60 || this.y > H + 60)) this.alive = false;
    }
    takeoff() {
      if (this.T.walker) return;
      this.hop = null;
      this.state = 'fly';
      this.st = 0;
      this.z = Math.max(this.z, 4);
    }

    update(dt, world) {
      this.t += dt;
      this.st += dt;
      this.life -= dt;
      if (this.state === 'caught') return;
      const { W, H } = world;
      if (this.life <= 0 && this.state !== 'web') this.leaving = true;

      if (this.state === 'fly') {
        this.heading += wobble(this.t * 1.3, this.seed) * dt * (this.T.flutter ? 6 : 3.5);
        if (!this.leaving) {
          const m = 40;
          if (this.x < m || this.x > W - m || this.y < m || this.y > H - m) {
            const want = Math.atan2(H / 2 - this.y, W / 2 - this.x);
            this.heading += angDiff(this.heading, want) * dt * 3;
          }
        }
        let sp = this.T.speed * (0.7 + 0.3 * Math.sin(this.t * 2 + this.seed));
        if (this.T.darter) {
          this.dartT -= dt;
          if (this.dartT <= 0) {
            this.darting = !this.darting;
            this.dartT = this.darting ? rand(0.25, 0.55) : rand(0.5, 1.6);
            if (this.darting) this.heading += rand(-1.6, 1.6);
          }
          sp = this.T.speed * (this.darting ? 1.3 : 0.04);
        }
        this.x += Math.cos(this.heading) * sp * dt;
        this.y += Math.sin(this.heading) * sp * dt;
        let zT = this.st < 0.5 ? 40 : 25 + 20 * Math.sin(this.t * 0.7 + this.seed);
        if (this.T.flutter) zT += Math.sin(this.t * 3.2 + this.seed) * 9;
        this.z += (zT - this.z) * Math.min(1, dt * 2);
        if (!this.leaving && this.st > 3 && chance(dt * 0.18)) { this.state = 'land'; this.st = 0; this.landDur = this.T.hopper ? rand(15, 40) : rand(3, 12); }
        const web = world.web;
        if (web && web.sticky && web.contains(this.x, this.y) && chance(dt * 1.5)) {
          this.state = 'web'; this.st = 0; this.z = 2;
        }
        for (const s of world.spiders) {
          if (U.dist(s.x, s.y, this.x, this.y) < s.u * 5 && s.speed > s.u * 12) this.heading = Math.atan2(this.y - s.y, this.x - s.x);
        }
        if (this.leaving && (this.x < -60 || this.x > W + 60 || this.y < -60 || this.y > H + 60)) this.alive = false;
      } else if (this.state === 'land') {
        if (this.T.walker || this.T.hopper) this.walkGround(dt, W, H);
        else {
          this.z = Math.max(0, this.z - dt * 80);
          if (this.z <= 0 && chance(dt * 0.6)) this.heading += rand(-1, 1);
          if (this.z <= 0 && chance(dt * 0.3)) {
            this.x += Math.cos(this.heading) * 4;
            this.y += Math.sin(this.heading) * 4;
          }
        }
        for (const s of world.spiders) {
          if (U.dist(s.x, s.y, this.x, this.y) < s.u * 4 && s.speed > s.u * 6 && chance(dt * 3)) {
            if (this.T.walker) { this.panic = 1.5; this.heading = Math.atan2(this.y - s.y, this.x - s.x); }
            else if (this.T.hopper) { if (!this.hop) { this.heading = Math.atan2(this.y - s.y, this.x - s.x); this.startHop(1.4); } }
            else this.takeoff();
          }
        }
        if (!this.T.walker && !this.hop && (this.st > this.landDur || this.leaving)) this.takeoff();
      } else if (this.state === 'web') {
        if (this.st > 45 && chance(dt * 0.05)) { this.state = 'fly'; this.st = 0; this.z = 10; }
      }
      this.x = clamp(this.x, -80, W + 80);
      this.y = clamp(this.y, -80, H + 80);
    }

    draw(ctx) {
      const s = this.T.size * 4;
      const z = this.z;
      const flying = this.state === 'fly' || !!this.hop;
      const struggling = this.state === 'web';
      const jitter = struggling ? Math.sin(this.t * 40) * 0.6 : 0;
      const h = this.heading + (struggling ? Math.sin(this.t * 25) * 0.3 : 0);

      ctx.fillStyle = `rgba(0,0,0,${flying ? 0.12 : 0.22})`;
      ctx.beginPath();
      ctx.ellipse(sx(this.x, z), sy(this.y, z), s * 1.1, s * 0.6, h, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.translate(px(this.x + jitter, z), py(this.y, z));
      ctx.rotate(h);
      // luz vinda de cima/esquerda da tela, trazida para o referencial do inseto
      const lx = -0.6, ly = -0.8;
      this._L = [lx * Math.cos(h) + ly * Math.sin(h), -lx * Math.sin(h) + ly * Math.cos(h)];
      if (this.state === 'caught' && this.st < 1.4) ctx.rotate(Math.sin(this.t * 55) * 0.08 * (1 - this.st / 1.4)); // paralisada
      if (this.type === 'mariposa') this.drawMoth(ctx, s, flying);
      else if (this.type === 'mosquito') this.drawMosquito(ctx, s, flying);
      else if (this.type === 'joaninha') this.drawLadybug(ctx, s, flying);
      else if (this.type === 'vagalume') this.drawFirefly(ctx, s, flying);
      else if (this.type === 'varejeira') this.drawBlowfly(ctx, s, flying);
      else if (this.type === 'formiga') this.drawAnt(ctx, s, flying);
      else if (this.type === 'abelha') this.drawBee(ctx, s, flying);
      else if (this.type === 'besouro') this.drawBeetle(ctx, s, flying);
      else if (this.type === 'gafanhoto') this.drawHopper(ctx, s, flying);
      else if (this.type === 'borboleta') this.drawButterfly(ctx, s, flying);
      else if (this.type === 'libelula') this.drawDragonfly(ctx, s, flying);
      else this.drawFly(ctx, s, flying);
      ctx.restore();
    }

    // ---------- desenho (cabeça para +x; s = tamanho em px) ----------
    // A luz vem sempre de cima/esquerda da tela: this._L é essa direção no referencial do inseto.

    drawFly(ctx, s, flying) {
      const L = this._L;
      this.legs6(ctx, s, { cor: '#121212', comp: 0.68, w: 0.075, abre: flying ? 0.6 : 1 });
      oval(ctx, -s * 0.52, 0, s * 0.6, s * 0.43, 0, ['#9a9890', '#55534e', '#262522'], L, 0.25);
      ctx.fillStyle = 'rgba(25,24,22,0.55)';
      for (const [x, y] of [[-0.35, -0.2], [-0.62, 0.18], [-0.8, -0.15], [-0.45, 0.22]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.11, s * 0.09, 0, 0, TAU); ctx.fill(); }
      oval(ctx, s * 0.12, 0, s * 0.36, s * 0.34, 0, ['#a8a59c', '#6b6862', '#34322e'], L, 0.2);
      ctx.strokeStyle = 'rgba(20,20,18,0.7)'; ctx.lineWidth = Math.max(0.4, s * 0.06);
      for (const y of [-0.17, -0.06, 0.06, 0.17]) { ctx.beginPath(); ctx.moveTo(-0.12 * s, y * s); ctx.lineTo(0.4 * s, y * s * 0.8); ctx.stroke(); }
      cerdas(ctx, s, this.seed, 10, [-0.8, 0.35], 0.4, '#141414');
      this.headFly(ctx, s, '#2a2826', '#8e2416', L);
      this.wings2(ctx, s, flying, { x: -0.05, comp: 1.05, larg: 0.42, fold: 0.32, tinta: 'rgba(205,215,228,', veia: 'rgba(90,80,60,0.45)', hz: 90 });
    }

    drawBlowfly(ctx, s, flying) {
      const L = this._L;
      this.legs6(ctx, s, { cor: '#101010', comp: 0.68, w: 0.075, abre: flying ? 0.6 : 1 });
      oval(ctx, -s * 0.52, 0, s * 0.62, s * 0.46, 0, ['#c8ffe6', '#2fa36a', '#0b3d2a'], L, 0.55);
      ctx.strokeStyle = 'rgba(10,50,35,0.45)'; ctx.lineWidth = Math.max(0.35, s * 0.035);
      for (const x of [-0.3, -0.55, -0.8]) { ctx.beginPath(); ctx.ellipse(x * s, 0, s * 0.06, s * 0.4, 0, -1.3, 1.3); ctx.stroke(); }
      oval(ctx, s * 0.12, 0, s * 0.38, s * 0.36, 0, ['#b8f5ff', '#2d8f86', '#0d3a3a'], L, 0.45);
      cerdas(ctx, s, this.seed, 14, [-0.9, 0.4], 0.45, '#0a1410');
      this.headFly(ctx, s, '#1d3330', '#a8241a', L);
      this.wings2(ctx, s, flying, { x: -0.05, comp: 1.08, larg: 0.44, fold: 0.3, tinta: 'rgba(210,222,232,', veia: 'rgba(80,70,50,0.5)', hz: 95 });
    }

    // cabeça de mosca: olhos compostos grandes com brilho
    headFly(ctx, s, cor, olho, L) {
      oval(ctx, s * 0.5, 0, s * 0.2, s * 0.3, 0, ['#6a6560', cor, '#121110'], L, 0);
      for (const side of [-1, 1]) {
        oval(ctx, s * 0.55, side * s * 0.18, s * 0.17, s * 0.15, side * 0.4, ['#ff9a7a', olho, '#3a0a05'], L, 0.6);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(s * (0.5 + (i % 2) * 0.08), side * s * (0.13 + (i >> 1) * 0.08), s * 0.022, 0, TAU); ctx.fill(); }
      }
    }

    drawMosquito(ctx, s, flying) {
      const L = this._L;
      ctx.strokeStyle = '#2b2622'; ctx.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        const a = side * (Math.PI / 2 - i * 0.75), k = flying ? 0.75 : 1;
        const x0 = i * s * 0.16, y0 = side * s * 0.08;
        const x1 = x0 + Math.cos(a) * s * 0.9 * k, y1 = y0 + Math.sin(a) * s * 0.9 * k;
        const x2 = x1 + Math.cos(a - side * i * 0.5) * s * 1.3 * k - i * s * 0.25, y2 = y1 + side * s * 0.55 * k;
        ctx.lineWidth = Math.max(0.35, s * 0.05); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.lineWidth = Math.max(0.3, s * 0.03); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + i * s * 0.1, (y1 + y2) / 2, x2, y2); ctx.stroke();
        ctx.fillStyle = '#f0eee8'; ctx.beginPath(); ctx.arc((x1 + x2) / 2, (y1 + y2) / 2, s * 0.03, 0, TAU); ctx.fill();
      }
      ctx.save();
      ctx.beginPath(); ctx.ellipse(-s * 0.62, 0, s * 0.72, s * 0.15, 0, 0, TAU); ctx.clip();
      oval(ctx, -s * 0.62, 0, s * 0.72, s * 0.15, 0, ['#5a5550', '#2a2522', '#0e0c0b'], L, 0.2);
      ctx.fillStyle = 'rgba(240,236,228,0.8)';
      for (let i = 0; i < 6; i++) ctx.fillRect(-s * (0.05 + i * 0.22), -s * 0.2, s * 0.05, s * 0.4);
      ctx.restore();
      oval(ctx, s * 0.18, 0, s * 0.26, s * 0.2, 0, ['#6a6158', '#3a3530', '#151210'], L, 0.25);
      ctx.fillStyle = '#efe9dd'; ctx.fillRect(s * 0.05, -s * 0.03, s * 0.25, s * 0.06);
      oval(ctx, s * 0.44, 0, s * 0.1, s * 0.11, 0, ['#4a4540', '#1c1917', '#0a0908'], L, 0.3);
      ctx.strokeStyle = '#2a2622'; ctx.lineWidth = Math.max(0.35, s * 0.04);
      ctx.beginPath(); ctx.moveTo(s * 0.52, 0); ctx.lineTo(s * 1.15, 0); ctx.stroke();
      ctx.lineWidth = Math.max(0.3, s * 0.025);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.5, side * s * 0.04); ctx.quadraticCurveTo(s * 0.75, side * s * 0.08, s * 0.85, side * s * 0.25); ctx.stroke(); }
      this.wings2(ctx, s, flying, { x: 0, comp: 1.0, larg: 0.2, fold: 0.12, tinta: 'rgba(215,225,235,', veia: 'rgba(110,100,90,0.5)', hz: 120 });
    }

    drawAnt(ctx, s, flying) {
      const L = this._L;
      const anda = this.walking !== false && this.state !== 'caught';
      this.legs6(ctx, s, { cor: '#24100a', comp: 1.0, w: 0.075, anda, base: [0.05, 0.12], gap: 0.13 });
      oval(ctx, -s * 0.72, 0, s * 0.48, s * 0.36, 0, ['#9a5a40', '#3d1a10', '#140705'], L, 0.55);
      ctx.strokeStyle = 'rgba(255,200,170,0.25)'; ctx.lineWidth = Math.max(0.3, s * 0.03);
      for (const x of [-0.55, -0.75, -0.95]) { ctx.beginPath(); ctx.ellipse(x * s, 0, s * 0.05, s * 0.32, 0, -1.25, 1.25); ctx.stroke(); }
      oval(ctx, -s * 0.22, 0, s * 0.09, s * 0.1, 0, ['#8a4a30', '#3a160c', '#140705'], L, 0.3);
      oval(ctx, s * 0.05, 0, s * 0.24, s * 0.13, 0, ['#9a5232', '#4a1e10', '#180805'], L, 0.4);
      oval(ctx, s * 0.42, 0, s * 0.2, s * 0.19, 0, ['#8a4a30', '#3a160c', '#120604'], L, 0.45);
      ctx.strokeStyle = '#1a0a06'; ctx.lineWidth = Math.max(0.4, s * 0.05);
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.58, side * s * 0.07); ctx.quadraticCurveTo(s * 0.7, side * s * 0.1, s * 0.68, side * s * 0.01); ctx.stroke();
        ctx.fillStyle = '#050302'; ctx.beginPath(); ctx.arc(s * 0.46, side * s * 0.15, s * 0.045, 0, TAU); ctx.fill();
      }
      const w = anda ? Math.sin(this.t * 6) * 0.18 : 0.05;
      ctx.lineWidth = Math.max(0.35, s * 0.035); ctx.strokeStyle = '#2a120a';
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.55, side * s * 0.08); ctx.lineTo(s * 0.8, side * s * (0.3 + w * side));
        ctx.lineTo(s * 1.12, side * s * (0.14 + w)); ctx.stroke();
      }
    }

    drawLadybug(ctx, s, flying) {
      const L = this._L;
      if (!flying) this.legs6(ctx, s, { cor: '#0d0d0d', comp: 0.48, w: 0.08 });
      const f = flying ? Math.sin(this.t * 70) : 0;
      if (flying) for (const side of [-1, 1]) membrana(ctx, s, -0.05, side * 0.1, 1.05, 0.38, side * (1.05 + f * 0.35), 'rgba(225,215,190,', 'rgba(120,90,60,0.4)', 2);
      const open = flying ? 0.45 : 0;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * open);
        ctx.beginPath(); ctx.ellipse(-s * 0.12, side * s * 0.005, s * 0.62, s * 0.56, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : TAU); ctx.closePath(); ctx.save(); ctx.clip();
        oval(ctx, -s * 0.12, 0, s * 0.62, s * 0.56, 0, ['#ff8a6a', '#d23a24', '#6a1208'], L, 0);
        ctx.fillStyle = '#120c0a';
        for (const [x, y, r] of [[-0.35, 0.3, 0.12], [0.12, 0.26, 0.1], [-0.12, 0.08, 0.08], [-0.55, 0.12, 0.08]]) { ctx.beginPath(); ctx.arc(x * s, side * y * s, r * s, 0, TAU); ctx.fill(); }
        ctx.restore(); ctx.restore();
      }
      if (!flying) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.ellipse(-s * 0.12 + L[0] * s * 0.28, L[1] * s * 0.28, s * 0.16, s * 0.08, Math.atan2(L[1], L[0]) + Math.PI / 2, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(30,8,4,0.7)'; ctx.lineWidth = Math.max(0.35, s * 0.03);
        ctx.beginPath(); ctx.moveTo(-s * 0.72, 0); ctx.lineTo(s * 0.42, 0); ctx.stroke();
      }
      oval(ctx, s * 0.5, 0, s * 0.2, s * 0.34, 0, ['#4a4440', '#141110', '#050404'], L, 0.3);
      ctx.fillStyle = '#f3eee2';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.52, side * s * 0.2, s * 0.08, s * 0.1, 0, 0, TAU); ctx.fill(); }
      oval(ctx, s * 0.68, 0, s * 0.1, s * 0.16, 0, ['#3a3430', '#100d0c', '#000'], L, 0.2);
    }

    drawBee(ctx, s, flying) {
      const L = this._L;
      if (!flying) this.legs6(ctx, s, { cor: '#1a120a', comp: 0.62, w: 0.085 });
      ctx.save();
      ctx.beginPath(); ctx.ellipse(-s * 0.55, 0, s * 0.62, s * 0.42, 0, 0, TAU); ctx.clip();
      oval(ctx, -s * 0.55, 0, s * 0.62, s * 0.42, 0, ['#ffd98a', '#d99a2a', '#7a4a08'], L, 0.25);
      for (const x of [-0.3, -0.58, -0.86]) {
        const g = ctx.createLinearGradient(x * s - s * 0.1, 0, x * s + s * 0.1, 0);
        g.addColorStop(0, 'rgba(40,22,8,0)'); g.addColorStop(0.35, 'rgba(40,22,8,0.85)'); g.addColorStop(1, 'rgba(40,22,8,0.85)');
        ctx.fillStyle = g; ctx.fillRect(x * s - s * 0.1, -s * 0.5, s * 0.14, s);
      }
      ctx.restore();
      pelos(ctx, s, this.seed, 26, -0.55, 0, 0.62, 0.42, ['#f3d79a', '#c99a4a'], 0.1);
      oval(ctx, s * 0.14, 0, s * 0.33, s * 0.32, 0, ['#b9874a', '#6a4520', '#2a1808'], L, 0.1);
      pelos(ctx, s, this.seed + 3, 30, 0.14, 0, 0.33, 0.32, ['#e8c47a', '#a87a3a', '#f4dca0'], 0.13);
      oval(ctx, s * 0.52, 0, s * 0.17, s * 0.22, 0, ['#4a3a28', '#1c140c', '#080503'], L, 0.25);
      for (const side of [-1, 1]) oval(ctx, s * 0.54, side * s * 0.13, s * 0.1, s * 0.07, side * 0.3, ['#6a5a48', '#2a221a', '#0a0805'], L, 0.5);
      ctx.strokeStyle = '#1a120a'; ctx.lineWidth = Math.max(0.35, s * 0.04);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.66, side * s * 0.06); ctx.lineTo(s * 0.86, side * s * 0.12); ctx.lineTo(s * 1.02, side * s * 0.32); ctx.stroke(); }
      this.wings2(ctx, s, flying, { x: 0.05, comp: 1.0, larg: 0.34, fold: 0.24, tinta: 'rgba(220,228,238,', veia: 'rgba(80,60,30,0.55)', hz: 110, pares: 2 });
    }

    drawBeetle(ctx, s, flying) {
      const L = this._L;
      if (!flying) this.legs6(ctx, s, { cor: '#0c120e', comp: 0.72, w: 0.1, base: [0.18, 0.15] });
      const f = flying ? Math.sin(this.t * 60) : 0;
      if (flying) for (const side of [-1, 1]) membrana(ctx, s, 0.05, side * 0.1, 1.25, 0.42, side * (1.0 + f * 0.3), 'rgba(205,190,165,', 'rgba(90,70,40,0.5)', 3);
      const open = flying ? 0.5 : 0;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * open);
        ctx.beginPath(); ctx.ellipse(-s * 0.4, side * s * 0.005, s * 0.82, s * 0.56, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : TAU); ctx.closePath(); ctx.save(); ctx.clip();
        oval(ctx, -s * 0.4, 0, s * 0.82, s * 0.56, 0, ['#c6ffd8', '#2f9a5c', '#0a2a18'], L, 0);
        ctx.strokeStyle = 'rgba(5,30,15,0.35)'; ctx.lineWidth = Math.max(0.3, s * 0.025);
        for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-s * 0.4, 0, s * 0.8, s * 0.11 * i, 0, side > 0 ? 0.15 : Math.PI + 0.15, side > 0 ? Math.PI - 0.15 : TAU - 0.15); ctx.stroke(); }
        ctx.restore(); ctx.restore();
      }
      if (!flying) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.ellipse(-s * 0.4 + L[0] * s * 0.35, L[1] * s * 0.3, s * 0.3, s * 0.07, Math.atan2(L[1], L[0]) + Math.PI / 2, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(0,20,8,0.7)'; ctx.lineWidth = Math.max(0.35, s * 0.03);
        ctx.beginPath(); ctx.moveTo(-s * 1.2, 0); ctx.lineTo(s * 0.4, 0); ctx.stroke();
      }
      oval(ctx, s * 0.52, 0, s * 0.24, s * 0.4, 0, ['#9affc4', '#1f6a40', '#06200f'], L, 0.35);
      oval(ctx, s * 0.82, 0, s * 0.14, s * 0.2, 0, ['#4a7a5a', '#143020', '#020a05'], L, 0.25);
      ctx.strokeStyle = '#0a160e'; ctx.lineWidth = Math.max(0.35, s * 0.045);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.92, side * s * 0.09); ctx.lineTo(s * 1.12, side * s * 0.22); ctx.lineTo(s * 1.28, side * s * 0.42); ctx.stroke(); }
    }

    drawHopper(ctx, s, flying) {
      const L = this._L;
      const f = flying ? Math.sin(this.t * 40) : 0;
      if (flying) for (const side of [-1, 1]) leque(ctx, s, -0.05, side * 0.08, 1.05, side * (1.15 + f * 0.25));
      for (const side of [-1, 1]) {
        pata(ctx, s, [[0.38, side * 0.08], [0.5, side * 0.3], [0.68, side * 0.36], [0.76, side * 0.38]], '#5d8a2a', 0.06);
        pata(ctx, s, [[0.18, side * 0.1], [0.2, side * 0.34], [0.36, side * 0.46], [0.44, side * 0.48]], '#5d8a2a', 0.06);
      }
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(-s * 0.05, side * s * 0.12); ctx.rotate(side * 0.28 + Math.PI);
        oval(ctx, s * 0.42, 0, s * 0.45, s * 0.11, 0, ['#c6e88a', '#7aa83c', '#3a5a14'], L, 0.2);
        ctx.strokeStyle = 'rgba(50,80,20,0.6)'; ctx.lineWidth = Math.max(0.3, s * 0.02);
        for (let i = 0; i < 6; i++) { const x = s * (0.1 + i * 0.12); ctx.beginPath(); ctx.moveTo(x, -s * 0.08); ctx.lineTo(x + s * 0.06, 0); ctx.lineTo(x, s * 0.08); ctx.stroke(); }
        ctx.restore();
        pata(ctx, s, [[-0.88, side * 0.36], [-0.2, side * 0.42], [-0.08, side * 0.44]], '#4f7a20', 0.045);
        ctx.fillStyle = '#2e4a10';
        for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.13; ctx.beginPath(); ctx.arc(x * s, side * s * (0.37 + i * 0.01), s * 0.018, 0, TAU); ctx.fill(); }
      }
      oval(ctx, -s * 0.35, 0, s * 0.85, s * 0.2, 0, ['#d6f0a0', '#86b444', '#3e6412'], L, 0.25);
      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(95,130,45,0.85)';
        ctx.beginPath(); ctx.moveTo(s * 0.15, side * s * 0.02); ctx.quadraticCurveTo(-s * 0.4, side * s * 0.24, -s * 1.15, side * s * 0.05); ctx.lineTo(-s * 1.1, 0); ctx.lineTo(s * 0.15, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(40,70,15,0.4)'; ctx.lineWidth = Math.max(0.25, s * 0.015);
        for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(s * 0.1, side * s * 0.02 * i); ctx.lineTo(-s * 1.05, side * s * 0.03 * i); ctx.stroke(); }
      }
      oval(ctx, s * 0.32, 0, s * 0.24, s * 0.2, 0, ['#d0ec98', '#7aa83c', '#3a5a10'], L, 0.35);
      ctx.strokeStyle = 'rgba(40,70,15,0.5)'; ctx.lineWidth = Math.max(0.3, s * 0.02);
      ctx.beginPath(); ctx.moveTo(s * 0.12, 0); ctx.lineTo(s * 0.52, 0); ctx.stroke();
      oval(ctx, s * 0.66, 0, s * 0.18, s * 0.17, 0, ['#d6f2a4', '#8ab84c', '#405e14'], L, 0.35);
      for (const side of [-1, 1]) oval(ctx, s * 0.68, side * s * 0.13, s * 0.08, s * 0.06, 0, ['#c8b090', '#6a4a28', '#2a1808'], L, 0.6);
      ctx.strokeStyle = '#6a8a3a'; ctx.lineWidth = Math.max(0.3, s * 0.025);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.8, side * s * 0.06); ctx.quadraticCurveTo(s * 1.2, side * s * 0.12, s * 1.45, side * s * 0.42); ctx.stroke(); }
    }

    drawButterfly(ctx, s, flying) {
      const L = this._L;
      const f = flying ? Math.sin(this.t * 12) * 0.5 + 0.5 : 0.08;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side * (1 - f * 0.82));
        asaBorboleta(ctx, s);
        ctx.restore();
      }
      oval(ctx, -s * 0.22, 0, s * 0.62, s * 0.1, 0, ['#4a3a30', '#1a1210', '#050302'], L, 0.25);
      oval(ctx, s * 0.2, 0, s * 0.2, s * 0.13, 0, ['#4a3a30', '#1a1210', '#050302'], L, 0.25);
      ctx.fillStyle = '#f4f0e6';
      for (const x of [0.1, 0.24, 0.36]) for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(x * s, side * s * 0.07, s * 0.022, 0, TAU); ctx.fill(); }
      oval(ctx, s * 0.44, 0, s * 0.1, s * 0.11, 0, ['#4a3a30', '#120c0a', '#000'], L, 0.3);
      ctx.strokeStyle = '#1a1210'; ctx.lineWidth = Math.max(0.3, s * 0.025);
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.5, side * s * 0.04); ctx.quadraticCurveTo(s * 0.85, side * s * 0.12, s * 1.05, side * s * 0.36); ctx.stroke();
        ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.ellipse(s * 1.06, side * s * 0.37, s * 0.05, s * 0.03, side * 0.8, 0, TAU); ctx.fill();
      }
    }

    // vaga-lume: élitros escuros de borda clara, pronoto rosado com mancha, lanterna que acende e apaga
    drawFirefly(ctx, s, flying) {
      const L = this._L;
      const luz = Math.max(0, Math.sin(this.t * 2.2 + this.seed)) ** 2;
      if (luz > 0.02) {
        const g = ctx.createRadialGradient(-s * 0.75, 0, 0, -s * 0.75, 0, s * 3.4);
        g.addColorStop(0, 'rgba(225,255,120,' + (0.6 * luz) + ')'); g.addColorStop(0.35, 'rgba(200,255,90,' + (0.22 * luz) + ')'); g.addColorStop(1, 'rgba(200,255,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-s * 0.75, 0, s * 3.4, 0, TAU); ctx.fill();
      }
      if (!flying) this.legs6(ctx, s, { cor: '#1c1a16', comp: 0.55, w: 0.065 });
      if (flying) {
        const f = Math.sin(this.t * 60);
        for (const side of [-1, 1]) membrana(ctx, s, 0, side * 0.08, 1.0, 0.32, side * (1.0 + f * 0.3), 'rgba(215,220,230,', 'rgba(80,80,70,0.4)', 2);
      }
      const r = Math.round, a = luz;
      oval(ctx, -s * 0.78, 0, s * 0.3, s * 0.26, 0, ['rgb(240,255,' + r(170 + 60 * a) + ')', 'rgb(' + r(170 + 70 * a) + ',' + r(195 + 55 * a) + ',' + r(70 + 50 * a) + ')', 'rgb(' + r(110 + 60 * a) + ',' + r(130 + 60 * a) + ',40)'], L, 0.2);
      const open = flying ? 0.4 : 0;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * open);
        ctx.beginPath(); ctx.ellipse(-s * 0.2, side * s * 0.005, s * 0.62, s * 0.3, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : TAU); ctx.closePath(); ctx.save(); ctx.clip();
        oval(ctx, -s * 0.2, 0, s * 0.62, s * 0.3, 0, ['#6a6050', '#2b2820', '#0e0d0a'], L, 0.1);
        ctx.strokeStyle = 'rgba(230,210,150,0.7)'; ctx.lineWidth = Math.max(0.3, s * 0.04);
        ctx.beginPath(); ctx.ellipse(-s * 0.2, 0, s * 0.6, s * 0.28, 0, side > 0 ? 0.2 : Math.PI + 0.2, side > 0 ? Math.PI - 0.2 : TAU - 0.2); ctx.stroke();
        ctx.restore(); ctx.restore();
      }
      oval(ctx, s * 0.44, 0, s * 0.2, s * 0.27, 0, ['#ffd0b0', '#e07a4a', '#7a3010'], L, 0.25);
      ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.ellipse(s * 0.44, 0, s * 0.08, s * 0.1, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2a241c'; ctx.lineWidth = Math.max(0.3, s * 0.03);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.6, side * s * 0.05); ctx.quadraticCurveTo(s * 0.85, side * s * 0.1, s * 1.0, side * s * 0.34); ctx.stroke(); }
    }

    drawMoth(ctx, s, flying) {
      const L = this._L;
      const f = flying ? Math.sin(this.t * 30) * 0.5 + 0.5 : 0;
      if (!flying) {
        for (const side of [1, -1]) { ctx.save(); ctx.scale(1, side); asaMariposa(ctx, s, this.seed, true); ctx.restore(); }
      } else {
        for (const side of [-1, 1]) { ctx.save(); ctx.scale(1, side * (1 - f * 0.65)); asaMariposa(ctx, s, this.seed, false); ctx.restore(); }
        oval(ctx, -s * 0.25, 0, s * 0.62, s * 0.18, 0, ['#b8a68a', '#7a6650', '#3a2e22'], L, 0.1);
      }
      oval(ctx, s * 0.3, 0, s * 0.24, s * 0.2, 0, ['#c8b494', '#8a7458', '#4a3a28'], L, 0.1);
      pelos(ctx, s, this.seed + 7, 22, 0.3, 0, 0.24, 0.2, ['#d8c6a6', '#9a8466'], 0.09);
      oval(ctx, s * 0.55, 0, s * 0.11, s * 0.13, 0, ['#a8946e', '#6a563e', '#2a2016'], L, 0.2);
      for (const side of [-1, 1]) {
        ctx.strokeStyle = '#6a5a44'; ctx.lineWidth = Math.max(0.3, s * 0.03);
        ctx.beginPath(); ctx.moveTo(s * 0.6, side * s * 0.05); ctx.quadraticCurveTo(s * 0.9, side * s * 0.15, s * 1.05, side * s * 0.5); ctx.stroke();
        ctx.lineWidth = Math.max(0.2, s * 0.012);
        for (let i = 1; i < 7; i++) {
          const t = i / 7, x = s * (0.6 + 0.45 * t), y = side * s * (0.05 + 0.45 * t * t);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.08, y - side * s * 0.03); ctx.stroke();
        }
      }
    }

    // libélula: 4 asas abertas cheias de nervuras, abdômen comprido em segmentos, olhos enormes
    drawDragonfly(ctx, s, flying) {
      const L = this._L;
      const f = flying ? Math.sin(this.t * 70) * 0.1 : 0;
      for (const side of [-1, 1]) for (const [x, a, k] of [[0.18, 0.12, 1], [-0.12, -0.18, 0.95]]) {
        ctx.save(); ctx.translate(s * x, 0); ctx.rotate(side * (Math.PI / 2 - a + f));
        asaLibelula(ctx, s * k);
        ctx.restore();
      }
      if (!flying) this.legs6(ctx, s, { cor: '#1a1a1a', comp: 0.45, w: 0.035, base: [0.1, 0.06] });
      for (let i = 0; i < 9; i++) {
        const x = -s * (0.2 + i * 0.2), r = s * (0.085 - i * 0.003);
        oval(ctx, x, 0, s * 0.11, r, 0, ['#9ad8ff', '#2f7fd0', '#0c2c5a'], L, 0.25);
        ctx.fillStyle = 'rgba(8,16,30,0.85)'; ctx.fillRect(x - s * 0.11, -r, s * 0.025, r * 2);
      }
      oval(ctx, -s * 1.95, 0, s * 0.06, s * 0.05, 0, ['#2a3a4a', '#0a1018', '#000'], L, 0);
      oval(ctx, s * 0.06, 0, s * 0.28, s * 0.17, 0, ['#8ac8f0', '#2a6a9a', '#0c2a40'], L, 0.3);
      ctx.strokeStyle = 'rgba(10,20,30,0.65)'; ctx.lineWidth = Math.max(0.3, s * 0.025);
      for (const y of [-0.08, 0.08]) { ctx.beginPath(); ctx.moveTo(-s * 0.15, y * s); ctx.lineTo(s * 0.25, y * s * 0.6); ctx.stroke(); }
      for (const side of [-1, 1]) oval(ctx, s * 0.4, side * s * 0.1, s * 0.15, s * 0.15, 0, ['#c8fff4', '#2aa8a0', '#0a3a38'], L, 0.55);
    }

    // ---------- partes comuns ----------
    // 6 patas articuladas (fêmur, tíbia, tarso), afinando; anda = mexe em tripé
    legs6(ctx, s, o) {
      const comp = o.comp || 1, abre = o.abre || 1, w = o.w || 0.07;
      const by = (o.base || [0.12, 0.1])[1];
      const gap = o.gap || 0.16;
      ctx.strokeStyle = o.cor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        const tripe = (i + (side > 0 ? 1 : 0) + 2) % 2 === 0;
        const ph = o.anda ? Math.sin(this.t * 16 + (tripe ? 0 : Math.PI)) * 0.3 : 0;
        const a = side * (Math.PI / 2 - i * 0.8 + ph);
        const x0 = i * s * gap, y0 = side * by * s;
        const fem = s * 0.42 * comp * abre, tib = s * 0.5 * comp * abre, tar = s * 0.22 * comp * abre;
        const x1 = x0 + Math.cos(a) * fem, y1 = y0 + Math.sin(a) * fem;
        const a2 = a + side * (i * 0.55 - 0.15);
        const x2 = x1 + Math.cos(a2) * tib, y2 = y1 + Math.sin(a2) * tib;
        const a3 = a2 + side * i * 0.3;
        const x3 = x2 + Math.cos(a3) * tar, y3 = y2 + Math.sin(a3) * tar;
        ctx.lineWidth = Math.max(0.4, s * w); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.lineWidth = Math.max(0.35, s * w * 0.75); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.lineWidth = Math.max(0.3, s * w * 0.5); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
      }
    }

    // asas de mosca/abelha: pousadas, dobradas sobre o dorso; no voo, um borrão do batimento
    wings2(ctx, s, flying, o) {
      const pares = o.pares || 1;
      if (flying) {
        for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
          const a = side * (0.75 + k * 0.35 + Math.sin(this.t * o.hz + k) * 0.15);
          ctx.globalAlpha = 0.45 - k * 0.1;
          membrana(ctx, s, o.x, side * 0.08, o.comp, o.larg, a, o.tinta, o.veia, 2);
        }
        ctx.globalAlpha = 1;
        return;
      }
      for (let p = pares - 1; p >= 0; p--) for (const side of [-1, 1]) {
        membrana(ctx, s, o.x - p * 0.08, side * 0.06, o.comp * (1 - p * 0.25), o.larg * (1 - p * 0.3), Math.PI - side * (o.fold + p * 0.1), o.tinta, o.veia, 3);
      }
    }
  }

  Insect.TYPES = TYPES;
  Insect.ORDEM = ORDEM;
  Insect.pickType = pickType;
  Insect.drawKind = drawKind;
  Insect.applyPity = applyPity;
  window.Insect = Insect;
})();
