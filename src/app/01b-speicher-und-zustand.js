let persistedRaw = null;
let persistedDeviceRaw = null;
let state = loadState();
let baseline = clone(state);

// Shared local file (Stufe 2). Declared up here: saveState may run during start-up.
const SHARED_POLL_MS = 4000;
const sharedSync = {
  store: createSharedStore(),
  // pending | connected | local (no API) | offline (no answer) | error
  status: "pending",
  // The shared document as last seen on the server: the common ancestor for the merge.
  base: null,
  // Plain JSON text of `base` (or of an equal state), for the cheap unchanged check.
  baseRaw: null,
  pushTimer: null,
  pushing: null,
  again: false,
  pollTimer: null,
};
let tasksByDate = new Map();
let categoryIndex = new Map();
let quickCategoryIndex = null;
let tasksByWeek = [];

const TASK_PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function weekDays(anchor = ui.anchor) {
  return getWeekDays(anchor);
}

function isCurrentWeek(anchor = ui.anchor) {
  return isCurrentWeekDate(anchor);
}

function weekRelation(anchor = ui.anchor) {
  return getWeekRelation(anchor);
}

function readDeviceState() {
  try {
    const raw = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    persistedDeviceRaw = raw;
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (error) {
    return null;
  }
}

function loadState() {
  let raw;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return createSeedState();
  }

  if (!raw) {
    freshlySeeded = true;
    return createSeedState();
  }

  try {
    const parsed = JSON.parse(raw);
    const device = readDeviceState();
    // This version never writes timer and focus into the shared document. If
    // they are there, an older version wrote it last: then they win and move
    // to the device key on the next save.
    const legacy = parsed && typeof parsed === "object"
      && (Object.prototype.hasOwnProperty.call(parsed, "activeTimer") || Object.prototype.hasOwnProperty.call(parsed, "focusTaskId"));
    if (device && !legacy && parsed && typeof parsed === "object") {
      parsed.activeTimer = device.activeTimer || null;
      parsed.focusTaskId = device.focusTaskId || null;
    }
    const loaded = normalizeState(parsed);
    persistedRaw = raw;
    return loaded;
  } catch (error) {
    console.warn("woche: gespeicherte Daten konnten nicht gelesen werden.", error);
    freshlySeeded = true;
    return createSeedState();
  }
}

/** Timer and focus may point at a task another tab deleted; then they are dropped. */
function settleDeviceFields() {
  if (state.activeTimer && !taskById(state.activeTimer.taskId)) state.activeTimer = null;
  if (state.focusTaskId && !taskById(state.focusTaskId)) state.focusTaskId = null;
}

/**
 * Merges a stored shared document (another tab's write) into the live state.
 * Keeps object identities, reports what the user has to know and returns the
 * normalized remote state.
 */
function mergeStoredState(raw) {
  const remote = normalizeState(JSON.parse(raw));
  const { state: merged, conflicts } = mergeStates(state, remote, baseline);
  applyInPlace(state, merged);
  settleDeviceFields();
  reportMergeConflicts(conflicts);
  return remote;
}

function writeDeviceState() {
  const raw = JSON.stringify({ activeTimer: state.activeTimer || null, focusTaskId: state.focusTaskId || null });
  if (raw === persistedDeviceRaw) return;
  window.localStorage.setItem(DEVICE_STORAGE_KEY, raw);
  persistedDeviceRaw = raw;
}

/**
 * Persists the state: stamp what changed since the last sync point, merge in
 * whatever another tab wrote meanwhile (re-read before write), then write the
 * shared document and the device-local part separately.
 */
function saveState(options = {}) {
  try {
    const now = Date.now();
    stampChanges(state, baseline, now);
    reportMergeConflicts(settleTombstones(state));
    pruneTombstones(state, now);
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && stored !== persistedRaw) {
      try {
        mergeStoredState(stored);
      } catch (error) {
        console.warn("woche: gespeicherter Stand konnte nicht zusammengeführt werden.", error);
      }
    }
    const raw = JSON.stringify(sharedDocument(state));
    window.localStorage.setItem(STORAGE_KEY, raw);
    persistedRaw = raw;
    // The baseline only needs the shared collections; parsing the text just
    // written spares a second serialisation of the whole state.
    baseline = JSON.parse(raw);
    writeDeviceState();
    if (options.push !== false) scheduleSharedPush();
    return true;
  } catch (error) {
    if (!ui.storageWarned) {
      ui.storageWarned = true;
      showToast("Der Browser blockiert lokales Speichern. Deine Änderungen bleiben nur in dieser Sitzung.");
    }
    return false;
  }
}

