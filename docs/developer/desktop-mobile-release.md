# Desktop-, Android- & Weekly-Release-Setup (Tauri v2)

`woche.` nutzt **Tauri v2**, um das unveränderte Vanilla-Frontend (`index.html`, `styles.css`, `js/`) als native App für **Windows, macOS, Linux und Android** auszuliefern — ohne Frontend-Bundler und mit **100 % kompatibler lokaler Datenhaltung**.

---

## 1. Wie es technisch funktioniert

- **Frontend-Bündelung & zentrale Version (Single Source of Truth):** Die App-Version wird ausschließlich in `package.json` gepflegt. `src-tauri/tauri.conf.json` verweist direkt auf `"../package.json"`, und `npm run prepare:frontend` (`scripts/prepare-frontend.mjs`) synchronisiert die Version vor jedem Build automatisch in `src-tauri/Cargo.toml` und kopiert anschließend `index.html`, `styles.css`, `favicon.svg`, `woche.ico` und `js/` nach `dist/`.
- **Eigenes Installer-Branding, Autostart & Mehrsprachigkeit:** Der Windows-NSIS-Installer (`.exe`) nutzt das `woche.`-Logo (`icon.ico`), eigene Seitenleisten- und Kopfzeilengrafiken (`nsis-sidebar.bmp`, `nsis-header.bmp`), einen Sprachauswahl-Dialog für **Deutsch, Englisch und Französisch** sowie einen NSIS-Hook (`src-tauri/nsis/hooks.nsh`), der `woche.` bei der Installation direkt in den Windows-Autostart (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run`) einträgt und bei der Deinstallation wieder entfernt. Für `.msi` (WiX) werden analog `de-DE`, `en-US` und `fr-FR` mit gebrandeten Grafiken (`wix-dialog.bmp`, `wix-banner.bmp`) und Autostart-Fragment (`src-tauri/wix/autostart.wxs`) erzeugt.
- **Datenspeicherung (Rust-Backend):** `src-tauri/src/storage.rs` implementiert denselben atomaren Dateispeicher wie `serve.ps1` (inkl. SHA-256-ETags, Konflikterkennung und 30 rotierenden Backups):
  - **Windows:** `%LOCALAPPDATA%\woche\state.json` *(identisch mit dem bisherigen Browser-/PowerShell-Betrieb — vorhandene Daten bleiben sofort erhalten)*
  - **macOS:** `~/Library/Application Support/woche/state.json`
  - **Linux:** `~/.local/share/woche/state.json`
  - **Android:** App-privates Datenverzeichnis (`app_data_dir()/state.json`)
- **Nahtlose Brücke:** `js/shared-store.js` erkennt automatisch `window.__TAURI__.core.invoke` und nutzt in der Tauri-App die nativen Rust-Commands (`state_pull`, `state_push`, `list_backups`, `read_backup`). Im Browser bleibt der bisherige HTTP-Betrieb über `serve.ps1` unverändert aktiv.
- **Auto-Updater (Desktop):** Beim Start prüft `js/app.js` nach 4 Sekunden leise auf neue GitHub Releases (`latest.json`) und zeigt bei Bedarf einen unaufdringlichen Toast mit **„Aktualisieren“**-Button. Ohne aktiven Updater (Android, unsignierte Builds) fragt `js/release-check.js` stattdessen die GitHub-API nach dem neuesten Release und bietet **„Herunterladen“** mit Link zur Release-Seite an.

---

## 2. Lokale Entwicklung & Builds

### Voraussetzungen
- **Node.js 22+** & **Rust (stable)**
- **Windows:** Edge WebView2 (unter Windows 10/11 bereits vorhanden) + Visual Studio C++ Build Tools
- **macOS:** Xcode Command Line Tools (`xcode-select --install`)
- **Linux:** `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf`
- **Android (optional lokal):** Android Studio / Android SDK + NDK + Java 17

### Befehle
```bash
npm install

# Desktop-App im Entwicklungsmodus starten
npm run desktop:dev

# Produktions-Installer für das aktuelle OS bauen (.exe/.msi, .dmg oder .AppImage/.deb)
npm run desktop:build

# Rust-Storage-Tests ausführen
cargo test --manifest-path src-tauri/Cargo.toml

# Android-Projekt initialisieren und APK bauen
npm run android:init
npm run android:build
```

---

## 3. Wöchentliches automatisches Release (GitHub Actions)

Der Workflow `.github/workflows/release.yml` läuft automatisch **jeden Sonntag um 19:00 UTC (20:00 MEZ / 21:00 MESZ)** auf dem Branch `main` (und kann jederzeit manuell unter **Actions → Weekly Release → Run workflow** gestartet werden).

Ablauf:
1. Prüft, ob es auf `main` neue Commits seit dem letzten `v*`-Tag gibt (überspringt sonst ohne leeres Release).
2. Nimmt die Version aus `package.json` (Single Source of Truth). Sie wird schon beim Tagesabschluss gesetzt (`npm run changelog:day`, eine Version pro Übernahmetag, siehe [Versionen und Tage](extending-and-workflow.md#versionen-und-tage-changelog)). Der Workflow erstellt den Tag `vX.Y.Z`. Gibt es ihn schon, entfällt der Release. Nur bei manuellem Start mit `bump: patch|minor|major` erhöht er selbst (`scripts/bump-version.mjs`, inkl. `src-tauri/Cargo.toml`) und committet.
3. Baut parallel:
   - **Windows:** `.exe` (NSIS-Installer mit Sprachauswahl DE/EN/FR, ohne Admin-Rechte, mit `woche.`-Branding) & `.msi` (`de-DE`, `en-US`, `fr-FR`)
   - **macOS:** Universal `.dmg` (Apple Silicon & Intel)
   - **Linux:** `.AppImage` & `.deb`
   - **Android:** direkt installierbare `woche-vX.Y.Z-android-arm64.apk`
4. Veröffentlicht das GitHub Release inkl. automatisch generierter Release Notes.

---

## 4. Einmalige GitHub-Einrichtung (empfohlen)

Das wöchentliche Release funktioniert auch **ohne** zusätzliche Secrets sofort. Für **Auto-Updates auf Desktop** und **nahtlose Android-Updates** empfiehlt sich folgende einmalige 2-Minuten-Einrichtung unter **GitHub → Repository Settings → Secrets and variables → Actions**:

### A) Auto-Updater aktivieren (kostenlos)
1. Lokal einmalig ein Tauri-Schlüsselpaar erzeugen:
   ```bash
   npx tauri signer generate -w ~/.tauri/woche.key
   ```
2. Den Inhalt von `~/.tauri/woche.key` als **Repository Secret** anlegen:
   - `TAURI_SIGNING_PRIVATE_KEY` = Inhalt der `.key`-Datei
   - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` = dein gewähltes Passwort (oder leer lassen)
3. Den Inhalt von `~/.tauri/woche.key.pub` als **Repository Variable** (*Variables*, nicht Secrets!) anlegen:
   - `TAURI_SIGNING_PUBLIC_KEY` = Inhalt der `.key.pub`-Datei

Sobald beide gesetzt sind, signiert `release.yml` automatisch alle Desktop-Bundles und veröffentlicht `latest.json` für den eingebauten Auto-Updater.

### B) Fester Android-Keystore (nötig für Updates ohne Neuinstallation)
Ohne festen Keystore signiert CI die APK bei jedem Release mit einem neuen Einmal-Schlüssel und gibt eine Warnung aus. Android lehnt das Drüberinstallieren dann ab, man müsste die Vorversion deinstallieren und verliert dabei die App-Daten. Mit einem festen Keystore installiert Android neue APKs über die bestehende App, die Daten bleiben erhalten. Der In-App-Hinweis „Update laden“ (`js/release-check.js`) lädt die APK dafür direkt aus dem Release.

Zwei Bedingungen gelten für jedes Update: dieselbe Signatur und ein höherer `versionCode`. Den `versionCode` leitet Tauri aus der Version in `package.json` ab (`Major·1 000 000 + Minor·1 000 + Patch`); er steigt also mit jeder Tagesversion. Den Keystore und seine Passwörter sicher außerhalb des Repos aufbewahren: Geht er verloren, lässt sich keine installierte App mehr aktualisieren.
Am einfachsten erledigt das ein Skript: Es legt den Keystore außerhalb des Repos an (`%USERPROFILE%\.woche-signing\`), fragt das Passwort ab und setzt die vier Secrets per `gh`:
```powershell
powershell -ExecutionPolicy Bypass -File scriptsndroid-keystore-einrichten.ps1
```
Von Hand geht es so:
```bash
keytool -genkeypair -v -keystore woche-android.keystore -alias woche \
  -keyalg RSA -keysize 2048 -validity 10000
```
Danach die Datei als Base64 kodieren und als GitHub Secrets hinterlegen:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`woche`)
- `ANDROID_KEY_PASSWORD`

---

## 5. Installation im kleinen Kreis (Hinweise für Tester)

Da für kleine Kreise kein kostenpflichtiges Code-Signing-Zertifikat nötig ist:
- **Windows:** Bei der blauen SmartScreen-Meldung auf *„Weitere Informationen“ → „Trotzdem ausführen“* klicken. Die App installiert sich danach ohne Admin-Rechte in `%LOCALAPPDATA%` (wie Google Chrome).
- **macOS:** `.dmg` öffnen, `woche.` in *Programme* ziehen. Beim ersten Start Rechtsklick → *Öffnen* (oder in *Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen*).
- **Linux:** `.deb` per Doppelklick/Software-Center installieren oder `.AppImage` ausführbar machen (`chmod +x`).
- **Android:** `.apk` vom GitHub Release herunterladen, antippen und einmalig *„Aus dieser Quelle zulassen“* bestätigen.
