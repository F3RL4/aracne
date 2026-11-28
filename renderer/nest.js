// Ninho: retrato animado, nível, personalidade (tirada do comportamento real), números e ajustes.
(function () {
  const api = window.aracne;
  const $ = (id) => document.getElementById(id);
  let data = null, retrato = null;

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
    if ((p.eaten || 0) >= 8) t.push(['Comilona', `Já comeu ${p.eaten} insetos`]);
    if ((st.leaps || 0) >= 15 && (p.eaten || 0) / st.leaps >= 0.35) t.push(['Caçadora certeira', `Acerta ${Math.round((p.eaten / st.leaps) * 100)}% dos botes`]);
    if ((st.tows || 0) >= 2) t.push(['Arteira', `Roubou seu ponteiro ${st.tows} vezes`]);
    if ((st.dodges || 0) >= 10) t.push(['Esquiva', `Escapou do mouse ${st.dodges} vezes`]);
    if ((st.startles || 0) / horas >= 15) t.push(['Medrosa', `Leva ${Math.round(st.startles / horas)} sustos por hora`]);
    else if ((st.together || 0) > 3600 && (st.startles || 0) / horas < 4) t.push(['Tranquila', 'Quase nada a assusta']);
    if ((st.webs || 0) >= 2) t.push(['Tecelã', `Já teceu ${st.webs} teias`]);
    if (!t.length) t.push(['Recém-chegada', 'Ainda está conhecendo a sua tela']);
    return t.slice(0, 4);
  }

  function preencher() {
    const p = data.pet || {}, s = data.settings || {}, st = p.stats || {};
    const nome = s.name || 'Ferlinha';
    document.title = 'Ninho · ' + nome;
    if (document.activeElement !== $('nome')) $('nome').value = nome;
    const nv = nivelDe(p.xp);
    $('nivel').textContent = 'nível ' + nv;
    const dias = st.born ? Math.max(0, Math.floor((Date.now() - st.born) / 86400000)) : 0;
    const mudas = p.molted || 0;
    $('sub').textContent = `${dias === 0 ? 'Chegou hoje' : dias === 1 ? '1 dia com você' : dias + ' dias com você'} · ${mudas === 1 ? '1 troca de pele' : mudas + ' trocas de pele'}`;
    const base = 4 * nv * nv, prox = 4 * (nv + 1) * (nv + 1);
    const frac = Math.max(0, Math.min(1, ((p.xp || 0) - base) / (prox - base)));
    $('barra').style.width = Math.round(frac * 100) + '%';
    $('tracos').innerHTML = personalidade(p).map(([a, b]) => `<div class="traco"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('');
    const nums = [
      [p.eaten || 0, 'presas'], [st.leaps || 0, 'saltos'], [st.dodges || 0, 'fugas do mouse'], [st.startles || 0, 'sustos'],
      [st.tows || 0, 'ponteiros roubados'], [st.webs || 0, 'teias'], [mudas, 'trocas de pele'], [tempo(st.together), 'juntos'],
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
