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

    drawFly(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 90) : 0;
      ctx.fillStyle = 'rgba(210,225,240,0.35)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(-s * 0.5, side * s * (0.55 + f * 0.25), s * 0.95, s * 0.38, side * (0.5 + f * 0.4), 0, TAU);
        ctx.fill();
      }
      if (!flying) {
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 0.6;
        for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(i * s * 0.3, 0); ctx.lineTo(i * s * 0.45, side * s * 0.75); ctx.stroke();
        }
      }
      ctx.fillStyle = '#2a2b2e';
      ctx.beginPath(); ctx.ellipse(-s * 0.55, 0, s * 0.65, s * 0.42, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3b3d42';
      ctx.beginPath(); ctx.ellipse(s * 0.1, 0, s * 0.42, s * 0.38, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a1c14';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.55, side * s * 0.2, s * 0.2, 0, TAU); ctx.fill(); }
    }

    drawMosquito(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 120) : 0;
      ctx.strokeStyle = '#2b2a28';
      ctx.lineWidth = 0.5;
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * s * 0.2, 0); ctx.lineTo(i * s * 0.9 - s * 0.2, side * s * 1.4); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(210,225,240,0.3)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(-s * 0.4, side * s * (0.4 + f * 0.2), s * 0.8, s * 0.2, side * (0.4 + f * 0.3), 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#3a3530';
      ctx.beginPath(); ctx.ellipse(-s * 0.6, 0, s * 0.75, s * 0.16, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.2, 0, s * 0.28, s * 0.22, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a3530';
      ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(s * 0.4, 0); ctx.lineTo(s * 1.1, 0); ctx.stroke();
    }

    drawLadybug(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 70) : 0;
      if (flying) {
        ctx.fillStyle = 'rgba(220,225,235,0.35)';
        for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.4, side * s * (0.7 + f * 0.2), s * 0.8, s * 0.3, side * 0.6, 0, U.TAU); ctx.fill(); }
      } else {
        ctx.strokeStyle = '#151515'; ctx.lineWidth = 0.6;
        for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.3, 0); ctx.lineTo(i * s * 0.4, side * s * 0.8); ctx.stroke(); }
      }
      const open = flying ? 0.35 : 0;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * open);
        ctx.fillStyle = '#c8432f';
        ctx.beginPath(); ctx.ellipse(-s * 0.1, side * s * 0.02, s * 0.62, s * 0.55, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : U.TAU); ctx.fill();
        ctx.fillStyle = '#151515';
        ctx.beginPath(); ctx.arc(-s * 0.25, side * s * 0.28, s * 0.12, 0, U.TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.15, side * s * 0.25, s * 0.09, 0, U.TAU); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#151515'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-s * 0.7, 0); ctx.lineTo(s * 0.45, 0); ctx.stroke();
      ctx.fillStyle = '#151515';
      ctx.beginPath(); ctx.ellipse(s * 0.55, 0, s * 0.2, s * 0.3, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#f1ece1';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.58, side * s * 0.15, s * 0.07, 0, U.TAU); ctx.fill(); }
    }

    // vaga-lume: corpo escuro e cauda que acende e apaga devagar
    drawFirefly(ctx, s, flying) {
      const luz = Math.max(0, Math.sin(this.t * 2.2 + this.seed)) ** 2;
      if (luz > 0.02) {
        const g = ctx.createRadialGradient(-s * 0.7, 0, 0, -s * 0.7, 0, s * 3.2);
        g.addColorStop(0, `rgba(220,255,120,${0.55 * luz})`); g.addColorStop(1, 'rgba(200,255,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-s * 0.7, 0, s * 3.2, 0, U.TAU); ctx.fill();
      }
      const f = flying ? Math.sin(this.t * 60) : 0;
      ctx.fillStyle = 'rgba(215,220,230,0.35)';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.3, side * s * (0.45 + f * 0.2), s * 0.75, s * 0.25, side * 0.5, 0, U.TAU); ctx.fill(); }
      ctx.fillStyle = '#2b2a24';
      ctx.beginPath(); ctx.ellipse(-s * 0.15, 0, s * 0.75, s * 0.3, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = `rgb(${170 + 70 * luz},${190 + 60 * luz},${70 + 40 * luz})`;
      ctx.beginPath(); ctx.ellipse(-s * 0.75, 0, s * 0.3, s * 0.26, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#c8783a';
      ctx.beginPath(); ctx.ellipse(s * 0.5, 0, s * 0.22, s * 0.28, 0, 0, U.TAU); ctx.fill();
    }

    // patas genéricas (3 pares), mexendo quando anda
    legs6(ctx, s, cor, len, anda) {
      ctx.strokeStyle = cor; ctx.lineWidth = Math.max(0.5, s * 0.07); ctx.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        const w = anda ? Math.sin(this.t * 14 + i * 2 + (side > 0 ? Math.PI : 0)) * 0.25 : 0;
        const a = side * (Math.PI / 2 - i * 0.65 + w);
        const kx = i * s * 0.25 + Math.cos(a) * s * len * 0.5, ky = Math.sin(a) * s * len * 0.5;
        ctx.beginPath(); ctx.moveTo(i * s * 0.2, 0); ctx.lineTo(kx, ky);
        ctx.lineTo(kx + Math.cos(a - side * i * 0.5) * s * len * 0.5 - i * s * 0.15, ky + side * s * len * 0.35); ctx.stroke();
      }
    }

    // mosca-varejeira: verde metálica, olhos vermelhos grandes
    drawBlowfly(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 90) : 0;
      ctx.fillStyle = 'rgba(210,225,240,0.35)';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.5, side * s * (0.55 + f * 0.25), s * 0.95, s * 0.38, side * (0.5 + f * 0.4), 0, TAU); ctx.fill(); }
      if (!flying) this.legs6(ctx, s, '#141414', 1.4, false);
      const g = ctx.createRadialGradient(-s * 0.45, -s * 0.2, 0, -s * 0.5, 0, s * 0.75);
      g.addColorStop(0, '#9af0c0'); g.addColorStop(0.45, '#2fa36a'); g.addColorStop(1, '#0c4a30');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-s * 0.55, 0, s * 0.68, s * 0.46, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1f6a48'; ctx.beginPath(); ctx.ellipse(s * 0.1, 0, s * 0.42, s * 0.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a8241a';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.55, side * s * 0.21, s * 0.22, 0, TAU); ctx.fill(); }
    }

    // formiga: não voa, anda pelo chão
    drawAnt(ctx, s, flying) {
      this.legs6(ctx, s, '#2a140c', 1.6, this.walking !== false && this.state !== 'caught');
      ctx.fillStyle = '#2a140c';
      ctx.beginPath(); ctx.ellipse(-s * 0.75, 0, s * 0.5, s * 0.36, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-s * 0.1, 0, s * 0.3, s * 0.16, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.42, 0, s * 0.27, s * 0.25, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,210,180,0.35)';
      ctx.beginPath(); ctx.ellipse(-s * 0.8, -s * 0.12, s * 0.22, s * 0.1, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2a140c'; ctx.lineWidth = Math.max(0.5, s * 0.06);
      const w = Math.sin(this.t * 6) * 0.2;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.6, side * s * 0.1); ctx.lineTo(s * 0.95, side * s * (0.3 + w));
        ctx.lineTo(s * 1.3, side * s * (0.15 + w)); ctx.stroke();
      }
    }

    // abelha: peluda, listras amarelas e pretas
    drawBee(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 110) : 0;
      if (!flying) this.legs6(ctx, s, '#1a1410', 1.3, false);
      ctx.fillStyle = 'rgba(225,235,245,0.45)';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.2, side * s * (0.5 + f * 0.25), s * 0.8, s * 0.3, side * (0.35 + f * 0.4), 0, TAU); ctx.fill(); }
      ctx.save();
      ctx.beginPath(); ctx.ellipse(-s * 0.6, 0, s * 0.72, s * 0.48, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = '#e8b830'; ctx.fillRect(-s * 1.4, -s, s * 1.6, s * 2);
      ctx.fillStyle = '#1a1410';
      for (const x of [-0.45, -0.85, -1.22]) ctx.fillRect(x * s - s * 0.1, -s, s * 0.2, s * 2);
      ctx.restore();
      ctx.fillStyle = '#c89a28'; ctx.beginPath(); ctx.ellipse(s * 0.12, 0, s * 0.36, s * 0.36, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(240,200,90,0.8)'; ctx.lineWidth = 0.5;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ctx.beginPath(); ctx.moveTo(s * 0.12 + Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3); ctx.lineTo(s * 0.12 + Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44); ctx.stroke(); }
      ctx.fillStyle = '#1a1410'; ctx.beginPath(); ctx.ellipse(s * 0.55, 0, s * 0.2, s * 0.26, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1a1410'; ctx.lineWidth = Math.max(0.5, s * 0.05);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.7, side * s * 0.1); ctx.quadraticCurveTo(s * 0.95, side * s * 0.15, s * 1.05, side * s * 0.4); ctx.stroke(); }
    }

    // besouro: élitros metálicos que se abrem para voar
    drawBeetle(ctx, s, flying) {
      if (!flying) this.legs6(ctx, s, '#101410', 1.5, false);
      const f = flying ? Math.sin(this.t * 60) : 0;
      if (flying) {
        ctx.fillStyle = 'rgba(200,190,170,0.4)';
        for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.5, side * s * (0.9 + f * 0.2), s * 0.9, s * 0.35, side * 0.7, 0, TAU); ctx.fill(); }
      }
      const open = flying ? 0.5 : 0;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(side * open);
        const g = ctx.createLinearGradient(0, -s * 0.6 * side, 0, s * 0.6 * side);
        g.addColorStop(0, '#0e3a24'); g.addColorStop(0.5, '#4ab87a'); g.addColorStop(1, '#1a5a3a');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(-s * 0.45, side * s * 0.01, s * 0.85, s * 0.58, 0, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : TAU); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-s * 1.25, 0); ctx.lineTo(s * 0.35, 0); ctx.stroke();
      ctx.fillStyle = '#1a3a28'; ctx.beginPath(); ctx.ellipse(s * 0.5, 0, s * 0.3, s * 0.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0e1a12'; ctx.beginPath(); ctx.ellipse(s * 0.85, 0, s * 0.16, s * 0.2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#0e1a12'; ctx.lineWidth = Math.max(0.5, s * 0.05);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.95, side * s * 0.1); ctx.lineTo(s * 1.25, side * s * 0.4); ctx.stroke(); }
    }

    // gafanhoto: verde, patas de trás enormes; abre as asas rosadas no voo/pulo
    drawHopper(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 40) : 0;
      if (flying) {
        ctx.fillStyle = 'rgba(230,140,150,0.5)';
        for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-s * 0.3, side * s * (0.7 + f * 0.2), s * 0.75, s * 0.5, side * 0.3, 0, TAU); ctx.fill(); }
      }
      ctx.strokeStyle = '#5a8a2c'; ctx.lineWidth = Math.max(0.6, s * 0.08); ctx.lineCap = 'round';
      for (const side of [-1, 1]) for (const i of [0.35, 0.1]) {
        ctx.beginPath(); ctx.moveTo(s * i, 0); ctx.lineTo(s * (i + 0.1), side * s * 0.35); ctx.lineTo(s * (i + 0.25), side * s * 0.45); ctx.stroke();
      }
      ctx.lineWidth = Math.max(0.8, s * 0.13);
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(-s * 0.1, side * s * 0.15); ctx.lineTo(-s * 0.75, side * s * 0.42); ctx.stroke();
        ctx.lineWidth = Math.max(0.5, s * 0.06);
        ctx.beginPath(); ctx.moveTo(-s * 0.75, side * s * 0.42); ctx.lineTo(-s * 0.15, side * s * 0.5); ctx.stroke();
        ctx.lineWidth = Math.max(0.8, s * 0.13);
      }
      const g = ctx.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
      g.addColorStop(0, '#5f8a2a'); g.addColorStop(0.5, '#9cc85a'); g.addColorStop(1, '#5f8a2a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(-s * 0.35, 0, s * 0.85, s * 0.24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7aa83c'; ctx.beginPath(); ctx.ellipse(s * 0.45, 0, s * 0.28, s * 0.24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a4a20';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.6, side * s * 0.16, s * 0.08, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#6a8a3a'; ctx.lineWidth = Math.max(0.4, s * 0.03);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.7, side * s * 0.08); ctx.quadraticCurveTo(s * 1.3, side * s * 0.2, s * 1.6, side * s * 0.55); ctx.stroke(); }
    }

    // borboleta: asas laranja com veias e borda preta pintada de branco
    drawButterfly(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 12) * 0.5 + 0.5 : 0.08;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side * (1 - f * 0.8));
        const asa = (pts, cor) => {
          ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(pts[0][0] * s, pts[0][1] * s);
          for (let i = 1; i < pts.length; i += 2) ctx.quadraticCurveTo(pts[i][0] * s, pts[i][1] * s, pts[i + 1][0] * s, pts[i + 1][1] * s);
          ctx.closePath(); ctx.fill();
        };
        const fore = [[0.2, 0.05], [0.9, 0.9], [0.55, 1.45], [0.1, 1.2], [-0.2, 0.15]];
        const hind = [[-0.1, 0.05], [-0.1, 1.0], [-0.65, 1.0], [-0.9, 0.55], [-0.4, 0.05]];
        asa(hind, '#1a1210'); asa(fore, '#1a1210');
        ctx.save(); ctx.scale(0.86, 0.86); ctx.translate(-s * 0.02, s * 0.02);
        asa(hind, '#e8761e'); asa(fore, '#f08a24');
        ctx.restore();
        ctx.strokeStyle = 'rgba(26,18,16,0.85)'; ctx.lineWidth = Math.max(0.4, s * 0.035);
        for (const [x, y] of [[0.55, 1.1], [0.2, 1.05], [0.65, 0.75], [-0.5, 0.8], [-0.25, 0.85]]) {
          ctx.beginPath(); ctx.moveTo(0, s * 0.08); ctx.lineTo(x * s, y * s); ctx.stroke();
        }
        ctx.fillStyle = '#f4f0e6';
        for (const [x, y] of [[0.6, 1.3], [0.4, 1.38], [0.85, 1.0], [-0.7, 0.9], [-0.85, 0.6]]) { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.05, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      ctx.fillStyle = '#1a1210';
      ctx.beginPath(); ctx.ellipse(-s * 0.2, 0, s * 0.65, s * 0.1, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.48, 0, s * 0.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1a1210'; ctx.lineWidth = Math.max(0.4, s * 0.03);
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.55, side * s * 0.05); ctx.lineTo(s * 1.1, side * s * 0.35); ctx.stroke();
        ctx.beginPath(); ctx.arc(s * 1.1, side * s * 0.35, s * 0.05, 0, TAU); ctx.fill();
      }
    }

    // libélula: 4 asas abertas (mesmo pousada), abdômen longo azul, olhões
    drawDragonfly(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 70) * 0.12 : 0;
      for (const side of [-1, 1]) for (const [x, a] of [[s * 0.15, 0.1], [-s * 0.15, -0.15]]) {
        ctx.save(); ctx.translate(x, 0); ctx.rotate(side * (Math.PI / 2 - a + f));
        ctx.fillStyle = 'rgba(215,230,245,0.5)';
        ctx.beginPath(); ctx.ellipse(s * 0.78, 0, s * 0.82, s * 0.24, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(90,110,130,0.45)'; ctx.lineWidth = 0.35; ctx.stroke();
        ctx.strokeStyle = 'rgba(80,100,120,0.35)'; ctx.lineWidth = 0.4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 1.5, 0); ctx.stroke();
        ctx.fillStyle = 'rgba(40,40,50,0.6)'; ctx.fillRect(s * 1.3, -s * 0.05, s * 0.1, s * 0.07);
        ctx.restore();
      }
      const g = ctx.createLinearGradient(-s * 1.8, 0, 0, 0);
      g.addColorStop(0, '#1a3a6a'); g.addColorStop(1, '#3a9ae0');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(-s * 0.95, 0, s * 0.95, s * 0.08, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(10,20,40,0.6)';
      for (let i = 1; i < 8; i++) ctx.fillRect(-s * 0.12 - i * s * 0.22, -s * 0.08, s * 0.03, s * 0.16);
      ctx.fillStyle = '#2a6a9a'; ctx.beginPath(); ctx.ellipse(s * 0.05, 0, s * 0.3, s * 0.17, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3aa0a0';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.42, side * s * 0.11, s * 0.15, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.45, side * s * 0.08, s * 0.04, 0, TAU); ctx.fill(); }
    }

    drawMoth(ctx, s, flying) {
      const f = flying ? Math.sin(this.t * 30) * 0.5 + 0.5 : 0.15;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side * (1 - f * 0.6));
        const g = ctx.createLinearGradient(0, 0, 0, s * 1.3);
        g.addColorStop(0, '#8b7a63');
        g.addColorStop(1, '#5e5040');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(s * 0.3, 0);
        ctx.quadraticCurveTo(s * 0.2, s * 1.3, -s * 0.5, s * 1.2);
        ctx.quadraticCurveTo(-s * 0.9, s * 0.5, -s * 0.6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(40,30,22,0.5)';
        ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.65, s * 0.15, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#6e604e';
      ctx.beginPath(); ctx.ellipse(-s * 0.2, 0, s * 0.7, s * 0.25, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5a4c3c';
      ctx.lineWidth = 0.6;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 0.45, 0); ctx.quadraticCurveTo(s * 0.9, side * s * 0.2, s * 1.0, side * s * 0.6); ctx.stroke();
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
