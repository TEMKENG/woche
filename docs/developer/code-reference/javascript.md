# JavaScript-API-Referenz (`js/`)

> Automatisch generiert aus JSDoc-Kommentaren und Modul-Exports durch `npm run docs:api` (`scripts/generate-api-docs.mjs`).

## Modulübersicht

| Modul | Zeilen | Imports | Exportierte Symbole |
|---|---:|---:|---:|
| [`js/app.js`](#jsappjs) | 11079 | 35 | 0 |
| [`js/availability.js`](#jsavailabilityjs) | 153 | 2 | 6 |
| [`js/boot-check.js`](#jsboot-checkjs) | 58 | 0 | 0 |
| [`js/bow-wave.js`](#jsbow-wavejs) | 258 | 5 | 6 |
| [`js/calendar.js`](#jscalendarjs) | 127 | 2 | 13 |
| [`js/category-search.js`](#jscategory-searchjs) | 90 | 1 | 5 |
| [`js/date-utils.js`](#jsdate-utilsjs) | 140 | 1 | 23 |
| [`js/day-band.js`](#jsday-bandjs) | 155 | 2 | 2 |
| [`js/day-clock.js`](#jsday-clockjs) | 97 | 1 | 4 |
| [`js/deadline.js`](#jsdeadlinejs) | 140 | 2 | 9 |
| [`js/focus-policy.js`](#jsfocus-policyjs) | 43 | 1 | 4 |
| [`js/focus-resonance.js`](#jsfocus-resonancejs) | 252 | 0 | 4 |
| [`js/free-time.js`](#jsfree-timejs) | 183 | 2 | 10 |
| [`js/goal-dashboard-view.js`](#jsgoal-dashboard-viewjs) | 541 | 4 | 3 |
| [`js/goal-dashboard.js`](#jsgoal-dashboardjs) | 473 | 2 | 11 |
| [`js/goal-runway.js`](#jsgoal-runwayjs) | 433 | 6 | 5 |
| [`js/goals.js`](#jsgoalsjs) | 421 | 4 | 17 |
| [`js/icons.js`](#jsiconsjs) | 212 | 0 | 3 |
| [`js/ics-bridge.js`](#jsics-bridgejs) | 382 | 1 | 6 |
| [`js/ideas.js`](#jsideasjs) | 108 | 3 | 8 |
| [`js/insights.js`](#jsinsightsjs) | 285 | 3 | 15 |
| [`js/leftover-triage.js`](#jsleftover-triagejs) | 160 | 3 | 14 |
| [`js/leporello.js`](#jsleporellojs) | 124 | 1 | 11 |
| [`js/plan-impact.js`](#jsplan-impactjs) | 579 | 8 | 10 |
| [`js/quick-entry.js`](#jsquick-entryjs) | 337 | 3 | 10 |
| [`js/recurrence.js`](#jsrecurrencejs) | 278 | 1 | 17 |
| [`js/release-check.js`](#jsrelease-checkjs) | 56 | 0 | 5 |
| [`js/rhythm-memory.js`](#jsrhythm-memoryjs) | 439 | 4 | 22 |
| [`js/rich-editor.js`](#jsrich-editorjs) | 151 | 0 | 0 |
| [`js/schema-registry.js`](#jsschema-registryjs) | 109 | 0 | 8 |
| [`js/shared-store.js`](#jsshared-storejs) | 142 | 0 | 1 |
| [`js/state-model.js`](#jsstate-modeljs) | 549 | 7 | 23 |
| [`js/sync-merge.js`](#jssync-mergejs) | 566 | 1 | 19 |
| [`js/time-entries.js`](#jstime-entriesjs) | 193 | 2 | 15 |
| [`js/utils.js`](#jsutilsjs) | 25 | 0 | 4 |
| [`js/validation.js`](#jsvalidationjs) | 46 | 1 | 6 |
| [`js/week-plan.js`](#jsweek-planjs) | 139 | 3 | 1 |

---

## `js/app.js`

**Abhängigkeiten:** `./validation.js`, `./rich-editor.js`, `./icons.js`, `./release-check.js`, `./date-utils.js`, `./schema-registry.js`, `./state-model.js`, `./utils.js`, `./quick-entry.js`, `./time-entries.js`, `./insights.js`, `./day-clock.js`, `./calendar.js`, `./free-time.js`, `./availability.js`, `./day-band.js`, `./ics-bridge.js`, `./focus-resonance.js`, `./week-plan.js`, `./recurrence.js`, `./leftover-triage.js`, `./focus-policy.js`, `./deadline.js`, `./ideas.js`, `./goals.js`, `./goal-runway.js`, `./sync-merge.js`, `./shared-store.js`, `./goal-dashboard.js`, `./goal-dashboard-view.js`, `./rhythm-memory.js`, `./category-search.js`, `./plan-impact.js`, `./bow-wave.js`, `./leporello.js`

*Anwendungs-Controller / Einstiegspunkt ohne direkte ES-Exports (stellt globale Debug-/Test-API über `window.__woche` bereit).*

## `js/availability.js`

**Abhängigkeiten:** `./free-time.js`, `./date-utils.js`

### Öffentliche Schnittstellen

#### `function normalizeAvailabilityProfile(raw)`

Validates and normalizes a raw availability profile.
- `weekdays`: keys "0" (So) through "6" (Sa) mapped to { start: "HH:MM", end: "HH:MM" } via normalizeFrame.
- `absences`: entries { id, label, start, end, unavailable: true } with valid ISO dates and end >= start.

#### `function resolveDayAvailability(isoDay, profile, fallbackFrame = DEFAULT_FRAME)`

Resolves the effective availability for a single ISO calendar day (YYYY-MM-DD).
Priority: matching absence (inclusive) -> weekday profile override -> fallbackFrame.

#### `function loadAvailabilityProfile(storage = (typeof window !== "undefined" ? window.localStorage : null))`

Safely reads and normalizes the availability profile from storage.

#### `function saveAvailabilityProfile(profile, storage = (typeof window !== "undefined" ? window.localStorage : null))`

Normalizes and safely writes the availability profile to storage; returns the normalized profile.

#### `const AVAILABILITY_STORAGE_KEY`

#### `const DEFAULT_AVAILABILITY_PROFILE`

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

**Abhängigkeiten:** `./state-model.js`, `./calendar.js`, `./free-time.js`, `./leftover-triage.js`, `./plan-impact.js`

### Öffentliche Schnittstellen

#### `function netFlexibleCapacity(stats, capacityMinutes)`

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

Minimum peak overflow (minutes) to surface a bow-wave notice.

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

## `js/day-band.js`

**Abhängigkeiten:** `./free-time.js`, `./state-model.js`

### Öffentliche Schnittstellen

#### `function formatClock(min)`

Formats minutes of day (0…1440) as "HH:MM", with 1440 -> "24:00".

#### `function buildDayBand({ blocks = [], gaps = [], frame = DEFAULT_FRAME, now = null, tasks = [], calibration = null, exclude = [], } = {})`

Builds a proportional day band spanning [frameStart, frameEnd].
Returns { frameStart, frameEnd, totalMinutes, nowPct, segments }.

## `js/day-clock.js`

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function msUntilNextLocalDay(now = new Date())`

Milliseconds from `now` until the next local midnight.

#### `function followAnchor(anchor, previousDayKey, view, now = new Date())`

Where the view anchor should go after the calendar day moved on.
The view only follows "today" when it was showing today: the previous day
in the day view, or the previous day's week in the week and review views.
A day or week the user picked on purpose stays put. Returns the new anchor,
or null to keep the current one.

#### `function createDayWatcher({ onDayChange, now = () => new Date(), timers = window, target = window, doc = document, maxDelay = DAY_CHECK_MAX_DELAY_MS, } = {})`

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

**Abhängigkeiten:** `./state-model.js`, `./date-utils.js`

### Öffentliche Schnittstellen

#### `function hasDeadline(task)`

A deadline is optional and only for single tasks (series have their own rhythm).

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

**Abhängigkeiten:** `./state-model.js`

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

## `js/focus-resonance.js`

==========================================================================
   focus-resonance.js — Chronotype / Energy & Focus Resonance analyzer
   Pure deterministic module without DOM access, storage, or external deps.

   Learns from past tracked sessions when each task category tends to run
   with the best focus and efficiency. Only windows with at least
   MIN_RESONANCE_SAMPLES sessions qualify. It only informs suggestions;
   it never modifies tasks, schedules, or schema.
   ==========================================================================

### Öffentliche Schnittstellen

#### `function computeFocusResonance(tasks = [], sessions = [])`

Computes per-category and overall focus resonance windows from tracked sessions.
Returns { ready, byCategory, overallBestWindowId }.

#### `function resonanceForGap(gap, task, resonance)`

Checks whether a free gap overlaps a strong focus resonance window for a task.
Returns { strong, windowId, windowLabel, score, reason }.

#### `const MIN_RESONANCE_SAMPLES`

#### `const RESONANCE_WINDOWS`

## `js/free-time.js`

**Abhängigkeiten:** `./state-model.js`, `./insights.js`

### Öffentliche Schnittstellen

#### `function normalizeFrame(frame)`

A valid frame { start, end } in minutes; invalid input falls back to 07:00–22:00.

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

#### `function computeDayScript(gaps, tasks, { calibration = null, exclude = [] } = {})`

Greedy day script ("Tagesdrehbuch / Feierabend realistisch"): plays all open
flexible tasks into the chronological free `gaps` and estimates the realistic
finish time or which tasks no longer fit today.

Pure function: never mutates tasks or creates fixed clock blocks.

#### `const DEFAULT_FRAME`

#### `const MIN_GAP_MINUTES`

Gaps shorter than this are transitions (getting there, changing), not free time.

#### `const MAX_SUGGESTIONS`

## `js/goal-dashboard-view.js`

@module goal-dashboard-view
@description Markup for the goal/idea dashboard ("Zielcockpit").

Turns the pure model from `goal-dashboard.js` into HTML/SVG strings. No DOM
access, no storage, no clock: the controller in `app.js` inserts the markup
and wires the few interactions (hover read-out, node selection, filters).
Every user-provided text goes through `escapeHtml`.

**Abhängigkeiten:** `./date-utils.js`, `./utils.js`, `./state-model.js`, `./goal-dashboard.js`

### Öffentliche Schnittstellen

#### `function insightSentences(model, { runwayText = "" } = {})`

Plain sentences built only from counted data.

#### `function dashboardMarkup(model, { allTasks, selectedId = null, historyTypes, historyAll = false, runwayText = "" })`

Builds the dashboard markup.

@param {object} model - Result of `buildDashboardModel`.
@param {object} options
@param {Array<object>} options.allTasks - `state.tasks` for dependency names and cycle checks.
@param {string|null} options.selectedId - Task selected in the dependency panel.
@param {Set<string>} options.historyTypes - Visible history event types.
@param {boolean} options.historyAll - Show the complete history.
@param {string} [options.runwayText] - Optional goal-runway sentence from the planner.

#### `const HISTORY_TYPES`

## `js/goal-dashboard.js`

@module goal-dashboard
@description Pure model for the optional goal/idea dashboard ("Zielcockpit").

Everything shown in the dashboard is derived from data that already exists
in the shared document: task fields (`createdAt`, `completedAt`, `day`,
`done`, `estimate`, `dependsOn`), the revision stamps in `task.meta` and the
time bookings in `state.sessions`. Nothing is estimated backwards or filled
in: a task without a usable timestamp simply does not appear in the history
and is counted as a data gap instead.

Dependencies are the optional task field `dependsOn` (array of task IDs the
task builds on). They are only ever set explicitly by the user.

Pure module: no DOM access, no storage access, no implicit clock. `todayKey`
(YYYY-MM-DD, local) and `now` (ms) are always passed in.

**Abhängigkeiten:** `./state-model.js`, `./goals.js`

### Öffentliche Schnittstellen

#### `function localDayKey(ms)`

Local calendar day (YYYY-MM-DD) of a millisecond timestamp.

#### `function dependencyIds(task)`

IDs a task builds on (empty array when none).

#### `function wouldCreateCycle(tasks, taskId, prerequisiteId)`

True when making `prerequisiteId` a prerequisite of `taskId` would close a
cycle (or is a self reference). Walks the existing `dependsOn` edges.

#### `function parentTasks(parent, tasks, goals = null)`

Tasks linked to a goal or idea record (`goalId` / `ideaId`), including subgoals when `goals` is provided.

#### `function taskStatus(task, todayKey)`

Status of one task for the dashboard. `overdue` means planned on a past day
and still open; `unplanned` means no day yet.

#### `function collectHistory(tasks, sessions, { now })`

Collects the real history of the parent's tasks. Each event carries its
source so the view can say where a date comes from.

- `created`: `task.createdAt`
- `started`: earliest time booking (`sessions`) of the task
- `changed`: last revision stamp (`meta.updatedAt`) when it is clearly apart
  from creation and completion; the changed fields come from `meta.fields`
- `completed`: `task.completedAt` of a completed task

#### `function buildTimeline(tasks, { todayKey, now })`

Cumulative created/completed curves per day, from the first real event up
to today. Long ranges are sampled weekly (always keeping the last day).

#### `function buildWeekly(tasks, sessions, { todayKey, weeks = 12 })`

Logged time and completions per calendar week (Monday start), oldest first.

#### `function buildDependencyGraph(tasks, allTasks, { todayKey })`

Layered dependency graph of the parent's tasks. Only tasks that take part
in at least one dependency become nodes; prerequisites outside the parent
are shown as `external` nodes so no edge silently disappears.

#### `function dependencyChain(graph, id)`

Upstream (all prerequisites) and downstream (all dependents) of one node.

#### `function buildDashboardModel({ parent, tasks, sessions, ideas = null, todayKey, now })`

Complete dashboard model for one goal or idea.

@param {object} input
@param {object} input.parent - Goal or idea record from `state.ideas`.
@param {Array<object>} input.tasks - All tasks (`state.tasks`).
@param {Array<object>} input.sessions - All time bookings (`state.sessions`).
@param {Array<object>} [input.ideas=null] - Optional `state.ideas` array for hierarchical subgoal rollup.
@param {string} input.todayKey - Local today (YYYY-MM-DD).
@param {number} input.now - Current time in ms.

## `js/goal-runway.js`

@module goal-runway
@description Deterministic Goal Runway & Unplanned-Backlog Allocator
("Ziel-Flugbahn & Sehendes Vorrats-Einplanen").

Bridges the gap between long-term goals (`goals.js`), unscheduled
goal/idea tasks (`day: null`), real tracked work (`sessions`), and the
shared 21-day `PlanningContext` (`plan-impact.js` / `bow-wave.js`).

- Computes time-weighted progress (`spent` vs. calibrated remaining minutes).
- Evaluates whether active goals with `targetDate` fit into real remaining
  net capacity using Earliest-Target-Date-First (EDF) without double-counting
  tasks already scheduled on days up to `targetDate`.
- Beyond the 21-day `PlanningContext` horizon, extrapolates weekly capacity
  transparently (`extrapolated: true`) instead of faking minute precision.
- Proposes conflict-free target days (`suggestBestAlternative`) for the next
  prioritized unscheduled task (`day: null`) of a goal or idea.

Pure module: no DOM access, no storage access, no implicit clock.

**Abhängigkeiten:** `./date-utils.js`, `./free-time.js`, `./goals.js`, `./ideas.js`, `./bow-wave.js`, `./plan-impact.js`

### Öffentliche Schnittstellen

#### `function evaluateGoalRunway(goal, tasks, context, goals = null)`

Evaluates a single goal in isolation against the given `PlanningContext`.

#### `function evaluateAllGoalsRunway(ideas, tasks, context)`

Evaluates all goals jointly using Earliest-Target-Date-First (EDF) capacity
allocation so competing active goals do not double-spend the same free hours.

@param {Array<object>} ideas - Full `state.ideas` array.
@param {Array<object>} tasks - Full `state.tasks` array.
@param {object} context - Shared `PlanningContext`.
@returns {{ byGoalId: Map<string, object>, competingOverrunCount: number }}

#### `function collectUnscheduledPool(tasks, ideas, context)`

Collects all open unscheduled tasks (`day === null`) linked to an active/paused
goal or an open/archived idea, sorted by target urgency & priority, and attaches
a conflict-free `PlanningContext` day recommendation (`suggestion`).

@param {Array<object>} tasks - Full `state.tasks` array.
@param {Array<object>} ideas - Full `state.ideas` array.
@param {object} context - Shared `PlanningContext`.
@returns {Array<object>} Unscheduled pool items ready for quick scheduling.

#### `function summarizeIdeaPool(ideaId, tasks, context)`

Helper for computing open/done linked tasks of an idea for pool/runway summaries.

#### `const RUNWAY_STATUS`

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

#### `function createGoal({ id, title, notes = "", icon = null, category = null, goalStatus = "active", targetDate = null, parentGoalId = null, now = Date.now(), })`

Creates a normalized goal record directly (without an intermediate idea).

@param {object} params - Goal fields.
@param {string} params.id - Unique identifier (e.g. from `uid("goal")`).
@param {string} params.title - Goal title (max 120 characters).
@param {string} [params.notes=""] - Optional description/notes (max 500 characters).
@param {string | null} [params.category=null] - Optional category key from `CATEGORIES`.
@param {string} [params.goalStatus="active"] - Initial goal status (`active`, `paused`, `achieved`, `archived`).
@param {string | null} [params.targetDate=null] - Optional ISO date (`YYYY-MM-DD`).
@param {string | null} [params.parentGoalId=null] - Optional parent goal ID for nested hierarchies.
@param {number} [params.now=Date.now()] - Creation timestamp in ms.
@returns {object | null} Normalized goal object or `null` if invalid.

#### `function convertIdeaToGoal(idea, now = Date.now())`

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

#### `function goalChildren(goalId, goals)`

Returns direct child goals whose `parentGoalId` equals `goalId`.

@param {string} goalId - Parent goal identifier.
@param {Array<object>} goals - Goal records (or full `state.ideas` array).
@returns {Array<object>} Direct child goals.

#### `function goalAncestors(goalId, goals)`

Returns ancestor goal records from immediate parent up to root (cycle-safe).

@param {string} goalId - Starting goal identifier.
@param {Array<object>} goals - Goal records (or full `state.ideas` array).
@returns {Array<object>} Ancestor goals ordered parent → root.

#### `function goalDescendants(goalId, goals)`

Returns all descendant goal records at arbitrary depth (cycle-safe).

@param {string} goalId - Root goal identifier.
@param {Array<object>} goals - Goal records (or full `state.ideas` array).
@returns {Array<object>} All descendant goals.

#### `function goalDepth(goalId, goals)`

Returns the nesting depth of a goal (0 for root goals).

@param {string} goalId - Goal identifier.
@param {Array<object>} goals - Goal records (or full `state.ideas` array).
@returns {number} Depth count.

#### `function wouldCreateGoalCycle(goalId, targetParentId, goals)`

Checks whether setting `targetParentId` as parent of `goalId` would create a cycle.

@param {string} goalId - Goal being moved.
@param {string | null} targetParentId - Proposed parent goal ID.
@param {Array<object>} goals - Goal records (or full `state.ideas` array).
@returns {boolean} `true` if invalid or cyclic.

#### `function canNestGoal(goalId, targetParentId, goals)`

Checks whether `goalId` can be nested under `targetParentId` (`null` means root).

@param {string} goalId - Goal being moved.
@param {string | null} targetParentId - Proposed parent goal ID or `null` for root.
@param {Array<object>} goals - Goal records (or full `state.ideas` array).
@returns {boolean} `true` when the move is valid.

#### `function goalTreeOrder(goals, comparator = null)`

Orders goals into a flat depth-first tree list for hierarchical display.
Goals whose parent is absent from `goals` appear at root level so filtered
subsets remain visible.

@param {Array<object>} goals - Goal records to order.
@param {((a: object, b: object) => number) | null} [comparator=null] - Optional sibling comparator.
@returns {Array<{ goal: object, depth: number, childCount: number }>} Flattened tree entries.

#### `function computeGoalProgress(goalId, tasks, goals = null)`

Deterministically computes goal progress from its linked tasks and, when
`goals` is provided, aggregates progress across all nested subgoals.
Never persisted on the goal itself so progress can never drift out of sync.

@param {string} goalId - Target goal identifier.
@param {Array<object>} tasks - Full `state.tasks` array.
@param {Array<object> | null} [goals=null] - Optional goal list for hierarchical rollup.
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
@returns {{ goalId: string, icon: string | null, category: string }} Task draft defaults.

## `js/icons.js`

### Öffentliche Schnittstellen

#### `function renderIcon(key)`

#### `const ICONS`

#### `const ICON_KEYS`

## `js/ics-bridge.js`

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function parseIcs(text)`

#### `function icsBlocksForDay(isoDay, events = [])`

#### `function loadIcsEvents(storage = (typeof window !== "undefined" ? window.localStorage : null))`

#### `function saveIcsEvents(events, storage = (typeof window !== "undefined" ? window.localStorage : null))`

#### `function clearIcsEvents(storage = (typeof window !== "undefined" ? window.localStorage : null))`

#### `const ICS_STORAGE_KEY`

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

#### `function createIdea({ id, title, notes = "", category = null, icon = null, now = Date.now() })`

#### `function filterIdeas(ideas, query)`

Every word of the query must appear (AND), umlauts folded, like the focus
search; "#term" filters by category label or key ("#Gebe" -> Glaube & Gebet).

#### `function sortIdeas(ideas)`

Newest first: the latest thought is the one you are most likely to look for.

#### `function partitionIdeas(ideas)`

Splits into the open inbox and the archive (converted ideas belong to the archive; goals live in the Goals view).

#### `function markConverted(idea, task, now = Date.now())`

Marks an idea as turned into a task; content stays so nothing is lost.

#### `function taskDraftFromIdea(idea)`

Prefill for the task dialog: title and notes carry over, the category if the idea had one.

#### `function ideaTasks(ideaId, tasks)`

Returns all tasks assigned to an idea, partitioned into open and done.

## `js/insights.js`

**Abhängigkeiten:** `./state-model.js`, `./date-utils.js`, `./utils.js`

### Öffentliche Schnittstellen

#### `function median(values)`

#### `function percentile(values, share)`

#### `function completedEntries(tasks)`

Completed entries for one-off tasks and for every done occurrence of a series.

#### `function collectSamples(tasks, entries = completedEntries(tasks))`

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

**Abhängigkeiten:** `./state-model.js`, `./date-utils.js`, `./insights.js`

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

## `js/leporello.js`

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function normalizeFoldedDays(raw)`

Normalizes a list of folded ISO day keys: keeps valid dates, deduplicates
while preserving the most recent entry at the end, and caps at MAX_FOLDED_DAYS.

#### `function pastDaysInWeek(weekDayKeys, todayKey)`

Returns all ISO day keys in the given week strictly before todayKey.

#### `function visibleFoldedDays(foldedDays, weekDayKeys)`

Returns the subset of weekDayKeys that should render folded, ensuring at
least one day of the week always remains open.

#### `function toggleFoldDay(foldedDays, dayKey, weekDayKeys = [])`

Toggles a single day key in foldedDays while keeping at least one day open.

#### `function toggleFoldPast(foldedDays, weekDayKeys, todayKey)`

Folds all past days in the visible week if any foldable past day is open,
otherwise unfolds all past days of that week. Keeps at least one day open.

#### `function unfoldWeek(foldedDays, weekDayKeys)`

Unfolds every day belonging to the given week.

#### `function boardGridTemplate(weekDayKeys, foldedSet, options = {})`

Builds the CSS grid-template-columns string for the 7-day board.

#### `function clampEstimateStep(currentMinutes, deltaMinutes)`

Steps a task estimate in minutes and clamps it to valid bounds.

#### `const MAX_FOLDED_DAYS`

#### `const MIN_ESTIMATE_MINUTES`

#### `const MAX_ESTIMATE_MINUTES`

## `js/plan-impact.js`

**Abhängigkeiten:** `./state-model.js`, `./date-utils.js`, `./calendar.js`, `./free-time.js`, `./insights.js`, `./deadline.js`, `./leftover-triage.js`, `./recurrence.js`

### Öffentliche Schnittstellen

#### `function expandTasksByDay(tasks, fromKey, toKey)`

Expands single tasks and recurring series into a Map<ISO day, task[]> for [fromKey, toKey].

#### `function buildPlanningContext({ tasks = [], sessions = [], todayKey, frame = DEFAULT_FRAME, nowMinutes = null, horizonDays = IMPACT_HORIZON_DAYS, calibration = null, capacity = undefined, tasksByDay = null, spentOf = null, } = {})`

Builds the shared planning context once per renderAll() so calibration,
daily capacity, 21-day gaps, usable deadline minutes and baseline tipping
points are computed a single time and reused everywhere.

#### `function statsForDay(context, dayKey)`

Stats for any day (cached inside the 21-day horizon, computed on demand outside).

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

#### `function fold(text)`

#### `function stem(word)`

#### `function buildCategoryIndex(tasks)`

stem -> {category: count} from the user's own titles (each task counts once per stem).

#### `function suggestCategory(title, categoryIndex = new Map())`

Suggests a category only on a clear majority: at least MIN_SUGGESTION_VOTES
votes and MIN_SUGGESTION_SHARE of all votes. A dictionary hit counts as
DICTIONARY_WEIGHT votes, each earlier task with the same word stem as one.

#### `function resolveCategoryTag(raw)`

#### `function parseQuickEntry(text, { todayKey, baseDay, categoryIndex = new Map(), defaultEstimate = DEFAULT_ESTIMATE } = {})`

@param {string} text
@param {{todayKey: string, baseDay?: string, categoryIndex?: Map, defaultEstimate?: number}} options

#### `const CATEGORY_KEYS`

#### `const DEFAULT_ESTIMATE`

#### `const MIN_SUGGESTION_VOTES`

#### `const MIN_SUGGESTION_SHARE`

## `js/recurrence.js`

**Abhängigkeiten:** `./date-utils.js`

### Öffentliche Schnittstellen

#### `function isClockTime(value)`

#### `function dayNumber(key)`

Calendar day number of an ISO date (days since 1970-01-01, DST-free).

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

#### `function expandSeries(series, fromKey, toKey, includeSkipped = false)`

Occurrences of a series that fall on days in [fromKey, toKey]:
[{ key, day, record }]. Skipped ones are left out, moved ones appear on
their new day, and records the rule no longer produces (after an edit)
still appear when they carry history (done or booked time).

#### `function nextOccurrenceKey(series, fromKey)`

First occurrence key on or after `fromKey` (within a year), or null.

#### `function nextOpenOccurrence(series, fromKey)`

First open occurrence by effective day, including moves across the series boundary.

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

## `js/release-check.js`

Hinweis auf neue Versionen für alle App-Geräte (Desktop und Android).

Der Tauri-Updater installiert Updates nur, wenn der Release-Build signiert
ist, und auf Android gibt es ihn gar nicht. Dieser schlanke Check fragt
deshalb die neueste GitHub-Version ab und verweist bei Bedarf auf die
Release-Seite, auf Android direkt auf die APK. Offline oder bei Fehlern
bleibt er still.

### Öffentliche Schnittstellen

#### `function isNewerVersion(latest, current)`

#### `function findAndroidApkUrl(release)`

#### `async function findNewerRelease(currentVersion, fetchImpl = globalThis.fetch)`

#### `const RELEASES_API_URL`

#### `const RELEASES_PAGE_URL`

## `js/rhythm-memory.js`

**Abhängigkeiten:** `./state-model.js`, `./quick-entry.js`, `./recurrence.js`, `./date-utils.js`

### Öffentliche Schnittstellen

#### `function titleTokens(title)`

Comparable token set of a title (sorted, unique word stems). Do not mutate the result.

#### `function jaccard(a, b)`

#### `function clusterCompletedTasks(tasks, { todayKey, sessions = [] } = {})`

Groups completed one-off tasks into clusters of the same recurring thing.
Returns [{ signature, tokens, category, members: [{task, day}] }].

#### `function describeRhythm(cluster, todayKey)`

Describes the rhythm of one cluster, or null when it has none.
kind: "rhythm" (>= 3 steady days), "yearly" (2 days about a year apart),
"echo" (one life-admin task about a year ago).

#### `function suggestionWindow(rhythm)`

The window in which a rhythm is worth saying: [from, until] as day numbers.

#### `function isDismissed(dismissals, signature, todayKey)`

A dismissal from this device still applies on `todayKey`.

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

## `js/rich-editor.js`

! Generated from src/rich-editor.js — npm run build. Includes Tiptap (MIT).

*Anwendungs-Controller / Einstiegspunkt ohne direkte ES-Exports (stellt globale Debug-/Test-API über `window.__woche` bereit).*

## `js/schema-registry.js`

==========================================================================
   schema-registry.js — Zentrale Schema-Registry & Vorwärtskompatibilität
   Deklarative Beschreibung aller bekannten Felder für Aufgaben, Ideen/Ziele
   und Zeitbuchungen. Dient als Single Source of Truth für Feldlisten,
   Dialogfelder, Konflikt-Labels und das unveränderte Durchreichen unbekannter
   Felder künftiger Versionen (Forward Compatibility).
   Reine Funktionen ohne DOM-Zugriff.
   ==========================================================================

### Öffentliche Schnittstellen

#### `function registryFieldNames(registry, extra = [])`

Set aller bekannten Feldnamen einer Registry (optional inkl. Zusatzfelder).

#### `function registryConflictLabels(registries = [TASK_FIELD_REGISTRY, IDEA_FIELD_REGISTRY, SESSION_FIELD_REGISTRY])`

Konflikt-Labels als flaches Dictionary (Feldname -> deutsche Bezeichnung).

#### `function registryDialogFields(registry, scope = "task")`

Feldliste für Dialog-Abgleich (`dialog` oder `occurrenceDialog`).

#### `function preserveUnknownFields(clean, raw, registry, extra = [])`

Reicht unbekannte Felder künftiger Schema-Versionen unverändert durch
(Forward Compatibility), ohne bekannte Felder zu überschreiben.

#### `const TASK_FIELD_REGISTRY`

#### `const VIRTUAL_OCCURRENCE_FIELDS`

#### `const IDEA_FIELD_REGISTRY`

#### `const SESSION_FIELD_REGISTRY`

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

**Abhängigkeiten:** `./validation.js`, `./date-utils.js`, `./recurrence.js`, `./time-entries.js`, `./utils.js`, `./sync-merge.js`, `./schema-registry.js`

### Öffentliche Schnittstellen

#### `function isCancelled(task)`

#### `function isSettled(task)`

#### `function isOpen(task)`

#### `function normalizeDependsOn(raw, selfId = null)`

Cleans a stored `dependsOn` value: unique, valid IDs, never the task itself,
at most {@link DEPENDENCY_LIMIT}. Returns `null` for anything that is not an array.

#### `function isCategoryKey(key)`

#### `function normalizeCategoryDefinitions(raw)`

#### `function configureCategories(state)`

Refresh the display catalog from the live document, never from an import preview.

#### `function categoryIcon(key)`

Small inline icon for a category; falls back to "sonstiges".

#### `function normalizeIdea(raw, now = Date.now())`

#### `function normalizeIdeas(raw, now = Date.now())`

The idea list of a stored state; older exports without ideas give an empty list.

#### `function createSeedState()`

#### `function createEmptyState()`

#### `function normalizeState(raw)`

#### `const DEPENDENCY_LIMIT`

#### `const LEGACY_ENTRY_NOTE`

#### `const DEFAULT_CATEGORIES`

Built-in category identities and pigments. User label/archive overrides and
custom cat-* keys live in state.categoryDefinitions; CATEGORIES is the live
display catalog. Renaming never rewrites task or occurrence assignments.

#### `const CATEGORIES`

#### `const PRIORITY_LABELS`

#### `const GOAL_STATUSES`

#### `const IDEA_TITLE_MAX`

#### `const IDEA_NOTES_MAX`

#### `const NEXT_STEP_MAX`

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

Re-stamps a record as "just written", e.g. for an import that replaces everything.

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

## `js/time-entries.js`

**Abhängigkeiten:** `./date-utils.js`, `./recurrence.js`

### Öffentliche Schnittstellen

#### `function splitIntervalByDay(startMs, endMs)`

Splits a real-time interval at local midnights, so every part is booked on
the calendar day it was actually worked.
@returns {Array<{date: string, seconds: number, endedAt: string}>}

#### `function createTimerEntries({ taskId, startedAt, endedAt, makeId })`

#### `function parseDuration(text)`

Accepts "45", "45 min", "1:30", "1,5 h", "1h 30m", "90m".
@returns {number|null} seconds, or null if the text is not a duration

#### `function sumSeconds(entries)`

#### `function entriesForTask(sessions, taskId)`

#### `function validateManualEntry(candidate, sessions, { todayKey, now = Date.now(), ignoreId = null, timerRunningForTask = false } = {})`

Validates a manual entry against the other entries. `ignoreId` excludes the
entry being edited. Returns an error message or null.

#### `function createManualEntry({ taskId, date, seconds, note, makeId, now = Date.now() })`

#### `function syncTrackedTime(state)`

Recomputes the derived spent caches of all tasks and series occurrences from
the entries. Occurrences that become empty (not done, no time) are removed,
mirroring how the occurrence facade stores them.

#### `function secondsByDate(sessions, dates, { activeTimer = null, now = Date.now(), filter = null } = {})`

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

## `js/validation.js`

Quelle für Signaturen und Zeilenzahl: `src/validation.js`.

**Abhängigkeiten:** `zod/mini`

### Öffentliche Schnittstellen

#### `function importSource(payload)`

#### `const ID_PATTERN`

#### `const stateSchema`

#### `const taskSchema`

#### `const ideaSchema`

#### `const sessionSchema`

## `js/week-plan.js`

@module week-plan
@description Pure domain logic for the "Wochenfahrplan" ("Woche durchplanen").

Proposes a realistic redistribution of open, single, flexible tasks across
the remaining days of the visible week based on real free gap minutes from
`planningContext`, respecting deadlines and priorities. Only proposes day
changes (`task.day`), never fixed start times.

Pure module: no DOM access, no storage access.

**Abhängigkeiten:** `./state-model.js`, `./free-time.js`, `./plan-impact.js`

### Öffentliche Schnittstellen

#### `function buildWeekPlan({ tasks = [], weekDays = [], todayKey, planningContext = null })`

Computes a deterministic week schedule proposal across `weekDays`.

@param {object} input - Planning input.
@param {Array<object>} input.tasks - All tasks in state.
@param {Array<string>} input.weekDays - ISO date strings (YYYY-MM-DD) for the visible week.
@param {string} input.todayKey - Local today ISO date string.
@param {object} [input.planningContext] - Shared `buildPlanningContext()` output.
@returns {{ moves: Array<object>, unplaced: Array<object>, keptCount: number, totalFlexible: number }} Proposal.

