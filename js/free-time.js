import { isOpen } from "./state-model.js";
import { factorFor } from "./insights.js";

/* ==========================================================================
   free-time.js — "Lückenlotse"
   Pure functions without DOM access. Capacity numbers say how many hours a
   day has; a day with prayers, school runs and meetings is really a row of
   gaps. This module finds those gaps between fixed commitments inside the
   user's day frame and says which flexible tasks realistically fit into
   the next one – using the personal time factor the app already learned.
   It only suggests; it never moves anything.

   All values are minutes of the local day (0 … 1440).
   ========================================================================== */

export const DEFAULT_FRAME = { start: "07:00", end: "22:00" };
/** Gaps shorter than this are transitions (getting there, changing), not free time. */
export const MIN_GAP_MINUTES = 15;
export const MAX_SUGGESTIONS = 3;
// Mirrors leftover-triage.js: an almost finished task still needs a little time.
const MIN_REMAINING_SHARE = 0.1;
const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function clockMinutes(value) {
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
}

/** A valid frame { start, end } in minutes; invalid input falls back to 07:00–22:00. */
export function normalizeFrame(frame) {
  const start = clockMinutes(frame && frame.start);
  const end = clockMinutes(frame && frame.end);
  if (start === null || end === null || end - start < 60) {
    return { start: clockMinutes(DEFAULT_FRAME.start), end: clockMinutes(DEFAULT_FRAME.end) };
  }
  return { start, end };
}

/** Sorted, merged busy intervals (overlaps and touching blocks become one). */
export function mergeBlocks(blocks) {
  const sorted = (Array.isArray(blocks) ? blocks : [])
    .filter((block) => block && Number.isFinite(block.start) && Number.isFinite(block.end) && block.end > block.start)
    .map((block) => ({ start: block.start, end: block.end }))
    .sort((a, b) => a.start - b.start);
  const merged = [];
  sorted.forEach((block) => {
    const last = merged[merged.length - 1];
    if (last && block.start <= last.end) last.end = Math.max(last.end, block.end);
    else merged.push({ ...block });
  });
  return merged;
}

/**
 * Free gaps inside [frame.start, frame.end], starting no earlier than `now`
 * (minutes, or null for a whole future day), minus busy blocks and an
 * optional buffer around each block. Gaps under `minGap` are dropped.
 */
export function computeGaps({ blocks = [], frame = DEFAULT_FRAME, now = null, buffer = 0, minGap = MIN_GAP_MINUTES } = {}) {
  const { start: frameStart, end: frameEnd } = normalizeFrame(frame);
  const from = now === null ? frameStart : Math.max(frameStart, Math.ceil(now));
  if (from >= frameEnd) return [];
  const pad = Math.max(0, Number(buffer) || 0);
  const busy = mergeBlocks(blocks.map((block) => ({ start: block.start - pad, end: block.end + pad })));
  const gaps = [];
  let cursor = from;
  busy.forEach((block) => {
    if (block.end <= cursor) return;
    if (block.start >= frameEnd) return;
    if (block.start > cursor) gaps.push({ start: cursor, end: Math.min(block.start, frameEnd) });
    cursor = Math.max(cursor, block.end);
  });
  if (cursor < frameEnd) gaps.push({ start: cursor, end: frameEnd });
  return gaps
    .map((gap) => ({ ...gap, minutes: gap.end - gap.start }))
    .filter((gap) => gap.minutes >= minGap);
}

/** Realistic minutes a flexible task still needs: estimate × personal factor − time already tracked. */
export function neededMinutes(task, calibration = null) {
  const info = factorFor(calibration, task.category);
  const planned = (Number(task.estimate) || 0) * (info ? info.factor : 1);
  const spent = (Number(task.spent) || 0) / 60;
  return Math.max(1, Math.round(Math.max(planned - spent, planned * MIN_REMAINING_SHARE)));
}

/**
 * Up to `limit` open flexible tasks that fit into `gapMinutes`, best first:
 * important before unimportant, then tasks that already wandered several
 * times (finally getting them done), then the one that fills the gap best.
 * Returns [{ task, need, fill }].
 */
export function suggestForGap(gapMinutes, tasks, { calibration = null, limit = MAX_SUGGESTIONS, exclude = [] } = {}) {
  if (!(gapMinutes > 0)) return [];
  const skip = new Set(exclude);
  return (Array.isArray(tasks) ? tasks : [])
    .filter((task) => task && isOpen(task) && !task.time && !skip.has(task.id))
    .map((task) => {
      const need = neededMinutes(task, calibration);
      return { task, need, fill: need / gapMinutes };
    })
    .filter((entry) => entry.need <= gapMinutes)
    .sort((a, b) => (PRIORITY_RANK[a.task.priority] ?? 1) - (PRIORITY_RANK[b.task.priority] ?? 1)
      || (Number(b.task.deferrals) || 0) - (Number(a.task.deferrals) || 0)
      || b.fill - a.fill
      || String(a.task.id).localeCompare(String(b.task.id)))
    .slice(0, limit);
}

/**
 * Honest balance of the rest of the day: realistic need of the open
 * flexible tasks vs. free minutes, and the tasks no single gap can hold.
 */
export function dayBalance(gaps, tasks, { calibration = null, exclude = [] } = {}) {
  const skip = new Set(exclude);
  const open = (Array.isArray(tasks) ? tasks : []).filter((task) => task && isOpen(task) && !task.time && !skip.has(task.id));
  const largest = gaps.reduce((max, gap) => Math.max(max, gap.minutes), 0);
  const needs = open.map((task) => ({ task, need: neededMinutes(task, calibration) }));
  const needMinutes = needs.reduce((sum, entry) => sum + entry.need, 0);
  const freeMinutes = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
  return {
    needMinutes,
    freeMinutes,
    overbooked: needMinutes > freeMinutes,
    unfit: needs.filter((entry) => entry.need > largest).map((entry) => ({ id: entry.task.id, need: entry.need })),
  };
}
