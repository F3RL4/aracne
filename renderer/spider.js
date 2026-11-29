// Aranha papa-moscas (Salticidae) desenhada 100% por código.
// - Corpo (cefalotórax/abdômen) é pré-renderizado em canvas com pelagem e marcas.
// - Pernas: IK de dois ossos em pseudo-3D (joelho arqueado), sombras pela altura.
// - Comportamento: máquina de estados (andar aos trancos, espreitar, saltar, comer, tecer, fugir).
(function () {
  const { clamp, lerp, rand, chance, angDiff, approach, TAU, px, py, sx, sy } = U;

  // Geometria dos 4 pares de pernas (unidades de corpo "u"; ângulos a partir da frente).
  const PAIRS = [
    // restR um pouco menor que o alcance: joelhos bem arqueados, como nas papa-moscas reais
    { hipA: 0.55, hipR: 0.95, restA: 0.45, restR: 3.45, femur: 1.75, tibia: 2.0, w: 1.25, hair: 1.5 },
    { hipA: 1.15, hipR: 1.0, restA: 1.1, restR: 2.95, femur: 1.5, tibia: 1.7, w: 0.95, hair: 1.0 },
    { hipA: 1.85, hipR: 1.0, restA: 1.98, restR: 2.88, femur: 1.5, tibia: 1.7, w: 0.9, hair: 0.9 },
    { hipA: 2.45, hipR: 0.9, restA: 2.55, restR: 3.45, femur: 1.8, tibia: 2.0, w: 0.95, hair: 1.0 },
  ];

  // Proporções por tipo de corpo. "pernalta": aranha preta de pernas longas e finas.
  function pairsFor(pal) {
    if (pal.morph === 'longas') return PAIRS.map((d) => ({ ...d, restR: d.restR * 1.25, femur: d.femur * 1.35, tibia: d.tibia * 1.4, w: d.w * 0.72, hair: d.hair * 0.4 }));
    if (pal.morph === 'formiga') return PAIRS.map((d, i) => ({ ...d, restR: d.restR * 1.12, femur: d.femur * 1.15, tibia: d.tibia * 1.2, w: d.w * 0.68, hair: d.hair * 0.25, restA: i === 0 ? 0.3 : d.restA }));
    if (pal.morph !== 'pernalta') return PAIRS;
    const restA = [0.32, 0.95, 2.05, 2.75];
    return PAIRS.map((d, i) => ({
      ...d,
      restA: restA[i],
      restR: d.restR * 1.42,
      femur: d.femur * 1.6,
      tibia: d.tibia * 1.65,
      w: d.w * 0.72,
      hair: d.hair * 0.35,
    }));
  }

  // Variedades (inventadas para este projeto).
  const PALETTES = {
    noturna: {
      nome: 'Pernalta preta', morph: 'pernalta',
      body: '#0d0c0c', bodyHi: '#2c2928', hair: ['#1c1a19', '#33302d', '#121111'],
      mark: '#8d8781', mark2: '#5a5550',
      leg: '#0f0e0e', legHi: '#3a3633', band: '#2a2725', legHair: 'rgba(40,37,35,0.7)',
      palp: '#1a1817', chel: ['#0a0909', '#1c1a19', '#24211f', '#121110'],
      eyeRing: '#2a2725', pattern: 'noturna', abdLen: 1.15, scale: 0.72,
    },
    preta: {
      nome: 'Preta de pintas',
      body: '#121010', bodyHi: '#3a3530', hair: ['#2b2622', '#4a433c', '#1a1715'],
      mark: '#f1ede4', mark2: '#e8a05a',
      leg: '#141110', legHi: '#4d463e', band: '#d8d2c4', legHair: 'rgba(60,54,48,0.85)',
      palp: '#e9e4d8', chel: ['#0a2e2a', '#2fbf96', '#3a6fd8', '#6a3aa8'],
      eyeRing: '#c9874a', pattern: 'preta',
    },
    listrada: {
      nome: 'Listrada',
      body: '#3a2d22', bodyHi: '#7a6450', hair: ['#5b4836', '#8f7a60', '#2e231a'],
      mark: '#d9c7a4', mark2: '#21170f',
      leg: '#4a392a', legHi: '#9a8366', band: '#d3bf9b', legHair: 'rgba(40,30,22,0.8)',
      palp: '#cdb994', chel: ['#2a1d14', '#5a432f', '#6e543c', '#3a2a1c'],
      eyeRing: '#d6c196', pattern: 'listrada',
    },
    zebra: {
      nome: 'Zebra',
      body: '#151414', bodyHi: '#45413c', hair: ['#2a2826', '#56524c', '#1b1a19'],
      mark: '#f4f2ec', mark2: '#f4f2ec',
      leg: '#1c1a18', legHi: '#5a554e', band: '#eeeae0', legHair: 'rgba(70,66,60,0.8)',
      palp: '#f0ede5', chel: ['#151312', '#3a3632', '#4a4540', '#252220'],
      eyeRing: '#f0ede5', pattern: 'zebra',
    },
  };

  // ---- variedades novas (inspiradas em papa-moscas reais; nomes do app) ----
  Object.assign(PALETTES, {
    laranja: {
      nome: 'Real laranja', body: '#b8521c', bodyHi: '#f0a060', edge: '#3a1606', hair: ['#b4521e', '#d97a3c', '#8a3c16'],
      mark: '#fbf3e4', mark2: '#1a1210', leg: '#4a2412', legHi: '#b0683a', band: '#e8c9a8', legHair: 'rgba(90,45,20,0.8)',
      palp: '#f0dcc4', chel: ['#0a2e2a', '#2fbf96', '#3a6fd8', '#6a3aa8'], eyeRing: '#f3d9b0', pattern: 'preta',
    },
    pavao: {
      nome: 'Pavão', body: '#1a1512', bodyHi: '#4a3a30', hair: ['#2a2220', '#3a302a', '#151110'],
      mark: '#ff6a2a', mark2: '#2fb8e8', leg: '#2a2220', legHi: '#6a5a50', band: '#f2f0ea', legHair: 'rgba(60,50,45,0.8)',
      palp: '#f2efe8', chel: ['#151110', '#2a2220', '#3a302a', '#1a1512'], eyeRing: '#ff8a4a', pattern: 'pavao', scale: 0.85, dance: true,
    },
    formiga: {
      nome: 'Formiga', morph: 'formiga', body: '#4a1e12', bodyHi: '#b0583a', edge: '#1a0804', hair: ['#5a2616', '#7a3a22', '#3a160c'],
      mark: '#c8664a', mark2: '#1a0c08', leg: '#5a2a18', legHi: '#b06a48', band: '#7a3a22', legHair: 'rgba(90,40,25,0.5)',
      palp: '#6a3020', chel: ['#2a120a', '#5a2616', '#4a1e12', '#3a160c'], eyeRing: '#3a160c', pattern: 'formiga',
      cephSY: 0.66, abdSY: 0.58, abdLen: 1.1, furK: 0.25, scale: 0.9,
    },
    parede: {
      nome: 'Cinza de parede', body: '#4a4642', bodyHi: '#9a948c', edge: '#151413', hair: ['#6e6963', '#a29c94', '#3c3935'],
      mark: '#ecebe6', mark2: '#2b2825', leg: '#4e4a45', legHi: '#9a948b', band: '#d9d6cf', legHair: 'rgba(60,56,52,0.8)',
      palp: '#e6e3dc', chel: ['#2a2826', '#4a4642', '#56524c', '#33302d'], eyeRing: '#e9e6df', pattern: 'listrada',
    },
    limao: {
      nome: 'Verde-limão', morph: 'longas', body: '#9ccc7c', bodyHi: '#eafbd4', edge: '#4c7a36', hair: ['#bfe3a0', '#d8f0be', '#94c474'],
      mark: '#f39a3c', mark2: '#ffffff', leg: '#b8dc9a', legHi: '#f2fde6', band: '#d6efc0', legHair: 'rgba(150,190,120,0.45)',
      palp: '#dff3cc', chel: ['#8fc070', '#b8dc9a', '#cfe9b8', '#9ccf7c'], eyeRing: '#e8602a', pattern: 'limao', abdLen: 1.25, furK: 0.35,
    },
    dourada: {
      nome: 'Dourada peluda', body: '#6b5a3e', bodyHi: '#d6b676', edge: '#241b10', hair: ['#a88a55', '#e0c48a', '#5c4a30'],
      mark: '#f6ead0', mark2: '#3a2c1a', leg: '#5a4a33', legHi: '#c4a874', band: '#e8d6ac', legHair: 'rgba(120,96,60,0.9)',
      palp: '#f2e6c8', chel: ['#2a2015', '#5a4630', '#7a6040', '#3a2c1c'], eyeRing: '#ecd8a8', pattern: 'dourada', scale: 1.15, furK: 1.5,
    },
    metalica: {
      nome: 'Metálica', body: '#101418', bodyHi: '#3a4450', hair: ['#1a2028', '#2a323c', '#101418'],
      mark: '#36d1c4', mark2: '#f08a2a', leg: '#24262a', legHi: '#6a6e74', band: '#e8b84a', legHair: 'rgba(40,44,50,0.8)',
      palp: '#e8b84a', chel: ['#0a2e2a', '#2fbf96', '#3a6fd8', '#6a3aa8'], eyeRing: '#36d1c4', pattern: 'faixas', scale: 0.9,
    },
    dorso: {
      nome: 'Costas vermelhas', body: '#141110', bodyHi: '#3a3430', hair: ['#1c1816', '#2e2824', '#121010'],
      mark: '#e0381f', mark2: '#141110', leg: '#141110', legHi: '#4a423c', band: '#2e2824', legHair: 'rgba(50,44,40,0.85)',
      palp: '#2a2522', chel: ['#0a2e2a', '#2fbf96', '#3a6fd8', '#6a3aa8'], eyeRing: '#3a3430', pattern: 'dorso', scale: 1.05,
    },
  });

  const VIVID = new Set(['pavao', 'faixas', 'dorso', 'limao', 'formiga']);
  // marcas vivas (escamas coloridas): desenhadas por cima da pelagem
  function cephVivid(g, pal) {
    const p = pal.pattern;
    if (p === 'pavao') {
      g.fillStyle = pal.mark; g.globalAlpha = 0.55;
      g.beginPath(); g.ellipse(-0.35, 0, 0.6, 0.42, 0, 0, TAU); g.fill();
      g.fillStyle = '#f4f2ec'; g.globalAlpha = 0.85;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(-0.15, sd * 0.86, 0.95, 0.15, 0, 0, TAU); g.fill(); }
    } else if (p === 'faixas') {
      const lg = g.createLinearGradient(0, -1.1, 0, 1.1);
      lg.addColorStop(0, pal.mark2); lg.addColorStop(0.25, pal.mark); lg.addColorStop(0.5, '#3a6fd8');
      lg.addColorStop(0.75, pal.mark); lg.addColorStop(1, pal.mark2);
      g.fillStyle = lg; g.globalAlpha = 0.6; g.fillRect(-1.2, -1.2, 1.9, 2.4);
    } else if (p === 'limao') {
      g.fillStyle = pal.mark; g.globalAlpha = 0.75;
      g.beginPath(); g.ellipse(0.55, 0, 0.3, 0.42, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.globalAlpha = 0.3;
      g.beginPath(); g.ellipse(-0.3, -0.2, 0.6, 0.35, 0, 0, TAU); g.fill();
    } else if (p === 'formiga') {
      const rg = g.createRadialGradient(-0.1, -0.45, 0, -0.1, -0.45, 0.8);
      rg.addColorStop(0, 'rgba(255,220,200,0.45)'); rg.addColorStop(1, 'rgba(255,220,200,0)');
      g.fillStyle = rg; g.globalAlpha = 1; g.fillRect(-1.2, -1.2, 2.6, 2.4);
    } else if (p === 'dorso') {
      g.fillStyle = '#e8e2d8'; g.globalAlpha = 0.5;
      g.beginPath(); g.ellipse(0.75, 0, 0.12, 0.6, 0, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  function abdVivid(g, pal, rnd, inAbd) {
    const p = pal.pattern;
    if (p === 'pavao') {
      const rg = g.createRadialGradient(-1.2, 0, 0.1, -1.4, 0, 1.7);
      rg.addColorStop(0, '#ffb04a'); rg.addColorStop(0.6, pal.mark); rg.addColorStop(1, '#a8281a');
      g.fillStyle = rg; g.globalAlpha = 0.92; g.fillRect(-3.2, -1.4, 3.3, 2.8);
      g.globalAlpha = 1; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = i % 2 ? '#f4f2ec' : pal.mark2; g.lineWidth = 0.2;
        g.beginPath(); g.ellipse(-0.35, 0, 0.9 + i * 0.62, 0.55 + i * 0.32, 0, Math.PI * 0.62, Math.PI * 1.38); g.stroke();
      }
      g.fillStyle = '#c2201a';
      g.beginPath(); g.moveTo(-0.5, 0); g.lineTo(-1.5, -0.45); g.lineTo(-1.2, 0); g.lineTo(-1.5, 0.45); g.closePath(); g.fill();
      furStrokes(g, rnd, 260, inAbd, () => Math.PI, [pal.mark, '#ffb04a', pal.mark2], 0.1, 0.03, 0.35);
    } else if (p === 'faixas') {
      for (let i = 0; i < 6; i++) {
        const x = -0.35 - i * 0.46;
        const c = i % 2 ? pal.mark2 : pal.mark;
        const lg = g.createLinearGradient(0, -1.2, 0, 1.2);
        lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.35, c); lg.addColorStop(0.65, c); lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg; g.globalAlpha = 0.85; g.fillRect(x - 0.24, -1.3, 0.24, 2.6);
      }
      g.globalAlpha = 1;
    } else if (p === 'dorso') {
      const rg = g.createRadialGradient(-1.3, -0.3, 0.1, -1.5, 0, 1.4);
      rg.addColorStop(0, '#ff6a48'); rg.addColorStop(0.7, pal.mark); rg.addColorStop(1, '#8a1a0c');
      g.fillStyle = rg; g.globalAlpha = 0.95;
      g.beginPath(); g.ellipse(-1.5, 0, 1.3, 0.92, 0, 0, TAU); g.fill();
      g.strokeStyle = '#141110'; g.lineWidth = 0.16; g.globalAlpha = 0.9;
      g.beginPath(); g.moveTo(-0.5, 0); g.lineTo(-2.55, 0); g.stroke();
      furStrokes(g, rnd, 240, inAbd, () => Math.PI, [pal.mark, '#ff6a48'], 0.12, 0.03, 0.3);
    } else if (p === 'limao') {
      const rg = g.createRadialGradient(-1.2, -0.4, 0, -1.4, 0, 1.5);
      rg.addColorStop(0, 'rgba(255,255,255,0.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(-3.2, -1.4, 3.3, 2.8);
      g.fillStyle = '#f6fff0'; g.globalAlpha = 0.6;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(-1.5, sd * 0.55, 1.0, 0.07, 0, 0, TAU); g.fill(); }
    } else if (p === 'formiga') {
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.beginPath(); g.ellipse(-0.75, 0, 0.12, 1.2, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,200,170,0.25)'; g.lineWidth = 0.05;
      for (const x of [-1.6, -2.1, -2.55]) { g.beginPath(); g.ellipse(x, 0, 0.12, 1.0, 0, -1.3, 1.3); g.stroke(); }
      const rg = g.createRadialGradient(-1.6, -0.45, 0, -1.6, -0.45, 0.9);
      rg.addColorStop(0, 'rgba(255,220,200,0.5)'); rg.addColorStop(1, 'rgba(255,220,200,0)');
      g.fillStyle = rg; g.fillRect(-3.2, -1.4, 3.3, 2.8);
    }
    g.globalAlpha = 1;
  }

  // ---- temperamento de cada espécie (multiplicadores; 1 = neutro) ----
  // vel: velocidade · salto: alcance do bote · medo: o quanto se assusta (<1 = corajosa)
  // pausa: tempo parada · teia: vontade de tecer · curioso: de quão longe nota as coisas
  // borda: gosto pelas beiradas (0–1) · passeio: tamanho das andanças · pontaria · gira: chance de dar uma voltinha
  const TEMPER = {
    noturna: { vel: 0.85, pausa: 1.3, teia: 1.5, salto: 0.95 },               // calma
    preta: { curioso: 1.5, pausa: 0.9 },                                       // curiosa
    listrada: { medo: 1.6, curioso: 0.85, teia: 1.4, borda: 0.7 },             // tímida
    zebra: { vel: 1.25, pausa: 0.6, passeio: 0.8 },                            // agitada
    parede: { borda: 0.9, pausa: 1.1 },                                        // caseira
    laranja: { medo: 0.4, curioso: 1.2 },                                      // corajosa
    limao: { salto: 1.35, vel: 1.05 },                                         // saltitante
    dourada: { pausa: 1.8, vel: 0.85, pontaria: 1.25 },                        // preguiçosa e gulosa
    formiga: { passeio: 0.4, salto: 0.75, medo: 1.2, pausa: 0.8 },             // desconfiada (zigue-zague)
    dorso: { salto: 1.25, curioso: 1.3, medo: 0.5, vel: 1.1 },                 // brava
    metalica: { gira: 0.25, pausa: 1.1 },                                      // exibida
    pavao: { curioso: 1.3, medo: 0.8 },                                        // dançarina (a dança está no update)
  };
  for (const k of Object.keys(TEMPER)) if (PALETTES[k]) PALETTES[k].temper = TEMPER[k];

  const SIZE_MUL = { pequena: 0.75, media: 1.0, grande: 1.4, gigante: 2.0 };

  class Leg {
    constructor(pair, side, pairs = PAIRS) {
      this.pair = pair;
      this.side = side;
      this.d = pairs[pair];
      this.group = (pair + (side < 0 ? 0 : 1)) % 2;
      this.fx = 0; this.fy = 0; this.fz = 0;
      this.tx = 0; this.ty = 0;
      // balanço (pé no ar): progresso próprio, sempre termina mesmo se o corpo parar
      this.swinging = false;
      this.cycled = false;
      this.t = 0; this.dur = 0.1; this.liftH = 0;
      this.ox = 0; this.oy = 0; this.oz = 0;
      this.err = 0;
      this.stretch = 0;
      this.phase = Math.random() * TAU;
      this.hug = false; // pé mantido fora do chão por uma pose (abraçar presa, erguer antes do salto)
    }
    hipLocal() {
      const d = this.d;
      return [Math.cos(d.hipA) * d.hipR, this.side * Math.sin(d.hipA) * d.hipR];
    }
    restLocal() {
      const d = this.d;
      return [Math.cos(d.restA) * d.restR, this.side * Math.sin(d.restA) * d.restR];
    }
  }

  // ---------- Sprites do corpo ----------

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function cephPath(g) {
    g.beginPath();
    g.moveTo(1.1, -0.98);
    g.quadraticCurveTo(1.42, 0, 1.1, 0.98);
    g.bezierCurveTo(0.55, 1.14, -0.55, 1.04, -0.95, 0.62);
    g.quadraticCurveTo(-1.18, 0, -0.95, -0.62);
    g.bezierCurveTo(-0.55, -1.04, 0.55, -1.14, 1.1, -0.98);
    g.closePath();
  }

  function furStrokes(g, rnd, count, inside, dirFn, colors, len, width, alpha) {
    g.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const p = inside(rnd);
      if (!p) continue;
      const a = dirFn(p[0], p[1]) + (rnd() - 0.5) * 0.9;
      const l = len * (0.5 + rnd());
      g.strokeStyle = colors[(rnd() * colors.length) | 0];
      g.globalAlpha = alpha * (0.5 + rnd() * 0.5);
      g.lineWidth = width * (0.6 + rnd() * 0.8);
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function buildCephSprite(pal, u, dpr, seed) {
    const k = u * dpr;
    const W = 3.4, H = 2.8; // em unidades
    const c = makeCanvas(W * k, H * k);
    const g = c.getContext('2d');
    g.translate(c.width * 0.45, c.height / 2);
    g.scale(k, k);
    const rnd = U.rng(seed);
    if (pal.cephSY) g.scale(1, pal.cephSY);

    // Base com volume (luz de cima/esquerda).
    cephPath(g);
    const grd = g.createRadialGradient(-0.2, -0.45, 0.1, 0, 0, 1.4);
    grd.addColorStop(0, pal.bodyHi);
    grd.addColorStop(0.55, pal.body);
    grd.addColorStop(1, pal.edge || '#050404');
    g.fillStyle = grd;
    g.fill();

    g.save();
    cephPath(g);
    g.clip();

    // Marcas por variedade.
    g.fillStyle = pal.mark;
    if (pal.pattern === 'listrada') {
      g.globalAlpha = 0.75;
      g.beginPath();
      g.ellipse(-0.25, 0, 0.75, 0.16, 0, 0, TAU);
      g.fill();
      g.globalAlpha = 0.55;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(-0.1, s * 0.92, 0.95, 0.2, 0, 0, TAU);
        g.fill();
      }
    } else if (pal.pattern === 'zebra') {
      g.globalAlpha = 0.8;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(-0.45, s * 0.75, 0.42, 0.22, s * 0.5, 0, TAU);
        g.fill();
      }
    } else if (pal.pattern === 'noturna') {
      // sulcos radiais a partir da fóvea e faixa mediana discreta
      g.strokeStyle = pal.mark;
      g.globalAlpha = 0.22;
      g.lineWidth = 0.05;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        g.beginPath(); g.moveTo(-0.45, 0); g.lineTo(-0.45 + Math.cos(a) * 0.95, Math.sin(a) * 0.85); g.stroke();
      }
      g.globalAlpha = 0.3;
      g.lineWidth = 0.14;
      g.beginPath(); g.moveTo(0.85, 0); g.lineTo(-1.05, 0); g.stroke();
    } else if (!VIVID.has(pal.pattern)) {
      g.globalAlpha = 0.35;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(-0.3, s * 1.0, 0.8, 0.14, 0, 0, TAU);
        g.fill();
      }
    }
    g.globalAlpha = 1;

    // Área ocular mais escura.
    const og = g.createLinearGradient(1.3, 0, 0.05, 0);
    og.addColorStop(0, 'rgba(0,0,0,0.65)');
    og.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = og;
    g.fillRect(0, -1.2, 1.5, 2.4);

    // Pelagem densa (amostragem dentro de uma elipse aproximada do cefalotórax).
    const inCeph = (r) => {
      for (let i = 0; i < 6; i++) {
        const x = -1.1 + r() * 2.45, y = -1.1 + r() * 2.2;
        const ex = (x - 0.1) / 1.2, ey = y / 1.05;
        if (ex * ex + ey * ey < 1) return [x, y];
      }
      return null;
    };
    const furDir = (x, y) => Math.atan2(y, x - 1.6);
    furStrokes(g, rnd, 900 * (pal.furK || 1), inCeph, furDir, pal.hair, 0.16, 0.035, 0.75);
    cephVivid(g, pal);
    furStrokes(g, rnd, 160, inCeph, furDir, [pal.mark], 0.13, 0.025, pal.pattern === 'preta' ? 0.25 : 0.4);

    // Fóvea.
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 0.04;
    g.beginPath();
    g.moveTo(-0.38, 0);
    g.lineTo(-0.6, 0);
    g.stroke();
    g.restore();

    // Borda felpuda.
    for (let i = 0; i < 140; i++) {
      const a = rnd() * TAU;
      const ex = 0.1 + Math.cos(a) * 1.18, ey = Math.sin(a) * 1.02;
      const l = 0.08 + rnd() * 0.12;
      g.strokeStyle = pal.hair[(rnd() * pal.hair.length) | 0];
      g.globalAlpha = 0.7;
      g.lineWidth = 0.03;
      g.beginPath();
      g.moveTo(ex, ey);
      g.lineTo(ex + Math.cos(a + 0.4) * l, ey + Math.sin(a + 0.4) * l);
      g.stroke();
    }
    g.globalAlpha = 1;

    // Olhos menores (ALE, PME, PLE).
    const smallEye = (x, y, r) => {
      g.fillStyle = '#040404';
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      const eg = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      eg.addColorStop(0, 'rgba(160,150,120,0.55)');
      eg.addColorStop(0.5, 'rgba(40,36,30,0.2)');
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = eg;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    };
    if (pal.morph === 'pernalta') {
      // oito olhos pequenos agrupados na frente (sem os olhões de papa-moscas)
      for (const s of [-1, 1]) {
        smallEye(1.12, s * 0.12, 0.09);
        smallEye(1.06, s * 0.34, 0.08);
        smallEye(0.86, s * 0.16, 0.08);
        smallEye(0.84, s * 0.38, 0.09);
      }
      return { canvas: c, ox: (c.width * 0.45) / dpr, oy: c.height / 2 / dpr };
    }
    for (const s of [-1, 1]) {
      smallEye(1.02, s * 0.74, 0.17); // ALE
      smallEye(0.55, s * 0.86, 0.06); // PME
      smallEye(0.12, s * 0.84, 0.15); // PLE
    }

    // Olhos médios anteriores (os grandes): cúpula escura com anel de pelos.
    for (const s of [-1, 1]) {
      const x = 1.16, y = s * 0.36, r = 0.37;
      g.strokeStyle = pal.eyeRing;
      g.globalAlpha = 0.85;
      g.lineWidth = 0.08;
      g.beginPath(); g.arc(x, y, r + 0.03, 0, TAU); g.stroke();
      g.globalAlpha = 1;
      const eg = g.createRadialGradient(x + 0.05, y, 0.02, x, y, r);
      eg.addColorStop(0, '#2b3a2e');
      eg.addColorStop(0.45, '#0d120e');
      eg.addColorStop(1, '#000');
      g.fillStyle = eg;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(120,200,160,0.18)';
      g.lineWidth = 0.05;
      g.beginPath(); g.arc(x, y, r * 0.75, -1.2, 0.6); g.stroke();
    }

    return { canvas: c, ox: (c.width * 0.45) / dpr, oy: c.height / 2 / dpr };
  }

  function buildAbdSprite(pal, u, dpr, seed) {
    const k = u * dpr;
    const al = pal.abdLen || 1;
    const W = 3.6 * al, H = 2.8;
    const c = makeCanvas(W * k, H * k);
    const g = c.getContext('2d');
    // origem = pedicelo (frente do abdômen); o abdômen se estende para -x
    g.translate(c.width - 0.2 * k, c.height / 2);
    g.scale(k, k);
    // pernalta: abdômen mais comprido e estreito
    if (pal.morph === 'pernalta') g.scale(al, 0.82);
    else if (pal.abdSY || al !== 1) g.scale(al, pal.abdSY || 1);
    const rnd = U.rng(seed + 77);
    const cx = -1.55, rx = 1.5, ry = 1.18;

    const shape = () => {
      g.beginPath();
      g.moveTo(-0.05, 0);
      g.bezierCurveTo(-0.05, -1.25, -2.0, -1.35, -2.95, -0.35);
      g.quadraticCurveTo(-3.2, 0, -2.95, 0.35);
      g.bezierCurveTo(-2.0, 1.35, -0.05, 1.25, -0.05, 0);
      g.closePath();
    };

    shape();
    const grd = g.createRadialGradient(cx + 0.3, -0.45, 0.1, cx, 0, 1.7);
    grd.addColorStop(0, pal.bodyHi);
    grd.addColorStop(0.5, pal.body);
    grd.addColorStop(1, pal.edge || '#040303');
    g.fillStyle = grd;
    g.fill();

    g.save();
    shape();
    g.clip();

    if (pal.pattern === 'preta') {
      g.strokeStyle = pal.mark;
      g.globalAlpha = 0.85;
      g.lineWidth = 0.16;
      g.beginPath();
      g.ellipse(-0.55, 0, 0.55, 0.95, 0, Math.PI * 0.55, Math.PI * 1.45);
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = pal.mark;
      g.beginPath();
      g.moveTo(-1.15, 0);
      g.lineTo(-1.65, -0.3);
      g.lineTo(-1.65, 0.3);
      g.closePath();
      g.fill();
      for (const s of [-1, 1]) {
        g.fillStyle = pal.mark2;
        g.beginPath(); g.ellipse(-1.75, s * 0.62, 0.16, 0.1, s * 0.4, 0, TAU); g.fill();
        g.fillStyle = pal.mark;
        g.beginPath(); g.ellipse(-2.35, s * 0.4, 0.12, 0.08, s * 0.5, 0, TAU); g.fill();
      }
    } else if (pal.pattern === 'noturna') {
      // linha clara mediana (como no dorso de muitas aranhas errantes) e chevrons fracos
      g.strokeStyle = pal.mark;
      g.globalAlpha = 0.55;
      g.lineWidth = 0.07;
      g.beginPath(); g.moveTo(-0.25, 0); g.lineTo(-2.7, 0); g.stroke();
      g.globalAlpha = 0.18;
      g.lineWidth = 0.06;
      for (let i = 0; i < 4; i++) {
        const x = -1.2 - i * 0.42;
        g.beginPath(); g.moveTo(x - 0.25, -0.45); g.lineTo(x, 0); g.lineTo(x - 0.25, 0.45); g.stroke();
      }
      g.globalAlpha = 1;
    } else if (pal.pattern === 'listrada') {
      g.fillStyle = pal.mark;
      g.globalAlpha = 0.8;
      g.beginPath();
      g.ellipse(-1.5, 0, 1.25, 0.3, 0, 0, TAU);
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = pal.mark2;
      g.lineWidth = 0.08;
      for (let i = 0; i < 4; i++) {
        const x = -1.0 - i * 0.42;
        g.beginPath();
        g.moveTo(x - 0.15, -0.28);
        g.lineTo(x, 0);
        g.lineTo(x - 0.15, 0.28);
        g.stroke();
      }
      g.fillStyle = pal.mark;
      g.globalAlpha = 0.5;
      for (const s of [-1, 1]) {
        g.beginPath(); g.ellipse(-1.4, s * 0.98, 1.1, 0.14, 0, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    } else if (!VIVID.has(pal.pattern)) {
      g.strokeStyle = pal.mark;
      g.lineWidth = 0.22;
      g.globalAlpha = 0.9;
      for (let i = 0; i < 3; i++) {
        const x = -0.6 - i * 0.72;
        g.beginPath();
        g.moveTo(x - 0.35, -1.2);
        g.quadraticCurveTo(x + 0.15, 0, x - 0.35, 1.2);
        g.stroke();
      }
      g.globalAlpha = 1;
    }

    const inAbd = (r) => {
      for (let i = 0; i < 6; i++) {
        const x = -3.0 + r() * 2.95, y = -1.2 + r() * 2.4;
        const ex = (x - cx) / rx, ey = y / ry;
        if (ex * ex + ey * ey < 1) return [x, y];
      }
      return null;
    };
    const furDir = (x, y) => Math.atan2(y * 0.6, -1);
    furStrokes(g, rnd, 1100 * (pal.furK || 1), inAbd, furDir, pal.hair, 0.17, 0.035, 0.7);
    furStrokes(g, rnd, 180, inAbd, furDir, [pal.mark], 0.12, 0.025, 0.25);
    abdVivid(g, pal, rnd, inAbd);
    g.restore();

    // Borda felpuda e fiandeiras.
    for (let i = 0; i < 170; i++) {
      const a = rnd() * TAU;
      const ex = cx + Math.cos(a) * rx * 0.98, ey = Math.sin(a) * ry * 0.98;
      const l = 0.08 + rnd() * 0.13;
      g.strokeStyle = pal.hair[(rnd() * pal.hair.length) | 0];
      g.globalAlpha = 0.65;
      g.lineWidth = 0.03;
      g.beginPath();
      g.moveTo(ex, ey);
      g.lineTo(ex + Math.cos(a - 0.3) * l, ey + Math.sin(a - 0.3) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#0c0a09';
    for (const s of [-1, 1]) {
      g.beginPath(); g.ellipse(-3.02, s * 0.08, 0.1, 0.06, 0, 0, TAU); g.fill();
    }

    return { canvas: c, ox: (c.width - 0.2 * k) / dpr, oy: c.height / 2 / dpr };
  }

  // ---------- IK de dois ossos no plano vertical da perna ----------

  function solveLeg(hx, hy, hz, fx, fy, fz, L1, L2, out) {
    let dx = fx - hx, dy = fy - hy;
    let d = Math.hypot(dx, dy);
    if (d < 1e-3) { d = 1e-3; dx = 1e-3; }
    const ux = dx / d, uy = dy / d;
    const dz = fz - hz;
    const D = Math.hypot(d, dz);
    const Dc = clamp(D, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.01);
    const base = Math.atan2(dz, d);
    const a = Math.acos(clamp((L1 * L1 + Dc * Dc - L2 * L2) / (2 * L1 * Dc), -1, 1));
    const ang = base + a; // joelho para cima
    const kd = Math.cos(ang) * L1;
    out.kx = hx + ux * kd;
    out.ky = hy + uy * kd;
    out.kz = hz + Math.sin(ang) * L1;
    // tornozelo: entre joelho e pé, levemente erguido e para fora
    out.ax = lerp(out.kx, fx, 0.58) + ux * L2 * 0.05;
    out.ay = lerp(out.ky, fy, 0.58) + uy * L2 * 0.05;
    out.az = lerp(out.kz, fz, 0.58) + L2 * 0.1;
  }

  // ---------- Aranha ----------

  class Spider {
    constructor(x, y, opts = {}) {
      this.x = x; this.y = y;
      this.heading = rand(0, TAU);
      this.speed = 0;
      this.vx = 0; this.vy = 0;
      this.z = 0;
      this.abdAngle = this.heading;
      this.seed = (opts.seed || Math.random() * 1e9) | 0;
      this.paletteKey = PALETTES[opts.palette] ? opts.palette : 'noturna';
      this.sizeKey = SIZE_MUL[opts.size] ? opts.size : 'media';
      this.xp = Progresso.xpDe(opts); // (escala nova: sobe 3× mais devagar; XP antigo é convertido)
      this.eaten = opts.eaten || 0;
      // nível já "vestido": ela só cresce depois de trocar de pele (ecdise)
      this.molted = opts.molted != null ? opts.molted : Progresso.nivel(this.xp);
      // diário de bordo (Ninho): quando nasceu e o que já fez
      this.stats = Object.assign({
        born: Date.now(), leaps: 0, dodges: 0, startles: 0, tows: 0, webs: 0, together: 0,
        pounces: 0, cursorCaught: 0, pickups: 0, rebuilt: 0,
        bugs: {},       // por tipo: { n, first }
        levelBugs: {},  // o que comeu neste nível (decide a cor da pele na muda)
        molts: [],      // { level, date, type }
        days: {},       // 'AAAA-MM-DD' -> segundos juntos (o dia vira às 4h)
        hours: new Array(24).fill(0),
        pity: {},
      }, opts.stats || {});
      this._diaAcc = 0;
      this.hunger = opts.hunger != null ? opts.hunger : 0.5;
      this.fear = 0;
      this.vibHab = 0;
      this.t = 0;
      this.state = 'idle'; this.st = 0; this.sd = { dur: 1 };
      this.burstOn = true; this.burstT = 0;
      this.palp = 0; this.palpT = 0;
      this.chew = 0;
      this.twitch = 0;
      this.dragline = null;
      this.cursorCooldown = 0;
      this.legs = [];
      const pairs = pairsFor(PALETTES[this.paletteKey]);
      for (let p = 0; p < 4; p++) for (const s of [-1, 1]) this.legs.push(new Leg(p, s, pairs));
      // tetrápode alternado + onda metacrônica (as de trás saem um pouco antes)
      for (const L of this.legs) L.offset = (L.group ? 0.5 : 0) + (3 - L.pair) * 0.05;
      this.gaitPhase = 0;
      this.gaitFreq = 0;
      this.angVel = 0;
      // molas: altura do corpo, abdômen (ângulo e altura)
      this.zs = 0; this.zv = 0; this._pz = 0;
      this.abdW = 0; this.abdZ = 0; this.abdZv = 0;
      this.danceK = 0;
      // giro em sacadas
      this.sacLeft = null; this.sacHold = 0;
      this.burstMul = 1;
      this.skidX = 0; this.skidY = 0;
      this.stuckT = 0;
      this.dodgeCD = 0;
      this.playCD = opts.playCD || 60; // brincar com o ponteiro: espera inicial
      this.trail = [];
      this.exuviae = [];
      this.name = opts.name || 'Ferlinha';
      this._legPts = this.legs.map(() => ({}));
      this.sprites = null;
      this.spriteU = 0;
      this.airborne = false;
      this.u = 6;
      this.updateSize(true);
      this.z = this.zs = this.abdZ = this.zNormal();
      this.snapFeet();
    }

    // ----- tamanho / crescimento -----
    get level() { return Progresso.nivel(this.xp); }
    growth() { return 1 + Math.min(this.molted, 20) * 0.03; }
    // alcance do salto cresce com as trocas de pele
    leapRange() { return (15 + Math.min(this.molted, 20) * 0.35) * this.u * this.tv('salto'); }
    updateSize(force) {
      // pernalta tem pernas bem maiores: corpo menor para a envergadura não ficar gigante
      const morphK = PALETTES[this.paletteKey].scale || 1;
      const target = 6.2 * (SIZE_MUL[this.sizeKey] || 1) * this.growth() * morphK;
      this.u = force ? target : lerp(this.u, target, 0.02);
    }
    zNormal() { return 0.85 * this.u; }
    setPalette(k) {
      if (!PALETTES[k] || k === this.paletteKey) return;
      this.paletteKey = k;
      this.sprites = null;
      // outro tipo de corpo: troca as proporções das pernas e reapoia os pés
      const pairs = pairsFor(PALETTES[k]);
      for (const L of this.legs) L.d = pairs[L.pair];
      if (!this.airborne) this.snapFeet(1, 0.1);
    }
    // passada proporcional ao comprimento das pernas
    legScale() { return this.legs[0].d.femur / PAIRS[0].femur; }
    abdLen() { return PALETTES[this.paletteKey].abdLen || 1; }
    setSize(k) { if (SIZE_MUL[k]) this.sizeKey = k; }

    // ----- geometria -----
    local(lx, ly) {
      const c = Math.cos(this.heading), s = Math.sin(this.heading), u = this.u;
      return [this.x + (lx * c - ly * s) * u, this.y + (lx * s + ly * c) * u];
    }
    mouth() { return this.local(1.8, 0); }
    // onde as quelíceras aparecem na tela (o corpo é desenhado elevado pela projeção da altura)
    mouthScreen() {
      const [mx, my] = this.local(1.6, 0);
      const z = this.z - 0.15 * this.u;
      return [px(mx, z), py(my, z)];
    }
    pedicel() { return this.local(-0.95, 0); }
    spinnerets() {
      const [pxx, pyy] = this.pedicel();
      const a = this.abdAngle, u = this.u * this.abdLen();
      return [pxx - Math.cos(a) * 3.0 * u, pyy - Math.sin(a) * 3.0 * u];
    }
    abdCenter() {
      const [pxx, pyy] = this.pedicel();
      const a = this.abdAngle, u = this.u * this.abdLen();
      return [pxx - Math.cos(a) * 1.55 * u, pyy - Math.sin(a) * 1.55 * u];
    }
    hitTest(x, y) {
      const pad = Math.max(6, this.u * 0.6);
      const cx = px(this.x, this.z), cy = py(this.y, this.z);
      if (Math.hypot(x - cx, y - cy) < this.u * 1.25 + pad) return true;
      const [ax, ay] = this.abdCenter();
      return Math.hypot(x - px(ax, this.z), y - py(ay, this.z)) < this.u * 1.4 + pad;
    }

    snapFeet(spread = 1, jitter = 0.15) {
      for (const L of this.legs) {
        const [lx, ly] = L.restLocal();
        const [wx, wy] = this.local(lx * spread, ly * spread);
        L.fx = wx + rand(-jitter, jitter) * this.u;
        L.fy = wy + rand(-jitter, jitter) * this.u;
        L.fz = 0;
        L.swinging = false;
        L.cycled = false;
        L.hug = false;
      }
    }

    setState(s, data) {
      this.state = s;
      this.st = 0;
      this.sd = data || {};
      // nenhum destino fora da tela (evita "andar contra a parede")
      if (this.world && this.sd.tx != null) {
        [this.sd.tx, this.sd.ty] = this.keepIn(this.world, this.sd.tx, this.sd.ty, 3 * this.u);
      }
    }

    // ----- estímulos externos -----
    canReact() {
      return !['carried', 'fall', 'stunned', 'leap', 'eat', 'molt'].includes(this.state);
    }
    stimulus(kind, x, y, mag = 1, world) {
      // usuário voltou (teclado/clique) durante a brincadeira com o ponteiro: solta
      if (world && (this.state === 'tow' || this.state === 'fetch') && kind === 'vibration') return this.cursorTakenBack(world);
      if (!this.canReact()) return;
      if (kind === 'vibration') {
        this.vibHab = Math.min(1, this.vibHab + 0.04);
        if (chance(0.35 * (1 - this.vibHab)) && ['idle', 'walk', 'rest', 'stalk'].includes(this.state)) {
          this.palpT = 0.4;
          if (this.state !== 'stalk') this.setState('freeze', { dur: rand(0.15, 0.45) });
        }
        return;
      }
      if (kind === 'look') {
        if (['idle', 'walk', 'rest'].includes(this.state)) {
          this.setState('freeze', { dur: rand(0.6, 1.6), lx: x, ly: y });
          this.palpT = 0.6;
        }
        return;
      }
      const medo = this.tv('medo');
      if (kind === 'scare' && medo < 1 && chance(1 - medo)) { this.palpT = 0.5; return; }
      if (kind === 'scare' && x != null && mag < 1 && chance(Math.min(0.9, 0.5 * medo))) {
        this.stats.startles++;
        this.fear = Math.min(1, this.fear + 0.2 * mag * medo);
        this.setState('retreat', { lx: x, ly: y, dur: rand(0.7, 1.4) });
        this.palpT = 0.6;
        return;
      }
      if (kind === 'scare' || kind === 'panic') {
        this.stats.startles++;
        this.fear = Math.min(1, this.fear + 0.35 * mag * medo + (kind === 'panic' ? 0.5 : 0));
        this.flee(x, y, world, kind === 'panic' ? 1.4 : 1);
      }
    }
    flee(fromX, fromY, world, mult = 1) {
      const u = this.u;
      let tx, ty;
      const web = world && world.web;
      if (web && web.done) {
        const hub = web.hub;
        const awayOk = fromX == null || U.dist(hub.x, hub.y, fromX, fromY) > U.dist(this.x, this.y, fromX, fromY);
        if (awayOk) { tx = hub.x; ty = hub.y; }
      }
      if (tx == null) {
        let ax = fromX == null ? rand(-1, 1) : this.x - fromX;
        let ay = fromY == null ? rand(-1, 1) : this.y - fromY;
        const d = Math.hypot(ax, ay) || 1;
        ax /= d; ay /= d;
        const dist = rand(10, 18) * u * mult;
        tx = this.x + ax * dist;
        ty = this.y + ay * dist;
      }
      this.setState('flee', { tx, ty, dur: rand(1.2, 2.4) });
    }
    poke(cx, cy) {
      if (!this.canReact()) return;
      this.stats.startles++;
      this.twitch = 0.25;
      this.setState('freeze', { dur: rand(0.6, 1.2), lx: cx, ly: cy });
      this.palpT = 0.8;
    }
    annoy(cx, cy) {
      if (!['idle', 'rest', 'freeze', 'hold'].includes(this.state)) return;
      const a = Math.atan2(this.y - cy, this.x - cx) + rand(-0.6, 0.6);
      const d = rand(6, 12) * this.u;
      this.setState('walk', { tx: this.x + Math.cos(a) * d, ty: this.y + Math.sin(a) * d, speed: this.walkSpeed(), annoyed: true });
    }
    grab(cx, cy) {
      if (this.state === 'eat' && this.sd.prey) {
        this.sd.prey.taken = false;
        this.sd.prey.state = 'fly';
      }
      this.setState('carried', { ox: this.x - cx, oy: this.y - cy, cx, cy });
      this.stats.pickups++;
      this.airborne = true;
    }
    drag(cx, cy) {
      if (this.state === 'carried') { this.sd.cx = cx; this.sd.cy = cy; }
    }
    release() {
      if (this.state === 'carried') this.setState('fall', { vz: 0 });
    }

    // ----- velocidades (proporcionais ao tamanho) -----
    // papa-moscas: arrancadas rápidas e curtas entre pausas
    // unidade de velocidade: não encolhe junto com o corpo da pernalta
    su() { return this.u / (PALETTES[this.paletteKey].scale || 1); }
    // traço do temperamento da espécie (1 = neutro)
    tv(k, d = 1) { const t = PALETTES[this.paletteKey].temper; return t && t[k] != null ? t[k] : d; }
    walkSpeed() { return 28 * this.su() * this.tv('vel'); }
    runSpeed() { return 40 * this.su() * this.tv('vel'); }
    stalkSpeed() { return 5 * this.su(); }

    // ----- locomoção -----
    // Giro em sacadas: estalos rápidos de até ~60° separados por micro-pausas,
    // como as papa-moscas reais reorientam o corpo. Devolve o ângulo que falta.
    saccade(dt, want, opts = {}) {
      const diff = angDiff(this.heading, want);
      if (Math.abs(diff) < (opts.tol || 0.03)) { this.sacLeft = null; return Math.abs(diff); }
      if (this.sacHold > 0) return Math.abs(diff);
      if (this.sacLeft == null || Math.sign(this.sacLeft) !== Math.sign(diff)) {
        const chunk = opts.chunk || rand(0.7, 1.15);
        this.sacLeft = Math.sign(diff) * Math.min(Math.abs(diff), chunk);
      }
      const rate = opts.rate || 30;
      const step = Math.sign(this.sacLeft) * Math.min(Math.abs(this.sacLeft), rate * dt);
      this.heading += step;
      this.sacLeft -= step;
      if (Math.abs(this.sacLeft) < 1e-4) {
        this.sacLeft = null;
        this.sacHold = rand(opts.holdMin || 0.05, opts.holdMax || 0.13);
      }
      return Math.abs(diff - step);
    }
    steer(dt, tx, ty, maxSpeed, opts = {}) {
      const dx = tx - this.x, dy = ty - this.y;
      const d = Math.hypot(dx, dy);
      const want = Math.atan2(dy, dx);
      const diff = angDiff(this.heading, want);
      const bursting = opts.burst === false || this.burstOn;
      // alvo muito de lado: para e gira no próprio eixo em sacadas, depois anda
      const pivot = Math.abs(diff) > (opts.pivotAngle || 0.6);
      if (d > 0.3 * this.u) {
        if (pivot) this.saccade(dt, want, { rate: opts.pivotRate || 30 });
        else if (bursting) {
          // correção suave só enquanto anda (parada, não "desliza" girando)
          const rate = opts.turnRate || 7;
          this.heading += clamp(diff, -rate * dt, rate * dt);
          this.sacLeft = null;
        }
      }
      let sp = pivot ? 0 : maxSpeed * Math.max(0, Math.cos(diff));
      const arrive = opts.arrive || 2.5 * this.u;
      if (d < arrive) sp *= Math.sqrt(d / arrive);
      if (opts.burst !== false) sp = this.burstOn ? sp * this.burstMul : 0;
      // arrancada explosiva, freada seca
      const acc = sp > this.speed ? (opts.accel || 700 * this.u) : 900 * this.u;
      this.speed = approach(this.speed, sp, acc * dt);
      return d;
    }
    // parada, acompanha com sacadas o que se mexe por perto (cursor, insetos)
    watch(dt, world) {
      const sd = this.sd;
      const c = world.cursor;
      if (sd.turnTo == null) {
        let tx = null, ty = null;
        if (c.present && world.t - c.lastMove < 0.35 && U.dist(this.x, this.y, c.x, c.y) < this.notice() * 1.3) { tx = c.x; ty = c.y; }
        else {
          for (const ins of world.insects) {
            if (ins.alive && ins.state === 'fly' && U.dist(this.x, this.y, ins.x, ins.y) < this.notice()) { tx = ins.x; ty = ins.y; break; }
          }
        }
        if (tx != null) {
          const want = Math.atan2(ty - this.y, tx - this.x);
          if (Math.abs(angDiff(this.heading, want)) > 0.35) { sd.turnTo = want; this.palpT = 0.3; }
        } else if (chance(dt * 0.15)) {
          sd.turnTo = this.heading + rand(-0.9, 0.9);
        }
      }
      if (sd.turnTo != null) {
        if (this.saccade(dt, sd.turnTo) < 0.04) sd.turnTo = null;
      }
    }
    face(dt, tx, ty, rate = 6) {
      const want = Math.atan2(ty - this.y, tx - this.x);
      const diff = angDiff(this.heading, want);
      // desvio grande: sacada; pequeno: ajuste fino contínuo (mira)
      if (Math.abs(diff) > 0.35) return this.saccade(dt, want);
      this.heading += clamp(diff, -rate * dt, rate * dt);
      return Math.abs(diff);
    }
    stop(dt) {
      this.speed = approach(this.speed, 0, 900 * this.u * dt);
    }
    // anda aos trancos: alterna rajadas de movimento (de intensidade variável) e pausas
    updateBurst(dt, onRange, offRange) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burstOn = !this.burstOn;
        this.burstT = this.burstOn ? rand(onRange[0], onRange[1]) : rand(offRange[0], offRange[1]);
        if (this.burstOn) this.burstMul = rand(0.75, 1.25);
        // de vez em quando uma pausa mais longa, "pensando"
        else if (chance(0.12)) this.burstT += rand(0.3, 0.9);
      }
    }

    // ----- escolha de presa -----
    notice() { return 30 * this.u * this.tv('curioso'); }
    preyPos(prey, world) {
      if (prey === 'cursor') return [world.cursor.x, world.cursor.y];
      return [prey.x, prey.y];
    }
    preyValid(prey, world) {
      if (prey === 'cursor') return world.cursor.present && this.cursorCooldown <= 0;
      return prey.alive && !prey.taken;
    }
    cursorIsBugLike(world) {
      const c = world.cursor;
      if (!c.present || this.cursorCooldown > 0 || !world.huntCursor) return false;
      const sinceMove = world.t - c.lastMove;
      return sinceMove < 0.5 && c.speed > 15 && c.speed < 650;
    }
    choosePrey(world) {
      let best = null, bestScore = Infinity;
      const N = this.notice();
      for (const ins of world.insects) {
        if (!ins.alive || ins.taken) continue;
        const d = U.dist(this.x, this.y, ins.x, ins.y);
        let score = d;
        if (ins.state === 'web') score *= 0.4;
        else if (ins.state === 'fly' && ins.z > 30) continue;
        if (ins.state !== 'web' && d > N * (0.6 + this.hunger)) continue;
        if (this.hunger < 0.08 && ins.state !== 'web') continue;
        if (score < bestScore) { bestScore = score; best = ins; }
      }
      if (this.cursorIsBugLike(world)) {
        const d = U.dist(this.x, this.y, world.cursor.x, world.cursor.y);
        if (d < N && d * (1.2 - this.hunger * 0.4) < bestScore) best = 'cursor';
      }
      return best;
    }

    // ----- decisão quando está ociosa -----
    decide(world) {
      const prey = this.choosePrey(world);
      if (prey) return this.setState('stalk', { prey, lost: 0 });

      // subiu de nível: troca de pele antes de crescer
      if (this.level > this.molted && this.hunger < 0.85) return this.setState('molt', { dur: rand(7, 11) });
      // PC parado há um tempo: arteira, vai buscar o ponteiro
      if (this.canPlay(world) && chance(0.6)) return this.setState('fetch', {});

      const web = world.web;
      if (world.webEnabled) {
        if (!web && world.requestWeb && this.fear < 0.5 && chance(Math.min(0.9, 0.35 * this.tv('teia')))) {
          if (world.requestWeb(this)) return this.setState('build', {});
        } else if (web && web.needsWork && this.fear < 0.6 && chance(0.7)) {
          return this.setState('build', {});
        } else if (web && web.done && chance(0.12)) {
          return this.setState('home', {});
        }
      }

      // exibida: de vez em quando dá uma voltinha no lugar, brilhando
      const gira = this.tv('gira', 0);
      if (gira && chance(gira)) {
        const a = this.heading + Math.PI * (chance(0.5) ? 1 : -1) * rand(0.6, 1);
        return this.setState('walk', { tx: this.x + Math.cos(a) * 2 * this.u, ty: this.y + Math.sin(a) * 2 * this.u, speed: this.walkSpeed() * 0.6 });
      }
      if (chance(Math.min(0.9, 0.55 / this.tv('pausa')))) {
        const m = 3 * this.u;
        let tx, ty;
        if (chance(this.tv('borda', 0.5))) {
          // perto de uma borda (aranhas gostam de beiradas)
          const R = this.pickRect(world);
          const edge = (Math.random() * 4) | 0;
          tx = edge === 0 ? R.x + rand(m, m * 6) : edge === 1 ? R.x + R.w - rand(m, m * 6) : R.x + rand(m, R.w - m);
          ty = edge === 2 ? R.y + rand(m, m * 6) : edge === 3 ? R.y + R.h - rand(m, m * 6) : R.y + rand(m, R.h - m);
        } else {
          const a = rand(0, TAU), d = rand(8, 30) * this.u * this.tv('passeio');
          tx = this.x + Math.cos(a) * d;
          ty = this.y + Math.sin(a) * d;
        }
        return this.setState('walk', { tx, ty, speed: this.walkSpeed() });
      }
      this.setState('idle', { dur: rand(1.5, 5) * this.tv('pausa') });
    }

    trySpotPrey(world, p) {
      if (chance(p)) {
        const prey = this.choosePrey(world);
        if (prey) { this.setState('stalk', { prey, lost: 0 }); return true; }
      }
      return false;
    }

    // ----- atualização por quadro -----
    update(dt, world) {
      this.t += dt;
      this.st += dt;
      this.stats.together += dt;
      this._diaAcc += dt;
      if (this._diaAcc >= 1) {
        const agora = new Date(Date.now() - 4 * 3600 * 1000); // o "dia" vira às 4h da manhã
        const chave = agora.getFullYear() + '-' + String(agora.getMonth() + 1).padStart(2, '0') + '-' + String(agora.getDate()).padStart(2, '0');
        this.stats.days[chave] = (this.stats.days[chave] || 0) + this._diaAcc;
        const h = new Date().getHours();
        if (!Array.isArray(this.stats.hours) || this.stats.hours.length !== 24) this.stats.hours = new Array(24).fill(0);
        this.stats.hours[h] += this._diaAcc;
        this._diaAcc = 0;
      }
      this.hunger = clamp(this.hunger + dt / 7200, 0, 1);
      this.fear = approach(this.fear, 0, dt * 0.06);
      this.vibHab = approach(this.vibHab, 0, dt * 0.01);
      this.cursorCooldown = Math.max(0, this.cursorCooldown - dt);
      this.twitch = Math.max(0, this.twitch - dt);
      this.sacHold = Math.max(0, this.sacHold - dt);
      this.playCD = Math.max(0, this.playCD - dt);
      this.teneral = Math.max(0, (this.teneral || 0) - dt / 90);
      this.W = world.W; this.H = world.H; this.world = world;
      for (const e of this.exuviae) e.life -= dt;
      this.exuviae = this.exuviae.filter((e) => e.life > 0);
      this.checkThreat(dt, world);
      if (world.web && !['eat', 'leap', 'crouch', 'carried', 'fall', 'molt', 'stunned', 'tow'].includes(this.state) && !(this.state === 'stalk' && this.sd.prey && this.sd.prey.state === 'web')) {
        const presa = world.insects.find((i) => i.alive && !i.taken && i.state === 'web');
        if (presa) { this.setState('stalk', { prey: presa, lost: 0 }); this.palpT = 0.5; }
      }
      this.updateSize(false);
      this.airborne = false;
      const h0 = this.heading;
      let zT = this.zNormal();

      const s = this.state;
      const sd = this.sd;
      const u = this.u;

      if (s === 'idle') {
        this.stop(dt);
        this.watch(dt, world);
        if (this.st > (sd.dur || 2)) this.decide(world);
        else if (this.st > 0.4) this.trySpotPrey(world, dt * 2.5);
        if (chance(dt * 0.3)) this.palpT = 0.5;
      } else if (s === 'walk') {
        this.updateBurst(dt, [0.15, 0.5], [0.08, 0.45]);
        const d = this.steer(dt, sd.tx, sd.ty, sd.speed || this.walkSpeed());
        if (d < 0.8 * u || this.st > 12) this.setState('idle', { dur: rand(0.8, 3.5) });
        else if (!sd.annoyed) this.trySpotPrey(world, dt * 3);
      } else if (s === 'stalk') {
        this.updateStalk(dt, world);
        zT = this.state === 'stalk' ? this.zNormal() * 0.85 : zT;
      } else if (s === 'crouch') {
        const prey = sd.prey;
        this.stop(dt);
        // preparação: recolhe o corpo para trás e para baixo (pés fixos, pernas dobram),
        // e no finalzinho afunda mais um pouco antes de explodir
        const k = clamp(this.st / sd.dur, 0, 1);
        zT = this.zNormal() * (k < 0.75 ? 0.5 : 0.38);
        if (k < 0.8) {
          const back = (0.45 * u * dt) / (sd.dur * 0.8);
          this.x -= Math.cos(this.heading) * back;
          this.y -= Math.sin(this.heading) * back;
        }
        if (!this.preyValid(prey, world)) this.setState('idle', { dur: 0.5 });
        else {
          const [tx, ty] = this.preyPos(prey, world);
          this.face(dt, tx, ty, 10);
          this.palpT = 0.2;
          if (this.st > sd.dur) {
            let lx = tx, ly = ty;
            if (prey === 'cursor') { lx += world.cursor.vx * 0.08; ly += world.cursor.vy * 0.08; }
            this.startLeap(lx, ly, prey, world);
          }
        }
      } else if (s === 'leap') {
        this.airborne = true;
        // balística: velocidade horizontal constante, altura em parábola
        const t = Math.min(1, this.st / sd.dur);
        sd.t = t;
        this.trail.unshift([this.x, this.y, this.z]);
        if (this.trail.length > 3) this.trail.pop();
        this.x = lerp(sd.x0, sd.x1, t);
        this.y = lerp(sd.y0, sd.y1, t);
        this.speed = 0;
        this.z = lerp(sd.z0, this.zNormal(), t) + 4 * sd.peak * t * (1 - t);
        if (t >= 1) this.land(world);
      } else if (s === 'hold') {
        const c = world.cursor;
        zT = this.zNormal() * 0.75;
        this.chew = 1;
        const [mx, my] = this.mouth();
        const d = U.dist(mx, my, c.x, c.y);
        if (!c.present || c.speed > 1100 || d > 6 * u) {
          // a "presa" escapou
          this.cursorCooldown = rand(1, 3);
          this.setState('freeze', { dur: rand(0.3, 0.8), lx: c.x, ly: c.y });
        } else if (this.st > sd.dur) {
          this.cursorCooldown = rand(12, 25);
          this.annoy(c.x, c.y);
        } else {
          // acompanha o cursor arrastado devagar
          const tx = c.x - Math.cos(this.heading) * 1.8 * u;
          const ty = c.y - Math.sin(this.heading) * 1.8 * u;
          this.face(dt, c.x, c.y, 4);
          const dd = U.dist(this.x, this.y, tx, ty);
          if (dd > 0.3 * u) this.steer(dt, tx, ty, Math.min(dd * 6, this.runSpeed()), { burst: false, arrive: u });
          else this.stop(dt);
        }
      } else if (s === 'eat') {
        this.stop(dt);
        this.chew = 1;
        zT = this.zNormal() * 0.8;
        const prey = sd.prey;
        if (prey) {
          const [mx, my] = this.local(2.15, 0);
          prey.x = mx; prey.y = my; prey.z = this.z * 0.6;
          prey.heading = this.heading + Math.PI;
        }
        if (this.st > sd.dur) {
          if (prey) {
            prey.alive = false;
            this.xp += prey.xp || 2;
            this.eaten += 1;
            const tipo = prey.type || 'mosca';
            const b = this.stats.bugs[tipo] || (this.stats.bugs[tipo] = { n: 0, first: Date.now() });
            b.n++;
            prey.primeira = b.n === 1;
            // banquete: presas seguidas, cada uma até 2 min depois da anterior
            const agora = Date.now();
            this.stats.feastRun = agora - (this.stats.lastEatAt || 0) < 120000 ? (this.stats.feastRun || 1) + 1 : 1;
            this.stats.lastEatAt = agora;
            this.stats.bestFeast = Math.max(this.stats.bestFeast || 0, this.stats.feastRun);
            if (prey.fromWeb) this.stats.webCatches = (this.stats.webCatches || 0) + 1;
            this.stats.levelBugs[tipo] = (this.stats.levelBugs[tipo] || 0) + 1;
            this.hunger = clamp(this.hunger - (prey.food || 0.25), 0, 1);
            if (world.onEat) world.onEat(this, prey);
          }
          this.setState('idle', { dur: rand(2, 5) });
        }
      } else if (s === 'build') {
        this.updateBuild(dt, world);
      } else if (s === 'home') {
        const web = world.web;
        if (!web) this.setState('idle', { dur: 1 });
        else {
          this.updateBurst(dt, [0.4, 1.4], [0.05, 0.3]);
          const d = this.steer(dt, web.hub.x, web.hub.y, this.walkSpeed());
          if (d < 0.8 * u) this.setState('rest', { dur: rand(15, 50) });
          else this.trySpotPrey(world, dt * 2);
        }
      } else if (s === 'rest') {
        this.stop(dt);
        const web = world.web;
        this.watch(dt, world);
        // estragaram a teia: depois do susto, vai consertar
        if (web && web.repairing && this.st > 1.5 && this.fear < 0.5) this.setState('build', {});
        else if (this.st > (sd.dur || 20)) this.decide(world);
        else this.trySpotPrey(world, dt * 1.5);
      } else if (s === 'flee') {
        this.burstOn = true;
        const d = this.steer(dt, sd.tx, sd.ty, this.runSpeed(), { burst: false, turnRate: 14, accel: 200 * u });
        zT = this.zNormal() * 1.1;
        if (d < u || this.st > sd.dur) this.setState('freeze', { dur: rand(0.8, 2.5) });
      } else if (s === 'freeze') {
        this.stop(dt);
        if (sd.lx != null) this.face(dt, sd.lx, sd.ly, 5);
        if (this.st > sd.dur) this.setState('idle', { dur: rand(0.5, 2) });
      } else if (s === 'retreat') {
        // de ré, aos trancos, sem tirar os olhos do que a assustou
        const diff = this.face(dt, sd.lx, sd.ly, 8);
        this.updateBurst(dt, [0.15, 0.35], [0.1, 0.3]);
        const sp2 = this.burstOn && diff < 0.6 ? -0.45 * this.walkSpeed() : 0;
        this.speed = approach(this.speed, sp2, 500 * u * dt);
        if (this.st > sd.dur) this.setState('freeze', { dur: rand(0.5, 1.2), lx: sd.lx, ly: sd.ly });
      } else if (s === 'molt') {
        // ecdise: imóvel e abaixada; no meio do processo sai da pele velha e cresce
        this.stop(dt);
        zT = this.zNormal() * 0.6;
        if (this.st > 0.6 * sd.dur && !sd.shed) { sd.shed = true; this.shedSkin(); }
        if (this.st > sd.dur) this.setState('freeze', { dur: rand(1, 2) });
      } else if (s === 'fetch') {
        // brincadeira: vai até o ponteiro parado (PC ocioso) para pegá-lo
        const c = world.cursor;
        if (!this.canPlay(world, true)) this.setState('idle', { dur: rand(0.5, 1.5) });
        else {
          const [mx, my] = this.mouthScreen();
          const dm = U.dist(mx, my, c.x, c.y);
          if (dm < 0.9 * u) {
            this.stop(dt);
            if (sd.grabT == null) sd.grabT = this.st;
            this.face(dt, c.x, c.y, 8);
            this.palpT = 0.3;
            if (this.st - sd.grabT > 0.35) this.startTow(world);
          } else {
            sd.grabT = null;
            this.updateBurst(dt, [0.15, 0.5], [0.08, 0.4]);
            // posição do corpo no chão para que as quelíceras (desenhadas elevadas) toquem a ponta da seta
            const ox = U.PROJ_X * this.z, oy = U.PROJ_Y * this.z;
            const bx = c.x - ox - Math.cos(this.heading) * 1.6 * u, by = c.y - oy - Math.sin(this.heading) * 1.6 * u;
            if (U.dist(this.x, this.y, c.x, c.y) < 2.5 * u) this.face(dt, c.x, c.y, 8);
            this.steer(dt, bx, by, this.walkSpeed() * 0.8, { arrive: 1.2 * u });
          }
        }
      } else if (s === 'tow') {
        this.updateTow(dt, world);
      } else if (s === 'carried') {
        this.airborne = true;
        sd.ox *= Math.pow(0.02, dt);
        sd.oy *= Math.pow(0.02, dt);
        const tx = sd.cx + sd.ox, ty = sd.cy + sd.oy + 0.8 * u;
        const k = 1 - Math.pow(0.0005, dt);
        const nx = lerp(this.x, tx, k), ny = lerp(this.y, ty, k);
        this.vx = (nx - this.x) / Math.max(dt, 1e-3);
        this.vy = (ny - this.y) / Math.max(dt, 1e-3);
        this.x = nx; this.y = ny;
        this.heading += Math.sin(this.t * 3) * dt * 0.8 + clamp(this.vx * 0.0006, -0.05, 0.05);
        this.speed = 0;
        this.z = lerp(this.z, 6 * u, 1 - Math.pow(0.01, dt));
        this.palpT = 0.3;
      } else if (s === 'fall') {
        this.airborne = true;
        sd.vz -= 2600 * dt;
        this.z += sd.vz * dt * (u / 6.2);
        if (this.z <= this.zNormal() * 0.5) {
          this.z = this.zs = this.zNormal() * 0.5;
          this.zv = -4 * u;
          this.snapFeet(1.1, 0.25);
          this.fear = Math.min(1, this.fear + 0.3);
          this.setState('stunned', { dur: rand(0.5, 1.0) });
        }
      } else if (s === 'stunned') {
        this.stop(dt);
        if (this.st > sd.dur) {
          if (chance(0.5)) this.flee(null, null, world, 0.6);
          else this.setState('idle', { dur: rand(1, 2) });
        }
      }

      // integra o movimento
      const st = this.state;
      const grounded = st !== 'leap' && st !== 'carried' && st !== 'fall';
      // empurrão por passo: o corpo acelera no meio do apoio de cada grupo de pernas
      // e quase para na troca (2 pulsos por ciclo), em vez de deslizar a velocidade constante
      const walking = this.gaitFreq > 0 && Math.abs(this.speed) > 0.5 * u;
      // (correndo, o empurrão se dilui: corrida é mais lisa que caminhada)
      const surgeAmp = 0.45 * (1 - clamp(Math.abs(this.speed) / (45 * this.su()), 0, 0.85));
      const surge = walking ? 1 + surgeAmp * Math.cos(4 * Math.PI * (this.gaitPhase - 0.1)) : 1;
      if (st === 'build') {
        this.vx = Math.cos(this.heading) * this.speed;
        this.vy = Math.sin(this.heading) * this.speed;
      } else if (grounded) {
        this.vx = Math.cos(this.heading) * this.speed;
        this.vy = Math.sin(this.heading) * this.speed;
        this.x += (this.vx * surge + this.skidX) * dt;
        this.y += (this.vy * surge + this.skidY) * dt;
      }
      // deslize residual do pouso (pés já fixos: as pernas absorvem)
      const sk = Math.exp(-dt * 16);
      this.skidX *= sk; this.skidY *= sk;
      if (st !== 'carried') {
        const m = 1.5 * u;
        const bx = this.x, by = this.y;
        [this.x, this.y] = this.keepIn(world, this.x, this.y, m);
        // empacou na borda (tenta andar e a borda segura): vira e vai para dentro da tela
        const pushed = Math.hypot(bx - this.x, by - this.y);
        if (Math.abs(this.speed) > 2 * u && pushed > 0.3 * Math.abs(this.speed) * dt) this.stuckT += dt;
        else this.stuckT = Math.max(0, this.stuckT - dt);
        if (this.stuckT > 0.25 && ['walk', 'flee', 'stalk', 'home', 'fetch', 'tow'].includes(this.state)) {
          this.stuckT = 0;
          if (this.state === 'tow') this.endTow(world, 0.3);
          const R = this.rectHere(world);
          const cx = R.x + R.w / 2 + rand(-0.25, 0.25) * R.w, cy = R.y + R.h / 2 + rand(-0.25, 0.25) * R.h;
          const a = Math.atan2(cy - this.y, cx - this.x);
          const d = rand(6, 14) * u;
          this.setState('walk', { tx: this.x + Math.cos(a) * d, ty: this.y + Math.sin(a) * d, speed: this.walkSpeed() });
        }
      }

      // altura do corpo: mola (amortece pousos e agachadas com leve repique)
      if (grounded) {
        if (this.twitch > 0) zT += Math.sin(this.twitch * 60) * 0.15 * u;
        // subpassos: com um passo só por quadro o amortecimento discreto engole o repique
        const K = 900, D = 30, h = dt / 4;
        for (let i = 0; i < 4; i++) {
          this.zv += ((zT - this.zs) * K - this.zv * D) * h;
          this.zs = Math.max(0.22 * u, this.zs + this.zv * h);
        }
        // o corpo "pisa": afunda logo que cada grupo apoia e sobe no meio do apoio
        const gaitK = clamp((Math.abs(this.speed) + Math.abs(this.angVel) * 2.5 * u) / (8 * u), 0, 1);
        const bob = this.gaitFreq > 0 ? -(0.5 + 0.5 * Math.cos(4 * Math.PI * (this.gaitPhase - 0.32))) * 0.12 * u * gaitK : 0;
        // respiração quando parada
        const breath = Math.sin(this.t * 3.4) * 0.018 * u * (1 - gaitK);
        this.z = this.zs + bob + breath;
      } else {
        this.zs = this.z;
        this.zv = 0;
      }

      // velocidade angular (alimenta a marcha quando gira no lugar)
      const av = angDiff(h0, this.heading) / Math.max(dt, 1e-3);
      this.angVel = lerp(this.angVel, av, Math.min(1, dt * 20));

      // aranha-pavão: com o cursor parado por perto ela "dança" (ergue o leque e o 3º par de pernas)
      let querDanca = 0;
      if (PALETTES[this.paletteKey].dance && this.state === 'idle' && grounded) {
        const cc = world.cursor;
        if (cc.present && world.t - cc.lastMove > 0.8 && U.dist(this.x, this.y, cc.x, cc.y) < this.notice() * 0.9) querDanca = 1;
      }
      this.danceK = lerp(this.danceK || 0, querDanca, Math.min(1, dt * (querDanca ? 2.5 : 5)));

      // abdômen: mola angular presa ao pedicelo (atrasa nas sacadas, passa um pouco e volta)
      // + leve rebolado no ritmo dos passos
      const wag = (walking ? Math.sin(TAU * this.gaitPhase) * 0.06 : 0) + this.danceK * Math.sin(this.t * 7) * 0.28;
      const aTarget = this.heading + wag;
      const h4 = dt / 4;
      for (let i = 0; i < 4; i++) {
        this.abdW += (angDiff(this.abdAngle, aTarget) * 380 - this.abdW * 15) * h4;
        this.abdAngle += this.abdW * h4;
        this.abdZv += ((this.z + this.danceK * 1.3 * this.u - this.abdZ) * 480 - this.abdZv * 12) * h4;
        this.abdZ += this.abdZv * h4;
      }
      const lag = angDiff(this.heading, this.abdAngle);
      if (Math.abs(lag) > 0.3) { this.abdAngle = this.heading + Math.sign(lag) * 0.3; this.abdW *= 0.5; }
      // (a altura do abdômen, no laço acima, segue a do corpo com inércia)
      if (!grounded) { this.abdZ = lerp(this.abdZ, this.z, Math.min(1, dt * 25)); }

      // pedipalpos: intensidade (sobe rápido, desce devagar); o tamborilar é desenhado em drawHead
      this.palpT = Math.max(0, this.palpT - dt);
      this.palp = this.palpT > 0 ? approach(this.palp, 1, dt * 14) : approach(this.palp, 0, dt * 2.5);
      this.chew = approach(this.chew, 0, dt * 2);

      if (this.dragline && st !== 'leap') {
        this.dragline.life -= dt * 0.6;
        if (this.dragline.life <= 0) this.dragline = null;
      }

      this.updateLegs(dt);
    }

    updateStalk(dt, world) {
      const sd = this.sd;
      const prey = sd.prey;
      const u = this.u;
      if (!this.preyValid(prey, world)) return this.setState('idle', { dur: rand(0.5, 1.5) });
      const [tx, ty] = this.preyPos(prey, world);
      const d = U.dist(this.x, this.y, tx, ty);
      const isCursor = prey === 'cursor';
      // perde o interesse se o cursor ficar parado muito tempo ou longe demais
      if (isCursor) {
        if (world.t - world.cursor.lastMove > 3.5 || d > this.notice() * 1.6) sd.lost += dt * 3;
        else sd.lost = Math.max(0, sd.lost - dt);
      } else if (d > this.notice() * 2) sd.lost += dt;
      if (sd.lost > 1) {
        if (isCursor) this.cursorCooldown = rand(3, 8);
        return this.setState('idle', { dur: rand(0.6, 2) });
      }
      const webPrey = !isCursor && prey.state === 'web';
      if (webPrey && d < 2.2 * u) return this.catchInsect(prey);

      const range = 13 * u * this.tv('salto');
      const diff = this.face(dt, tx, ty, 7);
      const catchable = isCursor ? world.cursor.speed < 420 : (prey.state !== 'fly' || prey.z < 22);
      if (!webPrey && d < range && d > 2.2 * u && catchable && diff < 0.2) {
        this.setState('crouch', { prey, dur: rand(0.14, 0.3) });
      } else if (d > 2.5 * u) {
        this.updateBurst(dt, [0.12, 0.45], [0.15, 0.7]);
        const sp = webPrey ? this.runSpeed() : d > range * 1.6 ? this.walkSpeed() : this.stalkSpeed();
        this.steer(dt, tx, ty, sp, { burst: !webPrey, arrive: 1.5 * u });
      } else {
        this.stop(dt);
      }
      if (chance(dt * 1.5)) this.palpT = 0.35;
    }

    // o ponteiro rasgou a teia: se ela estava na teia (ou perto), leva um susto
    webTorn(world, hits) {
      const web = world.web;
      if (!web || !this.canReact()) return;
      const near = U.dist(this.x, this.y, web.hub.x, web.hub.y) < 12 * this.u;
      if (['rest', 'build', 'home'].includes(this.state) || near) {
        this.fear = Math.min(1, this.fear + 0.15 + 0.05 * hits);
        this.setState('freeze', { dur: rand(0.4, 1.0), lx: world.cursor.x, ly: world.cursor.y });
        this.palpT = 0.8;
      } else {
        this.stimulus('vibration', null, null, 1, world);
      }
    }

    // ----- brincar com o ponteiro -----
    canPlay(world, ongoing) {
      const c = world.cursor;
      if (!world.playCursor || !world.setCursor || !c.present) return false;
      if (world.idleSec < world.playIdle) return false;
      // tela mudando (vídeo, jogo): não atrapalha
      if (world.t - (world.screenBusyT || -999) < 20) return false;
      return ongoing || this.playCD <= 0;
    }
    startTow(world) {
      // arrasta o ponteiro de ré até um ponto (de preferência a teia dela)
      let tx, ty;
      const web = world.web;
      if (web && web.done && chance(0.6)) { tx = web.hub.x; ty = web.hub.y; }
      else {
        const a = rand(0, TAU), d = rand(15, 40) * this.u;
        tx = this.x + Math.cos(a) * d; ty = this.y + Math.sin(a) * d;
      }
      world.cursorCarry = true;
      this.stats.tows++;
      this.setState('tow', { tx, ty, dur: rand(8, 16) });
    }
    updateTow(dt, world) {
      const sd = this.sd, u = this.u;
      const d = U.dist(this.x, this.y, sd.tx, sd.ty);
      // de costas para o destino, puxando o ponteiro preso nas quelíceras
      const want = Math.atan2(this.y - sd.ty, this.x - sd.tx);
      const diff = angDiff(this.heading, want);
      this.heading += clamp(diff, -2.5 * dt, 2.5 * dt);
      this.updateBurst(dt, [0.25, 0.8], [0.15, 0.6]);
      const sp = this.burstOn && Math.abs(diff) < 1.2 ? -7 * this.su() * this.burstMul : 0;
      this.speed = approach(this.speed, sp, 150 * u * dt);
      this.chew = 1;
      if (chance(dt * 2)) this.palpT = 0.3;
      if (d < u || this.st > sd.dur) this.endTow(world, 1);
    }
    endTow(world, mood) {
      world.cursorCarry = false;
      this.playCD = rand(240, 480);
      if (this.state === 'tow') this.setState('idle', { dur: rand(1, 3) * mood + 0.3 });
    }
    // o usuário mexeu o mouse durante a brincadeira: solta na hora
    cursorTakenBack(world) {
      world.cursorCarry = false;
      this.playCD = rand(300, 600);
      if (this.state === 'tow' || this.state === 'fetch') {
        this.setState('freeze', { dur: rand(0.4, 0.9) });
        this.palpT = 0.6;
      }
    }

    // ----- tentar pegá-la: o cursor vindo rápido na direção dela -----
    // ----- áreas válidas (um ou vários monitores) -----
    // mantém um ponto dentro das áreas de trabalho; com vários monitores, nunca num vão entre eles
    keepIn(world, x, y, m) {
      if (world.clampPoint) return world.clampPoint(x, y, m);
      return [clamp(x, m, world.W - m), clamp(y, m, world.H - m)];
    }
    rectHere(world) {
      const rs = world.rects || [{ x: 0, y: 0, w: world.W, h: world.H }];
      return rs.find((r) => this.x >= r.x && this.x <= r.x + r.w && this.y >= r.y && this.y <= r.y + r.h) || rs[0];
    }
    // monitor para passear: quase sempre o atual; às vezes vai explorar outro
    pickRect(world) {
      const rs = world.rects || [{ x: 0, y: 0, w: world.W, h: world.H }];
      const here = this.rectHere(world);
      return rs.length > 1 && chance(0.25) ? U.pick(rs.filter((r) => r !== here)) : here;
    }

    // ----- difícil de pegar -----
    // ponteiro vindo na direção dela: desvia quase sempre (rápido de longe; perto, até devagar)
    checkThreat(dt, world) {
      this.dodgeCD = Math.max(0, this.dodgeCD - dt);
      const c = world.cursor;
      if (this.dodgeCD > 0 || !c.present || world.pressing || world.cursorCarry) return;
      if (!['idle', 'walk', 'rest', 'freeze', 'build', 'home', 'fetch', 'stalk'].includes(this.state)) return;
      if (this.state === 'stalk' && this.sd.prey === 'cursor') return; // caçando o cursor: quem ataca é ela
      if (world.t - c.lastMove > 0.15) return;
      const dx = this.x - c.x, dy = this.y - c.y;
      const d = Math.hypot(dx, dy);
      const reach = (13 + 4 * (this.legScale() - 1)) * this.u;
      if (d > reach || d < 1e-3) return;
      const sp = Math.hypot(c.vx, c.vy);
      const close = d < 6 * this.u * this.legScale();
      // de longe só foge de movimento brusco (movimento lento parece presa); de perto, de quase tudo
      if (sp < (close ? 70 : 350)) return;
      if ((c.vx * dx + c.vy * dy) / (sp * d) < (close ? 0.3 : 0.6)) return;
      this.dodgeCD = 0.6;
      if (!chance(this.state === 'rest' ? 0.6 : 0.8)) return;
      this.dodge(c, world);
    }
    // depois de um susto com o mouse, ela não volta a caçar o cursor tão cedo
    shaken(world) {
      this.cursorCooldown = Math.max(this.cursorCooldown, rand(10, 20));
      if (this.state === 'stalk' && this.sd.prey === 'cursor') this.setState('idle', { dur: 0.2 });
    }
    // clicaram em cima dela: quase sempre escapa no último instante (comendo ou atordoada, não)
    tryEscapeGrab(world) {
      if (['eat', 'molt', 'stunned', 'carried', 'fall', 'leap'].includes(this.state)) return false;
      if (!chance(this.state === 'rest' ? 0.5 : 0.7)) return false;
      const c = world.cursor;
      const a = Math.atan2(this.y - c.y, this.x - c.x) + rand(-0.6, 0.6);
      this.heading = a;
      this.stats.dodges++;
      this.fear = Math.min(1, this.fear + 0.3);
      this.palpT = 0.5;
      this.shaken(world);
      const d = rand(10, 16) * this.u * Math.sqrt(this.legScale());
      this.fleeAfterLeap = true;
      this.startLeap(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, null, world);
      this.dodgeCD = 0.8;
      return true;
    }
    dodge(c, world) {
      const u = this.u;
      // esquiva para o lado do caminho do cursor (o lado em que ela já está)
      const va = Math.atan2(c.vy, c.vx);
      const side = Math.sign(c.vx * (this.y - c.y) - c.vy * (this.x - c.x)) || 1;
      const a = va + side * rand(1.2, 1.9);
      this.fear = Math.min(1, this.fear + 0.2);
      this.palpT = 0.5;
      this.stats.dodges++;
      this.shaken(world);
      const k = Math.sqrt(this.legScale());
      if (chance(0.55)) {
        this.heading = a;
        const d = rand(9, 15) * u * k;
        this.fleeAfterLeap = true;
        this.startLeap(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, null, world);
      } else {
        const d = rand(16, 26) * u * k;
        this.setState('flee', { tx: this.x + Math.cos(a) * d, ty: this.y + Math.sin(a) * d, dur: rand(1.0, 1.8) });
      }
    }

    // ----- ecdise -----
    shedSkin() {
      const u = this.u, c = Math.cos(this.heading), s = Math.sin(this.heading);
      const legs = this.legs.map((L) => {
        const [hx, hy] = L.hipLocal(), [rx, ry] = L.restLocal();
        const P = (lx, ly) => [this.x + (lx * c - ly * s) * u, this.y + (lx * s + ly * c) * u];
        const kx = (hx + rx) / 2 * 1.08, ky = (hy + ry) / 2 * 1.08;
        return [P(hx, hy), P(kx, ky), P(rx * 1.04, ry * 1.04)];
      });
      const ex = { x: this.x, y: this.y, h: this.heading, abd: this.abdAngle, u, sprites: this.sprites, dpr: this.spriteDpr || 1, legs, life: 40 };
      ex.img = this.renderExuvia(ex);
      ex.sprites = null; // a imagem pronta basta
      this.exuviae.push(ex);
      if (this.exuviae.length > 3) this.exuviae.shift();
      this.molted += 1;
      let tipo = null, mais = 0;
      for (const [k, n] of Object.entries(this.stats.levelBugs || {})) if (n > mais) { mais = n; tipo = k; }
      this.stats.molts.push({ level: this.molted, date: Date.now(), type: tipo });
      this.stats.levelBugs = {};
      if (this.world && this.world.onMolt) this.world.onMolt(this);
      // a cada muda, chance de ganhar um visual novo (a pavão só vem assim)
      const visual = Progresso.sorteioMuda(this.stats);
      if (visual && this.world && this.world.onLook) this.world.onLook(this, visual);
      this.teneral = 1; // recém-saída da pele: mais clara, escurece aos poucos
      this.x += Math.cos(this.heading) * 1.2 * u; // dá um passinho para fora da pele velha
      this.y += Math.sin(this.heading) * 1.2 * u;
      this.snapFeet(1, 0.1);
    }

    updateBuild(dt, world) {
      const web = world.web;
      const u = this.u;
      if (!web || !web.needsWork) return this.setState(web ? 'rest' : 'idle', { dur: rand(20, 60) });
      // os fios da teia de canto se prendem nas bordas da tela, onde o corpo dela não chega:
      // o alvo é limitado à mesma faixa em que o corpo pode ficar (senão ela empaca na borda)
      const m = 1.5 * u;
      const [wx0, wy0] = web.cursor();
      const [wx, wy] = this.keepIn(world, wx0, wy0, m);
      const d = U.dist(this.x, this.y, wx, wy);
      if (d > 1.0 * u) {
        // caminha até onde parou de tecer
        this.updateBurst(dt, [0.5, 1.5], [0.05, 0.25]);
        this.steer(dt, wx, wy, this.walkSpeed() * 1.2, { arrive: 0.8 * u });
        this.x += Math.cos(this.heading) * this.speed * dt;
        this.y += Math.sin(this.heading) * this.speed * dt;
      } else {
        const seg = web.current();
        const su = this.su();
        const sp = (seg && seg.silk ? (seg.kind === 'spiral' ? 5.5 : 8) * su : 12 * su) * (web.repairing ? 2.2 : 1);
        const [nx, ny, dir] = web.advance(sp * dt);
        [this.x, this.y] = this.keepIn(world, nx, ny, m);
        this.speed = sp; // só alimenta a marcha (a posição vem da teia)
        if (dir != null) this.heading += clamp(angDiff(this.heading, dir), -10 * dt, 10 * dt);
        if (web.done && world.onWebDone) world.onWebDone(web);
      }
      if (chance(dt * 1.2)) {
        const prey = this.choosePrey(world);
        if (prey && prey !== 'cursor' && prey.state === 'web') this.setState('stalk', { prey, lost: 0 });
      }
    }

    startLeap(tx, ty, prey, world) {
      const u = this.u;
      const d = U.dist(this.x, this.y, tx, ty);
      const maxD = this.leapRange();
      const k = d > maxD ? maxD / d : 1;
      const back = prey ? 1.2 * u : 0; // com presa, pousa com a boca nela
      const x1 = this.x + (tx - this.x) * k - Math.cos(this.heading) * back;
      const y1 = this.y + (ty - this.y) * k - Math.sin(this.heading) * back;
      this.dragline = { ax: this.x, ay: this.y, life: 1 };
      // pernas de trás ficam apoiadas no começo do voo (empurrão visível)
      for (const L of this.legs) { L.px = L.fx; L.py = L.fy; L.swinging = false; L.hug = false; }
      // salto real de saltícida: ~0,07–0,17 s, arco baixo
      const dk = d * k;
      const dur = clamp(dk / (120 * u), 0.07, 0.17);
      this.trail = [];
      this.stats.leaps++;
      if (prey === 'cursor') this.stats.pounces++;
      const [lx1, ly1] = this.keepIn(world, x1, y1, 2 * u);
      this.setState('leap', {
        prey, x0: this.x, y0: this.y, z0: this.z,
        x1: lx1, y1: ly1,
        dur, t: 0,
        peak: clamp(dk * 0.13, 0.6 * u, 2.6 * u),
      });
      if (prey && prey !== 'cursor' && prey.onThreat) prey.onThreat(this);
    }

    land(world) {
      const sd = this.sd;
      const prey = sd.prey;
      const u = this.u;
      // pés pousam numa base um pouco mais aberta; o corpo segue o embalo e afunda
      // (mola de altura com velocidade para baixo), depois se recompõe
      this.snapFeet(1.07, 0.06);
      this.zs = this.z;
      this.zv = -16 * u;
      this.abdZv = -12 * u;
      const vx = (sd.x1 - sd.x0) / sd.dur, vy = (sd.y1 - sd.y0) / sd.dur;
      this.skidX = vx * 0.06; this.skidY = vy * 0.06;
      if (!prey && this.fleeAfterLeap) {
        this.fleeAfterLeap = false;
        this.flee(world.cursor.x, world.cursor.y, world, 1.2);
        return;
      }
      const [mx, my] = this.mouth();
      if (prey === 'cursor') {
        const c = world.cursor;
        if (c.present && U.dist(mx, my, c.x, c.y) < 3.2 * u) {
          this.setState('hold', { dur: rand(3, 7) });
          this.stats.cursorCaught++;
          if (world.onCatchCursor) world.onCatchCursor(this);
          return;
        }
      } else if (prey && prey.alive && !prey.taken && U.dist(mx, my, prey.x, prey.y) < 3.2 * u * this.tv('pontaria') && (prey.state !== 'fly' || prey.z < 26)) {
        this.catchInsect(prey);
        return;
      }
      if (prey && prey !== 'cursor' && prey.T && prey.T.sting && prey.alive && !prey.taken && U.dist(mx, my, prey.x, prey.y) < 7 * u && chance(0.6)) {
        this.fear = Math.min(1, this.fear + 0.4);
        this.stats.stings = (this.stats.stings || 0) + 1;
        this.setState('stunned', { dur: rand(1.6, 2.6) });
        if (prey.takeoff) prey.takeoff();
        return;
      }
      this.setState('idle', { dur: rand(0.3, 0.9) });
    }

    catchInsect(prey) {
      prey.fromWeb = prey.state === 'web';
      prey.taken = true;
      prey.state = 'caught';
      this.setState('eat', { prey, dur: rand(4, 7) * (prey.T && prey.T.hard ? 1.7 : 1) });
    }

    // ----- pernas -----
    // Cada pé fica cravado no chão (coordenada de mundo) até ser levantado. O balanço tem
    // cronômetro próprio e mira um alvo que acompanha o corpo: o pé nunca escorrega e,
    // se o corpo parar no meio do passo, o pé termina o movimento naturalmente.
    beginSwing(L, dur, liftH) {
      L.swinging = true;
      L.t = 0;
      L.dur = Math.max(0.03, dur);
      L.liftH = liftH;
      L.ox = L.fx; L.oy = L.fy; L.oz = L.fz;
    }

    // no ar: pose do salto (impulso, voo, preparação para o pouso) ou debatendo-se
    updateAirLegs(dt) {
      const u = this.u, st = this.state;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      const flail = st === 'carried' || st === 'fall';
      const t = st === 'leap' ? (this.sd.t || 0) : 0;
      const k = 1 - Math.exp(-dt * (st === 'carried' ? 22 : flail ? 50 : 70));
      for (const L of this.legs) {
        const [lx0, ly0] = L.restLocal();
        let lx = lx0 * 0.75, ly = ly0 * 0.75, rz = -0.9 * u;
        if (st === 'leap') {
          // impulso: pernas III e IV continuam apoiadas no começo e esticam
          if (L.pair >= 2 && t < 0.16 && L.px != null) {
            L.fx = L.px; L.fy = L.py; L.fz = 0; L.al = null;
            continue;
          }
          if (L.pair === 0) { lx = lx0 * 1.05 + 1.0; ly = ly0 * 0.45; rz = 0.1 * u; }
          else if (L.pair === 1) { lx = lx0 * 0.95 + 0.5; ly = ly0 * 0.7; rz = -0.5 * u; }
          else if (L.pair === 2) { lx = lx0 * 0.85 - 0.4; ly = ly0 * 0.75; rz = -0.6 * u; }
          else { lx = lx0 * 1.1 - 1.0; ly = ly0 * 0.45; rz = -0.35 * u; }
          // reta final: abrem e descem buscando o chão (as da frente primeiro)
          const reach = clamp((t - (L.pair < 2 ? 0.55 : 0.68)) / 0.32, 0, 1);
          if (reach > 0) {
            const e = U.easeInOut(reach);
            lx = lerp(lx, lx0 * 1.07, e);
            ly = lerp(ly, ly0 * 1.07, e);
            rz = lerp(rz, -this.z, e);
          }
        }
        if (st === 'carried') {
          // erguida: encolhe todas as pernas junto ao corpo, com tremidinhas
          const f = this.t * 38 + L.phase;
          lx = lx0 * 0.3 + 0.25 + Math.sin(f) * 0.04;
          ly = ly0 * 0.32 + Math.cos(f * 1.3) * 0.04 * L.side;
          rz = -0.25 * u;
        } else if (flail) {
          // caindo: abre as pernas buscando onde se agarrar
          const f = this.t * 14 + L.phase;
          lx = lx0 * 0.85 + Math.sin(f) * 0.35;
          ly = ly0 * 0.85 + Math.cos(f * 1.3) * 0.3 * L.side;
          rz = -(1.2 + Math.sin(f * 0.8) * 0.4) * u;
        }
        // suaviza em coordenadas locais (o pé acompanha o corpo, sem ficar para trás)
        if (!L.al) {
          const dx = L.fx - this.x, dy = L.fy - this.y;
          L.al = [(dx * c + dy * s) / u, (-dx * s + dy * c) / u, L.fz - this.z];
        }
        L.al[0] = lerp(L.al[0], lx, k);
        L.al[1] = lerp(L.al[1], ly, k);
        L.al[2] = lerp(L.al[2], rz, k);
        L.fx = this.x + (L.al[0] * c - L.al[1] * s) * u;
        L.fy = this.y + (L.al[0] * s + L.al[1] * c) * u;
        L.fz = Math.max(0, this.z + L.al[2]);
        L.swinging = false;
      }
    }

    // no chão: marcha alternada em dois grupos (tetrápode) com onda metacrônica
    updateLegs(dt) {
      const u = this.u;
      if (this.airborne) return this.updateAirLegs(dt);
      const st = this.state;
      const holding = st === 'hold' || st === 'eat';
      const crouching = st === 'crouch';

      // Marcha por fase: ~62% apoio / 38% balanço; frequência pela velocidade
      // (linear + giro no lugar). O pé aterrissa adiantado meio apoio.
      const SWING = 0.38;
      const eff = Math.abs(this.speed) + Math.abs(this.angVel) * 2.5 * u;
      const moving = eff > 0.6 * u;
      const ls = this.legScale();
      const stepLen = lerp(0.8 * u, 1.9 * u, clamp(eff / (40 * u * ls), 0, 1)) * ls;
      const freq = moving ? clamp((eff * (1 - SWING)) / stepLen, 2, 16) : 0;
      this.gaitFreq = freq;
      if (moving) this.gaitPhase = (this.gaitPhase + freq * dt) % 1;
      const lead = freq ? ((1 - SWING) / freq) * 0.5 : 0;
      const hA = this.heading + clamp(this.angVel * lead, -0.6, 0.6);
      const ca = Math.cos(hA), sa = Math.sin(hA);
      const bx = this.x + this.vx * lead, by = this.y + this.vy * lead;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      const hz = this.z + 0.1 * u;

      let air = 0;
      for (const L of this.legs) {
        L.al = null;
        // parada zera o ciclo: na próxima arrancada cada perna entra no ritmo certo
        if (!moving) L.cycled = false;
        const [lx, ly] = L.restLocal();
        L.tx = bx + (lx * ca - ly * sa) * u;
        L.ty = by + (lx * sa + ly * ca) * u;
        // poses que tiram as pernas I do chão
        let pose = null;
        if (holding && L.pair === 0) pose = [2.15, L.side * 0.6, this.z * 0.45];
        else if (crouching && L.pair === 0) {
          // antes do salto: pernas da frente se erguem e recolhem um pouco
          const kk = clamp(this.st / (this.sd.dur || 0.3), 0, 1);
          pose = [lx * 0.9 + 0.3, ly * 0.78, (0.3 + 0.4 * kk) * u];
        } else if (this.danceK > 0.25 && L.pair === 2) {
          pose = [lx * 0.55, ly * 1.1, (1.2 + 0.5 * Math.sin(this.t * 8 + (L.side > 0 ? 0 : Math.PI))) * u * this.danceK];
        } else if (L.pair === 0 && PALETTES[this.paletteKey].morph === 'formiga' && st !== 'carried') {
          pose = [lx * 0.8, ly * 0.6, (1.0 + 0.25 * Math.sin(this.t * 5 + L.side)) * u];
        }
        if (pose) {
          const [mx, my] = this.local(pose[0], pose[1]);
          const k = Math.min(1, dt * 14);
          L.fx = lerp(L.fx, mx, k);
          L.fy = lerp(L.fy, my, k);
          L.fz = lerp(L.fz, pose[2], k);
          L.swinging = false;
          L.hug = true;
        } else if (L.hug) {
          L.hug = false;
          this.beginSwing(L, 0.11, 0.25 * u);
        }
        if (L.swinging) air++;
      }

      const lift = 0.6 * u * clamp(stepLen / u, 0.6, 1.1);
      for (const L of this.legs) {
        if (L.hug) continue;
        if (moving && !L.swinging) {
          const p = (this.gaitPhase + L.offset) % 1;
          if (p < SWING) {
            if (!L.cycled) {
              L.cycled = true;
              this.beginSwing(L, clamp((SWING - p) / freq, 0.022, 0.14), lift);
              air++;
            }
          } else L.cycled = false;
        }
        if (L.swinging) {
          L.t += dt / L.dur;
          const t = Math.min(1, L.t);
          // primeiro descola e sobe, depois leva o pé adiante e o crava no chão
          const h = U.easeInOut(clamp((t - 0.1) / 0.8, 0, 1));
          L.fx = lerp(L.ox, L.tx, h);
          L.fy = lerp(L.oy, L.ty, h);
          L.fz = lerp(L.oz || 0, 0, h) + Math.sin(Math.PI * Math.pow(t, 0.8)) * L.liftH;
          if (t >= 1) { L.swinging = false; L.fx = L.tx; L.fy = L.ty; L.fz = 0; air--; }
        }
        L.err = U.dist(L.fx, L.fy, L.tx, L.ty);
        // quão esticada a perna está (1 = totalmente reta)
        const [hlx, hly] = L.hipLocal();
        const hx = this.x + (hlx * c - hly * s) * u, hy = this.y + (hlx * s + hly * c) * u;
        L.stretch = Math.hypot(L.fx - hx, L.fy - hy, L.fz - hz) / ((L.d.femur + L.d.tibia) * u);
      }

      // perna esticada demais ou muito fora do lugar: passo de recuperação
      // (no máximo metade das pernas no ar, para nunca "flutuar")
      if (!crouching) {
        for (const L of this.legs) {
          if (L.hug || L.swinging) continue;
          const urgent = L.stretch > 0.97;
          if (air >= (urgent ? 5 : 4)) continue;
          if (L.err > 1.8 * u * this.legScale() || L.stretch > 0.93) { this.beginSwing(L, 0.07, 0.3 * u); air++; }
        }
      }

      // parada: acomoda uma perna por vez, como quem ajeita a postura;
      // de vez em quando levanta e repousa uma perna (as da frente mais alto, "tateando")
      const calm = !moving && air === 0 && !crouching;
      if (calm) {
        let worst = null;
        for (const L of this.legs) if (!L.hug && L.err > 0.3 * u && (!worst || L.err > worst.err)) worst = L;
        if (worst && chance(dt * 10)) this.beginSwing(worst, rand(0.08, 0.12), 0.3 * u);
        else if (!worst && chance(dt * 0.35)) {
          const L = U.pick(this.legs);
          if (!L.hug) this.beginSwing(L, rand(0.1, 0.15), (L.pair === 0 ? 0.55 : 0.25) * u);
        }
      }
    }

    // ----- desenho -----
    ensureSprites(dpr) {
      const pal = PALETTES[this.paletteKey];
      if (!this.sprites || Math.abs(this.spriteU - this.u) / this.u > 0.04 || this.spriteDpr !== dpr) {
        this.sprites = {
          ceph: buildCephSprite(pal, this.u, dpr, this.seed),
          abd: buildAbdSprite(pal, this.u, dpr, this.seed),
        };
        this.spriteU = this.u;
        this.spriteDpr = dpr;
      }
      return pal;
    }

    computeLegPoints() {
      const u = this.u;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      const hz = this.z + 0.1 * u;
      this.legs.forEach((L, i) => {
        const P = this._legPts[i];
        const [hlx, hly] = L.hipLocal();
        P.hx = this.x + (hlx * c - hly * s) * u;
        P.hy = this.y + (hlx * s + hly * c) * u;
        P.hz = hz;
        P.fx = L.fx; P.fy = L.fy; P.fz = L.fz;
        solveLeg(P.hx, P.hy, P.hz, L.fx, L.fy, L.fz, L.d.femur * u, L.d.tibia * u, P);
      });
    }

    drawShadow(ctx) {
      const u = this.u, z = this.z;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      for (let i = 0; i < 8; i++) {
        const P = this._legPts[i], L = this.legs[i];
        ctx.lineWidth = 0.32 * u * L.d.w;
        ctx.beginPath();
        ctx.moveTo(sx(P.hx, P.hz), sy(P.hy, P.hz));
        ctx.lineTo(sx(P.kx, P.kz), sy(P.ky, P.kz));
        ctx.lineTo(sx(P.ax, P.az), sy(P.ay, P.az));
        ctx.lineTo(sx(P.fx, P.fz), sy(P.fy, P.fz));
        ctx.stroke();
      }
      // corpo: sombra mais fraca quanto mais alto
      const fade = Math.min(0.6, z / (u * 15));
      ctx.fillStyle = `rgba(0,0,0,${0.24 * (1 - fade)})`;
      ctx.beginPath();
      ctx.ellipse(sx(this.x, z), sy(this.y, z), 1.25 * u, 1.05 * u, this.heading, 0, TAU);
      ctx.fill();
      const [ax, ay] = this.abdCenter();
      ctx.beginPath();
      ctx.ellipse(sx(ax, this.abdZ), sy(ay, this.abdZ), 1.5 * u, 1.15 * u, this.abdAngle, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    drawLegs(ctx, pal) {
      const u = this.u;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const order = this.legs.map((L, i) => i).sort((a, b) => this._legPts[a].kz - this._legPts[b].kz);
      const hairPath = new Path2D();
      for (const i of order) {
        const P = this._legPts[i], L = this.legs[i];
        const w = L.d.w * u;
        const H = [px(P.hx, P.hz), py(P.hy, P.hz)];
        const K = [px(P.kx, P.kz), py(P.ky, P.kz)];
        const A = [px(P.ax, P.az), py(P.ay, P.az)];
        const F = [px(P.fx, P.fz), py(P.fy, P.fz)];
        const segs = [
          [H, K, 0.5 * w, 1],
          [K, A, 0.4 * w, 0.8],
          [A, F, 0.26 * w, 0.45],
        ];
        ctx.strokeStyle = pal.leg;
        for (const [a, b, lw] of segs) {
          ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
        // brilho (volume)
        ctx.strokeStyle = pal.legHi;
        ctx.globalAlpha = 0.55;
        for (const [a, b, lw] of segs) {
          ctx.lineWidth = lw * 0.3;
          const ox = -lw * 0.18, oy = -lw * 0.22;
          ctx.beginPath(); ctx.moveTo(a[0] + ox, a[1] + oy); ctx.lineTo(b[0] + ox, b[1] + oy); ctx.stroke();
        }
        // anéis claros nas articulações
        ctx.strokeStyle = pal.band;
        ctx.globalAlpha = 0.5;
        for (let j = 0; j < 2; j++) {
          const [a, b, lw] = segs[j];
          ctx.lineWidth = lw * 0.85;
          ctx.beginPath();
          ctx.moveTo(lerp(a[0], b[0], 0.86), lerp(a[1], b[1], 0.86));
          ctx.lineTo(lerp(a[0], b[0], 0.94), lerp(a[1], b[1], 0.94));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // pelos (todos num único Path2D para desempenho)
        for (const [a, b, lw, hd] of segs) {
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const n = Math.max(2, Math.round(len / (0.22 * u)));
          const hl = (0.2 + 0.25 * hd) * u * L.d.hair * 0.7;
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n;
            const bx = a[0] + dx * t, by = a[1] + dy * t;
            const side = k % 2 ? 1 : -1;
            const r = lw * 0.45;
            const jitter = Math.sin(k * 12.9898 + i * 78.233) * 0.5 + 0.5;
            const l = hl * (0.6 + jitter * 0.6);
            hairPath.moveTo(bx + nx * r * side, by + ny * r * side);
            hairPath.lineTo(bx + nx * (r + l) * side + (dx / len) * l * 0.7, by + ny * (r + l) * side + (dy / len) * l * 0.7);
          }
        }
      }
      ctx.strokeStyle = pal.legHair;
      ctx.lineWidth = Math.max(0.5, 0.06 * u);
      ctx.stroke(hairPath);
      ctx.restore();
    }

    drawHead(ctx, pal) {
      const u = this.u, z = this.z;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      const P = (lx, ly, dz = 0) => [px(this.x + (lx * c - ly * s) * u, z + dz), py(this.y + (lx * s + ly * c) * u, z + dz)];

      // quelíceras (iridescentes), antes do cefalotórax
      const chewOpen = this.chew * (0.5 + 0.5 * Math.sin(this.t * 18)) * 0.12;
      for (const side of [-1, 1]) {
        const [cx, cy] = P(1.42, side * (0.24 + chewOpen), -0.15 * u);
        const g = ctx.createLinearGradient(cx - u * 0.3, cy - u * 0.3, cx + u * 0.3, cy + u * 0.3);
        g.addColorStop(0, pal.chel[0]);
        g.addColorStop(0.4, pal.chel[1]);
        g.addColorStop(0.7, pal.chel[2]);
        g.addColorStop(1, pal.chel[3]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 0.32 * u, 0.22 * u, this.heading + side * 0.15, 0, TAU);
        ctx.fill();
      }

      // pedipalpos (os "bracinhos" brancos que tamborilam)
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        // tamborilar alternado (um sobe enquanto o outro desce) + tremor fino constante
        const ph = this.t * TAU * 7.5 + (side > 0 ? Math.PI : 0);
        const drum = this.palp * Math.sin(ph);
        const up = this.palp * Math.max(0, Math.sin(ph)) * 0.22 * u;
        const tremor = Math.sin(this.t * TAU * 21 + side * 1.7) * 0.025 + Math.sin(this.t * TAU * 13.3 + side) * 0.015;
        const wig = drum * 0.18 + tremor;
        const [bx, by] = P(1.25, side * 0.62);
        const [mx, my] = P(1.7 + wig * 0.3, side * (0.72 + tremor), 0.15 * u + up * 0.6);
        const [tx, ty] = P(2.05 + wig * 0.55, side * (0.55 + tremor * 1.5), 0.05 * u + up);
        ctx.strokeStyle = pal.leg;
        ctx.lineWidth = 0.22 * u;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = pal.palp;
        ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.ellipse(tx, ty, 0.2 * u, 0.15 * u, this.heading, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // retângulo da tela ocupado pela aranha (corpo, pernas, sombra, fio do salto, pele velha)
    bounds() {
      const u = this.u, z = this.z;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
      add(px(this.x, z), py(this.y, z));
      add(sx(this.x, z), sy(this.y, z)); // sombra
      const [ax, ay] = this.spinnerets();
      add(px(ax, z), py(ay, z)); add(sx(ax, z), sy(ay, z));
      for (const L of this.legs) {
        add(px(L.fx, L.fz), py(L.fy, L.fz)); add(sx(L.fx, L.fz), sy(L.fy, L.fz));
      }
      // joelhos ficam acima do corpo: margem pelo tamanho das pernas
      const pad = (2.2 * this.legScale() + 1.5) * u + 6;
      x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
      if (this.dragline) { add(this.dragline.ax, this.dragline.ay); }
      return { x0, y0, x1, y1 };
    }

    // desenha a pele velha uma única vez numa imagem (o filtro clareador é caro para usar a cada quadro)
    renderExuvia(e) {
      if (!e.sprites) return null;
      const R = Math.ceil(7 * e.u * this.legScale()) + 8;
      const c = document.createElement('canvas');
      c.width = c.height = R * 2;
      const g = c.getContext('2d');
      g.translate(R - e.x, R - e.y);
      const salvo = this.exuviae;
      this.exuviae = [{ ...e, life: 20 }];
      this.drawExuviaeRaw(g);
      this.exuviae = salvo;
      return { canvas: c, ox: R, oy: R };
    }
    drawExuviae(ctx) {
      for (const e of this.exuviae) {
        if (!e.img) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(1, e.life / 8); // esmaece nos últimos segundos
        ctx.drawImage(e.img.canvas, e.x - e.img.ox, e.y - e.img.oy);
        ctx.restore();
      }
    }
    // pele velha (exúvia) deixada no chão: translúcida, clara, pernas finas
    drawExuviaeRaw(ctx) {
      for (const e of this.exuviae) {
        if (!e.sprites) continue;
        const a = Math.min(1, e.life / 20) * 0.5;
        const u = e.u;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.strokeStyle = 'rgba(214,200,170,0.9)';
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(0.6, 0.12 * u);
        for (const [h, k, f] of e.legs) {
          ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(k[0], k[1] - 0.2 * u); ctx.lineTo(f[0], f[1]); ctx.stroke();
        }
        ctx.filter = 'grayscale(0.7) brightness(2.2) sepia(0.5)';
        const sc = 1 / e.dpr;
        const [pdx, pdy] = [e.x + Math.cos(e.h) * -0.95 * u, e.y + Math.sin(e.h) * -0.95 * u];
        ctx.translate(pdx, pdy); ctx.rotate(e.abd);
        const A = e.sprites.abd;
        ctx.drawImage(A.canvas, -A.ox, -A.oy, A.canvas.width * sc, A.canvas.height * sc);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = a;
        ctx.filter = 'grayscale(0.7) brightness(2.2) sepia(0.5)';
        ctx.translate(e.x, e.y); ctx.rotate(e.h);
        const C = e.sprites.ceph;
        ctx.drawImage(C.canvas, -C.ox, -C.oy, C.canvas.width * sc, C.canvas.height * sc);
        ctx.restore();
      }
    }

    draw(ctx, dpr) {
      const pal = this.ensureSprites(dpr);
      if (this.exuviae.length) this.drawExuviae(ctx);
      this.computeLegPoints();
      this.drawShadow(ctx);
      // rastro de movimento no salto (o olho acompanha um bote de ~0,1 s)
      if (this.state === 'leap' && this.trail.length) {
        const C = this.sprites.ceph, sc = this.u / this.spriteU;
        this.trail.forEach(([tx, ty, tz], i) => {
          ctx.save();
          ctx.globalAlpha = 0.16 / (i + 1);
          ctx.translate(px(tx, tz), py(ty, tz));
          ctx.rotate(this.heading);
          ctx.scale(sc, sc);
          ctx.drawImage(C.canvas, -C.ox, -C.oy, C.canvas.width / dpr, C.canvas.height / dpr);
          ctx.restore();
        });
      }

      // fio de segurança do salto
      if (this.dragline) {
        const [sx0, sy0] = this.spinnerets();
        ctx.save();
        ctx.strokeStyle = `rgba(230,235,240,${0.5 * this.dragline.life})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(this.dragline.ax, this.dragline.ay);
        ctx.lineTo(px(sx0, this.z), py(sy0, this.z));
        ctx.stroke();
        ctx.restore();
      }

      this.drawLegs(ctx, pal);

      const z = this.z, u = this.u;
      // abdômen
      const [pdx, pdy] = this.pedicel();
      const breathe = 1 + Math.sin(this.t * 2.2) * 0.015;
      const az = this.abdZ + 0.05 * u;
      ctx.save();
      ctx.translate(px(pdx, az), py(pdy, az));
      ctx.rotate(this.abdAngle);
      // sprite acompanha o crescimento contínuo (só é redesenhado a cada 4%)
      const su = this.u / this.spriteU;
      ctx.scale(breathe * su, breathe * su);
      // recém-saída da pele: tom mais claro que escurece em ~1,5 min
      const ten = 'none';
      ctx.filter = ten;
      const A = this.sprites.abd;
      ctx.drawImage(A.canvas, -A.ox, -A.oy, A.canvas.width / dpr, A.canvas.height / dpr);
      ctx.restore();

      ctx.save();
      this.drawHead(ctx, pal);
      ctx.restore();

      // cefalotórax
      ctx.save();
      ctx.translate(px(this.x, z + 0.15 * u), py(this.y, z + 0.15 * u));
      ctx.rotate(this.heading);
      ctx.scale(su, su);
      ctx.filter = ten;
      const C = this.sprites.ceph;
      ctx.drawImage(C.canvas, -C.ox, -C.oy, C.canvas.width / dpr, C.canvas.height / dpr);
      ctx.restore();

      // reflexos especulares fixos nos olhos grandes (a luz não gira com a aranha)
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      if (PALETTES[this.paletteKey].morph === 'pernalta') {
        // olhos pequenos: só um brilho miúdo em cada
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (const [lx, ly] of [[1.12, 0.12], [1.12, -0.12], [0.84, 0.38], [0.84, -0.38]]) {
          const ex = px(this.x + (lx * c - ly * s) * u, z + 0.2 * u), ey = py(this.y + (lx * s + ly * c) * u, z + 0.2 * u);
          ctx.beginPath(); ctx.arc(ex - 0.03 * u, ey - 0.04 * u, 0.035 * u, 0, TAU); ctx.fill();
        }
        return;
      }
      for (const side of [-1, 1]) {
        const lx = 1.16, ly = side * 0.36;
        const ex = px(this.x + (lx * c - ly * s) * u, z + 0.2 * u);
        const ey = py(this.y + (lx * s + ly * c) * u, z + 0.2 * u);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(ex - 0.12 * u, ey - 0.14 * u, 0.09 * u, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(ex + 0.1 * u, ey + 0.1 * u, 0.05 * u, 0, TAU); ctx.fill();
      }
    }

    // texto da caixa de informações; t = tradutor (I18N.make), opcional
    statusText(t) {
      const tr = t || ((k) => k);
      const states = t ? t('states') : {};
      let s = states[this.state] || this.state;
      const bug = (p) => (t && p.type && t('bugs.' + p.type)) || p.label || tr('anInsect');
      if (this.state === 'stalk' && this.sd.prey) s += ' ' + (this.sd.prey === 'cursor' ? tr('theCursor') : bug(this.sd.prey));
      if (this.state === 'eat' && this.sd.prey && this.sd.prey !== 'cursor') s += ' ' + bug(this.sd.prey);
      return `${this.name}: ${s}`;
    }

    serialize() {
      return { xp: this.xp, xpv: Progresso.XP_VERSAO, eaten: this.eaten, hunger: this.hunger, seed: this.seed, molted: this.molted, stats: this.stats };
    }
  }

  Spider.PALETTES = PALETTES;
  Spider.SIZE_MUL = SIZE_MUL;
  window.Spider = Spider;
})();
