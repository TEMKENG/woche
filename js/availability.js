import { DEFAULT_FRAME, normalizeFrame } from "./free-time.js";
import { isISODate, parseISODate } from "./date-utils.js";

/* ==========================================================================
   availability.js — Kalender-Profile & Abwesenheiten
   Pure ES module without DOM access. Defines per-weekday day frames
   (0 = Sonntag … 6 = Samstag) and inclusive absence ranges (e.g. Urlaub)
   so planning modules can ask what frame applies to a given ISO day.
   ========================================================================== */

export const AVAILABILITY_STORAGE_KEY = "woche.availability.v1";

export const DEFAULT_AVAILABILITY_PROFILE = {
  weekdays: {},
  absences: [],
};

const WEEKDAY_KEYS = ["0", "1", "2", "3", "4", "5", "6"];
const MAX_LABEL_LENGTH = 120;
const MAX_ID_LENGTH = 80;

function minutesToClock(minutes) {
  const safe = Math.max(0, Math.min(1439, Math.round(Number(minutes) || 0)));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function frameToClock(frame) {
  const normalized = normalizeFrame(frame);
  return {
    start: minutesToClock(normalized.start),
    end: minutesToClock(normalized.end),
  };
}

function sanitizeString(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/**
 * Validates and normalizes a raw availability profile.
 * - `weekdays`: keys "0" (So) through "6" (Sa) mapped to { start: "HH:MM", end: "HH:MM" } via normalizeFrame.
 * - `absences`: entries { id, label, start, end, unavailable: true } with valid ISO dates and end >= start.
 */
export function normalizeAvailabilityProfile(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const rawWeekdays = input.weekdays && typeof input.weekdays === "object" ? input.weekdays : {};
  const weekdays = {};

  WEEKDAY_KEYS.forEach((key) => {
    const entry = rawWeekdays[key];
    if (entry && typeof entry === "object") {
      weekdays[key] = frameToClock(entry);
    }
  });

  const rawAbsences = Array.isArray(input.absences) ? input.absences : [];
  const absences = [];

  rawAbsences.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const start = typeof entry.start === "string" ? entry.start.trim() : "";
    const end = typeof entry.end === "string" ? entry.end.trim() : "";
    if (!isISODate(start) || !isISODate(end) || end < start) return;

    const label = sanitizeString(entry.label, MAX_LABEL_LENGTH);
    const id = sanitizeString(entry.id, MAX_ID_LENGTH) || `absence-${start}-${end}-${index + 1}`;
    absences.push({
      id,
      label,
      start,
      end,
      unavailable: true,
    });
  });

  return { weekdays, absences };
}

/**
 * Resolves the effective availability for a single ISO calendar day (YYYY-MM-DD).
 * Priority: matching absence (inclusive) -> weekday profile override -> fallbackFrame.
 */
export function resolveDayAvailability(isoDay, profile, fallbackFrame = DEFAULT_FRAME) {
  const normalized = normalizeAvailabilityProfile(profile);
  const day = typeof isoDay === "string" ? isoDay.trim() : "";

  if (isISODate(day)) {
    const absence = normalized.absences.find(
      (entry) => entry.unavailable === true && entry.start <= day && day <= entry.end,
    );
    if (absence) {
      return {
        start: null,
        end: null,
        unavailable: true,
        label: absence.label || "Abwesend",
        source: "absence",
      };
    }

    const weekdayKey = String(parseISODate(day).getDay());
    const weekdayFrame = normalized.weekdays[weekdayKey];
    if (weekdayFrame) {
      return {
        start: weekdayFrame.start,
        end: weekdayFrame.end,
        unavailable: false,
        label: null,
        source: "weekday",
      };
    }
  }

  const fallback = frameToClock(fallbackFrame);
  return {
    start: fallback.start,
    end: fallback.end,
    unavailable: false,
    label: null,
    source: "default",
  };
}

/** Safely reads and normalizes the availability profile from storage. */
export function loadAvailabilityProfile(storage = (typeof window !== "undefined" ? window.localStorage : null)) {
  if (!storage || typeof storage.getItem !== "function") {
    return normalizeAvailabilityProfile(DEFAULT_AVAILABILITY_PROFILE);
  }
  try {
    const raw = storage.getItem(AVAILABILITY_STORAGE_KEY);
    if (!raw) return normalizeAvailabilityProfile(DEFAULT_AVAILABILITY_PROFILE);
    return normalizeAvailabilityProfile(JSON.parse(raw));
  } catch {
    return normalizeAvailabilityProfile(DEFAULT_AVAILABILITY_PROFILE);
  }
}

/** Normalizes and safely writes the availability profile to storage; returns the normalized profile. */
export function saveAvailabilityProfile(profile, storage = (typeof window !== "undefined" ? window.localStorage : null)) {
  const normalized = normalizeAvailabilityProfile(profile);
  if (storage && typeof storage.setItem === "function") {
    try {
      storage.setItem(AVAILABILITY_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Storage quota or privacy mode errors must not break planning.
    }
  }
  return normalized;
}
