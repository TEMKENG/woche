import { addDays, isISODate, isoDate, parseISODate } from "./date-utils.js";
import { isEmptyOccurrence } from "./recurrence.js";

/* ==========================================================================
   time-entries.js — Zeitbuchungen
   The list of time entries (state.sessions) is the single source of truth
   for tracked time. task.spent and occurrence.spent are derived caches that
   are recomputed from it. Entries come from the focus timer ("timer") or are
   booked by hand ("manual"); both are equal citizens in every statistic.
   Pure functions, no DOM access.
   ========================================================================== */

export const ENTRY_SOURCES = ["timer", "manual"];
export const MAX_ENTRY_SECONDS = 24 * 60 * 60;
export const MAX_DAY_SECONDS = 24 * 60 * 60;
export const MAX_NOTE_LENGTH = 200;
export const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

/** Local midnight that starts the day after the given timestamp (DST-safe). */
function nextLocalMidnight(ms) {
  const date = new Date(ms);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, 0).getTime();
}

/**
 * Splits a real-time interval at local midnights, so every part is booked on
 * the calendar day it was actually worked.
 * @returns {Array<{date: string, seconds: number, endedAt: string}>}
 */
export function splitIntervalByDay(startMs, endMs) {
  const parts = [];
  let cursor = Number(startMs);
  const end = Number(endMs);
  if (!Number.isFinite(cursor) || !Number.isFinite(end) || end <= cursor) return parts;
  while (cursor < end) {
    const boundary = Math.min(nextLocalMidnight(cursor), end);
    const seconds = Math.floor(boundary / 1000) - Math.floor(cursor / 1000);
    if (seconds > 0) {
      parts.push({ date: isoDate(new Date(cursor)), seconds, endedAt: new Date(boundary).toISOString() });
    }
    cursor = boundary;
  }
  return parts;
}

export function createTimerEntries({ taskId, startedAt, endedAt, makeId }) {
  return splitIntervalByDay(startedAt, endedAt).map((part) => ({
    id: makeId(),
    taskId,
    date: part.date,
    seconds: part.seconds,
    endedAt: part.endedAt,
    source: "timer",
    note: "",
  }));
}

/**
 * Accepts "45", "45 min", "1:30", "1,5 h", "1h 30m", "90m".
 * @returns {number|null} seconds, or null if the text is not a duration
 */
export function parseDuration(text) {
  const value = String(text ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!value) return null;
  let match = value.match(/^(\d{1,2}):([0-5]\d)$/);
  if (match) return (Number(match[1]) * 60 + Number(match[2])) * 60;
  match = value.match(/^(\d+(?:[.,]\d+)?) ?(h|std|stunden?)$/);
  if (match) return Math.round(Number(match[1].replace(",", ".")) * 3600);
  match = value.match(/^(\d+) ?(?:h|std) ?(\d+) ?(?:m|min)?$/);
  if (match) return (Number(match[1]) * 60 + Number(match[2])) * 60;
  match = value.match(/^(\d+) ?(?:m|min|minuten?)?$/);
  if (match) return Number(match[1]) * 60;
  return null;
}

export function sumSeconds(entries) {
  return entries.reduce((total, entry) => total + (Number(entry.seconds) || 0), 0);
}

export function entriesForTask(sessions, taskId) {
  return sessions.filter((entry) => entry.taskId === taskId);
}

/**
 * Validates a manual entry against the other entries. `ignoreId` excludes the
 * entry being edited. Returns an error message or null.
 */
export function validateManualEntry(candidate, sessions, { todayKey, now = Date.now(), ignoreId = null, timerRunningForTask = false } = {}) {
  if (!candidate || typeof candidate.taskId !== "string" || !candidate.taskId) return "Die Buchung gehört zu keiner Aufgabe.";
  if (!Number.isInteger(candidate.seconds) || candidate.seconds < 60) return "Bitte gib eine Dauer von mindestens 1 Minute ein, z. B. 45 oder 1:30.";
  if (candidate.seconds > MAX_ENTRY_SECONDS) return "Eine Buchung kann höchstens 24 Stunden lang sein.";
  if (!isISODate(candidate.date)) return "Bitte wähle ein gültiges Datum.";
  if (todayKey && candidate.date > todayKey) return "Das Datum liegt in der Zukunft. Zeit kannst du erst buchen, wenn du sie gearbeitet hast.";
  if (String(candidate.note || "").length > MAX_NOTE_LENGTH) return `Die Notiz darf höchstens ${MAX_NOTE_LENGTH} Zeichen lang sein.`;
  if (timerRunningForTask && !ignoreId) {
    return "Für diese Aufgabe läuft gerade der Timer. Stoppe ihn zuerst, damit keine Zeit doppelt gebucht wird.";
  }

  const others = sessions.filter((entry) => entry.id !== ignoreId);
  const dayTotal = sumSeconds(others.filter((entry) => entry.date === candidate.date)) + candidate.seconds;
  if (dayTotal > MAX_DAY_SECONDS) {
    return "An diesem Tag wären mehr als 24 Stunden gebucht. Bitte prüfe die Dauer.";
  }

  if (!ignoreId) {
    const duplicate = others.some((entry) => entry.source === "manual"
      && entry.taskId === candidate.taskId
      && entry.date === candidate.date
      && entry.seconds === candidate.seconds
      && (entry.note || "") === (candidate.note || "")
      && Number.isFinite(entry.createdAt)
      && now - entry.createdAt < DUPLICATE_WINDOW_MS);
    if (duplicate) return "Diese Buchung wurde gerade eben schon eingetragen.";
  }
  return null;
}

export function createManualEntry({ taskId, date, seconds, note, makeId, now = Date.now() }) {
  const day = parseISODate(date);
  day.setHours(12, 0, 0, 0);
  return {
    id: makeId(),
    taskId,
    date,
    seconds,
    endedAt: day.toISOString(),
    source: "manual",
    note: String(note || "").trim().slice(0, MAX_NOTE_LENGTH),
    createdAt: now,
  };
}

/**
 * Recomputes the derived spent caches of all tasks and series occurrences from
 * the entries. Occurrences that become empty (not done, no time) are removed,
 * mirroring how the occurrence facade stores them.
 */
export function syncTrackedTime(state) {
  const totals = new Map();
  state.sessions.forEach((entry) => {
    totals.set(entry.taskId, (totals.get(entry.taskId) || 0) + (Number(entry.seconds) || 0));
  });

  state.tasks.forEach((task) => {
    if (!task.repeat) {
      task.spent = totals.get(task.id) || 0;
      return;
    }
    task.spent = 0;
    const occurrences = task.repeat.occurrences;
    Object.keys(occurrences).forEach((day) => {
      occurrences[day].spent = 0;
    });
    totals.forEach((seconds, taskId) => {
      if (!taskId.startsWith(`${task.id}~`)) return;
      const day = taskId.slice(task.id.length + 1);
      if (!isISODate(day)) return;
      if (!occurrences[day]) occurrences[day] = { done: false, completedAt: null, spent: 0 };
      occurrences[day].spent = seconds;
    });
    Object.entries(occurrences).forEach(([day, occurrence]) => {
      // Skipped, moved or edited occurrences carry information without time.
      if (isEmptyOccurrence(occurrence)) delete occurrences[day];
    });
  });
  return state;
}

/**
 * Seconds per ISO date for the given dates, including the live part of a
 * running timer (split at midnight like a real booking would be).
 */
export function secondsByDate(sessions, dates, { activeTimer = null, now = Date.now(), filter = null } = {}) {
  const wanted = new Set(dates);
  const result = new Map(dates.map((date) => [date, 0]));
  sessions.forEach((entry) => {
    if (!wanted.has(entry.date) || (filter && !filter(entry))) return;
    result.set(entry.date, result.get(entry.date) + (Number(entry.seconds) || 0));
  });
  if (activeTimer && (!filter || filter({ taskId: activeTimer.taskId, source: "timer" }))) {
    splitIntervalByDay(activeTimer.startedAt, now).forEach((part) => {
      if (wanted.has(part.date)) result.set(part.date, result.get(part.date) + part.seconds);
    });
  }
  return result;
}

/** ISO dates of the week that starts on the given Monday key. */
export function weekDateKeys(mondayKey) {
  const monday = parseISODate(mondayKey);
  return Array.from({ length: 7 }, (_, index) => isoDate(addDays(monday, index)));
}
