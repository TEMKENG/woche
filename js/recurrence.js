import { isISODate } from "./date-utils.js";

/* ==========================================================================
   recurrence.js — rules for repeating tasks
   Pure functions without DOM access. A series is ONE task whose `repeat`
   is the rule; the occurrences are derived per day and only stored when
   something happened to them (done, time, skipped, moved, edited).

   repeat = {
     frequency: "daily" | "weekly" | "monthly",
     interval:  1..99            every N days / weeks / months
     weekdays:  [1..7]           weekly only, ISO numbering (Mo = 1)
     monthDay:  1..31            monthly only; 31 = last day in short months
     until:     "YYYY-MM-DD"|null last possible occurrence (inclusive)
     windowStart/windowEnd: "HH:MM" | null   optional "do it between"
     occurrences: { [ruleKey]: record }
   }
   record = { done, completedAt, spent, skipped?, day?, title?, notes?,
              estimate?, priority?, category?, time?, snapshot? }

   The ruleKey is the date the rule generated. It never changes, so the
   occurrence id `${seriesId}~${ruleKey}` and its time bookings stay stable
   when a single occurrence is moved (record.day) or the rule is edited.

   All arithmetic is on whole calendar days (UTC day numbers of the local
   date), never on milliseconds of local midnight, so daylight saving time
   cannot produce a missing or a doubled day.
   ========================================================================== */

export const FREQUENCIES = ["daily", "weekly", "monthly"];
export const MAX_INTERVAL = 99;
/** Upper bound for one expansion, protects against accidental huge ranges. */
export const MAX_RANGE_DAYS = 800;
/** Fields of a single occurrence that may differ from its series. */
export const OVERRIDE_FIELDS = ["title", "notes", "estimate", "priority", "category", "time"];

const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isClockTime(value) {
  return typeof value === "string" && CLOCK.test(value);
}

/** Calendar day number of an ISO date (days since 1970-01-01, DST-free). */
export function dayNumber(key) {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

export function fromDayNumber(number) {
  const date = new Date(number * 86400000);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** ISO weekday 1 (Monday) … 7 (Sunday). 1970-01-01 was a Thursday. */
export function isoWeekday(key) {
  return ((dayNumber(key) + 3) % 7 + 7) % 7 + 1;
}

function daysInMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** True when a stored occurrence record carries no information any more. */
export function isEmptyOccurrence(record) {
  if (!record) return true;
  if (record.done || (Number(record.spent) || 0) > 0 || record.skipped || record.day) return false;
  return !OVERRIDE_FIELDS.some((field) => record[field] !== undefined && record[field] !== null);
}

/**
 * Validates and completes a rule. Returns null when it cannot be repaired.
 * Accepts the legacy shape {frequency:"daily", windowStart, windowEnd, occurrences}.
 * `sanitizeRecord(key, raw)` normalises one stored occurrence (or returns null).
 */
export function normalizeRule(raw, startKey, sanitizeRecord = null) {
  if (!raw || typeof raw !== "object" || !isISODate(startKey)) return null;
  const frequency = FREQUENCIES.includes(raw.frequency) ? raw.frequency : null;
  if (!frequency) return null;

  const interval = Math.min(MAX_INTERVAL, Math.max(1, Math.round(Number(raw.interval) || 1)));
  const rule = { frequency, interval };

  if (frequency === "weekly") {
    const days = Array.isArray(raw.weekdays)
      ? [...new Set(raw.weekdays.map(Number).filter((day) => Number.isInteger(day) && day >= 1 && day <= 7))].sort()
      : [];
    rule.weekdays = days.length ? days : [isoWeekday(startKey)];
  }
  if (frequency === "monthly") {
    const monthDay = Math.round(Number(raw.monthDay));
    rule.monthDay = monthDay >= 1 && monthDay <= 31 ? monthDay : Number(startKey.slice(8, 10));
  }
  rule.until = isISODate(raw.until) && raw.until >= startKey ? raw.until : null;

  if (isClockTime(raw.windowStart) && isClockTime(raw.windowEnd) && raw.windowStart < raw.windowEnd) {
    rule.windowStart = raw.windowStart;
    rule.windowEnd = raw.windowEnd;
  } else {
    rule.windowStart = null;
    rule.windowEnd = null;
  }

  const occurrences = {};
  if (raw.occurrences && typeof raw.occurrences === "object" && !Array.isArray(raw.occurrences)) {
    Object.entries(raw.occurrences).forEach(([key, record]) => {
      if (!isISODate(key) || key < startKey || !record || typeof record !== "object") return;
      const clean = sanitizeRecord ? sanitizeRecord(key, record) : record;
      if (clean && !isEmptyOccurrence(clean)) occurrences[key] = clean;
    });
  }
  rule.occurrences = occurrences;
  return rule;
}

/** Does the rule (without exceptions) produce an occurrence on `key`? */
export function ruleMatches(rule, startKey, key) {
  if (!rule || !isISODate(key) || key < startKey) return false;
  if (rule.until && key > rule.until) return false;
  const start = dayNumber(startKey);
  const day = dayNumber(key);
  const interval = rule.interval || 1;

  if (rule.frequency === "daily") return (day - start) % interval === 0;

  if (rule.frequency === "weekly") {
    const weekdays = rule.weekdays && rule.weekdays.length ? rule.weekdays : [isoWeekday(startKey)];
    if (!weekdays.includes(isoWeekday(key))) return false;
    // Weeks are counted from the Monday of the start week, so "every 2 weeks"
    // follows the start, not the parity of the calendar week number.
    const startMonday = start - (isoWeekday(startKey) - 1);
    const monday = day - (isoWeekday(key) - 1);
    return ((monday - startMonday) / 7) % interval === 0;
  }

  if (rule.frequency === "monthly") {
    const [startYear, startMonth] = startKey.split("-").map(Number);
    const [year, month, date] = key.split("-").map(Number);
    const months = (year - startYear) * 12 + (month - startMonth);
    if (months < 0 || months % interval !== 0) return false;
    const wanted = Math.min(rule.monthDay || Number(startKey.slice(8, 10)), daysInMonth(year, month - 1));
    return date === wanted;
  }
  return false;
}

/** Rule-generated keys in [fromKey, toKey] (inclusive), ignoring exceptions. */
export function ruleKeys(rule, startKey, fromKey, toKey) {
  if (!rule || !isISODate(fromKey) || !isISODate(toKey)) return [];
  let from = Math.max(dayNumber(fromKey), dayNumber(startKey));
  let to = dayNumber(toKey);
  if (rule.until) to = Math.min(to, dayNumber(rule.until));
  if (to - from > MAX_RANGE_DAYS) to = from + MAX_RANGE_DAYS;
  const keys = [];
  if (rule.frequency === "daily") {
    const start = dayNumber(startKey);
    const interval = rule.interval || 1;
    from = start + Math.ceil((from - start) / interval) * interval;
    for (let day = from; day <= to; day += interval) keys.push(fromDayNumber(day));
    return keys;
  }
  for (let day = from; day <= to; day += 1) {
    const key = fromDayNumber(day);
    if (ruleMatches(rule, startKey, key)) keys.push(key);
  }
  return keys;
}

/**
 * Occurrences of a series that fall on days in [fromKey, toKey]:
 * [{ key, day, record }]. Skipped ones are left out, moved ones appear on
 * their new day, and records the rule no longer produces (after an edit)
 * still appear when they carry history (done or booked time).
 */
export function expandSeries(series, fromKey, toKey, includeSkipped = false) {
  const rule = series && series.repeat;
  if (!rule || !isISODate(fromKey) || !isISODate(toKey) || fromKey > toKey) return [];
  const records = rule.occurrences || {};
  const result = new Map();
  const place = (key, record) => {
    if (!includeSkipped && record && record.skipped) return;
    const day = record && isISODate(record.day) ? record.day : key;
    if (day < fromKey || day > toKey) return;
    result.set(key, { key, day, record: record || null });
  };
  ruleKeys(rule, series.day, fromKey, toKey).forEach((key) => place(key, records[key]));
  Object.entries(records).forEach(([key, record]) => {
    if (result.has(key) || !record || (!includeSkipped && record.skipped)) return;
    const generated = ruleMatches(rule, series.day, key);
    const hasHistory = record.done || (Number(record.spent) || 0) > 0;
    if (generated || record.day || hasHistory) place(key, record);
  });
  return Array.from(result.values()).sort((a, b) => a.day.localeCompare(b.day) || a.key.localeCompare(b.key));
}

/** First occurrence key on or after `fromKey` (within a year), or null. */
export function nextOccurrenceKey(series, fromKey) {
  const rule = series && series.repeat;
  if (!rule) return null;
  const records = rule.occurrences || {};
  const start = fromKey < series.day ? series.day : fromKey;
  const keys = ruleKeys(rule, series.day, start, fromDayNumber(dayNumber(start) + 400));
  return keys.find((key) => !(records[key] && records[key].skipped)) || null;
}

/** First open occurrence by effective day, including moves across the series boundary. */
export function nextOpenOccurrence(series, fromKey) {
  const rule = series?.repeat;
  if (!rule || !isISODate(fromKey) || !isISODate(series.day) || !FREQUENCIES.includes(rule.frequency)) return null;
  const records = rule.occurrences || {};
  let moved = null;
  for (const [key, record] of Object.entries(records)) {
    if (!record || record.skipped || record.done || (!record.day && !record.spent)) continue;
    const day = record.day || key;
    if (day >= fromKey && (!moved || day < moved.day)) moved = { key, day };
  }
  // Search short windows for common schedules and continue past long intervals.
  const interval = Math.max(1, Math.min(MAX_INTERVAL, Math.round(Number(rule.interval) || 1)));
  const length = Math.min(MAX_RANGE_DAYS, { daily: 1, weekly: 7, monthly: 31 }[rule.frequency] * interval);
  const end = dayNumber(rule.until || "9999-12-31");
  const stop = moved ? Math.min(end, dayNumber(moved.day)) : end;
  let start = Math.max(dayNumber(fromKey), dayNumber(series.day));
  while (start <= stop) {
    const through = Math.min(start + length, stop);
    const key = ruleKeys(rule, series.day, fromDayNumber(start), fromDayNumber(through))
      .find((date) => !records[date]?.done && !records[date]?.skipped && !records[date]?.day);
    if (key) return { key, day: key };
    start = through + 1;
  }
  return moved;
}

const WEEKDAY_NAMES = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function joinGerman(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} und ${items[items.length - 1]}`;
}

/** Short German label for badges: "Täglich", "Mo + Fr", "Alle 2 Wo · Di", "Monatlich 15." */
export function describeRuleShort(rule) {
  if (!rule) return "";
  const interval = rule.interval || 1;
  if (rule.frequency === "daily") return interval === 1 ? "Täglich" : `Alle ${interval} Tage`;
  if (rule.frequency === "weekly") {
    const days = (rule.weekdays || []).map((day) => WEEKDAY_NAMES[day - 1]);
    const label = days.length === 5 && rule.weekdays.join() === "1,2,3,4,5" ? "Mo–Fr"
      : (days.length === 7 ? "Täglich" : days.join(" + "));
    return interval === 1 ? label : `Alle ${interval} Wo · ${label}`;
  }
  if (rule.frequency === "monthly") {
    const day = rule.monthDay >= 29 ? `${rule.monthDay}. (sonst Monatsletzter)` : `${rule.monthDay}.`;
    return interval === 1 ? `Monatlich am ${day}` : `Alle ${interval} Monate am ${day}`;
  }
  return "";
}

/** Full German sentence: "Jeden Montag und Freitag, ab 23.11.2026 bis 31.03.2027". */
export function describeRule(rule, startKey) {
  if (!rule) return "";
  const interval = rule.interval || 1;
  const long = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
  let text = "";
  if (rule.frequency === "daily") {
    text = interval === 1 ? "Jeden Tag" : `Alle ${interval} Tage`;
  } else if (rule.frequency === "weekly") {
    const days = joinGerman((rule.weekdays || []).map((day) => long[day - 1]));
    text = interval === 1 ? `Jeden ${days}` : `Alle ${interval} Wochen am ${days}`;
  } else if (rule.frequency === "monthly") {
    const day = rule.monthDay >= 29 ? `${rule.monthDay}. (in kürzeren Monaten am Monatsletzten)` : `${rule.monthDay}.`;
    text = interval === 1 ? `Jeden Monat am ${day}` : `Alle ${interval} Monate am ${day}`;
  }
  const format = (key) => `${key.slice(8, 10)}.${key.slice(5, 7)}.${key.slice(0, 4)}`;
  text += `, ab ${format(startKey)}`;
  if (rule.until) text += ` bis ${format(rule.until)}`;
  return text;
}
