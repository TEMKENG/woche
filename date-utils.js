import { pad } from "./utils.js";

export const WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const WEEKDAYS_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
export const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const MONTHS_SHORT = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

export function atNoon(date) {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  return result;
}

export function addDays(date, amount) {
  const result = atNoon(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function startOfWeek(date) {
  const result = atNoon(date);
  const day = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - day);
  return result;
}

export function isoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value) {
  const parts = String(value).split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
}

export function isISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const parts = String(value).split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  return date.getFullYear() === parts[0]
    && date.getMonth() === parts[1] - 1
    && date.getDate() === parts[2];
}

export function getWeekDays(anchor) {
  const monday = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function getISOWeek(date) {
  const value = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1));
  return Math.ceil((((value - yearStart) / 86400000) + 1) / 7);
}

export function sameDay(first, second) {
  return isoDate(first) === isoDate(second);
}

export function isCurrentWeek(anchor) {
  return isoDate(startOfWeek(anchor)) === isoDate(startOfWeek(new Date()));
}

export function weekRelation(anchor) {
  const current = isoDate(startOfWeek(new Date()));
  const target = isoDate(startOfWeek(anchor));
  if (target === current) return "current";
  return target < current ? "past" : "future";
}

export function daysBetween(first, second) {
  const a = Date.UTC(first.getFullYear(), first.getMonth(), first.getDate());
  const b = Date.UTC(second.getFullYear(), second.getMonth(), second.getDate());
  return Math.round((a - b) / 86400000);
}

export function plural(value, singular, pluralForm) {
  return value === 1 ? singular : pluralForm;
}

export function formatWeekRange(start) {
  const end = addDays(start, 6);
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();

  if (startYear !== endYear) {
    return `${start.getDate()}. ${MONTHS_SHORT[start.getMonth()]} ${startYear} – ${end.getDate()}. ${MONTHS_SHORT[end.getMonth()]} ${endYear}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}.–${end.getDate()}. ${MONTHS[start.getMonth()]} ${startYear}`;
  }
  return `${start.getDate()}. ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()}. ${MONTHS_SHORT[end.getMonth()]} ${startYear}`;
}

export function formatDayShort(date) {
  return `${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]}, ${date.getDate()}. ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatDayLong(date) {
  return `${WEEKDAYS_LONG[(date.getDay() + 6) % 7]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
}

export function formatDuration(seconds, style = "short") {
  const totalMinutes = Math.max(0, Math.round((Number(seconds) || 0) / 60));
  if (totalMinutes < 60) return `${totalMinutes} Min`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (style === "long") {
    return minutes ? `${hours} Std ${minutes} Min` : `${hours} Std`;
  }
  return minutes ? `${hours} Std ${minutes}` : `${hours} Std`;
}

export function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const rest = safe % 60;
  return `${hours}:${pad(minutes)}:${pad(rest)}`;
}

export function formatTracked(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  if (safe > 0 && safe < 60) return `${safe} Sek`;
  return formatDuration(safe, "short");
}
