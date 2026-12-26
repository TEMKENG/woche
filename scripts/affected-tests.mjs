// Schlägt die pytest-Dateien vor, die eine Änderung wirklich berühren, statt der
// ganzen Suite (~50 Dateien, mehrere Minuten, viel Ausgabe).
//   node scripts/affected-tests.mjs                 Änderungen gegen develop + Arbeitsbaum
//   node scripts/affected-tests.mjs src/app/24-zielcockpit.js js/goals.js
// Heuristik: Top-Level-Funktionen eines geänderten JS-Teils bzw. Klassen eines
// CSS-Teils werden in tests/test_*.py gesucht. Ausgabe: ein pytest-Befehl.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TESTS = path.join(ROOT, "tests");
const ALWAYS = { "windows/serve.ps1": ["test_server.py", "test_server_restart.py", "test_shared_state.py"], "map/": ["test_system_map.py"], "CHANGELOG.md": ["test_changelog_day.py"], "scripts/changelog-day.mjs": ["test_changelog_day.py"], "src/styles/": ["test_design.py"] };
const SMOKE = ["test_flows.py"];
const MAX_FILES = 8;

function changedFiles() {
  const run = (cmd) => { try { return execSync(cmd, { cwd: ROOT, encoding: "utf8" }); } catch { return ""; } };
  const base = run("git merge-base HEAD develop").trim() || "HEAD";
  return [...new Set((run(`git diff --name-only ${base}`) + run("git ls-files --others --exclude-standard")).split("\n").filter(Boolean))];
}

function identifiers(file) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) return [];
  const text = fs.readFileSync(full, "utf8");
  if (file.endsWith(".css")) return [...new Set([...text.matchAll(/\.([a-z][\w-]{4,})/g)].map((m) => m[1]))];
  if (file.endsWith(".js") || file.endsWith(".mjs")) {
    const names = [...text.matchAll(/^(?:export\s+)?(?:async\s+)?function\s+(\w{5,})/gm)].map((m) => m[1]);
    // DOM-IDs und Klassen, über die die Browsertests die Oberfläche ansprechen.
    for (const m of text.matchAll(/getElementById\("([\w-]{5,})"\)|["'`#.]#?([a-z][a-zA-Z]+(?:-[a-z]+)+|[a-z]+[A-Z]\w{3,})["'` .]/g)) names.push(m[1] || m[2]);
    return [...new Set([path.basename(file).replace(/^\d+[a-z]?-/, "").replace(/\.m?js$/, ""), ...names])];
  }
  return [];
}

const files = process.argv.slice(2).length ? process.argv.slice(2) : changedFiles();
const testFiles = fs.readdirSync(TESTS).filter((n) => /^test_.*\.py$/.test(n));
const testText = Object.fromEntries(testFiles.map((n) => [n, fs.readFileSync(path.join(TESTS, n), "utf8")]));
const score = new Map();
const add = (name, points) => score.set(name, (score.get(name) || 0) + points);

for (const file of files) {
  if (file.startsWith("tests/test_") && file.endsWith(".py")) add(path.basename(file), 1000);
  for (const [prefix, list] of Object.entries(ALWAYS)) if (file.startsWith(prefix)) list.forEach((t) => add(t, 100));
  for (const id of identifiers(file)) {
    const pattern = new RegExp(`\\b${id.replace(/[-]/g, "\\-")}\\b`);
    for (const name of testFiles) if (pattern.test(testText[name])) add(name, 1);
  }
}

let picked = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_FILES).map(([n]) => n);
if (!picked.length && files.some((f) => /^(src|js|index\.html|styles\.css)/.test(f))) picked = SMOKE;
if (!picked.length) {
  console.log("# Keine Tests betroffen (nur Doku/Konfiguration). Falls doch: npm run test:smoke");
} else {
  console.log(`python -m pytest ${picked.map((n) => `tests/${n}`).join(" ")} -q -x --no-header -p no:cacheprovider`);
}
