/**
 * @file scripts/generate-api-docs.mjs
 * @description Generates Markdown API and file references under
 * `docs/developer/code-reference/` directly from source code comments:
 *   - JavaScript (`js/*.js`): JSDoc blocks, exports, signatures, imports
 *   - Python (`tests/*.py`): module & function docstrings and signatures
 *   - Rust (`src-tauri/src/*.rs`): `///` doc comments, Tauri commands, structs/enums/fns
 *   - PowerShell (`serve.ps1`, `autostart.ps1`): comment-based help & functions
 *   - Project file inventory (`project-files.md`)
 *
 * Run via: `npm run docs:api`
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs", "developer", "code-reference");
mkdirSync(outDir, { recursive: true });

function cleanBlockComment(raw) {
  return raw
    .replace(/^\/\*\*?/, "")
    .replace(/\*\/$/, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\*\s?/, "").trimEnd())
    .join("\n")
    .trim();
}

function parseJsFile(filePath) {
  const src = readFileSync(filePath, "utf8");
  const imports = [];
  for (const m of src.matchAll(/^import\s+[\s\S]*?\s+from\s+["']([^"']+)["'];?/gm)) {
    imports.push(m[1]);
  }

  let moduleDoc = "";
  const leading = src.match(/^\s*(\/\*[\s\S]*?\*\/)/);
  if (leading) moduleDoc = cleanBlockComment(leading[1]);

  const exportsList = [];
  const fnRe = /(?:(\/\*\*(?:(?!\*\/)[\s\S])*\*\/)\s*)?export\s+(async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(((?:[^()]|\([^()]*\))*)\)/g;
  for (const m of src.matchAll(fnRe)) {
    exportsList.push({
      kind: "function",
      name: m[3],
      signature: `${m[2] ? "async " : ""}function ${m[3]}(${m[4].replace(/\s+/g, " ").trim()})`,
      doc: m[1] ? cleanBlockComment(m[1]) : "",
    });
  }

  const constRe = /(?:(\/\*\*(?:(?!\*\/)[\s\S])*\*\/)\s*)?export\s+const\s+([A-Za-z0-9_$]+)\b/g;
  for (const m of src.matchAll(constRe)) {
    exportsList.push({
      kind: "const",
      name: m[2],
      signature: `const ${m[2]}`,
      doc: m[1] ? cleanBlockComment(m[1]) : "",
    });
  }

  return { imports: [...new Set(imports)], moduleDoc, exportsList, lines: src.split(/\r?\n/).length };
}

function generateJsDocs() {
  const jsDir = join(root, "js");
  const files = readdirSync(jsDir).filter((f) => f.endsWith(".js")).sort();
  const out = [
    "# JavaScript-API-Referenz (`js/`)",
    "",
    "> Automatisch generiert aus JSDoc-Kommentaren und Modul-Exports durch `npm run docs:api` (`scripts/generate-api-docs.mjs`).",
    "",
    "## Modulübersicht",
    "",
    "| Modul | Zeilen | Imports | Exportierte Symbole |",
    "|---|---:|---:|---:|",
  ];

  const details = [];
  for (const file of files) {
    // Keep the shipped module name but document the original exports, not minified Zod.
    const source = file === "validation.js" ? "src/validation.js" : `js/${file}`;
    const info = parseJsFile(join(root, source));
    const anchor = file.replace(/\./g, "");
    out.push(`| [\`js/${file}\`](#js${anchor}) | ${info.lines} | ${info.imports.length} | ${info.exportsList.length} |`);

    details.push(`## \`js/${file}\``);
    details.push("");
    if (source !== `js/${file}`) details.push(`Quelle für Signaturen und Zeilenzahl: \`${source}\`.`, "");
    if (info.moduleDoc) {
      details.push(info.moduleDoc);
      details.push("");
    }
    if (info.imports.length) {
      details.push(`**Abhängigkeiten:** ${info.imports.map((i) => `\`${i}\``).join(", ")}`);
      details.push("");
    }
    if (info.exportsList.length) {
      details.push("### Öffentliche Schnittstellen");
      details.push("");
      for (const exp of info.exportsList) {
        details.push(`#### \`${exp.signature}\``);
        details.push("");
        if (exp.doc) {
          details.push(exp.doc);
          details.push("");
        }
      }
    } else {
      details.push("*Anwendungs-Controller / Einstiegspunkt ohne direkte ES-Exports (stellt globale Debug-/Test-API über `window.__woche` bereit).*");
      details.push("");
    }
  }

  writeFileSync(join(outDir, "javascript.md"), `${out.join("\n")}\n\n---\n\n${details.join("\n")}\n`, "utf8");
}

function generatePythonDocs() {
  const testsDir = join(root, "tests");
  const files = readdirSync(testsDir).filter((f) => f.endsWith(".py")).sort();
  const out = [
    "# Python-Test- & Skript-Referenz (`tests/`)",
    "",
    "> Automatisch generiert aus Modul- und Funktions-Docstrings durch `npm run docs:api`.",
    "",
    "| Datei | Funktionen / Tests | Kurzbeschreibung |",
    "|---|---:|---|",
  ];

  const details = [];
  for (const file of files) {
    const src = readFileSync(join(testsDir, file), "utf8");
    const modDocMatch = src.match(/^\s*(?:"""([\s\S]*?)"""|'''([\s\S]*?)''')/);
    const modDoc = modDocMatch ? (modDocMatch[1] || modDocMatch[2]).trim() : "";
    const firstLine = modDoc.split(/\r?\n/)[0] || "Test- / Hilfsmodul";
    const defs = [...src.matchAll(/^def\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/gm)];
    out.push(`| \`tests/${file}\` | ${defs.length} | ${firstLine.replace(/\|/g, "\\|")} |`);

    details.push(`## \`tests/${file}\``);
    details.push("");
    if (modDoc) {
      details.push(modDoc);
      details.push("");
    }
    if (defs.length) {
      details.push("**Funktionen & Testfälle:** " + defs.map((d) => `\`${d[1]}()\``).join(", "));
      details.push("");
    }
  }

  writeFileSync(join(outDir, "python.md"), `${out.join("\n")}\n\n---\n\n${details.join("\n")}\n`, "utf8");
}

function generateRustDocs() {
  const rustDir = join(root, "src-tauri", "src");
  const files = existsSync(rustDir) ? readdirSync(rustDir).filter((f) => f.endsWith(".rs")).sort() : [];
  const out = [
    "# Rust-Backend-Referenz (`src-tauri/src/`)",
    "",
    "> Automatisch generiert aus `///`-Rustdoc-Kommentaren und `#[tauri::command]`-Signaturen durch `npm run docs:api`.",
    "",
  ];

  for (const file of files) {
    const src = readFileSync(join(rustDir, file), "utf8");
    out.push(`## \`src-tauri/src/${file}\``);
    out.push("");
    const itemRe = /((?:^\s*\/\/\/.*$\r?\n)+)?(?:\s*#\[tauri::command\]\s*\r?\n)?\s*(pub\s+)?(fn|struct|enum)\s+([A-Za-z0-9_]+)([^{\r\n;]*)/gm;
    let count = 0;
    for (const m of src.matchAll(itemRe)) {
      const isPub = Boolean(m[2]);
      const hasDoc = Boolean(m[1]);
      const isCommand = m[0].includes("#[tauri::command]");
      if (!isPub && !isCommand && !hasDoc) continue;
      count += 1;
      const doc = m[1]
        ? m[1].split(/\r?\n/).map((l) => l.replace(/^\s*\/\/\/\s?/, "")).join("\n").trim()
        : "";
      const tag = isCommand ? " *(Tauri Command)*" : "";
      out.push(`### \`${m[3]} ${m[4]}${m[5].trim()}\`${tag}`);
      out.push("");
      if (doc) {
        out.push(doc);
        out.push("");
      }
    }
    if (count === 0) {
      out.push("*Einstiegspunkt (`main.rs` ruft `woche_lib::run()` auf).*");
      out.push("");
    }
  }

  writeFileSync(join(outDir, "rust.md"), `${out.join("\n")}\n`, "utf8");
}

function generatePowerShellDocs() {
  const psFiles = ["windows/serve.ps1", "windows/autostart.ps1"].filter((f) => existsSync(join(root, f)));
  const out = [
    "# PowerShell-Skript-Referenz",
    "",
    "> Automatisch generiert aus `windows/serve.ps1` und `windows/autostart.ps1` durch `npm run docs:api`.",
    "",
  ];

  for (const file of psFiles) {
    const src = readFileSync(join(root, file), "utf8");
    const helpMatch = src.match(/<#([\s\S]*?)#>/);
    const fns = [...src.matchAll(/^\s*function\s+([A-Za-z0-9_-]+)/gm)].map((m) => m[1]);
    out.push(`## \`${file}\``);
    out.push("");
    if (helpMatch) {
      out.push("```text");
      out.push(helpMatch[1].trim());
      out.push("```");
      out.push("");
    }
    if (fns.length) {
      out.push(`**Definierte Funktionen (${fns.length}):** ${fns.map((f) => `\`${f}\``).join(", ")}`);
      out.push("");
    }
  }

  writeFileSync(join(outDir, "powershell.md"), `${out.join("\n")}\n`, "utf8");
}

function generateProjectFiles() {
  const rows = [
    ["`index.html`", "Frontend-Shell", "Semantische HTML5-Struktur für alle 6 Ansichten (Tag, Woche, Kalender, Rückblick, Ideen, Ziele), SVG-Icon-Sprite und Dialoge (`#taskDialog`, `#ideaDialog`, `#goalDialog`, `#moveDialog`)."],
    ["`src/styles/` → `styles.css`", "Designsystem & Layout", "Token-basiertes CSS („Wochenblatt“ Hell- & „Nachtausgabe“ Dunkelmodus), responsive Layouts ab 320 px, 44×44 px Touch-Ziele und `prefers-reduced-motion`."],
    ["`src/app/` → `js/app.js`", "Controller & State-Orchestrierung", "Zentraler UI-Controller, View-Lifecycle, Dialog-Konfliktschutz, Multi-Tab-/Shared-Sync, Fokus-Timer, Ziele- & Bugwellen-Anbindung."],
    ["`src/validation.js` → `js/validation.js`", "Datenprüfung", "Zod-Mini-Schemas für Laden und Import. Offline-Modul erzeugt durch `scripts/build-validation.mjs`."],
    ["`js/icons.js`", "Symbole", "Lokale Material Symbols, Suchbegriffe und sichere SVG-Ausgabe für Aufgaben, Ideen und Ziele."],
    ["`js/state-model.js`", "Datenmodell & Normalisierung", "Validierung und Migration von `tasks`, `sessions`, `ideas` (inkl. Ziele mit `kind: \"goal\"`), Kategorien, Prioritäten und `passThrough`."],
    ["`js/sync-merge.js`", "Revisions- & Merge-Engine", "Feldweises `stampChanges()`, `mergeStates()`, Grabsteine (`tombstones`) und `applyInPlace()` für konfliktarme Multi-Tab- & Datei-Synchronisierung."],
    ["`js/shared-store.js`", "Persistenz-Client", "ETag/`If-Match`-Client für `serve.ps1` (`/api/state`, `/api/backups`) mit automatischer Tauri-IPC-Brücke (`window.__TAURI__`)."],
    ["`js/goals.js`", "Ziele-Fachlogik", "Reines Modul für `Idee -> Ziel -> Aufgaben`: idempotente Umwandlung, deterministische Fortschrittsberechnung, Status- & Suchfilter."],
    ["`js/bow-wave.js`", "Bugwellen-Simulator (Runde 4)", "Deterministischer 21-Tage-Vorwärts-Überlauf-Fluss und Wellenbrecher-Vorschläge über `PlanningContext` (Zero-Schema, Tag-1-fähig)."],
    ["`js/plan-impact.js`", "Sehendes Umplanen (Runde 2)", "Gemeinsamer 21-Tage-`PlanningContext`, Live-Bewertung von Terminkollisionen, Lücken, Kapazität und Frist-Dominoeffekten."],
    ["`js/rhythm-memory.js`", "Wiederkehr-Gedächtnis (Runde 3)", "Deterministisches Clustering erledigter Einzelaufgaben zur Erkennung wiederkehrender Muster und Jahres-Echos."],
    ["`js/deadline.js`", "Fristen & Kipppunkt (Runde 1)", "Rückwärtsplanung von Fristen gegen reale nutzbare Tageskapazität."],
    ["`js/free-time.js`", "Lückenlotse", "Berechnung freier Zeitfenster zwischen festen Terminen und passende Aufgabenempfehlungen."],
    ["`js/insights.js`", "Wochen-Wetter & Kalibrierung", "Lernt persönliche Zeitfaktoren und Tageskapazitäten aus realen Zeitbuchungen."],
    ["`js/leftover-triage.js`", "Weichenstellung", "Plant liegen gebliebene Aufgaben vergangener Tage unter Berücksichtigung von Fristen und Kapazität neu ein."],
    ["`js/calendar.js`", "Kalender-Layout", "Spalten- und Überlappungsberechnung für feste Uhrzeiten und Zeitblöcke."],
    ["`js/recurrence.js`", "Wiederholungs-Engine", "Expandiert Serienregeln (`daily`, `weekly`, `monthly`) samt Ausnahmen, Überschreibungen und Abschluss-Snapshots."],
    ["`js/ideas.js`", "Ideen-Inbox", "Erfassung, Suche, Sortierung, Partitionierung (ohne Ziele) und Aufgaben-Umwandlung."],
    ["`js/quick-entry.js`", "Schnellzeile", "Deterministischer Parser für natürliche Kurzeingaben (`Steuer bis fr 1h #finanzen !`)."],
    ["`js/time-entries.js`", "Zeiterfassung", "Single Source of Truth für Zeitbuchungen (`sessions`), Validierung manueller Einträge und Summenabgleich."],
    ["`js/focus-policy.js`", "Fokus-Regeln", "Strenge Tagesbindung für den Fokusmodus (nur heutige offene Aufgaben fokussierbar)."],
    ["`js/category-search.js`", "Kategorie- & Volltextsuche", "Zerlegt `#Kategorie`-Filter und Suchwörter mit Umlaut-Faltung."],
    ["`js/date-utils.js`, `js/day-clock.js`, `js/utils.js`, `js/boot-check.js`", "Basis-Helfer", "ISO-Datumsarithmetik, Mitternachtswechsel-Erkennung, HTML-Escaping, ID-Generator und Boot-Prüfung."],
    ["`windows/serve.ps1`", "Lokaler Windows-HTTP-Server", "Loopback-Server (`127.0.0.1:4173`) mit Datei-Whitelist, Sicherheitsheadern, `/api/state`, `/api/backups` und `/__shutdown`."],
    ["`windows/start.bat`, `windows/start-hidden.vbs`, `windows/beenden.bat`, `windows/autostart.ps1`, `windows/autostart-*.bat`", "Windows-Launcher", "Doppelklick-Start, unsichtbarer Autostart und sauberes Beenden im Browser-Modus."],
    ["`src-tauri/`", "Tauri-v2-App (Desktop & Android)", "Rust-Backend (`lib.rs`, `storage.rs`), `tauri.conf.json`, NSIS/WiX-Autostart-Hooks (`nsis/hooks.nsh`, `wix/autostart.wxs`) und Plattform-Icons."],
    ["`scripts/prepare-frontend.mjs`, `scripts/bump-version.mjs`, `scripts/generate-api-docs.mjs`", "Build- & Doku-Skripte", "Frontend-Bündelung für Tauri, Single-Source-of-Truth-Versionierung und automatische API-Referenz-Generierung."],
    ["`.github/workflows/quality.yml`, `.github/workflows/release.yml`", "CI/CD & Weekly Release", "Qualitätsprüfung (ESLint, Secretlint, PSScriptAnalyzer, pytest/Playwright, Cargo) und automatisches sonntägliches Multi-Plattform-Release."],
    ["`zensical.toml`, `requirements-docs.txt`", "Dokumentationswebsite", "Zensical-Konfiguration für lokale Generierung (`zensical serve`, `zensical build --strict --clean`)."],
  ];

  const out = [
    "# Projektdateien-Referenz",
    "",
    "Vollständige Übersicht aller relevanten Quelldateien, Skripte, Konfigurationen und Workflows von `woche.`.",
    "",
    "| Datei / Bereich | Architekturbaustein | Zweck & Verantwortungsbereich |",
    "|---|---|---|",
    ...rows.map(([f, b, d]) => `| ${f} | ${b} | ${d} |`),
    "",
  ];
  writeFileSync(join(outDir, "project-files.md"), out.join("\n"), "utf8");
}

function generateIndex() {
  const out = [
    "# Code- & API-Referenz",
    "",
    "Dieser Bereich wird automatisch aus den Quellcode-Kommentaren (JSDoc, Python-Docstrings, Rustdoc `///`, PowerShell Comment-Based Help) erzeugt:",
    "",
    "```bash",
    "npm run docs:api",
    "```",
    "",
    "## Bereiche",
    "",
    "- [Projektdateien-Übersicht](project-files.md) – Verantwortungsbereiche zentraler Dateien",
    "- [JavaScript-API (`js/`)](javascript.md) – Alle Browser-Module, Exports, Signaturen und Abhängigkeiten",
    "- [Rust-Backend (`src-tauri/src/`)](rust.md) – Tauri-Commands, atomarer Speicher und Datenstrukturen",
    "- [PowerShell (`windows/serve.ps1`, `windows/autostart.ps1`)](powershell.md) – Lokaler HTTP-Server und Autostart-Skripte",
    "- [Python-Tests & Hilfsskripte (`tests/`)](python.md) – Unit-, Playwright-, Sicherheits- und Performance-Suiten",
    "",
  ];
  writeFileSync(join(outDir, "index.md"), out.join("\n"), "utf8");
}

generateIndex();
generateJsDocs();
generatePythonDocs();
generateRustDocs();
generatePowerShellDocs();
generateProjectFiles();

console.log("Generated API & code reference docs in docs/developer/code-reference/");
