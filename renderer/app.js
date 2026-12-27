// Loop principal: entradas (cursor, teclado, tela), mundo, desenho e persistência.
// Sem Electron (abrindo index.html no navegador) roda em modo demonstração.
(function () {
  const api = window.aracne || null;
  const demo = !api;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let dpr = 1;

  const world = {
    t: 0, W: innerWidth, H: innerHeight,
    cursor: { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, lastMove: -99, present: false },
    insects: [], spiders: [], web: null,
    webEnabled: true, huntCursor: true,
    settings: {},
    // brincar com o ponteiro quando o PC está ocioso
    playCursor: true, playIdle: 120, idleSec: 0,
    cursorCarry: false, pressing: false, screenBusyT: -999,
    setCursor: null,
    // áreas de trabalho válidas (uma por monitor) e o monitor principal, em coordenadas do mundo
    rects: [{ x: 0, y: 0, w: innerWidth, h: innerHeight }],
    primary: { x: 0, y: 0, w: innerWidth, h: innerHeight },
  };
  // mantém um ponto dentro das áreas válidas; na costura entre dois monitores não há margem
  world.clampPoint = (x, y, m) => {
    const rs = world.rects;
    for (const r of rs) {
      if (x >= r.x + m && x <= r.x + r.w - m && y >= r.y + m && y <= r.y + r.h - m) return [x, y];
    }
    // dentro de um monitor mas perto da borda que encosta em outro: pode passar
    const inside = rs.filter((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (inside.length && rs.some((r) => !inside.includes(r) && x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m)) return [x, y];
    let best = [x, y], bd = Infinity;
    for (const r of rs) {
      const cx = U.clamp(x, r.x + m, r.x + r.w - m), cy = U.clamp(y, r.y + m, r.y + r.h - m);
      const d = (cx - x) ** 2 + (cy - y) ** 2;
      if (d < bd) { bd = d; best = [cx, cy]; }
    }
    return best;
  };
  function setArea(a) {
    world.W = a.w; world.H = a.h;
    world.rects = a.rects && a.rects.length ? a.rects : [{ x: 0, y: 0, w: a.w, h: a.h }];
    world.primary = a.primary || world.rects[0];
  }
  // textos (pt/en): o app informa o idioma do sistema; no demo, o do navegador
  let T = window.I18N ? I18N.make(I18N.pick(navigator.language)) : (k) => k;
  let localeAtual = window.I18N ? I18N.localeDe(I18N.pick(navigator.language)) : undefined;
  let lastSetCursor = null;
  let cursorHideT = -1; // > -1: o ponteiro do sistema está escondido enquanto ela o morde
  let fakeCursor = null; // demo: o navegador não move o ponteiro de verdade, então desenhamos um
  let lastUserT = 0;
  let spider = null;
  // próximo inseto que aparece sozinho (segundos do relógio do mundo)
  let nextBugT = 0;
  let lastInputT = -99;
  let showStatus = false;
  let hidden = false;

  // No app, a janela é pequena e acompanha a aranha: uma janela transparente do tamanho da
  // tela inteira custa muita CPU para o Windows compor a cada quadro. O mundo continua nas
  // coordenadas da área de trabalho; "off" é onde a janela está dentro dela.
  const smallWin = !!api;
  const off = { x: 0, y: 0 };
  let winRect = null;
  const toWorld = (e) => [e.clientX + off.x, e.clientY + off.y];

  function resize() {
    dpr = window.devicePixelRatio || 1;
    if (!smallWin) setArea({ w: innerWidth, h: innerHeight });
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
  }

  // retângulo da janela: tudo que precisa ser desenhado (aranha, insetos, caixa de informações),
  // com folga; o tamanho muda em degraus (redimensionar apaga a tela), a posição acompanha 1 px por vez
  const WIN_PAD = 96, WIN_STEP = 128, DRAG_WIN = 768;
  let rapidoAte = 0;
  function updateWinRect() {
    const b = spider.bounds();
    let { x0, y0, x1, y1 } = b;
    const st = spider.state;
    // salto: a janela já cobre o caminho todo e não se move durante o pulo
    if (st === 'leap' && spider.sd.x1 != null) {
      const p = 14 * spider.u;
      x0 = Math.min(x0, spider.sd.x0 - p, spider.sd.x1 - p); x1 = Math.max(x1, spider.sd.x0 + p, spider.sd.x1 + p);
      y0 = Math.min(y0, spider.sd.y0 - p, spider.sd.y1 - p); y1 = Math.max(y1, spider.sd.y0 + p, spider.sd.y1 + p);
    }
    // arrastando (ou caindo): janela grande e parada, que só pula quando ela chega perto da borda.
    // (cobrir o monitor inteiro pesava demais: janela transparente enorme redesenhada 60×/s)
    if (st === 'carried' || st === 'fall' || dragging) rapidoAte = world.t + 1.2;
    if (world.t < rapidoAte) {
      const R = spider.rectHere(world);
      const w = Math.min(DRAG_WIN, R.w), h = Math.min(DRAG_WIN, R.h);
      const m = 64;
      const dentro = winRect && winRect.w === w && winRect.h === h &&
        x0 >= winRect.x + m && x1 <= winRect.x + w - m && y0 >= winRect.y + m && y1 <= winRect.y + h - m;
      if (!dentro) {
        const x = Math.round(U.clamp((x0 + x1) / 2 - w / 2, R.x, R.x + R.w - w));
        const y = Math.round(U.clamp((y0 + y1) / 2 - h / 2, R.y, R.y + R.h - h));
        winRect = { x, y, w, h };
        off.x = x; off.y = y;
        // espera a janela mudar de lugar antes de desenhar nela (senão aparece um "fantasma")
        if (api.setWinRectNow) api.setWinRectNow(winRect); else api.setWinRect(winRect);
      }
      return;
    }
    // insetos têm janelinhas próprias; aqui só o que está nas quelíceras dela
    for (const ins of world.insects) {
      if (!ins.alive || !naJanelaDela(ins)) continue;
      x0 = Math.min(x0, ins.x - 24); x1 = Math.max(x1, ins.x + 24);
      y0 = Math.min(y0, ins.y - (ins.z || 0) * 0.3 - 24); y1 = Math.max(y1, ins.y + (ins.z || 0) * 0.75 + 24);
    }
    // bote chegando: a janela já se abre até onde ela vai pousar, enquanto ela ainda está agachada
    // (abrir no meio do salto fazia a janela pular de lugar justo no bote)
    if (st === 'crouch' && spider.sd.prey && spider.preyValid(spider.sd.prey, world)) {
      const [tx, ty] = spider.preyPos(spider.sd.prey, world);
      const p = 6 * spider.u;
      x0 = Math.min(x0, tx - p); x1 = Math.max(x1, tx + p); y0 = Math.min(y0, ty - p); y1 = Math.max(y1, ty + p);
    }
    if (showStatus) y1 += 70;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(world.W, x1); y1 = Math.min(world.H, y1);
    const size = (need, cur, max) => {
      if (cur && need <= cur && cur - need < WIN_STEP * 2) return cur;
      return Math.min(max, Math.ceil(need / WIN_STEP) * WIN_STEP);
    };
    const w = size(x1 - x0 + WIN_PAD * 2, winRect && winRect.w, world.W);
    const h = size(y1 - y0 + WIN_PAD * 2, winRect && winRect.h, world.H);
    // zona morta: a janela só anda quando o desenho chega perto da borda dela (nada de vaivém
    // de 1 px a cada passo das pernas); aí é empurrada só o necessário
    const M = 24;
    let x, y;
    if (winRect && winRect.w === w && winRect.h === h) {
      if (x0 >= winRect.x + M && x1 <= winRect.x + w - M && y0 >= winRect.y + M && y1 <= winRect.y + h - M) return;
      x = winRect.x; y = winRect.y;
      if (x0 < x + M) x = x0 - M; else if (x1 > x + w - M) x = x1 - w + M;
      if (y0 < y + M) y = y0 - M; else if (y1 > y + h - M) y = y1 - h + M;
    } else {
      x = (x0 + x1) / 2 - w / 2;
      y = (y0 + y1) / 2 - h / 2;
    }
    x = alinhar(U.clamp(x, 0, world.W - w));
    y = alinhar(U.clamp(y, 0, world.H - h));
    if (winRect && x === winRect.x && y === winRect.y && w === winRect.w && h === winRect.h) return;
    const pulo = !winRect || w !== winRect.w || h !== winRect.h || Math.abs(x - winRect.x) > 8 || Math.abs(y - winRect.y) > 8;
    winRect = { x, y, w, h };
    off.x = x; off.y = y;
    // pulo grande (ou mudou de tamanho): espera a janela ir para o lugar antes de desenhar nela
    // (senão aparece um "fantasma" deslocado por um quadro); passinhos vão sem esperar
    if (pulo && api.setWinRectNow) api.setWinRectNow(winRect); else api.setWinRect(winRect);
  }
  // posição da janela em passos que caem em pixel físico inteiro (com escala de 125%, de 4 em 4):
  // senão o Windows arredonda a posição e o desenho "treme" menos de um pixel para lá e para cá
  function alinhar(v) {
    let k = 1;
    while (k < 8 && Math.abs(k * dpr - Math.round(k * dpr)) > 0.01) k++;
    return Math.round(v / k) * k;
  }

  // ---------- janelinhas dos insetos ----------
  // Cada inseto tem uma janela transparente pequena que o acompanha (aberta com window.open: fica
  // no mesmo processo e desenhamos nela direto, sem mandar nada pelo processo principal).
  const naJanelaDela = (ins) => ins.state === 'caught';
  const bugWins = new Map(); // inseto -> { name, w, canvas, g, rect }
  let bugSeq = 0;
  function abrirJanelaInseto() {
    const name = 'bug-' + (++bugSeq);
    let w = null;
    try { w = window.open('about:blank', name); } catch { w = null; }
    if (!w) return null;
    const d = w.document;
    d.documentElement.style.background = 'transparent';
    d.body.style.cssText = 'margin:0;overflow:hidden;background:transparent';
    const canvas = d.createElement('canvas');
    canvas.style.cssText = 'position:absolute;left:0;top:0';
    d.body.appendChild(canvas);
    return { name, w, canvas, g: canvas.getContext('2d'), rect: null };
  }
  // retângulo que o inseto ocupa (corpo, asas e a sombra, que se afasta com a altura)
  function caixaInseto(ins) {
    const z = ins.z || 0, a = 30;
    const bx = U.px(ins.x, z), by = U.py(ins.y, z), hx = U.sx(ins.x, z), hy = U.sy(ins.y, z);
    return { x0: Math.min(bx, hx) - a, x1: Math.max(bx, hx) + a, y0: Math.min(by, hy) - a, y1: Math.max(by, hy) + a };
  }
  function syncBugWindows() {
    if (!smallWin) return;
    const vivos = new Set();
    if (spider && !hidden) {
      for (const ins of world.insects) {
        if (!ins.alive || naJanelaDela(ins)) continue;
        let b = bugWins.get(ins);
        if (!b) { b = abrirJanelaInseto(); if (!b) continue; bugWins.set(ins, b); }
        vivos.add(ins);
        const c = caixaInseto(ins);
        const w = Math.ceil((c.x1 - c.x0) / 16) * 16, h = Math.ceil((c.y1 - c.y0) / 16) * 16;
        const x = Math.round((c.x0 + c.x1) / 2 - w / 2), y = Math.round((c.y0 + c.y1) / 2 - h / 2);
        const g = prepararJanela(b, x, y, w, h);
        ins.draw(g);
      }
      // peles velhas: janelinhas paradas no lugar da muda (a dela anda junto com ela e as cortaria)
      for (const e of spider.exuviae) {
        if (!e.img) continue;
        let b = bugWins.get(e);
        if (!b) { b = abrirJanelaInseto(); if (!b) continue; bugWins.set(e, b); }
        vivos.add(e);
        const W = e.img.canvas.width, x = Math.round(e.x - e.img.ox), y = Math.round(e.y - e.img.oy);
        const g = prepararJanela(b, x, y, W, W);
        g.globalAlpha = Math.min(1, e.life / 8); // esmaece nos últimos segundos
        g.drawImage(e.img.canvas, e.x - e.img.ox, e.y - e.img.oy);
        g.globalAlpha = 1;
      }
    }
    for (const [obj, b] of bugWins) {
      if (vivos.has(obj)) continue;
      try { b.w.close(); } catch { /* já fechou */ }
      bugWins.delete(obj);
    }
  }
  // posiciona/dimensiona uma janelinha e devolve o contexto já limpo, em coordenadas do mundo
  function prepararJanela(b, x, y, w, h) {
    const r = b.rect;
    // acompanha a cada quadro (janela pequena: mover é barato e o descompasso é de poucos px)
    if (!r || r.x !== x || r.y !== y || r.w !== w || r.h !== h) { b.rect = { x, y, w, h }; api.bugRect(b.name, b.rect); }
    const k = b.w.devicePixelRatio || 1;
    const W = Math.round(w * k), H = Math.round(h * k);
    if (b.canvas.width !== W || b.canvas.height !== H) {
      b.canvas.width = W; b.canvas.height = H;
      b.canvas.style.width = w + 'px'; b.canvas.style.height = h + 'px';
    }
    b.g.setTransform(1, 0, 0, 1, 0, 0);
    b.g.clearRect(0, 0, W, H);
    b.g.setTransform(k, 0, 0, k, -x * k, -y * k);
    return b.g;
  }
  addEventListener('beforeunload', () => { for (const b of bugWins.values()) { try { b.w.close(); } catch { /* ignora */ } } });

  // a teia mora numa janela própria (só do tamanho do canto dela), redesenhada só quando muda
  let webSentId = null, webSentKey = '', webSentT = -1;
  // pesos sobre a teia para a janela da teia (20×/s): a aranha em cima dela e insetos presos se debatendo
  let pullT = -1, pullAtivo = false;
  function pesosNaTeia(web) {
    const pulls = [];
    if (spider && web.contains(spider.x, spider.y) && !spider.airborne) pulls.push({ x: spider.x, y: spider.y, s: 1 });
    for (const ins of world.insects) {
      if (ins.state !== 'web') continue;
      // peso de quem se debate: segue os surtos do inseto (mais forte quanto mais ele luta)
      const forca = ins.struggle != null ? ins.struggle : Math.abs(Math.sin(ins.t * 9));
      pulls.push({ x: ins.x, y: ins.y, s: 0.25 + 0.6 * forca });
    }
    return pulls;
  }
  function syncWebPull() {
    const web = world.web;
    if (!web || world.t - pullT < 0.05) return;
    pullT = world.t;
    const pulls = pesosNaTeia(web);
    if (pulls.length || pullAtivo) api.webPull(pulls);
    pullAtivo = pulls.length > 0;
  }
  // teia guardada à mostra (Ajustes → "Manter a teia do canto"): só enquanto há uma temporária
  const guardadaVisivel = () => (world.teiaGuardada && world.settings.teiaManter !== false ? world.teiaGuardada : null);
  function syncWebWindow() {
    syncWebPull();
    const web = world.web, gu = web ? guardadaVisivel() : null;
    const idDe = (w) => `${w.seed != null ? w.seed : 'antiga'}:${w.corner}:${w.W}x${w.H}@${w.ox},${w.oy}:${w.marcas ? JSON.stringify(w.marcas) : ''}`;
    const id = web ? idDe(web) + (gu ? '+' + idDe(gu) + ':' + gu.broken.size : '') : null;
    if (id !== webSentId) {
      webSentId = id; webSentKey = '';
      let bbox = web ? web.bbox : null;
      if (gu) {
        const a = web.bbox, b = gu.bbox, x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
        bbox = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
      }
      api.webSet(web ? { data: web.serialize(), W: web.W, H: web.H, bbox, ...(gu ? { guardada: { data: gu.serialize(), W: gu.W, H: gu.H } } : {}) } : null);
    }
    if (!web) return;
    const fisica = world.settings.teiaFisica !== false;
    const key = `${web.idx}:${web.frac.toFixed(3)}:${web.broken.size}:${web.rfrac.toFixed(3)}:${web.ri}:${fisica}`;
    if (key !== webSentKey && world.t - webSentT > 1 / 20) {
      webSentKey = key; webSentT = world.t;
      api.webProgress({ idx: web.idx, frac: web.frac, rfrac: web.rfrac, ri: web.ri, rrev: web.rrev, broken: [...web.broken], fisica });
    }
  }
  // ponteiro passando rápido perto da teia (movimento dos fios ligado): uma rajada de vento.
  // No app vai para a janela da teia; na demonstração, direto para a teia desenhada aqui.
  let ventoT = -1;
  function ventoNaTeia() {
    const web = world.web, c = world.cursor;
    if (!web || !web.bbox || world.settings.teiaFisica === false || !c.present || world.t - ventoT < 1 / 30) return;
    if (!(c.speed > 450) || world.t - c.lastMove > 0.05) return;
    const b = web.bbox, m = 30;
    if (c.x < b.x - m || c.x > b.x + b.w + m || c.y < b.y - m || c.y > b.y + b.h + m) return;
    ventoT = world.t;
    if (smallWin) api.webVento({ x: c.x, y: c.y, vx: c.vx, vy: c.vy });
    else web.soprar(c.x, c.y, c.vx, c.vy);
  }
  addEventListener('resize', resize);
  resize();

  // ---------- teia ----------
  // monitor onde ela tece: o principal, ou o escolhido (settings.teiaMonitor, id do monitor) se ela
  // anda por ele
  world.areaTeia = () => {
    const id = world.settings.teiaMonitor;
    if (id && id !== 'principal') { const r = world.rects.find((q) => q.id === id); if (r) return r; }
    return world.primary;
  };
  function nearestCorner(x, y) {
    const p = world.areaTeia();
    const left = x < p.x + p.w / 2, top = y < p.y + p.h / 2;
    return left ? (top ? 'tl' : 'bl') : (top ? 'tr' : 'br');
  }
  // forma sorteada de cada teia nova: tamanho, espiral mais aberta ou mais fechada, raios a mais ou a menos
  const formaNova = () => ({ escala: +U.rand(0.82, 1.22).toFixed(3), espiral: +U.rand(0.85, 1.2).toFixed(3), raios: Math.round(U.rand(-2, 2)) });
  // opts.corner: canto já decidido (troca da teia)
  world.requestWeb = (sp, opts = {}) => {
    const pref = world.settings.webCorner || 'random';
    if (pref === 'off') return null;
    const corner = opts.corner || (pref === 'auto' ? nearestCorner(sp.x, sp.y)
      // quem descansa pendurada sob a teia prefere os cantos de cima
      : pref === 'random' ? U.pick((Spider.PALETTES[sp.paletteKey] || {}).pendura ? ['tl', 'tr', 'tl', 'tr', 'bl', 'br'] : ['tl', 'tr', 'bl', 'br']) : pref);
    const p = world.areaTeia();
    // cada espécie pode tecer do seu jeito (estilo de teia do visual); um módulo extra pode escolher outro
    let estilo = (Spider.PALETTES[sp.paletteKey] || {}).teia || null;
    // modelo escolhido no Ninho (a orbicular, a de sempre, mantém a teia de cada espécie)
    const modelo = world.settings.teiaModelo;
    if ((modelo === 'canto' || modelo === 'irregular') && Web.ESTILOS[modelo]) estilo = modelo;
    if (window.AracneExt && AracneExt.estiloTeia) {
      try { const e = AracneExt.estiloTeia(sp, estilo, world); if (e !== undefined) estilo = e; } catch (e) { console.error(e); }
    }
    world.web = Web.create(corner, p.w, p.h, sp.u, undefined, p.x, p.y, estilo, formaNova());
    return world.web;
  };
  // Teia temporária (módulos extras): troca a teia por outra e guarda a de antes, que volta quando
  // a temporária é recolhida (ela recolhe a seda fio por fio) ou destruída.
  world.teiaGuardada = undefined;
  function trocarTeia(nova) {
    if (world.teiaGuardada === undefined) world.teiaGuardada = world.web || null;
    world.web = nova;
    if (spider && ['idle', 'rest', 'home', 'build', 'walk'].includes(spider.state)) spider.setState('build', {});
  }
  function recolherTeia(segundos = 14) {
    const w = world.web;
    if (!w || world.teiaGuardada === undefined || w.recolhendo) return;
    w.recolhendo = { porS: Math.max(1, (w.idx + w.frac) / segundos) };
    if (spider && ['idle', 'rest', 'home', 'build', 'walk'].includes(spider.state)) spider.setState('home', {});
  }
  function devolverTeia() {
    if (world.teiaGuardada === undefined) return;
    world.web = world.teiaGuardada;
    world.teiaGuardada = undefined;
    if (spider && ['rest', 'home', 'build'].includes(spider.state)) spider.setState('idle', { dur: 1 });
    save();
  }
  function passoRecolher(dt) {
    const w = world.web;
    if (!w || !w.recolhendo) return;
    if (w.recolhendo.renovar) return passoRenovar(w, dt);
    if (w.desfiar(w.recolhendo.porS * dt)) devolverTeia();
  }

  // ---------- teia nova de tempos em tempos ----------
  // De tempos em tempos (Ninho → Teia → "Trocar a teia") ela vai para o centro, come a seda fio por
  // fio, do último fio tecido para o primeiro, e tece outra teia diferente (tamanho, raios e
  // espiral; com o canto aleatório, às vezes em outro canto). O desenho escolhido continua o mesmo.
  const DIA_MS = 86400000;
  // quanto tempo a teia fica antes da troca: um número é o tempo escolhido no Ninho, em minutos;
  // "dias" (o padrão) sorteia de 2 a 4 dias pela semente da teia (o mesmo sorteio depois de
  // fechar e abrir o app)
  function idadeDaTroca(w) {
    const modo = world.settings.teiaTroca != null ? world.settings.teiaTroca : 'dias';
    if (modo === 'nunca') return Infinity;
    if (typeof modo === 'number') return Math.max(30, modo) * 60000;
    return DIA_MS * (2 + (((w.seed != null ? w.seed : 0) % 1000) / 999) * 2);
  }
  const insetoPreso = () => world.insects.some((i) => i.alive && i.state === 'web');
  function podeTrocarTeia(w, sp) {
    if (!w || !sp || !world.webEnabled || w.recolhendo || w.grande || world.teiaGuardada !== undefined) return false;
    if (!w.done || w.repairing || insetoPreso()) return false;
    if (!['idle', 'rest', 'home'].includes(sp.state) || sp.fear > 0.3) return false;
    return true;
  }
  // pedido do menu de testes: troca assim que ela puder, sem esperar a idade da teia
  let trocaPedida = false;
  function conferirTrocaTeia() {
    const w = world.web, sp = spider;
    if (!podeTrocarTeia(w, sp)) return;
    if (!trocaPedida) {
      // só depois de uns minutos com o app aberto (não logo ao ligar o PC)
      if (world.t < 600) return;
      if (Date.now() - (w.criada || Date.now()) < idadeDaTroca(w)) return;
    }
    trocaPedida = false;
    comecarTrocaTeia(w, sp);
  }
  function comecarTrocaTeia(w, sp) {
    // uns 25 s para comer a seda toda (mais depressa numa teia muito grande)
    w.recolhendo = { porS: Math.max(1, (w.idx + w.frac) / 25), renovar: true };
    sp.setState('home', {});
  }
  // ela só come a seda parada no centro; se sair (caça, susto, colo), a teia espera e ela volta depois
  // (o centro alcançável: em alguns desenhos ele fica colado na borda; se em 15 s ela não chegar
  // lá, come a seda de onde estiver, desde que esteja na teia)
  function passoRenovar(w, dt) {
    const sp = spider;
    if (!sp) return;
    const R = w.recolhendo;
    const [hx, hy] = sp.keepIn(world, w.hub.x, w.hub.y, 1.5 * sp.u);
    const noCentro = U.dist(sp.x, sp.y, hx, hy) < 3 * sp.u;
    const naTeia = w.contains(sp.x, sp.y) || U.dist(sp.x, sp.y, w.hub.x, w.hub.y) < 12 * sp.u;
    // saiu para caçar, levou susto, foi pega: quando voltar, começa de novo indo para o centro
    if (sp.state !== 'rest') R.comendo = false;
    R.indo = sp.state === 'home' ? (R.indo || 0) + dt : 0;
    if (sp.state === 'home' && (noCentro || (R.indo > 15 && naTeia))) { sp.setState('rest', { dur: 60 }); R.comendo = true; }
    if (sp.state === 'rest' && (R.comendo || noCentro)) {
      R.comendo = true;
      sp.chew = 1;
      if (w.desfiar(R.porS * dt)) teceDeNovo(w, sp);
    } else if ((sp.state === 'idle' || sp.state === 'rest') && sp.fear < 0.3 && !insetoPreso()) sp.setState('home', {});
  }
  function teceDeNovo(velha, sp) {
    world.web = null;
    // canto: com "aleatório", 1 vez em 3 vai para outro canto; senão, o mesmo canto de antes
    const pref = world.settings.webCorner || 'random';
    let corner;
    if (pref === 'random') corner = Math.random() < 1 / 3 ? U.pick(['tl', 'tr', 'bl', 'br'].filter((c) => c !== velha.corner)) : velha.corner;
    else if (pref === 'auto') corner = velha.corner;
    const nova = world.requestWeb(sp, { corner });
    sp.setState(nova ? 'build' : 'idle', nova ? {} : { dur: 1 });
    save();
  }
  // conta cada teia uma vez só (o aviso também vem depois de um conserto)
  world.onWebDone = (web) => {
    if (spider && web && !web.counted) { web.counted = true; spider.stats.webs++; }
    else if (spider && web && web.wasTorn) { web.wasTorn = false; spider.stats.rebuilt++; }
    save();
  };
  world.onEat = (sp, prey) => {
    const tipo = prey && prey.type;
    const rar = tipo && Insect.TYPES[tipo] ? Insect.TYPES[tipo].rarity : 0;
    if (api && tipo) {
      if (rar >= 2) api.notify('rare', { type: tipo, rarity: rar });
      if (prey.primeira) setTimeout(() => api.photo({ reason: 'first', type: tipo, spot: spotNow() }), 300);
    }
    save();
  };
  // ganhou um visual novo (meta cumprida ou sorte numa muda)
  world.onLook = (sp, key) => {
    save();
    if (api) api.notify('look', { look: key });
  };
  // trocou de pele: aviso e foto
  world.onMolt = (sp) => {
    save();
    if (api) { api.notify('molt', { level: sp.molted }); setTimeout(() => api.photo({ reason: 'molt', level: sp.molted, spot: spotNow() }), 1200); }
  };
  // onde ela está (coordenadas da área) e o raio que ocupa com as pernas
  function spotNow() {
    if (!spider) return null;
    return { x: Math.round(spider.x), y: Math.round(spider.y), r: Math.round((2.6 * spider.legScale() + 2) * spider.u) };
  }

  // ---------- configurações ----------
  function applySettings(s) {
    const monAntes = world.settings && world.settings.teiaMonitor;
    world.settings = Object.assign({}, world.settings, s);
    if (spider && monAntes !== undefined && monAntes !== world.settings.teiaMonitor && world.web) {
      const r = world.areaTeia();
      if (world.web.ox !== r.x || world.web.oy !== r.y) {
        world.web = null; world.teiaGuardada = undefined;
        if (['build', 'home', 'rest'].includes(spider.state)) spider.setState('idle', { dur: 1 });
        save();
      }
    }
    world.webEnabled = world.settings.webCorner !== 'off';
    world.huntCursor = world.settings.huntCursor !== false;
    showStatus = !!world.settings.showStatus;
    world.playCursor = world.settings.playCursor !== false;
    world.playIdle = (world.settings.playIdleMin || 2) * 60;
    if (spider) { if (world.settings.senseScreen) startScreenSampler(); else stopScreenSampler(); }
    if (spider) {
      spider.name = world.settings.name || 'Ferlinha';
      spider.setSize(world.settings.sizeMul != null ? world.settings.sizeMul : world.settings.size);
      spider.setPalette(paletaDe(world.settings));
    }
  }
  // visual em uso: o da espécie escolhida, ou outro que um módulo extra ofereça (AracneExt.paleta)
  function paletaDe(s) {
    if (window.AracneExt && AracneExt.paleta) {
      try { const k = AracneExt.paleta(s); if (k && Spider.PALETTES[k]) return k; } catch (e) { console.error(e); }
    }
    return s.palette;
  }

  // ---------- cursor ----------
  function onCursor(x, y, now) {
    const c = world.cursor;
    // ela está arrastando o ponteiro e ele apareceu longe de onde ela pôs: foi o usuário
    if (world.cursorCarry && lastSetCursor && Math.hypot(x - lastSetCursor[0], y - lastSetCursor[1]) > 8) {
      world.cursorCarry = false;
      lastSetCursor = null;
      fakeCursor = null;
      if (spider) spider.cursorTakenBack(world);
    }
    if (c.t != null) {
      // tempo da leitura (no app vem do principal, junto com o ponto), não o da chegada da mensagem
      const dt = Math.max(1 / 500, now - c.t);
      // a mesma posição de novo: o cursor parou (velocidade zero, nada de "embalo" fantasma)
      if (x === c.x && y === c.y) { c.vx = 0; c.vy = 0; }
      else {
        c.vx = c.vx * 0.5 + ((x - c.x) / dt) * 0.5;
        c.vy = c.vy * 0.5 + ((y - c.y) / dt) * 0.5;
        c.lastMove = world.t;
      }
    }
    c.x = x; c.y = y; c.t = now;
    c.present = x >= -2 && y >= -2 && x <= world.W + 2 && y <= world.H + 2;
  }

  let interactive = false, interactiveT = -1;
  function setInteractive(on) {
    if (demo) return;
    // ligado, reafirma de tempos em tempos: o principal desliga sozinho quando fica sem batimento
    // (página travada) e, sem isso, ela não voltaria a ser pega depois
    if (on === interactive && !(on && world.t - interactiveT > 0.5)) return;
    interactive = on;
    interactiveT = world.t;
    api.setInteractive(on);
  }

  // arrastar / cutucar a aranha
  let press = null, dragging = false, hoverT = 0;
  canvas.addEventListener('mousedown', (e) => {
    const [x, y] = toWorld(e);
    if (e.button !== 0 || !spider || !spider.hitTest(x, y)) return;
    if (spider.tryEscapeGrab(world)) return;
    press = { x, y };
    dragging = false;
  });
  addEventListener('mousemove', (e) => {
    const [x, y] = toWorld(e);
    if (demo) { lastUserT = world.t; onCursor(x, y, performance.now() / 1000); }
    if (press && !dragging && Math.hypot(x - press.x, y - press.y) > 5) {
      dragging = true;
      spider.grab(x, y);
    }
    if (dragging) spider.drag(x, y);
  });
  if (demo) addEventListener('mousedown', (e) => { if (e.button === 0) world.cursor.down = true; });
  addEventListener('mouseup', (e) => {
    if (demo && e.button === 0) world.cursor.down = false;
    if (!press) return;
    const [x, y] = toWorld(e);
    if (dragging) spider.release();
    else spider.poke(x, y);
    press = null; dragging = false;
  });
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const [x, y] = toWorld(e);
    if (api && spider && spider.hitTest(x, y)) api.openMenu();
  });

  // ---------- teclado / cliques globais ----------
  function onInput(kind) {
    lastInputT = world.t;
    lastUserT = world.t;
    if (spider && kind !== 'wheel') spider.stimulus('vibration', null, null, 1, world);
  }
  if (demo) {
    addEventListener('keydown', (e) => {
      onInput('key');
    });
  }

  // ---------- insetos ----------
  function spawnInsect(type, teste) {
    if (world.insects.filter((i) => i.alive).length >= 6) return;
    if (!type) {
      const pity = (spider && spider.stats.pity) || {};
      type = Insect.drawKind(pity, world.t);
      if (!teste) Insect.applyPity(pity, type);
    }
    // entra pela borda do monitor onde a aranha está
    const R = spider ? spider.rectHere(world) : world.primary;
    const edge = (Math.random() * 4) | 0;
    const x = edge === 0 ? R.x - 30 : edge === 1 ? R.x + R.w + 30 : R.x + U.rand(0, R.w);
    const y = edge === 2 ? R.y - 30 : edge === 3 ? R.y + R.h + 30 : R.y + U.rand(0, R.h);
    world.insects.push(new Insect(type, x, y, world.W, world.H));
  }
  // insetos: só pelo menu ("Soltar um inseto agora") ou sozinhos, de tempos em tempos
  function bugInterval() { return demo ? U.rand(15, 35) : U.rand(150, 420); }
  function updateAttraction() {
    if (!nextBugT) nextBugT = world.t + bugInterval();
    if (world.t >= nextBugT) {
      nextBugT = world.t + bugInterval();
      spawnInsect();
    }
  }

  // ---------- percepção de mudanças na tela ----------
  let habit = null, habGlobal = 0;
  let lastScreenReact = 0, lastGlobalReact = -99;
  // escondida e mostrada de novo: a próxima comparação não pode ser com a tela de antes
  let telaZerar = false;
  function onScreen(d) {
    if (!spider || hidden || !d || !d.cells) return;
    const { gw, gh, cells, ox, oy, dw, dh } = d;
    if (!habit || habit.length !== cells.length) habit = new Float32Array(cells.length);
    const cw = dw / gw, ch = dh / gh;
    // ignora as regiões onde nós mesmos desenhamos (só no vídeo da tela: a grade lida pelo
    // principal já vem sem as janelas da aranha, da teia e dos insetos)
    const masks = [];
    if (!d.semNos) {
      masks.push([spider.x, spider.y, spider.u * 9]);
      for (const ins of world.insects) masks.push([ins.x, ins.y, 30]);
      if (world.web && !world.web.done) {
        const b = world.web.bbox;
        masks.push([b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) / 2]);
      }
    }

    let changed = 0, busyCells = 0, best = null, bestV = 0, near = null, nearV = 0;
    for (let j = 0; j < gh; j++) {
      for (let i = 0; i < gw; i++) {
        const k = j * gw + i;
        const raw = cells[k];
        habit[k] = habit[k] * 0.97 + raw * 0.03; // habituação
        if (raw > 18) changed++;
        if (raw > 10) busyCells++;
        const v = raw - habit[k] * 1.5;
        if (v < 22) continue;
        const cx = ox + (i + 0.5) * cw, cy = oy + (j + 0.5) * ch;
        if (cx < 0 || cy < 0 || cx > world.W || cy > world.H) continue;
        if (masks.some(([mx, my, r]) => Math.hypot(cx - mx, cy - my) < r + cw)) continue;
        const dist = Math.hypot(cx - spider.x, cy - spider.y);
        if (dist < spider.u * 22 && v > nearV) { nearV = v; near = [cx, cy]; }
        if (v > bestV) { bestV = v; best = [cx, cy]; }
      }
    }
    // tela mudando de forma contínua (vídeo, jogo): ela não brinca com o ponteiro
    if (busyCells / cells.length > 0.04) world.screenBusyT = world.t;
    // mudança da tela inteira (trocar de janela, minimizar tudo): ela se acostuma com o tempo
    const frac = changed / cells.length;
    const novidade = frac - habGlobal;
    habGlobal = habGlobal * 0.92 + frac * 0.08;
    // só reage ao que acontece no monitor em que ela está
    if (spider.x < ox || spider.y < oy || spider.x > ox + dw || spider.y > oy + dh) return;
    if (world.t - lastScreenReact < 1.2) return;
    if (frac > 0.55 && novidade > 0.3 && world.t - lastGlobalReact > 8) {
      lastScreenReact = lastGlobalReact = world.t;
      // em geral só encolhe e congela; foge se a mudança colada nela também for forte
      if (near && nearV > 70) spider.stimulus('panic', near[0], near[1], 1, world);
      else spider.stimulus('startle', null, null, 1, world);
    } else if (near && nearV > 35) {
      lastScreenReact = world.t;
      spider.stimulus('scare', near[0], near[1], Math.min(1.5, nearV / 60), world);
    } else if (best && bestV > 45 && U.chance(0.5)) {
      lastScreenReact = world.t;
      spider.stimulus('look', best[0], best[1], 1, world);
    }
  }

  // ---------- amostragem da tela: fluxo de vídeo leve do monitor principal ----------
  // (nada é gravado nem enviado; só uma grade 32×18 de brilho, 4 vezes por segundo)
  let sampler = null, samplerEsperaAte = 0, samplerRetry = null, gradeFalhou = false;
  async function startScreenSampler() {
    if (!api || sampler || !world.settings.senseScreen) return;
    // falhou há pouco: tentar de novo toda hora religa a captura do Windows à toa (e pode piscar a tela)
    if (Date.now() < samplerEsperaAte) return;
    sampler = { starting: true };
    // jeito leve: o principal manda uma grade pequena da tela (sem manter um vídeo da tela aberto,
    // que custava ~110 MB de memória e às vezes fazia a tela piscar). Se o principal não sabe
    // ler a tela assim (sem o módulo nativo, ou fora do Windows), cai no vídeo.
    if (api.screenGrid && !gradeFalhou) {
      let prev = null, ocupado = false, nulos = 0, deuCerto = false;
      const timer = setInterval(async () => {
        if (hidden || ocupado) return;
        ocupado = true;
        try {
          if (telaZerar) { telaZerar = false; prev = null; habit = null; }
          const g = await api.screenGrid();
          if (!g) {
            if (!deuCerto && ++nulos >= 3) {
              clearInterval(timer);
              gradeFalhou = true;
              sampler = null;
              startScreenSampler();
            }
            return;
          }
          deuCerto = true;
          if (prev && prev.length === g.lum.length) {
            const cells = new Array(g.lum.length);
            for (let k = 0; k < cells.length; k++) cells[k] = Math.round(Math.abs(g.lum[k] - prev[k]));
            onScreen({ gw: g.gw, gh: g.gh, cells, ox: g.ox, oy: g.oy, dw: g.dw, dh: g.dh, semNos: true });
          }
          prev = g.lum;
        } catch { /* ignora */ } finally { ocupado = false; }
      }, 250);
      sampler = { timer };
      return;
    }
    try {
      const info = await api.screenSource();
      if (!info || !info.id) { sampler = null; return; }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: info.id, maxWidth: 128, maxHeight: 72, maxFrameRate: 5 } },
      });
      const video = document.createElement('video');
      video.muted = true;
      video.srcObject = stream;
      await video.play();
      const GW = 32, GH = 18;
      const c = document.createElement('canvas');
      c.width = GW; c.height = GH;
      const g = c.getContext('2d', { willReadFrequently: true });
      let prev = null;
      const timer = setInterval(() => {
        if (hidden || video.readyState < 2) return;
        if (telaZerar) { telaZerar = false; prev = null; habit = null; }
        g.drawImage(video, 0, 0, GW, GH);
        const d = g.getImageData(0, 0, GW, GH).data;
        const lum = new Float32Array(GW * GH);
        for (let k = 0; k < lum.length; k++) lum[k] = d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11;
        if (prev) {
          const cells = new Array(lum.length);
          for (let k = 0; k < lum.length; k++) cells[k] = Math.round(Math.abs(lum[k] - prev[k]));
          onScreen({ gw: GW, gh: GH, cells, ox: info.ox, oy: info.oy, dw: info.dw, dh: info.dh });
        }
        prev = lum;
      }, 250);
      sampler = { stream, timer };
    } catch (e) {
      console.error('captura de tela indisponível: ' + e.message);
      sampler = null;
      samplerEsperaAte = Date.now() + 60000;
      clearTimeout(samplerRetry);
      samplerRetry = setTimeout(startScreenSampler, 61000);
    }
  }
  function stopScreenSampler() {
    if (!sampler || sampler.starting) return;
    clearInterval(sampler.timer);
    if (sampler.stream) sampler.stream.getTracks().forEach((t) => t.stop());
    sampler = null;
  }

  // ---------- persistência ----------
  function save() {
    if (!api || !spider) return;
    // com uma teia temporária, guarda a de sempre
    const web = world.teiaGuardada !== undefined ? world.teiaGuardada : world.web;
    api.savePet({ pet: spider.serialize(), web: web ? web.serialize() : null });
  }
  setInterval(save, 15000);
  // metas de visuais (comer tantas joaninhas, dias juntos...): confere de tempos em tempos
  setInterval(() => {
    if (!spider) return;
    for (const k of Progresso.novosVisuais(spider.stats)) world.onLook(spider, k);
    conferirMedalhas();
    conferirTrocaTeia();
  }, 5000);
  function valorMedalha(m) {
    const [id, nivel] = m.split(':');
    const c = Conquistas.porId(id), V = Progresso.VALOR.medalha;
    if (!c || !c.niveis) return V[2];
    const metal = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : +nivel;
    return V[Math.max(0, Math.min(2, metal))];
  }
  // medalhas novas: guarda a lista e avisa (na primeira vez, só um resumo do que ela já tinha)
  function conferirMedalhas() {
    if (!spider || !window.Conquistas) return;
    const st = spider.stats;
    const tem = Conquistas.medalhas(spider.serialize());
    if (!Array.isArray(st.medals)) {
      st.medals = tem;
      if (tem.length && api) api.notify('medals', { n: tem.length });
      save();
      return;
    }
    const novas = tem.filter((m) => !st.medals.includes(m));
    if (!novas.length) return;
    st.medals.push(...novas);
    // quando cada uma foi ganha (o Ninho mostra na janelinha da medalha); as de antes disso ficam sem data
    if (!st.medalDates || typeof st.medalDates !== 'object') st.medalDates = {};
    for (const m of novas) st.medalDates[m] = Date.now();
    // cada medalha nova também alimenta: bronze 1, prata 2, ouro 3 (mestras como ouro)
    for (const m of novas) spider.nutrir(valorMedalha(m), 'medalhas');
    save();
    if (api) for (const m of novas.slice(0, 3)) { const [id, nivel] = m.split(':'); api.notify('medal', { id, tier: +nivel }); }
  }
  addEventListener('beforeunload', save);

  let testeInseto = -1;
  function onCommand(cmd) {
    if (cmd === 'clear-web') { world.web = null; if (spider && spider.state === 'build') spider.setState('idle', { dur: 1 }); save(); }
    else if (cmd === 'spawn-insect-test') {
      // teste: passa por todos os tipos em ordem (os dos módulos extras também), um por clique
      const tipos = Insect.ORDEM.filter((k) => !Insect.ext.pode || Insect.ext.pode(k) !== false);
      testeInseto = (testeInseto + 1) % tipos.length;
      spawnInsect(tipos[testeInseto], true);
    } else if (cmd === 'unlock-looks-test' && spider) {
      // teste: libera todos os visuais que este app tem (inclusive os de módulos extras)
      spider.stats.looks = spider.stats.looks || [];
      for (const k of Progresso.ORDEM_VISUAIS) {
        if (!Progresso.liberado(k, spider.stats) && (!Progresso.ext.pode || Progresso.ext.pode(k) !== false)) spider.stats.looks.push(k);
      }
      save();
    }
    // teste (só no código-fonte): troca a teia agora, sem esperar a idade dela
    else if (cmd === 'teste-trocar-teia' && spider) { trocaPedida = true; conferirTrocaTeia(); }
    else if (cmd === 'debug-molt' && spider) { spider.xp = Math.max(spider.xp, Progresso.xpDoNivel(spider.molted + 1)); spider.setState('molt', { dur: 6 }); }
    else if (cmd === 'hide') { hidden = true; telaZerar = true; save(); }
    else if (cmd === 'show') { hidden = false; telaZerar = true; }
    else if (cmd === 'save') save();
    else if (cmd === 'photo-taken' && spider) { spider.stats.photos = (spider.stats.photos || 0) + 1; save(); }
    else if (cmd === 'screen-changed') { stopScreenSampler(); setTimeout(startScreenSampler, 1500); }
    else if (window.AracneExt && AracneExt.comando) AracneExt.comando(cmd, extApi);
  }
  // o que os módulos extras podem usar daqui
  const extApi = {
    spawnInsect: (...a) => spawnInsect(...a), world: () => world, spider: () => spider, save: () => save(),
    trocarTeia, recolherTeia, devolverTeia,
  };

  // ---------- loop ----------
  let last = performance.now(), lastTick = last, rafIv = 1000 / 60, ticks = 0, beatT = -1;
  // ritmo de quadros: desenha num divisor inteiro da taxa do monitor (60 ou 84 Hz: todo quadro;
  // 144–165 Hz: um sim, um não), para nunca ficar abaixo de ~60 qps em movimento (cada passo dura
  // uns 40 ms e precisa de 3+ quadros para o olho ver a perna subir e pousar). Com nada se
  // mexendo, ~30 qps bastam.
  function divisor() {
    const hz = 1000 / rafIv;
    if (!spider || hidden) return Math.max(1, Math.round(hz / 10));
    const calma = spider.quieta() && !dragging && !world.insects.length;
    return Math.max(1, Math.floor(hz / (calma ? 30 : 60) + 0.05));
  }
  let ultimoErro = 0;
  const cede = { x: 0, y: 0 }; // quanto a teia afundou embaixo dela (para desenhá-la junto)
  function frame(now) {
    // reagenda antes de tudo: um erro no meio do quadro não pode parar a aranha para sempre
    requestAnimationFrame(frame);
    const iv = now - lastTick;
    lastTick = now;
    if (iv > 2 && iv < 40) rafIv += (iv - rafIv) * 0.05;
    if (++ticks < divisor()) return;
    ticks = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      passo(dt);
      // batimento só de quadros que deram certo: se a página travar (ou só der erro),
      // o principal devolve o clique para as outras janelas
      if (api && world.t - beatT > 0.25) { beatT = world.t; api.beat(spotNow()); }
    } catch (e) {
      if (now - ultimoErro > 5000) { ultimoErro = now; console.error('quadro: ' + ((e && e.stack) || e)); }
    }
  }
  function passo(dt) {
    world.t += dt;
    const c = world.cursor;
    // sem amostra nova há um tempo: o cursor parou
    if (world.t - c.lastMove > 0.08) { c.vx = 0; c.vy = 0; }
    c.speed = world.t - c.lastMove > 0.1 ? c.speed * Math.pow(0.8, dt * 60) : Math.hypot(c.vx, c.vy);

    if (spider && !hidden) {
      updateAttraction();
      passoRecolher(dt);
      if (window.AracneExt && AracneExt.quadro) AracneExt.quadro(dt, extApi);
      for (const ins of world.insects) ins.update(dt, world);
      world.insects = world.insects.filter((i) => i.alive);
      if (demo) {
        // demo: voltou depois de um tempo parado (o app avisa pelo principal)
        const ocioso = world.t - lastUserT;
        if (world.idleSec > 60 && ocioso < 1) userBack();
        world.idleSec = ocioso;
      }
      world.pressing = !!press;
      checkWebTear();
      spider.update(dt, world);
      // ponteiro preso por ela (no arrasto, nas quelíceras): o do sistema some e o desenhado fica no lugar
      const preso = world.cursorCarry ? spider.cursorHold(world) : null;
      if (preso) {
        world.setCursor(preso[0], preso[1]);
        if (api && world.t - cursorHideT > 0.2) { cursorHideT = world.t; api.hideCursor(true); }
      } else {
        if (api && cursorHideT > -1) { cursorHideT = -1; api.hideCursor(false); }
        // saiu do arrasto por qualquer motivo (pegaram a aranha, susto...): solta o ponteiro
        world.cursorCarry = false;
        fakeCursor = null;
      }

      // cursor parado em cima dela por muito tempo: ela se incomoda
      const over = c.present && spider.hitTest(c.x, c.y);
      if (over && world.t - c.lastMove > 0.3) hoverT += dt; else hoverT = 0;
      if (hoverT > 1.8) { spider.annoy(c.x, c.y); hoverT = 0; }
      setInteractive(over || dragging || !!press);
    } else {
      setInteractive(false);
    }

    // arrastando a aranha: segue o ponteiro global (vale mesmo se o mouse sair da janelinha)
    if (smallWin && dragging && c.present) spider.drag(c.x, c.y);

    if (smallWin && spider) {
      if (!hidden) updateWinRect();
      syncWebWindow();
    }
    ventoNaTeia();
    syncBugWindows();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, -off.x * dpr, -off.y * dpr);
    if (spider && !hidden) {
      if (world.web && !smallWin) {
        const gu = guardadaVisivel();
        if (gu) gu.draw(ctx, dpr);
        world.web.fisOn = world.settings.teiaFisica !== false;
        world.web.passoFisica(dt);
        const pulls = pesosNaTeia(world.web).concat(world.web.pesosVento());
        if (pulls.length) world.web.drawPulled(ctx, pulls); else world.web.draw(ctx, dpr);
      }
      for (const ins of world.insects) if (ins.state !== 'fly' && (!smallWin || naJanelaDela(ins))) ins.draw(ctx);
      // seta "mordida": desenhada antes da aranha, então fica embaixo das quelíceras
      if (fakeCursor) drawFakeCursor(fakeCursor[0], fakeCursor[1]);
      else if (smallWin && cursorHideT > -1) drawFakeCursor(world.cursor.x, world.cursor.y);
      // em cima da teia, ela desce junto com os fios que cedem sob o peso (suave, como a janela da teia)
      const web = world.web;
      const sobre = web && web.deflect && !spider.airborne && web.contains(spider.x, spider.y);
      const [cdx, cdy] = sobre ? web.deflect(spider.x, spider.y, pesosNaTeia(web)) : [0, 0];
      const ks = 1 - Math.exp(-dt * 20);
      cede.x += (cdx - cede.x) * ks; cede.y += (cdy - cede.y) * ks;
      ctx.save();
      ctx.translate(cede.x, cede.y);
      spider.draw(ctx, dpr);
      ctx.restore();
      if (!smallWin) for (const ins of world.insects) if (ins.state === 'fly') ins.draw(ctx);
      if (showStatus || demo) drawStatus();
    }
  }

  // Foto com ela escondida das capturas: o fundo é o recorte da tela real (BGRA, que veio sem as
  // janelas dela); por cima vai o que estaria ali (teia, insetos, pele velha e ela), no lugar certo.
  function comporFoto(q) {
    const w = q.w;
    const px = new Uint8ClampedArray(q.bits.buffer.slice(q.bits.byteOffset, q.bits.byteOffset + w * w * 4));
    for (let i = 0; i < px.length; i += 4) { const b = px[i]; px[i] = px[i + 2]; px[i + 2] = b; px[i + 3] = 255; }
    const c = document.createElement('canvas');
    c.width = w; c.height = w;
    const g = c.getContext('2d');
    g.putImageData(new ImageData(px, w, w), 0, 0);
    g.setTransform(q.sf, 0, 0, q.sf, q.ox, q.oy);
    if (world.web) world.web.draw(g, q.sf);
    for (const ins of world.insects) if (ins.alive) ins.draw(g);
    if (spider && !hidden) {
      if (spider.exuviae.length) spider.drawExuviae(g);
      spider.draw(g, dpr);
    }
    return c.toDataURL('image/png');
  }

  // voltou ao PC depois de um tempo: ela se vira para o ponteiro, curiosa
  function userBack() {
    if (!spider || hidden) return;
    const c = world.cursor;
    spider.stimulus('volta', c.present ? c.x : null, c.present ? c.y : null, 1, world);
  }

  // a teia só rasga com clique: o clique abre um furo; clicando e arrastando, rasga pelo caminho
  let tearFrom = null;
  function checkWebTear() {
    const c = world.cursor, web = world.web;
    // Ajustes → "Clicar rasga a teia" desligado: o clique atravessa a teia sem estragar nada
    if (!c.present || !c.down || world.cursorCarry || !web || dragging || press || world.settings.teiaRasga === false) { tearFrom = null; return; }
    let hits = 0;
    if (!tearFrom) hits = web.tearAt(c.x, c.y, 9);
    else if (c.x !== tearFrom[0] || c.y !== tearFrom[1]) hits = web.tear(tearFrom[0], tearFrom[1], c.x, c.y);
    if (hits) {
      web.wasTorn = true;
      spider.webTorn(world, hits);
      // estrago grande: ela abandona a teia e, mais tarde, tece outra
      if (web.damage() > 0.55) { if (world.teiaGuardada !== undefined) devolverTeia(); else world.web = null; }
      save();
    }
    tearFrom = [c.x, c.y];
  }

  // demo: seta do mouse desenhada (no app de verdade o ponteiro real é movido)
  function drawFakeCursor(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 17); ctx.lineTo(4.5, 13); ctx.lineTo(7.5, 19.5);
    ctx.lineTo(10, 18.5); ctx.lineTo(7, 12); ctx.lineTo(12.5, 12); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function xpTexto() {
    const p = Progresso.progresso(spider.xp);
    const f = (v) => v.toLocaleString(localeAtual, { maximumFractionDigits: 1 });
    return T('nutriCurta', { de: f(p.de), para: f(p.para) });
  }
  function drawStatus() {
    const lines = [
      spider.statusText(T),
      `${T('level')} ${spider.level} (${xpTexto()}) · ${spider.eaten} ${T('prey')} · ${T('hunger')} ${Math.round(spider.hunger * 100)}%`,
    ];
    if (world.web && !world.web.done) lines.push(`${T('webProgress')} ${Math.round(world.web.progress * 100)}%`);
    if (demo) lines.push(T('demoHint'));
    ctx.font = '12px Segoe UI, sans-serif';
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16;
    const h = lines.length * 16 + 8;
    // no app a caixa acompanha a aranha (logo abaixo dela); no demo fica no canto
    let bx = 10, by = world.H - h - 10;
    if (smallWin) {
      const b = spider.bounds();
      bx = U.clamp((b.x0 + b.x1) / 2 - w / 2, 4, world.W - w - 4);
      by = U.clamp(b.y1 - 4, 4, world.H - h - 4);
    }
    ctx.fillStyle = 'rgba(20,20,22,0.7)';
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = '#f2efe8';
    lines.forEach((l, i) => ctx.fillText(l, bx + 8, by + 18 + i * 16));
  }

  // ---------- inicialização ----------
  async function start() {
    let init = { settings: {}, pet: null, web: null };
    if (api) {
      init = await api.init();
      if (init.lang && window.I18N) { T = I18N.make(init.lang); localeAtual = I18N.localeDe(init.lang); }
      api.on('lang', (l) => { if (window.I18N) { T = I18N.make(l); localeAtual = I18N.localeDe(l); } });
      // o mundo é a área de trabalho inteira, mesmo com a janela pequena
      if (init.area) setArea(init.area);
      api.on('area', (a) => {
        if (!a) return;
        setArea(a); winRect = null;
        // monitor mudou: a teia é recriada (pela semente) no mesmo canto
        const p = world.areaTeia();
        if (world.teiaGuardada) world.teiaGuardada = Web.from(world.teiaGuardada.serialize(), p.w, p.h, p.x, p.y);
        if (world.web) world.web = Web.from(world.web.serialize(), p.w, p.h, p.x, p.y);
      });
      api.on('cursor', (p) => { world.cursor.down = !!p.b; onCursor(p.x, p.y, p.t != null ? p.t : performance.now() / 1000); });
      api.on('idle', (s) => {
        if (world.idleSec > 60 && s < 3) userBack();
        world.idleSec = s;
      });
      if (init.canMoveCursor) {
        world.setCursor = (x, y) => {
          lastSetCursor = [Math.round(x), Math.round(y)];
          api.setCursor(lastSetCursor[0], lastSetCursor[1]);
        };
      }
      api.on('input', onInput);
      api.on('screen', onScreen);
      api.on('settings', applySettings);
      api.on('command', onCommand);
      api.on('photo-compose', (q) => {
        let url = null;
        try { url = comporFoto(q); } catch (e) { console.error('foto: ' + e.message); }
        api.photoComposed(q.id, url);
      });
    } else {
      // demo: o navegador não move o ponteiro de verdade, então ela arrasta um desenhado
      world.setCursor = (x, y) => {
        lastSetCursor = [x, y];
        fakeCursor = [x, y];
        const c = world.cursor;
        c.x = x; c.y = y; c.present = true;
      };
    }
    applySettings(Object.assign({ size: 'media', palette: 'noturna', webCorner: 'random', name: 'Ferlinha' }, init.settings));
    const P = world.primary;
    // entra pela borda do monitor principal
    spider = new Spider(U.chance(0.5) ? P.x + 20 : P.x + P.w - 20, P.y + U.rand(P.h * 0.3, P.h * 0.7), {
      ...(init.pet || {}), size: world.settings.size, sizeMul: world.settings.sizeMul, palette: paletaDe(world.settings), name: world.settings.name,
    });
    world.spiders = [spider];
    // no app, as peles velhas ficam em janelinhas paradas (a janela dela anda junto com ela)
    spider.exuviaAparte = smallWin;
    const PT = world.areaTeia();
    world.web = Web.from(init.web, PT.w, PT.h, PT.x, PT.y);
    if (world.web && world.web.done) world.web.counted = true; // já contada antes
    // quem já usava um visual antes da raridade continua com ele
    if (!demo && !Progresso.liberado(world.settings.palette, spider.stats) && Progresso.VISUAIS[world.settings.palette]) {
      spider.stats.looks = spider.stats.looks || [];
      spider.stats.looks.push(world.settings.palette);
    }
    spider.heading = spider.x < P.x + P.w / 2 ? 0 : Math.PI;
    spider.snapFeet();
    spider.setState('walk', { tx: P.x + U.rand(P.w * 0.3, P.w * 0.7), ty: P.y + U.rand(P.h * 0.3, P.h * 0.7), speed: spider.walkSpeed() });
    hidden = !!world.settings.hidden;
    if (demo) document.body.classList.add('demo');
    else {
      startScreenSampler();
      // (o batimento para o principal sai de dentro do loop, a cada 250 ms de quadros que deram certo)
      // "o que ela está fazendo" para o Ninho
      setInterval(() => {
        if (!spider) return;
        const linhas = [spider.statusText(T), `${T('hunger')} ${Math.round(spider.hunger * 100)}%`];
        if (world.web && !world.web.done) linhas.push(`${T('webProgress')} ${Math.round(world.web.progress * 100)}%`);
        api.status(hidden ? '' : linhas.join(' · '));
      }, 1000);
    }
    requestAnimationFrame(frame);
  }
  // demo no navegador: botões do painel (renderer/demo.js)
  if (demo) {
    window.AracneDemo = {
      spider: () => spider,
      set: (s) => applySettings(s),
      weave: () => { if (!spider) return; world.web = null; if (world.requestWeb(spider)) spider.setState('build', {}); },
      clearWeb: () => { world.web = null; if (spider && spider.state === 'build') spider.setState('idle', { dur: 1 }); },
      molt: () => onCommand('debug-molt'),
      trocarTeia: () => onCommand('teste-trocar-teia'),
      world: () => world,
      bug: () => spawnInsect(),
      screenChange: (x, y, perto) => { if (spider) spider.stimulus(perto ? 'scare' : 'look', x, y, perto ? 0.8 : 1, world); },
    };
  }
  start();
})();
