import { DEFAULT_FRAME, mergeBlocks, neededMinutes, normalizeFrame } from "./free-time.js";
import { isOpen } from "./state-model.js";

/* ==========================================================================
   day-band.js — "Tagesband mit Passform-Echo"
   Pure ES module without DOM access or external dependencies.
   Converts a day's frame, busy blocks, optional current minute, and open
   flexible tasks into a contiguous, non-overlapping sequence of segments
   ("past" | "busy" | "free") with percentage widths and best-fit task IDs.

   All time values are minutes of the local day (0 … 1440).
   ========================================================================== */

/** Formats minutes of day (0…1440) as "HH:MM", with 1440 -> "24:00". */
export function formatClock(min) {
  const value = Math.max(0, Math.min(1440, Math.round(Number(min) || 0)));
  if (value === 1440) return "24:00";
  const hours = Math.floor(value / 60);
  const mins = value % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function findBusyTitle(rawBlocks, start, end) {
  for (const block of rawBlocks) {
    if (!block || !Number.isFinite(block.start) || !Number.isFinite(block.end)) continue;
    if (block.end <= start || block.start >= end) continue;
    if (typeof block.title === "string" && block.title.trim()) {
      return block.title.trim();
    }
  }
  return null;
}

function computeFittingTasks(minutes, flexibleTasks, calibration) {
  if (!(minutes > 0) || flexibleTasks.length === 0) {
    return { fittingTaskIds: [], bestFitId: null };
  }
  const fitting = flexibleTasks
    .map((task) => {
      const need = neededMinutes(task, calibration);
      return { id: task.id, need, fill: need / minutes };
    })
    .filter((entry) => entry.need <= minutes)
    .sort((a, b) => b.fill - a.fill || String(a.id).localeCompare(String(b.id)));

  const fittingTaskIds = fitting.map((entry) => entry.id);
  return {
    fittingTaskIds,
    bestFitId: fittingTaskIds[0] || null,
  };
}

/**
 * Builds a proportional day band spanning [frameStart, frameEnd].
 * Returns { frameStart, frameEnd, totalMinutes, nowPct, segments }.
 */
export function buildDayBand({
  blocks = [],
  gaps = [],
  frame = DEFAULT_FRAME,
  now = null,
  tasks = [],
  calibration = null,
  exclude = [],
} = {}) {
  const { start: frameStart, end: frameEnd } = normalizeFrame(frame);
  const total = Math.max(1, frameEnd - frameStart);
  const hasNow = now !== null && Number.isFinite(now);
  const nowPct = hasNow
    ? Math.max(0, Math.min(100, ((now - frameStart) / total) * 100))
    : null;

  const rawBlocks = Array.isArray(blocks) ? blocks : [];
  const rawGaps = Array.isArray(gaps) ? gaps : [];
  const excludeSet = new Set(Array.isArray(exclude) ? exclude : []);
  const flexibleTasks = (Array.isArray(tasks) ? tasks : []).filter(
    (task) => task && isOpen(task) && !task.time && !excludeSet.has(task.id)
  );

  const segments = [];
  const pushSegment = (kind, start, end, { title = null, minutesOverride = null } = {}) => {
    if (end <= start) return;
    const span = end - start;
    const minutes = Number.isFinite(minutesOverride) && minutesOverride >= 0
      ? minutesOverride
      : span;
    const fit = kind === "free"
      ? computeFittingTasks(minutes, flexibleTasks, calibration)
      : { fittingTaskIds: [], bestFitId: null };

    segments.push({
      kind,
      start,
      end,
      minutes,
      widthPct: (span / total) * 100,
      label: `${formatClock(start)}–${formatClock(end)}`,
      title,
      fittingTaskIds: fit.fittingTaskIds,
      bestFitId: fit.bestFitId,
    });
  };

  let activeStart = frameStart;
  if (hasNow && now > frameStart) {
    activeStart = Math.min(frameEnd, Math.ceil(now));
    pushSegment("past", frameStart, activeStart);
  }

  const findGapLength = (start, end) => {
    const match = rawGaps.find(
      (gap) => gap && gap.start === start && gap.end === end && Number.isFinite(gap.minutes)
    );
    return match ? match.minutes : null;
  };

  if (activeStart < frameEnd) {
    const mergedBusy = mergeBlocks(rawBlocks);
    let cursor = activeStart;

    mergedBusy.forEach((block) => {
      if (block.end <= cursor) return;
      if (block.start >= frameEnd) return;
      const busyStart = Math.max(cursor, block.start);
      const busyEnd = Math.min(frameEnd, block.end);

      if (busyStart > cursor) {
        pushSegment("free", cursor, busyStart, {
          minutesOverride: findGapLength(cursor, busyStart),
        });
      }
      if (busyEnd > busyStart) {
        pushSegment("busy", busyStart, busyEnd, {
          title: findBusyTitle(rawBlocks, busyStart, busyEnd),
        });
        cursor = busyEnd;
      }
    });

    if (cursor < frameEnd) {
      pushSegment("free", cursor, frameEnd, {
        minutesOverride: findGapLength(cursor, frameEnd),
      });
    }
  }

  return {
    frameStart,
    frameEnd,
    totalMinutes: total,
    nowPct,
    segments,
  };
}
