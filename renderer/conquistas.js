// Conquistas: metas com medalhas de bronze, prata e ouro (algumas só de ouro) e a medalha mestra,
// para quem ganhar todas as outras. O valor de cada uma sai das estatísticas dela (pet.stats).
(function (root) {
  const DIA_MIN = 300; // um "dia de companhia" conta com pelo menos 5 min juntos
  const DIA = 86400000;
  const somaHoras = (st, de, ate) => { let s = 0; for (let h = de; h < ate; h++) s += (st.hours && st.hours[h]) || 0; return s / 3600; };
  const bug = (st, k) => (st.bugs && st.bugs[k] && st.bugs[k].n) || 0;
  const diasBons = (st) => Object.entries(st.days || {}).filter(([, s]) => s >= DIA_MIN).map(([k]) => k).sort();
  function seguidos(st) {
    let melhor = 0, atual = 0, antes = null;
    for (const k of diasBons(st)) {
      const t = Date.parse(k + 'T12:00:00');
      atual = antes != null && Math.round((t - antes) / DIA) === 1 ? atual + 1 : 1;
      melhor = Math.max(melhor, atual); antes = t;
    }
    return melhor;
  }
  const nivelDe = (p) => (root.Progresso ? Progresso.nivel(Progresso.xpDe(p)) : 0);

  const TRAD = {}; // traduções a mais por medalha (ver traduzir)
  // grupo: cor da fita
  const GRUPOS = {
    caca: { cor: '#b5462f', nome: { pt: 'Caça', en: 'Hunting', es: 'Caza' } },
    teia: { cor: '#2f7f73', nome: { pt: 'Teia', en: 'Web', es: 'Telaraña' } },
    ponteiro: { cor: '#3a63b0', nome: { pt: 'Ponteiro', en: 'Pointer', es: 'Puntero' } },
    juntos: { cor: '#b0497a', nome: { pt: 'Convivência', en: 'Together', es: 'Convivencia' } },
    cresce: { cor: '#7650a8', nome: { pt: 'Crescimento', en: 'Growth', es: 'Crecimiento' } },
    arte: { cor: '#c27a1c', nome: { pt: 'Travessuras', en: 'Mischief', es: 'Travesuras' } },
    aranhas: { cor: '#1f6f8f', nome: { pt: 'Aranhas raras', en: 'Rare spiders', es: 'Arañas raras' } },
  };
  // niveis: alvos de bronze/prata/ouro ([n] = só ouro) · desc: [singular, plural] · secreta: só aparece depois de ganha
  const LISTA = [
    { id: 'cacadora', g: 'caca', icone: 'mosca', niveis: [10, 250, 1500], v: (st, p) => p.eaten || 0,
      nome: { pt: 'Caçadora', en: 'Huntress' }, desc: { pt: ['Comer 1 presa', 'Comer {n} presas'], en: ['Eat 1 prey', 'Eat {n} prey'] } },
    { id: 'bote', g: 'caca', icone: 'salto', niveis: [25, 500, 3000], v: (st) => st.leaps || 0,
      nome: { pt: 'Bote certeiro', en: 'Sharp pounce' }, desc: { pt: ['Dar 1 salto', 'Dar {n} saltos'], en: ['Make 1 leap', 'Make {n} leaps'] } },
    { id: 'banquete', g: 'caca', icone: 'prato', niveis: [3, 5, 8], v: (st) => st.bestFeast || 0,
      nome: { pt: 'Banquete', en: 'Feast' }, desc: { pt: ['', 'Comer {n} presas seguidas (até 2 min entre uma e outra)'], en: ['', 'Eat {n} prey in a row (2 min apart at most)'] } },
    { id: 'raros', g: 'caca', icone: 'estrela', niveis: [1, 15, 60],
      v: (st) => Object.entries(st.bugs || {}).filter(([k]) => root.Insect && Insect.TYPES[k] && Insect.TYPES[k].rarity >= 2).reduce((a, [, b]) => a + (b.n || 0), 0),
      nome: { pt: 'Caçadora de raros', en: 'Rare hunter' }, desc: { pt: ['Pegar 1 inseto raro ou raríssimo', 'Pegar {n} insetos raros ou raríssimos'], en: ['Catch 1 rare or ultra-rare bug', 'Catch {n} rare or ultra-rare bugs'] } },
    { id: 'formigueiro', g: 'caca', icone: 'formiga', niveis: [10, 100, 500], v: (st) => bug(st, 'formiga'),
      nome: { pt: 'Formigueiro', en: 'Anthill' }, desc: { pt: ['Comer 1 formiga', 'Comer {n} formigas'], en: ['Eat 1 ant', 'Eat {n} ants'] } },
    { id: 'quebranozes', g: 'caca', icone: 'besouro', niveis: [3, 25, 100], v: (st) => bug(st, 'besouro'),
      nome: { pt: 'Quebra-nozes', en: 'Nutcracker' }, desc: { pt: ['Comer 1 besouro', 'Comer {n} besouros (casca dura!)'], en: ['Eat 1 beetle', 'Eat {n} beetles (hard shell!)'] } },
    { id: 'gourmet', g: 'caca', icone: 'talheres', niveis: [10], v: (st) => Object.values(st.bugs || {}).filter((b) => b.n > 0).length,
      nome: { pt: 'Gourmet', en: 'Gourmet' }, desc: { pt: ['', 'Provar {n} tipos diferentes de inseto'], en: ['', 'Taste {n} different kinds of bug'] } },
    { id: 'cigarra', g: 'caca', icone: 'cigarra', niveis: [1, 10, 40], v: (st) => bug(st, 'cigarra'),
      nome: { pt: 'Fim do concerto', en: "Concert's over" }, desc: { pt: ['Pegar uma cigarra (rara)', 'Pegar {n} cigarras (raras)'], en: ['Catch a cicada (rare)', 'Catch {n} cicadas (rare)'] } },

    { id: 'tecela', g: 'teia', icone: 'teia', niveis: [1, 25, 100], v: (st) => st.webs || 0,
      nome: { pt: 'Tecelã', en: 'Weaver' }, desc: { pt: ['Terminar 1 teia', 'Terminar {n} teias'], en: ['Finish 1 web', 'Finish {n} webs'] } },
    { id: 'armadilha', g: 'teia', icone: 'armadilha', niveis: [1, 25, 100], v: (st) => st.webCatches || 0,
      nome: { pt: 'Armadilha', en: 'Trapper' }, desc: { pt: ['Comer 1 inseto preso na teia', 'Comer {n} insetos presos na teia'], en: ['Eat 1 bug stuck in the web', 'Eat {n} bugs stuck in the web'] } },
    { id: 'remendo', g: 'teia', icone: 'remendo', niveis: [1, 10, 50], v: (st) => st.rebuilt || 0,
      nome: { pt: 'Não desiste', en: 'Never gives up' }, desc: { pt: ['Refazer a teia rasgada 1 vez', 'Refazer a teia rasgada {n} vezes'], en: ['Rebuild a torn web once', 'Rebuild a torn web {n} times'] } },

    { id: 'ponteiro', g: 'ponteiro', icone: 'cursor', niveis: [1, 25, 150], v: (st) => st.cursorCaught || 0,
      nome: { pt: 'Pega-ponteiro', en: 'Pointer catcher' }, desc: { pt: ['Pegar o ponteiro 1 vez', 'Pegar o ponteiro {n} vezes'], en: ['Catch the pointer once', 'Catch the pointer {n} times'] } },
    { id: 'gatorato', g: 'ponteiro', icone: 'mira', niveis: [5, 100, 500], v: (st) => st.pounces || 0,
      nome: { pt: 'Gato e rato', en: 'Cat and mouse' }, desc: { pt: ['Dar 1 bote no ponteiro', 'Dar {n} botes no ponteiro'], en: ['Pounce on the pointer once', 'Pounce on the pointer {n} times'] } },
    { id: 'reboque', g: 'ponteiro', icone: 'reboque', niveis: [1, 25, 150], v: (st) => st.tows || 0,
      nome: { pt: 'Rebocadora', en: 'Tugboat' }, desc: { pt: ['Arrastar o ponteiro 1 vez', 'Arrastar o ponteiro {n} vezes'], en: ['Drag the pointer away once', 'Drag the pointer away {n} times'] } },
    { id: 'esquiva', g: 'ponteiro', icone: 'esquiva', niveis: [10, 250, 1500], v: (st) => st.dodges || 0,
      nome: { pt: 'Esquiva', en: 'Dodger' }, desc: { pt: ['Escapar de você 1 vez', 'Escapar de você {n} vezes'], en: ['Escape from you once', 'Escape from you {n} times'] } },
    { id: 'colo', g: 'ponteiro', icone: 'mao', niveis: [1, 25, 150], v: (st) => st.pickups || 0,
      nome: { pt: 'Colinho', en: 'Lap ride' }, desc: { pt: ['Ser pega pelo mouse 1 vez', 'Ser pega pelo mouse {n} vezes'], en: ['Get picked up once', 'Get picked up {n} times'] } },

    { id: 'companhia', g: 'juntos', icone: 'coracao', niveis: [1, 25, 250], v: (st) => (st.together || 0) / 3600, horas: true,
      nome: { pt: 'Companheira', en: 'Companion' }, desc: { pt: ['1 h de companhia', '{n} h de companhia'], en: ['1 h together', '{n} h together'] } },
    { id: 'fiel', g: 'juntos', icone: 'calendario', niveis: [3, 15, 60], v: (st) => diasBons(st).length,
      nome: { pt: 'Fiel', en: 'Faithful' }, desc: { pt: ['1 dia de companhia', '{n} dias de companhia'], en: ['1 day together', '{n} days together'] } },
    { id: 'rotina', g: 'juntos', icone: 'checks', niveis: [3, 7, 30], v: seguidos,
      nome: { pt: 'Rotina', en: 'Routine' }, desc: { pt: ['', '{n} dias seguidos juntos'], en: ['', '{n} days in a row together'] } },
    { id: 'maratona', g: 'juntos', icone: 'relogio', niveis: [2, 6, 10], v: (st) => Math.max(0, ...Object.values(st.days || {})) / 3600, horas: true,
      nome: { pt: 'Maratona', en: 'Marathon' }, desc: { pt: ['', '{n} h juntos num dia só'], en: ['', '{n} h together in a single day'] } },
    { id: 'aniversario', g: 'juntos', icone: 'bolo', niveis: [30, 180, 365], v: (st) => (st.born ? (Date.now() - st.born) / DIA : 0),
      nome: { pt: 'Aniversário', en: 'Birthday' }, desc: { pt: ['', 'Completar {n} dias de vida'], en: ['', 'Turn {n} days old'] } },
    { id: 'coruja', g: 'juntos', icone: 'lua', niveis: [1, 10, 50], v: (st) => somaHoras(st, 0, 5), horas: true, secreta: true,
      nome: { pt: 'Coruja', en: 'Night owl' }, desc: { pt: ['1 h juntos de madrugada (0h–5h)', '{n} h juntos de madrugada (0h–5h)'], en: ['1 h together late at night (0–5 am)', '{n} h together late at night (0–5 am)'] } },
    { id: 'madrugada', g: 'juntos', icone: 'sol', niveis: [1, 10, 50], v: (st) => somaHoras(st, 5, 8), horas: true, secreta: true,
      nome: { pt: 'Madrugadora', en: 'Early bird' }, desc: { pt: ['1 h juntos ao amanhecer (5h–8h)', '{n} h juntos ao amanhecer (5h–8h)'], en: ['1 h together at dawn (5–8 am)', '{n} h together at dawn (5–8 am)'] } },

    { id: 'gigante', g: 'cresce', icone: 'nivel', niveis: [5, 12, 20], v: (st, p) => nivelDe(p),
      nome: { pt: 'Gigante', en: 'Giant' }, desc: { pt: ['', 'Chegar ao nível {n}'], en: ['', 'Reach level {n}'] } },
    { id: 'mudas', g: 'cresce', icone: 'muda', niveis: [1, 8, 15], v: (st, p) => p.molted || 0,
      nome: { pt: 'Pele nova', en: 'New skin' }, desc: { pt: ['Trocar de pele 1 vez', 'Trocar de pele {n} vezes'], en: ['Molt once', 'Molt {n} times'] } },
    { id: 'tintas', g: 'cresce', icone: 'gotas', niveis: [2, 5, 8], v: (st) => new Set((st.molts || []).map((m) => m.type).filter(Boolean)).size,
      nome: { pt: 'Pele colorida', en: 'Colorful skin' }, desc: { pt: ['', 'Mudas tingidas por {n} insetos diferentes'], en: ['', 'Molts tinted by {n} different bugs'] } },
    { id: 'visuais', g: 'cresce', icone: 'paleta', niveis: [6, 8, 11], v: (st) => (root.Progresso ? Progresso.liberados(st).length : 0),
      nome: { pt: 'Colecionadora', en: 'Collector' }, desc: { pt: ['', 'Liberar {n} visuais'], en: ['', 'Unlock {n} looks'] } },

    { id: 'ferroada', g: 'arte', icone: 'abelha', niveis: [1, 10, 30], v: (st) => st.stings || 0,
      nome: { pt: 'Ai!', en: 'Ouch!' }, desc: { pt: ['Levar 1 ferroada de abelha', 'Levar {n} ferroadas de abelha'], en: ['Get stung by a bee once', 'Get stung by bees {n} times'] } },
    { id: 'susto', g: 'arte', icone: 'susto', niveis: [10, 250, 1000], v: (st) => st.startles || 0,
      nome: { pt: 'Coração na boca', en: 'Jumpy' }, desc: { pt: ['Levar 1 susto com a tela', 'Levar {n} sustos com a tela'], en: ['Get startled by the screen once', 'Get startled by the screen {n} times'] } },
    { id: 'fotos', g: 'arte', icone: 'camera', niveis: [1, 25, 100], v: (st) => st.photos || 0,
      nome: { pt: 'Modelo', en: 'Model' }, desc: { pt: ['Aparecer em 1 foto', 'Aparecer em {n} fotos'], en: ['Appear in 1 photo', 'Appear in {n} photos'] } },
  ];
  // uma medalha (de ouro) para cada coleção de mudas completa (7 mudas cada), com a pele da muda
  // na cor do material da coleção (as mesmas cores da aba Mudas do Ninho)
  const COLECOES = [
    ['seda', 'Fio de seda', 'Silk thread', 'Hilo de seda', 'Seda', 'Silk', 'Seda', ['#f4efe3', '#d9cfbd', '#b8ad97']],
    ['ambar', 'Gota de âmbar', 'Amber drop', 'Gota de ámbar', 'Âmbar', 'Amber', 'Ámbar', ['#f6c46b', '#d68b2c', '#9a5a14']],
    ['prata', 'Teia de prata', 'Silver web', 'Telaraña de plata', 'Prata', 'Silver', 'Plata', ['#eef1f4', '#b9c2cc', '#7f8a96']],
    ['ouro', 'Pele de ouro', 'Golden skin', 'Piel de oro', 'Ouro', 'Gold', 'Oro', ['#fbe38a', '#e0b331', '#a77b10']],
    ['estelar', 'Poeira de estrelas', 'Stardust', 'Polvo de estrellas', 'Estelar', 'Starlight', 'Estelar', ['#d9e4ff', '#8ea3e8', '#4b5bb0']],
  ];
  COLECOES.forEach(([k, pt, en, es, mpt, men, mes, material], i) => {
    const n = (i + 1) * 7, de = i * 7 + 1;
    LISTA.push({
      id: 'colecao_' + k, g: 'cresce', icone: 'muda', material, niveis: [n], v: (st) => (st.molts || []).length,
      nome: { pt, en, es },
      desc: {
        pt: ['', `Completar a coleção de mudas ${mpt} (mudas ${de} a ${n})`],
        en: ['', `Complete the ${men} molt collection (molts ${de} to ${n})`],
        es: ['', `Completar la colección de mudas ${mes} (mudas ${de} a ${n})`],
      },
    });
  });
  // uma medalha para cada aranha rara: bronze (incomum), prata (rara), ouro (raríssima).
  // Até ganhar, o nome fica escondido — o visual se descobre no Ninho.
  const NOMES_VISUAIS = {
    laranja: ['Real laranja', 'Orange regal'], limao: ['Verde-limão', 'Lime-green'], dourada: ['Dourada peluda', 'Golden furry'],
    formiga: ['Formiga', 'Ant-mimic'], dorso: ['Costas vermelhas', 'Red-backed'], metalica: ['Metálica', 'Metallic'],
    cruzeira: ['Cruzeira', 'Cross orb-weaver'], caseira: ['Caseira', 'House cobweb spider'],
  };
  const NOMES_VISUAIS_ES = {
    laranja: 'Real naranja', limao: 'Verde lima', dourada: 'Dorada peluda', formiga: 'Hormiga', dorso: 'Espalda roja', metalica: 'Metálica',
    cruzeira: 'Araña de jardín', caseira: 'Araña casera',
  };
  const RAR = { 1: ['incomum', 'uncommon', 'poco común'], 2: ['raro', 'rare', 'raro'], 3: ['raríssimo', 'ultra-rare', 'rarísimo'] };
  const RAR_VISUAL = { laranja: 1, limao: 1, dourada: 1, formiga: 2, dorso: 2, metalica: 2, cruzeira: 1, caseira: 1 };
  function medalhaVisual(k, pt, en, r, extra, es) {
    return {
      id: 'visual_' + k, g: 'aranhas', icone: 'visual', look: k, niveis: [1], metal: r - 1, oculto: true, extra: extra || undefined,
      v: (st) => ((st.looks || []).includes(k) ? 1 : 0),
      nome: { pt, en, es: es || en },
      desc: { pt: [`Ganhar este visual ${RAR[r][0]}`, ''], en: [`Get this ${RAR[r][1]} look`, ''], es: [`Conseguir este aspecto ${RAR[r][2]}`, ''] },
    };
  }
  for (const [k, [pt, en]] of Object.entries(NOMES_VISUAIS)) LISTA.push(medalhaVisual(k, pt, en, RAR_VISUAL[k], undefined, NOMES_VISUAIS_ES[k]));

  traduzir('es', {
    cacadora: ['Cazadora', ['Comer 1 presa', 'Comer {n} presas']],
    bote: ['Salto certero', ['Dar 1 salto', 'Dar {n} saltos']],
    banquete: ['Banquete', ['', 'Comer {n} presas seguidas (con 2 min como máximo entre una y otra)']],
    raros: ['Cazadora de raros', ['Atrapar 1 insecto raro o rarísimo', 'Atrapar {n} insectos raros o rarísimos']],
    formigueiro: ['Hormiguero', ['Comer 1 hormiga', 'Comer {n} hormigas']],
    quebranozes: ['Cascanueces', ['Comer 1 escarabajo', 'Comer {n} escarabajos (¡caparazón duro!)']],
    gourmet: ['Gourmet', ['', 'Probar {n} tipos distintos de insecto']],
    cigarra: ['Fin del concierto', ['Atrapar una cigarra (rara)', 'Atrapar {n} cigarras (raras)']],
    tecela: ['Tejedora', ['Terminar 1 telaraña', 'Terminar {n} telarañas']],
    armadilha: ['Trampa', ['Comer 1 insecto atrapado en la telaraña', 'Comer {n} insectos atrapados en la telaraña']],
    remendo: ['No se rinde', ['Rehacer la telaraña rota 1 vez', 'Rehacer la telaraña rota {n} veces']],
    ponteiro: ['Atrapa-punteros', ['Atrapar el puntero 1 vez', 'Atrapar el puntero {n} veces']],
    gatorato: ['El gato y el ratón', ['Abalanzarse sobre el puntero 1 vez', 'Abalanzarse sobre el puntero {n} veces']],
    reboque: ['Remolcadora', ['Arrastrar el puntero 1 vez', 'Arrastrar el puntero {n} veces']],
    esquiva: ['Escurridiza', ['Escaparse de ti 1 vez', 'Escaparse de ti {n} veces']],
    colo: ['En brazos', ['Ser agarrada con el mouse 1 vez', 'Ser agarrada con el mouse {n} veces']],
    companhia: ['Compañera', ['1 h de compañía', '{n} h de compañía']],
    fiel: ['Fiel', ['1 día de compañía', '{n} días de compañía']],
    rotina: ['Rutina', ['', '{n} días seguidos juntos']],
    maratona: ['Maratón', ['', '{n} h juntos en un solo día']],
    aniversario: ['Cumpleaños', ['', 'Cumplir {n} días de vida']],
    coruja: ['Búho', ['1 h juntos de madrugada (0–5 h)', '{n} h juntos de madrugada (0–5 h)']],
    madrugada: ['Madrugadora', ['1 h juntos al amanecer (5–8 h)', '{n} h juntos al amanecer (5–8 h)']],
    gigante: ['Gigante', ['', 'Llegar al nivel {n}']],
    mudas: ['Piel nueva', ['Mudar de piel 1 vez', 'Mudar de piel {n} veces']],
    tintas: ['Piel de colores', ['', 'Mudas teñidas por {n} insectos distintos']],
    visuais: ['Coleccionista', ['', 'Desbloquear {n} aspectos']],
    ferroada: ['¡Ay!', ['Recibir 1 picadura de abeja', 'Recibir {n} picaduras de abeja']],
    susto: ['Con el corazón en la boca', ['Asustarse con la pantalla 1 vez', 'Asustarse con la pantalla {n} veces']],
    fotos: ['Modelo', ['Salir en 1 foto', 'Salir en {n} fotos']],
  });

  // módulos extras: medalhas marcadas com "extra" não contam para a mestra principal; cada
  // mestra a mais (MESTRAS_EXTRA) diz quais medalhas pede. Ícones novos entram em ICONES.
  const MESTRAS_EXTRA = [];
  const ICONES = {};
  // traduções a mais: traduzir('es', { id: [nome, [singular, plural]] }) — vale também para medalhas registradas depois
  function aplicarTrad(c) {
    const t = TRAD[c.id]; if (!t) return;
    for (const [lang, [nome, desc]] of Object.entries(t)) { if (nome) c.nome[lang] = nome; if (desc) c.desc[lang] = desc; }
  }
  function traduzir(lang, mapa) {
    for (const [id, v] of Object.entries(mapa)) { (TRAD[id] = TRAD[id] || {})[lang] = v; const c = LISTA.find((x) => x.id === id); if (c) aplicarTrad(c); }
  }
  function registrar(c) { aplicarTrad(c); const i = LISTA.findIndex((x) => x.id === c.id); if (i >= 0) LISTA[i] = c; else LISTA.push(c); }
  const base = (c) => !c.extra;
  // total de medalhas que a mestra principal pede (sem a mestra)
  const totalDe = (filtro = base) => LISTA.filter(filtro).reduce((a, c) => a + c.niveis.length, 0);
  const MESTRA = {
    id: 'mestra', nome: { pt: 'Lenda da área de trabalho', en: 'Desktop legend', es: 'Leyenda del escritorio' },
    desc: { pt: 'Ganhar todas as outras {n} medalhas', en: 'Earn all the other {n} medals', es: 'Conseguir las otras {n} medallas' },
  };

  // texto da meta de um nível ("Comer 250 presas")
  // texto no idioma pedido, senão inglês, senão português
  const noIdioma = (o, lang) => (o[lang] != null ? o[lang] : o.en != null ? o.en : o.pt);
  function texto(c, i, lang) {
    const n = c.niveis[i], d = noIdioma(c.desc, lang);
    return (n === 1 && d[0] ? d[0] : d[1] || d[0]).replace('{n}', n);
  }
  const numero = (c, v) => (c.horas ? Math.floor(v * 10) / 10 : Math.floor(v));
  // situação: quantas medalhas já tem e quanto falta para a próxima
  function estado(c, pet) {
    const st = (pet && pet.stats) || {};
    const v = c.v(st, pet || {});
    const tem = c.niveis.filter((n) => v >= n).length;
    const prox = c.niveis[tem];
    return { valor: numero(c, v), tem, total: c.niveis.length, prox, frac: prox ? Math.min(1, v / prox) : 1 };
  }
  function contar(pet, filtro) { let n = 0; for (const c of LISTA) if (!filtro || filtro(c)) n += estado(c, pet).tem; return n; }
  // medalhas ganhas (id:nível), com a mestra quando tiver todas — para avisar só das novas
  function medalhas(pet) {
    const out = [];
    for (const c of LISTA) { const e = estado(c, pet); for (let i = 0; i < e.tem; i++) out.push(c.id + ':' + i); }
    if (temMestra(pet, 'mestra')) out.push('mestra:0');
    for (const M of MESTRAS_EXTRA) if (temMestra(pet, M.id)) out.push(M.id + ':0');
    return out;
  }
  // mestra: quem já ganhou continua com ela, mesmo quando chegam medalhas novas que ainda não tem
  function temMestra(pet, id) {
    const ja = pet && pet.stats && Array.isArray(pet.stats.medals) && pet.stats.medals.includes(id + ':0');
    if (ja) return true;
    if (id === 'mestra') return contar(pet, base) >= totalDe();
    const M = MESTRAS_EXTRA.find((x) => x.id === id);
    return !!M && contar(pet, M.conta) >= totalDe(M.conta);
  }
  const porId = (id) => (id === 'mestra' ? MESTRA : MESTRAS_EXTRA.find((M) => M.id === id) || LISTA.find((c) => c.id === id));

  // ---------- desenho ----------
  const TAU = Math.PI * 2;
  // metais: [brilho, meio, sombra, gravação]
  const METAIS = [
    ['#ffe1c2', '#c47d45', '#6b3a17', '#5a2f12'],
    ['#ffffff', '#c9ced5', '#6f7680', '#4f555d'],
    ['#fff7c7', '#e6b93f', '#8a630c', '#6e4e06'],
  ];
  const CINZA = ['#f3efe7', '#d6cfc2', '#a99f8f', '#b5ab9a'];
  const metalDe = (c, i) => METAIS[c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : i];
  // a aranha do visual, colorida, no centro da medalha
  function aranhaNoCentro(g, look, apagada) {
    if (!root.Spider) return;
    const sp = new Spider(0, 0, { palette: look, size: 'pequena', seed: 5 });
    sp.heading = -Math.PI / 2 + 0.35; sp.abdAngle = sp.heading; sp.snapFeet(1, 0);
    const m = g.getTransform();
    g.save(); g.scale(0.62, 0.62);
    if (apagada) g.globalAlpha = 0.28;
    sp.draw(g, Math.max(1, m.a * 0.62));
    g.restore();
  }

  function icone(g, nome, cor, t, fundo) {
    g.save();
    g.strokeStyle = cor; g.fillStyle = cor; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2.2;
    const furo = (fn) => { g.save(); g.globalCompositeOperation = 'destination-out'; fn(); g.restore(); };
    const inseto = (tipo, k, h, tt) => {
      if (!root.Insect) return;
      const ins = new Insect(tipo, 0, 0, 100, 100);
      ins.x = 0; ins.y = 0; ins.z = 0; ins.state = 'land'; ins.heading = h == null ? -Math.PI / 2 : h; ins.seed = 0;
      ins.t = tt != null ? tt : t || 0.4;
      g.save(); g.scale(k, k); ins.draw(g); g.restore();
    };
    const teia = () => {
      g.lineWidth = 1.3;
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); g.stroke(); }
      for (const r of [5, 9.5, 14]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * TAU / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    };
    if (ICONES[nome]) { ICONES[nome](g, { inseto, furo, cor, t, fundo, TAU }); g.restore(); return; }
    switch (nome) {
      case 'mosca': inseto('mosca', 3.2); break;
      case 'formiga': inseto('formiga', 3.2); break;
      case 'abelha': inseto('abelha', 3.0); break;
      case 'besouro': inseto('besouro', 2.6); break;
      case 'cigarra': inseto('cigarra', 2.2); break;
      case 'salto':
        g.setLineDash([2.5, 3.5]); g.beginPath(); g.moveTo(-14, 9); g.quadraticCurveTo(0, -18, 14, 9); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(14, 9); g.lineTo(9, 7); g.moveTo(14, 9); g.lineTo(13, 3.5); g.stroke();
        g.beginPath(); g.ellipse(-14, 10, 3.2, 2.4, 0, 0, TAU); g.fill();
        break;
      case 'prato':
        g.beginPath(); g.arc(0, 2, 13, 0, TAU); g.fill();
        furo(() => { g.lineWidth = 1.4; g.beginPath(); g.arc(0, 2, 9.5, 0, TAU); g.stroke(); });
        for (const [x, y] of [[-3.5, 0], [3, -1], [0, 5]]) furo(() => { g.beginPath(); g.ellipse(x, y, 2.2, 1.6, 0.4, 0, TAU); g.fill(); });
        break;
      case 'estrela':
        g.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.closePath(); g.fill();
        break;
      case 'talheres':
        g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(-6, -14); g.lineTo(-6, 14); g.stroke();
        for (const x of [-9, -6, -3]) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x, -6); g.stroke(); }
        g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-6, -2, -3, -6); g.stroke();
        g.beginPath(); g.moveTo(7, 14); g.lineTo(7, -14); g.quadraticCurveTo(13, -6, 7, 0); g.stroke();
        break;
      case 'teia': teia(); break;
      case 'armadilha': teia(); g.save(); g.translate(2, 1); inseto('mosca', 1.7, 0.6); g.restore(); break;
      case 'remendo':
        teia();
        furo(() => { g.lineWidth = 3; g.beginPath(); g.moveTo(3, -3); g.lineTo(14, 8); g.stroke(); });
        g.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) { const x = 4.5 + i * 2.8, y = -1.5 + i * 2.8; g.beginPath(); g.moveTo(x - 2, y + 2); g.lineTo(x + 2, y - 2); g.stroke(); }
        break;
      case 'cursor':
      case 'reboque':
        g.save(); if (nome === 'reboque') g.translate(4, -2);
        g.beginPath(); g.moveTo(-6, -12); g.lineTo(-6, 9); g.lineTo(-1, 4); g.lineTo(3, 12); g.lineTo(6, 10.5); g.lineTo(2, 3); g.lineTo(8.5, 3); g.closePath();
        g.fill(); g.restore();
        if (nome === 'reboque') {
          g.lineWidth = 1.2; g.setLineDash([2, 2.5]); g.beginPath(); g.moveTo(-2, -14); g.quadraticCurveTo(-14, -12, -13, 2); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.ellipse(-13, 5, 3, 2.4, 0, 0, TAU); g.fill();
        }
        break;
      case 'mira':
        g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke();
        g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke();
        for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2), s = Math.sin(a * Math.PI / 2); g.beginPath(); g.moveTo(c * 8, s * 8); g.lineTo(c * 15, s * 15); g.stroke(); }
        g.beginPath(); g.arc(0, 0, 1.8, 0, TAU); g.fill();
        break;
      case 'esquiva':
        g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(-13, 10); g.bezierCurveTo(-10, -14, 8, 14, 12, -9); g.stroke();
        g.beginPath(); g.moveTo(12, -9); g.lineTo(6, -7); g.moveTo(12, -9); g.lineTo(13, -2.5); g.stroke();
        break;
      case 'mao': {
        const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
        rr(-8, -1, 16, 13, 4);
        for (const [x, h] of [[-6, 9], [-2, 12], [2, 11], [6, 8]]) rr(x - 1.7, 1 - h, 3.4, h + 2, 1.7);
        g.save(); g.translate(-8, 6); g.rotate(-0.9); rr(-1.8, -9, 3.6, 10, 1.8); g.restore();
        break;
      }
      case 'coracao':
        g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(-17, 1, -11, -14, 0, -5); g.bezierCurveTo(11, -14, 17, 1, 0, 13); g.fill();
        break;
      case 'calendario':
      case 'checks':
        g.lineWidth = 2; g.strokeRect(-12, -9, 24, 21);
        g.fillRect(-12, -9, 24, 6);
        g.beginPath(); g.moveTo(-6, -13); g.lineTo(-6, -7); g.moveTo(6, -13); g.lineTo(6, -7); g.stroke();
        if (nome === 'checks') {
          g.lineWidth = 1.8;
          for (const [x, y] of [[-7, 2], [0, 2], [7, 2], [-7, 8]]) { g.beginPath(); g.moveTo(x - 2.2, y); g.lineTo(x - 0.6, y + 1.8); g.lineTo(x + 2.4, y - 2); g.stroke(); }
        } else for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.fillRect(-9 + c * 5, 0 + r * 4, 2.6, 2.4);
        break;
      case 'relogio':
        g.lineWidth = 2.2; g.beginPath(); g.arc(0, 1, 12, 0, TAU); g.stroke();
        g.beginPath(); g.moveTo(0, 1); g.lineTo(0, -6); g.moveTo(0, 1); g.lineTo(6, 4); g.stroke();
        g.fillRect(-3, -15, 6, 3);
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.arc(Math.cos(a) * 9.3, 1 + Math.sin(a) * 9.3, 0.8, 0, TAU); g.fill(); }
        break;
      case 'bolo':
        g.fillRect(-12, 1, 24, 11);
        g.fillRect(-9, -6, 18, 7);
        furo(() => { g.lineWidth = 1.2; g.beginPath(); g.moveTo(-12, 5); for (let x = -12; x <= 12; x += 4) g.quadraticCurveTo(x + 2, 8, x + 4, 5); g.stroke(); });
        g.lineWidth = 1.6;
        for (const x of [-4, 0, 4]) { g.beginPath(); g.moveTo(x, -6); g.lineTo(x, -11); g.stroke(); g.beginPath(); g.ellipse(x, -13, 1.2, 2, 0, 0, TAU); g.fill(); }
        break;
      case 'lua':
        g.beginPath(); g.arc(-1, 1, 12, 0, TAU); g.fill();
        furo(() => { g.beginPath(); g.arc(5, -4, 11, 0, TAU); g.fill(); });
        for (const [x, y] of [[9, 8], [12, -10], [3, -12]]) { g.beginPath(); g.arc(x, y, 1.3, 0, TAU); g.fill(); }
        break;
      case 'sol':
        g.beginPath(); g.arc(0, 6, 8, Math.PI, 0); g.fill();
        g.lineWidth = 2; g.beginPath(); g.moveTo(-15, 7); g.lineTo(15, 7); g.stroke();
        for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5; g.beginPath(); g.moveTo(Math.cos(a) * 11, 6 + Math.sin(a) * 11); g.lineTo(Math.cos(a) * 15, 6 + Math.sin(a) * 15); g.stroke(); }
        break;
      case 'nivel':
        g.lineWidth = 3;
        for (const y of [8, 1, -6]) { g.beginPath(); g.moveTo(-10, y + 6); g.lineTo(0, y - 3); g.lineTo(10, y + 6); g.stroke(); }
        break;
      case 'muda': {
        g.lineWidth = 1.7; g.setLineDash([2.2, 2]);
        const pernas = [[[2, -4], [8, -12], [7, -17]], [[3, -2], [11, -6], [14, -11]], [[3, 1], [12, 1], [15, 7]], [[2, 3], [8, 8], [9, 15]]];
        for (const s of [1, -1]) for (const [a, b, e] of pernas) { g.beginPath(); g.moveTo(a[0] * s, a[1]); g.lineTo(b[0] * s, b[1]); g.lineTo(e[0] * s, e[1]); g.stroke(); }
        g.beginPath(); g.ellipse(0, -4, 3.6, 3.4, 0, 0, TAU); g.stroke();
        g.beginPath(); g.ellipse(0, 4.5, 4.6, 6, 0, 0, TAU); g.stroke();
        g.setLineDash([]);
        break;
      }
      case 'gotas':
        for (const [x, y, k] of [[-6, 2, 1], [6, -2, 0.85], [1, 9, 0.7]]) {
          g.save(); g.translate(x, y); g.scale(k, k);
          g.beginPath(); g.moveTo(0, -11); g.bezierCurveTo(4, -5, 7, -1, 7, 3); g.arc(0, 3, 7, 0, Math.PI); g.bezierCurveTo(-7, -1, -4, -5, 0, -11); g.fill();
          g.restore();
        }
        break;
      case 'paleta':
        g.beginPath(); g.ellipse(0, 0, 14, 11, -0.2, 0, TAU); g.fill();
        for (const [x, y, r] of [[5, 5, 3], [-7, -3, 2.4], [-2, -7, 2.4], [5, -5, 2.4], [-8, 4, 2.4]]) furo(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
        break;
      case 'susto':
        g.lineWidth = 2;
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; g.beginPath(); g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); g.stroke(); }
        g.fillRect(-2, -8, 4, 10); g.beginPath(); g.arc(0, 6.5, 2.2, 0, TAU); g.fill();
        break;
      case 'camera':
        g.beginPath(); if (g.roundRect) g.roundRect(-14, -7, 28, 19, 3); else g.rect(-14, -7, 28, 19); g.fill();
        g.fillRect(-6, -11, 10, 5);
        furo(() => { g.lineWidth = 1.6; g.beginPath(); g.arc(0, 2.5, 6.5, 0, TAU); g.stroke(); });
        break;
      case 'segredo':
        g.font = 'bold 30px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('?', 0, 1.5);
        break;
      case 'oficial': {
        // o ícone oficial do Aracne (o mesmo da bandeja): pernas em ângulo, abdômen com losango vazado
        const PERNAS = [[[18, 11], [24, 4.5], [23, 0.8]], [[19, 13], [27, 9], [30, 4]], [[20, 17], [28, 16], [31, 22]], [[19, 20], [25, 24], [26, 31]]];
        g.save(); g.translate(-16, -16);
        g.lineWidth = 2.3; g.lineCap = 'round'; g.lineJoin = 'round';
        for (const s of [1, -1]) for (const [p, q, r] of PERNAS) {
          const X = (v) => 16 + (v - 16) * s;
          g.beginPath(); g.moveTo(X(p[0]), p[1]); g.lineTo(X(q[0]), q[1]); g.lineTo(X(r[0]), r[1]); g.stroke();
        }
        g.beginPath(); g.arc(16, 10.2, 3.3, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(16, 19, 7, 7.6, 0, 0, TAU); g.fill();
        const losango = () => { g.beginPath(); g.moveTo(16, 16.2); g.lineTo(17.6, 18.8); g.lineTo(16, 21.4); g.lineTo(14.4, 18.8); g.closePath(); g.fill(); };
        if (fundo) { g.fillStyle = fundo; losango(); } else furo(losango);
        g.restore();
        break;
      }
      case 'aranha': {
        g.lineWidth = 1.8;
        const pernas = [[[2, -4], [8, -12], [7, -17]], [[3, -2], [11, -6], [14, -11]], [[3, 1], [12, 1], [15, 7]], [[2, 3], [8, 8], [9, 15]]];
        for (const s of [1, -1]) for (const [a, b, e] of pernas) { g.beginPath(); g.moveTo(a[0] * s, a[1]); g.lineTo(b[0] * s, b[1]); g.lineTo(e[0] * s, e[1]); g.stroke(); }
        g.beginPath(); g.ellipse(0, -4, 3.8, 3.6, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(0, 4.5, 4.8, 6.2, 0, 0, TAU); g.fill();
        break;
      }
    }
    g.restore();
  }

  // ícone "gravado" no metal: silhueta escura com um filete de luz embaixo
  function gravar(g, nome, x, y, esc, cores) {
    if (typeof document === 'undefined') return;
    const cv = g.canvas, W = cv.width, H = cv.height;
    const m = g.getTransform();
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const o = off.getContext('2d');
    o.setTransform(m); o.translate(x, y); o.scale(esc, esc);
    icone(o, nome, '#000', 0.4);
    const tinta = (cor) => {
      const t = document.createElement('canvas'); t.width = W; t.height = H;
      const tg = t.getContext('2d'); tg.drawImage(off, 0, 0);
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = cor; tg.fillRect(0, 0, W, H);
      return t;
    };
    const px = Math.max(1, m.a * 0.55);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = cores.alfa == null ? 1 : cores.alfa;
    g.drawImage(tinta(cores.luz), px, px);
    g.drawImage(tinta(cores.sombra), 0, 0);
    g.restore();
  }

  function fita(g, cores, ganha) {
    // duas tiras que descem do alto até o passador, listradas
    for (const s of [-1, 1]) {
      g.save();
      g.beginPath(); g.moveTo(s * 2, -32); g.lineTo(s * 15, -32); g.lineTo(s * 9, -13); g.lineTo(s * 0.5, -13); g.closePath();
      g.clip();
      const listras = ganha ? cores : ['#ddd6c9'];
      const w = 13 / listras.length;
      for (let i = 0; i < listras.length; i++) { g.fillStyle = listras[i]; g.fillRect(s > 0 ? 2 + i * w : -15 + i * w, -32, w + 0.3, 20); }
      if (ganha && listras.length === 1) {
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(s > 0 ? 6.5 : -8.5, -32, 2, 20);
      }
      const sh = g.createLinearGradient(0, -32, 0, -13);
      sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(0.3, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)');
      g.fillStyle = sh; g.fillRect(-16, -32, 32, 20);
      g.restore();
    }
  }
  function passador(g, m) {
    const gr = g.createLinearGradient(0, -15.5, 0, -11);
    gr.addColorStop(0, m[0]); gr.addColorStop(0.5, m[1]); gr.addColorStop(1, m[2]);
    g.fillStyle = gr;
    g.beginPath(); if (g.roundRect) g.roundRect(-9.5, -15.5, 19, 4.5, 2); else g.rect(-9.5, -15.5, 19, 4.5); g.fill();
  }
  function disco(g, m, r) {
    // aro com volume (luz em cima à esquerda) e campo interno rebaixado
    const aro = g.createLinearGradient(-r, -r, r, r);
    aro.addColorStop(0, m[0]); aro.addColorStop(0.45, m[1]); aro.addColorStop(1, m[2]);
    g.fillStyle = aro; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    const ri = r * 0.8;
    const campo = g.createLinearGradient(-ri, -ri, ri, ri);
    campo.addColorStop(0, m[2]); campo.addColorStop(0.25, m[1]); campo.addColorStop(1, m[0]);
    g.fillStyle = campo; g.beginPath(); g.arc(0, 0, ri, 0, TAU); g.fill();
    const fundo = g.createRadialGradient(-ri * 0.3, -ri * 0.35, 1, 0, 0, ri);
    fundo.addColorStop(0, m[0]); fundo.addColorStop(0.7, m[1]); fundo.addColorStop(1, m[1]);
    g.globalAlpha = 0.75; g.fillStyle = fundo; g.beginPath(); g.arc(0, 0, ri - 1.2, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.6; g.beginPath(); g.arc(0, 0, r - 0.3, 0, TAU); g.stroke();
  }
  function brilho(g, r) {
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    const b = g.createLinearGradient(-r, -r, r * 0.2, r * 0.2);
    b.addColorStop(0, 'rgba(255,255,255,0.55)'); b.addColorStop(0.45, 'rgba(255,255,255,0.08)'); b.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.fillStyle = b; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
  function louros(g, r, cor) {
    g.fillStyle = cor;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI / 2 + s * (0.35 + i * 0.27);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        g.save(); g.translate(x, y); g.rotate(a + s * 1.25);
        g.beginPath(); g.ellipse(0, 0, 3.6, 1.5, 0, 0, TAU); g.fill();
        g.restore();
      }
    }
  }
  function perolas(g, r, cor) {
    g.fillStyle = cor;
    for (let i = 0; i < 28; i++) { const a = i * TAU / 28; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.75, 0, TAU); g.fill(); }
  }
  function estrela(g, x, y, r, cor) {
    g.fillStyle = cor; g.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }

  // pele de muda no material da coleção (o mesmo desenho das medalhas da aba Mudas)
  function peleColorida(g, mat) {
    g.save(); g.beginPath(); g.arc(0, 0, 15.5, 0, TAU); g.clip();
    const gr = g.createRadialGradient(-4, -5, 1.5, 0, 0, 16);
    gr.addColorStop(0, mat[0]); gr.addColorStop(0.6, mat[1]); gr.addColorStop(1, mat[2]);
    g.fillStyle = gr; g.fillRect(-16, -16, 32, 32);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill();
    g.scale(0.72, 0.72); g.translate(0, 1);
    g.strokeStyle = mat[2]; g.fillStyle = mat[2]; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 1.7;
    const pernas = [[[2, -4], [8, -12], [7, -17]], [[3, -2], [11, -6], [14, -11]], [[3, 1], [12, 1], [15, 7]], [[2, 3], [8, 8], [9, 15]]];
    for (const s of [1, -1]) for (const [a, b, e] of pernas) { g.beginPath(); g.moveTo(a[0] * s, a[1]); g.lineTo(b[0] * s, b[1]); g.lineTo(e[0] * s, e[1]); g.stroke(); }
    g.beginPath(); g.ellipse(0, -4, 3.6, 3.4, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0, 4.5, 4.6, 6, 0, 0, TAU); g.fill();
    g.restore();
  }

  // medalha comum. nivel: 0 bronze, 1 prata, 2 ouro. Bloqueada: cinza com anel de progresso.
  function desenhar(cv, c, nivel, ganha, frac) {
    const g = cv.getContext('2d'), S = cv.width, k = S / 64;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
    g.scale(k, k); g.translate(32, 35);
    const cor = GRUPOS[c.g].cor;
    const m = ganha ? metalDe(c, nivel) : CINZA;
    const tier = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : nivel;
    fita(g, [cor], ganha);
    // sombra no "papel"
    g.fillStyle = 'rgba(60,40,20,0.12)'; g.beginPath(); g.ellipse(1, 2.5, 21, 21, 0, 0, TAU); g.fill();
    if (ganha && tier === 2) louros(g, 21.5, METAIS[2][2]);
    disco(g, m, 20);
    if (ganha && tier === 1) perolas(g, 18.2, 'rgba(255,255,255,0.85)');
    // visual ainda não ganho: emblema genérico (o visual é segredo até ganhar)
    if (c.icone === 'visual' && ganha) {
      g.save(); g.beginPath(); g.arc(0, 0, 15.5, 0, TAU); g.clip();
      g.fillStyle = ganha ? 'rgba(255,252,240,0.55)' : 'rgba(255,255,255,0.25)'; g.fillRect(-16, -16, 32, 32);
      aranhaNoCentro(g, c.look, !ganha);
      g.restore();
    } else if (c.material && ganha) {
      peleColorida(g, c.material);
    } else gravar(g, c.icone === 'visual' ? 'oficial' : c.icone, 0, 0, 0.66, ganha ? { sombra: m[3], luz: 'rgba(255,255,255,0.7)' } : { sombra: '#a59b8a', luz: 'rgba(255,255,255,0.6)', alfa: 0.75 });
    if (ganha) brilho(g, 20);
    passador(g, m);
    if (!ganha && frac > 0) {
      g.strokeStyle = cor; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.arc(0, 0, 22.4, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke();
    }
    if (c.niveis.length > 1) for (let i = 0; i <= nivel; i++) estrela(g, (i - nivel / 2) * 5.6, 25.5, 2.2, ganha ? m[2] : '#c4bbab');
  }

  // medalha-mistério (mestra que ainda não pode ser mostrada): disco prateado com "?", sem o desenho
  // de verdade. 'cor' tinge a fita e o brilho em volta.
  function desenharSegredo(cv, cor = '#c9a24a', frac = 0) {
    const g = cv.getContext('2d'), S = cv.width, k = S / 64;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
    g.scale(k, k); g.translate(32, 35);
    const prata = METAIS[1];
    const h = g.createRadialGradient(0, 0, 8, 0, 0, 31);
    h.addColorStop(0, 'rgba(255,255,255,0.5)'); h.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = h; g.beginPath(); g.arc(0, 0, 31, 0, TAU); g.fill();
    fita(g, [cor], true);
    g.fillStyle = 'rgba(60,40,20,0.14)'; g.beginPath(); g.ellipse(1, 2.5, 21, 21, 0, 0, TAU); g.fill();
    disco(g, prata, 20);
    g.font = '800 22px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText('?', 0.6, 1.9);
    g.fillStyle = prata[2]; g.fillText('?', 0, 1.2);
    brilho(g, 20);
    passador(g, prata);
    if (frac > 0) {
      g.strokeStyle = cor; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.arc(0, 0, 22.4, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke();
    }
  }

  // a medalha mestra: raios dourados, fita com as cores de todos os grupos,
  // estrela de oito pontas e a aranha esmaltada no centro
  function desenharMestra(cv, ganha, frac, t = 0) {
    const g = cv.getContext('2d'), S = cv.width, k = S / 64;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
    g.scale(k, k); g.translate(32, 35);
    const ouro = ganha ? METAIS[2] : CINZA;
    if (ganha) {
      g.save(); g.rotate(t * 0.15);
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24;
        g.fillStyle = i % 2 ? 'rgba(230,185,63,0.35)' : 'rgba(255,240,180,0.5)';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.07) * 31, Math.sin(a - 0.07) * 31); g.lineTo(Math.cos(a + 0.07) * 31, Math.sin(a + 0.07) * 31); g.closePath(); g.fill();
      }
      g.restore();
    }
    fita(g, Object.values(GRUPOS).map((G) => G.cor), ganha);
    g.fillStyle = 'rgba(60,40,20,0.15)'; g.beginPath(); g.arc(1, 2.5, 23, 0, TAU); g.fill();
    // estrela de oito pontas
    const pts = (r1, r2) => { g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
    const gs = g.createLinearGradient(-24, -24, 24, 24);
    gs.addColorStop(0, ouro[0]); gs.addColorStop(0.5, ouro[1]); gs.addColorStop(1, ouro[2]);
    g.fillStyle = gs; pts(24, 17); g.fill();
    g.strokeStyle = ganha ? 'rgba(110,78,6,0.6)' : 'rgba(0,0,0,0.15)'; g.lineWidth = 0.7; g.stroke();
    if (ganha) louros(g, 17.5, METAIS[2][2]);
    disco(g, ouro, 14.5);
    // esmalte azul-noite com a aranha dourada
    const esm = g.createRadialGradient(-3, -4, 1, 0, 0, 11);
    if (ganha) { esm.addColorStop(0, '#3f5fae'); esm.addColorStop(1, '#141f4a'); } else { esm.addColorStop(0, '#e9e3d8'); esm.addColorStop(1, '#c9c0b0'); }
    g.fillStyle = esm; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
    g.save(); g.scale(0.6, 0.6); g.translate(0, -0.5);
    icone(g, 'oficial', ganha ? '#f3cf5e' : '#b3a998', 0, ganha ? '#22336e' : '#d9d1c3');
    g.restore();
    if (ganha) {
      for (const [x, y] of [[-6, -6], [6, 5]]) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x, y, 0.7, 0, TAU); g.fill(); }
      brilho(g, 24);
      // faíscas
      for (const [x, y, r, f] of [[-22, -20, 2.6, 0], [23, -12, 2, 1.7], [19, 21, 2.3, 3.1]]) {
        const a = 0.55 + 0.45 * Math.sin(t * 2.4 + f);
        g.globalAlpha = a; estrela(g, x, y, r, '#fff8d6'); g.globalAlpha = 1;
      }
    }
    passador(g, ouro);
    if (!ganha && frac > 0) {
      g.strokeStyle = '#e2b53e'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke();
    }
  }

  const api = {
    LISTA, GRUPOS, MESTRA, MESTRAS_EXTRA, ICONES, estado, contar, medalhas, porId, texto, desenhar, desenharMestra, desenharSegredo, icone,
    registrar, traduzir, medalhaVisual, base, totalDe, temMestra,
    get TOTAL() { return totalDe(); },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conquistas = api;
})(typeof window !== 'undefined' ? window : this);
