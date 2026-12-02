// Pont entre l'appli et le site (le site n'a accès à rien d'autre que ces fonctions)
// window.desktopApp.onUpdate(cb) : cb({ state: 'downloading' | 'ready' | 'manual', version, percent })
// window.desktopApp.install() : redémarre l'appli sur la nouvelle version (ou ouvre le téléchargement si 'manual')
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApp', {
  version: process.env.APP_VERSION || '',
  onUpdate(cb) {
    ipcRenderer.removeAllListeners('update');
    ipcRenderer.on('update', (_e, info) => cb(info));
    ipcRenderer.send('update:ask'); // l'état connu tout de suite (une page rechargée ne rate rien)
  },
  install() { ipcRenderer.send('update:install'); },
  // Mode d'affichage « sans bordure » (⚙️ Réglages → Vidéo) : la fenêtre couvre tout l'écran
  setFullScreen(on) { ipcRenderer.send('win:fullscreen', !!on); },
});
