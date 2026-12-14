import { isOpen } from "./state-model.js";
import { fold } from "./quick-entry.js";
import { dayNumber, fromDayNumber, isoWeekday } from "./recurrence.js";
import { isISODate } from "./date-utils.js";

/* ==========================================================================
   rhythm-memory.js: Wiederkehr-Gedächtnis
   Pure module without DOM, storage or clock (today is passed in).

   Much of life repeats without ever becoming a series: the haircut every six
   weeks, the car service every year, the tax papers each spring. People type
   these in anew each time and sometimes forget them. This module reads the
   completed one-off tasks, finds the ones that recur at a steady rhythm and
   says, in time, "this is about due again". It never changes data itself;
   the controller turns an accepted suggestion into an ordinary task or
   series.

   1. Each title becomes a token set (folded, stop words and numbers removed,
      words cut to a stem), so "Haare schneiden" and "Haare schneiden lassen"
      meet. One-word titles only join exact equals of the same category.
   2. Equal token sets of one category form groups; groups whose token sets
      overlap strongly (Jaccard) join into a cluster (union-find over an
      inverted token index, never all pairs).
   3. A cluster with at least three distinct days whose gaps are steady
      (median m, spread MAD/m <= MAX_RELATIVE_SPREAD, 7 <= m <= 400) is a
      rhythm; two days about a year apart are a yearly rhythm; a single
      life-admin task done 330-380 days ago is an "echo of last year".
   4. A suggestion shows from `next - lead` (lead = the user's own typical
      planning lead, at least the rhythm's tolerance) until shortly after it
      is due, unless an open task or a series already covers it, or the user
      postponed or dismissed it on this device.
   ========================================================================== */

export const MIN_RHYTHM_DAYS = 3;
export const MIN_INTERVAL_DAYS = 7;
export const MAX_INTERVAL_DAYS = 400;
export const MAX_RELATIVE_SPREAD = 0.3;
export const LOOKBACK_DAYS = 800;
export const ECHO_MIN_AGE = 330;
export const ECHO_MAX_AGE = 380;
export const MAX_SUGGESTIONS = 3;
export const SNOOZE_DAYS = 7;
const JACCARD_SAME_CATEGORY = 0.6;
const JACCARD_ANY_CATEGORY = 0.8;
const MAX_BUCKET = 150;
const STEM_LENGTH = 6;

/** Categories whose one-off tasks are typically yearly obligations worth an echo. */
export const ECHO_CATEGORIES = new Set(["familie", "finanzen", "verwaltung", "gesundheit", "haushalt", "soziales", "reisen", "privat"]);

const STOP_WORDS = new Set([
  "und", "oder", "mit", "fuer", "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer",
  "zum", "zur", "von", "vom", "auf", "aus", "bei", "nach", "noch", "mal", "wieder", "neu", "neue", "bis", "im", "in",
  "am", "an", "zu", "ab", "ins", "beim", "fertig", "machen", "erledigen", "lassen", "endlich", "kurz", "schnell",
  "januar", "februar", "maerz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "okt", "nov", "dez",
  "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag", "heute", "morgen",
]);

/** User-facing texts of the feature in one place (the app is German-only today). */
export const RHYTHM_TEXT = {
  every: (days) => {
    if (days % 7 === 0 && days <= 70) return days === 7 ? "jede Woche" : `alle ${days / 7} Wochen`;
    if (days >= 330 && days <= 400) return "einmal im Jahr";
    if (days >= 56) {
      const months = Math.round(days / 30.44);
      return months === 1 ? "jeden Monat" : `alle ${months} Monate`;
    }
    return `alle ${days} Tage`;
  },
  spread: (days) => (days > 0 ? `± ${days} ${days === 1 ? "Tag" : "Tage"}` : "sehr regelmäßig"),
  status: { soon: "bald fällig", due: "jetzt fällig", late: "überfällig" },
  echo: "Echo vom letzten Jahr",
};

/* --------------------------------------------------------------------------
   Titles
   -------------------------------------------------------------------------- */

// Titles repeat a lot and their tokens never change: a bounded memo keeps the
// per-save recomputation cheap. Pure: the same text always gives the same tokens.
const TOKEN_CACHE = new Map();
const TOKEN_CACHE_LIMIT = 20000;

/** Comparable token set of a title (sorted, unique word stems). Do not mutate the result. */
export function titleTokens(title) {
  const text = String(title ?? "");
  const cached = TOKEN_CACHE.get(text);
  if (cached) return cached;
  const tokens = new Set();
  fold(text).split(/[^a-z0-9]+/).forEach((word) => {
    if (word.length < 3 || STOP_WORDS.has(word) || /\d/.test(word)) return;
    tokens.add(word.slice(0, STEM_LENGTH));
  });
  const result = Object.freeze([...tokens].sort());
  if (TOKEN_CACHE.size >= TOKEN_CACHE_LIMIT) TOKEN_CACHE.clear();
  TOKEN_CACHE.set(text, result);
  return result;
}

export function jaccard(a, b) {
  if (!a.length || !b.length) return 0;
  const set = new Set(a);
  let common = 0;
  b.forEach((token) => { if (set.has(token)) common += 1; });
  return common / (a.length + b.length - common);
}

/** Two token sets describe the same recurring thing. */
function similar(a, b, sameCategory) {
  if (a.length < 2 || b.length < 2) return sameCategory && a.join(" ") === b.join(" ");
  const score = jaccard(a, b);
  return score >= JACCARD_ANY_CATEGORY || (sameCategory && score >= JACCARD_SAME_CATEGORY);
}

/* --------------------------------------------------------------------------
   Statistics
   -------------------------------------------------------------------------- */

function median(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function mode(values) {
  const counts = new Map();
  let best = null;
  let bestCount = 0;
  values.forEach((value) => {
    const count = (counts.get(value) || 0) + 1;
    counts.set(value, count);
    // Later values win ties: the most recent habit counts.
    if (count >= bestCount) {
      best = value;
      bestCount = count;
    }
  });
  return best;
}

function roundTo(value, step) {
  return Math.max(step, Math.round(value / step) * step);
}

/* --------------------------------------------------------------------------
   Events: when was a task really done?
   -------------------------------------------------------------------------- */

/**
 * The day a completed task happened: the last day time was booked on it,
 * otherwise its planning day. `completedAt` is not used: old data got a
 * fallback timestamp on load, so it can lie.
 */
function eventDay(task, lastBookingDay) {
  const booked = lastBookingDay.get(task.id);
  return booked && isISODate(booked) ? booked : task.day;
}

function lastBookingDays(sessions) {
  const result = new Map();
  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!session || typeof session.taskId !== "string" || !isISODate(session.date)) return;
    const previous = result.get(session.taskId);
    if (!previous || session.date > previous) result.set(session.taskId, session.date);
  });
  return result;
}

/** Planning lead in days: how long before doing it the task was entered. */
function leadDays(task, day) {
  const created = Number(task.createdAt);
  if (!Number.isFinite(created) || created <= 0) return null;
  const createdDate = new Date(created);
  const pad = (value) => String(value).padStart(2, "0");
  const key = `${createdDate.getFullYear()}-${pad(createdDate.getMonth() + 1)}-${pad(createdDate.getDate())}`;
  const lead = dayNumber(day) - dayNumber(key);
  return lead >= 0 && lead <= 120 ? lead : null;
}

/* --------------------------------------------------------------------------
   Clustering
   -------------------------------------------------------------------------- */

function createUnionFind(size) {
  const parent = Array.from({ length: size }, (_, index) => index);
  const find = (index) => {
    let root = index;
    while (parent[root] !== root) root = parent[root];
    while (parent[index] !== root) {
      const next = parent[index];
      parent[index] = root;
      index = next;
    }
    return root;
  };
  const union = (a, b) => {
    const rootA = find(a);
    const rootB = find(b);
    // The smaller index stays root, so the result does not depend on visiting order.
    if (rootA !== rootB) parent[Math.max(rootA, rootB)] = Math.min(rootA, rootB);
  };
  return { find, union };
}

/**
 * Groups completed one-off tasks into clusters of the same recurring thing.
 * Returns [{ signature, tokens, category, members: [{task, day}] }].
 */
export function clusterCompletedTasks(tasks, { todayKey, sessions = [] } = {}) {
  if (!isISODate(todayKey)) return [];
  const today = dayNumber(todayKey);
  const bookings = lastBookingDays(sessions);
  const groups = new Map();
  (Array.isArray(tasks) ? tasks : []).forEach((task) => {
    if (!task || !task.done || task.repeat || typeof task.title !== "string" || !isISODate(task.day)) return;
    const day = eventDay(task, bookings);
    const age = today - dayNumber(day);
    if (age < 0 || age > LOOKBACK_DAYS) return;
    const tokens = titleTokens(task.title);
    if (!tokens.length) return;
    const category = typeof task.category === "string" ? task.category : "sonstiges";
    const key = `${category}|${tokens.join(" ")}`;
    if (!groups.has(key)) groups.set(key, { key, tokens, category, members: [] });
    groups.get(key).members.push({ task, day });
  });

  const list = [...groups.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const unionFind = createUnionFind(list.length);
  const index = new Map();
  list.forEach((group, position) => {
    group.tokens.forEach((token) => {
      if (!index.has(token)) index.set(token, []);
      index.get(token).push(position);
    });
  });
  index.forEach((positions) => {
    // A token shared by very many different titles ("termin") says nothing.
    if (positions.length > MAX_BUCKET) return;
    for (let i = 0; i < positions.length; i += 1) {
      for (let j = i + 1; j < positions.length; j += 1) {
        const a = list[positions[i]];
        const b = list[positions[j]];
        if (similar(a.tokens, b.tokens, a.category === b.category)) unionFind.union(positions[i], positions[j]);
      }
    }
  });

  const clusters = new Map();
  list.forEach((group, position) => {
    const root = unionFind.find(position);
    if (!clusters.has(root)) clusters.set(root, { groups: [], members: [] });
    const cluster = clusters.get(root);
    cluster.groups.push(group);
    cluster.members.push(...group.members);
  });

  return [...clusters.values()].map((cluster) => {
    cluster.members.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : (a.task.id < b.task.id ? -1 : 1)));
    // The signature is the group seen first in sorted order: stable across renders and devices.
    const head = cluster.groups[0];
    return {
      signature: head.key,
      tokens: head.tokens,
      category: mode(cluster.members.map((member) => member.task.category)),
      members: cluster.members,
    };
  });
}

/* --------------------------------------------------------------------------
   Rhythms
   -------------------------------------------------------------------------- */

/**
 * Describes the rhythm of one cluster, or null when it has none.
 * kind: "rhythm" (>= 3 steady days), "yearly" (2 days about a year apart),
 * "echo" (one life-admin task about a year ago).
 */
export function describeRhythm(cluster, todayKey) {
  const today = dayNumber(todayKey);
  const days = [...new Set(cluster.members.map((member) => member.day))].sort();
  const numbers = days.map(dayNumber);
  const latest = cluster.members[cluster.members.length - 1].task;
  const estimates = cluster.members.map(({ task }) => {
    const spent = Number(task.spent) || 0;
    return spent >= 60 ? spent / 60 : Number(task.estimate) || 30;
  });
  const leads = cluster.members.map(({ task, day }) => leadDays(task, day)).filter((lead) => lead !== null);
  const base = {
    signature: cluster.signature,
    tokens: cluster.tokens,
    title: latest.title,
    category: cluster.category || latest.category,
    priority: latest.priority || "normal",
    estimate: Math.min(600, roundTo(median(estimates), 5)),
    count: days.length,
    lastDay: days[days.length - 1],
    leadDays: leads.length ? Math.round(median(leads)) : 0,
  };

  if (numbers.length >= MIN_RHYTHM_DAYS) {
    const gaps = numbers.slice(1).map((value, position) => value - numbers[position]);
    const interval = Math.round(median(gaps));
    const spread = Math.round(median(gaps.map((gap) => Math.abs(gap - interval))));
    if (interval < MIN_INTERVAL_DAYS || interval > MAX_INTERVAL_DAYS) return null;
    if (spread / interval > MAX_RELATIVE_SPREAD) return null;
    return { ...base, kind: "rhythm", intervalDays: interval, spreadDays: spread, nextDay: fromDayNumber(numbers[numbers.length - 1] + interval), weekdays: days.map(isoWeekday) };
  }
  if (numbers.length === 2) {
    const gap = numbers[1] - numbers[0];
    if (gap < 330 || gap > 400) return null;
    return { ...base, kind: "yearly", intervalDays: gap, spreadDays: 7, nextDay: fromDayNumber(numbers[1] + gap), weekdays: days.map(isoWeekday) };
  }
  const age = today - numbers[0];
  if (numbers.length === 1 && age >= ECHO_MIN_AGE && age <= ECHO_MAX_AGE && ECHO_CATEGORIES.has(base.category)) {
    return { ...base, kind: "echo", intervalDays: 365, spreadDays: 7, nextDay: fromDayNumber(numbers[0] + 365), weekdays: days.map(isoWeekday) };
  }
  return null;
}

/** The window in which a rhythm is worth saying: [from, until] as day numbers. */
export function suggestionWindow(rhythm) {
  const next = dayNumber(rhythm.nextDay);
  const tolerance = Math.max(2, rhythm.spreadDays * 2);
  // At least a few days to plan before the tolerance window starts; more if
  // the user usually enters this thing earlier; never more than half a cycle.
  const lead = Math.min(Math.max(tolerance + 3, rhythm.leadDays), Math.max(3, Math.floor(rhythm.intervalDays / 2)));
  // After that it has probably been dropped on purpose; nagging would not help.
  const grace = Math.max(tolerance, Math.min(21, Math.ceil(rhythm.intervalDays / 3)));
  return { from: next - lead, due: next - tolerance, late: next + tolerance, until: next + grace };
}

/**
 * Is the recurring thing already taken care of? An open task (planned or
 * left over) with a similar title, or a series with a similar title.
 */
function covered(rhythm, openTokens) {
  // Looser than clustering on purpose: a near match already planned is enough to stay quiet.
  return openTokens.some(({ tokens, category }) => similar(rhythm.tokens, tokens, category === rhythm.category)
    || jaccard(rhythm.tokens, tokens) >= JACCARD_SAME_CATEGORY);
}

/** A dismissal from this device still applies on `todayKey`. */
export function isDismissed(dismissals, signature, todayKey) {
  const entry = dismissals && Object.prototype.hasOwnProperty.call(dismissals, signature) ? dismissals[signature] : null;
  if (!entry) return false;
  if (entry.until === "never") return true;
  return isISODate(entry.until) && entry.until > todayKey;
}

/**
 * Closest repeat rule the app supports for a rhythm, or null (rules know
 * daily/weekly/monthly only, so a yearly rhythm becomes "every 12 months").
 * `startDay` is where the series will begin; a monthly rule takes its day.
 */
export function seriesRuleFor(rhythm, startDay = rhythm.nextDay) {
  const interval = rhythm.intervalDays;
  if (rhythm.kind !== "rhythm" && rhythm.kind !== "yearly") return null;
  if (interval % 7 <= 1 && interval <= 7 * 12 && interval >= 7 && rhythm.spreadDays <= 3) {
    return { frequency: "weekly", interval: Math.max(1, Math.round(interval / 7)), weekdays: [mode(rhythm.weekdays)] };
  }
  if (interval >= 56) {
    return { frequency: "monthly", interval: Math.min(99, Math.max(1, Math.round(interval / 30.44))), monthDay: Number(String(startDay).slice(8, 10)) };
  }
  return { frequency: "daily", interval: Math.min(99, interval) };
}

/**
 * What the Wiederkehr-Gedächtnis has to say today, most urgent first.
 * Input: all tasks (open and done), sessions, today, this device's dismissals.
 * Each suggestion: rhythm fields plus status (soon|due|late), suggestedDay
 * (never before today), seriesRule (or null) and window.
 */
export function rhythmSuggestions({ tasks = [], sessions = [], todayKey, dismissals = {}, limit = MAX_SUGGESTIONS } = {}) {
  if (!isISODate(todayKey)) return [];
  const today = dayNumber(todayKey);
  const openTokens = [];
  (Array.isArray(tasks) ? tasks : []).forEach((task) => {
    if (!task || typeof task.title !== "string") return;
    if (task.repeat || isOpen(task)) openTokens.push({ tokens: titleTokens(task.title), category: task.category });
  });

  const suggestions = [];
  clusterCompletedTasks(tasks, { todayKey, sessions }).forEach((cluster) => {
    const rhythm = describeRhythm(cluster, todayKey);
    if (!rhythm) return;
    const window = suggestionWindow(rhythm);
    if (today < window.from || today > window.until) return;
    if (isDismissed(dismissals, rhythm.signature, todayKey)) return;
    if (covered(rhythm, openTokens)) return;
    const status = today > window.late ? "late" : today >= window.due ? "due" : "soon";
    const suggestedDay = rhythm.nextDay < todayKey ? todayKey : rhythm.nextDay;
    suggestions.push({
      ...rhythm,
      status,
      suggestedDay,
      seriesRule: seriesRuleFor(rhythm, suggestedDay),
      window,
    });
  });

  const urgency = { late: 0, due: 1, soon: 2 };
  suggestions.sort((a, b) => urgency[a.status] - urgency[b.status]
    || (a.nextDay < b.nextDay ? -1 : a.nextDay > b.nextDay ? 1 : 0)
    || b.count - a.count
    || (a.signature < b.signature ? -1 : 1));
  return suggestions.slice(0, Math.max(0, limit));
}

/** One-line explanation, e.g. "zuletzt am Mo, 12. Okt · meist alle 6 Wochen (± 3 Tage) · 5× erledigt". */
export function explainRhythm(rhythm, formatDay) {
  if (rhythm.kind === "echo") return `letztes Jahr erledigt am ${formatDay(rhythm.lastDay)}`;
  return [
    `zuletzt am ${formatDay(rhythm.lastDay)}`,
    `meist ${RHYTHM_TEXT.every(rhythm.intervalDays)} (${RHYTHM_TEXT.spread(rhythm.spreadDays)})`,
    `${rhythm.count}× erledigt`,
  ].join(" · ");
}

/** Normalises the stored dismissals of this device; unknown or broken entries are dropped. */
export function normalizeDismissals(raw, todayKey) {
  const result = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
  Object.keys(raw).slice(0, 500).forEach((signature) => {
    const entry = raw[signature];
    if (typeof signature !== "string" || signature.length > 200 || !entry || typeof entry !== "object") return;
    if (entry.until === "never") result[signature] = { until: "never" };
    // Expired postponements are forgotten, so the store cannot grow forever.
    else if (isISODate(entry.until) && (!isISODate(todayKey) || entry.until > todayKey)) result[signature] = { until: entry.until };
  });
  return result;
}

/** A postponement by SNOOZE_DAYS from today. */
export function snoozeUntil(todayKey, days = SNOOZE_DAYS) {
  return fromDayNumber(dayNumber(todayKey) + days);
}
