import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkgPath = join(root, "package.json");
const cargoTomlPath = join(root, "src-tauri", "Cargo.toml");

const arg = process.argv[2] || "--patch";

const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
const current = pkg.version || "0.1.0";

function computeNextVersion(base, spec) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(base);
  if (!match) {
    throw new Error(`Invalid current version: ${base}`);
  }
  const [major, minor, patch] = match.slice(1).map(Number);
  if (spec === "--major") return `${major + 1}.0.0`;
  if (spec === "--minor") return `${major}.${minor + 1}.0`;
  if (spec === "--patch") return `${major}.${minor}.${patch + 1}`;
  if (/^\d+\.\d+\.\d+$/.test(spec)) return spec;
  throw new Error(`Unsupported version argument: ${spec}. Use --patch, --minor, --major, or X.Y.Z.`);
}

const nextVersion = computeNextVersion(current, arg);

// package.json is the single source of truth; tauri.conf.json reads "../package.json" directly.
pkg.version = nextVersion;
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");

// Keep Cargo.toml aligned for clean Rust builds and commits.
const cargoToml = readFileSync(cargoTomlPath, "utf8");
const updatedCargo = cargoToml.replace(
  /^(version\s*=\s*")[^"]+(")/m,
  `$1${nextVersion}$2`,
);
writeFileSync(cargoTomlPath, updatedCargo, "utf8");

console.log(nextVersion);
