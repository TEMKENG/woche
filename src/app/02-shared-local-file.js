/* --------------------------------------------------------------------------
   Shared local file (Stufe 2 of docs/synchronization-analysis.md)

   serve.ps1 keeps one JSON file for all browsers on this computer
   (%LOCALAPPDATA%\woche\state.json). Every tab pulls it on start, every few
   seconds while visible and on focus, merges it with sync-merge.js and pushes
   its own changes with If-Match. A 412 means someone else wrote first: pull
   that version, merge, try again. localStorage stays the offline cache, so
   the app works unchanged when the file cannot be reached.
   -------------------------------------------------------------------------- */

function sharedSyncPossible() {
  // Tauri serves the app as tauri://localhost on macOS and Linux and talks to
  // its Rust store over IPC, not HTTP; without this check those builds would
  // never use the shared file or its backups.
  if (typeof window.__TAURI__?.core?.invoke === "function") return true;
  return /^https?:$/.test(window.location.protocol);
}

const SYNC_STATUS_TEXT = {
  pending: "Gemeinsamer Speicher wird geprüft …",
  connected: "Gemeinsamer Speicher aktiv: Alle Browser auf diesem Computer sehen dieselben Daten.",
  local: "Nur dieser Browser: Der Server bietet keinen gemeinsamen Speicher an.",
  offline: "Gemeinsamer Speicher gerade nicht erreichbar. Änderungen bleiben in diesem Browser und werden nachgereicht.",
  error: "Gemeinsamer Speicher meldet einen Fehler. Deine Daten bleiben in diesem Browser.",
};

function setSyncStatus(status, detail = "") {
  sharedSync.status = status;
  if (dom.syncStatus) {
    dom.syncStatus.textContent = detail && status === "error" ? `${SYNC_STATUS_TEXT.error} (${detail})` : SYNC_STATUS_TEXT[status];
    dom.syncStatus.dataset.status = status;
  }
  if (dom.backupsMenuItem) dom.backupsMenuItem.hidden = status !== "connected";
}

/** An untouched example week in a browser that never saved anything. */
function isUntouchedDemo() {
  return persistedRaw === null && state.isDemo;
}

/** Merges a document from the shared file into this tab and keeps the result locally. */
function adoptSharedDoc(doc) {
  const remote = normalizeState(doc);
  if (isUntouchedDemo()) {
    // A new browser: the shared data simply take over, the example week is not merged in.
    applyInPlace(state, { ...remote, activeTimer: null, focusTaskId: null });
  } else {
    stampChanges(state, baseline, Date.now());
    const { state: merged, conflicts } = mergeStates(state, remote, sharedSync.base);
    applyInPlace(state, merged);
    reportMergeConflicts(conflicts);
  }
  settleDeviceFields();
  sharedSync.base = clone(sharedDocument(remote));
  sharedSync.baseRaw = null;
  const holdsMore = sharedFingerprint(state) !== sharedFingerprint(remote);
  saveState({ push: false });
  renderAll();
  refreshOpenTaskDialog();
  return holdsMore;
}

async function pullShared() {
  if (!sharedSyncPossible() || sharedSync.status === "local") return;
  const result = await sharedSync.store.pull();
  if (result.status === "unavailable") {
    setSyncStatus(sharedSync.status === "pending" ? "local" : "offline");
    return;
  }
  if (result.status === "offline") {
    setSyncStatus("offline");
    return;
  }
  if (result.status === "error") {
    setSyncStatus("error", result.message);
    return;
  }
  const wasOffline = sharedSync.status === "offline";
  setSyncStatus("connected");
  if (result.status === "corrupt") {
    sharedSync.base = null;
    sharedSync.baseRaw = null;
    showToast("Die gemeinsame Datei war beschädigt. Der Server hat sie gesichert; sie wird durch die Daten dieses Browsers ersetzt.");
    scheduleSharedPush(0);
  } else if (result.status === "empty") {
    sharedSync.base = null;
    // The first browser fills the file, unless it only shows the untouched example week.
    if (!isUntouchedDemo()) scheduleSharedPush(0);
  } else if (result.status === "changed") {
    if (adoptSharedDoc(result.doc)) scheduleSharedPush(0);
  } else if (wasOffline || holdsUnsentChanges()) {
    // Unchanged on the server, but this tab holds something it never sent (offline, closed early).
    scheduleSharedPush(0);
  }
}

/**
 * Whether this tab holds data the shared file lacks. The canonical comparison
 * (sorted keys) costs two serialisations of the whole state, so the plain
 * text of the last synchronised document is compared first: equal text proves
 * equal data. Only when the text differs (a change, or merely another key
 * order) is the canonical check run, and its verdict "equal" is remembered.
 */
function holdsUnsentChanges() {
  if (!sharedSync.base) return true;
  const raw = JSON.stringify(sharedDocument(state));
  if (raw === sharedSync.baseRaw) return false;
  const differs = sharedFingerprint(state) !== sharedFingerprint(sharedSync.base);
  if (!differs) sharedSync.baseRaw = raw;
  return differs;
}

function scheduleSharedPush(delay = 400) {
  if (sharedSync.status !== "connected" && sharedSync.status !== "offline") return;
  if (isUntouchedDemo()) return;
  window.clearTimeout(sharedSync.pushTimer);
  sharedSync.pushTimer = window.setTimeout(() => {
    sharedSync.pushTimer = null;
    pushShared();
  }, delay);
}

async function pushShared() {
  if (sharedSync.pushing) {
    sharedSync.again = true;
    return sharedSync.pushing;
  }
  sharedSync.pushing = (async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const doc = sharedDocument(state);
      const raw = JSON.stringify(doc);
      const result = await sharedSync.store.push(raw);
      if (result.status === "ok") {
        sharedSync.base = JSON.parse(raw);
        sharedSync.baseRaw = raw;
        setSyncStatus("connected");
        return;
      }
      if (result.status === "conflict") {
        // Someone else wrote first: take their version in, then write the merge.
        if (result.doc) adoptSharedDoc(result.doc);
        continue;
      }
      if (result.status === "offline") {
        setSyncStatus("offline");
        return;
      }
      setSyncStatus(result.status === "unavailable" ? "local" : "error", result.message);
      if (result.status === "error") showToast(`Gemeinsamer Speicher: ${result.message}`);
      return;
    }
  })();
  try {
    await sharedSync.pushing;
  } finally {
    sharedSync.pushing = null;
    if (sharedSync.again) {
      sharedSync.again = false;
      scheduleSharedPush(0);
    }
  }
  return undefined;
}

/** Pull, then push whatever is pending: used on focus and by the tests. */
async function syncSharedNow() {
  if (sharedSync.pushTimer) {
    window.clearTimeout(sharedSync.pushTimer);
    sharedSync.pushTimer = null;
    await pushShared();
  }
  await pullShared();
  if (sharedSync.pushTimer) {
    window.clearTimeout(sharedSync.pushTimer);
    sharedSync.pushTimer = null;
    await pushShared();
  }
  if (sharedSync.pushing) await sharedSync.pushing;
}

function startSharedSync() {
  if (!sharedSyncPossible()) {
    setSyncStatus("local");
    return;
  }
  setSyncStatus("pending");
  pullShared().then(() => {
    if (sharedSync.status === "local") return;
    sharedSync.pollTimer = window.setInterval(() => {
      if (!document.hidden && !sharedSync.pushing) pullShared();
    }, SHARED_POLL_MS);
    const pullWhenVisible = () => {
      if (!document.hidden && sharedSync.status !== "local") pullShared();
    };
    window.addEventListener("focus", pullWhenVisible);
    document.addEventListener("visibilitychange", pullWhenVisible);
  });
}

async function openBackupDialog() {
  const listing = await sharedSync.store.listBackups();
  if (!listing) {
    showToast("Die Sicherungen sind gerade nicht erreichbar.");
    return;
  }
  dom.backupFile.textContent = listing.file || "";
  const backups = Array.isArray(listing.backups) ? listing.backups : [];
  dom.backupEmpty.hidden = backups.length > 0;
  dom.backupList.innerHTML = backups.map((backup) => {
    const saved = new Date(backup.savedAt);
    const when = Number.isNaN(saved.getTime()) ? backup.name
      : `${formatDayLong(saved)}, ${saved.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr`;
    const corrupt = String(backup.name).startsWith("corrupt-") ? " · beschädigte Datei" : "";
    return `<li class="backup-row">
      <span class="backup-when">${escapeHtml(when)}<small>${escapeHtml(`${Math.max(1, Math.round(Number(backup.size) / 1024))} KB${corrupt}`)}</small></span>
      <button type="button" class="btn btn-secondary" data-backup="${escapeHtml(backup.name)}">Prüfen und wiederherstellen</button>
    </li>`;
  }).join("");
  dom.backupDialog.showModal();
  document.body.classList.add("modal-open");
}

async function restoreBackup(name) {
  const payload = await sharedSync.store.readBackup(name);
  if (!payload) {
    showToast("Diese Sicherung ließ sich nicht lesen.");
    return;
  }
  try {
    const imported = prepareImport(payload);
    dom.backupDialog.close();
    // Same preview as a file import: merge it in or replace everything.
    openImportPreview(imported);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Diese Sicherung ließ sich nicht lesen.");
  }
}

