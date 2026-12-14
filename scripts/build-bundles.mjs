// Fügt die kleinen Quellteile zu den Dateien zusammen, die Browser, serve.ps1
// und Tauri laden: src/app/*.js -> js/app.js, src/styles/*.css -> styles.css.
// Reine Verkettung in Dateinamen-Reihenfolge, keine Transformation, kein Bundler.
// Zweck: Agenten und Menschen lesen und bearbeiten nur den betroffenen Teil.
//   node scripts/build-bundles.mjs          schreibt beide Ausgaben
//   node scripts/build-bundles.mjs --check  prüft nur, Exit 1 bei Abweichung
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const BUNDLES = [
  {
    out: "js/app.js",
    dir: "src/app",
    ext: ".js",
    header: "// GENERIERT aus src/app/*.js – nicht hier bearbeiten. Teil ändern, dann `npm run build`.\n",
  },
  {
    out: "styles.css",
    dir: "src/styles",
    ext: ".css",
    header: "/* GENERIERT aus src/styles/*.css – nicht hier bearbeiten. Teil ändern, dann `npm run build`. */\n",
  },
];

export function parts(bundle, root = ROOT) {
  return fs
    .readdirSync(path.join(root, bundle.dir))
    .filter((name) => name.endsWith(bundle.ext))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export function render(bundle, root = ROOT) {
  const body = parts(bundle, root)
    .map((name) => fs.readFileSync(path.join(root, bundle.dir, name), "utf8").replace(/\r\n/g, "\n"))
    .join("");
  return bundle.header + body;
}

const INDEX = "src/INDEX.md";

function summary(text, ext) {
  if (ext === ".js") {
    return [...text.matchAll(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)/gm)].map((m) => m[1]).join(", ");
  }
  return [...text.matchAll(/^\/\* ?([^=*\n-][^*\n]{2,60}?) ?\*\//gm)].map((m) => m[1].trim()).join(" · ");
}

// Symbolindex: welcher Teil enthält welche Funktion bzw. welchen CSS-Abschnitt.
// Spart Agenten das Durchsuchen der großen Bündel.
export function renderIndex(root = ROOT) {
  const out = [
    "# Quellteile – Symbolindex (generiert, `npm run build`)",
    "",
    "Nur den passenden Teil lesen und bearbeiten. `js/app.js` und `styles.css` sind daraus generiert.",
    "",
  ];
  for (const bundle of BUNDLES) {
    out.push(`## ${bundle.dir}/ → ${bundle.out}`, "", "| Teil | Zeilen | Enthält |", "|---|---|---|");
    for (const name of parts(bundle, root)) {
      const text = fs.readFileSync(path.join(root, bundle.dir, name), "utf8");
      const lines = text.split("\n").length - 1;
      out.push(`| \`${name}\` | ${lines} | ${summary(text, bundle.ext).replace(/\|/g, "/") || "–"} |`);
    }
    out.push("");
  }
  return out.join("\n");
}

function main() {
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const bundle of BUNDLES) {
    const target = path.join(ROOT, bundle.out);
    const expected = render(bundle);
    const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n") : "";
    if (current === expected) continue;
    if (check) {
      stale += 1;
      console.error(`${bundle.out} passt nicht zu ${bundle.dir}/ – \`npm run build\` ausführen und beides committen.`);
    } else {
      fs.writeFileSync(target, expected);
      console.log(`${bundle.out} neu geschrieben (${parts(bundle).length} Teile).`);
    }
  }
  const indexPath = path.join(ROOT, INDEX);
  const index = renderIndex();
  const currentIndex = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8").replace(/\r\n/g, "\n") : "";
  if (currentIndex !== index) {
    if (check) {
      stale += 1;
      console.error(`${INDEX} ist veraltet – \`npm run build\` ausführen.`);
    } else {
      fs.writeFileSync(indexPath, index);
      console.log(`${INDEX} neu geschrieben.`);
    }
  }
  if (stale) process.exit(1);
  if (check) console.log("Bündel aktuell.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
