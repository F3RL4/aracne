// Ninho: retrato animado, nível, personalidade (tirada do comportamento real), números e ajustes.
(function () {
  const api = window.aracne;
  const $ = (id) => document.getElementById(id);
  let data = null, retrato = null;
  let T = (k) => k, langAplicado = null;
  // aplica o idioma aos textos fixos da página (marcados com data-i18n)
  function traduzir(lang) {
    if (!window.I18N || lang === langAplicado) return;
    langAplicado = lang; T = I18N.make(lang);
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = T(el.dataset.i18n);
    for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = T(el.dataset.i18nTitle);
    const preencherOpcoes = (id, dict) => { for (const o of $(id).options) if (dict[o.value]) o.textContent = dict[o.value]; };
    preencherOpcoes('palette', T('palettes')); preencherOpcoes('size', T('sizes')); preencherOpcoes('webCorner', T('corners'));
  }

  const nivelDe = (xp) => Math.floor(Math.sqrt((xp || 0) / 4));
  const tempo = (s) => {
    s = Math.round(s || 0);
    if (s < 60) return s + ' s';
    const m = Math.round(s / 60);
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // traços de personalidade a partir do que ela fez de verdade
  function personalidade(p) {
    const st = p.stats || {};
    const horas = Math.max(0.25, (st.together || 0) / 3600);
    const t = [];
    const tr = (k, n) => { const [a, b] = T('n.traits.' + k); return [a, b.replace('{n}', n)]; };
    if ((p.eaten || 0) >= 8) t.push(tr('glutton', p.eaten));
    if ((st.leaps || 0) >= 15 && (p.eaten || 0) / st.leaps >= 0.35) t.push(tr('sharp', Math.round((p.eaten / st.leaps) * 100)));
    if ((st.tows || 0) >= 2) t.push(tr('mischief', st.tows));
    if ((st.dodges || 0) >= 10) t.push(tr('dodgy', st.dodges));
    if ((st.startles || 0) / horas >= 15) t.push(tr('jumpy', Math.round(st.startles / horas)));
    else if ((st.together || 0) > 3600 && (st.startles || 0) / horas < 4) t.push(tr('calm', 0));
    if ((st.webs || 0) >= 2) t.push(tr('weaver', st.webs));
    if (!t.length) t.push(tr('newbie', 0));
    return t.slice(0, 4);
  }

  function preencher() {
    traduzir(data.lang || 'pt');
    const p = data.pet || {}, s = data.settings || {}, st = p.stats || {};
    const nome = s.name || 'Ferlinha';
    document.title = T('nest') + ' · ' + nome;
    if (document.activeElement !== $('nome')) $('nome').value = nome;
    const nv = nivelDe(p.xp);
    $('nivel').textContent = T('level') + ' ' + nv;
    const dias = st.born ? Math.max(0, Math.floor((Date.now() - st.born) / 86400000)) : 0;
    const mudas = p.molted || 0;
    $('sub').textContent = `${dias === 0 ? T('n.today') : dias === 1 ? T('n.oneDay') : T('n.days', { n: dias })} · ${mudas === 1 ? T('n.oneMolt') : T('n.molts', { n: mudas })}`;
    const base = 4 * nv * nv, prox = 4 * (nv + 1) * (nv + 1);
    const frac = Math.max(0, Math.min(1, ((p.xp || 0) - base) / (prox - base)));
    $('barra').style.width = Math.round(frac * 100) + '%';
    $('tracos').innerHTML = personalidade(p).map(([a, b]) => `<div class="traco"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('');
    const nums = [
      [p.eaten || 0, T('n.stats.prey')], [st.leaps || 0, T('n.stats.leaps')], [st.dodges || 0, T('n.stats.dodges')], [st.startles || 0, T('n.stats.startles')],
      [st.tows || 0, T('n.stats.tows')], [st.webs || 0, T('n.stats.webs')], [mudas, T('n.stats.molts')], [tempo(st.together), T('n.stats.together')],
    ];
    $('numeros').innerHTML = nums.map(([v, l]) => `<div class="num"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    for (const k of ['palette', 'size', 'webCorner']) if (document.activeElement !== $(k)) $(k).value = s[k] || $(k).options[0].value;
    $('allMonitors').checked = s.allMonitors !== false;
    $('playCursor').checked = s.playCursor !== false;
    $('huntCursor').checked = s.huntCursor !== false;
    $('showStatus').checked = !!s.showStatus;
    // retrato com o visual escolhido
    if (!retrato || retrato.paletteKey !== (s.palette || 'noturna')) {
      retrato = new Spider(66, 72, { palette: s.palette || 'noturna', size: 'grande', seed: p.seed || 1 });
      retrato.heading = -Math.PI / 2 + 0.35;
      retrato.abdAngle = retrato.heading;
      retrato.snapFeet(1, 0);
      retrato.setState('idle', { dur: 1e9 });
    }
  }

  async function atualizar() {
    try { data = await api.nestData(); if (data) preencher(); } catch { /* ignora */ }
  }

  // nome e ajustes
  $('nome').addEventListener('change', () => { const v = $('nome').value.trim().slice(0, 24); if (v) api.nestSet('name', v); });
  $('nome').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('nome').blur(); });
  for (const k of ['palette', 'size', 'webCorner']) $(k).addEventListener('change', () => api.nestSet(k, $(k).value));
  for (const k of ['allMonitors', 'playCursor', 'huntCursor', 'showStatus']) $(k).addEventListener('change', () => api.nestSet(k, $(k).checked));

  // retrato animado: parada, respirando, olhando em volta e ajeitando as pernas
  const cv = $('retrato'), ctx = cv.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  cv.width = 132 * dpr; cv.height = 132 * dpr;
  const mundo = {
    t: 0, W: 132, H: 132, insects: [], spiders: [], web: null,
    cursor: { x: -999, y: -999, vx: 0, vy: 0, speed: 0, lastMove: -99, present: false },
    webEnabled: false, huntCursor: false, playCursor: false, idleSec: 0, cursorCarry: false, pressing: false, screenBusyT: -999,
  };
  let last = performance.now();
  function quadro(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (retrato) {
      mundo.t += dt;
      retrato.update(dt, mundo);
      if (retrato.state !== 'idle') retrato.setState('idle', { dur: 1e9 });
      retrato.x = 66; retrato.y = 72; retrato.speed = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, 132, 132);
      retrato.draw(ctx, dpr);
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  atualizar();
  setInterval(atualizar, 2000);
})();
