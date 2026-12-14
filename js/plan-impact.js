import { isOpen } from "./state-model.js";
import { addDays, isISODate, isoDate, parseISODate } from "./date-utils.js";
import { blockOf, isFixed, layoutBlocks, timeRangeLabel } from "./calendar.js";
import { computeGaps, DEFAULT_FRAME, neededMinutes } from "./free-time.js";
import { buildCalibration, completedEntries, dailyCapacity } from "./insights.js";
import { DEADLINE_HORIZON_DAYS, DEADLINE_STATUS, hasDeadline, planDeadlines, usableMinutes } from "./deadline.js";
import { isWeekend } from "./leftover-triage.js";
import { expandSeries, isClockTime, OVERRIDE_FIELDS } from "./recurrence.js";

/* ==========================================================================
   plan-impact.js — "Sehendes Umplanen" (Echtzeit-Auswirkungs-Kompass)

   Pure functions without DOM or storage access.
   Builds a single shared planning context once per render (eliminating
   redundant calibration/capacity scans) and evaluates any hypothetical task
   placement or move in < 1 ms without Monte-Carlo simulation:
     1. Fixed-time collisions (calendar.js:layoutBlocks, incl. series)
     2. Real free-gap fit inside the day frame (free-time.js:computeGaps)
     3. Realistic day load against learned daily capacity (insights.js)
     4. Deadline domino ripples across all other open deadline tasks
        (deadline.js:planDeadlines before vs. after)
     5. Earliest conflict-free alternative day inside the horizon
   ========================================================================== */

export const IMPACT_HORIZON_DAYS = DEADLINE_HORIZON_DAYS;
export const IMPACT_SEVERITY = {
  ok: "ok",
  tight: "tight",
  over: "over",
  conflict: "conflict",
  pastDeadline: "past-deadline",
};

const SEVERITY_RANK = {
  [IMPACT_SEVERITY.ok]: 0,
  [IMPACT_SEVERITY.tight]: 1,
  [IMPACT_SEVERITY.over]: 2,
  [IMPACT_SEVERITY.conflict]: 3,
  [IMPACT_SEVERITY.pastDeadline]: 4,
};

const DEADLINE_RANK = {
  [DEADLINE_STATUS.far]: 0,
  [DEADLINE_STATUS.ok]: 0,
  [DEADLINE_STATUS.tight]: 1,
  [DEADLINE_STATUS.today]: 2,
  [DEADLINE_STATUS.short]: 3,
  [DEADLINE_STATUS.passed]: 4,
};

const TIGHT_RATIO = 0.85;
const CANDIDATE_ID = "__impact_candidate__";

function spentSecondsOf(task, spentOf) {
  if (typeof spentOf === "function") return Number(spentOf(task)) || 0;
  return Number(task && task.spent) || 0;
}

function needOfTask(task, calibration, spentOf) {
  if (!task) return 0;
  if (isFixed(task)) return Math.max(1, Math.round(Number(task.estimate) || 0));
  return neededMinutes({ ...task, spent: spentSecondsOf(task, spentOf) }, calibration);
}

/** Expands single tasks and recurring series into a Map<ISO day, task[]> for [fromKey, toKey]. */
export function expandTasksByDay(tasks, fromKey, toKey) {
  const byDay = new Map();
  if (!isISODate(fromKey) || !isISODate(toKey) || fromKey > toKey) return byDay;
  for (let day = parseISODate(fromKey); isoDate(day) <= toKey; day = addDays(day, 1)) {
    byDay.set(isoDate(day), []);
  }
  (Array.isArray(tasks) ? tasks : []).forEach((task) => {
    if (!task) return;
    if (task.repeat) {
      expandSeries(task, fromKey, toKey).forEach(({ key, day }) => {
        const list = byDay.get(day);
        if (!list) return;
        const stored = task.repeat.occurrences && task.repeat.occurrences[key];
        const snap = stored && stored.done && stored.snapshot ? stored.snapshot : null;
        const pick = (field) => (stored && stored[field] !== undefined ? stored[field] : (snap && snap[field] !== undefined ? snap[field] : task[field]));
        const occurrence = {
          ...task,
          id: `${task.id}~${key}`,
          seriesId: task.id,
          occurrenceKey: key,
          isOccurrence: true,
          day,
          done: Boolean(stored && stored.done),
          spent: Number(stored && stored.spent) || 0,
          deadline: null,
          repeat: null,
        };
        OVERRIDE_FIELDS.forEach((field) => {
          occurrence[field] = pick(field);
        });
        list.push(occurrence);
      });
    } else if (byDay.has(task.day)) {
      byDay.get(task.day).push(task);
    }
  });
  return byDay;
}

function computeDayStats(dayKey, dayTasks, { todayKey, frame, nowMinutes, calibration, capacityMinutes, spentOf }) {
  const openTasks = (dayTasks || []).filter((task) => task && isOpen(task));
  const fixedTasks = openTasks.filter(isFixed);
  const openFlexTasks = openTasks.filter((task) => !isFixed(task));
  const fixedBlocks = fixedTasks.map((task) => ({ id: task.id, title: task.title, task, ...blockOf(task) }));
  const gaps = dayKey < todayKey
    ? []
    : computeGaps({ blocks: fixedBlocks, frame, now: dayKey === todayKey ? nowMinutes : null });
  const gapMinutes = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
  const largestGapMinutes = gaps.reduce((max, gap) => Math.max(max, gap.minutes), 0);
  const fixedMinutes = fixedTasks.reduce((sum, task) => sum + (Number(task.estimate) || 0), 0);
  const plannedAllFlexMinutes = openFlexTasks.reduce((sum, task) => sum + needOfTask(task, calibration, spentOf), 0);
  const plannedNonDeadlineFlexMinutes = openFlexTasks
    .filter((task) => !hasDeadline(task))
    .reduce((sum, task) => sum + needOfTask(task, calibration, spentOf), 0);
  const totalOpenMinutes = fixedMinutes + plannedAllFlexMinutes;
  const usableForDeadlines = dayKey < todayKey
    ? 0
    : usableMinutes({
      gapMinutes,
      fixedMinutes,
      plannedMinutes: plannedNonDeadlineFlexMinutes,
      capacityMinutes,
    });
  return {
    day: dayKey,
    openCount: openTasks.length,
    fixedTasks,
    openFlexTasks,
    fixedBlocks,
    gaps,
    gapMinutes,
    largestGapMinutes,
    fixedMinutes,
    plannedAllFlexMinutes,
    plannedNonDeadlineFlexMinutes,
    totalOpenMinutes,
    usableForDeadlines,
  };
}

/**
 * Builds the shared planning context once per renderAll() so calibration,
 * daily capacity, 21-day gaps, usable deadline minutes and baseline tipping
 * points are computed a single time and reused everywhere.
 */
export function buildPlanningContext({
  tasks = [],
  sessions = [],
  todayKey,
  frame = DEFAULT_FRAME,
  nowMinutes = null,
  horizonDays = IMPACT_HORIZON_DAYS,
  calibration = null,
  capacity = undefined,
  tasksByDay = null,
  spentOf = null,
} = {}) {
  // Calibration and capacity read the same completed entries: collect them once.
  const entries = !calibration || capacity === undefined ? completedEntries(tasks) : null;
  const cal = calibration || buildCalibration(tasks, entries);
  const cap = capacity === undefined ? dailyCapacity(tasks, todayKey, sessions, entries) : capacity;
  const capacityMinutes = cap && Number.isFinite(cap.seconds) && cap.seconds > 0 ? cap.seconds / 60 : null;
  const days = [];
  if (isISODate(todayKey)) {
    const start = parseISODate(todayKey);
    for (let index = 0; index < horizonDays; index += 1) {
      days.push(isoDate(addDays(start, index)));
    }
  }
  const byDay = tasksByDay instanceof Map
    ? tasksByDay
    : (days.length ? expandTasksByDay(tasks, days[0], days[days.length - 1]) : new Map());
  const dayStats = new Map();
  const usableByDay = new Map();
  days.forEach((dayKey) => {
    const stats = computeDayStats(dayKey, byDay.get(dayKey) || [], {
      todayKey,
      frame,
      nowMinutes,
      calibration: cal,
      capacityMinutes,
      spentOf,
    });
    dayStats.set(dayKey, stats);
    usableByDay.set(dayKey, stats.usableForDeadlines);
  });

  const openDeadlineTasks = (Array.isArray(tasks) ? tasks : []).filter((task) => hasDeadline(task) && isOpen(task));
  const deadlines = openDeadlineTasks.length && isISODate(todayKey)
    ? planDeadlines({
      tasks: openDeadlineTasks,
      todayKey,
      usableByDay,
      needOf: (task) => needOfTask(task, cal, spentOf),
      horizon: horizonDays,
    })
    : new Map();

  return {
    todayKey,
    frame,
    nowMinutes,
    horizonDays,
    days,
    calibration: cal,
    capacity: cap,
    capacityMinutes,
    tasks: Array.isArray(tasks) ? tasks : [],
    byDay,
    dayStats,
    usableByDay,
    openDeadlineTasks,
    deadlines,
    spentOf,
  };
}

/** Tasks on any day (from cached horizon or expanded on demand for outside weeks). */
function tasksForContextDay(context, dayKey) {
  if (context.byDay.has(dayKey)) return context.byDay.get(dayKey);
  const expanded = expandTasksByDay(context.tasks, dayKey, dayKey);
  return expanded.get(dayKey) || [];
}

/** Stats for any day (cached inside the 21-day horizon, computed on demand outside). */
export function statsForDay(context, dayKey) {
  if (context.dayStats.has(dayKey)) return context.dayStats.get(dayKey);
  return computeDayStats(dayKey, tasksForContextDay(context, dayKey), context);
}

/** Compact load summary for column headers and the day strip gauge hairline. */
export function dayLoadSummary(context, dayKey) {
  if (!context || !isISODate(dayKey)) {
    return { day: dayKey, openCount: 0, loadMinutes: 0, freeGapMinutes: 0, capacityMinutes: null, ratio: 0, state: "free" };
  }
  const stats = statsForDay(context, dayKey);
  if (dayKey < context.todayKey) {
    return {
      day: dayKey,
      openCount: stats.openCount,
      loadMinutes: Math.round(stats.totalOpenMinutes),
      freeGapMinutes: 0,
      capacityMinutes: context.capacityMinutes ? Math.round(context.capacityMinutes) : null,
      ratio: 0,
      state: "past",
    };
  }
  if (!stats.openCount) {
    return {
      day: dayKey,
      openCount: 0,
      loadMinutes: 0,
      freeGapMinutes: Math.round(stats.gapMinutes),
      capacityMinutes: context.capacityMinutes ? Math.round(context.capacityMinutes) : null,
      ratio: 0,
      state: "free",
    };
  }
  const cap = context.capacityMinutes;
  const ratio = cap
    ? stats.totalOpenMinutes / cap
    : (stats.gapMinutes > 0 ? stats.plannedAllFlexMinutes / stats.gapMinutes : (stats.plannedAllFlexMinutes > 0 ? 1.2 : 0.4));
  let state = "ok";
  if ((cap && stats.totalOpenMinutes > cap) || stats.plannedAllFlexMinutes > stats.gapMinutes) state = "over";
  else if (ratio >= TIGHT_RATIO) state = "tight";
  return {
    day: dayKey,
    openCount: stats.openCount,
    loadMinutes: Math.round(stats.totalOpenMinutes),
    freeGapMinutes: Math.round(stats.gapMinutes),
    capacityMinutes: cap ? Math.round(cap) : null,
    ratio: Math.min(1.5, ratio),
    state,
  };
}

/** Finds fixed-time conflicts on `targetDay` for a fixed task/draft (excluding `excludeId`). */
export function findTimeConflicts(context, { id = null, time, estimate = 30 }, targetDay) {
  if (!context || !isISODate(targetDay) || !isClockTime(time)) return [];
  const candidateBlock = blockOf({ time, estimate });
  if (!candidateBlock) return [];
  const existingFixed = tasksForContextDay(context, targetDay)
    .filter((task) => task && isOpen(task) && isFixed(task) && task.id !== id);
  const blocks = [
    { id: CANDIDATE_ID, ...candidateBlock },
    ...existingFixed.map((task) => ({ id: task.id, ...blockOf(task) })),
  ];
  const laidOut = layoutBlocks(blocks);
  const placed = laidOut.find((item) => item.id === CANDIDATE_ID);
  if (!placed || !placed.conflicts.length) return [];
  const conflictSet = new Set(placed.conflicts);
  return existingFixed
    .filter((task) => conflictSet.has(task.id))
    .map((task) => ({ id: task.id, title: task.title, time: task.time, range: timeRangeLabel(task) }));
}

function projectDayWithout(context, dayKey, excludeId, addedTask = null) {
  const baseTasks = tasksForContextDay(context, dayKey)
    .filter((task) => task && isOpen(task) && task.id !== excludeId);
  if (addedTask && isOpen(addedTask)) baseTasks.push(addedTask);
  return computeDayStats(dayKey, baseTasks, context);
}

function computeDeadlineRipples(context, { excludeId, sourceDay, targetDay, candidateTask, sourceStats, targetStats }) {
  const effectiveDeadline = candidateTask && hasDeadline(candidateTask) ? candidateTask.deadline : null;
  if (!context.openDeadlineTasks.length && !effectiveDeadline) {
    return { ripples: [], ownDeadline: null };
  }
  const nextUsable = new Map(context.usableByDay);
  if (sourceDay && sourceDay !== targetDay && nextUsable.has(sourceDay) && sourceStats) {
    nextUsable.set(sourceDay, sourceStats.usableForDeadlines);
  }
  if (nextUsable.has(targetDay) && targetStats) {
    nextUsable.set(targetDay, targetStats.usableForDeadlines);
  }
  const nextTasks = context.openDeadlineTasks.filter((task) => task.id !== excludeId);
  const candidateKey = excludeId || CANDIDATE_ID;
  if (effectiveDeadline && isOpen(candidateTask)) {
    nextTasks.push({ ...candidateTask, id: candidateKey });
  }
  const nextDeadlines = planDeadlines({
    tasks: nextTasks,
    todayKey: context.todayKey,
    usableByDay: nextUsable,
    needOf: (task) => needOfTask(task, context.calibration, context.spentOf),
    horizon: context.horizonDays,
  });

  const ripples = [];
  context.openDeadlineTasks.forEach((task) => {
    if (task.id === excludeId) return;
    const prev = context.deadlines.get(task.id);
    const next = nextDeadlines.get(task.id);
    if (!prev || !next) return;
    const prevRank = DEADLINE_RANK[prev.status] ?? 0;
    const nextRank = DEADLINE_RANK[next.status] ?? 0;
    const worseStatus = nextRank > prevRank;
    const worseShort = next.status === DEADLINE_STATUS.short && next.shortBy > prev.shortBy;
    const earlierUrgentKipp = Boolean(prev.kipp && next.kipp && next.kipp < prev.kipp
      && (next.status === DEADLINE_STATUS.today || next.status === DEADLINE_STATUS.tight));
    if (worseStatus || worseShort || earlierUrgentKipp) {
      ripples.push({
        id: task.id,
        title: task.title,
        deadline: task.deadline,
        prevStatus: prev.status,
        nextStatus: next.status,
        prevKipp: prev.kipp,
        nextKipp: next.kipp,
        shortBy: next.shortBy,
      });
    }
  });
  ripples.sort((a, b) => (DEADLINE_RANK[b.nextStatus] - DEADLINE_RANK[a.nextStatus])
    || String(a.deadline).localeCompare(String(b.deadline)));
  const ownDeadline = effectiveDeadline ? (nextDeadlines.get(candidateKey) || null) : null;
  return { ripples, ownDeadline };
}

/**
 * Evaluates placing or moving `draft` onto `targetDay` with optional overrides
 * (`time`, `estimate`, `deadline`, `category`, `isSeries`). Deterministic, < 1 ms.
 */
export function evaluateTaskPlacement(context, draft, options = {}) {
  const targetDay = options.targetDay || (draft && draft.day);
  if (!context || !draft || !isISODate(targetDay) || !isISODate(context.todayKey)) {
    return null;
  }
  const excludeId = options.excludeId !== undefined ? options.excludeId : (draft.id || null);
  const sourceDay = options.sourceDay !== undefined ? options.sourceDay : (excludeId ? draft.day : null);
  const targetTime = options.time !== undefined ? (isClockTime(options.time) ? options.time : null) : (isClockTime(draft.time) ? draft.time : null);
  const targetEstimate = Math.max(1, Math.round(Number(options.estimate !== undefined ? options.estimate : draft.estimate) || 30));
  const targetCategory = options.category !== undefined ? options.category : (draft.category || "sonstiges");
  const isSeriesLike = Boolean(options.isSeries || draft.seriesId || draft.repeat);
  const rawDeadline = options.deadline !== undefined ? options.deadline : draft.deadline;
  const effectiveDeadline = !isSeriesLike && isISODate(rawDeadline) ? rawDeadline : null;
  const spent = options.spent !== undefined ? Number(options.spent) || 0 : spentSecondsOf(draft, context.spentOf);

  const candidateTask = {
    id: excludeId || CANDIDATE_ID,
    title: draft.title || "",
    day: targetDay,
    time: targetTime,
    estimate: targetEstimate,
    category: targetCategory,
    priority: draft.priority || "normal",
    spent,
    done: Boolean(draft.done),
    deadline: effectiveDeadline,
    repeat: null,
    seriesId: draft.seriesId || null,
  };

  const isPastDay = targetDay < context.todayKey;
  const pastDeadline = Boolean(effectiveDeadline && targetDay > effectiveDeadline);
  const taskNeedMinutes = needOfTask(candidateTask, context.calibration, () => spent);
  const timeConflicts = findTimeConflicts(context, candidateTask, targetDay);
  const seriesClash = Boolean(draft.seriesId && tasksForContextDay(context, targetDay)
    .some((item) => item && item.seriesId === draft.seriesId && item.id !== excludeId));

  const sourceStats = sourceDay && sourceDay !== targetDay && excludeId
    ? projectDayWithout(context, sourceDay, excludeId, null)
    : null;
  const targetStats = projectDayWithout(context, targetDay, excludeId, candidateTask);

  const loadMinutes = Math.round(targetStats.totalOpenMinutes);
  const fixedMinutes = Math.round(targetStats.fixedMinutes);
  const flexMinutes = Math.round(targetStats.plannedAllFlexMinutes);
  const freeGapMinutes = Math.round(targetStats.gapMinutes);
  const largestGapMinutes = Math.round(targetStats.largestGapMinutes);
  const capacityMinutes = context.capacityMinutes ? Math.round(context.capacityMinutes) : null;

  let gapFit = "fits";
  if (isPastDay) {
    gapFit = "past";
  } else if (timeConflicts.length) {
    gapFit = "conflict";
  } else if (flexMinutes > freeGapMinutes) {
    gapFit = "overbooked";
  } else if (!targetTime && taskNeedMinutes > largestGapMinutes) {
    gapFit = "split-only";
  }

  const overCapacityBy = capacityMinutes !== null ? Math.max(0, loadMinutes - capacityMinutes) : 0;
  const overGapBy = !isPastDay ? Math.max(0, flexMinutes - freeGapMinutes) : 0;
  const remainingCapacityMinutes = capacityMinutes !== null ? capacityMinutes - loadMinutes : null;
  const remainingGapMinutes = !isPastDay ? freeGapMinutes - flexMinutes : null;

  const { ripples: deadlineRipples, ownDeadline } = computeDeadlineRipples(context, {
    excludeId,
    sourceDay,
    targetDay,
    candidateTask,
    sourceStats,
    targetStats,
  });

  const severeRipple = deadlineRipples.some((ripple) => ripple.nextStatus === DEADLINE_STATUS.short
    || ripple.nextStatus === DEADLINE_STATUS.today);
  const capacityRatio = capacityMinutes ? loadMinutes / capacityMinutes : 0;
  const gapRatio = !isPastDay && freeGapMinutes > 0 ? flexMinutes / freeGapMinutes : 0;
  const ownUrgent = Boolean(ownDeadline && (ownDeadline.status === DEADLINE_STATUS.short || ownDeadline.status === DEADLINE_STATUS.passed));

  let severity = IMPACT_SEVERITY.ok;
  if (pastDeadline) {
    severity = IMPACT_SEVERITY.pastDeadline;
  } else if (timeConflicts.length || seriesClash) {
    severity = IMPACT_SEVERITY.conflict;
  } else if (overCapacityBy > 0 || overGapBy > 0 || severeRipple) {
    severity = IMPACT_SEVERITY.over;
  } else if (
    gapFit === "split-only"
    || deadlineRipples.length > 0
    || ownUrgent
    || (capacityMinutes !== null && capacityRatio >= TIGHT_RATIO)
    || (!isPastDay && gapRatio >= TIGHT_RATIO)
  ) {
    severity = IMPACT_SEVERITY.tight;
  }

  const result = {
    day: targetDay,
    sameDay: Boolean(sourceDay && targetDay === sourceDay),
    isPastDay,
    pastDeadline,
    severity,
    severityRank: SEVERITY_RANK[severity],
    taskNeedMinutes: Math.round(taskNeedMinutes),
    timeConflicts,
    seriesClash,
    gapFit,
    loadMinutes,
    fixedMinutes,
    flexMinutes,
    freeGapMinutes,
    largestGapMinutes,
    capacityMinutes,
    overCapacityBy,
    overGapBy,
    remainingCapacityMinutes,
    remainingGapMinutes,
    deadlineRipples,
    ownDeadline,
    bestAlternative: null,
  };

  if (!options.skipAlternative && severity !== IMPACT_SEVERITY.ok) {
    const excludeDays = [targetDay];
    if (sourceDay && sourceDay !== targetDay) excludeDays.push(sourceDay);
    result.bestAlternative = suggestBestAlternative(context, draft, {
      ...options,
      excludeDays,
      currentRank: result.severityRank,
    });
  }
  return result;
}

/**
 * Finds the earliest conflict-free (or strictly better) day inside the horizon,
 * respecting deadlines and preferring weekdays for tasks planned on weekdays.
 */
export function suggestBestAlternative(context, draft, options = {}) {
  if (!context || !draft || !context.days.length) return null;
  const exclude = new Set(options.excludeDays || []);
  const isSeriesLike = Boolean(options.isSeries || draft.seriesId || draft.repeat);
  const rawDeadline = options.deadline !== undefined ? options.deadline : draft.deadline;
  const effectiveDeadline = !isSeriesLike && isISODate(rawDeadline) ? rawDeadline : null;
  const currentRank = Number.isFinite(options.currentRank) ? options.currentRank : 99;
  const originDay = options.sourceDay || draft.day || context.todayKey;
  const preferWeekdays = isISODate(originDay) && !isWeekend(originDay);

  const allowed = context.days.filter((day) => !exclude.has(day) && (!effectiveDeadline || day <= effectiveDeadline));
  if (!allowed.length) return null;

  const primary = preferWeekdays ? allowed.filter((day) => !isWeekend(day)) : allowed;
  const secondary = preferWeekdays ? allowed.filter((day) => isWeekend(day)) : [];

  const scan = (candidates) => {
    let best = null;
    for (let index = 0; index < candidates.length; index += 1) {
      const day = candidates[index];
      const evaluation = evaluateTaskPlacement(context, draft, {
        ...options,
        targetDay: day,
        skipAlternative: true,
      });
      if (!evaluation) continue;
      if (evaluation.severity === IMPACT_SEVERITY.ok) {
        return {
          day,
          severity: evaluation.severity,
          freeMinutes: evaluation.remainingCapacityMinutes !== null
            ? Math.max(0, Math.min(evaluation.remainingCapacityMinutes, evaluation.remainingGapMinutes ?? evaluation.remainingCapacityMinutes))
            : Math.max(0, evaluation.remainingGapMinutes ?? 0),
        };
      }
      if (evaluation.severityRank < currentRank) {
        const free = evaluation.remainingCapacityMinutes !== null
          ? evaluation.remainingCapacityMinutes
          : (evaluation.remainingGapMinutes ?? 0);
        if (!best || evaluation.severityRank < best.rank || (evaluation.severityRank === best.rank && free > best.freeMinutes)) {
          best = { day, severity: evaluation.severity, rank: evaluation.severityRank, freeMinutes: Math.max(0, free) };
        }
      }
    }
    return best ? { day: best.day, severity: best.severity, freeMinutes: best.freeMinutes } : null;
  };

  const first = scan(primary);
  if (first && first.severity === IMPACT_SEVERITY.ok) return first;
  const fallback = secondary.length ? scan(secondary) : null;
  if (fallback && (!first || SEVERITY_RANK[fallback.severity] < SEVERITY_RANK[first.severity])) {
    return fallback;
  }
  return first || fallback;
}

/** Evaluates moving `task` to each day of `weekDays` (Map<ISO day, evaluation>). */
export function evaluateWeekTargets(context, task, weekDays, options = {}) {
  const results = new Map();
  if (!context || !task || !Array.isArray(weekDays)) return results;
  weekDays.forEach((day) => {
    const dayKey = typeof day === "string" ? day : isoDate(day);
    if (!isISODate(dayKey)) return;
    results.set(dayKey, evaluateTaskPlacement(context, task, {
      ...options,
      targetDay: dayKey,
      skipAlternative: true,
    }));
  });
  return results;
}
