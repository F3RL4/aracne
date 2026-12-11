// Novidades de cada versão (aparecem no Ninho depois de atualizar). A mais nova primeiro.
(function (root) {
  const NOVIDADES = [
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
        'In Plus: four more weavers (the argiope, the silver leaf spider, the funnel-web weaver and a very rare one that brings golden silk) and more webs: nine designs, the surprise web, giant webs while the PC rests (she takes the silk back when you return), morning dew and golden silk to earn.',
        'Clicking the tray icon (left or right button) now opens the menu, so she no longer disappears by accident. To hide her: the menu item or Ctrl+Alt+Shift+S.',
        'Her size is now set in the Spiders tab of the Nest.',
      ],
    },
    {
      v: '1.0.0',
      pt: [
        'Versão 1.0! A Aracne continua grátis, sem anúncios e sem prazo. E agora existe também a Aracne Plus, um extra opcional na Microsoft Store, de compra única.',
        'Inseto raro novo: a cigarra, que canta pousada e se distrai enquanto canta. Hora do bote! E medalhas novas para caçar.',
        'Na Plus: aranhas e insetos raríssimos (o visual é segredo até você encontrar), andar por todos os monitores, manter o PC acordado e soltar um inseto quando quiser.',
        'Quem já usava a Aracne antes da 1.0 e tinha a aranha-pavão, o vaga-lume, a libélula ou esses ajustes continua com eles na versão da Microsoft Store, sem pagar nada, e ganha a medalha Fundadora.',
        'A política de privacidade está no site: a Aracne não coleta nem envia dados pessoais.',
      ],
      en: [
        'Version 1.0! Aracne stays free, with no ads and no time limit. And now there is also Aracne Plus, an optional one-time extra on the Microsoft Store.',
        'New rare bug: the cicada, which sings while perched and gets distracted singing. Pounce time! Plus new medals to hunt.',
        'In Plus: ultra-rare spiders and bugs (their looks stay secret until you find them), roaming across all monitors, keeping the PC awake and releasing a bug whenever you like.',
        'If you used Aracne before 1.0 and had the peacock spider, the firefly, the dragonfly or those settings, you keep them in the Microsoft Store version at no cost, plus the Founder medal.',
        'The privacy policy is on the website: Aracne does not collect or send personal data.',
      ],
    },
    {
      v: '0.4.4',
      pt: ['Atualização por baixo dos panos: o Aracne agora roda sobre uma versão mais nova do Electron (45.6.1), com correções de segurança e estabilidade. Nada muda no jeito dela.'],
      en: ['Under-the-hood update: Aracne now runs on a newer Electron (45.6.1), with security and stability fixes. Nothing changes in how she behaves.'],
    },
    {
      v: '0.4.3',
      pt: ['As fotos voltam a mostrar a sua tela de verdade mesmo com “Esconder de prints e gravações de tela” ligado: a aranha (e a teia e os insetos) entram desenhados por cima, e ela continua fora de prints e gravações.'],
      en: ['Photos show your real screen again even with “Hide from screenshots and screen recordings” on: the spider (plus her web and bugs) is drawn on top, and she still stays out of screenshots and recordings.'],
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
    },
    {
      v: '0.3.6',
      pt: ['Monitores: agora dá para escolher qualquer um, até só o segundo monitor, sem precisar incluir o principal.'],
      en: ['Monitors: you can now pick any of them, even just the second one, without having to include the main monitor.'],
    },
    {
      v: '0.3.5',
      pt: ['Ajustes de texto no Ninho (explicação do “Manter o PC acordado”).'],
      en: ['Text tweaks in the Nest (the “Keep the PC awake” explanation).'],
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
    },
    {
      v: '0.3.0',
      pt: ['8 visuais novos de aranha e 7 insetos novos (formiga que anda, gafanhoto que pula, libélula que para no ar…).'],
      en: ['8 new spider looks and 7 new bugs (walking ants, hopping grasshoppers, hovering dragonflies…).'],
    },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = NOVIDADES;
  else root.NOVIDADES = NOVIDADES;
})(typeof window !== 'undefined' ? window : this);
