import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function computeNextVersion(base, spec) {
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

export function readVersion(pkgPath = join(root, "package.json")) {
  return JSON.parse(readFileSync(pkgPath, "utf8")).version || "0.1.0";
}

/**
 * Writes the version to package.json (single source of truth; tauri.conf.json
 * reads "../package.json") and keeps src-tauri/Cargo.toml aligned.
 */
export function writeVersion(version, {
  pkgPath = join(root, "package.json"),
  cargoTomlPath = join(root, "src-tauri", "Cargo.toml"),
} = {}) {
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.version = version;
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  if (cargoTomlPath && existsSync(cargoTomlPath)) {
    const cargoToml = readFileSync(cargoTomlPath, "utf8");
    writeFileSync(cargoTomlPath, cargoToml.replace(/^(version\s*=\s*")[^"]+(")/m, `$1${version}$2`), "utf8");
  }
}

// CLI: node scripts/bump-version.mjs [--patch|--minor|--major|X.Y.Z]
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const nextVersion = computeNextVersion(readVersion(), process.argv[2] || "--patch");
  writeVersion(nextVersion);
  console.log(nextVersion);
}
