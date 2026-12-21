// Insetos atraídos pelo uso do PC: voam, pousam, fogem e podem grudar na teia.
(function () {
  const { rand, clamp, chance, angDiff, TAU, px, py, sx, sy, wobble } = U;

  // raridade: 0 comum · 1 incomum · 2 rara · 3 raríssima. "cor" tinge a pele da muda daquele nível.
  const TYPES = {
    mosquito: { label: 'um mosquito', speed: 95, size: 0.9, xp: 2, food: 0.15, weight: 44, rarity: 0, cor: '#9aa3ab' },
    mosca: { label: 'uma mosca', speed: 170, size: 1.0, xp: 3, food: 0.25, weight: 32, rarity: 0, cor: '#5f8f96' },
    joaninha: { label: 'uma joaninha', speed: 70, size: 0.95, xp: 4, food: 0.3, weight: 13, rarity: 1, cor: '#c8432f' },
    mariposa: { label: 'uma mariposa', speed: 115, size: 1.6, xp: 6, food: 0.45, weight: 8, rarity: 2, cor: '#a5784c' },
  };
  Object.assign(TYPES, {
    // walker: só anda (não voa) · hopper: pousado, anda e dá pulos · flutter: voo ondulado
    // hard: casca dura (demora a comer) · sting: ferroa se o bote falhar
    varejeira: { label: 'uma varejeira', speed: 190, size: 1.1, xp: 3, food: 0.3, weight: 10, rarity: 0, cor: '#2fa36a' },
    formiga: { label: 'uma formiga', speed: 34, size: 1.0, xp: 2, food: 0.12, weight: 14, rarity: 0, cor: '#5a2616', walker: true },
    abelha: { label: 'uma abelha', speed: 130, size: 1.1, xp: 5, food: 0.35, weight: 6, rarity: 1, cor: '#e8b830', sting: true },
    besouro: { label: 'um besouro', speed: 60, size: 1.3, xp: 6, food: 0.5, weight: 5, rarity: 1, cor: '#3a7a4a', hard: true },
    gafanhoto: { label: 'um gafanhoto', speed: 90, size: 1.5, xp: 7, food: 0.55, weight: 5, rarity: 1, cor: '#7aa83c', hopper: true },
    borboleta: { label: 'uma borboleta', speed: 70, size: 1.9, xp: 9, food: 0.5, weight: 5, rarity: 2, cor: '#e8761e', flutter: true },
    // canta pousada (e se distrai cantando)
    cigarra: { label: 'uma cigarra', speed: 150, size: 1.6, xp: 8, food: 0.6, weight: 4, rarity: 2, cor: '#6a8a4a' },
  });
  const ORDEM = ['mosquito', 'mosca', 'varejeira', 'formiga', 'joaninha', 'abelha', 'besouro', 'gafanhoto', 'mariposa', 'borboleta', 'cigarra'];

  function pickType() { return drawKind({}); }
  // quanto o inseto alimenta (nutrição): o que o tipo disser, senão o XP antigo ÷ 10
  function nutricao(k) {
    const T = TYPES[k];
    if (!T) return 0.2;
    return T.nutri != null ? T.nutri : Math.round(T.xp || 2) / 10;
  }

  // ---------- módulos extras ----------
  // Um módulo pode acrescentar tipos (Insect.registrar), jeitos de voar (ESTILOS: voo/oscila/base),
  // desenhos (DESENHOS) e ganchos de comportamento (GANCHOS[tipo]: criar, ameaca, foge, antes,
  // perigos, rastro). "pode" decide quem pode aparecer.
  const ESTILOS = {}, DESENHOS = {}, GANCHOS = {};
  const ext = { pode: null };
  const pode = (k) => !ext.pode || ext.pode(k) !== false;
  function G(ins, nome, ...a) {
    const g = GANCHOS[ins.type];
    return g && g[nome] ? g[nome].apply(ins, a) : undefined;
  }

  // Sorteio com garantia e bônus de companhia:
  // - depois de 12 comuns seguidos, vem pelo menos um incomum; depois de 35 sem rara, vem uma rara
  //   (a garantia nunca entrega raríssima: essas só por sorte)
  // - com 30 min de companhia contínua, incomuns e melhores ficam 1,5× mais prováveis; com 1 h, 2×
  // - a cigarra canta de dia (à noite aparece menos)
  const NOITE = { cigarra: 0.4 };
  function drawKind(pity = {}, companhia = 0) {
    const min = (pity.semRara || 0) >= 35 ? 2 : (pity.semIncomum || 0) >= 12 ? 1 : 0;
    const bonus = companhia >= 3600 ? 2 : companhia >= 1800 ? 1.5 : 1;
    const hora = new Date().getHours();
    const noite = hora >= 19 || hora < 5;
    const pool = ORDEM.filter((k) => pode(k) && TYPES[k].rarity >= min && (min === 0 || TYPES[k].rarity < 3));
    const w = pool.map((k) => TYPES[k].weight * (TYPES[k].rarity >= 1 ? bonus : 1) * (noite && NOITE[k] ? NOITE[k] : 1));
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

  // ---------- jeito de cada um ----------
  // Voo: reta = retas curtas e curvas bruscas (mosca) · paira = quase parado no ar, subindo e
  // descendo (mosquito) · errante = muda de rumo toda hora, aos trancos a cada batida (mariposa) ·
  // plana = batidas e planeios em curvas largas (borboleta) · decidido = vai reto a um ponto e
  // corrige pouco (abelha, gafanhoto) · desajeitado = lento e balançando (joaninha, besouro)
  const VOO = { mosquito: 'paira', mariposa: 'errante', joaninha: 'desajeitado', besouro: 'desajeitado', cigarra: 'decidido' };
  function estiloVoo(tipo, T) {
    if (VOO[tipo] && ESTILOS[VOO[tipo]]) return VOO[tipo];
    if (T.flutter) return 'plana';
    if (T.sting || T.hopper) return 'decidido';
    return VOO[tipo] || 'reta';
  }
  // chance por segundo de começar a pousar, depois de uns segundos no ar (a abelha pousa nas paradas)
  const POUSA = { reta: 0.2, paira: 0.1, errante: 0.12, plana: 0.12, decidido: 0.05, desajeitado: 0.16 };
  // quão rápido a velocidade no ar chega à desejada (por segundo)
  const ACEL = { reta: 8, paira: 3, errante: 5, plana: 2.5, decidido: 4, desajeitado: 3 };
  // batidas por segundo de quem bate devagar o bastante para se ver (nos outros a asa é um borrão)
  const BATIDA = { mariposa: 5, borboleta: 3.2 };
  // atenção ao perigo: a mosca percebe tudo; joaninha e besouro são lerdos para fugir
  const VIGIA = { mosca: 1, varejeira: 1, gafanhoto: 0.8, abelha: 0.7, borboleta: 0.7, mosquito: 0.6, formiga: 0.6, mariposa: 0.4, joaninha: 0.35, besouro: 0.3, cigarra: 0.5 };
  // Pousado: chance de cada ação ao escolher a próxima (o resto é ficar parado) e o passo (px/s).
  // Mosca e abelha também se limpam; mariposa e borboleta ficam quietas.
  const POUSADO = {
    mosca: { anda: 0.35, gira: 0.22, limpa: 0.25, v: 22 },
    varejeira: { anda: 0.35, gira: 0.22, limpa: 0.25, v: 24 },
    abelha: { anda: 0.3, gira: 0.22, limpa: 0.2, v: 18 },
    joaninha: { anda: 0.45, gira: 0.3, limpa: 0, v: 12 },
    besouro: { anda: 0.4, gira: 0.3, limpa: 0, v: 10 },
    mosquito: { anda: 0.12, gira: 0.18, limpa: 0, v: 10 },
    cigarra: { anda: 0.1, gira: 0.14, limpa: 0, v: 9 },
  };
  // quanto tempo fica pousado (s): a cigarra fica para cantar
  const FICA = { cigarra: [12, 30] };
  const QUIETO = { anda: 0, gira: 0.08, limpa: 0, v: 0 };

  // ---------- áreas válidas (um retângulo por monitor; sem a lista, a caixa W×H) ----------
  function areas(world) { return world.rects && world.rects.length ? world.rects : [{ x: 0, y: 0, w: world.W, h: world.H }]; }
  // ponto dentro das áreas, a pelo menos m da borda (ou o ponto válido mais perto)
  function dentro(world, x, y, m) {
    if (world.clampPoint) return world.clampPoint(x, y, m);
    return [clamp(x, m, world.W - m), clamp(y, m, world.H - m)];
  }
  // monitor mais perto de um ponto
  function areaPerto(world, x, y) {
    let best = null, bd = Infinity;
    for (const r of areas(world)) {
      const d = Math.hypot(x - clamp(x, r.x, r.x + r.w), y - clamp(y, r.y, r.y + r.h));
      if (d < bd) { bd = d; best = r; }
    }
    return best;
  }
  // longe de todos os monitores (saiu de vez)
  function fora(world, x, y, m) {
    return areas(world).every((r) => x < r.x - m || x > r.x + r.w + m || y < r.y - m || y > r.y + r.h + m);
  }
  // perto da borda (a menos de m) ou num vão sem tela: rumo de volta, para o meio do monitor; senão null
  function rumoDentro(world, x, y, m) {
    const [cx, cy] = dentro(world, x, y, m);
    if (Math.abs(cx - x) < 0.5 && Math.abs(cy - y) < 0.5) return null;
    const r = areaPerto(world, cx, cy);
    return Math.atan2(r.y + r.h / 2 - y, r.x + r.w / 2 - x);
  }
  // pesos sobre a teia, como app.js manda para a janela da teia (ela em cima; presos se debatendo)
  function pesosTeia(world, web) {
    const P = [];
    for (const s of world.spiders || []) if (s && !s.airborne && web.contains(s.x, s.y)) P.push({ x: s.x, y: s.y, s: 1 });
    for (const i of world.insects || []) if (i.state === 'web') P.push({ x: i.x, y: i.y, s: 0.25 + 0.6 * (i.struggle || 0) });
    return P;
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
  class Insect {
    constructor(type, x, y, W, H) {
      this.type = TYPES[type] ? type : pickType();
      const T = TYPES[this.type];
      this.T = T;
      this.label = T.label; this.xp = T.xp; this.nutri = nutricao(type); this.food = T.food;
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
      // voo
      this.estilo = estiloVoo(this.type, T);
      this.vh = T.speed * 0.8;             // velocidade no ar (px/s)
      this.zb = this.z; this.zAlvo = this.z; // altura de cruzeiro (sem o sobe-e-desce) e para onde vai
      this.rumo = this.heading;            // rumo desejado (de quem vira aos poucos)
      this.giro = 0; this.giroVel = 0;     // curva brusca em andamento
      this.retaT = rand(0.2, 0.8);         // até a próxima mudança de rumo
      this.vReta = T.speed;                // mosca: velocidade na reta atual
      this.pairaT = 0; this.mudaT = 0;     // parado no ar; mosquito mudando de lugar
      this.fuga = 0;                       // disparada para longe de uma ameaça (s)
      this.pouso = null;                   // aproximação para pousar
      this.destino = null; this.destinoT = 0; this.querPousar = false; // abelha: o ponto para onde voa
      this.atraido = null; this.atraidoT = 0; // indo pousar na teia, atraído pelo brilho da seda
      this.osc = 0;                        // sobe-e-desce do jeito de voar (somado à altura)
      this.bat = Math.random(); this.puxo = 0; // fase da batida de asa (em batidas) e o empurrão dela
      this.batidas = 3; this.planaT = 0;   // borboleta: batidas seguidas e planeio
      this.fz = rand(2, 4); this.fzPh = 0; // mosquito: sobe e desce (Hz)
      this.ronda = 0;                      // mosquito: tempo rondando o ponteiro parado
      this.balanco = 0;                    // joaninha/besouro: corpo balançando no ar (desenho)
      this.asasT = 0;                      // asas ainda batendo logo depois de pousar
      this.saida = null;                   // indo embora: para que lado
      // pousado
      this.passo = 0;                      // fase das patas andando
      this.acao = 'parada'; this.acaoT = rand(0.3, 1.5);
      this.limpeza = null;                 // { parte: 'frente' | 'cabeca' | 'asas' }
      this.giroResta = 0; this.passoGiro = 0; this.pausaPasso = 0; this.vMul = 1;
      this.fecha = 0; this.fechaT = 0;     // borboleta pousada: asas fechando (0 = abertas)
      this.alerta = 0; this.sustoT = 0; this.saltoVisto = null; this.coragem = rand(0.7, 1.3);
      // preso na teia
      this.struggle = 0;                   // força com que se debate agora (0 a 1; 0 fora da teia)
      this.energia = 1; this.surto = 0; this.surtoDur = 0; this.surtoT = 0; this.forca = 0; this.tentou = false;
      this.teia = null; this.fio = null; this.cede = null; this.livreT = 0;
      // canto da cigarra; "fingindo": a aranha ignora; "semPouso": não pousa agora
      this.cantoT = 0; this.cantoDur = 1; this.grito = 0;
      this.fingindo = false; this.semPouso = false;
      if (T.walker) { this.state = 'land'; this.z = 0; this.landDur = Infinity; }
      G(this, 'criar');
    }

    // a aranha saltou nele (spider.js chama no começo do bote): talvez perceba e escape para longe
    onThreat(s) {
      if (s && s.sd) this.saltoVisto = s.sd;
      const longe = s ? Math.atan2(this.y - s.y, this.x - s.x) : this.heading + Math.PI;
      if (this.T.walker) { this.panic = 1.5; this.heading = longe + rand(-0.4, 0.4); return; }
      if (this.T.hopper && this.state === 'land' && !this.hop && chance(0.5)) { this.heading = longe + rand(-0.5, 0.5); this.startHop(1.4); return; }
      if (G(this, 'ameaca', s, longe)) return;
      // chance de perceber o salto e escapar
      if (this.state === 'land' && chance(0.3)) this.takeoff(longe + rand(-0.5, 0.5));
      else if (this.state === 'fly' && chance(0.25)) this.foge(longe);
    }
    // levou um susto: pousado decola para longe (a formiga corre, o gafanhoto pula); no ar, desvia
    foge(longe) {
      if (this.fingindo || G(this, 'foge', longe)) return;
      if (this.type === 'cigarra') this.grito = 0.8; // espantada, solta um chiado
      const r = longe + rand(-0.5, 0.5);
      this.sustoT = 0.6;
      this.alerta = 0;
      if (this.state === 'land') {
        if (this.T.walker) { this.panic = 1.5; this.heading = r; return; }
        if (this.hop) return;
        if (this.T.hopper && chance(0.6)) { this.heading = r; this.startHop(1.4); return; }
        this.takeoff(r);
      } else if (this.state === 'fly') {
        // arremete (se vinha pousando), vira de estalo e dispara, subindo
        this.pouso = null; this.pairaT = 0; this.atraido = null;
        this.sacada(angDiff(this.heading, r), 0.06);
        this.fuga = rand(0.35, 0.7);
        this.zAlvo = Math.max(this.zAlvo, rand(30, 50));
      }
    }
    // curva brusca: gira "a" radianos em "dur" segundos
    sacada(a, dur) { this.giro = a; this.giroVel = Math.abs(a) / dur; }
    // A aranha foi pega enquanto comia (spider.js chama): solta o inseto do jeito de cada um.
    // A cabeça dele estava virada para a boca dela, então "longe" é para trás dele.
    drop() {
      this.taken = false;
      this.struggle = 0; this.teia = null; this.fio = null; this.cede = null;
      this.hop = null; this.pouso = null; this.limpeza = null;
      this.acao = 'parada'; this.acaoT = rand(0.4, 1);
      const longe = this.heading + Math.PI + rand(-0.5, 0.5);
      if (this.T.walker) {
        // formiga: volta para o chão e sai correndo
        this.state = 'land'; this.st = 0; this.z = 0; this.panic = 1.5; this.heading = longe;
      } else if (this.T.hopper) {
        // gafanhoto: cai no chão e logo pula para longe
        this.state = 'land'; this.st = 0; this.heading = longe;
        this.hopIn = rand(0.25, 0.6); this.landDur = rand(15, 40);
      } else {
        // quem voa: decola para longe e vai embora
        this.takeoff(longe);
        this.leaving = true;
      }
    }
    startHop(k = 1) {
      this.hop = { t: 0, dur: rand(0.35, 0.55), d: rand(50, 110) * k };
      this.hopIn = rand(2, 5);
    }
    // anda pelo chão (formiga; gafanhoto entre um pulo e outro)
    walkGround(dt, world) {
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
      // indo embora: pela borda mais perto; senão, longe das bordas (e dos vãos entre monitores)
      const want = this.leaving && this.T.walker ? this.rumoSaida(world) : rumoDentro(world, this.x, this.y, 40);
      if (want != null) this.heading += angDiff(this.heading, want) * dt * 3;
      let v;
      if (this.T.walker) v = this.T.speed * (this.panic > 0 ? 2.4 : Math.sin(this.t * 0.8 + this.seed) > -0.55 ? 1 : 0);
      else {
        v = Math.sin(this.t * 0.6 + this.seed) > 0.4 ? 12 : 0;
        this.hopIn -= dt;
        if (this.hopIn <= 0) {
          this.heading += rand(-0.8, 0.8);
          // não pula para fora da tela
          const volta = rumoDentro(world, this.x + Math.cos(this.heading) * 90, this.y + Math.sin(this.heading) * 90, 20);
          if (volta != null) this.heading = volta + rand(-0.4, 0.4);
          this.startHop();
        }
      }
      this.walking = v > 0;
      this.x += Math.cos(this.heading) * v * dt;
      this.y += Math.sin(this.heading) * v * dt;
      this.andarPatas(v, dt);
      if (this.leaving && fora(world, this.x, this.y, 60)) this.alive = false;
    }
    // patas no ritmo do passo (até 9 passadas por segundo)
    andarPatas(v, dt) { this.passo += Math.min(9, Math.abs(v) / (this.T.size * 4.4)) * TAU * dt; }
    // indo embora: para a borda mais perto do monitor em que está
    rumoSaida(world) {
      if (this.saida == null) {
        const r = areaPerto(world, this.x, this.y);
        const d = [this.x - r.x, r.x + r.w - this.x, this.y - r.y, r.y + r.h - this.y], i = d.indexOf(Math.min(...d));
        this.saida = [Math.PI, 0, -Math.PI / 2, Math.PI / 2][i];
      }
      return this.saida;
    }
    // decola; com rumo, é fuga: arranca para longe e sobe rápido
    takeoff(rumo) {
      if (this.T.walker) return;
      this.hop = null;
      this.state = 'fly';
      this.st = 0;
      this.z = Math.max(this.z, 4);
      this.zb = this.z;
      this.pouso = null; this.limpeza = null; this.acao = 'parada';
      this.giro = 0; this.pairaT = 0; this.destino = null; this.atraido = null;
      this.cantoT = 0;
      if (rumo != null) {
        this.heading = this.rumo = rumo;
        this.fuga = rand(0.4, 0.8);
        this.vh = this.T.speed * 0.9;
        this.zAlvo = rand(30, 50);
      } else {
        this.vh = this.T.speed * 0.35;
        this.zAlvo = rand(18, 45);
      }
    }

    update(dt, world) {
      this.t += dt;
      this.st += dt;
      this.life -= dt;
      // fora da teia não há o que debater (app.js usa "struggle" como peso sobre a teia)
      if (this.state !== 'web') { this.struggle = 0; this.cede = null; }
      if (this.state === 'caught') return;
      const { W, H } = world;
      if (this.life <= 0 && this.state !== 'web') this.leaving = true;
      this.asasT = Math.max(0, this.asasT - dt);
      this.sustoT = Math.max(0, this.sustoT - dt);
      this.livreT = Math.max(0, this.livreT - dt);
      if (this.type === 'cigarra') this.cantar(dt);
      if (G(this, 'antes', dt, world)) return;
      if (this.state === 'fly' || this.state === 'land') this.perigos(dt, world);
      if (this.state === 'fly') this.voar(dt, world);
      else if (this.state === 'land') {
        if (this.T.walker || this.T.hopper) this.walkGround(dt, world);
        else this.pousado(dt, world);
        // andando, pode esbarrar num fio da teia
        if (this.state === 'land' && (this.walking || this.hop)) this.grudar(world);
        if (this.state === 'land' && !this.T.walker && !this.hop && (this.st > this.landDur || this.leaving)) this.takeoff();
      } else if (this.state === 'web') this.naTeia(dt, world);
      this.x = clamp(this.x, -80, W + 80);
      this.y = clamp(this.y, -80, H + 80);
    }

    // ---------- percepção: a aranha e o ponteiro ----------
    perigos(dt, world) {
      if (this.sustoT > 0 || this.hop) return;
      const vig = (VIGIA[this.type] != null ? VIGIA[this.type] : 0.6) * (this.cantoT > 0 ? 0.35 : 1); // cantando, se distrai
      if (G(this, 'perigos', dt, world)) return;
      for (const s of world.spiders || []) if (s && this.veAranha(dt, s, vig)) return;
      this.vePonteiro(world, vig);
    }
    // A aranha: no salto, conta onde ela vai cair; fora dele, a aproximação (espreitando, devagar,
    // quase não assusta) e o agachar para o bote. Pousado decola para longe; no ar, desvia.
    veAranha(dt, s, vig) {
      const u = s.u || 6;
      if (s.state === 'leap' && s.sd && s.sd.x1 != null) {
        // (a presa do bote reage em onThreat, chamado por spider.js)
        if (this.saltoVisto === s.sd) return false;
        this.saltoVisto = s.sd;
        const d = Math.hypot(this.x - s.sd.x1, this.y - s.sd.y1);
        if (d < 6 * u && this.z < 40 && chance(0.6 * vig + 0.1)) { this.foge(Math.atan2(this.y - s.sd.y1, this.x - s.sd.x1)); return true; }
        return false;
      }
      if (this.state === 'fly' && this.z > 35) return false;
      const dx = this.x - s.x, dy = this.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d > 14 * u || d < 1e-3) { this.alerta = Math.max(0, this.alerta - dt * 0.4); return false; }
      const perto = 1 - d / (14 * u);
      // agachada para o bote, perto: o corpo baixando às vezes é notado
      if (s.state === 'crouch' && d < 8 * u && chance(dt * 1.4 * vig * perto)) { this.foge(Math.atan2(dy, dx)); return true; }
      // vindo na direção dele: quanto mais rápido e mais perto, mais nervoso
      const vem = (s.speed || 0) * Math.cos(angDiff(s.heading, Math.atan2(dy, dx)));
      let k = 0;
      if (vem > 2 * u) k += (vem / (8 * u)) * (s.state === 'stalk' ? 0.35 : 1);
      if (d < 3 * u && Math.abs(s.speed || 0) > 4 * u) k += 3; // colada e se mexendo
      this.alerta = Math.max(0, this.alerta + (k * perto * vig - 0.4) * dt);
      if (this.alerta > this.coragem) { this.foge(Math.atan2(dy, dx)); return true; }
      return false;
    }
    // O ponteiro: vindo rápido e direto, com pouco tempo até chegar, assusta (pousado decola, no ar desvia)
    vePonteiro(world, vig) {
      const c = world.cursor;
      if (!c || !c.present || world.cursorCarry || world.t - c.lastMove > 0.15) return false;
      const dx = this.x - c.x, dy = this.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d > 240 || d < 1e-3) return false;
      const vem = ((c.vx || 0) * dx + (c.vy || 0) * dy) / d; // velocidade de aproximação
      if (vem < 140) return false;
      const tc = Math.max(0, d - 14) / vem; // tempo até o contato
      if (tc > (this.state === 'land' ? 0.35 : 0.25)) return false;
      // distraído, não viu (e não fica sorteando de novo a cada quadro)
      if (!chance(0.35 + 0.6 * vig)) { this.sustoT = 0.4; return false; }
      this.foge(Math.atan2(dy, dx));
      return true;
    }

    // ---------- voo ----------
    voar(dt, world) {
      if (this.pouso) return this.aproximar(dt, world);
      const T = this.T, e = this.estilo;
      this.bater(dt);
      // borda adiante (ou vão entre monitores): rumo de volta. Olha uns 0,25 s à frente.
      const ah = Math.min(0.25 * this.vh, 60);
      let volta = this.leaving ? null : rumoDentro(world, this.x + Math.cos(this.heading) * ah, this.y + Math.sin(this.heading) * ah, 40);
      // atraído pelo brilho da seda: vai até a teia (cada um do seu jeito, como na volta da borda)
      // e, chegando perto, pousa no ponto escolhido
      const a = this.atraido;
      if (a) {
        this.atraidoT -= dt;
        const d = Math.hypot(a.x - this.x, a.y - this.y);
        if (this.atraidoT <= 0 || this.leaving || !world.web) this.atraido = null;
        else if (d < 90 && !this.giro && this.fuga <= 0 && this.comecarPouso(world, [a.x, a.y])) { this.atraido = null; return this.aproximar(dt, world); }
        else if (volta == null) volta = Math.atan2(a.y - this.y, a.x - this.x);
      }
      let v;
      if (this.giro) {
        // curva brusca em andamento
        const p = Math.sign(this.giro) * Math.min(Math.abs(this.giro), this.giroVel * dt);
        this.heading += p; this.giro -= p;
        if (Math.abs(this.giro) < 1e-4) this.giro = 0;
        this.rumo = this.heading;
        v = this.vh;
      } else if (this.fuga > 0) {
        // disparada reta para longe da ameaça
        this.fuga -= dt;
        if (volta != null) this.heading += angDiff(this.heading, volta) * dt * 4;
        v = T.speed * 1.3;
      } else v = this.jeitoDeVoar(dt, world, volta);
      if (this.leaving && !this.giro) this.heading += angDiff(this.heading, this.rumoSaida(world)) * dt * 1.2;
      // acelera rápido (mosca, libélula) ou devagar (borboleta, vaga-lume)
      this.vh += (v - this.vh) * Math.min(1, dt * (ACEL[e] || 4));
      this.x += Math.cos(this.heading) * this.vh * dt;
      this.y += Math.sin(this.heading) * this.vh * dt;
      // altura: a de cruzeiro vai para o alvo (rápido na fuga) e soma o sobe-e-desce do jeito de voar
      this.zb += (this.zAlvo - this.zb) * Math.min(1, dt * (this.fuga > 0 ? 4 : 1.6));
      this.osc += (this.oscila(dt) - this.osc) * Math.min(1, dt * 30);
      this.z = Math.max(0.5, this.zb + this.osc);
      // pousa de vez em quando, depois de uns segundos no ar (perto da teia, às vezes nela)
      const taxa = T.hopper ? 0.35 : POUSA[e] || 0;
      if (!this.leaving && !this.atraido && !this.semPouso && this.fuga <= 0 && !this.giro && this.st > 3 && chance(dt * taxa)) {
        const brilho = this.brilhoDaTeia(world);
        if (brilho) { this.atraido = brilho; this.atraidoT = 3 + Math.hypot(brilho.x - this.x, brilho.y - this.y) / (0.5 * T.speed); }
        else this.comecarPouso(world);
      }
      if (this.grudar(world)) return;
      if (this.leaving && fora(world, this.x, this.y, 60)) this.alive = false;
    }
    // cada jeito de voar mexe no rumo (e na altura-alvo) e devolve a velocidade desejada
    jeitoDeVoar(dt, world, volta) {
      const T = this.T, ex = ESTILOS[this.estilo];
      this.semPouso = false;
      if (ex && ex.voo) { const v = ex.voo.call(this, dt, world, volta); if (v != null) return v; }
      const e = ex && ex.base ? ex.base : this.estilo;
      if (e === 'reta') {
        // retas curtas (0,2–0,8 s) e curvas bruscas de 40° a 120° em ~50 ms; às vezes para no ar
        if (volta != null && Math.abs(angDiff(this.heading, volta)) > 0.6) {
          this.sacada(angDiff(this.heading, volta) + rand(-0.25, 0.25), 0.05);
          this.retaT = rand(0.25, 0.6);
          return this.vh;
        }
        if (this.pairaT > 0) {
          this.pairaT -= dt;
          this.heading += wobble(this.t * 9, this.seed) * dt * 3;
          return T.speed * 0.04;
        }
        this.retaT -= dt;
        if (this.retaT <= 0) {
          const a = volta != null ? angDiff(this.heading, volta) + rand(-0.6, 0.6) : rand(0.7, 2.1) * (chance(0.5) ? 1 : -1);
          this.sacada(a, 0.05);
          this.retaT = rand(0.2, 0.8);
          this.vReta = T.speed * rand(1.0, 1.2);
          if (chance(0.15)) this.pairaT = rand(0.2, 0.6);
          // muda de altura de vez em quando; às vezes passa rente à parede
          if (chance(0.5)) this.zAlvo = chance(0.35) ? rand(5, 16) : rand(16, 50);
        }
        this.heading += wobble(this.t * 2, this.seed) * dt * 0.4;
        return this.vReta;
      }
      if (e === 'paira') {
        // quase parado no ar, à deriva; de vez em quando muda de lugar
        const c = world.cursor;
        const parado = c && c.present && world.t - c.lastMove > 1.2;
        if (!parado) this.ronda = Math.max(0, this.ronda - dt * 0.5);
        if (!this.leaving && parado && this.ronda < 12 && Math.hypot(c.x - this.x, c.y - this.y) < 280) {
          // ronda o ponteiro parado, como quem procura pele quente (até perder o interesse)
          this.ronda += dt;
          const a = this.t * 0.8 + this.seed;
          const [tx, ty] = dentro(world, c.x + Math.cos(a) * 24, c.y + Math.sin(a * 1.4) * 16, 20);
          this.heading += angDiff(this.heading, Math.atan2(ty - this.y, tx - this.x)) * Math.min(1, dt * 3);
          return Math.min(T.speed * 0.6, Math.hypot(tx - this.x, ty - this.y) * 1.5);
        }
        this.retaT -= dt;
        if (this.retaT <= 0) {
          this.retaT = rand(2.5, 7);
          this.mudaT = rand(0.4, 0.9);
          this.heading = (volta != null ? volta : this.heading) + rand(-1.2, 1.2);
          this.zAlvo = rand(8, 40);
        }
        if (volta != null) this.heading += angDiff(this.heading, volta) * dt * 3;
        if (this.mudaT > 0) { this.mudaT -= dt; return T.speed * 0.7; }
        this.heading += wobble(this.t * 0.7, this.seed) * dt * 2.2;
        return T.speed * (0.2 + 0.15 * (0.5 + 0.5 * wobble(this.t * 0.5, this.seed + 3)));
      }
      if (e === 'errante') {
        // mariposa: muda de rumo a cada 0,1–0,3 s; cada batida dá um tranco para a frente
        this.retaT -= dt;
        if (this.retaT <= 0) {
          this.retaT = rand(0.1, 0.3);
          this.rumo = (volta != null ? volta : this.heading) + rand(-0.9, 0.9);
          if (chance(0.3)) this.zAlvo = clamp(this.zAlvo + rand(-14, 14), 6, 55);
        }
        this.heading += angDiff(this.heading, this.rumo) * Math.min(1, dt * 10);
        return T.speed * (0.5 + 0.5 * this.puxo);
      }
      if (e === 'plana') {
        // borboleta: curvas largas; sobe batendo as asas e desce devagar planando, de asas abertas
        this.retaT -= dt;
        if (this.retaT <= 0) { this.retaT = rand(0.4, 1.0); this.rumo = (volta != null ? volta : this.heading) + rand(-1.1, 1.1); }
        this.heading += angDiff(this.heading, this.rumo) * Math.min(1, dt * 2.5);
        if (this.planaT > 0) { this.zAlvo = Math.max(5, this.zAlvo - 10 * dt); return T.speed * 0.8; }
        this.zAlvo = Math.min(55, this.zAlvo + 9 * dt);
        return T.speed * (0.65 + 0.45 * this.puxo);
      }
      if (e === 'decidido') {
        // abelha, gafanhoto: vai reto a um ponto (uma flor), corrigindo pouco; lá, para no ar um instante
        if (this.pairaT > 0) {
          this.pairaT -= dt;
          this.heading += wobble(this.t * 5, this.seed) * dt * 2;
          if (this.pairaT <= 0 && this.querPousar) { this.querPousar = false; this.comecarPouso(world); }
          return T.speed * 0.05;
        }
        if (!this.destino) this.destino = this.escolherDestino(world);
        if (this.atraido) this.destino = [this.atraido.x, this.atraido.y];
        const [tx, ty] = this.destino;
        const d = Math.hypot(tx - this.x, ty - this.y);
        this.heading += clamp(angDiff(this.heading, Math.atan2(ty - this.y, tx - this.x)), -2.2 * dt, 2.2 * dt) + wobble(this.t * 3, this.seed) * dt * 0.35;
        this.destinoT -= dt;
        if (d < 24 || this.destinoT <= 0) {
          this.destino = null;
          this.pairaT = rand(0.3, 1.0);
          this.querPousar = !this.leaving && this.st > 2 && chance(0.35);
        }
        return T.speed * (d < 60 ? 0.45 + 0.55 * d / 60 : 1);
      }
      if (e === 'desajeitado') {
        // joaninha, besouro: lento e meio desajeitado; rumo bambo, perde altura de repente, corpo balança
        this.heading += wobble(this.t * 1.1, this.seed) * dt * 2.5;
        if (chance(dt * 1.2)) this.heading += rand(-0.45, 0.45);
        if (volta != null) this.heading += angDiff(this.heading, volta) * dt * 3;
        if (chance(dt * 0.5)) this.zb -= rand(3, 8);
        this.retaT -= dt;
        if (this.retaT <= 0) { this.retaT = rand(0.6, 1.6); this.zAlvo = rand(8, 40); }
        this.balanco = Math.sin(this.t * 7.5 + this.seed) * 0.16 + Math.sin(this.t * 12.1 + this.seed * 2) * 0.07;
        return T.speed * (0.75 + 0.25 * wobble(this.t * 0.9, this.seed + 5));
      }
      return T.speed;
    }
    // abelha: próximo ponto, mais ou menos à frente; indo embora, para fora da tela
    escolherDestino(world) {
      this.destinoT = 6;
      if (this.leaving) { const s = this.rumoSaida(world); return [this.x + Math.cos(s) * 2000, this.y + Math.sin(s) * 2000]; }
      const a = this.heading + rand(-1.2, 1.2), d = rand(150, 450);
      return dentro(world, this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, 60);
    }
    // batida das asas lentas (mariposa, borboleta) e o empurrão de cada uma ("puxo", 0 a 1)
    bater(dt) {
      const f = BATIDA[this.type];
      if (!f) return;
      if (this.planaT > 0) { this.planaT -= dt; this.puxo = 0; return; } // planando: asas abertas, paradas
      const antes = Math.floor(this.bat);
      this.bat += f * dt;
      if (this.estilo === 'plana' && Math.floor(this.bat) !== antes && --this.batidas <= 0) {
        // fim da série de batidas: plana com as asas abertas (no meio da descida)
        this.batidas = 2 + ((Math.random() * 4) | 0);
        this.planaT = rand(0.3, 0.9);
        this.bat = Math.floor(this.bat) + 0.25;
      }
      // o empurrão vem na descida da asa (primeira metade da batida)
      const p = this.bat % 1;
      this.puxo = p < 0.5 ? Math.sin(p * TAU) : 0;
    }
    // sobe-e-desce de cada jeito de voar (somado à altura de cruzeiro)
    oscila(dt) {
      const ex = ESTILOS[this.estilo];
      if (ex && ex.oscila) return ex.oscila.call(this, dt);
      const e = ex && ex.base ? ex.base : this.estilo;
      switch (e) {
        case 'paira': {
          // mosquito: de 2 a 4 vezes por segundo, a frequência variando devagar
          this.fz = 3 + wobble(this.t * 0.25, this.seed + 9);
          this.fzPh += TAU * this.fz * dt;
          return 3 * Math.sin(this.fzPh);
        }
        case 'errante': case 'plana': {
          // tranco para cima a cada batida (na descida da asa) e um pouco de queda na subida
          if (this.planaT > 0) return 0;
          const p = this.bat % 1, A = e === 'plana' ? 5 : 4;
          return A * (p < 0.45 ? Math.sin((p / 0.45) * Math.PI / 2) : 1 - (p - 0.45) / 0.55);
        }
        case 'desajeitado': return 1.5 * Math.sin(this.t * 5 + this.seed);
        case 'decidido': return 1.2 * Math.sin(this.t * 3 + this.seed);
        default: return 0;
      }
    }

    // ---------- pouso ----------
    // Aproximação: desacelera no próprio rumo enquanto desce, batendo as asas até tocar o chão.
    // Com "alvo", mira aquele ponto (precisa estar perto e quase de frente para ele).
    comecarPouso(world, alvo) {
      const dur = clamp(0.3 + this.z / 55, 0.4, 1.3);
      let v0 = Math.max(this.vh, 10), d;
      if (alvo) {
        d = Math.hypot(alvo[0] - this.x, alvo[1] - this.y);
        const a = Math.atan2(alvo[1] - this.y, alvo[0] - this.x);
        v0 = (2.2 * d) / dur;
        if (Math.abs(angDiff(this.heading, a)) > 0.9 || v0 > this.T.speed * 1.4) return false;
        this.heading = a;
      } else d = (v0 * dur) / 2.2;
      // só pousa dentro da tela (onde vai tocar)
      const tx = this.x + Math.cos(this.heading) * d, ty = this.y + Math.sin(this.heading) * d;
      const [cx, cy] = dentro(world, tx, ty, alvo ? 8 : 25);
      if (Math.abs(cx - tx) > 0.5 || Math.abs(cy - ty) > 0.5) return false;
      this.pouso = { t: 0, dur, v0, z0: this.zb };
      this.giro = 0; this.pairaT = 0; this.fuga = 0;
      return true;
    }
    // A seda reflete ultravioleta e atrai insetos: perto da teia, às vezes o pouso escolhido é nela
    brilhoDaTeia(world) {
      const web = world.web;
      if (!web || !web.randomSilk || !web.hub || !chance(0.4)) return null;
      if (Math.hypot(web.hub.x - this.x, web.hub.y - this.y) > 420) return null;
      return web.randomSilk();
    }
    aproximar(dt, world) {
      const p = this.pouso;
      this.bater(dt);
      p.t += dt;
      const k = Math.min(1, p.t / p.dur);
      this.vh = p.v0 * Math.pow(1 - k, 1.2);
      this.heading += wobble(this.t * 3, this.seed) * dt * 0.3;
      this.x += Math.cos(this.heading) * this.vh * dt;
      this.y += Math.sin(this.heading) * this.vh * dt;
      // desce mais rápido no meio e chega devagar (sem tranco no toque); o sobe-e-desce some
      this.zb = p.z0 * (1 - k * k * (3 - 2 * k));
      this.osc *= Math.max(0, 1 - dt * 6);
      this.z = Math.max(0, this.zb + this.osc * (1 - k));
      if (this.grudar(world)) return;
      if (k >= 1) this.tocar();
    }
    // tocou o chão: para e, um instante depois, dobra as asas
    tocar() {
      this.state = 'land'; this.st = 0;
      this.z = this.zb = 0; this.vh = 0; this.osc = 0; this.pouso = null;
      this.asasT = 0.12;
      const fica = FICA[this.type];
      this.landDur = this.T.hopper ? rand(15, 40) : fica ? rand(fica[0], fica[1]) : rand(4, 14);
      this.acao = 'parada'; this.acaoT = rand(0.3, 1.0); this.limpeza = null;
    }

    // ---------- pousado (quem voa) ----------
    // Fica, anda uns passinhos, gira aos poucos e se limpa; a borboleta abre e fecha as asas.
    pousado(dt, world) {
      if (this.landDur == null) this.landDur = rand(4, 14);
      // pousado por fora (sem a aproximação), ainda no ar: desce batendo as asas
      if (this.z > 0) { this.z = Math.max(0, this.z - dt * 60); this.zb = this.z; this.asasT = Math.max(this.asasT, 0.05); }
      const P = POUSADO[this.type] || QUIETO;
      this.acaoT -= dt;
      this.walking = false;
      if (this.acao === 'anda') {
        // surto curto de caminhada; perto da borda, vira para dentro em vez de sair
        const volta = rumoDentro(world, this.x + Math.cos(this.heading) * 12, this.y + Math.sin(this.heading) * 12, 15);
        if (volta != null) this.girar(angDiff(this.heading, volta));
        else {
          this.vh += (P.v * this.vMul - this.vh) * Math.min(1, dt * 14);
          this.heading += wobble(this.t * 2, this.seed) * dt * 0.8;
          this.x += Math.cos(this.heading) * this.vh * dt;
          this.y += Math.sin(this.heading) * this.vh * dt;
          this.andarPatas(this.vh, dt);
          this.walking = true;
          if (this.acaoT <= 0) this.proxima(P);
        }
      } else if (this.acao === 'gira') {
        // giro em passinhos: um estalo curto (~50 ms) e uma pausa
        if (this.pausaPasso > 0) this.pausaPasso -= dt;
        else {
          if (!this.passoGiro) this.passoGiro = Math.sign(this.giroResta) * Math.min(Math.abs(this.giroResta), rand(0.18, 0.32));
          const r = Math.sign(this.passoGiro) * Math.min(Math.abs(this.passoGiro), 5 * dt);
          this.heading += r; this.passoGiro -= r; this.giroResta -= r;
          this.passo += Math.abs(r) * 7;
          if (Math.abs(this.passoGiro) < 1e-4) { this.passoGiro = 0; this.pausaPasso = rand(0.05, 0.14); }
          if (Math.abs(this.giroResta) < 1e-3) this.proxima(P);
        }
      } else if (this.acaoT <= 0) this.proxima(P);
      if (this.acao !== 'anda') this.vh = 0;
      // borboleta: de vez em quando fecha as asas devagar e torna a abrir
      if (this.type === 'borboleta') {
        if (this.fechaT > 0) { this.fechaT -= dt; this.fecha = Math.sin(Math.PI * clamp(1 - this.fechaT / 1.4, 0, 1)); }
        else { this.fecha = 0; if (chance(dt * 0.25)) this.fechaT = 1.4; }
      }
    }
    girar(a) { this.acao = 'gira'; this.giroResta = a; this.passoGiro = 0; this.pausaPasso = 0; this.vh = 0; }
    // próxima coisa a fazer pousado (depois de limpar a cabeça, quase sempre esfrega as patas da frente)
    proxima(P) {
      const r = Math.random();
      const antes = this.limpeza && this.limpeza.parte;
      this.limpeza = null;
      if (r < P.anda) { this.acao = 'anda'; this.acaoT = rand(0.15, 0.6); this.vMul = rand(0.7, 1.3); }
      else if (r < P.anda + P.gira) this.girar(rand(0.5, 2.4) * (chance(0.5) ? 1 : -1));
      else if (r < P.anda + P.gira + P.limpa || (antes === 'cabeca' && chance(0.6))) {
        const parte = antes === 'cabeca' ? 'frente' : ['frente', 'cabeca', 'asas'][(Math.random() * 3) | 0];
        this.acao = 'limpa'; this.acaoT = rand(0.9, 2.6); this.limpeza = { parte };
      } else { this.acao = 'parada'; this.acaoT = rand(0.4, 2.5); }
    }

    // ---------- cigarra: canto ----------
    // Pousada, canta em surtos de alguns segundos (sobe, zune e para); espantada, solta um chiado.
    cantar(dt) {
      this.grito = Math.max(0, this.grito - dt);
      if (this.state !== 'land' || this.hop || this.z > 0.5) { this.cantoT = 0; return; }
      if (this.cantoT > 0) this.cantoT -= dt;
      else if (this.st > 1.5 && chance(dt * 0.3)) this.cantoDur = this.cantoT = rand(2.5, 6);
    }
    // força do canto agora (0 a 1)
    canto() {
      let k = 0;
      if (this.cantoT > 0) {
        const p = 1 - this.cantoT / this.cantoDur;
        k = Math.min(1, p * 4, (1 - p) * 6) * (0.75 + 0.25 * Math.sin(this.t * 9));
      }
      return Math.max(k, this.grito / 0.8);
    }

    // ---------- teia ----------
    // Encostou num fio da espiral de captura (baixo e a poucos px dele): gruda ali.
    grudar(world) {
      const web = world.web;
      if (!web || !web.nearSilk || this.z >= 10 || this.livreT > 0) return false;
      const q = web.nearSilk(this.x, this.y, 4);
      if (!q) return false;
      this.state = 'web'; this.st = 0;
      this.teia = web; this.fio = q;
      this.hop = null; this.pouso = null; this.giro = 0; this.fuga = 0; this.pairaT = 0;
      this.limpeza = null; this.acao = 'parada'; this.vh = 0; this.walking = false;
      // o tranco de bater na teia: logo começa a se debater
      this.energia = 1; this.surto = 0; this.surtoT = rand(0, 0.12); this.struggle = 0;
      return true;
    }
    // Preso: debate-se em surtos que vão rareando (cansaço), com as asas zumbindo; a cada surto
    // tem uma chance de se soltar (os maiores mais), rasgando o fio.
    naTeia(dt, world) {
      const web = world.web, f = this.fio;
      // a teia sumiu (ou é outra) ou o fio dele arrebentou: está solto
      if (!web || web !== this.teia || !f || web.broken.has(f.i)) return this.soltar();
      // vai para o ponto do fio; a altura cai suave
      const k = Math.min(1, dt * 12);
      this.x += (f.x - this.x) * k; this.y += (f.y - this.y) * k;
      this.z += (1.2 - this.z) * Math.min(1, dt * 5);
      // a aranha chegando faz a teia tremer: ele se agita
      let perigo = 0;
      for (const s of world.spiders || []) {
        if (s && !s.airborne) perigo = Math.max(perigo, 1 - Math.hypot(s.x - this.x, s.y - this.y) / (12 * (s.u || 6)));
      }
      this.energia = Math.max(0, this.energia - dt * 0.012);
      if (this.surto > 0) {
        this.surto -= dt;
        this.energia = Math.max(0, this.energia - dt * 0.06 * this.forca);
        const alvo = this.forca * (0.75 + 0.25 * Math.sin(this.t * 17 + this.seed));
        this.struggle += (alvo - this.struggle) * Math.min(1, dt * 14);
        // no meio do surto, o puxão mais forte: chance de se soltar
        if (!this.tentou && this.surto < this.surtoDur * 0.5) {
          this.tentou = true;
          if (chance(this.chanceDeSoltar())) return this.escapar(world);
        }
        if (this.surto <= 0) this.surtoT = (rand(0.4, 1.6) / (0.25 + this.energia)) * (1 - 0.5 * perigo);
      } else {
        this.struggle += (0 - this.struggle) * Math.min(1, dt * 5);
        this.surtoT -= dt * (1 + 2 * perigo);
        if (this.surtoT <= 0) {
          this.surtoDur = this.surto = rand(0.4, 1.4) * (0.5 + 0.5 * this.energia);
          this.forca = clamp((0.45 + 0.55 * this.energia) * rand(0.8, 1.1) + perigo * 0.3, 0.15, 1);
          this.tentou = false;
        }
      }
      // a teia cede sob o peso (o mesmo campo que a janela da teia desenha): ele desce junto
      this.cede = web.deflect ? web.deflect(this.x, this.y, pesosTeia(world, web)) : null;
    }
    // chance de se soltar a cada surto: os maiores (e os de casca dura) escapam mais; cansado, menos
    chanceDeSoltar() {
      const porte = this.T.size * (this.T.hard ? 1.25 : 1);
      return clamp(0.025 * Math.pow(porte, 2.5) * (0.3 + 0.7 * this.energia), 0, 0.45);
    }
    // soltou-se à força: rasga os fios em que estava preso
    escapar(world) {
      const web = world.web;
      if (web && web.tearNear) web.tearNear(this.x, this.y, 6, 2);
      this.soltar();
    }
    // sai da teia para fora dela: quem voa decola; a formiga cai e corre; o gafanhoto pula
    soltar() {
      const web = this.teia;
      const longe = (web && web.hub ? Math.atan2(this.y - web.hub.y, this.x - web.hub.x) : rand(0, TAU)) + rand(-0.4, 0.4);
      this.teia = null; this.fio = null; this.struggle = 0; this.cede = null;
      this.livreT = 1.2; // tempo para se afastar dos fios sem grudar de novo
      if (this.T.walker) { this.state = 'land'; this.st = 0; this.z = 0; this.panic = 1.5; this.heading = longe; return; }
      if (this.T.hopper) { this.state = 'land'; this.st = 0; this.z = 0; this.heading = longe; this.startHop(1.3); return; }
      this.takeoff(longe);
    }

    draw(ctx) {
      const s = this.T.size * 4;
      const z = this.z;
      const preso = this.state === 'web';
      const luta = preso ? this.struggle : 0;
      // asas batendo: voando, pulando, logo depois de pousar e nos surtos de quem se debate na teia
      const flying = this.state === 'fly' || !!this.hop || this.asasT > 0 || luta > 0.3;
      // tremor de quem se debate: vem da mesma força que faz a teia ceder
      const jx = luta ? Math.sin(this.t * 40) * 1.3 * luta : 0, jy = luta ? Math.cos(this.t * 33) * 0.8 * luta : 0;
      const h = this.heading + (luta ? Math.sin(this.t * 25) * 0.35 * luta : 0) + (this.state === 'fly' ? this.balanco : 0);
      // preso na teia que cedeu sob o peso: desce junto com o fio
      const x = this.x + (preso && this.cede ? this.cede[0] : 0), y = this.y + (preso && this.cede ? this.cede[1] : 0);

      // sombra: mais fraca e mais espalhada quanto mais alto
      const alto = Math.min(1, z / 70), k = 1 + 0.5 * alto;
      ctx.fillStyle = `rgba(0,0,0,${(0.22 * (1 - 0.6 * alto)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx(x, z), sy(y, z), s * 1.1 * k, s * 0.6 * k, h, 0, TAU);
      ctx.fill();

      G(this, 'rastro', ctx, x, y, z, s);

      ctx.save();
      ctx.translate(px(x + jx, z), py(y + jy, z));
      ctx.rotate(h);
      this._h = h;
      // luz vinda de cima/esquerda da tela, trazida para o referencial do inseto
      const lx = -0.6, ly = -0.8;
      this._L = [lx * Math.cos(h) + ly * Math.sin(h), -lx * Math.sin(h) + ly * Math.cos(h)];
      if (this.state === 'caught' && this.st < 1.4) ctx.rotate(Math.sin(this.t * 55) * 0.08 * (1 - this.st / 1.4)); // paralisada
      if (DESENHOS[this.type]) DESENHOS[this.type].call(this, ctx, s, flying);
      else if (this.type === 'mariposa') this.drawMoth(ctx, s, flying);
      else if (this.type === 'mosquito') this.drawMosquito(ctx, s, flying);
      else if (this.type === 'joaninha') this.drawLadybug(ctx, s, flying);
      else if (this.type === 'varejeira') this.drawBlowfly(ctx, s, flying);
      else if (this.type === 'formiga') this.drawAnt(ctx, s, flying);
      else if (this.type === 'abelha') this.drawBee(ctx, s, flying);
      else if (this.type === 'besouro') this.drawBeetle(ctx, s, flying);
      else if (this.type === 'gafanhoto') this.drawHopper(ctx, s, flying);
      else if (this.type === 'borboleta') this.drawButterfly(ctx, s, flying);
      else if (this.type === 'cigarra') this.drawCicada(ctx, s, flying);
      else this.drawFly(ctx, s, flying);
      ctx.restore();
    }

    // ---------- desenho (cabeça para +x; s = tamanho em px) ----------
    // A luz vem sempre de cima/esquerda da tela: this._L é essa direção no referencial do inseto.

    drawFly(ctx, s, flying) {
      const L = this._L;
      const lp = flying ? null : this.poseLimpeza();
      const pernas = this.mov({ cor: '#121212', comp: 0.68, w: 0.075, abre: flying ? 0.6 : 1, alvo: lp && lp.alvo });
      this.legs6(ctx, s, pernas);
      oval(ctx, -s * 0.52, 0, s * 0.6, s * 0.43, 0, ['#9a9890', '#55534e', '#262522'], L, 0.25);
      ctx.fillStyle = 'rgba(25,24,22,0.55)';
      for (const [x, y] of [[-0.35, -0.2], [-0.62, 0.18], [-0.8, -0.15], [-0.45, 0.22]]) { ctx.beginPath(); ctx.ellipse(x * s, y * s, s * 0.11, s * 0.09, 0, 0, TAU); ctx.fill(); }
      oval(ctx, s * 0.12, 0, s * 0.36, s * 0.34, 0, ['#a8a59c', '#6b6862', '#34322e'], L, 0.2);
      ctx.strokeStyle = 'rgba(20,20,18,0.7)'; ctx.lineWidth = Math.max(0.4, s * 0.06);
      for (const y of [-0.17, -0.06, 0.06, 0.17]) { ctx.beginPath(); ctx.moveTo(-0.12 * s, y * s); ctx.lineTo(0.4 * s, y * s * 0.8); ctx.stroke(); }
      cerdas(ctx, s, this.seed, 10, [-0.8, 0.35], 0.4, '#141414');
      this.comCabeca(ctx, s, lp, () => this.headFly(ctx, s, '#2a2826', '#8e2416', L));
      this.wings2(ctx, s, flying, { x: -0.05, comp: 1.05, larg: 0.42, fold: 0.32 + (lp ? lp.abre : 0), tinta: 'rgba(205,215,228,', veia: 'rgba(90,80,60,0.45)', hz: 90 });
      this.patasPorCima(ctx, s, pernas, lp);
    }

    drawBlowfly(ctx, s, flying) {
      const L = this._L;
      const lp = flying ? null : this.poseLimpeza();
      const pernas = this.mov({ cor: '#101010', comp: 0.68, w: 0.075, abre: flying ? 0.6 : 1, alvo: lp && lp.alvo });
      this.legs6(ctx, s, pernas);
      oval(ctx, -s * 0.52, 0, s * 0.62, s * 0.46, 0, ['#c8ffe6', '#2fa36a', '#0b3d2a'], L, 0.55);
      ctx.strokeStyle = 'rgba(10,50,35,0.45)'; ctx.lineWidth = Math.max(0.35, s * 0.035);
      for (const x of [-0.3, -0.55, -0.8]) { ctx.beginPath(); ctx.ellipse(x * s, 0, s * 0.06, s * 0.4, 0, -1.3, 1.3); ctx.stroke(); }
      oval(ctx, s * 0.12, 0, s * 0.38, s * 0.36, 0, ['#b8f5ff', '#2d8f86', '#0d3a3a'], L, 0.45);
      cerdas(ctx, s, this.seed, 14, [-0.9, 0.4], 0.45, '#0a1410');
      this.comCabeca(ctx, s, lp, () => this.headFly(ctx, s, '#1d3330', '#a8241a', L));
      this.wings2(ctx, s, flying, { x: -0.05, comp: 1.08, larg: 0.44, fold: 0.3 + (lp ? lp.abre : 0), tinta: 'rgba(210,222,232,', veia: 'rgba(80,70,50,0.5)', hz: 95 });
      this.patasPorCima(ctx, s, pernas, lp);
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
      const m = this.mov({});
      // "para baixo" (menos altura) no referencial do inseto: para onde as patas penduradas caem na tela
      const h = this._h || 0;
      const qx = -U.PROJ_X * Math.cos(h) - U.PROJ_Y * Math.sin(h), qy = U.PROJ_X * Math.sin(h) - U.PROJ_Y * Math.cos(h);
      ctx.strokeStyle = '#2b2622'; ctx.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        const x0 = i * s * 0.16, y0 = side * s * 0.08;
        let x1, y1, x2, y2;
        if (flying && i === -1) {
          // em voo, as de trás ficam penduradas: compridas, para trás e caídas, balançando
          const bal = Math.sin(this.t * 5 + side) * 0.1;
          const a1 = side * (Math.PI / 2 + 1.05) + bal;
          x1 = x0 + Math.cos(a1) * s * 0.85; y1 = y0 + Math.sin(a1) * s * 0.85;
          const a2 = Math.PI + side * 0.12 + bal, cai = s * 1.3;
          x2 = x1 + Math.cos(a2) * s * 1.2 + qx * cai; y2 = y1 + Math.sin(a2) * s * 1.2 + qy * cai;
        } else {
          const tripe = (i + (side > 0 ? 1 : 0) + 2) % 2 === 0;
          const ph = m.anda ? Math.sin(m.fase + (tripe ? 0 : Math.PI)) * (m.amp || 0.3) * 0.8 : 0;
          const a = side * (Math.PI / 2 - i * 0.75 + ph), k = flying ? 0.75 : 1;
          x1 = x0 + Math.cos(a) * s * 0.9 * k; y1 = y0 + Math.sin(a) * s * 0.9 * k;
          x2 = x1 + Math.cos(a - side * i * 0.5) * s * 1.3 * k - i * s * 0.25; y2 = y1 + side * s * 0.55 * k;
        }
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
      const pernas = this.mov({ cor: '#24100a', comp: 1.0, w: 0.075, base: [0.05, 0.12], gap: 0.13 });
      const anda = !!pernas.anda;
      this.legs6(ctx, s, pernas);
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
      if (!flying) this.legs6(ctx, s, this.mov({ cor: '#0d0d0d', comp: 0.48, w: 0.08 }));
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
      const lp = flying ? null : this.poseLimpeza();
      const pernas = this.mov({ cor: '#1a120a', comp: 0.62, w: 0.085, alvo: lp && lp.alvo });
      if (!flying) this.legs6(ctx, s, pernas);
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
      this.comCabeca(ctx, s, lp, () => {
        oval(ctx, s * 0.52, 0, s * 0.17, s * 0.22, 0, ['#4a3a28', '#1c140c', '#080503'], L, 0.25);
        for (const side of [-1, 1]) oval(ctx, s * 0.54, side * s * 0.13, s * 0.1, s * 0.07, side * 0.3, ['#6a5a48', '#2a221a', '#0a0805'], L, 0.5);
        ctx.strokeStyle = '#1a120a'; ctx.lineWidth = Math.max(0.35, s * 0.04);
        for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.66, side * s * 0.06); ctx.lineTo(s * 0.86, side * s * 0.12); ctx.lineTo(s * 1.02, side * s * 0.32); ctx.stroke(); }
      }, 0.38);
      this.wings2(ctx, s, flying, { x: 0.05, comp: 1.0, larg: 0.34, fold: 0.24 + (lp ? lp.abre : 0), tinta: 'rgba(220,228,238,', veia: 'rgba(80,60,30,0.55)', hz: 110, pares: 2 });
      this.patasPorCima(ctx, s, pernas, lp);
    }

    drawBeetle(ctx, s, flying) {
      const L = this._L;
      if (!flying) this.legs6(ctx, s, this.mov({ cor: '#0c120e', comp: 0.72, w: 0.1, base: [0.18, 0.15] }));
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
      // largura que a asa mostra vista de cima: no ar, ao longo da batida (juntas no alto, abertas
      // embaixo; planando, abertas e um pouco erguidas); pousada, abertas, fechando de vez em quando
      const ab = flying ? Math.max(0.18, Math.cos(0.55 + 0.8 * Math.cos(TAU * this.faseAsa()))) : 1 - 0.08 * 0.82 - 0.7 * this.fecha;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side * ab);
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

    drawMoth(ctx, s, flying) {
      const L = this._L;
      // batida lenta e visível: a largura da asa vista de cima acompanha a fase do voo
      const ab = flying ? Math.max(0.35, Math.cos(0.2 + 0.95 * Math.cos(TAU * this.faseAsa()))) : 1;
      if (!flying) {
        for (const side of [1, -1]) { ctx.save(); ctx.scale(1, side); asaMariposa(ctx, s, this.seed, true); ctx.restore(); }
      } else {
        for (const side of [-1, 1]) { ctx.save(); ctx.scale(1, side * ab); asaMariposa(ctx, s, this.seed, false); ctx.restore(); }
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

    // cigarra: cabeça larga com os olhos nas pontas, tórax verde desenhado, asas transparentes de
    // nervuras verdes em telhado, bem mais longas que o corpo. Cantando: ondas saindo do abdômen e o
    // corpo vibrando.
    drawCicada(ctx, s, flying) {
      const L = this._L;
      const k = this.canto();
      if (k > 0.02) this.ondasCanto(ctx, s, k);
      ctx.save();
      if (k > 0.02) ctx.translate(Math.sin(this.t * 95) * s * 0.015 * k, Math.cos(this.t * 83) * s * 0.012 * k);
      if (!flying) this.legs6(ctx, s, this.mov({ cor: '#3a3a22', comp: 0.55, w: 0.085, base: [0.18, 0.14] }));
      const ab = 1 + 0.05 * k * Math.sin(this.t * 40);
      oval(ctx, -s * 0.42, 0, s * 0.6 * ab, s * 0.34, 0, ['#8a8a6a', '#3a3a2a', '#12120c'], L, 0.25);
      ctx.strokeStyle = 'rgba(210,210,175,0.4)'; ctx.lineWidth = Math.max(0.3, s * 0.03);
      for (const x of [-0.22, -0.4, -0.58, -0.76]) { ctx.beginPath(); ctx.ellipse(x * s, 0, s * 0.05, s * 0.3 * (1 - Math.abs(x + 0.42) * 0.7), 0, -1.3, 1.3); ctx.stroke(); }
      oval(ctx, s * 0.14, 0, s * 0.3, s * 0.38, 0, ['#cfe69a', '#6a8a3a', '#22300e'], L, 0.3);
      ctx.fillStyle = 'rgba(22,30,10,0.75)';
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.14, side * s * 0.13, s * 0.15, s * 0.055, side * 0.5, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(-s * 0.12, 0); ctx.lineTo(-s * 0.02, -s * 0.1); ctx.lineTo(s * 0.06, 0); ctx.lineTo(-s * 0.02, s * 0.1); ctx.closePath(); ctx.fill();
      oval(ctx, s * 0.48, 0, s * 0.13, s * 0.36, 0, ['#b4d080', '#4a6a2a', '#16200a'], L, 0.25);
      for (const side of [-1, 1]) oval(ctx, s * 0.5, side * s * 0.38, s * 0.1, s * 0.09, 0, ['#f0b8a6', '#8a2a1a', '#2a0805'], L, 0.6);
      ctx.fillStyle = '#e05a3a';
      for (const y of [-0.07, 0, 0.07]) { ctx.beginPath(); ctx.arc(s * 0.5, y * s, s * 0.02, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#2a3018'; ctx.lineWidth = Math.max(0.3, s * 0.025);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.58, side * s * 0.2); ctx.lineTo(s * 0.72, side * s * 0.3); ctx.stroke(); }
      if (flying) this.wings2(ctx, s, true, { x: 0.1, comp: 1.55, larg: 0.4, tinta: 'rgba(225,238,225,', veia: 'rgba(60,90,40,0.6)', hz: 75 });
      else for (const side of [-1, 1]) {
        membrana(ctx, s, 0.2, side * 0.08, 1.55, 0.36, Math.PI - side * 0.17, 'rgba(210,232,214,', 'rgba(40,66,26,0.75)', 4);
        // nervura grossa da borda da frente, verde-escura (a marca da cigarra)
        ctx.save(); ctx.translate(0.2 * s, side * 0.08 * s); ctx.rotate(Math.PI - side * 0.17);
        ctx.strokeStyle = 'rgba(40,70,25,0.85)'; ctx.lineWidth = Math.max(0.5, s * 0.045);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(1.55 * s * 0.3, -0.36 * s * 0.9, 1.55 * s * 0.85, -0.36 * s * 0.75, 1.55 * s, -0.36 * s * 0.1); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    // ondas do canto: arcos saindo dos dois lados do abdômen, sumindo ao se afastar
    ondasCanto(ctx, s, k) {
      ctx.save(); ctx.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const f = (this.t * 1.6 + i / 3) % 1;
        const r = s * (0.75 + f * 2);
        const a = k * (1 - f);
        const ini = side * Math.PI / 2 - 0.55, fim = side * Math.PI / 2 + 0.55;
        ctx.strokeStyle = `rgba(255,255,235,${(0.35 * a).toFixed(3)})`; ctx.lineWidth = Math.max(1.4, s * 0.12) * (1 - f * 0.4);
        ctx.beginPath(); ctx.arc(-s * 0.3, 0, r, ini, fim); ctx.stroke();
        ctx.strokeStyle = `rgba(55,66,36,${(0.8 * a).toFixed(3)})`; ctx.lineWidth = Math.max(0.8, s * 0.065) * (1 - f * 0.4);
        ctx.beginPath(); ctx.arc(-s * 0.3, 0, r, ini, fim); ctx.stroke();
      }
      ctx.restore();
    }

    // ---------- partes comuns ----------
    // 6 patas articuladas (fêmur, tíbia, tarso), afinando. anda = mexe em tripé (fase o.fase, amplitude o.amp).
    // o.alvo(side, i) põe a ponta da pata num ponto (limpeza), com o joelho dobrando para fora;
    // o.so(side, i) desenha só essas patas e o.semFemur pula o fêmur (a parte que passa por cima do corpo)
    legs6(ctx, s, o) {
      const comp = o.comp || 1, abre = o.abre || 1, w = o.w || 0.07;
      const by = (o.base || [0.12, 0.1])[1];
      const gap = o.gap || 0.16;
      const fase = o.fase != null ? o.fase : this.t * 16, amp = o.amp || 0.3;
      ctx.strokeStyle = o.cor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
        if (o.so && !o.so(side, i)) continue;
        const x0 = i * s * gap, y0 = side * by * s;
        const fem = s * 0.42 * comp * abre, tib = s * 0.5 * comp * abre, tar = s * 0.22 * comp * abre;
        const alvo = o.alvo && o.alvo(side, i);
        let x1, y1, x2, y2, x3, y3;
        if (alvo) {
          // dois ossos até a ponta (fêmur; tíbia e tarso juntos), o joelho para o lado de fora
          const b2 = tib + tar;
          const dx = alvo[0] * s - x0, dy = alvo[1] * s - y0;
          const d = clamp(Math.hypot(dx, dy), Math.abs(fem - b2) + 0.01, fem + b2 - 0.01);
          const base = Math.atan2(dy, dx);
          const A = Math.acos(clamp((fem * fem + d * d - b2 * b2) / (2 * fem * d), -1, 1));
          const a1 = Math.sin(base + A) * side > Math.sin(base - A) * side ? base + A : base - A;
          x1 = x0 + Math.cos(a1) * fem; y1 = y0 + Math.sin(a1) * fem;
          x3 = x0 + Math.cos(base) * d; y3 = y0 + Math.sin(base) * d;
          x2 = x1 + (x3 - x1) * (tib / b2); y2 = y1 + (y3 - y1) * (tib / b2);
        } else {
          const tripe = (i + (side > 0 ? 1 : 0) + 2) % 2 === 0;
          const ph = o.anda ? Math.sin(fase + (tripe ? 0 : Math.PI)) * amp : 0;
          const a = side * (Math.PI / 2 - i * 0.8 + ph);
          x1 = x0 + Math.cos(a) * fem; y1 = y0 + Math.sin(a) * fem;
          const a2 = a + side * (i * 0.55 - 0.15);
          x2 = x1 + Math.cos(a2) * tib; y2 = y1 + Math.sin(a2) * tib;
          const a3 = a2 + side * i * 0.3;
          x3 = x2 + Math.cos(a3) * tar; y3 = y2 + Math.sin(a3) * tar;
        }
        if (!o.semFemur) { ctx.lineWidth = Math.max(0.4, s * w); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
        ctx.lineWidth = Math.max(0.35, s * w * 0.75); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.lineWidth = Math.max(0.3, s * w * 0.5); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
      }
    }
    // patas agora: andando (no ritmo do passo), se debatendo na teia ou paradas
    mov(o) {
      if (this.state === 'web' && this.struggle > 0.12) { o.anda = true; o.fase = this.t * 26; o.amp = 0.25 + 0.35 * this.struggle; }
      else if (this.state === 'land' && (this.walking || this.acao === 'gira')) { o.anda = true; o.fase = this.passo; }
      return o;
    }
    // Limpeza (mosca, abelha): onde vão as pontas das patas, que par passa por cima do corpo
    // ("cima": 1 as da frente, −1 as de trás), a cabeça inclinando e as asas abrindo um pouco
    poseLimpeza() {
      const lp = this.state === 'land' && this.limpeza;
      if (!lp) return null;
      const t = this.t;
      if (lp.parte === 'frente') {
        // esfrega as patas da frente uma na outra, diante da cabeça
        const q = t * TAU * 6;
        return { cima: null, abre: 0, inclina: 0, alvo: (side, i) => (i === 1 ? [0.84 + 0.06 * Math.sin(q + (side > 0 ? 0 : Math.PI)), side * 0.025] : null) };
      }
      if (lp.parte === 'cabeca') {
        // passa as patas da frente por cima da cabeça e dos olhos, virando a cabeça
        const q = t * TAU * 3;
        return { cima: 1, abre: 0, inclina: Math.sin(t * 9) * 0.18, alvo: (side, i) => (i === 1 ? [0.5 + 0.12 * Math.cos(q + side * 0.6), side * (0.12 + 0.07 * Math.sin(q))] : null) };
      }
      // passa as patas de trás por cima das asas, que se abrem um pouco
      const u = 0.5 + 0.5 * Math.sin(t * TAU * 3.5);
      return { cima: -1, abre: 0.14, inclina: 0, alvo: (side, i) => (i === -1 ? [-0.45 - 0.42 * u, side * (0.18 + 0.13 * u)] : null) };
    }
    // desenha a cabeça girada em torno do pescoço (limpando)
    comCabeca(ctx, s, lp, desenha, pescoco = 0.36) {
      const a = lp ? lp.inclina : 0;
      if (!a) { desenha(); return; }
      ctx.save(); ctx.translate(s * pescoco, 0); ctx.rotate(a); ctx.translate(-s * pescoco, 0);
      desenha();
      ctx.restore();
    }
    // segunda passada das patas que vão por cima do corpo (limpando a cabeça ou as asas)
    patasPorCima(ctx, s, pernas, lp) {
      if (!lp || lp.cima == null) return;
      this.legs6(ctx, s, Object.assign({}, pernas, { so: (side, i) => i === lp.cima, semFemur: true }));
    }
    // fase da batida das asas lentas (em batidas): no ar, a do voo; preso na teia, batendo aflito
    faseAsa() { return this.state === 'web' ? this.t * 6 : this.bat; }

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
  Insect.nutricao = nutricao;
  // módulos extras
  Insect.ext = ext;
  Insect.ESTILOS = ESTILOS;
  Insect.DESENHOS = DESENHOS;
  Insect.GANCHOS = GANCHOS;
  Insect.tabelas = { NOITE, VOO, POUSA, ACEL, BATIDA, VIGIA, POUSADO, FICA };
  Insect.desenho = { oval, pata, membrana, leque, cerdas, pelos, asaBorboleta, asaMariposa };
  Insect.areas = { areas, dentro, areaPerto, fora, rumoDentro };
  // def: { tipo, ordem (posição), noite, voo, pousa, acel, batida, vigia, pousado, fica, estilo, desenho, ganchos }
  Insect.registrar = function (k, def) {
    TYPES[k] = def.tipo;
    if (!ORDEM.includes(k)) ORDEM.splice(def.ordem != null ? def.ordem : ORDEM.length, 0, k);
    if (def.noite != null) NOITE[k] = def.noite;
    if (def.voo) VOO[k] = def.voo;
    if (def.estilo) { ESTILOS[def.voo] = def.estilo; if (def.pousa != null) POUSA[def.voo] = def.pousa; if (def.acel != null) ACEL[def.voo] = def.acel; }
    if (def.batida != null) BATIDA[k] = def.batida;
    if (def.vigia != null) VIGIA[k] = def.vigia;
    if (def.pousado) POUSADO[k] = def.pousado;
    if (def.fica) FICA[k] = def.fica;
    if (def.desenho) DESENHOS[k] = def.desenho;
    if (def.ganchos) GANCHOS[k] = def.ganchos;
  };
  Insect.pickType = pickType;
  Insect.drawKind = drawKind;
  Insect.applyPity = applyPity;
  window.Insect = Insect;
})();
