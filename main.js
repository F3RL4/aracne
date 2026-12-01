// Processo principal: janela transparente sobre a área de trabalho, bandeja,
// cursor global, teclado/cliques globais (uiohook) e percepção de mudanças na tela.
const {
  app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage,
  globalShortcut, desktopCapturer, Notification, powerMonitor, nativeTheme, dialog, shell, net, powerSaveBlocker,
} = require('electron');
const path = require('path');
const I18N = require('./i18n');
const Progresso = require('./progresso');
const Conquistas = require('./renderer/conquistas');
// idioma do sistema (português → pt; outros → en); definido quando o app fica pronto
let LANG = 'en';
let T = I18N.make(LANG);
const fs = require('fs');

if (process.platform === 'win32') {
  // Janela transparente via DirectComposition fica invisível (ou preta) em algumas placas de
  // vídeo, principalmente notebooks com duas GPUs. O caminho de janela em camadas funciona em todas.
  app.commandLine.appendSwitch('disable-direct-composition');
  // O capturador moderno do Windows desenha uma moldura amarela na tela enquanto captura;
  // o antigo (duplicação de tela) não desenha nada e dá conta da amostragem pequena que fazemos.
  app.commandLine.appendSwitch('disable-features', 'AllowWgcScreenCapturer');
}

let uIOhook = null;
try { ({ uIOhook } = require('uiohook-napi')); } catch { uIOhook = null; }

// mover o ponteiro de verdade (brincadeira da aranha) — chamada nativa do Windows via koffi
let SetCursorPos = null;
let toqueFantasma = null; // aperta e solta F15 (tecla que não existe no teclado): conta como atividade no Windows
let leftDown = () => false; // botão esquerdo pressionado agora?
// esconder o ponteiro do sistema enquanto ela o "morde" (a página desenha uma seta embaixo dela)
let sysCursor = null;
try {
  const koffi = require('koffi');
  const u32 = koffi.load('user32.dll');
  SetCursorPos = u32.func('int __stdcall SetCursorPos(int x, int y)');
  try {
    const KEYBDINPUT = koffi.struct('KEYBDINPUT', { wVk: 'uint16', wScan: 'uint16', dwFlags: 'uint32', time: 'uint32', dwExtraInfo: 'uintptr' });
    const MOUSEINPUT = koffi.struct('MOUSEINPUT', { dx: 'int32', dy: 'int32', mouseData: 'uint32', dwFlags: 'uint32', time: 'uint32', dwExtraInfo: 'uintptr' });
    const INPUT = koffi.struct('INPUT', { type: 'uint32', u: koffi.union('INPUT_U', { mi: MOUSEINPUT, ki: KEYBDINPUT }) });
    const SendInput = u32.func('uint32 __stdcall SendInput(uint32 n, INPUT *inputs, int size)');
    const tecla = (solta) => ({ type: 1, u: { ki: { wVk: 0x7E, wScan: 0, dwFlags: solta ? 2 : 0, time: 0, dwExtraInfo: 0x41524143 } } });
    toqueFantasma = () => SendInput(2, [tecla(false), tecla(true)], koffi.sizeof(INPUT)) === 2;
  } catch { toqueFantasma = null; }
  const GetAsyncKeyState = u32.func('int16 __stdcall GetAsyncKeyState(int vk)');
  leftDown = () => (GetAsyncKeyState(0x01) & 0x8000) !== 0;
  const CreateCursor = u32.func('void * __stdcall CreateCursor(void *inst, int x, int y, int w, int h, const uint8 *andMask, const uint8 *xorMask)');
  const CopyIcon = u32.func('void * __stdcall CopyIcon(void *icon)');
  const SetSystemCursor = u32.func('bool __stdcall SetSystemCursor(void *cur, uint32 id)');
  const SystemParametersInfoW = u32.func('bool __stdcall SystemParametersInfoW(uint32 action, uint32 param, void *pv, uint32 flags)');
  // cursor 32×32 totalmente transparente
  const blank = CreateCursor(null, 0, 0, 32, 32, Buffer.alloc(128, 0xff), Buffer.alloc(128, 0));
  // seta, texto, mão, "trabalhando em segundo plano", cruz, ocupado
  const IDS = [32512, 32513, 32649, 32650, 32515, 32514];
  sysCursor = {
    hidden: false, beat: 0,
    hide() {
      if (this.hidden || !blank) return;
      for (const id of IDS) SetSystemCursor(CopyIcon(blank), id); // o sistema assume a cópia
      this.hidden = true;
    },
    // recarrega o esquema de ponteiros do usuário (desfaz a troca)
    restore() {
      if (!this.hidden) return;
      SystemParametersInfoW(0x57 /* SPI_SETCURSORS */, 0, null, 0);
      this.hidden = false;
    },
  };
} catch { SetCursorPos = null; sysCursor = null; }

// recorte da tela pelo GDI (BitBlt): copia só um quadradinho, sem abrir uma sessão de captura
// do monitor inteiro (o desktopCapturer liga a duplicação de tela do Windows, e isso faz a tela
// toda piscar em alguns notebooks com duas placas de vídeo)
let gdiGrab = null;
let gdiGrade = null; // tela reduzida a uma grade pequena (média dos pixels), sem as janelas transparentes
try {
  const koffi = require('koffi');
  const u32 = koffi.load('user32.dll');
  const g32 = koffi.load('gdi32.dll');
  const GetDC = u32.func('void * __stdcall GetDC(void *hwnd)');
  const ReleaseDC = u32.func('int __stdcall ReleaseDC(void *hwnd, void *hdc)');
  const CreateCompatibleDC = g32.func('void * __stdcall CreateCompatibleDC(void *hdc)');
  const CreateCompatibleBitmap = g32.func('void * __stdcall CreateCompatibleBitmap(void *hdc, int w, int h)');
  const SelectObject = g32.func('void * __stdcall SelectObject(void *hdc, void *obj)');
  const BitBlt = g32.func('bool __stdcall BitBlt(void *dst, int x, int y, int w, int h, void *src, int sx, int sy, uint32 rop)');
  const GetDIBits = g32.func('int __stdcall GetDIBits(void *hdc, void *bmp, uint32 start, uint32 lines, _Out_ uint8 *bits, uint8 *info, uint32 usage)');
  const DeleteObject = g32.func('bool __stdcall DeleteObject(void *obj)');
  const DeleteDC = g32.func('bool __stdcall DeleteDC(void *hdc)');
  const StretchBlt = g32.func('bool __stdcall StretchBlt(void *dst, int x, int y, int w, int h, void *src, int sx, int sy, int sw, int sh, uint32 rop)');
  const SetStretchBltMode = g32.func('int __stdcall SetStretchBltMode(void *hdc, int mode)');
  // reduz a área (pixels físicos) para gw x gh só amostrando pixels (COLORONCOLOR); sem CAPTUREBLT,
  // então a aranha, a teia e os insetos (janelas transparentes) não entram: ela não se assusta consigo
  // mesma. Ler a tela leva ~25 ms (o Windows sincroniza com o compositor), por isso a cópia roda numa
  // thread à parte (.async) e não trava o cursor nem as animações. Devolve uma Promise com BGRA.
  gdiGrade = (x, y, w, h, gw, gh) => new Promise((resolve) => {
    const scr = GetDC(null);
    if (!scr) { resolve(null); return; }
    const mem = CreateCompatibleDC(scr);
    const bmp = CreateCompatibleBitmap(scr, gw, gh);
    const old = SelectObject(mem, bmp);
    const fim = (bits) => {
      try { SelectObject(mem, old); DeleteObject(bmp); DeleteDC(mem); ReleaseDC(null, scr); } catch { /* ignora */ }
      resolve(bits);
    };
    try {
      SetStretchBltMode(mem, 3);
      StretchBlt.async(mem, 0, 0, gw, gh, scr, x, y, w, h, 0x00CC0020, (err, ok) => {
        if (err || !ok) { fim(null); return; }
        try {
          SelectObject(mem, old);
          const info = Buffer.alloc(44);
          info.writeUInt32LE(40, 0); info.writeInt32LE(gw, 4); info.writeInt32LE(-gh, 8);
          info.writeUInt16LE(1, 12); info.writeUInt16LE(32, 14);
          const bits = Buffer.alloc(gw * gh * 4);
          fim(GetDIBits(mem, bmp, 0, gh, bits, info, 0) === gh ? bits : null);
        } catch { fim(null); }
      });
    } catch { fim(null); }
  });
  // x, y, w, h em pixels físicos da área de trabalho virtual; devolve BGRA de cima para baixo
  gdiGrab = (x, y, w, h) => {
    const scr = GetDC(null);
    if (!scr) return null;
    const mem = CreateCompatibleDC(scr);
    const bmp = CreateCompatibleBitmap(scr, w, h);
    const old = SelectObject(mem, bmp);
    let solto = false;
    try {
      // CAPTUREBLT inclui as janelas transparentes (a aranha e a teia)
      if (!BitBlt(mem, 0, 0, w, h, scr, x, y, 0x00CC0020 | 0x40000000)) return null;
      SelectObject(mem, old); solto = true; // GetDIBits pede o bitmap fora do DC
      const info = Buffer.alloc(44);
      info.writeUInt32LE(40, 0); info.writeInt32LE(w, 4); info.writeInt32LE(-h, 8);
      info.writeUInt16LE(1, 12); info.writeUInt16LE(32, 14);
      const bits = Buffer.alloc(w * h * 4);
      if (GetDIBits(mem, bmp, 0, h, bits, info, 0) !== h) return null;
      for (let i = 3; i < bits.length; i += 4) bits[i] = 255;
      return bits;
    } finally {
      if (!solto) SelectObject(mem, old);
      DeleteObject(bmp); DeleteDC(mem); ReleaseDC(null, scr);
    }
  };
} catch { gdiGrab = null; }
function restoreSystemCursor() { try { if (sysCursor) sysCursor.restore(); } catch { /* ignora */ } }
// o ponteiro nunca pode ficar sumido: se a página parar de pedir, volta sozinho
setInterval(() => { if (sysCursor && sysCursor.hidden && Date.now() - sysCursor.beat > 800) restoreSystemCursor(); }, 300);
process.on('exit', restoreSystemCursor);
process.on('uncaughtException', (e) => { restoreSystemCursor(); console.error(e); });

// tamanhos com nome (as marcas da barra do Ninho e as opções do menu); entre eles vale qualquer valor
const TAMANHOS = { minuscula: 0.5, pequena: 0.75, media: 1, grande: 1.4, gigante: 2 };
const DEFAULTS = {
  name: 'Ferlinha',
  size: 'media', sizeMul: null, palette: 'noturna', webCorner: 'random',
  senseScreen: true, senseInput: true, huntCursor: true,
  playCursor: true, playIdleMin: 2, allMonitors: false, autoUpdate: true,
  lang: 'auto', hideFullscreen: true, hideFromCapture: false, monitors: null,
  showStatus: false, hidden: false, keepAwake: false,
};
const store = { settings: { ...DEFAULTS }, pet: null, web: null, album: [], lastVersion: null };
let win = null;
let tray = null;
let hideTimer = null;

const stateFile = () => path.join(app.getPath('userData'), 'aracne-state.json');

let primeiraExecucao = false;
function loadStore() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    store.settings = { ...DEFAULTS, ...(s.settings || {}) };
    store.pet = s.pet || null;
    store.web = s.web || null;
    store.album = Array.isArray(s.album) ? s.album : [];
    store.lastVersion = s.lastVersion || null;
  } catch { primeiraExecucao = true; /* primeira execução */ }
  // tamanho agora é um número (50% a 200%); quem vem de antes mantém o que tinha escolhido
  if (!Number.isFinite(store.settings.sizeMul)) store.settings.sizeMul = TAMANHOS[store.settings.size] || 1;
}
let saveTimer = null;
function saveStore(sync = false) {
  const write = () => {
    try {
      fs.mkdirSync(path.dirname(stateFile()), { recursive: true });
      fs.writeFileSync(stateFile(), JSON.stringify(store));
    } catch (e) { console.error('falha ao salvar estado', e); }
  };
  clearTimeout(saveTimer);
  if (sync) write(); else saveTimer = setTimeout(write, 400);
}

function send(channel, data) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}

// ---------- janelas ----------
// A janela da aranha é pequena e acompanha a aranha (o renderizador calcula o retângulo e
// manda em 'win-rect'). Janela transparente do tamanho da tela inteira obriga o Windows a
// recompor a tela toda a cada quadro, o que custava muita CPU. A teia tem a sua janela.
// Coordenadas trocadas com as páginas são relativas à área de trabalho do monitor principal.
let area = null;            // área de trabalho do monitor principal (coordenadas da tela)
let winReady = false, winPlaced = false;
let webWin = null, lastWebMsg = null;

function overlayWindow(extra = {}) {
  const w = new BrowserWindow({
    x: area.x, y: area.y, width: 200, height: 200,
    transparent: true, frame: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, focusable: false, hasShadow: false,
    show: false, backgroundColor: '#00000000', enableLargerThanScreen: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, backgroundThrottling: false,
    },
    ...extra,
  });
  w.setAlwaysOnTop(true, 'screen-saver');
  // clique atravessa; a da aranha só vira clicável quando o cursor está sobre ela
  // (sem "forward": encaminhar cada movimento do mouse deixa o ponteiro pesado)
  w.setIgnoreMouseEvents(true);
  return w;
}

// monitores onde ela pode andar (todos, ou só os escolhidos; sem escolha válida, o principal)
function telasUsadas() {
  const prim = screen.getPrimaryDisplay();
  const all = screen.getAllDisplays();
  if (store.settings.allMonitors !== false) return all;
  if (Array.isArray(store.settings.monitors) && store.settings.monitors.length) {
    const sel = all.filter((dd) => store.settings.monitors.includes(String(dd.id)));
    if (sel.length) return sel;
  }
  return [prim];
}
// tela de referência (onde ela nasce, tece e de onde vem a percepção da tela):
// o principal, se estiver entre os escolhidos; senão, o primeiro escolhido
function telaPrincipal() {
  const prim = screen.getPrimaryDisplay();
  const ds = telasUsadas();
  return ds.some((d) => d.id === prim.id) ? prim : ds[0];
}
// mundo = retângulo que envolve as áreas de trabalho usadas; "rects" diz onde ela pode pisar
function computeArea() {
  const prim = telaPrincipal();
  const ds = telasUsadas();
  const was = ds.map((d) => d.workArea);
  const x0 = Math.min(...was.map((w) => w.x)), y0 = Math.min(...was.map((w) => w.y));
  const x1 = Math.max(...was.map((w) => w.x + w.width)), y1 = Math.max(...was.map((w) => w.y + w.height));
  area = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  const rel = (w) => ({ x: w.x - x0, y: w.y - y0, w: w.width, h: w.height });
  return { w: area.width, h: area.height, rects: was.map(rel), primary: rel(prim.workArea) };
}
let areaInfo = null;

function createWindow() {
  areaInfo = computeArea();
  win = overlayWindow();
  setupBugWindows(win);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  // só aparece depois do primeiro quadro E já no lugar da aranha (senão pisca no canto)
  win.once('ready-to-show', () => { winReady = true; showWinIfReady(); });
  win.on('closed', () => { win = null; });
  createWebWindow();
  // erros da página vão para um log (ajuda a diagnosticar quando "não aparece nada")
  win.webContents.on('console-message', (e) => {
    if (e.level === 'error' || e.level === 'warning') logLine(`[pagina] ${e.message} (${path.basename(e.sourceId || '')}:${e.lineNumber})`);
  });
  win.webContents.on('render-process-gone', (_e, d) => { restoreSystemCursor(); logLine(`[pagina] processo encerrou: ${d.reason}`); });
}

function showWinIfReady() {
  if (win && !win.isDestroyed() && winReady && winPlaced && !store.settings.hidden && !fsHidden && !win.isVisible()) win.showInactive();
}

function createWebWindow() {
  webWin = overlayWindow();
  webWin.loadFile(path.join(__dirname, 'renderer', 'web.html'));
  // a página da teia pode carregar depois da primeira teia: reenvia o que já existe
  webWin.webContents.on('did-finish-load', () => applyWebMsg(lastWebMsg));
  webWin.on('closed', () => { webWin = null; });
}

// posiciona a janela da teia sobre o canto da teia (com folga para fios caídos/rompidos)
function applyWebMsg(m) {
  if (!webWin || webWin.isDestroyed()) return;
  if (!m || !m.bbox) {
    webWin.webContents.send('web-set', null);
    if (webWin.isVisible()) webWin.hide();
    return;
  }
  const pad = 40;
  const x = Math.max(0, Math.floor(m.bbox.x - pad)), y = Math.max(0, Math.floor(m.bbox.y - pad));
  const w = Math.min(area.width - x, Math.ceil(m.bbox.w + pad * 2)), h = Math.min(area.height - y, Math.ceil(m.bbox.h + pad * 2));
  webWin.setBounds({ x: area.x + x, y: area.y + y, width: Math.max(1, w), height: Math.max(1, h) });
  webWin.webContents.send('web-set', { data: m.data, W: m.W, H: m.H, box: { x, y, w, h } });
  if (!store.settings.hidden && !fsHidden && !webWin.isVisible()) { webWin.showInactive(); keepOnTop(true); }
}

// janela pequena "sempre no topo" perde para a barra de tarefas quando ela é clicada:
// de tempos em tempos (e a cada movimento) recoloca as duas no topo, teia embaixo da aranha
let lastTop = 0;
function keepOnTop(force) {
  if (store.settings.hidden) return;
  const now = Date.now();
  if (!force && now - lastTop < 250) return;
  lastTop = now;
  try { if (webWin && !webWin.isDestroyed() && webWin.isVisible()) webWin.moveTop(); } catch { /* ignora */ }
  for (const b of bugWins.values()) { try { if (!b.isDestroyed() && b.isVisible()) b.moveTop(); } catch { /* ignora */ } }
  try { if (win && !win.isDestroyed() && win.isVisible()) win.moveTop(); } catch { /* ignora */ }
}

// ---------- janelinhas dos insetos ----------
// Cada inseto voa na sua própria janelinha (abertas pela página com window.open, no mesmo
// processo, que desenha nelas direto). Antes a janela da aranha crescia até alcançar o inseto:
// uma janela transparente do tamanho da tela redesenhada 60×/s pesava e fazia a tela piscar.
const bugWins = new Map();
function setupBugWindows(w) {
  w.webContents.setWindowOpenHandler(({ frameName, url }) => {
    if (!/^bug-\d+$/.test(frameName) || url !== 'about:blank') return { action: 'deny' };
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        x: area.x, y: area.y, width: 64, height: 64,
        transparent: true, frame: false, resizable: false, movable: false,
        minimizable: false, maximizable: false, fullscreenable: false,
        skipTaskbar: true, alwaysOnTop: true, focusable: false, hasShadow: false,
        show: false, backgroundColor: '#00000000', enableLargerThanScreen: true,
        webPreferences: { backgroundThrottling: false },
      },
    };
  });
  w.webContents.on('did-create-window', (child, { frameName }) => {
    bugWins.set(frameName, child);
    child.setAlwaysOnTop(true, 'screen-saver');
    child.setIgnoreMouseEvents(true);
    try { child.setContentProtection(!!store.settings.hideFromCapture); } catch { /* ignora */ }
    child.on('closed', () => { if (bugWins.get(frameName) === child) bugWins.delete(frameName); });
  });
}
ipcMain.on('bug-rect', (_e, name, r) => {
  const b = bugWins.get(String(name));
  if (!b || b.isDestroyed() || !r || !area) return;
  const n = (v) => (Number.isFinite(v) ? Math.round(v) : null);
  const x = n(r.x), y = n(r.y), w = n(r.w), h = n(r.h);
  if (x === null || y === null || !w || !h || w < 1 || h < 1 || w > 640 || h > 640) return;
  b.setBounds({ x: area.x + x, y: area.y + y, width: w, height: h });
  if (!b.isVisible() && !store.settings.hidden && !fsHidden) { b.showInactive(); keepOnTop(true); }
});

function logLine(s) {
  try { fs.appendFileSync(path.join(app.getPath('userData'), 'aracne.log'), `${new Date().toISOString()} ${s}\n`); } catch { /* ignora */ }
}

// ---------- clicável só sobre a aranha, com "batimento" de segurança ----------
let interactive = false;
let lastBeat = Date.now();
function setInteractive(on) {
  on = !!on;
  if (!win || win.isDestroyed() || on === interactive) return;
  interactive = on;
  win.setIgnoreMouseEvents(!on);
}
// se a página travar, a janela volta a deixar o clique passar (nunca prende o mouse)
setInterval(() => { if (interactive && Date.now() - lastBeat > 1000) setInteractive(false); }, 500);

// monitor mudou (resolução, monitor ligado/desligado): nova área de trabalho
function onDisplaysChanged() {
  const ref = areaInfo && areaInfo.primary ? JSON.stringify(areaInfo.primary) : '';
  areaInfo = computeArea();
  send('area', areaInfo);
  // a tela de referência mudou: a percepção de tela precisa olhar para a nova
  if (ref && ref !== JSON.stringify(areaInfo.primary)) { screenSourceId = null; send('command', 'screen-changed'); }
  if (lastWebMsg) applyWebMsg(lastWebMsg);
}

// ---------- cursor global ----------
// manda o ponto com o instante da leitura (a velocidade na página sai certa mesmo quando as
// mensagens chegam juntas) e, quando o cursor para, uma última amostra repetida (velocidade zero)
let lastCursor = { x: NaN, y: NaN, b: false, t: 0, parado: true };
function pollCursor() {
  if (!win || store.settings.hidden) return;
  const p = screen.getCursorScreenPoint();
  let b = false;
  try { b = leftDown(); } catch { /* ignora */ }
  const t = performance.now() / 1000;
  if (p.x === lastCursor.x && p.y === lastCursor.y && b === lastCursor.b) {
    if (!lastCursor.parado && t - lastCursor.t > 0.05) {
      lastCursor.parado = true;
      send('cursor', { x: p.x - area.x, y: p.y - area.y, b, t });
    }
    return;
  }
  lastCursor = { x: p.x, y: p.y, b, t, parado: false };
  send('cursor', { x: p.x - area.x, y: p.y - area.y, b, t });
}

// ---------- teclado / cliques globais (só sabe que algo aconteceu, nunca qual tecla) ----------
function startInputHook() {
  if (!uIOhook) return;
  uIOhook.on('keydown', () => { if (store.settings.senseInput && Date.now() - ultimoToque > 400) send('input', 'key'); });
  uIOhook.on('mousedown', () => { if (store.settings.senseInput) send('input', 'click'); });
  uIOhook.on('wheel', () => { if (store.settings.senseInput) send('input', 'wheel'); });
  try { uIOhook.start(); } catch (e) { console.error('uiohook indisponível', e); uIOhook = null; }
}

// ---------- percepção de mudanças na tela (nada é salvo nem enviado para fora) ----------
// O processo principal só descobre QUAL fonte de captura é o monitor principal (uma vez);
// a página abre um fluxo de vídeo leve dessa fonte e faz a amostragem. Capturar quadros
// aqui com getSources custava ~0,4 s por chamada e travava o processo (e o ponteiro).
let screenSourceId = null;
async function findPrimarySource() {
  const d = telaPrincipal();
  // miniaturas minúsculas: só para comparar a proporção de cada tela
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 64, height: 64 } });
  if (!sources.length) return null;
  const byId = sources.find((s) => s.display_id && String(s.display_id) === String(d.id));
  if (byId) return byId.id;
  if (sources.length === 1) return sources[0].id;
  // display_id às vezes vem vazio no Windows: escolhe a tela com a proporção do monitor principal
  const want = d.bounds.width / d.bounds.height;
  let best = sources[0], bestErr = Infinity;
  for (const s of sources) {
    const { width, height } = s.thumbnail.getSize();
    const err = height ? Math.abs(width / height - want) : Infinity;
    if (err < bestErr) { bestErr = err; best = s; }
  }
  return best.id;
}
// grade de luminância da tela de referência (32x18), pedida pela página 4x por segundo
ipcMain.handle('screen-grid', async () => {
  if (!gdiGrade || !area) return null;
  try {
    const d = telaPrincipal();
    const r = screen.dipToScreenRect(null, d.bounds);
    // amostra 128x72 (rápida, sem média no Windows) e tira a média de blocos 4x4 para a grade 32x18
    const GW = 32, GH = 18, F = 4, AW = GW * F, AH = GH * F;
    const px = await gdiGrade(r.x, r.y, r.width, r.height, AW, AH);
    if (!px) return null;
    const lum = new Array(GW * GH).fill(0);
    for (let y = 0; y < AH; y++) {
      const linha = ((y / F) | 0) * GW;
      for (let x = 0; x < AW; x++) {
        const i = (y * AW + x) * 4;
        lum[linha + ((x / F) | 0)] += px[i + 2] * 0.3 + px[i + 1] * 0.59 + px[i] * 0.11; // BGRA
      }
    }
    for (let k = 0; k < lum.length; k++) lum[k] /= F * F;
    return { gw: GW, gh: GH, lum, ox: d.bounds.x - area.x, oy: d.bounds.y - area.y, dw: d.bounds.width, dh: d.bounds.height };
  } catch (e) { logLine('grade da tela: ' + e.message); return null; }
});
ipcMain.handle('screen-source', async () => {
  try {
    if (!screenSourceId) screenSourceId = await findPrimarySource();
    const d = telaPrincipal();
    const b = area || d.workArea;
    return { id: screenSourceId, ox: d.bounds.x - b.x, oy: d.bounds.y - b.y, dw: d.bounds.width, dh: d.bounds.height };
  } catch (e) {
    logLine('falha ao localizar a tela: ' + e.message);
    return null;
  }
});

// ---------- ícone da bandeja (desenhado por código, com supersampling) ----------
// Ícone "clássica angular": cabeça pequena, abdômen grande com losango vazado e pernas
// abertas com joelhos em ângulo. Desenhado numa grade de 32 unidades, com supersampling.
// cor = [r,g,b] da silhueta; contorno = [r,g,b] opcional (aparece em qualquer fundo)
const ICON_LEGS = [
  [[18, 11], [24, 4.5], [23, 0.8]], [[19, 13], [27, 9], [30, 4]],
  [[20, 17], [28, 16], [31, 22]], [[19, 20], [25, 24], [26, 31]],
];
function makeIcon(size, cor = [24, 22, 21], contorno = null) {
  const segs = [];
  for (const s of [1, -1]) for (const [p, q, r] of ICON_LEGS) {
    const X = (v) => 16 + (v - 16) * s;
    segs.push([X(p[0]), p[1], X(q[0]), q[1]], [X(q[0]), q[1], X(r[0]), r[1]]);
  }
  const segDist = (x, y, [ax, ay, bx, by]) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
  };
  // grow > 0 engorda a forma (para o contorno)
  const inside = (x, y, grow) => {
    if (Math.hypot(x - 16, y - 10.2) < 3.3 + grow) return true;
    if (((x - 16) / (7 + grow)) ** 2 + ((y - 19) / (7.6 + grow)) ** 2 < 1) return true;
    return segs.some((sg) => segDist(x, y, sg) < 1.15 + grow);
  };
  const losango = (x, y) => Math.abs(x - 16) / 1.6 + Math.abs(y - 18.8) / 2.6 <= 1;
  const halo = contorno ? 1.4 : 0;
  const sc = (32 + halo * 2) / size; // com contorno, sobra margem para ele
  const buf = Buffer.alloc(size * size * 4);
  const N = 4;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let fg = 0, hl = 0;
      for (let sy = 0; sy < N; sy++) for (let sx = 0; sx < N; sx++) {
        const x = (px + (sx + 0.5) / N) * sc - halo, y = (py + (sy + 0.5) / N) * sc - halo;
        if (inside(x, y, 0) && !losango(x, y)) fg++;
        else if (contorno && inside(x, y, halo)) hl++;
      }
      const i = (py * size + px) * 4, n = N * N;
      const a = (fg + hl) / n;
      const c = fg + hl ? (k) => Math.round((cor[k] * fg + (contorno ? contorno[k] : 0) * hl) / (fg + hl)) : () => 0;
      // bitmap nativo do Windows: BGRA
      buf[i] = c(2); buf[i + 1] = c(1); buf[i + 2] = c(0); buf[i + 3] = Math.round(a * 255);
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}
// bandeja: branca em barra escura, preta em barra clara
function trayIcon() {
  const dark = nativeTheme.shouldUseDarkColorsForSystemIntegratedUI ?? nativeTheme.shouldUseDarkColors;
  return makeIcon(32, dark ? [242, 242, 242] : [24, 22, 21]);
}
// ícone grande (janelas): preto com contorno branco
function appIcon(size = 64) { return makeIcon(size, [24, 22, 21], [250, 250, 248]); }

function levelOf(pet) { return Progresso.nivel(Progresso.xpDe(pet)); }
function trayLabel() {
  const pet = store.pet || {};
  const p = Progresso.progresso(Progresso.xpDe(pet));
  return T('trayLabel', { name: store.settings.name || 'Ferlinha', level: p.nivel, pct: Math.floor(p.frac * 100), prey: pet.eaten || 0 });
}
const looksOf = (pet) => (pet && pet.stats) || {};

// ---------- PC acordado: não deixa a tela apagar nem bloquear ----------
// 1) pede ao Windows para manter a tela ligada (powerSaveBlocker);
// 2) se o PC ficar parado por um tempo, aperta a tecla fantasma F15 (zera o contador de inatividade,
//    que é o que faz a tela bloquear em PCs com política de bloqueio por tempo).
let bloqueioTela = null, ultimoToque = 0, ociosoAntes = 0, toqueEm = 0;
function aplicarAcordado() {
  const on = !!store.settings.keepAwake;
  if (on && (bloqueioTela == null || !powerSaveBlocker.isStarted(bloqueioTela))) bloqueioTela = powerSaveBlocker.start('prevent-display-sleep');
  if (!on && bloqueioTela != null) { try { powerSaveBlocker.stop(bloqueioTela); } catch { /* ignora */ } bloqueioTela = null; }
}
function tocar() {
  if (!toqueFantasma) return;
  ociosoAntes = ociosoReal(); toqueEm = Date.now(); ultimoToque = toqueEm;
  try { toqueFantasma(); } catch { /* ignora */ }
}
// tempo parado de verdade: os toques do app zeram o contador do Windows, então descontamos
function ociosoReal() {
  const sis = powerMonitor.getSystemIdleTime();
  if (toqueEm) {
    const desde = (Date.now() - toqueEm) / 1000;
    if (sis >= desde - 1.5) return ociosoAntes + desde;
    toqueEm = 0; // a pessoa mexeu de verdade depois do toque
  }
  return sis;
}
setInterval(() => {
  if (store.settings.keepAwake && powerMonitor.getSystemIdleTime() >= 40) tocar();
}, 15000);

function marcarMonitor(id, on) {
  const cur = new Set(telasUsadas().map((x) => String(x.id)));
  if (on) cur.add(id); else cur.delete(id);
  if (!cur.size) { buildMenu(); return; } // precisa ficar em pelo menos um
  store.settings.monitors = [...cur];
  setSetting('allMonitors', cur.size === screen.getAllDisplays().length);
  onDisplaysChanged();
}
function listaMonitores() {
  const prim = screen.getPrimaryDisplay().id;
  const usadas = new Set(telasUsadas().map((d) => d.id));
  return screen.getAllDisplays().map((dd, i) => ({
    id: String(dd.id), n: i + 1, primary: dd.id === prim, w: dd.size.width, h: dd.size.height,
    on: usadas.has(dd.id), unico: usadas.size === 1 && usadas.has(dd.id),
  }));
}
// um ajuste mudou (pelo menu ou pelo Ninho): grava e aplica o que precisa
function aplicarAjuste(key, value) {
  if (key === 'startWithWindows') { app.setLoginItemSettings({ openAtLogin: !!value }); buildMenu(); return; }
  if (key === 'lang') { store.settings.lang = value; applyLang(); saveStore(); send('lang', LANG); buildMenu(); return; }
  // tamanho pelo nome (jeito antigo): vira o número correspondente
  if (key === 'size') { setSetting('sizeMul', TAMANHOS[value] || 1); return; }
  setSetting(key, value);
  if (key === 'allMonitors') onDisplaysChanged();
  else if (key === 'hideFullscreen') pollFullscreen();
  else if (key === 'hideFromCapture') applyCaptureProtection();
  else if (key === 'keepAwake') aplicarAcordado();
}

function setSetting(key, value) {
  store.settings[key] = value;
  saveStore();
  send('settings', store.settings);
  buildMenu();
}

let hiddenUntil = 0;
function setHidden(h, minutes) {
  clearTimeout(hideTimer);
  store.settings.hidden = h;
  hiddenUntil = h && minutes ? Date.now() + minutes * 60000 : 0;
  saveStore();
  applyVisibility();
  if (h && minutes) hideTimer = setTimeout(() => setHidden(false), minutes * 60000);
  buildMenu();
}

function buildMenu() {
  const S = store.settings;
  const radio = (key, options) => options.map(([value, label]) => ({
    label, type: 'radio', checked: S[key] === value, click: () => setSetting(key, value),
  }));
  const opts = (key, dict) => Object.keys(dict).map((k) => [isNaN(+k) ? k : +k, dict[k]]);
  const menu = Menu.buildFromTemplate([
    { label: trayLabel(), enabled: false },
    { label: T('openNest'), click: openNest },
    { label: T('takePhoto', { name: S.name || 'Ferlinha' }), enabled: !S.hidden && !fsHidden, click: async () => { if (await takePhoto({ reason: 'manual' })) notify(T('photoOk'), T('photoOkBody'), abrirEm('album')); } },
    { type: 'separator' },
    { label: S.hidden ? (hiddenUntil ? T('showSpiderUntil', { time: new Date(hiddenUntil).toLocaleTimeString(LANG === 'pt' ? 'pt-BR' : 'en-US', { hour: '2-digit', minute: '2-digit' }) }) : T('showSpider')) : T('hideSpider'), click: () => setHidden(!S.hidden) },
    { label: T('hideFor'), submenu: [10, 30, 60, 120].map((n) => ({ label: n < 60 ? T('minutes', { n }) : T('hours', { n: n / 60 }), click: () => setHidden(true, n) })) },
    { type: 'separator' },
    // as marcas da barra do Ninho; com um tamanho entre duas delas, nenhuma fica marcada
    { label: T('size'), submenu: Object.keys(TAMANHOS).map((k) => ({
      label: T('sizes')[k], type: 'checkbox', checked: Math.abs((S.sizeMul || 1) - TAMANHOS[k]) < 0.005, click: () => setSetting('sizeMul', TAMANHOS[k]),
    })) },
    { label: T('species'), submenu: (() => {
      // só os visuais liberados; os outros se descobrem no Ninho
      const st = looksOf(store.pet);
      const lib = opts('palette', T('palettes')).filter(([k]) => Progresso.liberado(k, st) || k === S.palette);
      const falta = Progresso.ORDEM_VISUAIS.length - lib.length;
      return [...radio('palette', lib), ...(falta > 0 ? [{ type: 'separator' }, { label: T('looksLocked', { n: falta }), click: openNest }] : [])];
    })() },
    { label: T('web'), submenu: [
      ...radio('webCorner', opts('webCorner', T('corners'))),
      { type: 'separator' },
      { label: T('clearWeb'), click: () => { store.web = null; saveStore(); send('command', 'clear-web'); } },
    ] },
    { label: T('spawnInsect'), click: () => send('command', 'spawn-insect') },
    { type: 'separator' },
    { label: T('monitors'), submenu: [
      { label: T('allMonitors'), type: 'checkbox', checked: S.allMonitors !== false, click: (i) => { setSetting('allMonitors', i.checked); onDisplaysChanged(); } },
      { type: 'separator' },
      ...screen.getAllDisplays().map((dd, i) => {
        const prim = dd.id === screen.getPrimaryDisplay().id;
        const usadas = telasUsadas();
        const sel = usadas.some((u) => u.id === dd.id);
        return {
          label: (prim ? T('monitorPrimary', { n: i + 1 }) : T('monitorN', { n: i + 1 })) + `  ${dd.size.width}×${dd.size.height}`,
          type: 'checkbox', checked: sel, enabled: !(sel && usadas.length === 1),
          click: (it) => marcarMonitor(String(dd.id), it.checked),
        };
      }),
    ] },
    { label: T('huntCursor'), type: 'checkbox', checked: S.huntCursor, click: (i) => setSetting('huntCursor', i.checked) },
    { label: T('playCursor') + (SetCursorPos ? '' : T('unavailable')), enabled: !!SetCursorPos, submenu: [
      { label: T('on'), type: 'checkbox', checked: S.playCursor, click: (i) => setSetting('playCursor', i.checked) },
      { type: 'separator' },
      ...radio('playIdleMin', opts('playIdleMin', T('playAfter'))),
    ] },
    { label: T('senseScreen'), type: 'checkbox', checked: S.senseScreen, click: (i) => setSetting('senseScreen', i.checked) },
    { label: T('senseInput') + (uIOhook ? '' : T('unavailable')), type: 'checkbox', enabled: !!uIOhook, checked: S.senseInput, click: (i) => setSetting('senseInput', i.checked) },
    { label: T('showStatus'), type: 'checkbox', checked: S.showStatus, click: (i) => setSetting('showStatus', i.checked) },
    { label: T('hideFullscreen'), type: 'checkbox', checked: S.hideFullscreen !== false, enabled: !!SHQueryUserNotificationState, click: (i) => { setSetting('hideFullscreen', i.checked); pollFullscreen(); } },
    { label: T('hideFromCapture'), type: 'checkbox', checked: !!S.hideFromCapture, click: (i) => { setSetting('hideFromCapture', i.checked); applyCaptureProtection(); } },
    { label: T('language'), submenu: [['auto', T('langAuto')], ['pt', 'Português'], ['en', 'English']].map(([v, l]) => ({
      label: l, type: 'radio', checked: (S.lang || 'auto') === v,
      click: () => { store.settings.lang = v; applyLang(); saveStore(); send('lang', LANG); buildMenu(); },
    })) },
    { label: T('keepAwake') + (toqueFantasma ? '' : T('unavailable')), type: 'checkbox', checked: !!S.keepAwake, click: (i) => aplicarAjuste('keepAwake', i.checked) },
    { label: T('startWithWindows'), type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    upd.ready
      ? { label: T('restartToUpdate', { v: upd.ready }), click: installUpdateNow }
      : { label: upd.checking ? T('checking') : T('checkUpdates'), enabled: !upd.checking, click: () => checkUpdatesNow() },
    ...(canAutoUpdate() ? [{ label: T('autoUpdate'), type: 'checkbox', checked: S.autoUpdate !== false, click: (i) => setSetting('autoUpdate', i.checked) }] : []),
    { label: T('help'), click: showHelp },
    { label: T('openLogs'), click: () => shell.openPath(app.getPath('userData')) },
    // testes: só rodando do código-fonte (npm start); no app instalado ou portátil não aparecem,
    // porque a troca de pele simulada daria XP de verdade
    ...(app.isPackaged ? [] : [{ label: T('tests'), submenu: [
      { label: T('testBug'), click: () => send('command', 'spawn-insect-test') },
      { label: T('testMolt'), click: () => send('command', 'debug-molt') },
    ] }]),
    { label: T('version', { v: app.getVersion() }), enabled: false },
    { type: 'separator' },
    { label: T('quit'), click: () => app.quit() },
  ]);
  if (tray) {
    tray.setContextMenu(menu);
    tray.setToolTip(trayLabel());
  }
  return menu;
}

// ---------- ajuda ----------
function showHelp() {
  dialog.showMessageBox({ type: 'info', title: T('helpTitle'), message: T('helpTitle'), detail: T('helpText', { name: store.settings.name || 'Ferlinha' }), buttons: [T('ok')], icon: appIcon(64) });
}

// ---------- idioma ----------
function applyLang() {
  const sys = I18N.pick(app.getPreferredSystemLanguages()[0] || app.getLocale());
  LANG = store.settings.lang === 'pt' || store.settings.lang === 'en' ? store.settings.lang : sys;
  T = I18N.make(LANG);
}

// ---------- avisos e álbum ----------
// avisos do Windows. O objeto precisa ficar guardado até o aviso sumir: se o coletor de lixo
// levar, o clique no balão não chega até aqui (era por isso que clicar não fazia nada).
const avisosVivos = new Set();
function notify(title, body, onClick) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon: appIcon(64) });
  avisosVivos.add(n);
  const solta = () => setTimeout(() => avisosVivos.delete(n), 60000);
  n.on('click', () => { avisosVivos.delete(n); if (onClick) onClick(); });
  n.on('close', solta);
  n.on('failed', () => avisosVivos.delete(n));
  n.show();
}
// abre o Ninho já numa aba e, se pedir, destacando um item (medalha, visual, inseto...)
const abrirEm = (tab, foco) => () => openNest({ tab, foco });
ipcMain.on('notify', (_e, kind, data) => {
  const name = store.settings.name || 'Ferlinha';
  if (kind === 'molt') notify(T('noteMolt', { name, level: (data && data.level) || '?' }), T('noteMoltBody'), abrirEm('mudas', 'muda-' + ((data && data.level) || '')));
  else if (kind === 'look' && data && Progresso.VISUAIS[data.look]) {
    notify(T('noteLook', { name, look: T('palettes.' + data.look) || data.look }), T('noteLookBody'), abrirEm('aranhas', 'vis-' + data.look));
    buildMenu();
  } else if (kind === 'medal' && data) {
    if (data.id === 'mestra') notify(T('noteMaster', { name }), T('noteMasterBody'), abrirEm('conquistas', 'conq-mestra'));
    else {
      const c = Conquistas.porId(data.id);
      if (c) {
        const metal = c.metal != null ? c.metal : c.niveis.length === 1 ? 2 : data.tier;
        notify(T('noteMedal', { name, tier: (T('n.tiers') || [])[metal] || '', medal: c.nome[LANG] || c.nome.pt }), T('noteMedalBody'), abrirEm('conquistas', 'conq-' + c.id));
      }
    }
  } else if (kind === 'medals' && data) notify(T('noteMedals', { name, n: data.n }), T('noteMedalBody'), abrirEm('conquistas'));
  else if (kind === 'rare' && data) notify(T('noteRare', { name, bug: T('bugs.' + data.type) || data.type, rarity: T('rarities.' + data.rarity) }), T('noteRareBody'), abrirEm('insetos', 'bug-' + data.type));
});
const albumDir = () => path.join(app.getPath('userData'), 'album');
let albumVersion = 0;
// foto de verdade: recorte da tela real (~360 px) em volta da aranha, no monitor onde ela está.
// Escondida das capturas de tela, ela não sai no recorte: aí a página a desenha por cima do fundo real.
let spiderSpot = null; // onde ela está (coordenadas da área), vem com o batimento da página
const validSpot = (s) => s && Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.r);
async function fotoDaTela(spot) {
  if (!gdiGrab || !area) return null;
  const protegida = !!store.settings.hideFromCapture;
  try {
    const s = validSpot(spot) ? spot : spiderSpot;
    let cx, cy, ladoDip;
    if (validSpot(s)) {
      cx = area.x + s.x; cy = area.y + s.y;
      // enquadra nela: o quadro acompanha o tamanho dela (pequena não vira um pontinho)
      ladoDip = Math.max(150, Math.min(360, s.r * 5));
    } else {
      const b = win.getBounds();
      cx = b.x + b.width / 2; cy = b.y + b.height / 2; ladoDip = 360;
    }
    const d = screen.getDisplayNearestPoint({ x: Math.round(cx), y: Math.round(cy) });
    const sf = d.scaleFactor || 1;
    ladoDip = Math.min(ladoDip, d.bounds.width, d.bounds.height);
    // o Ninho (ou outra janela nossa) na frente dela sai do quadro por um instante
    const quadro = { x: cx - ladoDip / 2, y: cy - ladoDip / 2, width: ladoDip, height: ladoDip };
    const cobre = (w) => {
      if (!w || w.isDestroyed() || !w.isVisible()) return false;
      const r = w.getBounds();
      return r.x < quadro.x + quadro.width && quadro.x < r.x + r.width && r.y < quadro.y + quadro.height && quadro.y < r.y + r.height;
    };
    const tirar = [nestWin].filter(cobre);
    for (const w of tirar) w.setOpacity(0);
    if (tirar.length) await new Promise((ok) => setTimeout(ok, 120));
    let bits = null, w = 0, mapa = null;
    try {
      // tudo em pixels físicos
      const db = screen.dipToScreenRect(null, d.bounds);
      const c = screen.dipToScreenPoint({ x: Math.round(cx), y: Math.round(cy) });
      w = Math.round(ladoDip * sf);
      const x = Math.max(db.x, Math.min(db.x + db.width - w, Math.round(c.x - w / 2)));
      const y = Math.max(db.y, Math.min(db.y + db.height - w, Math.round(c.y - w / 2)));
      bits = gdiGrab(x, y, w, w);
      // de coordenadas do mundo (DIP da área de trabalho) para pixels do recorte
      mapa = { sf, ox: (area.x - d.bounds.x) * sf + db.x - x, oy: (area.y - d.bounds.y) * sf + db.y - y };
    } finally {
      for (const j of tirar) if (!j.isDestroyed()) j.setOpacity(1);
    }
    if (!bits) return null;
    let img;
    if (protegida) {
      // a tela veio sem ela (e sem teia e insetos): a página desenha tudo por cima, no lugar certo
      const url = await comporFoto(bits, w, mapa);
      if (!url) return null;
      img = nativeImage.createFromDataURL(url);
    } else img = nativeImage.createFromBitmap(bits, { width: w, height: w });
    return w === 360 ? img : img.resize({ width: 360, height: 360, quality: 'best' });
  } catch (e) { logLine('foto da tela: ' + e.message); return null; }
}
// pede à página para montar a foto (fundo real + ela por cima); null se não responder a tempo
const fotosPedidas = new Map();
let fotoPedidoN = 0;
ipcMain.on('photo-composed', (_e, id, url) => {
  const ok = fotosPedidas.get(id);
  if (!ok) return;
  fotosPedidas.delete(id);
  ok(typeof url === 'string' && url.startsWith('data:image/png;base64,') ? url : null);
});
function comporFoto(bits, w, mapa) {
  return new Promise((ok) => {
    const id = ++fotoPedidoN;
    fotosPedidas.set(id, ok);
    send('photo-compose', { id, w, bits, ...mapa });
    setTimeout(() => { if (fotosPedidas.delete(id)) ok(null); }, 2500);
  });
}
// "fotografa" a aranha onde ela está
async function takePhoto(info = {}) {
  if (!win || win.isDestroyed() || !win.isVisible()) return false;
  try {
    const img = (await fotoDaTela(info.spot)) || (await win.webContents.capturePage());
    if (img.isEmpty()) return false;
    fs.mkdirSync(albumDir(), { recursive: true });
    const file = Date.now() + '.png';
    fs.writeFileSync(path.join(albumDir(), file), img.toPNG());
    store.album.push({ file, reason: String(info.reason || 'manual'), type: info.type || null, level: info.level || null, date: Date.now() });
    while (store.album.length > 60) { const old = store.album.shift(); try { fs.unlinkSync(path.join(albumDir(), old.file)); } catch { /* ignora */ } }
    albumVersion++;
    saveStore();
    send('command', 'photo-taken');
    return true;
  } catch (e) { logLine('foto: ' + e.message); return false; }
}
ipcMain.on('photo', (_e, info) => { takePhoto(info || {}); });
// apaga uma foto do álbum (só as que estão na lista: nada de caminhos vindos de fora)
ipcMain.handle('nest-album-delete', (_e, file) => {
  const i = store.album.findIndex((a) => a.file === file);
  if (i < 0) return false;
  const [a] = store.album.splice(i, 1);
  try { fs.unlinkSync(path.join(albumDir(), path.basename(a.file))); } catch { /* já não existia */ }
  albumVersion++;
  saveStore();
  return true;
});
ipcMain.handle('nest-album', () => store.album.map((a) => {
  let url = null;
  try { url = 'data:image/png;base64,' + fs.readFileSync(path.join(albumDir(), a.file)).toString('base64'); } catch { /* sem arquivo */ }
  return { ...a, url };
}).filter((a) => a.url));

// ---------- tela cheia: some quando um jogo, vídeo em tela cheia ou apresentação está na frente ----------
let SHQueryUserNotificationState = null;
try { SHQueryUserNotificationState = require('koffi').load('shell32.dll').func('int __stdcall SHQueryUserNotificationState(_Out_ int *state)'); } catch { SHQueryUserNotificationState = null; }
let fsHidden = false;
function fullscreenNow() {
  if (!SHQueryUserNotificationState) return false;
  try { const st = [0]; SHQueryUserNotificationState(st); return st[0] === 2 || st[0] === 3 || st[0] === 4; } catch { return false; }
}
function pollFullscreen() {
  const want = store.settings.hideFullscreen !== false && fullscreenNow();
  if (want === fsHidden) return;
  fsHidden = want;
  applyVisibility();
  if (want && !store.settings.fsNoticeShown) {
    store.settings.fsNoticeShown = true; saveStore();
    notify(T('fullscreenTitle'), T('fullscreenBody', { name: store.settings.name || 'Ferlinha' }));
  }
}
// visível = não escondida pelo usuário e sem app em tela cheia na frente
function applyVisibility() {
  if (!win) return;
  const visible = !store.settings.hidden && !fsHidden;
  if (!visible) {
    send('command', 'hide'); win.hide();
    restoreSystemCursor();
    if (webWin && !webWin.isDestroyed()) webWin.hide();
    for (const b of bugWins.values()) if (!b.isDestroyed()) b.hide();
  } else {
    send('command', 'show');
    showWinIfReady();
    if (lastWebMsg) applyWebMsg(lastWebMsg);
    keepOnTop(true);
  }
}
// esconder das capturas de tela (opção)
function applyCaptureProtection() {
  const on = !!store.settings.hideFromCapture;
  for (const w of [win, webWin, ...bugWins.values()]) if (w && !w.isDestroyed()) { try { w.setContentProtection(on); } catch { /* ignora */ } }
}

// ---------- atualizações (versões publicadas no GitHub) ----------
// Instalado: baixa sozinho em segundo plano e instala ao reiniciar (ou ao fechar o app).
// Portátil / código-fonte: só avisa e abre a página de download.
let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch { autoUpdater = null; }
const RELEASES_URL = 'https://github.com/F3RL4/aracne/releases/latest';
const isPortable = !!process.env.PORTABLE_EXECUTABLE_DIR;
const canAutoUpdate = () => app.isPackaged && !isPortable && !!autoUpdater;
const upd = { ready: null, checking: false };
const isNewer = (a, b) => {
  const pa = String(a).replace(/^v/, '').split('.').map(Number), pb = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
};
function setupUpdater() {
  if (!canAutoUpdate()) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    upd.ready = info.version;
    buildMenu();
    askToRestart();
  });
  autoUpdater.on('error', (e) => logLine('atualização: ' + (e && e.message)));
  // automático: no máximo uma vez por semana (o botão "Verificar atualizações" checa na hora)
  const SEMANA = 7 * 24 * 3600 * 1000;
  const auto = () => {
    if (store.settings.autoUpdate === false || upd.ready) return;
    if (Date.now() - (store.settings.lastUpdateCheck || 0) < SEMANA) return;
    store.settings.lastUpdateCheck = Date.now();
    saveStore();
    autoUpdater.checkForUpdates().catch(() => {});
  };
  setTimeout(auto, 60000);
  setInterval(auto, 6 * 3600 * 1000);
}
async function checkUpdatesNow() {
  if (upd.ready) return installUpdateNow();
  if (upd.checking) return;
  upd.checking = true; buildMenu();
  const box = (message, buttons = [T('ok')]) => dialog.showMessageBox({ type: 'info', title: 'Aracne', message, buttons, icon: appIcon(64) });
  try {
    if (canAutoUpdate()) {
      const r = await autoUpdater.checkForUpdates();
      const v = r && r.updateInfo && r.updateInfo.version;
      if (v && isNewer(v, app.getVersion())) {
        if (!upd.ready) await box(T('updateFound', { v }));
      } else await box(T('upToDate', { v: app.getVersion() }));
    } else {
      const res = await net.fetch('https://api.github.com/repos/F3RL4/aracne/releases/latest', { headers: { Accept: 'application/vnd.github+json' } });
      const v = res.ok ? String((await res.json()).tag_name || '').replace(/^v/, '') : null;
      if (!v) throw new Error('resposta ' + res.status);
      if (isNewer(v, app.getVersion())) {
        const r = await box(T('updatePortable', { v }), [T('download'), T('later')]);
        if (r.response === 0) shell.openExternal(RELEASES_URL);
      } else await box(T('upToDate', { v: app.getVersion() }));
    }
  } catch (e) {
    logLine('verificar atualizações: ' + (e && e.message));
    await box(T('updateError'));
  } finally {
    upd.checking = false; buildMenu();
  }
}
// atualização baixada: pergunta com uma janelinha simples (espera sair de app em tela cheia)
let askedFor = null;
async function askToRestart() {
  if (!upd.ready || askedFor === upd.ready) return;
  if (fsHidden) { setTimeout(askToRestart, 5000); return; }
  askedFor = upd.ready;
  const r = await dialog.showMessageBox({
    type: 'info', title: T('updateAskTitle'), icon: appIcon(64),
    message: T('updateAsk', { v: upd.ready }),
    detail: T('updateAskDetail', { name: store.settings.name || 'Ferlinha' }),
    buttons: [T('restartNow'), T('updateLater')], defaultId: 0, cancelId: 1, noLink: true,
  });
  if (r.response === 0) installUpdateNow();
}
function installUpdateNow() {
  restoreSystemCursor();
  send('command', 'save');
  saveStore(true);
  setTimeout(() => autoUpdater.quitAndInstall(true, true), 400); // instala em silêncio e reabre
}

// ---------- Ninho (janela normal com o perfil da aranha e os ajustes) ----------
let nestWin = null;
// alvo: { tab, foco, novidades } — aba a abrir e item a destacar
function openNest(alvo) {
  alvo = alvo && typeof alvo === 'object' && (alvo.tab || alvo.novidades) ? alvo : null;
  if (nestWin && !nestWin.isDestroyed()) {
    if (nestWin.isMinimized()) nestWin.restore();
    nestWin.show(); nestWin.focus();
    if (alvo) nestWin.webContents.send('nest-focus', alvo);
    return;
  }
  send('command', 'save'); // dados frescos
  const area = screen.getPrimaryDisplay().workAreaSize;
  nestWin = new BrowserWindow({
    width: Math.min(1120, area.width - 40), height: Math.min(780, area.height - 40), minWidth: 860, minHeight: 560, title: T('nest'),
    icon: appIcon(64), autoHideMenuBar: true, backgroundColor: '#f4f1ea', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  nestWin.setMenu(null);
  nestWin.loadFile(path.join(__dirname, 'renderer', 'nest.html'));
  nestWin.once('ready-to-show', () => nestWin.show());
  if (alvo) nestWin.webContents.once('did-finish-load', () => setTimeout(() => { if (nestWin && !nestWin.isDestroyed()) nestWin.webContents.send('nest-focus', alvo); }, 300));
  nestWin.on('closed', () => { nestWin = null; });
}
// o que o Ninho pode mudar (e com que valores)
const NEST_KEYS = {
  name: (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= 24,
  palette: (v) => Progresso.liberado(v, looksOf(store.pet)) || (v === store.settings.palette && !!Progresso.VISUAIS[v]),
  size: (v) => Object.prototype.hasOwnProperty.call(TAMANHOS, v),
  sizeMul: (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0.5 && v <= 2,
  webCorner: (v) => ['random', 'auto', 'tl', 'tr', 'bl', 'br', 'off'].includes(v),
  allMonitors: (v) => typeof v === 'boolean',
  playCursor: (v) => typeof v === 'boolean',
  huntCursor: (v) => typeof v === 'boolean',
  showStatus: (v) => typeof v === 'boolean',
  playIdleMin: (v) => [1, 2, 5, 10].includes(v),
  senseScreen: (v) => typeof v === 'boolean',
  senseInput: (v) => typeof v === 'boolean',
  hideFullscreen: (v) => typeof v === 'boolean',
  hideFromCapture: (v) => typeof v === 'boolean',
  autoUpdate: (v) => typeof v === 'boolean',
  keepAwake: (v) => typeof v === 'boolean',
  startWithWindows: (v) => typeof v === 'boolean',
  lang: (v) => ['auto', 'pt', 'en'].includes(v),
};
ipcMain.handle('nest-data', () => ({
  settings: store.settings, pet: store.pet, lang: LANG, albumVersion, albumCount: store.album.length, version: app.getVersion(), updateReady: upd.ready,
  status: store.settings.hidden || fsHidden ? '' : lastStatus,
  // o que a aba Ajustes precisa mostrar além dos ajustes gravados
  sistema: {
    startWithWindows: app.getLoginItemSettings().openAtLogin, canAutoUpdate: canAutoUpdate(), hasInputHook: !!uIOhook,
    canMoveCursor: !!SetCursorPos, canKeepAwake: !!toqueFantasma, canFullscreen: !!SHQueryUserNotificationState, monitores: listaMonitores(),
  },
}));
// botões de ação do Ninho (os mesmos do menu da bandeja)
ipcMain.on('nest-action', async (_e, a) => {
  if (a === 'spawn') send('command', 'spawn-insect');
  else if (a === 'photo') { if (await takePhoto({ reason: 'manual' })) notify(T('photoOk'), T('photoOkBody')); }
  else if (a === 'toggle') setHidden(!store.settings.hidden);
  else if (a === 'clearWeb') { store.web = null; saveStore(); send('command', 'clear-web'); }
  else if (a === 'update') checkUpdatesNow();
  else if (a === 'help') showHelp();
  else if (a === 'logs') shell.openPath(app.getPath('userData'));
});
ipcMain.on('nest-set', (_e, key, value) => {
  if (key === 'monitor' && value && typeof value.id === 'string') { marcarMonitor(value.id, !!value.on); return; }
  if (!NEST_KEYS[key] || !NEST_KEYS[key](value)) return;
  aplicarAjuste(key, key === 'name' ? value.trim() : value);
});

// ---------- IPC ----------
ipcMain.handle('init', () => ({
  settings: store.settings, pet: store.pet, web: store.web, hasInputHook: !!uIOhook, canMoveCursor: !!SetCursorPos, lang: LANG,
  area: areaInfo,
}));
// janela da aranha segue a aranha
ipcMain.on('win-rect-sync', (e, r) => { placeWin(r); e.returnValue = true; });
ipcMain.on('win-rect', (_e, r) => placeWin(r));
function placeWin(r) {
  if (!win || win.isDestroyed() || !r) return;
  const n = (v) => (Number.isFinite(v) ? Math.round(v) : null);
  const x = n(r.x), y = n(r.y), w = n(r.w), h = n(r.h);
  if (x === null || y === null || !w || !h || w < 1 || h < 1) return;
  win.setBounds({ x: area.x + x, y: area.y + y, width: Math.min(w, area.width), height: Math.min(h, area.height) });
  if (!winPlaced) { winPlaced = true; showWinIfReady(); }
  keepOnTop();
}
// janela da teia
ipcMain.on('web-set', (_e, m) => { lastWebMsg = m || null; applyWebMsg(lastWebMsg); });
ipcMain.on('web-pull', (_e, p) => { if (webWin && !webWin.isDestroyed()) webWin.webContents.send('web-pull', p); });
ipcMain.on('web-progress', (_e, p) => { if (webWin && !webWin.isDestroyed()) webWin.webContents.send('web-progress', p); });
ipcMain.on('set-cursor', (_e, p) => {
  if (!SetCursorPos || !win || !store.settings.playCursor || !p) return;
  const x = Number(p.x), y = Number(p.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  // coordenadas da área de trabalho (DIP) -> pixels físicos da tela
  const pt = screen.dipToScreenPoint({ x: Math.round(area.x + x), y: Math.round(area.y + y) });
  try { SetCursorPos(pt.x, pt.y); } catch { /* ignora */ }
  if (store.settings.keepAwake && Date.now() - ultimoToque > 20000) tocar();
});
ipcMain.on('interactive', (_e, on) => { lastBeat = Date.now(); setInteractive(on); });
ipcMain.on('beat', (_e, s) => { lastBeat = Date.now(); if (validSpot(s)) spiderSpot = s; });
let lastStatus = '';
ipcMain.on('status', (_e, t) => { lastStatus = String(t || '').slice(0, 200); });
// esconder (true, repetido como batimento) / devolver (false) o ponteiro do sistema
ipcMain.on('hide-cursor', (_e, on) => {
  if (!sysCursor) return;
  if (on && store.settings.playCursor) { sysCursor.beat = Date.now(); try { sysCursor.hide(); } catch { /* ignora */ } }
  else restoreSystemCursor();
});
ipcMain.on('save-pet', (_e, data) => {
  if (!data || typeof data !== 'object') return;
  const prevLevel = levelOf(store.pet), prevLooks = (looksOf(store.pet).looks || []).length;
  if (data.pet) store.pet = data.pet;
  if (data.web !== undefined) store.web = data.web;
  saveStore();
  if (levelOf(store.pet) !== prevLevel || (looksOf(store.pet).looks || []).length !== prevLooks) buildMenu();
  else if (tray) tray.setToolTip(trayLabel());
});
ipcMain.on('menu', () => { if (win) buildMenu().popup({ window: win }); });

// ---------- ciclo de vida ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (store.settings.hidden) setHidden(false);
    else if (Notification.isSupported()) new Notification({ title: T('alreadyRunningTitle'), body: T('alreadyRunning') }).show();
  });

  app.whenReady().then(() => {
    // mesmo identificador do instalador (avisos do Windows abrem o app instalado);
    // em desenvolvimento, outro identificador para não misturar com o instalado
    const APP_ID = app.isPackaged ? 'io.github.f3rl4.aracne' : 'io.github.f3rl4.aracne.dev';
    app.setAppUserModelId(APP_ID);
    // versões antigas registravam o 'Iniciar com o Windows' com outro nome: migra
    if (app.isPackaged) {
      try {
        if (app.getLoginItemSettings({ name: 'aracne.desktop' }).openAtLogin) {
          app.setLoginItemSettings({ openAtLogin: false, name: 'aracne.desktop' });
          app.setLoginItemSettings({ openAtLogin: true });
        }
      } catch { /* ignora */ }
    }
    loadStore();
    // instalação nova: já começa iniciando com o Windows (dá para desligar no Ninho ou no menu).
    // A pasta de build (win-unpacked), usada só para testar o pacote, não se registra: senão o
    // Windows passaria a abrir essa cópia no lugar da instalada.
    if (primeiraExecucao && app.isPackaged && !isPortable && !/[\\/]win-unpacked[\\/]/i.test(process.execPath)) {
      try { app.setLoginItemSettings({ openAtLogin: true }); } catch { /* ignora */ }
    }
    applyLang();
    createWindow();
    // atualizou: mostra as novidades da versão (na primeira instalação não)
    const versao = app.getVersion();
    // (quem vem de versões sem esse registro, mas já tem aranha, também está atualizando)
    const anterior = store.lastVersion || (store.pet ? 'antiga' : null);
    if (anterior && anterior !== versao) setTimeout(() => openNest({ tab: 'novidades', novidades: true }), 5000);
    if (store.lastVersion !== versao) { store.lastVersion = versao; saveStore(); }
    tray = new Tray(trayIcon());
    // tema do Windows mudou: troca a cor do ícone da bandeja
    nativeTheme.on('updated', () => { if (tray) tray.setImage(trayIcon()); });
    tray.on('click', () => setHidden(!store.settings.hidden));
    tray.on('double-click', () => openNest());
    buildMenu();

    globalShortcut.register('Control+Alt+Shift+S', () => setHidden(!store.settings.hidden));
    globalShortcut.register('Control+Alt+Shift+Q', () => app.quit());

    setInterval(pollCursor, 16);
    // há quanto tempo o PC está sem uso (segundos) — para a brincadeira com o ponteiro
    setInterval(() => send('idle', ociosoReal()), 1000);
    aplicarAcordado();
    // monitores mudaram: a fonte de captura precisa ser descoberta de novo
    // (só quando muda de verdade: mudar a área útil, p. ex. a barra de tarefas, não conta;
    // e espera assentar, porque reabrir a captura de tela é caro e pode fazer a tela piscar)
    let screenChangeT = null;
    const screenChanged = () => {
      clearTimeout(screenChangeT);
      screenChangeT = setTimeout(() => { screenSourceId = null; send('command', 'screen-changed'); }, 2000);
    };
    screen.on('display-added', screenChanged);
    screen.on('display-removed', screenChanged);
    screen.on('display-metrics-changed', (_e, _d, changed) => {
      if (!changed || changed.some((k) => k !== 'workArea')) screenChanged();
    });
    startInputHook();
    setupUpdater();
    applyCaptureProtection();
    setInterval(pollFullscreen, 1500);

    screen.on('display-metrics-changed', onDisplaysChanged);
    screen.on('display-added', onDisplaysChanged);
    screen.on('display-removed', onDisplaysChanged);
    // recoloca as janelas no topo de vez em quando (a barra de tarefas cobre janelas pequenas)
    setInterval(() => keepOnTop(true), 1000);

    if (!store.pet && Notification.isSupported()) {
      new Notification({ title: T('arrivedTitle'), body: T('arrived') }).show();
    }
  });

  app.on('before-quit', () => {
    restoreSystemCursor();
    send('command', 'save');
    saveStore(true);
    if (uIOhook) { try { uIOhook.stop(); } catch { /* ignora */ } }
    globalShortcut.unregisterAll();
  });
  app.on('window-all-closed', () => app.quit());
}
