// Novidades de cada versão (aparecem no Ninho depois de atualizar). A mais nova primeiro.
(function (root) {
  const NOVIDADES = [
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
