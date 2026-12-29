import { isISODate, parseISODate, isoDate } from "./date-utils.js";

export const ICS_STORAGE_KEY = "woche.icsBlockers.v1";

const WEEKDAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const WEEKDAY_ORDER = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
const DURATION_PATTERN = /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i;
const DATE_ONLY_PATTERN = /^(\d{4})(\d{2})(\d{2})$/;
const DATE_TIME_PATTERN = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i;

function unescapeIcsText(value) {
  return String(value ?? "").replace(/\\([nN,;\\])/g, (_, ch) => {
    if (ch === "n" || ch === "N") return "\n";
    return ch;
  });
}

function dayIndex(iso) {
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function isoFromDayIndex(index) {
  const dt = new Date(index * 86400000);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function weekdayCode(iso) {
  return WEEKDAY_CODES[parseISODate(iso).getDay()];
}

function mondayDayIndex(iso) {
  const idx = dayIndex(iso);
  const dow = (parseISODate(iso).getDay() + 6) % 7;
  return idx - dow;
}

function parsePropertyLine(line) {
  const colonIdx = line.indexOf(":");
  if (colonIdx === -1) return null;
  const header = line.slice(0, colonIdx);
  const value = line.slice(colonIdx + 1);
  const segments = header.split(";");
  const name = segments[0].trim().toUpperCase();
  const params = {};
  for (let i = 1; i < segments.length; i += 1) {
    const seg = segments[i];
    const eqIdx = seg.indexOf("=");
    if (eqIdx === -1) continue;
    const key = seg.slice(0, eqIdx).trim().toUpperCase();
    const rawVal = seg.slice(eqIdx + 1).trim().replace(/^"(.*)"$/, "$1");
    params[key] = rawVal;
  }
  return { name, params, value: value.trim() };
}

function parseIcsDateTime(rawValue, params = {}) {
  const value = String(rawValue ?? "").trim();
  const forceDate = String(params.VALUE || "").toUpperCase() === "DATE";

  const dateMatch = DATE_ONLY_PATTERN.exec(value);
  if (forceDate || dateMatch) {
    const m = dateMatch || /^(\d{4})(\d{2})(\d{2})/.exec(value);
    if (!m) return null;
    const iso = `${m[1]}-${m[2]}-${m[3]}`;
    if (!isISODate(iso)) return null;
    return { date: iso, minutes: 0, allDay: true };
  }

  const dtMatch = DATE_TIME_PATTERN.exec(value);
  if (!dtMatch) return null;
  const year = Number(dtMatch[1]);
  const month = Number(dtMatch[2]);
  const day = Number(dtMatch[3]);
  const hour = Number(dtMatch[4]);
  const minute = Number(dtMatch[5]);
  const second = Number(dtMatch[6] || 0);
  const isUtc = Boolean(dtMatch[7]);

  if (isUtc) {
    const dt = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    if (Number.isNaN(dt.getTime())) return null;
    const iso = isoDate(dt);
    if (!isISODate(iso)) return null;
    return {
      date: iso,
      minutes: dt.getHours() * 60 + dt.getMinutes(),
      allDay: false,
    };
  }

  const iso = `${dtMatch[1]}-${dtMatch[2]}-${dtMatch[3]}`;
  if (!isISODate(iso)) return null;
  if (hour > 23 || minute > 59 || second > 59) return null;
  return { date: iso, minutes: hour * 60 + minute, allDay: false };
}

function parseIcsDuration(rawValue) {
  const match = DURATION_PATTERN.exec(String(rawValue ?? "").trim());
  if (!match) return 0;
  const weeks = Number(match[1] || 0);
  const days = Number(match[2] || 0);
  const hours = Number(match[3] || 0);
  const minutes = Number(match[4] || 0);
  const seconds = Number(match[5] || 0);
  return weeks * 7 * 1440 + days * 1440 + hours * 60 + minutes + Math.round(seconds / 60);
}

function parseRrule(rawValue) {
  const parts = String(rawValue ?? "").trim().split(";");
  const map = {};
  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    map[part.slice(0, eqIdx).trim().toUpperCase()] = part.slice(eqIdx + 1).trim();
  }

  const freq = String(map.FREQ || "").toUpperCase();
  if (freq !== "DAILY" && freq !== "WEEKLY") return null;

  const interval = Math.max(1, Number.parseInt(map.INTERVAL || "1", 10) || 1);
  const rawCount = map.COUNT !== undefined ? Number.parseInt(map.COUNT, 10) : NaN;
  const count = Number.isFinite(rawCount) && rawCount > 0 ? rawCount : null;

  let until = null;
  if (map.UNTIL) {
    const parsedUntil = parseIcsDateTime(map.UNTIL);
    if (parsedUntil) until = parsedUntil.date;
  }

  let byDay = null;
  if (map.BYDAY) {
    const codes = map.BYDAY.split(",")
      .map((s) => s.trim().toUpperCase().replace(/^[+-]?\d+/, ""))
      .filter((code) => Object.prototype.hasOwnProperty.call(WEEKDAY_ORDER, code));
    if (codes.length) {
      byDay = Array.from(new Set(codes)).sort((a, b) => WEEKDAY_ORDER[a] - WEEKDAY_ORDER[b]);
    }
  }

  return { freq, interval, count, until, byDay };
}

function addMinutesToDate(startDate, startMinutes, deltaMinutes) {
  const total = startMinutes + deltaMinutes;
  const dayOffset = Math.floor(total / 1440);
  const minutes = ((total % 1440) + 1440) % 1440;
  return {
    date: isoFromDayIndex(dayIndex(startDate) + dayOffset),
    minutes,
  };
}

function finalizeEvent(fields) {
  if (!fields.dtstart) return null;
  const start = parseIcsDateTime(fields.dtstart.value, fields.dtstart.params);
  if (!start) return null;

  let endDate = start.date;
  let endMinutes = start.minutes;
  let durationMinutes = 0;

  if (fields.dtend) {
    const end = parseIcsDateTime(fields.dtend.value, fields.dtend.params);
    if (end) {
      const diffDays = dayIndex(end.date) - dayIndex(start.date);
      if (start.allDay) {
        durationMinutes = Math.max(1440, diffDays * 1440);
        endDate = isoFromDayIndex(dayIndex(start.date) + Math.round(durationMinutes / 1440));
        endMinutes = 0;
      } else {
        durationMinutes = Math.max(0, diffDays * 1440 + (end.minutes - start.minutes));
        endDate = end.date;
        endMinutes = end.minutes;
      }
    }
  } else if (fields.duration) {
    durationMinutes = parseIcsDuration(fields.duration.value);
    if (start.allDay) {
      durationMinutes = Math.max(1440, durationMinutes);
    }
    const end = addMinutesToDate(start.date, start.minutes, durationMinutes);
    endDate = end.date;
    endMinutes = end.minutes;
  } else if (start.allDay) {
    durationMinutes = 1440;
    endDate = isoFromDayIndex(dayIndex(start.date) + 1);
    endMinutes = 0;
  }

  return {
    uid: fields.uid ? unescapeIcsText(fields.uid.value) : "",
    title: fields.summary ? unescapeIcsText(fields.summary.value) : "",
    startDate: start.date,
    startMinutes: start.minutes,
    endDate,
    endMinutes,
    durationMinutes,
    allDay: start.allDay,
    rrule: fields.rrule ? parseRrule(fields.rrule.value) : null,
  };
}

export function parseIcs(text) {
  if (typeof text !== "string" || !text.trim()) return [];
  const unfolded = text.replace(/\r?\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);

  const events = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const upper = line.toUpperCase();

    if (upper === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (upper === "END:VEVENT") {
      if (current) {
        const event = finalizeEvent(current);
        if (event) events.push(event);
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const prop = parsePropertyLine(rawLine);
    if (!prop) continue;

    if (prop.name === "UID") current.uid = prop;
    else if (prop.name === "SUMMARY") current.summary = prop;
    else if (prop.name === "DTSTART") current.dtstart = prop;
    else if (prop.name === "DTEND") current.dtend = prop;
    else if (prop.name === "DURATION") current.duration = prop;
    else if (prop.name === "RRULE") current.rrule = prop;
  }

  return events;
}

function matchesOccurrence(event, occDate) {
  if (!isISODate(occDate) || occDate < event.startDate) return false;
  const rrule = event.rrule;
  if (!rrule) return occDate === event.startDate;
  if (rrule.until && occDate > rrule.until) return false;

  const startIdx = dayIndex(event.startDate);
  const occIdx = dayIndex(occDate);
  const interval = Math.max(1, rrule.interval || 1);

  if (rrule.freq === "DAILY") {
    const diffDays = occIdx - startIdx;
    if (diffDays % interval !== 0) return false;
    if (rrule.byDay && rrule.byDay.length && !rrule.byDay.includes(weekdayCode(occDate))) {
      return false;
    }
    if (rrule.count !== null) {
      if (!rrule.byDay || !rrule.byDay.length) {
        return Math.floor(diffDays / interval) + 1 <= rrule.count;
      }
      let seen = 0;
      for (let d = startIdx; d <= occIdx; d += interval) {
        if (rrule.byDay.includes(weekdayCode(isoFromDayIndex(d)))) {
          seen += 1;
          if (seen > rrule.count) return false;
        }
      }
    }
    return true;
  }

  if (rrule.freq === "WEEKLY") {
    const startMonday = mondayDayIndex(event.startDate);
    const occMonday = mondayDayIndex(occDate);
    const diffWeeks = Math.floor((occMonday - startMonday) / 7);
    if (diffWeeks < 0 || diffWeeks % interval !== 0) return false;

    const allowedDays = rrule.byDay && rrule.byDay.length
      ? rrule.byDay
      : [weekdayCode(event.startDate)];
    if (!allowedDays.includes(weekdayCode(occDate))) return false;

    if (rrule.count !== null) {
      let seen = 0;
      for (let w = 0; w <= diffWeeks; w += interval) {
        const weekMonday = startMonday + w * 7;
        for (const code of allowedDays) {
          const dayIdx = weekMonday + WEEKDAY_ORDER[code];
          if (dayIdx < startIdx) continue;
          if (dayIdx > occIdx) break;
          seen += 1;
          if (seen > rrule.count) return false;
        }
      }
    }
    return true;
  }

  return occDate === event.startDate;
}

export function icsBlocksForDay(isoDay, events = []) {
  if (!isISODate(isoDay) || !Array.isArray(events)) return [];
  const targetIdx = dayIndex(isoDay);
  const blocks = [];

  for (const event of events) {
    if (!event || !isISODate(event.startDate)) continue;
    const duration = event.allDay
      ? Math.max(1440, Number(event.durationMinutes) || 1440)
      : Math.max(0, Number(event.durationMinutes) || 0);
    if (duration <= 0) continue;

    const startMin = event.allDay ? 0 : Math.max(0, Number(event.startMinutes) || 0);
    const maxSpanDays = Math.max(0, Math.ceil((startMin + duration) / 1440) - 1);

    for (let offset = maxSpanDays; offset >= 0; offset -= 1) {
      const occDate = isoFromDayIndex(targetIdx - offset);
      if (!matchesOccurrence(event, occDate)) continue;

      const relStart = -offset * 1440 + startMin;
      const relEnd = relStart + duration;
      if (relStart >= 1440 || relEnd <= 0) continue;

      const block = {
        start: Math.max(0, Math.min(1440, relStart)),
        end: Math.max(0, Math.min(1440, relEnd)),
        title: event.title || "",
        source: "ics",
        uid: event.uid || "",
      };
      if (event.allDay) block.allDay = true;
      blocks.push(block);
    }
  }

  blocks.sort((a, b) => a.start - b.start || a.end - b.end);
  return blocks;
}

export function loadIcsEvents(storage = (typeof window !== "undefined" ? window.localStorage : null)) {
  if (!storage || typeof storage.getItem !== "function") return [];
  try {
    const raw = storage.getItem(ICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveIcsEvents(events, storage = (typeof window !== "undefined" ? window.localStorage : null)) {
  if (!storage || typeof storage.setItem !== "function") return false;
  try {
    const list = Array.isArray(events) ? events : [];
    storage.setItem(ICS_STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function clearIcsEvents(storage = (typeof window !== "undefined" ? window.localStorage : null)) {
  if (!storage || typeof storage.removeItem !== "function") return false;
  try {
    storage.removeItem(ICS_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
