# Business Cockpit – Desktop-App

Electron-Hülle um `app/cockpit.html` (das unveränderte Cockpit).

- Daten: nur lokal, im Ordner `Business Cockpit` unter den App-Daten
  (Windows `%APPDATA%\Business Cockpit`, Mac `~/Library/Application Support/Business Cockpit`).
  Speicher-Schlüssel `business-cockpit-vault-v1` / `-recovery` und Format `BC-vault-1` bleiben unverändert.
  Updates und Deinstallation löschen diesen Ordner nicht.
- Automatische Sicherungen: verschlüsselter Tresor wird beim Start (+20 s), alle 30 min und beim Schließen
  nach `Sicherungen/` kopiert (letzte 30). Wiederherstellen über „Backup wiederherstellen“ im Cockpit.
- Cockpit-Updates (Mac und Windows): Die App lädt beim Start und alle 2 Stunden `index.html` vom Web-Link (GitHub Pages), prüft sie (Tresor-Schlüssel, Format, höhere Version im `<title>`) und legt sie in `Cockpit-Web/` im Datenordner ab. Geladen wird immer per file://, daher bleibt der Speicher derselbe. Für eine neue Cockpit-Version reicht also ein Merge auf main (Web-Link-Workflow); kein Release nötig.
- App-Hülle (main.js): Windows aktualisiert sich über GitHub Releases (electron-updater). Ein neues Release braucht es nur, wenn sich main.js/Electron ändert.
  Windows installiert automatisch; Mac (ohne Apple-Signatur) zeigt einen Hinweis mit Download-Link.

## Neue Version veröffentlichen
1. Neue Cockpit-Datei nach `app/cockpit.html` kopieren.
2. `version` in package.json anheben (z. B. 2.9.0).
3. Commit, Tag `v2.9.0` pushen – GitHub Actions baut und veröffentlicht.

## Lokal
`npm install`, `npm start`, `npm run dist`.
