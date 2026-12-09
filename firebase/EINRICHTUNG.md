# Synchronisierung einrichten (einmalig, ca. 10 Minuten)

Du brauchst nur dein Google-Konto. Es entstehen keine Kosten (kostenloser „Spark“-Tarif, keine Kreditkarte nötig).

## 1. Firebase-Projekt anlegen
1. Öffne https://console.firebase.google.com und melde dich mit deinem Google-Konto an.
2. Klicke **Projekt erstellen** (bzw. „Neues Firebase-Projekt erstellen“).
3. Name: `business-cockpit-sync` → Weiter.
4. Gemini und Google Analytics brauchst du nicht: ausschalten → **Projekt erstellen**.

## 2. Anmeldung per E-Mail einschalten
1. Links im Menü: **Build → Authentication** → **Jetzt starten**.
2. Reiter **Sign-in method** → **E-Mail-Adresse/Passwort** → den ersten Schalter **aktivieren** → **Speichern**.

## 3. Datenbank anlegen
1. Links: **Build → Realtime Database** → **Datenbank erstellen**.
2. Standort: **Belgien (europe-west1)** → Weiter.
3. **Im gesperrten Modus starten** → Aktivieren.
4. Oben den Reiter **Regeln** öffnen, den ganzen Text dort löschen und den Inhalt der Datei `database.rules.json` (liegt neben dieser Anleitung) einfügen → **Veröffentlichen**.

## 4. Web-App registrieren
1. Oben links auf das Zahnrad → **Projekteinstellungen**.
2. Unten bei „Meine Apps“ auf das Symbol **</>** (Web) klicken.
3. Name: `Cockpit` → **App registrieren** (Hosting nicht ankreuzen).
4. Es erscheint ein Codeblock mit `firebaseConfig`. Daraus brauche ich nur zwei Zeilen:
   - `apiKey: "…"`
   - `databaseURL: "https://….firebasedatabase.app"`

Schick mir diese zwei Werte. Sie sind nicht geheim (sie stehen bei jeder Web-App öffentlich im Code), geschützt wird alles durch die Regeln aus Schritt 3 und die Verschlüsselung im Cockpit.

## Danach
Ich trage die Werte fest ins Cockpit ein und veröffentliche Version 2.9.0. Dann auf jedem Gerät:
- **Erstes Gerät (wo deine Daten sind):** Einstellungen → Synchronisierung → E-Mail + neues Sync-Passwort → **Neues Sync-Konto anlegen**.
- **Weitere Geräte (noch leer):** Auf der Startseite **Mit Sync-Konto verbinden** → E-Mail, Sync-Passwort und dein Cockpit-Passwort.
- **Gerät, auf dem schon eigene Daten liegen:** Einstellungen → Synchronisierung → **Anmelden**. Die Daten beider Seiten werden zusammengeführt.

Kollegen legen sich jeweils ihr eigenes Sync-Konto an und sehen nur ihre eigenen Daten.
