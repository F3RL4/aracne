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
  // uma medalha para cada coleção de mudas completa (7 mudas cada), no mesmo desenho da coleção na aba Mudas do Ninho
  const COLECOES = [
    ['seda', 'Fio de seda', 'Silk thread', 'Hilo de seda', 'Seda', 'Silk', 'Seda'],
    ['ambar', 'Gota de âmbar', 'Amber drop', 'Gota de ámbar', 'Âmbar', 'Amber', 'Ámbar'],
    ['prata', 'Teia de prata', 'Silver web', 'Telaraña de plata', 'Prata', 'Silver', 'Plata'],
    ['ouro', 'Pele de ouro', 'Golden skin', 'Piel de oro', 'Ouro', 'Gold', 'Oro'],
    ['estelar', 'Poeira de estrelas', 'Stardust', 'Polvo de estrellas', 'Estelar', 'Starlight', 'Estelar'],
  ];
  COLECOES.forEach(([k, pt, en, es, mpt, men, mes], i) => {
    const n = (i + 1) * 7, de = i * 7 + 1;
    LISTA.push({
      id: 'colecao_' + k, g: 'cresce', icone: 'muda', colecao: i, niveis: [n], v: (st) => (st.molts || []).length,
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

  // Medalhas com cara de metal: aro com reflexo que dá a volta, borda serrilhada, campo escovado,
  // ícone gravado fundo, fita de tecido e passador. Tudo em unidades de 64 (a medalha cabe num quadrado de 64).
  // hi: reflexo, lu: luz, me: meio, es: sombra, fu: fundo da gravação
  const METAL = [
    { hi: '#fff0df', lu: '#f0ae78', me: '#bd733c', es: '#7a431b', fu: '#43210b' },
    { hi: '#ffffff', lu: '#e6ebf1', me: '#aeb6c1', es: '#6b7480', fu: '#39404a' },
    { hi: '#fffbdc', lu: '#ffdc5e', me: '#dfa71f', es: '#966809', fu: '#553902' },
  ];
  const CINZA = { hi: '#f5f1e9', lu: '#e4ddd1', me: '#cfc7b9', es: '#aaa090', fu: '#8f8676' };
  const PLATINA = { hi: '#ffffff', lu: '#eef2fb', me: '#bcc5d8', es: '#7d879e', fu: '#434b60' };

  function abrir(cv) {
    const g = cv.getContext('2d'), S = cv.width, k = S / 64;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
    g.scale(k, k); g.translate(32, 35);
    return g;
  }
  const circ = (g, r, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

  // aro de metal: gradiente cônico, com o reflexo em cima à esquerda e outro, menor, embaixo à direita
  function conico(g, m, giro = 0) {
    const c = g.createConicGradient(-Math.PI * 0.75 + giro, 0, 0);
    c.addColorStop(0, m.hi); c.addColorStop(0.07, m.lu); c.addColorStop(0.19, m.me); c.addColorStop(0.31, m.es);
    c.addColorStop(0.42, m.me); c.addColorStop(0.5, m.lu); c.addColorStop(0.54, m.hi); c.addColorStop(0.6, m.me);
    c.addColorStop(0.75, m.es); c.addColorStop(0.9, m.me); c.addColorStop(1, m.hi);
    return c;
  }
  function sombraNoPapel(g, r) {
    const s = g.createRadialGradient(1.2, 3, r * 0.7, 1.2, 3, r + 3.2);
    s.addColorStop(0, 'rgba(40,24,8,0.34)'); s.addColorStop(1, 'rgba(40,24,8,0)');
    g.fillStyle = s; circ(g, r + 3.2, 1.2, 3); g.fill();
  }

  // fita de tecido: listras acompanham a queda, trama, brilho de cetim, dobra e costura
  function fita(g, cores, ganha, o = {}) {
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1);
      const tira = (a, b, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(2 + 13 * a, -32); g.lineTo(2 + 13 * b, -32); g.lineTo(0.5 + 8.5 * b, -13); g.lineTo(0.5 + 8.5 * a, -13); g.closePath(); g.fill(); };
      g.save();
      g.beginPath(); g.moveTo(2, -32); g.lineTo(15, -32); g.lineTo(9, -13); g.lineTo(0.5, -13); g.closePath(); g.clip();
      const L = ganha ? cores : ['#d8d1c4'];
      // as cores seguem de fora para dentro nos dois lados: a fita é uma só, dobrada
      L.forEach((c, i) => tira(i / L.length - 0.01, (i + 1) / L.length + 0.01, c));
      if (L.length === 1) {
        tira(0, 0.13, 'rgba(0,0,0,0.26)'); tira(0.87, 1, 'rgba(0,0,0,0.26)');
        tira(0.17, 0.225, ganha ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.4)'); tira(0.775, 0.83, ganha ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.4)');
        tira(0.4, 0.6, 'rgba(255,255,255,0.2)');
      }
      if (ganha && o.fios) for (const a of [0.3, 0.7]) tira(a - 0.035, a + 0.035, o.fios);
      // trama
      g.strokeStyle = 'rgba(0,0,0,0.09)'; g.lineWidth = 0.22;
      for (let y = -31.5; y < -13; y += 0.9) { g.beginPath(); g.moveTo(-1, y); g.lineTo(16, y); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      for (let x = -18; x < 18; x += 1.1) { g.beginPath(); g.moveTo(x, -32); g.lineTo(x + 6, -13); g.stroke(); }
      // cetim: brilho ao longo, sombra nas bordas
      const ce = g.createLinearGradient(1, 0, 13, 0);
      ce.addColorStop(0, 'rgba(0,0,0,0.22)'); ce.addColorStop(0.3, 'rgba(255,255,255,0.2)'); ce.addColorStop(0.55, 'rgba(255,255,255,0)'); ce.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = ce; g.fillRect(-1, -32, 18, 20);
      // dobra em cima e sombra do passador embaixo
      const sh = g.createLinearGradient(0, -32, 0, -13);
      sh.addColorStop(0, 'rgba(0,0,0,0.38)'); sh.addColorStop(0.22, 'rgba(0,0,0,0)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.34)');
      g.fillStyle = sh; g.fillRect(-1, -32, 18, 20);
      g.restore();
      // costura nas bordas
      g.strokeStyle = ganha ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)'; g.lineWidth = 0.3; g.setLineDash([0.8, 0.8]);
      g.beginPath(); g.moveTo(2.9, -32); g.lineTo(1.3, -13); g.moveTo(14.1, -32); g.lineTo(8.3, -13); g.stroke(); g.setLineDash([]);
      g.restore();
    }
  }
  // passador: barrinha roliça de metal, com filete de luz e dois rebites
  function passador(g, m) {
    const gr = g.createLinearGradient(0, -15.8, 0, -11);
    gr.addColorStop(0, m.es); gr.addColorStop(0.22, m.hi); gr.addColorStop(0.45, m.lu); gr.addColorStop(0.75, m.me); gr.addColorStop(1, m.fu);
    g.fillStyle = gr; g.beginPath(); g.roundRect(-10, -15.8, 20, 4.8, 2.2); g.fill();
    g.strokeStyle = m.fu; g.globalAlpha = 0.55; g.lineWidth = 0.35; g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-7.6, -14.6); g.lineTo(7.6, -14.6); g.stroke();
    for (const x of [-7.9, 7.9]) { g.fillStyle = m.es; circ(g, 0.75, x, -12.9); g.fill(); g.fillStyle = m.hi; circ(g, 0.32, x - 0.2, -13.1); g.fill(); }
  }
  // disco: aro serrilhado, degrau e campo escovado
  function disco(g, m, r, fosco) {
    g.fillStyle = conico(g, m); circ(g, r); g.fill();
    // serrilha na borda
    g.strokeStyle = m.fu; g.globalAlpha = fosco ? 0.12 : 0.3; g.lineWidth = 0.28;
    const n = Math.round(r * 4.6);
    g.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n; g.moveTo(Math.cos(a) * (r - 1.15), Math.sin(a) * (r - 1.15)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
    g.globalAlpha = 1;
    g.strokeStyle = m.fu; g.globalAlpha = 0.5; g.lineWidth = 0.45; circ(g, r - 0.22); g.stroke(); g.globalAlpha = 1;
    // filete de luz e degrau para dentro (a luz inverte: parece rebaixado)
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.3; circ(g, r - 1.35); g.stroke();
    g.fillStyle = conico(g, m, Math.PI); circ(g, r * 0.865); g.fill();
    const ri = r * 0.815;
    const campo = g.createRadialGradient(-ri * 0.35, -ri * 0.4, ri * 0.1, 0, 0, ri);
    campo.addColorStop(0, m.lu); campo.addColorStop(0.65, m.me); campo.addColorStop(1, m.es);
    g.fillStyle = campo; circ(g, ri); g.fill();
    g.save(); circ(g, ri); g.clip();
    // escovado em círculos
    g.lineWidth = 0.16;
    for (let x = 1.2, i = 0; x < ri; x += 0.62, i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.07)'; circ(g, x); g.stroke(); }
    // reflexo em leque, como metal torneado
    if (!fosco) {
      const lq = g.createConicGradient(-Math.PI * 0.75, 0, 0);
      lq.addColorStop(0, 'rgba(255,255,255,0.62)'); lq.addColorStop(0.085, 'rgba(255,255,255,0)'); lq.addColorStop(0.25, 'rgba(0,0,0,0.16)');
      lq.addColorStop(0.42, 'rgba(255,255,255,0)'); lq.addColorStop(0.5, 'rgba(255,255,255,0.42)'); lq.addColorStop(0.58, 'rgba(255,255,255,0)');
      lq.addColorStop(0.75, 'rgba(0,0,0,0.16)'); lq.addColorStop(0.915, 'rgba(255,255,255,0)'); lq.addColorStop(1, 'rgba(255,255,255,0.62)');
      g.fillStyle = lq; g.fillRect(-ri, -ri, 2 * ri, 2 * ri);
    }
    // sombra interna do degrau
    const si = g.createRadialGradient(0.7, 0.9, ri * 0.8, 0, 0, ri);
    si.addColorStop(0, 'rgba(0,0,0,0)'); si.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = si; g.fillRect(-ri, -ri, 2 * ri, 2 * ri);
    g.restore();
  }
  // contas em volta (prata): cada uma com sombra e ponto de luz
  function contas(g, r, n, raio, m) {
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, x = Math.cos(a) * r, y = Math.sin(a) * r;
      g.fillStyle = m.es; circ(g, raio, x + raio * 0.2, y + raio * 0.25); g.fill();
      g.fillStyle = m.lu; circ(g, raio * 0.86, x, y); g.fill();
      g.fillStyle = '#ffffff'; circ(g, raio * 0.36, x - raio * 0.3, y - raio * 0.32); g.fill();
    }
  }
  // louros de metal (ouro): folha com volume e nervura
  function louros(g, r, m, n = 7, tam = 1) {
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + s * (0.33 + i * (1.9 / n));
      g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a + s * 1.25); g.scale(tam, tam);
      const f = g.createLinearGradient(0, -1.6, 0, 1.6);
      f.addColorStop(0, s > 0 ? m.es : m.hi); f.addColorStop(0.5, m.me); f.addColorStop(1, s > 0 ? m.hi : m.es);
      g.fillStyle = f; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(0, -2.5, 4.2, 0); g.quadraticCurveTo(0, 2.5, -4, 0); g.fill();
      g.strokeStyle = m.fu; g.globalAlpha = 0.6; g.lineWidth = 0.3; g.stroke();
      g.globalAlpha = 0.7; g.strokeStyle = m.hi; g.lineWidth = 0.25; g.beginPath(); g.moveTo(-3, 0); g.lineTo(3.4, 0); g.stroke();
      g.restore();
    }
  }
  function estrela(g, x, y, r, m) {
    const p = () => { g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
    const f = g.createLinearGradient(x - r, y - r, x + r, y + r);
    f.addColorStop(0, m.hi); f.addColorStop(0.5, m.me); f.addColorStop(1, m.es);
    g.fillStyle = f; p(); g.fill(); g.strokeStyle = m.fu; g.globalAlpha = 0.7; g.lineWidth = 0.3; g.stroke(); g.globalAlpha = 1;
  }
  // faísca de quatro pontas
  function faisca(g, x, y, r, alfa = 1, cor = '#ffffff') {
    g.save(); g.globalAlpha = alfa; g.fillStyle = cor; g.beginPath();
    g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r);
    g.fill(); g.restore();
  }
  // reflexo por cima de tudo: faixa larga, risco fino e luz de contorno embaixo
  function reflexo(g, r, forca = 1) {
    g.save(); circ(g, r); g.clip();
    const b = g.createLinearGradient(-r, -r, r * 0.25, r * 0.25);
    b.addColorStop(0, `rgba(255,255,255,${0.6 * forca})`); b.addColorStop(0.42, `rgba(255,255,255,${0.1 * forca})`); b.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.fillStyle = b; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.rotate(-Math.PI / 4);
    const f = g.createLinearGradient(0, r * 0.08, 0, r * 0.4);
    f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.45, `rgba(255,255,255,${0.3 * forca})`); f.addColorStop(0.55, `rgba(255,255,255,${0.3 * forca})`); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f; g.fillRect(-r, r * 0.08, 2 * r, r * 0.32);
    g.restore();
    g.strokeStyle = `rgba(255,255,255,${0.5 * forca})`; g.lineWidth = 0.5; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, r - 0.75, 0.2, 1.25); g.stroke();
  }
  // ícone gravado fundo no metal: pátina escura com degradê, luz na borda de baixo e sombra na de cima
  function gravar(g, nome, esc, m, apagado) {
    const cv = g.canvas, W = cv.width, H = cv.height, T = g.getTransform();
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    const o = off.getContext('2d'); o.setTransform(T); o.scale(esc, esc);
    icone(o, nome, '#000', 0.4);
    const tinta = (fill) => {
      const t = document.createElement('canvas'); t.width = W; t.height = H;
      const tg = t.getContext('2d'); tg.drawImage(off, 0, 0); tg.drawImage(off, 0, 0);
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = typeof fill === 'function' ? fill(tg) : fill; tg.fillRect(0, 0, W, H);
      return t;
    };
    const px = Math.max(1, T.a * 0.5);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = apagado ? 0.7 : 0.9; g.drawImage(tinta('#ffffff'), px, px);
    if (!apagado) { g.globalAlpha = 0.3; g.drawImage(tinta(m.fu), -px * 0.6, -px * 0.6); }
    g.globalAlpha = apagado ? 0.8 : 1;
    g.drawImage(tinta((tg) => { const d = 15 * T.a, gr = tg.createLinearGradient(T.e - d, T.f - d, T.e + d, T.f + d); gr.addColorStop(0, '#120a04'); gr.addColorStop(0.45, m.fu); gr.addColorStop(1, m.es); return gr; }), 0, 0);
    g.restore();
  }
  // esmalte: vidro colorido com brilho em cima
  function brilhoDeVidro(g, r) {
    g.save(); circ(g, r); g.clip();
    const v = g.createLinearGradient(0, -r, 0, r * 0.2);
    v.addColorStop(0, 'rgba(255,255,255,0.6)'); v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v; g.beginPath(); g.ellipse(0, -r * 0.62, r * 0.82, r * 0.5, 0, 0, TAU); g.fill();
    const b = g.createRadialGradient(0, 0, r * 0.75, 0, 0, r);
    b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = b; g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
  function anelDeProgresso(g, r, frac, cor) {
    g.lineWidth = 2.2; g.lineCap = 'round';
    g.strokeStyle = 'rgba(120,105,85,0.16)'; circ(g, r); g.stroke();
    if (frac > 0) { g.strokeStyle = cor; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke(); }
  }
  function aranhaNoCentro(g, look) {
    if (!root.Spider) return;
    const sp = new Spider(0, 0, { palette: look, size: 'pequena', seed: 5 });
    sp.heading = -Math.PI / 2 + 0.35; sp.abdAngle = sp.heading; sp.snapFeet(1, 0);
    const m = g.getTransform();
    g.save(); g.scale(0.62, 0.62); sp.draw(g, Math.max(1, m.a * 0.62)); g.restore();
  }

  // ---------- medalha comum ----------
  function desenhar(cv, c, nivel, ganha, frac) {
    const g = abrir(cv);
    const cor = GRUPOS[c.g].cor;
    const tier = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : nivel;
    const m = ganha ? METAL[tier] : CINZA;
    if (c.colecao != null && ganha) { desenharColecao(g, c, cor); return; }
    fita(g, [cor], ganha);
    sombraNoPapel(g, 20);
    if (ganha && tier === 2) louros(g, 21.3, m);
    disco(g, m, 20, !ganha);
    if (ganha && tier === 1) contas(g, 18.25, 30, 0.72, m);
    if (ganha && tier === 2) { g.strokeStyle = m.fu; g.globalAlpha = 0.45; g.lineWidth = 0.3; g.setLineDash([0.7, 0.55]); circ(g, 18.2); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    if (ganha && tier === 0) { g.strokeStyle = m.fu; g.globalAlpha = 0.4; g.lineWidth = 0.3; circ(g, 18.5); g.stroke(); g.globalAlpha = 1; }
    if (c.icone === 'visual' && ganha) {
      // retrato dela em esmalte claro, engastado no metal
      const e = g.createRadialGradient(-4, -5, 1, 0, 0, 15.5);
      e.addColorStop(0, '#fffef8'); e.addColorStop(1, '#eadfc6');
      g.fillStyle = e; circ(g, 15.3); g.fill();
      g.save(); circ(g, 15.3); g.clip(); aranhaNoCentro(g, c.look); g.restore();
      brilhoDeVidro(g, 15.3);
      g.strokeStyle = m.fu; g.globalAlpha = 0.55; g.lineWidth = 0.45; circ(g, 15.3); g.stroke(); g.globalAlpha = 1;
    } else gravar(g, c.icone === 'visual' ? 'oficial' : c.icone, 0.64, m, !ganha);
    if (ganha) {
      reflexo(g, 20, tier === 0 ? 0.8 : 1);
      if (tier > 0) faisca(g, -12.6, -13.8, tier === 2 ? 3.4 : 2.6, 0.95);
      if (tier === 2) faisca(g, 14.6, 10.5, 1.7, 0.8);
    }
    passador(g, m);
    if (!ganha) anelDeProgresso(g, 22.6, frac, cor);
    if (c.niveis.length > 1) for (let i = 0; i <= nivel; i++) estrela(g, (i - nivel / 2) * 5.8, 25.6, 2.3, m);
  }

  // ---------- medalha-mistério ----------
  function desenharSegredo(cv, cor = '#c9a24a', frac = 0) {
    const g = abrir(cv), m = METAL[1];
    const h = g.createRadialGradient(0, 0, 8, 0, 0, 31);
    h.addColorStop(0, 'rgba(255,255,255,0.55)'); h.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = h; circ(g, 31); g.fill();
    fita(g, [cor], true);
    sombraNoPapel(g, 20);
    disco(g, m, 20);
    contas(g, 18.25, 30, 0.72, m);
    g.font = '800 23px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillText('?', 0.6, 2);
    const q = g.createLinearGradient(-8, -10, 8, 10); q.addColorStop(0, m.fu); q.addColorStop(1, m.es);
    g.fillStyle = q; g.fillText('?', 0, 1.3);
    reflexo(g, 20); faisca(g, -12.6, -13.8, 2.6, 0.95);
    passador(g, m);
    if (frac > 0) anelDeProgresso(g, 22.6, frac, cor);
  }

  // estrela lapidada: cada face com a sua luz
  function lapidada(g, N, R1, R2, corDaFace) {
    const p = (i) => { const r = i % 2 ? R2 : R1, a = -Math.PI / 2 + i * Math.PI / N; return [Math.cos(a) * r, Math.sin(a) * r]; };
    for (let i = 0; i < 2 * N; i++) {
      const [x1, y1] = p(i), [x2, y2] = p(i + 1);
      // a normal da face em relação à luz, que vem de cima à esquerda
      const nx = (y2 - y1), ny = -(x2 - x1), d = Math.hypot(nx, ny) || 1;
      const luz = ((nx / d) * -0.707 + (ny / d) * -0.707 + 1) / 2;
      g.fillStyle = corDaFace(i, luz); g.beginPath(); g.moveTo(0, 0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.15; g.stroke();
    }
    return () => { g.beginPath(); for (let i = 0; i < 2 * N; i++) { const [x, y] = p(i); g.lineTo(x, y); } g.closePath(); };
  }

  // ---------- mestra: Lenda da área de trabalho ----------
  function desenharMestra(cv, ganha, frac, t = 0) {
    const g = abrir(cv), m = ganha ? METAL[2] : CINZA;
    if (ganha) {
      const h = g.createRadialGradient(0, 0, 10, 0, 0, 32);
      h.addColorStop(0, 'rgba(255,226,120,0.6)'); h.addColorStop(1, 'rgba(255,226,120,0)');
      g.fillStyle = h; circ(g, 32); g.fill();
      g.save(); g.rotate(t * 0.15);
      for (let i = 0; i < 32; i++) {
        const a = i * TAU / 32, L = i % 2 ? 27.5 : 31.5, w = i % 2 ? 0.035 : 0.055;
        g.fillStyle = i % 2 ? 'rgba(230,180,50,0.4)' : 'rgba(255,238,170,0.6)';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill();
      }
      g.restore();
    }
    fita(g, Object.values(GRUPOS).map((G) => G.cor), ganha);
    sombraNoPapel(g, 22);
    // estrela de oito pontas lapidada, com filete e bolinha em cada ponta
    const contorno = lapidada(g, 8, 24.5, 17, (i, luz) => (ganha ? `hsl(${40 + 8 * luz},${88 - 10 * luz}%,${30 + 52 * luz}%)` : `hsl(40,12%,${72 + 16 * luz}%)`));
    contorno(); g.strokeStyle = m.fu; g.globalAlpha = ganha ? 0.75 : 0.3; g.lineWidth = 0.5; g.stroke(); g.globalAlpha = 1;
    if (ganha) for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, x = Math.cos(a) * 24.6, y = Math.sin(a) * 24.6; g.fillStyle = m.es; circ(g, 1.25, x, y); g.fill(); g.fillStyle = m.lu; circ(g, 1, x - 0.1, y - 0.1); g.fill(); g.fillStyle = '#fff'; circ(g, 0.38, x - 0.4, y - 0.4); g.fill(); }
    if (ganha) louros(g, 17.3, m, 8, 0.82);
    disco(g, m, 14.8, !ganha);
    if (ganha) contas(g, 13.3, 26, 0.55, m);
    // esmalte azul-noite com a aranha de ouro
    const esm = g.createRadialGradient(-3, -4, 1, 0, 0, 11.4);
    if (ganha) { esm.addColorStop(0, '#4f74cf'); esm.addColorStop(0.6, '#1d2f72'); esm.addColorStop(1, '#0c1338'); } else { esm.addColorStop(0, '#ebe5da'); esm.addColorStop(1, '#cbc2b3'); }
    g.fillStyle = esm; circ(g, 11.4); g.fill();
    g.strokeStyle = m.fu; g.globalAlpha = 0.6; g.lineWidth = 0.4; g.stroke(); g.globalAlpha = 1;
    if (ganha) { g.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y, r] of [[-7.5, -3, 0.32], [6.5, -6.5, 0.28], [8, 3.5, 0.36], [-5.5, 7.5, 0.28], [-8.6, 3.6, 0.22]]) { circ(g, r, x, y); g.fill(); } }
    g.save(); g.scale(0.6, 0.6); g.translate(0, -0.5);
    if (ganha) { g.save(); g.translate(0.9, 1.1); icone(g, 'oficial', 'rgba(0,0,0,0.45)', 0, 'rgba(0,0,0,0)'); g.restore(); }
    icone(g, 'oficial', ganha ? '#ffd95a' : '#b3a998', 0, ganha ? '#1d2f72' : '#d9d1c3');
    g.restore();
    if (ganha) {
      brilhoDeVidro(g, 11.4);
      reflexo(g, 24.5, 0.55);
      for (const [x, y, r, f] of [[-22, -19, 3.6, 0], [23.5, -11, 2.8, 1.7], [19.5, 21.5, 3.1, 3.1], [-21, 18, 2.2, 4.4], [-5.5, -6, 1.5, 2.2]]) faisca(g, x, y, r, 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + f)), '#fffbe6');
    }
    passador(g, m);
    if (!ganha) anelDeProgresso(g, 27, frac, '#e2b53e');
  }

  // ---------- medalhas das coleções de mudas (aba Mudas do Ninho e medalhas "Coleção ..." das conquistas) ----------
  // Cada coleção de 7 mudas tem material e formato próprios: 1 Seda (casulo de seda com cordão torcido),
  // 2 Âmbar (gota de resina com a pele presa dentro), 3 Prata (moeda com a teia gravada), 4 Ouro (sol de ouro com louros),
  // 5 Estelar (estrela lapidada, a pele virando constelação) e, da 6ª em diante, Cristal (pedra lapidada, cor nova a cada coleção).
  // A pele vem na cor do inseto que ela mais comeu naquela fase; o número é o nível da muda. Desenho em 64 unidades, centro em (32, 32).
  const Mudas = (() => {
    const sorteio = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const [BRONZE, PRATA, OURO] = METAL;
    const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const mistura = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
    const corDe = (muda) => (muda && muda.cor) || (muda && muda.type && root.Insect && Insect.TYPES[muda.type] && Insect.TYPES[muda.type].cor) || '#8a8378';


    // ---------- a pele (exúvia): 8 pernas, cefalotórax e abdômen ----------
    const PERNAS = [[[2, -4], [8, -12], [7, -17]], [[3, -2], [11, -6], [14, -11]], [[3, 1], [12, 1], [15, 7]], [[2, 3], [8, 8], [9, 15]]];
    function pelePath(g, fn) {
      for (const s of [1, -1]) for (const [a, b, e] of PERNAS) { g.beginPath(); g.moveTo(a[0] * s, a[1]); g.lineTo(b[0] * s, b[1]); g.lineTo(e[0] * s, e[1]); fn('perna'); }
      g.beginPath(); g.ellipse(0, -4, 3.6, 3.4, 0, 0, TAU); fn('corpo');
      g.beginPath(); g.ellipse(0, 4.5, 4.6, 6, 0, 0, TAU); fn('corpo');
    }
    // pele cheia, com contorno (cloisonné) e luz em cima
    function pele(g, cor, o = {}) {
      const k = o.esc || 0.72;
      g.save(); g.translate(o.x || 0, (o.y || 0) + 1); g.scale(k, k);
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (o.contorno) {
        g.strokeStyle = o.contorno; g.fillStyle = o.contorno;
        pelePath(g, (t) => { g.lineWidth = t === 'perna' ? 3.4 : 1.8; g.stroke(); });
      }
      g.globalAlpha = o.alfa == null ? 1 : o.alfa;
      const gr = g.createLinearGradient(-6, -10, 6, 12);
      gr.addColorStop(0, mistura(cor, '#ffffff', 0.35)); gr.addColorStop(0.5, cor); gr.addColorStop(1, mistura(cor, '#000000', 0.35));
      g.strokeStyle = gr; g.fillStyle = gr;
      pelePath(g, (t) => { if (t === 'perna') { g.lineWidth = 1.7; g.stroke(); } else g.fill(); });
      // a casca é oca: um fio de luz em cima de cada parte
      g.globalAlpha *= 0.75; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.45;
      g.beginPath(); g.ellipse(-0.8, -4.6, 2.2, 1.9, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
      g.beginPath(); g.ellipse(-1, 3.4, 2.9, 4.2, 0, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
      g.restore();
    }
    function numero(g, n, x, y, o = {}) {
      g.save(); g.font = `800 ${o.tam || 7.2}px 'Segoe UI Variable Display','Segoe UI',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.luz) { g.fillStyle = o.luz; g.fillText(n, x + 0.35, y + 0.4); }
      if (o.brilho) { g.shadowColor = o.brilho; g.shadowBlur = 3; }
      g.fillStyle = o.cor || '#3a3127'; g.fillText(n, x, y);
      g.restore();
    }
    function sombra(g, path, dx = 1.1, dy = 2.2, a = 0.3) {
      g.save(); g.translate(dx, dy); g.filter = 'blur(1.6px)'; g.fillStyle = `rgba(40,24,8,${a})`; path(); g.fill(); g.restore();
    }

    // ================= 1. SEDA: casulo de seda, cordão trançado em volta =================
    const seda = {
      nome: 'Seda', contorno: (g) => circ(g, 27),
      desenhar(g, muda, r) {
        sombra(g, () => circ(g, 27));
        // cordão trançado
        g.fillStyle = '#a8977a'; circ(g, 27.2); g.fill();
        const N = 40;
        for (let i = 0; i < N; i++) {
          const a = i * TAU / N;
          g.save(); g.rotate(a); g.translate(25.3, 0); g.rotate(1.02);
          const f = g.createLinearGradient(-1.3, -1.3, 1.3, 1.3);
          f.addColorStop(0, '#fffdf7'); f.addColorStop(0.45, '#efe6d2'); f.addColorStop(1, '#b3a284');
          g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, 3.5, 1.32, 0, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.28; g.lineCap = 'round';
          g.beginPath(); g.moveTo(-2.2, -0.45); g.lineTo(1.6, -0.62); g.stroke();
          g.restore();
        }
        g.strokeStyle = 'rgba(110,90,60,0.45)'; g.lineWidth = 0.3; circ(g, 27.2); g.stroke();
        // casulo: seda enrolada, com brilho de madrepérola
        const ri = 23.2;
        const base = g.createRadialGradient(-6, -7, 2, 0, 0, ri);
        base.addColorStop(0, '#fffefa'); base.addColorStop(0.6, '#f3ecdd'); base.addColorStop(1, '#d8cbb0');
        g.fillStyle = base; circ(g, ri); g.fill();
        g.save(); circ(g, ri); g.clip();
        for (let i = 0; i < 46; i++) {
          const rot = r() * TAU, rx = 10 + r() * 22, ry = 3 + r() * 9;
          g.save(); g.rotate(rot); g.translate((r() - 0.5) * 8, (r() - 0.5) * 8);
          g.strokeStyle = i % 3 ? 'rgba(255,255,255,0.75)' : 'rgba(150,132,100,0.2)'; g.lineWidth = 0.22 + r() * 0.2;
          g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); g.restore();
        }
        const nacar = g.createConicGradient(r() * TAU, 0, 0);
        ['rgba(255,190,210,0.16)', 'rgba(190,220,255,0.16)', 'rgba(255,240,190,0.16)', 'rgba(200,255,230,0.14)', 'rgba(255,190,210,0.16)'].forEach((c, i, l) => nacar.addColorStop(i / (l.length - 1), c));
        g.fillStyle = nacar; g.fillRect(-ri, -ri, 2 * ri, 2 * ri);
        const si = g.createRadialGradient(0.6, 0.8, ri * 0.75, 0, 0, ri);
        si.addColorStop(0, 'rgba(0,0,0,0)'); si.addColorStop(1, 'rgba(90,70,40,0.28)');
        g.fillStyle = si; g.fillRect(-ri, -ri, 2 * ri, 2 * ri);
        g.restore();
        pele(g, corDe(muda), { alfa: 0.88, y: -2 });
        // etiqueta de seda com o número
        g.fillStyle = '#fffaf0'; g.strokeStyle = 'rgba(140,120,90,0.55)'; g.lineWidth = 0.4;
        g.beginPath(); g.roundRect(-5.6, 13.2, 11.2, 7, 3.5); g.fill(); g.stroke();
        numero(g, muda.level, 0, 16.9, { tam: 6.2, cor: '#6b5a3c' });
      },
    };

    // ================= 2. ÂMBAR: gota de resina com a pele presa dentro, como fóssil =================
    const gota = (g) => { g.beginPath(); g.moveTo(0, -24.5); g.bezierCurveTo(8, -14, 20, -6, 20, 6.5); g.arc(0, 6.5, 20, 0, Math.PI); g.bezierCurveTo(-20, -6, -8, -14, 0, -24.5); g.closePath(); };
    const ambar = {
      nome: 'Âmbar', contorno: (g) => gota(g),
      desenhar(g, muda, r) {
        sombra(g, () => gota(g), 1.3, 2.6, 0.34);
        const f = g.createRadialGradient(-5, 0, 2, 0, 5, 26);
        f.addColorStop(0, '#ffe39a'); f.addColorStop(0.35, '#f5b041'); f.addColorStop(0.75, '#c8650f'); f.addColorStop(1, '#7c3605');
        g.fillStyle = f; gota(g); g.fill();
        g.save(); gota(g); g.clip();
        // brilho quente por dentro
        const nu = g.createRadialGradient(4, 10, 0, 4, 10, 16);
        nu.addColorStop(0, 'rgba(255,230,150,0.55)'); nu.addColorStop(1, 'rgba(255,230,150,0)');
        g.fillStyle = nu; g.fillRect(-22, -26, 44, 52);
        // a pele afundada na resina
        pele(g, corDe(muda), { alfa: 0.7, y: 3.5, esc: 0.78 });
        g.fillStyle = 'rgba(255,175,70,0.26)'; g.fillRect(-22, -26, 44, 52);
        // bolhinhas presas
        for (let i = 0; i < 7; i++) {
          const x = (r() - 0.5) * 26, y = -4 + r() * 22, rr = 0.4 + r() * 1.1;
          g.strokeStyle = 'rgba(255,245,215,0.75)'; g.lineWidth = 0.25; circ(g, rr, x, y); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.85)'; circ(g, rr * 0.35, x - rr * 0.35, y - rr * 0.35); g.fill();
        }
        // sombra da borda e luz de vidro
        const bo = g.createRadialGradient(0, 6, 14, 0, 6, 22);
        bo.addColorStop(0, 'rgba(90,30,0,0)'); bo.addColorStop(1, 'rgba(90,30,0,0.42)');
        g.fillStyle = bo; g.fillRect(-22, -26, 44, 52);
        const v = g.createLinearGradient(-14, -14, -2, 6);
        v.addColorStop(0, 'rgba(255,255,255,0.75)'); v.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = v; g.beginPath(); g.ellipse(-8, -3, 4.2, 11, 0.42, 0, TAU); g.fill();
        g.restore();
        faisca(g, -9.5, -7, 2.6, 0.95);
        g.strokeStyle = 'rgba(255,236,190,0.7)'; g.lineWidth = 0.7; g.lineCap = 'round';
        g.beginPath(); g.arc(0, 6.5, 18.2, 0.15, 1.2); g.stroke();
        g.strokeStyle = 'rgba(80,30,0,0.55)'; g.lineWidth = 0.5; gota(g); g.stroke();
        // engaste de bronze no alto, com argola
        g.strokeStyle = BRONZE.es; g.lineWidth = 1.1; circ(g, 2.3, 0, -27.4); g.stroke();
        g.strokeStyle = BRONZE.hi; g.lineWidth = 0.35; g.beginPath(); g.arc(0, -27.4, 2.3, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
        const cap = g.createLinearGradient(-5, 0, 5, 0);
        cap.addColorStop(0, BRONZE.es); cap.addColorStop(0.35, BRONZE.hi); cap.addColorStop(0.7, BRONZE.me); cap.addColorStop(1, BRONZE.fu);
        g.fillStyle = cap; g.beginPath(); g.moveTo(-4.4, -21); g.quadraticCurveTo(0, -27.5, 4.4, -21); g.quadraticCurveTo(0, -19.4, -4.4, -21); g.fill();
        numero(g, muda.level, 0, 19.2, { tam: 6.8, cor: '#5a2400', luz: 'rgba(255,236,185,0.9)' });
      },
    };

    // ================= 3. PRATA: moeda de prata com a teia gravada e a pele em esmalte =================
    const prata = {
      nome: 'Prata', contorno: (g) => circ(g, 26),
      desenhar(g, muda) {
        sombraNoPapel(g, 26);
        disco(g, PRATA, 26);
        const ri = 21.4;
        g.save(); circ(g, ri - 0.4); g.clip();
        const teia = (dx, dy, cor) => {
          g.save(); g.translate(dx, dy); g.strokeStyle = cor; g.lineWidth = 0.32;
          const n = 12;
          for (let i = 0; i < n; i++) { const a = i * TAU / n; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * ri, Math.sin(a) * ri); g.stroke(); }
          for (let k = 1; k <= 6; k++) { const rr = k * 3.3; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i * TAU / n, q = rr * (0.92 + 0.08 * Math.cos(i * 1.7)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }
          g.restore();
        };
        teia(0.3, 0.35, 'rgba(255,255,255,0.7)');
        teia(0, 0, 'rgba(40,48,58,0.42)');
        g.restore();
        pele(g, corDe(muda), { contorno: PRATA.es, y: -1.5 });
        // plaquinha com o número
        const pl = g.createLinearGradient(0, 13, 0, 20.5);
        pl.addColorStop(0, PRATA.hi); pl.addColorStop(0.5, PRATA.lu); pl.addColorStop(1, PRATA.me);
        g.fillStyle = pl; g.strokeStyle = PRATA.es; g.lineWidth = 0.4;
        g.beginPath(); g.roundRect(-6, 13.6, 12, 6.8, 1.6); g.fill(); g.stroke();
        numero(g, muda.level, 0, 17.1, { tam: 5.8, cor: PRATA.fu, luz: '#ffffff' });
        contas(g, 23.7, 30, 0.62, PRATA);
        reflexo(g, 26, 0.85);
      },
    };

    // ================= 4. OURO: sol de ouro, louros e a pele em esmalte com filete dourado =================
    const raios = (g, n, R1, R2) => { g.beginPath(); for (let i = 0; i < 2 * n; i++) { const rr = i % 2 ? R2 : R1, a = -Math.PI / 2 + i * Math.PI / n; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); };
    const ouro = {
      nome: 'Ouro', contorno: (g) => raios(g, 20, 28.5, 25.2),
      desenhar(g, muda) {
        sombra(g, () => raios(g, 20, 28.5, 25.2), 1.2, 2.4, 0.32);
        g.fillStyle = conico(g, OURO, 0.4); raios(g, 20, 28.5, 25.2); g.fill();
        g.strokeStyle = OURO.es; g.lineWidth = 0.3; g.stroke();
        for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + i * TAU / 20; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(Math.cos(a) * 24.5, Math.sin(a) * 24.5); g.lineTo(Math.cos(a) * 28, Math.sin(a) * 28); g.stroke(); }
        disco(g, OURO, 24.6);
        const ri = 20.2;
        g.save(); circ(g, ri - 0.3); g.clip();
        // guilhoché: raios finos saindo do centro
        for (let i = 0; i < 72; i++) { const a = i * TAU / 72; g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.18)' : 'rgba(85,57,2,0.13)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * ri, Math.sin(a) * ri); g.stroke(); }
        g.restore();
        louros(g, 17.2, OURO, 5, 0.72);
        pele(g, corDe(muda), { contorno: OURO.es, y: -2.5, esc: 0.66 });
        // cartela com o número e uma pedrinha em cima
        const pl = g.createLinearGradient(0, 12.6, 0, 20);
        pl.addColorStop(0, OURO.hi); pl.addColorStop(0.5, OURO.lu); pl.addColorStop(1, OURO.me);
        g.fillStyle = pl; g.strokeStyle = OURO.es; g.lineWidth = 0.4;
        g.beginPath(); g.ellipse(0, 16.4, 6.4, 3.8, 0, 0, TAU); g.fill(); g.stroke();
        numero(g, muda.level, 0, 16.6, { tam: 5.6, cor: OURO.fu, luz: OURO.hi });
        const pd = g.createRadialGradient(-0.4, -21.6, 0.1, 0, -21, 2);
        pd.addColorStop(0, '#ffd4d4'); pd.addColorStop(0.4, '#e0303e'); pd.addColorStop(1, '#6e0712');
        g.fillStyle = pd; circ(g, 1.7, 0, -21); g.fill(); g.strokeStyle = OURO.es; g.lineWidth = 0.45; g.stroke();
        reflexo(g, 24.6, 0.9);
        faisca(g, -15, -14, 2.4, 0.9); faisca(g, 17.5, 9, 1.5, 0.7);
      },
    };

    // ================= 5. ESTELAR: estrela lapidada de platina, céu de esmalte e a pele virando constelação =================
    const estelar = {
      nome: 'Estelar', contorno: (g) => { g.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? 20 : 29, a = -Math.PI / 2 + i * Math.PI / 8; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); },
      desenhar(g, muda, r) {
        sombra(g, () => estelar.contorno(g), 1.2, 2.4, 0.34);
        const fase = (i) => ['#ffe1f4', '#d9e6ff', '#fff3cf', '#d6fff0'][i % 4];
        const borda = lapidada(g, 8, 29, 20, (i, luz) => mistura(i % 2 ? '#7a83b8' : '#aab4e6', fase(i).replace('#', '#'), 0.15 + luz * 0.6));
        g.strokeStyle = 'rgba(40,45,90,0.55)'; g.lineWidth = 0.4; borda(); g.stroke();
        for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; faisca(g, Math.cos(a) * 26.8, Math.sin(a) * 26.8, 1.3, 0.75); }
        // aro furta-cor
        const aro = g.createConicGradient(0, 0, 0);
        ['#ffd1ec', '#c9dcff', '#c7fff0', '#fff1bf', '#ffd1ec'].forEach((c, i, l) => aro.addColorStop(i / (l.length - 1), c));
        g.fillStyle = aro; circ(g, 19.6); g.fill();
        g.strokeStyle = 'rgba(40,45,90,0.5)'; g.lineWidth = 0.35; g.stroke();
        // céu de esmalte
        const ri = 17.6;
        const ceu = g.createRadialGradient(-4, -5, 1, 0, 0, ri);
        ceu.addColorStop(0, '#433f9e'); ceu.addColorStop(0.6, '#1d1858'); ceu.addColorStop(1, '#0a0822');
        g.fillStyle = ceu; circ(g, ri); g.fill();
        g.save(); circ(g, ri); g.clip();
        for (const [cx, cy, cor] of [[(r() - 0.5) * 18, (r() - 0.5) * 18, '255,110,200'], [(r() - 0.5) * 18, (r() - 0.5) * 18, '90,220,230']]) {
          const n = g.createRadialGradient(cx, cy, 0, cx, cy, 11); n.addColorStop(0, `rgba(${cor},0.28)`); n.addColorStop(1, `rgba(${cor},0)`);
          g.fillStyle = n; g.fillRect(-ri, -ri, 2 * ri, 2 * ri);
        }
        for (let i = 0; i < 55; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.6})`; circ(g, 0.12 + r() * 0.3, (r() - 0.5) * 2 * ri, (r() - 0.5) * 2 * ri); g.fill(); }
        // a pele em constelação: fios de luz entre as juntas e uma estrela em cada junta
        const cor = mistura(corDe(muda), '#ffffff', 0.45), k = 0.66;
        g.save(); g.translate(0, -1.2); g.scale(k, k);
        g.shadowColor = cor; g.shadowBlur = 4; g.strokeStyle = cor; g.lineCap = 'round'; g.lineJoin = 'round';
        g.lineWidth = 0.8; g.globalAlpha = 0.85;
        pelePath(g, (t) => { if (t === 'perna') g.stroke(); });
        g.globalAlpha = 0.55; g.fillStyle = cor;
        g.beginPath(); g.ellipse(0, -4, 3.6, 3.4, 0, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(0, 4.5, 4.6, 6, 0, 0, TAU); g.fill();
        g.globalAlpha = 1; g.shadowColor = '#ffffff'; g.shadowBlur = 3; g.fillStyle = '#ffffff';
        for (const s of [1, -1]) for (const p of PERNAS) for (const [x, y] of p.slice(1)) { circ(g, 0.85, x * s, y); g.fill(); }
        g.restore();
        g.restore();
        brilhoDeVidro(g, ri);
        numero(g, muda.level, 0, 13.4, { tam: 5.4, cor: '#ffffff', brilho: cor });
        faisca(g, -10, -9.5, 2, 0.9);
      },
    };

    // ================= 6 em diante. CRISTAL: pedra lapidada, cor nova a cada coleção =================
    function cristal(k) {
      const h = (k * 67 + 200) % 360;
      const c = (l, s = 70, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
      const contorno = (g) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + Math.PI / 8 + i * TAU / 8; g.lineTo(Math.cos(a) * 26.5, Math.sin(a) * 26.5); } g.closePath(); };
      return {
        nome: 'Coleção ' + (k + 1), contorno,
        desenhar(g, muda) {
          sombra(g, () => contorno(g), 1.2, 2.4, 0.32);
          // coroa: facetas em volta da mesa
          const P = (i, R) => { const a = -Math.PI / 2 + Math.PI / 8 + i * TAU / 8; return [Math.cos(a) * R, Math.sin(a) * R]; };
          for (let i = 0; i < 8; i++) {
            const [x1, y1] = P(i, 26.5), [x2, y2] = P(i + 1, 26.5), [x3, y3] = P(i + 1, 17), [x4, y4] = P(i, 17);
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, luz = ((-mx - my) / 40 + 1) / 2;
            g.fillStyle = c(28 + luz * 52, 60 + luz * 20); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4); g.closePath(); g.fill();
            g.fillStyle = c(92, 80, 0.25 * luz); g.beginPath(); g.moveTo(x1, y1); g.lineTo(mx * 0.82, my * 0.82); g.lineTo(x4, y4); g.closePath(); g.fill();
          }
          g.strokeStyle = c(22, 60, 0.7); g.lineWidth = 0.4; contorno(g); g.stroke();
          // mesa
          const mesa = () => { g.beginPath(); for (let i = 0; i < 8; i++) { const [x, y] = P(i, 17); g.lineTo(x, y); } g.closePath(); };
          const mg = g.createLinearGradient(-14, -16, 14, 16);
          mg.addColorStop(0, c(88, 85)); mg.addColorStop(0.45, c(62, 75)); mg.addColorStop(1, c(34, 70));
          g.fillStyle = mg; mesa(); g.fill();
          g.save(); mesa(); g.clip();
          const arco = g.createConicGradient(0.6, 4, -4);
          ['rgba(255,80,80,0.18)', 'rgba(255,220,80,0.18)', 'rgba(80,255,160,0.18)', 'rgba(80,160,255,0.18)', 'rgba(200,90,255,0.18)', 'rgba(255,80,80,0.18)'].forEach((cc, i, l) => arco.addColorStop(i / (l.length - 1), cc));
          g.globalCompositeOperation = 'screen'; g.fillStyle = arco; g.fillRect(-20, -20, 40, 40); g.globalCompositeOperation = 'source-over';
          g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.3;
          for (let i = 0; i < 8; i++) { const [x, y] = P(i, 17); g.beginPath(); g.moveTo(x, y); g.lineTo(x * 0.25, y * 0.25); g.stroke(); }
          pele(g, mistura(corDe(muda), '#ffffff', 0.25), { alfa: 0.9, y: -2, esc: 0.68, contorno: 'rgba(255,255,255,0.55)' });
          const v = g.createLinearGradient(-16, -18, 0, 0); v.addColorStop(0, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = v; g.fillRect(-20, -20, 40, 40);
          g.restore();
          g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.4; mesa(); g.stroke();
          numero(g, muda.level, 0, 13.3, { tam: 5.6, cor: c(18, 60), luz: 'rgba(255,255,255,0.7)' });
          faisca(g, -13, -16, 2.6, 0.95); faisca(g, 16, 12, 1.4, 0.7);
        },
      };
    }

    const ESTILOS = [seda, ambar, prata, ouro, estelar];
    const estilo = (k) => ESTILOS[k] || cristal(k);

    // espaço vazio: o contorno da medalha que vem, tracejado
    function vazio(g, st) {
      g.save(); st.contorno(g);
      g.fillStyle = 'rgba(140,125,100,0.07)'; g.fill();
      g.setLineDash([2.2, 2]); g.strokeStyle = 'rgba(140,125,100,0.55)'; g.lineWidth = 0.9; g.stroke();
      g.restore();
    }


    return { estilo, ESTILOS, desenharEm: (g, k, muda) => estilo(k).desenhar(g, muda, sorteio(((muda.level || 1) * 9301 + k * 49297) | 0)), vazio };
  })();
  // medalha de uma muda (muda = { level, type } ou null para o espaço que ainda falta)
  function desenharMuda(cv, k, muda) {
    const g = cv.getContext('2d'), S = cv.width;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
    g.scale(S / 64, S / 64); g.translate(32, 32);
    if (!muda) { Mudas.vazio(g, Mudas.estilo(k)); return; }
    Mudas.desenharEm(g, k, muda);
  }
  // a medalha da conquista "Coleção ...": a medalha da coleção, pendurada na fita do grupo
  const COR_DA_PELE = ['#3f9a7c', '#5a2408', '#b23a3a', '#9a2f1f', '#ffd95a'];
  function desenharColecao(g, c, cor) {
    fita(g, [cor], true);
    // a gota de âmbar desce um pouco para a argola ficar escondida atrás do passador
    g.save(); g.translate(0, c.colecao === 1 ? 5.5 : 1); g.scale(0.76, 0.76);
    Mudas.desenharEm(g, c.colecao, { level: c.niveis[0], cor: COR_DA_PELE[c.colecao] });
    g.restore();
    passador(g, METAL[2]);
  }

  // peças do desenho, para um módulo extra desenhar a medalha dele no mesmo estilo
  const arte = { TAU, METAL, CINZA, PLATINA, abrir, circ, conico, sombraNoPapel, fita, passador, disco, contas, louros, estrela, faisca, reflexo, gravar, brilhoDeVidro, anelDeProgresso, lapidada };

  const api = {
    LISTA, GRUPOS, MESTRA, MESTRAS_EXTRA, ICONES, estado, contar, medalhas, porId, texto, desenhar, desenharMestra, desenharSegredo, icone, arte,
    registrar, traduzir, medalhaVisual, desenharMuda, base, totalDe, temMestra,
    get TOTAL() { return totalDe(); },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conquistas = api;
})(typeof window !== 'undefined' ? window : this);
