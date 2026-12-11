// Painel do modo demonstração (navegador): área de trabalho de mentira e botões para provocar a aranha.
// Só roda quando a página é aberta fora do app (sem window.aracne).
(function () {
  if (window.aracne || !window.AracneDemo) return;
  const D = window.AracneDemo;
  const pt = (navigator.language || '').toLowerCase().startsWith('pt');
  const L = pt ? {
    titulo: '🕷 Aracne · demonstração', desc: 'Mova o mouse devagar perto dela: ela vira, espreita, agacha e dá o bote. Chegue rápido e ela foge. Clique nela e ela escapa; clique e arraste para pegá-la (se conseguir). Clique na teia para rasgar. Digitar faz ela congelar.',
    tamanho: 'Tamanho', visual: 'Visual', tecer: '🕸 Tecer agora', limpar: '🧹 Limpar teia', muda: '🐚 Trocar de pele', inseto: '🪰 Soltar inseto',
    perto: '💥 Abrir janela perto dela', longe: '🪟 Abrir janela longe', janela: 'Nova janela', baixar: '⬇ Baixar o app', esconder: 'esconder',
    icones: ['Documentos', 'Fotos', 'Downloads'],
  } : {
    titulo: '🕷 Aracne · demo', desc: 'Move the mouse slowly near her: she turns, stalks, crouches and pounces. Rush at her and she runs. Click her and she escapes; click and drag to pick her up (if you can). Click the web to tear it. Typing makes her freeze.',
    tamanho: 'Size', visual: 'Look', tecer: '🕸 Weave now', limpar: '🧹 Clear web', muda: '🐚 Molt', inseto: '🪰 Release a bug',
    perto: '💥 Pop a window next to her', longe: '🪟 Pop a window far away', janela: 'New window', baixar: '⬇ Get the app', esconder: 'hide',
    icones: ['Documents', 'Photos', 'Downloads'],
  };

  const css = document.createElement('style');
  css.textContent = `
    body.demo { background: #dfe5ec; }
    .demo-icones { position: fixed; left: 18px; top: 18px; display: grid; gap: 22px; font: 12px 'Segoe UI', sans-serif; color: #2c3440; text-align: center; pointer-events: none; }
    .demo-icones div::before { content: ''; display: block; width: 34px; height: 26px; margin: 0 auto 4px; border-radius: 4px; background: #e7b54a; }
    .demo-icones div:last-child::before { background: #5b8fd6; }
    .demo-painel { position: fixed; right: 16px; top: 16px; width: 290px; background: rgba(255,255,255,0.94); border-radius: 14px; box-shadow: 0 6px 24px rgba(0,0,0,.15); padding: 14px; font: 13px 'Segoe UI', sans-serif; color: #26231f; z-index: 5; }
    .demo-painel h1 { font-size: 15px; margin: 0 0 6px; }
    .demo-painel p { margin: 0 0 10px; color: #6b655c; font-size: 12px; line-height: 1.4; }
    .demo-painel .linha { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; align-items: center; }
    .demo-painel button, .demo-painel a { font: inherit; font-size: 12px; padding: 5px 9px; border-radius: 8px; border: 1px solid #e0d9cc; background: #fff; cursor: pointer; color: inherit; text-decoration: none; }
    .demo-painel button:hover, .demo-painel a:hover { border-color: #1f6f63; color: #1f6f63; }
    .demo-painel select { font: inherit; font-size: 12px; padding: 4px 6px; border-radius: 8px; border: 1px solid #e0d9cc; background: #fff; max-width: 210px; }
    .demo-painel .fechar { position: absolute; right: 10px; top: 8px; border: 0; background: none; color: #999; }
    .demo-janela { position: fixed; width: 260px; height: 170px; background: #fff; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,.25); font: 13px 'Segoe UI', sans-serif; overflow: hidden; z-index: 4; animation: surgir .18s ease-out; }
    .demo-janela b { display: block; background: #f1f3f6; padding: 8px 12px; border-bottom: 1px solid #e3e6ea; }
    @keyframes surgir { from { transform: scale(.85); opacity: 0; } to { transform: none; opacity: 1; } }`;
  document.head.appendChild(css);

  const icones = document.createElement('div');
  icones.className = 'demo-icones';
  icones.innerHTML = L.icones.map((n) => `<div>${n}</div>`).join('');
  document.body.appendChild(icones);

  const nomesVisual = (window.I18N && I18N.make(I18N.pick(navigator.language))('palettes')) || {};
  const painel = document.createElement('div');
  painel.className = 'demo-painel';
  painel.innerHTML = `<button class="fechar" title="${L.esconder}">✕</button><h1>${L.titulo}</h1><p>${L.desc}</p>
    <div class="linha">${L.tamanho}: <button data-s="minuscula">PP</button><button data-s="pequena">P</button><button data-s="media">M</button><button data-s="grande">G</button></div>
    <div class="linha">${L.visual}: <select data-pal>${Object.keys(Spider.PALETTES).map((k) => `<option value="${k}">${nomesVisual[k] || k}</option>`).join('')}</select></div>
    <div class="linha"><button data-a="tecer">${L.tecer}</button><button data-a="limpar">${L.limpar}</button></div>
    <div class="linha"><button data-a="muda">${L.muda}</button><button data-a="inseto">${L.inseto}</button></div>
    <div class="linha"><button data-a="perto">${L.perto}</button><button data-a="longe">${L.longe}</button></div>
    <div class="linha"><a href="https://github.com/F3RL4/aracne/releases/latest" target="_blank" rel="noopener">${L.baixar}</a></div>`;
  document.body.appendChild(painel);
  painel.querySelector('.fechar').onclick = () => painel.remove();
  painel.addEventListener('mousedown', (e) => e.stopPropagation());

  for (const b of painel.querySelectorAll('[data-s]')) b.onclick = () => D.set({ size: b.dataset.s });
  painel.querySelector('[data-pal]').onchange = (e) => D.set({ palette: e.target.value });
  for (const b of painel.querySelectorAll('[data-a]')) {
    b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'tecer') D.weave();
      else if (a === 'limpar') D.clearWeb();
      else if (a === 'muda') D.molt();
      else if (a === 'inseto') D.bug();
      else popJanela(a === 'perto');
    };
  }

  // "abre uma janela": aparece de repente; perto dela, ela se assusta; longe, só olha
  function popJanela(perto) {
    const sp = D.spider();
    if (!sp) return;
    const j = document.createElement('div');
    j.className = 'demo-janela';
    j.innerHTML = `<b>${L.janela}</b>`;
    let x, y;
    if (perto) { x = sp.x + 40; y = sp.y - 60; }
    else { x = sp.x > innerWidth / 2 ? 40 : innerWidth - 300; y = 120; }
    x = Math.max(10, Math.min(innerWidth - 270, x)); y = Math.max(10, Math.min(innerHeight - 180, y));
    j.style.left = x + 'px'; j.style.top = y + 'px';
    document.body.appendChild(j);
    D.screenChange(x + 130, y + 85, perto);
    setTimeout(() => j.remove(), 2600);
  }
})();
