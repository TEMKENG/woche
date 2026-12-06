# JavaScript-API-Referenz (`js/`)

> Automatisch generiert aus JSDoc-Kommentaren und Modul-Exports durch `npm run docs:api` (`scripts/generate-api-docs.mjs`).

## Modulübersicht

| Modul | Zeilen | Imports | Exportierte Symbole |
|---|---:|---:|---:|
| [`js/app.js`](#jsappjs) | 8005 | 21 | 0 |
| [`js/boot-check.js`](#jsboot-checkjs) | 58 | 0 | 0 |
| [`js/bow-wave.js`](#jsbow-wavejs) | 257 | 4 | 6 |
| [`js/calendar.js`](#jscalendarjs) | 127 | 2 | 13 |
| [`js/category-search.js`](#jscategory-searchjs) | 90 | 1 | 5 |
| [`js/date-utils.js`](#jsdate-utilsjs) | 140 | 1 | 23 |
| [`js/day-clock.js`](#jsday-clockjs) | 97 | 1 | 4 |
| [`js/deadline.js`](#jsdeadlinejs) | 139 | 1 | 9 |
| [`js/focus-policy.js`](#jsfocus-policyjs) | 40 | 0 | 4 |
| [`js/free-time.js`](#jsfree-timejs) | 127 | 1 | 9 |
| [`js/goals.js`](#jsgoalsjs) | 242 | 4 | 10 |
| [`js/ideas.js`](#jsideasjs) | 91 | 3 | 7 |
| [`js/insights.js`](#jsinsightsjs) | 275 | 2 | 15 |
| [`js/leftover-triage.js`](#jsleftover-triagejs) | 158 | 2 | 14 |
| [`js/plan-impact.js`](#jsplan-impactjs) | 578 | 7 | 10 |
| [`js/quick-entry.js`](#jsquick-entryjs) | 336 | 3 | 8 |
| [`js/recurrence.js`](#jsrecurrencejs) | 251 | 1 | 15 |
| [`js/rhythm-memory.js`](#jsrhythm-memoryjs) | 438 | 3 | 22 |
| [`js/shared-store.js`](#jsshared-storejs) | 142 | 0 | 1 |
| [`js/state-model.js`](#jsstate-modeljs) | 431 | 5 | 10 |
| [`js/sync-merge.js`](#jssync-mergejs) | 536 | 1 | 19 |
| [`js/time-entries.js`](#jstime-entriesjs) | 193 | 2 | 15 |
| [`js/utils.js`](#jsutilsjs) | 25 | 0 | 4 |

---

## `js/app.js`

**Abhängigkeiten:** `./date-utils.js`, `./state-model.js`, `./utils.js`, `./quick-entry.js`, `./time-entries.js`, `./insights.js`, `./day-clock.js`, `./calendar.js`, `./free-time.js`, `./recurrence.js`, `./leftover-triage.js`, `./focus-policy.js`, `./deadline.js`, `./ideas.js`, `./goals.js`, `./sync-merge.js`, `./shared-store.js`, `./rhythm-memory.js`, `./category-search.js`, `./plan-impact.js`, `./bow-wave.js`

*Anwendungs-Controller / Einstiegspunkt ohne direkte ES-Exports (stellt globale Debug-/Test-API über `window.__woche` bereit).*

## `js/boot-check.js`

==========================================================================
   boot-check.js: says so when the app cannot start.

   A classic (non-module) script that runs before js/app.js. If the module
   graph cannot load (e.g. a local server from an older serve.ps1 answers 404
   for a new module) or app.js throws while starting, the page would otherwise
   show only the static placeholders of index.html ("KW 46", empty week) and
   silently ignore every click. This shows a plain hint instead.
   Nothing here touches the stored data.
   ==========================================================================

*Anwendungs-Controller / Einstiegspunkt ohne direkte ES-Exports (stellt globale Debug-/Test-API über `window.__woche` bereit).*

## `js/bow-wave.js`

@module bow-wave
@description Multi-week Bow-Wave Simulator & Wave-Breakers ("Mehrwochen-Bugwellen-Simulator").

Models the next 21 days as a deterministic forward-overflow fluid queue:
flexible load that exceeds a day's real net capacity rolls into the next day
as a bow wave (`overflowMinutes`). When a multi-day congestion wave builds up,
`findWaveBreakers()` proposes up to 2 concrete flexible single tasks from the
congested zone that can be pulled forward into an earlier calm valley without
triggering fixed-time collisions or deadline domino ripples.

Pure module: no DOM, no storage, no implicit clock, zero schema changes.

**Abhängigkeiten:** `./calendar.js`, `./free-time.js`, `./leftover-triage.js`, `./plan-impact.js`

### Öffentliche Schnittstellen

#### `function netFlexibleCapacity(stats, capacityMinutes)`

@module bow-wave
@description Multi-week Bow-Wave Simulator & Wave-Breakers ("Mehrwochen-Bugwellen-Simulator").

Models the next 21 days as a deterministic forward-overflow fluid queue:
flexible load that exceeds a day's real net capacity rolls into the next day
as a bow wave (`overflowMinutes`). When a multi-day congestion wave builds up,
`findWaveBreakers()` proposes up to 2 concrete flexible single tasks from the
congested zone that can be pulled forward into an earlier calm valley without
triggering fixed-time collisions or deadline domino ripples.

Pure module: no DOM, no storage, no implicit clock, zero schema changes.
/
import { isFixed } from "./calendar.js";
import { neededMinutes } from "./free-time.js";
import { isWeekend } from "./leftover-triage.js";
import { evaluateTaskPlacement, IMPACT_SEVERITY } from "./plan-impact.js";

/** Minimum peak overflow (minutes) to surface a bow-wave notice. */
export const BOW_WAVE_MIN_OVERFLOW_MIN = 30;
/** Minimum consecutive overflow days to surface a wave even with smaller peak. */
export const BOW_WAVE_MIN_STREAK_DAYS = 3;
/** Minimum calm valley slack (minutes) to qualify as a pull-forward target. */
export const VALLEY_MIN_SLACK_MIN = 20;

const PRIORITY_PULL_RANK = { low: 0, normal: 1, high: 2 };

/**
Computes net usable capacity for flexible tasks on a single day.
Falls back to free gap minutes when learned daily capacity is not yet available,
ensuring the simulator works immediately from Day 1.

@param {object | undefined} stats - Day stats from `PlanningContext.dayStats`.
@param {number | null} capacityMinutes - Learned daily capacity in minutes, or `null`.
@returns {number} Net flexible capacity in minutes (>= 0).

#### `function simulateBowWave(context, { minOverflow = BOW_WAVE_MIN_OVERFLOW_MIN, minStreak = BOW_WAVE_MIN_STREAK_DAYS, } = {})`

Simulates a deterministic forward-overflow bow wave across `context.days`.

For each day `t`:
  - `load = demand[t] + overflow[t - 1]`
  - `overflow[t] = max(0, load - capacity[t])`
  - `slack[t] = max(0, capacity[t] - load)`

@param {object} context - Shared `PlanningContext` from `buildPlanningContext()`.
@param {object} [options={}] - Simulation parameters.
@param {number} [options.minOverflow=BOW_WAVE_MIN_OVERFLOW_MIN] - Peak threshold in minutes.
@param {number} [options.minStreak=BOW_WAVE_MIN_STREAK_DAYS] - Streak threshold in days.
@returns {{
  hasWave: boolean,
  peakOverflowMinutes: number,
  peakDay: string | null,
  waveStartDay: string | null,
  totalOverflowDays: number,
  maxStreak: number,
  dailyFlow: Array<{ day: string, capacity: number, demand: number, incoming: number, overflow: number, slack: number }>,
}} Bow-wave simulation result.

#### `function findWaveBreakers(context, wave, { maxSuggestions = 2 } = {})`

Computes the sum of daily overflow minutes across a flow array.

@param {Array<{ overflow: number }>} flow - Daily flow entries.
@returns {number} Total overflow area (minute-days).
/
function totalOverflowArea(flow) {
  return flow.reduce((sum, entry) => sum + entry.overflow, 0);
}

/**
Re-simulates overflow area when moving `minutes` from `fromDay` to `toDay`.

@param {Array<{ day: string, capacity: number, demand: number }>} baseFlow - Baseline flow.
@param {string} fromDay - Source ISO date.
@param {string} toDay - Target ISO date.
@param {number} minutes - Task duration in minutes.
@returns {{ area: number, peak: number }} Resulting overflow area and peak.
/
function simulateMove(baseFlow, fromDay, toDay, minutes) {
  let overflow = 0;
  let area = 0;
  let peak = 0;
  for (const entry of baseFlow) {
    let demand = entry.demand;
    if (entry.day === fromDay) demand = Math.max(0, demand - minutes);
    if (entry.day === toDay) demand += minutes;
    const next = Math.max(0, demand + overflow - entry.capacity);
    area += next;
    if (next > peak) peak = next;
    overflow = next;
  }
  return { area, peak };
}

/**
Finds up to `maxSuggestions` flexible single tasks in the congested bow-wave zone
that can safely be pulled forward into an earlier calm valley without creating
fixed-time conflicts or deadline domino ripples.

@param {object} context - Shared `PlanningContext`.
@param {object} wave - Output from `simulateBowWave(context)`.
@param {object} [options={}] - Search options.
@param {number} [options.maxSuggestions=2] - Maximum number of wave-breaker suggestions.
@returns {Array<{
  task: object,
  fromDay: string,
  toDay: string,
  minutes: number,
  savedOverflowMinutes: number,
  peakAfterMinutes: number,
}>} Ranked wave-breaker pull-forward suggestions.

#### `const BOW_WAVE_MIN_OVERFLOW_MIN`

@module bow-wave
@description Multi-week Bow-Wave Simulator & Wave-Breakers ("Mehrwochen-Bugwellen-Simulator").

Models the next 21 days as a deterministic forward-overflow fluid queue:
flexible load that exceeds a day's real net capacity rolls into the next day
as a bow wave (`overflowMinutes`). When a multi-day congestion wave builds up,
`findWaveBreakers()` proposes up to 2 concrete flexible single tasks from the
congested zone that can be pulled forward into an earlier calm valley without
triggering fixed-time collisions or deadline domino ripples.

Pure module: no DOM, no storage, no implicit clock, zero schema changes.
/
import { isFixed } from "./calendar.js";
import { neededMinutes } from "./free-time.js";
import { isWeekend } from "./leftover-triage.js";
import { evaluateTaskPlacement, IMPACT_SEVERITY } from "./plan-impact.js";

/** Minimum peak overflow (minutes) to surface a bow-wave notice.

#### `const BOW_WAVE_MIN_STREAK_DAYS`

Minimum consecutive overflow days to surface a wave even with smaller peak.

#### `const VALLEY_MIN_SLACK_MIN`

Minimum calm valley slack (minutes) to qualify as a pull-forward target.

## `js/calendar.js`

**Abhängigkeiten:** `./date-utils.js`, `./recurrence.js`

### Öffentliche Schnittstellen

#### `function isFixed(task)`

#### `function timeToMinutes(time)`

#### `function minutesToTime(minutes)`

#### `function blockOf(task)`

[start, end) in minutes of the day; a block never runs past midnight in the calendar.

#### `function timeRangeLabel(task)`

"16:30–17:30" for a fixed task, "" for a flexible one.

#### `function compareByTime(a, b)`

Sort order inside a day: fixed by start time first, then flexible (caller decides their order).

#### `function layoutBlocks(blocks)`

Side-by-side layout for the fixed blocks of one day. Overlapping blocks
form a cluster and share its width in lanes; `conflicts` lists the ids
a block overlaps with, so the UI can point at double bookings.
Input: [{ id, start, end }] → [{ id, start, end, lane, lanes, conflicts }]

#### `function hourRange(blocks, startHour = DEFAULT_DAY_START_HOUR, endHour = DEFAULT_DAY_END_HOUR)`

Visible hour range: the default frame, widened to every fixed block shown.

#### `function monthGrid(dayKey)`

42 ISO days (6 weeks, Monday first) covering the month of `dayKey`.

#### `function snapMinutes(minutes, step = 15)`

Snaps minutes to a grid (default 15 min).

#### `const DEFAULT_DAY_START_HOUR`

#### `const DEFAULT_DAY_END_HOUR`

#### `const MIN_BLOCK_MINUTES`

## `js/category-search.js`

**Abhängigkeiten:** `./state-model.js`

### Öffentliche Schnittstellen

#### `function searchVariants(text)`

Both ways people write umlauts: "ä" as "ae" and as "a". Lower case, no accents, ß → ss.

#### `function matchCategories(term)`

Words of a text, each in both spellings; "&", "-" and other signs separate words. */
function wordsOf(text) {
  return searchVariants(text).flatMap((variant) => variant.split(/[^a-z0-9]+/).filter(Boolean));
}

function compactOf(text) {
  return searchVariants(text).map((variant) => variant.replace(/[^a-z0-9]+/g, ""));
}

const INDEX = Object.entries(CATEGORIES).map(([key, category], order) => ({
  key,
  order,
  label: category.label,
  words: [...new Set([...wordsOf(key), ...wordsOf(category.label)])],
  compact: [...new Set([...compactOf(key), ...compactOf(category.label)])],
}));

/**
Categories matching a search term (with or without a leading "#"),
best first: exact word or key (0), a word or the key starting with the
term (1), and only if nothing starts with it, the term anywhere in the
label (2, from three letters on). Returns [{ key, label, score }].

#### `function splitCategoryQuery(query)`

Splits a query into category terms ("#…") and plain words.

#### `function categoryFilter(query)`

The category filter of a query: one set of allowed keys per "#term"
(a record must fit every term), or null when the query has no "#term".

#### `function passesCategoryFilter(filter, categoryKey)`

True when a record's category passes the filter from categoryFilter().

## `js/date-utils.js`

**Abhängigkeiten:** `./utils.js`

### Öffentliche Schnittstellen

#### `function atNoon(date)`

#### `function addDays(date, amount)`

#### `function startOfWeek(date)`

#### `function isoDate(date)`

#### `function parseISODate(value)`

#### `function isISODate(value)`

A real calendar day as YYYY-MM-DD. Checked arithmetically (this runs for
every stored day in every render); years below 100 stay invalid, as with
the Date constructor, which maps them to 19xx.

#### `function getWeekDays(anchor)`

#### `function getISOWeek(date)`

#### `function sameDay(first, second)`

#### `function isCurrentWeek(anchor)`

#### `function weekRelation(anchor)`

#### `function daysBetween(first, second)`

#### `function plural(value, singular, pluralForm)`

#### `function formatWeekRange(start)`

#### `function formatDayShort(date)`

#### `function formatDayLong(date)`

#### `function formatDuration(seconds, style = "short")`

#### `function formatClock(seconds)`

#### `function formatTracked(seconds)`

#### `const WEEKDAYS_SHORT`

#### `const WEEKDAYS_LONG`

#### `const MONTHS`

#### `const MONTHS_SHORT`

## `js/day-clock.js`

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function msUntilNextLocalDay(now = new Date()`

Day clock: notices when the local calendar day changes while the app stays
open, without polling every second.

- One timeout is armed for the next local midnight. It is computed from the
  local calendar (not "now + 24 h"), so 23- and 25-hour days around a
  daylight-saving switch and any time zone are handled by the browser.
- The timeout is capped (default 1 h). Timers can stall while a laptop
  sleeps or a background tab is frozen, and the system time zone or clock
  can change; a capped re-arm catches all of that at negligible cost.
- Returning to the tab (visibilitychange, focus, pageshow from bfcache)
  checks immediately, so a tab left open overnight is current the moment
  it is looked at.
/

export const DAY_CHECK_MAX_DELAY_MS = 60 * 60 * 1000;
// Timers may fire a few milliseconds before the wall clock reaches midnight.
const MIDNIGHT_SLACK_MS = 500;

/** Milliseconds from `now` until the next local midnight.

#### `function followAnchor(anchor, previousDayKey, view, now = new Date()`

Where the view anchor should go after the calendar day moved on.
The view only follows "today" when it was showing today: the previous day
in the day view, or the previous day's week in the week and review views.
A day or week the user picked on purpose stays put. Returns the new anchor,
or null to keep the current one.

#### `function createDayWatcher({ onDayChange, now = ()`

Starts watching for day changes and calls `onDayChange(todayKey, previousKey)`
once per change. Dependencies are injectable for tests.

#### `const DAY_CHECK_MAX_DELAY_MS`

Day clock: notices when the local calendar day changes while the app stays
open, without polling every second.

- One timeout is armed for the next local midnight. It is computed from the
  local calendar (not "now + 24 h"), so 23- and 25-hour days around a
  daylight-saving switch and any time zone are handled by the browser.
- The timeout is capped (default 1 h). Timers can stall while a laptop
  sleeps or a background tab is frozen, and the system time zone or clock
  can change; a capped re-arm catches all of that at negligible cost.
- Returning to the tab (visibilitychange, focus, pageshow from bfcache)
  checks immediately, so a tab left open overnight is current the moment
  it is looked at.

## `js/deadline.js`

Fristen mit Kipppunkt: Wann musst du spätestens anfangen?

Eine Aufgabe kann optional eine Frist haben ("spätestens fertig am …").
Der Kipppunkt ist der letzte Tag, an dem ein Start noch reicht: Von der Frist
aus wird rückwärts geplant – so spät wie möglich –, und zwar nur mit der Zeit,
die an jedem Tag realistisch für Arbeit nutzbar ist:

  nutzbar = min(freie Lücken zwischen festen Terminen,
                gelernte Tageskapazität − feste Termine) − schon geplante flexible Arbeit

Freie Lückenzeit allein wäre zu optimistisch (ein leerer Samstag hat 15
Stunden "frei"), deshalb deckelt die Kapazität aus deinen eigenen Wochen.
Mehrere Fristaufgaben teilen sich dieselbe Zeit: Die mit der spätesten Frist
nimmt sich die spätesten Stunden, die früheren müssen davor Platz finden.

Reine Funktionen ohne DOM, nur Minuten-Arithmetik. Nichts wird verschoben
oder automatisch geplant; der Kipppunkt ist eine Auskunft.

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function hasDeadline(task)`

How far ahead the free time is computed; later deadlines are "noch weit weg". */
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

/** A deadline is optional and only for single tasks (series have their own rhythm).

#### `function deadlineDays(tasks, todayKey, horizon = DEADLINE_HORIZON_DAYS)`

Days from today up to the last deadline, capped at the horizon.

#### `function usableMinutes({ gapMinutes = 0, fixedMinutes = 0, plannedMinutes = 0, capacityMinutes = null } = {})`

Minutes of one day that are realistically usable for deadline work.
`capacityMinutes` null (not learned yet) means: only the free gaps count.

#### `function planDeadlines({ tasks, todayKey, usableByDay, needOf, horizon = DEADLINE_HORIZON_DAYS })`

Plans every open task with a deadline as late as possible.
- tasks:      all tasks; only open single tasks with a deadline are planned
- usableByDay: Map ISO day -> usable minutes (from today on)
- needOf:     task -> realistic minutes still needed
Returns Map task id -> { deadline, kipp, status, need, available, shortBy, days }.

#### `function needsAttention(entry)`

Whether a status needs attention today (shown in the day view and on the task).

#### `function compareUrgency(a, b)`

Order for the day view: most urgent first, then the earlier tipping point.

#### `const DEADLINE_HORIZON_DAYS`

How far ahead the free time is computed; later deadlines are "noch weit weg".

#### `const TIGHT_DAYS`

A tipping point tomorrow is "knapp": one bad day and it is gone.

#### `const DEADLINE_STATUS`

## `js/focus-policy.js`

Fokus-Regel: Im Fokusmodus startet nur, was für den heutigen Kalendertag
geplant ist. Reine Funktionen ohne DOM.

"Heute" ist der Tag der Aufgabe (`task.day`), also bei einem verschobenen
Serientermin der neue Tag und nicht das Datum in seiner ID. Überfällige
Aufgaben (Tag vor heute) zählen nicht: Sie werden erst nach einer bewussten
Neuplanung auf heute fokussierbar. Ein laufender Timer bleibt immer die
Fokusaufgabe, auch wenn er vor Mitternacht gestartet wurde.

### Öffentliche Schnittstellen

#### `function isFocusable(task, todayKey)`

True when the task may be picked or started in the focus today.

#### `function focusCandidates(tasks, todayKey)`

Open tasks planned for today, in the given order.

#### `function resolveFocus({ activeTask = null, focusTaskId = null, candidates = [] } = {})`

The task the focus panels show and the timer starts:
the running timer's task, else the chosen focus task if it is focusable
today, else the first open task of today, else none.

#### `function focusBlockReason(task, todayKey)`

Why a task cannot be focused, as a short German reason (or "" when it can).

## `js/free-time.js`

**Abhängigkeiten:** `./insights.js`

### Öffentliche Schnittstellen

#### `function normalizeFrame(frame)`

Gaps shorter than this are transitions (getting there, changing), not free time. */
export const MIN_GAP_MINUTES = 15;
export const MAX_SUGGESTIONS = 3;
// Mirrors leftover-triage.js: an almost finished task still needs a little time.
const MIN_REMAINING_SHARE = 0.1;
const PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function clockMinutes(value) {
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
}

/** A valid frame { start, end } in minutes; invalid input falls back to 07:00–22:00.

#### `function mergeBlocks(blocks)`

Sorted, merged busy intervals (overlaps and touching blocks become one).

#### `function computeGaps({ blocks = [], frame = DEFAULT_FRAME, now = null, buffer = 0, minGap = MIN_GAP_MINUTES } = {})`

Free gaps inside [frame.start, frame.end], starting no earlier than `now`
(minutes, or null for a whole future day), minus busy blocks and an
optional buffer around each block. Gaps under `minGap` are dropped.

#### `function neededMinutes(task, calibration = null)`

Realistic minutes a flexible task still needs: estimate × personal factor − time already tracked.

#### `function suggestForGap(gapMinutes, tasks, { calibration = null, limit = MAX_SUGGESTIONS, exclude = [] } = {})`

Up to `limit` open flexible tasks that fit into `gapMinutes`, best first:
important before unimportant, then tasks that already wandered several
times (finally getting them done), then the one that fills the gap best.
Returns [{ task, need, fill }].

#### `function dayBalance(gaps, tasks, { calibration = null, exclude = [] } = {})`

Honest balance of the rest of the day: realistic need of the open
flexible tasks vs. free minutes, and the tasks no single gap can hold.

#### `const DEFAULT_FRAME`

#### `const MIN_GAP_MINUTES`

Gaps shorter than this are transitions (getting there, changing), not free time.

#### `const MAX_SUGGESTIONS`

## `js/goals.js`

@module goals
@description Pure domain logic for the Goals system (`Idee -> Ziel -> Aufgaben`).

Goals live inside the existing `state.ideas` collection using `kind: "goal"`
so no new top-level collection or schema version bump is required. An idea
converted into a goal preserves its original `id`, `title`, `notes`,
`category` and `createdAt`, while tasks link to a goal via scalar `task.goalId`.

Pure module: no DOM access, no storage access, no implicit clock.

**Abhängigkeiten:** `./state-model.js`, `./date-utils.js`, `./quick-entry.js`, `./category-search.js`

### Öffentliche Schnittstellen

#### `function isGoal(item)`

@module goals
@description Pure domain logic for the Goals system (`Idee -> Ziel -> Aufgaben`).

Goals live inside the existing `state.ideas` collection using `kind: "goal"`
so no new top-level collection or schema version bump is required. An idea
converted into a goal preserves its original `id`, `title`, `notes`,
`category` and `createdAt`, while tasks link to a goal via scalar `task.goalId`.

Pure module: no DOM access, no storage access, no implicit clock.
/
import { CATEGORIES, GOAL_STATUSES, IDEA_NOTES_MAX, IDEA_TITLE_MAX, normalizeIdea } from "./state-model.js";
import { isISODate } from "./date-utils.js";
import { fold } from "./quick-entry.js";
import { categoryFilter, passesCategoryFilter, splitCategoryQuery } from "./category-search.js";

export { GOAL_STATUSES } from "./state-model.js";

/**
Status display order for sorting goals in the overview.
@type {Record<string, number>}
/
const STATUS_RANK = {
  active: 0,
  paused: 1,
  achieved: 2,
  archived: 3,
};

/**
Checks whether an entry in `state.ideas` represents a goal.

@param {object | null | undefined} item - Candidate record from `state.ideas`.
@returns {boolean} `true` when the record is a goal (`kind === "goal"`).

#### `function isPlainIdea(item)`

Checks whether an entry in `state.ideas` is a regular (non-goal) idea.

@param {object | null | undefined} item - Candidate record from `state.ideas`.
@returns {boolean} `true` when the record is a plain idea.

#### `function goalsFromIdeas(ideas)`

Filters all goal records from `state.ideas`.

@param {Array<object>} ideas - Full `state.ideas` array.
@returns {Array<object>} All records where `kind === "goal"`.

#### `function createGoal({ id, title, notes = "", category = null, goalStatus = "active", targetDate = null, now = Date.now()`

Creates a normalized goal record directly (without an intermediate idea).

@param {object} params - Goal fields.
@param {string} params.id - Unique identifier (e.g. from `uid("goal")`).
@param {string} params.title - Goal title (max 120 characters).
@param {string} [params.notes=""] - Optional description/notes (max 500 characters).
@param {string | null} [params.category=null] - Optional category key from `CATEGORIES`.
@param {string} [params.goalStatus="active"] - Initial goal status (`active`, `paused`, `achieved`, `archived`).
@param {string | null} [params.targetDate=null] - Optional ISO date (`YYYY-MM-DD`).
@param {number} [params.now=Date.now()] - Creation timestamp in ms.
@returns {object | null} Normalized goal object or `null` if invalid.

#### `function convertIdeaToGoal(idea, now = Date.now()`

Converts an existing idea into a goal in an idempotent way.

- If the record is already a goal, returns `{ ok: true, goal: idea, alreadyGoal: true }`.
- If the idea was already converted into a single task or archived, refuses conversion
  so its existing lifecycle is respected (`{ ok: false, reason }`).
- Otherwise preserves `id`, `title`, `notes`, `category` and `createdAt`, sets
  `kind: "goal"`, `goalStatus: "active"`, and stamps `convertedAt` / `updatedAt`.

@param {object | null | undefined} idea - Idea record to convert.
@param {number} [now=Date.now()] - Conversion timestamp in ms.
@returns {{ ok: boolean, goal: object | null, alreadyGoal: boolean, reason: string | null }} Conversion outcome.

#### `function goalTasks(goalId, tasks)`

Returns all tasks assigned to a specific goal, partitioned into open and done.

@param {string} goalId - Target goal identifier.
@param {Array<object>} tasks - Full `state.tasks` array.
@returns {{ open: Array<object>, done: Array<object>, all: Array<object> }} Linked tasks.

#### `function computeGoalProgress(goalId, tasks)`

Deterministically computes goal progress from its linked tasks.
Never persisted on the goal itself so progress can never drift out of sync.

@param {string} goalId - Target goal identifier.
@param {Array<object>} tasks - Full `state.tasks` array.
@returns {{ total: number, done: number, open: number, percent: number }} Progress summary.

#### `function filterGoals(goals, { status = "all", query = "" } = {})`

Filters goals by status and optional text/`#category` search query.

@param {Array<object>} goals - List of goal records.
@param {object} [options={}] - Filter options.
@param {string} [options.status="all"] - Status filter (`all`, `active`, `paused`, `achieved`, `archived`).
@param {string} [options.query=""] - Search text, optionally containing `#category`.
@returns {Array<object>} Filtered goals.

#### `function sortGoals(goals)`

Sorts goals by status priority (`active`, `paused`, `achieved`, `archived`),
then by nearest optional target date, then newest updated first.

@param {Array<object>} goals - Goal records to sort.
@returns {Array<object>} Sorted shallow copy.

#### `function taskDraftFromGoal(goal)`

Produces prefill fields for the task dialog when creating a task from a goal.

@param {object} goal - Source goal record.
@returns {{ goalId: string, category: string }} Task draft defaults.

## `js/ideas.js`

Ideen-Inbox (Ideenparkplatz): Gedanken festhalten, ohne sie zu planen.

Eine Idee ist bewusst KEINE Aufgabe: Sie hat keinen Tag, keine Dauer,
keine Priorität und keine Uhrzeit. Ideen liegen deshalb in einer eigenen
Liste `state.ideas` und tauchen weder im Fokus noch im Kalender, in der
Prognose, der Weichenstellung oder im Lückenlotsen auf. Erst eine bewusste
Umwandlung macht aus einer Idee eine Aufgabe; die Idee wird dann archiviert
und merkt sich, wohin sie gewandert ist.

Reine Funktionen ohne DOM.

**Abhängigkeiten:** `./state-model.js`, `./quick-entry.js`, `./category-search.js`

### Öffentliche Schnittstellen

#### `function parseIdeaText(text)`

Reads a quick capture like "Podcast über Gärtnern #kreativ".
`#kategorie` works like in the Schnellzeile (also abbreviated); unknown
#words stay in the title. Nothing else is interpreted: an idea has no day,
so "morgen" or "1h" remain words of the thought.

#### `function createIdea({ id, title, notes = "", category = null, now = Date.now()`

#### `function filterIdeas(ideas, query)`

Every word of the query must appear (AND), umlauts folded, like the focus
search; "#term" filters by category label or key ("#Gebe" -> Glaube & Gebet).

#### `function sortIdeas(ideas)`

Newest first: the latest thought is the one you are most likely to look for.

#### `function partitionIdeas(ideas)`

Splits into the open inbox and the archive (converted ideas belong to the archive; goals live in the Goals view).

#### `function markConverted(idea, task, now = Date.now()`

Marks an idea as turned into a task; content stays so nothing is lost.

#### `function taskDraftFromIdea(idea)`

Prefill for the task dialog: title and notes carry over, the category if the idea had one.

## `js/insights.js`

**Abhängigkeiten:** `./date-utils.js`, `./utils.js`

### Öffentliche Schnittstellen

#### `function median(values)`

#### `function percentile(values, share)`

#### `function completedEntries(tasks)`

Completed entries for one-off tasks and for every done occurrence of a series.

#### `function collectSamples(tasks, entries = completedEntries(tasks)`

Ratios actual/estimate of completed tasks that were really timed. Untimed tasks say nothing about duration.

#### `function buildCalibration(tasks, entries)`

`entries` (optional) are completedEntries(tasks), when the caller already has them.

#### `function factorFor(calibration, category)`

Best available factor for a category: its own (enough samples) or the overall one.

#### `function dailyCapacity(tasks, todayKey, sessions, entries)`

Realistic daily capacity: what a good day (75th percentile) of completed
work looked like during the last eight weeks before today.

#### `function seedFromString(text)`

#### `function createRandom(seed)`

Small deterministic PRNG (mulberry32) so a forecast never flickers between renders.

#### `function weatherFor(probability)`

#### `function forecastWeek({ days, openByDay, todayKey, calibration, capacity, runs = SIMULATION_RUNS })`

Forecast for one week.
@param {object} input
@param {string[]} input.days        seven ISO dates (Mon–Sun)
@param {Object<string, Array<{id:string, category:string, estimate:number, spent:number}>>} input.openByDay
@param {string} input.todayKey      ISO date of today
@param {object} input.calibration   result of buildCalibration
@param {{seconds:number}|null} input.capacity result of dailyCapacity

#### `const MIN_SAMPLES`

#### `const MIN_CATEGORY_SAMPLES`

#### `const MIN_CAPACITY_DAYS`

#### `const SIMULATION_RUNS`

## `js/leftover-triage.js`

**Abhängigkeiten:** `./date-utils.js`, `./insights.js`

### Öffentliche Schnittstellen

#### `function collectLeftovers(tasks, todayKey, lookbackDays = LEFTOVER_LOOKBACK_DAYS)`

Open single tasks from the last `lookbackDays` days before today, oldest first.

#### `function remainingSeconds(task, calibration = null)`

Realistic remaining seconds of a task: estimate × personal factor, minus time already tracked.

#### `function isWeekend(dayKey)`

#### `function candidateDays(todayKey, weekdaysOnly = false)`

Days a leftover may be sent to: tomorrow until Sunday. On a Sunday the
week is over, so the next week (Monday–Sunday) is offered instead.
With `weekdaysOnly` (a task that was planned on a weekday) Saturday and
Sunday are skipped – an empty weekend is "light", but that is not where
weekday work belongs. If no weekday is left this week, next week's
Monday–Friday are offered.

#### `function triageHorizon(todayKey)`

Every day any leftover could be suggested for (union of both candidate sets).

#### `function dayLoads(days, openByDay, calibration = null)`

Seconds already planned per candidate day. `openByDay` maps ISO day -> open tasks.

#### `function suggestDay({ loads, todayKey, capacitySeconds = null, seconds = 0, days: allowed = null })`

Best day for `seconds` more work. With a known capacity: the earliest day
that still fits ("fits"); otherwise, or if nothing fits, the lightest day
("lightest"). Ties go to the earlier day, so the result is deterministic.

#### `function planLeftovers(leftovers, { todayKey, openByDay = {}, calibration = null, capacitySeconds = null })`

Distributes all leftovers at once: important and large tasks first, every
placement adds to that day's load, so the suggestions shown per task are
exactly what "distribute all" applies. Returns one plan entry per task,
in the order of `leftovers`.

#### `function applyDeferral(task, targetDay, todayKey)`

Patch for moving a task to `targetDay`. Leaving a past day for today or
later counts as one more deferral; planning inside the future does not.

#### `function isWanderer(task, threshold = WANDERER_THRESHOLD)`

#### `function wanderAgeDays(task, todayKey)`

Whole days since the task was created (local calendar), at least 0.

#### `const LEFTOVER_LOOKBACK_DAYS`

#### `const WANDERER_THRESHOLD`

#### `const MAX_DEFERRALS`

## `js/plan-impact.js`

**Abhängigkeiten:** `./date-utils.js`, `./calendar.js`, `./free-time.js`, `./insights.js`, `./deadline.js`, `./leftover-triage.js`, `./recurrence.js`

### Öffentliche Schnittstellen

#### `function expandTasksByDay(tasks, fromKey, toKey)`

Expands single tasks and recurring series into a Map<ISO day, task[]> for [fromKey, toKey].

#### `function buildPlanningContext({ tasks = [], sessions = [], todayKey, frame = DEFAULT_FRAME, nowMinutes = null, horizonDays = IMPACT_HORIZON_DAYS, calibration = null, capacity = undefined, tasksByDay = null, spentOf = null, } = {})`

Builds the shared planning context once per renderAll() so calibration,
daily capacity, 21-day gaps, usable deadline minutes and baseline tipping
points are computed a single time and reused everywhere.

#### `function statsForDay(context, dayKey)`

Tasks on any day (from cached horizon or expanded on demand for outside weeks). */
function tasksForContextDay(context, dayKey) {
  if (context.byDay.has(dayKey)) return context.byDay.get(dayKey);
  const expanded = expandTasksByDay(context.tasks, dayKey, dayKey);
  return expanded.get(dayKey) || [];
}

/** Stats for any day (cached inside the 21-day horizon, computed on demand outside).

#### `function dayLoadSummary(context, dayKey)`

Compact load summary for column headers and the day strip gauge hairline.

#### `function findTimeConflicts(context, { id = null, time, estimate = 30 }, targetDay)`

Finds fixed-time conflicts on `targetDay` for a fixed task/draft (excluding `excludeId`).

#### `function evaluateTaskPlacement(context, draft, options = {})`

Evaluates placing or moving `draft` onto `targetDay` with optional overrides
(`time`, `estimate`, `deadline`, `category`, `isSeries`). Deterministic, < 1 ms.

#### `function suggestBestAlternative(context, draft, options = {})`

Finds the earliest conflict-free (or strictly better) day inside the horizon,
respecting deadlines and preferring weekdays for tasks planned on weekdays.

#### `function evaluateWeekTargets(context, task, weekDays, options = {})`

Evaluates moving `task` to each day of `weekDays` (Map<ISO day, evaluation>).

#### `const IMPACT_HORIZON_DAYS`

#### `const IMPACT_SEVERITY`

## `js/quick-entry.js`

**Abhängigkeiten:** `./date-utils.js`, `./state-model.js`, `./category-search.js`

### Öffentliche Schnittstellen

#### `function buildCategoryIndex(tasks)`

Starter vocabulary; personal history quickly outweighs it. */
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

/** stem -> {category: count} from the user's own titles (each task counts once per stem).

#### `function suggestCategory(title, categoryIndex = new Map()`

Suggests a category only on a clear majority: at least MIN_SUGGESTION_VOTES
votes and MIN_SUGGESTION_SHARE of all votes. A dictionary hit counts as
DICTIONARY_WEIGHT votes, each earlier task with the same word stem as one.

#### `function resolveCategoryTag(raw)`

#### `function parseQuickEntry(text, { todayKey, baseDay, categoryIndex = new Map()`

A time needs an explicit marker, like every other token here, so
"Steuer 1:30" keeps its title: "um 16:30", "16:30 Uhr", "16 Uhr",
"16:30uhr", "@16:30". Returns { time, consumed } or null.
/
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
@param {string} text
@param {{todayKey: string, baseDay?: string, categoryIndex?: Map, defaultEstimate?: number}} options

#### `const CATEGORY_KEYS`

#### `const DEFAULT_ESTIMATE`

#### `const MIN_SUGGESTION_VOTES`

#### `const MIN_SUGGESTION_SHARE`

## `js/recurrence.js`

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function dayNumber(key)`

Upper bound for one expansion, protects against accidental huge ranges. */
export const MAX_RANGE_DAYS = 800;
/** Fields of a single occurrence that may differ from its series. */
export const OVERRIDE_FIELDS = ["title", "notes", "estimate", "priority", "category", "time"];

const CLOCK = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isClockTime(value) {
  return typeof value === "string" && CLOCK.test(value);
}

/** Calendar day number of an ISO date (days since 1970-01-01, DST-free).

#### `function fromDayNumber(number)`

#### `function isoWeekday(key)`

ISO weekday 1 (Monday) … 7 (Sunday). 1970-01-01 was a Thursday.

#### `function isEmptyOccurrence(record)`

True when a stored occurrence record carries no information any more.

#### `function normalizeRule(raw, startKey, sanitizeRecord = null)`

Validates and completes a rule. Returns null when it cannot be repaired.
Accepts the legacy shape {frequency:"daily", windowStart, windowEnd, occurrences}.
`sanitizeRecord(key, raw)` normalises one stored occurrence (or returns null).

#### `function ruleMatches(rule, startKey, key)`

Does the rule (without exceptions) produce an occurrence on `key`?

#### `function ruleKeys(rule, startKey, fromKey, toKey)`

Rule-generated keys in [fromKey, toKey] (inclusive), ignoring exceptions.

#### `function expandSeries(series, fromKey, toKey)`

Occurrences of a series that fall on days in [fromKey, toKey]:
[{ key, day, record }]. Skipped ones are left out, moved ones appear on
their new day, and records the rule no longer produces (after an edit)
still appear when they carry history (done or booked time).

#### `function nextOccurrenceKey(series, fromKey)`

First occurrence key on or after `fromKey` (within a year), or null.

#### `function describeRuleShort(rule)`

Short German label for badges: "Täglich", "Mo + Fr", "Alle 2 Wo · Di", "Monatlich 15."

#### `function describeRule(rule, startKey)`

Full German sentence: "Jeden Montag und Freitag, ab 23.11.2026 bis 31.03.2027".

#### `const FREQUENCIES`

#### `const MAX_INTERVAL`

#### `const MAX_RANGE_DAYS`

Upper bound for one expansion, protects against accidental huge ranges.

#### `const OVERRIDE_FIELDS`

Fields of a single occurrence that may differ from its series.

## `js/rhythm-memory.js`

**Abhängigkeiten:** `./quick-entry.js`, `./recurrence.js`, `./date-utils.js`

### Öffentliche Schnittstellen

#### `function titleTokens(title)`

Categories whose one-off tasks are typically yearly obligations worth an echo. */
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

/** Comparable token set of a title (sorted, unique word stems). Do not mutate the result.

#### `function jaccard(a, b)`

#### `function clusterCompletedTasks(tasks, { todayKey, sessions = [] } = {})`

Two token sets describe the same recurring thing. */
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
The day a completed task happened: the last day time was booked on it,
otherwise its planning day. `completedAt` is not used: old data got a
fallback timestamp on load, so it can lie.
/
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
Groups completed one-off tasks into clusters of the same recurring thing.
Returns [{ signature, tokens, category, members: [{task, day}] }].

#### `function describeRhythm(cluster, todayKey)`

Describes the rhythm of one cluster, or null when it has none.
kind: "rhythm" (>= 3 steady days), "yearly" (2 days about a year apart),
"echo" (one life-admin task about a year ago).

#### `function suggestionWindow(rhythm)`

The window in which a rhythm is worth saying: [from, until] as day numbers.

#### `function isDismissed(dismissals, signature, todayKey)`

Is the recurring thing already taken care of? An open task (planned or
left over) with a similar title, or a series with a similar title.
/
function covered(rhythm, openTokens) {
  // Looser than clustering on purpose: a near match already planned is enough to stay quiet.
  return openTokens.some(({ tokens, category }) => similar(rhythm.tokens, tokens, category === rhythm.category)
    || jaccard(rhythm.tokens, tokens) >= JACCARD_SAME_CATEGORY);
}

/** A dismissal from this device still applies on `todayKey`.

#### `function seriesRuleFor(rhythm, startDay = rhythm.nextDay)`

Closest repeat rule the app supports for a rhythm, or null (rules know
daily/weekly/monthly only, so a yearly rhythm becomes "every 12 months").
`startDay` is where the series will begin; a monthly rule takes its day.

#### `function rhythmSuggestions({ tasks = [], sessions = [], todayKey, dismissals = {}, limit = MAX_SUGGESTIONS } = {})`

What the Wiederkehr-Gedächtnis has to say today, most urgent first.
Input: all tasks (open and done), sessions, today, this device's dismissals.
Each suggestion: rhythm fields plus status (soon|due|late), suggestedDay
(never before today), seriesRule (or null) and window.

#### `function explainRhythm(rhythm, formatDay)`

One-line explanation, e.g. "zuletzt am Mo, 12. Okt · meist alle 6 Wochen (± 3 Tage) · 5× erledigt".

#### `function normalizeDismissals(raw, todayKey)`

Normalises the stored dismissals of this device; unknown or broken entries are dropped.

#### `function snoozeUntil(todayKey, days = SNOOZE_DAYS)`

A postponement by SNOOZE_DAYS from today.

#### `const MIN_RHYTHM_DAYS`

#### `const MIN_INTERVAL_DAYS`

#### `const MAX_INTERVAL_DAYS`

#### `const MAX_RELATIVE_SPREAD`

#### `const LOOKBACK_DAYS`

#### `const ECHO_MIN_AGE`

#### `const ECHO_MAX_AGE`

#### `const MAX_SUGGESTIONS`

#### `const SNOOZE_DAYS`

#### `const ECHO_CATEGORIES`

Categories whose one-off tasks are typically yearly obligations worth an echo.

#### `const RHYTHM_TEXT`

User-facing texts of the feature in one place (the app is German-only today).

## `js/shared-store.js`

==========================================================================
   Client for the shared local file (Stufe 2): GET/PUT /api/state on the own
   serve.ps1 with ETag/If-Match. Knows HTTP, nothing about the data model;
   merging is done by the caller with sync-merge.js.
   ==========================================================================

### Öffentliche Schnittstellen

#### `function createSharedStore({ fetchImpl, base = "" } = {})`

Results:
  pull → { status: "changed", doc, etag } | { status: "unchanged" } | { status: "empty", etag }
         | { status: "unavailable" } (no API: 404) | { status: "offline" } (no answer)
         | { status: "corrupt", etag } | { status: "error", message }
  push → { status: "ok", etag } | { status: "conflict", doc, etag }
         | { status: "unavailable" } | { status: "offline" } | { status: "error", message }

## `js/state-model.js`

**Abhängigkeiten:** `./date-utils.js`, `./recurrence.js`, `./time-entries.js`, `./utils.js`, `./sync-merge.js`

### Öffentliche Schnittstellen

#### `function categoryIcon(key)`

The single list of categories. The key is what is stored on a task and
must never change; label, colours and icon (a symbol id in index.html,
"i-cat-<key>") are display only. A new category is one new line here,
one symbol in the sprite and optionally a few words in quick-entry.js.
Order = order in the category select.
/
export const CATEGORIES = {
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

/** Small inline icon for a category; falls back to "sonstiges".

#### `function normalizeIdeas(raw, now = Date.now()`

Cleans the per-task fields an occurrence may override (also used for completion snapshots). */
function sanitizeOverrides(raw) {
  const clean = {};
  if (typeof raw.title === "string" && raw.title.trim()) clean.title = raw.title.trim().slice(0, 120);
  if (typeof raw.notes === "string") clean.notes = raw.notes.slice(0, 500);
  if (Number.isFinite(Number(raw.estimate)) && raw.estimate !== null && raw.estimate !== "") {
    clean.estimate = clamp(Math.round(Number(raw.estimate)), 1, 600);
  }
  if (Object.prototype.hasOwnProperty.call(PRIORITY_LABELS, raw.priority)) clean.priority = raw.priority;
  if (Object.prototype.hasOwnProperty.call(CATEGORIES, raw.category)) clean.category = raw.category;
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
export const IDEA_LIMIT = 2000;

const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

function cleanCategory(value) {
  return Object.prototype.hasOwnProperty.call(CATEGORIES, value) ? value : null;
}

function cleanTime(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

/** Validates one stored idea (or goal, when `kind === "goal"`); returns null for anything unusable. */
const IDEA_FIELDS = new Set([
  "id", "title", "notes", "category", "archived", "convertedTo", "createdAt", "updatedAt", "meta",
  "kind", "goalStatus", "targetDate", "convertedAt",
]);
const TASK_FIELDS = new Set(["id", "title", "notes", "day", "category", "priority", "estimate", "spent", "done",
  "completedAt", "createdAt", "deferrals", "time", "repeat", "deadline", "goalId", "meta",
  // Shapes of an expanded occurrence; never stored on a task.
  "seriesId", "occurrenceKey", "isOccurrence"]);
const SESSION_FIELDS = new Set(["id", "taskId", "date", "seconds", "endedAt", "source", "note", "createdAt", "meta"]);
// Top level: export metadata (app, exportedAt) and the import wrapper are not state.
const STATE_FIELDS = new Set(["version", "tasks", "sessions", "ideas", "focusTaskId", "activeTimer", "isDemo",
  "tombstones", "state", "app", "exportedAt"]);

/** Revision data of a record; only kept when the stored record had some. */
function withMeta(record, raw) {
  if (raw && raw.meta && typeof raw.meta === "object") record.meta = normalizeMeta(raw.meta);
  return record;
}

export function normalizeIdea(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object" || typeof raw.title !== "string") return null;
  const title = raw.title.trim().slice(0, IDEA_TITLE_MAX);
  if (!title || typeof raw.id !== "string" || !ID_PATTERN.test(raw.id)) return null;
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
    idea.archived = rawStatus === "archived";
  }
  return passThrough(withMeta(idea, raw), raw, IDEA_FIELDS);
}

/** The idea list of a stored state; older exports without ideas give an empty list.

#### `function createSeedState()`

#### `function createEmptyState()`

#### `function normalizeState(raw)`

#### `const LEGACY_ENTRY_NOTE`

#### `const CATEGORIES`

The single list of categories. The key is what is stored on a task and
must never change; label, colours and icon (a symbol id in index.html,
"i-cat-<key>") are display only. A new category is one new line here,
one symbol in the sprite and optionally a few words in quick-entry.js.
Order = order in the category select.

#### `const IDEA_TITLE_MAX`

Small inline icon for a category; falls back to "sonstiges". */
export function categoryIcon(key) {
  const safe = Object.prototype.hasOwnProperty.call(CATEGORIES, key) ? key : "sonstiges";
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
  if (Object.prototype.hasOwnProperty.call(CATEGORIES, raw.category)) clean.category = raw.category;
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
   without an import cycle through quick-entry.js.

#### `const IDEA_NOTES_MAX`

#### `const IDEA_LIMIT`

## `js/sync-merge.js`

**Abhängigkeiten:** `./time-entries.js`

### Öffentliche Schnittstellen

#### `function stableStringify(value)`

JSON with sorted keys, so equal data always gives the same text.

#### `function clone(value)`

#### `function normalizeMeta(raw)`

Validates a stored meta record. Missing stamps are 0 ("older than any real change").

#### `function normalizeTombstones(raw)`

Validates stored tombstones; unknown collections and bad entries are dropped.

#### `function passThrough(target, source, known)`

Copies fields a newer version of the app may have added, so an older tab does not erase them.

#### `function restampRecord(collection, record, now)`

The comparable value of a field; a series compares its rule here and its occurrences separately. */
function fieldValue(collection, record, field) {
  if (!record) return undefined;
  if (collection === "tasks" && field === "repeat") return ruleOf(record.repeat);
  return record[field];
}

function fieldNames(collection, ...records) {
  const names = new Set();
  records.forEach((record) => {
    if (!record) return;
    Object.keys(record).forEach((key) => {
      if (!SKIPPED_FIELDS[collection].has(key) && !FORBIDDEN_KEYS.has(key)) names.add(key);
    });
  });
  return [...names].sort();
}

function occurrenceKeys(...records) {
  const keys = new Set();
  records.forEach((record) => {
    if (record && record.repeat && record.repeat.occurrences) {
      Object.keys(record.repeat.occurrences).forEach((key) => keys.add(key));
    }
    if (record && record.meta && record.meta.occ) Object.keys(record.meta.occ).forEach((key) => keys.add(key));
  });
  return [...keys].sort();
}

function occurrenceOf(record, key) {
  return record && record.repeat && record.repeat.occurrences ? record.repeat.occurrences[key] : undefined;
}

/* --------------------------------------------------------------------------
   Stamping
   -------------------------------------------------------------------------- */

function stampAll(collection, record, now) {
  const meta = { rev: 1, updatedAt: now, fields: {} };
  fieldNames(collection, record).forEach((field) => { meta.fields[field] = now; });
  if (collection === "tasks" && record.repeat && record.repeat.occurrences) {
    const keys = Object.keys(record.repeat.occurrences);
    if (keys.length) meta.occ = Object.fromEntries(keys.map((key) => [key, now]));
  }
  record.meta = meta;
}

/** Re-stamps a record as "just written", e.g. for an import that replaces everything.

#### `function markRestored(record, now)`

Marks a deliberate restore (undo of a deletion, "Wiederherstellen"): it beats older tombstones.

#### `function stampChanges(state, baseline, now)`

Stamps everything that differs from the baseline (the last synchronised
snapshot): changed fields and occurrences get `now`, new records are
stamped completely, vanished records leave a tombstone. Mutates `state`.
Returns true when anything changed.

#### `function mergeRecord(collection, local, remote, base = null)`

Joins two versions of one record. `base` (optional) is the common ancestor;
with it, a field changed on both sides to different values is reported.

#### `function mergeStates(local, remote, base = null, options = {})`

Merges two whole states. `base` is the last common snapshot (or null, e.g.
for an import). Returns { state, conflicts }:
 - conflict {field, kept, discarded}: both sides changed the same field;
 - conflict {deleted: true, record}: one side deleted, the other had
   changed the record afterwards. The deletion wins; the changed record is
   returned so the user can restore it deliberately.
The result contains fresh objects only; device-local fields
(activeTimer, focusTaskId) are taken from `local`.

#### `function settleTombstones(state)`

Applies the tombstone rule inside one state: a record that is back after
its deletion stays only if it was explicitly restored; otherwise it goes
again (a stale copy must never resurrect it). Returns the dropped records
that had changes after the deletion, as "deleted" conflicts.

#### `function pruneTombstones(state, now)`

Drops tombstones older than the TTL; the record is long gone everywhere that synced since.

#### `function sharedDocument(state)`

What is shared between tabs, browsers and the local file: everything except device-local fields.

#### `function sharedFingerprint(state)`

Canonical text of the shared part, to tell whether two states hold the same data.

#### `function applyInPlace(target, source)`

Replaces the content of `target` with `source` while keeping the object
identity of every record that still exists, so references held elsewhere
(open dialogs, undo closures) keep pointing at live data.

#### `function repeatRule(repeat)`

The rule of a series without its occurrences (what the dialog edits as "Wiederholung").

#### `const COLLECTIONS`

#### `const TOMBSTONE_TTL_MS`

#### `const DEVICE_FIELDS`

JSON with sorted keys, so equal data always gives the same text. */
export function stableStringify(value) {
  if (value === undefined) return "undefined";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  return `{${Object.keys(value).sort()
    .filter((key) => value[key] !== undefined)
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(",")}}`;
}

function same(a, b) {
  // Identical references and equal primitives are equal without serialising.
  if (a === b) return true;
  return stableStringify(a) === stableStringify(b);
}

export function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function stamp(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function stampMap(raw) {
  const result = {};
  if (!raw || typeof raw !== "object") return result;
  Object.keys(raw).forEach((key) => {
    if (FORBIDDEN_KEYS.has(key) || key.length > 80) return;
    const value = stamp(raw[key]);
    if (value) result[key] = value;
  });
  return result;
}

/** Validates a stored meta record. Missing stamps are 0 ("older than any real change"). */
export function normalizeMeta(raw) {
  const meta = {
    rev: Math.max(0, Math.round(Number(raw && raw.rev) || 0)),
    updatedAt: stamp(raw && raw.updatedAt),
    fields: stampMap(raw && raw.fields),
  };
  const occ = stampMap(raw && raw.occ);
  if (Object.keys(occ).length) meta.occ = occ;
  const restoredAt = stamp(raw && raw.restoredAt);
  if (restoredAt) meta.restoredAt = restoredAt;
  return meta;
}

/** Validates stored tombstones; unknown collections and bad entries are dropped. */
export function normalizeTombstones(raw) {
  const result = {};
  COLLECTIONS.forEach((collection) => {
    result[collection] = stampMap(raw && raw[collection]);
  });
  return result;
}

/** Copies fields a newer version of the app may have added, so an older tab does not erase them. */
export function passThrough(target, source, known) {
  if (!source || typeof source !== "object") return target;
  Object.keys(source).forEach((key) => {
    if (known.has(key) || FORBIDDEN_KEYS.has(key) || Object.prototype.hasOwnProperty.call(target, key)) return;
    const value = source[key];
    if (value === undefined || typeof value === "function") return;
    try {
      target[key] = clone(value);
    } catch (error) {
      // Not JSON-safe: not ours to keep.
    }
  });
  return target;
}

/* --------------------------------------------------------------------------
   Field access
   -------------------------------------------------------------------------- */

function ruleOf(repeat) {
  if (!repeat || typeof repeat !== "object") return null;
  const rule = { ...repeat };
  delete rule.occurrences;
  return rule;
}

function occurrenceValue(occurrence) {
  if (!occurrence) return null;
  const rest = { ...occurrence };
  delete rest.spent;
  return rest;
}

/** The comparable value of a field; a series compares its rule here and its occurrences separately. */
function fieldValue(collection, record, field) {
  if (!record) return undefined;
  if (collection === "tasks" && field === "repeat") return ruleOf(record.repeat);
  return record[field];
}

function fieldNames(collection, ...records) {
  const names = new Set();
  records.forEach((record) => {
    if (!record) return;
    Object.keys(record).forEach((key) => {
      if (!SKIPPED_FIELDS[collection].has(key) && !FORBIDDEN_KEYS.has(key)) names.add(key);
    });
  });
  return [...names].sort();
}

function occurrenceKeys(...records) {
  const keys = new Set();
  records.forEach((record) => {
    if (record && record.repeat && record.repeat.occurrences) {
      Object.keys(record.repeat.occurrences).forEach((key) => keys.add(key));
    }
    if (record && record.meta && record.meta.occ) Object.keys(record.meta.occ).forEach((key) => keys.add(key));
  });
  return [...keys].sort();
}

function occurrenceOf(record, key) {
  return record && record.repeat && record.repeat.occurrences ? record.repeat.occurrences[key] : undefined;
}

/* --------------------------------------------------------------------------
   Stamping
   -------------------------------------------------------------------------- */

function stampAll(collection, record, now) {
  const meta = { rev: 1, updatedAt: now, fields: {} };
  fieldNames(collection, record).forEach((field) => { meta.fields[field] = now; });
  if (collection === "tasks" && record.repeat && record.repeat.occurrences) {
    const keys = Object.keys(record.repeat.occurrences);
    if (keys.length) meta.occ = Object.fromEntries(keys.map((key) => [key, now]));
  }
  record.meta = meta;
}

/** Re-stamps a record as "just written", e.g. for an import that replaces everything. */
export function restampRecord(collection, record, now) {
  stampAll(collection, record, now);
  record.meta.restoredAt = now;
  return record;
}

/** Marks a deliberate restore (undo of a deletion, "Wiederherstellen"): it beats older tombstones. */
export function markRestored(record, now) {
  record.meta = normalizeMeta(record.meta);
  record.meta.restoredAt = now;
  record.meta.updatedAt = Math.max(record.meta.updatedAt, now);
  return record;
}

/**
Stamps everything that differs from the baseline (the last synchronised
snapshot): changed fields and occurrences get `now`, new records are
stamped completely, vanished records leave a tombstone. Mutates `state`.
Returns true when anything changed.
/
export function stampChanges(state, baseline, now) {
  if (!state.tombstones) state.tombstones = normalizeTombstones(null);
  let changed = false;
  COLLECTIONS.forEach((collection) => {
    const list = Array.isArray(state[collection]) ? state[collection] : [];
    const previous = new Map((baseline && Array.isArray(baseline[collection]) ? baseline[collection] : [])
      .map((record) => [record.id, record]));
    const tombstones = state.tombstones[collection] || (state.tombstones[collection] = {});

    list.forEach((record) => {
      const base = previous.get(record.id);
      previous.delete(record.id);
      if (!base) {
        // New here. A record that already carries stamps was created elsewhere
        // (merge, import, undo) and keeps them; a fresh one gets stamped now.
        if (!record.meta) {
          stampAll(collection, record, now);
          changed = true;
        } else {
          record.meta = normalizeMeta(record.meta);
        }
        return;
      }
      // Fast path: the baseline is a JSON copy with the same key order, so an
      // equal serialisation proves that no field and no occurrence changed.
      // Any difference (even key order) takes the field-by-field path below.
      if (JSON.stringify(record) === JSON.stringify(base)) {
        record.meta = normalizeMeta(record.meta || base.meta);
        return;
      }
      record.meta = normalizeMeta(record.meta || base.meta);
      let recordChanged = false;
      fieldNames(collection, record, base).forEach((field) => {
        if (!same(fieldValue(collection, record, field), fieldValue(collection, base, field))) {
          record.meta.fields[field] = now;
          recordChanged = true;
        }
      });
      if (collection === "tasks") {
        occurrenceKeys(record, base).forEach((key) => {
          if (!same(occurrenceValue(occurrenceOf(record, key)), occurrenceValue(occurrenceOf(base, key)))) {
            record.meta.occ = record.meta.occ || {};
            record.meta.occ[key] = now;
            recordChanged = true;
          }
        });
      }
      if (recordChanged) {
        record.meta.rev = Math.max(record.meta.rev, normalizeMeta(base.meta).rev) + 1;
        record.meta.updatedAt = now;
        changed = true;
      }
    });

    previous.forEach((_record, id) => {
      if (!tombstones[id]) {
        tombstones[id] = now;
        changed = true;
      }
    });
  });
  return changed;
}

/* --------------------------------------------------------------------------
   Merge
   -------------------------------------------------------------------------- */

function newerSide(localStamp, remoteStamp, localValue, remoteValue) {
  if (localStamp !== remoteStamp) return localStamp > remoteStamp ? "local" : "remote";
  // Same millisecond: any fixed rule works, as long as every tab picks the same.
  return stableStringify(localValue) >= stableStringify(remoteValue) ? "local" : "remote";
}

/**
Joins two versions of one record. `base` (optional) is the common ancestor;
with it, a field changed on both sides to different values is reported.
/
export function mergeRecord(collection, local, remote, base = null) {
  const localMeta = normalizeMeta(local.meta);
  const remoteMeta = normalizeMeta(remote.meta);
  const merged = { id: local.id };
  const meta = {
    rev: Math.max(localMeta.rev, remoteMeta.rev),
    updatedAt: Math.max(localMeta.updatedAt, remoteMeta.updatedAt),
    fields: {},
  };
  const conflicts = [];

  fieldNames(collection, local, remote).forEach((field) => {
    const localValue = fieldValue(collection, local, field);
    const remoteValue = fieldValue(collection, remote, field);
    const localStamp = localMeta.fields[field] || 0;
    const remoteStamp = remoteMeta.fields[field] || 0;
    let winner = "local";
    if (!same(localValue, remoteValue)) {
      winner = newerSide(localStamp, remoteStamp, localValue, remoteValue);
      if (base) {
        const baseValue = fieldValue(collection, base, field);
        if (!same(localValue, baseValue) && !same(remoteValue, baseValue)) {
          conflicts.push({
            collection,
            id: local.id,
            field,
            kept: clone(winner === "local" ? localValue : remoteValue),
            discarded: clone(winner === "local" ? remoteValue : localValue),
            keptSide: winner,
          });
        }
      }
    }
    const source = winner === "local" ? local : remote;
    const value = source[field];
    if (value !== undefined) merged[field] = clone(value);
    const fieldStamp = Math.max(localStamp, remoteStamp);
    if (fieldStamp) meta.fields[field] = fieldStamp;
  });

  if (collection === "tasks") {
    const rule = ruleOf(merged.repeat);
    if (rule) {
      const occurrences = {};
      const occ = {};
      occurrenceKeys(local, remote).forEach((key) => {
        const localOccurrence = occurrenceOf(local, key);
        const remoteOccurrence = occurrenceOf(remote, key);
        const localStamp = (localMeta.occ && localMeta.occ[key]) || 0;
        const remoteStamp = (remoteMeta.occ && remoteMeta.occ[key]) || 0;
        const winner = same(occurrenceValue(localOccurrence), occurrenceValue(remoteOccurrence))
          ? (localOccurrence ? "local" : "remote")
          : newerSide(localStamp, remoteStamp, occurrenceValue(localOccurrence), occurrenceValue(remoteOccurrence));
        const chosen = winner === "local" ? localOccurrence : remoteOccurrence;
        if (chosen) occurrences[key] = clone(chosen);
        const occurrenceStamp = Math.max(localStamp, remoteStamp);
        if (occurrenceStamp) occ[key] = occurrenceStamp;
      });
      merged.repeat = { ...clone(rule), occurrences };
      if (Object.keys(occ).length) meta.occ = occ;
    } else if (Object.prototype.hasOwnProperty.call(merged, "repeat")) {
      merged.repeat = null;
    }
    // Derived from the bookings; recomputed after the merge.
    merged.spent = 0;
  }

  const restoredAt = Math.max(localMeta.restoredAt || 0, remoteMeta.restoredAt || 0);
  if (restoredAt) meta.restoredAt = restoredAt;
  merged.meta = meta;
  return { record: merged, conflicts };
}

function isAlive(record, deletedAt) {
  if (!deletedAt) return true;
  const meta = normalizeMeta(record.meta);
  return (meta.restoredAt || 0) > deletedAt;
}

/**
Merges two whole states. `base` is the last common snapshot (or null, e.g.
for an import). Returns { state, conflicts }:
 - conflict {field, kept, discarded}: both sides changed the same field;
 - conflict {deleted: true, record}: one side deleted, the other had
   changed the record afterwards. The deletion wins; the changed record is
   returned so the user can restore it deliberately.
The result contains fresh objects only; device-local fields
(activeTimer, focusTaskId) are taken from `local`.
/
export function mergeStates(local, remote, base = null, options = {}) {
  const now = options.now || Date.now();
  const localTombstones = normalizeTombstones(local.tombstones);
  const remoteTombstones = normalizeTombstones(remote.tombstones);
  const result = { ...clone(remote), ...clone(local) };
  const conflicts = [];
  result.tombstones = {};

  COLLECTIONS.forEach((collection) => {
    const localList = Array.isArray(local[collection]) ? local[collection] : [];
    const remoteList = Array.isArray(remote[collection]) ? remote[collection] : [];
    const baseMap = new Map((base && Array.isArray(base[collection]) ? base[collection] : [])
      .map((record) => [record.id, record]));
    const remoteMap = new Map(remoteList.map((record) => [record.id, record]));
    const localIds = new Set(localList.map((record) => record.id));
    const tombstones = {};
    Object.entries(localTombstones[collection]).forEach(([id, at]) => { tombstones[id] = at; });
    Object.entries(remoteTombstones[collection]).forEach(([id, at]) => {
      tombstones[id] = Math.max(tombstones[id] || 0, at);
    });

    const merged = [];
    const visit = (record) => {
      const remoteRecord = remoteMap.get(record.id);
      const localRecord = localIds.has(record.id) ? record : null;
      let next;
      if (localRecord && remoteRecord) {
        const outcome = mergeRecord(collection, localRecord, remoteRecord, baseMap.get(record.id) || null);
        next = outcome.record;
        conflicts.push(...outcome.conflicts);
      } else {
        next = clone(record);
        if (collection === "tasks") next.spent = 0;
      }
      const deletedAt = tombstones[record.id];
      if (isAlive(next, deletedAt)) {
        if (deletedAt) delete tombstones[record.id];
        merged.push(next);
        return;
      }
      // Deleted on one side. If the other side changed it after the deletion,
      // say so instead of silently resurrecting or silently dropping it.
      const changedAfter = [localRecord, remoteRecord].find((candidate) => candidate
        && normalizeMeta(candidate.meta).updatedAt > deletedAt);
      if (changedAfter) {
        conflicts.push({ collection, id: record.id, deleted: true, record: clone(changedAfter), deletedAt });
      }
    };
    localList.forEach(visit);
    remoteList.forEach((record) => {
      if (!localIds.has(record.id)) visit(record);
    });

    Object.keys(tombstones).forEach((id) => {
      if (now - tombstones[id] > TOMBSTONE_TTL_MS) delete tombstones[id];
    });
    result[collection] = merged;
    result.tombstones[collection] = tombstones;
  });

  // Bookings of a deleted task go with it.
  const taskIds = new Set(result.tasks.map((task) => task.id));
  result.sessions = result.sessions.filter((session) => {
    const separator = String(session.taskId).lastIndexOf("~");
    const owner = taskIds.has(session.taskId) ? session.taskId : (separator > 0 ? session.taskId.slice(0, separator) : null);
    return owner && taskIds.has(owner);
  });

  // Deleting a goal never deletes its tasks; clear orphaned goalId references cleanly.
  const goalIds = new Set(result.ideas.filter((item) => item && item.kind === "goal").map((item) => item.id));
  result.tasks.forEach((task) => {
    if (task.goalId && !goalIds.has(task.goalId)) {
      task.goalId = null;
    }
  });

  result.version = 1;
  result.isDemo = Boolean(local.isDemo) && Boolean(remote.isDemo);
  result.activeTimer = local.activeTimer || null;
  result.focusTaskId = local.focusTaskId || null;
  syncTrackedTime(result);
  return { state: result, conflicts };
}

/**
Applies the tombstone rule inside one state: a record that is back after
its deletion stays only if it was explicitly restored; otherwise it goes
again (a stale copy must never resurrect it). Returns the dropped records
that had changes after the deletion, as "deleted" conflicts.
/
export function settleTombstones(state) {
  const conflicts = [];
  if (!state.tombstones) return conflicts;
  COLLECTIONS.forEach((collection) => {
    const tombstones = state.tombstones[collection];
    if (!tombstones || !Array.isArray(state[collection])) return;
    state[collection] = state[collection].filter((record) => {
      const deletedAt = tombstones[record.id];
      if (!deletedAt) return true;
      if (isAlive(record, deletedAt)) {
        delete tombstones[record.id];
        return true;
      }
      if (normalizeMeta(record.meta).updatedAt > deletedAt) {
        conflicts.push({ collection, id: record.id, deleted: true, record: clone(record), deletedAt });
      }
      return false;
    });
  });
  return conflicts;
}

/** Drops tombstones older than the TTL; the record is long gone everywhere that synced since. */
export function pruneTombstones(state, now) {
  const tombstones = normalizeTombstones(state.tombstones);
  COLLECTIONS.forEach((collection) => {
    Object.keys(tombstones[collection]).forEach((id) => {
      if (now - tombstones[collection][id] > TOMBSTONE_TTL_MS) delete tombstones[collection][id];
    });
  });
  state.tombstones = tombstones;
  return state;
}

/* --------------------------------------------------------------------------
   Shared document vs. device-local state
   --------------------------------------------------------------------------

## `js/time-entries.js`

**Abhängigkeiten:** `./date-utils.js`, `./recurrence.js`

### Öffentliche Schnittstellen

#### `function splitIntervalByDay(startMs, endMs)`

Local midnight that starts the day after the given timestamp (DST-safe). */
function nextLocalMidnight(ms) {
  const date = new Date(ms);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, 0).getTime();
}

/**
Splits a real-time interval at local midnights, so every part is booked on
the calendar day it was actually worked.
@returns {Array<{date: string, seconds: number, endedAt: string}>}

#### `function createTimerEntries({ taskId, startedAt, endedAt, makeId })`

#### `function parseDuration(text)`

Accepts "45", "45 min", "1:30", "1,5 h", "1h 30m", "90m".
@returns {number|null} seconds, or null if the text is not a duration

#### `function sumSeconds(entries)`

#### `function entriesForTask(sessions, taskId)`

#### `function validateManualEntry(candidate, sessions, { todayKey, now = Date.now()`

Validates a manual entry against the other entries. `ignoreId` excludes the
entry being edited. Returns an error message or null.

#### `function createManualEntry({ taskId, date, seconds, note, makeId, now = Date.now()`

#### `function syncTrackedTime(state)`

Recomputes the derived spent caches of all tasks and series occurrences from
the entries. Occurrences that become empty (not done, no time) are removed,
mirroring how the occurrence facade stores them.

#### `function secondsByDate(sessions, dates, { activeTimer = null, now = Date.now()`

Seconds per ISO date for the given dates, including the live part of a
running timer (split at midnight like a real booking would be).

#### `function weekDateKeys(mondayKey)`

ISO dates of the week that starts on the given Monday key.

#### `const ENTRY_SOURCES`

#### `const MAX_ENTRY_SECONDS`

#### `const MAX_DAY_SECONDS`

#### `const MAX_NOTE_LENGTH`

#### `const DUPLICATE_WINDOW_MS`

## `js/utils.js`

### Öffentliche Schnittstellen

#### `function escapeHtml(value)`

#### `function clamp(value, min, max)`

#### `function pad(value)`

#### `function uid(prefix = "id")`

