/* ==========================================================================
   focus-resonance.js — Chronotype / Energy & Focus Resonance analyzer
   Pure deterministic module without DOM access, storage, or external deps.

   Learns from past tracked sessions when each task category tends to run
   with the best focus and efficiency. Only windows with at least
   MIN_RESONANCE_SAMPLES sessions qualify. It only informs suggestions;
   it never modifies tasks, schedules, or schema.
   ========================================================================== */

export const MIN_RESONANCE_SAMPLES = 3;

export const RESONANCE_WINDOWS = [
  { id: "morning", label: "Morgens", start: 360, end: 660 },
  { id: "midday", label: "Mittags", start: 660, end: 900 },
  { id: "afternoon", label: "Nachmittags", start: 900, end: 1140 },
  { id: "evening", label: "Abends", start: 1140, end: 1380 },
];

const MIN_EFFICIENCY = 0.5;
const MAX_EFFICIENCY = 1.5;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function windowForMinutes(minutes) {
  if (!Number.isFinite(minutes)) return null;
  return RESONANCE_WINDOWS.find((win) => minutes >= win.start && minutes < win.end) || null;
}

function parseEndedAt(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function emptyWindowBuckets() {
  const buckets = {};
  RESONANCE_WINDOWS.forEach((win) => {
    buckets[win.id] = { count: 0, totalSeconds: 0, efficiencySum: 0 };
  });
  return buckets;
}

function finalizeWindowBuckets(buckets) {
  const windows = {};
  RESONANCE_WINDOWS.forEach((win) => {
    const bucket = buckets[win.id];
    const efficiency = bucket.count > 0 ? round2(bucket.efficiencySum / bucket.count) : 0;
    const score = bucket.count > 0 ? round2(efficiency * Math.log2(bucket.count + 1)) : 0;
    windows[win.id] = {
      count: bucket.count,
      totalSeconds: bucket.totalSeconds,
      efficiency,
      score,
    };
  });
  return windows;
}

function pickBestWindow(windows) {
  let best = null;
  RESONANCE_WINDOWS.forEach((win) => {
    const entry = windows[win.id];
    if (!entry || entry.count < MIN_RESONANCE_SAMPLES) return;
    if (
      !best
      || entry.score > best.score
      || (entry.score === best.score && entry.count > best.count)
    ) {
      best = {
        windowId: win.id,
        windowLabel: win.label,
        count: entry.count,
        score: entry.score,
      };
    }
  });
  return best;
}

function sessionEfficiency(task, seconds) {
  const estimateMinutes = Number(task && task.estimate);
  if (!Number.isFinite(estimateMinutes) || estimateMinutes <= 0) return 1;
  const estimateSeconds = estimateMinutes * 60;
  return clamp(estimateSeconds / seconds, MIN_EFFICIENCY, MAX_EFFICIENCY);
}

/**
 * Computes per-category and overall focus resonance windows from tracked sessions.
 * Returns { ready, byCategory, overallBestWindowId }.
 */
export function computeFocusResonance(tasks = [], sessions = []) {
  const taskById = new Map();
  (Array.isArray(tasks) ? tasks : []).forEach((task) => {
    if (task && typeof task.id === "string") taskById.set(task.id, task);
  });

  const categoryBuckets = new Map();
  const overallBuckets = emptyWindowBuckets();

  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!session || typeof session.taskId !== "string") return;
    const seconds = Number(session.seconds);
    if (!Number.isFinite(seconds) || seconds <= 0) return;

    const ended = parseEndedAt(session.endedAt);
    if (!ended) return;

    const task = taskById.get(session.taskId);
    if (!task) return;

    const localMinutes = ended.getHours() * 60 + ended.getMinutes();
    const win = windowForMinutes(localMinutes);
    if (!win) return;

    const category = typeof task.category === "string" && task.category.trim()
      ? task.category
      : "sonstiges";

    if (!categoryBuckets.has(category)) categoryBuckets.set(category, emptyWindowBuckets());
    const efficiency = sessionEfficiency(task, seconds);

    const catBucket = categoryBuckets.get(category)[win.id];
    catBucket.count += 1;
    catBucket.totalSeconds += seconds;
    catBucket.efficiencySum += efficiency;

    const allBucket = overallBuckets[win.id];
    allBucket.count += 1;
    allBucket.totalSeconds += seconds;
    allBucket.efficiencySum += efficiency;
  });

  const byCategory = {};
  let hasQualifyingCategory = false;

  categoryBuckets.forEach((buckets, category) => {
    const windows = finalizeWindowBuckets(buckets);
    const best = pickBestWindow(windows);
    if (best) hasQualifyingCategory = true;
    byCategory[category] = {
      bestWindowId: best ? best.windowId : null,
      bestWindowLabel: best ? best.windowLabel : "",
      count: best ? best.count : 0,
      score: best ? best.score : 0,
      windows,
    };
  });

  const overallWindows = finalizeWindowBuckets(overallBuckets);
  const overallBest = pickBestWindow(overallWindows);
  const overallBestWindowId = overallBest ? overallBest.windowId : null;

  return {
    ready: hasQualifyingCategory || overallBestWindowId !== null,
    byCategory,
    overallBestWindowId,
  };
}

function overallScoreForWindow(resonance, windowId) {
  let count = 0;
  let weightedEfficiency = 0;
  const byCategory = resonance && resonance.byCategory ? resonance.byCategory : {};
  Object.keys(byCategory).forEach((cat) => {
    const win = byCategory[cat] && byCategory[cat].windows ? byCategory[cat].windows[windowId] : null;
    if (!win || win.count <= 0) return;
    count += win.count;
    weightedEfficiency += win.efficiency * win.count;
  });
  if (count <= 0) return 0;
  return round2((weightedEfficiency / count) * Math.log2(count + 1));
}

function slotForGap(gap) {
  if (!gap || typeof gap !== "object") return null;
  const start = Number(gap.start);
  const end = Number(gap.end);
  const fromStart = windowForMinutes(start);
  if (fromStart) return fromStart;
  if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
    return windowForMinutes((start + end) / 2);
  }
  return null;
}

/**
 * Checks whether a free gap overlaps a strong focus resonance window for a task.
 * Returns { strong, windowId, windowLabel, score, reason }.
 */
export function resonanceForGap(gap, task, resonance) {
  const slot = slotForGap(gap);
  if (!slot || !resonance || !resonance.ready) {
    return {
      strong: false,
      windowId: slot ? slot.id : null,
      windowLabel: slot ? slot.label : "",
      score: 0,
      reason: "",
    };
  }

  const category = task && typeof task.category === "string" && task.category.trim()
    ? task.category
    : "sonstiges";
  const catEntry = resonance.byCategory ? resonance.byCategory[category] : null;
  const hasCategoryBest = Boolean(catEntry && catEntry.bestWindowId);

  if (hasCategoryBest) {
    if (catEntry.bestWindowId === slot.id) {
      return {
        strong: true,
        windowId: slot.id,
        windowLabel: slot.label,
        score: catEntry.score,
        reason: `Starkes Fokusfenster (${slot.label})`,
      };
    }
    return {
      strong: false,
      windowId: slot.id,
      windowLabel: slot.label,
      score: 0,
      reason: "",
    };
  }

  if (resonance.overallBestWindowId === slot.id) {
    return {
      strong: true,
      windowId: slot.id,
      windowLabel: slot.label,
      score: overallScoreForWindow(resonance, slot.id),
      reason: `Starkes Fokusfenster (${slot.label})`,
    };
  }

  return {
    strong: false,
    windowId: slot.id,
    windowLabel: slot.label,
    score: 0,
    reason: "",
  };
}
