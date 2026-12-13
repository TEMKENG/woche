import { isOpen } from "./state-model.js";
/*
 * Fristen mit Kipppunkt: Wann musst du spätestens anfangen?
 *
 * Eine Aufgabe kann optional eine Frist haben ("spätestens fertig am …").
 * Der Kipppunkt ist der letzte Tag, an dem ein Start noch reicht: Von der Frist
 * aus wird rückwärts geplant – so spät wie möglich –, und zwar nur mit der Zeit,
 * die an jedem Tag realistisch für Arbeit nutzbar ist:
 *
 *   nutzbar = min(freie Lücken zwischen festen Terminen,
 *                 gelernte Tageskapazität − feste Termine) − schon geplante flexible Arbeit
 *
 * Freie Lückenzeit allein wäre zu optimistisch (ein leerer Samstag hat 15
 * Stunden "frei"), deshalb deckelt die Kapazität aus deinen eigenen Wochen.
 * Mehrere Fristaufgaben teilen sich dieselbe Zeit: Die mit der spätesten Frist
 * nimmt sich die spätesten Stunden, die früheren müssen davor Platz finden.
 *
 * Reine Funktionen ohne DOM, nur Minuten-Arithmetik. Nichts wird verschoben
 * oder automatisch geplant; der Kipppunkt ist eine Auskunft.
 */
import { addDays, isISODate, isoDate, parseISODate } from "./date-utils.js";

/** How far ahead the free time is computed; later deadlines are "noch weit weg". */
export const DEADLINE_HORIZON_DAYS = 21;
/** A tipping point tomorrow is "knapp": one bad day and it is gone. */
export const TIGHT_DAYS = 1;

export const DEADLINE_STATUS = {
  ok: "ok",
  tight: "knapp",
  today: "heute",
  short: "reicht-nicht",
  passed: "vorbei",
  far: "weit",
};

/** A deadline is optional and only for single tasks (series have their own rhythm). */
export function hasDeadline(task) {
  return Boolean(task && !task.repeat && !task.seriesId && isISODate(task.deadline));
}

/** Days from today up to the last deadline, capped at the horizon. */
export function deadlineDays(tasks, todayKey, horizon = DEADLINE_HORIZON_DAYS) {
  const open = (tasks || []).filter((task) => hasDeadline(task) && isOpen(task) && task.deadline >= todayKey);
  if (!open.length || !isISODate(todayKey)) return [];
  const last = open.reduce((max, task) => (task.deadline > max ? task.deadline : max), todayKey);
  const cap = isoDate(addDays(parseISODate(todayKey), horizon - 1));
  const end = last < cap ? last : cap;
  const days = [];
  for (let day = parseISODate(todayKey); isoDate(day) <= end; day = addDays(day, 1)) days.push(isoDate(day));
  return days;
}

/**
 * Minutes of one day that are realistically usable for deadline work.
 * `capacityMinutes` null (not learned yet) means: only the free gaps count.
 */
export function usableMinutes({ gapMinutes = 0, fixedMinutes = 0, plannedMinutes = 0, capacityMinutes = null } = {}) {
  const byGaps = Math.max(0, gapMinutes - plannedMinutes);
  if (!Number.isFinite(capacityMinutes) || capacityMinutes <= 0) return Math.round(byGaps);
  const byCapacity = Math.max(0, capacityMinutes - fixedMinutes - plannedMinutes);
  return Math.round(Math.min(byGaps, byCapacity));
}

function dayDistance(fromKey, toKey) {
  return Math.round((parseISODate(toKey) - parseISODate(fromKey)) / 86400000);
}

/**
 * Plans every open task with a deadline as late as possible.
 * - tasks:      all tasks; only open single tasks with a deadline are planned
 * - usableByDay: Map ISO day -> usable minutes (from today on)
 * - needOf:     task -> realistic minutes still needed
 * Returns Map task id -> { deadline, kipp, status, need, available, shortBy, days }.
 */
export function planDeadlines({ tasks, todayKey, usableByDay, needOf, horizon = DEADLINE_HORIZON_DAYS }) {
  const result = new Map();
  if (!isISODate(todayKey)) return result;
  const horizonEnd = isoDate(addDays(parseISODate(todayKey), horizon - 1));
  const remaining = new Map(usableByDay || []);
  const withDeadline = (tasks || []).filter((task) => hasDeadline(task) && isOpen(task));

  withDeadline.filter((task) => task.deadline < todayKey).forEach((task) => {
    result.set(task.id, { deadline: task.deadline, kipp: null, status: DEADLINE_STATUS.passed, need: needOf(task), available: 0, shortBy: 0 });
  });
  withDeadline.filter((task) => task.deadline > horizonEnd).forEach((task) => {
    result.set(task.id, { deadline: task.deadline, kipp: null, status: DEADLINE_STATUS.far, need: needOf(task), available: null, shortBy: 0 });
  });

  // Latest deadline first: it takes the latest hours, earlier deadlines must fit before.
  const planned = withDeadline
    .filter((task) => task.deadline >= todayKey && task.deadline <= horizonEnd)
    .sort((a, b) => (b.deadline < a.deadline ? -1 : b.deadline > a.deadline ? 1 : 0)
      || (a.priority === "high" ? 1 : 0) - (b.priority === "high" ? 1 : 0)
      || String(a.id).localeCompare(String(b.id)));

  planned.forEach((task) => {
    const need = Math.max(1, Math.round(needOf(task)));
    let open = need;
    let kipp = null;
    let available = 0;
    for (let day = parseISODate(task.deadline); isoDate(day) >= todayKey && open > 0; day = addDays(day, -1)) {
      const key = isoDate(day);
      const free = remaining.get(key) || 0;
      available += free;
      const take = Math.min(free, open);
      if (take > 0) {
        remaining.set(key, free - take);
        open -= take;
        kipp = key;
      }
    }
    let status;
    if (open > 0) status = DEADLINE_STATUS.short;
    else if (kipp === todayKey) status = DEADLINE_STATUS.today;
    else if (dayDistance(todayKey, kipp) <= TIGHT_DAYS) status = DEADLINE_STATUS.tight;
    else status = DEADLINE_STATUS.ok;
    result.set(task.id, {
      deadline: task.deadline,
      kipp: open > 0 ? todayKey : kipp,
      status,
      need,
      available: Math.round(available),
      shortBy: Math.max(0, Math.round(open)),
    });
  });
  return result;
}

/** Whether a status needs attention today (shown in the day view and on the task). */
export function needsAttention(entry) {
  return Boolean(entry) && [DEADLINE_STATUS.today, DEADLINE_STATUS.tight, DEADLINE_STATUS.short, DEADLINE_STATUS.passed].includes(entry.status);
}

/** Order for the day view: most urgent first, then the earlier tipping point. */
export function compareUrgency(a, b) {
  const rank = { [DEADLINE_STATUS.passed]: 0, [DEADLINE_STATUS.short]: 1, [DEADLINE_STATUS.today]: 2, [DEADLINE_STATUS.tight]: 3, [DEADLINE_STATUS.ok]: 4, [DEADLINE_STATUS.far]: 5 };
  return (rank[a.status] - rank[b.status]) || String(a.deadline).localeCompare(String(b.deadline));
}
