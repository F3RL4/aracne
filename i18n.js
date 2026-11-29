// Textos do app em português e inglês. O idioma segue o do sistema (português → pt; resto → en).
// Usado pelo processo principal (require) e pelas páginas (window.I18N).
(function (root) {
  const DICT = {
    pt: {
      trayLabel: '{name} · nível {level} · {prey} presas',
      openNest: 'Abrir o Ninho (perfil e ajustes)',
      hideSpider: 'Esconder aranha', showSpider: 'Mostrar aranha', hideFor: 'Esconder por',
      minutes: '{n} minutos', hours: '{n} hora(s)',
      size: 'Tamanho', sizes: { pequena: 'Pequena', media: 'Média', grande: 'Grande', gigante: 'Gigante' },
      species: 'Espécie',
      palettes: { noturna: 'Pernalta preta', preta: 'Papa-moscas preta de pintas', listrada: 'Papa-moscas listrada', zebra: 'Papa-moscas zebra' },
      web: 'Teia',
      corners: { random: 'Canto aleatório', auto: 'Canto mais próximo dela', tl: 'Canto superior esquerdo', tr: 'Canto superior direito', bl: 'Canto inferior esquerdo', br: 'Canto inferior direito', off: 'Não tecer' },
      clearWeb: 'Limpar teia', spawnInsect: 'Soltar um inseto agora',
      allMonitors: 'Andar por todos os monitores', huntCursor: 'Caçar o cursor do mouse',
      playCursor: 'Brincar com o ponteiro quando o PC está parado', on: 'Ligado',
      playAfter: { 1: 'Depois de 1 minuto parado', 2: 'Depois de 2 minutos', 5: 'Depois de 5 minutos', 10: 'Depois de 10 minutos' },
      senseScreen: 'Perceber mudanças na tela', senseInput: 'Perceber teclado e cliques', unavailable: ' (indisponível)',
      showStatus: 'Mostrar caixa de informações (o que ela está fazendo)', startWithWindows: 'Iniciar com o Windows', quit: 'Sair',
      version: 'Aracne v{v}', checkUpdates: 'Verificar atualizações', checking: 'Verificando atualizações…',
      restartToUpdate: 'Reiniciar e atualizar para a v{v}', autoUpdate: 'Atualizar automaticamente',
      upToDate: 'Você já tem a versão mais recente (v{v}).', updateFound: 'Encontrei a versão {v}! Ela está sendo baixada e eu aviso quando estiver pronta.',
      updateReadyTitle: 'Atualização pronta', updateReady: 'A versão {v} foi baixada. Use "Reiniciar e atualizar" no menu da bandeja, ou ela será instalada quando o app fechar.',
      updatePortable: 'Há uma versão nova: v{v}. A versão portátil não se atualiza sozinha; baixe a nova na página de versões.',
      download: 'Abrir página de download', later: 'Agora não', ok: 'OK',
      updateError: 'Não consegui verificar atualizações agora. Confira a internet e tente de novo.',
      alreadyRunningTitle: 'Aracne', alreadyRunning: 'Ela já está na sua tela. Use o ícone da bandeja para configurar.',
      arrivedTitle: 'Aracne chegou', arrived: 'Clique no ícone da bandeja para esconder/mostrar. Clique duplo abre o Ninho. Ctrl+Alt+Shift+Q sai.',
      nest: 'Ninho',
      // caixa de informações
      level: 'nível', prey: 'presas', hunger: 'fome', webProgress: 'teia',
      demoHint: 'demo: mova o mouse devagar · de tempos em tempos aparece um inseto · teclas = vibração',
      states: {
        idle: 'observando', walk: 'passeando', stalk: 'espreitando', crouch: 'preparando o salto', leap: 'saltando!',
        hold: 'pegou o cursor', eat: 'comendo', build: 'tecendo a teia', home: 'voltando para a teia', rest: 'descansando na teia',
        flee: 'fugindo', freeze: 'paralisada, olhando', carried: 'sendo carregada', fall: 'caindo', stunned: 'atordoada',
        molt: 'trocando de pele', fetch: 'indo pegar o ponteiro', tow: 'arrastando o ponteiro, arteira!',
      },
      theCursor: 'o cursor', anInsect: 'um inseto',
      bugs: { mosca: 'uma mosca', mosquito: 'um mosquito', mariposa: 'uma mariposa' },
      // Ninho
      n: {
        rename: 'Clique para mudar o nome', untilMolt: 'até a próxima troca de pele',
        personality: 'Personalidade', personalityHint: 'pelo jeito que ela se comporta de verdade',
        numbers: 'Em números', settings: 'Ajustes', visual: 'Visual', size: 'Tamanho', web: 'Teia',
        today: 'Chegou hoje', oneDay: '1 dia com você', days: '{n} dias com você', oneMolt: '1 troca de pele', molts: '{n} trocas de pele',
        stats: { prey: 'presas', leaps: 'saltos', dodges: 'fugas do mouse', startles: 'sustos', tows: 'ponteiros roubados', webs: 'teias', molts: 'trocas de pele', together: 'juntos' },
        traits: {
          glutton: ['Comilona', 'Já comeu {n} insetos'], sharp: ['Caçadora certeira', 'Acerta {n}% dos botes'],
          mischief: ['Arteira', 'Roubou seu ponteiro {n} vezes'], dodgy: ['Esquiva', 'Escapou do mouse {n} vezes'],
          jumpy: ['Medrosa', 'Leva {n} sustos por hora'], calm: ['Tranquila', 'Quase nada a assusta'],
          weaver: ['Tecelã', 'Já teceu {n} teias'], newbie: ['Recém-chegada', 'Ainda está conhecendo a sua tela'],
        },
        footer: 'Aracne · criado por Edimar Ferla',
      },
    },
    en: {
      trayLabel: '{name} · level {level} · {prey} prey',
      openNest: 'Open the Nest (profile and settings)',
      hideSpider: 'Hide spider', showSpider: 'Show spider', hideFor: 'Hide for',
      minutes: '{n} minutes', hours: '{n} hour(s)',
      size: 'Size', sizes: { pequena: 'Small', media: 'Medium', grande: 'Large', gigante: 'Giant' },
      species: 'Species',
      palettes: { noturna: 'Black long-legs', preta: 'Black spotted jumper', listrada: 'Striped jumper', zebra: 'Zebra jumper' },
      web: 'Web',
      corners: { random: 'Random corner', auto: 'Corner closest to her', tl: 'Top-left corner', tr: 'Top-right corner', bl: 'Bottom-left corner', br: 'Bottom-right corner', off: "Don't weave" },
      clearWeb: 'Clear web', spawnInsect: 'Release a bug now',
      allMonitors: 'Roam across all monitors', huntCursor: 'Hunt the mouse cursor',
      playCursor: 'Play with the pointer when the PC is idle', on: 'On',
      playAfter: { 1: 'After 1 idle minute', 2: 'After 2 minutes', 5: 'After 5 minutes', 10: 'After 10 minutes' },
      senseScreen: 'Notice changes on screen', senseInput: 'Notice keyboard and clicks', unavailable: ' (unavailable)',
      showStatus: 'Show info box (what she is doing)', startWithWindows: 'Start with Windows', quit: 'Quit',
      version: 'Aracne v{v}', checkUpdates: 'Check for updates', checking: 'Checking for updates…',
      restartToUpdate: 'Restart and update to v{v}', autoUpdate: 'Update automatically',
      upToDate: 'You already have the latest version (v{v}).', updateFound: 'Found version {v}! It is downloading and I will let you know when it is ready.',
      updateReadyTitle: 'Update ready', updateReady: 'Version {v} has been downloaded. Use "Restart and update" in the tray menu, or it will be installed when the app closes.',
      updatePortable: 'A new version is out: v{v}. The portable version does not update itself; download the new one from the releases page.',
      download: 'Open download page', later: 'Not now', ok: 'OK',
      updateError: 'Could not check for updates right now. Check your internet connection and try again.',
      alreadyRunningTitle: 'Aracne', alreadyRunning: 'She is already on your screen. Use the tray icon to configure.',
      arrivedTitle: 'Aracne is here', arrived: 'Click the tray icon to hide/show. Double-click opens the Nest. Ctrl+Alt+Shift+Q quits.',
      nest: 'Nest',
      level: 'level', prey: 'prey', hunger: 'hunger', webProgress: 'web',
      demoHint: 'demo: move the mouse slowly · a bug shows up every now and then · keys = vibration',
      states: {
        idle: 'watching', walk: 'wandering', stalk: 'stalking', crouch: 'getting ready to jump', leap: 'jumping!',
        hold: 'caught the cursor', eat: 'eating', build: 'weaving her web', home: 'heading back to the web', rest: 'resting on the web',
        flee: 'running away', freeze: 'frozen, watching', carried: 'being carried', fall: 'falling', stunned: 'dazed',
        molt: 'shedding her skin', fetch: 'going for the pointer', tow: 'dragging the pointer, cheeky!',
      },
      theCursor: 'the cursor', anInsect: 'a bug',
      bugs: { mosca: 'a fly', mosquito: 'a mosquito', mariposa: 'a moth' },
      n: {
        rename: 'Click to change the name', untilMolt: 'until the next molt',
        personality: 'Personality', personalityHint: 'based on how she actually behaves',
        numbers: 'By the numbers', settings: 'Settings', visual: 'Look', size: 'Size', web: 'Web',
        today: 'Arrived today', oneDay: '1 day with you', days: '{n} days with you', oneMolt: '1 molt', molts: '{n} molts',
        stats: { prey: 'prey', leaps: 'jumps', dodges: 'mouse escapes', startles: 'startles', tows: 'pointers stolen', webs: 'webs', molts: 'molts', together: 'together' },
        traits: {
          glutton: ['Glutton', 'Has eaten {n} bugs'], sharp: ['Sharpshooter', 'Lands {n}% of her pounces'],
          mischief: ['Mischievous', 'Stole your pointer {n} times'], dodgy: ['Elusive', 'Escaped the mouse {n} times'],
          jumpy: ['Jumpy', 'Gets startled {n} times an hour'], calm: ['Chill', 'Hardly anything scares her'],
          weaver: ['Weaver', 'Has woven {n} webs'], newbie: ['Newcomer', 'Still getting to know your screen'],
        },
        footer: 'Aracne · created by Edimar Ferla',
      },
    },
  };
  const pick = (locale) => (String(locale || '').toLowerCase().startsWith('pt') ? 'pt' : 'en');
  // t('n.traits.glutton', {n: 3}) — caminho com pontos e substituição de {variáveis}
  function make(lang) {
    const d = DICT[lang] || DICT.en;
    return (key, vars) => {
      let v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), d);
      if (v == null) v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), DICT.pt);
      if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ''));
      return v;
    };
  }
  const api = { DICT, pick, make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.I18N = api;
})(typeof window !== 'undefined' ? window : this);
