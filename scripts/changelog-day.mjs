/**
 * Closes a day in CHANGELOG.md: every day on which changes reach `develop`
 * gets its own version, X.Y.Z -> X.Y.(Z+1).
 *
 *   npm run changelog:day                      # today, patch +1
 *   npm run changelog:day -- --date 2026-11-28
 *   npm run changelog:day -- --minor           # deliberate bigger step
 *   npm run changelog:day -- --dry-run         # print, change nothing
 *   npm run changelog:day -- --links-only      # only add missing commit links
 *
 * What it does:
 *  1. takes everything under "## [Unreleased]",
 *  2. raises the version in package.json (+ Cargo.toml),
 *  3. writes it as "## [X.Y.Z] – YYYY-MM-DD" with the merge commits of that
 *     day from `git log --first-parent <ref>` ("Übernommen in develop: …"),
 *  4. leaves an empty Unreleased behind,
 *  5. adds a link definition for every [`sha`] that has none yet.
 * Branch names are never written: branches are deleted after a merge,
 * commits stay.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { computeNextVersion, readVersion, writeVersion } from "./bump-version.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const EMPTY_UNRELEASED = "Noch nichts übernommen.";
const LINKS_MARKER = "<!-- Commit-Links (von `npm run changelog:day` gepflegt) -->";
const DEFAULT_REPO = "https://github.com/TEMKENG/woche";

function parseArgs(argv) {
  const options = { bump: "--patch", dryRun: false, linksOnly: false, ref: "develop", date: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--minor" || arg === "--major" || arg === "--patch") options.bump = arg;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--links-only") options.linksOnly = true;
    else if (arg === "--date") options.date = argv[++index];
    else if (arg === "--ref") options.ref = argv[++index];
    else if (arg === "--changelog") options.changelog = argv[++index];
    else if (arg === "--package") options.pkg = argv[++index];
    else if (arg === "--cargo") options.cargo = argv[++index];
    else if (arg === "--repo") options.repo = argv[++index];
    else if (arg === "--no-git") options.noGit = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

/** Today in Europe/Berlin as YYYY-MM-DD (the project's calendar). */
function berlinToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
}

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function repoUrl() {
  try {
    const url = git(["remote", "get-url", "origin"]).replace(/\.git$/, "");
    const ssh = /^git@github\.com:(.+)$/.exec(url);
    return ssh ? `https://github.com/${ssh[1]}` : url;
  } catch {
    return DEFAULT_REPO;
  }
}

/** Merge commits (or direct commits) that reached `ref` on that day, oldest first. */
export function commitsOfDay(ref, date) {
  const raw = git(["log", ref, "--first-parent", "--reverse", "--date=short",
    `--since=${date} 00:00:00`, `--until=${date} 23:59:59`, "--format=%h%x09%s"]);
  return raw ? raw.split("\n").map((line) => {
    const [sha, subject = ""] = line.split("\t");
    const pr = /pull request #(\d+)/i.exec(subject);
    return { sha, pr: pr ? Number(pr[1]) : null };
  }) : [];
}

export function adoptedLine(commits) {
  if (!commits.length) return "Übernommen in `develop`: (keine Commits an diesem Tag gefunden; bitte ergänzen).";
  const parts = commits.map(({ sha, pr }) => `[\`${sha}\`]${pr ? ` (#${pr})` : ""}`);
  return `Übernommen in \`develop\`: ${parts.join(", ")}.`;
}

/** Splits the changelog into head, Unreleased body and the rest. */
export function splitUnreleased(text) {
  const start = text.indexOf("## [Unreleased]");
  if (start < 0) throw new Error("CHANGELOG.md has no \"## [Unreleased]\" section.");
  const bodyStart = text.indexOf("\n", start) + 1;
  const next = text.slice(bodyStart).search(/^## \[/m);
  const bodyEnd = next < 0 ? text.length : bodyStart + next;
  let body = text.slice(bodyStart, bodyEnd);
  // The separator before the next version belongs to the layout, not the body.
  body = body.replace(/\n---\s*$/, "\n");
  return { head: text.slice(0, bodyStart), body: body.trim(), rest: text.slice(bodyEnd) };
}

/** Adds "[`sha`]: <repo>/commit/sha" for every referenced commit that has no definition yet. */
export function ensureCommitLinks(text, repo) {
  const used = new Set();
  for (const match of text.matchAll(/\[`([0-9a-f]{7,40})`\](?![:(])/g)) used.add(match[1]);
  const defined = new Set([...text.matchAll(/^\[`([0-9a-f]{7,40})`\]:/gm)].map((match) => match[1]));
  const missing = [...used].filter((sha) => !defined.has(sha)).sort();
  if (!missing.length) return text;
  let result = text.replace(/\s*$/, "\n");
  if (!result.includes(LINKS_MARKER)) result += `\n${LINKS_MARKER}\n`;
  result += `${missing.map((sha) => `[\`${sha}\`]: ${repo}/commit/${sha}`).join("\n")}\n`;
  return result;
}

export function closeDay(text, { version, date, adopted }) {
  const { head, body, rest } = splitUnreleased(text);
  if (!body || body === EMPTY_UNRELEASED) return null;
  const section = `## [${version}] – ${date}\n\n${adopted}\n\n${body}\n\n---\n\n`;
  return `${head}\n${EMPTY_UNRELEASED}\n\n---\n\n${section}${rest}`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const changelogPath = options.changelog || join(root, "CHANGELOG.md");
  const pkgPath = options.pkg || join(root, "package.json");
  const cargoTomlPath = options.cargo === undefined ? join(root, "src-tauri", "Cargo.toml") : options.cargo;
  const repo = options.repo || repoUrl();
  const text = readFileSync(changelogPath, "utf8");

  if (options.linksOnly) {
    const linked = ensureCommitLinks(text, repo);
    if (!options.dryRun) writeFileSync(changelogPath, linked, "utf8");
    console.log(linked === text ? "Alle Commit-Links vorhanden." : "Commit-Links ergänzt.");
    return;
  }

  const date = options.date || berlinToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid --date: ${date}`);
  const version = computeNextVersion(readVersion(pkgPath), options.bump);
  const adopted = adoptedLine(options.noGit ? [] : commitsOfDay(options.ref, date));
  const closed = closeDay(text, { version, date, adopted });
  if (!closed) {
    console.log("Unreleased ist leer: kein neuer Tag, keine neue Version.");
    return;
  }
  const result = ensureCommitLinks(closed, repo);
  if (options.dryRun) {
    const start = result.indexOf(`## [${version}]`);
    const end = result.indexOf("\n---", start);
    console.log(result.slice(start, end < 0 ? undefined : end).trim());
    return;
  }
  writeFileSync(changelogPath, result, "utf8");
  writeVersion(version, { pkgPath, cargoTomlPath });
  console.log(`${version} – ${date}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main();
