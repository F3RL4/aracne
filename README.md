<div align="center">

# 🕷️ Aracne

**English** · [Português](README.pt-BR.md) · [Español](README.es.md)

### Meet **Ferlinha**: the mischievous little spider who moves into your desktop

<img src="docs/ferlinha-acao.gif" alt="Ferlinha pouncing on the mouse pointer, then catching a fly" width="560">

*She stalks, pounces, eats, weaves her web in a corner of the screen, grows by shedding her skin…
and when you step away from your PC, she comes for your mouse pointer.*

![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D6?logo=windows&logoColor=white)
![Electron](https://img.shields.io/badge/built%20with-Electron-47848F?logo=electron&logoColor=white)
![License](https://img.shields.io/badge/license-PolyForm%20Noncommercial-blue)
[![CodeQL](https://github.com/F3RL4/aracne/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/F3RL4/aracne/security/code-scanning)
[![Dependabot](https://img.shields.io/badge/Dependabot-active-025E8C?logo=dependabot&logoColor=white)](https://github.com/F3RL4/aracne/security/dependabot)
[![Security policy](https://img.shields.io/badge/security-policy-2ea44f?logo=github)](SECURITY.md)

**[🌐 Website](https://f3rl4.github.io/aracne/)** · **[⬇ Microsoft Store](https://apps.microsoft.com/detail/9P8JLPX15J3L)** · **[Direct download](https://github.com/F3RL4/aracne/releases/latest)** · **[📖 Full guide](https://f3rl4.github.io/aracne/guia.html)**

</div>

---

## ✨ Why you'll want Ferlinha around

It isn't a looping GIF. **Every leg is simulated**: feet stay planted, knees bend, the body dips with each
step and the abdomen sways with momentum. She moves like a real spider:

- 🦵 **Jerky, nervous walking**: short bursts, little pauses to "think" and snappy turns on the spot.
- 🎯 **Real hunting**: every now and then a bug shows up.
  She stalks it, crouches, **pounces in ~0.1 s** and lands softly.
- 🕸️ **Weaves her own web** tucked into a corner of the screen (random, or the one you pick), thread by thread:
  radial spokes, a capture spiral from the outside in, and the little imperfections of a real web.
  Click the web (or click and drag) and the threads **snap**: she gets startled, then comes back to **repair** it.
- 🐛 **Grows with you**: at every level she **molts**, leaves the old skin on the floor and comes back bigger.
- 🖱️ **Mischievous**: if the PC sits idle for a few minutes, she walks to your pointer, bites the tip of the
  arrow and drags it away. Move the mouse and she lets go right away.
- 🏃 **Hard to catch**: get close with the mouse and she dodges; click on her and she usually escapes with a jump.
  While she's busy eating, you might get lucky. Picked up, she tucks her legs in and drops when you let go.
- 👀 **Notices what happens on screen**: she startles at sudden changes, watches what moves and gets used to what repeats.
- 🪺 **The Nest**: her profile, with level, age, the personality she has shown (glutton, cursor hunter, night owl…),
  a **time-together calendar**, a **molt collection** (medals tinted with the bug she ate most), a **bug guide**,
  a **photo album** and all the settings. You can even rename her.
- 🐞 **11 bugs with rarity**: mosquito, fly, blowfly, ants that walk in from the screen edge, ladybug, bee (miss the pounce and it stings!), hard-shelled beetle, hopping grasshopper, moth, butterfly and the rare **cicada** that sings while perched, with a pity system and a bonus for keeping her company.
- 🕸️ **Elastic web**: threads give under her weight and under struggling bugs.
- 🙈 **Polite**: hides during fullscreen apps and presentations; optionally hides from screenshots.
- ✨ **Aracne Plus** (on the Microsoft Store, one-time purchase): ultra-rare spiders and bugs, web designs, roaming across all monitors, keeping the PC awake and releasing a bug whenever you like. The free version stays complete.
- 🏅 **Achievements**: 36 achievements with bronze, silver and gold medals (hunting, web, pointer, time together, growth, mischief and one medal for each rare spider), some of them secret, plus the master medal for whoever earns them all. Level progress (XP) is shown in the Nest, the status box and the tray menu.
- 🎨 **11 looks**: black long-legs (default), black spotted, striped, zebra, orange regal, ant-mimic (walks with her front legs raised like antennae), gray wall, lime-green, golden furry, metallic and red-backed jumpers, in any size from tiny to giant (a slider in the Nest). Common looks come unlocked; the others are earned through goals (eat 10 ladybugs, get stung 3 times, catch 5 cicadas…) or by luck at a molt.
- 🌍 **English and Portuguese**, following your Windows language.

Everything is **drawn in code**, no images.

## 📦 Install

Get it from the [**Microsoft Store**](https://apps.microsoft.com/detail/9P8JLPX15J3L) (signed, updates itself, and where Aracne Plus lives), or download the free version from the [**Releases**](https://github.com/F3RL4/aracne/releases/latest) page:

- **Aracne-Instalador-x.y.z.exe**: installer (creates shortcuts, uninstalls through Windows, **updates itself**).
- **Aracne-Portatil-x.y.z.exe**: portable, just run it.

> With the direct download, Windows may show "Windows protected your PC" because those files aren't signed with a paid certificate.
> Click **More info → Run anyway**.

Or run it from source (requires [Node.js](https://nodejs.org) 20+):

```bash
git clone https://github.com/F3RL4/aracne.git
cd aracne
npm install
npm start
```

If Electron doesn't start after `npm install`, run `node node_modules/electron/install.js`.

**Just want a peek?** [Try the online demo](https://f3rl4.github.io/aracne/renderer/) (or open `renderer/index.html`).

## 🎮 How to play with her

| You… | Ferlinha… |
|---|---|
| Use your PC normally | hunts the bugs that show up every now and then |
| Move the mouse slowly near her | thinks it's a bug and pounces |
| Rush at her with the mouse | dodges or runs away |
| Click on her | usually escapes with a jump |
| Drag her | gets lifted, tucks her legs in and drops when you let go |
| Leave the cursor resting on her | gets annoyed and walks off |
| Click the web (or click and drag) | the threads snap; she gets startled, then repairs them |
| Leave the PC idle for a few minutes | comes to steal your pointer 😏 |

**Tray icon** (next to the clock): left or right click opens the menu; double-click opens the **Nest**. The menu has hide/show, size, look, web, pointer play, sensors and start with Windows.

Shortcuts: `Ctrl+Alt+Shift+S` hide/show · `Ctrl+Alt+Shift+Q` quit.

## 🔒 Privacy

- **Screen**: a very low-resolution video of the screen becomes a 32×18 grid of brightness values, compared with the
  previous one 4 times per second, in memory only. Nothing is saved or sent anywhere.
- **Keyboard and clicks**: she only knows *that* something was pressed, **never which key**.
- **Pointer**: only moved during the idle-time game, and handed back the instant you move the mouse.
  You can turn it off in the menu.
- **Updates**: the only internet access is checking GitHub for new versions (at most once a week, or when you ask) (you can turn automatic checks off in the menu). No account, no telemetry.
- Full [privacy policy](PRIVACY.md).

## 🗺️ Roadmap

Coming next: several spiders at once, clearer growth, better behaviors for the weaver spiders and more.
See the full [ROADMAP](ROADMAP.md). Ideas? Open an [issue](https://github.com/F3RL4/aracne/issues).

## 💛 Support

If Ferlinha made you smile:

- ⭐ **Star** the repository: it really helps spread the word.
- 📣 Show it to your friends.

## 📄 License

**PolyForm Noncommercial 1.0.0**: see [LICENSE](LICENSE). In plain words:

- ✅ You may download, use on your PC, study, modify and share it, **for noncommercial purposes**.
- ✅ When sharing, keep the credit: `Copyright (c) 2026 Edimar Ferla (https://github.com/F3RL4)`.
- ❌ You may not sell it, bundle it into a paid product or use it commercially without permission.
- 💼 Want to use it commercially? Reach me on [GitHub](https://github.com/F3RL4) for a commercial license.

The names **Aracne** and **Ferlinha** are not covered by the code license.

---

<div align="center">

Created by **Edimar Ferla** · [@F3RL4](https://github.com/F3RL4)

*Ferlinha, from Ferla. The family spider.* 🕷️

</div>
