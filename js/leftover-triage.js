import { isOpen } from "./state-model.js";
import { addDays, daysBetween, isISODate, isoDate, parseISODate, startOfWeek } from "./date-utils.js";
import { factorFor } from "./insights.js";

/* ==========================================================================
   leftover-triage.js — "Weichenstellung"
   Pure functions without DOM access. Open tasks from past days are not
   carried along silently: each one gets a decision (today, a suggested
   day, done, let go). Suggestions balance the coming days by the user's
   realistic load (estimate × personal time factor) and their capacity.
   A small counter remembers how often a task already wandered forward.
   ========================================================================== */

export const LEFTOVER_LOOKBACK_DAYS = 13;
export const WANDERER_THRESHOLD = 3;
export const MAX_DEFERRALS = 999;

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };
// Mirrors insights.js: an almost finished task still needs a little time.
const MIN_REMAINING_SHARE = 0.1;

/** Open single tasks from the last `lookbackDays` days before today, oldest first. */
export function collectLeftovers(tasks, todayKey, lookbackDays = LEFTOVER_LOOKBACK_DAYS) {
  if (!Array.isArray(tasks) || !isISODate(todayKey)) return [];
  const earliest = isoDate(addDays(parseISODate(todayKey), -lookbackDays));
  return tasks
    .filter((task) => task && !task.repeat && !task.seriesId && isOpen(task)
      && isISODate(task.day) && task.day < todayKey && task.day >= earliest)
    .sort((a, b) => a.day.localeCompare(b.day) || (a.createdAt || 0) - (b.createdAt || 0));
}

/** Realistic remaining seconds of a task: estimate × personal factor, minus time already tracked. */
export function remainingSeconds(task, calibration = null) {
  const info = factorFor(calibration, task.category);
  const needed = (Number(task.estimate) || 0) * 60 * (info ? info.factor : 1);
  return Math.max(needed - (Number(task.spent) || 0), needed * MIN_REMAINING_SHARE);
}

export function isWeekend(dayKey) {
  const weekday = parseISODate(dayKey).getDay();
  return weekday === 0 || weekday === 6;
}

/**
 * Days a leftover may be sent to: tomorrow until Sunday. On a Sunday the
 * week is over, so the next week (Monday–Sunday) is offered instead.
 * With `weekdaysOnly` (a task that was planned on a weekday) Saturday and
 * Sunday are skipped – an empty weekend is "light", but that is not where
 * weekday work belongs. If no weekday is left this week, next week's
 * Monday–Friday are offered.
 */
export function candidateDays(todayKey, weekdaysOnly = false) {
  const today = parseISODate(todayKey);
  const sunday = addDays(startOfWeek(today), 6);
  const remaining = daysBetween(sunday, today) || 7;
  const days = Array.from({ length: remaining }, (_, index) => isoDate(addDays(today, index + 1)));
  if (!weekdaysOnly) return days;
  const weekdays = days.filter((day) => !isWeekend(day));
  if (weekdays.length) return weekdays;
  const nextMonday = addDays(startOfWeek(today), 7);
  return Array.from({ length: 5 }, (_, index) => isoDate(addDays(nextMonday, index)));
}

/** Every day any leftover could be suggested for (union of both candidate sets). */
export function triageHorizon(todayKey) {
  return Array.from(new Set([...candidateDays(todayKey), ...candidateDays(todayKey, true)])).sort();
}

/** Seconds already planned per candidate day. `openByDay` maps ISO day -> open tasks. */
export function dayLoads(days, openByDay, calibration = null) {
  const loads = new Map();
  days.forEach((day) => {
    const tasks = (openByDay && openByDay[day]) || [];
    loads.set(day, tasks.reduce((sum, task) => sum + remainingSeconds(task, calibration), 0));
  });
  return loads;
}

/**
 * Best day for `seconds` more work. With a known capacity: the earliest day
 * that still fits ("fits"); otherwise, or if nothing fits, the lightest day
 * ("lightest"). Ties go to the earlier day, so the result is deterministic.
 */
export function suggestDay({ loads, todayKey, capacitySeconds = null, seconds = 0, days: allowed = null }) {
  const days = (allowed || Array.from(loads.keys())).filter((day) => loads.has(day)).sort();
  if (!days.length) return null;
  const currentWeek = isoDate(startOfWeek(parseISODate(todayKey)));
  const withReason = (day, reason) => ({
    day,
    reason,
    nextWeek: isoDate(startOfWeek(parseISODate(day))) !== currentWeek,
  });

  if (Number.isFinite(capacitySeconds) && capacitySeconds > 0) {
    const fitting = days.find((day) => loads.get(day) + seconds <= capacitySeconds);
    if (fitting) return withReason(fitting, "fits");
  }
  let lightest = days[0];
  days.forEach((day) => {
    if (loads.get(day) < loads.get(lightest)) lightest = day;
  });
  return withReason(lightest, "lightest");
}

/**
 * Distributes all leftovers at once: important and large tasks first, every
 * placement adds to that day's load, so the suggestions shown per task are
 * exactly what "distribute all" applies. Returns one plan entry per task,
 * in the order of `leftovers`.
 */
export function planLeftovers(leftovers, { todayKey, openByDay = {}, calibration = null, capacitySeconds = null }) {
  if (!Array.isArray(leftovers) || !leftovers.length || !isISODate(todayKey)) return [];
  const loads = dayLoads(triageHorizon(todayKey), openByDay, calibration);
  const weekdays = candidateDays(todayKey, true);
  const anyDay = candidateDays(todayKey);
  const order = leftovers
    .map((task, index) => ({ task, index, seconds: remainingSeconds(task, calibration) }))
    .sort((a, b) => (PRIORITY_RANK[a.task.priority] ?? 1) - (PRIORITY_RANK[b.task.priority] ?? 1)
      || b.seconds - a.seconds
      || a.index - b.index);

  const plan = new Map();
  order.forEach(({ task, seconds }) => {
    let days = isWeekend(task.day) ? anyDay : weekdays;
    // Never suggest a day after the task's deadline; a passed deadline gets no suggestion.
    if (task.deadline) {
      days = days.filter((day) => day <= task.deadline);
      if (!days.length) days = anyDay.filter((day) => day <= task.deadline);
      if (!days.length) return;
    }
    const suggestion = suggestDay({ loads, todayKey, capacitySeconds, seconds, days });
    if (!suggestion) return;
    loads.set(suggestion.day, loads.get(suggestion.day) + seconds);
    plan.set(task.id, { id: task.id, ...suggestion, seconds });
  });
  return leftovers.map((task) => plan.get(task.id)).filter(Boolean);
}

/**
 * Patch for moving a task to `targetDay`. Leaving a past day for today or
 * later counts as one more deferral; planning inside the future does not.
 */
export function applyDeferral(task, targetDay, todayKey) {
  const deferrals = Math.max(0, Math.round(Number(task.deferrals) || 0));
  const wanders = isISODate(task.day) && isISODate(targetDay)
    && task.day < todayKey && targetDay >= todayKey && targetDay !== task.day;
  return { day: targetDay, deferrals: wanders ? Math.min(MAX_DEFERRALS, deferrals + 1) : deferrals };
}

export function isWanderer(task, threshold = WANDERER_THRESHOLD) {
  return Boolean(task) && isOpen(task) && (Number(task.deferrals) || 0) >= threshold;
}

/** Whole days since the task was created (local calendar), at least 0. */
export function wanderAgeDays(task, todayKey) {
  const created = Number(task && task.createdAt);
  if (!Number.isFinite(created) || !isISODate(todayKey)) return 0;
  return Math.max(0, daysBetween(parseISODate(todayKey), new Date(created)));
}
