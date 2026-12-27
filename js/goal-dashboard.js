/**
 * @module goal-dashboard
 * @description Pure model for the optional goal/idea dashboard ("Zielcockpit").
 *
 * Everything shown in the dashboard is derived from data that already exists
 * in the shared document: task fields (`createdAt`, `completedAt`, `day`,
 * `done`, `estimate`, `dependsOn`), the revision stamps in `task.meta` and the
 * time bookings in `state.sessions`. Nothing is estimated backwards or filled
 * in: a task without a usable timestamp simply does not appear in the history
 * and is counted as a data gap instead.
 *
 * Dependencies are the optional task field `dependsOn` (array of task IDs the
 * task builds on). They are only ever set explicitly by the user.
 *
 * Pure module: no DOM access, no storage access, no implicit clock. `todayKey`
 * (YYYY-MM-DD, local) and `now` (ms) are always passed in.
 */

import { isCancelled, isOpen, isSettled } from "./state-model.js";
import { goalDescendants } from "./goals.js";
export { DEPENDENCY_LIMIT, normalizeDependsOn } from "./state-model.js";

const DAY_MS = 86400000;
/** Changes within this window after creation/completion count as part of that event. */
const SAME_EVENT_MS = 60000;

/** Field names in `meta.fields` mapped to a readable change description. */
const FIELD_LABELS = {
  title: "Titel",
  notes: "Notiz",
  nextStep: "Wiedereinstieg",
  day: "Planung",
  time: "Uhrzeit",
  estimate: "Dauer",
  priority: "Priorität",
  category: "Kategorie",
  deadline: "Frist",
  dependsOn: "Abhängigkeiten",
  goalId: "Ziel",
  ideaId: "Idee",
  repeat: "Wiederholung",
};

function validStamp(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function pad(number) {
  return String(number).padStart(2, "0");
}

/** Local calendar day (YYYY-MM-DD) of a millisecond timestamp. */
export function localDayKey(ms) {
  const date = new Date(ms);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dayToNoon(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
}

function addDays(key, days) {
  const date = new Date(dayToNoon(key));
  date.setDate(date.getDate() + days);
  return localDayKey(date.getTime());
}

function daysBetweenKeys(a, b) {
  return Math.round((dayToNoon(b) - dayToNoon(a)) / DAY_MS);
}

/** Monday (YYYY-MM-DD) of the week that contains `key`. */
function weekStart(key) {
  const date = new Date(dayToNoon(key));
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return localDayKey(date.getTime());
}

/** IDs a task builds on (empty array when none). */
export function dependencyIds(task) {
  return task && Array.isArray(task.dependsOn) ? task.dependsOn.filter((id) => typeof id === "string") : [];
}

/**
 * True when making `prerequisiteId` a prerequisite of `taskId` would close a
 * cycle (or is a self reference). Walks the existing `dependsOn` edges.
 */
export function wouldCreateCycle(tasks, taskId, prerequisiteId) {
  if (!taskId || !prerequisiteId) return true;
  if (taskId === prerequisiteId) return true;
  const byId = new Map((Array.isArray(tasks) ? tasks : []).map((task) => [task.id, task]));
  // A cycle appears when taskId is already reachable from the prerequisite.
  const stack = [prerequisiteId];
  const visited = new Set();
  while (stack.length) {
    const current = stack.pop();
    if (current === taskId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    dependencyIds(byId.get(current)).forEach((next) => stack.push(next));
  }
  return false;
}

/** Tasks linked to a goal or idea record (`goalId` / `ideaId`), including subgoals when `goals` is provided. */
export function parentTasks(parent, tasks, goals = null) {
  if (!parent || !Array.isArray(tasks)) return [];
  if (parent.kind === "goal") {
    const ids = new Set([parent.id]);
    if (Array.isArray(goals)) {
      goalDescendants(parent.id, goals).forEach((goal) => ids.add(goal.id));
    }
    return tasks.filter((task) => task && ids.has(task.goalId));
  }
  return tasks.filter((task) => task && task.ideaId === parent.id);
}

/**
 * Status of one task for the dashboard. `overdue` means planned on a past day
 * and still open; `unplanned` means no day yet.
 */
export function taskStatus(task, todayKey) {
  if (isCancelled(task)) return "cancelled";
  if (task.done) return "done";
  if (!task.day) return "unplanned";
  if (task.day < todayKey) return "overdue";
  return "planned";
}

function sessionStart(session) {
  // Stored bookings keep `endedAt` as ISO text; numbers are accepted as well.
  const ended = validStamp(typeof session.endedAt === "string" ? Date.parse(session.endedAt) : session.endedAt);
  if (ended) return ended - Math.max(0, Number(session.seconds) || 0) * 1000;
  return null;
}

/**
 * Collects the real history of the parent's tasks. Each event carries its
 * source so the view can say where a date comes from.
 *
 * - `created`: `task.createdAt`
 * - `started`: earliest time booking (`sessions`) of the task
 * - `changed`: last revision stamp (`meta.updatedAt`) when it is clearly apart
 *   from creation and completion; the changed fields come from `meta.fields`
 * - `completed`: `task.completedAt` of a completed task
 */
export function collectHistory(tasks, sessions, { now }) {
  const events = [];
  const gaps = { created: 0, completed: 0, inconsistent: 0 };
  const sessionsByTask = new Map();
  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!session || typeof session.taskId !== "string") return;
    // Occurrences of a series book on "<seriesId>~<day>"; they belong to the series.
    const taskId = session.taskId.includes("~") ? session.taskId.slice(0, session.taskId.lastIndexOf("~")) : session.taskId;
    if (!sessionsByTask.has(taskId)) sessionsByTask.set(taskId, []);
    sessionsByTask.get(taskId).push(session);
  });

  tasks.forEach((task) => {
    const created = validStamp(task.createdAt);
    const completed = task.done ? validStamp(task.completedAt) : null;
    if (!created || created > now) gaps.created += 1;
    else events.push({ type: "created", at: created, taskId: task.id, title: task.title, source: "createdAt" });

    if (task.done) {
      if (!completed || completed > now) gaps.completed += 1;
      else if (created && completed < created - SAME_EVENT_MS) gaps.inconsistent += 1;
      else events.push({ type: "completed", at: completed, taskId: task.id, title: task.title, source: "completedAt" });
    }

    const booked = sessionsByTask.get(task.id) || [];
    if (booked.length) {
      let first = null;
      let firstDay = null;
      booked.forEach((session) => {
        const start = sessionStart(session);
        if (start && (first === null || start < first)) first = start;
        if (typeof session.date === "string" && (!firstDay || session.date < firstDay)) firstDay = session.date;
      });
      if (first && first <= now) {
        events.push({ type: "started", at: first, taskId: task.id, title: task.title, source: "sessions" });
      } else if (firstDay) {
        events.push({ type: "started", at: dayToNoon(firstDay), dayOnly: true, taskId: task.id, title: task.title, source: "sessions" });
      }
    }

    const meta = task.meta && typeof task.meta === "object" ? task.meta : null;
    const updated = meta ? validStamp(meta.updatedAt) : null;
    if (updated && updated <= now
      && (!created || updated - created > SAME_EVENT_MS)
      && (!completed || Math.abs(updated - completed) > SAME_EVENT_MS)) {
      const fields = meta.fields && typeof meta.fields === "object"
        ? Object.entries(meta.fields)
          .filter(([field, stamp]) => Number(stamp) === updated && FIELD_LABELS[field])
          .map(([field]) => FIELD_LABELS[field])
        : [];
      events.push({ type: "changed", at: updated, taskId: task.id, title: task.title, fields, source: "meta" });
    }
  });

  events.sort((a, b) => b.at - a.at || a.title.localeCompare(b.title));
  return { events, gaps };
}

/**
 * Cumulative created/completed curves per day, from the first real event up
 * to today. Long ranges are sampled weekly (always keeping the last day).
 */
export function buildTimeline(tasks, { todayKey, now }) {
  const createdDays = [];
  const doneDays = [];
  const cancelledDays = [];
  tasks.forEach((task) => {
    const created = validStamp(task.createdAt);
    if (created && created <= now) {
      createdDays.push(localDayKey(created));
      if (isCancelled(task) && task.cancelledAt <= now) cancelledDays.push(localDayKey(Math.max(created, task.cancelledAt)));
    }
    const completed = task.done ? validStamp(task.completedAt) : null;
    if (completed && completed <= now && (!created || completed >= created - SAME_EVENT_MS)) {
      doneDays.push(localDayKey(completed));
    }
  });
  if (!createdDays.length && !doneDays.length) return { points: [], start: null, end: todayKey, step: 1 };
  const all = [...createdDays, ...doneDays].sort();
  const start = all[0] < todayKey ? all[0] : todayKey;
  const span = daysBetweenKeys(start, todayKey);
  const step = span > 180 ? 7 : 1;
  createdDays.sort();
  doneDays.sort();
  cancelledDays.sort();
  let removed = 0;
  const points = [];
  let ci = 0;
  let di = 0;
  let key = start;
  for (;;) {
    while (ci < createdDays.length && createdDays[ci] <= key) ci += 1;
    while (di < doneDays.length && doneDays[di] <= key) di += 1;
    while (removed < cancelledDays.length && cancelledDays[removed] <= key) removed += 1;
    points.push({ day: key, created: ci - removed, done: di });
    if (key >= todayKey) break;
    const next = addDays(key, step);
    key = next > todayKey ? todayKey : next;
  }
  return { points, start, end: todayKey, step };
}

/** Logged time and completions per calendar week (Monday start), oldest first. */
export function buildWeekly(tasks, sessions, { todayKey, weeks = 12 }) {
  const ids = new Set(tasks.map((task) => task.id));
  const thisWeek = weekStart(todayKey);
  const buckets = new Map();
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const key = addDays(thisWeek, -7 * i);
    buckets.set(key, { week: key, seconds: 0, completed: 0 });
  }
  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!session || typeof session.taskId !== "string" || typeof session.date !== "string") return;
    const base = session.taskId.includes("~") ? session.taskId.slice(0, session.taskId.lastIndexOf("~")) : session.taskId;
    if (!ids.has(base)) return;
    const bucket = buckets.get(weekStart(session.date));
    if (bucket) bucket.seconds += Math.max(0, Number(session.seconds) || 0);
  });
  tasks.forEach((task) => {
    const completed = task.done ? validStamp(task.completedAt) : null;
    if (!completed) return;
    const bucket = buckets.get(weekStart(localDayKey(completed)));
    if (bucket) bucket.completed += 1;
  });
  return [...buckets.values()];
}

/**
 * Layered dependency graph of the parent's tasks. Only tasks that take part
 * in at least one dependency become nodes; prerequisites outside the parent
 * are shown as `external` nodes so no edge silently disappears.
 */
export function buildDependencyGraph(tasks, allTasks, { todayKey }) {
  const local = new Map(tasks.map((task) => [task.id, task]));
  const global = new Map((Array.isArray(allTasks) ? allTasks : tasks).map((task) => [task.id, task]));
  const edges = [];
  const involved = new Set();
  tasks.forEach((task) => {
    dependencyIds(task).forEach((prerequisiteId) => {
      if (!global.has(prerequisiteId)) return; // deleted meanwhile: nothing to show
      edges.push({ from: prerequisiteId, to: task.id });
      involved.add(prerequisiteId);
      involved.add(task.id);
    });
  });
  // Tasks of other parents that build on this parent's tasks are outside the scope.
  const nodes = [...involved].map((id) => {
    const task = global.get(id);
    return {
      id,
      title: task.title,
      external: !local.has(id),
      status: taskStatus(task, todayKey),
      day: task.day || null,
      layer: 0,
      order: 0,
    };
  });
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const incoming = new Map(nodes.map((node) => [node.id, []]));
  const outgoing = new Map(nodes.map((node) => [node.id, []]));
  edges.forEach((edge) => {
    incoming.get(edge.to).push(edge.from);
    outgoing.get(edge.from).push(edge.to);
  });

  // Longest-path layering (Kahn); nodes left over belong to a cycle from a
  // merge of two devices and are placed after their known predecessors.
  const indegree = new Map(nodes.map((node) => [node.id, incoming.get(node.id).length]));
  const queue = nodes.filter((node) => indegree.get(node.id) === 0).map((node) => node.id);
  const placed = new Set();
  while (queue.length) {
    const id = queue.shift();
    placed.add(id);
    outgoing.get(id).forEach((next) => {
      nodeById.get(next).layer = Math.max(nodeById.get(next).layer, nodeById.get(id).layer + 1);
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    });
  }
  const cyclic = nodes.filter((node) => !placed.has(node.id)).map((node) => node.id);

  const layers = [];
  nodes.forEach((node) => {
    if (!layers[node.layer]) layers[node.layer] = [];
    layers[node.layer].push(node);
  });
  // One barycentre pass keeps edges short; ties stay stable by title.
  layers.forEach((layer, index) => {
    if (index === 0) {
      layer.sort((a, b) => a.title.localeCompare(b.title, "de"));
    } else {
      const position = (id) => (nodeById.get(id) ? nodeById.get(id).order : 0);
      layer.forEach((node) => {
        const preds = incoming.get(node.id);
        node.weight = preds.length ? preds.reduce((sum, id) => sum + position(id), 0) / preds.length : 0;
      });
      layer.sort((a, b) => a.weight - b.weight || a.title.localeCompare(b.title, "de"));
    }
    layer.forEach((node, order) => {
      node.order = order;
      delete node.weight;
    });
  });

  const independent = tasks.filter((task) => !involved.has(task.id)).length;
  return { nodes, edges, layers: layers.map((layer) => layer.map((node) => node.id)), independent, cyclic };
}

/** Upstream (all prerequisites) and downstream (all dependents) of one node. */
export function dependencyChain(graph, id) {
  const up = new Set();
  const down = new Set();
  const walk = (start, key, target, result) => {
    const stack = [start];
    while (stack.length) {
      const current = stack.pop();
      graph.edges.forEach((edge) => {
        if (edge[key] === current && !result.has(edge[target])) {
          result.add(edge[target]);
          stack.push(edge[target]);
        }
      });
    }
  };
  walk(id, "to", "from", up);
  walk(id, "from", "to", down);
  return { up, down };
}

/**
 * Complete dashboard model for one goal or idea.
 *
 * @param {object} input
 * @param {object} input.parent - Goal or idea record from `state.ideas`.
 * @param {Array<object>} input.tasks - All tasks (`state.tasks`).
 * @param {Array<object>} input.sessions - All time bookings (`state.sessions`).
 * @param {Array<object>} [input.ideas=null] - Optional `state.ideas` array for hierarchical subgoal rollup.
 * @param {string} input.todayKey - Local today (YYYY-MM-DD).
 * @param {number} input.now - Current time in ms.
 */
export function buildDashboardModel({ parent, tasks, sessions, ideas = null, todayKey, now }) {
  const subgoalCount = parent && parent.kind === "goal" && Array.isArray(ideas)
    ? goalDescendants(parent.id, ideas).length
    : 0;
  const own = parentTasks(parent, tasks, ideas);
  const byId = new Map((Array.isArray(tasks) ? tasks : []).map((task) => [task.id, task]));
  const counts = { total: own.filter((task) => !isCancelled(task)).length, done: 0, open: 0, planned: 0, unplanned: 0, overdue: 0, blocked: 0, ready: 0 };
  const items = own.map((task) => {
    const status = taskStatus(task, todayKey);
    const prerequisites = dependencyIds(task).filter((id) => byId.has(id));
    const waitingOn = isSettled(task) ? [] : prerequisites.filter((id) => isOpen(byId.get(id)));
    if (!isCancelled(task)) counts[status] += 1;
    if (isOpen(task)) {
      counts.open += 1;
      if (waitingOn.length) counts.blocked += 1;
      else counts.ready += 1;
    }
    return { task, status, prerequisites, waitingOn };
  });
  // "planned" in counts means planned today or later; overdue is separate.
  const percent = counts.total ? Math.round((counts.done / counts.total) * 100) : 0;

  const ownIds = new Set(own.map((task) => task.id));
  let spentSeconds = 0;
  let sessionCount = 0;
  let lastSessionDay = null;
  (Array.isArray(sessions) ? sessions : []).forEach((session) => {
    if (!session || typeof session.taskId !== "string") return;
    const base = session.taskId.includes("~") ? session.taskId.slice(0, session.taskId.lastIndexOf("~")) : session.taskId;
    if (!ownIds.has(base)) return;
    spentSeconds += Math.max(0, Number(session.seconds) || 0);
    sessionCount += 1;
    if (typeof session.date === "string" && (!lastSessionDay || session.date > lastSessionDay)) lastSessionDay = session.date;
  });
  const openEstimateMinutes = items.filter((item) => isOpen(item.task))
    .reduce((sum, item) => sum + Math.max(0, Number(item.task.estimate) || 0), 0);

  const history = collectHistory(own, sessions, { now });
  const timeline = buildTimeline(own, { todayKey, now });
  const weekly = buildWeekly(own, sessions, { todayKey });
  const graph = buildDependencyGraph(own, tasks, { todayKey });

  // Pace: real completions of the last 28 days only.
  const windowStart = now - 28 * DAY_MS;
  const recentDone = own.filter((task) => task.done && validStamp(task.completedAt)
    && task.completedAt >= windowStart && task.completedAt <= now).length;
  const perWeek = recentDone / 4;
  const lastEvent = history.events[0] || null;

  const nextUp = items
    .filter((item) => isOpen(item.task) && !item.waitingOn.length)
    .sort((a, b) => {
      const rank = { overdue: 0, planned: 1, unplanned: 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      if (a.task.day && b.task.day && a.task.day !== b.task.day) return a.task.day.localeCompare(b.task.day);
      return (validStamp(a.task.createdAt) || 0) - (validStamp(b.task.createdAt) || 0);
    })
    .slice(0, 5)
    .map((item) => item.task);

  return {
    parent,
    kind: parent.kind === "goal" ? "goal" : "idea",
    subgoalCount,
    items,
    counts,
    percent,
    time: { spentSeconds, sessionCount, lastSessionDay, openEstimateMinutes },
    history,
    timeline,
    weekly,
    graph,
    pace: {
      recentDone,
      perWeek,
      weeksLeft: perWeek > 0 && counts.open > 0 ? Math.ceil(counts.open / perWeek) : null,
    },
    lastEvent,
    nextUp,
    daysSinceLastActivity: lastEvent ? Math.max(0, daysBetweenKeys(localDayKey(lastEvent.at), todayKey)) : null,
  };
}
