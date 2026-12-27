// Ponte segura entre o processo principal e a página da aranha.
const { contextBridge, ipcRenderer } = require('electron');

const CHANNELS = ['cursor', 'input', 'screen', 'settings', 'command', 'idle', 'area', 'web-set', 'web-progress', 'web-pull', 'web-vento', 'lang', 'nest-focus', 'photo-compose'];

contextBridge.exposeInMainWorld('aracne', {
  init: () => ipcRenderer.invoke('init'),
  setCursor: (x, y) => ipcRenderer.send('set-cursor', { x: Number(x), y: Number(y) }),
  screenSource: () => ipcRenderer.invoke('screen-source'),
  screenGrid: () => ipcRenderer.invoke('screen-grid'),
  beat: (spot) => ipcRenderer.send('beat', spot || null),
  bugRect: (name, r) => ipcRenderer.send('bug-rect', String(name), r),
  status: (t) => ipcRenderer.send('status', String(t || '')),
  // Ninho
  nestData: () => ipcRenderer.invoke('nest-data'),
  nestSet: (key, value) => ipcRenderer.send('nest-set', key, value),
  nestAction: (a) => ipcRenderer.send('nest-action', String(a)),
  hideCursor: (on) => ipcRenderer.send('hide-cursor', !!on),
  notify: (kind, data) => ipcRenderer.send('notify', String(kind), data || {}),
  photo: (info) => ipcRenderer.send('photo', info || {}),
  // foto com ela escondida das capturas: a página devolve a foto montada (fundo real + ela)
  photoComposed: (id, url) => ipcRenderer.send('photo-composed', Number(id), String(url || '')),
  webPull: (p) => ipcRenderer.send('web-pull', p),
  webVento: (v) => ipcRenderer.send('web-vento', v),
  nestAlbum: () => ipcRenderer.invoke('nest-album'),
  nestAlbumDelete: (file) => ipcRenderer.invoke('nest-album-delete', String(file || '')),
  // janela pequena que acompanha a aranha
  setWinRect: (r) => ipcRenderer.send('win-rect', r),
  // espera a janela ir para o lugar novo (usado só quando ela pula de lugar, durante o arrasto)
  setWinRectNow: (r) => ipcRenderer.sendSync('win-rect-sync', r),
  // janela da teia
  webSet: (m) => ipcRenderer.send('web-set', m),
  webProgress: (p) => ipcRenderer.send('web-progress', p),
  setInteractive: (on) => ipcRenderer.send('interactive', !!on),
  savePet: (data) => ipcRenderer.send('save-pet', data),
  openMenu: () => ipcRenderer.send('menu'),
  on: (channel, fn) => {
    if (!CHANNELS.includes(channel)) return;
    ipcRenderer.on(channel, (_e, data) => fn(data));
  },
});
