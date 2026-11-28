// Insetos atraídos pelo uso do PC: voam, pousam, fogem e podem grudar na teia.
(function () {
  const { rand, clamp, chance, angDiff, TAU, px, py, sx, sy, wobble } = U;

  const TYPES = {
    mosca: { label: 'uma mosca', speed: 170, size: 1.0, xp: 3, food: 0.25, weight: 5 },
    mosquito: { label: 'um mosquito', speed: 95, size: 0.9, xp: 2, food: 0.15, weight: 4 },
    mariposa: { label: 'uma mariposa', speed: 115, size: 1.6, xp: 5, food: 0.4, weight: 2 },
  };

  function pickType() {
    const keys = Object.keys(TYPES);
    const total = keys.reduce((a, k) => a + TYPES[k].weight, 0);
    let r = Math.random() * total;
    for (const k of keys) { r -= TYPES[k].weight; if (r <= 0) return k; }
    return 'mosca';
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
    }

    onThreat() {
      // chance de perceber o salto e escapar
      if (this.state === 'land' && chance(0.3)) this.takeoff();
    }
    takeoff() {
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
        this.heading += wobble(this.t * 1.3, this.seed) * dt * 3.5;
        if (!this.leaving) {
          const m = 40;
          if (this.x < m || this.x > W - m || this.y < m || this.y > H - m) {
            const want = Math.atan2(H / 2 - this.y, W / 2 - this.x);
            this.heading += angDiff(this.heading, want) * dt * 3;
          }
        }
        const sp = this.T.speed * (0.7 + 0.3 * Math.sin(this.t * 2 + this.seed));
        this.x += Math.cos(this.heading) * sp * dt;
        this.y += Math.sin(this.heading) * sp * dt;
        const zT = this.st < 0.5 ? 40 : 25 + 20 * Math.sin(this.t * 0.7 + this.seed);
        this.z += (zT - this.z) * Math.min(1, dt * 2);
        if (!this.leaving && this.st > 3 && chance(dt * 0.18)) { this.state = 'land'; this.st = 0; this.landDur = rand(3, 12); }
        const web = world.web;
        if (web && web.sticky && web.contains(this.x, this.y) && chance(dt * 1.5)) {
          this.state = 'web'; this.st = 0; this.z = 2;
        }
        for (const s of world.spiders) {
          if (U.dist(s.x, s.y, this.x, this.y) < s.u * 5 && s.speed > s.u * 12) this.heading = Math.atan2(this.y - s.y, this.x - s.x);
        }
        if (this.leaving && (this.x < -60 || this.x > W + 60 || this.y < -60 || this.y > H + 60)) this.alive = false;
      } else if (this.state === 'land') {
        this.z = Math.max(0, this.z - dt * 80);
        if (this.z <= 0 && chance(dt * 0.6)) this.heading += rand(-1, 1);
        if (this.z <= 0 && chance(dt * 0.3)) {
          this.x += Math.cos(this.heading) * 4;
          this.y += Math.sin(this.heading) * 4;
        }
        for (const s of world.spiders) {
          if (U.dist(s.x, s.y, this.x, this.y) < s.u * 4 && s.speed > s.u * 6 && chance(dt * 3)) this.takeoff();
        }
        if (this.st > this.landDur || this.leaving) this.takeoff();
      } else if (this.state === 'web') {
        if (this.st > 45 && chance(dt * 0.05)) { this.state = 'fly'; this.st = 0; this.z = 10; }
      }
      this.x = clamp(this.x, -80, W + 80);
      this.y = clamp(this.y, -80, H + 80);
    }

    draw(ctx) {
      const s = this.T.size * 4;
      const z = this.z;
      const flying = this.state === 'fly';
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
      if (this.type === 'mariposa') this.drawMoth(ctx, s, flying);
      else if (this.type === 'mosquito') this.drawMosquito(ctx, s, flying);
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
  Insect.pickType = pickType;
  window.Insect = Insect;
})();
