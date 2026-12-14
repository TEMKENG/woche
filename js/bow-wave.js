import { isSettled } from "./state-model.js";
/**
 * @module bow-wave
 * @description Multi-week Bow-Wave Simulator & Wave-Breakers ("Mehrwochen-Bugwellen-Simulator").
 *
 * Models the next 21 days as a deterministic forward-overflow fluid queue:
 * flexible load that exceeds a day's real net capacity rolls into the next day
 * as a bow wave (`overflowMinutes`). When a multi-day congestion wave builds up,
 * `findWaveBreakers()` proposes up to 2 concrete flexible single tasks from the
 * congested zone that can be pulled forward into an earlier calm valley without
 * triggering fixed-time collisions or deadline domino ripples.
 *
 * Pure module: no DOM, no storage, no implicit clock, zero schema changes.
 */
import { isFixed } from "./calendar.js";
import { neededMinutes } from "./free-time.js";
import { isWeekend } from "./leftover-triage.js";
import { evaluateTaskPlacement, IMPACT_SEVERITY } from "./plan-impact.js";

/** Minimum peak overflow (minutes) to surface a bow-wave notice. */
export const BOW_WAVE_MIN_OVERFLOW_MIN = 30;
/** Minimum consecutive overflow days to surface a wave even with smaller peak. */
export const BOW_WAVE_MIN_STREAK_DAYS = 3;
/** Minimum calm valley slack (minutes) to qualify as a pull-forward target. */
export const VALLEY_MIN_SLACK_MIN = 20;

const PRIORITY_PULL_RANK = { low: 0, normal: 1, high: 2 };

/**
 * Computes net usable capacity for flexible tasks on a single day.
 * Falls back to free gap minutes when learned daily capacity is not yet available,
 * ensuring the simulator works immediately from Day 1.
 *
 * @param {object | undefined} stats - Day stats from `PlanningContext.dayStats`.
 * @param {number | null} capacityMinutes - Learned daily capacity in minutes, or `null`.
 * @returns {number} Net flexible capacity in minutes (>= 0).
 */
export function netFlexibleCapacity(stats, capacityMinutes) {
  if (!stats) return 0;
  const gap = Math.max(0, Number(stats.gapMinutes) || 0);
  const fixed = Math.max(0, Number(stats.fixedMinutes) || 0);
  if (Number.isFinite(capacityMinutes) && capacityMinutes > 0) {
    return Math.max(0, Math.min(gap, Math.max(0, capacityMinutes - fixed)));
  }
  return gap;
}

/**
 * Simulates a deterministic forward-overflow bow wave across `context.days`.
 *
 * For each day `t`:
 *   - `load = demand[t] + overflow[t - 1]`
 *   - `overflow[t] = max(0, load - capacity[t])`
 *   - `slack[t] = max(0, capacity[t] - load)`
 *
 * @param {object} context - Shared `PlanningContext` from `buildPlanningContext()`.
 * @param {object} [options={}] - Simulation parameters.
 * @param {number} [options.minOverflow=BOW_WAVE_MIN_OVERFLOW_MIN] - Peak threshold in minutes.
 * @param {number} [options.minStreak=BOW_WAVE_MIN_STREAK_DAYS] - Streak threshold in days.
 * @returns {{
 *   hasWave: boolean,
 *   peakOverflowMinutes: number,
 *   peakDay: string | null,
 *   waveStartDay: string | null,
 *   totalOverflowDays: number,
 *   maxStreak: number,
 *   dailyFlow: Array<{ day: string, capacity: number, demand: number, incoming: number, overflow: number, slack: number }>,
 * }} Bow-wave simulation result.
 */
export function simulateBowWave(context, {
  minOverflow = BOW_WAVE_MIN_OVERFLOW_MIN,
  minStreak = BOW_WAVE_MIN_STREAK_DAYS,
} = {}) {
  const days = context && Array.isArray(context.days) ? context.days : [];
  const dailyFlow = [];
  let overflow = 0;
  let peakOverflowMinutes = 0;
  let peakDay = null;
  let waveStartDay = null;
  let totalOverflowDays = 0;
  let streak = 0;
  let maxStreak = 0;

  for (const day of days) {
    const stats = context.dayStats && context.dayStats.get(day);
    const capacity = Math.round(netFlexibleCapacity(stats, context.capacityMinutes));
    const demand = Math.round(Math.max(0, Number(stats && stats.plannedAllFlexMinutes) || 0));
    const incoming = overflow;
    const load = demand + incoming;
    const nextOverflow = Math.max(0, load - capacity);
    const slack = Math.max(0, capacity - load);

    dailyFlow.push({ day, capacity, demand, incoming, overflow: nextOverflow, slack });

    if (nextOverflow > 0) {
      totalOverflowDays += 1;
      streak += 1;
      if (streak > maxStreak) maxStreak = streak;
      if (!waveStartDay) waveStartDay = day;
      if (nextOverflow > peakOverflowMinutes) {
        peakOverflowMinutes = nextOverflow;
        peakDay = day;
      }
    } else {
      streak = 0;
    }
    overflow = nextOverflow;
  }

  const hasWave = peakOverflowMinutes >= minOverflow || maxStreak >= minStreak;
  return {
    hasWave,
    peakOverflowMinutes,
    peakDay,
    waveStartDay,
    totalOverflowDays,
    maxStreak,
    dailyFlow,
  };
}

/**
 * Computes the sum of daily overflow minutes across a flow array.
 *
 * @param {Array<{ overflow: number }>} flow - Daily flow entries.
 * @returns {number} Total overflow area (minute-days).
 */
function totalOverflowArea(flow) {
  return flow.reduce((sum, entry) => sum + entry.overflow, 0);
}

/**
 * Re-simulates overflow area when moving `minutes` from `fromDay` to `toDay`.
 *
 * @param {Array<{ day: string, capacity: number, demand: number }>} baseFlow - Baseline flow.
 * @param {string} fromDay - Source ISO date.
 * @param {string} toDay - Target ISO date.
 * @param {number} minutes - Task duration in minutes.
 * @returns {{ area: number, peak: number }} Resulting overflow area and peak.
 */
function simulateMove(baseFlow, fromDay, toDay, minutes) {
  let overflow = 0;
  let area = 0;
  let peak = 0;
  for (const entry of baseFlow) {
    let demand = entry.demand;
    if (entry.day === fromDay) demand = Math.max(0, demand - minutes);
    if (entry.day === toDay) demand += minutes;
    const next = Math.max(0, demand + overflow - entry.capacity);
    area += next;
    if (next > peak) peak = next;
    overflow = next;
  }
  return { area, peak };
}

/**
 * Finds up to `maxSuggestions` flexible single tasks in the congested bow-wave zone
 * that can safely be pulled forward into an earlier calm valley without creating
 * fixed-time conflicts or deadline domino ripples.
 *
 * @param {object} context - Shared `PlanningContext`.
 * @param {object} wave - Output from `simulateBowWave(context)`.
 * @param {object} [options={}] - Search options.
 * @param {number} [options.maxSuggestions=2] - Maximum number of wave-breaker suggestions.
 * @returns {Array<{
 *   task: object,
 *   fromDay: string,
 *   toDay: string,
 *   minutes: number,
 *   savedOverflowMinutes: number,
 *   peakAfterMinutes: number,
 * }>} Ranked wave-breaker pull-forward suggestions.
 */
export function findWaveBreakers(context, wave, { maxSuggestions = 2 } = {}) {
  if (!context || !wave || !wave.hasWave || !wave.waveStartDay) return [];

  const flow = wave.dailyFlow;
  const baseArea = totalOverflowArea(flow);
  if (baseArea <= 0) return [];

  // Identify congested days (where overflow is present) and earlier calm valleys.
  const congestedDays = flow.filter((d) => d.overflow > 0).map((d) => d.day);
  if (!congestedDays.length) return [];

  const valleyDays = flow.filter((d) => d.day < congestedDays[congestedDays.length - 1] && d.slack >= VALLEY_MIN_SLACK_MIN);
  if (!valleyDays.length) return [];

  // Collect movable flexible single tasks from congested days (never fixed, never series occurrences).
  const candidates = [];
  for (const day of congestedDays) {
    const dayTasks = (context.byDay && context.byDay.get(day)) || [];
    for (const task of dayTasks) {
      if (!task || isSettled(task) || isFixed(task) || task.isOccurrence || task.seriesId || task.repeat) continue;
      const minutes = Math.round(neededMinutes(task, context.calibration));
      if (minutes <= 0) continue;
      candidates.push({ task, fromDay: day, minutes });
    }
  }

  // Prefer lower-priority, medium-to-large movable tasks first.
  candidates.sort((a, b) => {
    const prA = PRIORITY_PULL_RANK[a.task.priority] ?? 1;
    const prB = PRIORITY_PULL_RANK[b.task.priority] ?? 1;
    if (prA !== prB) return prA - prB;
    return b.minutes - a.minutes;
  });

  const suggestions = [];
  const usedTaskIds = new Set();
  const remainingSlack = new Map(valleyDays.map((v) => [v.day, v.slack]));

  for (const cand of candidates) {
    if (suggestions.length >= maxSuggestions) break;
    if (usedTaskIds.has(cand.task.id)) continue;

    const preferWeekend = isWeekend(cand.fromDay);
    const eligibleValleys = valleyDays
      .filter((v) => v.day < cand.fromDay && (remainingSlack.get(v.day) || 0) >= cand.minutes)
      .sort((a, b) => {
        // Keep weekday tasks on weekdays and weekend tasks on weekends when possible.
        const matchA = isWeekend(a.day) === preferWeekend ? 0 : 1;
        const matchB = isWeekend(b.day) === preferWeekend ? 0 : 1;
        if (matchA !== matchB) return matchA - matchB;
        return a.day.localeCompare(b.day);
      });

    for (const valley of eligibleValleys) {
      const impact = evaluateTaskPlacement(context, {
        ...cand.task,
        day: valley.day,
      });
      if (!impact) continue;
      const safeSeverity = impact.severity === IMPACT_SEVERITY.ok || impact.severity === IMPACT_SEVERITY.tight;
      const noRipple = !impact.deadlineRipples || impact.deadlineRipples.length === 0;
      if (!safeSeverity || !noRipple) continue;

      const sim = simulateMove(flow, cand.fromDay, valley.day, cand.minutes);
      const savedOverflowMinutes = Math.max(0, wave.peakOverflowMinutes - sim.peak);
      if (sim.area < baseArea) {
        suggestions.push({
          task: cand.task,
          fromDay: cand.fromDay,
          toDay: valley.day,
          minutes: cand.minutes,
          savedOverflowMinutes: Math.max(savedOverflowMinutes, Math.min(cand.minutes, wave.peakOverflowMinutes)),
          peakAfterMinutes: sim.peak,
        });
        usedTaskIds.add(cand.task.id);
        remainingSlack.set(valley.day, (remainingSlack.get(valley.day) || 0) - cand.minutes);
        break;
      }
    }
  }

  return suggestions;
}
