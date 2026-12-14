import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");

// Keep Cargo.toml version automatically synced from package.json (Single Source of Truth).
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
if (pkg.version) {
  const cargoPath = join(root, "src-tauri", "Cargo.toml");
  if (existsSync(cargoPath)) {
    const cargo = readFileSync(cargoPath, "utf8");
    const synced = cargo.replace(/^(version\s*=\s*")[^"]+(")/m, `$1${pkg.version}$2`);
    if (synced !== cargo) {
      writeFileSync(cargoPath, synced, "utf8");
      console.log(`Synced src-tauri/Cargo.toml version to ${pkg.version}`);
    }
  }
}

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

const rootFiles = ["index.html", "styles.css", "favicon.svg", "woche.ico", "MATERIAL-SYMBOLS-LICENSE.txt"];
for (const file of rootFiles) {
  const src = join(root, file);
  if (existsSync(src)) {
    cpSync(src, join(distDir, file));
  }
}

cpSync(join(root, "js"), join(distDir, "js"), { recursive: true });
console.log("Prepared frontend bundle in dist/");
