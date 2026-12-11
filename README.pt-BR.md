<div align="center">

# 🕷️ Aracne

[English](README.md) · **Português** · [Español](README.es.md)

### Conheça a **Ferlinha**: a parceira arteira que vai morar no seu desktop

<img src="docs/ferlinha-acao.gif" alt="A Ferlinha dando o bote no ponteiro do mouse e depois pegando uma mosca" width="560">

*Ela espreita, salta, come, tece a teia num canto da tela, cresce trocando de pele…
e, quando você larga o PC, vem buscar o seu ponteiro.*

![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6?logo=windows&logoColor=white)
![Electron](https://img.shields.io/badge/feito%20com-Electron-47848F?logo=electron&logoColor=white)
![Licença](https://img.shields.io/badge/licen%C3%A7a-PolyForm%20Noncommercial-blue)
[![CodeQL](https://github.com/F3RL4/aracne/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/F3RL4/aracne/security/code-scanning)
[![Dependabot](https://img.shields.io/badge/Dependabot-ativo-025E8C?logo=dependabot&logoColor=white)](https://github.com/F3RL4/aracne/security/dependabot)
[![Security policy](https://img.shields.io/badge/seguran%C3%A7a-pol%C3%ADtica-2ea44f?logo=github)](SECURITY.md)

**[🌐 Site](https://f3rl4.github.io/aracne/pt/)** · **[⬇ Microsoft Store](https://apps.microsoft.com/detail/9P8JLPX15J3L)** · **[Download direto](https://github.com/F3RL4/aracne/releases/latest)** · **[📖 Guia completo](https://f3rl4.github.io/aracne/pt/guia.html)**

</div>

---

## ✨ Por que você vai querer a Ferlinha

Não é um GIF em loop. **Cada perna é simulada**: os pés ficam cravados no chão, os joelhos se dobram,
o corpo afunda a cada passo e o abdômen balança com o embalo. Ela se move como uma aranha de verdade:

- 🦵 **Anda aos trancos**: arrancadas curtas e nervosas, pausas para "pensar" e giros secos no próprio eixo.
- 🎯 **Caça de verdade**: de tempos em tempos aparece um inseto.
  Ela espreita, se agacha, **salta em ~0,1 s** e pousa amortecendo.
- 🕸️ **Tece a própria teia** encaixada num canto da tela (aleatório ou o que você escolher), fio a fio:
  raios em leque, espiral de captura de fora para dentro e aquelas imperfeições de teia de verdade.
  Clique na teia (ou clique e arraste) e os fios **arrebentam**: ela leva um susto e depois volta para **consertar**.
- 🐛 **Cresce com você**: a cada nível ela **troca de pele**, deixa a casca velha no chão e volta maior.
- 🖱️ **Arteira**: com o PC parado por alguns minutos, ela vai até o ponteiro, morde e sai arrastando.
  Ela morde a pontinha da seta, de verdade. Mexeu o mouse? Ela solta na hora.
- 🏃 **Difícil de pegar**: chegue perto com o mouse e ela desvia; clique nela e, quase sempre, ela escapa com um pulo. Distraída comendo, dá para pegar.
  Erguida, ela encolhe as pernas, e cai esperneando quando você solta.
- 👀 **Percebe o que acontece na tela**: se assusta com mudanças bruscas, olha para o que se mexe e se acostuma com o que se repete.
- 🪺 **Ninho**: o perfil dela, com nível, idade, trocas de pele, a personalidade que ela foi mostrando (comilona, arteira, esquiva, medrosa…), os números da convivência e os ajustes. Dá até para trocar o nome.
- 🐞 **11 insetos com raridade**: mosquito, mosca, varejeira, formigas que entram andando pela borda da tela, joaninha, abelha (se errar o bote, leva ferroada!), besouro de casca dura, gafanhoto que pula, mariposa, borboleta e a rara **cigarra**, que canta pousada, com garantia e bônus por companhia.
- 🕸️ **Teia elástica**: os fios cedem com o peso dela e dos insetos presos.
- 🙈 **Educada**: some durante apps em tela cheia e apresentações; opcionalmente, some dos prints.
- ✨ **Aracne Plus** (na Microsoft Store, compra única): aranhas e insetos raríssimos, modelos de teia, andar por todos os monitores, manter o PC acordado e soltar um inseto quando quiser. A versão grátis continua completa.
- 🏅 **Conquistas**: 36 conquistas com medalhas de bronze, prata e ouro (caça, teia, ponteiro, convivência, crescimento, travessuras e uma medalha para cada aranha rara), algumas secretas, e a medalha mestra para quem ganhar todas. O progresso de nível (XP) aparece no Ninho, na caixinha de status e no menu da bandeja.
- 🎨 **11 visuais**: pernalta preta (padrão), papa-moscas preta de pintas, listrada, zebra, real laranja, formiga (anda com as pernas da frente erguidas como antenas), cinza de parede, verde-limão, dourada peluda, metálica e de costas vermelhas, no tamanho que quiser, de minúscula a gigante (uma barra no Ninho). Os comuns já vêm liberados; os outros se ganham por metas (comer 10 joaninhas, levar 3 ferroadas, pegar 5 cigarras…) ou por sorte numa troca de pele.

Tudo é **desenhado por código**, sem nenhuma imagem.

## 📦 Instalar

Baixe na [**Microsoft Store**](https://apps.microsoft.com/detail/9P8JLPX15J3L) (assinada, se atualiza sozinha e é onde fica a Aracne Plus), ou baixe a versão grátis na página de [**Releases**](https://github.com/F3RL4/aracne/releases/latest):

- **Aracne-Instalador-x.y.z.exe**: instala, cria atalho, pode ser desinstalado pelo Windows e **se atualiza sozinho**.
- **Aracne-Portatil-x.y.z.exe**: roda direto, sem instalar.

> No download direto, o Windows pode mostrar o aviso "O Windows protegeu o computador" porque esses arquivos não têm assinatura digital paga. Clique em **Mais informações → Executar assim mesmo**.

Ou rode a partir do código (precisa do [Node.js](https://nodejs.org) 20+):

```bash
git clone https://github.com/F3RL4/aracne.git
cd aracne
npm install
npm start
```

Se o Electron não abrir depois do `npm install`, rode `node node_modules/electron/install.js`.

**Só quer espiar?** [Experimente a demonstração online](https://f3rl4.github.io/aracne/renderer/) (ou abra `renderer/index.html`).

## 🎮 Como interagir

| Você faz | A Ferlinha… |
|---|---|
| Usa o PC normalmente | caça os insetos que aparecem de tempos em tempos |
| Mexe o mouse devagar perto dela | acha que é um inseto e dá o bote |
| Vai rápido com o mouse para cima dela | desvia ou foge |
| Clica nela | se assusta e encara você |
| Arrasta | é erguida, encolhe as pernas e cai quando você solta |
| Deixa o cursor parado em cima dela | se incomoda e sai andando |
| Clica na teia (ou clica e arrasta) | os fios arrebentam; ela se assusta e depois conserta |
| Fica uns minutos sem usar o PC | vem buscar o seu ponteiro 😏 |

**Ícone na bandeja** (perto do relógio): clique esquerdo ou direito abre o menu; clique duplo abre o **Ninho**. No menu ficam esconder/mostrar,
tamanho, visual, teia, brincadeira com o ponteiro, sensores e iniciar com o Windows.

Atalhos: `Ctrl+Alt+Shift+S` esconde/mostra · `Ctrl+Alt+Shift+Q` sai.

## 🔒 Privacidade

- **Tela**: um vídeo de baixíssima resolução da tela vira uma grade de 32×18 brilhos, comparada com a anterior 4 vezes por segundo, só na memória. Nada é salvo nem enviado.
- **Teclado e cliques**: ela só sabe *que* algo foi pressionado, **nunca qual tecla**.
- **Ponteiro**: só é movido na brincadeira, com o PC parado, e é devolvido no instante em que você mexe o mouse.
  Dá para desligar no menu.
- **Atualizações**: o único acesso à internet é consultar o GitHub em busca de versões novas (no máximo uma vez por semana, ou quando você pedir) (dá para desligar a verificação automática no menu). Sem conta, sem telemetria.
- [Política de privacidade](PRIVACY.md) completa.

## 🗺️ Próximos passos

Vêm aí: várias aranhas ao mesmo tempo, crescimento mais claro, comportamentos próprios para as aranhas tecelãs e mais.
Veja o [ROADMAP](ROADMAP.md#português) completo. Ideias? Abra uma [issue](https://github.com/F3RL4/aracne/issues).

## 💛 Apoie

Se a Ferlinha te arrancou um sorriso:

- ⭐ Dê uma **estrela** no repositório: ajuda muito a divulgar.
- 📣 Mostre para os amigos (marcando o projeto 😉).

## 📄 Licença

**PolyForm Noncommercial 1.0.0**: veja [LICENSE](LICENSE). Em linguagem simples:

- ✅ Pode baixar, usar no seu PC, estudar, modificar e compartilhar, **sem fins comerciais**.
- ✅ Ao compartilhar, mantenha os créditos: `Copyright (c) 2026 Edimar Ferla (https://github.com/F3RL4)`.
- ❌ Não pode vender, embutir em produto pago ou usar comercialmente sem autorização.
- 💼 Quer usar comercialmente? Fale comigo pelo [GitHub](https://github.com/F3RL4) para uma licença comercial.

Os nomes **Aracne** e **Ferlinha** não fazem parte da licença do código.

---

<div align="center">

Criado por **Edimar Ferla** · [@F3RL4](https://github.com/F3RL4)

*Ferlinha, de Ferla. A aranha da família.* 🕷️

</div>
