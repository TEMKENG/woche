import { isISODate } from "./date-utils.js";
import { dayNumber, fromDayNumber, isClockTime, isoWeekday } from "./recurrence.js";

/* ==========================================================================
   calendar.js — time binding and calendar layout
   Pure functions without DOM access.

   A task is either FLEXIBLE (no time: done whenever it fits that day) or
   FIXED (task.time "HH:MM", local wall-clock time; its duration is the
   estimate). The time is stored as the clock reading, not as an instant,
   so "16:30 Karate" stays 16:30 across daylight saving time and travel.
   Priority is never used here: it says how important something is, the
   time says when it happens.
   ========================================================================== */

export const DEFAULT_DAY_START_HOUR = 7;
export const DEFAULT_DAY_END_HOUR = 21;
export const MIN_BLOCK_MINUTES = 15;

export function isFixed(task) {
  return Boolean(task) && isClockTime(task.time);
}

export function timeToMinutes(time) {
  if (!isClockTime(time)) return null;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

export function minutesToTime(minutes) {
  const safe = Math.max(0, Math.min(24 * 60 - 1, Math.round(minutes)));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

/** [start, end) in minutes of the day; a block never runs past midnight in the calendar. */
export function blockOf(task) {
  const start = timeToMinutes(task && task.time);
  if (start === null) return null;
  const duration = Math.max(MIN_BLOCK_MINUTES, Math.round(Number(task.estimate) || 0));
  return { start, end: Math.min(24 * 60, start + duration) };
}

/** "16:30–17:30" for a fixed task, "" for a flexible one. */
export function timeRangeLabel(task) {
  const block = blockOf(task);
  if (!block) return "";
  return `${minutesToTime(block.start)}–${block.end >= 24 * 60 ? "24:00" : minutesToTime(block.end)}`;
}

/** Sort order inside a day: fixed by start time first, then flexible (caller decides their order). */
export function compareByTime(a, b) {
  const aStart = timeToMinutes(a.time);
  const bStart = timeToMinutes(b.time);
  if (aStart === null && bStart === null) return 0;
  if (aStart === null) return 1;
  if (bStart === null) return -1;
  return aStart - bStart;
}

/**
 * Side-by-side layout for the fixed blocks of one day. Overlapping blocks
 * form a cluster and share its width in lanes; `conflicts` lists the ids
 * a block overlaps with, so the UI can point at double bookings.
 * Input: [{ id, start, end }] → [{ id, start, end, lane, lanes, conflicts }]
 */
export function layoutBlocks(blocks) {
  const sorted = blocks
    .filter((block) => block && Number.isFinite(block.start) && Number.isFinite(block.end))
    .map((block) => ({ ...block, end: Math.max(block.end, block.start + 1) }))
    .sort((a, b) => a.start - b.start || b.end - a.end || String(a.id).localeCompare(String(b.id)));
  const result = [];
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const laneEnds = [];
    cluster.forEach((block) => {
      let lane = laneEnds.findIndex((end) => end <= block.start);
      if (lane < 0) {
        lane = laneEnds.length;
        laneEnds.push(0);
      }
      laneEnds[lane] = block.end;
      block.lane = lane;
    });
    cluster.forEach((block) => {
      block.lanes = laneEnds.length;
      block.conflicts = cluster
        .filter((other) => other !== block && other.start < block.end && block.start < other.end)
        .map((other) => other.id);
      result.push(block);
    });
    cluster = [];
    clusterEnd = -1;
  };
  sorted.forEach((block) => {
    if (cluster.length && block.start >= clusterEnd) flush();
    cluster.push(block);
    clusterEnd = Math.max(clusterEnd, block.end);
  });
  if (cluster.length) flush();
  return result;
}

/** Visible hour range: the default frame, widened to every fixed block shown. */
export function hourRange(blocks, startHour = DEFAULT_DAY_START_HOUR, endHour = DEFAULT_DAY_END_HOUR) {
  let start = startHour;
  let end = endHour;
  blocks.forEach((block) => {
    if (!block) return;
    start = Math.min(start, Math.floor(block.start / 60));
    end = Math.max(end, Math.ceil(block.end / 60));
  });
  return { start: Math.max(0, start), end: Math.min(24, Math.max(end, start + 1)) };
}

/** 42 ISO days (6 weeks, Monday first) covering the month of `dayKey`. */
export function monthGrid(dayKey) {
  if (!isISODate(dayKey)) return [];
  const first = `${dayKey.slice(0, 7)}-01`;
  const start = dayNumber(first) - (isoWeekday(first) - 1);
  return Array.from({ length: 42 }, (_, index) => fromDayNumber(start + index));
}

/** Snaps minutes to a grid (default 15 min). */
export function snapMinutes(minutes, step = 15) {
  return Math.max(0, Math.min(24 * 60 - step, Math.round(minutes / step) * step));
}
