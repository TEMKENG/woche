import { isISODate } from "./date-utils.js";

export const MAX_FOLDED_DAYS = 60;
export const MIN_ESTIMATE_MINUTES = 5;
export const MAX_ESTIMATE_MINUTES = 480;

/**
 * Normalizes a list of folded ISO day keys: keeps valid dates, deduplicates
 * while preserving the most recent entry at the end, and caps at MAX_FOLDED_DAYS.
 */
export function normalizeFoldedDays(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const deduped = [];
  for (let i = raw.length - 1; i >= 0; i -= 1) {
    const value = typeof raw[i] === "string" ? raw[i].trim() : "";
    if (!isISODate(value) || seen.has(value)) continue;
    seen.add(value);
    deduped.push(value);
    if (deduped.length >= MAX_FOLDED_DAYS) break;
  }
  deduped.reverse();
  return deduped;
}

/** Returns all ISO day keys in the given week strictly before todayKey. */
export function pastDaysInWeek(weekDayKeys, todayKey) {
  if (!Array.isArray(weekDayKeys) || !isISODate(todayKey)) return [];
  return weekDayKeys.filter((dayKey) => isISODate(dayKey) && dayKey < todayKey);
}

/**
 * Returns the subset of weekDayKeys that should render folded, ensuring at
 * least one day of the week always remains open.
 */
export function visibleFoldedDays(foldedDays, weekDayKeys) {
  if (!Array.isArray(weekDayKeys) || !weekDayKeys.length) return [];
  const foldedSet = new Set(normalizeFoldedDays(foldedDays));
  const validWeek = weekDayKeys.filter((dayKey) => isISODate(dayKey));
  const matches = validWeek.filter((dayKey) => foldedSet.has(dayKey));
  if (validWeek.length > 0 && matches.length >= validWeek.length) {
    return matches.slice(0, validWeek.length - 1);
  }
  return matches;
}

/** Toggles a single day key in foldedDays while keeping at least one day open. */
export function toggleFoldDay(foldedDays, dayKey, weekDayKeys = []) {
  const current = normalizeFoldedDays(foldedDays);
  if (!isISODate(dayKey)) return current;
  const set = new Set(current);
  if (set.has(dayKey)) {
    return current.filter((key) => key !== dayKey);
  }
  const validWeek = Array.isArray(weekDayKeys) ? weekDayKeys.filter((key) => isISODate(key)) : [];
  if (validWeek.length > 0 && validWeek.includes(dayKey)) {
    const openCount = validWeek.filter((key) => !set.has(key)).length;
    if (openCount <= 1) return current;
  }
  return normalizeFoldedDays([...current, dayKey]);
}

/**
 * Folds all past days in the visible week if any foldable past day is open,
 * otherwise unfolds all past days of that week. Keeps at least one day open.
 */
export function toggleFoldPast(foldedDays, weekDayKeys, todayKey) {
  const current = normalizeFoldedDays(foldedDays);
  const validWeek = Array.isArray(weekDayKeys) ? weekDayKeys.filter((key) => isISODate(key)) : [];
  const past = pastDaysInWeek(validWeek, todayKey);
  if (!past.length) return current;

  const targetPast = validWeek.length > 0 && past.length >= validWeek.length
    ? past.slice(0, validWeek.length - 1)
    : past;
  if (!targetPast.length) return current;

  const set = new Set(current);
  const hasOpenPast = targetPast.some((key) => !set.has(key));
  if (hasOpenPast) {
    return normalizeFoldedDays([...current, ...targetPast]);
  }
  const pastSet = new Set(past);
  return current.filter((key) => !pastSet.has(key));
}

/** Unfolds every day belonging to the given week. */
export function unfoldWeek(foldedDays, weekDayKeys) {
  const current = normalizeFoldedDays(foldedDays);
  if (!Array.isArray(weekDayKeys) || !weekDayKeys.length) return current;
  const weekSet = new Set(weekDayKeys);
  return current.filter((key) => !weekSet.has(key));
}

/** Builds the CSS grid-template-columns string for the 7-day board. */
export function boardGridTemplate(weekDayKeys, foldedSet, options = {}) {
  const keys = Array.isArray(weekDayKeys) ? weekDayKeys : [];
  const collapsedPx = Number.isFinite(options.collapsedPx) && options.collapsedPx > 0
    ? Math.round(options.collapsedPx)
    : 44;
  const minOpen = options.minOpen ?? "0";
  const folded = foldedSet instanceof Set ? foldedSet : new Set(Array.isArray(foldedSet) ? foldedSet : []);
  let foldedCount = 0;
  const tracks = keys.map((dayKey) => {
    if (folded.has(dayKey)) {
      foldedCount += 1;
      return `${collapsedPx}px`;
    }
    return `minmax(${minOpen}, 1fr)`;
  });
  return {
    template: tracks.join(" "),
    foldedCount,
  };
}

/** Steps a task estimate in minutes and clamps it to valid bounds. */
export function clampEstimateStep(currentMinutes, deltaMinutes) {
  const parsed = Number(currentMinutes);
  const base = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 30;
  const delta = Number.isFinite(Number(deltaMinutes)) ? Math.round(Number(deltaMinutes)) : 0;
  return Math.min(MAX_ESTIMATE_MINUTES, Math.max(MIN_ESTIMATE_MINUTES, base + delta));
}
