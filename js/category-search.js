import { CATEGORIES } from "./state-model.js";

/* ==========================================================================
   Finding categories by what people type: the visible label as well as the
   stored key. "#Gebe" finds "Glaube & Gebet", "#behorde" and "#behörde"
   find "Behörden & Papiere". One mechanism for every category; the focus
   search, the idea search and the quick entry all use it.
   ========================================================================== */

/** Both ways people write umlauts: "ä" as "ae" and as "a". Lower case, no accents, ß → ss. */
export function searchVariants(text) {
  const lower = String(text ?? "").toLowerCase().replace(/ß/g, "ss");
  const spelled = lower.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
  const stripped = lower.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const clean = (value) => value.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return [...new Set([clean(spelled), stripped])];
}

/** Words of a text, each in both spellings; "&", "-" and other signs separate words. */
function wordsOf(text) {
  return searchVariants(text).flatMap((variant) => variant.split(/[^a-z0-9]+/).filter(Boolean));
}

function compactOf(text) {
  return searchVariants(text).map((variant) => variant.replace(/[^a-z0-9]+/g, ""));
}

const categorySearchIndex = () => Object.entries(CATEGORIES).map(([key, category], order) => ({
  key,
  order,
  label: category.label,
  words: [...new Set([...wordsOf(key), ...wordsOf(category.label)])],
  compact: [...new Set([...compactOf(key), ...compactOf(category.label)])],
}));

/**
 * Categories matching a search term (with or without a leading "#"),
 * best first: exact word or key (0), a word or the key starting with the
 * term (1), and only if nothing starts with it, the term anywhere in the
 * label (2, from three letters on). Returns [{ key, label, score }].
 */
export function matchCategories(term) {
  const terms = compactOf(String(term ?? "").replace(/^#/, "")).filter(Boolean);
  if (!terms.length) return [];
  const scored = [];
  categorySearchIndex().forEach((entry) => {
    let score = Infinity;
    terms.forEach((wanted) => {
      if (entry.words.includes(wanted) || entry.compact.includes(wanted)) score = Math.min(score, 0);
      else if (entry.words.some((word) => word.startsWith(wanted)) || entry.compact.some((text) => text.startsWith(wanted))) {
        score = Math.min(score, 1);
      } else if (wanted.length >= 3 && entry.compact.some((text) => text.includes(wanted))) score = Math.min(score, 2);
    });
    if (score < Infinity) scored.push({ key: entry.key, label: entry.label, score, order: entry.order });
  });
  const best = scored.some((item) => item.score <= 1) ? scored.filter((item) => item.score <= 1) : scored;
  return best
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map(({ key, label, score }) => ({ key, label, score }));
}

/** Splits a query into category terms ("#…") and plain words. */
export function splitCategoryQuery(query) {
  const categoryTerms = [];
  const words = [];
  String(query ?? "").split(/\s+/).filter(Boolean).forEach((token) => {
    if (token.startsWith("#")) {
      if (token.length > 1) categoryTerms.push(token.slice(1));
    } else {
      words.push(token);
    }
  });
  return { categoryTerms, words };
}

/**
 * The category filter of a query: one set of allowed keys per "#term"
 * (a record must fit every term), or null when the query has no "#term".
 */
export function categoryFilter(query) {
  const { categoryTerms } = splitCategoryQuery(query);
  if (!categoryTerms.length) return null;
  return categoryTerms.map((term) => new Set(matchCategories(term).map((match) => match.key)));
}

/** True when a record's category passes the filter from categoryFilter(). */
export function passesCategoryFilter(filter, categoryKey) {
  return !filter || filter.every((allowed) => allowed.has(categoryKey));
}
