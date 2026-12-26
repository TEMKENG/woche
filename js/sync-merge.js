import { syncTrackedTime } from "./time-entries.js";

/* ==========================================================================
   Revisions and merge (Stufe 1 of docs/synchronization-analysis.md).

   Every task, session and idea carries a small `meta` record:
     { rev, updatedAt, fields: { <field>: <ms> }, occ: { <day>: <ms> }, restoredAt }
   `fields` holds when each field last changed, `occ` the same for the
   occurrences of a series. Deletions leave a tombstone
   (state.tombstones[collection][id] = deletedAt).

   Nobody has to stamp by hand: stampChanges() compares the state with the
   last synchronised snapshot (the baseline) and stamps what differs.
   mergeStates() then joins two states field by field: the newer stamp wins,
   both sides keep what only they changed, and a tombstone always beats a
   record unless that record was explicitly restored after the deletion.

   Pure module: no DOM, no storage, no clock except the `now` passed in.
   ========================================================================== */

export const COLLECTIONS = ["tasks", "sessions", "ideas", "categoryDefinitions"];
export const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;

// Never merged per field: identity, bookkeeping and derived values.
const SKIPPED_FIELDS = {
  tasks: new Set(["id", "meta", "spent"]),
  sessions: new Set(["id", "meta"]),
  ideas: new Set(["id", "meta"]),
  categoryDefinitions: new Set(["id", "meta"]),
};

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** JSON with sorted keys, so equal data always gives the same text. */
export function stableStringify(value) {
  if (value === undefined) return "undefined";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  return `{${Object.keys(value).sort()
    .filter((key) => value[key] !== undefined)
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(",")}}`;
}

function same(a, b) {
  // Identical references and equal primitives are equal without serialising.
  if (a === b) return true;
  return stableStringify(a) === stableStringify(b);
}

export function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function stamp(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function stampMap(raw) {
  const result = {};
  if (!raw || typeof raw !== "object") return result;
  Object.keys(raw).forEach((key) => {
    if (FORBIDDEN_KEYS.has(key) || key.length > 80) return;
    const value = stamp(raw[key]);
    if (value) result[key] = value;
  });
  return result;
}

/** Validates a stored meta record. Missing stamps are 0 ("older than any real change"). */
export function normalizeMeta(raw) {
  const meta = {
    rev: Math.max(0, Math.round(Number(raw && raw.rev) || 0)),
    updatedAt: stamp(raw && raw.updatedAt),
    fields: stampMap(raw && raw.fields),
  };
  const occ = stampMap(raw && raw.occ);
  if (Object.keys(occ).length) meta.occ = occ;
  const restoredAt = stamp(raw && raw.restoredAt);
  if (restoredAt) meta.restoredAt = restoredAt;
  return meta;
}

/** Validates stored tombstones; unknown collections and bad entries are dropped. */
export function normalizeTombstones(raw) {
  const result = {};
  COLLECTIONS.forEach((collection) => {
    result[collection] = stampMap(raw && raw[collection]);
  });
  return result;
}

/** Copies fields a newer version of the app may have added, so an older tab does not erase them. */
export function passThrough(target, source, known) {
  if (!source || typeof source !== "object") return target;
  Object.keys(source).forEach((key) => {
    if (known.has(key) || FORBIDDEN_KEYS.has(key) || Object.prototype.hasOwnProperty.call(target, key)) return;
    const value = source[key];
    if (value === undefined || typeof value === "function") return;
    try {
      target[key] = clone(value);
    } catch (error) {
      // Not JSON-safe: not ours to keep.
    }
  });
  return target;
}

/* --------------------------------------------------------------------------
   Field access
   -------------------------------------------------------------------------- */

function ruleOf(repeat) {
  if (!repeat || typeof repeat !== "object") return null;
  const rule = { ...repeat };
  delete rule.occurrences;
  return rule;
}

function occurrenceValue(occurrence) {
  if (!occurrence) return null;
  const rest = { ...occurrence };
  delete rest.spent;
  return rest;
}

/** The comparable value of a field; a series compares its rule here and its occurrences separately. */
function fieldValue(collection, record, field) {
  if (!record) return undefined;
  if (collection === "tasks" && field === "repeat") return ruleOf(record.repeat);
  return record[field];
}

function fieldNames(collection, ...records) {
  const names = new Set();
  records.forEach((record) => {
    if (!record) return;
    Object.keys(record).forEach((key) => {
      if (!SKIPPED_FIELDS[collection].has(key) && !FORBIDDEN_KEYS.has(key)) names.add(key);
    });
  });
  return [...names].sort();
}

function occurrenceKeys(...records) {
  const keys = new Set();
  records.forEach((record) => {
    if (record && record.repeat && record.repeat.occurrences) {
      Object.keys(record.repeat.occurrences).forEach((key) => keys.add(key));
    }
    if (record && record.meta && record.meta.occ) Object.keys(record.meta.occ).forEach((key) => keys.add(key));
  });
  return [...keys].sort();
}

function occurrenceOf(record, key) {
  return record && record.repeat && record.repeat.occurrences ? record.repeat.occurrences[key] : undefined;
}

/* --------------------------------------------------------------------------
   Stamping
   -------------------------------------------------------------------------- */

function stampAll(collection, record, now) {
  const meta = { rev: 1, updatedAt: now, fields: {} };
  fieldNames(collection, record).forEach((field) => { meta.fields[field] = now; });
  if (collection === "tasks" && record.repeat && record.repeat.occurrences) {
    const keys = Object.keys(record.repeat.occurrences);
    if (keys.length) meta.occ = Object.fromEntries(keys.map((key) => [key, now]));
  }
  record.meta = meta;
}

/** Re-stamps a record as "just written", e.g. for an import that replaces everything. */
export function restampRecord(collection, record, now) {
  stampAll(collection, record, now);
  record.meta.restoredAt = now;
  return record;
}

/** Marks a deliberate restore (undo of a deletion, "Wiederherstellen"): it beats older tombstones. */
export function markRestored(record, now) {
  record.meta = normalizeMeta(record.meta);
  record.meta.restoredAt = now;
  record.meta.updatedAt = Math.max(record.meta.updatedAt, now);
  return record;
}

/**
 * Stamps everything that differs from the baseline (the last synchronised
 * snapshot): changed fields and occurrences get `now`, new records are
 * stamped completely, vanished records leave a tombstone. Mutates `state`.
 * Returns true when anything changed.
 */
export function stampChanges(state, baseline, now) {
  if (!state.tombstones) state.tombstones = normalizeTombstones(null);
  let changed = false;
  COLLECTIONS.forEach((collection) => {
    const list = Array.isArray(state[collection]) ? state[collection] : [];
    const previous = new Map((baseline && Array.isArray(baseline[collection]) ? baseline[collection] : [])
      .map((record) => [record.id, record]));
    const tombstones = state.tombstones[collection] || (state.tombstones[collection] = {});

    list.forEach((record) => {
      const base = previous.get(record.id);
      previous.delete(record.id);
      if (!base) {
        // New here. A record that already carries stamps was created elsewhere
        // (merge, import, undo) and keeps them; a fresh one gets stamped now.
        if (!record.meta) {
          stampAll(collection, record, now);
          changed = true;
        } else {
          record.meta = normalizeMeta(record.meta);
        }
        return;
      }
      // Fast path: the baseline is a JSON copy with the same key order, so an
      // equal serialisation proves that no field and no occurrence changed.
      // Any difference (even key order) takes the field-by-field path below.
      if (JSON.stringify(record) === JSON.stringify(base)) {
        record.meta = normalizeMeta(record.meta || base.meta);
        return;
      }
      record.meta = normalizeMeta(record.meta || base.meta);
      let recordChanged = false;
      fieldNames(collection, record, base).forEach((field) => {
        if (!same(fieldValue(collection, record, field), fieldValue(collection, base, field))) {
          record.meta.fields[field] = now;
          recordChanged = true;
        }
      });
      if (collection === "tasks") {
        occurrenceKeys(record, base).forEach((key) => {
          if (!same(occurrenceValue(occurrenceOf(record, key)), occurrenceValue(occurrenceOf(base, key)))) {
            record.meta.occ = record.meta.occ || {};
            record.meta.occ[key] = now;
            recordChanged = true;
          }
        });
      }
      if (recordChanged) {
        record.meta.rev = Math.max(record.meta.rev, normalizeMeta(base.meta).rev) + 1;
        record.meta.updatedAt = now;
        changed = true;
      }
    });

    previous.forEach((_record, id) => {
      if (!tombstones[id]) {
        tombstones[id] = now;
        changed = true;
      }
    });
  });
  return changed;
}

/* --------------------------------------------------------------------------
   Merge
   -------------------------------------------------------------------------- */

function newerSide(localStamp, remoteStamp, localValue, remoteValue) {
  if (localStamp !== remoteStamp) return localStamp > remoteStamp ? "local" : "remote";
  // Same millisecond: any fixed rule works, as long as every tab picks the same.
  return stableStringify(localValue) >= stableStringify(remoteValue) ? "local" : "remote";
}

/**
 * Joins two versions of one record. `base` (optional) is the common ancestor;
 * with it, a field changed on both sides to different values is reported.
 */
export function mergeRecord(collection, local, remote, base = null) {
  const localMeta = normalizeMeta(local.meta);
  const remoteMeta = normalizeMeta(remote.meta);
  const merged = { id: local.id };
  const meta = {
    rev: Math.max(localMeta.rev, remoteMeta.rev),
    updatedAt: Math.max(localMeta.updatedAt, remoteMeta.updatedAt),
    fields: {},
  };
  const conflicts = [];

  fieldNames(collection, local, remote).forEach((field) => {
    const localValue = fieldValue(collection, local, field);
    const remoteValue = fieldValue(collection, remote, field);
    const localStamp = localMeta.fields[field] || 0;
    const remoteStamp = remoteMeta.fields[field] || 0;
    let winner = "local";
    if (!same(localValue, remoteValue)) {
      winner = newerSide(localStamp, remoteStamp, localValue, remoteValue);
      if (base) {
        const baseValue = fieldValue(collection, base, field);
        if (!same(localValue, baseValue) && !same(remoteValue, baseValue)) {
          conflicts.push({
            collection,
            id: local.id,
            field,
            kept: clone(winner === "local" ? localValue : remoteValue),
            discarded: clone(winner === "local" ? remoteValue : localValue),
            keptSide: winner,
          });
        }
      }
    }
    const source = winner === "local" ? local : remote;
    const value = source[field];
    // Explicit null is a revision too (e.g. reactivating a cancelled task).
    if (value !== undefined) merged[field] = clone(value);
    const fieldStamp = Math.max(localStamp, remoteStamp);
    if (fieldStamp) meta.fields[field] = fieldStamp;
  });

  if (collection === "tasks") {
    const rule = ruleOf(merged.repeat);
    if (rule) {
      const occurrences = {};
      const occ = {};
      occurrenceKeys(local, remote).forEach((key) => {
        const localOccurrence = occurrenceOf(local, key);
        const remoteOccurrence = occurrenceOf(remote, key);
        const localStamp = (localMeta.occ && localMeta.occ[key]) || 0;
        const remoteStamp = (remoteMeta.occ && remoteMeta.occ[key]) || 0;
        const winner = same(occurrenceValue(localOccurrence), occurrenceValue(remoteOccurrence))
          ? (localOccurrence ? "local" : "remote")
          : newerSide(localStamp, remoteStamp, occurrenceValue(localOccurrence), occurrenceValue(remoteOccurrence));
        const chosen = winner === "local" ? localOccurrence : remoteOccurrence;
        if (chosen) occurrences[key] = clone(chosen);
        const occurrenceStamp = Math.max(localStamp, remoteStamp);
        if (occurrenceStamp) occ[key] = occurrenceStamp;
      });
      merged.repeat = { ...clone(rule), occurrences };
      if (Object.keys(occ).length) meta.occ = occ;
    } else if (Object.prototype.hasOwnProperty.call(merged, "repeat")) {
      merged.repeat = null;
    }
    // Derived from the bookings; recomputed after the merge.
    merged.spent = 0;
  }

  const restoredAt = Math.max(localMeta.restoredAt || 0, remoteMeta.restoredAt || 0);
  if (restoredAt) meta.restoredAt = restoredAt;
  merged.meta = meta;
  return { record: merged, conflicts };
}

function isAlive(record, deletedAt) {
  if (!deletedAt) return true;
  const meta = normalizeMeta(record.meta);
  return (meta.restoredAt || 0) > deletedAt;
}

/**
 * Merges two whole states. `base` is the last common snapshot (or null, e.g.
 * for an import). Returns { state, conflicts }:
 *  - conflict {field, kept, discarded}: both sides changed the same field;
 *  - conflict {deleted: true, record}: one side deleted, the other had
 *    changed the record afterwards. The deletion wins; the changed record is
 *    returned so the user can restore it deliberately.
 * The result contains fresh objects only; device-local fields
 * (activeTimer, focusTaskId) are taken from `local`.
 */
export function mergeStates(local, remote, base = null, options = {}) {
  const now = options.now || Date.now();
  const localTombstones = normalizeTombstones(local.tombstones);
  const remoteTombstones = normalizeTombstones(remote.tombstones);
  const result = { ...clone(remote), ...clone(local) };
  const conflicts = [];
  result.tombstones = {};

  COLLECTIONS.forEach((collection) => {
    const localList = Array.isArray(local[collection]) ? local[collection] : [];
    const remoteList = Array.isArray(remote[collection]) ? remote[collection] : [];
    const baseMap = new Map((base && Array.isArray(base[collection]) ? base[collection] : [])
      .map((record) => [record.id, record]));
    const remoteMap = new Map(remoteList.map((record) => [record.id, record]));
    const localIds = new Set(localList.map((record) => record.id));
    const tombstones = {};
    Object.entries(localTombstones[collection]).forEach(([id, at]) => { tombstones[id] = at; });
    Object.entries(remoteTombstones[collection]).forEach(([id, at]) => {
      tombstones[id] = Math.max(tombstones[id] || 0, at);
    });

    const merged = [];
    const visit = (record) => {
      const remoteRecord = remoteMap.get(record.id);
      const localRecord = localIds.has(record.id) ? record : null;
      let next;
      if (localRecord && remoteRecord) {
        const outcome = mergeRecord(collection, localRecord, remoteRecord, baseMap.get(record.id) || null);
        next = outcome.record;
        conflicts.push(...outcome.conflicts);
      } else {
        next = clone(record);
        if (collection === "tasks") next.spent = 0;
      }
      const deletedAt = tombstones[record.id];
      if (isAlive(next, deletedAt)) {
        if (deletedAt) delete tombstones[record.id];
        merged.push(next);
        return;
      }
      // Deleted on one side. If the other side changed it after the deletion,
      // say so instead of silently resurrecting or silently dropping it.
      const changedAfter = [localRecord, remoteRecord].find((candidate) => candidate
        && normalizeMeta(candidate.meta).updatedAt > deletedAt);
      if (changedAfter) {
        conflicts.push({ collection, id: record.id, deleted: true, record: clone(changedAfter), deletedAt });
      }
    };
    localList.forEach(visit);
    remoteList.forEach((record) => {
      if (!localIds.has(record.id)) visit(record);
    });

    Object.keys(tombstones).forEach((id) => {
      if (now - tombstones[id] > TOMBSTONE_TTL_MS) delete tombstones[id];
    });
    result[collection] = merged;
    result.tombstones[collection] = tombstones;
  });

  // Bookings of a deleted task go with it.
  const taskIds = new Set(result.tasks.map((task) => task.id));
  result.sessions = result.sessions.filter((session) => {
    const separator = String(session.taskId).lastIndexOf("~");
    const owner = taskIds.has(session.taskId) ? session.taskId : (separator > 0 ? session.taskId.slice(0, separator) : null);
    return owner && taskIds.has(owner);
  });

  // Deleting a goal never deletes its tasks; clear orphaned goalId references cleanly.
  const goalMap = new Map(result.ideas.filter((item) => item && item.kind === "goal").map((item) => [item.id, item]));
  const goalIds = new Set(goalMap.keys());
  result.tasks.forEach((task) => {
    if (task.goalId && !goalIds.has(task.goalId)) {
      task.goalId = null;
    }
  });
  // Clear orphaned parentGoalId references and break concurrent-move cycles deterministically.
  goalMap.forEach((goal) => {
    if (goal.parentGoalId && (!goalIds.has(goal.parentGoalId) || goal.parentGoalId === goal.id)) {
      goal.parentGoalId = null;
    }
  });
  goalMap.forEach((goal) => {
    let cur = goal;
    const path = [];
    const seen = new Map();
    while (cur && cur.parentGoalId) {
      if (seen.has(cur.id)) {
        const cycle = path.slice(seen.get(cur.id));
        const victim = cycle.reduce((oldest, candidate) => {
          const oldestStamp = (oldest.meta && oldest.meta.fields && oldest.meta.fields.parentGoalId) || 0;
          const candStamp = (candidate.meta && candidate.meta.fields && candidate.meta.fields.parentGoalId) || 0;
          if (candStamp !== oldestStamp) return candStamp < oldestStamp ? candidate : oldest;
          return candidate.id > oldest.id ? candidate : oldest;
        });
        victim.parentGoalId = null;
        break;
      }
      seen.set(cur.id, path.length);
      path.push(cur);
      cur = goalMap.get(cur.parentGoalId);
    }
  });

  result.version = 1;
  result.isDemo = Boolean(local.isDemo) && Boolean(remote.isDemo);
  result.activeTimer = local.activeTimer || null;
  result.focusTaskId = local.focusTaskId || null;
  syncTrackedTime(result);
  return { state: result, conflicts };
}

/**
 * Applies the tombstone rule inside one state: a record that is back after
 * its deletion stays only if it was explicitly restored; otherwise it goes
 * again (a stale copy must never resurrect it). Returns the dropped records
 * that had changes after the deletion, as "deleted" conflicts.
 */
export function settleTombstones(state) {
  const conflicts = [];
  if (!state.tombstones) return conflicts;
  COLLECTIONS.forEach((collection) => {
    const tombstones = state.tombstones[collection];
    if (!tombstones || !Array.isArray(state[collection])) return;
    state[collection] = state[collection].filter((record) => {
      const deletedAt = tombstones[record.id];
      if (!deletedAt) return true;
      if (isAlive(record, deletedAt)) {
        delete tombstones[record.id];
        return true;
      }
      if (normalizeMeta(record.meta).updatedAt > deletedAt) {
        conflicts.push({ collection, id: record.id, deleted: true, record: clone(record), deletedAt });
      }
      return false;
    });
  });
  return conflicts;
}

/** Drops tombstones older than the TTL; the record is long gone everywhere that synced since. */
export function pruneTombstones(state, now) {
  const tombstones = normalizeTombstones(state.tombstones);
  COLLECTIONS.forEach((collection) => {
    Object.keys(tombstones[collection]).forEach((id) => {
      if (now - tombstones[collection][id] > TOMBSTONE_TTL_MS) delete tombstones[collection][id];
    });
  });
  state.tombstones = tombstones;
  return state;
}

/* --------------------------------------------------------------------------
   Shared document vs. device-local state
   -------------------------------------------------------------------------- */

export const DEVICE_FIELDS = ["activeTimer", "focusTaskId"];

/** What is shared between tabs, browsers and the local file: everything except device-local fields. */
export function sharedDocument(state) {
  const doc = {};
  Object.keys(state).forEach((key) => {
    if (!DEVICE_FIELDS.includes(key)) doc[key] = state[key];
  });
  return doc;
}

/** Canonical text of the shared part, to tell whether two states hold the same data. */
export function sharedFingerprint(state) {
  return stableStringify(sharedDocument(state));
}

/**
 * Replaces the content of `target` with `source` while keeping the object
 * identity of every record that still exists, so references held elsewhere
 * (open dialogs, undo closures) keep pointing at live data.
 */
export function applyInPlace(target, source) {
  COLLECTIONS.forEach((collection) => {
    const existing = new Map((Array.isArray(target[collection]) ? target[collection] : [])
      .map((record) => [record.id, record]));
    target[collection] = (source[collection] || []).map((record) => {
      const live = existing.get(record.id);
      if (!live || live === record) return record;
      Object.keys(live).forEach((key) => { delete live[key]; });
      Object.assign(live, record);
      return live;
    });
  });
  Object.keys(target).forEach((key) => {
    if (!COLLECTIONS.includes(key) && !Object.prototype.hasOwnProperty.call(source, key)) delete target[key];
  });
  Object.keys(source).forEach((key) => {
    if (!COLLECTIONS.includes(key)) target[key] = source[key];
  });
  return target;
}

/** The rule of a series without its occurrences (what the dialog edits as "Wiederholung"). */
export function repeatRule(repeat) {
  return ruleOf(repeat);
}
