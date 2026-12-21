// Ninho: perfil da aranha. Lateral com retrato animado, nível e ações; abas com resumo (personalidade,
// números, calendário), conquistas, aranhas (vitrine dos visuais), insetos, mudas, álbum, ajustes e novidades.
// Só aparece o que já foi descoberto: nada de spoiler do que falta.
(function () {
  const api = window.aracne;
  const $ = (id) => document.getElementById(id);
  let data = null, albumVersao = -1;
  let T = (k) => k, langAplicado = null, locale = 'pt-BR';
  const L = () => (I18N.LANGS.includes(langAplicado) ? langAplicado : 'pt');
  const D = (o) => I18N.de(o, L());

  // ---------- idioma ----------
  function traduzir(lang) {
    if (!window.I18N || lang === langAplicado) return;
    langAplicado = lang; T = I18N.make(lang);
    locale = I18N.localeDe(lang);
    document.documentElement.lang = locale;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = T(el.dataset.i18n);
    for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = T(el.dataset.i18nTitle);
    const opcoes = (id, dict) => { for (const o of $(id).options) if (dict[o.value]) o.textContent = dict[o.value]; };
    opcoes('aj-playIdleMin', T('playAfter'));
    montarTamanho();
    opcoes('aj-lang', { auto: T('langAuto') });
    albumVersao = -1; acoesChave = ''; chaves = {};
  }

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
  const dpr = window.devicePixelRatio || 1;
  // módulos extras podem acrescentar cartões ao fim das galerias ('aranhas', 'insetos', 'conquistas')
  function extGaleria(tipo, el, st) {
    if (window.AracneExt && AracneExt.galeria) try { AracneExt.galeria(tipo, el, st || {}, { T, esc, api, mostrarAba, data }); } catch (e) { console.error(e); }
  }

  // ---------- abas ----------
  let abaAtual = null;
  function mostrarAba(tab) {
    if (!document.querySelector(`[data-painel="${tab}"]`)) tab = 'resumo';
    abaAtual = tab;
    for (const b of document.querySelectorAll('#abas button')) b.classList.toggle('ativa', b.dataset.tab === tab);
    for (const p of document.querySelectorAll('.painel')) p.classList.toggle('ativo', p.dataset.painel === tab);
    $('paineis').scrollTop = 0;
    try { localStorage.setItem('ninho-aba', tab); } catch { /* ignora */ }
    if (tab === 'aranhas') ajustarVitrine();
  }
  for (const b of document.querySelectorAll('#abas button')) b.addEventListener('click', () => mostrarAba(b.dataset.tab));

  // ---------- ações rápidas (as mesmas do menu da bandeja) ----------
  let acoesChave = '';
  function acoes(s, nome) {
    const lista = [
      ['photo', '📷 ' + T('takePhoto', { name: nome })],
      ['toggle', (s.hidden ? '👁 ' + T('showSpider') : '🙈 ' + T('hideSpider'))],
      ['clearWeb', '🧹 ' + T('clearWeb')],
      ['help', '❔ ' + T('help')],
      ['update', '🔄 ' + (data.updateReady ? T('restartToUpdate', { v: data.updateReady }) : T('checkUpdates')), 'largo'],
    ].filter((a) => a[0] !== 'update' || !(data.sistema && data.sistema.canCheckUpdates === false));
    // módulos extras podem acrescentar botões
    if (window.AracneExt && AracneExt.acoes) try { AracneExt.acoes(lista, data, T); } catch (e) { console.error(e); }
    // nome no rodapé: um módulo extra pode trocar (ex.: "Aracne Plus")
    let nomeApp = 'Aracne';
    if (window.AracneExt && AracneExt.nomeApp) try { nomeApp = AracneExt.nomeApp(data) || nomeApp; } catch (e) { console.error(e); }
    const chave = JSON.stringify(lista) + data.version + nomeApp;
    if (chave === acoesChave) return;
    acoesChave = chave;
    $('acoes').innerHTML = lista.map(([k, l, c]) => `<button data-a="${k}" class="${c || ''}" title="${esc(l)}">${esc(l)}</button>`).join('');
    for (const b of $('acoes').querySelectorAll('button')) b.addEventListener('click', () => { api.nestAction(b.dataset.a); setTimeout(atualizar, 400); });
    $('versao').textContent = nomeApp + ' ' + T('n.versionLabel', { v: data.version || '' });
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
      for (let i = 0; i < 7; i++) {
        const m = mudas[k * 7 + i];
        html += `<canvas width="128" height="128" data-k="${k}" data-i="${k * 7 + i}"${m ? ` id="muda-${m.level}"` : ''}></canvas>`;
      }
      html += '</div></div>';
    }
    $('colecao').innerHTML = html;
    for (const cv of $('colecao').querySelectorAll('canvas')) {
      const i = +cv.dataset.i, muda = mudas[i];
      desenharMedalha(cv, material(+cv.dataset.k), muda);
      if (muda) cv.title = T('n.medal', { n: i + 1, level: muda.level, date: dataCurta(muda.date) }) + (muda.type ? '\n' + T('n.medalTint', { bug: T('bugs.' + muda.type) }) : '');
    }
  }

  // ---------- conquistas: só as descobertas ----------
  function conquistas(p, estados) {
    const lang = L();
    const ganhas = estados.reduce((a, e) => a + e.tem, 0), total = Conquistas.TOTAL;
    const daBase = Conquistas.LISTA.reduce((a, c, i) => a + (Conquistas.base(c) ? estados[i].tem : 0), 0);
    const mestra = daBase >= total || Conquistas.temMestra(p, 'mestra');
    const extras = Conquistas.MESTRAS_EXTRA.filter((M) => Conquistas.temMestra(p, M.id));
    const n = ganhas + (mestra ? 1 : 0) + extras.length;
    $('achSeen').textContent = n === 1 ? T('n.achCount1') : T('n.achCount', { n });
    if (!ganhas) { $('conquistas').innerHTML = `<div class="nota">${esc(T('n.achNone'))}</div>`; extGaleria('conquistas', $('conquistas'), p.stats); return; }
    const fmt = (v) => (Number.isInteger(v) ? v : v.toLocaleString(locale, { maximumFractionDigits: 1 }));
    let html = '';
    if (mestra) {
      html += `<div class="mestra" id="conq-mestra"><canvas width="260" height="260" id="medMestra"></canvas><div><b>${esc(D(Conquistas.MESTRA.nome))}</b>
        ${esc(D(Conquistas.MESTRA.desc).replace('{n}', total))}<br><span class="rar3">${esc(T('n.achDone'))}</span></div></div>`;
    }
    // mestras de módulos extras (cada uma desenha a sua medalha)
    for (const M of extras) {
      html += `<div class="mestra"><canvas width="260" height="260" data-mestra="${esc(M.id)}"></canvas><div><b>${esc(D(M.nome))}</b>
        ${esc(D(M.desc).replace('{n}', Conquistas.totalDe(M.conta)))}<br><span class="rar3">${esc(T('n.achDone'))}</span></div></div>`;
    }
    for (const [gk, G] of Object.entries(Conquistas.GRUPOS)) {
      const doGrupo = Conquistas.LISTA.map((c, i) => [c, estados[i], i]).filter(([c, e]) => c.g === gk && e.tem > 0);
      if (!doGrupo.length) continue;
      html += `<div class="grupo-ach"><i style="background:${G.cor}"></i>${esc(D(G.nome))}</div><div class="conqs">`;
      for (const [c, e, idx] of doGrupo) {
        let linha, frac = 1;
        const metalDe = (i) => (c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : i);
        if (e.tem >= e.total) {
          // completa: lembra o que foi feito (a meta da última medalha)
          const ult = e.total - 1, desc = Conquistas.texto(c, ult, lang);
          linha = c.niveis.length > 1 ? T('n.achDoneTier', { tier: T('n.tiersCap')[metalDe(ult)], desc }) : T('n.achDoneOne', { desc });
        } else {
          const metal = metalDe(e.tem);
          linha = T('n.achNext', { tier: T('n.tiers')[metal], desc: Conquistas.texto(c, e.tem, lang) }) + (c.niveis[e.tem] > 1 ? ` (${fmt(Math.min(e.valor, e.prox))}/${e.prox})` : '');
          frac = e.frac;
        }
        html += `<div class="conq" id="conq-${c.id}"><div class="meds">`;
        for (let i = 0; i < e.tem; i++) {
          // passar o mouse na medalha mostra o que ela pediu
          const dica = esc(T('n.achMedal', { tier: T('n.tiersCap')[metalDe(i)], desc: Conquistas.texto(c, i, lang) }));
          html += `<canvas width="108" height="108" data-c="${idx}" data-i="${i}" title="${dica}" role="img" aria-label="${dica}"></canvas>`;
        }
        html += `</div><div style="flex:1"><b>${esc(D(c.nome))}</b>${esc(linha)}${e.tem < e.total ? `<div class="mini"><div style="width:${Math.round(frac * 100)}%;background:${G.cor}"></div></div>` : ''}</div></div>`;
      }
      html += '</div>';
    }
    if (!mestra) html += `<div class="mais">${esc(T('n.achMore'))}</div>`;
    $('conquistas').innerHTML = html;
    if (mestra) Conquistas.desenharMestra($('medMestra'), true, 1, 0.6);
    for (const cv of $('conquistas').querySelectorAll('[data-mestra]')) { const M = Conquistas.porId(cv.dataset.mestra); if (M && M.desenhar) M.desenhar(cv, true, 1, 0.6); }
    for (const cv of $('conquistas').querySelectorAll('.conq canvas')) Conquistas.desenhar(cv, Conquistas.LISTA[+cv.dataset.c], +cv.dataset.i, true, 1);
    extGaleria('conquistas', $('conquistas'), p.stats);
  }

  // ---------- aranhas: vitrine animada + visuais descobertos ----------
  let vitrineKey = null, vitrineAranha = null, vitrineMundo = null, paletaAtual = 'noturna';
  const VZ = 1.7; // zoom da vitrine
  function mundoPara(W, H) {
    const w = {
      t: 0, W, H, cursor: { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, lastMove: -99, present: false },
      insects: [], spiders: [], web: null, webEnabled: false, huntCursor: false, settings: {},
      playCursor: false, playIdle: 1e9, idleSec: 0, cursorCarry: false, pressing: false, screenBusyT: -999, setCursor: null,
      rects: [{ x: 0, y: 0, w: W, h: H }], primary: { x: 0, y: 0, w: W, h: H },
      requestWeb: () => false, onEat() {}, onMolt() {}, onWebDone() {}, onCatchCursor() {}, onLook() {},
    };
    w.clampPoint = (x, y, m) => [U.clamp(x, m, W - m), U.clamp(y, m, H - m)];
    return w;
  }
  function ajustarVitrine() {
    const cv = $('vitrine');
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); vitrineAranha = null; }
    if (!vitrineAranha && vitrineKey) {
      vitrineMundo = mundoPara(w / VZ, h / VZ);
      vitrineAranha = new Spider(w / VZ / 2, h / VZ / 2, { palette: vitrineKey, size: 'grande', xp: 20, xpv: Progresso.XP_VERSAO, seed: 7 });
      vitrineAranha.heading = -0.5; vitrineAranha.snapFeet();
      vitrineMundo.spiders = [vitrineAranha];
    }
  }
  function escolherVitrine(k) {
    vitrineKey = k; vitrineAranha = null;
    const r = Progresso.VISUAIS[k].r;
    $('vitNome').textContent = T('palettes.' + k);
    $('vitRar').innerHTML = `<span class="rar${r}">${esc(T('rarities.' + r))}</span>`;
    $('vitDesc').textContent = T('n.lookDesc.' + k);
    const tp = T('n.temper.' + k);
    $('vitTemper').innerHTML = Array.isArray(tp) ? `<b>${esc(T('n.temperTitle'))}: ${esc(tp[0])}</b> · ${esc(tp[1])}` : '';
    const emUso = k === paletaAtual;
    $('vitUsar').textContent = emUso ? T('n.lookInUseCap') : T('n.lookUse');
    $('vitUsar').disabled = emUso;
    for (const c of $('visuais').querySelectorAll('.card')) c.classList.toggle('escolhido', c.dataset.k === k);
    if (abaAtual === 'aranhas') ajustarVitrine();
  }
  $('vitUsar').addEventListener('click', () => {
    if (!vitrineKey || vitrineKey === paletaAtual) return;
    api.nestSet('palette', vitrineKey);
    paletaAtual = vitrineKey; escolherVitrine(vitrineKey);
    setTimeout(atualizar, 300);
  });
  function retratoEstatico(cv, palette, escala) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const sp = new Spider(0, 0, { palette, size: 'media', seed: 5 });
    sp.heading = -Math.PI / 2 + 0.4; sp.abdAngle = sp.heading; sp.snapFeet(1, 0);
    g.save(); g.translate(W / 2, H / 2 + H * 0.02); g.scale(escala, escala); sp.draw(g, escala); g.restore();
  }
  function visuais(st, atual) {
    paletaAtual = atual;
    const livres = Progresso.ORDEM_VISUAIS.filter((k) => Progresso.liberado(k, st) || k === atual);
    $('looksSeen').textContent = T('n.looksCount', { n: livres.length });
    $('visuais').innerHTML = livres.map((k) => {
      const r = Progresso.VISUAIS[k].r;
      return `<div class="card clicavel" data-k="${k}" id="vis-${k}"><canvas width="300" height="225"></canvas>
        <b>${esc(T('palettes.' + k))}</b><span class="rar${r}">${esc(T('rarities.' + r))}</span>${k === atual ? `<br><span class="selo">${esc(T('n.lookInUse'))}</span>` : ''}</div>`;
    }).join('');
    for (const c of $('visuais').querySelectorAll('.card')) {
      retratoEstatico(c.querySelector('canvas'), c.dataset.k, 3.4);
      c.addEventListener('click', () => escolherVitrine(c.dataset.k));
    }
    escolherVitrine(vitrineKey && livres.includes(vitrineKey) ? vitrineKey : atual);
    extGaleria('aranhas', $('visuais'), st);
  }

  // número com no máximo uma casa decimal, no formato do idioma ("2,3")
  const decimal = (v) => Number(v || 0).toLocaleString(locale, { maximumFractionDigits: 1 });

  // ---------- insetos: só os já vistos ----------
  function guia(st) {
    if (!window.Insect) return;
    const bugs = st.bugs || {};
    const vistos = Insect.ORDEM.filter((k) => bugs[k] && bugs[k].n > 0);
    $('guideSeen').textContent = T('n.guideCount', { n: vistos.length });
    if (!vistos.length) { $('guia').innerHTML = `<div class="nota" style="grid-column:1/-1">${esc(T('n.guideMore'))}</div>`; extGaleria('insetos', $('guia'), st); return; }
    $('guia').innerHTML = vistos.map((k) => {
      const b = bugs[k], rar = Insect.TYPES[k].rarity;
      return `<div class="card" id="bug-${k}"><canvas width="300" height="225" data-k="${k}"></canvas>
        <b>${esc(nomeBicho(k))}</b><span class="rar${rar}">${esc(T('rarities.' + rar))}</span><br>
        ${esc(T('n.guideCaught', { n: b.n }))} · ${esc(T('n.guideNutri', { n: decimal(Insect.nutricao ? Insect.nutricao(k) : 0) }))}<br>${esc(T('n.guideFirst', { date: dataCurta(b.first) }))}</div>`;
    }).join('');
    for (const cv of $('guia').querySelectorAll('canvas')) {
      const g = cv.getContext('2d');
      const ins = new Insect(cv.dataset.k, 0, 0, 100, 100);
      ins.x = 0; ins.y = 0; ins.state = 'land'; ins.z = 0; ins.heading = -0.6; ins.t = 1.3; ins.seed = 0;
      g.save(); g.translate(150, 118); g.scale(7, 7); ins.draw(g); g.restore();
    }
    extGaleria('insetos', $('guia'), st);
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
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { fecharFoto(); fecharModal(); } });

  // ---------- novidades ----------
  function novidades() {
    const lista = window.NOVIDADES || [];
    $('novidades').innerHTML = lista.map((n) => `<div class="cartao versao-bloco"><h3>${esc(T('n.whatsNew', { v: n.v }))}</h3><ul>${D(n).map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('');
  }
  function abrirModalNovidades() {
    const lista = window.NOVIDADES || [];
    const n = lista.find((x) => x.v === data.version) || lista[0];
    if (!n) return;
    $('modalTitulo').textContent = '✨ ' + T('n.whatsNew', { v: n.v });
    $('modalLista').innerHTML = D(n).map((i) => `<li>${esc(i)}</li>`).join('');
    $('modalOk').textContent = T('n.whatsNewOk');
    // a versão pode trazer um botão que leva a uma aba (ex.: { tab: 'plus', rotulo: { pt, en, es } })
    const ac = n.acao && document.querySelector(`[data-painel="${n.acao.tab}"]`) ? n.acao : null;
    $('modalAcao').hidden = !ac;
    if (ac) { $('modalAcao').textContent = D(ac.rotulo); $('modalAcao').dataset.tab = ac.tab; }
    $('modalNovidades').hidden = false;
  }
  $('modalAcao').addEventListener('click', () => { fecharModal(); mostrarAba($('modalAcao').dataset.tab); });
  function fecharModal() { $('modalNovidades').hidden = true; }
  $('modalOk').addEventListener('click', fecharModal);
  $('modalNovidades').addEventListener('click', (e) => { if (e.target === $('modalNovidades')) fecharModal(); });

  // ---------- vindo de um aviso: abre a aba e destaca o item ----------
  let focoPendente = null;
  function aplicarFoco(alvo) {
    if (!alvo) return;
    if (!data) { focoPendente = alvo; return; }
    if (alvo.tab) mostrarAba(alvo.tab);
    if (alvo.novidades) abrirModalNovidades();
    if (alvo.foco) {
      setTimeout(() => {
        const el = $(alvo.foco);
        if (!el) return;
        if (alvo.foco.startsWith('vis-')) escolherVitrine(alvo.foco.slice(4));
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.remove('destaque'); void el.offsetWidth; el.classList.add('destaque');
        setTimeout(() => el.classList.remove('destaque'), 2600);
      }, 150);
    }
  }
  if (api.on) api.on('nest-focus', (alvo) => aplicarFoco(alvo));

  // ---------- montagem ----------
  let chaves = {};
  const mudou = (k, v) => { if (chaves[k] === v) return false; chaves[k] = v; return true; };
  function preencher() {
    traduzir(data.lang || 'pt');
    const p = data.pet || {}, s = data.settings || {}, st = p.stats || {};
    const nome = s.name || 'Ferlinha';
    document.title = T('nest') + ' · ' + nome;
    acoes(s, nome);
    $('agora').textContent = data.status || '';
    if (document.activeElement !== $('nome')) $('nome').value = nome;
    const prog = Progresso.progresso(Progresso.xpDe(p));
    $('nivel').textContent = T('level') + ' ' + prog.nivel;
    const dias = st.born ? Math.max(0, Math.floor((Date.now() - st.born) / 86400000)) : 0;
    const mudas = p.molted || 0;
    $('sub').textContent = `${dias === 0 ? T('n.today') : dias === 1 ? T('n.oneDay') : T('n.days', { n: dias })} · ${mudas === 1 ? T('n.oneMolt') : T('n.molts', { n: mudas })}`;
    $('barra').style.width = Math.round(Math.max(0, Math.min(1, prog.frac)) * 100) + '%';
    $('barraLegenda').textContent = T('n.xpProgress', { de: decimal(prog.de), para: decimal(prog.para), falta: decimal(prog.falta), prox: prog.proximo });
    $('barraLegenda').title = T('n.xpHint'); $('barra').parentElement.title = T('n.xpHint');
    const pers = personalidade(p, nome);
    // o temperamento da espécie vem primeiro; os traços vêm do jeito que ela se comporta de verdade
    const tp = T('n.temper.' + (s.palette || 'noturna'));
    const temper = Array.isArray(tp) ? `<div class="traco" style="border-color:#cfe3dc;background:#f4faf8"><b>${esc(T('n.temperTitle'))}: ${esc(tp[0])}</b><span>${esc(tp[1])}</span></div>` : '';
    $('tracos').innerHTML = temper + (pers.cedo ? `<div class="nota" style="grid-column:1/-1">${esc(pers.cedo)}</div>`
      : pers.tracos.slice(0, 5).map(([a, b]) => `<div class="traco"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join(''));
    const nums = [
      [p.eaten || 0, T('n.stats.prey')], [st.leaps || 0, T('n.stats.leaps')], [st.dodges || 0, T('n.stats.dodges')], [st.startles || 0, T('n.stats.startles')],
      [st.tows || 0, T('n.stats.tows')], [st.webs || 0, T('n.stats.webs')], [mudas, T('n.stats.molts')], [tempo(st.together), T('n.stats.together')],
    ];
    $('numeros').innerHTML = nums.map(([v, l]) => `<div class="num"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    if (mudou('cal', JSON.stringify(st.days || {}).length + ':' + Math.floor(Date.now() / 600000))) calendario(st);
    if (mudou('col', JSON.stringify(st.molts || []))) colecao(p, nome);
    const estados = window.Conquistas ? Conquistas.LISTA.map((c) => Conquistas.estado(c, p)) : [];
    // com cartões de módulos extras, as galerias também mudam quando muda o estado do módulo
    const ek = window.AracneExt && AracneExt.galeria ? JSON.stringify(data.extra || null) : '';
    if (mudou('conq', JSON.stringify(estados.map((e) => [e.tem, e.valor])) + ek)) conquistas(p, estados);
    if (mudou('vis', (s.palette || '') + JSON.stringify(st.looks || []) + ek)) visuais(st, s.palette || 'noturna');
    if (mudou('guia', JSON.stringify(st.bugs || {}) + ek)) guia(st);
    if (mudou('nov', data.version)) novidades();
    album(nome);
    ajustes(s, data.sistema || {});
    // o retrato mostra o visual em uso (um módulo extra pode oferecer outro: AracneExt.paleta)
    let kR = s.palette || 'noturna';
    if (window.AracneExt && AracneExt.paleta) try { const k = AracneExt.paleta(s, data); if (k && Spider.PALETTES[k]) kR = k; } catch (e) { console.error(e); }
    if (!retrato || retrato.paletteKey !== kR) novoRetrato(kR, p.seed || 1);
    if (!abaAtual) { let a = 'resumo'; try { a = localStorage.getItem('ninho-aba') || a; } catch { /* ignora */ } mostrarAba(a); }
    if (focoPendente) { const f = focoPendente; focoPendente = null; aplicarFoco(f); }
  }

  async function atualizar() {
    try { data = await api.nestData(); if (data) preencher(); } catch (e) { console.error(e); }
  }

  $('nome').addEventListener('change', () => { const v = $('nome').value.trim().slice(0, 24); if (v) api.nestSet('name', v); });
  $('nome').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('nome').blur(); });
  // ---------- tamanho: barra de minúscula a gigante, com marcas; perto de uma marca, gruda nela ----------
  const TAM = [['minuscula', 0.5], ['pequena', 0.75], ['media', 1], ['grande', 1.4], ['gigante', 2]];
  const TAM_MIN = 0.5, TAM_MAX = 2;
  // posição na barra (0 a 1) em escala logarítmica: assim as marcas ficam bem espaçadas
  const posDe = (m) => Math.log(m / TAM_MIN) / Math.log(TAM_MAX / TAM_MIN);
  const mulDe = (p) => TAM_MIN * Math.pow(TAM_MAX / TAM_MIN, p);
  const marcaDe = (m) => TAM.find(([, v]) => Math.abs(v - m) < 0.005);
  function montarTamanho() {
    $('aj-tam-marcas').innerHTML = TAM.map(([k, m]) => `<button type="button" data-tam="${m}" style="left:${(posDe(m) * 100).toFixed(2)}%">${esc(T('sizes')[k])}</button>`).join('');
    for (const b of $('aj-tam-marcas').querySelectorAll('[data-tam]')) b.addEventListener('click', () => { mostrarTamanho(Number(b.dataset.tam)); enviarTamanho(Number(b.dataset.tam), true); });
    if (data && data.settings) mostrarTamanho(data.settings.sizeMul || 1);
  }
  function mostrarTamanho(m) {
    $('aj-tam').value = String(Math.round(posDe(m) * 1000));
    const marca = marcaDe(m);
    $('aj-tam-valor').textContent = (marca ? T('sizes')[marca[0]] + ' · ' : '') + Math.round(m * 100) + '%';
    for (const b of $('aj-tam-marcas').querySelectorAll('[data-tam]')) b.classList.toggle('atual', !!marca && Number(b.dataset.tam) === marca[1]);
  }
  // arrastando, manda no máximo ~12×/s (a aranha cresce e encolhe junto, na tela)
  let tamEnviadoT = 0, tamPendente = null, tamTimer = null;
  function enviarTamanho(m, agora) {
    clearTimeout(tamTimer);
    if (agora || Date.now() - tamEnviadoT > 80) { tamEnviadoT = Date.now(); tamPendente = null; api.nestSet('sizeMul', m); return; }
    tamPendente = m;
    tamTimer = setTimeout(() => { if (tamPendente != null) enviarTamanho(tamPendente, true); }, 90);
  }
  $('aj-tam').addEventListener('input', () => {
    let p = Number($('aj-tam').value) / 1000;
    // ímã: perto de uma marca, gruda nela
    for (const [, m] of TAM) if (Math.abs(p - posDe(m)) < 0.03) { p = posDe(m); break; }
    const m = Math.min(TAM_MAX, Math.max(TAM_MIN, Math.round(mulDe(p) * 100) / 100));
    mostrarTamanho(m);
    enviarTamanho(m);
  });
  $('aj-tam').addEventListener('change', () => { if (tamPendente != null) enviarTamanho(tamPendente, true); setTimeout(atualizar, 300); });

  // ---------- ajustes (os mesmos do menu da bandeja) ----------
  const PADRAO = { huntCursor: true, playCursor: true, senseScreen: true, senseInput: true, hideFullscreen: true, autoUpdate: true };
  function ajustes(s, sis) {
    for (const el of document.querySelectorAll('.grupos-ajustes [data-k]')) {
      if (document.activeElement === el) continue;
      const k = el.dataset.k;
      if (el.type === 'checkbox') el.checked = k === 'startWithWindows' ? !!sis.startWithWindows : s[k] != null ? !!s[k] : !!PADRAO[k];
      else el.value = String(s[k] != null ? s[k] : el.options[0].value);
    }
    if (document.activeElement !== $('aj-tam')) mostrarTamanho(s.sizeMul || 1);
    $('aj-senseInput').disabled = sis.hasInputHook === false;
    $('aj-playCursor').disabled = $('aj-playIdleMin').disabled = sis.canMoveCursor === false;
    $('aj-hideFullscreen').disabled = sis.canFullscreen === false;
    $('linhaAutoUpdate').hidden = sis.canAutoUpdate === false;
    // ajustes de módulos extras e a aba Plus
    if (window.AracneExt && AracneExt.ajustes) try { AracneExt.ajustes($('ajustesExtra'), s, sis, data, { T, esc, api, mudou, atualizar }); } catch (e) { console.error(e); }
    galeriaTeia(s);
    if (window.AracneExt && AracneExt.abaTeia) try { AracneExt.abaTeia($('teiaExtra'), s, data, { T, esc, api, mudou, atualizar, mostrarAba, cartaTeia, desenharMiniaturas, cantoTeia: () => cantoTeia, barra: $('teiaBarraExtra') }); } catch (e) { console.error(e); }
    if (window.AracneExt && AracneExt.abaPlus) {
      try { AracneExt.abaPlus($('plus'), data, { T, esc, api, mudou, atualizar }); } catch (e) { console.error(e); }
    } else if (mudou('plus', langAplicado)) {
      $('plus').innerHTML = abaPlusGratis();
      const b = $('plusLoja');
      if (b) b.addEventListener('click', () => api.nestAction('lojaPagina'));
    }
  }
  // ---------- aba Teia: canto, modelos com miniatura (desenhadas pelo próprio motor) ----------
  // Cantos num "mundo" 520×400, com zoom no canto escolhido até onde a teia vai (4:3); as grandes
  // (módulos extras) numa tela 480×270. "Ver tecendo" anima as miniaturas (só a prévia).
  const minis = new Set();
  let verTecendo = false, velTeia = 1, cantoTeia = 'tl';
  try { verTecendo = localStorage.getItem('teia-ver') === '1'; velTeia = Number(localStorage.getItem('teia-vel')) || 1; } catch { /* ignora */ }
  function pintarMini(cv) {
    const { w, vx, vy, k } = cv._mini;
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(k * dpr, 0, 0, k * dpr, -vx * k * dpr, -vy * k * dpr);
    w.draw(g, k * dpr);
  }
  function miniaturaTeia(cv, nome, grande, marcas, canto) {
    const W = grande ? 480 : 520, H = grande ? 270 : 400;
    const c = grande ? 'tl' : canto || 'tl';
    const w = Web.create(c, W, H, grande ? 3.4 : 6.2, 20261210 + nome.length * 7919, 0, 0, nome === 'orbicular' ? null : nome);
    w.marcas = marcas || null;
    const b = w.bbox, dir = c[1] === 'r', baixo = c[0] === 'b';
    const ext = grande ? 0 : Math.max(dir ? W - b.x : b.x + b.w, (baixo ? H - b.y : b.y + b.h) * 4 / 3) * 1.06;
    const vw = grande ? W : Math.min(W, ext), vh = grande ? H : vw * 3 / 4;
    const k = (grande ? 300 : 260) / vw;
    cv.width = Math.round(vw * k * dpr); cv.height = Math.round(vh * k * dpr);
    cv.style.aspectRatio = `${vw} / ${vh}`;
    cv._mini = { w, vx: dir ? W - vw : 0, vy: baixo ? H - vh : 0, k, p: 0, pausa: 0 };
    w.idx = verTecendo ? 0 : w.segs.length;
    minis.add(cv);
    pintarMini(cv);
  }
  let tAnim = 0;
  function animarTeias(t) {
    requestAnimationFrame(animarTeias);
    const dt = Math.min(0.1, (t - tAnim) / 1000);
    tAnim = t;
    if (!verTecendo || abaAtual !== 'teia') return;
    for (const cv of minis) {
      if (!cv.isConnected) { minis.delete(cv); continue; }
      const m = cv._mini, w = m.w, n = w.segs.length;
      if (m.pausa > 0) { m.pausa -= dt; if (m.pausa <= 0) { m.p = 0; w.idx = 0; w.frac = 0; pintarMini(cv); } continue; }
      m.p = Math.min(n, m.p + (n / 7) * velTeia * dt);
      const idx = Math.floor(m.p);
      if (idx === w.idx) continue;
      w.idx = idx;
      pintarMini(cv);
      if (idx >= n) m.pausa = 1.6;
    }
  }
  requestAnimationFrame(animarTeias);
  function mudarVerTecendo(on) {
    verTecendo = on;
    try { localStorage.setItem('teia-ver', on ? '1' : '0'); } catch { /* ignora */ }
    for (const cv of minis) { const m = cv._mini; m.p = 0; m.pausa = 0; m.w.idx = on ? 0 : m.w.segs.length; m.w.frac = 0; pintarMini(cv); }
  }
  $('teiaVer').checked = verTecendo;
  $('teiaVel').value = String(velTeia);
  $('teiaVer').addEventListener('change', () => mudarVerTecendo($('teiaVer').checked));
  $('teiaVel').addEventListener('input', () => { velTeia = Number($('teiaVel').value) || 1; try { localStorage.setItem('teia-vel', String(velTeia)); } catch { /* ignora */ } });
  const cartaTeia = (key, valor, atual, rotulo, grande) => `<button class="teia-carta" data-tk="${key}" data-tv="${valor}" aria-pressed="${valor === atual}">`
    + `<canvas data-mini="${valor}" data-grande="${grande ? 1 : ''}"></canvas><b>${esc(rotulo)}</b></button>`;
  // desenha as miniaturas de um elemento aos poucos (uma por quadro), para a aba abrir sem travar
  function desenharMiniaturas(el, marcas) {
    const fila = [...el.querySelectorAll('canvas[data-mini]')];
    const canto = cantoTeia;
    const passo = () => {
      const cv = fila.shift();
      if (!cv) return;
      try { miniaturaTeia(cv, cv.dataset.mini, !!cv.dataset.grande, marcas, canto); } catch (e) { console.error(e); }
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
  // barra: canto da tela (setas e as opções aleatório, perto dela, não tecer)
  function cantosTeia(s) {
    const atual = s.webCorner || 'random';
    cantoTeia = ['tl', 'tr', 'bl', 'br'].includes(atual) ? atual : 'tl';
    if (!mudou('teiaCantos', atual + langAplicado)) return;
    const nomes = T('corners') || {}, curtos = T('n.teiaCantosCurtos') || {};
    const setas = { tl: '↖', tr: '↗', bl: '↙', br: '↘' };
    $('teiaCantos').innerHTML = ['tl', 'tr', 'bl', 'br', 'random', 'auto', 'off'].map((c) => `<button class="teia-canto" data-canto="${c}" aria-pressed="${c === atual}"`
      + ` title="${esc(nomes[c] || c)}" aria-label="${esc(nomes[c] || c)}">${esc(setas[c] || curtos[c] || c)}</button>`).join('');
    for (const b of $('teiaCantos').querySelectorAll('[data-canto]')) b.addEventListener('click', () => { api.nestSet('webCorner', b.dataset.canto); setTimeout(atualizar, 250); });
  }
  // de quanto em quanto tempo ela troca a teia: nunca, sorteado (a cada poucos dias) ou o tempo
  // que a pessoa escolher (guardado em minutos; de 30 min a 30 dias)
  const UNID_MIN = { min: 1, h: 60, d: 1440 };
  function trocaTeia(s) {
    const atual = s.teiaTroca != null ? s.teiaTroca : 'dias', sel = $('teiaTroca');
    if (!sel || !mudou('teiaTroca', String(atual) + langAplicado)) return;
    const nomes = T('n.teiaTrocas') || {}, unid = T('n.teiaUnid') || {};
    const modo = typeof atual === 'number' ? 'cada' : atual === 'nunca' ? 'nunca' : 'dias';
    sel.innerHTML = ['nunca', 'dias', 'cada'].map((v) => `<option value="${v}"${v === modo ? ' selected' : ''}>${esc(nomes[v] || v)}</option>`).join('');
    const un = $('teiaTrocaUn'), n = $('teiaTrocaN');
    un.innerHTML = ['min', 'h', 'd'].map((k) => `<option value="${k}">${esc(unid[k] || k)}</option>`).join('');
    un.setAttribute('aria-label', T('n.teiaUnidRot'));
    n.setAttribute('aria-label', T('n.teiaQuanto'));
    // mostra na maior unidade que der número inteiro (90 min, 3 h, 2 dias)
    const minutos = typeof atual === 'number' ? atual : 180;
    const k = minutos % 1440 === 0 ? 'd' : minutos % 60 === 0 ? 'h' : 'min';
    un.value = k; n.value = minutos / UNID_MIN[k];
    $('teiaTrocaTempo').hidden = modo !== 'cada';
    const guardar = () => {
      const v = Math.round((Number(n.value) || 0) * UNID_MIN[un.value]);
      const m = Math.max(30, Math.min(43200, v));
      if (m !== v) n.value = Math.round(m / UNID_MIN[un.value] * 10) / 10;
      api.nestSet('teiaTroca', m); setTimeout(atualizar, 250);
    };
    sel.onchange = () => {
      if (sel.value === 'cada') { $('teiaTrocaTempo').hidden = false; guardar(); n.focus(); }
      else { api.nestSet('teiaTroca', sel.value); setTimeout(atualizar, 250); }
    };
    n.onchange = guardar; un.onchange = guardar;
  }
  function galeriaTeia(s) {
    cantosTeia(s);
    trocaTeia(s);
    const atual = s.teiaModelo || 'orbicular';
    if (!mudou('teiaGratis', atual + cantoTeia + langAplicado)) return;
    const el = $('teiaGaleria');
    el.innerHTML = ['orbicular', 'canto', 'irregular'].map((m) => cartaTeia('teiaModelo', m, atual, T('n.teiaModelos.' + m), false)).join('');
    for (const b of el.querySelectorAll('[data-tk]')) b.addEventListener('click', () => { api.nestSet(b.dataset.tk, b.dataset.tv); setTimeout(atualizar, 250); });
    desenharMiniaturas(el, null);
  }

  // aba Plus na versão grátis: o que vem na Aracne Plus
  function abaPlusGratis() {
    const itens = T('n.plus.itens');
    return `<div class="plus-convite"><h2>Aracne Plus</h2><p>${esc(T('n.plus.intro'))}</p>`
      + `<ul>${(Array.isArray(itens) ? itens : []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`
      + `<p>${esc(T('n.plus.onde'))}</p>`
      + `<p><button class="botao" id="plusLoja">🛒 ${esc(T('n.plus.verLoja'))}</button></p></div>`;
  }
  for (const el of document.querySelectorAll('.grupos-ajustes [data-k]')) {
    el.addEventListener('change', () => {
      const v = el.type === 'checkbox' ? el.checked : el.dataset.num ? Number(el.value) : el.value;
      api.nestSet(el.dataset.k, v);
      setTimeout(atualizar, 300);
    });
  }

  // ---------- retrato (lateral): parada, respirando, olhando em volta ----------
  let retrato = null;
  const cvR = $('retrato'), ctxR = cvR.getContext('2d');
  const mundoR = mundoPara(130, 130);
  function novoRetrato(palette, seed) {
    retrato = new Spider(65, 68, { palette, size: 'grande', seed });
    retrato.heading = -Math.PI / 2 + 0.35; retrato.abdAngle = retrato.heading; retrato.snapFeet(1, 0);
    retrato.setState('idle', { dur: 1e9 });
  }
  let last = performance.now();
  function quadro(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // retrato
    const w = cvR.clientWidth;
    if (w && cvR.width !== Math.round(w * dpr)) { cvR.width = cvR.height = Math.round(w * dpr); }
    if (retrato && w) {
      mundoR.t += dt;
      retrato.update(dt, mundoR);
      if (retrato.state !== 'idle') retrato.setState('idle', { dur: 1e9 });
      retrato.x = 65; retrato.y = 68; retrato.speed = 0;
      const k = (w / 130) * dpr;
      ctxR.setTransform(1, 0, 0, 1, 0, 0); ctxR.clearRect(0, 0, cvR.width, cvR.height);
      ctxR.setTransform(k, 0, 0, k, 0, 0);
      retrato.draw(ctxR, k);
    }
    // vitrine (só com a aba aberta)
    if (abaAtual === 'aranhas' && vitrineAranha) {
      const cv = $('vitrine'), g = cv.getContext('2d');
      vitrineMundo.t += dt;
      vitrineAranha.update(dt, vitrineMundo);
      const k = VZ * dpr;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, 0, 0);
      vitrineAranha.draw(g, k);
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  addEventListener('resize', () => { if (abaAtual === 'aranhas') ajustarVitrine(); });

  atualizar();
  setInterval(atualizar, 2000);
})();
