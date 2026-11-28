// Processo principal: janela transparente sobre a área de trabalho, bandeja,
// cursor global, teclado/cliques globais (uiohook) e percepção de mudanças na tela.
const {
  app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage,
  globalShortcut, desktopCapturer, Notification, powerMonitor,
} = require('electron');
const path = require('path');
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
let leftDown = () => false; // botão esquerdo pressionado agora?
// esconder o ponteiro do sistema enquanto ela o "morde" (a página desenha uma seta embaixo dela)
let sysCursor = null;
try {
  const koffi = require('koffi');
  const u32 = koffi.load('user32.dll');
  SetCursorPos = u32.func('int __stdcall SetCursorPos(int x, int y)');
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
function restoreSystemCursor() { try { if (sysCursor) sysCursor.restore(); } catch { /* ignora */ } }
// o ponteiro nunca pode ficar sumido: se a página parar de pedir, volta sozinho
setInterval(() => { if (sysCursor && sysCursor.hidden && Date.now() - sysCursor.beat > 800) restoreSystemCursor(); }, 300);
process.on('exit', restoreSystemCursor);
process.on('uncaughtException', (e) => { restoreSystemCursor(); console.error(e); });

const DEFAULTS = {
  name: 'Ferlinha',
  size: 'media', palette: 'noturna', webCorner: 'random',
  senseScreen: true, senseInput: true, huntCursor: true,
  playCursor: true, playIdleMin: 2, allMonitors: true,
  showStatus: false, hidden: false,
};
const store = { settings: { ...DEFAULTS }, pet: null, web: null };
let win = null;
let tray = null;
let hideTimer = null;

const stateFile = () => path.join(app.getPath('userData'), 'aracne-state.json');

function loadStore() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    store.settings = { ...DEFAULTS, ...(s.settings || {}) };
    store.pet = s.pet || null;
    store.web = s.web || null;
  } catch { /* primeira execução */ }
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

// mundo = retângulo que envolve as áreas de trabalho usadas; "rects" diz onde ela pode pisar
function computeArea() {
  const prim = screen.getPrimaryDisplay();
  const ds = store.settings.allMonitors !== false ? screen.getAllDisplays() : [prim];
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
  if (win && !win.isDestroyed() && winReady && winPlaced && !store.settings.hidden && !win.isVisible()) win.showInactive();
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
  if (!store.settings.hidden && !webWin.isVisible()) { webWin.showInactive(); keepOnTop(true); }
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
  try { if (win && !win.isDestroyed() && win.isVisible()) win.moveTop(); } catch { /* ignora */ }
}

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
  areaInfo = computeArea();
  send('area', areaInfo);
  if (lastWebMsg) applyWebMsg(lastWebMsg);
}

// ---------- cursor global ----------
let lastCursor = { x: NaN, y: NaN, b: false };
function pollCursor() {
  if (!win || store.settings.hidden) return;
  const p = screen.getCursorScreenPoint();
  let b = false;
  try { b = leftDown(); } catch { /* ignora */ }
  if (p.x === lastCursor.x && p.y === lastCursor.y && b === lastCursor.b) return;
  lastCursor = { x: p.x, y: p.y, b };
  send('cursor', { x: p.x - area.x, y: p.y - area.y, b });
}

// ---------- teclado / cliques globais (só sabe que algo aconteceu, nunca qual tecla) ----------
function startInputHook() {
  if (!uIOhook) return;
  uIOhook.on('keydown', () => { if (store.settings.senseInput) send('input', 'key'); });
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
  const d = screen.getPrimaryDisplay();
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
ipcMain.handle('screen-source', async () => {
  try {
    if (!screenSourceId) screenSourceId = await findPrimarySource();
    const d = screen.getPrimaryDisplay();
    const b = area || d.workArea;
    return { id: screenSourceId, ox: d.bounds.x - b.x, oy: d.bounds.y - b.y, dw: d.bounds.width, dh: d.bounds.height };
  } catch (e) {
    logLine('falha ao localizar a tela: ' + e.message);
    return null;
  }
});

// ---------- ícone da bandeja (desenhado por código, com supersampling) ----------
function makeIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 32;
  const legs = [];
  for (const side of [-1, 1]) {
    for (const [a, b] of [[[16, 13], [6, 3]], [[16, 14], [3, 11]], [[16, 17], [3, 22]], [[16, 18], [7, 30]]]) {
      legs.push([16 + (a[0] - 16) * side, a[1], 16 + (b[0] - 16) * side, b[1]]);
    }
  }
  const segDist = (x, y, [ax, ay, bx, by]) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
  };
  const inside = (x, y) => {
    if (((x - 16) / 5.5) ** 2 + ((y - 13) / 5) ** 2 < 1) return true;
    if (((x - 16) / 6.5) ** 2 + ((y - 22) / 7) ** 2 < 1) return true;
    return legs.some((l) => segDist(x, y, l) < 1.1);
  };
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let cov = 0;
      for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
        if (inside((px + (sx + 0.5) / 4) / s, (py + (sy + 0.5) / 4) / s)) cov++;
      }
      const i = (py * size + px) * 4;
      const eye = Math.hypot(px / s - 16, py / s - 10) < 2.2;
      buf[i] = eye ? 220 : 30; buf[i + 1] = eye ? 220 : 26; buf[i + 2] = eye ? 220 : 24;
      buf[i + 3] = Math.round((cov / 16) * 255);
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

function levelOf(pet) { return Math.floor(Math.sqrt(((pet && pet.xp) || 0) / 4)); }
function trayLabel() {
  const pet = store.pet || {};
  return (store.settings.name || 'Ferlinha') + ' · nível ' + levelOf(pet) + ' · ' + (pet.eaten || 0) + ' presas';
}

function setSetting(key, value) {
  store.settings[key] = value;
  saveStore();
  send('settings', store.settings);
  buildMenu();
}

function setHidden(h, minutes) {
  clearTimeout(hideTimer);
  store.settings.hidden = h;
  saveStore();
  if (!win) return;
  if (h) {
    send('command', 'hide'); win.hide();
    restoreSystemCursor();
    if (webWin && !webWin.isDestroyed()) webWin.hide();
  } else {
    send('command', 'show');
    showWinIfReady();
    if (lastWebMsg) applyWebMsg(lastWebMsg);
    keepOnTop(true);
  }
  if (h && minutes) hideTimer = setTimeout(() => setHidden(false), minutes * 60000);
  buildMenu();
}

function buildMenu() {
  const S = store.settings;
  const radio = (key, options) => options.map(([value, label]) => ({
    label, type: 'radio', checked: S[key] === value, click: () => setSetting(key, value),
  }));
  const menu = Menu.buildFromTemplate([
    { label: trayLabel(), enabled: false },
    { label: 'Abrir o Ninho (perfil e ajustes)', click: openNest },
    { type: 'separator' },
    { label: S.hidden ? 'Mostrar aranha' : 'Esconder aranha', click: () => setHidden(!S.hidden) },
    { label: 'Esconder por', submenu: [10, 30, 60, 120].map((m) => ({ label: m < 60 ? m + ' minutos' : (m / 60) + ' hora(s)', click: () => setHidden(true, m) })) },
    { type: 'separator' },
    { label: 'Tamanho', submenu: radio('size', [['pequena', 'Pequena'], ['media', 'Média'], ['grande', 'Grande'], ['gigante', 'Gigante']]) },
    { label: 'Espécie', submenu: radio('palette', [['noturna', 'Pernalta preta'], ['preta', 'Papa-moscas preta de pintas'], ['listrada', 'Listrada'], ['zebra', 'Zebra']]) },
    { label: 'Teia', submenu: [
      ...radio('webCorner', [['random', 'Canto aleatório'], ['auto', 'Canto mais próximo dela'], ['tl', 'Canto superior esquerdo'], ['tr', 'Canto superior direito'], ['bl', 'Canto inferior esquerdo'], ['br', 'Canto inferior direito'], ['off', 'Não tecer']]),
      { type: 'separator' },
      { label: 'Limpar teia', click: () => { store.web = null; saveStore(); send('command', 'clear-web'); } },
    ] },
    { label: 'Soltar um inseto agora', click: () => send('command', 'spawn-insect') },
    { type: 'separator' },
    { label: 'Andar por todos os monitores', type: 'checkbox', checked: S.allMonitors !== false, click: (i) => { setSetting('allMonitors', i.checked); onDisplaysChanged(); } },
    { label: 'Caçar o cursor do mouse', type: 'checkbox', checked: S.huntCursor, click: (i) => setSetting('huntCursor', i.checked) },
    { label: 'Brincar com o ponteiro quando o PC está parado' + (SetCursorPos ? '' : ' (indisponível)'), enabled: !!SetCursorPos, submenu: [
      { label: 'Ligado', type: 'checkbox', checked: S.playCursor, click: (i) => setSetting('playCursor', i.checked) },
      { type: 'separator' },
      ...radio('playIdleMin', [[1, 'Depois de 1 minuto parado'], [2, 'Depois de 2 minutos'], [5, 'Depois de 5 minutos'], [10, 'Depois de 10 minutos']]),
    ] },
    { label: 'Perceber mudanças na tela', type: 'checkbox', checked: S.senseScreen, click: (i) => setSetting('senseScreen', i.checked) },
    { label: 'Perceber teclado e cliques' + (uIOhook ? '' : ' (indisponível)'), type: 'checkbox', enabled: !!uIOhook, checked: S.senseInput, click: (i) => setSetting('senseInput', i.checked) },
    { label: 'Mostrar caixa de informações (o que ela está fazendo)', type: 'checkbox', checked: S.showStatus, click: (i) => setSetting('showStatus', i.checked) },
    { label: 'Iniciar com o Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    { label: 'Sair', click: () => app.quit() },
  ]);
  if (tray) {
    tray.setContextMenu(menu);
    tray.setToolTip(trayLabel());
  }
  return menu;
}

// ---------- Ninho (janela normal com o perfil da aranha e os ajustes) ----------
let nestWin = null;
function openNest() {
  if (nestWin && !nestWin.isDestroyed()) { nestWin.show(); nestWin.focus(); return; }
  send('command', 'save'); // dados frescos
  nestWin = new BrowserWindow({
    width: 660, height: 780, minWidth: 520, minHeight: 520, title: 'Ninho',
    icon: makeIcon(32), autoHideMenuBar: true, backgroundColor: '#f4f1ea', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  nestWin.setMenu(null);
  nestWin.loadFile(path.join(__dirname, 'renderer', 'nest.html'));
  nestWin.once('ready-to-show', () => nestWin.show());
  nestWin.on('closed', () => { nestWin = null; });
}
// o que o Ninho pode mudar (e com que valores)
const NEST_KEYS = {
  name: (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= 24,
  palette: (v) => ['noturna', 'preta', 'listrada', 'zebra'].includes(v),
  size: (v) => ['pequena', 'media', 'grande', 'gigante'].includes(v),
  webCorner: (v) => ['random', 'auto', 'tl', 'tr', 'bl', 'br', 'off'].includes(v),
  allMonitors: (v) => typeof v === 'boolean',
  playCursor: (v) => typeof v === 'boolean',
  huntCursor: (v) => typeof v === 'boolean',
  showStatus: (v) => typeof v === 'boolean',
};
ipcMain.handle('nest-data', () => ({ settings: store.settings, pet: store.pet }));
ipcMain.on('nest-set', (_e, key, value) => {
  if (!NEST_KEYS[key] || !NEST_KEYS[key](value)) return;
  setSetting(key, key === 'name' ? value.trim() : value);
  if (key === 'allMonitors') onDisplaysChanged();
});

// ---------- IPC ----------
ipcMain.handle('init', () => ({
  settings: store.settings, pet: store.pet, web: store.web, hasInputHook: !!uIOhook, canMoveCursor: !!SetCursorPos,
  area: areaInfo,
}));
// janela da aranha segue a aranha
ipcMain.on('win-rect', (_e, r) => {
  if (!win || win.isDestroyed() || !r) return;
  const n = (v) => (Number.isFinite(v) ? Math.round(v) : null);
  const x = n(r.x), y = n(r.y), w = n(r.w), h = n(r.h);
  if (x === null || y === null || !w || !h || w < 1 || h < 1) return;
  win.setBounds({ x: area.x + x, y: area.y + y, width: Math.min(w, area.width), height: Math.min(h, area.height) });
  if (!winPlaced) { winPlaced = true; showWinIfReady(); }
  keepOnTop();
});
// janela da teia
ipcMain.on('web-set', (_e, m) => { lastWebMsg = m || null; applyWebMsg(lastWebMsg); });
ipcMain.on('web-progress', (_e, p) => { if (webWin && !webWin.isDestroyed()) webWin.webContents.send('web-progress', p); });
ipcMain.on('set-cursor', (_e, p) => {
  if (!SetCursorPos || !win || !store.settings.playCursor || !p) return;
  const x = Number(p.x), y = Number(p.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  // coordenadas da área de trabalho (DIP) -> pixels físicos da tela
  const pt = screen.dipToScreenPoint({ x: Math.round(area.x + x), y: Math.round(area.y + y) });
  try { SetCursorPos(pt.x, pt.y); } catch { /* ignora */ }
});
ipcMain.on('interactive', (_e, on) => { lastBeat = Date.now(); setInteractive(on); });
ipcMain.on('beat', () => { lastBeat = Date.now(); });
// esconder (true, repetido como batimento) / devolver (false) o ponteiro do sistema
ipcMain.on('hide-cursor', (_e, on) => {
  if (!sysCursor) return;
  if (on && store.settings.playCursor) { sysCursor.beat = Date.now(); try { sysCursor.hide(); } catch { /* ignora */ } }
  else restoreSystemCursor();
});
ipcMain.on('save-pet', (_e, data) => {
  if (!data || typeof data !== 'object') return;
  const prevLevel = levelOf(store.pet);
  if (data.pet) store.pet = data.pet;
  if (data.web !== undefined) store.web = data.web;
  saveStore();
  if (levelOf(store.pet) !== prevLevel) buildMenu();
  else if (tray) tray.setToolTip(trayLabel());
});
ipcMain.on('menu', () => { if (win) buildMenu().popup({ window: win }); });

// ---------- ciclo de vida ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (store.settings.hidden) setHidden(false);
    else if (Notification.isSupported()) new Notification({ title: 'Aracne', body: 'Ela já está na sua tela. Use o ícone da bandeja para configurar.' }).show();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('aracne.desktop');
    loadStore();
    createWindow();
    tray = new Tray(makeIcon(32));
    tray.on('click', () => setHidden(!store.settings.hidden));
    tray.on('double-click', openNest);
    buildMenu();

    globalShortcut.register('Control+Alt+Shift+S', () => setHidden(!store.settings.hidden));
    globalShortcut.register('Control+Alt+Shift+Q', () => app.quit());

    setInterval(pollCursor, 16);
    // há quanto tempo o PC está sem uso (segundos) — para a brincadeira com o ponteiro
    setInterval(() => send('idle', powerMonitor.getSystemIdleTime()), 1000);
    // monitores mudaram: a fonte de captura precisa ser descoberta de novo
    for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) {
      screen.on(ev, () => { screenSourceId = null; send('command', 'screen-changed'); });
    }
    startInputHook();

    screen.on('display-metrics-changed', onDisplaysChanged);
    screen.on('display-added', onDisplaysChanged);
    screen.on('display-removed', onDisplaysChanged);
    // recoloca as janelas no topo de vez em quando (a barra de tarefas cobre janelas pequenas)
    setInterval(() => keepOnTop(true), 1000);

    if (!store.pet && Notification.isSupported()) {
      new Notification({ title: 'Aracne chegou', body: 'Clique no ícone da bandeja para esconder/mostrar. Botão direito nela abre o menu. Ctrl+Alt+Shift+Q sai.' }).show();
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
