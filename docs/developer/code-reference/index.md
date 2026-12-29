# Code- & API-Referenz

Dieser Bereich wird automatisch aus den Quellcode-Kommentaren (JSDoc, Python-Docstrings, Rustdoc `///`, PowerShell Comment-Based Help) erzeugt:

```bash
npm run docs:api
```

## Bereiche

- [Projektdateien-Übersicht](project-files.md) – Verantwortungsbereiche zentraler Dateien
- [JavaScript-API (`js/`)](javascript.md) – Alle Browser-Module, Exports, Signaturen und Abhängigkeiten
- [Rust-Backend (`src-tauri/src/`)](rust.md) – Tauri-Commands, atomarer Speicher und Datenstrukturen
- [PowerShell (`windows/serve.ps1`, `windows/autostart.ps1`)](powershell.md) – Lokaler HTTP-Server und Autostart-Skripte
- [Python-Tests & Hilfsskripte (`tests/`)](python.md) – Unit-, Playwright-, Sicherheits- und Performance-Suiten
