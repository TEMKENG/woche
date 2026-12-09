/*
 * Hinweis auf neue Versionen für alle App-Geräte (Desktop und Android).
 *
 * Der Tauri-Updater installiert Updates nur, wenn der Release-Build signiert
 * ist, und auf Android gibt es ihn gar nicht. Dieser schlanke Check fragt
 * deshalb die neueste GitHub-Version ab und verweist bei Bedarf auf die
 * Release-Seite. Offline oder bei Fehlern bleibt er still.
 */

export const RELEASES_API_URL = "https://api.github.com/repos/TEMKENG/woche/releases/latest";
export const RELEASES_PAGE_URL = "https://github.com/TEMKENG/woche/releases/latest";

function versionParts(value) {
  const match = String(value ?? "").trim().match(/^v?(\d+)\.(\d+)\.(\d+)/);
  return match ? match.slice(1, 4).map(Number) : null;
}

// true, wenn `latest` eine höhere Version als `current` ist ("v0.2.0" > "0.1.1").
export function isNewerVersion(latest, current) {
  const a = versionParts(latest);
  const b = versionParts(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

// Liefert { version, url } der neueren Version oder null.
export async function findNewerRelease(currentVersion, fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== "function") return null;
  const response = await fetchImpl(RELEASES_API_URL, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!response || !response.ok) return null;
  const release = await response.json();
  if (!release || release.draft || release.prerelease) return null;
  if (!isNewerVersion(release.tag_name, currentVersion)) return null;
  const url = typeof release.html_url === "string" && release.html_url.startsWith("https://github.com/TEMKENG/woche/")
    ? release.html_url
    : RELEASES_PAGE_URL;
  return { version: String(release.tag_name).replace(/^v/, ""), url };
}
