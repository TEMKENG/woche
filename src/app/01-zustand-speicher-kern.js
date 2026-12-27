/* ==========================================================================
   woche. — weekly tracker
   Vanilla JS, no dependencies, all data stays in localStorage.
   ========================================================================== */

const STORAGE_KEY = "woche.tracker.v1";
// Device-local running state (timer, chosen focus). Shared by the tabs of this
// browser, but never part of the shared document, an import merge or the local file.
const DEVICE_STORAGE_KEY = "woche.device.v1";
const VIEW_STORAGE_KEY = "woche.view.v1";
const CALENDAR_MODE_KEY = "woche.calendar.mode.v1";
const DAY_FRAME_KEY = "woche.dayframe.v1";
// Per browser, like the view: whether the Weichenstellung is folded away.
const TRIAGE_COLLAPSED_KEY = "woche.triage.collapsed.v1";
// Per browser, deliberately not synchronised: what the Wiederkehr-Gedächtnis
// should stay quiet about ({ [signature]: { until: ISO day | "never" } }).
const RHYTHM_DISMISS_KEY = "woche.rhythm.v1";
const RHYTHM_SNOOZE_LABEL = "einer Woche";
// Per browser: folded days in the week board (Wochen-Leporello).
const LEPORELLO_STORAGE_KEY = "woche.leporello.v1";
const CALENDAR_MODES = ["day", "week", "month"];
const BACKUP_EXPORTED_AT_KEY = "woche.backup.exportedAt.v1";
const BACKUP_REMINDER_AT_KEY = "woche.backup.reminderAt.v1";
const BACKUP_REMINDER_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

const dom = {
  dayTriageToggle: document.getElementById("dayTriageToggle"),
  dayTriageToggleLabel: document.getElementById("dayTriageToggleLabel"),
  dayTriageBody: document.getElementById("dayTriageBody"),
  dayStripImpact: document.getElementById("dayStripImpact"),
  taskImpactHint: document.getElementById("taskImpactHint"),
  taskImpactText: document.getElementById("taskImpactText"),
  taskImpactAltBtn: document.getElementById("taskImpactAltBtn"),
  moveDialog: document.getElementById("moveDialog"),
  moveDialogKicker: document.getElementById("moveDialogKicker"),
  moveDialogHeading: document.getElementById("moveDialogHeading"),
  moveDialogClose: document.getElementById("moveDialogClose"),
  moveTaskTitle: document.getElementById("moveTaskTitle"),
  moveTaskMeta: document.getElementById("moveTaskMeta"),
  movePrevWeek: document.getElementById("movePrevWeek"),
  moveWeekLabel: document.getElementById("moveWeekLabel"),
  moveNextWeek: document.getElementById("moveNextWeek"),
  moveThisWeekBtn: document.getElementById("moveThisWeekBtn"),
  moveWeekGrid: document.getElementById("moveWeekGrid"),
  moveImpactDetail: document.getElementById("moveImpactDetail"),
  moveImpactText: document.getElementById("moveImpactText"),
  moveBestAltBtn: document.getElementById("moveBestAltBtn"),
  moveCustomDate: document.getElementById("moveCustomDate"),
  moveCustomApply: document.getElementById("moveCustomApply"),
  moveUnscheduleBtn: document.getElementById("moveUnscheduleBtn"),
  moveEditDetailsBtn: document.getElementById("moveEditDetailsBtn"),
  weekPoolBtn: document.getElementById("weekPoolBtn"),
  weekPoolLabel: document.getElementById("weekPoolLabel"),
  weekPlanBtn: document.getElementById("weekPlanBtn"),
  weekPlanDialog: document.getElementById("weekPlanDialog"),
  weekPlanIntro: document.getElementById("weekPlanIntro"),
  weekPlanList: document.getElementById("weekPlanList"),
  weekPlanUnplaced: document.getElementById("weekPlanUnplaced"),
  weekPlanEmpty: document.getElementById("weekPlanEmpty"),
  applyAllWeekPlanBtn: document.getElementById("applyAllWeekPlanBtn"),
  weekFoldBtn: document.getElementById("weekFoldBtn"),
  weekFoldLabel: document.getElementById("weekFoldLabel"),
  poolDialog: document.getElementById("poolDialog"),
  poolDialogClose: document.getElementById("poolDialogClose"),
  poolDialogIntro: document.getElementById("poolDialogIntro"),
  poolList: document.getElementById("poolList"),
  poolEmpty: document.getElementById("poolEmpty"),
  goalsRunwayBanner: document.getElementById("goalsRunwayBanner"),
  goalRunwayHint: document.getElementById("goalRunwayHint"),
  goalRunwayHintText: document.getElementById("goalRunwayHintText"),
  dayFocusTaskSelect: document.getElementById("dayFocusTaskSelect"),
  dayFocusSelectNote: document.getElementById("dayFocusSelectNote"),
  dayFocusResumeNote: document.getElementById("dayFocusResumeNote"),
  dayFocusResumeBar: document.getElementById("dayFocusResumeBar"),
  dayFocusResumeInput: document.getElementById("dayFocusResumeInput"),
  focusResumeNote: document.getElementById("focusResumeNote"),
  focusResumeBar: document.getElementById("focusResumeBar"),
  focusResumeInput: document.getElementById("focusResumeInput"),
  gapDayScript: document.getElementById("gapDayScript"),
  taskNextStep: document.getElementById("taskNextStep"),
  syncStatus: document.getElementById("syncStatus"),
  backupsMenuItem: document.getElementById("backupsMenuItem"),
  backupDialog: document.getElementById("backupDialog"),
  backupList: document.getElementById("backupList"),
  backupFile: document.getElementById("backupFile"),
  backupEmpty: document.getElementById("backupEmpty"),
  backupClose: document.getElementById("backupClose"),
  taskConflict: document.getElementById("taskConflict"),
  taskConflictTitle: document.getElementById("taskConflictTitle"),
  taskConflictText: document.getElementById("taskConflictText"),
  taskConflictFields: document.getElementById("taskConflictFields"),
  taskConflictActions: document.getElementById("taskConflictActions"),
  dayView: document.getElementById("dayView"),
  weekView: document.getElementById("weekView"),
  reviewView: document.getElementById("reviewView"),
  ideasView: document.getElementById("ideasView"),
  ideasTabCount: document.getElementById("ideasTabCount"),
  ideaCaptureForm: document.getElementById("ideaCaptureForm"),
  ideaCaptureInput: document.getElementById("ideaCaptureInput"),
  ideaSearch: document.getElementById("ideaSearch"),
  ideaSearchClear: document.getElementById("ideaSearchClear"),
  ideasCount: document.getElementById("ideasCount"),
  ideasList: document.getElementById("ideasList"),
  ideasEmpty: document.getElementById("ideasEmpty"),
  ideasArchive: document.getElementById("ideasArchive"),
  ideasArchiveCount: document.getElementById("ideasArchiveCount"),
  ideasArchiveList: document.getElementById("ideasArchiveList"),
  ideaDialog: document.getElementById("ideaDialog"),
  ideaForm: document.getElementById("ideaForm"),
  ideaDialogKicker: document.getElementById("ideaDialogKicker"),
  ideaDialogHeading: document.getElementById("ideaDialogHeading"),
  ideaTitle: document.getElementById("ideaTitle"),
  ideaNotes: document.getElementById("ideaNotes"),
  ideaCategory: document.getElementById("ideaCategory"),
  saveIdeaBtn: document.getElementById("saveIdeaBtn"),
  deleteIdeaBtn: document.getElementById("deleteIdeaBtn"),
  convertIdeaBtn: document.getElementById("convertIdeaBtn"),
  convertIdeaToGoalBtn: document.getElementById("convertIdeaToGoalBtn"),
  goalsView: document.getElementById("goalsView"),
  goalsTabCount: document.getElementById("goalsTabCount"),
  newGoalBtn: document.getElementById("newGoalBtn"),
  goalsStatusFilter: document.getElementById("goalsStatusFilter"),
  goalSearch: document.getElementById("goalSearch"),
  goalSearchClear: document.getElementById("goalSearchClear"),
  goalsCount: document.getElementById("goalsCount"),
  goalsList: document.getElementById("goalsList"),
  goalsIndex: document.getElementById("goalsIndex"),
  goalsAtlas: document.getElementById("goalsAtlas"),
  goalsStats: document.getElementById("goalsStats"),
  goalSort: document.getElementById("goalSort"),
  ideasAtlas: document.getElementById("ideasAtlas"),
  ideasStats: document.getElementById("ideasStats"),
  ideaDetail: document.getElementById("ideaDetail"),
  dashboardDialog: document.getElementById("dashboardDialog"),
  dashboardBody: document.getElementById("dashboardBody"),
  goalsEmpty: document.getElementById("goalsEmpty"),
  goalDialog: document.getElementById("goalDialog"),
  goalForm: document.getElementById("goalForm"),
  goalDialogKicker: document.getElementById("goalDialogKicker"),
  goalDialogHeading: document.getElementById("goalDialogHeading"),
  goalTitle: document.getElementById("goalTitle"),
  goalNotes: document.getElementById("goalNotes"),
  goalCategory: document.getElementById("goalCategory"),
  goalStatus: document.getElementById("goalStatus"),
  goalTargetDate: document.getElementById("goalTargetDate"),
  goalParent: document.getElementById("goalParent"),
  saveGoalBtn: document.getElementById("saveGoalBtn"),
  deleteGoalBtn: document.getElementById("deleteGoalBtn"),
  taskGoal: document.getElementById("taskGoal"),
  taskGoalField: document.getElementById("taskGoalField"),
  taskIdea: document.getElementById("taskIdea"),
  taskIdeaField: document.getElementById("taskIdeaField"),
  taskScheduleWrap: document.getElementById("taskScheduleWrap"),
  taskScheduleMode: document.getElementById("taskScheduleMode"),
  taskScheduleHint: document.getElementById("taskScheduleHint"),
  taskDayDetails: document.getElementById("taskDayDetails"),
  taskTimingField: document.getElementById("taskTimingField"),
  taskRepeatField: document.getElementById("taskRepeatField"),
  importIdeaCount: document.getElementById("importIdeaCount"),
  deadlineField: document.getElementById("deadlineField"),
  taskDeadline: document.getElementById("taskDeadline"),
  taskDeadlineClear: document.getElementById("taskDeadlineClear"),
  taskDeadlineHint: document.getElementById("taskDeadlineHint"),
  dayDeadlines: document.getElementById("dayDeadlines"),
  dayDeadlinesCount: document.getElementById("dayDeadlinesCount"),
  dayDeadlinesIntro: document.getElementById("dayDeadlinesIntro"),
  dayDeadlinesList: document.getElementById("dayDeadlinesList"),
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
  dayOpenCount: document.getElementById("dayOpenCount"),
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
  forecastPanel: document.getElementById("forecastPanel"),
  forecastGlyphUse: document.getElementById("forecastGlyphUse"),
  forecastTitle: document.getElementById("forecastTitle"),
  forecastText: document.getElementById("forecastText"),
  forecastDays: document.getElementById("forecastDays"),
  forecastFactors: document.getElementById("forecastFactors"),
  forecastLeftover: document.getElementById("forecastLeftover"),
  forecastLeftoverText: document.getElementById("forecastLeftoverText"),
  forecastCarryBtn: document.getElementById("forecastCarryBtn"),
  bowWaveNotice: document.getElementById("bowWaveNotice"),
  bowWaveSummary: document.getElementById("bowWaveSummary"),
  bowWaveActions: document.getElementById("bowWaveActions"),
  rhythmPanel: document.getElementById("rhythmPanel"),
  rhythmLead: document.getElementById("rhythmLead"),
  rhythmList: document.getElementById("rhythmList"),
  dayRhythmHint: document.getElementById("dayRhythmHint"),
  dayRhythmHintText: document.getElementById("dayRhythmHintText"),
  dayTriage: document.getElementById("dayTriage"),
  dayTriageList: document.getElementById("dayTriageList"),
  gapPilot: document.getElementById("gapPilot"),
  gapPilotTitle: document.getElementById("gapPilotTitle"),
  gapPilotLead: document.getElementById("gapPilotLead"),
  gapPilotSuggestions: document.getElementById("gapPilotSuggestions"),
  gapPilotGaps: document.getElementById("gapPilotGaps"),
  gapPilotBalance: document.getElementById("gapPilotBalance"),
  gapPilotFrame: document.getElementById("gapPilotFrame"),
  gapPilotFrameLabel: document.getElementById("gapPilotFrameLabel"),
  dayFrameStart: document.getElementById("dayFrameStart"),
  dayFrameEnd: document.getElementById("dayFrameEnd"),
  dayTriageIntro: document.getElementById("dayTriageIntro"),
  dayTriageCount: document.getElementById("dayTriageCount"),
  dayTriageAllBtn: document.getElementById("dayTriageAllBtn"),
  dayOpenTitle: document.getElementById("dayOpenTitle"),
  estimateHint: document.getElementById("estimateHint"),
  quickEntryStatus: document.getElementById("quickEntryStatus"),
  timeLog: document.getElementById("timeLog"),
  timeLogTotal: document.getElementById("timeLogTotal"),
  timeLogList: document.getElementById("timeLogList"),
  timeEntryDuration: document.getElementById("timeEntryDuration"),
  timeEntryDate: document.getElementById("timeEntryDate"),
  timeEntryNote: document.getElementById("timeEntryNote"),
  timeEntryEstimate: document.getElementById("timeEntryEstimate"),
  timeEntrySave: document.getElementById("timeEntrySave"),
  timeEntrySaveLabel: document.getElementById("timeEntrySaveLabel"),
  timeEntryCancel: document.getElementById("timeEntryCancel"),
  timeEntryHint: document.getElementById("timeEntryHint"),
  keyboardHints: document.getElementById("keyboardHints"),
  weekEdition: document.getElementById("weekEdition"),
  themeChoices: Array.from(document.querySelectorAll("[data-theme-choice]")),
  themeColorMeta: document.querySelector('meta[name="theme-color"]'),
  focusPanel: document.getElementById("focusPanel"),
  focusDayLabel: document.getElementById("focusDayLabel"),
  focusClock: document.getElementById("focusClock"),
  focusProgressText: document.getElementById("focusProgressText"),
  focusProgressPct: document.getElementById("focusProgressPct"),
  focusProgressFill: document.getElementById("focusProgressFill"),
  focusTaskSelect: document.getElementById("focusTaskSelect"),
  focusSearch: document.getElementById("focusSearch"),
  focusSearchClear: document.getElementById("focusSearchClear"),
  focusResults: document.getElementById("focusResults"),
  focusResultsStatus: document.getElementById("focusResultsStatus"),
  dayFocusSearch: document.getElementById("dayFocusSearch"),
  dayFocusSearchClear: document.getElementById("dayFocusSearchClear"),
  dayFocusResults: document.getElementById("dayFocusResults"),
  dayFocusResultsStatus: document.getElementById("dayFocusResultsStatus"),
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
  taskEstimateCustom: document.getElementById("taskEstimateCustom"),
  taskPriority: document.getElementById("taskPriority"),
  taskNotes: document.getElementById("taskNotes"),
  taskTiming: document.getElementById("taskTiming"),
  taskTime: document.getElementById("taskTime"),
  timingTimeWrap: document.getElementById("timingTimeWrap"),
  timingHint: document.getElementById("timingHint"),
  calendarView: document.getElementById("calendarView"),
  calendarBody: document.getElementById("calendarBody"),
  calendarLabel: document.getElementById("calendarLabel"),
  calendarKw: document.getElementById("calendarKw"),
  calendarSummary: document.getElementById("calendarSummary"),
  calendarTodayBtn: document.getElementById("calendarTodayBtn"),
  calendarModes: document.getElementById("calendarModes"),
  taskRepeat: document.getElementById("taskRepeat"),
  repeatRule: document.getElementById("repeatRule"),
  repeatCustom: document.getElementById("repeatCustom"),
  repeatInterval: document.getElementById("repeatInterval"),
  repeatUnit: document.getElementById("repeatUnit"),
  repeatWeekdays: document.getElementById("repeatWeekdays"),
  repeatUntil: document.getElementById("repeatUntil"),
  repeatDetails: document.getElementById("repeatDetails"),
  occurrenceScope: document.getElementById("occurrenceScope"),
  occurrenceActions: document.getElementById("occurrenceActions"),
  skipOccurrenceBtn: document.getElementById("skipOccurrenceBtn"),
  endSeriesBtn: document.getElementById("endSeriesBtn"),
  repeatWindow: document.getElementById("repeatWindow"),
  repeatWindowStart: document.getElementById("repeatWindowStart"),
  repeatWindowEnd: document.getElementById("repeatWindowEnd"),
  repeatNote: document.getElementById("repeatNote"),
  dayPicker: document.getElementById("dayPicker"),
  taskDayInput: document.getElementById("taskDayInput"),
  taskDayOrigin: document.getElementById("taskDayOrigin"),
  deleteTaskBtn: document.getElementById("deleteTaskBtn"),
  deleteTaskLabel: document.getElementById("deleteTaskLabel"),
  duplicateTaskBtn: document.getElementById("duplicateTaskBtn"),
  completeTaskBtn: document.getElementById("completeTaskBtn"),
  completeTaskDialog: document.getElementById("completeTaskDialog"),
  completeTaskForm: document.getElementById("completeTaskForm"),
  completeTaskClose: document.getElementById("completeTaskClose"),
  completeTaskTitle: document.getElementById("completeTaskTitle"),
  completeExistingInfo: document.getElementById("completeExistingInfo"),
  completeDurationLabel: document.getElementById("completeDurationLabel"),
  completeDurationInput: document.getElementById("completeDurationInput"),
  completeQuickDurations: document.getElementById("completeQuickDurations"),
  completeEstimateBtn: document.getElementById("completeEstimateBtn"),
  completeDurationHint: document.getElementById("completeDurationHint"),
  completeDateInput: document.getElementById("completeDateInput"),
  completeNoteInput: document.getElementById("completeNoteInput"),
  completeTimeError: document.getElementById("completeTimeError"),
  completeCancelBtn: document.getElementById("completeCancelBtn"),
  completeConfirmBtn: document.getElementById("completeConfirmBtn"),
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
  view: ["week", "calendar", "ideas", "goals"].includes(rememberedView) ? rememberedView : "day",
  foldedDays: (() => {
    try {
      const raw = window.localStorage.getItem(LEPORELLO_STORAGE_KEY);
      return raw ? normalizeFoldedDays(JSON.parse(raw)) : [];
    } catch (error) {
      return [];
    }
  })(),
  // Render generations: see renderAll() and applyView().
  renderGeneration: 0,
  drawnGeneration: {},
  anchor: new Date(),
  editingId: null,
  resumePromptTaskId: null,
  // One query for the focus search of the day and the week panel.
  focusQuery: "",
  // Ideen-Inbox & Ziele: dialog state, search and filters.
  editingIdeaId: null,
  fromIdeaId: null,
  fromIdeaTaskId: null,
  ideaQuery: "",
  editingGoalId: null,
  goalFilter: "all",
  goalQuery: "",
  goalSort: "status",
  // Zielatlas/Ideenatlas: selected record, narrow-screen detail mode, task filter.
  selectedGoalId: null,
  selectedIdeaId: null,
  collapsedGoals: new Set(),
  atlasDetail: { goals: false, ideas: false },
  parentTaskFilter: null,
  // Kipppunkte and shared planning context, computed once per renderAll.
  deadlines: new Map(),
  planContext: null,
  inRenderPass: false,
  movingTaskId: null,
  moveWeekAnchor: null,
  movePreviewDay: null,
  dragImpactMap: null,
  dayStripDraggingId: null,
  // "occurrence" or "series" while a single occurrence of a series is open.
  editScope: null,
  calendarMode: (() => {
    try {
      const stored = window.localStorage.getItem(CALENDAR_MODE_KEY);
      return CALENDAR_MODES.includes(stored) ? stored : "week";
    } catch (error) {
      return "week";
    }
  })(),
  modalDay: null,
  cloneMode: false,
  draggingId: null,
  dragOverCol: null,
  suppressClick: false,
  storageWarned: false,
  justDoneId: null,
  justMovedId: null,
  overtimeNotifiedFor: null,
  editingEntryId: null,
  lastDeletedEntry: null,
  completingTaskId: null,
  completingEvent: null,
  completingBusy: false,
};

const THEME_STORAGE_KEY = "woche.theme.v1";
const THEME_COLORS = { light: "#f3efe6", dark: "#16150f" };
const darkScheme = window.matchMedia("(prefers-color-scheme: dark)");

function storedTheme() {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return ["light", "dark"].includes(value) ? value : "system";
  } catch (error) {
    return "system";
  }
}

function applyTheme(choice) {
  const root = document.documentElement;
  if (choice === "light" || choice === "dark") root.dataset.theme = choice;
  else delete root.dataset.theme;
  const effective = choice === "system" ? (darkScheme.matches ? "dark" : "light") : choice;
  if (dom.themeColorMeta) dom.themeColorMeta.setAttribute("content", THEME_COLORS[effective]);
  dom.themeChoices.forEach((button) => {
    button.setAttribute("aria-checked", String(button.dataset.themeChoice === choice));
  });
}

applyTheme(storedTheme());

const initialParams = new URLSearchParams(window.location.search);
const requestedView = initialParams.get("view");
if (["day", "week", "calendar", "review", "ideas", "goals"].includes(requestedView)) ui.view = requestedView;
if (CALENDAR_MODES.includes(initialParams.get("cal"))) ui.calendarMode = initialParams.get("cal");
if (initialParams.get("week") && isISODate(initialParams.get("week"))) {
  ui.anchor = parseISODate(initialParams.get("week"));
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let toastTimer = null;
let freshlySeeded = false;
let pendingImport = null;
// Sync bookkeeping: the raw text last read or written, and the state it held.
// The baseline is the common ancestor for stamping changes and spotting conflicts.
let persistedRaw = null;
let persistedDeviceRaw = null;
let state = loadState();
let baseline = clone(state);

// Shared local file (Stufe 2). Declared up here: saveState may run during start-up.
const SHARED_POLL_MS = 4000;
const sharedSync = {
  store: createSharedStore(),
  // pending | connected | local (no API) | offline (no answer) | error
  status: "pending",
  // The shared document as last seen on the server: the common ancestor for the merge.
  base: null,
  // Plain JSON text of `base` (or of an equal state), for the cheap unchanged check.
  baseRaw: null,
  pushTimer: null,
  pushing: null,
  again: false,
  pollTimer: null,
};
let tasksByDate = new Map();
let categoryIndex = new Map();
let quickCategoryIndex = null;
let tasksByWeek = [];

const TASK_PRIORITY_RANK = { high: 0, normal: 1, low: 2 };

function weekDays(anchor = ui.anchor) {
  return getWeekDays(anchor);
}

function isCurrentWeek(anchor = ui.anchor) {
  return isCurrentWeekDate(anchor);
}

function weekRelation(anchor = ui.anchor) {
  return getWeekRelation(anchor);
}

function readDeviceState() {
  try {
    const raw = window.localStorage.getItem(DEVICE_STORAGE_KEY);
    persistedDeviceRaw = raw;
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (error) {
    return null;
  }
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
    const parsed = JSON.parse(raw);
    const device = readDeviceState();
    // This version never writes timer and focus into the shared document. If
    // they are there, an older version wrote it last: then they win and move
    // to the device key on the next save.
    const legacy = parsed && typeof parsed === "object"
      && (Object.prototype.hasOwnProperty.call(parsed, "activeTimer") || Object.prototype.hasOwnProperty.call(parsed, "focusTaskId"));
    if (device && !legacy && parsed && typeof parsed === "object") {
      parsed.activeTimer = device.activeTimer || null;
      parsed.focusTaskId = device.focusTaskId || null;
    }
    const loaded = normalizeState(parsed);
    persistedRaw = raw;
    return loaded;
  } catch (error) {
    console.warn("woche: gespeicherte Daten konnten nicht gelesen werden.", error);
    freshlySeeded = true;
    return createSeedState();
  }
}

/** Timer and focus may point at a task another tab deleted; then they are dropped. */
function settleDeviceFields() {
  if (state.activeTimer && !taskById(state.activeTimer.taskId)) state.activeTimer = null;
  if (state.focusTaskId && !taskById(state.focusTaskId)) state.focusTaskId = null;
}

/**
 * Merges a stored shared document (another tab's write) into the live state.
 * Keeps object identities, reports what the user has to know and returns the
 * normalized remote state.
 */
function mergeStoredState(raw) {
  const remote = normalizeState(JSON.parse(raw));
  const { state: merged, conflicts } = mergeStates(state, remote, baseline);
  applyInPlace(state, merged);
  settleDeviceFields();
  reportMergeConflicts(conflicts);
  return remote;
}

function writeDeviceState() {
  const raw = JSON.stringify({ activeTimer: state.activeTimer || null, focusTaskId: state.focusTaskId || null });
  if (raw === persistedDeviceRaw) return;
  window.localStorage.setItem(DEVICE_STORAGE_KEY, raw);
  persistedDeviceRaw = raw;
}

/**
 * Persists the state: stamp what changed since the last sync point, merge in
 * whatever another tab wrote meanwhile (re-read before write), then write the
 * shared document and the device-local part separately.
 */
function saveState(options = {}) {
  try {
    const now = Date.now();
    stampChanges(state, baseline, now);
    reportMergeConflicts(settleTombstones(state));
    pruneTombstones(state, now);
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && stored !== persistedRaw) {
      try {
        mergeStoredState(stored);
      } catch (error) {
        console.warn("woche: gespeicherter Stand konnte nicht zusammengeführt werden.", error);
      }
    }
    const raw = JSON.stringify(sharedDocument(state));
    window.localStorage.setItem(STORAGE_KEY, raw);
    persistedRaw = raw;
    // The baseline only needs the shared collections; parsing the text just
    // written spares a second serialisation of the whole state.
    baseline = JSON.parse(raw);
    writeDeviceState();
    if (options.push !== false) scheduleSharedPush();
    return true;
  } catch (error) {
    if (!ui.storageWarned) {
      ui.storageWarned = true;
      showToast("Der Browser blockiert lokales Speichern. Deine Änderungen bleiben nur in dieser Sitzung.");
    }
    return false;
  }
}

