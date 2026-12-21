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
    // pernas sob medida (módulos extras): comp = comprimento por par, fino, pelo, alcance, restA por par
    if (pal.pernas) {
      const p = pal.pernas, por = (v, i, pad) => (Array.isArray(v) ? v[i] : v == null ? pad : v);
      return PAIRS.map((d, i) => {
        const c = por(p.comp, i, 1);
        return { ...d, restA: por(p.restA, i, d.restA), restR: d.restR * c * por(p.alcance, i, 1), femur: d.femur * c, tibia: d.tibia * c,
          w: d.w * por(p.fino, i, 1), hair: d.hair * por(p.pelo, i, 1) };
      });
    }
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

  // padrões de módulos extras: PADROES[nome] = { ceph(g, pal), abd(g, pal, rnd, inAbd, furStrokes) }
  const PADROES = {};
  // estados de módulos extras: ESTADOS[nome](dt, world, zT) roda no lugar dos estados daqui, com a
  // mesma integração de movimento, marcha das pernas e mola de altura; pode devolver outra altura-alvo
  const ESTADOS = {};
  const VIVID_BASE = new Set(['faixas', 'dorso', 'limao', 'formiga']);
  const VIVID = { has: (p) => VIVID_BASE.has(p) || !!PADROES[p] };
  // marcas vivas (escamas coloridas): desenhadas por cima da pelagem
  function cephVivid(g, pal) {
    const p = pal.pattern;
    if (PADROES[p]) { if (PADROES[p].ceph) PADROES[p].ceph(g, pal); g.globalAlpha = 1; return; }
    if (p === 'faixas') {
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
    if (PADROES[p]) { if (PADROES[p].abd) PADROES[p].abd(g, pal, rnd, inAbd, furStrokes); g.globalAlpha = 1; return; }
    if (p === 'faixas') {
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
  };
  for (const k of Object.keys(TEMPER)) if (PALETTES[k]) PALETTES[k].temper = TEMPER[k];

  // tamanhos com nome (as marcas da barra do Ninho); entre eles vale qualquer valor de 50% a 200%
  const SIZE_MUL = { minuscula: 0.5, pequena: 0.75, media: 1.0, grande: 1.4, gigante: 2.0 };
  const TAM_MIN = 0.5, TAM_MAX = 2.0;
  // tamanho pedido (número ou nome) -> multiplicador; null se não for um tamanho válido
  function tamanho(v) {
    if (typeof v === 'number' && Number.isFinite(v)) return clamp(v, TAM_MIN, TAM_MAX);
    return SIZE_MUL[v] || null;
  }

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

  // versão clara de um sprite (cutícula recém-trocada, antes de escurecer): feita uma vez só,
  // porque o filtro é caro demais para usar a cada quadro
  function clarear(S) {
    const c = makeCanvas(S.canvas.width, S.canvas.height);
    const g = c.getContext('2d');
    g.filter = 'grayscale(0.5) brightness(1.9) sepia(0.3)';
    g.drawImage(S.canvas, 0, 0);
    return { canvas: c, ox: S.ox, oy: S.oy };
  }

  // mistura duas cores '#rrggbb' (k = 0: a primeira; k = 1: a segunda)
  function misturar(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (sh) => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, k));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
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
    if (pal.morph === 'pernalta' || pal.olhos === 'pequenos') {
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
    const W = 3.6 * al, H = 2.8 * Math.max(1, pal.abdSY || 1);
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
      this.sizeMul = tamanho(opts.sizeMul) || tamanho(opts.size) || 1;
      this.xp = Progresso.xpDe(opts); // nutrição (save antigo, com XP, é convertido mantendo o nível)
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
      // palpos: cada rajada tem seu ritmo (e às vezes só um lado mexe)
      this.palpHz = 6; this.palpPh = 0; this.palpLado = 0;
      this.chew = 0;
      this.twitch = 0;
      this.dragline = null;
      this.cursorCooldown = 0;
      // atenção: onde viu o cursor se mexer por último e o quanto já se acostumou com ele
      this.visto = null; this.cursorHab = 0;
      // parada: limpeza (olhos com os palpos, perna pelas quelíceras) e tremidinhas, de tempos em tempos
      this.limpeza = null; this.eventoT = rand(6, 16);
      // giro pedido neste quadro (rad/s): as pernas dão passos durante o giro, não depois
      this.cmdTurn = 0; this.sacRate = 14;
      this.legs = [];
      const pairs = pairsFor(PALETTES[this.paletteKey]);
      for (let p = 0; p < 4; p++) for (const s of [-1, 1]) this.legs.push(new Leg(p, s, pairs));
      // tetrápode alternado + onda metacrônica (as de trás saem um pouco antes)
      for (const L of this.legs) L.offset = (L.group ? 0.5 : 0) + (3 - L.pair) * 0.025;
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
      // no app as peles velhas ficam em janelinhas próprias (a janela dela anda junto com ela)
      this.exuviaAparte = false;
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
    // nutrição: soma e guarda de onde veio (insetos, medalhas, brincadeiras)
    nutrir(v, fonte) {
      if (!(v > 0)) return;
      this.xp = Progresso.r1(this.xp + v);
      const f = this.stats.nutri || (this.stats.nutri = {});
      f[fonte] = Progresso.r1((f[fonte] || 0) + v);
    }
    // brincadeira com ela (bote e pegar o ponteiro, reboque, colo): um pouquinho, com limite por dia
    brincou() {
      const agora = new Date(Date.now() - 4 * 3600 * 1000); // o "dia" vira às 4h da manhã
      const dia = agora.getFullYear() + '-' + String(agora.getMonth() + 1).padStart(2, '0') + '-' + String(agora.getDate()).padStart(2, '0');
      const b = this.stats.brincarDia && this.stats.brincarDia.d === dia ? this.stats.brincarDia : (this.stats.brincarDia = { d: dia, n: 0 });
      const v = Math.min(Progresso.VALOR.brincar, Progresso.r1(Progresso.VALOR.brincarDia - b.n));
      if (v <= 0) return;
      b.n = Progresso.r1(b.n + v);
      this.nutrir(v, 'brincar');
    }
    growth() { return 1 + Math.min(this.molted, 20) * 0.03; }
    // alcance do salto cresce com as trocas de pele
    leapRange() { return (15 + Math.min(this.molted, 20) * 0.35) * this.u * this.tv('salto'); }
    updateSize(force) {
      // pernalta tem pernas bem maiores: corpo menor para a envergadura não ficar gigante
      const morphK = PALETTES[this.paletteKey].scale || 1;
      const target = 6.2 * this.sizeMul * this.growth() * morphK;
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
    setSize(k) { const m = tamanho(k); if (m) this.sizeMul = m; }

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

    // pés cravam onde estão agora (pouso, queda): sem teleporte; os passos ajeitam depois
    plantFeet() {
      for (const L of this.legs) {
        L.fz = 0;
        L.swinging = false;
        L.cycled = false;
        L.hug = false;
        L.al = null;
      }
    }

    setState(s, data) {
      this.state = s;
      this.st = 0;
      this.sd = data || {};
      this.limpeza = null;
      // nenhum destino fora da tela (evita "andar contra a parede")
      if (this.world && this.sd.tx != null) {
        [this.sd.tx, this.sd.ty] = this.keepIn(this.world, this.sd.tx, this.sd.ty, 3 * this.u);
      }
    }

    // ----- estímulos externos -----
    canReact() {
      return !['carried', 'fall', 'stunned', 'leap', 'eat', 'molt'].includes(this.state);
    }
    // rajada de palpos: cada uma com seu ritmo; às vezes só um lado mexe
    palpar(t) {
      if (this.palpT <= 0) {
        this.palpHz = rand(3.5, 8);
        this.palpLado = chance(0.25) ? (chance(0.5) ? 1 : -1) : 0;
      }
      this.palpT = Math.max(this.palpT, t);
    }
    stimulus(kind, x, y, mag = 1, world) {
      // usuário voltou (teclado/clique) durante a brincadeira com o ponteiro: solta
      if (world && (this.state === 'tow' || this.state === 'fetch') && kind === 'vibration') return this.cursorTakenBack(world);
      if (!this.canReact()) return;
      if (kind === 'vibration') {
        this.vibHab = Math.min(1, this.vibHab + 0.04);
        if (chance(0.35 * (1 - this.vibHab)) && ['idle', 'walk', 'rest', 'stalk', 'olhar'].includes(this.state)) {
          this.palpar(0.4);
          if (this.state !== 'stalk') this.setState('freeze', { dur: rand(0.15, 0.45) });
        }
        return;
      }
      // algo mudou na tela, longe dela: para e olha
      if (kind === 'look') {
        if (['idle', 'walk', 'rest', 'olhar'].includes(this.state)) this.olhar(x, y, rand(0.8, 1.8));
        return;
      }
      // a tela inteira mudou de repente: encolhe e congela (fugir só se a mudança for colada nela)
      if (kind === 'startle') {
        if (['idle', 'walk', 'rest', 'olhar', 'home'].includes(this.state)) {
          this.stats.startles++;
          this.fear = Math.min(1, this.fear + 0.1 * this.tv('medo'));
          this.setState('freeze', { dur: rand(0.4, 0.9), baixa: true });
          this.palpar(0.5);
        }
        return;
      }
      // o usuário voltou ao PC depois de um tempo: ela se vira para o ponteiro, curiosa
      if (kind === 'volta') {
        this.cursorHab = 0;
        if (['idle', 'walk', 'rest', 'freeze'].includes(this.state) && x != null) this.olhar(x, y, rand(1.2, 2.4));
        else this.palpar(0.6);
        return;
      }
      const medo = this.tv('medo');
      if (kind === 'scare' && medo < 1 && chance(1 - medo)) { this.palpar(0.5); return; }
      if (kind === 'scare' && x != null && mag < 1 && chance(Math.min(0.9, 0.5 * medo))) {
        this.stats.startles++;
        this.fear = Math.min(1, this.fear + 0.2 * mag * medo);
        this.setState('retreat', { lx: x, ly: y, dur: rand(0.7, 1.4) });
        this.palpar(0.6);
        return;
      }
      if (kind === 'scare' || kind === 'panic') {
        this.stats.startles++;
        this.fear = Math.min(1, this.fear + 0.35 * mag * medo + (kind === 'panic' ? 0.5 : 0));
        this.flee(x, y, world, kind === 'panic' ? 1.4 : 1);
      }
    }
    // para e encara um ponto (acompanha o cursor enquanto ele se mexe)
    olhar(x, y, dur) {
      this.setState('olhar', { lx: x, ly: y, dur, max: dur + 3 });
      this.palpar(0.5);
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
      this.palpar(0.8);
    }
    annoy(cx, cy) {
      if (!['idle', 'rest', 'freeze', 'hold', 'olhar'].includes(this.state)) return;
      // não dá as costas: encara, ergue as pernas da frente e recua de ré
      this.setState('retreat', { lx: cx, ly: cy, dur: rand(1.0, 1.7), erguer: rand(0.35, 0.7) });
      this.palpar(0.6);
    }
    grab(cx, cy) {
      if (this.state === 'eat' && this.sd.prey) {
        const prey = this.sd.prey;
        prey.taken = false;
        // cada inseto se solta do seu jeito (a formiga cai no chão, a mosca sai voando)
        if (prey.drop) prey.drop(); else prey.state = 'fly';
      }
      this.setState('carried', { ox: this.x - cx, oy: this.y - cy, cx, cy });
      this.stats.pickups++;
      this.brincou();
      this.airborne = true;
    }
    drag(cx, cy) {
      if (this.state === 'carried') { this.sd.cx = cx; this.sd.cy = cy; }
    }
    release() {
      if (this.state !== 'carried') return;
      // solta com o embalo do arrasto (limitado) e desce presa a um fio de seda saído da "mão"
      const v = Math.hypot(this.vx, this.vy), max = 30 * this.u, k = v > max ? max / v : 1;
      this.dragline = { ax: this.sd.cx, ay: this.sd.cy, az: this.z, life: 1.4 };
      this.setState('fall', { vz: 0, vx: this.vx * k, vy: this.vy * k });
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
    // como as papa-moscas reais reorientam o corpo. Cada estalo leva uns 50–80 ms
    // (rápido, mas visível) e as pernas dão os passos durante o giro. Devolve o ângulo que falta.
    saccade(dt, want, opts = {}) {
      const diff = angDiff(this.heading, want);
      if (Math.abs(diff) < (opts.tol || 0.03)) { this.sacLeft = null; return Math.abs(diff); }
      if (this.sacHold > 0) return Math.abs(diff);
      if (this.sacLeft == null || Math.sign(this.sacLeft) !== Math.sign(diff)) {
        const chunk = opts.chunk || rand(0.7, 1.15);
        this.sacLeft = Math.sign(diff) * Math.min(Math.abs(diff), chunk);
        this.sacRate = (opts.rate || 14) * rand(0.85, 1.15);
      }
      const step = Math.sign(this.sacLeft) * Math.min(Math.abs(this.sacLeft), this.sacRate * dt);
      this.heading += step;
      this.sacLeft -= step;
      this.cmdTurn = Math.max(this.cmdTurn, this.sacRate);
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
        if (pivot) this.saccade(dt, want, { rate: opts.pivotRate || 16 });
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
      this.alvoVel = Math.max(this.alvoVel, Math.abs(sp));
      return d;
    }
    // até onde ela nota o cursor se mexendo (para se virar e olhar; caçar é só de perto)
    olharLonge() { return Math.min(110 * this.u * this.tv('curioso'), 1100); }
    // parada, acompanha com sacadas o que se mexe: o cursor (de longe), insetos voando por perto
    // e, se perdeu de vista, continua de olho onde viu o cursor por último
    watch(dt, world) {
      const sd = this.sd;
      const c = world.cursor;
      const longe = this.olharLonge();
      const mexeu = c.present && world.t - c.lastMove < 0.3;
      const dC = mexeu ? U.dist(this.x, this.y, c.x, c.y) : Infinity;
      if (dC < longe) {
        this.visto = { x: c.x, y: c.y, t: world.t };
        this.cursorHab = Math.min(1, this.cursorHab + dt * 0.06);
      }
      if (sd.turnTo == null) {
        let alvo = null;
        if (dC < longe) {
          // quanto mais perto (e menos acostumada com ele), mais rápido ela se vira
          const perto = 1 - dC / longe;
          const p = (0.25 + 0.75 * perto) * (1 - 0.75 * this.cursorHab);
          if (chance(Math.min(1, dt * 12 * p))) alvo = [c.x, c.y];
        } else {
          for (const ins of world.insects) {
            if (ins.alive && ins.state === 'fly' && U.dist(this.x, this.y, ins.x, ins.y) < this.notice()) { alvo = [ins.x, ins.y]; break; }
          }
          if (!alvo && this.visto && world.t - this.visto.t < 8 && chance(dt * 0.7)) alvo = [this.visto.x, this.visto.y];
        }
        if (alvo) {
          const want = Math.atan2(alvo[1] - this.y, alvo[0] - this.x);
          if (Math.abs(angDiff(this.heading, want)) > 0.3) { sd.turnTo = want; this.palpar(0.3); }
        } else if (chance(dt * 0.12)) {
          sd.turnTo = this.heading + rand(-0.9, 0.9);
        }
      }
      if (sd.turnTo != null) {
        if (this.saccade(dt, sd.turnTo) < 0.04) sd.turnTo = null;
      }
    }
    // andando, o cursor se mexe por perto: às vezes ela para para olhar (menos quando já se acostumou)
    vePassar(dt, world, k = 1) {
      const c = world.cursor;
      if (!c.present || world.t - c.lastMove > 0.2) return false;
      if (U.dist(this.x, this.y, c.x, c.y) > this.olharLonge() * 0.6) return false;
      if (!chance(dt * k * (1 - 0.85 * this.cursorHab))) return false;
      this.visto = { x: c.x, y: c.y, t: world.t };
      this.olhar(c.x, c.y, rand(0.8, 2));
      return true;
    }
    face(dt, tx, ty, rate = 6) {
      const want = Math.atan2(ty - this.y, tx - this.x);
      const diff = angDiff(this.heading, want);
      // desvio grande: sacada; pequeno: ajuste fino contínuo (mira)
      if (Math.abs(diff) > 0.35) return this.saccade(dt, want);
      const step = clamp(diff, -rate * dt, rate * dt);
      this.heading += step;
      if (Math.abs(step) > 1e-4) this.cmdTurn = Math.max(this.cmdTurn, Math.abs(step) / Math.max(dt, 1e-3));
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
      // inseto "fingindo" (de morto, por exemplo) não interessa
      return prey.alive && !prey.taken && !prey.fingindo;
    }
    cursorIsBugLike(world) {
      const c = world.cursor;
      if (!c.present || this.cursorCooldown > 0 || !world.huntCursor) return false;
      const sinceMove = world.t - c.lastMove;
      return sinceMove < 0.5 && c.speed > 15 && c.speed < 650;
    }
    // presa na teia: ela sente pela vibração dos fios só estando na teia (ou perto) e sem medo;
    // longe, só vê o inseto se debatendo quando ele está ao alcance dos olhos
    senteATeia(world) {
      const web = world.web;
      if (!web || this.fear > 0.4) return false;
      if (web.contains(this.x, this.y)) return true;
      const b = web.bbox;
      return U.dist(this.x, this.y, web.hub.x, web.hub.y) < Math.max(b.w, b.h) * 0.6 + 6 * this.u;
    }
    choosePrey(world) {
      let best = null, bestScore = Infinity;
      const N = this.notice();
      const naTeia = this.senteATeia(world);
      for (const ins of world.insects) {
        if (!ins.alive || ins.taken || ins.fingindo) continue;
        const d = U.dist(this.x, this.y, ins.x, ins.y);
        let score = d;
        if (ins.state === 'web') {
          if (!naTeia && d > N * 1.5) continue;
          score *= 0.4;
        } else if (ins.state === 'fly' && ins.z > 30) continue;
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
      this.cursorHab = approach(this.cursorHab, 0, dt * 0.03);
      this.cmdTurn = 0;
      this.alvoVel = 0; // velocidade que ela quer atingir (o passo já sai no ritmo dela, no arranque)
      this.W = world.W; this.H = world.H; this.world = world;
      for (const e of this.exuviae) e.life -= dt;
      this.exuviae = this.exuviae.filter((e) => e.life > 0);
      this.checkThreat(dt, world);
      // inseto preso na teia: ela sente a vibração (se estiver na teia ou perto, e sem medo) e vai buscar
      if (world.web && !['eat', 'leap', 'crouch', 'carried', 'fall', 'molt', 'stunned', 'tow', 'flee', 'retreat'].includes(this.state) &&
        !(this.state === 'stalk' && this.sd.prey && this.sd.prey.state === 'web') && this.senteATeia(world)) {
        const presa = world.insects.find((i) => i.alive && !i.taken && i.state === 'web');
        if (presa) { this.setState('stalk', { prey: presa, lost: 0 }); this.palpar(0.5); }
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
        if (chance(dt * 0.3)) this.palpar(0.5);
      } else if (s === 'walk') {
        this.updateBurst(dt, [0.15, 0.5], [0.08, 0.45]);
        const d = this.steer(dt, sd.tx, sd.ty, sd.speed || this.walkSpeed());
        if (d < 0.8 * u || this.st > 12) this.setState('idle', { dur: rand(0.8, 3.5) });
        else if (!sd.annoyed && !this.vePassar(dt, world, 1.2)) this.trySpotPrey(world, dt * 3);
      } else if (s === 'olhar') {
        // parada, encarando: acompanha o cursor enquanto ele se mexe (até um limite) e depois relaxa
        this.stop(dt);
        const c = world.cursor;
        if (c.present && world.t - c.lastMove < 0.3 && U.dist(this.x, this.y, c.x, c.y) < this.olharLonge()) {
          sd.lx = c.x; sd.ly = c.y;
          if (this.st > sd.dur - 0.3 && this.st < sd.max) sd.dur = this.st + 0.3;
        }
        zT = this.zNormal() * 1.06; // alerta: corpo um pouco mais alto
        if (sd.lx != null) this.face(dt, sd.lx, sd.ly, 5);
        if (chance(dt * 1.2)) this.palpar(0.35);
        if (this.st > sd.dur) this.setState('idle', { dur: rand(0.6, 2) });
        else if (this.st > 0.5) this.trySpotPrey(world, dt * 2);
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
          this.palpar(0.2);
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
        // esquiva: o corpo gira no ar (em vez de virar de uma vez no chão antes de pular)
        if (sd.h1 != null) this.heading = sd.h0 + angDiff(sd.h0, sd.h1) * U.easeInOut(Math.min(1, t * 1.25));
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
          // a presa vem até a boca em ~0,12 s (sem pular de lugar num quadro só)
          const [mx, my] = this.local(2.15, 0);
          const k = sd.px0 == null ? 1 : U.easeOut(clamp(this.st / 0.12, 0, 1));
          prey.x = sd.px0 == null ? mx : lerp(sd.px0, mx, k);
          prey.y = sd.py0 == null ? my : lerp(sd.py0, my, k);
          prey.z = sd.pz0 == null ? this.z * 0.6 : lerp(sd.pz0, this.z * 0.6, k);
          prey.heading = this.heading + Math.PI;
        }
        if (this.st > sd.dur) {
          if (prey) {
            prey.alive = false;
            this.nutrir(prey.nutri != null ? prey.nutri : Progresso.r1((prey.xp || 2) / 10), 'insetos');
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
          // o centro de algumas teias fica colado na borda: vai até o ponto alcançável mais perto dele
          const [hx, hy] = this.keepIn(world, web.hub.x, web.hub.y, 1.5 * u);
          const d = this.steer(dt, hx, hy, this.walkSpeed());
          if (d < 0.8 * u) this.setState('rest', { dur: rand(15, 50) });
          else if (!this.vePassar(dt, world, 0.6)) this.trySpotPrey(world, dt * 2);
        }
      } else if (s === 'rest') {
        this.stop(dt);
        const web = world.web;
        this.watch(dt, world);
        // estragaram a teia: depois do susto, vai consertar
        if (web && web.repairing && this.st > 1.5 && this.fear < 0.5) this.setState('build', {});
        // trocando a teia: fica no centro comendo a seda até acabar
        else if (this.st > (sd.dur || 20) && !(web && web.recolhendo && web.recolhendo.renovar)) this.decide(world);
        else this.trySpotPrey(world, dt * 1.5);
      } else if (s === 'flee') {
        this.burstOn = true;
        const d = this.steer(dt, sd.tx, sd.ty, this.runSpeed(), { burst: false, turnRate: 14, accel: 200 * u, pivotRate: 20 });
        zT = this.zNormal() * 1.1;
        if (d < u || this.st > sd.dur) this.setState('freeze', { dur: rand(0.8, 2.5) });
      } else if (s === 'freeze') {
        this.stop(dt);
        // susto com a tela inteira: encolhida, rente ao chão
        if (sd.baixa) zT = this.zNormal() * 0.7;
        if (sd.lx != null) this.face(dt, sd.lx, sd.ly, 5);
        if (this.st > sd.dur) this.setState('idle', { dur: rand(0.5, 2) });
      } else if (s === 'retreat') {
        // de ré, aos trancos, sem tirar os olhos do que a assustou
        // (incomodada: antes de recuar, encara com as pernas da frente erguidas)
        const diff = this.face(dt, sd.lx, sd.ly, 8);
        const erguendo = sd.erguer && this.st < sd.erguer;
        if (erguendo) { zT = this.zNormal() * 1.15; this.stop(dt); }
        else {
          this.updateBurst(dt, [0.15, 0.35], [0.1, 0.3]);
          const sp2 = this.burstOn && diff < 0.6 ? -0.45 * this.walkSpeed() : 0;
          this.speed = approach(this.speed, sp2, 500 * u * dt);
        }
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
            this.palpar(0.3);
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
        this.palpar(0.3);
      } else if (s === 'fall') {
        this.airborne = true;
        sd.vz -= 2600 * dt;
        this.z += sd.vz * dt * (u / 6.2);
        // embalo de quando foi solta (o ar freia um pouco)
        if (sd.vx) {
          this.x += sd.vx * dt; this.y += sd.vy * dt;
          const ar = Math.exp(-dt * 1.5);
          sd.vx *= ar; sd.vy *= ar;
        }
        if (this.z <= this.zNormal() * 0.5) {
          this.z = this.zs = this.zNormal() * 0.5;
          this.zv = -4 * u;
          // pés cravam onde estão (as pernas já vinham abertas buscando o chão); o resto escorrega
          this.plantFeet();
          this.skidX = (sd.vx || 0) * 0.3; this.skidY = (sd.vy || 0) * 0.3;
          this.fear = Math.min(1, this.fear + 0.3);
          this.setState('stunned', { dur: rand(0.5, 1.0) });
        }
      } else if (s === 'stunned') {
        this.stop(dt);
        if (this.st > sd.dur) {
          if (chance(0.5)) this.flee(null, null, world, 0.6);
          else this.setState('idle', { dur: rand(1, 2) });
        }
      } else if (ESTADOS[s]) {
        const z2 = ESTADOS[s].call(this, dt, world, zT);
        if (z2 != null) zT = z2;
      }

      // parada (e sem nada mudando neste quadro): de vez em quando se limpa ou dá uma tremidinha
      if ((s === 'idle' || s === 'rest') && this.state === s && this.st > 1) this.eventosParada(dt);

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
        // (parada, fica quieta: aranha não respira mexendo o corpo)
        const gaitK = clamp((Math.abs(this.speed) + Math.abs(this.angVel) * 2.5 * u) / (8 * u), 0, 1);
        const bob = this.gaitFreq > 0 ? -(0.5 + 0.5 * Math.cos(4 * Math.PI * (this.gaitPhase - 0.32))) * 0.12 * u * gaitK : 0;
        this.z = this.zs + bob;
      } else {
        this.zs = this.z;
        this.zv = 0;
      }

      // velocidade angular (alimenta a marcha quando gira no lugar)
      const av = angDiff(h0, this.heading) / Math.max(dt, 1e-3);
      this.angVel = lerp(this.angVel, av, Math.min(1, dt * 20));

      // exibição (ergue o abdômen e o 3º par de pernas): um visual de módulo extra pode pedir
      const palQ = PALETTES[this.paletteKey];
      const querDanca = palQ.exibe ? palQ.exibe.call(this, dt, world, grounded) || 0 : 0;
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

      // pedipalpos: intensidade (sobe rápido, desce devagar); o tamborilar é desenhado em drawHead,
      // no ritmo sorteado para cada rajada
      this.palpT = Math.max(0, this.palpT - dt);
      this.palp = this.palpT > 0 ? approach(this.palp, 1, dt * 14) : approach(this.palp, 0, dt * 2.5);
      if (this.palp > 0.01) this.palpPh += dt * TAU * this.palpHz;
      this.chew = approach(this.chew, 0, dt * 2);

      // fio de segurança: fica à vista uns 3,3 s depois do pouso (o da "mão", ao ser solta, ~4,7 s)
      if (this.dragline && st !== 'leap') {
        this.dragline.life -= dt * 0.3;
        if (this.dragline.life <= 0) this.dragline = null;
      }

      this.updateLegs(dt);
    }

    // parada: de tempos em tempos limpa os olhos com os palpos, passa uma perna pelas quelíceras
    // ou dá uma tremidinha no abdômen; no resto do tempo fica quieta, como as de verdade
    eventosParada(dt) {
      if (this.limpeza) {
        this.limpeza.t += dt;
        if (this.limpeza.t > this.limpeza.dur) this.limpeza = null;
        return;
      }
      this.eventoT -= dt;
      if (this.eventoT > 0) return;
      this.eventoT = rand(8, 24) * this.tv('pausa');
      const r = Math.random();
      if (r < 0.35) this.limpeza = { tipo: 'olhos', t: 0, dur: rand(1.2, 2.2) };
      else if (r < 0.65) {
        const livres = this.legs.filter((L) => L.pair <= 1 && !L.hug && !L.swinging);
        if (livres.length) this.limpeza = { tipo: 'perna', L: U.pick(livres), t: 0, dur: rand(1.4, 2.4) };
      } else if (r < 0.85) {
        // tremidinha: o abdômen sobe e desce rápido (às vezes puxa de lado)
        this.abdZv += 7 * this.u;
        this.abdW += rand(-2.5, 2.5);
      } else this.palpar(rand(0.5, 1.2));
    }
    // nada se mexendo (o app desenha menos quadros por segundo enquanto ela está assim)
    quieta() {
      if (this.airborne || this.dragline || this.limpeza || this.sacLeft != null) return false;
      if (Math.abs(this.speed) > 0.3 * this.u || Math.abs(this.angVel) > 0.3) return false;
      if (this.palp > 0.02 || this.twitch > 0 || this.danceK > 0.02) return false;
      if (Math.abs(this.zv) > 0.4 * this.u || Math.abs(this.abdZv) > 0.4 * this.u || Math.abs(this.abdW) > 0.2) return false;
      return !this.legs.some((L) => L.swinging);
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
      if (chance(dt * 1.5)) this.palpar(0.35);
    }

    // o ponteiro rasgou a teia: se ela estava na teia (ou perto), leva um susto
    webTorn(world, hits) {
      const web = world.web;
      if (!web || !this.canReact()) return;
      const near = U.dist(this.x, this.y, web.hub.x, web.hub.y) < 12 * this.u;
      if (['rest', 'build', 'home'].includes(this.state) || near) {
        this.fear = Math.min(1, this.fear + 0.15 + 0.05 * hits);
        this.setState('freeze', { dur: rand(0.4, 1.0), lx: world.cursor.x, ly: world.cursor.y });
        this.palpar(0.8);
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
      this.brincou();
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
      if (chance(dt * 2)) this.palpar(0.3);
      if (d < u || this.st > sd.dur) this.endTow(world, 1);
    }
    endTow(world, mood) {
      world.cursorCarry = false;
      this.playCD = rand(240, 480);
      if (this.state === 'tow') this.setState('idle', { dur: rand(1, 3) * mood + 0.3 });
    }
    // onde o ponteiro preso por ela deve ficar neste quadro ([x, y]) ou null se ela não o segura;
    // no arrasto, preso nas quelíceras (módulos extras podem prender de outro jeito)
    cursorHold(world) {
      return this.state === 'tow' && world.cursorCarry ? this.mouthScreen() : null;
    }
    // o usuário mexeu o mouse durante a brincadeira: solta na hora
    cursorTakenBack(world) {
      world.cursorCarry = false;
      this.playCD = rand(300, 600);
      if (this.state === 'tow' || this.state === 'fetch') {
        this.setState('freeze', { dur: rand(0.4, 0.9) });
        this.palpar(0.6);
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
    // ponteiro vindo na direção dela: reage pelo tempo até o contato (gesto rápido é notado de longe)
    // e pela distância em que a trajetória passa dela (passar do lado não assusta)
    checkThreat(dt, world) {
      this.dodgeCD = Math.max(0, this.dodgeCD - dt);
      const c = world.cursor;
      if (this.dodgeCD > 0 || !c.present || world.pressing || world.cursorCarry) return;
      if (!['idle', 'walk', 'rest', 'freeze', 'build', 'home', 'fetch', 'stalk', 'olhar'].includes(this.state)) return;
      if (this.state === 'stalk' && this.sd.prey === 'cursor') return; // caçando o cursor: quem ataca é ela
      if (world.t - c.lastMove > 0.15) return;
      const dx = this.x - c.x, dy = this.y - c.y;
      const d = Math.hypot(dx, dy);
      const sp = Math.hypot(c.vx, c.vy);
      if (d < 1e-3 || sp < 60 || d > 60 * this.u) return;
      const vem = (c.vx * dx + c.vy * dy) / d; // velocidade de aproximação
      if (vem <= 0) return;
      const ls = this.legScale();
      const close = d < 6 * this.u * ls;
      // de longe, movimento lento parece presa: só o brusco assusta
      if (!close && sp < 300) return;
      const passa = Math.abs(c.vx * dy - c.vy * dx) / sp;
      if (passa > (3 + 2 * ls) * this.u * (close ? 1.6 : 1.1)) return;
      if (d / vem > (close ? 0.45 : 0.3)) return;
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
      this.stats.dodges++;
      this.fear = Math.min(1, this.fear + 0.3);
      this.palpar(0.5);
      this.shaken(world);
      const d = rand(10, 16) * this.u * Math.sqrt(this.legScale());
      this.fleeAfterLeap = true;
      // pula para longe e gira o corpo no ar (não vira de uma vez antes)
      this.startLeap(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, null, world, { girar: a });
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
      this.palpar(0.5);
      this.stats.dodges++;
      this.shaken(world);
      const k = Math.sqrt(this.legScale());
      if (chance(0.55)) {
        const d = rand(9, 15) * u * k;
        this.fleeAfterLeap = true;
        this.startLeap(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, null, world, { girar: a });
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
      // a cada muda, chance de ganhar um visual novo
      const visual = Progresso.sorteioMuda(this.stats, Math.random, this.molted);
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
        // web.ritmo: teias muito grandes podem ser tecidas mais depressa (módulos extras)
        const sp = (seg && seg.silk ? (seg.kind === 'spiral' ? 5.5 : 8) * su : 12 * su) * (web.repairing ? 2.2 : 1) * (web.ritmo || 1);
        const faltava = web.needsWork;
        const [nx, ny, dir] = web.advance(sp * dt);
        [this.x, this.y] = this.keepIn(world, nx, ny, m);
        this.speed = sp; // só alimenta a marcha (a posição vem da teia)
        if (dir != null) this.heading += clamp(angDiff(this.heading, dir), -10 * dt, 10 * dt);
        // avisa uma vez só, quando termina (teia nova ou conserto), e não a cada quadro
        if (faltava && !web.needsWork && world.onWebDone) world.onWebDone(web);
      }
      if (chance(dt * 1.2)) {
        const prey = this.choosePrey(world);
        if (prey && prey !== 'cursor' && prey.state === 'web') this.setState('stalk', { prey, lost: 0 });
      }
    }

    // opts.girar: rumo final do corpo (esquiva: ela pula para o lado e gira no ar)
    startLeap(tx, ty, prey, world, opts = {}) {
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
      if (prey === 'cursor') { this.stats.pounces++; this.brincou(); }
      const [lx1, ly1] = this.keepIn(world, x1, y1, 2 * u);
      this.setState('leap', {
        prey, x0: this.x, y0: this.y, z0: this.z,
        x1: lx1, y1: ly1,
        dur, t: 0,
        peak: clamp(dk * 0.13, 0.6 * u, 2.6 * u),
        h0: this.heading, h1: opts.girar != null ? opts.girar : null,
      });
      if (prey && prey !== 'cursor' && prey.onThreat) prey.onThreat(this);
    }

    land(world) {
      const sd = this.sd;
      const prey = sd.prey;
      const u = this.u;
      // pés pousam onde a pose do voo os levou (já abertos buscando o chão), sem teleporte;
      // o corpo segue o embalo e afunda (mola de altura com velocidade para baixo), depois se recompõe
      this.plantFeet();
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
          this.brincou();
          if (world.onCatchCursor) world.onCatchCursor(this);
          return;
        }
      } else if (prey && prey.alive && !prey.taken && !prey.fingindo && U.dist(mx, my, prey.x, prey.y) < 3.2 * u * this.tv('pontaria') && (prey.state !== 'fly' || prey.z < 26)) {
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
      prey.st = 0; // espasmo de paralisia começa agora
      this.setState('eat', { prey, dur: rand(4, 7) * (prey.T && prey.T.hard ? 1.7 : 1), px0: prey.x, py0: prey.y, pz0: prey.z || 0 });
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

    // perna vizinha do mesmo lado no ar? (duas vizinhas no ar ao mesmo tempo deixam o corpo sem apoio)
    vizinhaNoAr(L) {
      return this.legs.some((o) => o !== L && o.side === L.side && Math.abs(o.pair - L.pair) === 1 && o.swinging);
    }

    // no chão: marcha alternada em dois grupos (tetrápode) com onda metacrônica
    updateLegs(dt) {
      const u = this.u;
      if (this.airborne) return this.updateAirLegs(dt);
      const st = this.state;
      const holding = st === 'hold' || st === 'eat';
      const crouching = st === 'crouch';

      // Marcha por fase: ~62% apoio / 38% balanço; frequência pela velocidade (linear + giro,
      // inclusive o giro pedido neste quadro: são as pernas que giram o corpo).
      // O pé aterrissa adiante, sem passar do alcance da perna.
      const giro = this.sacLeft != null ? Math.sign(this.sacLeft) * this.sacRate : this.angVel;
      const eff = Math.abs(this.speed) + Math.max(Math.abs(this.angVel), this.cmdTurn) * 2.5 * u;
      const SWING = 0.38;
      const moving = eff > 0.6 * u;
      const ls = this.legScale();
      const stepLen = lerp(1.0 * u, 2.1 * u, clamp(eff / (36 * u * ls), 0, 1)) * ls;
      // no máximo ~9,5 ciclos por segundo andando (correndo, até ~12): acima disso o olho só vê
      // as pernas "piscando"
      const teto = lerp(9.5, 12, clamp((eff - 25 * u) / (12 * u), 0, 1));
      const freq = moving ? clamp((eff * (1 - SWING)) / stepLen, 2, teto) : 0;
      this.gaitFreq = freq;
      if (moving) this.gaitPhase = (this.gaitPhase + freq * dt) % 1;
      const lead = freq ? ((1 - SWING) / freq) * 0.5 : 0;
      const hA = this.heading + clamp(giro * lead, -0.3, 0.3);
      const ca = Math.cos(hA), sa = Math.sin(hA);
      // quanto o pé pousa adiante (fração do apoio): as de trás têm pouco alcance para trás, então
      // pousam mais adiante; as da frente, ao contrário (antes era meio apoio para todas)
      const ADIANTE = [0.42, 0.5, 0.58, 0.66];
      const apoio = freq ? (1 - SWING) / freq : 0;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      const hz = this.z + 0.1 * u;
      const limpa = this.limpeza && this.limpeza.tipo === 'perna' ? this.limpeza : null;
      const erguer = st === 'retreat' && this.sd.erguer && this.st < this.sd.erguer;

      let air = 0;
      for (const L of this.legs) {
        L.al = null;
        // parada zera o ciclo: na próxima arrancada cada perna entra no ritmo certo
        if (!moving) L.cycled = false;
        const [lx, ly] = L.restLocal();
        const bx = this.x + this.vx * apoio * ADIANTE[L.pair], by = this.y + this.vy * apoio * ADIANTE[L.pair];
        let tx = bx + (lx * ca - ly * sa) * u, ty = by + (lx * sa + ly * ca) * u;
        // alvo além do alcance (passada longa, giro rápido): traz para dentro, senão o pé
        // pousa com a perna esticada e precisa de outro passo logo em seguida
        const [hlx, hly] = L.hipLocal();
        L.hx = this.x + (hlx * c - hly * s) * u; L.hy = this.y + (hlx * s + hly * c) * u;
        const reach = (L.d.femur + L.d.tibia) * u * 0.9;
        const maxH = Math.sqrt(Math.max(0, reach * reach - hz * hz));
        const dh = Math.hypot(tx - L.hx, ty - L.hy);
        if (dh > maxH) { tx = L.hx + (tx - L.hx) * maxH / dh; ty = L.hy + (ty - L.hy) * maxH / dh; }
        L.tx = tx; L.ty = ty;
        // poses que tiram as pernas I do chão
        let pose = null;
        if (holding && L.pair === 0) pose = [2.15, L.side * 0.6, this.z * 0.45];
        else if (crouching && L.pair === 0) {
          // antes do salto: pernas da frente se erguem e recolhem um pouco
          const kk = clamp(this.st / (this.sd.dur || 0.3), 0, 1);
          pose = [lx * 0.9 + 0.3, ly * 0.78, (0.3 + 0.4 * kk) * u];
        } else if (erguer && L.pair === 0) {
          // incomodada: pernas da frente erguidas e abertas, encarando
          pose = [lx * 0.7 + 0.7, ly * 1.05, 1.5 * u];
        } else if (limpa && L === limpa.L) {
          // limpeza: leva a ponta da perna às quelíceras e a puxa por elas, de dentro para fora
          const k = 0.5 - 0.5 * Math.cos((limpa.t * TAU) / 0.7);
          pose = [lerp(1.75, 2.7, k), L.side * lerp(0.28, 1.0, k), lerp(0.45, 0.85, k) * u];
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

      // ordem dos pés: o alvo de cada perna não passa do pé das vizinhas do mesmo lado
      // (girando enquanto anda, o alvo adiantado cruzaria a perna vizinha apoiada)
      const angLocal = (L, x, y) => {
        const dx = x - this.x, dy = y - this.y;
        return Math.atan2((-dx * s + dy * c) * L.side, dx * c + dy * s); // 0 = frente, π = trás
      };
      for (const L of this.legs) {
        if (L.hug) continue;
        let lo = 0.05, hi = Math.PI - 0.05;
        for (const M of this.legs) {
          if (M === L || M.side !== L.side || M.hug || Math.abs(M.pair - L.pair) !== 1) continue;
          const a = M.swinging ? angLocal(M, M.tx, M.ty) : angLocal(M, M.fx, M.fy);
          if (M.pair < L.pair) lo = Math.max(lo, a + 0.14); else hi = Math.min(hi, a - 0.14);
        }
        if (lo >= hi) continue;
        const aT = angLocal(L, L.tx, L.ty);
        if (aT >= lo && aT <= hi) continue;
        const nA = clamp(aT, lo, hi), r = Math.hypot(L.tx - this.x, L.ty - this.y);
        const lx2 = Math.cos(nA) * r, ly2 = Math.sin(nA) * r * L.side;
        L.tx = this.x + lx2 * c - ly2 * s;
        L.ty = this.y + lx2 * s + ly2 * c;
      }

      const lift = 0.6 * u * clamp(stepLen / u, 0.6, 1.1);
      // o passo usa a janela de balanço inteira: no mínimo ~36 ms (para o olho ver o arco) e no máximo
      // ~70 ms (no arranque a cadência ainda está baixa e um passo longo deixaria as vizinhas sem vez);
      // espreitando, o passo pode ser lento e cuidadoso
      const effAlvo = Math.max(eff, this.alvoVel + Math.max(Math.abs(this.angVel), this.cmdTurn) * 2.5 * u);
      const freqAlvo = clamp((effAlvo * (1 - SWING)) / lerp(1.0 * u, 2.1 * u, clamp(effAlvo / (36 * u * ls), 0, 1)) / ls, 2, teto);
      const swingDur = freq ? clamp(SWING / Math.max(freq, freqAlvo), 0.036, st === 'stalk' ? 0.14 : 0.07) : 0.1;
      for (const L of this.legs) {
        if (L.hug) continue;
        if (!moving) L.quer = false;
        if (moving && !L.swinging) {
          const p = (this.gaitPhase + L.offset) % 1;
          if (p < SWING) { if (!L.cycled) L.quer = true; } else if (!L.quer) L.cycled = false;
          // no máximo 4 no ar e nunca duas vizinhas do mesmo lado; se a vizinha ainda está
          // no ar, o passo fica pendente e sai assim que ela pousar (em vez de perder o ciclo)
          if (L.quer && air < 4 && !this.vizinhaNoAr(L)) {
            L.quer = false;
            L.cycled = true;
            this.beginSwing(L, swingDur, lift);
            air++;
          }
        }
        if (L.swinging) {
          L.t += dt / L.dur;
          const t = Math.min(1, L.t);
          // descola e já leva o pé adiante depressa (o corpo não para de andar), freando
          // perto do pouso para cravá-lo no chão
          const h = 1 - Math.pow(1 - clamp((t - 0.05) / 0.85, 0, 1), 2);
          L.fx = lerp(L.ox, L.tx, h);
          L.fy = lerp(L.oy, L.ty, h);
          L.fz = lerp(L.oz || 0, 0, h) + Math.sin(Math.PI * Math.pow(t, 0.8)) * L.liftH;
          if (t >= 1) { L.swinging = false; L.fx = L.tx; L.fy = L.ty; L.fz = 0; air--; }
        }
        L.err = U.dist(L.fx, L.fy, L.tx, L.ty);
        // quão esticada a perna está (1 = totalmente reta)
        L.stretch = Math.hypot(L.fx - L.hx, L.fy - L.hy, L.fz - hz) / ((L.d.femur + L.d.tibia) * u);
      }

      // perna esticada demais ou muito fora do lugar: passo de recuperação
      // (no máximo metade das pernas no ar, para nunca "flutuar")
      if (!crouching) {
        for (const L of this.legs) {
          if (L.hug || L.swinging) continue;
          const urgent = L.stretch > 0.97;
          if (air >= (urgent ? 5 : 4) || (!urgent && this.vizinhaNoAr(L))) continue;
          // (contando o quanto o corpo ainda anda até o próximo quadro: correndo, a perna passaria do limite)
          const vai = (Math.abs(this.speed) * dt) / ((L.d.femur + L.d.tibia) * u);
          if (L.err > 1.8 * u * ls || L.stretch + vai > 0.93) { this.beginSwing(L, 0.055, 0.3 * u); air++; }
        }
      }

      // parada: acomoda uma perna por vez, como quem ajeita a postura;
      // bem de vez em quando levanta e repousa uma perna (as da frente mais alto, "tateando")
      const calm = !moving && air === 0 && !crouching;
      if (calm) {
        let worst = null;
        for (const L of this.legs) if (!L.hug && L.err > 0.3 * u && (!worst || L.err > worst.err)) worst = L;
        if (worst && chance(dt * 10)) this.beginSwing(worst, rand(0.08, 0.12), 0.3 * u);
        else if (!worst && chance(dt * 0.08)) {
          const L = U.pick(this.legs);
          if (!L.hug) this.beginSwing(L, rand(0.12, 0.18), (L.pair === 0 ? 0.55 : 0.25) * u);
        }
      }
    }

    // ----- desenho -----
    ensureSprites(dpr) {
      const pal = PALETTES[this.paletteKey];
      if (!this.sprites || Math.abs(this.spriteU - this.u) / this.u > 0.04 || this.spriteDpr !== dpr) {
        // uma paleta pode trazer o próprio desenho do corpo (módulos extras): pal.sprites = { ceph, abd }
        const fz = pal.sprites || {};
        this.sprites = {
          ceph: (fz.ceph || buildCephSprite)(pal, this.u, dpr, this.seed),
          abd: (fz.abd || buildAbdSprite)(pal, this.u, dpr, this.seed),
        };
        this.spriteU = this.u;
        this.spriteDpr = dpr;
      }
      // recém-saída da pele: guarda a versão clara dos sprites enquanto ela ainda não escureceu
      if (this.teneral > 0.01 && !this.sprites.claro) {
        this.sprites.claro = { ceph: clarear(this.sprites.ceph), abd: clarear(this.sprites.abd) };
      } else if (this.teneral <= 0.01 && this.sprites.claro) this.sprites.claro = null;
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
        // pé além do alcance (corrida no limite, por um quadro): desenha a perna esticada no máximo,
        // com o pé puxado para dentro, em vez de uma perna "de borracha"
        let fx = L.fx, fy = L.fy;
        const R = (L.d.femur + L.d.tibia) * u * 0.995, dz = L.fz - hz;
        const dx = fx - P.hx, dy = fy - P.hy, H = Math.hypot(dx, dy), maxH = Math.sqrt(Math.max(0, R * R - dz * dz));
        if (H > maxH && H > 0) { fx = P.hx + (dx * maxH) / H; fy = P.hy + (dy * maxH) / H; }
        P.fx = fx; P.fy = fy; P.fz = L.fz;
        solveLeg(P.hx, P.hy, P.hz, fx, fy, L.fz, L.d.femur * u, L.d.tibia * u, P);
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
      const u = this.u, dpr = this._dpr || 1;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const order = this.legs.map((L, i) => i).sort((a, b) => this._legPts[a].kz - this._legPts[b].kz);
      const hairPath = new Path2D();
      // recém-saída da pele: pernas claras que escurecem aos poucos
      const corPerna = this.teneral > 0.01 ? misturar(pal.leg, '#d9cdb8', this.teneral * 0.7) : pal.leg;
      for (const i of order) {
        const P = this._legPts[i], L = this.legs[i];
        const w = L.d.w * u;
        const H = [px(P.hx, P.hz), py(P.hy, P.hz)];
        const K = [px(P.kx, P.kz), py(P.ky, P.kz)];
        const A = [px(P.ax, P.az), py(P.ay, P.az)];
        const F = [px(P.fx, P.fz), py(P.fy, P.fz)];
        // espessura mínima em pixels de tela: bem pequena (minúscula), a perna não some nem serrilha
        const segs = [
          [H, K, Math.max(0.5 * w, 1.1 / dpr), 1],
          [K, A, Math.max(0.4 * w, 0.95 / dpr), 0.8],
          [A, F, Math.max(0.26 * w, 0.75 / dpr), 0.45],
        ];
        ctx.strokeStyle = corPerna;
        for (const [a, b, lw] of segs) {
          ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        }
        // brilho (volume)
        ctx.strokeStyle = pal.legHi;
        ctx.globalAlpha = 0.55;
        for (const [a, b, lw] of segs) {
          if (lw * 0.3 * dpr < 0.4) continue; // fino demais para aparecer: só faria chiado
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
        // listras ao longo da perna (listras = quantas por segmento; corListra, opcional)
        if (pal.listras) {
          ctx.strokeStyle = pal.corListra || pal.band;
          ctx.globalAlpha = 0.95;
          for (let j = 0; j < 3; j++) {
            const [a, b, lw] = segs[j], n = pal.listras;
            ctx.lineWidth = lw * 1.02;
            for (let q = 0; q < n; q++) {
              const t0 = (q + 0.2) / n, t1 = (q + 0.55) / n;
              ctx.beginPath(); ctx.moveTo(lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)); ctx.lineTo(lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)); ctx.stroke();
            }
          }
        }
        // tufos de pelos na tíbia ("polainas"; tufos = espessura, só nos pares indicados): borda felpuda
        if (pal.tufos && pal.tufos[L.pair] && u * dpr >= 3) {
          const [a, b, lw] = segs[1], k = pal.tufos[L.pair];
          ctx.strokeStyle = pal.corTufo || pal.leg;
          for (const [larg, al] of [[k, 0.28], [k * 0.72, 0.55], [k * 0.45, 0.95]]) {
            ctx.globalAlpha = al; ctx.lineWidth = lw * larg;
            ctx.beginPath(); ctx.moveTo(lerp(a[0], b[0], 0.12), lerp(a[1], b[1], 0.12)); ctx.lineTo(lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8)); ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
        // pelos (todos num único Path2D para desempenho); minúscula, não dá para ver pelo nenhum
        if (u * dpr < 4) continue;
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

      // pedipalpos: por baixo do cefalotórax, menos quando sobem para limpar os olhos
      // (aí são desenhados por cima, em draw)
      if (!this.palposAltos()) this.drawPalps(ctx, pal);
    }

    // limpando os olhos: os palpos sobem na frente do rosto
    palposAltos() { return !!(this.limpeza && this.limpeza.tipo === 'olhos'); }

    // pedipalpos (os "bracinhos" que tamborilam): cada rajada tem seu ritmo e às vezes só um lado
    // mexe; parados, ficam quietos (sem tremor constante)
    drawPalps(ctx, pal) {
      const u = this.u, z = this.z;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      const P = (lx, ly, dz = 0) => [px(this.x + (lx * c - ly * s) * u, z + dz), py(this.y + (lx * s + ly * c) * u, z + dz)];
      const lp = this.palposAltos() ? this.limpeza : null;
      // limpeza: entra e sai suave; alterna os lados, cada palpo passa por cima dos olhos e volta
      const env = lp ? clamp(Math.min(lp.t, lp.dur - lp.t) / 0.25, 0, 1) : 0;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const amp = this.palpLado === 0 || this.palpLado === side ? this.palp : this.palp * 0.15;
        const ph = this.palpPh + (side > 0 ? Math.PI : 0);
        const drum = amp * Math.sin(ph);
        const up = amp * Math.max(0, Math.sin(ph)) * 0.22 * u;
        const wig = drum * 0.18;
        const w = lp ? env * (0.5 - 0.5 * Math.cos(TAU * (lp.t * 2.2 + (side > 0 ? 0.5 : 0)))) : 0;
        const [bx, by] = P(lerp(1.25, 1.45, w), side * lerp(0.62, 0.5, w));
        const [mx, my] = P(lerp(1.7 + wig * 0.3, 1.62, w), side * lerp(0.72, 0.5, w), lerp(0.15 * u + up * 0.6, 0.75 * u, w));
        const [tx, ty] = P(lerp(2.05 + wig * 0.55, 1.42, w), side * lerp(0.55, 0.2, w), lerp(0.05 * u + up, 0.55 * u, w));
        ctx.strokeStyle = pal.leg;
        ctx.lineWidth = Math.max(0.22 * u, 0.8 / (this._dpr || 1));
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
      if (this.dragline) { const dz = this.dragline.az || 0; add(px(this.dragline.ax, dz), py(this.dragline.ay, dz)); }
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
      this._dpr = dpr || 1;
      const pal = this.ensureSprites(dpr);
      if (this.exuviae.length && !this.exuviaAparte) this.drawExuviae(ctx);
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

      // fio de segurança (do salto, ou da "mão" quando ela é solta e desce pendurada)
      if (this.dragline) {
        const [sx0, sy0] = this.spinnerets();
        const dz = this.dragline.az || 0;
        ctx.save();
        ctx.strokeStyle = `rgba(230,235,240,${0.5 * Math.min(1, this.dragline.life)})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(px(this.dragline.ax, dz), py(this.dragline.ay, dz));
        ctx.lineTo(px(sx0, this.z), py(sy0, this.z));
        ctx.stroke();
        ctx.restore();
      }

      this.drawLegs(ctx, pal);

      const z = this.z, u = this.u;
      // recém-saída da pele: por cima do sprite normal vai a versão clara, cada vez mais transparente
      const claro = this.teneral > 0.01 && this.sprites.claro;
      // abdômen
      const [pdx, pdy] = this.pedicel();
      const az = this.abdZ + 0.05 * u;
      ctx.save();
      ctx.translate(px(pdx, az), py(pdy, az));
      ctx.rotate(this.abdAngle);
      // sprite acompanha o crescimento contínuo (só é redesenhado a cada 4%)
      const su = this.u / this.spriteU;
      ctx.scale(su, su);
      const A = this.sprites.abd;
      ctx.drawImage(A.canvas, -A.ox, -A.oy, A.canvas.width / dpr, A.canvas.height / dpr);
      if (claro) {
        ctx.globalAlpha = this.teneral * 0.85;
        ctx.drawImage(claro.abd.canvas, -A.ox, -A.oy, A.canvas.width / dpr, A.canvas.height / dpr);
      }
      ctx.restore();

      ctx.save();
      this.drawHead(ctx, pal);
      ctx.restore();

      // cefalotórax
      ctx.save();
      ctx.translate(px(this.x, z + 0.15 * u), py(this.y, z + 0.15 * u));
      ctx.rotate(this.heading);
      ctx.scale(su, su);
      const C = this.sprites.ceph;
      ctx.drawImage(C.canvas, -C.ox, -C.oy, C.canvas.width / dpr, C.canvas.height / dpr);
      if (claro) {
        ctx.globalAlpha = this.teneral * 0.85;
        ctx.drawImage(claro.ceph.canvas, -C.ox, -C.oy, C.canvas.width / dpr, C.canvas.height / dpr);
      }
      ctx.restore();

      this.drawEyes(ctx, pal, dpr);
      // limpando os olhos: os palpos passam por cima (na frente do rosto)
      if (this.palposAltos()) {
        ctx.save();
        this.drawPalps(ctx, pal);
        ctx.restore();
      }
    }

    // reflexos especulares fixos nos olhos grandes (a luz não gira com a aranha); os olhos em si
    // vêm no sprite do cefalotórax
    drawEyes(ctx, pal, dpr) {
      const z = this.z, u = this.u;
      const c = Math.cos(this.heading), s = Math.sin(this.heading);
      if (pal.morph === 'pernalta') {
        // olhos pequenos: só um brilho miúdo em cada
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (const [lx, ly] of [[1.12, 0.12], [1.12, -0.12], [0.84, 0.38], [0.84, -0.38]]) {
          const ex = px(this.x + (lx * c - ly * s) * u, z + 0.2 * u), ey = py(this.y + (lx * s + ly * c) * u, z + 0.2 * u);
          ctx.beginPath(); ctx.arc(ex - 0.03 * u, ey - 0.04 * u, Math.max(0.035 * u, 0.45 / dpr), 0, TAU); ctx.fill();
        }
      } else {
        for (const side of [-1, 1]) {
          const lx = 1.16, ly = side * 0.36;
          const ex = px(this.x + (lx * c - ly * s) * u, z + 0.2 * u);
          const ey = py(this.y + (lx * s + ly * c) * u, z + 0.2 * u);
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.arc(ex - 0.12 * u, ey - 0.14 * u, Math.max(0.09 * u, 0.55 / dpr), 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.beginPath(); ctx.arc(ex + 0.1 * u, ey + 0.1 * u, 0.05 * u, 0, TAU); ctx.fill();
        }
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

  // ---- tecelãs (aranhas de teia, olhos pequenos): cruzeira e caseira ----
  (function () {
    const elipse = (g, x, y, rx, ry, cor, a) => { g.globalAlpha = a == null ? 1 : a; g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    // folium: a "folha" escura no meio do abdômen das orbiculares
    function folium(g, cor, borda, a, larg) {
      const w = (i, n) => larg * Math.sin(((i + 0.4) / (n + 0.6)) * Math.PI) * (i % 2 ? 0.78 : 1);
      g.globalAlpha = a; g.fillStyle = cor; g.beginPath(); g.moveTo(-0.25, 0);
      for (let i = 0; i <= 5; i++) g.lineTo(-0.25 - (i / 5) * 2.75, -w(i, 5));
      for (let i = 5; i >= 0; i--) g.lineTo(-0.25 - (i / 5) * 2.75, w(i, 5));
      g.closePath(); g.fill();
      if (borda) { g.strokeStyle = borda; g.lineWidth = 0.06; g.globalAlpha = a * 0.9; g.stroke(); }
    }
    PADROES.cruzeira = {
      abd(g, pal, rnd) {
        folium(g, '#4a2a14', '#f0e2c4', 0.55, 0.95);
        const pts = [];
        for (let i = 0; i < 6; i++) pts.push([-0.55 - i * 0.26, 0]);
        for (const s of [-1, 1]) for (let i = 1; i <= 3; i++) pts.push([-1.05, s * i * 0.22]);
        for (const [x, y] of pts) elipse(g, x, y, 0.1, 0.085, '#fbf4e4', 0.95);
        for (let i = 0; i < 14; i++) elipse(g, -0.6 - rnd() * 2.3, (rnd() - 0.5) * 1.8, 0.05, 0.05, '#f3e6c8', 0.6);
      },
      ceph(g) { elipse(g, 0.1, 0, 0.75, 0.14, '#2a170a', 0.5); },
    };
    PADROES.caseira = {
      abd(g, pal, rnd) {
        for (let i = 0; i < 40; i++) elipse(g, -0.3 - rnd() * 2.7, (rnd() - 0.5) * 2.4, 0.06 + rnd() * 0.12, 0.05 + rnd() * 0.1, rnd() < 0.5 ? '#3a2c1e' : '#c8b494', 0.45);
        for (let i = 0; i < 4; i++) {
          const x = -1.35 - i * 0.38, w = 0.85 - i * 0.16;
          g.globalAlpha = 0.85; g.strokeStyle = '#f2ead8'; g.lineWidth = 0.09; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x + 0.22, -w); g.lineTo(x, 0); g.lineTo(x + 0.22, w); g.stroke();
          g.strokeStyle = '#1e160e'; g.globalAlpha = 0.7;
          g.beginPath(); g.moveTo(x + 0.33, -w); g.lineTo(x + 0.11, 0); g.lineTo(x + 0.33, w); g.stroke();
        }
      },
    };
    Object.assign(PALETTES, {
      cruzeira: {
        nome: 'Cruzeira', olhos: 'pequenos', body: '#8a5428', bodyHi: '#d49a5c', edge: '#2a1608', hair: ['#a06a3a', '#c48a54', '#6a3e1c'],
        mark: '#f5ead2', mark2: '#3a200c', leg: '#7a4a22', legHi: '#d6a46a', band: '#e8c894', legHair: 'rgba(120,80,40,0.7)',
        palp: '#a8744a', chel: ['#3a200c', '#5a3416', '#6a3e1c', '#2a1608'], eyeRing: '#2a1608', pattern: 'cruzeira',
        abdLen: 1.3, abdSY: 1.28, furK: 0.45, scale: 1.0, cephSY: 0.9, listras: 2, corListra: '#3a200c',
        pernas: { comp: [1.3, 1.22, 0.85, 1.12], fino: 0.78, pelo: 0.7, restA: [0.6, 1.2, 2.05, 2.6] },
        temper: { teia: 1.5, pausa: 1.3, salto: 0.8 },
      },
      caseira: {
        nome: 'Caseira', olhos: 'pequenos', body: '#7a6448', bodyHi: '#cdb48c', edge: '#2a2014', hair: ['#9a8262', '#b89e7a', '#6a5438'],
        mark: '#f2ead8', mark2: '#1e160e', leg: '#c89a5a', legHi: '#f0d4a4', band: '#3a2a18', legHair: 'rgba(150,120,80,0.4)',
        palp: '#b8905a', chel: ['#3a2a18', '#5a4428', '#6a5030', '#2a2014'], eyeRing: '#2a2014', pattern: 'caseira',
        abdLen: 1.1, abdSY: 1.32, furK: 0.2, scale: 0.78, cephSY: 0.84, listras: 2, corListra: '#3a2a18',
        pernas: { comp: [1.55, 1.1, 0.85, 1.25], fino: 0.6, pelo: 0.3, restA: [0.55, 1.15, 2.05, 2.6] },
        temper: { teia: 1.4, medo: 1.15, salto: 0.85 },
      },
    });
  })();

  Spider.PALETTES = PALETTES;
  Spider.PADROES = PADROES;
  Spider.ESTADOS = ESTADOS;
  Spider.TEMPER = TEMPER;
  Spider.SIZE_MUL = SIZE_MUL;
  Spider.TAM_MIN = TAM_MIN;
  Spider.TAM_MAX = TAM_MAX;
  window.Spider = Spider;
})();
