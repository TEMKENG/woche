"use strict";

/* ==========================================================================
   woche. — weekly tracker
   Vanilla JS, no dependencies, all data stays in localStorage.
   ========================================================================== */

const STORAGE_KEY = "woche.tracker.v1";
const VIEW_STORAGE_KEY = "woche.view.v1";
const BACKUP_EXPORTED_AT_KEY = "woche.backup.exportedAt.v1";
const BACKUP_REMINDER_AT_KEY = "woche.backup.reminderAt.v1";
const BACKUP_REMINDER_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

const CATEGORIES = {
  arbeit: { label: "Arbeit", color: "#e86c4b", ink: "#a94930" },
  familie: { label: "Familie", color: "#d75f88", ink: "#a63c63" },
  privat: { label: "Privat", color: "#6d8fe4", ink: "#4968b3" },
  soziales: { label: "Soziales", color: "#4f9fc7", ink: "#2d7492" },
  haushalt: { label: "Haushalt", color: "#4c9b87", ink: "#256b5b" },
  finanzen: { label: "Finanzen", color: "#7d8f5a", ink: "#5d6c3c" },
  orga: { label: "Orga", color: "#bd9551", ink: "#896428" },
  gesundheit: { label: "Gesundheit", color: "#4d9f76", ink: "#357554" },
  erholung: { label: "Erholung", color: "#d1935d", ink: "#a36532" },
  lernen: { label: "Lernen", color: "#9575d3", ink: "#6d4dab" },
  kreativ: { label: "Kreativ", color: "#b263ad", ink: "#803f7c" },
  sonstiges: { label: "Sonstiges", color: "#969187", ink: "#6b675e" },
};

const WEEKDAYS_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const WEEKDAYS_LONG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTHS_SHORT = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sep", "Okt", "Nov", "Dez"];
const PRIORITY_LABELS = { high: "Hoch", normal: "Normal", low: "Niedrig" };

const dom = {
  dayView: document.getElementById("dayView"),
  weekView: document.getElementById("weekView"),
  reviewView: document.getElementById("reviewView"),
  viewSwitch: document.getElementById("viewSwitch"),
  viewTabs: Array.from(document.querySelectorAll(".view-tab")),
  brandLink: document.getElementById("brandLink"),
  menuBtn: document.getElementById("menuBtn"),
  dataMenu: document.getElementById("dataMenu"),
  quitAppMenuItem: document.getElementById("quitAppMenuItem"),
  newTaskBtn: document.getElementById("newTaskBtn"),
  prevDay: document.getElementById("prevDay"),
  nextDay: document.getElementById("nextDay"),
  dayLabelBtn: document.getElementById("dayLabelBtn"),
  dayTodayBtn: document.getElementById("dayTodayBtn"),
  dayKwLabel: document.getElementById("dayKwLabel"),
  dayDateNavLabel: document.getElementById("dayDateNavLabel"),
  dayEyebrow: document.getElementById("dayEyebrow"),
  dayHeading: document.getElementById("dayHeading"),
  daySubheading: document.getElementById("daySubheading"),
  dayIntro: document.getElementById("dayIntro"),
  dayDoneMetric: document.getElementById("dayDoneMetric"),
  dayTotalMetric: document.getElementById("dayTotalMetric"),
  dayFocusMetric: document.getElementById("dayFocusMetric"),
  dayOpenMetric: document.getElementById("dayOpenMetric"),
  dayProgressPct: document.getElementById("dayProgressPct"),
  dayProgressBar: document.getElementById("dayProgressBar"),
  dayProgressFill: document.getElementById("dayProgressFill"),
  dayFocusPanel: document.getElementById("dayFocusPanel"),
  dayFocusDayLabel: document.getElementById("dayFocusDayLabel"),
  dayFocusClock: document.getElementById("dayFocusClock"),
  dayFocusProgressText: document.getElementById("dayFocusProgressText"),
  dayFocusProgressPct: document.getElementById("dayFocusProgressPct"),
  dayFocusProgressFill: document.getElementById("dayFocusProgressFill"),
  dayFocusTaskTitle: document.getElementById("dayFocusTaskTitle"),
  dayFocusTaskMeta: document.getElementById("dayFocusTaskMeta"),
  dayFocusToggle: document.getElementById("dayFocusToggle"),
  dayFocusToggleLabel: document.getElementById("dayFocusToggleLabel"),
  dayFocusDone: document.getElementById("dayFocusDone"),
  dayFocusHint: document.getElementById("dayFocusHint"),
  dayStrip: document.getElementById("dayStrip"),
  dayAddBtn: document.getElementById("dayAddBtn"),
  dayTaskList: document.getElementById("dayTaskList"),
  dayDoneCount: document.getElementById("dayDoneCount"),
  dayTaskDone: document.getElementById("dayTaskDone"),
  dayBalanceRing: document.getElementById("dayBalanceRing"),
  dayBalancePct: document.getElementById("dayBalancePct"),
  dayBalanceCaption: document.getElementById("dayBalanceCaption"),
  dayPlannedTime: document.getElementById("dayPlannedTime"),
  dayTrackedTime: document.getElementById("dayTrackedTime"),
  dayOpenSide: document.getElementById("dayOpenSide"),
  dayCategoryList: document.getElementById("dayCategoryList"),
  prevWeek: document.getElementById("prevWeek"),
  nextWeek: document.getElementById("nextWeek"),
  weekLabelBtn: document.getElementById("weekLabelBtn"),
  todayBtn: document.getElementById("todayBtn"),
  kwLabel: document.getElementById("kwLabel"),
  weekRange: document.getElementById("weekRange"),
  doneMetric: document.getElementById("doneMetric"),
  totalMetric: document.getElementById("totalMetric"),
  focusMetric: document.getElementById("focusMetric"),
  openMetric: document.getElementById("openMetric"),
  weekProgressPct: document.getElementById("weekProgressPct"),
  weekProgressBar: document.getElementById("weekProgressBar"),
  weekProgressFill: document.getElementById("weekProgressFill"),
  addTodayBtn: document.getElementById("addTodayBtn"),
  addTodayLabel: document.getElementById("addTodayLabel"),
  board: document.getElementById("board"),
  focusPanel: document.getElementById("focusPanel"),
  focusDayLabel: document.getElementById("focusDayLabel"),
  focusClock: document.getElementById("focusClock"),
  focusProgressText: document.getElementById("focusProgressText"),
  focusProgressPct: document.getElementById("focusProgressPct"),
  focusProgressFill: document.getElementById("focusProgressFill"),
  focusTaskSelect: document.getElementById("focusTaskSelect"),
  focusDoneBtn: document.getElementById("focusDoneBtn"),
  focusToggle: document.getElementById("focusToggle"),
  focusToggleLabel: document.getElementById("focusToggleLabel"),
  focusHint: document.getElementById("focusHint"),
  reviewPrevWeek: document.getElementById("reviewPrevWeek"),
  reviewNextWeek: document.getElementById("reviewNextWeek"),
  reviewWeekLabel: document.getElementById("reviewWeekLabel"),
  reviewTodayBtn: document.getElementById("reviewTodayBtn"),
  reviewKwLabel: document.getElementById("reviewKwLabel"),
  reviewWeekRange: document.getElementById("reviewWeekRange"),
  reviewSummary: document.getElementById("reviewSummary"),
  scoreRing: document.getElementById("scoreRing"),
  reviewRate: document.getElementById("reviewRate"),
  scoreNote: document.getElementById("scoreNote"),
  reviewDone: document.getElementById("reviewDone"),
  reviewDoneSub: document.getElementById("reviewDoneSub"),
  reviewTime: document.getElementById("reviewTime"),
  reviewBestDay: document.getElementById("reviewBestDay"),
  reviewBestDaySub: document.getElementById("reviewBestDaySub"),
  dayChart: document.getElementById("dayChart"),
  categoryList: document.getElementById("categoryList"),
  completedList: document.getElementById("completedList"),
  completedCount: document.getElementById("completedCount"),
  sessionList: document.getElementById("sessionList"),
  sessionCount: document.getElementById("sessionCount"),
  toast: document.getElementById("toast"),
  taskDialog: document.getElementById("taskDialog"),
  taskForm: document.getElementById("taskForm"),
  taskDialogKicker: document.getElementById("taskDialogKicker"),
  taskDialogHeading: document.getElementById("taskDialogHeading"),
  taskTitle: document.getElementById("taskTitle"),
  taskCategory: document.getElementById("taskCategory"),
  taskEstimate: document.getElementById("taskEstimate"),
  taskPriority: document.getElementById("taskPriority"),
  taskNotes: document.getElementById("taskNotes"),
  dayPicker: document.getElementById("dayPicker"),
  deleteTaskBtn: document.getElementById("deleteTaskBtn"),
  duplicateTaskBtn: document.getElementById("duplicateTaskBtn"),
  saveTaskBtn: document.getElementById("saveTaskBtn"),
  closeDialogButtons: Array.from(document.querySelectorAll("[data-close-dialog]")),
  importInput: document.getElementById("importInput"),
  importPreviewDialog: document.getElementById("importPreviewDialog"),
  importPreviewForm: document.getElementById("importPreviewForm"),
  importPreviewClose: document.getElementById("importPreviewClose"),
  importPreviewCancel: document.getElementById("importPreviewCancel"),
  importTaskCount: document.getElementById("importTaskCount"),
  importCompletedCount: document.getElementById("importCompletedCount"),
  importSessionCount: document.getElementById("importSessionCount"),
  importDateRange: document.getElementById("importDateRange"),
};

const rememberedView = (() => {
  try {
    return window.localStorage.getItem(VIEW_STORAGE_KEY);
  } catch (error) {
    return null;
  }
})();

const ui = {
  view: rememberedView === "week" ? "week" : "day",
  anchor: new Date(),
  editingId: null,
  modalDay: null,
  cloneMode: false,
  draggingId: null,
  dragOverCol: null,
  suppressClick: false,
  storageWarned: false,
};

const initialParams = new URLSearchParams(window.location.search);
const requestedView = initialParams.get("view");
if (["day", "week", "review"].includes(requestedView)) ui.view = requestedView;
if (initialParams.get("week") && isISODate(initialParams.get("week"))) {
  ui.anchor = parseISODate(initialParams.get("week"));
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let toastTimer = null;
let freshlySeeded = false;
let lastKnownDay = isoDate(new Date());
let pendingImport = null;
let state = loadState();

/* --------------------------------------------------------------------------
   Small helpers
   -------------------------------------------------------------------------- */

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[character]));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function uid(prefix = "id") {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function atNoon(date) {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  return result;
}

function addDays(date, amount) {
  const result = atNoon(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function startOfWeek(date) {
  const result = atNoon(date);
  const day = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - day);
  return result;
}

function isoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseISODate(value) {
  const parts = String(value).split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
}

function isISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const parts = String(value).split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  return date.getFullYear() === parts[0]
    && date.getMonth() === parts[1] - 1
    && date.getDate() === parts[2];
}

function weekDays(anchor = ui.anchor) {
  const monday = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

function getISOWeek(date) {
  const value = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1));
  return Math.ceil((((value - yearStart) / 86400000) + 1) / 7);
}

function sameDay(first, second) {
  return isoDate(first) === isoDate(second);
}

function isCurrentWeek(anchor = ui.anchor) {
  return isoDate(startOfWeek(anchor)) === isoDate(startOfWeek(new Date()));
}

function weekRelation(anchor = ui.anchor) {
  const current = isoDate(startOfWeek(new Date()));
  const target = isoDate(startOfWeek(anchor));
  if (target === current) return "current";
  return target < current ? "past" : "future";
}

function daysBetween(first, second) {
  const a = Date.UTC(first.getFullYear(), first.getMonth(), first.getDate());
  const b = Date.UTC(second.getFullYear(), second.getMonth(), second.getDate());
  return Math.round((a - b) / 86400000);
}

function plural(value, singular, pluralForm) {
  return value === 1 ? singular : pluralForm;
}

function formatWeekRange(start) {
  const end = addDays(start, 6);
  const startYear = start.getFullYear();
  const endYear = end.getFullYear();

  if (startYear !== endYear) {
    return `${start.getDate()}. ${MONTHS_SHORT[start.getMonth()]} ${startYear} – ${end.getDate()}. ${MONTHS_SHORT[end.getMonth()]} ${endYear}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}.–${end.getDate()}. ${MONTHS[start.getMonth()]} ${startYear}`;
  }
  return `${start.getDate()}. ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()}. ${MONTHS_SHORT[end.getMonth()]} ${startYear}`;
}

function formatDayShort(date) {
  return `${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]}, ${date.getDate()}. ${MONTHS_SHORT[date.getMonth()]}`;
}

function formatDayLong(date) {
  return `${WEEKDAYS_LONG[(date.getDay() + 6) % 7]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
}

function formatDuration(seconds, style = "short") {
  const totalMinutes = Math.max(0, Math.round((Number(seconds) || 0) / 60));
  if (totalMinutes < 60) return `${totalMinutes} Min`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (style === "long") {
    return minutes ? `${hours} Std ${minutes} Min` : `${hours} Std`;
  }
  return minutes ? `${hours} Std ${minutes}` : `${hours} Std`;
}

function formatClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const rest = safe % 60;
  return `${hours}:${pad(minutes)}:${pad(rest)}`;
}

function formatTracked(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  if (safe > 0 && safe < 60) return `${safe} Sek`;
  return formatDuration(safe, "short");
}

/* --------------------------------------------------------------------------
   State
   -------------------------------------------------------------------------- */

function createSeedState() {
  const monday = startOfWeek(new Date());
  const now = Date.now();
  const seeds = [
    { day: 0, title: "Wochenplanung & Prioritäten", category: "orga", estimate: 30, priority: "high", done: true, spent: 26 * 60, notes: "Top 3 festlegen und den Kalender prüfen." },
    { day: 0, title: "Deep Work: Projekt Atlas", category: "arbeit", estimate: 90, priority: "high", done: true, spent: 78 * 60, notes: "Kapitel 2 – Datenmodell schärfen." },
    { day: 0, title: "Team-Sync vorbereiten", category: "arbeit", estimate: 25, priority: "normal", notes: "Agenda und offene Punkte zusammentragen." },
    { day: 1, title: "Konzept-Review mit Jana", category: "arbeit", estimate: 60, priority: "high", notes: "Feedback zu Variante B einholen." },
    { day: 1, title: "Steuerunterlagen sortieren", category: "finanzen", estimate: 30, priority: "low" },
    { day: 1, title: "Spanisch-Vokabeln", category: "lernen", estimate: 20, priority: "normal" },
    { day: 2, title: "Präsentation: Storyline bauen", category: "arbeit", estimate: 75, priority: "high" },
    { day: 2, title: "Mittagessen mit Lea", category: "soziales", estimate: 60, priority: "normal" },
    { day: 2, title: "Krafttraining", category: "gesundheit", estimate: 45, priority: "low" },
    { day: 3, title: "Prototyp testen", category: "arbeit", estimate: 60, priority: "normal" },
    { day: 3, title: "Buch: Die Kunst des Fokus", category: "lernen", estimate: 30, priority: "low" },
    { day: 4, title: "Wochenreview & Inbox aufräumen", category: "orga", estimate: 25, priority: "normal" },
    { day: 4, title: "Date Night", category: "familie", estimate: 120, priority: "normal" },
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
  }));

  const sessions = tasks
    .filter((task) => task.done && task.spent > 0)
    .map((task, index) => ({
      id: `seed-session-${index + 1}`,
      taskId: task.id,
      date: task.day,
      seconds: task.spent,
      endedAt: new Date(now - ((index + 1) * 42 * 60 * 1000)).toISOString(),
    }));

  return {
    version: 1,
    tasks,
    sessions,
    focusTaskId: tasks[2] ? tasks[2].id : null,
    activeTimer: null,
    isDemo: true,
  };
}

function createEmptyState() {
  return {
    version: 1,
    tasks: [],
    sessions: [],
    focusTaskId: null,
    activeTimer: null,
    isDemo: false,
  };
}

function normalizeState(raw) {
  const source = raw && raw.state ? raw.state : raw;
  if (!source || typeof source !== "object" || !Array.isArray(source.tasks)) {
    throw new Error("Ungültiges Datenformat");
  }

  const usedIds = new Set();
  const tasks = source.tasks.map((task, index) => {
    if (!task || typeof task.title !== "string" || !task.title.trim() || !isISODate(task.day)) {
      return null;
    }

    let id = typeof task.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(task.id)
      ? task.id
      : uid("task");
    while (usedIds.has(id)) id = uid("task");
    usedIds.add(id);

    const estimate = clamp(Math.round(Number(task.estimate) || 30), 5, 600);
    const spent = clamp(Math.round(Number(task.spent) || 0), 0, 31622400);
    const createdAt = Number(task.createdAt);
    const completedAt = Number(task.completedAt);
    const category = Object.prototype.hasOwnProperty.call(CATEGORIES, task.category) ? task.category : "sonstiges";
    const priority = Object.prototype.hasOwnProperty.call(PRIORITY_LABELS, task.priority) ? task.priority : "normal";

    return {
      id,
      title: task.title.trim().slice(0, 120),
      notes: String(task.notes || "").slice(0, 500),
      day: task.day,
      category,
      priority,
      estimate,
      spent,
      done: Boolean(task.done),
      completedAt: Number.isFinite(completedAt) ? completedAt : (task.done ? Date.now() : null),
      createdAt: Number.isFinite(createdAt) ? createdAt : Date.now() + index,
    };
  }).filter(Boolean);

  const taskMap = new Map(tasks.map((task) => [task.id, task]));
  const sessions = (Array.isArray(source.sessions) ? source.sessions : [])
    .filter((session) => session && taskMap.has(session.taskId) && Number(session.seconds) > 0)
    .map((session) => {
      const task = taskMap.get(session.taskId);
      const endedAt = Date.parse(session.endedAt);
      return {
        id: typeof session.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(session.id) ? session.id : uid("session"),
        taskId: session.taskId,
        date: isISODate(session.date) ? session.date : task.day,
        seconds: clamp(Math.round(Number(session.seconds) || 0), 1, 31622400),
        endedAt: Number.isFinite(endedAt) ? new Date(endedAt).toISOString() : new Date().toISOString(),
      };
    });

  let activeTimer = null;
  if (source.activeTimer && taskMap.has(source.activeTimer.taskId)) {
    const activeTask = taskMap.get(source.activeTimer.taskId);
    const startedAt = Number(source.activeTimer.startedAt);
    const now = Date.now();
    if (!activeTask.done && Number.isFinite(startedAt) && startedAt <= now + 60000 && startedAt >= now - 7 * 86400000) {
      activeTimer = { taskId: source.activeTimer.taskId, startedAt };
    }
  }

  let focusTaskId = null;
  if (typeof source.focusTaskId === "string") {
    const focusTask = taskMap.get(source.focusTaskId);
    if (focusTask && !focusTask.done) focusTaskId = focusTask.id;
  }

  return {
    version: 1,
    tasks,
    sessions,
    focusTaskId,
    activeTimer,
    isDemo: Boolean(source.isDemo),
  };
}

function loadState() {
  let raw;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return createSeedState();
  }

  if (!raw) {
    freshlySeeded = true;
    return createSeedState();
  }

  try {
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    console.warn("woche: gespeicherte Daten konnten nicht gelesen werden.", error);
    freshlySeeded = true;
    return createSeedState();
  }
}

function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    if (!ui.storageWarned) {
      ui.storageWarned = true;
      showToast("Der Browser blockiert lokales Speichern. Deine Änderungen bleiben nur in dieser Sitzung.");
    }
    return false;
  }
}

/* --------------------------------------------------------------------------
   Derived data
   -------------------------------------------------------------------------- */

function weekTasks() {
  const days = weekDays();
  const start = isoDate(days[0]);
  const end = isoDate(days[6]);
  return state.tasks.filter((task) => task.day >= start && task.day <= end);
}

function tasksForDay(day) {
  const rank = { high: 0, normal: 1, low: 2 };
  return state.tasks
    .filter((task) => task.day === day)
    .sort((a, b) => {
      if (a.done !== b.done) return Number(a.done) - Number(b.done);
      const priorityDiff = (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
      if (priorityDiff !== 0) return priorityDiff;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
}

function taskById(id) {
  return state.tasks.find((task) => task.id === id) || null;
}

function getTaskSeconds(task) {
  if (!task) return 0;
  let seconds = Number(task.spent) || 0;
  if (state.activeTimer && state.activeTimer.taskId === task.id) {
    seconds += Math.max(0, Math.floor((Date.now() - state.activeTimer.startedAt) / 1000));
  }
  return seconds;
}

function weekFocusSeconds(tasks = weekTasks()) {
  return tasks.reduce((total, task) => total + getTaskSeconds(task), 0);
}

function getFocusTask() {
  if (state.activeTimer) return taskById(state.activeTimer.taskId);
  return taskById(state.focusTaskId);
}

/* --------------------------------------------------------------------------
   Render: chrome + hero
   -------------------------------------------------------------------------- */

function renderAll() {
  renderWeekChrome();
  renderDayView();
  renderHero();
  renderFocus();
  renderBoard();
  renderReview();
  updateDocumentTitle();
}

function renderWeekChrome() {
  const days = weekDays();
  const weekNumber = `KW ${getISOWeek(days[0])}`;
  const range = formatWeekRange(days[0]);
  const current = isCurrentWeek();

  dom.kwLabel.textContent = weekNumber;
  dom.weekRange.textContent = range;
  dom.reviewKwLabel.textContent = weekNumber;
  dom.reviewWeekRange.textContent = range;

  dom.todayBtn.disabled = current;
  dom.reviewTodayBtn.disabled = current;
  dom.weekLabelBtn.title = current ? "Aktuelle Woche" : "Zur aktuellen Woche";
  dom.reviewWeekLabel.title = current ? "Aktuelle Woche" : "Zur aktuellen Woche";

  const addTarget = current ? new Date() : days[0];
  dom.addTodayBtn.dataset.day = isoDate(addTarget);
  dom.addTodayLabel.textContent = current ? "Heute hinzufügen" : "Montag hinzufügen";
}

function renderHero() {
  const tasks = weekTasks();
  const done = tasks.filter((task) => task.done).length;
  const open = tasks.length - done;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const focusSeconds = weekFocusSeconds(tasks);

  dom.doneMetric.textContent = String(done);
  dom.totalMetric.textContent = `/ ${tasks.length}`;
  dom.focusMetric.textContent = formatDuration(focusSeconds, "short");
  dom.openMetric.textContent = String(open);
  dom.weekProgressPct.textContent = `${progress} %`;
  dom.weekProgressFill.style.width = `${progress}%`;
  dom.weekProgressBar.setAttribute("aria-valuenow", String(progress));
  dom.weekProgressBar.setAttribute("aria-valuetext", `${done} von ${tasks.length} Aufgaben erledigt`);
}

/* --------------------------------------------------------------------------
   Render: day view
   -------------------------------------------------------------------------- */

function renderDayView() {
  const day = atNoon(ui.anchor);
  const dayKey = isoDate(day);
  const today = isoDate(new Date());
  const isToday = dayKey === today;
  const tasks = tasksForDay(dayKey);
  const openTasks = tasks.filter((task) => !task.done);
  const doneTasks = tasks.filter((task) => task.done);
  const focusSeconds = tasks.reduce((total, task) => total + getTaskSeconds(task), 0);
  const plannedSeconds = tasks.reduce((total, task) => total + (task.estimate * 60), 0);
  const progress = tasks.length ? Math.round((doneTasks.length / tasks.length) * 100) : 0;
  const weekdayIndex = (day.getDay() + 6) % 7;

  dom.dayKwLabel.textContent = `KW ${getISOWeek(day)}`;
  dom.dayDateNavLabel.textContent = `${day.getDate()}. ${MONTHS[day.getMonth()]} ${day.getFullYear()}`;
  dom.dayEyebrow.textContent = isToday ? "Heute" : "Tagesansicht";
  dom.dayHeading.textContent = `${WEEKDAYS_LONG[weekdayIndex]}.`;
  dom.daySubheading.textContent = `${day.getDate()}. ${MONTHS[day.getMonth()]}.`;
  dom.dayTodayBtn.disabled = isToday;
  dom.dayLabelBtn.title = isToday ? "Heutiger Tag" : "Zum heutigen Tag";

  if (!tasks.length) {
    dom.dayIntro.textContent = "Noch nichts geplant. Was möchtest du heute schaffen?";
  } else if (!openTasks.length) {
    dom.dayIntro.textContent = `Alles erledigt – ${doneTasks.length} ${plural(doneTasks.length, "Aufgabe", "Aufgaben")} und ${formatDuration(focusSeconds, "long")} Fokus. Der Tag gehört dir.`;
  } else {
    dom.dayIntro.textContent = `${openTasks.length} ${plural(openTasks.length, "offene Aufgabe", "offene Aufgaben")} · ${formatDuration(plannedSeconds, "long")} eingeplant. ${focusSeconds > 0 ? `${formatDuration(focusSeconds, "long")} bereits erfasst.` : "Du kannst direkt mit dem Fokus starten."}`;
  }

  dom.dayDoneMetric.textContent = String(doneTasks.length);
  dom.dayTotalMetric.textContent = `/ ${tasks.length}`;
  dom.dayFocusMetric.textContent = formatDuration(focusSeconds, "short");
  dom.dayOpenMetric.textContent = String(openTasks.length);
  dom.dayProgressPct.textContent = `${progress} %`;
  dom.dayProgressFill.style.width = `${progress}%`;
  dom.dayProgressBar.setAttribute("aria-valuenow", String(progress));
  dom.dayProgressBar.setAttribute("aria-valuetext", `${doneTasks.length} von ${tasks.length} Aufgaben erledigt`);

  renderDayStrip(day);
  renderDayFocus(tasks);
  renderDayTasks(openTasks, doneTasks, dayKey);
  renderDayBalance(tasks, doneTasks, openTasks, focusSeconds, plannedSeconds, progress);
}

function renderDayStrip(selectedDay) {
  const selectedKey = isoDate(selectedDay);
  const todayKey = isoDate(new Date());
  const days = weekDays(selectedDay);

  dom.dayStrip.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
    const tasks = tasksForDay(dayKey);
    const done = tasks.filter((task) => task.done).length;
    const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const isSelected = dayKey === selectedKey;
    const isToday = dayKey === todayKey;
    return `
      <button
        type="button"
        class="day-strip-item ${isSelected ? "is-selected" : ""} ${isToday ? "is-today" : ""}"
        data-day-strip="${dayKey}"
        aria-pressed="${isSelected}"
        aria-label="${formatDayLong(day)}, ${done} von ${tasks.length} erledigt"
      >
        <span class="day-strip-top"><span>${WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}</span>${isToday ? '<i class="day-strip-dot" aria-hidden="true"></i>' : ""}</span>
        <strong>${day.getDate()}</strong>
        <small>${tasks.length ? `${done}/${tasks.length}` : "frei"}</small>
        <span class="day-strip-progress" aria-hidden="true"><i style="width:${progress}%"></i></span>
      </button>
    `;
  }).join("");
}

function getDayFocusTask(tasks) {
  const activeTask = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  if (activeTask) return activeTask;

  const selectedTask = taskById(state.focusTaskId);
  const dayKey = isoDate(ui.anchor);
  if (selectedTask && !selectedTask.done && selectedTask.day === dayKey) return selectedTask;

  return tasks.find((task) => !task.done) || null;
}

function renderDayFocus(tasks) {
  const task = getDayFocusTask(tasks);
  const isActive = Boolean(task && state.activeTimer && state.activeTimer.taskId === task.id);
  const seconds = task ? getTaskSeconds(task) : 0;
  const target = task ? task.estimate * 60 : 0;
  const percent = target > 0 ? (seconds / target) * 100 : 0;

  dom.dayFocusPanel.classList.toggle("is-running", Boolean(state.activeTimer));
  dom.dayFocusClock.textContent = formatClock(seconds);
  dom.dayFocusProgressText.textContent = task ? `${Math.floor(seconds / 60)} von ${task.estimate} Min` : "0 von 0 Min";
  dom.dayFocusProgressPct.textContent = `${Math.round(percent)} %`;
  dom.dayFocusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  dom.dayFocusTaskTitle.textContent = task ? task.title : "Noch keine Aufgabe";
  dom.dayFocusTaskMeta.textContent = task
    ? `${CATEGORIES[task.category].label} · ${formatDuration(task.estimate * 60, "short")} · ${formatDayShort(parseISODate(task.day))}`
    : "Wähle unten eine Aufgabe für den Fokus.";
  dom.dayFocusDayLabel.textContent = task
    ? (task.day === isoDate(new Date()) ? "Heute" : formatDayShort(parseISODate(task.day)))
    : "Heute";

  const use = dom.dayFocusToggle.querySelector("use");
  if (use) use.setAttribute("href", isActive ? "#i-pause" : "#i-play");
  dom.dayFocusToggleLabel.textContent = isActive ? "Stoppen" : (task && task.spent > 0 ? "Weiter" : "Fokus starten");
  dom.dayFocusToggle.disabled = !task;
  dom.dayFocusToggle.setAttribute("aria-pressed", String(isActive));
  dom.dayFocusDone.disabled = !task;

  if (isActive) {
    dom.dayFocusHint.textContent = "Läuft weiter – auch wenn du die Seite neu lädst.";
  } else if (!tasks.length) {
    dom.dayFocusHint.textContent = "Plane zuerst eine Aufgabe für diesen Tag.";
  } else if (!tasks.some((item) => !item.done)) {
    dom.dayFocusHint.textContent = "Alles erledigt. Zeit für eine Pause.";
  } else {
    dom.dayFocusHint.textContent = "Starte den Fokus direkt aus der Tagesliste.";
  }
}

function dayTaskMarkup(task) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const seconds = getTaskSeconds(task);
  const isActive = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  return `
    <article class="day-task" data-day-task-id="${escapeHtml(task.id)}" tabindex="0" aria-label="${escapeHtml(task.title)} – bearbeiten">
      <button type="button" class="day-task-check" data-day-check-id="${escapeHtml(task.id)}" aria-label="Als erledigt markieren" title="Erledigt">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
      </button>
      <div class="day-task-body">
        <div class="day-task-kicker">
          <span class="task-cat" style="--cat:${category.color}"><span class="task-cat-dot" aria-hidden="true"></span>${category.label}</span>
          ${task.priority !== "normal" ? `<span class="day-task-priority is-${task.priority}">${PRIORITY_LABELS[task.priority]}</span>` : ""}
        </div>
        <h3>${escapeHtml(task.title)}</h3>
        ${task.notes ? `<p class="day-task-notes">${escapeHtml(task.notes)}</p>` : ""}
        <div class="day-task-meta">
          <span><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${formatDuration(task.estimate * 60, "short")}</span>
          ${seconds > 0 || isActive ? `<span class="day-task-actual ${isActive ? "is-live" : ""}" data-day-elapsed="${escapeHtml(task.id)}">${formatTracked(seconds)}</span>` : ""}
        </div>
      </div>
      <div class="day-task-actions">
        <button type="button" class="day-task-action ${isActive ? "is-active" : ""}" data-day-focus-id="${escapeHtml(task.id)}" aria-label="${isActive ? "Timer stoppen" : "Fokus starten"}" title="${isActive ? "Timer stoppen" : "Fokus starten"}">
          <svg class="icon" aria-hidden="true"><use href="${isActive ? "#i-pause" : "#i-play"}"/></svg>
        </button>
        <button type="button" class="day-task-action" data-clone-id="${escapeHtml(task.id)}" aria-label="Aufgabe duplizieren" title="Duplizieren">
          <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
        </button>
        <button type="button" class="day-task-action" data-day-edit-id="${escapeHtml(task.id)}" aria-label="Aufgabe bearbeiten" title="Bearbeiten">
          <svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>
      </div>
    </article>
  `;
}

function renderDayTasks(openTasks, doneTasks, dayKey) {
  if (openTasks.length) {
    dom.dayTaskList.innerHTML = openTasks.map(dayTaskMarkup).join("");
  } else {
    dom.dayTaskList.innerHTML = `
      <div class="day-empty-state">
        <svg class="icon" aria-hidden="true"><use href="#i-sun"/></svg>
        <strong>${doneTasks.length ? "Alles erledigt." : "Der Tag ist noch frei."}</strong>
        <span>${doneTasks.length ? "Zeit für eine Pause – oder für etwas Neues." : "Füge eine Aufgabe hinzu und mach den ersten Schritt."}</span>
        <button type="button" class="btn btn-secondary" data-day-empty-add>${doneTasks.length ? "Noch etwas planen" : "Aufgabe hinzufügen"}</button>
      </div>
    `;
  }

  dom.dayDoneCount.textContent = String(doneTasks.length);
  if (doneTasks.length) {
    dom.dayTaskDone.innerHTML = doneTasks.map((task) => {
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const seconds = getTaskSeconds(task);
      return `
        <div class="day-done-item">
          <span class="day-done-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
          <div class="day-done-body">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${category.label} · ${formatDuration(seconds || (task.estimate * 60), "short")}</span>
          </div>
          <button type="button" class="reopen-btn" data-reopen-id="${escapeHtml(task.id)}" title="Wieder auf die Liste setzen">
            <svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg>
            Wieder öffnen
          </button>
        </div>
      `;
    }).join("");
  } else {
    dom.dayTaskDone.innerHTML = `<p class="day-done-empty">Noch nichts abgehakt.</p>`;
  }
}

function renderDayBalance(tasks, doneTasks, openTasks, focusSeconds, plannedSeconds, progress) {
  dom.dayBalanceRing.style.setProperty("--score", String(progress));
  dom.dayBalancePct.textContent = `${progress} %`;
  dom.dayBalanceCaption.textContent = `${doneTasks.length} von ${tasks.length}`;
  dom.dayPlannedTime.textContent = formatDuration(plannedSeconds, "short");
  dom.dayTrackedTime.textContent = formatDuration(focusSeconds, "short");
  dom.dayOpenSide.textContent = String(openTasks.length);

  const categoryStats = Object.entries(CATEGORIES).map(([key, category]) => {
    const items = tasks.filter((task) => task.category === key);
    return { key, category, count: items.length };
  }).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);

  if (!categoryStats.length) {
    dom.dayCategoryList.innerHTML = `<p class="day-category-empty">Sobald du planst, siehst du hier deine Verteilung.</p>`;
    return;
  }

  dom.dayCategoryList.innerHTML = categoryStats.map((item) => `
    <div class="day-category-row" style="--cat:${item.category.color}">
      <span class="day-category-name"><i aria-hidden="true"></i>${item.category.label}</span>
      <strong>${item.count}</strong>
      <span class="day-category-track" aria-hidden="true"><i style="width:${(item.count / tasks.length) * 100}%"></i></span>
    </div>
  `).join("");
}

/* --------------------------------------------------------------------------
   Render: focus panel
   -------------------------------------------------------------------------- */

function renderFocus() {
  const days = weekDays();
  const tasks = weekTasks();
  const openTasks = tasks.filter((task) => !task.done);
  const activeTask = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  let selected = activeTask;

  if (!selected) {
    selected = openTasks.find((task) => task.id === state.focusTaskId) || null;
    if (!selected) {
      const today = isoDate(new Date());
      selected = openTasks.find((task) => task.day === today) || openTasks[0] || null;
      if (state.focusTaskId !== (selected ? selected.id : null)) {
        state.focusTaskId = selected ? selected.id : null;
        saveState();
      }
    }
  }

  const optionTasks = openTasks.slice();
  if (activeTask && !optionTasks.some((task) => task.id === activeTask.id)) {
    optionTasks.unshift(activeTask);
  }

  const groups = [];
  if (activeTask && !days.some((day) => isoDate(day) === activeTask.day)) {
    groups.push({ label: "Laufender Timer", tasks: [activeTask] });
  }
  days.forEach((day) => {
    const dayKey = isoDate(day);
    const items = optionTasks.filter((task) => task.day === dayKey);
    if (items.length) {
      groups.push({ label: formatDayShort(day), tasks: items });
    }
  });

  if (optionTasks.length) {
    dom.focusTaskSelect.innerHTML = groups.map((group) => `
      <optgroup label="${escapeHtml(group.label)}">
        ${group.tasks.map((task) => `<option value="${escapeHtml(task.id)}">${escapeHtml(task.title)}</option>`).join("")}
      </optgroup>
    `).join("");
  } else {
    const emptyLabel = tasks.length ? "Alle Aufgaben erledigt" : "Noch nichts geplant";
    dom.focusTaskSelect.innerHTML = `<option value="">${emptyLabel}</option>`;
  }

  if (selected) {
    dom.focusTaskSelect.value = selected.id;
  }
  dom.focusTaskSelect.disabled = Boolean(state.activeTimer) || optionTasks.length === 0;

  const seconds = selected ? getTaskSeconds(selected) : 0;
  const targetSeconds = selected ? selected.estimate * 60 : 0;
  const rawPercent = targetSeconds > 0 ? (seconds / targetSeconds) * 100 : 0;
  const barPercent = clamp(rawPercent, 0, 100);
  const isRunning = Boolean(state.activeTimer);

  dom.focusPanel.classList.toggle("is-running", isRunning);
  dom.focusClock.textContent = formatClock(seconds);
  dom.focusProgressText.textContent = selected
    ? `${Math.floor(seconds / 60)} von ${selected.estimate} Min`
    : "0 von 0 Min";
  dom.focusProgressPct.textContent = `${Math.round(rawPercent)} %`;
  dom.focusProgressFill.style.width = `${barPercent}%`;
  dom.focusDayLabel.textContent = selected
    ? `${WEEKDAYS_SHORT[(parseISODate(selected.day).getDay() + 6) % 7]}, ${parseISODate(selected.day).getDate()}. ${MONTHS_SHORT[parseISODate(selected.day).getMonth()]}`
    : (isCurrentWeek() ? "Diese Woche" : "Wochenfokus");

  const toggleIcon = dom.focusToggle.querySelector("use");
  if (toggleIcon) toggleIcon.setAttribute("href", isRunning ? "#i-pause" : "#i-play");

  let toggleLabel = "Fokus starten";
  if (isRunning) toggleLabel = "Stoppen";
  else if (selected && selected.spent > 0) toggleLabel = "Weiter";
  else if (!selected) toggleLabel = "Kein Task";

  dom.focusToggleLabel.textContent = toggleLabel;
  dom.focusToggle.disabled = !selected;
  dom.focusToggle.setAttribute("aria-pressed", String(isRunning));
  dom.focusDoneBtn.disabled = !selected;
  dom.focusDoneBtn.title = selected ? `„${selected.title}“ als erledigt markieren` : "Keine Aufgabe ausgewählt";

  if (isRunning) {
    dom.focusHint.textContent = "Läuft weiter – auch wenn du die Seite neu lädst.";
  } else if (!tasks.length) {
    dom.focusHint.textContent = "Plane zuerst eine Aufgabe für diese Woche.";
  } else if (!openTasks.length) {
    dom.focusHint.textContent = "Alles erledigt. Zeit für eine Pause.";
  } else if (selected && selected.spent > 0) {
    dom.focusHint.textContent = "Deine bisherige Zeit bleibt erhalten.";
  } else {
    dom.focusHint.textContent = "Der Timer läuft auch beim Neuladen weiter.";
  }
}

/* --------------------------------------------------------------------------
   Render: week board
   -------------------------------------------------------------------------- */

function taskCardMarkup(task, index) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const seconds = getTaskSeconds(task);
  const isActive = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const actual = (seconds > 0 || isActive) && !task.done
    ? `<span class="task-actual ${isActive ? "is-live" : ""}" data-task-elapsed="${escapeHtml(task.id)}" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
    : (seconds > 0 && task.done
      ? `<span class="task-actual" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
      : "");

  return `
    <article
      class="task-card ${task.done ? "is-done" : ""}"
      style="--cat:${category.color};--cat-ink:${category.ink};--i:${index}"
      data-task-id="${escapeHtml(task.id)}"
      tabindex="0"
      draggable="true"
      aria-label="${escapeHtml(task.title)} – ${task.done ? "erledigt" : "offen"}, zum Bearbeiten öffnen"
    >
      <div class="task-top">
        <button
          type="button"
          class="task-check ${task.done ? "is-checked" : ""}"
          data-check-id="${escapeHtml(task.id)}"
          aria-label="${task.done ? "Als offen markieren" : "Als erledigt markieren"}"
          aria-pressed="${task.done}"
          title="${task.done ? "Wieder öffnen" : "Erledigt"}"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
        </button>
        <span class="task-cat"><span class="task-cat-dot" aria-hidden="true"></span>${category.label}</span>
        ${task.priority === "high" ? '<span class="task-priority" title="Hohe Priorität" aria-label="Hohe Priorität">!</span>' : ""}
        <button type="button" class="task-clone" data-clone-id="${escapeHtml(task.id)}" aria-label="Aufgabe duplizieren" title="Duplizieren">
          <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
        </button>
      </div>
      <h3 class="task-title">${escapeHtml(task.title)}</h3>
      <div class="task-meta">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>${formatDuration(task.estimate * 60, "short")}</span>
        ${actual}
      </div>
    </article>
  `;
}

function renderBoard() {
  const previousScroll = dom.board.scrollLeft;
  const days = weekDays();
  const today = isoDate(new Date());

  dom.board.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
    const dayTasks = tasksForDay(dayKey);
    const doneCount = dayTasks.filter((task) => task.done).length;
    const estimateSeconds = dayTasks.reduce((total, task) => total + (task.estimate * 60), 0);
    const progress = dayTasks.length ? Math.round((doneCount / dayTasks.length) * 100) : 0;
    const isToday = dayKey === today;
    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
    const dayName = WEEKDAYS_SHORT[(day.getDay() + 6) % 7];
    const summary = dayTasks.length
      ? `${doneCount}/${dayTasks.length} · ${formatDuration(estimateSeconds, "short")}`
      : "frei";

    const cards = dayTasks.map((task, index) => taskCardMarkup(task, index)).join("");
    const empty = !dayTasks.length
      ? `<div class="day-empty"><span>Nichts geplant</span><small>Platz für etwas Neues</small></div>`
      : "";

    return `
      <section class="day-col ${isToday ? "is-today" : ""} ${isWeekend ? "is-weekend" : ""}" data-day="${dayKey}" aria-label="${formatDayLong(day)}">
        <header class="day-head">
          <div class="day-label">
            <span class="day-name">${dayName}</span>
            <span class="day-date">${day.getDate()}</span>
          </div>
          <span class="day-summary" title="${doneCount} von ${dayTasks.length} erledigt">${summary}</span>
          <button type="button" class="day-add" data-add-day="${dayKey}" aria-label="Aufgabe am ${formatDayLong(day)} hinzufügen" title="Aufgabe hinzufügen">
            <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          </button>
        </header>
        <div class="day-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
        <div class="task-list">${cards}${empty}</div>
        <button type="button" class="add-task" data-add-day="${dayKey}">
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          Aufgabe
        </button>
      </section>
    `;
  }).join("");

  dom.board.scrollLeft = previousScroll;
}

/* --------------------------------------------------------------------------
   Render: review
   -------------------------------------------------------------------------- */

function buildReviewSummary(tasks, done, focusSeconds) {
  const relation = weekRelation();
  const total = tasks.length;
  const plannedSeconds = tasks.reduce((sum, task) => sum + (task.estimate * 60), 0);
  const focusText = formatDuration(focusSeconds, "long");

  if (!total) {
    return "Noch ist nichts geplant. Fang mit einer Aufgabe an – auch eine kleine zählt.";
  }

  if (relation === "future") {
    return `Diese Woche liegt noch vor dir: ${total} ${plural(total, "Aufgabe", "Aufgaben")} und ${formatDuration(plannedSeconds, "long")} sind eingeplant.`;
  }

  const open = total - done;
  if (relation === "current") {
    const dayIndex = clamp(daysBetween(new Date(), startOfWeek(new Date())), 0, 6);
    const daysLeft = 6 - dayIndex;
    if (!open) {
      return `Alles erledigt. ${total} ${plural(total, "Aufgabe", "Aufgaben")} und ${focusText} Fokus – deine Woche ist im Kasten.`;
    }
    const focusClause = focusSeconds > 0 ? ` und ${focusText} Fokus gesammelt` : "";
    return `Du hast ${done} von ${total} Aufgaben geschafft${focusClause}. ${daysLeft > 0 ? `Noch ${daysLeft} ${plural(daysLeft, "Tag", "Tage")} bis Sonntag.` : "Die Woche ist fast vorbei."}`;
  }

  if (!open) {
    return `Woche abgeschlossen: ${total} ${plural(total, "Aufgabe", "Aufgaben")} und ${focusText} Fokus.`;
  }
  const focusClause = focusSeconds > 0 ? ` und ${focusText} Fokus gesammelt` : "";
  return `Du hast ${done} von ${total} Aufgaben geschafft${focusClause}. ${open} ${plural(open, "Aufgabe ist", "Aufgaben sind")} offen geblieben.`;
}

function renderReview() {
  const tasks = weekTasks();
  const doneTasks = tasks.filter((task) => task.done);
  const openCount = tasks.length - doneTasks.length;
  const focusSeconds = weekFocusSeconds(tasks);
  const done = doneTasks.length;
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  dom.reviewSummary.textContent = buildReviewSummary(tasks, done, focusSeconds);
  dom.reviewRate.textContent = `${rate} %`;
  dom.scoreRing.style.setProperty("--score", String(rate));
  dom.reviewDone.textContent = String(done);
  dom.reviewDoneSub.textContent = `von ${tasks.length} ${plural(tasks.length, "Aufgabe", "Aufgaben")}`;
  dom.reviewTime.textContent = formatDuration(focusSeconds, "long");

  if (!tasks.length) {
    dom.scoreNote.textContent = "Noch keine Aufgaben geplant.";
  } else if (openCount === 0) {
    dom.scoreNote.textContent = "Alles geschafft. Woche im Kasten.";
  } else if (weekRelation() === "current") {
    dom.scoreNote.textContent = `Noch ${openCount} ${plural(openCount, "Aufgabe", "Aufgaben")} bis Sonntag.`;
  } else if (weekRelation() === "future") {
    dom.scoreNote.textContent = "Die Woche beginnt erst noch.";
  } else {
    dom.scoreNote.textContent = "Woche abgeschlossen.";
  }

  const dayStats = weekDays().map((day) => {
    const dayKey = isoDate(day);
    const items = tasks.filter((task) => task.day === dayKey);
    return {
      day,
      planned: items.reduce((sum, task) => sum + (task.estimate * 60), 0),
      actual: items.reduce((sum, task) => sum + getTaskSeconds(task), 0),
      done: items.filter((task) => task.done).length,
      total: items.length,
    };
  });

  const focusByDay = dayStats.map((item) => item.actual);
  const maxFocus = Math.max(...focusByDay, 0);
  const maxFocusIndex = focusByDay.indexOf(maxFocus);
  const doneByDay = dayStats.map((item) => item.done);
  const maxDone = Math.max(...doneByDay, 0);
  const maxDoneIndex = doneByDay.indexOf(maxDone);

  if (maxFocus > 0) {
    dom.reviewBestDay.textContent = WEEKDAYS_LONG[maxFocusIndex];
    dom.reviewBestDaySub.textContent = `${formatDuration(maxFocus, "long")} Fokus`;
  } else if (maxDone > 0) {
    dom.reviewBestDay.textContent = WEEKDAYS_LONG[maxDoneIndex];
    dom.reviewBestDaySub.textContent = `${maxDone} ${plural(maxDone, "Aufgabe", "Aufgaben")} erledigt`;
  } else {
    dom.reviewBestDay.textContent = "—";
    dom.reviewBestDaySub.textContent = "noch keine Fokuszeit";
  }

  const scale = Math.max(3600, ...dayStats.map((item) => Math.max(item.planned, item.actual)));
  const currentDay = isoDate(new Date());
  dom.dayChart.innerHTML = dayStats.map((item, index) => {
    const dayKey = isoDate(item.day);
    const planHeight = item.planned > 0 ? clamp((item.planned / scale) * 100, 4, 100) : 0;
    const actualHeight = item.actual > 0 ? clamp((item.actual / scale) * 100, 4, 100) : 0;
    const isToday = dayKey === currentDay;
    const label = `${formatDayLong(item.day)}: ${formatDuration(item.planned, "long")} geplant, ${formatDuration(item.actual, "long")} erfasst`;
    return `
      <div class="chart-day ${isToday ? "is-today" : ""}" title="${escapeHtml(label)}">
        <div class="chart-bars">
          <div class="chart-bar is-plan ${item.planned === 0 ? "is-zero" : ""}" style="height:${planHeight}%"></div>
          <div class="chart-bar is-actual ${item.actual === 0 ? "is-zero" : ""}" style="height:${actualHeight}%"></div>
        </div>
        <div class="chart-day-label"><span>${WEEKDAYS_SHORT[index]}</span><strong>${item.day.getDate()}</strong></div>
        <div class="chart-day-value">${item.actual > 0 ? escapeHtml(formatDuration(item.actual, "short")) : "—"}</div>
      </div>
    `;
  }).join("");

  const categoryStats = Object.entries(CATEGORIES).map(([key, category]) => {
    const items = tasks.filter((task) => task.category === key);
    return {
      key,
      category,
      count: items.length,
      done: items.filter((task) => task.done).length,
      focus: items.reduce((sum, task) => sum + getTaskSeconds(task), 0),
    };
  }).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);

  if (categoryStats.length) {
    dom.categoryList.innerHTML = categoryStats.map((item) => {
      const width = tasks.length ? (item.count / tasks.length) * 100 : 0;
      const detail = `${item.count} ${plural(item.count, "Aufgabe", "Aufgaben")}${item.focus > 0 ? ` · ${formatDuration(item.focus, "long")} Fokus` : ""}`;
      return `
        <div class="category-row" style="--cat:${item.category.color}" title="${escapeHtml(detail)}">
          <div class="category-row-head">
            <span class="category-dot" aria-hidden="true"></span>
            <span>${item.category.label}</span>
            <span>${item.count}</span>
          </div>
          <div class="category-track"><span style="width:${width}%"></span></div>
        </div>
      `;
    }).join("");
  } else {
    dom.categoryList.innerHTML = `
      <div class="category-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-target"/></svg>
        <span>Noch nichts verteilt</span>
        <small>Sobald du planst, siehst du hier deine Balance.</small>
      </div>
    `;
  }

  const completed = doneTasks.slice().sort((a, b) => {
    const dayDiff = a.day.localeCompare(b.day);
    if (dayDiff !== 0) return dayDiff;
    return (a.completedAt || 0) - (b.completedAt || 0);
  });

  dom.completedCount.textContent = String(completed.length);
  if (completed.length) {
    dom.completedList.innerHTML = completed.map((task) => {
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const seconds = getTaskSeconds(task);
      return `
        <div class="completed-item">
          <span class="completed-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
          <div class="completed-body">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${category.label} · ${formatDayShort(parseISODate(task.day))}</span>
          </div>
          <span class="completed-time">${formatDuration(seconds || (task.estimate * 60), "short")}</span>
          <button type="button" class="completed-reopen" data-reopen-id="${escapeHtml(task.id)}" title="Wieder auf die Liste setzen">
            <svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg>
            <span>Wieder öffnen</span>
          </button>
        </div>
      `;
    }).join("");
  } else {
    dom.completedList.innerHTML = `
      <div class="list-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
        <span>Noch nichts abgehakt</span>
        <small>Der erste Haken wartet schon.</small>
      </div>
    `;
  }

  const weekTaskIds = new Set(tasks.map((task) => task.id));
  const sessions = state.sessions
    .filter((session) => weekTaskIds.has(session.taskId))
    .slice()
    .sort((a, b) => (Date.parse(b.endedAt) || 0) - (Date.parse(a.endedAt) || 0));

  dom.sessionCount.textContent = String(sessions.length);
  if (sessions.length) {
    dom.sessionList.innerHTML = sessions.map((session) => {
      const task = taskById(session.taskId);
      if (!task) return "";
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      return `
        <div class="session-item">
          <span class="session-icon" aria-hidden="true"><svg class="icon"><use href="#i-play"/></svg></span>
          <div class="session-body">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${category.label} · ${formatDayShort(parseISODate(session.date))}</span>
          </div>
          <span class="session-duration">${formatDuration(session.seconds, "short")}</span>
        </div>
      `;
    }).join("");
  } else {
    dom.sessionList.innerHTML = `
      <div class="list-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>Noch keine Fokussession</span>
        <small>Starte den Timer – deine Zeit landet hier.</small>
      </div>
    `;
  }
}

/* --------------------------------------------------------------------------
   Render helpers
   -------------------------------------------------------------------------- */

function updateDocumentTitle() {
  if (state.activeTimer) {
    const task = taskById(state.activeTimer.taskId);
    if (task) {
      document.title = `${formatClock(getTaskSeconds(task))} · ${task.title} — woche.`;
      return;
    }
  }
  if (ui.view === "review") {
    document.title = `Rückblick · ${dom.weekRange.textContent} — woche.`;
    return;
  }
  if (ui.view === "day") {
    document.title = `${formatDayLong(ui.anchor)} — woche.`;
    return;
  }
  document.title = "woche. — Dein Wochen-Tracker";
}

function updateLiveUI() {
  if (!state.activeTimer) return;
  const task = taskById(state.activeTimer.taskId);
  if (!task) {
    state.activeTimer = null;
    saveState();
    renderAll();
    return;
  }

  const seconds = getTaskSeconds(task);
  const percent = task.estimate > 0 ? (seconds / (task.estimate * 60)) * 100 : 0;
  dom.focusPanel.classList.add("is-running");
  dom.focusClock.textContent = formatClock(seconds);
  dom.focusProgressText.textContent = `${Math.floor(seconds / 60)} von ${task.estimate} Min`;
  dom.focusProgressPct.textContent = `${Math.round(percent)} %`;
  dom.focusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  dom.focusMetric.textContent = formatDuration(weekFocusSeconds(), "short");

  const liveElapsed = dom.board.querySelectorAll("[data-task-elapsed]");
  liveElapsed.forEach((element) => {
    if (element.getAttribute("data-task-elapsed") === task.id) {
      element.textContent = formatTracked(seconds);
      element.classList.add("is-live");
    }
  });

  document.title = `${formatClock(seconds)} · ${task.title} — woche.`;
}

function showToast(message, options = {}) {
  if (!dom.toast) return;
  window.clearTimeout(toastTimer);
  dom.toast.textContent = "";

  const text = document.createElement("span");
  text.textContent = message;
  dom.toast.appendChild(text);

  if (options.action && options.label) {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "toast-action";
    action.textContent = options.label;
    action.addEventListener("click", () => {
      dom.toast.classList.remove("is-visible");
      window.clearTimeout(toastTimer);
      options.action();
    });
    dom.toast.appendChild(action);
  }

  dom.toast.classList.toggle("has-action", Boolean(options.action));
  dom.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove("is-visible");
  }, options.duration || (options.action ? 6000 : 2800));
}

function celebrateAt(event, task) {
  if (reducedMotion.matches) return;

  let x = window.innerWidth / 2;
  let y = 100;

  if (event && typeof event.clientX === "number" && (event.clientX || event.clientY)) {
    x = event.clientX;
    y = event.clientY;
  } else if (event && event.currentTarget && event.currentTarget.getBoundingClientRect) {
    const rect = event.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const palette = [
    (CATEGORIES[task && task.category] || CATEGORIES.sonstiges).color,
    "#1d1c18",
    "#d8f26b",
    "#e86c4b",
  ];

  for (let index = 0; index < 12; index += 1) {
    const piece = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const distance = 24 + Math.random() * 42;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 12;
    const rotation = (Math.random() * 220) - 110;
    piece.style.cssText = `position:fixed;z-index:300;left:${x}px;top:${y}px;width:${3 + Math.random() * 4}px;height:${6 + Math.random() * 7}px;border-radius:2px;pointer-events:none;background:${palette[index % palette.length]};`;
    document.body.appendChild(piece);

    const animation = piece.animate([
      { transform: "translate(-50%, -50%) rotate(0deg) scale(1)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 30}px)) rotate(${rotation}deg) scale(.75)`, opacity: 0 },
    ], {
      duration: 520 + Math.random() * 380,
      easing: "cubic-bezier(.16,.72,.3,1)",
    });

    animation.onfinish = () => piece.remove();
  }
}

/* --------------------------------------------------------------------------
   Views + weeks
   -------------------------------------------------------------------------- */

function syncViewTabs() {
  dom.viewTabs.forEach((tab) => {
    const isActive = tab.dataset.view === ui.view;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-pressed", String(isActive));
  });
}

function switchView(view) {
  if (!["day", "week", "review"].includes(view)) return;
  ui.view = view;
  dom.dayView.hidden = view !== "day";
  dom.weekView.hidden = view !== "week";
  dom.reviewView.hidden = view !== "review";
  syncViewTabs();
  updateDocumentTitle();
  if (view === "day") renderDayView();
  if (view === "review") renderReview();
  if (view !== "review") {
    try { window.localStorage.setItem(VIEW_STORAGE_KEY, view); } catch (error) { /* local storage may be blocked */ }
  }
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
}

function shiftWeek(amount) {
  ui.anchor = addDays(ui.anchor, amount * 7);
  renderAll();
  dom.board.scrollLeft = 0;
}

function shiftDay(amount) {
  ui.anchor = addDays(ui.anchor, amount);
  renderAll();
}

function goToToday() {
  ui.anchor = new Date();
  renderAll();
  dom.board.scrollLeft = 0;
}

/* --------------------------------------------------------------------------
   Board interactions
   -------------------------------------------------------------------------- */

function setTaskDone(task, done, event) {
  if (!task) return;
  const currentTask = taskById(task.id);
  if (!currentTask) return;
  task = currentTask;

  if (done && state.activeTimer && state.activeTimer.taskId === task.id) {
    stopTimer({ silent: true });
  }

  task.done = done;
  task.completedAt = done ? Date.now() : null;

  if (done && state.focusTaskId === task.id) {
    state.focusTaskId = null;
  }

  state.isDemo = false;
  saveState();
  renderAll();

  if (done) {
    celebrateAt(event, task);
    showToast(`„${task.title}“ erledigt.`, {
      label: "Rückgängig",
      duration: 6000,
      action: () => setTaskDone(task, false),
    });
  } else {
    showToast("Aufgabe wieder auf der Liste.");
  }
}

function moveTask(taskId, day) {
  const task = taskById(taskId);
  if (!task || !isISODate(day) || task.day === day) return;
  task.day = day;
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`Nach ${formatDayLong(parseISODate(day))} verschoben.`);
}

/* --------------------------------------------------------------------------
   Focus timer
   -------------------------------------------------------------------------- */

function startTimer() {
  if (state.activeTimer) return;
  const task = getFocusTask();
  if (!task) {
    showToast("Wähle zuerst eine Aufgabe für den Fokus.");
    dom.focusTaskSelect.focus();
    return;
  }
  if (task.done) {
    showToast("Diese Aufgabe ist bereits erledigt.");
    return;
  }

  state.focusTaskId = task.id;
  state.activeTimer = { taskId: task.id, startedAt: Date.now() };
  state.isDemo = false;
  saveState();
  renderAll();
  updateLiveUI();
  showToast(`Fokus gestartet: ${task.title}`);
}

function stopTimer(options = {}) {
  const timer = state.activeTimer;
  if (!timer) return 0;

  const task = taskById(timer.taskId);
  const elapsed = Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000));

  if (task && elapsed > 0) {
    task.spent = (Number(task.spent) || 0) + elapsed;
    state.sessions.push({
      id: uid("session"),
      taskId: task.id,
      date: task.day,
      seconds: elapsed,
      endedAt: new Date().toISOString(),
    });
  }

  state.activeTimer = null;
  saveState();

  if (!options.silent) {
    renderAll();
    updateDocumentTitle();
    showToast(elapsed > 0 ? `${formatTracked(elapsed)} Fokus erfasst.` : "Timer gestoppt.");
  }

  return elapsed;
}

function toggleTimer() {
  if (state.activeTimer) {
    stopTimer();
  } else {
    startTimer();
  }
}

function activateFocusTask(task) {
  if (!task || task.done) return;

  if (state.activeTimer) {
    if (state.activeTimer.taskId === task.id) {
      stopTimer();
      return;
    }
    stopTimer({ silent: true });
  }

  state.focusTaskId = task.id;
  saveState();
  startTimer();
}

/* --------------------------------------------------------------------------
   Task dialog
   -------------------------------------------------------------------------- */

function populateCategorySelect() {
  dom.taskCategory.innerHTML = Object.entries(CATEGORIES)
    .map(([key, category]) => `<option value="${key}">${category.label}</option>`)
    .join("");
}

function setSelectValue(select, value, suffix = "") {
  const stringValue = String(value);
  if (!Array.from(select.options).some((option) => option.value === stringValue)) {
    const option = document.createElement("option");
    option.value = stringValue;
    option.textContent = `${value}${suffix}`;
    select.appendChild(option);
  }
  select.value = stringValue;
}

function defaultDayForNewTask() {
  if (ui.view === "day") return isoDate(ui.anchor);
  const days = weekDays();
  const today = isoDate(new Date());
  return days.some((day) => isoDate(day) === today) ? today : isoDate(days[0]);
}

function renderDayPicker(selectedDay) {
  const today = isoDate(new Date());
  dom.dayPicker.innerHTML = weekDays().map((day) => {
    const dayKey = isoDate(day);
    const isSelected = dayKey === selectedDay;
    return `
      <button
        type="button"
        class="day-choice ${isSelected ? "is-selected" : ""} ${dayKey === today ? "is-today" : ""}"
        data-modal-day="${dayKey}"
        aria-pressed="${isSelected}"
        aria-label="${formatDayLong(day)}"
      >
        <span>${WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}</span>
        <strong>${day.getDate()}</strong>
      </button>
    `;
  }).join("");
}

function openTaskDialog(taskId = null, day = null, options = {}) {
  const task = taskId ? taskById(taskId) : null;
  if (taskId && !task) return;

  const cloning = Boolean(options.clone && task);
  ui.editingId = cloning ? null : (task ? task.id : null);
  ui.cloneMode = cloning;
  ui.modalDay = day || (task ? task.day : defaultDayForNewTask());
  dom.taskForm.reset();
  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");

  dom.taskDialogKicker.textContent = cloning ? "Aufgabe duplizieren" : (task ? "Aufgabe bearbeiten" : "Neue Aufgabe");
  dom.taskDialogHeading.textContent = cloning ? "Kopie anlegen" : (task ? "Aufgabe anpassen" : "Was steht an?");
  dom.saveTaskBtn.textContent = cloning ? "Kopie speichern" : (task ? "Änderungen speichern" : "Aufgabe speichern");
  dom.deleteTaskBtn.hidden = !task || cloning;
  dom.duplicateTaskBtn.hidden = !task || cloning;

  dom.taskTitle.value = task ? task.title : "";
  dom.taskNotes.value = task ? task.notes : "";
  dom.taskCategory.value = task ? task.category : "arbeit";
  dom.taskPriority.value = task ? task.priority : "normal";
  setSelectValue(dom.taskEstimate, task ? task.estimate : 30, " Min");
  renderDayPicker(ui.modalDay);

  if (!dom.taskDialog.open) dom.taskDialog.showModal();
  document.body.classList.add("modal-open");
  window.setTimeout(() => {
    dom.taskTitle.focus();
    if (task) dom.taskTitle.select();
  }, 40);
}

function enterCloneMode() {
  if (!ui.editingId) return;
  ui.editingId = null;
  ui.cloneMode = true;
  dom.taskDialogKicker.textContent = "Aufgabe duplizieren";
  dom.taskDialogHeading.textContent = "Kopie anlegen";
  dom.saveTaskBtn.textContent = "Kopie speichern";
  dom.deleteTaskBtn.hidden = true;
  dom.duplicateTaskBtn.hidden = true;
  dom.taskTitle.focus();
  dom.taskTitle.select();
}

function closeTaskDialog() {
  if (dom.taskDialog.open) dom.taskDialog.close();
  document.body.classList.remove("modal-open");
  ui.editingId = null;
  ui.cloneMode = false;
}

function saveTaskFromForm(event) {
  event.preventDefault();
  const wasClone = ui.cloneMode;
  const title = dom.taskTitle.value.trim();

  if (!title) {
    dom.taskTitle.setCustomValidity("Bitte gib eine Aufgabe ein.");
    dom.taskTitle.classList.add("is-invalid");
    dom.taskTitle.reportValidity();
    dom.taskTitle.focus();
    return;
  }

  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");

  const task = ui.editingId ? taskById(ui.editingId) : null;
  const payload = {
    title,
    notes: dom.taskNotes.value.trim(),
    day: ui.modalDay,
    category: dom.taskCategory.value,
    priority: dom.taskPriority.value,
    estimate: clamp(Number(dom.taskEstimate.value) || 30, 5, 600),
  };

  if (task) {
    Object.assign(task, payload);
  } else {
    const newTask = {
      id: uid("task"),
      ...payload,
      spent: 0,
      done: false,
      completedAt: null,
      createdAt: Date.now(),
    };
    state.tasks.push(newTask);
    if (!state.focusTaskId) state.focusTaskId = newTask.id;
  }

  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(task ? "Aufgabe aktualisiert." : (wasClone ? "Kopie gespeichert." : "Aufgabe geplant."));
}

function deleteEditingTask() {
  const task = ui.editingId ? taskById(ui.editingId) : null;
  if (!task) return;

  const activeNote = state.activeTimer && state.activeTimer.taskId === task.id
    ? " Der laufende Timer wird dabei verworfen."
    : "";
  if (!window.confirm(`„${task.title}“ wirklich löschen?${activeNote}`)) return;

  state.tasks = state.tasks.filter((item) => item.id !== task.id);
  state.sessions = state.sessions.filter((session) => session.taskId !== task.id);

  if (state.activeTimer && state.activeTimer.taskId === task.id) state.activeTimer = null;
  if (state.focusTaskId === task.id) state.focusTaskId = null;

  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast("Aufgabe gelöscht.");
}

/* --------------------------------------------------------------------------
   Data menu + import/export
   -------------------------------------------------------------------------- */

function setMenuOpen(open) {
  dom.dataMenu.hidden = !open;
  dom.menuBtn.setAttribute("aria-expanded", String(open));
}

function exportData() {
  const payload = {
    app: "woche",
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks: state.tasks,
    sessions: state.sessions,
    focusTaskId: state.focusTaskId,
    activeTimer: state.activeTimer,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `woche-${isoDate(startOfWeek(ui.anchor))}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  try {
    window.localStorage.setItem(BACKUP_EXPORTED_AT_KEY, String(Date.now()));
    window.localStorage.removeItem(BACKUP_REMINDER_AT_KEY);
  } catch (error) {
    console.warn("woche: Backup-Zeitpunkt konnte nicht gespeichert werden.", error);
  }
  showToast("Daten als JSON exportiert.");
}

function maybeShowBackupReminder() {
  if (!state.tasks.length || state.isDemo) return;

  const now = Date.now();
  let lastExportedAt;
  let lastReminderAt;
  try {
    lastExportedAt = Number(window.localStorage.getItem(BACKUP_EXPORTED_AT_KEY)) || 0;
    lastReminderAt = Number(window.localStorage.getItem(BACKUP_REMINDER_AT_KEY)) || 0;
  } catch (error) {
    console.warn("woche: Backup-Erinnerung konnte nicht geprüft werden.", error);
    return;
  }

  if (now - Math.max(lastExportedAt, lastReminderAt) < BACKUP_REMINDER_INTERVAL_MS) return;

  try {
    window.localStorage.setItem(BACKUP_REMINDER_AT_KEY, String(now));
  } catch (error) {
    console.warn("woche: Zeitpunkt der Backup-Erinnerung konnte nicht gespeichert werden.", error);
    return;
  }

  showToast("Zeit für dein Wochen-Backup.", {
    label: "Jetzt exportieren",
    duration: 8000,
    action: exportData,
  });
}

function showShutdownScreen() {
  if (document.querySelector(".shutdown-screen")) return;
  document.body.classList.add("is-shut-down");

  const overlay = document.createElement("div");
  overlay.className = "shutdown-screen";
  overlay.innerHTML = `
    <div class="shutdown-card">
      <div class="shutdown-brand">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
        <span>woche<span class="brand-dot">.</span></span>
      </div>
      <p class="section-kicker">Bis bald</p>
      <h2>Woche<br><em>beendet.</em></h2>
      <p>Der lokale Server ist gestoppt. Deine Aufgaben und Zeiten bleiben sicher in diesem Browser gespeichert.</p>
      <button type="button" class="btn btn-primary" id="closeWindowBtn">Fenster schließen</button>
      <p class="shutdown-hint">Falls sich das Fenster nicht schließt, kannst du den Tab manuell zumachen.</p>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeButton = overlay.querySelector("#closeWindowBtn");
  if (closeButton) {
    closeButton.addEventListener("click", () => window.close());
  }

  window.setTimeout(() => {
    try { window.close(); } catch (error) { /* Browsers may block this. */ }
  }, 250);
}

async function quitApp() {
  const confirmed = window.confirm("woche. beenden?\n\nDer lokale Server wird gestoppt. Deine Daten bleiben gespeichert. Zum Öffnen startest du die App später erneut.");
  if (!confirmed) return;

  setMenuOpen(false);
  try {
    await fetch("/__shutdown", {
      method: "POST",
      headers: { "X-Woche-Shutdown": "1" },
      cache: "no-store",
    });
  } catch (error) {
    // The server may close the connection while shutting down.
  }
  showShutdownScreen();
}

function prepareImport(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Die Datei enthält kein woche.-Datenobjekt.");
  }
  if (payload.app !== undefined && payload.app !== "woche") {
    throw new Error("Diese Datei stammt nicht aus woche.");
  }

  const source = payload.state && typeof payload.state === "object" ? payload.state : payload;
  const version = payload.version ?? source.version;
  if (version !== undefined && Number(version) !== 1) {
    throw new Error("Diese Exportversion wird nicht unterstützt.");
  }
  if (!Array.isArray(source.tasks)) {
    throw new Error("Der Export enthält keine gültige Aufgabenliste.");
  }
  if (source.sessions !== undefined && !Array.isArray(source.sessions)) {
    throw new Error("Der Export enthält keine gültige Zeiterfassungsliste.");
  }

  const taskIds = new Set();
  for (const task of source.tasks) {
    if (!task || typeof task.title !== "string" || !task.title.trim() || !isISODate(task.day)) {
      throw new Error("Mindestens eine Aufgabe hat keinen gültigen Titel oder Tag.");
    }
    if (typeof task.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(task.id)) {
      if (taskIds.has(task.id)) throw new Error("Der Export enthält doppelte Aufgaben-IDs.");
      taskIds.add(task.id);
    }
  }

  for (const session of source.sessions || []) {
    if (!session || !taskIds.has(session.taskId) || !Number.isFinite(Number(session.seconds)) || Number(session.seconds) <= 0) {
      throw new Error("Mindestens eine Zeiterfassung ist unvollständig oder gehört zu keiner Aufgabe.");
    }
  }

  if (source.activeTimer) {
    const activeTask = source.tasks.find((task) => task.id === source.activeTimer.taskId);
    const startedAt = Number(source.activeTimer.startedAt);
    const now = Date.now();
    if (!taskIds.has(source.activeTimer.taskId) || !activeTask || activeTask.done || !Number.isFinite(startedAt)
      || startedAt > now + 60000 || startedAt < now - 7 * 86400000) {
      throw new Error("Der Export enthält einen ungültigen oder zu alten laufenden Timer.");
    }
  }

  return normalizeState(payload);
}

function openImportPreview(imported) {
  pendingImport = imported;
  const days = imported.tasks.map((task) => task.day).sort();
  dom.importTaskCount.textContent = String(imported.tasks.length);
  dom.importCompletedCount.textContent = String(imported.tasks.filter((task) => task.done).length);
  dom.importSessionCount.textContent = String(imported.sessions.length);
  dom.importDateRange.textContent = days.length ? `${days[0]} – ${days[days.length - 1]}` : "Keine Aufgaben";
  dom.importPreviewDialog.showModal();
  document.body.classList.add("modal-open");
  dom.importPreviewCancel.focus();
}

function closeImportPreview() {
  if (dom.importPreviewDialog.open) dom.importPreviewDialog.close();
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let payload;
    try {
      payload = JSON.parse(String(reader.result));
    } catch (error) {
      console.warn("woche: Importdatei ist kein gültiges JSON.", error);
      showToast("Die Datei enthält kein gültiges JSON.");
      dom.importInput.value = "";
      return;
    }

    try {
      openImportPreview(prepareImport(payload));
    } catch (error) {
      console.warn("woche: Importdatei ist ungültig.", error);
      showToast(error instanceof Error ? error.message : "Diese Datei konnte nicht gelesen werden.");
      dom.importInput.value = "";
    }
  };
  reader.onerror = () => {
    showToast("Die Datei konnte nicht geladen werden.");
    dom.importInput.value = "";
  };
  reader.readAsText(file);
}

dom.importPreviewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!pendingImport) {
    showToast("Es liegt kein geprüfter Import vor.");
    closeImportPreview();
    return;
  }

  const previousState = state;
  state = pendingImport;
  pendingImport = null;
  state.isDemo = false;
  state.focusTaskId = state.focusTaskId || (state.tasks.find((task) => !task.done) || {}).id || null;
  if (!saveState()) {
    state = previousState;
    renderAll();
    closeImportPreview();
    return;
  }

  closeImportPreview();
  renderAll();
  showToast("Daten erfolgreich importiert.");
});

dom.importPreviewDialog.addEventListener("close", () => {
  pendingImport = null;
  dom.importInput.value = "";
  document.body.classList.remove("modal-open");
});
dom.importPreviewClose.addEventListener("click", closeImportPreview);
dom.importPreviewCancel.addEventListener("click", closeImportPreview);

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */

dom.viewSwitch.addEventListener("click", (event) => {
  const tab = event.target.closest(".view-tab");
  if (tab) switchView(tab.dataset.view);
});

dom.brandLink.addEventListener("click", (event) => {
  event.preventDefault();
  switchView("week");
  goToToday();
});

dom.prevWeek.addEventListener("click", () => shiftWeek(-1));
dom.nextWeek.addEventListener("click", () => shiftWeek(1));
dom.weekLabelBtn.addEventListener("click", goToToday);
dom.todayBtn.addEventListener("click", goToToday);
dom.reviewPrevWeek.addEventListener("click", () => shiftWeek(-1));
dom.reviewNextWeek.addEventListener("click", () => shiftWeek(1));
dom.reviewWeekLabel.addEventListener("click", goToToday);
dom.reviewTodayBtn.addEventListener("click", goToToday);

dom.newTaskBtn.addEventListener("click", () => openTaskDialog());
dom.addTodayBtn.addEventListener("click", () => {
  const day = dom.addTodayBtn.dataset.day || defaultDayForNewTask();
  openTaskDialog(null, day);
});

dom.focusTaskSelect.addEventListener("change", () => {
  if (state.activeTimer) return;
  state.focusTaskId = dom.focusTaskSelect.value || null;
  saveState();
  renderFocus();
});

dom.focusToggle.addEventListener("click", toggleTimer);
dom.focusDoneBtn.addEventListener("click", (event) => {
  const task = getFocusTask();
  if (task) setTaskDone(task, true, event);
});

dom.board.addEventListener("click", (event) => {
  if (ui.suppressClick) {
    event.preventDefault();
    return;
  }

  const addButton = event.target.closest("[data-add-day]");
  if (addButton) {
    openTaskDialog(null, addButton.dataset.addDay);
    return;
  }

  const checkButton = event.target.closest("[data-check-id]");
  if (checkButton) {
    event.stopPropagation();
    const task = taskById(checkButton.dataset.checkId);
    if (task) setTaskDone(task, !task.done, event);
    return;
  }

  const card = event.target.closest("[data-task-id]");
  if (card) openTaskDialog(card.dataset.taskId);
});

dom.board.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  if (event.target.closest("button")) return;
  const card = event.target.closest("[data-task-id]");
  if (!card) return;
  event.preventDefault();
  openTaskDialog(card.dataset.taskId);
});

dom.board.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".task-card");
  if (!card) return;

  ui.draggingId = card.dataset.taskId;
  ui.suppressClick = true;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", card.dataset.taskId);
  }
  window.requestAnimationFrame(() => card.classList.add("is-dragging"));
});

dom.board.addEventListener("dragend", (event) => {
  const card = event.target.closest(".task-card");
  if (card) card.classList.remove("is-dragging");
  clearDropTargets();
  ui.draggingId = null;
  window.setTimeout(() => {
    ui.suppressClick = false;
  }, 60);
});

function clearDropTargets() {
  if (ui.dragOverCol) {
    ui.dragOverCol.classList.remove("is-drop-target");
    ui.dragOverCol = null;
  }
}

dom.board.addEventListener("dragover", (event) => {
  const column = event.target.closest(".day-col");
  if (!column) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  if (ui.dragOverCol !== column) {
    clearDropTargets();
    ui.dragOverCol = column;
    column.classList.add("is-drop-target");
  }
});

dom.board.addEventListener("dragleave", (event) => {
  const column = event.target.closest(".day-col");
  if (!column) return;
  if (!column.contains(event.relatedTarget)) {
    column.classList.remove("is-drop-target");
    if (ui.dragOverCol === column) ui.dragOverCol = null;
  }
});

dom.board.addEventListener("drop", (event) => {
  const column = event.target.closest(".day-col");
  if (!column) return;
  event.preventDefault();
  const taskId = (event.dataTransfer && event.dataTransfer.getData("text/plain")) || ui.draggingId;
  clearDropTargets();
  ui.suppressClick = true;
  if (taskId) moveTask(taskId, column.dataset.day);
  window.setTimeout(() => {
    ui.suppressClick = false;
  }, 80);
});

dom.taskTitle.addEventListener("input", () => {
  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");
});

dom.taskForm.addEventListener("submit", saveTaskFromForm);
dom.closeDialogButtons.forEach((button) => button.addEventListener("click", closeTaskDialog));

dom.dayPicker.addEventListener("click", (event) => {
  const button = event.target.closest("[data-modal-day]");
  if (!button) return;
  ui.modalDay = button.dataset.modalDay;
  dom.dayPicker.querySelectorAll(".day-choice").forEach((choice) => {
    const active = choice === button;
    choice.classList.toggle("is-selected", active);
    choice.setAttribute("aria-pressed", String(active));
  });
});

dom.taskDialog.addEventListener("click", (event) => {
  if (event.target === dom.taskDialog) closeTaskDialog();
});

dom.taskDialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
});

dom.deleteTaskBtn.addEventListener("click", deleteEditingTask);

dom.menuBtn.addEventListener("click", () => {
  setMenuOpen(dom.dataMenu.hidden);
});

dom.dataMenu.addEventListener("click", (event) => {
  const item = event.target.closest("[data-action]");
  if (!item) return;
  const action = item.dataset.action;
  setMenuOpen(false);

  if (action === "export") {
    exportData();
  } else if (action === "import") {
    dom.importInput.click();
  } else if (action === "demo") {
    if (window.confirm("Beispielwoche laden? Deine aktuellen Daten werden ersetzt.")) {
      state = createSeedState();
      saveState();
      ui.anchor = new Date();
      switchView("week");
      renderAll();
      showToast("Beispielwoche geladen.");
    }
  } else if (action === "clear") {
    if (window.confirm("Wirklich alle Aufgaben und Zeiten löschen? Das lässt sich nicht rückgängig machen.")) {
      state = createEmptyState();
      saveState();
      renderAll();
      showToast("Alle Daten gelöscht.");
    }
  } else if (action === "quit") {
    quitApp();
  }
});

dom.importInput.addEventListener("change", () => {
  const file = dom.importInput.files && dom.importInput.files[0];
  if (file) importData(file);
});

document.addEventListener("click", (event) => {
  if (!dom.dataMenu.hidden && !event.target.closest(".menu-wrap")) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!dom.dataMenu.hidden) {
      setMenuOpen(false);
      return;
    }
  }

  const target = event.target;
  const isTyping = target instanceof HTMLElement
    && (target.matches("input, textarea, select") || target.isContentEditable);

  if (dom.taskDialog.open || dom.importPreviewDialog.open || isTyping) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (event.key.toLowerCase() === "n") {
    event.preventDefault();
    openTaskDialog();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    shiftWeek(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    shiftWeek(1);
  } else if (event.key.toLowerCase() === "t") {
    event.preventDefault();
    goToToday();
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  try {
    state = normalizeState(JSON.parse(event.newValue));
    renderAll();
    showToast("Daten aus einem anderen Tab aktualisiert.");
  } catch (error) {
    console.warn("woche: storage sync failed", error);
  }
});

window.addEventListener("focus", () => {
  maybeShowBackupReminder();
  if (state.activeTimer) updateLiveUI();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    maybeShowBackupReminder();
    if (state.activeTimer) updateLiveUI();
  }
});

window.setInterval(() => {
  const today = isoDate(new Date());
  if (today !== lastKnownDay) {
    lastKnownDay = today;
    renderAll();
  }
  if (state.activeTimer) updateLiveUI();
}, 1000);

/* --------------------------------------------------------------------------
   Init
   -------------------------------------------------------------------------- */

populateCategorySelect();
dom.weekView.hidden = ui.view !== "week";
dom.reviewView.hidden = ui.view !== "review";
syncViewTabs();

const isLocalServer = window.location.protocol === "http:"
  && (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost");
if (!isLocalServer && dom.quitAppMenuItem) {
  dom.quitAppMenuItem.hidden = true;
}

renderAll();
if (state.activeTimer) updateLiveUI();
maybeShowBackupReminder();

if (freshlySeeded) {
  window.setTimeout(() => {
    showToast("Beispielwoche geladen. Klicke auf eine Karte, um sie zu bearbeiten.");
  }, 700);
}
