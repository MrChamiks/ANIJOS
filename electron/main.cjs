// Programme principal d'ANIJOS : ouvre la fenêtre, sert les fichiers de la boîte, garde le profil, gère les mises à jour.
const { app, BrowserWindow, ipcMain, protocol, session, shell } = require('electron');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');

const RACINE = path.join(__dirname, '..', 'app');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff': 'font/woff', '.woff2': 'font/woff2' };
// Réglages d'essai, ignorés dans la version installée : dossier de données, script à jouer, adresse des mises à jour.
const { ANIJOS_DONNEES: DONNEES, ANIJOS_ESSAI: ESSAI, ANIJOS_MAJ: MAJ } = app.isPackaged ? {} : process.env;
if (DONNEES) app.setPath('userData', DONNEES);

protocol.registerSchemesAsPrivileged([{ scheme: 'anijos', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
// Les vues à 360 degrés marchent aussi sur un ordinateur sans carte graphique utilisable (la page n'exécute que nos propres fichiers).
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
const LINUX = process.platform === 'linux';

let fenetre = null;
const fichier = nom => path.join(app.getPath('userData'), nom);

/* ---------- Sauvegardes : un fichier par sujet, avec une copie de secours ---------- */
const NOM_VALIDE = /^[a-z0-9-]{1,40}$/;
function lire(nom) {
  for (const f of [fichier('donnees/' + nom + '.json'), fichier('donnees/' + nom + '.ancien.json')])
    try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* absent ou abîmé : on essaie la copie */ }
  return null;
}
function ecrire(nom, valeur) {
  const f = fichier('donnees/' + nom + '.json'), tmp = f + '.tmp', ancien = fichier('donnees/' + nom + '.ancien.json');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  if (valeur === null) { for (const x of [f, ancien]) fs.rmSync(x, { force: true }); return; }
  fs.writeFileSync(tmp, JSON.stringify(valeur));
  try { JSON.parse(fs.readFileSync(f, 'utf8')); fs.copyFileSync(f, ancien); } catch { /* rien de bon à garder */ }
  fs.renameSync(tmp, f);
}
// Synchrone : une partie doit être rangée même si la fenêtre se ferme juste après.
ipcMain.on('lire', (e, nom) => { e.returnValue = NOM_VALIDE.test(nom) ? lire(nom) : null; });
ipcMain.on('ecrire', (e, nom, valeur) => { try { if (NOM_VALIDE.test(nom)) ecrire(nom, valeur); e.returnValue = true; } catch { e.returnValue = false; } });

/* ---------- Fenêtre ---------- */
ipcMain.handle('zoom', (_e, z) => { z = Math.min(1.6, Math.max(.8, Number(z) || 1)); fenetre?.webContents.setZoomFactor(z); });
ipcMain.handle('plein-ecran', (_e, oui) => { fenetre?.setFullScreen(!!oui); });
ipcMain.handle('infos', () => ({ version: app.getVersion(), installe: app.isPackaged }));
ipcMain.handle('quitter', () => app.quit());

function ouvrir() {
  fenetre = new BrowserWindow({
    // Sous Wayland, une taille minimale plus grande que la place disponible ferme l'application : on n'en impose presque pas.
    width: 1360, height: 850, minWidth: LINUX ? 480 : 960, minHeight: LINUX ? 320 : 620, show: false, backgroundColor: '#5b3620', title: 'ANIJOS',
    icon: path.join(__dirname, process.platform === 'win32' ? 'icone.ico' : 'icone.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: true }
  });
  fenetre.removeMenu();
  fenetre.once('ready-to-show', () => { if (ESSAI) { fenetre.showInactive(); return; } fenetre.maximize(); fenetre.show(); });
  const etat = () => fenetre?.webContents.send('plein-ecran', fenetre.isFullScreen());
  fenetre.on('enter-full-screen', etat); fenetre.on('leave-full-screen', etat);
  fenetre.on('closed', () => { fenetre = null; });
  const wc = fenetre.webContents;
  if (ESSAI) wc.on('console-message', e => console.log('[page]', e.level, e.message, e.sourceId, e.lineNumber));
  wc.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') { fenetre.setFullScreen(!fenetre.isFullScreen()); e.preventDefault(); }
    if (i.key === 'F12' && !app.isPackaged) wc.toggleDevTools();
  });
  // Rien ne sort de la boîte : les liens (crédits photo) s'ouvrent dans le navigateur de l'ordinateur.
  const dehors = url => { if (/^https:\/\/([a-z0-9-]+\.)*(panoramax\.xyz|panoramax\.fr|wikipedia\.org|wikimedia\.org|github\.com)\//.test(url)) shell.openExternal(url); };
  wc.setWindowOpenHandler(({ url }) => { dehors(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('anijos://boite/')) { e.preventDefault(); dehors(url); } });
  fenetre.loadURL('anijos://boite/index.html');
}

app.on('second-instance', () => { if (fenetre) { if (fenetre.isMinimized()) fenetre.restore(); fenetre.focus(); } });
app.on('window-all-closed', () => app.quit());

/* ---------- Mises à jour depuis GitHub ---------- */
// Installé par un paquet .deb : chaque mise à jour demande le mot de passe de l'ordinateur, donc jamais en quittant sans prévenir.
const DEB = LINUX && app.isPackaged && fs.existsSync(path.join(process.resourcesPath, 'package-type'));
// Une fois les fichiers remplacés, app.relaunch() plante sous Ubuntu : on attend la fin de cette boîte, puis le lanceur ouvre la nouvelle,
// sans rien garder d'ouvert de l'ancienne (fichiers, connexions).
const rouvrir = () => spawn('/bin/bash', ['-c', 'for f in /proc/$$/fd/*; do f=${f##*/}; [ "$f" -gt 2 ] && eval "exec $f>&-"; done; n=0; while kill -0 "$0" 2>/dev/null && [ $n -lt 50 ]; do sleep .2; n=$((n+1)); done; exec "$@"', String(process.pid), path.join(process.resourcesPath, '..', 'anijos'), ...process.argv.slice(1)], { detached: true, stdio: 'ignore' }).unref();
function misesAJour() {
  // Le dernier état est gardé : la page le redemande en s'ouvrant, même si l'annonce est partie avant qu'elle soit prête.
  let dernier = null; const dire = (etat, plus = {}) => { dernier = { etat, ...plus }; fenetre?.webContents.send('maj', dernier); };
  ipcMain.handle('maj-etat', () => dernier);
  let auto = null;
  const moteur = () => {
    if (auto) return auto;
    auto = require('electron-updater').autoUpdater;
    auto.autoDownload = false; auto.autoInstallOnAppQuit = app.isPackaged && !DEB; auto.allowDowngrade = false;
    if (MAJ) { auto.forceDevUpdateConfig = true; auto.setFeedURL(MAJ === 'github' ? { provider: 'github', owner: 'MrChamiks', repo: 'ANIJOS' } : { provider: 'generic', url: MAJ }); }
    auto.on('checking-for-update', () => dire('recherche'));
    auto.on('update-available', i => dire('disponible', { version: i.version, notes: typeof i.releaseNotes === 'string' ? i.releaseNotes.replace(/<[^>]+>/g, '').slice(0, 1500) : '' }));
    auto.on('update-not-available', () => dire('a-jour'));
    auto.on('download-progress', p => dire('telechargement', { pourcent: Math.round(p.percent) }));
    auto.on('update-downloaded', i => dire('prete', { version: i.version }));
    auto.on('error', err => dire('erreur', { message: String(err && err.message || err).slice(0, 200) }));
    return auto;
  };
  const possible = () => app.isPackaged || !!MAJ;
  const chercher = async () => { if (['telechargement', 'prete'].includes(dernier?.etat)) return dire(dernier.etat, dernier); if (!possible()) return dire('a-jour'); try { await moteur().checkForUpdates(); } catch { /* déjà annoncé par l'évènement error */ } };
  ipcMain.handle('maj-chercher', chercher);
  ipcMain.handle('maj-telecharger', async () => { try { await moteur().downloadUpdate(); } catch { /* idem */ } });
  // L'évènement before-quit-for-update n'arrive que si l'installation a réussi.
  if (DEB) require('electron').autoUpdater.once('before-quit-for-update', rouvrir);
  ipcMain.handle('maj-installer', () => { if (app.isPackaged) moteur().quitAndInstall(true, !DEB); });
  fenetre.webContents.once('did-finish-load', () => setTimeout(chercher, 1500)); setInterval(chercher, 6 * 3600e3);
}

app.whenReady().then(() => {
  protocol.handle('anijos', async req => {
    const u = new URL(req.url); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(RACINE, p));
    if (u.host !== 'boite' || !f.startsWith(RACINE + path.sep)) return new Response('', { status: 403 });
    try {
      const c = await fs.promises.readFile(f), ext = path.extname(f), entetes = { 'Content-Type': TYPES[ext] || 'application/octet-stream' }; if (ext !== '.html') return new Response(c, { headers: entetes });
      return new Response(c, { headers: { ...entetes, 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https:; connect-src 'self' data: blob: https:" } });
    } catch { return new Response('', { status: 404 }); }
  });
  session.defaultSession.setPermissionRequestHandler((_wc, droit, rep) => rep(droit === 'fullscreen' || droit === 'pointerLock'));
  app.setAppUserModelId('fr.mrchamiks.anijos');
  ouvrir(); misesAJour();
  if (ESSAI) require(path.resolve(ESSAI))({ app, fenetre: () => fenetre });
});
