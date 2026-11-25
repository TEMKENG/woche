/* ==========================================================================
   Client for the shared local file (Stufe 2): GET/PUT /api/state on the own
   serve.ps1 with ETag/If-Match. Knows HTTP, nothing about the data model;
   merging is done by the caller with sync-merge.js.
   ========================================================================== */

const HEADERS = { "X-Woche-Client": "1" };

/**
 * Results:
 *   pull → { status: "changed", doc, etag } | { status: "unchanged" } | { status: "empty", etag }
 *          | { status: "unavailable" } (no API: 404) | { status: "offline" } (no answer)
 *          | { status: "corrupt", etag } | { status: "error", message }
 *   push → { status: "ok", etag } | { status: "conflict", doc, etag }
 *          | { status: "unavailable" } | { status: "offline" } | { status: "error", message }
 */
export function createSharedStore({ fetchImpl, base = "" } = {}) {
  let etag = null;
  const hasCustomFetch = typeof fetchImpl === "function";
  const resolvedFetch = hasCustomFetch ? fetchImpl : (...args) => window.fetch(...args);

  function tauriInvoke() {
    if (hasCustomFetch || typeof window === "undefined") return null;
    const invoke = window.__TAURI__?.core?.invoke;
    return typeof invoke === "function" ? invoke : null;
  }

  async function request(path, options = {}) {
    try {
      return await resolvedFetch(`${base}${path}`, { cache: "no-store", credentials: "same-origin", ...options });
    } catch (error) {
      return null;
    }
  }

  async function readJson(response) {
    const text = await response.text();
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch (error) {
      return { ok: false };
    }
  }

  async function errorMessage(response) {
    const parsed = await readJson(response);
    return parsed.ok && parsed.value && parsed.value.error ? parsed.value.error : `HTTP ${response.status}`;
  }

  return {
    get etag() {
      return etag;
    },

    async pull() {
      const invoke = tauriInvoke();
      if (invoke) {
        try {
          const result = await invoke("state_pull", { ifNoneMatch: etag });
          if (result && typeof result.etag === "string") etag = result.etag;
          return result || { status: "error", message: "Leere Antwort vom lokalen Speicher." };
        } catch (error) {
          return { status: "error", message: String(error) };
        }
      }
      const headers = { ...HEADERS };
      if (etag) headers["If-None-Match"] = etag;
      const response = await request("/api/state", { headers });
      if (!response) return { status: "offline" };
      if (response.status === 404) return { status: "unavailable" };
      if (response.status === 304) return { status: "unchanged" };
      if (!response.ok) return { status: "error", message: await errorMessage(response) };
      const nextTag = response.headers.get("ETag");
      const parsed = await readJson(response);
      etag = nextTag;
      // Unreadable file: the next push replaces it (the server keeps a backup of it first).
      if (!parsed.ok) return { status: "corrupt", etag };
      if (parsed.value === null) return { status: "empty", etag };
      return { status: "changed", doc: parsed.value, etag };
    },

    async push(text) {
      const invoke = tauriInvoke();
      if (invoke) {
        try {
          const result = await invoke("state_push", { body: text, ifMatch: etag || "\"empty\"" });
          if (result && typeof result.etag === "string") etag = result.etag;
          return result || { status: "error", message: "Leere Antwort vom lokalen Speicher." };
        } catch (error) {
          return { status: "error", message: String(error) };
        }
      }
      const response = await request("/api/state", {
        method: "PUT",
        headers: { ...HEADERS, "Content-Type": "application/json", "If-Match": etag || "\"empty\"" },
        body: text,
      });
      if (!response) return { status: "offline" };
      if (response.status === 404) return { status: "unavailable" };
      if (response.status === 412) {
        etag = response.headers.get("ETag");
        const parsed = await readJson(response);
        if (!parsed.ok) return { status: "error", message: "Die gemeinsame Datei ist beschädigt." };
        return parsed.value === null ? { status: "conflict", doc: null, etag } : { status: "conflict", doc: parsed.value, etag };
      }
      if (!response.ok) return { status: "error", message: await errorMessage(response) };
      etag = response.headers.get("ETag");
      return { status: "ok", etag };
    },

    async listBackups() {
      const invoke = tauriInvoke();
      if (invoke) {
        try {
          return await invoke("list_backups");
        } catch (error) {
          return null;
        }
      }
      const response = await request("/api/backups", { headers: HEADERS });
      if (!response || !response.ok) return null;
      const parsed = await readJson(response);
      return parsed.ok ? parsed.value : null;
    },

    async readBackup(name) {
      const invoke = tauriInvoke();
      if (invoke) {
        try {
          return await invoke("read_backup", { name });
        } catch (error) {
          return null;
        }
      }
      const response = await request(`/api/backups/${encodeURIComponent(name)}`, { headers: HEADERS });
      if (!response || !response.ok) return null;
      const parsed = await readJson(response);
      return parsed.ok ? parsed.value : null;
    },
  };
}
