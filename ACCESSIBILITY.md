# Accessibility · Acessibilidade

**English** · [Português](#português)

Aracne puts a little jumping spider, Ferlinha, on your Windows desktop. She is made to be seen and to
move, so some barriers come with the idea itself. Still, we want everyone who wants her around to be
able to see her, control her and pause her whenever they need, including people who:

- Use a screen reader, a magnifier or only the keyboard
- Use eye tracking, head tracking, dwell clicking or voice control
- Are sensitive to motion or to sudden movement
- Need a larger pointer or more contrast

This page covers what already helps, the barriers we know about, how to report a new one and how we
work on accessibility. It also applies to the [online demo](https://f3rl4.github.io/aracne/renderer/).

## What already helps

The settings below are in the tray menu (the spider icon next to the clock) and in the Nest → **Settings**.

### Using her without a mouse

- `Ctrl+Alt+Shift+S` hides and shows her; `Ctrl+Alt+Shift+Q` quits.
- The tray menu is a standard Windows menu, so it works with the arrow keys and with screen readers.
  To reach it from the keyboard, press `Win+B`, move to the Aracne icon with the arrow keys (it may be
  under "Show hidden icons") and press `Shift+F10` or the Menu key. **Open the Nest** is at the top.
- The tray icon is a yellow spider on a black tile, so it stays easy to spot on light and dark taskbars.
- The Nest is made of standard buttons, checkboxes and lists: its tabs and every setting work with
  `Tab`, the arrow keys and `Space`. `Esc` closes photos and pop-ups. Medals open with `Enter`, and
  the arrow keys move from one medal to the next.
- The Nest has a light and a dark theme (the sun and moon button, or Settings → System); "Automatic"
  follows the Windows theme. With animation effects turned off in Windows, the Nest doesn't animate.
- The windows she lives in never take keyboard focus and don't appear in the taskbar. Clicks pass
  through her web and the bugs; only her body catches the mouse.

### Less motion, fewer surprises

- **Hide for** hides everything (her, the web and the bugs) for anywhere from 10 minutes to 2 hours.
- **Hide during fullscreen apps and presentations** is on by default.
- Turn off **Hunt the mouse cursor** so she doesn't pounce on your pointer, and **Notice changes on
  screen** and **Notice keyboard and clicks** so she doesn't react to what changes on the screen or to
  your typing and clicking.
- Now and then she eats her old web, thread by thread, and weaves a new one, sometimes in another
  corner, which means a few minutes of movement. To keep the same web, set Nest → Web → **New web** to
  **Never**.
- When a thread tears, its loose ends fall and swing for a few seconds, and moving the pointer fast near
  her web makes it sway. To keep the web still, turn off Nest → Settings → Web → **Threads move**. To
  stop clicks from tearing it at all, turn off **Clicking tears the web** in the same place.
- If Aracne closed because of an error, the next time it opens it asks once, in a standard Windows
  dialog, whether to send a report. It waits until no fullscreen app is open, and **Don't ask again**
  turns it off.
- She makes no sound, and nothing flashes fast.

### Seeing her better

- **Size** goes from Tiny (50%) to Giant (200%): tray menu → **Size**, or Nest → Spiders tab.
- On dark wallpapers the black default look can be hard to see. The **Gray wall jumper** and the
  **Striped jumper**, available from the start, are lighter: tray menu → **Species**, or the Nest's
  Spiders tab.
- **Show info box** writes what she is doing just below her. The Nest shows the same text under her name.
- In Aracne Plus, the Nest's **Atelier** tab lets you pick the color of each part of her, so you can
  make her stand out on your wallpaper (for example, a light body on a dark background).

### Your pointer

**Play with the pointer when the PC is idle** is on by default. After the PC sits idle (2 minutes,
unless you change it), she walks to your pointer, bites the tip of the arrow and drags it around. While
she holds it, the Windows pointer is hidden and she carries an arrow drawn by the app. Move the mouse
and she lets go at once, and your own pointer comes back.

In Aracne Plus she has two more games, with the same rules: she may wrap the arrow in silk where it
is, or drag it all the way to her web and leave it stuck there for a few minutes. Moving the mouse sets
it free at once (if it was stuck in her web, a few threads tear and she mends them later).

If you use eye tracking, head tracking, dwell clicking or anything else that depends on where the
pointer rests, turn this off: tray menu → **Play with the pointer when the PC is idle** → uncheck
**On**, or Nest → Settings → Behavior.

## Known barriers

- **What she does is only visual.** Screen readers don't announce it. The closest thing is the text
  under her name in the Nest, which updates every 2 seconds but isn't read out on its own. The tray
  icon's tooltip has her name, level and how many bugs she has eaten.
- **Aracne doesn't follow the "Animation effects" setting in Windows.** She keeps moving when it's
  off, and bugs show up on their own every few minutes and fly across the screen, with no switch to
  stop them yet. Hiding her is the way to pause everything.
- **In Aracne Plus, the Atelier is easier with a mouse:** its options are buttons, but clicking a part
  of her on the stage to edit it only works with the pointer (the same groups are in the row of buttons).
- **Some parts of the Nest need a mouse:** picking a look in the Spiders tab (tray menu → **Species**
  works from the keyboard), opening a photo in the album, and the details of
  each day in the calendar and of where her nutrition comes from (on the bar under her name), which only
  show on hover. The online guide explains nutrition in text. The calendar shows time together with shades of
  color only.
- **The size slider reads out numbers from 0 to 1000** to screen readers instead of the size. The
  marks under it (Tiny to Giant) are buttons and read fine.
- **In Aracne Plus, two ultra-rare spiders are harder to follow:** one fades until only her eyes show when
  she stays still, and another swings across the screen on a thread. Choosing a different look in the
  Nest avoids both.
- **The text in the Nest is small** (mostly 12 to 15 px) and there's no zoom. It follows the display scale
  in Windows (Settings → System → Display → Scale).
- **The arrow she carries is always the standard size**, even if you use a larger pointer.
- **In Aracne Plus, she may leave your pointer far from where you left it**, in the corner of the screen
  where her web is. Turning off the pointer games avoids this.
- **Not tested with contrast themes.** The spider, the web, the bugs and the pictures in the Nest are
  drawn in code with their own colors, so a contrast theme doesn't change them.
- **No formal audit yet.** Aracne hasn't been checked against a standard such as WCAG, so there may be
  barriers we don't know about.

## Reporting a barrier

If something in Aracne is hard or impossible for you to use, please tell us. You don't need to tell us
about any disability.

[Open an accessibility issue](https://github.com/F3RL4/aracne/issues/new?template=accessibility.yml),
in English or Portuguese, and include what you can:

- What you were trying to do, and what happened instead
- The Aracne version (at the bottom of the tray menu)
- Your Windows version and any assistive technology you use, with its version
- Windows settings that may matter, such as display scale, contrast theme, pointer size or animation effects
- A screenshot or recording, if you're comfortable sharing one

Reports get the `accessibility` label, so
[they're easy to find](https://github.com/F3RL4/aracne/issues?q=is%3Aissue%20state%3Aopen%20label%3Aaccessibility).
If there's a workaround, we'll share it in the issue. Aracne has a single maintainer, so we can't
promise when a fix will ship.

## Supported environments

- Windows 10 and 11.
- English, Portuguese and Spanish: Aracne follows the Windows language, or you can pick one in the tray menu
  (**Language**).
- The online demo shows the same spider in a web browser and has the same barriers.

## How we work on accessibility

These priorities guide both the maintainer and contributions:

- **She can always be paused.** Anything that moves the pointer, reacts to the screen or may startle
  gets its own switch, and hiding her stops everything.
- **Settings within reach of the keyboard.** New controls in the Nest are real buttons and form
  fields, with a label in every language (`i18n.js`).
- **No fast flashing.** Nothing flashes more than 3 times per second.
- **Color is never the only signal** in new screens (the calendar above is a known exception).

Pull requests that change her behavior or the Nest should say how they affect these points.

### Ownership

Edimar Ferla ([@F3RL4](https://github.com/F3RL4)) maintains Aracne and this document, and reviews it
whenever a release changes how she behaves or the Nest.

Last reviewed: December 2026 (version 1.2.4).

---

## Português

O Aracne coloca uma pequena aranha papa-moscas, a Ferlinha, na área de trabalho do Windows. Ela foi
feita para ser vista e para se mexer, então algumas barreiras vêm da própria ideia. Mesmo assim,
queremos que todo mundo que quiser a companhia dela consiga vê-la, controlá-la e pausá-la quando
precisar, inclusive quem:

- Usa leitor de tela, lupa ou só o teclado
- Usa rastreamento ocular, controle pela cabeça, clique por permanência ou controle por voz
- É sensível a movimento ou a movimentos bruscos
- Precisa de um ponteiro maior ou de mais contraste

Esta página conta o que já ajuda, as barreiras que conhecemos, como reportar uma nova e como cuidamos
da acessibilidade. Ela vale também para a [demo online](https://f3rl4.github.io/aracne/renderer/).

## O que já ajuda

Os ajustes abaixo ficam no menu da bandeja (o ícone da aranha perto do relógio) e no Ninho → **Ajustes**.

### Sem mouse

- `Ctrl+Alt+Shift+S` esconde e mostra a aranha; `Ctrl+Alt+Shift+Q` fecha o app.
- O menu da bandeja é um menu comum do Windows: funciona com as setas e com leitores de tela. Para
  chegar nele pelo teclado, aperte `Win+B`, vá até o ícone do Aracne com as setas (ele pode estar em
  "Mostrar ícones ocultos") e aperte `Shift+F10` ou a tecla de Menu. **Abrir o Ninho** fica no topo.
- O ícone da bandeja é uma aranha amarela num quadrado preto, fácil de achar na barra clara e na escura.
- O Ninho é feito de botões, caixas de seleção e listas comuns: as abas e todos os ajustes funcionam
  com `Tab`, as setas e `Espaço`. `Esc` fecha fotos e janelinhas. As medalhas abrem com `Enter`, e
  as setas passam de uma medalha para a outra.
- O Ninho tem tema claro e escuro (botão de sol e lua, ou Ajustes → Sistema); "Automático" segue o
  tema do Windows. Com os efeitos de animação desligados no Windows, o Ninho não anima.
- As janelas onde ela vive nunca pegam o foco do teclado e não aparecem na barra de tarefas. O clique
  atravessa a teia e os insetos; só o corpo dela pega o mouse.

### Menos movimento, menos sustos

- **Esconder por** esconde tudo (ela, a teia e os insetos) de 10 minutos a 2 horas.
- **Esconder durante apps em tela cheia e apresentações** vem ligado.
- Desligue **Caçar o cursor do mouse** para ela não pular no ponteiro, e **Perceber mudanças na tela**
  e **Perceber teclado e cliques** para ela não reagir ao que muda na tela nem ao que você digita e
  clica.
- De tempos em tempos ela come a teia velha, fio por fio, e tece outra, às vezes em outro canto, o que
  são alguns minutos de movimento. Para ficar sempre com a mesma teia, use Ninho → Teia → **Trocar a
  teia** → **Nunca**.
- Quando um fio rasga, as pontas soltas caem e balançam por alguns segundos, e mexer o ponteiro rápido
  perto da teia faz ela balançar. Para a teia ficar parada, desligue Ninho → Ajustes → Teia → **Fios se
  mexem**. Para os cliques não rasgarem a teia, desligue **Clicar rasga a teia** no mesmo lugar.
- Se o Aracne fechou por causa de um erro, na próxima vez que abrir ele pergunta uma vez, numa janela
  padrão do Windows, se você quer mandar um relatório. Ele espera não haver app em tela cheia, e **Não
  perguntar mais** desliga a pergunta.
- Ela não faz nenhum som, e nada pisca rápido.

### Para enxergar melhor

- **Tamanho** vai de Minúscula (50%) a Gigante (200%): menu da bandeja → **Tamanho**, ou Ninho →
  aba Aranhas.
- Em papéis de parede escuros, o visual preto padrão pode ficar difícil de ver. A **Papa-moscas cinza
  de parede** e a **Papa-moscas listrada**, liberadas desde o começo, são mais claras: menu da bandeja
  → **Espécie**, ou a aba Aranhas do Ninho.
- **Mostrar caixa de informações** escreve logo abaixo dela o que ela está fazendo. O Ninho mostra o
  mesmo texto embaixo do nome dela.
- No Aracne Plus, a aba **Ateliê** do Ninho deixa escolher a cor de cada parte dela, para ela se
  destacar no seu papel de parede (por exemplo, corpo claro num fundo escuro).

### O seu ponteiro

**Brincar com o ponteiro quando o PC está parado** vem ligado. Depois que o PC fica parado (2 minutos,
se você não mudar), ela vai até o ponteiro, morde a ponta da seta e sai arrastando. Enquanto ela segura,
o ponteiro do Windows fica escondido e ela carrega uma seta desenhada pelo app. Mexa o mouse e ela
solta na hora, e o seu ponteiro volta.

No Aracne Plus ela tem mais duas brincadeiras, com as mesmas regras: pode amarrar a seta na seda onde
ela está, ou levá-la até a teia e deixá-la presa lá por alguns minutos. Mexer o mouse solta na hora
(se a seta estava presa na teia, uns fios arrebentam e ela conserta depois).

Se você usa rastreamento ocular, controle pela cabeça, clique por permanência ou qualquer coisa que
dependa de onde o ponteiro para, desligue: menu da bandeja → **Brincar com o ponteiro quando o PC está
parado** → desmarque **Ligado**, ou Ninho → Ajustes → Comportamento.

## Barreiras conhecidas

- **O que ela faz é só visual.** Leitores de tela não anunciam. O mais próximo disso é o texto embaixo
  do nome dela no Ninho, que se atualiza a cada 2 segundos mas não é lido sozinho. A dica do ícone da
  bandeja traz o nome, o nível e quantos insetos ela já comeu.
- **O Aracne não segue o ajuste "Efeitos de animação" do Windows.** Ela continua se mexendo quando ele
  está desligado, e os insetos aparecem sozinhos a cada poucos minutos e voam pela tela, ainda sem um
  botão para parar. Escondê-la é o jeito de pausar tudo.
- **No Aracne Plus, o Ateliê é mais fácil com mouse:** as opções são botões, mas clicar numa parte
  dela no palco para editar só funciona com o ponteiro (os mesmos grupos estão na fileira de botões).
- **Algumas partes do Ninho precisam de mouse:** escolher um visual na aba Aranhas (o menu da bandeja
  → **Espécie** funciona pelo teclado), abrir uma foto do álbum, e os detalhes
  de cada dia do calendário e de onde vem a nutrição dela (na barra embaixo do nome), que só aparecem
  passando o mouse. O guia do site explica a nutrição em texto. O calendário mostra o tempo juntos só
  com tons de cor.
- **A barra de tamanho lê números de 0 a 1000** no leitor de tela, em vez do tamanho. As marcas
  embaixo dela (Minúscula a Gigante) são botões e são lidas direito.
- **No Aracne Plus, duas aranhas raríssimas são mais difíceis de acompanhar:** uma vai sumindo até
  sobrarem só os olhos quando fica parada, e outra se balança num fio pela tela. Escolher outro visual
  no Ninho evita as duas.
- **O texto do Ninho é pequeno** (quase todo entre 12 e 15 px) e não tem zoom. Ele segue a escala da tela do Windows
  (Configurações → Sistema → Tela → Escala).
- **A seta que ela carrega tem sempre o tamanho padrão**, mesmo se você usa um ponteiro maior.
- **No Aracne Plus, ela pode deixar o seu ponteiro longe de onde você deixou**, no canto da tela onde
  fica a teia. Desligar as brincadeiras com o ponteiro evita isso.
- **Não testado com temas de contraste.** A aranha, a teia, os insetos e as imagens do Ninho são
  desenhados por código com cores próprias, então um tema de contraste não muda essas cores.
- **Ainda sem auditoria formal.** O Aracne ainda não foi avaliado por um padrão como as WCAG, então
  pode haver barreiras que não conhecemos.

## Como reportar uma barreira

Se alguma coisa no Aracne está difícil ou impossível de usar, conte para nós. Você não precisa falar
sobre nenhuma deficiência.

[Abra uma issue de acessibilidade](https://github.com/F3RL4/aracne/issues/new?template=accessibility.yml),
em português ou inglês, e coloque o que puder:

- O que você tentava fazer e o que aconteceu no lugar
- A versão do Aracne (no fim do menu da bandeja)
- A versão do Windows e a tecnologia assistiva que você usa, com a versão
- Ajustes do Windows que possam ter a ver, como escala da tela, tema de contraste, tamanho do ponteiro
  ou efeitos de animação
- Um print ou uma gravação, se você se sentir à vontade para mandar

Os relatos recebem o rótulo `accessibility`, para
[serem fáceis de achar](https://github.com/F3RL4/aracne/issues?q=is%3Aissue%20state%3Aopen%20label%3Aaccessibility).
Se houver um jeito de contornar, a gente conta na issue. O Aracne tem um mantenedor só, então não dá
para prometer quando a correção sai.

## Ambientes com suporte

- Windows 10 e 11.
- Português, inglês e espanhol: o Aracne segue o idioma do Windows, ou você escolhe no menu da bandeja
  (**Idioma**).
- A demo online mostra a mesma aranha no navegador e tem as mesmas barreiras.

## Como cuidamos da acessibilidade

Estas prioridades valem para o mantenedor e para as contribuições:

- **Ela sempre pode ser pausada.** Tudo o que mexe no ponteiro, reage à tela ou pode assustar ganha um
  botão próprio para desligar, e escondê-la para tudo.
- **Ajustes ao alcance do teclado.** Controles novos no Ninho são botões e campos de verdade, com
  rótulo em todos os idiomas (`i18n.js`).
- **Nada piscando rápido.** Nada pisca mais de 3 vezes por segundo.
- **A cor nunca é o único sinal** em telas novas (o calendário, citado acima, é uma exceção conhecida).

Pull requests que mudam o comportamento dela ou o Ninho devem contar como afetam esses pontos.

### Responsável

Edimar Ferla ([@F3RL4](https://github.com/F3RL4)) mantém o Aracne e este documento, e revisa o texto
sempre que uma versão muda o jeito dela ou o Ninho.

Última revisão: dezembro de 2026 (versão 1.2.4).
