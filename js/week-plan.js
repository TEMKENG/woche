/**
 * @module week-plan
 * @description Pure domain logic for the "Wochenfahrplan" ("Woche durchplanen").
 *
 * Proposes a realistic redistribution of open, single, flexible tasks across
 * the remaining days of the visible week based on real free gap minutes from
 * `planningContext`, respecting deadlines and priorities. Only proposes day
 * changes (`task.day`), never fixed start times.
 *
 * Pure module: no DOM access, no storage access.
 */
import { isCancelled, isOpen } from "./state-model.js";
import { neededMinutes } from "./free-time.js";
import { statsForDay } from "./plan-impact.js";

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function taskNeed(task, planningContext) {
  const cal = planningContext && planningContext.calibration ? planningContext.calibration : null;
  return Math.max(5, Math.round(neededMinutes(task, cal)));
}

function dayAvailableMinutes(dayKey, planningContext) {
  if (!planningContext) return 180;
  const stats = planningContext && planningContext.statsByDay ? statsForDay(planningContext, dayKey) : null;
  if (stats && Number.isFinite(stats.gapMinutes)) {
    const cap = Number.isFinite(planningContext.capacityMinutes)
      ? Math.max(0, planningContext.capacityMinutes - (stats.fixedMinutes || 0))
      : stats.gapMinutes;
    return Math.max(0, Math.round(Math.min(stats.gapMinutes, cap)));
  }
  if (Number.isFinite(planningContext.capacityMinutes)) {
    return Math.max(0, Math.round(planningContext.capacityMinutes));
  }
  return 180;
}

/**
 * Computes a deterministic week schedule proposal across `weekDays`.
 *
 * @param {object} input - Planning input.
 * @param {Array<object>} input.tasks - All tasks in state.
 * @param {Array<string>} input.weekDays - ISO date strings (YYYY-MM-DD) for the visible week.
 * @param {string} input.todayKey - Local today ISO date string.
 * @param {object} [input.planningContext] - Shared `buildPlanningContext()` output.
 * @returns {{ moves: Array<object>, unplaced: Array<object>, keptCount: number, totalFlexible: number }} Proposal.
 */
export function buildWeekPlan({ tasks = [], weekDays = [], todayKey, planningContext = null }) {
  const days = (Array.isArray(weekDays) ? weekDays : []).filter((d) => typeof d === "string").sort();
  const targetDays = days.filter((d) => !todayKey || d >= todayKey);
  if (!targetDays.length) {
    return { moves: [], unplaced: [], keptCount: 0, totalFlexible: 0 };
  }

  const weekSet = new Set(days);
  const weekEnd = targetDays[targetDays.length - 1];

  const remaining = new Map(targetDays.map((day) => [day, dayAvailableMinutes(day, planningContext)]));
  const initialLoad = new Map();

  const flexible = (Array.isArray(tasks) ? tasks : []).filter((task) => (
    task
    && isOpen(task)
    && !isCancelled(task)
    && !task.time
    && !task.repeat
    && !task.seriesId
    && task.day
    && weekSet.has(task.day)
  ));

  flexible.forEach((task) => {
    const need = taskNeed(task, planningContext);
    initialLoad.set(task.day, (initialLoad.get(task.day) || 0) + need);
  });

  const overloadedDays = new Set();
  targetDays.forEach((day) => {
    if ((initialLoad.get(day) || 0) > (remaining.get(day) || 0)) {
      overloadedDays.add(day);
    }
  });

  const sorted = flexible.slice().sort((a, b) => {
    const aHas = Boolean(a.deadline);
    const bHas = Boolean(b.deadline);
    if (aHas !== bHas) return aHas ? -1 : 1;
    if (aHas && bHas && a.deadline !== b.deadline) return a.deadline.localeCompare(b.deadline);
    const pDiff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
    if (pDiff !== 0) return pDiff;
    if (a.day !== b.day) return a.day.localeCompare(b.day);
    return String(a.id).localeCompare(String(b.id));
  });

  const moves = [];
  const unplaced = [];
  let keptCount = 0;

  sorted.forEach((task) => {
    const need = taskNeed(task, planningContext);
    const maxDay = task.deadline && task.deadline < weekEnd ? task.deadline : weekEnd;
    const candidates = targetDays.filter((day) => day <= maxDay && (remaining.get(day) || 0) >= need);
    const isOverdue = Boolean(todayKey && task.day < todayKey);
    const currentDayOverloaded = overloadedDays.has(task.day);
    const canStay = !isOverdue && remaining.has(task.day) && (remaining.get(task.day) || 0) >= need;

    let chosen = null;
    if (canStay && !currentDayOverloaded) {
      chosen = task.day;
    } else if (candidates.length > 0) {
      chosen = canStay && !task.deadline ? task.day : candidates[0];
    }

    if (!chosen) {
      unplaced.push({
        task,
        needMinutes: need,
        reason: task.deadline ? "Bis zur Frist kein freies Fenster" : "Keine freie Kapazität mehr in dieser Woche",
      });
      return;
    }

    remaining.set(chosen, Math.max(0, (remaining.get(chosen) || 0) - need));
    if (chosen === task.day) {
      keptCount += 1;
      return;
    }

    let reason = "Vorziehen in freie Lücke";
    if (isOverdue) reason = "Liegengebliebenes einplanen";
    else if (currentDayOverloaded) reason = "Überbuchten Tag entlasten";
    else if (task.deadline && chosen < task.day) reason = "Frist sicher einhalten";

    moves.push({ task, fromDay: task.day, toDay: chosen, needMinutes: need, reason });
  });

  return { moves, unplaced, keptCount, totalFlexible: flexible.length };
}
