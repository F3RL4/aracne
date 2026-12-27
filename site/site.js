// Site do Aracne. O HTML já vem pronto do gerador (site/gerar.js), com os textos de cada idioma;
// aqui só entram a vida (a aranha solta pela página, as vitrines, as medalhas) e os botões.
// Usa o mesmo motor do app (renderer/spider.js, insects.js), então o que se vê aqui é o que roda no PC.
(function () {
  const REPO = 'F3RL4/aracne';
  const TXT = window.ARACNE_TXT;
  // números que mudam com o jogo ({medalhas}, {total}, {aranhas}, {insetos}...)
  (function preencher(obj) {
    const n = { medalhas: window.Conquistas ? Conquistas.TOTAL + 1 : '', total: window.Conquistas ? Conquistas.TOTAL : '', aranhas: window.Progresso ? Progresso.ORDEM_VISUAIS.length : '', insetos: window.Insect ? Insect.ORDEM.length : '' };
    n.segredos = Object.keys(TXT.pt.plusAranhas).length; n.insetosPlus = Object.keys(TXT.pt.plusInsetos).length;
    n.aranhasTodas = n.aranhas + n.segredos; n.insetosTodos = n.insetos + n.insetosPlus; n.medalhasTodas = n.medalhas === '' ? '' : n.medalhas + TXT.PLUS.nMedalhas();
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      if (typeof v === 'string') obj[k] = v.replace(/\{(medalhasTodas|medalhas|total|aranhasTodas|insetosTodos|aranhas|insetosPlus|insetos|segredos)\}/g, (m, c) => n[c]);
      else if (v && typeof v === 'object') preencher(v);
    }
  })(TXT);

  // ---------- idioma: cada idioma tem sua página (raiz = inglês, /pt/ = português, /es/ = espanhol) ----------
  // Na primeira visita, quem é do Brasil (ou usa o navegador em português) vai para /pt/, e quem usa o navegador
  // em espanhol vai para /es/.
  // Robôs de busca não são redirecionados: cada versão é indexada no seu endereço.
  const IDIOMAS = ['pt', 'en', 'es'];
  const PAGINA = IDIOMAS.includes(document.documentElement.dataset.lang) ? document.documentElement.dataset.lang : 'en';
  const BASE = PAGINA === 'en' ? '' : '../';
  function urlEm(l) {
    const arq = location.pathname.split('/').pop() || '';
    if (l === PAGINA) return arq + location.hash;
    return BASE + (l === 'en' ? '' : l + '/') + arq + location.hash;
  }
  const falaEspanhol = () => (navigator.languages || [navigator.language || '']).some((l) => /^es/i.test(l));
  function falaPortugues() {
    const langs = navigator.languages || [navigator.language || ''];
    if (langs.some((l) => /^pt/i.test(l))) return true;
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Maceio|Araguaina|Santarem|Noronha|Eirunepe)$/.test(tz);
    } catch { return false; }
  }
  {
    const q = new URLSearchParams(location.search).get('lang');
    let quer = IDIOMAS.includes(q) ? q : null;
    if (!quer) { try { const v = localStorage.getItem('aracne-lang'); if (IDIOMAS.includes(v)) quer = v; } catch { /* ignora */ } }
    if (!quer && PAGINA === 'en' && falaPortugues()) quer = 'pt';
    else if (!quer && PAGINA === 'en' && falaEspanhol()) quer = 'es';
    const robo = /bot|crawl|spider|slurp|bing|google|yandex|duckduck|baidu|facebookexternalhit|preview/i.test(navigator.userAgent);
    if (quer && quer !== PAGINA && !robo) { location.replace(urlEm(quer)); return; }
  }
  const T = TXT[PAGINA];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const parado = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const consulta = new URLSearchParams(location.search);

  // trocar de idioma pelo botão: lembra a escolha (o link leva para a outra página)
  for (const a of $$('.lang a')) a.addEventListener('click', () => { try { localStorage.setItem('aracne-lang', a.dataset.l); } catch { /* ignora */ } });

  // ---------- versão e links de download (última release no GitHub) ----------
  // a loja fica com o link do HTML (cada botão tem o seu cid de campanha)
  const links = { inst: `https://github.com/${REPO}/releases/latest`, port: `https://github.com/${REPO}/releases/latest` };
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => (r.ok ? r.json() : null)).then((rel) => {
    if (!rel) return;
    const versao = String(rel.tag_name || '').replace(/^v/, '');
    const acha = (re) => (rel.assets || []).find((x) => re.test(x.name));
    const ai = acha(/^Aracne-Instalador-.*\.exe$/), ap = acha(/^Aracne-Portatil-.*\.exe$/);
    if (ai) links.inst = ai.browser_download_url;
    if (ap) links.port = ap.browser_download_url;
    for (const b of $$('[data-baixar]')) if (links[b.dataset.baixar]) b.href = links[b.dataset.baixar];
    if (versao) for (const el of $$('[data-t="miniVersao"]')) el.innerHTML = T.miniVersao.replace('{v}', versao);
  }).catch(() => { /* fica o link para a página de releases */ });

  // ---------- mundo de mentira para o motor (o mesmo formato do app) ----------
  function mundo(W, H) {
    const w = {
      t: 0, W, H, cursor: { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, lastMove: -99, present: false },
      insects: [], spiders: [], web: null, webEnabled: false, huntCursor: true, settings: {},
      playCursor: false, playIdle: 1e9, idleSec: 0, cursorCarry: false, pressing: false, screenBusyT: -999, setCursor: null,
      rects: [{ x: 0, y: 0, w: W, h: H }], primary: { x: 0, y: 0, w: W, h: H },
      requestWeb: () => false, onEat() {}, onMolt() {}, onWebDone() {}, onCatchCursor() {}, onLook() {},
    };
    w.clampPoint = (x, y, m) => [Math.max(m, Math.min(w.W - m, x)), Math.max(m, Math.min(w.H - m, y))];
    return w;
  }

  // ---------- cenas animadas (só rodam quando estão visíveis) ----------
  const cenas = new Set();
  const visiveis = new WeakSet();
  const obs = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); }
  }, { rootMargin: '100px' }) : null;
  function registrar(cv, passo) { const c = { cv, passo, ligada: true }; cenas.add(c); if (obs) obs.observe(cv); else visiveis.add(cv); return c; }
  let ultimo = performance.now();
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
    for (const c of cenas) if (c.ligada && visiveis.has(c.cv)) { try { c.passo(dt); } catch (e) { console.error(e); } }
    requestAnimationFrame(quadro);
  }

  // a aranha solta pela página: passeia por cima de tudo, caça os insetos que aparecem e persegue o ponteiro
  function cenaPagina(cv) {
    let W = 0, H = 0, proximo = 2;
    const w = mundo(100, 100);
    // em tela pequena ela fica um pouco menor, para não tapar o texto
    const Z = () => (window.innerWidth < 600 ? 0.8 : 1);
    let z = Z();
    const lista = Progresso.ORDEM_VISUAIS, sorteada = lista[(Math.random() * lista.length) | 0];
    const ajustar = () => {
      const r = cv.getBoundingClientRect();
      z = Z();
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      W = r.width / z; H = r.height / z;
      w.W = W; w.H = H; w.rects = [{ x: 0, y: 0, w: W, h: H }]; w.primary = w.rects[0];
    };
    ajustar();
    const sp = new Spider(W * 0.5, H * 0.8, { palette: sorteada, size: 'media', seed: 3, xp: 20, xpv: Progresso.XP_VERSAO });
    sp.heading = Math.PI * 0.9; sp.snapFeet(); w.spiders = [sp]; sp.hunger = 0.8;
    addEventListener('resize', ajustar);
    const ponteiro = (cx, cy) => {
      const c = w.cursor, x = cx / z, y = cy / z, agora = performance.now() / 1000;
      if (c.tt != null) { const d = Math.max(1 / 240, agora - c.tt); c.vx = c.vx * 0.6 + ((x - c.x) / d) * 0.4; c.vy = c.vy * 0.6 + ((y - c.y) / d) * 0.4; if (x !== c.x || y !== c.y) c.lastMove = w.t; }
      c.x = x; c.y = y; c.tt = agora; c.present = true;
    };
    const sumiu = () => { w.cursor.present = false; w.cursor.x = -9999; w.cursor.tt = null; };
    addEventListener('mousemove', (e) => ponteiro(e.clientX, e.clientY));
    document.documentElement.addEventListener('mouseleave', sumiu);
    // no toque, o dedo vale como ponteiro enquanto encosta na tela
    addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) ponteiro(t.clientX, t.clientY); }, { passive: true });
    addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) ponteiro(t.clientX, t.clientY); }, { passive: true });
    addEventListener('touchend', sumiu, { passive: true });
    const g = cv.getContext('2d');
    const cena = registrar(cv, (dt) => {
      w.t += dt;
      const c = w.cursor; c.speed = w.t - c.lastMove > 0.1 ? c.speed * 0.8 : Math.hypot(c.vx, c.vy);
      proximo -= dt;
      if (proximo <= 0 && w.insects.filter((i) => i.alive).length < 2) {
        proximo = 5 + Math.random() * 6;
        const tipos = ['mosca', 'mosquito', 'mariposa', 'joaninha', 'borboleta', 'formiga', 'varejeira'];
        w.insects.push(new Insect(tipos[(Math.random() * tipos.length) | 0], Math.random() < 0.5 ? -20 : W + 20, H * (0.25 + Math.random() * 0.5), W, H));
      }
      for (const ins of w.insects) ins.update(dt, w);
      w.insects = w.insects.filter((i) => i.alive);
      sp.hunger = Math.max(sp.hunger, 0.55);
      sp.update(dt, w);
      const k = z * dpr;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, 0, 0);
      for (const ins of w.insects) if (ins.state !== 'fly') ins.draw(g);
      sp.draw(g, k);
      for (const ins of w.insects) if (ins.state === 'fly') ins.draw(g);
    });
    // ?adiante=20 começa com esse tanto de segundos vividos (para capturas da página)
    const adiante = +consulta.get('adiante') || 0;
    for (let i = 0; i < adiante * 60; i++) cena.passo(1 / 60);
    return cena;
  }

  // vitrine de uma aranha: passeia dentro do cartão
  function cenaAranha(cv, palette) {
    const Z = +cv.dataset.z || 1.5;
    const lw = cv.clientWidth || 300, lh = cv.clientHeight || 225;
    cv.width = Math.round(lw * dpr); cv.height = Math.round(lh * dpr);
    const W = lw / Z, H = lh / Z;
    const w = mundo(W, H); w.huntCursor = false;
    const sp = new Spider(W / 2, H / 2, { palette, size: 'media', seed: 9, xp: 14, xpv: Progresso.XP_VERSAO });
    sp.heading = -0.5; sp.snapFeet(); w.spiders = [sp];
    const g = cv.getContext('2d');
    const passo = (dt) => {
      w.t += dt; sp.update(dt, w);
      const k = Z * dpr;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, 0, 0); sp.draw(g, k);
    };
    passo(1 / 60);
    if (!parado) registrar(cv, passo);
  }
  // vitrine de um inseto: alterna pousado e voando (a formiga anda)
  function cenaInseto(cv, tipo) {
    const lw = cv.clientWidth || 300, lh = cv.clientHeight || 225;
    cv.width = Math.round(lw * dpr); cv.height = Math.round(lh * dpr);
    const ins = new Insect(tipo, 0, 0, 100, 100);
    ins.x = 0; ins.y = 0; ins.z = 0; ins.seed = 1.3;
    const Z = (lw / 300) * (tipo === 'borboleta' || tipo === 'cigarra' ? 5.6 : 7);
    const anda = tipo === 'formiga';
    let tt = parado ? 4 : Math.random() * 3;
    const g = cv.getContext('2d');
    const passo = (dt) => {
      tt += dt; ins.t += dt;
      const voando = !anda && (tt % 7) < 3;
      ins.state = voando ? 'fly' : 'land'; ins.walking = anda;
      ins.z += ((voando ? 4 : 0) - ins.z) * Math.min(1, dt * 6);
      ins.heading = -0.45 + Math.sin(tt * 0.45) * 0.25;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr * Z, 0, 0, dpr * Z, (cv.width / 2), (cv.height / 2) + 4 * dpr);
      ins.draw(g);
    };
    passo(1 / 60);
    if (!parado) registrar(cv, passo);
  }

  // ---------- página inicial ----------
  if (window.Spider) {
    for (const cv of $$('canvas[data-aranha]')) cenaAranha(cv, cv.dataset.aranha);
    for (const cv of $$('canvas[data-inseto]')) cenaInseto(cv, cv.dataset.inseto);
  }
  if (window.Conquistas) {
    for (const cv of $$('#faixaMedalhas canvas[data-m]')) Conquistas.desenhar(cv, Conquistas.porId(cv.dataset.m), +cv.dataset.nv, true, 1);
    const mm = $('#mestra');
    if (mm) { mm.width = mm.height = 440; Conquistas.desenharSegredo(mm); }
  }

  // a aranha da página e o botão de esconder (quem pediu menos movimento ao sistema começa sem ela)
  const cena = $('#cena'), alt = $('#alternar');
  if (cena && alt && window.Spider) {
    const principal = cenaPagina(cena);
    const por = (ligada) => {
      principal.ligada = ligada; cena.style.visibility = ligada ? '' : 'hidden';
      alt.setAttribute('aria-pressed', String(!ligada)); alt.textContent = ligada ? alt.dataset.on : alt.dataset.off;
    };
    alt.hidden = false;
    alt.addEventListener('click', () => por(!principal.ligada));
    if (parado) por(false);
  }

  // filtros da coleção
  const botoes = $$('#filtros button');
  for (const b of botoes) b.addEventListener('click', () => {
    for (const o of botoes) { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', String(o === b)); }
    const f = b.dataset.f;
    for (const c of $$('#galeriaAranhas .carta')) c.hidden = !(f === 'todas' || (f === 'plus' ? c.dataset.plus : !c.dataset.plus && c.dataset.r === f));
    const cta = $('#galeriaAranhas .carta-cta');
    if (cta) cta.hidden = f !== 'todas';
  });

  // aparecer ao rolar e números que contam (?foto mostra tudo de uma vez, para capturas da página)
  if ('IntersectionObserver' in window && !parado && !consulta.has('foto')) {
    document.documentElement.classList.add('anima');
    const rev = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) {
        e.target.classList.add('vis'); rev.unobserve(e.target);
        for (const c of $$('[data-conta]', e.target)) {
          const fim = +c.textContent, t0 = performance.now();
          if (!fim) continue;
          const sobe = (t) => { const p = Math.min(1, (t - t0) / 900); c.textContent = Math.round(fim * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(sobe); };
          requestAnimationFrame(sobe);
        }
      }
    }, { threshold: 0.12 });
    for (const el of $$('.rev')) rev.observe(el);
  }

  // barra de download que aparece depois que o botão do topo sai da tela
  const barra = $('#barra'), cta = $('#ctaTopo');
  if (barra && cta && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => barra.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(cta);

  // ---------- guia: desenhos parados nas tabelas ----------
  if (window.Spider) for (const cv of $$('#guiaVisuais canvas[data-k]')) {
    const g = cv.getContext('2d');
    const sp = new Spider(0, 0, { palette: cv.dataset.k, size: 'media', seed: 5 });
    sp.heading = -Math.PI / 2 + 0.4; sp.abdAngle = sp.heading; sp.snapFeet(1, 0);
    g.save(); g.translate(96, 76); g.scale(3, 3); sp.draw(g, 3); g.restore();
  }
  if (window.Insect) for (const cv of $$('#guiaInsetos canvas[data-k]')) {
    const g = cv.getContext('2d'), k = cv.dataset.k;
    const ins = new Insect(k, 0, 0, 100, 100);
    ins.x = 0; ins.y = 0; ins.z = 0; ins.state = 'land'; ins.heading = -0.5; ins.t = 1.3; ins.seed = 1.3;
    const zi = k === 'borboleta' || k === 'cigarra' ? 5 : 7.5;
    g.save(); g.translate(96, 74); g.scale(zi, zi); ins.draw(g); g.restore();
  }
  if (window.Conquistas) {
    for (const cv of $$('#guiaConquistas .conq-linha canvas')) Conquistas.desenhar(cv, Conquistas.LISTA[+cv.dataset.c], +cv.dataset.i, true, 1);
    const mg = $('#mestraGuia');
    if (mg) Conquistas.desenharSegredo(mg);
  }

  requestAnimationFrame(quadro);
})();
