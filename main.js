// 3D Games en application Windows (Electron).
// La fenêtre ouvre le site en ligne : mêmes rooms, même serveur que les joueurs du navigateur,
// et chaque mise à jour du site arrive toute seule (pas besoin de réinstaller).
// Le gain par rapport au navigateur : carte graphique dédiée forcée (PC portables), pas de liste noire
// des cartes graphiques, pas de ralentissement quand la fenêtre n'est pas au premier plan.
const { app, BrowserWindow, shell, Menu, ipcMain } = require('electron');
const path = require('path');
process.env.APP_VERSION = app.getVersion(); // lue par preload.js

const SITE = process.env.SITE_URL || 'https://threed-games-svu6.onrender.com';
const ORIGIN = new URL(SITE).origin;

// --- Réglages de performance (avant que l'appli soit prête)
app.commandLine.appendSwitch('force_high_performance_gpu'); // PC portable : la vraie carte graphique, pas la puce intégrée
app.commandLine.appendSwitch('ignore-gpu-blocklist');        // pas de rendu logiciel (très lent) sur les cartes « non reconnues »
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
// Images/s non bridées : avec la carte graphique dédiée forcée, Chromium se cale sur 60 images/s même sur un
// écran 144 Hz (mesuré sur le PC de Rafael : 54 → 211 images/s). « --capped » remet la limite (chauffe, batterie).
if (!process.argv.includes('--capped')) { app.commandLine.appendSwitch('disable-frame-rate-limit'); app.commandLine.appendSwitch('disable-gpu-vsync'); }

// Un seul exemplaire de l'appli : un 2e lancement remet la fenêtre existante au premier plan
if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
function create() {
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 600,
    backgroundColor: '#17181f', title: '3D Games', icon: path.join(__dirname, 'icon.png'), show: false,
    autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false, contextIsolation: true, nodeIntegration: false, spellcheck: false, preload: path.join(__dirname, 'preload.js') },
  });
  // Windows : pas de menu. Mac : menu minimal, sinon Cmd+Q / Cmd+C / Cmd+V ne marchent plus
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  load();
  // Pas de connexion (ou serveur qui se réveille) : page d'attente qui réessaie
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => {
    if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'), { query: { site: SITE } });
  });
  // Liens vers un autre site : dans le navigateur ; liens du jeu (invitation ?room=) : dans l'appli
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(ORIGIN)) win.loadURL(url); else shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(ORIGIN) && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); }
  });
  // F11 (Mac : Ctrl+Cmd+F) = plein écran, F5 / Ctrl+R = recharger, Ctrl+F5 = recharger sans le cache, F12 = outils (diagnostic)
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11' || (i.meta && i.control && i.key.toLowerCase() === 'f')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.key === 'F5' && i.control) { win.webContents.reloadIgnoringCache(); e.preventDefault(); }
    else if (i.key === 'F5' || (i.control && i.key.toLowerCase() === 'r')) { win.webContents.reload(); e.preventDefault(); }
    else if (i.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
}
// Lien d'invitation passé en argument (ex. glissé sur le raccourci) : on ouvre directement la room
function load(argv = process.argv) {
  const link = argv.find((a) => a.startsWith(ORIGIN));
  win.loadURL(link || SITE);
}

app.on('second-instance', (_e, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  if (argv.some((a) => a.startsWith(ORIGIN))) load(argv);
});
// --- Mises à jour de l'appli (GitHub Releases de rafmir06/3D-Games-app)
// Windows installé : téléchargée en arrière-plan, installée au prochain lancement… ou tout de suite avec le bouton
// « Redémarrer » du site. Mac (non signé, Apple refuse l'installation automatique) et version portable :
// le site propose de télécharger la nouvelle version.
const DL = 'https://github.com/rafmir06/3D-Games-app/releases/latest/download/';
let update = null; // dernier état envoyé au site
function sendUpdate(info) { update = info; if (win && !win.isDestroyed()) win.webContents.send('update', info); }
function startUpdater() {
  if (!app.isPackaged) return; // « npm start » : pas de mise à jour
  let autoUpdater;
  try { ({ autoUpdater } = require('electron-updater')); } catch { return; }
  const manual = process.platform === 'darwin' || !!process.env.PORTABLE_EXECUTABLE_DIR;
  autoUpdater.autoDownload = !manual;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-available', (i) => sendUpdate(manual ? { state: 'manual', version: i.version } : { state: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('download-progress', (p) => update && update.state === 'downloading' && sendUpdate({ ...update, percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', (i) => sendUpdate({ state: 'ready', version: i.version }));
  autoUpdater.on('error', () => {}); // hors ligne, GitHub indisponible… on réessaiera plus tard
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, 30 * 60 * 1000); // toutes les 30 min, pour ceux qui laissent l'appli ouverte
  ipcMain.on('update:install', () => {
    if (!update) return;
    if (update.state === 'ready') autoUpdater.quitAndInstall(true, true); // silencieux, puis relance l'appli
    else if (update.state === 'manual') shell.openExternal(DL + (process.platform === 'darwin' ? '3D-Games-mac.dmg' : '3D-Games-portable.exe'));
  });
}
ipcMain.on('update:ask', () => { if (update) sendUpdate(update); });
ipcMain.on('win:fullscreen', (_e, on) => { if (win && !win.isDestroyed() && win.isFullScreen() !== !!on) win.setFullScreen(!!on); });

app.whenReady().then(() => { create(); startUpdater(); });
app.on('window-all-closed', () => app.quit());
