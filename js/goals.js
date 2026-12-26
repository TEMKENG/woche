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
 * @param {string | null} [params.parentGoalId=null] - Optional parent goal ID for nested hierarchies.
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
  parentGoalId = null,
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
    parentGoalId: parentGoalId || null,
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
    parentGoalId: null,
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
 * Returns direct child goals whose `parentGoalId` equals `goalId`.
 *
 * @param {string} goalId - Parent goal identifier.
 * @param {Array<object>} goals - Goal records (or full `state.ideas` array).
 * @returns {Array<object>} Direct child goals.
 */
export function goalChildren(goalId, goals) {
  if (!goalId || !Array.isArray(goals)) return [];
  return goals.filter((item) => isGoal(item) && item.parentGoalId === goalId);
}

/**
 * Returns ancestor goal records from immediate parent up to root (cycle-safe).
 *
 * @param {string} goalId - Starting goal identifier.
 * @param {Array<object>} goals - Goal records (or full `state.ideas` array).
 * @returns {Array<object>} Ancestor goals ordered parent → root.
 */
export function goalAncestors(goalId, goals) {
  if (!goalId || !Array.isArray(goals)) return [];
  const byId = new Map(goals.filter(isGoal).map((goal) => [goal.id, goal]));
  const start = byId.get(goalId);
  if (!start) return [];
  const ancestors = [];
  const visited = new Set([goalId]);
  let curId = start.parentGoalId;
  while (curId && !visited.has(curId)) {
    const parent = byId.get(curId);
    if (!parent) break;
    visited.add(curId);
    ancestors.push(parent);
    curId = parent.parentGoalId;
  }
  return ancestors;
}

/**
 * Returns all descendant goal records at arbitrary depth (cycle-safe).
 *
 * @param {string} goalId - Root goal identifier.
 * @param {Array<object>} goals - Goal records (or full `state.ideas` array).
 * @returns {Array<object>} All descendant goals.
 */
export function goalDescendants(goalId, goals) {
  if (!goalId || !Array.isArray(goals)) return [];
  const childrenByParent = new Map();
  goals.filter(isGoal).forEach((goal) => {
    if (!goal.parentGoalId) return;
    if (!childrenByParent.has(goal.parentGoalId)) childrenByParent.set(goal.parentGoalId, []);
    childrenByParent.get(goal.parentGoalId).push(goal);
  });
  const descendants = [];
  const visited = new Set([goalId]);
  const stack = [...(childrenByParent.get(goalId) || [])];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || visited.has(current.id)) continue;
    visited.add(current.id);
    descendants.push(current);
    const kids = childrenByParent.get(current.id);
    if (kids && kids.length) stack.push(...kids);
  }
  return descendants;
}

/**
 * Returns the nesting depth of a goal (0 for root goals).
 *
 * @param {string} goalId - Goal identifier.
 * @param {Array<object>} goals - Goal records (or full `state.ideas` array).
 * @returns {number} Depth count.
 */
export function goalDepth(goalId, goals) {
  return goalAncestors(goalId, goals).length;
}

/**
 * Checks whether setting `targetParentId` as parent of `goalId` would create a cycle.
 *
 * @param {string} goalId - Goal being moved.
 * @param {string | null} targetParentId - Proposed parent goal ID.
 * @param {Array<object>} goals - Goal records (or full `state.ideas` array).
 * @returns {boolean} `true` if invalid or cyclic.
 */
export function wouldCreateGoalCycle(goalId, targetParentId, goals) {
  if (!goalId || !targetParentId) return false;
  if (goalId === targetParentId) return true;
  if (!Array.isArray(goals)) return false;
  const targetExists = goals.some((item) => isGoal(item) && item.id === targetParentId);
  if (!targetExists) return true;
  return goalDescendants(goalId, goals).some((desc) => desc.id === targetParentId);
}

/**
 * Checks whether `goalId` can be nested under `targetParentId` (`null` means root).
 *
 * @param {string} goalId - Goal being moved.
 * @param {string | null} targetParentId - Proposed parent goal ID or `null` for root.
 * @param {Array<object>} goals - Goal records (or full `state.ideas` array).
 * @returns {boolean} `true` when the move is valid.
 */
export function canNestGoal(goalId, targetParentId, goals) {
  if (!goalId) return false;
  if (targetParentId === null || targetParentId === undefined || targetParentId === "") return true;
  return !wouldCreateGoalCycle(goalId, targetParentId, goals);
}

/**
 * Orders goals into a flat depth-first tree list for hierarchical display.
 * Goals whose parent is absent from `goals` appear at root level so filtered
 * subsets remain visible.
 *
 * @param {Array<object>} goals - Goal records to order.
 * @param {((a: object, b: object) => number) | null} [comparator=null] - Optional sibling comparator.
 * @returns {Array<{ goal: object, depth: number, childCount: number }>} Flattened tree entries.
 */
export function goalTreeOrder(goals, comparator = null) {
  const list = Array.isArray(goals) ? goals.filter(isGoal) : [];
  const presentIds = new Set(list.map((g) => g.id));
  const childrenByParent = new Map();
  const roots = [];
  list.forEach((goal) => {
    if (goal.parentGoalId && presentIds.has(goal.parentGoalId) && goal.parentGoalId !== goal.id) {
      if (!childrenByParent.has(goal.parentGoalId)) childrenByParent.set(goal.parentGoalId, []);
      childrenByParent.get(goal.parentGoalId).push(goal);
    } else {
      roots.push(goal);
    }
  });
  const sortSiblings = (items) => (comparator ? items.slice().sort(comparator) : sortGoals(items));
  const result = [];
  const visited = new Set();
  const visit = (goal, depth) => {
    if (!goal || visited.has(goal.id)) return;
    visited.add(goal.id);
    const kids = sortSiblings(childrenByParent.get(goal.id) || []);
    result.push({ goal, depth, childCount: kids.length });
    kids.forEach((kid) => visit(kid, depth + 1));
  };
  sortSiblings(roots).forEach((root) => visit(root, 0));
  // Safety net: append any unvisited nodes (defensive against malformed input).
  list.forEach((goal) => {
    if (!visited.has(goal.id)) visit(goal, 0);
  });
  return result;
}

/**
 * Deterministically computes goal progress from its linked tasks and, when
 * `goals` is provided, aggregates progress across all nested subgoals.
 * Never persisted on the goal itself so progress can never drift out of sync.
 *
 * @param {string} goalId - Target goal identifier.
 * @param {Array<object>} tasks - Full `state.tasks` array.
 * @param {Array<object> | null} [goals=null] - Optional goal list for hierarchical rollup.
 * @returns {{ total: number, done: number, open: number, percent: number }} Progress summary.
 */
export function computeGoalProgress(goalId, tasks, goals = null) {
  if (!goalId || !Array.isArray(tasks)) return { total: 0, done: 0, open: 0, percent: 0 };
  if (Array.isArray(goals)) {
    const descendants = goalDescendants(goalId, goals);
    if (descendants.length > 0) {
      const subtreeIds = new Set([goalId, ...descendants.map((goal) => goal.id)]);
      const subtreeTasks = tasks.filter((task) => task && !isCancelled(task) && subtreeIds.has(task.goalId));
      const total = subtreeTasks.length;
      if (total > 0) {
        const done = subtreeTasks.filter((task) => task.done).length;
        return { total, done, open: total - done, percent: Math.round((done / total) * 100) };
      }
      const directChildren = goalChildren(goalId, goals);
      const achieved = directChildren.filter((goal) => goal.goalStatus === "achieved").length;
      const percent = directChildren.length > 0 ? Math.round((achieved / directChildren.length) * 100) : 0;
      return { total: 0, done: 0, open: 0, percent };
    }
  }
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
