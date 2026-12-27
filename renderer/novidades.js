// Novidades de cada versão (aparecem no Ninho depois de atualizar). A mais nova primeiro.
(function (root) {
  const NOVIDADES = [
    {
      v: '1.2.4',
      pt: [
        "Teia mais de verdade: quando um fio arrebenta, as duas metades encolhem, caem e ficam balançando até parar, os fios que perderam o apoio cedem, e o rasgo solta uns fiapos e um brilho na seda. Passar o ponteiro rápido perto da teia faz ela balançar com o vento.",
        "Para consertar, ela vai andando até o fio rompido mais perto, sem pular de um lado para o outro.",
        "Em Ajustes, um cartão novo, Teia: \"Clicar rasga a teia\" (desligado, os cliques atravessam sem rasgar) e \"Fios se mexem\" (desligado, a teia fica parada).",
        "Esconder durante apps em tela cheia ficou mais certeiro: ela não some mais sem nada em tela cheia na frente.",
        "Se o Aracne fechar por causa de um erro, na próxima vez ele pergunta se você quer mandar um relatório (sem nada pessoal; dá para ver antes de mandar e desligar a pergunta).",
        "As barras de ajuste (tamanho, velocidade) mostram até onde estão cheias.",
        "Na Plus: escolha em qual monitor fica a teia grande, mantenha a teia do canto enquanto ela tece a grande, e escolha se a teia grande recolhe quando você volta.",
        "Na Plus: no Ateliê, as abas de partes (base, cores, olhos...) rolam para o lado em janelas estreitas, com a roda do mouse, arrastando ou pelas setas do teclado.",
      ],
      en: [
        "A more real web: when a thread snaps, both halves shrink back, fall and swing until they stop, the threads that lost their support sag, and the tear lets loose a few wisps and a glint on the silk. Moving the pointer fast near the web makes it sway in the breeze.",
        "To mend it, she walks to the nearest torn thread, without jumping from one side to the other.",
        "A new Web card in Settings: \"Clicking tears the web\" (off, clicks pass through without tearing) and \"Threads move\" (off, the web stays still).",
        "Hide during fullscreen apps is more accurate: she no longer disappears when nothing fullscreen is in front.",
        "If Aracne closes because of an error, the next time it asks whether you want to send a report (nothing personal; you can view it before sending and turn the question off).",
        "The settings sliders (size, speed) now show how full they are.",
        "In Plus: choose which monitor the big web goes on, keep the corner web while she weaves the big one, and choose whether the big web is taken down when you come back.",
        "In Plus: in the Atelier, the part tabs (base, colors, eyes...) scroll sideways in narrow windows, with the mouse wheel, by dragging or with the arrow keys.",
      ],
      es: [
        "Una telaraña más real: cuando un hilo se rompe, las dos mitades se encogen, caen y se balancean hasta detenerse, los hilos que perdieron el apoyo ceden, y la rotura suelta unas hebras y un brillo en la seda. Pasar el puntero rápido cerca de la telaraña la hace balancearse con la brisa.",
        "Para repararla, va caminando hasta el hilo roto más cercano, sin saltar de un lado a otro.",
        "Una tarjeta nueva en Ajustes, Telaraña: \"Hacer clic rompe la telaraña\" (desactivada, los clics la atraviesan sin romperla) y \"Los hilos se mueven\" (desactivada, la telaraña se queda quieta).",
        "Ocultar durante apps a pantalla completa es más preciso: ya no desaparece cuando no hay nada a pantalla completa delante.",
        "Si Aracne se cierra por un error, la próxima vez pregunta si quieres enviar un informe (nada personal; puedes verlo antes de enviarlo y desactivar la pregunta).",
        "Las barras de ajuste (tamaño, velocidad) muestran hasta dónde están llenas.",
        "En Plus: elige en qué monitor va la telaraña grande, mantén la telaraña del rincón mientras teje la grande, y elige si la telaraña grande se recoge cuando vuelves.",
        "En Plus: en el Taller, las pestañas de partes (base, colores, ojos...) se desplazan hacia el lado en ventanas estrechas, con la rueda del ratón, arrastrando o con las flechas del teclado.",
      ],
    },
    {
      v: '1.2.3',
      pt: [
        'Os insetos da aba Insetos do Ninho agora se mexem: a mosca dá passinhos e se limpa, a formiga anda e para, o gafanhoto dá pulinhos, a borboleta abre e fecha as asas e os que voam batem as asas de vez em quando. Com os efeitos de animação desligados no Windows, eles ficam parados.',
      ],
      en: [
        'The insects in the Insects tab of the Nest now move: the fly takes little steps and cleans itself, the ant walks and stops, the grasshopper hops, the butterfly opens and closes its wings, and the ones that fly beat their wings now and then. With animation effects turned off in Windows, they stay still.',
      ],
      es: [
        'Los insectos de la pestaña Insectos del Nido ahora se mueven: la mosca da pasitos y se limpia, la hormiga camina y se detiene, el saltamontes da saltitos, la mariposa abre y cierra las alas y los que vuelan baten las alas de vez en cuando. Con los efectos de animación desactivados en Windows, se quedan quietos.',
      ],
    },
    {
      v: '1.2.2',
      pt: [
        'Clique numa medalha da coleção de mudas para vê-la grande, com o dia da troca de pele, o nível a que ela chegou e a cor da pele. As setas passam pelas 7 medalhas da coleção, e dá para abrir pelo teclado também.',
        'Na janelinha das medalhas de coleção das Conquistas, a etiqueta agora diz "Coleção" (antes aparecia "Ouro").',
      ],
      en: [
        'Click a medal in the molt collection to see it up close, with the day of the molt, the level she reached and the color of the skin. The arrows go through the 7 medals of the collection, and it opens from the keyboard too.',
        'In the window of the collection medals in Achievements, the label now says "Collection" (it used to say "Gold").',
      ],
      es: [
        'Haz clic en una medalla de la colección de mudas para verla en grande, con el día de la muda, el nivel al que llegó y el color de la piel. Las flechas recorren las 7 medallas de la colección, y también se abre con el teclado.',
        'En la ventanita de las medallas de colección de Logros, la etiqueta ahora dice "Colección" (antes decía "Oro").',
      ],
    },
    {
      v: '1.2.1',
      pt: [
        'Cada coleção de mudas ganhou uma medalha própria: casulo de seda, gota de âmbar com a pele presa dentro, moeda de prata com a teia gravada, sol de ouro, estrela com a pele virando constelação e, da 6ª coleção em diante, cristais lapidados que mudam de cor a cada coleção.',
        'As medalhas de coleção nas Conquistas usam o mesmo desenho, e o espaço vazio da coleção em andamento já mostra o formato da próxima medalha.',
        'O que a aranha está fazendo, no topo do Ninho, agora cabe numa linha só.',
      ],
      en: [
        'Each molt collection has its own medal now: a silk cocoon, an amber drop with the skin trapped inside, a silver coin with an engraved web, a golden sun, a star where the skin becomes a constellation and, from the 6th collection on, cut crystals that change color with every collection.',
        'The collection medals in Achievements use the same design, and the empty slots of the collection in progress already show the shape of the next medal.',
        'What the spider is doing, at the top of the Nest, now fits on a single line.',
      ],
      es: [
        'Cada colección de mudas tiene ahora su propia medalla: capullo de seda, gota de ámbar con la piel atrapada dentro, moneda de plata con la telaraña grabada, sol de oro, estrella donde la piel se vuelve constelación y, desde la 6.ª colección, cristales tallados que cambian de color en cada colección.',
        'Las medallas de colección en Logros usan el mismo diseño, y los huecos de la colección en curso ya muestran la forma de la próxima medalla.',
        'Lo que está haciendo la araña, arriba del Nido, ahora cabe en una sola línea.',
      ],
    },
    {
      v: '1.2.0',
      pt: [
        'Ninho de cara nova: menu na lateral (dá para encolher), ícones desenhados e tudo mais fácil de achar. Em janela estreita o menu vira uma barra embaixo.',
        'Tema claro e escuro: troque no botão de sol e lua, ou em Ajustes → Sistema. Em "Automático" ele segue o tema do Windows.',
        'Medalhas redesenhadas, com brilho de bronze, prata e ouro. Clique numa medalha para vê-la grande, saber por que ganhou e, nas que vierem daqui em diante, o dia em que ganhou.',
        'Na aba Aranhas, a ficha da aranha escolhida e a barra de tamanho ficam sempre à vista enquanto você rola os visuais.',
        'A aba Novidades virou Ajuda: como ela funciona, o guia completo, fale com a gente e, embaixo, as novidades de cada versão.',
        'No Plus: o Ateliê foi refeito. Cada opção é uma miniatura da aranha, dá para clicar numa parte dela para editar, sortear só uma parte, desfazer e refazer, voltar pelo histórico e soltar uma mosca para vê-la caçar com o visual novo.',
      ],
      en: [
        'The Nest has a new look: a side menu you can collapse, hand-drawn icons and everything easier to find. In a narrow window the menu becomes a bar at the bottom.',
        'Light and dark themes: switch with the sun and moon button, or in Settings → System. "Automatic" follows your Windows theme.',
        'Redesigned medals, with the shine of bronze, silver and gold. Click a medal to see it large, why you earned it and, for the ones you earn from now on, the day you got it.',
        'In the Spiders tab, the card of the spider you picked and the size slider stay in view while you scroll through the looks.',
        'The What’s new tab is now Help: how she works, the full guide, talk to us and, below, what’s new in each version.',
        'In Plus: the Atelier was rebuilt. Every option is a thumbnail of the spider, you can click a part of her to edit it, shuffle just one part, undo and redo, go back through the history and release a fly to watch her hunt in her new look.',
      ],
      es: [
        'El Nido estrena aspecto: menú lateral (se puede plegar), iconos dibujados y todo más fácil de encontrar. En una ventana estrecha el menú pasa a ser una barra abajo.',
        'Tema claro y oscuro: cámbialo con el botón del sol y la luna, o en Ajustes → Sistema. En "Automático" sigue el tema de Windows.',
        'Medallas rediseñadas, con brillo de bronce, plata y oro. Haz clic en una medalla para verla en grande, saber por qué la ganaste y, en las que ganes a partir de ahora, el día en que la conseguiste.',
        'En la pestaña Arañas, la ficha de la araña elegida y la barra de tamaño quedan siempre a la vista mientras recorres los aspectos.',
        'La pestaña Novedades ahora es Ayuda: cómo funciona, la guía completa, habla con nosotros y, abajo, las novedades de cada versión.',
        'En Plus: el Taller se rehízo. Cada opción es una miniatura de la araña, puedes hacer clic en una parte de ella para editarla, sortear solo una parte, deshacer y rehacer, volver por el historial y soltar una mosca para verla cazar con su aspecto nuevo.',
      ],
    },
    {
      v: '1.1.2',
      pt: [
        'Na versão da Microsoft Store: a Plus comprada agora liga sempre que você abre o Aracne, inclusive pelo menu Iniciar e quando o PC liga. Na 1.1.1, em alguns computadores ela continuava desligada mesmo depois da compra.',
      ],
      en: [
        'In the Microsoft Store version: once you buy Plus, it now always turns on when you open Aracne, including from the Start menu and when your PC starts. In 1.1.1 it could stay off on some computers even after buying it.',
      ],
      es: [
        'En la versión de Microsoft Store: la Plus comprada ahora se activa siempre que abres Aracne, también desde el menú Inicio y al encender el PC. En la 1.1.1, en algunos equipos seguía desactivada aunque la hubieras comprado.',
      ],
    },
    {
      v: '1.1.1',
      pt: [
        'Ícone novo: a aranha amarela no meio do salto, com o fio de seda, agora na bandeja, na barra de tarefas, nas janelas e no instalador.',
        'Na versão da Microsoft Store: quem comprou a Plus e não viu ela ligar agora recebe tudo ao abrir o Aracne. Ele confere a compra direto na sua conta Microsoft, e a aba Plus ganhou o botão "Já comprei: conferir de novo".',
      ],
      en: [
        'New icon: the yellow spider mid-jump, with her silk thread, now in the tray, the taskbar, the windows and the installer.',
        'In the Microsoft Store version: if you bought Plus and it didn’t turn on, you now get everything when you open Aracne. She checks the purchase right on your Microsoft account, and the Plus tab has a new "I already bought it: check again" button.',
      ],
      es: [
        'Ícono nuevo: la araña amarilla en pleno salto, con su hilo de seda, ahora en la bandeja, la barra de tareas, las ventanas y el instalador.',
        'En la versión de Microsoft Store: si compraste la Plus y no se activó, ahora recibes todo al abrir Aracne. Comprueba la compra directamente en tu cuenta Microsoft, y la pestaña Plus tiene un botón nuevo, "Ya la compré: comprobar otra vez".',
      ],
    },
    {
      v: '1.1.0',
      pt: [
        'Ela cresce de um jeito mais claro: o XP virou nutrição. Cada inseto vale um tanto (está no Guia de insetos do Ninho), cada nível pede um pouco mais, até um teto, e as medalhas e as brincadeiras com você também alimentam. O Ninho mostra, por exemplo, "Nutrição 2,3 / 5". Ninguém perde nível: ela continua onde estava.',
        'Teia nova de tempos em tempos: ela come a teia velha, fio por fio, e tece outra diferente, de outro tamanho, com outros raios e outra espiral, às vezes em outro canto. Na aba Teia do Ninho, em "Trocar a teia", você escolhe: nunca, a cada poucos dias ou a cada quanto tempo quiser.',
        'Cinco medalhas novas, uma para cada coleção de mudas completa: Fio de seda, Gota de âmbar, Teia de prata, Pele de ouro e Poeira de estrelas. Quem já é Lenda da área de trabalho continua Lenda.',
        'Nas teias com o centro colado na borda da tela, ela agora chega direitinho ao centro para descansar.',
        'Na Plus: chegou o Ateliê, uma aba nova no Ninho para criar o visual da sua aranha. Dá para escolher a cor de cada parte, desenhos no abdômen e na cabeça, o tipo, o tamanho, o formato e a cor dos olhos, presas, bigode, o jeito do corpo e o acabamento, vendo tudo ao vivo. Já vem aberto desde o começo, guarda até 6 modelos (um espaço novo a cada 5 níveis) e cada modelo vira um código para compartilhar.',
        'Na Plus: duas brincadeiras novas com o ponteiro quando o PC fica parado. Ela pode amarrar a seta na seda até virar um casulinho, ou levá-la de ré até a teia e deixá-la presa lá, como uma presa. Às vezes faz as duas coisas. É só mexer o mouse para soltar.',
        'Na Plus: duas medalhas novas para essas brincadeiras, Embrulho pra viagem e Despensa.',
      ],
      en: [
        'Growing up is clearer now: XP became nutrition. Each bug is worth a set amount (see the Bug guide in the Nest), each level asks for a bit more, up to a cap, and medals and playing with you also feed her. The Nest shows, for example, "Nutrition 2.3 / 5". Nobody loses a level: she stays where she was.',
        'A new web now and then: she eats the old web, thread by thread, and weaves a different one, with another size, other spokes and another spiral, sometimes in another corner. In the Web tab of the Nest, under "New web", you choose: never, every few days or as often as you like.',
        'Five new medals, one for each complete molt collection: Silk thread, Amber drop, Silver web, Golden skin and Stardust. Anyone who is already a Desktop legend stays a legend.',
        'On webs whose center sits right at the edge of the screen, she now reaches the center properly to rest.',
        'In Plus: meet the Atelier, a new tab in the Nest to design your spider’s look. Pick the color of each part, patterns on the abdomen and head, the type, size, shape and color of the eyes, fangs, a mustache, the body type and the finish, all live as you go. It’s open right from the start, keeps up to 6 designs (a new slot every 5 levels), and each design becomes a code you can share.',
        'In Plus: two new games with the pointer while the PC is idle. She may wrap the arrow in silk until it becomes a little cocoon, or drag it backwards to her web and leave it stuck there, like prey. Sometimes she does both. Just move the mouse to set it free.',
        'In Plus: two new medals for these games, Wrapped to go and Pantry.',
      ],
      es: [
        'Crecer ahora es más claro: la XP se convirtió en nutrición. Cada insecto vale una cantidad fija (está en la Guía de insectos del Nido), cada nivel pide un poco más, hasta un tope, y las medallas y los juegos contigo también la alimentan. El Nido muestra, por ejemplo, "Nutrición 2,3 / 5". Nadie pierde nivel: se queda donde estaba.',
        'Telaraña nueva de vez en cuando: se come la telaraña vieja, hilo a hilo, y teje otra distinta, de otro tamaño, con otros radios y otra espiral, a veces en otra esquina. En la pestaña Telaraña del Nido, en "Cambiar la telaraña", eliges: nunca, cada pocos días o cada cuánto tiempo quieras.',
        'Cinco medallas nuevas, una por cada colección de mudas completa: Hilo de seda, Gota de ámbar, Telaraña de plata, Piel de oro y Polvo de estrellas. Quien ya es Leyenda del escritorio sigue siendo Leyenda.',
        'En las telarañas con el centro pegado al borde de la pantalla, ahora llega bien al centro para descansar.',
        'En la Plus: llegó el Taller, una pestaña nueva en el Nido para crear el aspecto de tu araña. Puedes elegir el color de cada parte, dibujos en el abdomen y la cabeza, el tipo, el tamaño, la forma y el color de los ojos, colmillos, bigote, el tipo de cuerpo y el acabado, viéndolo todo en vivo. Está abierto desde el principio, guarda hasta 6 diseños (un espacio nuevo cada 5 niveles) y cada diseño se convierte en un código para compartir.',
        'En la Plus: dos juegos nuevos con el puntero cuando la PC está quieta. Puede atar la flecha con seda hasta que quede como un capullito, o llevarla de espaldas hasta su telaraña y dejarla atrapada allí, como una presa. A veces hace las dos cosas. Basta con mover el mouse para soltarla.',
        'En la Plus: dos medallas nuevas para estos juegos, Envuelto para llevar y Despensa.',
      ],
    },
    {
      v: '1.0.3',
      pt: [
        'Chegou o Aracne Plus! Na versão da Microsoft Store, ele se compra dentro do app, na aba Plus do Ninho, com preço de lançamento por tempo limitado. É compra única, sem assinatura, e a versão grátis continua completa.',
        'Na versão da Microsoft Store, as aranhas, os insetos e as medalhas da Plus aparecem nas galerias como casulos em segredo, para você saber o que ainda dá para descobrir.',
        'Na versão baixada do GitHub, a aba Plus agora tem um botão que leva direto à página do Aracne na Microsoft Store.',
      ],
      en: [
        'Aracne Plus is here! In the Microsoft Store version, you can buy it right inside the app, in the Plus tab of the Nest, at a launch price for a limited time. It’s a one-time purchase, no subscription, and the free version stays complete.',
        'In the Microsoft Store version, the Plus spiders, bugs and medals show up in the galleries as secret cocoons, so you know what is still out there to discover.',
        'In the version downloaded from GitHub, the Plus tab now has a button that takes you straight to the Aracne page on the Microsoft Store.',
      ],
      es: [
        '¡Llegó Aracne Plus! En la versión de Microsoft Store se compra dentro de la app, en la pestaña Plus del Nido, con precio de lanzamiento por tiempo limitado. Es compra única, sin suscripción, y la versión gratis sigue completa.',
        'En la versión de Microsoft Store, las arañas, los insectos y las medallas de la Plus aparecen en las galerías como capullos secretos, para que sepas lo que todavía queda por descubrir.',
        'En la versión descargada de GitHub, la pestaña Plus ahora tiene un botón que lleva directo a la página de Aracne en Microsoft Store.',
      ],
      acao: { tab: 'plus', rotulo: { pt: 'Ver o Aracne Plus', en: 'See Aracne Plus', es: 'Ver Aracne Plus' } },
    },
    {
      v: '1.0.2',
      pt: [
        "Agora em espanhol! Escolha o idioma no menu da bandeja, em Idioma (ou deixe no automático, que segue o idioma do Windows).",
        "Na versão da Microsoft Store, o Ninho avisa quando sai uma versão nova, com um botão que leva direto à atualização.",
      ],
      en: [
        "Now in Spanish! Pick the language in the tray menu, under Language (or leave it on automatic, which follows your Windows language).",
        "In the Microsoft Store version, the Nest lets you know when a new version is out, with a button that takes you straight to the update.",
      ],
      es: [
        "¡Ahora en español! Elige el idioma en el menú de la bandeja, en Idioma (o déjalo en automático, que sigue el idioma de Windows).",
        "En la versión de Microsoft Store, el Nido avisa cuando sale una versión nueva, con un botón que lleva directo a la actualización.",
      ],
    },
    {
      v: '1.0.1',
      pt: [
        'Aba nova no Ninho: Teia. Escolha onde ela tece e o desenho (orbicular, de canto ou irregular), com miniaturas que mostram a teia sendo tecida.',
        'Duas aranhas tecelãs novas para conquistar: a cruzeira, com a cruz de pontinhos brancos no abdômen, e a caseira, a aranha de teia irregular que mora nos cantos da casa.',
        'Na Plus: mais quatro tecelãs (a argiope, a prateada de folha, a de funil e uma raríssima que traz a seda dourada) e mais teias: nove desenhos, a teia surpresa, teias gigantes enquanto o PC descansa (ela recolhe a seda quando você volta), orvalho de manhã e seda dourada para conquistar.',
        'Clicar no ícone da bandeja (com o botão esquerdo ou o direito) agora abre o menu; ela não some mais sem querer. Para esconder: item do menu ou Ctrl+Alt+Shift+S.',
        'O tamanho da aranha agora se ajusta na aba Aranhas do Ninho.',
      ],
      en: [
        'New Nest tab: Web. Choose where she weaves and the design (orb, corner or tangle), with thumbnails that show the web being woven.',
        'Two new weaver spiders to earn: the cross orb-weaver, with a cross of white dots on her abdomen, and the house cobweb spider, the tangle-web spider that lives in the corners of the house.',
        'In Plus: four more weavers (the argiope, the silver leaf spider, the funnel-web weaver and an ultra-rare one that brings golden silk) and more webs: nine designs, the surprise web, giant webs while the PC rests (she takes the silk back when you return), morning dew and golden silk to earn.',
        'Clicking the tray icon (left or right button) now opens the menu, so she no longer disappears by accident. To hide her: the menu item or Ctrl+Alt+Shift+S.',
        'Her size is now set in the Spiders tab of the Nest.',
      ],
      es: [
        "Pestaña nueva en el Nido: Telaraña. Elige dónde teje y el diseño (orbicular, de esquina o irregular), con miniaturas que muestran la telaraña mientras se teje.",
        "Dos arañas tejedoras nuevas para conseguir: la araña de jardín, con la cruz de puntitos blancos en el abdomen, y la araña casera, la de telaraña irregular que vive en los rincones de la casa.",
        "En la Plus: cuatro tejedoras más (la argiope, la plateada de hoja, la de embudo y una rarísima que trae la seda dorada) y más telarañas: nueve diseños, la telaraña sorpresa, telarañas gigantes mientras la PC descansa (recoge la seda cuando vuelves), rocío por la mañana y seda dorada para conseguir.",
        "Hacer clic en el ícono de la bandeja (con el botón izquierdo o el derecho) ahora abre el menú; ya no desaparece sin querer. Para ocultarla: la opción del menú o Ctrl+Alt+Shift+S.",
        "El tamaño de la araña ahora se ajusta en la pestaña Arañas del Nido.",
      ],
    },
    {
      v: '1.0.0',
      pt: [
        'Versão 1.0! O Aracne continua grátis, sem anúncios e sem prazo. E agora existe também o Aracne Plus, um extra opcional na Microsoft Store, de compra única.',
        'Inseto raro novo: a cigarra, que canta pousada e se distrai enquanto canta. Hora do bote! E medalhas novas para caçar.',
        'Na Plus: aranhas e insetos raríssimos (o visual é segredo até você encontrar), andar por todos os monitores, manter o PC acordado e soltar um inseto quando quiser.',
        'Quem já usava o Aracne antes da 1.0 e tinha a aranha-pavão, o vaga-lume, a libélula ou esses ajustes continua com eles na versão da Microsoft Store, sem pagar nada, e ganha a medalha Fundadora.',
        'A política de privacidade está no site: o Aracne não coleta nem envia dados pessoais.',
      ],
      en: [
        'Version 1.0! Aracne stays free, with no ads and no time limit. And now there is also Aracne Plus, an optional one-time extra on the Microsoft Store.',
        'New rare bug: the cicada, which sings while perched and gets distracted singing. Pounce time! Plus new medals to hunt.',
        'In Plus: ultra-rare spiders and bugs (their looks stay secret until you find them), roaming across all monitors, keeping the PC awake and releasing a bug whenever you like.',
        'If you used Aracne before 1.0 and had the peacock spider, the firefly, the dragonfly or those settings, you keep them in the Microsoft Store version at no cost, plus the Founder medal.',
        'The privacy policy is on the website: Aracne does not collect or send personal data.',
      ],
      es: [
        "¡Versión 1.0! Aracne sigue siendo gratis, sin anuncios y sin límite de tiempo. Y ahora también existe Aracne Plus, un extra opcional en Microsoft Store, de compra única.",
        "Insecto raro nuevo: la cigarra, que canta posada y se distrae mientras canta. ¡Hora del salto! Y medallas nuevas para cazar.",
        "En la Plus: arañas e insectos rarísimos (su aspecto es secreto hasta que los encuentras), andar por todos los monitores, mantener la PC despierta y soltar un insecto cuando quieras.",
        "Quien ya usaba Aracne antes de la 1.0 y tenía la araña pavo real, la luciérnaga, la libélula o esos ajustes los conserva en la versión de Microsoft Store, sin pagar nada, y gana la medalla Fundadora.",
        "La política de privacidad está en el sitio: Aracne no recoge ni envía datos personales.",
      ],
    },
    {
      v: '0.4.4',
      pt: ['Atualização por baixo dos panos: o Aracne agora roda sobre uma versão mais nova do Electron (45.6.1), com correções de segurança e estabilidade. Nada muda no jeito dela.'],
      en: ['Under-the-hood update: Aracne now runs on a newer Electron (45.6.1), with security and stability fixes. Nothing changes in how she behaves.'],
      es: [
        "Actualización interna: Aracne ahora funciona sobre una versión más nueva de Electron (45.6.1), con arreglos de seguridad y estabilidad. Nada cambia en su forma de ser.",
      ],
    },
    {
      v: '0.4.3',
      pt: ['As fotos voltam a mostrar a sua tela de verdade mesmo com “Esconder de prints e gravações de tela” ligado: a aranha (e a teia e os insetos) entram desenhados por cima, e ela continua fora de prints e gravações.'],
      en: ['Photos show your real screen again even with “Hide from screenshots and screen recordings” on: the spider (plus her web and bugs) is drawn on top, and she still stays out of screenshots and recordings.'],
      es: [
        "Las fotos vuelven a mostrar tu pantalla real incluso con “Ocultar de capturas y grabaciones de pantalla” activado: la araña (y la telaraña y los insectos) se dibujan encima, y ella sigue fuera de capturas y grabaciones.",
      ],
    },
    {
      v: '0.4.2',
      pt: [
        'Tamanho do seu jeito: em Ajustes, uma barra vai da nova Minúscula (metade da Média) até a Gigante. Perto das marcas ela gruda; entre elas, vale qualquer tamanho. A aranha muda na tela enquanto você arrasta.',
        'Quem já usava continua do mesmo tamanho. O menu da bandeja também ganhou a Minúscula.',
      ],
      en: [
        'Size your way: in Settings, a slider goes from the new Tiny (half of Medium) up to Giant. It snaps to the marks; in between, any size works. The spider changes on screen as you drag.',
        'Existing users keep their current size. The tray menu also got Tiny.',
      ],
      es: [
        "Tamaño a tu gusto: en Ajustes, una barra va desde la nueva Diminuta (la mitad de la Mediana) hasta la Gigante. Cerca de las marcas se ajusta sola; entre ellas, vale cualquier tamaño. La araña cambia en pantalla mientras arrastras.",
        "Quien ya la usaba conserva el mismo tamaño. El menú de la bandeja también ganó la Diminuta.",
      ],
    },
    {
      v: '0.4.1',
      pt: [
        'O fio de seda que ela solta ao pular (e ao fugir) agora fica o dobro do tempo à vista.',
        'O menu “Testes” saiu da bandeja (ele era só para desenvolvimento).',
      ],
      en: [
        'The silk thread she leaves when jumping (and fleeing) now stays visible twice as long.',
        'The “Tests” menu is gone from the tray (it was only meant for development).',
      ],
      es: [
        "El hilo de seda que suelta al saltar (y al huir) ahora queda a la vista el doble de tiempo.",
        "El menú “Pruebas” salió de la bandeja (era solo para desarrollo).",
      ],
    },
    {
      v: '0.4.0',
      pt: [
        'Movimento bem mais realista: dá para ver cada perna subir e pousar, ela gira dando passinhos (sem estalar de uma vez) e tudo ficou mais fluido, inclusive em monitores de 75 a 165 Hz.',
        'Mais atenta a você: vira para olhar o ponteiro de longe (e vai se acostumando com ele), percebe quando ele vem rápido na direção dela e, quando você volta ao PC, se vira para ver.',
        'Parada, fica quieta como as de verdade, mas de vez em quando limpa os olhos com os palpos, passa uma perna pelas quelíceras ou dá uma tremidinha no abdômen.',
        'Pegue e solte: ela sai com o embalo e desce presa num fio de seda. Com o ponteiro parado em cima dela, ergue as pernas da frente e recua encarando. Ao trocar de janela, só se encolhe (não foge mais à toa).',
        'Insetos mais vivos: cada um voa do seu jeito (a mosca em retas e curvas bruscas, o mosquito pairando, a mariposa aos trancos), pousa desacelerando, anda, se limpa e foge para longe dela.',
        'Teia de verdade: só gruda quem encosta num fio, o inseto preso se debate e cansa (os grandes às vezes rasgam e escapam) e a teia afunda com o peso. Depois da troca de pele, ela fica clarinha e escurece aos poucos.',
      ],
      en: [
        'Much more realistic movement: you can see each leg lift and land, she turns in little steps (no more snapping around) and everything is smoother, including on 75 to 165 Hz monitors.',
        'More aware of you: she turns to watch the pointer from far away (and gets used to it over time), notices when it rushes at her and, when you come back to the PC, turns to look.',
        'When still, she stays quiet like real ones, but now and then she wipes her eyes with her palps, pulls a leg through her fangs or gives her abdomen a little twitch.',
        'Pick her up and let go: she keeps the swing and lowers herself on a silk thread. Park the pointer on her and she raises her front legs and backs off, facing you. Switching windows now just makes her crouch (no more running off for nothing).',
        'Livelier bugs: each one flies its own way (the fly in short dashes with sharp turns, the mosquito hovering, the moth in jerks), lands by slowing down, walks, cleans itself and flees from her.',
        'A real web: only bugs that touch a thread get stuck, trapped bugs struggle and tire out (big ones sometimes tear free) and the web sags under the weight. After molting, she is pale and slowly darkens.',
      ],
      es: [
        "Movimiento mucho más realista: se ve cada pata subir y apoyarse, gira dando pasitos (sin girar de golpe) y todo es más fluido, también en monitores de 75 a 165 Hz.",
        "Más atenta a ti: se gira para mirar el puntero desde lejos (y se va acostumbrando a él), nota cuando viene rápido hacia ella y, cuando vuelves a la PC, se gira para verte.",
        "Quieta, se queda tranquila como las de verdad, pero de vez en cuando se limpia los ojos con los palpos, se pasa una pata por los quelíceros o da un temblorcito con el abdomen.",
        "Agárrala y suéltala: sale con el impulso y baja colgada de un hilo de seda. Con el puntero quieto encima de ella, levanta las patas delanteras y retrocede mirándote. Al cambiar de ventana, solo se encoge (ya no huye porque sí).",
        "Insectos más vivos: cada uno vuela a su manera (la mosca en rectas y giros bruscos, el mosquito flotando, la polilla a tirones), se posa frenando, camina, se limpia y huye de ella.",
        "Telaraña de verdad: solo se pega quien toca un hilo, el insecto atrapado forcejea y se cansa (los grandes a veces la rompen y escapan) y la telaraña se hunde con el peso. Después de mudar de piel, queda clarita y se oscurece poco a poco.",
      ],
    },
    {
      v: '0.3.7',
      pt: [
        'Mais leve: a aranha agora percebe a tela de um jeito novo e usa bem menos memória (cerca de 100 MB a menos) sem travar o ponteiro.',
        'Instalações novas já vêm mostrando a aranha só no monitor principal e iniciando com o Windows (dá para mudar nos Ajustes).',
      ],
      en: [
        'Lighter: the spider now senses the screen in a new way and uses much less memory (about 100 MB less) without slowing the pointer.',
        'New installs now show the spider only on the main monitor and start with Windows (you can change both in Settings).',
      ],
      es: [
        "Más liviana: la araña ahora percibe la pantalla de una forma nueva y usa mucha menos memoria (unos 100 MB menos) sin trabar el puntero.",
        "Las instalaciones nuevas muestran la araña solo en el monitor principal e inician con Windows (se puede cambiar en Ajustes).",
      ],
    },
    {
      v: '0.3.6',
      pt: ['Monitores: agora dá para escolher qualquer um, até só o segundo monitor, sem precisar incluir o principal.'],
      en: ['Monitors: you can now pick any of them, even just the second one, without having to include the main monitor.'],
      es: [
        "Monitores: ahora puedes elegir cualquiera, incluso solo el segundo monitor, sin tener que incluir el principal.",
      ],
    },
    {
      v: '0.3.5',
      pt: ['Ajustes de texto no Ninho (explicação do “Manter o PC acordado”).'],
      en: ['Text tweaks in the Nest (the “Keep the PC awake” explanation).'],
      es: [
        "Ajustes de texto en el Nido (la explicación de “Mantener la PC despierta”).",
      ],
    },
    {
      v: '0.3.4',
      pt: [
        'Novo: “Manter o PC acordado”. Ligue em Ajustes e a aranha não deixa a tela bloquear (e quando ela pega o ponteiro, isso conta como atividade). Vem desligado.',
        'A aba Ajustes do Ninho agora tem todos os ajustes do menu da bandeja, organizados por grupo.',
      ],
      en: [
        'New: “Keep the PC awake”. Turn it on in Settings and the spider stops the screen from locking (and when she grabs the pointer, that counts as activity). Off by default.',
        'The Nest Settings tab now has every option from the tray menu, organized in groups.',
      ],
      es: [
        "Nuevo: “Mantener la PC despierta”. Actívalo en Ajustes y la araña no deja que la pantalla se bloquee (y cuando atrapa el puntero, eso cuenta como actividad). Viene desactivado.",
        "La pestaña Ajustes del Nido ahora tiene todas las opciones del menú de la bandeja, organizadas por grupo.",
      ],
    },
    {
      v: '0.3.3',
      pt: [
        'Cada espécie de aranha agora tem seu temperamento: calma, curiosa, tímida, agitada, corajosa, brava, exibida, dançarina… e isso muda o jeito dela se comportar.',
        'O temperamento aparece no Resumo do Ninho e na vitrine das Aranhas.',
      ],
      en: [
        'Each spider species now has its own temperament: calm, curious, shy, restless, brave, fierce, show-off, dancer… and it changes how she behaves.',
        'The temperament shows in the Nest Overview and in the Spiders showcase.',
      ],
      es: [
        "Cada especie de araña ahora tiene su temperamento: tranquila, curiosa, tímida, inquieta, valiente, brava, presumida, bailarina… y eso cambia su forma de comportarse.",
        "El temperamento aparece en el Resumen del Nido y en la vitrina de Arañas.",
      ],
    },
    {
      v: '0.3.2',
      pt: [
        'Ninho novo: mais largo, com abas (Resumo, Conquistas, Aranhas, Insetos, Mudas, Álbum, Ajustes e Novidades) e sem precisar rolar tanto.',
        'Aranhas com vitrine: veja cada visual se mexendo antes de escolher.',
        'Sem spoilers: conquistas, visuais e insetos só aparecem depois de descobertos.',
        'Clicar no aviso do Windows abre o Ninho direto na medalha, no visual ou no inseto novo, com destaque.',
        'Insetos redesenhados, bem mais realistas.',
        'Esta janela de novidades a cada atualização.',
      ],
      en: [
        'New Nest: wider, with tabs (Overview, Achievements, Spiders, Bugs, Molts, Album, Settings and What’s new) and much less scrolling.',
        'Spider showcase: see each look moving before you pick it.',
        'No spoilers: achievements, looks and bugs only show up once discovered.',
        'Clicking a Windows notice opens the Nest right on the new medal, look or bug, highlighted.',
        'Redrawn bugs, much more realistic.',
        'This what’s-new window after every update.',
      ],
      es: [
        "Nido nuevo: más ancho, con pestañas (Resumen, Logros, Arañas, Insectos, Mudas, Álbum, Ajustes y Novedades) y sin tener que desplazarse tanto.",
        "Vitrina de arañas: mira cada aspecto en movimiento antes de elegirlo.",
        "Sin spoilers: logros, aspectos e insectos solo aparecen después de descubiertos.",
        "Hacer clic en el aviso de Windows abre el Nido directo en la medalla, el aspecto o el insecto nuevo, resaltado.",
        "Insectos redibujados, mucho más realistas.",
        "Esta ventana de novedades en cada actualización.",
      ],
    },
    {
      v: '0.3.1',
      pt: [
        'Conquistas com medalhas de bronze, prata e ouro, algumas secretas, e a medalha mestra para quem ganhar todas.',
        'Visuais com raridade: os raros se ganham por metas ou por sorte numa troca de pele.',
        'Nível mais lento, com o XP à vista no Ninho, na caixinha de status e no menu.',
      ],
      en: [
        'Achievements with bronze, silver and gold medals, some secret, plus the master medal for earning them all.',
        'Looks with rarity: rare ones are earned through goals or by luck at a molt.',
        'Slower leveling, with XP shown in the Nest, the status box and the menu.',
      ],
      es: [
        "Logros con medallas de bronce, plata y oro, algunos secretos, y la medalla maestra para quien las consiga todas.",
        "Aspectos con rareza: los raros se ganan con metas o por suerte en una muda de piel.",
        "Nivel más lento, con la XP a la vista en el Nido, en el cuadro de información y en el menú.",
      ],
    },
    {
      v: '0.3.0',
      pt: ['8 visuais novos de aranha e 7 insetos novos (formiga que anda, gafanhoto que pula, libélula que para no ar…).'],
      en: ['8 new spider looks and 7 new bugs (walking ants, hopping grasshoppers, hovering dragonflies…).'],
      es: [
        "8 aspectos nuevos de araña y 7 insectos nuevos (hormiga que camina, saltamontes que salta, libélula que se queda quieta en el aire…).",
      ],
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = NOVIDADES;
  else root.NOVIDADES = NOVIDADES;
})(typeof window !== 'undefined' ? window : this);
