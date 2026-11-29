// Site do Aracne: textos em pt/en (idioma automático), cena viva no topo, galerias e guia.
// Usa o mesmo motor do app (renderer/spider.js, insects.js), então o que se vê aqui é o que roda no PC.
(function () {
  const REPO = 'F3RL4/aracne';
  const TXT = {
    pt: {
      navAranhas: 'Aranhas', navInsetos: 'Insetos', navConquistas: 'Conquistas', navGuia: 'Guia completo', navBaixar: 'Baixar',
      selo: '🕷 Grátis para Windows 10 e 11',
      titulo: 'Uma <em>aranhinha de estimação</em> na sua área de trabalho.',
      lead: 'A Ferlinha é uma papa-moscas, a aranha mais simpática que existe: olhos grandes, curiosa e totalmente inofensiva. Ela passeia pela tela, caça insetos, tece a teia num cantinho e cresce com você. E quando você larga o PC, vem brincar com o seu ponteiro.',
      baixar: 'Baixar para Windows', demo: 'Ver no navegador',
      miniVersao: 'Versão {v} · grátis · sem anúncios · código aberto',
      dica: 'mexa o mouse devagar perto dela 🙂',
      recTitulo: 'Feita de código, viva de verdade',
      recSub: 'Nada de vídeo em loop: cada passo, salto e pelo é calculado na hora. Ela reage a você e ao que acontece na tela.',
      rec: [
        ['🦗', 'Caça de verdade', 'Espreita, agacha e dá o bote em moscas, mariposas, formigas e até libélulas.'],
        ['🕸️', 'Tece a teia', 'Escolhe um canto da tela e tece fio por fio. Inseto que encosta, gruda.'],
        ['🐚', 'Cresce trocando de pele', 'A cada nível ela troca de pele, e a pele velha vira medalha na coleção.'],
        ['🖱️', 'Brinca com o ponteiro', 'Persegue o cursor, foge se você chegar rápido e até rouba o ponteiro quando o PC fica parado.'],
        ['👀', 'Percebe a tela', 'Janela abrindo perto dela? Susto. Movimento longe? Ela vira e fica olhando.'],
        ['🏅', 'Ninho, conquistas e álbum', '100 medalhas, 12 aranhas para descobrir, guia de insetos, fotos e a personalidade que ela vai mostrando.'],
      ],
      acaoTitulo: 'Veja ela em ação', acaoSub: 'Gravado de verdade: ela espreitando, saltando no inseto e brincando com o ponteiro.',
      aranhasTitulo: '12 aranhas para descobrir', aranhasSub: 'Inspiradas em papa-moscas reais. As comuns já vêm liberadas; as raras aparecem com metas ou por sorte numa troca de pele.',
      insetosTitulo: '12 insetos, cada um do seu jeito', insetosSub: 'Uns voam, outros andam, um pula e outro para no ar. Os mais raros brilham no escuro.',
      conqTitulo: '100 medalhas para conquistar', conqSub: 'Bronze, prata e ouro em caça, teia, ponteiro, convivência, travessuras e aranhas raras. E para quem pegar todas, a medalha mestra.',
      mestraNome: 'Lenda da área de trabalho', mestraDesc: 'A medalha mestra, só para quem ganhar todas as outras 99.',
      verGuia: 'Ver o guia completo (com spoilers)', linkGuia: '📖 Guia completo', comoLiberar: '📖 Como liberar cada aranha →', verInsetosGuia: '📖 Chance e jeito de cada inseto →', inicio: 'Início',
      instTitulo: 'Instalar leva um minuto',
      passos: [
        ['Baixe o instalador', 'Clique em “Baixar para Windows”. Tem também a versão portátil, que roda sem instalar.'],
        ['Abra o arquivo', 'Siga o instalador. Ela aparece na sua tela e um ícone de aranha fica na bandeja, perto do relógio.'],
        ['Visite o Ninho', 'Clique duas vezes no ícone da bandeja para abrir o Ninho: nome, visual, conquistas e ajustes.'],
      ],
      aviso: '<b>O Windows avisou “O Windows protegeu o computador”?</b> É porque o app ainda não tem assinatura digital paga. Clique em <b>Mais informações → Executar assim mesmo</b>. O código é aberto e está no GitHub.',
      rodape: 'Aracne · feito com carinho por Edimar Ferla · licença PolyForm Noncommercial',
      raridades: ['comum', 'incomum', 'rara', 'raríssima'],
      guiaTitulo: 'Guia completo do Aracne', guiaSub: 'Tudo o que dá para descobrir: como liberar cada aranha, como cada inseto se comporta e o que fazer para ganhar todas as medalhas. Atenção: spoilers!',
      gVisuais: 'Aranhas e como liberar', gInsetos: 'Insetos', gConquistas: 'Conquistas e medalhas',
      colAranha: 'Aranha', colRaridade: 'Raridade', colComo: 'Como liberar', colInseto: 'Inseto', colJeito: 'Jeito', colChance: 'Chance',
      jaLiberada: 'Já vem liberada', ouSorte: 'ou por sorte numa troca de pele',
      metais: ['Bronze', 'Prata', 'Ouro'],
      chanceNota: 'Chance de cada inseto que aparece (de dia; à noite o vaga-lume aparece 2,5× mais).',
      voltar: '← Voltar ao início',
      bugInfo: {
        mosquito: 'Voa em zigue-zague, leve e lento.', mosca: 'Rápida e desconfiada.', varejeira: 'Mosca verde metálica, ainda mais rápida.',
        formiga: 'Não voa: entra andando pela borda da tela e foge correndo.', joaninha: 'Voa devagar e pousa bastante.',
        abelha: 'Se o bote falhar, ela ferroa e a aranha fica tonta.', besouro: 'Casca dura: demora quase o dobro para comer.',
        gafanhoto: 'Anda e dá pulos grandes, com as asas rosadas abertas.', mariposa: 'Voo macio; pousa e fica parada.',
        borboleta: 'Voo lento e ondulado. Linda e rara.', vagalume: 'Pisca no escuro. Aparece mais à noite.', libelula: 'Para no ar e dispara de repente. Raríssima.',
      },
    },
    en: {
      navAranhas: 'Spiders', navInsetos: 'Bugs', navConquistas: 'Achievements', navGuia: 'Full guide', navBaixar: 'Download',
      selo: '🕷 Free for Windows 10 and 11',
      titulo: 'A little <em>pet spider</em> for your desktop.',
      lead: 'Ferlinha is a jumping spider, the friendliest spider there is: big eyes, curious and completely harmless. She wanders around your screen, hunts bugs, weaves her web in a cozy corner and grows with you. And when you step away, she comes to play with your pointer.',
      baixar: 'Download for Windows', demo: 'Try it in your browser',
      miniVersao: 'Version {v} · free · no ads · open source',
      dica: 'move your mouse slowly near her 🙂',
      recTitulo: 'Made of code, truly alive',
      recSub: 'No looping videos: every step, leap and hair is computed live. She reacts to you and to what happens on screen.',
      rec: [
        ['🦗', 'Real hunting', 'She stalks, crouches and pounces on flies, moths, ants and even dragonflies.'],
        ['🕸️', 'Weaves her web', 'She picks a screen corner and weaves it thread by thread. Bugs that touch it get stuck.'],
        ['🐚', 'Grows by molting', 'Each level she sheds her skin, and the old skin becomes a medal in her collection.'],
        ['🖱️', 'Plays with your pointer', 'She chases the cursor, runs if you rush at her, and even steals the pointer when the PC sits idle.'],
        ['👀', 'Notices the screen', 'A window pops up next to her? Startled. Movement far away? She turns and watches.'],
        ['🏅', 'Nest, achievements, album', '100 medals, 12 spiders to discover, a bug guide, photos and the personality she shows over time.'],
      ],
      acaoTitulo: 'See her in action', acaoSub: 'Recorded for real: stalking, leaping on a bug and playing with the pointer.',
      aranhasTitulo: '12 spiders to discover', aranhasSub: 'Inspired by real jumping spiders. Common looks come unlocked; rare ones show up through goals or by luck at a molt.',
      insetosTitulo: '12 bugs, each with its own ways', insetosSub: 'Some fly, some walk, one hops and another hovers. The rarest glow in the dark.',
      conqTitulo: '100 medals to earn', conqSub: 'Bronze, silver and gold for hunting, web, pointer play, time together, mischief and rare spiders. And for whoever gets them all, the master medal.',
      mestraNome: 'Desktop legend', mestraDesc: 'The master medal, only for those who earn all the other 99.',
      verGuia: 'See the full guide (spoilers)', linkGuia: '📖 Full guide', comoLiberar: '📖 How to unlock each spider →', verInsetosGuia: '📖 Chance and behavior of each bug →', inicio: 'Home',
      instTitulo: 'Installing takes a minute',
      passos: [
        ['Download the installer', 'Click “Download for Windows”. There is also a portable version that runs without installing.'],
        ['Open the file', 'Follow the installer. She shows up on your screen and a spider icon sits in the tray, next to the clock.'],
        ['Visit her Nest', 'Double-click the tray icon to open the Nest: name, look, achievements and settings.'],
      ],
      aviso: '<b>Windows said “Windows protected your PC”?</b> That is because the app does not have a paid code-signing certificate yet. Click <b>More info → Run anyway</b>. The code is open on GitHub.',
      rodape: 'Aracne · made with care by Edimar Ferla · PolyForm Noncommercial license',
      raridades: ['common', 'uncommon', 'rare', 'very rare'],
      guiaTitulo: 'The complete Aracne guide', guiaSub: 'Everything there is to discover: how to unlock each spider, how each bug behaves and what it takes to earn every medal. Warning: spoilers!',
      gVisuais: 'Spiders and how to unlock them', gInsetos: 'Bugs', gConquistas: 'Achievements and medals',
      colAranha: 'Spider', colRaridade: 'Rarity', colComo: 'How to unlock', colInseto: 'Bug', colJeito: 'Behavior', colChance: 'Chance',
      jaLiberada: 'Unlocked from the start', ouSorte: 'or by luck at a molt',
      metais: ['Bronze', 'Silver', 'Gold'],
      chanceNota: 'Chance for each bug that shows up (daytime; at night the firefly is 2.5× more likely).',
      voltar: '← Back to the start',
      bugInfo: {
        mosquito: 'Zigzags around, light and slow.', mosca: 'Fast and wary.', varejeira: 'Metallic green fly, even faster.',
        formiga: 'Does not fly: walks in from the screen edge and runs away.', joaninha: 'Flies slowly and lands a lot.',
        abelha: 'Miss the pounce and it stings — the spider gets dazed.', besouro: 'Hard shell: takes almost twice as long to eat.',
        gafanhoto: 'Walks and makes big hops with its pink wings open.', mariposa: 'Soft flight; lands and stays still.',
        borboleta: 'Slow, fluttering flight. Beautiful and rare.', vagalume: 'Blinks in the dark. Shows up more at night.', libelula: 'Hovers, then darts off. Very rare.',
      },
    },
  };

  // ---------- idioma: Brasil (ou navegador em português) abre em pt; o resto em inglês ----------
  function idiomaInicial() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'pt' || q === 'en') return q;
    try { const s = localStorage.getItem('aracne-lang'); if (s === 'pt' || s === 'en') return s; } catch { /* ignora */ }
    const langs = navigator.languages || [navigator.language || ''];
    if (langs.some((l) => /^pt/i.test(l))) return 'pt';
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (/^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Maceio|Araguaina|Santarem|Noronha|Eirunepe)$/.test(tz)) return 'pt';
    } catch { /* ignora */ }
    return 'en';
  }
  let lang = idiomaInicial();
  let T = TXT[lang], I = window.I18N ? I18N.make(lang) : (k) => k;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let versao = '';

  function aplicarIdioma(l) {
    lang = l; T = TXT[l]; I = window.I18N ? I18N.make(l) : I;
    try { localStorage.setItem('aracne-lang', l); } catch { /* ignora */ }
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
    for (const el of $$('[data-t]')) { const v = T[el.dataset.t]; if (typeof v === 'string') el.innerHTML = v.replace('{v}', versao || '…'); }
    for (const b of $$('.lang button')) b.classList.toggle('on', b.dataset.l === l);
    montar();
  }
  for (const b of $$('.lang button')) b.addEventListener('click', () => aplicarIdioma(b.dataset.l));

  // ---------- versão e link de download (última release no GitHub) ----------
  let linkInstalador = `https://github.com/${REPO}/releases/latest`;
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => (r.ok ? r.json() : null)).then((rel) => {
    if (!rel) return;
    versao = String(rel.tag_name || '').replace(/^v/, '');
    const a = (rel.assets || []).find((x) => /^Aracne-Instalador-.*\.exe$/.test(x.name));
    if (a) linkInstalador = a.browser_download_url;
    for (const el of $$('[data-t="miniVersao"]')) el.innerHTML = T.miniVersao.replace('{v}', versao);
  }).catch(() => { /* fica o link para a página de releases */ });
  for (const b of $$('[data-baixar]')) b.addEventListener('click', (e) => { e.preventDefault(); location.href = linkInstalador; });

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
        sp = new Spider(W * 0.72, H * 0.55, { palette: 'noturna', size: 'media', seed: 3, xp: 300, xpv: Progresso.XP_VERSAO });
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
    const Z = (cv.clientWidth / 300) * (tipo === 'libelula' ? 5.2 : tipo === 'borboleta' ? 5.6 : 7);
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
    if (rec) rec.innerHTML = T.rec.map(([ic, t, d]) => `<div class="recurso"><div class="ic">${ic}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
    const ga = $('#galeriaAranhas');
    if (ga) {
      ga.innerHTML = lista.map((k) => { const r = Progresso.VISUAIS[k].r; return `<div class="carta"><canvas data-k="${k}"></canvas><div class="info"><b>${esc(I('palettes.' + k))}</b><span class="tag r${r}">${esc(T.raridades[r])}</span><p>${esc(I('n.lookDesc.' + k))}</p><p style="color:var(--verde)"><b>${esc(I('n.temper.' + k)[0])}</b> · ${esc(I('n.temper.' + k)[1])}</p></div></div>`; }).join('');
      for (const cv of $$('canvas', ga)) cenaAranha(cv, cv.dataset.k);
    }
    const gi = $('#galeriaInsetos');
    if (gi && window.Insect) {
      gi.innerHTML = Insect.ORDEM.map((k) => { const r = Insect.TYPES[k].rarity; return `<div class="carta"><canvas data-k="${k}"></canvas><div class="info"><b>${esc(I('bugNames.' + k))}</b><span class="tag r${r}">${esc(T.raridades[r])}</span><p>${esc(T.bugInfo[k])}</p></div></div>`; }).join('');
      for (const cv of $$('canvas', gi)) cenaInseto(cv, cv.dataset.k);
    }
    const fm = $('#faixaMedalhas');
    if (fm && window.Conquistas) {
      const amostra = [['cacadora', 2], ['bote', 1], ['tecela', 2], ['ponteiro', 0], ['companhia', 1], ['vagalume', 2], ['gourmet', 0], ['visual_pavao', 0], ['ferroada', 0], ['mudas', 2], ['coruja', 1], ['dragao', 2]];
      fm.innerHTML = amostra.map(() => '<canvas width="156" height="156"></canvas>').join('');
      $$('canvas', fm).forEach((cv, i) => { const [id, n] = amostra[i]; Conquistas.desenhar(cv, Conquistas.porId(id), n, true, 1); });
      const mm = $('#mestra');
      if (mm) { mm.width = mm.height = 440; Conquistas.desenharMestra(mm, true, 1, 0.6); }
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
        if (v.r === 3) como = I('n.lookLuck');
        else if (v.r > 0) como = I('n.lookHints.' + k) + ' ' + T.ouSorte;
        return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('palettes.' + k))}</b><br><span style="color:var(--verde);font-size:13px">${esc(I('n.temper.' + k)[0])}</span></td><td><span class="tag r${v.r}">${esc(T.raridades[v.r])}</span></td><td>${esc(como)}</td></tr>`;
      }).join('');
      gv.innerHTML = `<table class="guia-tabela"><tr><th></th><th>${esc(T.colAranha)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colComo)}</th></tr>${linhas}</table>`;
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
        return `<tr><td><canvas data-k="${k}" width="192" height="144"></canvas></td><td><b>${esc(I('bugNames.' + k))}</b></td><td><span class="tag r${t.rarity}">${esc(T.raridades[t.rarity])}</span></td><td>${esc(T.bugInfo[k])}</td><td>${pct.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 1 })}%</td></tr>`;
      }).join('');
      gi.innerHTML = `<table class="guia-tabela"><tr><th></th><th>${esc(T.colInseto)}</th><th>${esc(T.colRaridade)}</th><th>${esc(T.colJeito)}</th><th>${esc(T.colChance)}</th></tr>${linhas}</table><p class="sub" style="font-size:14px;margin-top:10px">${esc(T.chanceNota)}</p>`;
      for (const cv of $$('canvas', gi)) {
        const g = cv.getContext('2d'), k = cv.dataset.k;
        const ins = new Insect(k, 0, 0, 100, 100);
        ins.x = 0; ins.y = 0; ins.z = 0; ins.state = 'land'; ins.heading = -0.5; ins.t = 1.3; ins.seed = 1.3;
        const z = k === 'libelula' ? 4.4 : k === 'borboleta' ? 5 : 7.5;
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
        html += '</div>';
      }
      html += `<div class="mestra-bloco" style="margin-top:20px"><canvas id="mestraGuia" width="440" height="440"></canvas><div><b>${esc(T.mestraNome)}</b><span>${esc(T.mestraDesc)}</span></div></div>`;
      gc.innerHTML = html;
      for (const cv of $$('.conq-linha canvas', gc)) Conquistas.desenhar(cv, Conquistas.LISTA[+cv.dataset.c], +cv.dataset.i, true, 1);
      Conquistas.desenharMestra($('#mestraGuia'), true, 1, 0.6);
    }
  }

  // ---------- início ----------
  const heroiCv = $('#heroi');
  if (heroiCv && window.Spider) cenaHeroi(heroiCv);
  aplicarIdioma(lang);
})();
