# Business Cockpit – Desktop-App

Electron-Hülle um `app/cockpit.html` (das unveränderte Cockpit).

- Daten: nur lokal, im Ordner `Business Cockpit` unter den App-Daten
  (Windows `%APPDATA%\Business Cockpit`, Mac `~/Library/Application Support/Business Cockpit`).
  Speicher-Schlüssel `business-cockpit-vault-v1` / `-recovery` und Format `BC-vault-1` bleiben unverändert.
  Updates und Deinstallation löschen diesen Ordner nicht.
- Automatische Sicherungen: verschlüsselter Tresor wird beim Start (+20 s), alle 30 min und beim Schließen
  nach `Sicherungen/` kopiert (letzte 30). Wiederherstellen über „Backup wiederherstellen“ im Cockpit.
- Updates: electron-updater über GitHub Releases (`publish` in package.json und `GITHUB_OWNER` in main.js).
  Windows installiert automatisch; Mac (ohne Apple-Signatur) zeigt einen Hinweis mit Download-Link.

## Neue Version veröffentlichen
1. Neue Cockpit-Datei nach `app/cockpit.html` kopieren.
2. `version` in package.json anheben (z. B. 2.9.0).
3. Commit, Tag `v2.9.0` pushen – GitHub Actions baut und veröffentlicht.

## Lokal
`npm install`, `npm start`, `npm run dist`.
