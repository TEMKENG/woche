import { isCancelled } from "./state-model.js";
import { addDays, isISODate, isoDate, parseISODate } from "./date-utils.js";
import { clamp } from "./utils.js";

/* ==========================================================================
   insights.js — "Wochen-Wetter"
   Pure functions without DOM access. They learn the user's personal
   estimation factor from completed, timed tasks and run a deterministic
   Monte-Carlo forecast for the open tasks of a week.
   Nothing here is persisted: all values are derived from state.tasks.
   ========================================================================== */

export const MIN_SAMPLES = 5;
export const MIN_CATEGORY_SAMPLES = 3;
export const MIN_CAPACITY_DAYS = 5;
export const SIMULATION_RUNS = 400;

const MIN_TRACKED_SECONDS = 60;
const RATIO_MIN = 0.2;
const RATIO_MAX = 5;
const CAPACITY_LOOKBACK_DAYS = 56;
const CAPACITY_PERCENTILE = 0.75;
const MIN_REMAINING_SHARE = 0.1;

export function median(values) {
  return percentile(values, 0.5);
}

export function percentile(values, share) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const position = clamp(share, 0, 1) * (sorted.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + ((sorted[upper] - sorted[lower]) * (position - lower));
}

/** Completed entries for one-off tasks and for every done occurrence of a series. */
export function completedEntries(tasks) {
  const entries = [];
  (Array.isArray(tasks) ? tasks : []).forEach((task) => {
    if (!task || isCancelled(task) || !(Number(task.estimate) > 0)) return;
    if (task.repeat && task.repeat.occurrences) {
      Object.entries(task.repeat.occurrences).forEach(([key, occurrence]) => {
        if (!occurrence || !occurrence.done || !isISODate(key)) return;
        // A completed occurrence keeps the values it had when it was done,
        // so editing the series later does not rewrite the calibration.
        const own = (field) => occurrence[field] ?? (occurrence.snapshot && occurrence.snapshot[field]) ?? task[field];
        const day = isISODate(occurrence.day) ? occurrence.day : key;
        entries.push({ category: own("category"), estimate: Number(own("estimate")), spent: Number(occurrence.spent) || 0, day });
      });
      return;
    }
    if (task.done && isISODate(task.day)) {
      entries.push({ category: task.category, estimate: Number(task.estimate), spent: Number(task.spent) || 0, day: task.day });
    }
  });
  return entries;
}

/** Ratios actual/estimate of completed tasks that were really timed. Untimed tasks say nothing about duration. */
export function collectSamples(tasks, entries = completedEntries(tasks)) {
  const global = [];
  const byCategory = {};
  entries.forEach((entry) => {
    if (entry.spent < MIN_TRACKED_SECONDS) return;
    const ratio = clamp(entry.spent / (entry.estimate * 60), RATIO_MIN, RATIO_MAX);
    global.push(ratio);
    if (!byCategory[entry.category]) byCategory[entry.category] = [];
    byCategory[entry.category].push(ratio);
  });
  return { global, byCategory };
}

/** `entries` (optional) are completedEntries(tasks), when the caller already has them. */
export function buildCalibration(tasks, entries) {
  const samples = collectSamples(tasks, entries);
  const ready = samples.global.length >= MIN_SAMPLES;
  const categories = {};
  Object.entries(samples.byCategory).forEach(([category, ratios]) => {
    if (ratios.length >= MIN_CATEGORY_SAMPLES) {
      categories[category] = { factor: median(ratios), count: ratios.length };
    }
  });
  return {
    ready,
    sampleCount: samples.global.length,
    minSamples: MIN_SAMPLES,
    globalFactor: ready ? median(samples.global) : null,
    categories,
    samples,
  };
}

/** Best available factor for a category: its own (enough samples) or the overall one. */
export function factorFor(calibration, category) {
  if (!calibration || !calibration.ready) return null;
  const own = calibration.categories[category];
  if (own) return { factor: own.factor, count: own.count, scope: "category" };
  return { factor: calibration.globalFactor, count: calibration.sampleCount, scope: "global" };
}

function ratioPool(calibration, category) {
  const own = calibration.samples.byCategory[category];
  return own && own.length >= MIN_CATEGORY_SAMPLES ? own : calibration.samples.global;
}

/**
 * Realistic daily capacity: what a good day (75th percentile) of completed
 * work looked like during the last eight weeks before today.
 */
export function dailyCapacity(tasks, todayKey, sessions, entries) {
  if (!isISODate(todayKey)) return null;
  const completed = () => entries || completedEntries(tasks);
  const earliest = isoDate(addDays(parseISODate(todayKey), -CAPACITY_LOOKBACK_DAYS));
  const perDay = new Map();
  const add = (day, seconds) => {
    if (day >= todayKey || day < earliest || !(seconds > 0)) return;
    perDay.set(day, (perDay.get(day) || 0) + seconds);
  };
  if (Array.isArray(sessions)) {
    // Bookings carry the day the work really happened (timer or manual).
    const excluded = new Set();
    (tasks || []).forEach((task) => {
      if (isCancelled(task)) excluded.add(task.id);
      Object.entries(task.repeat?.occurrences || {}).forEach(([day, record]) => {
        if (record.skipped) excluded.add(`${task.id}~${day}`);
      });
    });
    sessions.forEach((entry) => {
      if (!excluded.has(entry.taskId)) add(entry.date, Number(entry.seconds) || 0);
    });
    completed().forEach((entry) => {
      if (entry.spent === 0) add(entry.day, entry.estimate * 60);
    });
  } else {
    completed().forEach((entry) => {
      add(entry.day, entry.spent > 0 ? entry.spent : entry.estimate * 60);
    });
  }
  const values = Array.from(perDay.values()).filter((value) => value > 0);
  if (values.length < MIN_CAPACITY_DAYS) return null;
  return { seconds: percentile(values, CAPACITY_PERCENTILE), days: values.length };
}

export function seedFromString(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Small deterministic PRNG (mulberry32) so a forecast never flickers between renders. */
export function createRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let result = Math.imul(value ^ (value >>> 15), 1 | value);
    result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function weatherFor(probability) {
  if (probability === null || probability === undefined) return null;
  if (probability >= 0.75) return "clear";
  if (probability >= 0.4) return "mixed";
  return "storm";
}

/**
 * Forecast for one week.
 * @param {object} input
 * @param {string[]} input.days        seven ISO dates (Mon–Sun)
 * @param {Object<string, Array<{id:string, category:string, estimate:number, spent:number}>>} input.openByDay
 * @param {string} input.todayKey      ISO date of today
 * @param {object} input.calibration   result of buildCalibration
 * @param {{seconds:number}|null} input.capacity result of dailyCapacity
 */
export function forecastWeek({ days, openByDay, todayKey, calibration, capacity, runs = SIMULATION_RUNS }) {
  const activeDays = days.filter((day) => day >= todayKey);
  const base = {
    sampleCount: calibration ? calibration.sampleCount : 0,
    minSamples: MIN_SAMPLES,
    capacitySeconds: capacity ? capacity.seconds : null,
    plannedSeconds: 0,
    p50: 0,
    p85: 0,
    probability: null,
    weather: null,
    openCount: 0,
    days: [],
  };

  if (!activeDays.length) {
    return { ...base, status: "past", days: days.map((day) => ({ day, state: "past", planned: 0, p50: 0, p85: 0, count: 0 })) };
  }

  const openTasks = activeDays.flatMap((day) => (openByDay[day] || []).map((task) => ({ ...task, day })));
  const plannedSeconds = openTasks.reduce((sum, task) => sum + (task.estimate * 60), 0);
  const plannedRemaining = (task, factor) => {
    const needed = task.estimate * 60 * factor;
    return Math.max(needed - (Number(task.spent) || 0), needed * MIN_REMAINING_SHARE);
  };

  if (!calibration || !calibration.ready || !openTasks.length) {
    return {
      ...base,
      status: openTasks.length ? "learning" : "empty",
      plannedSeconds,
      openCount: openTasks.length,
      days: days.map((day) => {
        const items = day >= todayKey ? (openByDay[day] || []) : [];
        const planned = items.reduce((sum, task) => sum + plannedRemaining(task, 1), 0);
        return {
          day,
          state: day < todayKey ? "past" : (items.length ? "unknown" : "free"),
          planned,
          p50: planned,
          p85: planned,
          count: items.length,
        };
      }),
    };
  }

  const seed = seedFromString(`${days[0]}|${todayKey}|${openTasks.map((task) => `${task.id}:${task.day}:${task.estimate}:${task.spent}`).join(",")}`);
  const random = createRandom(seed);
  const dayIndex = new Map(activeDays.map((day, index) => [day, index]));
  const perDayRuns = activeDays.map(() => []);
  const totalRuns = [];
  const capacitySeconds = capacity ? capacity.seconds : null;
  let fitting = 0;

  for (let run = 0; run < runs; run += 1) {
    const loads = activeDays.map(() => 0);
    openTasks.forEach((task) => {
      const pool = ratioPool(calibration, task.category);
      const ratio = pool[Math.floor(random() * pool.length)];
      loads[dayIndex.get(task.day)] += plannedRemaining(task, ratio);
    });
    const total = loads.reduce((sum, value) => sum + value, 0);
    loads.forEach((value, index) => perDayRuns[index].push(value));
    totalRuns.push(total);
    if (capacitySeconds !== null && total <= capacitySeconds * activeDays.length) fitting += 1;
  }

  const probability = capacitySeconds !== null ? fitting / runs : null;
  return {
    ...base,
    status: "ready",
    plannedSeconds,
    openCount: openTasks.length,
    p50: percentile(totalRuns, 0.5),
    p85: percentile(totalRuns, 0.85),
    probability,
    weather: weatherFor(probability),
    days: days.map((day) => {
      if (day < todayKey) return { day, state: "past", planned: 0, p50: 0, p85: 0, count: 0 };
      const items = openByDay[day] || [];
      const index = dayIndex.get(day);
      const p50 = percentile(perDayRuns[index], 0.5);
      const p85 = percentile(perDayRuns[index], 0.85);
      let state = "free";
      if (items.length) {
        if (capacitySeconds === null) state = "unknown";
        else if (p85 <= capacitySeconds) state = "ok";
        else if (p50 <= capacitySeconds) state = "tight";
        else state = "over";
      }
      return {
        day,
        state,
        planned: items.reduce((sum, task) => sum + (task.estimate * 60), 0),
        p50,
        p85,
        count: items.length,
      };
    }),
  };
}
