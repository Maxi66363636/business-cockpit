'use strict';
// Business Cockpit – Desktop-Hülle.
// Die Cockpit-Datei (app/cockpit.html) bleibt unverändert: gleiche Speicher-Schlüssel,
// gleiche Verschlüsselung (BC-vault-1). Daten liegen nur lokal auf diesem Rechner.

const { app, BrowserWindow, Menu, dialog, shell, session, net } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_NAME = 'Business Cockpit';
const VAULT_KEY = 'business-cockpit-vault-v1';
const KEEP_BACKUPS = 30;
// GitHub-Ablage für Updates (muss zu "publish" in package.json passen).
const GITHUB_OWNER = 'Maxi66363636';
const GITHUB_REPO = 'business-cockpit';
const RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const UPDATES_CONFIGURED = GITHUB_OWNER !== 'DEIN-GITHUB-NAME';

// Fester Datenordner, unabhängig von Versionsnummer oder Installationsort.
// Hier liegt der lokale Speicher (Tresor) – Updates fassen ihn nie an.
app.setName(APP_NAME);
app.setPath('userData', path.join(app.getPath('appData'), APP_NAME));
const BACKUP_DIR = path.join(app.getPath('userData'), 'Sicherungen');

// ---------- Cockpit-Updates ohne Download ----------
// Die App holt sich die neueste Cockpit-Seite vom Web-Link und legt sie lokal ab.
// Geladen wird immer als lokale Datei (file://). Dadurch bleibt der Speicher
// (localStorage, Tresor) derselbe wie bisher – egal ob die mitgelieferte oder die
// geladene Seite angezeigt wird. Offline läuft immer die zuletzt geladene Version.
const WEB_URL = (!app.isPackaged && process.env.BC_WEB_URL) || `https://${GITHUB_OWNER.toLowerCase()}.github.io/${GITHUB_REPO}/index.html`;
const WEB_DIR = path.join(app.getPath('userData'), 'Cockpit-Web');
const WEB_FILE = path.join(WEB_DIR, 'cockpit.html');
const BUNDLED_FILE = path.join(__dirname, 'app', 'cockpit.html');
let shownVersion = null;

function pageVersion(html) {
  const m = /<title>Business Cockpit V(\d+)\.(\d+)\.(\d+)<\/title>/.exec(html || '');
  return m ? [+m[1], +m[2], +m[3]] : null;
}
function newer(a, b) { // ist a neuer als b?
  if (!a) return false;
  if (!b) return true;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
function vText(v) { return v ? v.join('.') : '?'; }
function looksValid(html) {
  // Nur echte Cockpit-Seiten mit unverändertem Tresor-Schlüssel übernehmen.
  return typeof html === 'string' && html.length > 20000 && html.length < 10_000_000 &&
    html.includes(VAULT_KEY) && html.includes('BC-vault-1') && !!pageVersion(html);
}
function readSafe(f) { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } }

// Welche Seite wird geöffnet? Die neuere von "mitgeliefert" und "zuletzt geladen".
function pickPage() {
  const bundled = pageVersion(readSafe(BUNDLED_FILE));
  const cachedHtml = readSafe(WEB_FILE);
  const cached = looksValid(cachedHtml) ? pageVersion(cachedHtml) : null;
  if (newer(cached, bundled)) return { file: WEB_FILE, version: cached };
  return { file: BUNDLED_FILE, version: bundled };
}

async function checkWebUpdate(manual) {
  try {
    const res = await net.fetch(`${WEB_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const html = await res.text();
    if (!looksValid(html)) throw new Error('Ungültige Seite');
    const v = pageVersion(html);
    if (!newer(v, shownVersion)) {
      if (manual) dialog.showMessageBox(win, { type: 'info', message: 'Du hast die neueste Version.', detail: `Version ${vText(shownVersion)}` });
      return;
    }
    fs.mkdirSync(WEB_DIR, { recursive: true });
    const tmp = WEB_FILE + '.neu';
    fs.writeFileSync(tmp, html);
    fs.renameSync(tmp, WEB_FILE);
    if (!win || win.isDestroyed()) return;
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      buttons: ['Jetzt aktualisieren', 'Später'],
      defaultId: 0,
      message: `Neue Version ${vText(v)} ist da`,
      detail: 'Nichts herunterladen, nichts installieren. Deine Daten bleiben erhalten. Bei "Später" kommt sie beim nächsten Start.'
    });
    if (r.response === 0 && win && !win.isDestroyed()) {
      await autoBackup();
      closeChecked = false;
      shownVersion = v;
      win.loadFile(WEB_FILE);
    }
  } catch (err) {
    console.error('Cockpit-Update nicht möglich:', err);
    if (manual) dialog.showMessageBox(win, { type: 'warning', message: 'Update-Prüfung nicht möglich', detail: 'Bitte Internetverbindung prüfen und später erneut versuchen.' });
  }
}

let win = null;
let closeChecked = false;
let lastSavedVault = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.whenReady().then(start);
}

function start() {
  // Nur Benachrichtigungen erlauben (Erinnerungen im Cockpit), alles andere ablehnen.
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'notifications'));

  // Backup-Export: Speichern-Dialog im Dokumente-Ordner öffnen.
  session.defaultSession.on('will-download', (_e, item) => {
    item.setSaveDialogOptions({
      defaultPath: path.join(app.getPath('documents'), item.getFilename()),
      filters: [{ name: 'Backup', extensions: ['json'] }]
    });
  });

  buildMenu();
  createWindow();
  setupUpdates();
  setInterval(autoBackup, 30 * 60 * 1000);
  if (UPDATES_CONFIGURED) {
    setTimeout(() => checkWebUpdate(false), 5 * 1000);
    setInterval(() => checkWebUpdate(false), 2 * 60 * 60 * 1000);
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: APP_NAME,
    icon: path.join(__dirname, 'build', 'icon.png'),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });
  win.once('ready-to-show', () => win.show());
  const page = pickPage();
  shownVersion = page.version;
  win.loadFile(page.file);

  // Keine fremden Seiten im App-Fenster; Links öffnen im normalen Browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });

  win.webContents.on('did-finish-load', () => setTimeout(autoBackup, 20 * 1000));

  // Beim Schließen zuerst eine Sicherung des (verschlüsselten) Tresors ablegen.
  win.on('close', (e) => {
    if (closeChecked) return;
    e.preventDefault();
    autoBackup().finally(() => { closeChecked = true; if (win) win.close(); });
  });
  // Das Cockpit hält das Schließen auf, wenn noch gespeichert wird -> beim nächsten Versuch neu sichern.
  win.webContents.on('will-prevent-unload', () => { closeChecked = false; });
  win.on('closed', () => { win = null; });
}

app.on('window-all-closed', () => app.quit());

// ---------- Automatische Sicherungen ----------
// Kopiert den bereits verschlüsselten Tresor in den Ordner "Sicherungen".
// Die Dateien sind genauso aufgebaut wie ein exportiertes Backup und lassen sich
// im Cockpit über "Backup wiederherstellen" mit dem eigenen Passwort öffnen.
async function autoBackup() {
  try {
    if (!win || win.isDestroyed()) return;
    const v = await win.webContents.executeJavaScript(
      `localStorage.getItem(${JSON.stringify(VAULT_KEY)})`, true);
    if (!v || v === lastSavedVault) return;
    JSON.parse(v); // nur gültige Tresore sichern
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    fs.writeFileSync(path.join(BACKUP_DIR, `Auto-Backup-${stamp}.json`), v);
    lastSavedVault = v;
    const files = fs.readdirSync(BACKUP_DIR).filter(f => /^Auto-Backup-.*\.json$/.test(f)).sort();
    for (const f of files.slice(0, Math.max(0, files.length - KEEP_BACKUPS))) {
      fs.unlinkSync(path.join(BACKUP_DIR, f));
    }
  } catch (err) {
    console.error('Auto-Backup fehlgeschlagen:', err);
  }
}

// ---------- Updates ----------
let updater = null;
let manualCheck = false;

function setupUpdates() {
  if (!app.isPackaged || !UPDATES_CONFIGURED) return;
  // Mac: Das Cockpit selbst aktualisiert sich über den Web-Link (siehe oben).
  // Die App-Hülle ohne Apple-Signatur könnte sich nicht selbst ersetzen, daher hier kein Hinweis.
  const isMac = process.platform === 'darwin';
  if (isMac) return;
  updater = require('electron-updater').autoUpdater;
  updater.autoDownload = !isMac;
  updater.autoInstallOnAppQuit = !isMac;

  updater.on('update-available', async (info) => {
    if (!isMac) return;
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      buttons: ['Download öffnen', 'Später'],
      defaultId: 0,
      message: `Neue Version ${info.version} verfügbar`,
      detail: 'Lade die neue Version herunter und ersetze die App im Programme-Ordner. Deine Daten bleiben erhalten.'
    });
    if (r.response === 0) shell.openExternal(RELEASES_URL);
  });
  updater.on('update-not-available', () => {
    if (manualCheck) dialog.showMessageBox(win, { type: 'info', message: 'Du hast die neueste Version.', detail: `Version ${app.getVersion()}` });
    manualCheck = false;
  });
  updater.on('update-downloaded', async (info) => {
    manualCheck = false;
    const r = await dialog.showMessageBox(win, {
      type: 'info',
      buttons: ['Jetzt neu starten', 'Später'],
      defaultId: 0,
      message: `Version ${info.version} ist bereit`,
      detail: 'Das Update wird beim Neustart installiert. Deine Daten bleiben erhalten. Bei "Später" wird es beim nächsten Schließen installiert.'
    });
    if (r.response === 0) {
      await autoBackup();
      closeChecked = true;
      updater.quitAndInstall();
    }
  });
  updater.on('error', (err) => {
    console.error('Update-Fehler:', err);
    if (manualCheck) dialog.showMessageBox(win, { type: 'warning', message: 'Update-Prüfung nicht möglich', detail: 'Bitte Internetverbindung prüfen und später erneut versuchen.' });
    manualCheck = false;
  });

  updater.checkForUpdates().catch(() => {});
  setInterval(() => updater.checkForUpdates().catch(() => {}), 4 * 60 * 60 * 1000);
}

function checkManually() {
  if (!UPDATES_CONFIGURED) return;
  checkWebUpdate(true);
  if (updater) updater.checkForUpdates().catch(() => {});
}

// ---------- Menü ----------
function buildMenu() {
  const isMac = process.platform === 'darwin';
  const extra = [
    { label: 'Sicherungsordner öffnen', click: () => { fs.mkdirSync(BACKUP_DIR, { recursive: true }); shell.openPath(BACKUP_DIR); } },
    { label: 'Nach Updates suchen …', click: checkManually }
  ];
  const template = [
    ...(isMac ? [{
      label: APP_NAME,
      submenu: [
        { role: 'about', label: `Über ${APP_NAME}` },
        { type: 'separator' },
        ...extra,
        { type: 'separator' },
        { role: 'hide', label: `${APP_NAME} ausblenden` },
        { role: 'hideOthers', label: 'Andere ausblenden' },
        { role: 'unhide', label: 'Alle einblenden' },
        { type: 'separator' },
        { role: 'quit', label: `${APP_NAME} beenden` }
      ]
    }] : [{
      label: 'Datei',
      submenu: [...extra, { type: 'separator' }, { role: 'quit', label: 'Beenden' }]
    }]),
    {
      label: 'Bearbeiten',
      submenu: [
        { role: 'undo', label: 'Widerrufen' },
        { role: 'redo', label: 'Wiederholen' },
        { type: 'separator' },
        { role: 'cut', label: 'Ausschneiden' },
        { role: 'copy', label: 'Kopieren' },
        { role: 'paste', label: 'Einfügen' },
        { role: 'selectAll', label: 'Alles auswählen' }
      ]
    },
    {
      label: 'Ansicht',
      submenu: [
        { role: 'reload', label: 'Neu laden' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Originalgröße' },
        { role: 'zoomIn', label: 'Vergrößern' },
        { role: 'zoomOut', label: 'Verkleinern' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Vollbild' }
      ]
    },
    { role: 'windowMenu', label: 'Fenster' }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
