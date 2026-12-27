/**
 * @module goal-runway
 * @description Deterministic Goal Runway & Unplanned-Backlog Allocator
 * ("Ziel-Flugbahn & Sehendes Vorrats-Einplanen").
 *
 * Bridges the gap between long-term goals (`goals.js`), unscheduled
 * goal/idea tasks (`day: null`), real tracked work (`sessions`), and the
 * shared 21-day `PlanningContext` (`plan-impact.js` / `bow-wave.js`).
 *
 * - Computes time-weighted progress (`spent` vs. calibrated remaining minutes).
 * - Evaluates whether active goals with `targetDate` fit into real remaining
 *   net capacity using Earliest-Target-Date-First (EDF) without double-counting
 *   tasks already scheduled on days up to `targetDate`.
 * - Beyond the 21-day `PlanningContext` horizon, extrapolates weekly capacity
 *   transparently (`extrapolated: true`) instead of faking minute precision.
 * - Proposes conflict-free target days (`suggestBestAlternative`) for the next
 *   prioritized unscheduled task (`day: null`) of a goal or idea.
 *
 * Pure module: no DOM access, no storage access, no implicit clock.
 */
import { daysBetween, isISODate, parseISODate } from "./date-utils.js";
import { neededMinutes } from "./free-time.js";
import { goalDescendants, goalsFromIdeas, goalTasks, isGoal, isPlainIdea } from "./goals.js";
import { ideaTasks } from "./ideas.js";
import { netFlexibleCapacity } from "./bow-wave.js";
import { suggestBestAlternative } from "./plan-impact.js";

export const RUNWAY_STATUS = {
  achieved: "achieved",
  onTrack: "on-track",
  tight: "tight",
  overrun: "overrun",
  past: "past",
  noTarget: "no-target",
};

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function taskNeedMinutes(task, calibration) {
  return Math.max(1, Math.round(neededMinutes({ ...task, spent: Number(task.spent) || 0 }, calibration)));
}

function pickNextUnscheduledCandidate(openTasks) {
  const unplanned = openTasks.filter((t) => !isISODate(t.day) && !t.repeat && !t.seriesId);
  if (!unplanned.length) return null;
  unplanned.sort((a, b) => (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1)
    || (Number(a.estimate) || 30) - (Number(b.estimate) || 30)
    || (a.createdAt || 0) - (b.createdAt || 0));
  return unplanned[0];
}

function suggestDayForUnscheduled(task, context, targetDate = null) {
  if (!task || !context || !Array.isArray(context.days) || !context.days.length) return null;
  const draft = { ...task, day: context.todayKey };
  const effectiveDeadline = !task.repeat && isISODate(task.deadline)
    ? task.deadline
    : (isISODate(targetDate) ? targetDate : null);
  return suggestBestAlternative(context, draft, {
    targetDate,
    deadline: effectiveDeadline,
    sourceDay: context.todayKey,
  });
}

function buildSlackMap(context) {
  const slackByDay = new Map();
  const days = context && Array.isArray(context.days) ? context.days : [];
  for (const day of days) {
    const stats = context.dayStats && context.dayStats.get(day);
    const cap = Math.round(netFlexibleCapacity(stats, context.capacityMinutes));
    const planned = Math.round(Math.max(0, Number(stats && stats.plannedAllFlexMinutes) || 0));
    slackByDay.set(day, Math.max(0, cap - planned));
  }
  return slackByDay;
}

function consumeDailySlack(slackByDay, days, maxDay, neededMinutesCount) {
  let availableBefore = 0;
  for (const day of days) {
    if (day > maxDay) break;
    availableBefore += slackByDay.get(day) || 0;
  }
  let toConsume = Math.min(availableBefore, Math.max(0, neededMinutesCount));
  for (const day of days) {
    if (day > maxDay || toConsume <= 0) break;
    const free = slackByDay.get(day) || 0;
    const take = Math.min(free, toConsume);
    if (take > 0) {
      slackByDay.set(day, free - take);
      toConsume -= take;
    }
  }
  return availableBefore;
}

function summarizeBaseMetrics(goal, tasks, context, goals = null) {
  const calibration = context ? context.calibration : null;
  const descendants = Array.isArray(goals) ? goalDescendants(goal.id, goals) : [];
  let open;
  let done;
  let all;
  if (descendants.length > 0 && Array.isArray(tasks)) {
    const ids = new Set([goal.id, ...descendants.map((g) => g.id)]);
    all = tasks.filter((t) => t && !t.cancelledAt && ids.has(t.goalId));
    open = all.filter((t) => !t.done);
    done = all.filter((t) => t.done);
  } else {
    ({ open, done, all } = goalTasks(goal.id, tasks));
  }
  const spentMinutes = Math.round(all.reduce((sum, t) => sum + (Number(t.spent) || 0), 0) / 60);

  let scheduledMinutes = 0;
  let unplannedMinutes = 0;
  let afterTargetMinutes = 0;
  const hasTarget = isISODate(goal.targetDate);

  open.forEach((task) => {
    const need = taskNeedMinutes(task, calibration);
    if (!isISODate(task.day)) {
      unplannedMinutes += need;
    } else {
      scheduledMinutes += need;
      if (hasTarget && task.day > goal.targetDate) {
        afterTargetMinutes += need;
      }
    }
  });

  const remainingMinutes = scheduledMinutes + unplannedMinutes;
  const totalMinutes = spentMinutes + remainingMinutes;
  const timePercent = totalMinutes > 0
    ? Math.round((spentMinutes / totalMinutes) * 100)
    : (done.length > 0 && open.length === 0 ? 100 : 0);

  const unplannedCount = open.filter((t) => !isISODate(t.day)).length;
  const nextCandidate = pickNextUnscheduledCandidate(open);
  const suggestedMove = nextCandidate && context
    ? suggestDayForUnscheduled(nextCandidate, context, goal.targetDate || null)
    : null;

  return {
    goalId: goal.id,
    openCount: open.length,
    doneCount: done.length,
    unplannedCount,
    spentMinutes,
    scheduledMinutes,
    unplannedMinutes,
    afterTargetMinutes,
    remainingMinutes,
    timePercent,
    nextCandidate,
    suggestedMove,
  };
}

/**
 * Evaluates a single goal in isolation against the given `PlanningContext`.
 */
export function evaluateGoalRunway(goal, tasks, context, goals = null) {
  if (!isGoal(goal)) return null;
  const base = summarizeBaseMetrics(goal, tasks, context, goals);
  const todayKey = context && isISODate(context.todayKey) ? context.todayKey : null;
  const days = context && Array.isArray(context.days) ? context.days : [];
  const horizonEnd = days.length ? days[days.length - 1] : null;
  const targetDate = isISODate(goal.targetDate) ? goal.targetDate : null;

  if (base.openCount === 0 && base.doneCount > 0) {
    return {
      ...base,
      targetDate,
      status: RUNWAY_STATUS.achieved,
      extrapolated: false,
      reserveMinutes: 0,
      shortfallMinutes: 0,
      requiredMinutesPerWeek: 0,
      daysLeft: targetDate && todayKey ? daysBetween(parseISODate(targetDate), parseISODate(todayKey)) : null,
    };
  }

  if (!targetDate || !todayKey || (goal.goalStatus || "active") !== "active") {
    return {
      ...base,
      targetDate,
      status: RUNWAY_STATUS.noTarget,
      extrapolated: false,
      reserveMinutes: null,
      shortfallMinutes: 0,
      requiredMinutesPerWeek: 0,
      daysLeft: null,
    };
  }

  const daysLeft = daysBetween(parseISODate(targetDate), parseISODate(todayKey));
  if (daysLeft < 0) {
    return {
      ...base,
      targetDate,
      status: RUNWAY_STATUS.past,
      extrapolated: false,
      reserveMinutes: null,
      shortfallMinutes: base.remainingMinutes,
      requiredMinutesPerWeek: 0,
      daysLeft,
    };
  }

  const slackByDay = buildSlackMap(context);
  const demandOutsideTarget = base.unplannedMinutes + base.afterTargetMinutes;

  if (horizonEnd && targetDate <= horizonEnd) {
    const available = consumeDailySlack(slackByDay, days, targetDate, demandOutsideTarget);
    const shortfallMinutes = Math.max(0, demandOutsideTarget - available);
    const reserveMinutes = available - demandOutsideTarget;
    const tightThreshold = Math.max(30, Math.round(demandOutsideTarget * 0.25));
    let status = RUNWAY_STATUS.onTrack;
    if (shortfallMinutes > 0) status = RUNWAY_STATUS.overrun;
    else if (demandOutsideTarget > 0 && reserveMinutes < tightThreshold) status = RUNWAY_STATUS.tight;

    const weeksLeft = Math.max(1 / 7, (daysLeft + 1) / 7);
    return {
      ...base,
      targetDate,
      status,
      extrapolated: false,
      reserveMinutes,
      shortfallMinutes,
      requiredMinutesPerWeek: Math.round(base.remainingMinutes / weeksLeft),
      daysLeft,
    };
  }

  const weeksLeft = Math.max(1, (daysLeft + 1) / 7);
  const requiredMinutesPerWeek = Math.round(base.remainingMinutes / weeksLeft);
  const totalHorizonSlack = Array.from(slackByDay.values()).reduce((sum, v) => sum + v, 0);
  const weeklySlack = days.length ? Math.round((totalHorizonSlack / days.length) * 7) : 0;

  let status = RUNWAY_STATUS.onTrack;
  if (weeklySlack <= 0 && base.unplannedMinutes > 0) status = RUNWAY_STATUS.overrun;
  else if (weeklySlack > 0 && requiredMinutesPerWeek > weeklySlack) status = RUNWAY_STATUS.overrun;
  else if (weeklySlack > 0 && requiredMinutesPerWeek > weeklySlack * 0.75) status = RUNWAY_STATUS.tight;

  return {
    ...base,
    targetDate,
    status,
    extrapolated: true,
    reserveMinutes: Math.max(0, weeklySlack - requiredMinutesPerWeek),
    shortfallMinutes: Math.max(0, requiredMinutesPerWeek - weeklySlack),
    requiredMinutesPerWeek,
    weeklySlack,
    daysLeft,
  };
}

/**
 * Evaluates all goals jointly using Earliest-Target-Date-First (EDF) capacity
 * allocation so competing active goals do not double-spend the same free hours.
 *
 * @param {Array<object>} ideas - Full `state.ideas` array.
 * @param {Array<object>} tasks - Full `state.tasks` array.
 * @param {object} context - Shared `PlanningContext`.
 * @returns {{ byGoalId: Map<string, object>, competingOverrunCount: number }}
 */
export function evaluateAllGoalsRunway(ideas, tasks, context) {
  const byGoalId = new Map();
  const goals = goalsFromIdeas(ideas);
  if (!goals.length) return { byGoalId, competingOverrunCount: 0 };

  const todayKey = context && isISODate(context.todayKey) ? context.todayKey : null;
  const days = context && Array.isArray(context.days) ? context.days : [];
  const horizonEnd = days.length ? days[days.length - 1] : null;
  const slackByDay = buildSlackMap(context);
  const totalHorizonSlack = Array.from(slackByDay.values()).reduce((sum, v) => sum + v, 0);
  const baseWeeklySlack = days.length ? (totalHorizonSlack / days.length) * 7 : 0;
  let claimedWeeklySlack = 0;

  const activeTargeted = goals
    .filter((g) => (g.goalStatus || "active") === "active" && isISODate(g.targetDate) && (!todayKey || g.targetDate >= todayKey))
    .slice()
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate) || (a.createdAt || 0) - (b.createdAt || 0));

  const handled = new Set();
  let competingOverrunCount = 0;

  for (const goal of activeTargeted) {
    const base = summarizeBaseMetrics(goal, tasks, context, goals);
    const daysLeft = todayKey ? daysBetween(parseISODate(goal.targetDate), parseISODate(todayKey)) : null;
    handled.add(goal.id);

    if (base.openCount === 0 && base.doneCount > 0) {
      byGoalId.set(goal.id, {
        ...base,
        targetDate: goal.targetDate,
        status: RUNWAY_STATUS.achieved,
        extrapolated: false,
        reserveMinutes: 0,
        shortfallMinutes: 0,
        requiredMinutesPerWeek: 0,
        daysLeft,
      });
      continue;
    }

    const demandOutsideTarget = base.unplannedMinutes + base.afterTargetMinutes;
    if (horizonEnd && goal.targetDate <= horizonEnd) {
      const available = consumeDailySlack(slackByDay, days, goal.targetDate, demandOutsideTarget);
      const shortfallMinutes = Math.max(0, demandOutsideTarget - available);
      const reserveMinutes = available - demandOutsideTarget;
      const tightThreshold = Math.max(30, Math.round(demandOutsideTarget * 0.25));
      let status = RUNWAY_STATUS.onTrack;
      if (shortfallMinutes > 0) {
        status = RUNWAY_STATUS.overrun;
        competingOverrunCount += 1;
      } else if (demandOutsideTarget > 0 && reserveMinutes < tightThreshold) {
        status = RUNWAY_STATUS.tight;
      }

      const weeksLeft = Math.max(1 / 7, ((daysLeft ?? 0) + 1) / 7);
      claimedWeeklySlack += demandOutsideTarget / weeksLeft;
      byGoalId.set(goal.id, {
        ...base,
        targetDate: goal.targetDate,
        status,
        extrapolated: false,
        reserveMinutes,
        shortfallMinutes,
        requiredMinutesPerWeek: Math.round(base.remainingMinutes / weeksLeft),
        daysLeft,
      });
    } else {
      const weeksLeft = Math.max(1, ((daysLeft ?? 21) + 1) / 7);
      const requiredMinutesPerWeek = Math.round(base.remainingMinutes / weeksLeft);
      const availableWeekly = Math.max(0, Math.round(baseWeeklySlack - claimedWeeklySlack));
      let status = RUNWAY_STATUS.onTrack;
      if (availableWeekly <= 0 && base.unplannedMinutes > 0) status = RUNWAY_STATUS.overrun;
      else if (availableWeekly > 0 && requiredMinutesPerWeek > availableWeekly) status = RUNWAY_STATUS.overrun;
      else if (availableWeekly > 0 && requiredMinutesPerWeek > availableWeekly * 0.75) status = RUNWAY_STATUS.tight;

      if (status === RUNWAY_STATUS.overrun) competingOverrunCount += 1;
      claimedWeeklySlack += Math.min(availableWeekly, base.unplannedMinutes / weeksLeft);
      byGoalId.set(goal.id, {
        ...base,
        targetDate: goal.targetDate,
        status,
        extrapolated: true,
        reserveMinutes: Math.max(0, availableWeekly - requiredMinutesPerWeek),
        shortfallMinutes: Math.max(0, requiredMinutesPerWeek - availableWeekly),
        requiredMinutesPerWeek,
        weeklySlack: availableWeekly,
        daysLeft,
      });
    }
  }

  for (const goal of goals) {
    if (handled.has(goal.id)) continue;
    byGoalId.set(goal.id, evaluateGoalRunway(goal, tasks, context, goals));
  }

  return { byGoalId, competingOverrunCount };
}

/**
 * Collects all open unscheduled tasks (`day === null`) linked to an active/paused
 * goal or an open/archived idea, sorted by target urgency & priority, and attaches
 * a conflict-free `PlanningContext` day recommendation (`suggestion`).
 *
 * @param {Array<object>} tasks - Full `state.tasks` array.
 * @param {Array<object>} ideas - Full `state.ideas` array.
 * @param {object} context - Shared `PlanningContext`.
 * @returns {Array<object>} Unscheduled pool items ready for quick scheduling.
 */
export function collectUnscheduledPool(tasks, ideas, context) {
  if (!Array.isArray(tasks) || !Array.isArray(ideas)) return [];
  const calibration = context ? context.calibration : null;
  const goalMap = new Map(goalsFromIdeas(ideas).map((g) => [g.id, g]));
  const ideaMap = new Map(ideas.filter(isPlainIdea).map((i) => [i.id, i]));
  const items = [];

  for (const task of tasks) {
    if (!task || task.done || task.repeat || task.seriesId || isISODate(task.day)) continue;
    const goal = task.goalId ? goalMap.get(task.goalId) : null;
    const idea = !goal && task.ideaId ? ideaMap.get(task.ideaId) : null;
    if (!goal && !idea) continue;
    if (goal && (goal.goalStatus === "archived" || goal.goalStatus === "achieved")) continue;

    const targetDate = goal && isISODate(goal.targetDate) ? goal.targetDate : null;
    const needMinutes = taskNeedMinutes(task, calibration);
    const suggestion = context ? suggestDayForUnscheduled(task, context, targetDate) : null;

    items.push({
      task,
      parentKind: goal ? "goal" : "idea",
      parentId: goal ? goal.id : idea.id,
      parentTitle: goal ? goal.title : idea.title,
      targetDate,
      needMinutes,
      suggestion,
    });
  }

  items.sort((a, b) => {
    if (a.targetDate && b.targetDate && a.targetDate !== b.targetDate) {
      return a.targetDate.localeCompare(b.targetDate);
    }
    if (a.targetDate && !b.targetDate) return -1;
    if (!a.targetDate && b.targetDate) return 1;
    const pDiff = (PRIORITY_RANK[a.task.priority] ?? 1) - (PRIORITY_RANK[b.task.priority] ?? 1);
    if (pDiff !== 0) return pDiff;
    return (a.task.createdAt || 0) - (b.task.createdAt || 0);
  });

  return items;
}

/**
 * Helper for computing open/done linked tasks of an idea for pool/runway summaries.
 */
export function summarizeIdeaPool(ideaId, tasks, context) {
  if (!ideaId) return null;
  const { open, done } = ideaTasks(ideaId, tasks);
  const calibration = context ? context.calibration : null;
  const unplanned = open.filter((t) => !isISODate(t.day));
  const remainingMinutes = open.reduce((sum, t) => sum + taskNeedMinutes(t, calibration), 0);
  return {
    openCount: open.length,
    doneCount: done.length,
    unplannedCount: unplanned.length,
    remainingMinutes,
  };
}
