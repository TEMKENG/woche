/**
 * @module goals
 * @description Pure domain logic for the Goals system (`Idee -> Ziel -> Aufgaben`).
 *
 * Goals live inside the existing `state.ideas` collection using `kind: "goal"`
 * so no new top-level collection or schema version bump is required. An idea
 * converted into a goal preserves its original `id`, `title`, `notes`,
 * `category` and `createdAt`, while tasks link to a goal via scalar `task.goalId`.
 *
 * Pure module: no DOM access, no storage access, no implicit clock.
 */
import { isCancelled, CATEGORIES, GOAL_STATUSES, IDEA_NOTES_MAX, IDEA_TITLE_MAX, normalizeIdea } from "./state-model.js";
import { isISODate } from "./date-utils.js";
import { fold } from "./quick-entry.js";
import { categoryFilter, passesCategoryFilter, splitCategoryQuery } from "./category-search.js";

export { GOAL_STATUSES } from "./state-model.js";

/**
 * Status display order for sorting goals in the overview.
 * @type {Record<string, number>}
 */
const STATUS_RANK = {
  active: 0,
  paused: 1,
  achieved: 2,
  archived: 3,
};

/**
 * Checks whether an entry in `state.ideas` represents a goal.
 *
 * @param {object | null | undefined} item - Candidate record from `state.ideas`.
 * @returns {boolean} `true` when the record is a goal (`kind === "goal"`).
 */
export function isGoal(item) {
  return Boolean(item && item.kind === "goal");
}

/**
 * Checks whether an entry in `state.ideas` is a regular (non-goal) idea.
 *
 * @param {object | null | undefined} item - Candidate record from `state.ideas`.
 * @returns {boolean} `true` when the record is a plain idea.
 */
export function isPlainIdea(item) {
  return Boolean(item && item.kind !== "goal");
}

/**
 * Filters all goal records from `state.ideas`.
 *
 * @param {Array<object>} ideas - Full `state.ideas` array.
 * @returns {Array<object>} All records where `kind === "goal"`.
 */
export function goalsFromIdeas(ideas) {
  if (!Array.isArray(ideas)) return [];
  return ideas.filter(isGoal);
}

/**
 * Creates a normalized goal record directly (without an intermediate idea).
 *
 * @param {object} params - Goal fields.
 * @param {string} params.id - Unique identifier (e.g. from `uid("goal")`).
 * @param {string} params.title - Goal title (max 120 characters).
 * @param {string} [params.notes=""] - Optional description/notes (max 500 characters).
 * @param {string | null} [params.category=null] - Optional category key from `CATEGORIES`.
 * @param {string} [params.goalStatus="active"] - Initial goal status (`active`, `paused`, `achieved`, `archived`).
 * @param {string | null} [params.targetDate=null] - Optional ISO date (`YYYY-MM-DD`).
 * @param {number} [params.now=Date.now()] - Creation timestamp in ms.
 * @returns {object | null} Normalized goal object or `null` if invalid.
 */
export function createGoal({
  id,
  title,
  notes = "",
  icon = null,
  category = null,
  goalStatus = "active",
  targetDate = null,
  now = Date.now(),
}) {
  const status = Object.prototype.hasOwnProperty.call(GOAL_STATUSES, goalStatus) ? goalStatus : "active";
  return normalizeIdea({
    id,
    title: String(title || "").trim().slice(0, IDEA_TITLE_MAX),
    notes: String(notes || "").slice(0, IDEA_NOTES_MAX),
    icon,
    category,
    kind: "goal",
    goalStatus: status,
    targetDate: isISODate(targetDate) ? targetDate : null,
    archived: status === "archived",
    convertedAt: now,
    createdAt: now,
    updatedAt: now,
  }, now);
}

/**
 * Converts an existing idea into a goal in an idempotent way.
 *
 * - If the record is already a goal, returns `{ ok: true, goal: idea, alreadyGoal: true }`.
 * - If the idea was already converted into a single task or archived, refuses conversion
 *   so its existing lifecycle is respected (`{ ok: false, reason }`).
 * - Otherwise preserves `id`, `title`, `notes`, `category` and `createdAt`, sets
 *   `kind: "goal"`, `goalStatus: "active"`, and stamps `convertedAt` / `updatedAt`.
 *
 * @param {object | null | undefined} idea - Idea record to convert.
 * @param {number} [now=Date.now()] - Conversion timestamp in ms.
 * @returns {{ ok: boolean, goal: object | null, alreadyGoal: boolean, reason: string | null }} Conversion outcome.
 */
export function convertIdeaToGoal(idea, now = Date.now()) {
  if (!idea || typeof idea !== "object") {
    return { ok: false, goal: null, alreadyGoal: false, reason: "missing" };
  }
  if (isGoal(idea)) {
    return { ok: true, goal: idea, alreadyGoal: true, reason: null };
  }
  if (idea.convertedTo) {
    return { ok: false, goal: null, alreadyGoal: false, reason: "converted_to_task" };
  }
  if (idea.archived) {
    return { ok: false, goal: null, alreadyGoal: false, reason: "archived" };
  }
  const goal = normalizeIdea({
    ...idea,
    kind: "goal",
    goalStatus: "active",
    targetDate: null,
    archived: false,
    convertedAt: now,
    updatedAt: now,
  }, now);
  return { ok: Boolean(goal), goal, alreadyGoal: false, reason: goal ? null : "invalid" };
}

/**
 * Returns all tasks assigned to a specific goal, partitioned into open and done.
 *
 * @param {string} goalId - Target goal identifier.
 * @param {Array<object>} tasks - Full `state.tasks` array.
 * @returns {{ open: Array<object>, done: Array<object>, all: Array<object> }} Linked tasks.
 */
export function goalTasks(goalId, tasks) {
  if (!goalId || !Array.isArray(tasks)) return { open: [], done: [], all: [] };
  const all = tasks.filter((task) => task && !isCancelled(task) && task.goalId === goalId);
  const open = [];
  const done = [];
  all.forEach((task) => (task.done ? done : open).push(task));
  open.sort((a, b) => {
    if (a.day && b.day) return a.day.localeCompare(b.day);
    if (a.day && !b.day) return -1;
    if (!a.day && b.day) return 1;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
  done.sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  return { open, done, all };
}

/**
 * Deterministically computes goal progress from its linked tasks.
 * Never persisted on the goal itself so progress can never drift out of sync.
 *
 * @param {string} goalId - Target goal identifier.
 * @param {Array<object>} tasks - Full `state.tasks` array.
 * @returns {{ total: number, done: number, open: number, percent: number }} Progress summary.
 */
export function computeGoalProgress(goalId, tasks) {
  const { open, done, all } = goalTasks(goalId, tasks);
  const total = all.length;
  const percent = total > 0 ? Math.round((done.length / total) * 100) : 0;
  return { total, done: done.length, open: open.length, percent };
}

function goalSearchText(goal) {
  const category = goal.category ? CATEGORIES[goal.category] : null;
  const statusLabel = GOAL_STATUSES[goal.goalStatus] || "";
  return fold([
    goal.title,
    goal.notes,
    category ? category.label : "",
    goal.category || "",
    statusLabel,
  ].join(" | "));
}

/**
 * Filters goals by status and optional text/`#category` search query.
 *
 * @param {Array<object>} goals - List of goal records.
 * @param {object} [options={}] - Filter options.
 * @param {string} [options.status="all"] - Status filter (`all`, `active`, `paused`, `achieved`, `archived`).
 * @param {string} [options.query=""] - Search text, optionally containing `#category`.
 * @returns {Array<object>} Filtered goals.
 */
export function filterGoals(goals, { status = "all", query = "" } = {}) {
  const list = Array.isArray(goals) ? goals.filter(isGoal) : [];
  const statusFiltered = status && status !== "all"
    ? list.filter((goal) => (goal.goalStatus || "active") === status)
    : list;

  const trimmed = String(query || "").trim();
  if (!trimmed) return statusFiltered.slice();

  const catFilter = categoryFilter(trimmed);
  const words = fold(splitCategoryQuery(trimmed).words.join(" ")).split(/\s+/).filter(Boolean);
  return statusFiltered.filter((goal) => {
    if (!passesCategoryFilter(catFilter, goal.category)) return false;
    const text = goalSearchText(goal);
    return words.every((word) => text.includes(word));
  });
}

/**
 * Sorts goals by status priority (`active`, `paused`, `achieved`, `archived`),
 * then by nearest optional target date, then newest updated first.
 *
 * @param {Array<object>} goals - Goal records to sort.
 * @returns {Array<object>} Sorted shallow copy.
 */
export function sortGoals(goals) {
  return (Array.isArray(goals) ? goals.slice() : []).sort((a, b) => {
    const rankA = STATUS_RANK[a.goalStatus] ?? 9;
    const rankB = STATUS_RANK[b.goalStatus] ?? 9;
    if (rankA !== rankB) return rankA - rankB;
    if (a.targetDate && b.targetDate && a.targetDate !== b.targetDate) {
      return a.targetDate.localeCompare(b.targetDate);
    }
    if (a.targetDate && !b.targetDate) return -1;
    if (!a.targetDate && b.targetDate) return 1;
    return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
  });
}

/**
 * Produces prefill fields for the task dialog when creating a task from a goal.
 *
 * @param {object} goal - Source goal record.
 * @returns {{ goalId: string, icon: string | null, category: string }} Task draft defaults.
 */
export function taskDraftFromGoal(goal) {
  return {
    goalId: goal.id,
    icon: goal.icon ?? null,
    category: goal.category || "sonstiges",
  };
}
