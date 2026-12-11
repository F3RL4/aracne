// Textos do site do Aracne (pt e en). Usados pelo site.js e pelo gerador das páginas estáticas (site/gerar.js).
(function (root) {
  const TXT = {
    pt: {
      metaTitulo: 'Aracne · Aranha de estimação para a área de trabalho do Windows (grátis)',
      metaDesc: 'Pet virtual grátis para Windows 10 e 11: uma aranha papa-moscas realista que anda pela tela, caça {insetos} tipos de inseto, tece teia, troca de pele e cresce. {aranhas} aranhas e {medalhas} medalhas para colecionar, sem anúncios.',
      metaTituloGuia: 'Guia completo do Aracne · Como liberar todas as aranhas, insetos e medalhas',
      metaDescGuia: 'Tudo sobre o Aracne: como liberar cada uma das {aranhas} aranhas, o jeito e a chance de cada um dos {insetos} insetos, o que fazer para ganhar todas as {medalhas} medalhas e o que vem na Aracne Plus.',
      imgAlt: 'A aranha Ferlinha dando o bote no ponteiro do mouse e depois pegando uma mosca na área de trabalho',
      navAranhas: 'Aranhas', navInsetos: 'Insetos', navConquistas: 'Conquistas', navGuia: 'Guia completo', navBaixar: 'Baixar', navPrivacidade: 'Privacidade',
      titulo: 'Uma <em>aranhinha de estimação</em> na sua área de trabalho.',
      lead: 'A Ferlinha é uma papa-moscas, a aranha mais simpática que existe: olhos grandes, curiosa e totalmente inofensiva. Ela passeia pela tela, caça insetos, tece a teia num cantinho e cresce com você. E quando você larga o PC, vem brincar com o seu ponteiro.',
      baixar: 'Baixar na Microsoft Store', demo: 'Ver no navegador',
      baixarOpcoes: 'Outras opções de download',
      optLoja: 'Microsoft Store (recomendado)', optLojaDesc: 'Grátis, se atualiza sozinha e é onde fica a Aracne Plus',
      optInst: 'Instalador direto', optInstDesc: 'Do GitHub, só a versão grátis; inicia com o Windows e se atualiza sozinho',
      optPort: 'Versão portátil', optPortDesc: 'Um arquivo só, roda sem instalar (sem atualização automática)',
      miniVersao: 'Versão {v} · grátis · sem anúncios · código aberto',
      dica: 'mexa o mouse devagar perto dela 🙂',
      recTitulo: 'Feita de código, viva de verdade',
      recSub: 'Nada de vídeo em loop: cada passo, salto e pelo é calculado na hora. Ela reage a você e ao que acontece na tela.',
      rec: [
        ['🦗', 'Caça de verdade', 'Espreita, agacha e dá o bote em moscas, mariposas, formigas e até cigarras.'],
        ['🕸️', 'Tece a teia', 'Escolhe um canto da tela e tece fio por fio, em três desenhos: orbicular, de canto ou irregular. Inseto que encosta, gruda.'],
        ['🐚', 'Cresce trocando de pele', 'A cada nível ela troca de pele, e a pele velha vira medalha na coleção.'],
        ['🖱️', 'Brinca com o ponteiro', 'Persegue o cursor, foge se você chegar rápido e até rouba o ponteiro quando o PC fica parado.'],
        ['👀', 'Percebe a tela', 'Janela abrindo perto dela? Susto. Movimento longe? Ela vira e fica olhando.'],
        ['🏃', 'Difícil de pegar', 'Chegue perto e ela desvia; clique e, quase sempre, escapa com um pulo. Erguida, encolhe as pernas e cai esperneando.'],
        ['🙈', 'Educada', 'Some sozinha em jogos, filmes e apresentações em tela cheia e, se você quiser, não aparece em prints e gravações.'],
        ['📏', 'Do tamanho que você quiser', 'De minúscula a gigante, numa barra no Ninho, sem perder a qualidade do desenho.'],
        ['🏅', 'Ninho, conquistas e álbum', '{medalhasTodas} medalhas, {aranhasTodas} aranhas para descobrir, guia de insetos, fotos e a personalidade que ela vai mostrando.'],
      ],
      soPlus: 'só na Plus',
      plusRec: [
        ['🕸️', 'Mais teias', 'Nove desenhos, a teia surpresa (cada uma diferente), teias gigantes enquanto o PC descansa, orvalho de manhã e seda dourada para conquistar.'],
        ['🖥️', 'Todos os monitores', 'Ela passeia por todas as telas, ou só pelas que você escolher.'],
        ['☕', 'Manter o PC acordado', 'Ela não deixa a tela apagar nem bloquear enquanto você está longe.'],
        ['🪰', 'Soltar um inseto', 'Na hora que quiser, pelo menu da bandeja ou pelo Ninho.'],
      ],
      plusAranhas: {
        pavao: ['Aranha-pavão', 'Quando o ponteiro para por perto, ela se exibe numa dança.', 'Dançarina', 'Só por sorte, numa troca de pele'],
        radioativa: ['Aranha radioativa', 'Faz a teia de canto clássica, descansa pendurada embaixo dela e se balança num fio pela tela.', 'Ousada', 'Dê 1.000 saltos e pegue o ponteiro 100 vezes, ou por sorte numa troca de pele a partir do nível 10'],
        espelho: ['Aranha espelhada', 'Faísca quando se vira; no susto, se fecha toda e depois se abre devagar.', 'Arisca', 'Teça 50 teias e leve 300 sustos, ou por sorte numa troca de pele a partir do nível 10'],
        albina: ['Papa-moscas albina', 'Parada um tempo, vai sumindo como um fantasma até sobrarem só os olhos.', 'Reservada', '60 dias de companhia, ou por sorte numa troca de pele a partir do nível 10'],
        argiope: ['Argiope', 'Listras amarelas e pretas e cabeça prateada; tece a teia com o zigue-zague de seda no centro.', 'Firme', 'Pegue 5 gafanhotos e teça 25 teias, ou por sorte numa troca de pele'],
        zygiella: ['Prateada de folha', 'Abdômen prateado com uma folha escura desenhada; faz a teia com uma fatia vazia e espera escondida.', 'Recatada', 'Teça 40 teias e fique 7 dias com ela, ou por sorte numa troca de pele'],
        funil: ['Aranha de funil', 'Peluda, com listras no peito e espinhos nas pernas; tece o lençol com funil e é a mais ligeira de todas.', 'Ligeira', 'Pegue 60 moscas e teça 30 teias, ou por sorte numa troca de pele'],
        nephila: ['Aranha seda-dourada', 'A joia das tecelãs. Quem a encontra ganha a seda dourada para qualquer teia.', 'Majestosa', 'Teça 100 teias e fique 30 dias com ela, ou por sorte numa troca de pele a partir do nível 10'],
      },
      segredo: 'O visual é segredo até você encontrar.',
      plusInsetos: {
        vagalume: ['Vaga-lume', 'Pisca no escuro e aparece bem mais à noite.'],
        libelula: ['Libélula', 'Para no ar e dispara de repente; escapa de metade dos botes.'],
        lua: ['Mariposa-lua', 'Quase só à noite, e voa em volta do ponteiro como se fosse uma lâmpada.'],
        escaravelho: ['Escaravelho-dourado', 'Ameaçado no chão, vira de costas e finge de morto até a aranha desistir.'],
      },
      palavras: 'pet virtual, pet de área de trabalho, aranha de estimação, papa-moscas, aranha saltadora, desktop pet, Windows 10, Windows 11, bichinho virtual',
      acaoTitulo: 'Veja ela em ação', acaoSub: 'Gravado de verdade: ela espreitando, saltando no inseto e brincando com o ponteiro.',
      aranhasTitulo: '{aranhasTodas} aranhas para descobrir', aranhasSub: 'Inspiradas em papa-moscas reais. As comuns já vêm liberadas; as raras aparecem com metas ou por sorte numa troca de pele. As que têm a faixa Plus são da Aracne Plus.',
      insetosTitulo: '{insetosTodos} insetos, cada um do seu jeito', insetosSub: 'Uns voam, outros andam; um pula, um ferroa e um canta pousado.',
      conqTitulo: '{medalhasTodas} medalhas para conquistar', conqSub: 'Bronze, prata e ouro em caça, teia, ponteiro, convivência, travessuras e aranhas raras. E para quem pegar todas, a medalha mestra. As que têm a etiqueta Plus são da Aracne Plus.', soAntigos: 'só para quem já usava a Aracne antes da versão 1.0',
      mestraNome: 'Lenda da área de trabalho', mestraDesc: 'A medalha mestra, só para quem ganhar todas as outras {total}.', mestraSegredo: '🔒 Como ela é? Só ganhando para ver.',
      verGuia: 'Ver o guia completo (com spoilers)', linkGuia: '📖 Guia completo', comoLiberar: '📖 Como liberar cada aranha →', verInsetosGuia: '📖 Chance e jeito de cada inseto →', inicio: 'Início',
      instTitulo: 'Instalar leva um minuto',
      reqTitulo: 'Requisitos',
      req: [
        ['Sistema', 'Windows 10 ou 11 (64 bits)'],
        ['Download', 'cerca de 120 MB (ou a versão portátil, que roda sem instalar)'],
        ['Espaço em disco', 'cerca de 370 MB'],
        ['Memória', 'cerca de 250 MB de RAM; roda bem em PCs com 4 GB ou mais'],
        ['Processador', 'leve: cerca de 3% num PC comum'],
        ['Placa de vídeo', 'qualquer uma'],
        ['Internet', 'só para baixar e receber atualizações'],
      ],
      faqTitulo: 'Perguntas frequentes',
      faq: [
        ['Ela atrapalha jogos, filmes ou apresentações?', 'Não. Quando algum app fica em tela cheia (jogo, filme, apresentação), ela se esconde sozinha e volta quando você sai.'],
        ['Ela aparece em prints e gravações de tela?', 'Só se você quiser: nos Ajustes dá para escondê-la de prints e gravações.'],
        ['É seguro? Por que o Windows mostra um aviso?', 'Sim. O código é aberto e está no GitHub, onde é verificado automaticamente a cada mudança (análise de código CodeQL e alertas de segurança do Dependabot). Pela Microsoft Store ela já vem assinada e instala sem aviso. Se baixar o instalador direto do GitHub, o Windows pode avisar porque esse arquivo não tem assinatura digital paga: é só clicar em “Mais informações” e depois em “Executar assim mesmo”.'],
        ['É grátis mesmo? Até quando?', 'Grátis de verdade e para sempre: não é versão de teste, não expira, não pede cadastro e não tem anúncios. A aranha caça, tece, troca de pele, cresce e ganha medalhas sem você pagar nada.'],
        ['E a Aracne Plus?', 'É um extra opcional, de compra única, para quem quiser ainda mais: aranhas e insetos raríssimos com comportamentos próprios, mais modelos de teia, andar por todos os monitores, manter o PC acordado e soltar um inseto quando quiser. Quem não comprar não perde nada do que a versão grátis tem, e quem já usava a Aracne antes da versão 1.0 continua com as raríssimas e os ajustes que já tinha.'],
        ['Como desinstalar?', 'Em Configurações do Windows → Aplicativos → Aracne. Na versão portátil, é só apagar o arquivo.'],
      ],
      passos: [
        ['Baixe na Microsoft Store', 'Clique em “Baixar na Microsoft Store” e depois em Obter. Na setinha ao lado ficam o instalador direto e a versão portátil.'],
        ['Abra a Aracne', 'Ela aparece na sua tela e um ícone de aranha fica na bandeja, perto do relógio.'],
        ['Visite o Ninho', 'Clique duas vezes no ícone da bandeja para abrir o Ninho: nome, visual, conquistas e ajustes.'],
      ],
      aviso: '<b>Baixou o instalador direto e o Windows avisou “O Windows protegeu o computador”?</b> É porque esse arquivo não tem assinatura digital paga (pela Microsoft Store o aviso não aparece). Clique em <b>Mais informações → Executar assim mesmo</b>. O código é aberto e está no GitHub.',
      rodape: 'Aracne · feito com carinho por Edimar Ferla · licença PolyForm Noncommercial',
      raridades: ['comum', 'incomum', 'rara', 'raríssima'],
      guiaTitulo: 'Guia completo do Aracne', guiaSub: 'Tudo o que dá para descobrir: como liberar cada aranha, como cada inseto se comporta e o que fazer para ganhar todas as medalhas. Atenção: spoilers!',
      gVisuais: 'Aranhas e como liberar', gInsetos: 'Insetos', gConquistas: 'Conquistas e medalhas',
      colAranha: 'Aranha', colRaridade: 'Raridade', colComo: 'Como liberar', colInseto: 'Inseto', colJeito: 'Jeito', colChance: 'Chance',
      jaLiberada: 'Já vem liberada', ouSorte: 'ou por sorte numa troca de pele', colTemper: 'Jeito',
      metais: ['Bronze', 'Prata', 'Ouro'],
      chanceNota: 'Chance de cada inseto que aparece (de dia; à noite a cigarra aparece bem menos).',
      voltar: '← Voltar ao início',
      bugInfo: {
        mosquito: 'Voa em zigue-zague, leve e lento.', mosca: 'Rápida e desconfiada.', varejeira: 'Mosca verde metálica, ainda mais rápida.',
        formiga: 'Não voa: entra andando pela borda da tela e foge correndo.', joaninha: 'Voa devagar e pousa bastante.',
        abelha: 'Se o bote falhar, ela ferroa e a aranha fica tonta.', besouro: 'Casca dura: demora quase o dobro para comer.',
        gafanhoto: 'Anda e dá pulos grandes, com as asas rosadas abertas.', mariposa: 'Voo macio; pousa e fica parada.',
        borboleta: 'Voo lento e ondulado. Linda e rara.',
        cigarra: 'Pousa e canta em surtos, com o corpo vibrando. Cantando, se distrai: é a hora do bote. Rara.',
      },
    },
    en: {
      metaTitulo: 'Aracne · Free desktop pet spider for Windows',
      metaDesc: 'Free desktop pet for Windows 10 and 11: a realistic jumping spider that walks around your screen, hunts {insetos} kinds of bugs, weaves webs, molts and grows. {aranhas} spiders and {medalhas} medals to collect, no ads.',
      metaTituloGuia: 'Aracne full guide · How to unlock every spider, bug and medal',
      metaDescGuia: 'Everything about Aracne: how to unlock each of the {aranhas} spiders, how each of the {insetos} bugs behaves and how often it shows up, how to earn all {medalhas} medals and what comes in Aracne Plus.',
      imgAlt: 'Ferlinha the spider pouncing on the mouse pointer, then catching a fly on the desktop',
      navAranhas: 'Spiders', navInsetos: 'Bugs', navConquistas: 'Achievements', navGuia: 'Full guide', navBaixar: 'Download', navPrivacidade: 'Privacy',
      titulo: 'A little <em>pet spider</em> for your desktop.',
      lead: 'Ferlinha is a jumping spider, the friendliest spider there is: big eyes, curious and completely harmless. She wanders around your screen, hunts bugs, weaves her web in a cozy corner and grows with you. And when you step away, she comes to play with your pointer.',
      baixar: 'Get it from Microsoft Store', demo: 'Try it in your browser',
      baixarOpcoes: 'More download options',
      optLoja: 'Microsoft Store (recommended)', optLojaDesc: 'Free, updates itself and is where Aracne Plus lives',
      optInst: 'Direct installer', optInstDesc: 'From GitHub, free version only; starts with Windows and updates itself',
      optPort: 'Portable version', optPortDesc: 'A single file that runs without installing (no automatic updates)',
      miniVersao: 'Version {v} · free · no ads · open source',
      dica: 'move your mouse slowly near her 🙂',
      recTitulo: 'Made of code, truly alive',
      recSub: 'No looping videos: every step, leap and hair is computed live. She reacts to you and to what happens on screen.',
      rec: [
        ['🦗', 'Real hunting', 'She stalks, crouches and pounces on flies, moths, ants and even cicadas.'],
        ['🕸️', 'Weaves her web', 'She picks a screen corner and weaves it thread by thread, in three designs: orb, corner or tangle. Bugs that touch it get stuck.'],
        ['🐚', 'Grows by molting', 'Each level she sheds her skin, and the old skin becomes a medal in her collection.'],
        ['🖱️', 'Plays with your pointer', 'She chases the cursor, runs if you rush at her, and even steals the pointer when the PC sits idle.'],
        ['👀', 'Notices the screen', 'A window pops up next to her? Startled. Movement far away? She turns and watches.'],
        ['🏃', 'Hard to catch', 'Get close and she dodges; click her and she almost always escapes with a jump. Picked up, she tucks her legs and drops kicking.'],
        ['🙈', 'Polite', 'She hides by herself during fullscreen games, movies and presentations and, if you like, stays out of screenshots and recordings.'],
        ['📏', 'Any size you like', 'From tiny to giant, with a slider in the Nest, without losing drawing quality.'],
        ['🏅', 'Nest, achievements, album', '{medalhasTodas} medals, {aranhasTodas} spiders to discover, a bug guide, photos and the personality she shows over time.'],
      ],
      soPlus: 'Plus only',
      plusRec: [
        ['🕸️', 'More webs', 'Nine designs, the surprise web (different every time), giant webs while the PC rests, morning dew and golden silk to earn.'],
        ['🖥️', 'All your monitors', 'She roams across every screen, or only the ones you choose.'],
        ['☕', 'Keep the PC awake', 'She stops the screen from turning off or locking while you are away.'],
        ['🪰', 'Release a bug', 'Whenever you like, from the tray menu or the Nest.'],
      ],
      plusAranhas: {
        pavao: ['Peacock spider', 'When the pointer rests nearby, she shows off with a dance.', 'Dancer', 'Only by luck, at a molt'],
        radioativa: ['Radioactive spider', 'She weaves the classic corner web, rests hanging below it and swings across the screen on a thread.', 'Daring', 'Make 1,000 jumps and catch the pointer 100 times, or by luck at a molt from level 10'],
        espelho: ['Mirror spider', 'She sparkles as she turns; when startled, she closes up and slowly opens again.', 'Skittish', 'Weave 50 webs and get startled 300 times, or by luck at a molt from level 10'],
        albina: ['Albino jumper', 'Still for a while, she fades like a ghost until only her eyes are left.', 'Reserved', '60 days together, or by luck at a molt from level 10'],
        argiope: ['Argiope', 'Yellow and black stripes and a silver head; weaves the web with a zigzag of silk in the middle.', 'Steady', 'Catch 5 grasshoppers and weave 25 webs, or by luck at a molt'],
        zygiella: ['Silver leaf spider', 'Silver abdomen with a dark leaf drawn on it; her web has an empty slice and she waits hidden.', 'Shy', 'Weave 40 webs and spend 7 days together, or by luck at a molt'],
        funil: ['Funnel-web weaver', 'Hairy, with a striped chest and spiny legs; weaves the sheet with a funnel and is the quickest of all.', 'Nimble', 'Catch 60 flies and weave 30 webs, or by luck at a molt'],
        nephila: ['Golden silk spider', 'The jewel of the weavers. Whoever finds her gets golden silk for any web.', 'Majestic', 'Weave 100 webs and spend 30 days together, or by luck at a molt from level 10'],
      },
      segredo: 'Its look stays a secret until you find it.',
      plusInsetos: {
        vagalume: ['Firefly', 'Blinks in the dark and shows up much more at night.'],
        libelula: ['Dragonfly', 'Hovers, then darts off; dodges half the pounces.'],
        lua: ['Luna moth', 'Almost only at night, and it circles the pointer as if it were a lamp.'],
        escaravelho: ['Golden scarab', 'Threatened on the ground, it flips over and plays dead until the spider gives up.'],
      },
      palavras: 'desktop pet, virtual pet, pet spider, jumping spider, screen mate, desktop buddy, Windows 10, Windows 11',
      acaoTitulo: 'See her in action', acaoSub: 'Recorded for real: stalking, leaping on a bug and playing with the pointer.',
      aranhasTitulo: '{aranhasTodas} spiders to discover', aranhasSub: 'Inspired by real jumping spiders. Common looks come unlocked; rare ones show up through goals or by luck at a molt. The ones with the Plus ribbon come with Aracne Plus.',
      insetosTitulo: '{insetosTodos} bugs, each with its own ways', insetosSub: 'Some fly, some walk; one hops, one stings and one sings while perched.',
      conqTitulo: '{medalhasTodas} medals to earn', conqSub: 'Bronze, silver and gold for hunting, web, pointer play, time together, mischief and rare spiders. And for whoever gets them all, the master medal. The ones tagged Plus come with Aracne Plus.', soAntigos: 'only for those who used Aracne before version 1.0',
      mestraNome: 'Desktop legend', mestraDesc: 'The master medal, only for those who earn all the other {total}.', mestraSegredo: '🔒 What does it look like? Earn it to find out.',
      verGuia: 'See the full guide (spoilers)', linkGuia: '📖 Full guide', comoLiberar: '📖 How to unlock each spider →', verInsetosGuia: '📖 Chance and behavior of each bug →', inicio: 'Home',
      instTitulo: 'Installing takes a minute',
      reqTitulo: 'Requirements',
      req: [
        ['System', 'Windows 10 or 11 (64-bit)'],
        ['Download', 'about 120 MB (or the portable version, which runs without installing)'],
        ['Disk space', 'about 370 MB'],
        ['Memory', 'about 250 MB of RAM; runs fine on PCs with 4 GB or more'],
        ['Processor', 'light: about 3% on a regular PC'],
        ['Graphics card', 'any'],
        ['Internet', 'only to download and get updates'],
      ],
      faqTitulo: 'Frequently asked questions',
      faq: [
        ['Will she get in the way of games, movies or presentations?', 'No. When an app goes fullscreen (a game, a movie, a presentation), she hides by herself and comes back when you leave it.'],
        ['Does she show up in screenshots and screen recordings?', 'Only if you want her to: in Settings you can hide her from screenshots and recordings.'],
        ['Is it safe? Why does Windows show a warning?', 'Yes. The code is open on GitHub, where it is checked automatically on every change (CodeQL code scanning and Dependabot security alerts). From the Microsoft Store she comes signed and installs with no warning. If you download the direct installer from GitHub, Windows may warn you because that file has no paid code-signing certificate: click “More info” and then “Run anyway”.'],
        ['Is it really free? For how long?', 'Truly free, forever: it is not a trial, it never expires, there is no sign-up and no ads. Your spider hunts, weaves, molts, grows and earns medals without you paying anything.'],
        ['What about Aracne Plus?', 'An optional one-time extra for those who want even more: ultra-rare spiders and bugs with behaviors of their own, more web designs, roaming across all monitors, keeping the PC awake and releasing a bug whenever you like. If you never buy it, you lose nothing the free version has, and anyone who used Aracne before version 1.0 keeps the ultra-rares and settings they already had.'],
        ['How do I uninstall it?', 'In Windows Settings → Apps → Aracne. For the portable version, just delete the file.'],
      ],
      passos: [
        ['Get it from the Microsoft Store', 'Click “Get it from Microsoft Store” and then Get. The little arrow next to it has the direct installer and the portable version.'],
        ['Open Aracne', 'She shows up on your screen and a spider icon sits in the tray, next to the clock.'],
        ['Visit her Nest', 'Double-click the tray icon to open the Nest: name, look, achievements and settings.'],
      ],
      aviso: '<b>Downloaded the direct installer and Windows said “Windows protected your PC”?</b> That is because that file has no paid code-signing certificate (the Microsoft Store version shows no warning). Click <b>More info → Run anyway</b>. The code is open on GitHub.',
      rodape: 'Aracne · made with care by Edimar Ferla · PolyForm Noncommercial license',
      raridades: ['common', 'uncommon', 'rare', 'very rare'],
      guiaTitulo: 'The complete Aracne guide', guiaSub: 'Everything there is to discover: how to unlock each spider, how each bug behaves and what it takes to earn every medal. Warning: spoilers!',
      gVisuais: 'Spiders and how to unlock them', gInsetos: 'Bugs', gConquistas: 'Achievements and medals',
      colAranha: 'Spider', colRaridade: 'Rarity', colComo: 'How to unlock', colInseto: 'Bug', colJeito: 'Behavior', colChance: 'Chance',
      jaLiberada: 'Unlocked from the start', ouSorte: 'or by luck at a molt', colTemper: 'Temper',
      metais: ['Bronze', 'Silver', 'Gold'],
      chanceNota: 'Chance for each bug that shows up (daytime; at night the cicada is much less likely).',
      voltar: '← Back to the start',
      bugInfo: {
        mosquito: 'Zigzags around, light and slow.', mosca: 'Fast and wary.', varejeira: 'Metallic green fly, even faster.',
        formiga: 'Does not fly: walks in from the screen edge and runs away.', joaninha: 'Flies slowly and lands a lot.',
        abelha: 'Miss the pounce and it stings — the spider gets dazed.', besouro: 'Hard shell: takes almost twice as long to eat.',
        gafanhoto: 'Walks and makes big hops with its pink wings open.', mariposa: 'Soft flight; lands and stays still.',
        borboleta: 'Slow, fluttering flight. Beautiful and rare.',
        cigarra: 'Lands and sings in bursts, its body buzzing. While singing it is distracted: time to pounce. Rare.',
      },
    },
  };
  // Medalhas da Aracne Plus (só texto; as imagens ficam em docs/plus/medalha-<id>-<nível>.png)
  const MEDALHAS_PLUS = [
    {"id":"vagalume","g":"caca","nome":{"pt":"Luz na escuridão","en":"Light in the dark"},"niveis":[[0,"Pegar um vaga-lume (raríssimo)","Catch a firefly (very rare)"],[1,"Pegar 5 vaga-lumes (raríssimos)","Catch 5 fireflies (very rare)"],[2,"Pegar 20 vaga-lumes (raríssimos)","Catch 20 fireflies (very rare)"]]},
    {"id":"dragao","g":"caca","nome":{"pt":"Caçadora de dragões","en":"Dragon hunter"},"niveis":[[0,"Pegar uma libélula (raríssima)","Catch a dragonfly (very rare)"],[1,"Pegar 5 libélulas (raríssimas)","Catch 5 dragonflies (very rare)"],[2,"Pegar 20 libélulas (raríssimas)","Catch 20 dragonflies (very rare)"]]},
    {"id":"dupla","g":"caca","nome":{"pt":"Dupla rara","en":"Rare pair"},"niveis":[[2,"Pegar um vaga-lume e uma libélula","Catch a firefly and a dragonfly"]]},
    {"id":"luar","g":"caca","nome":{"pt":"Luar","en":"Moonlight"},"niveis":[[0,"Pegar uma mariposa-lua (raríssima)","Catch a luna moth (very rare)"],[1,"Pegar 3 mariposas-lua (raríssimas)","Catch 3 luna moths (very rare)"],[2,"Pegar 10 mariposas-lua (raríssimas)","Catch 10 luna moths (very rare)"]]},
    {"id":"tesouro","g":"caca","nome":{"pt":"Caça ao tesouro","en":"Treasure hunt"},"niveis":[[0,"Pegar um escaravelho-dourado (raríssimo)","Catch a golden scarab (very rare)"],[1,"Pegar 3 escaravelhos-dourados (raríssimos)","Catch 3 golden scarabs (very rare)"],[2,"Pegar 10 escaravelhos-dourados (raríssimos)","Catch 10 golden scarabs (very rare)"]]},
    {"id":"colecaoRara","g":"caca","nome":{"pt":"Coleção raríssima","en":"Very rare collection"},"niveis":[[2,"Pegar os 4 insetos raríssimos: vaga-lume, libélula, mariposa-lua e escaravelho-dourado","Catch all 4 very rare bugs: firefly, dragonfly, luna moth and golden scarab"]]},
    {"id":"danca","g":"aranhas","nome":{"pt":"Pé de valsa","en":"Dancing queen"},"niveis":[[0,"Dançar para o ponteiro 1 vez (aranha-pavão)","Dance for the pointer once (peacock spider)"],[1,"Dançar para o ponteiro 25 vezes (aranha-pavão)","Dance for the pointer 25 times (peacock spider)"],[2,"Dançar para o ponteiro 150 vezes (aranha-pavão)","Dance for the pointer 150 times (peacock spider)"]]},
    {"id":"pendulo","g":"aranhas","nome":{"pt":"Pêndulo","en":"Pendulum"},"niveis":[[0,"Balançar no fio pela tela 1 vez (radioativa)","Swing across the screen on her thread once (radioactive)"],[1,"Balançar no fio pela tela 20 vezes (radioativa)","Swing across the screen on her thread 20 times (radioactive)"],[2,"Balançar no fio pela tela 100 vezes (radioativa)","Swing across the screen on her thread 100 times (radioactive)"]]},
    {"id":"penduradaM","g":"aranhas","nome":{"pt":"De ponta-cabeça","en":"Upside down"},"niveis":[[0,"Descansar pendurada embaixo da teia 1 vez (radioativa)","Rest hanging below the web once (radioactive)"],[1,"Descansar pendurada embaixo da teia 20 vezes (radioativa)","Rest hanging below the web 20 times (radioactive)"],[2,"Descansar pendurada embaixo da teia 100 vezes (radioativa)","Rest hanging below the web 100 times (radioactive)"]]},
    {"id":"espelhos","g":"aranhas","nome":{"pt":"Bola de espelhos","en":"Mirror ball"},"niveis":[[0,"Fechar as placas no susto 5 vezes (espelhada)","Close her plates in a fright 5 times (mirror spider)"],[1,"Fechar as placas no susto 50 vezes (espelhada)","Close her plates in a fright 50 times (mirror spider)"],[2,"Fechar as placas no susto 250 vezes (espelhada)","Close her plates in a fright 250 times (mirror spider)"]]},
    {"id":"fantasma","g":"aranhas","nome":{"pt":"Fantasminha","en":"Little ghost"},"niveis":[[0,"Sumir até sobrarem só os olhos 1 vez (albina)","Fade away until only her eyes show once (albino)"],[1,"Sumir até sobrarem só os olhos 25 vezes (albina)","Fade away until only her eyes show 25 times (albino)"],[2,"Sumir até sobrarem só os olhos 150 vezes (albina)","Fade away until only her eyes show 150 times (albino)"]]},
    {"id":"visual_pavao","g":"aranhas","nome":{"pt":"Aranha-pavão","en":"Peacock spider"},"niveis":[[2,"Ganhar este visual raríssimo","Get this very rare look"]]},
    {"id":"visual_radioativa","g":"aranhas","nome":{"pt":"Radioativa","en":"Radioactive"},"niveis":[[2,"Ganhar este visual raríssimo","Get this very rare look"]]},
    {"id":"visual_espelho","g":"aranhas","nome":{"pt":"Espelhada","en":"Mirror spider"},"niveis":[[2,"Ganhar este visual raríssimo","Get this very rare look"]]},
    {"id":"visual_albina","g":"aranhas","nome":{"pt":"Albina","en":"Albino jumper"},"niveis":[[2,"Ganhar este visual raríssimo","Get this very rare look"]]},
    {"id":"visual_argiope","g":"aranhas","nome":{"pt":"Argiope","en":"Argiope"},"niveis":[[1,"Ganhar este visual raro","Get this rare look"]]},
    {"id":"visual_zygiella","g":"aranhas","nome":{"pt":"Prateada de folha","en":"Silver leaf spider"},"niveis":[[1,"Ganhar este visual raro","Get this rare look"]]},
    {"id":"visual_funil","g":"aranhas","nome":{"pt":"De funil","en":"Funnel-web weaver"},"niveis":[[1,"Ganhar este visual raro","Get this rare look"]]},
    {"id":"visual_nephila","g":"aranhas","nome":{"pt":"Seda-dourada","en":"Golden silk spider"},"niveis":[[2,"Ganhar este visual raríssimo","Get this very rare look"]]},
    {"id":"tecelas","g":"aranhas","nome":{"pt":"Família tecelã","en":"Weaver family"},"niveis":[[0,"Ter 3 das 6 aranhas tecelãs","Have 3 of the 6 weaver spiders"],[1,"Ter as 6 aranhas tecelãs","Have all 6 weaver spiders"]]},
    {"id":"fioDeOuro","g":"teia","nome":{"pt":"Fio de ouro","en":"Golden thread"},"niveis":[[0,"Tecer 1 teia de seda dourada","Weave 1 golden silk web"],[1,"Tecer 10 teias de seda dourada","Weave 10 golden silk webs"],[2,"Tecer 50 teias de seda dourada","Weave 50 golden silk webs"]]},
    {"id":"fundadora","g":"juntos","fora":true,"nome":{"pt":"Fundadora","en":"Founder"},"niveis":[[2,"Estar com ela desde antes da versão 1.0","Be with her since before version 1.0"]]},
  ];
  const MESTRA_PLUS = {"nome":{"pt":"Lenda Plus","en":"Plus legend"},"desc":{"pt":"Ganhar todas as outras {n} medalhas, inclusive as da Plus","en":"Earn all the other {n} medals, Plus ones included"},"n":138};
  // Itens da Aracne Plus nas galerias e no guia: só texto e mídia pronta (docs/plus/), nenhum código da Plus.
  // base: '' na raiz, '../' nas páginas em /pt/.
  const escP = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // raras da Plus mostram o visual (vídeo gravado do app); raríssimas ficam em segredo
  const RAR_PLUS = { argiope: 2, zygiella: 2, funil: 2 };
  const tagsPlus = (T, r = 3) => `<span class="tag r${r}">${escP(T.raridades[r])}</span> <span class="tag plus">Plus</span>`;
  Object.defineProperty(TXT, 'PLUS', { enumerable: false, value: {
    cartas(T, tipo, base) {
      const lista = tipo === 'aranhas' ? T.plusAranhas : T.plusInsetos;
      return Object.entries(lista).map(([k, [nome, desc, jeito]]) => tipo === 'aranhas' && RAR_PLUS[k]
        ? `<div class="carta plus"><span class="faixa-plus">Plus</span><video src="${base}docs/plus/aranha-${k}.webm" poster="${base}docs/plus/aranha-${k}.jpg" autoplay loop muted playsinline preload="none" width="432" height="324" aria-label="${escP(nome)}"></video><div class="info"><b>${escP(nome)}</b>${tagsPlus(T, RAR_PLUS[k])}<p>${escP(desc)}</p>${jeito ? `<p style="color:var(--verde)"><b>${escP(jeito)}</b></p>` : ''}</div></div>`
        : `<div class="carta plus misterio"><span class="faixa-plus">Plus</span><div class="casulo"><img src="${base}docs/plus/misterio.png" alt="${escP(nome + ' · ' + T.segredo)}" width="432" height="324" loading="lazy"></div><div class="info"><b>${escP(nome)}</b>${tagsPlus(T)}<p>${escP(desc)}</p>${jeito ? `<p style="color:var(--verde)"><b>${escP(jeito)}</b></p>` : ''}<p class="segredo-txt">🔒 ${escP(T.segredo)}</p></div></div>`).join('');
    },
    MEDALHAS: MEDALHAS_PLUS, MESTRA: MESTRA_PLUS,
    // contagem para os títulos: níveis das medalhas Plus que qualquer um pode ganhar, mais a mestra Lenda Plus
    nMedalhas() { return MEDALHAS_PLUS.filter((m) => !m.fora).reduce((a, m) => a + m.niveis.length, 0) + 1; },
    recursos(T) {
      return T.plusRec.map(([ic, t, d]) => `<div class="recurso plus"><span class="faixa-plus">Plus</span><div class="ic">${ic}</div><h3>${escP(t)}</h3><p>${escP(d)}</p></div>`).join('');
    },
    faixa(base) {
      return [['luar', 2], ['danca', 1], ['fantasma', 0]].map(([id, i]) => `<span class="med-plus"><img src="${base}docs/plus/medalha-${id}-${i}.png" alt="" width="156" height="156" loading="lazy"><i>Plus</i></span>`).join('');
    },
    conqGrupo(T, g, lang, base) {
      return MEDALHAS_PLUS.filter((m) => m.g === g).map((m) => `<div class="conq-linha plus"><div class="meds">${m.niveis.map((n, i) => `<img src="${base}docs/plus/medalha-${m.id}-${i}.png" alt="" width="116" height="116" loading="lazy">`).join('')}</div><div><b>${escP(m.nome[lang])} <span class="tag plus">Plus</span></b>${m.niveis.map((n) => `<span>${escP(T.metais[n[0]])}: ${escP(lang === 'pt' ? n[1] : n[2])}${m.fora ? ' · ' + escP(T.soAntigos) : ''}</span>`).join('')}</div></div>`).join('');
    },
    mestra(T, lang, base) {
      return `<div class="mestra-bloco mestra-plus"><img src="${base}docs/plus/mestra-plus.png" alt="${escP(MESTRA_PLUS.nome[lang])}" width="440" height="440" loading="lazy"><div><b>${escP(MESTRA_PLUS.nome[lang])} <span class="tag plus">Plus</span></b><span>${escP(MESTRA_PLUS.desc[lang].replace('{n}', MESTRA_PLUS.n))}.</span><span class="segredo-txt">${escP(T.mestraSegredo)}</span></div></div>`;
    },
    linhasAranhas(T, base) {
      return Object.entries(T.plusAranhas).map(([k, [nome, , jeito, como]]) =>
        `<tr class="linha-plus"><td><img src="${base}docs/plus/${RAR_PLUS[k] ? 'guia-aranha-' + k : 'misterio-guia'}.png" alt="${escP(RAR_PLUS[k] ? nome : nome + ' · ' + T.segredo)}" width="96" height="72" loading="lazy"></td><td><b>${escP(nome)}</b><br><span style="color:var(--verde);font-size:13px">${escP(jeito)}</span></td><td>${tagsPlus(T, RAR_PLUS[k] || 3)}</td><td>${escP(como)}</td></tr>`).join('');
    },
    linhasInsetos(T, base) {
      return Object.entries(T.plusInsetos).map(([k, [nome, desc]]) =>
        `<tr class="linha-plus"><td><img src="${base}docs/plus/misterio-guia.png" alt="${escP(nome + ' · ' + T.segredo)}" width="96" height="72" loading="lazy"></td><td><b>${escP(nome)}</b></td><td>${tagsPlus(T)}</td><td>${escP(desc)}</td><td>${escP(T.soPlus)}</td></tr>`).join('');
    },
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = TXT;
  else root.ARACNE_TXT = TXT;
})(typeof window !== 'undefined' ? window : this);
