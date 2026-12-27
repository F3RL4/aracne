<div align="center">

# 🕷️ Aracne

[English](README.md) · [Português](README.pt-BR.md) · **Español**

### Conoce a **Ferlinha**: la arañita traviesa que se muda a tu escritorio

<img src="docs/ferlinha-acao.gif" alt="Ferlinha saltando sobre el puntero del mouse y después atrapando una mosca" width="560">

*Acecha, salta, come, teje su telaraña en un rincón de la pantalla, crece mudando de piel…
y, cuando dejas la PC, viene a buscar tu puntero.*

![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6?logo=windows&logoColor=white)
![Electron](https://img.shields.io/badge/hecho%20con-Electron-47848F?logo=electron&logoColor=white)
![Licencia](https://img.shields.io/badge/licencia-PolyForm%20Noncommercial-blue)
[![CodeQL](https://github.com/F3RL4/aracne/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/F3RL4/aracne/security/code-scanning)
[![Dependabot](https://img.shields.io/badge/Dependabot-activo-025E8C?logo=dependabot&logoColor=white)](https://github.com/F3RL4/aracne/security/dependabot)
[![Política de seguridad](https://img.shields.io/badge/seguridad-pol%C3%ADtica-2ea44f?logo=github)](SECURITY.md)

**[🌐 Sitio](https://f3rl4.github.io/aracne/es/)** · **[⬇ Microsoft Store](https://apps.microsoft.com/detail/9P8JLPX15J3L?cid=readme_topo)** · **[Descarga directa](https://github.com/F3RL4/aracne/releases/latest)** · **[📖 Guía completa](https://f3rl4.github.io/aracne/es/guia.html)**

</div>

---

## ✨ Por qué vas a querer a Ferlinha

No es un GIF en bucle. **Cada pata está simulada**: los pies quedan firmes en el suelo, las rodillas se doblan,
el cuerpo baja en cada paso y el abdomen se balancea con el impulso. Se mueve como una araña de verdad:

- 🦵 **Camina a tirones**: arranques cortos y nerviosos, pausas para "pensar" y giros secos sobre su eje.
- 🎯 **Caza de verdad**: de vez en cuando aparece un insecto.
  Lo acecha, se agacha, **salta en ~0,1 s** y aterriza amortiguando.
- 🕸️ **Teje su propia telaraña** en un rincón de la pantalla (al azar o el que elijas), hilo por hilo, en tres diseños:
  orbicular, de esquina o irregular. Haz clic en la telaraña (o haz clic y arrastra) y los hilos **se rompen**:
  se asusta y después vuelve a **arreglarla**.
- 🐛 **Crece contigo**: en cada nivel **muda de piel**, deja la piel vieja en el suelo y vuelve más grande.
- 🖱️ **Traviesa**: con la PC inactiva unos minutos, va hasta el puntero, lo muerde y se lo lleva arrastrando.
  Muerde la puntita de la flecha, de verdad. ¿Moviste el mouse? Lo suelta al instante.
- 🏃 **Difícil de atrapar**: acércate con el mouse y lo esquiva; haz clic en ella y casi siempre se escapa de un salto. Distraída comiendo, se la puede agarrar.
  Levantada, encoge las patas y cae pataleando cuando la sueltas.
- 👀 **Nota lo que pasa en la pantalla**: se asusta con los cambios bruscos, mira lo que se mueve y se acostumbra a lo que se repite.
- 🪺 **Nido**: su perfil, con nivel, edad, mudas de piel, la personalidad que fue mostrando (glotona, traviesa, escurridiza, miedosa…), los números de la convivencia y los ajustes. Hasta se le puede cambiar el nombre.
- 🐞 **11 insectos con rareza**: mosquito, mosca, mosca verde, hormigas que entran caminando por el borde de la pantalla, mariquita, abeja (¡si falla el salto, la pica!), escarabajo de caparazón duro, saltamontes que salta, polilla, mariposa y la rara **cigarra**, que canta posada.
- 🕸️ **Telaraña elástica**: los hilos ceden con su peso y el de los insectos atrapados.
- 🙈 **Educada**: se oculta durante apps a pantalla completa y presentaciones; si quieres, también de las capturas.
- ✨ **Aracne Plus** (en Microsoft Store, compra única): arañas e insectos rarísimos, modelos de telaraña, andar por todos los monitores, mantener la PC despierta y soltar un insecto cuando quieras. La versión gratis sigue completa.
- 🏅 **Logros**: más de 100 medallas de bronce, plata y oro (caza, telaraña, puntero, convivencia, crecimiento, travesuras y una medalla para cada araña rara), algunas secretas, y la medalla maestra para quien las consiga todas.
- 🎨 **13 arañas**: zancuda negra (la predeterminada), saltarina negra de puntos, rayada, cebra, real naranja, hormiga (camina con las patas delanteras alzadas como antenas), gris de pared, verde lima, dorada peluda, metálica, de espalda roja y dos tejedoras, la araña de jardín y la araña casera, del tamaño que quieras, de diminuta a gigante. Las comunes ya vienen desbloqueadas; las demás se ganan con metas (comer 10 mariquitas, recibir 3 picaduras, atrapar 5 cigarras…) o por suerte en una muda de piel.

Todo está **dibujado con código**, sin ninguna imagen.

## 📦 Instalar

Descárgala en [**Microsoft Store**](https://apps.microsoft.com/detail/9P8JLPX15J3L?cid=readme_instalar) (firmada, se actualiza sola y es donde está Aracne Plus), o descarga la versión gratis en la página de [**Releases**](https://github.com/F3RL4/aracne/releases/latest):

- **Aracne-Instalador-x.y.z.exe**: se instala, crea un acceso directo, se puede desinstalar desde Windows y **se actualiza solo**.
- **Aracne-Portatil-x.y.z.exe**: funciona directo, sin instalar.

> En la descarga directa, Windows puede mostrar el aviso "Windows protegió su PC" porque esos archivos no tienen firma digital de pago. Haz clic en **Más información → Ejecutar de todas formas**.

O ejecútala desde el código (necesitas [Node.js](https://nodejs.org) 20+):

```bash
git clone https://github.com/F3RL4/aracne.git
cd aracne
npm install
npm start
```

Si Electron no abre después de `npm install`, ejecuta `node node_modules/electron/install.js`.

**¿Solo quieres echar un vistazo?** [Prueba la demostración en línea](https://f3rl4.github.io/aracne/renderer/) (o abre `renderer/index.html`).

## 🎮 Cómo interactuar

| Tú haces | Ferlinha… |
|---|---|
| Usas la PC normalmente | caza los insectos que aparecen de vez en cuando |
| Mueves el mouse despacio cerca de ella | cree que es un insecto y salta |
| Vas rápido con el mouse hacia ella | lo esquiva o huye |
| Haces clic en ella | se asusta y te mira de frente |
| La arrastras | la levantas, encoge las patas y cae cuando la sueltas |
| Dejas el cursor quieto encima de ella | se molesta y se va caminando |
| Haces clic en la telaraña (o clic y arrastras) | los hilos se rompen; se asusta y después la arregla |
| Pasas unos minutos sin usar la PC | viene a buscar tu puntero 😏 |

**Ícono en la bandeja** (junto al reloj): clic izquierdo o derecho abre el menú; doble clic abre el **Nido**. En el menú están ocultar/mostrar,
tamaño, aspecto, telaraña, juego con el puntero, sensores, idioma e iniciar con Windows.

Atajos: `Ctrl+Alt+Shift+S` oculta/muestra · `Ctrl+Alt+Shift+Q` sale.

## 🔒 Privacidad

- **Pantalla**: una imagen de bajísima resolución de la pantalla se convierte en una cuadrícula de 32×18 brillos, comparada con la anterior 4 veces por segundo, solo en memoria. Nada se guarda ni se envía.
- **Teclado y clics**: solo sabe *que* se pulsó algo, **nunca qué tecla**.
- **Puntero**: solo se mueve en el juego, con la PC inactiva, y se devuelve en el instante en que mueves el mouse.
  Se puede desactivar en el menú.
- **Actualizaciones**: el único acceso a internet es consultar GitHub en busca de versiones nuevas (como máximo una vez por semana, o cuando lo pidas); la búsqueda automática se puede desactivar en el menú. Sin cuenta, sin telemetría.
- [Política de privacidad](PRIVACY.md#español) completa.

## 💡 Ideas

¿Tienes una idea o encontraste un problema? Abre un [issue](https://github.com/F3RL4/aracne/issues).
Todo lo que ya salió está en las [versiones](https://github.com/F3RL4/aracne/releases).

## 💛 Apoya

Si Ferlinha te sacó una sonrisa:

- ⭐ Dale una **estrella** al repositorio: ayuda mucho a difundirlo.
- 📣 Muéstraselo a tus amigos (mencionando el proyecto 😉).

## 📄 Licencia

**PolyForm Noncommercial 1.0.0**: mira [LICENSE](LICENSE). En palabras simples:

- ✅ Puedes descargarla, usarla en tu PC, estudiarla, modificarla y compartirla, **sin fines comerciales**.
- ✅ Al compartirla, mantén los créditos: `Copyright (c) 2026 Edimar Ferla (https://github.com/F3RL4)`.
- ❌ No puedes venderla, incluirla en un producto de pago ni usarla comercialmente sin autorización.
- 💼 ¿Quieres usarla comercialmente? Escríbeme por [GitHub](https://github.com/F3RL4) para una licencia comercial.

Los nombres **Aracne** y **Ferlinha** no forman parte de la licencia del código.

---

<div align="center">

Creado por **Edimar Ferla** · [@F3RL4](https://github.com/F3RL4)

*Ferlinha, de Ferla. La araña de la familia.* 🕷️

</div>
