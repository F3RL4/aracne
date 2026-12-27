// Ninho: perfil da aranha. Lateral com retrato animado, nível e ações; abas com resumo (personalidade,
// números, calendário), conquistas, aranhas (vitrine dos visuais), insetos, mudas, álbum, ajustes e novidades.
// Só aparece o que já foi descoberto: nada de spoiler do que falta.
(function () {
  const api = window.aracne;
  const $ = (id) => document.getElementById(id);
  // barras deslizantes: a faixa enche até a bolinha (o CSS lê --p, de 0 a 1)
  const encherFaixa = (el) => {
    if (!el) return;
    const min = Number(el.min) || 0, max = Number(el.max) || 100, v = Number(el.value);
    el.style.setProperty('--p', String(max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0));
  };
  document.addEventListener('input', (e) => { if (e.target && e.target.type === 'range') encherFaixa(e.target); });
  let data = null, albumVersao = -1;
  let T = (k) => k, langAplicado = null, locale = 'pt-BR';
  const L = () => (I18N.LANGS.includes(langAplicado) ? langAplicado : 'pt');
  const D = (o) => I18N.de(o, L());

  // ---------- ícones (traço, 24×24) ----------
  const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const ICONES = {
    resumo: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'),
    conquistas: svg('<circle cx="12" cy="9" r="5.5"/><path d="M8.6 13.6L7 21l5-2.6 5 2.6-1.6-7.4"/>'),
    aranhas: svg('<ellipse cx="12" cy="14.5" rx="3.4" ry="4"/><circle cx="12" cy="8.6" r="2.3"/><path d="M9.8 8L6 5 4.5 2.5M14.2 8L18 5l1.5-2.5M9.6 9.6L5 9 2.5 11M14.4 9.6L19 9l2.5 2M9 13l-4.5 1.5L3 18M15 13l4.5 1.5L21 18M9.6 16.5L7 19.5v2M14.4 16.5l2.6 3v2"/>'),
    teia: svg('<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/><path d="M12 5.5l5.6 3.2v6.6L12 18.5l-5.6-3.2V8.7z"/><path d="M12 9l2.6 1.5v3L12 15l-2.6-1.5v-3z"/>'),
    insetos: svg('<ellipse cx="12" cy="14" rx="3" ry="5"/><circle cx="12" cy="7.2" r="1.8"/><path d="M9.3 11.5C5 9 2.8 10.5 3.2 13c.4 2.2 3.5 2.6 5.9 1.2M14.7 11.5c4.3-2.5 6.5-1 6.1 1.5-.4 2.2-3.5 2.6-5.9 1.2M10.8 5.6L9.5 3M13.2 5.6L14.5 3"/>'),
    mudas: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><path d="M12 3v3.8M12 17.2V21M3 12h3.8M17.2 12H21"/>'),
    album: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>'),
    ajustes: svg('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
    atelie: svg('<path d="M12 3a9 9 0 100 18c1.3 0 2-.9 2-1.9 0-1.6-1.2-1.7-1.2-3 0-1 .8-1.8 1.9-1.8H17a4 4 0 004-4c0-4-4-7.300-9-7.300z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10" cy="7.500" r="1"/><circle cx="14.500" cy="7.500" r="1"/>'),
    spawn: svg('<ellipse cx="12" cy="14.5" rx="3" ry="4.6"/><circle cx="12" cy="8.4" r="2.1"/><path d="M9.4 11.5C6 8.5 3.6 9 3.4 11c-.2 2 3 3 5.800 2.200M14.600 11.500C18 8.500 20.400 9 20.600 11c.200 2-3 3-5.800 2.200"/>'),
    plus: svg('<path d="M12 3l2.2 5.6L20 9.4l-4.4 3.9L17 19l-5-3-5 3 1.4-5.7L4 9.4l5.8-.8z"/>'),
    novidades: svg('<path d="M4 10v4l3 .6L15 19V5L7 9.4z"/><path d="M18 9.5a4 4 0 0 1 0 5M8 15l1 4.5h2.2"/>'),
    photo: svg('<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>'),
    mostrar: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    esconder: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><path d="M4 4l16 16"/>'),
    clearWeb: svg('<path d="M14.5 3.5l6 6M17.5 6.5L10 14M10.5 11L4 13.5 9.5 21l4.5-1.5 2-5z"/><path d="M7.5 17.5l2-1.5"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 2.1M12 17.2v.2"/>'),
    update: svg('<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18.6 3v4.4h-4.4M5.4 21v-4.4h4.4"/>'),
    loja: svg('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    certo: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    sol: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/>'),
    lua: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  };
  window.NinhoIcones = ICONES;
  for (const el of document.querySelectorAll('[data-ic]')) el.innerHTML = ICONES[el.dataset.ic] || '';

  // ---------- idioma ----------
  function traduzir(lang) {
    if (!window.I18N || lang === langAplicado) return;
    langAplicado = lang; T = I18N.make(lang);
    locale = I18N.localeDe(lang);
    document.documentElement.lang = locale;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = T(el.dataset.i18n);
    for (const el of document.querySelectorAll('[data-i18n-title]')) { el.title = T(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); }
    const opcoes = (id, dict) => { for (const o of $(id).options) if (dict[o.value]) o.textContent = dict[o.value]; };
    opcoes('aj-playIdleMin', T('playAfter'));
    montarTamanho();
    opcoes('aj-lang', { auto: T('langAuto') });
    albumVersao = -1; acoesChave = ''; chaves = {};
    // com o menu só em ícones (telas médias), o nome da aba aparece ao passar o mouse
    for (const b of document.querySelectorAll('#abas button')) b.title = b.textContent.trim();
    rotuloMenu(); travaAtelie();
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
    for (const b of document.querySelectorAll('#abas button')) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('ativa', on);
      if (on) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); } else b.removeAttribute('aria-current');
    }
    for (const p of document.querySelectorAll('.painel')) p.classList.toggle('ativo', p.dataset.painel === tab);
    $('paineis').scrollTop = 0;
    // em tela estreita quem rola é a página: volta para o começo do painel se ele já tinha passado
    const topo = $('paineis').getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-fixo')) || 0);
    if (scrollY > topo) scrollTo(0, topo);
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
    { const i = lista.findIndex((a) => a[0] === 'photo'); if (i > 0) lista.unshift(lista.splice(i, 1)[0]); }
    for (const k of data.updateReady ? ['help'] : ['help', 'update']) { const i = lista.findIndex((a) => a[0] === k); if (i >= 0) lista.splice(i, 1); }
    // nome no rodapé: um módulo extra pode trocar (ex.: "Aracne Plus")
    let nomeApp = 'Aracne';
    if (window.AracneExt && AracneExt.nomeApp) try { nomeApp = AracneExt.nomeApp(data) || nomeApp; } catch (e) { console.error(e); }
    const chave = JSON.stringify(lista) + data.version + nomeApp;
    if (chave === acoesChave) return;
    acoesChave = chave;
    $('acoes').innerHTML = lista.map(([k, l, c]) => {
      // o rótulo vem com um emoji na frente (é o mesmo do menu da bandeja): aqui ele vira ícone
      const corte = l.indexOf(' '), rot = l.slice(corte + 1);
      const ic = ICONES[k === 'toggle' ? (s.hidden ? 'mostrar' : 'esconder') : k === 'atualizarLoja' ? 'update' : k] || `<span class="emoji">${esc(l.slice(0, corte))}</span>`;
      return `<button data-a="${k}" class="${c || ''}" title="${esc(rot)}"><span class="ic">${ic}</span><span class="rot">${esc(rot)}</span></button>`;
    }).join('');
    for (const b of $('acoes').querySelectorAll('button')) b.addEventListener('click', () => { api.nestAction(b.dataset.a); setTimeout(atualizar, 400); });
    $('versao').textContent = nomeApp + ' ' + T('n.versionLabel', { v: data.version || '' });
    nomeAppAtual = nomeApp;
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
    const rola = $('cal').closest('.cal-rola');
    if (rola) requestAnimationFrame(() => { rola.scrollLeft = rola.scrollWidth; });
    $('meses').innerHTML = meses.slice(-12).map((m) => `<span>${esc(m)}</span>`).join('');
    $('calSum').textContent = T('n.calSum', { w: SEM, dur: tempo(totalS), d: comDias });
  }

  // ---------- coleção de mudas: medalhas em conjuntos de 7, cada coleção com material e formato próprios
  // (desenho em Conquistas.desenharMuda); cada pele vem na cor do inseto mais comido naquela fase ----------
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
      Conquistas.desenharMuda(cv, +cv.dataset.k, muda || null);
      const dica = muda ? T('n.medal', { n: i + 1, level: muda.level, date: dataCurta(muda.date) }) + (muda.type ? '\n' + T('n.medalTint', { bug: T('bugs.' + muda.type) }) : '') : T('n.med.mudaVem', { n: i + 1 });
      cv.title = dica; cv.setAttribute('role', 'button'); cv.tabIndex = 0; cv.setAttribute('aria-label', dica.replace(/\n/g, ' · '));
    }
  }

  // ---------- janelinha da muda: a medalha grande, quando foi a troca de pele, o nível e a cor da pele ----------
  function abrirMuda(idx) {
    const mudas = (data.pet && data.pet.stats && data.pet.stats.molts) || [], x = T('n.med');
    const k = Math.floor(idx / 7), cor = Conquistas.GRUPOS.cresce.cor;
    const conq = Conquistas.LISTA.find((c) => c.colecao === k);
    const material = (T('n.materials') || [])[k] || T('n.colN', { n: k + 1 });
    const titulo = conq ? D(conq.nome) : T('n.colN', { n: k + 1 });
    const fundo = document.createElement('div');
    fundo.className = 'med-janela'; fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true');
    const antes = document.activeElement;
    const fechar = () => { fundo.remove(); document.removeEventListener('keydown', tecla, true); if (antes && antes.focus) antes.focus(); };
    const tecla = (ev) => {
      if (ev.key === 'Escape') { ev.stopPropagation(); fechar(); }
      else if (ev.key === 'ArrowLeft' && idx > k * 7) mostrar(idx - 1);
      else if (ev.key === 'ArrowRight' && idx < k * 7 + 6) mostrar(idx + 1);
    };
    function mostrar(i) {
      idx = i;
      const m = mudas[i], t = m && m.date, dias = t ? Math.floor((Date.now() - t) / 864e5) : 0;
      const dataTxt = t ? new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const quando = !m ? x.mudaFalta : !t ? x.semData : dias < 1 ? x.hoje.replace('{data}', dataTxt) : dias < 2 ? x.ontem.replace('{data}', dataTxt) : x.em.replace('{data}', dataTxt).replace('{n}', dias);
      const nome = x.muda.replace('{n}', i + 1);
      fundo.innerHTML = `<div class="med-caixa" style="--g:${cor}">
        <button class="med-fechar" type="button" aria-label="${esc(x.fechar)}" title="${esc(x.fechar)}">✕</button>
        <div class="med-palco${m ? '' : ' falta'}"><canvas width="520" height="520" role="img" aria-label="${esc(nome)}"></canvas></div>
        <div class="med-info">
          <span class="med-grupo"><i></i>${esc(titulo)}</span>
          <h2>${esc(nome)}</h2>
          <span class="med-metal mc">${esc(material)}</span>
          <dl>
            <dt>${esc(x.mudaOque)}</dt><dd>${esc(m ? x.mudaTxt.replace('{level}', m.level) : x.mudaVemTxt.replace('{n}', i + 1))}</dd>
            <dt>${esc(x.quando)}</dt><dd>${esc(quando)}</dd>
            ${m && m.type ? `<dt>${esc(x.mudaCor)}</dt><dd>${esc(x.mudaCorTxt.replace('{bug}', T('bugs.' + m.type)))}</dd>` : ''}
          </dl>
          <div class="med-niveis sete" role="group" aria-label="${esc(x.mudas)}">${Array.from({ length: 7 }, (_, j) => k * 7 + j).map((n) => `<button type="button" data-n="${n}" aria-pressed="${n === i}" class="${mudas[n] ? '' : 'falta'}" title="${esc(x.muda.replace('{n}', n + 1))}"><canvas width="104" height="104"></canvas></button>`).join('')}</div>
        </div></div>`;
      Conquistas.desenharMuda(fundo.querySelector('.med-palco canvas'), k, m || null);
      for (const b of fundo.querySelectorAll('.med-niveis button')) { const n = +b.dataset.n; Conquistas.desenharMuda(b.querySelector('canvas'), k, mudas[n] || null); b.addEventListener('click', () => mostrar(n)); }
      fundo.querySelector('.med-fechar').addEventListener('click', fechar);
      (fundo.querySelector('.med-niveis [aria-pressed="true"]') || fundo.querySelector('.med-fechar')).focus();
    }
    fundo.addEventListener('click', (ev) => { if (ev.target === fundo) fechar(); });
    document.addEventListener('keydown', tecla, true);
    document.body.append(fundo);
    mostrar(idx);
  }
  $('colecao').addEventListener('click', (ev) => { const cv = ev.target.closest('.medalhas canvas'); if (cv) abrirMuda(+cv.dataset.i); });
  $('colecao').addEventListener('keydown', (ev) => { const cv = ev.target.closest && ev.target.closest('.medalhas canvas'); if (cv && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); cv.click(); } });

  // ---------- janelinha da medalha: clicar numa medalha mostra ela grande, por que e quando foi ganha ----------
  // (a data fica em stats.medalDates; medalhas de antes de o Aracne anotar as datas ficam sem)
  const quandoGanhou = (c, i, pet) => { const d = pet && pet.stats && pet.stats.medalDates; const t = d && d[c.id + ':' + i]; return typeof t === 'number' && t > 0 ? t : null; };
  function abrirMedalha(idx, nivel) {
    const c = Conquistas.LISTA[idx], pet = data.pet, lang = L(), x = T('n.med');
    if (!c) return;
    const G = Conquistas.GRUPOS[c.g], e = Conquistas.estado(c, pet);
    const metalDe = (i) => (c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : i);
    // medalha de coleção de mudas não é de metal: a etiqueta diz "Coleção"
    const rotulo = (i) => (c.colecao != null ? T('n.tierCol') : T('n.tiersCap')[metalDe(i)]);
    const fmt = (v) => (Number.isInteger(v) ? v : v.toLocaleString(locale, { maximumFractionDigits: 1 }));
    const fundo = document.createElement('div');
    fundo.className = 'med-janela'; fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true');
    const antes = document.activeElement;
    const fechar = () => { fundo.remove(); document.removeEventListener('keydown', tecla, true); if (antes && antes.focus) antes.focus(); };
    const tecla = (ev) => {
      if (ev.key === 'Escape') { ev.stopPropagation(); fechar(); }
      else if (ev.key === 'ArrowLeft' && nivel > 0) mostrar(nivel - 1);
      else if (ev.key === 'ArrowRight' && nivel < c.niveis.length - 1) mostrar(nivel + 1);
    };
    function mostrar(i) {
      nivel = i;
      const ganha = i < e.tem, t = quandoGanhou(c, i, pet), dias = t ? Math.floor((Date.now() - t) / 864e5) : 0;
      const dataTxt = t ? new Date(t).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const quando = !ganha ? x.falta : !t ? x.semData : dias < 1 ? x.hoje.replace('{data}', dataTxt) : dias < 2 ? x.ontem.replace('{data}', dataTxt) : x.em.replace('{data}', dataTxt).replace('{n}', dias);
      const meta = c.niveis[i], frac = ganha ? 1 : Math.min(1, e.valor / meta);
      fundo.innerHTML = `<div class="med-caixa" style="--g:${G.cor}">
        <button class="med-fechar" type="button" aria-label="${esc(x.fechar)}" title="${esc(x.fechar)}">✕</button>
        <div class="med-palco${ganha ? '' : ' falta'}"><canvas width="520" height="520" role="img" aria-label="${esc(D(c.nome))}"></canvas></div>
        <div class="med-info">
          <span class="med-grupo"><i></i>${esc(D(G.nome))}</span>
          <h2>${esc(D(c.nome))}</h2>
          <span class="med-metal ${c.colecao != null ? 'mc' : 'm' + metalDe(i)}">${esc(rotulo(i))}</span>
          <dl>
            <dt>${esc(ganha ? x.porque : x.meta)}</dt><dd>${esc(Conquistas.texto(c, i, lang))}</dd>
            <dt>${esc(x.quando)}</dt><dd>${esc(quando)}</dd>
          </dl>
          ${ganha ? '' : `<div class="med-barra"><div style="width:${Math.round(frac * 100)}%"></div></div><p class="med-prog">${esc(x.prog.replace('{v}', fmt(Math.min(e.valor, meta))).replace('{t}', fmt(meta)))}</p>`}
          ${c.niveis.length > 1 ? `<div class="med-niveis" role="group" aria-label="${esc(x.niveis)}">${c.niveis.map((_, k) => `<button type="button" data-n="${k}" aria-pressed="${k === i}" class="${k < e.tem ? '' : 'falta'}" title="${esc(T('n.tiersCap')[metalDe(k)])}"><canvas width="120" height="120"></canvas></button>`).join('')}</div>` : ''}
        </div></div>`;
      Conquistas.desenhar(fundo.querySelector('.med-palco canvas'), c, i, ganha, frac);
      for (const b of fundo.querySelectorAll('.med-niveis button')) { const k = +b.dataset.n; Conquistas.desenhar(b.querySelector('canvas'), c, k, k < e.tem, k < e.tem ? 1 : Math.min(1, e.valor / c.niveis[k])); b.addEventListener('click', () => mostrar(k)); }
      fundo.querySelector('.med-fechar').addEventListener('click', fechar);
      (fundo.querySelector('.med-niveis [aria-pressed="true"]') || fundo.querySelector('.med-fechar')).focus();
    }
    fundo.addEventListener('click', (ev) => { if (ev.target === fundo) fechar(); });
    document.addEventListener('keydown', tecla, true);
    document.body.append(fundo);
    mostrar(nivel);
  }
  $('conquistas').addEventListener('click', (ev) => { const cv = ev.target.closest('.conq canvas'); if (cv) abrirMedalha(+cv.dataset.c, +cv.dataset.i); });
  $('conquistas').addEventListener('keydown', (ev) => { const cv = ev.target.closest && ev.target.closest('.conq canvas'); if (cv && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); cv.click(); } });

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
        const rotulo = (i, cap) => (c.colecao != null ? (cap ? T('n.tierCol') : T('n.tierCol').toLocaleLowerCase(lang)) : T(cap ? 'n.tiersCap' : 'n.tiers')[metalDe(i)]);
        if (e.tem >= e.total) {
          // completa: lembra o que foi feito (a meta da última medalha)
          const ult = e.total - 1, desc = Conquistas.texto(c, ult, lang);
          linha = c.niveis.length > 1 ? T('n.achDoneTier', { tier: T('n.tiersCap')[metalDe(ult)], desc }) : T('n.achDoneOne', { desc });
        } else {
          linha = T('n.achNext', { tier: rotulo(e.tem), desc: Conquistas.texto(c, e.tem, lang) }) + (c.niveis[e.tem] > 1 ? ` (${fmt(Math.min(e.valor, e.prox))}/${e.prox})` : '');
          frac = e.frac;
        }
        html += `<div class="conq" id="conq-${c.id}"><div class="meds">`;
        for (let i = 0; i < e.tem; i++) {
          // passar o mouse na medalha mostra o que ela pediu
          const dica = esc(T('n.achMedal', { tier: rotulo(i, true), desc: Conquistas.texto(c, i, lang) }));
          html += `<canvas width="108" height="108" data-c="${idx}" data-i="${i}" title="${dica}" role="button" tabindex="0" aria-label="${dica}"></canvas>`;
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
    guiaBichos = [];
    for (const cv of $('guia').querySelectorAll('canvas')) {
      const ins = new Insect(cv.dataset.k, 0, 0, 100, 100);
      ins.x = 0; ins.y = 0; ins.state = 'land'; ins.z = 0; ins.zb = 0; ins.heading = -0.6 + U.rand(-0.5, 0.5); ins.t = U.rand(0, 9);
      const b = { cv, g: cv.getContext('2d'), ins, andaT: U.rand(0.3, 1.5), anda: false, puloT: U.rand(3, 7), asaT: U.rand(1, 6) };
      guiaBichos.push(b);
      desenharBicho(b);
    }
    extGaleria('insetos', $('guia'), st);
  }

  // ---------- vitrine dos insetos: cada um pousado, com o jeito dele (passinhos, giros, limpeza, asas) ----------
  // Usa o comportamento de pousado do próprio Insect; o deslocamento é contido para não sair da moldura.
  let guiaBichos = [];
  const MUNDO_VITRINE = { W: 1e5, H: 1e5, rects: [{ x: -5e4, y: -5e4, w: 1e5, h: 1e5 }] };
  const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  function desenharBicho(b) {
    const { g, ins } = b;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, b.cv.width, b.cv.height);
    g.save(); g.translate(150, 118); g.scale(7, 7); ins.draw(g); g.restore();
  }
  function animarGuia(dt) {
    if (menosMovimento.matches || !guiaBichos.length) return;
    const altura = innerHeight;
    for (const b of guiaBichos) {
      const r = b.cv.getBoundingClientRect();
      if (!r.height || r.bottom < 0 || r.top > altura) continue; // fora da tela: não gasta
      const ins = b.ins;
      ins.t += dt; ins.st += dt;
      ins.asasT = Math.max(0, ins.asasT - dt);
      if (ins.type === 'cigarra' && ins.cantar) ins.cantar(dt);
      const x0 = ins.x, y0 = ins.y, longe = Math.hypot(x0, y0) > 2.2, paraCentro = Math.atan2(-y0, -x0);
      if (ins.hop) {
        // gafanhoto: pulinho no lugar
        const h = ins.hop; h.t += dt;
        const k = Math.min(1, h.t / h.dur);
        ins.z = Math.sin(Math.PI * k) * 5;
        if (k >= 1) { ins.hop = null; ins.z = 0; b.puloT = U.rand(4, 9); }
      } else if (ins.T.walker) {
        // formiga: anda e para, sempre voltando para o meio
        b.andaT -= dt;
        if (b.andaT <= 0) { b.anda = !b.anda; b.andaT = b.anda ? U.rand(0.6, 1.8) : U.rand(0.4, 1.6); }
        ins.heading += Math.sin(ins.t * 0.9 + ins.seed) * 0.9 * dt + (longe ? U.angDiff(ins.heading, paraCentro) * dt * 3 : 0);
        ins.walking = b.anda;
        if (b.anda) {
          const v = ins.T.speed;
          ins.x += Math.cos(ins.heading) * v * dt; ins.y += Math.sin(ins.heading) * v * dt;
          ins.andarPatas(v, dt);
        }
      } else {
        ins.pousado(dt, MUNDO_VITRINE);
        if (longe && ins.acao === 'anda') ins.girar(U.angDiff(ins.heading, paraCentro));
        if (ins.T.hopper && (b.puloT -= dt) <= 0) { ins.heading += U.rand(-0.6, 0.6); ins.hop = { t: 0, dur: 0.42 }; }
        // de vez em quando bate as asas sem sair do lugar
        else if (ins.acao !== 'limpa' && !ins.asasT && (b.asaT -= dt) <= 0) {
          ins.asasT = U.rand(0.4, 0.9);
          b.asaT = ins.type === 'mariposa' ? U.rand(2, 5) : U.rand(4, 10);
        }
        // asas lentas (mariposa, borboleta) só batem de verdade se a batida andar
        if (ins.asasT > 0 && ins.bater) { ins.planaT = 0; ins.bater(dt); }
      }
      // o passo de verdade levaria o bicho para fora da moldura: anda só um pouco
      ins.x = x0 + (ins.x - x0) * 0.12; ins.y = y0 + (ins.y - y0) * 0.12;
      desenharBicho(b);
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
    // o nome já está grande logo acima: o selo mostra só o que ela faz, numa linha só
    // (se ainda não couber, termina em "…" e o texto inteiro aparece ao passar o mouse)
    const agora = String(data.status || ''), pre = nome + ': ';
    $('agora').textContent = agora.startsWith(pre) ? agora.slice(pre.length) : agora;
    $('agora').title = agora;
    if (document.activeElement !== $('nome')) $('nome').value = nome;
    const prog = Progresso.progresso(Progresso.xpDe(p));
    $('nivel').textContent = T('level') + ' ' + prog.nivel;
    const dias = st.born ? Math.max(0, Math.floor((Date.now() - st.born) / 86400000)) : 0;
    const mudas = p.molted || 0;
    $('sub').textContent = `${dias === 0 ? T('n.today') : dias === 1 ? T('n.oneDay') : T('n.days', { n: dias })} · ${mudas === 1 ? T('n.oneMolt') : T('n.molts', { n: mudas })}`;
    $('barra').style.width = Math.round(Math.max(0, Math.min(1, prog.frac)) * 100) + '%';
    document.documentElement.style.setProperty('--xp', Math.max(0, Math.min(1, prog.frac)).toFixed(3));
    for (const el of document.querySelectorAll('[data-nivel]')) el.textContent = prog.nivel;
    $('barraLegenda').textContent = T('n.xpProgress', { de: decimal(prog.de), para: decimal(prog.para), falta: decimal(prog.falta), prox: prog.proximo });
    $('barraLegenda').title = T('n.xpHint'); $('barra').parentElement.title = T('n.xpHint');
    const pers = personalidade(p, nome);
    // o temperamento da espécie vem primeiro; os traços vêm do jeito que ela se comporta de verdade
    const tp = T('n.temper.' + (s.palette || 'noturna'));
    const temper = Array.isArray(tp) ? `<div class="traco temper"><b>${esc(T('n.temperTitle'))}: ${esc(tp[0])}</b><span>${esc(tp[1])}</span></div>` : '';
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
    encherFaixa($('aj-tam'));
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
  const PADRAO = { huntCursor: true, playCursor: true, senseScreen: true, senseInput: true, hideFullscreen: true, autoUpdate: true, teiaRasga: true, teiaFisica: true };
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
    // opções de teia de módulos extras (no grupo Teia)
    if (window.AracneExt && AracneExt.ajustesTeia) try { AracneExt.ajustesTeia($('ajustesTeiaExtra'), s, sis, data, { T, esc, api, mudou, atualizar, mostrarAba }); } catch (e) { console.error(e); }
    if (window.AracneExt && AracneExt.ajustes) try { AracneExt.ajustes($('ajustesExtra'), s, sis, data, { T, esc, api, mudou, atualizar, mostrarAba }); } catch (e) { console.error(e); }
    galeriaTeia(s);
    if (window.AracneExt && AracneExt.abaTeia) try { AracneExt.abaTeia($('teiaExtra'), s, data, { T, esc, api, mudou, atualizar, mostrarAba, cartaTeia, desenharMiniaturas, cantoTeia: () => cantoTeia, barra: $('teiaBarraExtra') }); } catch (e) { console.error(e); }
    ajuda();
    if (window.AracneExt && AracneExt.abaPlus) {
      try { AracneExt.abaPlus($('plus'), data, { T, esc, api, mudou, atualizar, mostrarAba, itensPlus, icones: ICONES }); } catch (e) { console.error(e); }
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
  encherFaixa($('teiaVel'));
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

  // aba Plus na versão grátis: o que vem no Aracne Plus. Os selos são os mesmos desenhos do site (site/textos.js),
  // na ordem de n.plus.itens, que é igual nos três idiomas. Um módulo extra monta a aba dele com os mesmos selos (itensPlus).
  const SELOS = {
    casulo: '<path d="M12 1.3v3.4"/><path class="p" d="M12 4.6c3.7 0 5.1 4.3 5.1 8.4S15 21.6 12 21.6 6.9 17.1 6.9 13 8.3 4.6 12 4.6z"/><text class="t" x="12" y="16.6" text-anchor="middle" font-size="9.5" font-weight="900" font-family="Segoe UI, system-ui, sans-serif">?</text>',
    mosca: '<ellipse cx="8.2" cy="9" rx="4.3" ry="2.5" transform="rotate(32 8.2 9)" style="fill:#fff;opacity:.9"/><ellipse cx="15.8" cy="9" rx="4.3" ry="2.5" transform="rotate(-32 15.8 9)" style="fill:#fff;opacity:.9"/><path d="M9.2 13.2l-3.2 1.4M9.2 15.6l-3 2.6M14.8 13.2l3.2 1.4M14.8 15.6l3 2.6"/><ellipse class="p" cx="12" cy="14.6" rx="3.1" ry="5"/><circle class="t" cx="12" cy="8.2" r="2.4"/>',
    paleta: '<path class="p" d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.5-1.3.3-2.4 1.7-2.4H17a4 4 0 0 0 4-4C21 7.5 17 3 12 3z"/><circle cx="7.4" cy="11.6" r="1.5" style="fill:var(--laranja)"/><circle cx="9.4" cy="7.4" r="1.5" style="fill:var(--sol)"/><circle cx="14" cy="6.6" r="1.5" style="fill:var(--roxo)"/><circle cx="17.2" cy="10" r="1.5" style="fill:var(--verde)"/>',
    setaFio: '<path d="M21.5 1.8C18 3 10.5 2.6 6.6 7.6" style="stroke-dasharray:2.2 2.4"/><path class="p" d="M6 7.6v12.6l3.2-3 2.3 5 2.4-1.1-2.3-4.9h4.8z"/><path d="M3.6 14.6l9.6-1.8" style="stroke-width:2.2"/>',
    teiaOuro: '<polygon style="fill:var(--sol)" points="12,4.5 18.5,8.25 18.5,15.75 12,19.5 5.5,15.75 5.5,8.25"/><polygon points="12,8.4 15.1,10.2 15.1,13.8 12,15.6 8.9,13.8 8.9,10.2"/><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5L4.2 16.5"/><path d="M20.6 1.2v4.2M18.5 3.3h4.2" style="stroke-width:1.6"/>',
    monitores: '<rect class="p" x="2" y="3.5" width="12" height="9" rx="1.5"/><rect class="p" x="10" y="8" width="12" height="9" rx="1.5"/><path d="M16 17v3.2M12.8 20.6h6.4"/>',
    xicara: '<path d="M8 2.8c-1.2 1.3 1.2 2.2 0 3.6M12 2.8c-1.2 1.3 1.2 2.2 0 3.6"/><path class="p" d="M3.6 9.6h12.6v5a5.2 5.2 0 0 1-5.2 5.2H8.8a5.2 5.2 0 0 1-5.2-5.2z"/><path d="M16.2 11h1.6a2.7 2.7 0 0 1 0 5.4h-1.8"/>',
    presente: '<rect class="p" x="4.2" y="10.6" width="15.6" height="10" rx="1.2"/><rect class="p" x="3" y="7.2" width="18" height="3.6" rx="1"/><path d="M12 7.2v13.4M12 7.2C10.6 4 7 3.5 7 5.6S10 7.2 12 7.2zM12 7.2c1.4-3.2 5-3.7 5-1.6S14 7.2 12 7.2z"/>',
    medalha: '<path class="p" d="M7 2h4l2.6 6.6H9.6zM17 2h-4l-1.4 3.4 1.5 3.2h1.3z"/><circle class="p" cx="12" cy="15" r="6.2"/><path class="t" d="M12 11.6L12.86 13.8 15.2 13.95 13.4 15.45 13.98 17.75 12 16.48 10.02 17.75 10.6 15.45 8.8 13.95 11.14 13.8Z"/>',
  };
  const SELOS_PLUS = [['casulo', 'sol'], ['mosca', 'menta'], ['paleta', 'papel-claro'], ['setaFio', 'pessego'], ['teiaOuro', 'limao'], ['monitores', 'ceu'], ['xicara', 'rosa'], ['presente', 'menta'], ['medalha', 'pessego']];
  const selo = (i) => { const s = SELOS_PLUS[i] || ['medalha', 'sol']; return `<i class="selo" aria-hidden="true" style="--bg:var(--${s[1]})"><svg viewBox="0 0 24 24">${SELOS[s[0]]}</svg></i>`; };
  // lista do que vem na Plus, com os selos; feito: marca cada item como já ligado (quem tem a Plus)
  function itensPlus(feito) {
    const itens = T('n.plus.itens');
    return `<ul class="plus-itens">${(Array.isArray(itens) ? itens : []).map((i, n) => `<li>${selo(n)}${feito ? '<i class="feito" aria-hidden="true">✓</i>' : ''}<span>${esc(i)}</span></li>`).join('')}</ul>`;
  }
  function abaPlusGratis() {
    return `<div class="plus-convite"><div class="plus-topo"><span class="plus-selo">Plus</span><h2>Aracne Plus</h2><p>${esc(T('n.plus.intro'))}</p></div>`
      + itensPlus(false)
      + `<div class="plus-pe"><p>${esc(T('n.plus.onde'))}</p>`
      + `<button class="botao" id="plusLoja"><span class="ic">${ICONES.loja}</span>${esc(T('n.plus.verLoja'))}</button></div></div>`;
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
    if (abaAtual === 'insetos') animarGuia(dt);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  addEventListener('resize', () => { if (abaAtual === 'aranhas') ajustarVitrine(); });

  // ---------- aba Ajuda: atalhos (como usar, guia, contato, avaliar, atualizações); as novidades ficam embaixo ----------
  let nomeAppAtual = 'Aracne';
  const SELOS_AJUDA = {
    help: ['ceu', '<circle class="p" cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 2.1M12 17.2v.2"/>'],
    guia: ['menta', '<path class="p" d="M4 5.5C6.5 4.4 9.5 4.6 12 6.4c2.5-1.8 5.5-2 8-.9V18c-2.5-1.1-5.5-.9-8 .9-2.5-1.8-5.5-2-8-.9z"/><path d="M12 6.4V18.9"/>'],
    suporte: ['sol', '<rect class="p" x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.6 7l8.4 6.2L20.4 7"/>'],
    avaliar: ['rosa', '<path class="p" d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6-5.5-3-5.5 3 1.2-6-4.5-4.2 6.1-.8z"/>'],
    update: ['lilas', '<path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1"/><path d="M17.8 3.6v3.6h-3.6M6.2 20.4v-3.6h3.6"/>'],
  };
  function ajuda() {
    if (!data) return;
    const sis = data.sistema || {}, pronta = data.updateReady || null;
    if (!mudou('ajuda', JSON.stringify([langAplicado, pronta, sis.canCheckUpdates, data.version, nomeAppAtual]))) return;
    const x = T('n.ajuda');
    const itens = [['help', x.como], ['guia', x.guia], ['suporte', x.fale], ['avaliar', x.avaliar]];
    if (sis.canCheckUpdates !== false) itens.push(['update', pronta ? [x.reiniciar[0], x.reiniciar[1].replace('{v}', pronta)] : x.atualizar]);
    $('ajuda').innerHTML = itens.map(([k, [t, d]]) => `<button type="button" data-ajuda="${k}"><i class="selo" aria-hidden="true" style="--bg:var(--${SELOS_AJUDA[k][0]})"><svg viewBox="0 0 24 24">${SELOS_AJUDA[k][1]}</svg></i><span><b>${esc(t)}</b><small>${esc(d)}</small></span></button>`).join('')
      + `<p class="ajuda-versao">${esc(x.versao.replace('{app}', nomeAppAtual).replace('{v}', T('n.versionLabel', { v: data.version || '' })))}</p>`;
    for (const b of $('ajuda').querySelectorAll('[data-ajuda]')) b.addEventListener('click', () => {
      if (b.dataset.ajuda === 'update' && !pronta) b.querySelector('small').textContent = x.verificando;
      api.nestAction(b.dataset.ajuda);
      setTimeout(() => { delete chaves.ajuda; atualizar(); }, 2500);
    });
  }

  // ---------- aba Ateliê: sem um módulo que traga o Ateliê, fica o convite (um módulo extra troca pelo editor, no quadro) ----------
  function travaAtelie() {
    const tr = $('atelieTrava');
    if (!tr || tr.dataset.dono) return;
    const x = T('n.atelieTrava');
    tr.innerHTML = `<div class="atelie-trava-caixa"><span class="plus-selo">Plus</span><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p><button class="botao" type="button" id="atelieVerPlus">${esc(x.b)}</button></div>`;
    $('atelieVerPlus').addEventListener('click', () => mostrarAba('plus'));
  }
  // o quadro do Ateliê acompanha o tema do Ninho
  {
    const q = $('quadroAtelie');
    const tema = () => { if (!q.hidden && q.getAttribute('src')) try { q.contentWindow.postMessage({ tema: document.documentElement.dataset.tema }, '*'); } catch { /* quadro ainda carregando */ } };
    q.addEventListener('load', tema);
    new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    // o Ateliê pede para ir a outra aba (ex.: "Conhecer a Plus")
    addEventListener('message', (e) => { if (e.source === q.contentWindow && e.data && typeof e.data.aba === 'string') mostrarAba(e.data.aba); });
  }

  // aba Aranhas em janela estreita: ao escolher um visual, a página sobe sozinha até a ficha dele
  $('visuais').addEventListener('click', (e) => {
    if (!e.target.closest('.card') || matchMedia('(min-width: 1000px)').matches) return;
    setTimeout(() => document.querySelector('.vitrine').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 60);
  });

  // ---------- menu lateral: encolher / exibir; na barra de baixo (janela estreita), rolar com a roda e arrastando ----------
  const larguraFolgada = matchMedia('(min-width: 1061px)');
  let trilho = null;
  try { trilho = localStorage.getItem('ninho-trilho'); } catch { /* ignora */ }
  const menuFechado = () => (trilho ? trilho === 'fechado' : !larguraFolgada.matches);
  function rotuloMenu() {
    const raiz = document.documentElement, bt = $('encolhe');
    raiz.classList.toggle('trilho-fechado', trilho === 'fechado');
    raiz.classList.toggle('trilho-aberto', trilho === 'aberto');
    const rot = T(menuFechado() ? 'n.menuExibir' : 'n.menuEncolher');
    bt.title = rot; bt.setAttribute('aria-label', rot); bt.setAttribute('aria-expanded', String(!menuFechado()));
  }
  $('encolhe').addEventListener('click', () => {
    trilho = menuFechado() ? 'aberto' : 'fechado';
    try { localStorage.setItem('ninho-trilho', trilho); } catch { /* ignora */ }
    rotuloMenu(); dispatchEvent(new Event('resize'));
  });
  larguraFolgada.addEventListener('change', rotuloMenu);
  {
    const abas = $('abas'), deitada = () => getComputedStyle(abas).flexDirection === 'row';
    abas.addEventListener('wheel', (e) => { if (!deitada() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; abas.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
    let ini = null, andou = false;
    abas.addEventListener('pointerdown', (e) => { if (deitada() && e.pointerType === 'mouse') { ini = { x: e.clientX, s: abas.scrollLeft }; andou = false; } });
    addEventListener('pointermove', (e) => { if (!ini) return; const d = e.clientX - ini.x; if (Math.abs(d) > 5) { andou = true; abas.classList.add('arrasta'); } if (andou) abas.scrollLeft = ini.s - d; });
    addEventListener('pointerup', () => { ini = null; abas.classList.remove('arrasta'); });
    abas.addEventListener('click', (e) => { if (andou) { e.stopPropagation(); e.preventDefault(); andou = false; } }, true);
  }
  rotuloMenu(); travaAtelie();

  atualizar();
  setInterval(atualizar, 2000);
})();
