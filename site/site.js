// Site do Aracne: textos em pt/en (idioma automático), cena viva no topo, galerias e guia.
// Usa o mesmo motor do app (renderer/spider.js, insects.js), então o que se vê aqui é o que roda no PC.
(function () {
  const REPO = 'F3RL4/aracne';
  const TXT = window.ARACNE_TXT;
  // números que mudam com o jogo ({medalhas}, {total}, {aranhas}, {insetos})
  (function preencher(obj) {
    const n = { medalhas: window.Conquistas ? Conquistas.TOTAL + 1 : '', total: window.Conquistas ? Conquistas.TOTAL : '', aranhas: window.Progresso ? Progresso.ORDEM_VISUAIS.length : '', insetos: window.Insect ? Insect.ORDEM.length : '' };
    n.aranhasTodas = n.aranhas + Object.keys(TXT.pt.plusAranhas).length; n.insetosTodos = n.insetos + Object.keys(TXT.pt.plusInsetos).length; n.medalhasTodas = n.medalhas === '' ? '' : n.medalhas + TXT.PLUS.nMedalhas();
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      if (typeof v === 'string') obj[k] = v.replace(/\{(medalhasTodas|medalhas|total|aranhasTodas|insetosTodos|aranhas|insetos)\}/g, (m, c) => n[c]);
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
  let lang = PAGINA;
  let T = TXT[lang], I = window.I18N ? I18N.make(lang) : (k) => k;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let versao = '';

  function aplicarIdioma(l) {
    lang = l; T = TXT[l]; I = window.I18N ? I18N.make(l) : I;
    for (const el of $$('[data-t]')) { const v = T[el.dataset.t]; if (typeof v === 'string') el.innerHTML = v.replace('{v}', versao || '…').replace('{total}', window.Conquistas ? Conquistas.TOTAL : ''); }
    montar();
  }
  // trocar de idioma pelo botão: lembra a escolha (o link leva para a outra página)
  for (const a of $$('.lang a')) a.addEventListener('click', () => { try { localStorage.setItem('aracne-lang', a.dataset.l); } catch { /* ignora */ } });

  // ---------- versão e link de download (última release no GitHub) ----------
  const links = { loja: 'https://apps.microsoft.com/detail/9P8JLPX15J3L', inst: `https://github.com/${REPO}/releases/latest`, port: `https://github.com/${REPO}/releases/latest` };
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => (r.ok ? r.json() : null)).then((rel) => {
    if (!rel) return;
    versao = String(rel.tag_name || '').replace(/^v/, '');
    const acha = (re) => (rel.assets || []).find((x) => re.test(x.name));
    const ai = acha(/^Aracne-Instalador-.*\.exe$/), ap = acha(/^Aracne-Portatil-.*\.exe$/);
    if (ai) links.inst = ai.browser_download_url;
    if (ap) links.port = ap.browser_download_url;
    for (const el of $$('[data-t="miniVersao"]')) el.innerHTML = T.miniVersao.replace('{v}', versao);
  }).catch(() => { /* fica o link para a página de releases */ });
  for (const b of $$('[data-baixar]')) b.addEventListener('click', (e) => { e.preventDefault(); fecharMenus(); location.href = links[b.dataset.baixar] || links.inst; });
  // setinha ao lado do botão: abre o menu com instalador ou portátil. O menu vai para o <body> e
  // flutua por cima de tudo (posição fixa), então abre para baixo sem ser cortado pelo topo da página.
  const menus = [];
  function fecharMenus(exceto) {
    for (const m of menus) {
      if (m === exceto) continue;
      m.menu.hidden = true;
      m.seta.setAttribute('aria-expanded', 'false');
    }
  }
  function posicionar(m) {
    const r = m.grupo.getBoundingClientRect();
    m.menu.style.left = Math.max(8, r.left) + 'px';
    m.menu.style.top = r.bottom + 8 + 'px';
  }
  for (const grupo of $$('.baixar-grupo')) {
    const m = { grupo, seta: grupo.querySelector('.seta'), menu: grupo.querySelector('.baixar-menu') };
    m.menu.style.minWidth = grupo.offsetWidth + 'px';
    document.body.appendChild(m.menu);
    menus.push(m);
    m.seta.addEventListener('click', (e) => {
      e.stopPropagation();
      const abrir = m.menu.hidden;
      fecharMenus(m);
      if (abrir) posicionar(m);
      m.menu.hidden = !abrir;
      m.seta.setAttribute('aria-expanded', String(abrir));
      if (abrir) m.menu.querySelector('a').focus();
    });
  }
  // acompanha o botão se a página rolar ou mudar de tamanho com o menu aberto
  const acompanhar = () => { for (const m of menus) if (!m.menu.hidden) posicionar(m); };
  window.addEventListener('scroll', acompanhar, { passive: true });
  window.addEventListener('resize', acompanhar);
  document.addEventListener('click', (e) => { if (!e.target.closest('.baixar-grupo, .baixar-menu')) fecharMenus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMenus(); });

  // ---------- mundo de mentira para o motor (o mesmo formato do app) ----------
  function mundo(W, H) {
    const w = {
      t: 0, W, H, cursor: { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, lastMove: -99, present: false },
      insects: [], spiders: [], web: null, webEnabled: false, huntCursor: true, settings: {},
      playCursor: false, playIdle: 1e9, idleSec: 0, cursorCarry: false, pressing: false, screenBusyT: -999, setCursor: null,
      rects: [{ x: 0, y: 0, w: W, h: H }], primary: { x: 0, y: 0, w: W, h: H },
      requestWeb: () => false, onEat() {}, onMolt() {}, onWebDone() {}, onCatchCursor() {}, onLook() {},
    };
    w.clampPoint = (x, y, m) => [Math.max(m, Math.min(W - m, x)), Math.max(m, Math.min(H - m, y))];
    return w;
  }

  // ---------- cenas animadas (só rodam quando estão visíveis) ----------
  const cenas = new Set();
  const visiveis = new WeakSet();
  const obs = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); }
  }, { rootMargin: '100px' }) : null;
  function registrar(cv, passo) { const c = { cv, passo }; cenas.add(c); if (obs) obs.observe(cv); else visiveis.add(cv); return c; }
  let ultimo = performance.now();
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
    for (const c of cenas) if (visiveis.has(c.cv) && document.body.contains(c.cv)) { try { c.passo(dt); } catch (e) { console.error(e); } }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // cena do topo: a aranha passeia, caça os insetos que aparecem e persegue o ponteiro
  function cenaHeroi(cv) {
    const Z = cv.clientWidth < 700 ? 0.85 : 1.0; // tamanho de verdade, como no PC (maior dava medo)
    let W = 0, H = 0, w = null, sp = null, proximo = 2;
    const ajustar = () => {
      const r = cv.getBoundingClientRect();
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      W = r.width / Z; H = r.height / Z;
      if (!w) {
        w = mundo(W, H);
        // a cada visita, uma das 12 aranhas aparece
        const lista = Progresso.ORDEM_VISUAIS, sorteada = lista[(Math.random() * lista.length) | 0];
        sp = new Spider(W * 0.72, H * 0.55, { palette: sorteada, size: 'media', seed: 3, xp: 300, xpv: Progresso.XP_VERSAO });
        sp.heading = Math.PI * 0.9; sp.snapFeet(); w.spiders = [sp]; sp.hunger = 0.8;
      } else { w.W = W; w.H = H; w.rects = [{ x: 0, y: 0, w: W, h: H }]; w.primary = w.rects[0]; w.clampPoint = mundo(W, H).clampPoint; }
    };
    ajustar(); addEventListener('resize', ajustar);
    const heroi = cv.parentElement;
    heroi.addEventListener('mousemove', (e) => {
      const r = cv.getBoundingClientRect(), c = w.cursor, x = (e.clientX - r.left) / Z, y = (e.clientY - r.top) / Z;
      const agora = performance.now() / 1000;
      if (c.tt != null) { const d = Math.max(1 / 240, agora - c.tt); c.vx = c.vx * 0.6 + ((x - c.x) / d) * 0.4; c.vy = c.vy * 0.6 + ((y - c.y) / d) * 0.4; if (x !== c.x || y !== c.y) c.lastMove = w.t; }
      c.x = x; c.y = y; c.tt = agora; c.present = true;
    });
    heroi.addEventListener('mouseleave', () => { w.cursor.present = false; w.cursor.x = -9999; });
    const g = cv.getContext('2d');
    registrar(cv, (dt) => {
      w.t += dt;
      const c = w.cursor; c.speed = w.t - c.lastMove > 0.1 ? c.speed * 0.8 : Math.hypot(c.vx, c.vy);
      proximo -= dt;
      if (proximo <= 0 && w.insects.filter((i) => i.alive).length < 2) {
        proximo = 5 + Math.random() * 6;
        const tipos = ['mosca', 'mosquito', 'mariposa', 'joaninha', 'borboleta', 'formiga', 'varejeira'];
        const t = tipos[(Math.random() * tipos.length) | 0];
        const lado = Math.random() < 0.5;
        w.insects.push(new Insect(t, lado ? -20 : W + 20, H * (0.25 + Math.random() * 0.5), W, H));
      }
      for (const ins of w.insects) ins.update(dt, w);
      w.insects = w.insects.filter((i) => i.alive);
      sp.hunger = Math.max(sp.hunger, 0.55);
      sp.update(dt, w);
      const k = Z * dpr;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, 0, 0);
      for (const ins of w.insects) if (ins.state !== 'fly') ins.draw(g);
      sp.draw(g, k);
      for (const ins of w.insects) if (ins.state === 'fly') ins.draw(g);
    });
  }

  // vitrine de uma aranha: passeia dentro do cartão
  function cenaAranha(cv, palette) {
    const Z = 1.5;
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    const W = cv.clientWidth / Z, H = cv.clientHeight / Z;
    const w = mundo(W, H); w.huntCursor = false;
    const sp = new Spider(W / 2, H / 2, { palette, size: 'media', seed: 9, xp: 200, xpv: Progresso.XP_VERSAO });
    sp.heading = -0.5; sp.snapFeet(); w.spiders = [sp];
    const g = cv.getContext('2d');
    registrar(cv, (dt) => {
      w.t += dt; sp.update(dt, w);
      const k = Z * dpr;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, 0, 0); sp.draw(g, k);
    });
  }
  // vitrine de um inseto: alterna pousado e voando (a formiga anda)
  function cenaInseto(cv, tipo) {
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
    const ins = new Insect(tipo, 0, 0, 100, 100);
    ins.x = 0; ins.y = 0; ins.z = 0; ins.seed = 1.3;
    const Z = (cv.clientWidth / 300) * (tipo === 'borboleta' || tipo === 'cigarra' ? 5.6 : 7);
    const anda = tipo === 'formiga';
    let tt = Math.random() * 3;
    const g = cv.getContext('2d');
    registrar(cv, (dt) => {
      tt += dt; ins.t += dt;
      const voando = !anda && (tt % 7) < 3;
      ins.state = voando ? 'fly' : 'land'; ins.walking = anda;
      ins.z += ((voando ? 4 : 0) - ins.z) * Math.min(1, dt * 6);
      ins.heading = -0.45 + Math.sin(tt * 0.45) * 0.25;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr * Z, 0, 0, dpr * Z, (cv.width / 2), (cv.height / 2) + 4 * dpr);
      ins.draw(g);
    });
  }

  // ---------- montagem das seções ----------
  function montar() {
    for (const c of [...cenas]) if (!document.body.contains(c.cv)) cenas.delete(c);
    const lista = window.Progresso ? Progresso.ORDEM_VISUAIS : [];
    const rec = $('#recursos');
    if (rec) rec.innerHTML = T.rec.map(([ic, t, d]) => `<div class="recurso"><div class="ic">${ic}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('') + TXT.PLUS.recursos(T);
    const ga = $('#galeriaAranhas');
    if (ga) {
      ga.innerHTML = lista.map((k) => { const r = Progresso.VISUAIS[k].r; return `<div class="carta"><canvas data-k="${k}"></canvas><div class="info"><b>${esc(I('palettes.' + k))}</b><span class="tag r${r}">${esc(T.raridades[r])}</span><p>${esc(I('n.lookDesc.' + k))}</p><p style="color:var(--verde)"><b>${esc(I('n.temper.' + k)[0])}</b> · ${esc(I('n.temper.' + k)[1])}</p></div></div>`; }).join('') + TXT.PLUS.cartas(T, 'aranhas', BASE);
      for (const cv of $$('canvas', ga)) cenaAranha(cv, cv.dataset.k);
    }
    const gi = $('#galeriaInsetos');
    if (gi && window.Insect) {
      gi.innerHTML = Insect.ORDEM.map((k) => { const r = Insect.TYPES[k].rarity; return `<div class="carta"><canvas data-k="${k}"></canvas><div class="info"><b>${esc(I('bugNames.' + k))}</b><span class="tag r${r}">${esc(T.raridades[r])}</span><p>${esc(T.bugInfo[k])}</p></div></div>`; }).join('') + TXT.PLUS.cartas(T, 'insetos', BASE);
      for (const cv of $$('canvas', gi)) cenaInseto(cv, cv.dataset.k);
    }
    const fm = $('#faixaMedalhas');
    if (fm && window.Conquistas) {
      const amostra = [['cacadora', 2], ['bote', 1], ['tecela', 2], ['ponteiro', 0], ['companhia', 1], ['cigarra', 2], ['gourmet', 0], ['visual_metalica', 0], ['ferroada', 0], ['mudas', 2], ['coruja', 1], ['armadilha', 2]];
      fm.innerHTML = amostra.map(() => '<canvas width="156" height="156"></canvas>').join('');
      $$('canvas', fm).forEach((cv, i) => { const [id, n] = amostra[i]; Conquistas.desenhar(cv, Conquistas.porId(id), n, true, 1); });
      fm.insertAdjacentHTML('beforeend', TXT.PLUS.faixa(BASE));
      const mp = $('#mestraPlus');
      if (mp) mp.innerHTML = TXT.PLUS.mestra(T, lang, BASE);
      const mm = $('#mestra');
      if (mm) { mm.width = mm.height = 440; Conquistas.desenharSegredo(mm); }
    }
    for (const v of $$('.carta.plus video')) {
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      const tocar = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
      if (obs) new IntersectionObserver((es) => { for (const e of es) { if (e.isIntersecting) tocar(); else v.pause(); } }).observe(v); else tocar();
    }
    const ps = $('#passos');
    if (ps) ps.innerHTML = T.passos.map(([t, d]) => `<div class="passo"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
    montarGuia();
  }

  function montarGuia() {
    const gv = $('#guiaVisuais');
    if (gv && window.Progresso) {
      const linhas = Progresso.ORDEM_VISUAIS.map((k) => {
        const v = Progresso.VISUAIS[k];
        let como = T.jaLiberada;
        if (v.meta && v.meta.sorte) como = I('n.lookLuck');
        else if (v.r > 0) como = I('n.lookHints.' + k) + ' ' + T.ouSorte;
        return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('palettes.' + k))}</b><br><span style="color:var(--verde);font-size:13px">${esc(I('n.temper.' + k)[0])}</span></td><td><span class="tag r${v.r}">${esc(T.raridades[v.r])}</span></td><td>${esc(como)}</td></tr>`;
      }).join('');
      gv.innerHTML = `<table class="guia-tabela"><tr><th></th><th>${esc(T.colAranha)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colComo)}</th></tr>${linhas}${TXT.PLUS.linhasAranhas(T, BASE)}</table>`;
      for (const cv of $$('canvas', gv)) {
        const g = cv.getContext('2d');
        const sp = new Spider(0, 0, { palette: cv.dataset.k, size: 'media', seed: 5 });
        sp.heading = -Math.PI / 2 + 0.4; sp.abdAngle = sp.heading; sp.snapFeet(1, 0);
        g.save(); g.translate(96, 76); g.scale(3, 3); sp.draw(g, 3); g.restore();
      }
    }
    const gi = $('#guiaInsetos');
    if (gi && window.Insect) {
      const pesoTotal = Insect.ORDEM.reduce((a, k) => a + Insect.TYPES[k].weight, 0);
      const linhas = Insect.ORDEM.map((k) => {
        const t = Insect.TYPES[k], pct = (t.weight / pesoTotal) * 100;
        return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('bugNames.' + k))}</b></td><td><span class="tag r${t.rarity}">${esc(T.raridades[t.rarity])}</span></td><td>${esc(T.bugInfo[k])}</td><td>${pct.toLocaleString(lang === 'pt' ? 'pt-BR' : lang, { maximumFractionDigits: 1 })}%</td></tr>`;
      }).join('');
      gi.innerHTML = `<table class="guia-tabela"><tr><th></th><th>${esc(T.colInseto)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colJeito)}</th><th>${esc(T.colChance)}</th></tr>${linhas}${TXT.PLUS.linhasInsetos(T, BASE)}</table><p class="sub" style="font-size:14px;margin-top:10px">${esc(T.chanceNota)}</p>`;
      for (const cv of $$('canvas', gi)) {
        const g = cv.getContext('2d'), k = cv.dataset.k;
        const ins = new Insect(k, 0, 0, 100, 100);
        ins.x = 0; ins.y = 0; ins.z = 0; ins.state = 'land'; ins.heading = -0.5; ins.t = 1.3; ins.seed = 1.3;
        const z = k === 'borboleta' || k === 'cigarra' ? 5 : 7.5;
        g.save(); g.translate(96, 74); g.scale(z, z); ins.draw(g); g.restore();
      }
    }
    const gc = $('#guiaConquistas');
    if (gc && window.Conquistas) {
      let html = '';
      for (const [gk, G] of Object.entries(Conquistas.GRUPOS)) {
        html += `<div class="grupo-titulo"><i style="background:${G.cor}"></i>${esc(G.nome[lang])}</div><div class="conq-grade">`;
        Conquistas.LISTA.forEach((c, idx) => {
          if (c.g !== gk) return;
          const niveis = c.niveis.map((n, i) => { const metal = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : i; return `${T.metais[metal]}: ${Conquistas.texto(c, i, lang)}`; });
          html += `<div class="conq-linha"><div class="meds">${c.niveis.map((n, i) => `<canvas width="116" height="116" data-c="${idx}" data-i="${i}"></canvas>`).join('')}</div><div><b>${esc(c.nome[lang])}${c.secreta ? ' 🤫' : ''}</b>${niveis.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>`;
        });
        html += TXT.PLUS.conqGrupo(T, gk, lang, BASE) + '</div>';
      }
      html += `<div class="mestra-bloco" style="margin-top:20px"><canvas id="mestraGuia" width="440" height="440"></canvas><div><b>${esc(T.mestraNome)}</b><span>${esc(T.mestraDesc.replace('{total}', window.Conquistas ? Conquistas.TOTAL : ''))}</span></div></div>` + TXT.PLUS.mestra(T, lang, BASE);
      gc.innerHTML = html;
      for (const cv of $$('.conq-linha canvas', gc)) Conquistas.desenhar(cv, Conquistas.LISTA[+cv.dataset.c], +cv.dataset.i, true, 1);
      Conquistas.desenharSegredo($('#mestraGuia'));
    }
  }

  // ---------- início ----------
  const heroiCv = $('#heroi');
  if (heroiCv && window.Spider) cenaHeroi(heroiCv);
  aplicarIdioma(lang);
})();
