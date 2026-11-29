// Ninho: perfil da aranha. Retrato animado, ações rápidas, nível, personalidade (tirada do
// comportamento real), números, calendário de tempo juntos, coleção de mudas, guia de insetos, álbum e ajustes.
(function () {
  const api = window.aracne;
  const $ = (id) => document.getElementById(id);
  let data = null, retrato = null, albumVersao = -1;
  let T = (k) => k, langAplicado = null, locale = 'pt-BR';

  // ---------- idioma ----------
  function traduzir(lang) {
    if (!window.I18N || lang === langAplicado) return;
    langAplicado = lang; T = I18N.make(lang);
    locale = lang === 'pt' ? 'pt-BR' : 'en-US';
    document.documentElement.lang = locale;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = T(el.dataset.i18n);
    for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = T(el.dataset.i18nTitle);
    const opcoes = (id, dict) => { for (const o of $(id).options) if (dict[o.value]) o.textContent = dict[o.value]; };
    opcoes('palette', T('palettes')); opcoes('size', T('sizes')); opcoes('webCorner', T('corners'));
    albumVersao = -1;
    acoesChave = '';
  }

  const xpDoPet = (p) => Progresso.xpDe(p);
  const tempo = (s) => {
    s = Math.round(s || 0);
    if (s < 60) return s + ' s';
    const m = Math.round(s / 60);
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  };
  const dataCurta = (ts) => new Date(ts).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nomeBicho = (k) => (T('bugNames.' + k) || k);

  // ---------- ações rápidas (as mesmas do menu da bandeja) ----------
  let acoesChave = '';
  function acoes(s, nome) {
    const lista = [
      ['spawn', '🪰 ' + T('spawnInsect')],
      ['photo', '📷 ' + T('takePhoto', { name: nome })],
      ['toggle', (s.hidden ? '👁 ' + T('showSpider') : '🙈 ' + T('hideSpider'))],
      ['clearWeb', '🧹 ' + T('clearWeb')],
      ['update', '🔄 ' + (data.updateReady ? T('restartToUpdate', { v: data.updateReady }) : T('checkUpdates'))],
      ['help', '❔ ' + T('help')],
      ['logs', '📁 ' + T('openLogs')],
    ];
    const chave = JSON.stringify(lista) + data.version;
    if (chave === acoesChave) return;
    acoesChave = chave;
    $('acoes').innerHTML = lista.map(([k, l]) => `<button data-a="${k}">${esc(l)}</button>`).join('') + `<span class="versao">Aracne v${esc(data.version || '')}</span>`;
    for (const b of $('acoes').querySelectorAll('button')) b.addEventListener('click', () => { api.nestAction(b.dataset.a); setTimeout(atualizar, 400); });
  }

  // ---------- personalidade ----------
  function personalidade(p, nome) {
    const st = p.stats || {};
    const juntos = st.together || 0;
    if (juntos < 3600) return { cedo: T('n.tooEarly', { name: nome }) };
    const horas = juntos / 3600;
    const t = [];
    const tr = (k, vars) => { const [a, b] = T('n.traits.' + k); return [a, b.replace(/\{(\w+)\}/g, (_, x) => (vars && vars[x] != null ? vars[x] : ''))]; };
    const susto = (st.startles || 0) / horas;
    if ((p.eaten || 0) >= 8) t.push(tr('glutton', { n: p.eaten }));
    if ((st.pounces || 0) >= 5) t.push(tr('hunter', { n: st.pounces, m: st.cursorCaught || 0 }));
    if ((st.leaps || 0) >= 15 && (p.eaten || 0) / st.leaps >= 0.35) t.push(tr('sharp', { n: Math.round((p.eaten / st.leaps) * 100) }));
    if ((st.tows || 0) >= 2) t.push(tr('mischief', { n: st.tows }));
    if ((st.dodges || 0) >= 10) t.push(tr('dodgy', { n: st.dodges }));
    if (susto >= 15) t.push(tr('jumpy', { n: Math.round(susto) }));
    else if (susto < 1) t.push(tr('bold'));
    if ((st.pickups || 0) >= 5) t.push(tr('handled', { n: st.pickups }));
    if ((st.rebuilt || 0) >= 2) t.push(tr('persistent', { n: st.rebuilt }));
    if ((st.webs || 0) >= 2) t.push(tr('weaver', { n: st.webs }));
    if (window.Insect && Insect.ORDEM.every((k) => st.bugs && st.bugs[k] && st.bugs[k].n > 0)) t.push(tr('gourmet'));
    if ((p.molted || 0) >= 5) t.push(tr('veteran', { n: p.molted }));
    const h = Array.isArray(st.hours) ? st.hours : [];
    const soma = (a, b) => { let s = 0; for (let i = a; i !== b; i = (i + 1) % 24) s += h[i] || 0; return s; };
    const total = h.reduce((a, b) => a + (b || 0), 0);
    if (total > 3600) {
      if (soma(22, 4) / total > 0.4) t.push(tr('nightOwl'));
      else if (soma(5, 9) / total > 0.35) t.push(tr('earlyBird'));
      else if (soma(9, 18) / total > 0.6) t.push(tr('dayBuddy'));
    }
    if (!t.length) t.push(tr('calm'));
    return { tracos: t.slice(0, 6) };
  }

  // ---------- calendário: um quadrado por dia, mais escuro quanto mais tempo juntos ----------
  function calendario(st) {
    const dias = st.days || {};
    const SEM = 48;
    const hoje = new Date(Date.now() - 4 * 3600 * 1000); hoje.setHours(0, 0, 0, 0);
    const dow = (hoje.getDay() + 6) % 7;
    const inicio = new Date(hoje); inicio.setDate(hoje.getDate() - dow - (SEM - 1) * 7);
    const chave = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const nivel = (s) => (s <= 0 ? 0 : s < 900 ? 1 : s < 3600 ? 2 : s < 10800 ? 3 : 4);
    let html = '', totalS = 0, comDias = 0;
    const meses = [];
    for (let w = 0; w < SEM; w++) {
      for (let d = 0; d < 7; d++) {
        const dia = new Date(inicio); dia.setDate(inicio.getDate() + w * 7 + d);
        if (dia > hoje) { html += '<i style="visibility:hidden"></i>'; continue; }
        const s = dias[chave(dia)] || 0;
        if (s > 0) { totalS += s; comDias++; }
        const quando = dia.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
        html += `<i class="c${nivel(s)}" title="${esc(s > 0 ? T('n.calOn', { date: quando, dur: tempo(s) }) : T('n.calOff', { date: quando }))}"></i>`;
        if (d === 0 && dia.getDate() <= 7) meses.push(dia.toLocaleDateString(locale, { month: 'short' }));
      }
    }
    $('cal').innerHTML = html;
    $('meses').innerHTML = meses.slice(-12).map((m) => `<span>${esc(m)}</span>`).join('');
    $('calSum').textContent = T('n.calSum', { w: SEM, dur: tempo(totalS), d: comDias });
  }

  // ---------- coleção de mudas: medalhas em conjuntos de 7, cada pele com a cor do inseto mais comido ----------
  const MATERIAIS = [
    ['#f4efe3', '#d9cfbd', '#b8ad97'], ['#f6c46b', '#d68b2c', '#9a5a14'], ['#eef1f4', '#b9c2cc', '#7f8a96'],
    ['#fbe38a', '#e0b331', '#a77b10'], ['#d9e4ff', '#8ea3e8', '#4b5bb0'],
  ];
  function material(i) {
    if (i < MATERIAIS.length) return MATERIAIS[i];
    const h = (i * 67) % 360;
    return [`hsl(${h},70%,85%)`, `hsl(${h},55%,60%)`, `hsl(${h},50%,38%)`];
  }
  function desenharMedalha(cv, mat, muda) {
    const g = cv.getContext('2d'), S = cv.width, c = S / 2;
    g.clearRect(0, 0, S, S);
    if (!muda) { g.setLineDash([4, 4]); g.strokeStyle = '#cfc6b5'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, S * 0.42, 0, Math.PI * 2); g.stroke(); return; }
    const gr = g.createRadialGradient(c - S * 0.12, c - S * 0.14, S * 0.05, c, c, S * 0.48);
    gr.addColorStop(0, mat[0]); gr.addColorStop(0.6, mat[1]); gr.addColorStop(1, mat[2]);
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, S * 0.46, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(c, c, S * 0.36, 0, Math.PI * 2); g.fill();
    const cor = (muda.type && window.Insect && Insect.TYPES[muda.type] && Insect.TYPES[muda.type].cor) || '#8a8378';
    g.save(); g.translate(c, c); g.scale(S / 64, S / 64); g.globalAlpha = 0.85;
    g.strokeStyle = cor; g.fillStyle = cor; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 1.6;
    const pernas = [[[2, -4], [8, -12], [7, -17]], [[3, -2], [11, -6], [14, -11]], [[3, 1], [12, 1], [15, 7]], [[2, 3], [8, 8], [9, 15]]];
    for (const s of [1, -1]) for (const [a, b, e] of pernas) { g.beginPath(); g.moveTo(a[0] * s, a[1]); g.lineTo(b[0] * s, b[1]); g.lineTo(e[0] * s, e[1]); g.stroke(); }
    g.beginPath(); g.ellipse(0, -4, 3.6, 3.4, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(0, 4.5, 4.6, 6, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    g.fillStyle = mat[2]; g.font = `bold ${Math.round(S * 0.15)}px Segoe UI`; g.textAlign = 'center';
    g.fillText(String(muda.level), c, S - S * 0.1);
  }
  function colecao(p, nome) {
    const mudas = (p.stats && p.stats.molts) || [];
    if (!mudas.length) { $('colecao').innerHTML = `<div class="nota">${esc(T('n.colEmpty', { name: nome }))}</div>`; return; }
    const nomes = T('n.materials') || [];
    let html = '';
    for (let k = Math.ceil(mudas.length / 7) - 1; k >= 0; k--) {
      const completo = mudas.length >= (k + 1) * 7;
      html += `<div class="cartao conjunto"><h3>${esc(nomes[k] || T('n.colN', { n: k + 1 }))} <small>${esc(completo ? T('n.colDone') : T('n.colWip'))}</small></h3><div class="medalhas">`;
      for (let i = 0; i < 7; i++) html += `<canvas width="96" height="96" data-k="${k}" data-i="${k * 7 + i}"></canvas>`;
      html += '</div></div>';
    }
    $('colecao').innerHTML = html;
    for (const cv of $('colecao').querySelectorAll('canvas')) {
      const i = +cv.dataset.i, muda = mudas[i];
      desenharMedalha(cv, material(+cv.dataset.k), muda);
      if (muda) cv.title = T('n.medal', { n: i + 1, level: muda.level, date: dataCurta(muda.date) }) + (muda.type ? '\n' + T('n.medalTint', { bug: T('bugs.' + muda.type) }) : '');
    }
  }

  // ---------- conquistas ----------
  function conquistas(p, estados) {
    const L = langAplicado === 'en' ? 'en' : 'pt';
    const ganhas = estados.reduce((a, e) => a + e.tem, 0), total = Conquistas.TOTAL;
    const mestra = ganhas >= total;
    $('achSeen').textContent = T('n.achSeen', { n: ganhas + (mestra ? 1 : 0), t: total + 1 });
    const fmt = (v) => (Number.isInteger(v) ? v : v.toLocaleString(locale, { maximumFractionDigits: 1 }));
    let html = `<div class="mestra"><canvas width="240" height="240" id="medMestra"></canvas><div><b>${esc(Conquistas.MESTRA.nome[L])}</b>
      ${esc(Conquistas.MESTRA.desc[L].replace('{n}', total))}<br><span class="rar3">${esc(mestra ? T('n.achDone') : T('n.achSeen', { n: ganhas, t: total }))}</span></div></div>`;
    for (const [gk, G] of Object.entries(Conquistas.GRUPOS)) {
      html += `<div class="grupo-ach"><i style="background:${G.cor}"></i>${esc(G.nome[L])}</div><div class="conqs">`;
      Conquistas.LISTA.forEach((c, idx) => {
        if (c.g !== gk) return;
        const e = estados[idx];
        const escondida = !e.tem && (c.secreta || c.oculto);
        const nome = escondida ? T('n.guideUnknown') : c.nome[L];
        let linha, frac = e.frac;
        if (e.tem >= e.total) { linha = T('n.achDone'); frac = 1; }
        else if (!e.tem && c.secreta) { linha = T('n.achSecret'); frac = 0; }
        else {
          const metal = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : e.tem;
          linha = `${T('n.tiersCap')[metal]}: ${Conquistas.texto(c, e.tem, L)}` + (c.niveis[e.tem] > 1 ? ` (${fmt(Math.min(e.valor, e.prox))}/${e.prox})` : '');
        }
        html += `<div class="conq"><div class="meds">`;
        for (let i = 0; i < c.niveis.length; i++) html += `<canvas width="92" height="92" data-c="${idx}" data-i="${i}" data-g="${i < e.tem ? 1 : 0}" data-f="${i === e.tem && !(c.secreta && !e.tem) ? e.frac : 0}" data-s="${c.secreta && !e.tem ? 1 : 0}"></canvas>`;
        html += `</div><div style="flex:1"><b>${esc(nome)}</b>${esc(linha)}${e.tem < e.total && !(c.secreta && !e.tem) ? `<div class="mini"><div style="width:${Math.round(frac * 100)}%;background:${G.cor}"></div></div>` : ''}</div></div>`;
      });
      html += '</div>';
    }
    $('conquistas').innerHTML = html;
    Conquistas.desenharMestra($('medMestra'), mestra, ganhas / total, 0.6);
    for (const cv of $('conquistas').querySelectorAll('.conq canvas')) {
      const c = Conquistas.LISTA[+cv.dataset.c];
      if (cv.dataset.s === '1') { Conquistas.desenhar(cv, { ...c, icone: 'segredo' }, +cv.dataset.i, false, 0); continue; }
      Conquistas.desenhar(cv, c, +cv.dataset.i, cv.dataset.g === '1', +cv.dataset.f);
    }
  }

  // ---------- visuais (raridade: metas e sorte nas mudas) ----------
  function visuais(st, atual) {
    const ordem = Progresso.ORDEM_VISUAIS;
    const livres = ordem.filter((k) => Progresso.liberado(k, st) || k === atual);
    $('looksSeen').textContent = T('n.looksSeen', { n: livres.length, t: ordem.length });
    $('visuais').innerHTML = ordem.map((k) => {
      const livre = livres.includes(k), r = Progresso.VISUAIS[k].r;
      let dica;
      if (livre) dica = k === atual ? T('n.lookInUse') : T('n.lookPick');
      else if (r === 3) dica = T('n.lookLuck');
      else {
        const m = Progresso.meta(k, st);
        dica = T('n.lookHints.' + k) + (m ? ` (${Math.min(m.tem, m.precisa)}/${m.precisa})` : '') + ' ' + T('n.lookOrLuck');
      }
      return `<div class="bicho visual${livre ? ' livre' : ''}${k === atual ? ' ativo' : ''}" data-k="${k}"><canvas width="192" height="144" data-k="${k}" data-v="${livre ? 1 : 0}"></canvas>
        <b>${esc(livre ? T('palettes.' + k) : T('n.guideUnknown'))}</b><span class="rar${r}">${esc(T('rarities.' + r))}</span>
        <span class="dica">${esc(dica)}</span></div>`;
    }).join('');
    for (const cv of $('visuais').querySelectorAll('canvas')) {
      const g = cv.getContext('2d');
      const sp = new Spider(96, 74, { palette: cv.dataset.k, size: 'media', seed: 5 });
      sp.heading = -Math.PI / 2 + 0.4; sp.abdAngle = sp.heading; sp.snapFeet(1, 0);
      g.save(); g.translate(96, 74); g.scale(1.8, 1.8); g.translate(-96, -74); sp.draw(g, 3.6); g.restore();
      if (cv.dataset.v !== '1') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, 192, 144); g.globalCompositeOperation = 'source-over'; }
    }
  }
  $('visuais').addEventListener('click', (e) => {
    const c = e.target.closest('.visual.livre');
    if (c && !c.classList.contains('ativo')) api.nestSet('palette', c.dataset.k);
  });

  // ---------- guia de insetos ----------
  function guia(st) {
    if (!window.Insect) return;
    const bugs = st.bugs || {};
    $('guideSeen').textContent = T('n.guideSeen', { n: Insect.ORDEM.filter((k) => bugs[k] && bugs[k].n > 0).length, t: Insect.ORDEM.length });
    $('guia').innerHTML = Insect.ORDEM.map((k) => {
      const b = bugs[k], visto = b && b.n > 0, rar = Insect.TYPES[k].rarity;
      return `<div class="bicho"><canvas width="144" height="112" data-k="${k}" data-v="${visto ? 1 : 0}"></canvas>
        <b>${esc(visto ? nomeBicho(k) : T('n.guideUnknown'))}</b><span class="rar${rar}">${esc(T('rarities.' + rar))}</span><br>
        ${visto ? esc(T('n.guideCaught', { n: b.n })) + '<br>' + esc(T('n.guideFirst', { date: dataCurta(b.first) })) : esc(T('n.guideNotSeen'))}</div>`;
    }).join('');
    for (const cv of $('guia').querySelectorAll('canvas')) {
      const g = cv.getContext('2d');
      const ins = new Insect(cv.dataset.k, 0, 0, 100, 100);
      ins.state = 'land'; ins.z = 0; ins.heading = -0.6; ins.t = 1.3;
      g.save(); g.translate(72, 60); g.scale(3.2, 3.2); g.translate(-ins.x, -ins.y); ins.draw(g); g.restore();
      if (cv.dataset.v !== '1') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#c9c1b2'; g.fillRect(0, 0, 144, 112); g.globalCompositeOperation = 'source-over'; }
    }
  }

  // ---------- álbum ----------
  let fotoAberta = null, nomeAlbum = '';
  async function album(nome) {
    nomeAlbum = nome;
    if (!api.nestAlbum || data.albumVersion === albumVersao) return;
    albumVersao = data.albumVersion;
    let fotos = [];
    try { fotos = await api.nestAlbum(); } catch { fotos = []; }
    $('albumCount').textContent = fotos.length ? T('n.albumCount', { n: fotos.length }) : '';
    if (!fotos.length) { $('album').innerHTML = `<div class="nota" style="grid-column:1/-1">${esc(T('n.albumEmpty', { name: nome }))}</div>`; return; }
    const legenda = (f) => (f.reason === 'molt' ? T('n.capMolt', { level: f.level || '' }) : f.reason === 'first' ? T('n.capFirst', { bug: nomeBicho(f.type).toLowerCase() }) : T('n.capManual'));
    const lista = fotos.slice().reverse();
    $('album').innerHTML = lista.map((f, i) => `<div class="foto" data-i="${i}"><img src="${f.url}" alt=""><div>${esc(legenda(f))}</div><div>${esc(dataCurta(f.date))}</div></div>`).join('');
    for (const el of $('album').querySelectorAll('.foto')) {
      el.addEventListener('click', () => {
        const f = lista[+el.dataset.i];
        $('fotoGrande').src = f.url; $('fotoLegenda').textContent = legenda(f) + ' · ' + dataCurta(f.date);
        fotoAberta = f;
        desarmarApagar();
        $('fotoApagar').hidden = !api.nestAlbumDelete;
        $('caixaFoto').hidden = false;
      });
    }
  }
  function fecharFoto() { $('caixaFoto').hidden = true; fotoAberta = null; desarmarApagar(); }
  // apagar pede um segundo clique (o botão fica vermelho perguntando se é isso mesmo)
  let apagarArmado = null;
  function desarmarApagar() {
    clearTimeout(apagarArmado); apagarArmado = null;
    const b = $('fotoApagar');
    b.classList.remove('certeza'); b.textContent = T('n.photoDelete');
  }
  $('fotoApagar').addEventListener('click', async (e) => {
    e.stopPropagation();
    const b = $('fotoApagar');
    if (!apagarArmado) {
      b.classList.add('certeza'); b.textContent = T('n.photoDeleteSure');
      apagarArmado = setTimeout(desarmarApagar, 4000);
      return;
    }
    const f = fotoAberta;
    fecharFoto();
    if (!f || !api.nestAlbumDelete) return;
    if (await api.nestAlbumDelete(f.file)) { albumVersao = -1; data.albumVersion = -2; album(nomeAlbum); }
  });
  $('fotoFechar').addEventListener('click', (e) => { e.stopPropagation(); fecharFoto(); });
  $('caixaFoto').addEventListener('click', fecharFoto);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharFoto(); });

  // ---------- montagem ----------
  let ultimoGuia = '', ultimaColecao = '', ultimoCal = '', ultimosVisuais = '', ultimasConquistas = '';
  function preencher() {
    traduzir(data.lang || 'pt');
    const p = data.pet || {}, s = data.settings || {}, st = p.stats || {};
    const nome = s.name || 'Ferlinha';
    document.title = T('nest') + ' · ' + nome;
    acoes(s, nome);
    $('agora').textContent = data.status || '';
    if (document.activeElement !== $('nome')) $('nome').value = nome;
    const prog = Progresso.progresso(xpDoPet(p));
    const nv = prog.nivel;
    $('nivel').textContent = T('level') + ' ' + nv;
    const dias = st.born ? Math.max(0, Math.floor((Date.now() - st.born) / 86400000)) : 0;
    const mudas = p.molted || 0;
    $('sub').textContent = `${dias === 0 ? T('n.today') : dias === 1 ? T('n.oneDay') : T('n.days', { n: dias })} · ${mudas === 1 ? T('n.oneMolt') : T('n.molts', { n: mudas })}`;
    $('barra').style.width = Math.round(Math.max(0, Math.min(1, prog.frac)) * 100) + '%';
    $('barraLegenda').textContent = T('n.xpProgress', { de: prog.de, para: prog.para, falta: prog.falta, prox: prog.proximo });
    const pers = personalidade(p, nome);
    $('tracos').innerHTML = pers.cedo ? `<div class="nota" style="grid-column:1/-1">${esc(pers.cedo)}</div>`
      : pers.tracos.map(([a, b]) => `<div class="traco"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('');
    const nums = [
      [p.eaten || 0, T('n.stats.prey')], [st.leaps || 0, T('n.stats.leaps')], [st.dodges || 0, T('n.stats.dodges')], [st.startles || 0, T('n.stats.startles')],
      [st.tows || 0, T('n.stats.tows')], [st.webs || 0, T('n.stats.webs')], [mudas, T('n.stats.molts')], [tempo(st.together), T('n.stats.together')],
    ];
    $('numeros').innerHTML = nums.map(([v, l]) => `<div class="num"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    const kCal = langAplicado + JSON.stringify(st.days || {}).length + Math.floor(Date.now() / 600000);
    if (kCal !== ultimoCal) { ultimoCal = kCal; calendario(st); }
    const kCol = langAplicado + JSON.stringify(st.molts || []);
    if (kCol !== ultimaColecao) { ultimaColecao = kCol; colecao(p, nome); }
    const estados = window.Conquistas ? Conquistas.LISTA.map((c) => Conquistas.estado(c, p)) : [];
    const kConq = langAplicado + JSON.stringify(estados.map((e) => [e.tem, e.valor]));
    if (kConq !== ultimasConquistas) { ultimasConquistas = kConq; conquistas(p, estados); }
    const kVis = langAplicado + (s.palette || '') + JSON.stringify([st.looks || [], st.bugs || {}, st.stings || 0, Object.keys(st.days || {}).length]);
    if (kVis !== ultimosVisuais) { ultimosVisuais = kVis; visuais(st, s.palette || 'noturna'); }
    const kGuia = langAplicado + JSON.stringify(st.bugs || {});
    if (kGuia !== ultimoGuia) { ultimoGuia = kGuia; guia(st); }
    album(nome);
    // seletor de visual: só os liberados (e o que estiver em uso)
    for (const o of $('palette').options) o.hidden = o.disabled = !(Progresso.liberado(o.value, st) || o.value === s.palette);
    for (const k of ['palette', 'size', 'webCorner']) if (document.activeElement !== $(k)) $(k).value = s[k] || $(k).options[0].value;
    $('allMonitors').checked = s.allMonitors !== false;
    $('playCursor').checked = s.playCursor !== false;
    $('huntCursor').checked = s.huntCursor !== false;
    $('showStatus').checked = !!s.showStatus;
    if (!retrato || retrato.paletteKey !== (s.palette || 'noturna')) {
      retrato = new Spider(66, 72, { palette: s.palette || 'noturna', size: 'grande', seed: p.seed || 1 });
      retrato.heading = -Math.PI / 2 + 0.35; retrato.abdAngle = retrato.heading; retrato.snapFeet(1, 0);
      retrato.setState('idle', { dur: 1e9 });
    }
  }

  async function atualizar() {
    try { data = await api.nestData(); if (data) preencher(); } catch (e) { console.error(e); }
  }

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
