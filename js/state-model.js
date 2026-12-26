import { ID_PATTERN, stateSchema, taskSchema, ideaSchema, sessionSchema } from "./validation.js";
import { addDays, isISODate, isoDate, parseISODate, startOfWeek } from "./date-utils.js";
import { isClockTime, normalizeRule, OVERRIDE_FIELDS } from "./recurrence.js";
import { ENTRY_SOURCES, MAX_NOTE_LENGTH, syncTrackedTime } from "./time-entries.js";
import { clamp, uid } from "./utils.js";
import { normalizeMeta, normalizeTombstones, passThrough } from "./sync-merge.js";

export const DEPENDENCY_LIMIT = 24;

export function isCancelled(task) {
  return Number.isFinite(task?.cancelledAt) || Boolean(task?.seriesId && task.skipped);
}

export function isSettled(task) {
  return Boolean(task?.done) || isCancelled(task);
}

export function isOpen(task) {
  return Boolean(task) && !isSettled(task);
}

/**
 * Cleans a stored `dependsOn` value: unique, valid IDs, never the task itself,
 * at most {@link DEPENDENCY_LIMIT}. Returns `null` for anything that is not an array.
 */
export function normalizeDependsOn(raw, selfId = null) {
  if (!Array.isArray(raw)) return null;
  const seen = new Set();
  const clean = [];
  raw.forEach((value) => {
    if (typeof value !== "string" || !ID_PATTERN.test(value) || value === selfId || seen.has(value)) return;
    seen.add(value);
    if (clean.length < DEPENDENCY_LIMIT) clean.push(value);
  });
  return clean;
}

export const LEGACY_ENTRY_NOTE = "Aus früherer Version übernommen";

/**
 * Built-in category identities and pigments. User label/archive overrides and
 * custom cat-* keys live in state.categoryDefinitions; CATEGORIES is the live
 * display catalog. Renaming never rewrites task or occurrence assignments.
 */
export const DEFAULT_CATEGORIES = {
  arbeit: { label: "Arbeit", color: "#e86c4b", ink: "#a94930" },
  familie: { label: "Familie & Kinder", color: "#d75f88", ink: "#a63c63" },
  privat: { label: "Privat", color: "#6d8fe4", ink: "#4968b3" },
  soziales: { label: "Soziales", color: "#4f9fc7", ink: "#2d7492" },
  haushalt: { label: "Haushalt", color: "#4c9b87", ink: "#256b5b" },
  finanzen: { label: "Finanzen", color: "#7d8f5a", ink: "#5d6c3c" },
  verwaltung: { label: "Behörden & Papiere", color: "#6f8296", ink: "#4a5a6b" },
  orga: { label: "Orga", color: "#bd9551", ink: "#896428" },
  gesundheit: { label: "Gesundheit", color: "#4d9f76", ink: "#357554" },
  glaube: { label: "Glaube & Gebet", color: "#5866b8", ink: "#3c478f" },
  reisen: { label: "Reisen & Ausflüge", color: "#1f9eb3", ink: "#14707f" },
  erholung: { label: "Erholung", color: "#d1935d", ink: "#a36532" },
  lernen: { label: "Lernen", color: "#9575d3", ink: "#6d4dab" },
  kreativ: { label: "Kreativ", color: "#b263ad", ink: "#803f7c" },
  sonstiges: { label: "Sonstiges", color: "#969187", ink: "#6b675e" },
};

// Stable keys keep existing task/occurrence assignments intact when labels change.
export const CATEGORIES = { ...DEFAULT_CATEGORIES };
const CATEGORY_KEY = /^cat[-_][A-Za-z0-9_-]{1,70}$/;
export function isCategoryKey(key) {
  return Object.hasOwn(DEFAULT_CATEGORIES, key) || (typeof key === "string" && CATEGORY_KEY.test(key));
}

export function normalizeCategoryDefinitions(raw) {
  const seen = new Set();
  return (Array.isArray(raw) ? raw : []).filter((item) => {
    if (!item || !isCategoryKey(item.id) || seen.has(item.id) || typeof item.label !== "string" || !item.label.trim()) return false;
    seen.add(item.id);
    return true;
  }).slice(0, 1000).map((item) => passThrough(withMeta({
    id: item.id, label: item.label.trim().slice(0, 60), archived: item.id !== "sonstiges" && Boolean(item.archived),
  }, item), item, new Set(["id", "label", "archived", "meta"])));
}

/** Refresh the display catalog from the live document, never from an import preview. */
export function configureCategories(state) {
  Object.keys(CATEGORIES).forEach((key) => { delete CATEGORIES[key]; });
  Object.entries(DEFAULT_CATEGORIES).forEach(([key, item]) => { CATEGORIES[key] = { ...item }; });
  (state.categoryDefinitions || []).forEach((item) => {
    CATEGORIES[item.id] = { ...(DEFAULT_CATEGORIES[item.id] || DEFAULT_CATEGORIES.sonstiges),
      label: item.label, archived: item.archived };
  });
  // Missing definitions never erase valid custom assignments.
  [...(state.tasks || []), ...(state.ideas || [])].forEach((item) => {
    if (isCategoryKey(item.category) && !CATEGORIES[item.category]) {
      CATEGORIES[item.category] = { ...DEFAULT_CATEGORIES.sonstiges, label: "Eigene Kategorie", archived: true };
    }
  });
}

/** Small inline icon for a category; falls back to "sonstiges". */
export function categoryIcon(key) {
  const safe = Object.prototype.hasOwnProperty.call(DEFAULT_CATEGORIES, key) ? key : "sonstiges";
  return `<svg class="icon cat-icon" aria-hidden="true"><use href="#i-cat-${safe}"/></svg>`;
}

export const PRIORITY_LABELS = { high: "Hoch", normal: "Normal", low: "Niedrig" };
export const GOAL_STATUSES = { active: "Aktiv", paused: "Pausiert", achieved: "Erreicht", archived: "Archiviert" };

/** Cleans the per-task fields an occurrence may override (also used for completion snapshots). */
function sanitizeOverrides(raw) {
  const clean = {};
  if (typeof raw.title === "string" && raw.title.trim()) clean.title = raw.title.trim().slice(0, 120);
  if (typeof raw.notes === "string") clean.notes = raw.notes.slice(0, 500);
  if (Number.isFinite(Number(raw.estimate)) && raw.estimate !== null && raw.estimate !== "") {
    clean.estimate = clamp(Math.round(Number(raw.estimate)), 1, 600);
  }
  if (Object.prototype.hasOwnProperty.call(PRIORITY_LABELS, raw.priority)) clean.priority = raw.priority;
  if (isCategoryKey(raw.category)) clean.category = raw.category;
  if (isClockTime(raw.time)) clean.time = raw.time;
  return clean;
}

/** One stored occurrence of a series: status, time, exception and overrides. */
function sanitizeOccurrence(key, raw) {
  const done = Boolean(raw.done);
  const completedAt = Number(raw.completedAt);
  const record = {
    done,
    completedAt: Number.isFinite(completedAt) ? completedAt : (done ? Date.now() : null),
    spent: clamp(Math.round(Number(raw.spent) || 0), 0, 31622400),
  };
  if (raw.skipped && !done) record.skipped = true;
  if (isISODate(raw.day) && raw.day !== key) record.day = raw.day;
  Object.assign(record, sanitizeOverrides(raw));
  OVERRIDE_FIELDS.forEach((field) => {
    if (record[field] === undefined) delete record[field];
  });
  if (done && raw.snapshot && typeof raw.snapshot === "object") {
    const snapshot = sanitizeOverrides(raw.snapshot);
    if (Object.keys(snapshot).length) record.snapshot = snapshot;
  }
  return record;
}

function normalizeRepeat(rawRepeat, day) {
  return normalizeRule(rawRepeat, day, sanitizeOccurrence);
}

function occurrenceReference(taskId, taskMap) {
  if (typeof taskId !== "string") return null;
  const separator = taskId.lastIndexOf("~");
  if (separator <= 0) return null;
  const seriesId = taskId.slice(0, separator);
  const day = taskId.slice(separator + 1);
  const series = taskMap.get(seriesId);
  if (!series || !series.repeat || !isISODate(day) || day < series.day) return null;
  return { task: series, day };
}

/* Ideen-Inbox: validated here (not in ideas.js) so normalizeState keeps them
   without an import cycle through quick-entry.js. */
export const IDEA_TITLE_MAX = 120;
export const IDEA_NOTES_MAX = 500;
export const NEXT_STEP_MAX = 160;
export const IDEA_LIMIT = 2000;

function cleanCategory(value) {
  return isCategoryKey(value) ? value : null;
}

function cleanTime(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

/** Preserve valid keys added by newer clients, independent of the local SVG catalog. */
function cleanIcon(key) {
  return typeof key === "string" && /^[a-z0-9-]{1,40}$/.test(key) ? key : null;
}

const IDEA_FIELDS = new Set([
  "id", "title", "icon", "notes", "category", "archived", "convertedTo", "createdAt", "updatedAt", "meta",
  "kind", "goalStatus", "targetDate", "convertedAt", "parentGoalId",
]);
const TASK_FIELDS = new Set(["id", "title", "icon", "notes", "nextStep", "day", "category", "priority", "estimate", "spent", "done",
  "completedAt", "cancelledAt", "createdAt", "deferrals", "time", "repeat", "deadline", "goalId", "ideaId", "dependsOn", "meta",
  // Shapes of an expanded occurrence; never stored on a task.
  "seriesId", "occurrenceKey", "isOccurrence"]);
const SESSION_FIELDS = new Set(["id", "taskId", "date", "seconds", "endedAt", "source", "note", "createdAt", "meta"]);
// Top level: export metadata (app, exportedAt) and the import wrapper are not state.
const STATE_FIELDS = new Set(["version", "tasks", "sessions", "ideas", "focusTaskId", "activeTimer", "isDemo",
  "categoryDefinitions", "tombstones", "state", "app", "exportedAt"]);

/** Revision data of a record; only kept when the stored record had some. */
function withMeta(record, raw) {
  if (raw && raw.meta && typeof raw.meta === "object") record.meta = normalizeMeta(raw.meta);
  return record;
}

export function normalizeIdea(raw, now = Date.now()) {
  if (!ideaSchema.safeParse(raw).success) return null;
  const title = raw.title.trim().slice(0, IDEA_TITLE_MAX);
  const createdAt = cleanTime(raw.createdAt, now);
  const converted = raw.convertedTo && typeof raw.convertedTo === "object"
    && typeof raw.convertedTo.taskId === "string" && ID_PATTERN.test(raw.convertedTo.taskId.split("~")[0])
    ? { taskId: raw.convertedTo.taskId.slice(0, 100), day: /^\d{4}-\d{2}-\d{2}$/.test(raw.convertedTo.day) ? raw.convertedTo.day : null }
    : null;
  const isGoalRecord = raw.kind === "goal";
  const idea = {
    id: raw.id,
    title,
    notes: String(raw.notes || "").slice(0, IDEA_NOTES_MAX),
    icon: cleanIcon(raw.icon),
    category: cleanCategory(raw.category),
    archived: Boolean(raw.archived) || Boolean(converted),
    convertedTo: isGoalRecord ? null : converted,
    createdAt,
    updatedAt: cleanTime(raw.updatedAt, createdAt),
  };
  if (isGoalRecord) {
    const rawStatus = Object.prototype.hasOwnProperty.call(GOAL_STATUSES, raw.goalStatus)
      ? raw.goalStatus
      : (raw.archived ? "archived" : "active");
    idea.kind = "goal";
    idea.goalStatus = rawStatus;
    idea.targetDate = isISODate(raw.targetDate) ? raw.targetDate : null;
    idea.convertedAt = cleanTime(raw.convertedAt, createdAt);
    idea.parentGoalId = typeof raw.parentGoalId === "string" && ID_PATTERN.test(raw.parentGoalId) && raw.parentGoalId !== raw.id
      ? raw.parentGoalId
      : null;
    idea.archived = rawStatus === "archived";
  }
  return passThrough(withMeta(idea, raw), raw, IDEA_FIELDS);
}

/** The idea list of a stored state; older exports without ideas give an empty list. */
export function normalizeIdeas(raw, now = Date.now()) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const ideas = [];
  for (const entry of raw) {
    const idea = normalizeIdea(entry, now);
    if (!idea || seen.has(idea.id)) continue;
    seen.add(idea.id);
    ideas.push(idea);
    if (ideas.length >= IDEA_LIMIT) break;
  }
  // Sanitize goal hierarchy: clear orphaned parentGoalId and break any cycles.
  const goalMap = new Map(ideas.filter((item) => item.kind === "goal").map((item) => [item.id, item]));
  goalMap.forEach((goal) => {
    if (goal.parentGoalId && !goalMap.has(goal.parentGoalId)) {
      goal.parentGoalId = null;
    }
  });
  goalMap.forEach((goal) => {
    const visited = new Set([goal.id]);
    let cur = goal;
    while (cur && cur.parentGoalId) {
      if (visited.has(cur.parentGoalId)) {
        goal.parentGoalId = null;
        break;
      }
      visited.add(cur.parentGoalId);
      cur = goalMap.get(cur.parentGoalId);
    }
  });
  return ideas;
}

export function createSeedState() {
  const monday = startOfWeek(new Date());
  const now = Date.now();
  const seeds = [
    { day: 0, title: "Wochenplanung & Prioritäten", category: "orga", estimate: 30, priority: "high", done: true, spent: 26 * 60, notes: "Top 3 festlegen und den Kalender prüfen." },
    { day: 0, title: "Deep Work: Projekt Atlas", category: "arbeit", estimate: 90, priority: "high", done: true, spent: 78 * 60, notes: "Kapitel 2 – Datenmodell schärfen." },
    { day: 0, title: "Team-Sync vorbereiten", category: "arbeit", estimate: 25, priority: "normal", notes: "Agenda und offene Punkte zusammentragen." },
    { day: 1, title: "Konzept-Review mit Jana", category: "arbeit", estimate: 60, priority: "high", time: "10:00", notes: "Feedback zu Variante B einholen." },
    { day: 1, title: "Steuerunterlagen sortieren", category: "finanzen", estimate: 30, priority: "low" },
    { day: 1, title: "Spanisch-Vokabeln", category: "lernen", estimate: 20, priority: "normal" },
    { day: 2, title: "Präsentation: Storyline bauen", category: "arbeit", estimate: 75, priority: "high" },
    { day: 2, title: "Mittagessen mit Lea", category: "soziales", estimate: 60, priority: "normal", time: "12:30" },
    { day: 2, title: "Krafttraining", category: "gesundheit", estimate: 45, priority: "low" },
    { day: 3, title: "Prototyp testen", category: "arbeit", estimate: 60, priority: "normal" },
    { day: 3, title: "Buch: Die Kunst des Fokus", category: "lernen", estimate: 30, priority: "low" },
    { day: 4, title: "Wochenreview & Inbox aufräumen", category: "orga", estimate: 25, priority: "normal" },
    { day: 4, title: "Date Night", category: "familie", estimate: 120, priority: "normal", time: "19:30" },
    { day: 5, title: "Wocheneinkauf", category: "haushalt", estimate: 45, priority: "normal" },
    { day: 5, title: "Filmabend", category: "erholung", estimate: 120, priority: "low" },
    { day: 6, title: "Spaziergang & Wochenstart planen", category: "privat", estimate: 50, priority: "normal" },
    { day: 6, title: "Fotobuch gestalten", category: "kreativ", estimate: 60, priority: "low" },
  ];

  const tasks = seeds.map((seed, index) => ({
    id: `seed-${index + 1}`,
    title: seed.title,
    notes: seed.notes || "",
    day: isoDate(addDays(monday, seed.day)),
    category: seed.category,
    priority: seed.priority || "normal",
    estimate: seed.estimate,
    spent: seed.spent || 0,
    done: Boolean(seed.done),
    completedAt: seed.done ? now - ((seeds.length - index) * 12 * 60 * 1000) : null,
    createdAt: now - ((seeds.length - index) * 60000),
    time: seed.time || null,
    repeat: null,
  }));

  const sessions = tasks
    .filter((task) => task.done && task.spent > 0)
    .map((task, index) => ({
      id: `seed-session-${index + 1}`,
      taskId: task.id,
      date: task.day,
      seconds: task.spent,
      endedAt: new Date(now - ((index + 1) * 42 * 60 * 1000)).toISOString(),
      source: "timer",
      note: "",
    }));

  // A few parked thoughts, so the Ideen-Inbox does not start empty in the demo.
  const ideas = [
    { id: "seed-idea-1", title: "Podcast über Gartenplanung anhören", category: "lernen", ago: 2 },
    { id: "seed-idea-2", title: "Familienausflug an den See im Frühling", notes: "Picknick, Fahrräder? Wetter abwarten.", category: "reisen", ago: 5 },
    { id: "seed-idea-3", title: "Ablagesystem für Behördenpost überlegen", ago: 9 },
  ].map((idea) => normalizeIdea({ ...idea, createdAt: now - idea.ago * 86400000 }, now)).filter(Boolean);

  return {
    version: 1,
    tasks,
    sessions,
    ideas,
    focusTaskId: tasks[2] ? tasks[2].id : null,
    activeTimer: null,
    isDemo: true,
    tombstones: normalizeTombstones(null),
  };
}

export function createEmptyState() {
  return {
    version: 1,
    tasks: [],
    sessions: [],
    ideas: [],
    categoryDefinitions: [],
    focusTaskId: null,
    activeTimer: null,
    isDemo: false,
    tombstones: normalizeTombstones(null),
  };
}

export function normalizeState(raw) {
  const source = raw && raw.state ? raw.state : raw;
  if (!stateSchema.safeParse(source).success) {
    throw new Error("Ungültiges Datenformat");
  }

  // Ideas (including goals with kind === "goal") are normalized first so task.goalId
  // can be checked against valid goal IDs without leaving orphaned references.
  const ideas = normalizeIdeas(source.ideas);
  const validGoalIds = new Set(ideas.filter((item) => item.kind === "goal").map((item) => item.id));
  const validIdeaIds = new Set(ideas.filter((item) => item.kind !== "goal").map((item) => item.id));

  const usedIds = new Set();
  const tasks = source.tasks.map((task, index) => {
    if (!taskSchema.safeParse(task).success) {
      return null;
    }

    const goalId = typeof task.goalId === "string" && ID_PATTERN.test(task.goalId) && validGoalIds.has(task.goalId)
      ? task.goalId
      : null;
    const ideaId = typeof task.ideaId === "string" && ID_PATTERN.test(task.ideaId) && validIdeaIds.has(task.ideaId)
      ? task.ideaId
      : null;
    const hasParentLink = Boolean(goalId || ideaId);
    const day = isISODate(task.day) ? task.day : null;
    if (!day && (!hasParentLink || task.repeat)) {
      return null;
    }

    let id = typeof task.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(task.id)
      ? task.id
      : uid("task");
    while (usedIds.has(id)) id = uid("task");
    usedIds.add(id);

    const estimate = clamp(Math.round(Number(task.estimate) || 30), 1, 600);
    const spent = clamp(Math.round(Number(task.spent) || 0), 0, 31622400);
    const createdAt = Number(task.createdAt);
    const completedAt = Number(task.completedAt);
    const category = isCategoryKey(task.category) ? task.category : "sonstiges";
    const priority = Object.prototype.hasOwnProperty.call(PRIORITY_LABELS, task.priority) ? task.priority : "normal";
    const repeat = day ? normalizeRepeat(task.repeat, day) : null;

    // Separate field clocks may have selected both terminal states. Completion wins ties.
    const cancelled = !repeat && Number.isFinite(task.cancelledAt)
      && (!task.done || !Number.isFinite(task.completedAt) || task.cancelledAt > completedAt);
    const done = Boolean(task.done) && !cancelled;
    const clean = {
      id,
      title: task.title.trim().slice(0, 120),
      notes: String(task.notes || "").slice(0, 500),
      nextStep: typeof task.nextStep === "string" ? task.nextStep.trim().slice(0, NEXT_STEP_MAX) : "",
      day,
      icon: cleanIcon(task.icon),
      category,
      priority,
      estimate,
      spent,
      done,
      cancelledAt: cancelled ? task.cancelledAt : null,
      completedAt: done ? (Number.isFinite(completedAt) ? completedAt : Date.now()) : null,
      createdAt: Number.isFinite(createdAt) ? createdAt : Date.now() + index,
      // How often the task already wandered from a past day to a later one.
      deferrals: clamp(Math.round(Number(task.deferrals) || 0), 0, 999),
      // Fixed start time ("HH:MM", local wall clock) or null for a flexible task.
      // Independent of priority: importance and timing are separate questions.
      time: day && isClockTime(task.time) ? task.time : null,
      repeat,
      // Optional "spätestens fertig am"; only single tasks have one. A deadline
      // before the planned day is kept: the task then shows it is too late.
      deadline: !repeat && isISODate(task.deadline) ? task.deadline : null,
      // Optional links to a goal or idea stored in state.ideas.
      goalId,
      ideaId,
    };
    // Optional "baut auf … auf" links, only present once the user set some.
    const dependsOn = normalizeDependsOn(task.dependsOn, id);
    if (dependsOn) clean.dependsOn = dependsOn;
    return passThrough(withMeta(clean, task), task, TASK_FIELDS);
  }).filter(Boolean);

  const taskMap = new Map(tasks.map((task) => [task.id, task]));
  // Prerequisites that no longer exist (deleted, not imported) are dropped.
  tasks.forEach((task) => {
    if (task.dependsOn) task.dependsOn = task.dependsOn.filter((id) => taskMap.has(id));
  });
  const usedSessionIds = new Set();
  const sessions = (Array.isArray(source.sessions) ? source.sessions : [])
    .filter((session) => sessionSchema.safeParse(session).success
      && (taskMap.has(session.taskId) || occurrenceReference(session.taskId, taskMap)))
    .map((session) => {
      const reference = occurrenceReference(session.taskId, taskMap);
      const task = taskMap.get(session.taskId) || reference.task;
      const endedAt = Date.parse(session.endedAt);
      const createdAt = Number(session.createdAt);
      let id = typeof session.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(session.id) ? session.id : uid("session");
      // Two bookings must never share an id, otherwise editing one would edit both.
      while (usedSessionIds.has(id)) id = uid("session");
      usedSessionIds.add(id);
      const entry = {
        id,
        taskId: session.taskId,
        date: isISODate(session.date) ? session.date : (reference ? reference.day : (task.day || isoDate(new Date()))),
        seconds: clamp(Math.round(Number(session.seconds) || 0), 1, 31622400),
        endedAt: Number.isFinite(endedAt) ? new Date(endedAt).toISOString() : new Date().toISOString(),
        source: ENTRY_SOURCES.includes(session.source) ? session.source : "timer",
        note: String(session.note || "").trim().slice(0, MAX_NOTE_LENGTH),
      };
      if (Number.isFinite(createdAt)) entry.createdAt = createdAt;
      return passThrough(withMeta(entry, session), session, SESSION_FIELDS);
    });

  // Older versions kept task.spent as a separate counter. Time that is not
  // covered by bookings becomes one booking, so totals stay identical while
  // the bookings turn into the single source of truth.
  const bookedByTask = new Map();
  sessions.forEach((entry) => {
    bookedByTask.set(entry.taskId, (bookedByTask.get(entry.taskId) || 0) + entry.seconds);
  });
  const addLegacyEntry = (taskId, day, seconds, completedAt) => {
    if (seconds <= 0) return;
    const ended = Number.isFinite(completedAt) && completedAt > 0 ? new Date(completedAt) : parseISODate(day);
    let id = uid("session");
    while (usedSessionIds.has(id)) id = uid("session");
    usedSessionIds.add(id);
    sessions.push({
      id,
      taskId,
      date: day,
      seconds,
      endedAt: ended.toISOString(),
      source: "manual",
      note: LEGACY_ENTRY_NOTE,
    });
  };
  tasks.forEach((task) => {
    if (task.repeat) {
      Object.entries(task.repeat.occurrences).forEach(([day, occurrence]) => {
        const occurrenceId = `${task.id}~${day}`;
        addLegacyEntry(occurrenceId, day, occurrence.spent - (bookedByTask.get(occurrenceId) || 0), occurrence.completedAt);
      });
    } else {
      addLegacyEntry(task.id, task.day || isoDate(new Date()), task.spent - (bookedByTask.get(task.id) || 0), task.completedAt);
    }
  });
  syncTrackedTime({ tasks, sessions });

  let activeTimer = null;
  if (source.activeTimer && (taskMap.has(source.activeTimer.taskId) || occurrenceReference(source.activeTimer.taskId, taskMap))) {
    const directTask = taskMap.get(source.activeTimer.taskId);
    const reference = occurrenceReference(source.activeTimer.taskId, taskMap)
      || (directTask && directTask.repeat ? { task: directTask, day: directTask.day } : null);
    const activeTask = directTask || reference.task;
    const activeDone = reference
      ? Boolean(activeTask.repeat.occurrences[reference.day]?.done || activeTask.repeat.occurrences[reference.day]?.skipped)
      : isSettled(activeTask);
    const startedAt = Number(source.activeTimer.startedAt);
    const now = Date.now();
    if (!activeDone && Number.isFinite(startedAt) && startedAt <= now + 60000 && startedAt >= now - 7 * 86400000) {
      activeTimer = {
        taskId: reference && directTask ? `${activeTask.id}~${reference.day}` : source.activeTimer.taskId,
        startedAt,
      };
    }
  }

  let focusTaskId = null;
  if (typeof source.focusTaskId === "string") {
    const directTask = taskMap.get(source.focusTaskId);
    const reference = occurrenceReference(source.focusTaskId, taskMap)
      || (directTask && directTask.repeat ? { task: directTask, day: directTask.day } : null);
    const focusTask = directTask || (reference && reference.task);
    const focusDone = reference
      ? Boolean(focusTask.repeat.occurrences[reference.day]?.done || focusTask.repeat.occurrences[reference.day]?.skipped)
      : (focusTask && isSettled(focusTask));
    if (focusTask && !focusDone) {
      focusTaskId = reference && directTask ? `${focusTask.id}~${reference.day}` : source.focusTaskId;
    }
  }

  const result = {
    version: 1,
    tasks,
    sessions,
    // Ideas (including goals) are kept apart from tasks; older data without them gets an empty inbox.
    ideas,
    categoryDefinitions: normalizeCategoryDefinitions(source.categoryDefinitions),
    focusTaskId,
    activeTimer,
    isDemo: Boolean(source.isDemo),
    // Who deleted what when, so a merge does not bring deleted records back.
    tombstones: normalizeTombstones(source.tombstones),
  };
  // Lists or settings of a newer version survive a round trip through this one.
  return passThrough(result, source, STATE_FIELDS);
}
