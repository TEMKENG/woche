/*
 * Ideen-Inbox (Ideenparkplatz): Gedanken festhalten, ohne sie zu planen.
 *
 * Eine Idee ist bewusst KEINE Aufgabe: Sie hat keinen Tag, keine Dauer,
 * keine Priorität und keine Uhrzeit. Ideen liegen deshalb in einer eigenen
 * Liste `state.ideas` und tauchen weder im Fokus noch im Kalender, in der
 * Prognose, der Weichenstellung oder im Lückenlotsen auf. Erst eine bewusste
 * Umwandlung macht aus einer Idee eine Aufgabe; die Idee wird dann archiviert
 * und merkt sich, wohin sie gewandert ist.
 *
 * Reine Funktionen ohne DOM.
 */
import { isCancelled, CATEGORIES, IDEA_TITLE_MAX, normalizeIdea } from "./state-model.js";
import { fold, resolveCategoryTag } from "./quick-entry.js";
import { categoryFilter, passesCategoryFilter, splitCategoryQuery } from "./category-search.js";

export { IDEA_LIMIT, IDEA_NOTES_MAX, IDEA_TITLE_MAX, normalizeIdea, normalizeIdeas } from "./state-model.js";

/**
 * Reads a quick capture like "Podcast über Gärtnern #kreativ".
 * `#kategorie` works like in the Schnellzeile (also abbreviated); unknown
 * #words stay in the title. Nothing else is interpreted: an idea has no day,
 * so "morgen" or "1h" remain words of the thought.
 */
export function parseIdeaText(text) {
  const parts = String(text || "").trim().split(/\s+/).filter(Boolean);
  let category = null;
  const titleParts = [];
  for (const part of parts) {
    if (part.startsWith("#") && part.length > 1) {
      const resolved = resolveCategoryTag(part.slice(1));
      if (resolved && !category) {
        category = resolved;
        continue;
      }
    }
    titleParts.push(part);
  }
  return { title: titleParts.join(" ").slice(0, IDEA_TITLE_MAX), category };
}

export function createIdea({ id, title, notes = "", category = null, icon = null, now = Date.now() }) {
  return normalizeIdea({ id, title, notes, category, icon, createdAt: now, updatedAt: now }, now);
}

function ideaSearchText(idea) {
  const category = idea.category ? CATEGORIES[idea.category] : null;
  return fold([idea.title, idea.notes, category ? category.label : "", idea.category || ""].join(" | "));
}

/**
 * Every word of the query must appear (AND), umlauts folded, like the focus
 * search; "#term" filters by category label or key ("#Gebe" -> Glaube & Gebet).
 */
export function filterIdeas(ideas, query) {
  const filter = categoryFilter(query || "");
  const words = fold(splitCategoryQuery(query || "").words.join(" ")).split(/\s+/).filter(Boolean);
  if (!words.length && !filter) return ideas.slice();
  return ideas.filter((idea) => {
    if (!passesCategoryFilter(filter, idea.category)) return false;
    const text = ideaSearchText(idea);
    return words.every((word) => text.includes(word));
  });
}

/** Newest first: the latest thought is the one you are most likely to look for. */
export function sortIdeas(ideas) {
  return ideas.slice().sort((a, b) => b.createdAt - a.createdAt);
}

/** Splits into the open inbox and the archive (converted ideas belong to the archive; goals live in the Goals view). */
export function partitionIdeas(ideas) {
  const open = [];
  const archived = [];
  ideas.forEach((idea) => {
    if (!idea || idea.kind === "goal") return;
    (idea.archived ? archived : open).push(idea);
  });
  return { open: sortIdeas(open), archived: sortIdeas(archived) };
}

/** Marks an idea as turned into a task; content stays so nothing is lost. */
export function markConverted(idea, task, now = Date.now()) {
  return { ...idea, archived: true, convertedTo: { taskId: task.id, day: task.day }, updatedAt: now };
}

/** Prefill for the task dialog: title and notes carry over, the category if the idea had one. */
export function taskDraftFromIdea(idea) {
  return { icon: idea.icon ?? null, ideaId: idea.id, title: idea.title, notes: idea.notes, category: idea.category };
}

/** Returns all tasks assigned to an idea, partitioned into open and done. */
export function ideaTasks(ideaId, tasks) {
  if (!ideaId || !Array.isArray(tasks)) return { open: [], done: [], all: [] };
  const all = tasks.filter((task) => task && !isCancelled(task) && task.ideaId === ideaId);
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
