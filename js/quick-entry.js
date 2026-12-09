import { addDays, isISODate, isoDate, parseISODate } from "./date-utils.js";
import { CATEGORIES } from "./state-model.js";
import { matchCategories } from "./category-search.js";

/* ==========================================================================
   quick-entry.js — Schnellzeile
   Turns one line like "Steuer morgen 1,5h #finanzen !" into a task draft.
   Only tokens with an explicit marker are interpreted (a weekday name, a
   duration WITH unit, #category, !), so ordinary titles such as
   "3 Kinder abholen" stay untouched. The category without # is suggested
   from a small German dictionary plus the user's own earlier titles.
   Pure functions, no DOM access.
   ========================================================================== */

// Derived from state-model.js so a new category is recognised as #tag at once.
export const CATEGORY_KEYS = Object.keys(CATEGORIES);
export const DEFAULT_ESTIMATE = 30;
export const MIN_SUGGESTION_VOTES = 2;
export const MIN_SUGGESTION_SHARE = 0.6;
const DICTIONARY_WEIGHT = 2;
const MAX_TITLE = 120;

const WEEKDAYS = ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
const WEEKDAY_SHORT = ["mo.", "di.", "mi.", "do.", "fr.", "sa.", "so."];
const RELATIVE_DAYS = { heute: 0, morgen: 1, uebermorgen: 2 };
const UNIT_MINUTES = { m: 1, min: 1, minute: 1, minuten: 1, h: 60, std: 60, stunde: 60, stunden: 60 };
const STOP_WORDS = new Set(["und", "mit", "fuer", "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen",
  "zum", "zur", "von", "vom", "auf", "aus", "bei", "nach", "noch", "mal", "fertig", "machen", "erledigen"]);

/** Starter vocabulary; personal history quickly outweighs it. */
const DICTIONARY = {
  arbeit: ["meeting", "projekt", "bericht", "praesentation", "kunde", "kunden", "review", "konzept", "mails",
    "deadline", "angebot", "protokoll", "sprint", "release", "storyline", "prototyp"],
  finanzen: ["steuer", "steuern", "rechnung", "bank", "ueberweisung", "budget", "versicherung", "konto", "miete",
    "finanzamt", "kredit"],
  gesundheit: ["arzt", "zahnarzt", "sport", "training", "krafttraining", "laufen", "joggen", "yoga", "apotheke",
    "physio", "schwimmen", "fitness", "radfahren"],
  haushalt: ["einkauf", "einkaufen", "wocheneinkauf", "putzen", "waesche", "kochen", "muell", "staubsaugen",
    "spuelen", "fenster", "bad"],
  familie: ["kinder", "kind", "mama", "papa", "oma", "opa", "eltern", "familie", "schwester", "bruder"],
  soziales: ["freunde", "freundin", "treffen", "party", "mittagessen", "abendessen", "geburtstag", "besuch"],
  lernen: ["lernen", "vokabeln", "kurs", "buch", "lesen", "spanisch", "englisch", "franzoesisch", "studium",
    "pruefung", "ueben", "tutorial"],
  erholung: ["film", "filmabend", "pause", "urlaub", "spaziergang", "entspannen", "serie", "sauna", "massage"],
  kreativ: ["zeichnen", "malen", "foto", "fotobuch", "musik", "gitarre", "klavier", "basteln", "design", "schreiben"],
  orga: ["planung", "wochenplanung", "inbox", "organisieren", "kalender", "termine", "backup", "ablage", "review"],
  privat: ["auto", "werkstatt", "reparatur", "friseur", "post", "paket"],
  // Word stems are the first five letters, so words that would collide with
  // other categories or weekday names (freitagsgebet, reisepass) stay out.
  reisen: ["reise", "reisen", "flug", "flughafen", "hotel", "koffer", "packen", "zug", "bahn", "ausflug",
    "ferienwohnung", "check-in", "boarding", "roadtrip"],
  glaube: ["gebet", "beten", "moschee", "kirche", "gottesdienst", "koran", "bibel", "fajr", "dhuhr", "asr",
    "maghrib", "isha", "jumua", "andacht"],
  verwaltung: ["amt", "behoerde", "buergeramt", "antrag", "formular", "ausweis", "kuendigen", "kuendigung",
    "vertrag", "anmeldung", "zulassung"],
};

export function fold(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

export function stem(word) {
  return fold(word).replace(/[^a-z0-9]/g, "").slice(0, 5);
}

function titleStems(title) {
  const stems = new Set();
  fold(title).split(/[^a-z0-9]+/).forEach((word) => {
    if (word.length >= 3 && !STOP_WORDS.has(word) && !/^\d+$/.test(word)) stems.add(word.slice(0, 5));
  });
  return stems;
}

const DICTIONARY_INDEX = (() => {
  const index = new Map();
  Object.entries(DICTIONARY).forEach(([category, words]) => {
    words.forEach((word) => {
      const key = stem(word);
      if (!index.has(key)) index.set(key, category);
    });
  });
  return index;
})();

/** stem -> {category: count} from the user's own titles (each task counts once per stem). */
export function buildCategoryIndex(tasks) {
  const index = new Map();
  (Array.isArray(tasks) ? tasks : []).forEach((task) => {
    if (!task || (!Object.hasOwn(CATEGORIES, task.category) || CATEGORIES[task.category].archived)) return;
    titleStems(task.title).forEach((key) => {
      if (!index.has(key)) index.set(key, {});
      const counts = index.get(key);
      counts[task.category] = (counts[task.category] || 0) + 1;
    });
  });
  return index;
}

/**
 * Suggests a category only on a clear majority: at least MIN_SUGGESTION_VOTES
 * votes and MIN_SUGGESTION_SHARE of all votes. A dictionary hit counts as
 * DICTIONARY_WEIGHT votes, each earlier task with the same word stem as one.
 */
export function suggestCategory(title, categoryIndex = new Map()) {
  const votes = {};
  titleStems(title).forEach((key) => {
    const dictionaryCategory = DICTIONARY_INDEX.get(key);
    if (dictionaryCategory) votes[dictionaryCategory] = (votes[dictionaryCategory] || 0) + DICTIONARY_WEIGHT;
    const history = categoryIndex.get(key);
    if (history) {
      Object.entries(history).forEach(([category, count]) => {
        votes[category] = (votes[category] || 0) + count;
      });
    }
  });
  const ranked = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const total = ranked.reduce((sum, [, count]) => sum + count, 0);
  const [category, best] = ranked[0];
  if (CATEGORIES[category]?.archived) return null;
  if (best < MIN_SUGGESTION_VOTES || best / total < MIN_SUGGESTION_SHARE) return null;
  return { category, votes: best, total };
}

export function resolveCategoryTag(raw) {
  const wanted = fold(raw);
  if (!wanted) return null;
  if (Object.hasOwn(CATEGORIES, wanted) && !CATEGORIES[wanted].archived) return wanted;
  const matches = Object.keys(CATEGORIES).filter((key) => !CATEGORIES[key].archived && key.startsWith(wanted));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) return null;
  // Not a key: the visible label counts too ("#gebet" -> glaube), if it is unambiguous.
  const byLabel = matchCategories(raw).filter((match) => match.score <= 1 && !CATEGORIES[match.key].archived);
  return byLabel.length === 1 ? byLabel[0].key : null;
}

function nextWeekday(todayKey, index) {
  const today = parseISODate(todayKey);
  const current = (today.getDay() + 6) % 7;
  return isoDate(addDays(today, (index - current + 7) % 7));
}

function parseDayToken(token, todayKey) {
  const word = fold(token).replace(/,$/, "");
  if (Object.prototype.hasOwnProperty.call(RELATIVE_DAYS, word)) {
    return isoDate(addDays(parseISODate(todayKey), RELATIVE_DAYS[word]));
  }
  const full = WEEKDAYS.indexOf(word);
  if (full >= 0) return nextWeekday(todayKey, full);
  const short = WEEKDAY_SHORT.indexOf(word);
  if (short >= 0) return nextWeekday(todayKey, short);

  const match = word.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})?$/);
  if (!match) return null;
  const todayYear = Number(todayKey.slice(0, 4));
  const pad = (value) => String(value).padStart(2, "0");
  let year = match[3] ? Number(match[3].length === 2 ? `20${match[3]}` : match[3]) : todayYear;
  let key = `${year}-${pad(match[2])}-${pad(match[1])}`;
  if (!isISODate(key)) return null;
  // Without a year, a date that already passed means the next occurrence.
  if (!match[3] && key < todayKey) {
    year += 1;
    key = `${year}-${pad(match[2])}-${pad(match[1])}`;
    if (!isISODate(key)) return null;
  }
  return key;
}

const CLOCK_TOKEN = /^([01]?\d|2[0-3])(?::([0-5]\d))?$/;

function clockOf(match) {
  return `${match[1].padStart(2, "0")}:${match[2] || "00"}`;
}

/**
 * A time needs an explicit marker, like every other token here, so
 * "Steuer 1:30" keeps its title: "um 16:30", "16:30 Uhr", "16 Uhr",
 * "16:30uhr", "@16:30". Returns { time, consumed } or null.
 */
function parseTimeToken(tokens, index) {
  const word = (offset) => fold(tokens[index + offset] || "").replace(/[.,]$/, "");
  const isUhr = (offset) => word(offset) === "uhr";
  let match = word(0).match(/^@([01]?\d|2[0-3])(?::([0-5]\d))?$/) || word(0).match(/^([01]?\d|2[0-3])(?::([0-5]\d))?uhr$/);
  if (match) return { time: clockOf(match), consumed: 1 };
  match = word(0).match(CLOCK_TOKEN);
  if (match && isUhr(1)) return { time: clockOf(match), consumed: 2 };
  if (word(0) === "um") {
    match = word(1).match(CLOCK_TOKEN) || word(1).match(/^([01]?\d|2[0-3])(?::([0-5]\d))?uhr$/);
    if (match) return { time: clockOf(match), consumed: isUhr(2) ? 3 : 2 };
  }
  return null;
}

function parseDurationToken(token, nextToken) {
  const word = fold(token);
  let match = word.match(/^(\d+(?:[.,]\d+)?)(h|std|m|min)$/);
  if (match) return { minutes: Number(match[1].replace(",", ".")) * UNIT_MINUTES[match[2]], consumed: 1 };
  match = word.match(/^(\d+)h(\d{1,2})(?:m|min)?$/);
  if (match) return { minutes: Number(match[1]) * 60 + Number(match[2]), consumed: 1 };
  if (/^\d+(?:[.,]\d+)?$/.test(word) && nextToken) {
    const unit = fold(nextToken).replace(/[.,]$/, "");
    if (Object.prototype.hasOwnProperty.call(UNIT_MINUTES, unit)) {
      return { minutes: Number(word.replace(",", ".")) * UNIT_MINUTES[unit], consumed: 2 };
    }
  }
  return null;
}

/**
 * @param {string} text
 * @param {{todayKey: string, baseDay?: string, categoryIndex?: Map, defaultEstimate?: number}} options
 */
export function parseQuickEntry(text, { todayKey, baseDay, categoryIndex = new Map(), defaultEstimate = DEFAULT_ESTIMATE } = {}) {
  const tokens = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const titleParts = [];
  const hints = [];
  let day = null;
  let dayToken = null;
  let minutes = null;
  let durationTokens = null;
  let category = null;
  let priority = "normal";
  let time = null;
  let deadline = null;

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    // "bis fr" / "bis 30.11." is a deadline, read before the day words, so
    // "Steuer bis fr" does not plan the task on Friday.
    if (fold(token) === "bis" && tokens[index + 1]) {
      // After "bis" a short weekday needs no dot: "bis fr" is unambiguous.
      const next = tokens[index + 1];
      const until = parseDayToken(next, todayKey) || (/^[a-z]{2}$/i.test(next) ? parseDayToken(`${next}.`, todayKey) : null);
      if (until) {
        if (deadline) hints.push("Mehrere Fristen – die letzte gilt.");
        deadline = until;
        index += 1;
        continue;
      }
    }

    if (/^!+$/.test(token)) {
      priority = "high";
      continue;
    }

    if (token.startsWith("#") && token.length > 1) {
      const resolved = resolveCategoryTag(token.slice(1));
      if (resolved) {
        category = resolved;
        continue;
      }
      hints.push(`Kategorie „${token.slice(1)}“ unbekannt – bleibt im Titel.`);
      titleParts.push(token);
      continue;
    }

    const parsedDay = parseDayToken(token, todayKey);
    if (parsedDay) {
      if (dayToken) {
        titleParts.push(dayToken);
        hints.push("Mehrere Tagesangaben – die letzte gilt.");
      }
      day = parsedDay;
      dayToken = token;
      continue;
    }

    const clock = parseTimeToken(tokens, index);
    if (clock) {
      if (time) hints.push("Mehrere Uhrzeiten – die letzte gilt.");
      time = clock.time;
      index += clock.consumed - 1;
      continue;
    }

    const duration = parseDurationToken(token, tokens[index + 1]);
    if (duration) {
      const raw = tokens.slice(index, index + duration.consumed).join(" ");
      if (durationTokens) {
        titleParts.push(durationTokens);
        hints.push("Mehrere Dauern – die letzte gilt.");
      }
      minutes = duration.minutes;
      durationTokens = raw;
      index += duration.consumed - 1;
      continue;
    }

    if (token.length > 1 && token.endsWith("!") && !token.endsWith("!!!!")) {
      priority = "high";
      titleParts.push(token.replace(/!+$/, ""));
      continue;
    }

    titleParts.push(token);
  }

  const title = titleParts.join(" ").replace(/\s+/g, " ").trim().slice(0, MAX_TITLE);
  let estimate = defaultEstimate;
  let estimateExplicit = false;
  if (minutes !== null) {
    const rounded = Math.round(minutes);
    estimate = Math.min(600, Math.max(1, rounded));
    estimateExplicit = true;
    if (estimate !== rounded) hints.push("Dauer auf 1 Min bis 10 Std begrenzt.");
  }

  let categorySource = "tag";
  if (!category) {
    const suggestion = title ? suggestCategory(title, categoryIndex) : null;
    category = suggestion ? suggestion.category : "sonstiges";
    categorySource = suggestion ? "learned" : "default";
  }

  return {
    title,
    day: day || baseDay || todayKey,
    dayExplicit: Boolean(day),
    estimate,
    estimateExplicit,
    category,
    categorySource,
    priority,
    time,
    deadline,
    hints,
    valid: Boolean(title),
  };
}
