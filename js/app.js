// GENERIERT aus src/app/*.js – nicht hier bearbeiten. Teil ändern, dann `npm run build`.
import { importSource, taskSchema, ideaSchema, sessionSchema, ID_PATTERN } from "./validation.js";
import { mountTiptapEditor, renderRichMarkdown } from "./rich-editor.js";
import { ICONS, renderIcon } from "./icons.js";
import { findNewerRelease } from "./release-check.js";
import {
  MONTHS,
  MONTHS_SHORT,
  WEEKDAYS_LONG,
  WEEKDAYS_SHORT,
  addDays,
  atNoon,
  daysBetween,
  formatClock,
  formatDayLong,
  formatDayShort,
  formatDuration,
  formatTracked,
  formatWeekRange,
  getISOWeek,
  getWeekDays,
  isCurrentWeek as isCurrentWeekDate,
  isISODate,
  isoDate,
  parseISODate,
  plural,
  startOfWeek,
  weekRelation as getWeekRelation,
} from "./date-utils.js";
import {
  IDEA_FIELD_REGISTRY,
  SESSION_FIELD_REGISTRY,
  TASK_FIELD_REGISTRY,
  preserveUnknownFields,
  registryConflictLabels,
  registryDialogFields,
  registryFieldNames,
} from "./schema-registry.js";
import {
  CATEGORIES,
  categoryIcon,
  configureCategories,
  PRIORITY_LABELS,
  createEmptyState,
  createSeedState,
  normalizeState,
  NEXT_STEP_MAX,
  isCancelled, isSettled, isOpen,
} from "./state-model.js";
import { clamp, escapeHtml, uid } from "./utils.js";
import { buildCategoryIndex, fold, parseQuickEntry } from "./quick-entry.js";
import {
  createManualEntry,
  createTimerEntries,
  entriesForTask,
  parseDuration,
  secondsByDate,
  sumSeconds,
  syncTrackedTime,
  validateManualEntry,
} from "./time-entries.js";
import {
  buildCalibration,
  completedEntries,
  dailyCapacity,
  factorFor,
  forecastWeek,
} from "./insights.js";
import { createDayWatcher, followAnchor, msUntilNextLocalDay } from "./day-clock.js";
import {
  blockOf,
  compareByTime,
  hourRange,
  isFixed,
  layoutBlocks,
  minutesToTime,
  monthGrid,
  snapMinutes,
  timeRangeLabel,
  timeToMinutes,
} from "./calendar.js";
import {
  computeDayScript,
  computeGaps,
  dayBalance,
  DEFAULT_FRAME,
  neededMinutes,
  normalizeFrame,
  suggestForGap,
} from "./free-time.js";
import {
  AVAILABILITY_STORAGE_KEY,
  DEFAULT_AVAILABILITY_PROFILE,
  loadAvailabilityProfile,
  normalizeAvailabilityProfile,
  resolveDayAvailability,
  saveAvailabilityProfile,
} from "./availability.js";
import { buildDayBand } from "./day-band.js";
import {
  ICS_STORAGE_KEY,
  clearIcsEvents,
  icsBlocksForDay,
  loadIcsEvents,
  parseIcs,
  saveIcsEvents,
} from "./ics-bridge.js";
import {
  MIN_RESONANCE_SAMPLES,
  RESONANCE_WINDOWS,
  computeFocusResonance,
  resonanceForGap,
} from "./focus-resonance.js";
import { buildWeekPlan } from "./week-plan.js";
import {
  describeRule,
  describeRuleShort,
  expandSeries,
  isClockTime,
  isEmptyOccurrence,
  isoWeekday,
  nextOccurrenceKey,
  nextOpenOccurrence,
  normalizeRule,
  OVERRIDE_FIELDS,
  ruleKeys,
} from "./recurrence.js";
import {
  applyDeferral,
  candidateDays,
  collectLeftovers,
  isWanderer,
  planLeftovers,
  suggestDay,
  triageHorizon,
  wanderAgeDays,
} from "./leftover-triage.js";
import { focusBlockReason, focusCandidates, isFocusable, resolveFocus } from "./focus-policy.js";
import {
  DEADLINE_STATUS,
  compareUrgency,
  deadlineDays,
  hasDeadline,
  needsAttention,
  planDeadlines,
  usableMinutes,
} from "./deadline.js";
import { createIdea, filterIdeas, ideaTasks, markConverted, parseIdeaText, partitionIdeas, taskDraftFromIdea } from "./ideas.js";
import {
  canNestGoal,
  computeGoalProgress,
  convertIdeaToGoal,
  createGoal,
  filterGoals,
  GOAL_STATUSES,
  goalAncestors,
  goalChildren,
  goalDepth,
  goalDescendants,
  goalsFromIdeas,
  goalTasks,
  goalTreeOrder,
  isGoal,
  isPlainIdea,
  sortGoals,
  taskDraftFromGoal,
  wouldCreateGoalCycle,
} from "./goals.js";
import {
  collectUnscheduledPool,
  evaluateAllGoalsRunway,
  evaluateGoalRunway,
  RUNWAY_STATUS,
} from "./goal-runway.js";
import {
  applyInPlace,
  clone,
  markRestored,
  mergeStates,
  pruneTombstones,
  repeatRule,
  restampRecord,
  settleTombstones,
  sharedDocument,
  sharedFingerprint,
  stableStringify,
  stampChanges,
} from "./sync-merge.js";
import { createSharedStore } from "./shared-store.js";
import {
  buildDashboardModel,
  DEPENDENCY_LIMIT,
  dependencyChain,
  normalizeDependsOn,
  wouldCreateCycle,
} from "./goal-dashboard.js";
import { dashboardMarkup, HISTORY_TYPES } from "./goal-dashboard-view.js";
import {
  explainRhythm,
  normalizeDismissals,
  RHYTHM_TEXT,
  rhythmSuggestions,
  snoozeUntil,
  titleTokens,
} from "./rhythm-memory.js";
import { categoryFilter, matchCategories, passesCategoryFilter, splitCategoryQuery } from "./category-search.js";
import {
  buildPlanningContext,
  dayLoadSummary,
  evaluateTaskPlacement,
  evaluateWeekTargets,
  findTimeConflicts,
  IMPACT_SEVERITY,
  suggestBestAlternative,
} from "./plan-impact.js";
import { findWaveBreakers, simulateBowWave } from "./bow-wave.js";
import {
  boardGridTemplate,
  clampEstimateStep,
  normalizeFoldedDays,
  pastDaysInWeek,
  toggleFoldDay,
  toggleFoldPast,
  unfoldWeek,
  visibleFoldedDays,
} from "./leporello.js";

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
  dayBand: document.getElementById("dayBand"),
  absenceStart: document.getElementById("absenceStart"),
  absenceEnd: document.getElementById("absenceEnd"),
  absenceLabel: document.getElementById("absenceLabel"),
  addAbsenceBtn: document.getElementById("addAbsenceBtn"),
  absenceList: document.getElementById("absenceList"),
  icsImportInput: document.getElementById("icsImportInput"),
  icsCountBadge: document.getElementById("icsCountBadge"),
  icsClearBtn: document.getElementById("icsClearBtn"),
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

/* --------------------------------------------------------------------------
   Shared local file (Stufe 2 of docs/synchronization-analysis.md)

   serve.ps1 keeps one JSON file for all browsers on this computer
   (%LOCALAPPDATA%\woche\state.json). Every tab pulls it on start, every few
   seconds while visible and on focus, merges it with sync-merge.js and pushes
   its own changes with If-Match. A 412 means someone else wrote first: pull
   that version, merge, try again. localStorage stays the offline cache, so
   the app works unchanged when the file cannot be reached.
   -------------------------------------------------------------------------- */

function sharedSyncPossible() {
  // Tauri serves the app as tauri://localhost on macOS and Linux and talks to
  // its Rust store over IPC, not HTTP; without this check those builds would
  // never use the shared file or its backups.
  if (typeof window.__TAURI__?.core?.invoke === "function") return true;
  return /^https?:$/.test(window.location.protocol);
}

const SYNC_STATUS_TEXT = {
  pending: "Gemeinsamer Speicher wird geprüft …",
  connected: "Gemeinsamer Speicher aktiv: Alle Browser auf diesem Computer sehen dieselben Daten.",
  local: "Nur dieser Browser: Der Server bietet keinen gemeinsamen Speicher an.",
  offline: "Gemeinsamer Speicher gerade nicht erreichbar. Änderungen bleiben in diesem Browser und werden nachgereicht.",
  error: "Gemeinsamer Speicher meldet einen Fehler. Deine Daten bleiben in diesem Browser.",
};

function setSyncStatus(status, detail = "") {
  sharedSync.status = status;
  if (dom.syncStatus) {
    dom.syncStatus.textContent = detail && status === "error" ? `${SYNC_STATUS_TEXT.error} (${detail})` : SYNC_STATUS_TEXT[status];
    dom.syncStatus.dataset.status = status;
  }
  if (dom.backupsMenuItem) dom.backupsMenuItem.hidden = status !== "connected";
}

/** An untouched example week in a browser that never saved anything. */
function isUntouchedDemo() {
  return persistedRaw === null && state.isDemo;
}

/** Merges a document from the shared file into this tab and keeps the result locally. */
function adoptSharedDoc(doc) {
  const remote = normalizeState(doc);
  if (isUntouchedDemo()) {
    // A new browser: the shared data simply take over, the example week is not merged in.
    applyInPlace(state, { ...remote, activeTimer: null, focusTaskId: null });
  } else {
    stampChanges(state, baseline, Date.now());
    const { state: merged, conflicts } = mergeStates(state, remote, sharedSync.base);
    applyInPlace(state, merged);
    reportMergeConflicts(conflicts);
  }
  settleDeviceFields();
  sharedSync.base = clone(sharedDocument(remote));
  sharedSync.baseRaw = null;
  const holdsMore = sharedFingerprint(state) !== sharedFingerprint(remote);
  saveState({ push: false });
  renderAll();
  refreshOpenTaskDialog();
  return holdsMore;
}

async function pullShared() {
  if (!sharedSyncPossible() || sharedSync.status === "local") return;
  const result = await sharedSync.store.pull();
  if (result.status === "unavailable") {
    setSyncStatus(sharedSync.status === "pending" ? "local" : "offline");
    return;
  }
  if (result.status === "offline") {
    setSyncStatus("offline");
    return;
  }
  if (result.status === "error") {
    setSyncStatus("error", result.message);
    return;
  }
  const wasOffline = sharedSync.status === "offline";
  setSyncStatus("connected");
  if (result.status === "corrupt") {
    sharedSync.base = null;
    sharedSync.baseRaw = null;
    showToast("Die gemeinsame Datei war beschädigt. Der Server hat sie gesichert; sie wird durch die Daten dieses Browsers ersetzt.");
    scheduleSharedPush(0);
  } else if (result.status === "empty") {
    sharedSync.base = null;
    // The first browser fills the file, unless it only shows the untouched example week.
    if (!isUntouchedDemo()) scheduleSharedPush(0);
  } else if (result.status === "changed") {
    if (adoptSharedDoc(result.doc)) scheduleSharedPush(0);
  } else if (wasOffline || holdsUnsentChanges()) {
    // Unchanged on the server, but this tab holds something it never sent (offline, closed early).
    scheduleSharedPush(0);
  }
}

/**
 * Whether this tab holds data the shared file lacks. The canonical comparison
 * (sorted keys) costs two serialisations of the whole state, so the plain
 * text of the last synchronised document is compared first: equal text proves
 * equal data. Only when the text differs (a change, or merely another key
 * order) is the canonical check run, and its verdict "equal" is remembered.
 */
function holdsUnsentChanges() {
  if (!sharedSync.base) return true;
  const raw = JSON.stringify(sharedDocument(state));
  if (raw === sharedSync.baseRaw) return false;
  const differs = sharedFingerprint(state) !== sharedFingerprint(sharedSync.base);
  if (!differs) sharedSync.baseRaw = raw;
  return differs;
}

function scheduleSharedPush(delay = 400) {
  if (sharedSync.status !== "connected" && sharedSync.status !== "offline") return;
  if (isUntouchedDemo()) return;
  window.clearTimeout(sharedSync.pushTimer);
  sharedSync.pushTimer = window.setTimeout(() => {
    sharedSync.pushTimer = null;
    pushShared();
  }, delay);
}

async function pushShared() {
  if (sharedSync.pushing) {
    sharedSync.again = true;
    return sharedSync.pushing;
  }
  sharedSync.pushing = (async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const doc = sharedDocument(state);
      const raw = JSON.stringify(doc);
      const result = await sharedSync.store.push(raw);
      if (result.status === "ok") {
        sharedSync.base = JSON.parse(raw);
        sharedSync.baseRaw = raw;
        setSyncStatus("connected");
        return;
      }
      if (result.status === "conflict") {
        // Someone else wrote first: take their version in, then write the merge.
        if (result.doc) adoptSharedDoc(result.doc);
        continue;
      }
      if (result.status === "offline") {
        setSyncStatus("offline");
        return;
      }
      setSyncStatus(result.status === "unavailable" ? "local" : "error", result.message);
      if (result.status === "error") showToast(`Gemeinsamer Speicher: ${result.message}`);
      return;
    }
  })();
  try {
    await sharedSync.pushing;
  } finally {
    sharedSync.pushing = null;
    if (sharedSync.again) {
      sharedSync.again = false;
      scheduleSharedPush(0);
    }
  }
  return undefined;
}

/** Pull, then push whatever is pending: used on focus and by the tests. */
async function syncSharedNow() {
  if (sharedSync.pushTimer) {
    window.clearTimeout(sharedSync.pushTimer);
    sharedSync.pushTimer = null;
    await pushShared();
  }
  await pullShared();
  if (sharedSync.pushTimer) {
    window.clearTimeout(sharedSync.pushTimer);
    sharedSync.pushTimer = null;
    await pushShared();
  }
  if (sharedSync.pushing) await sharedSync.pushing;
}

function startSharedSync() {
  if (!sharedSyncPossible()) {
    setSyncStatus("local");
    return;
  }
  setSyncStatus("pending");
  pullShared().then(() => {
    if (sharedSync.status === "local") return;
    sharedSync.pollTimer = window.setInterval(() => {
      if (!document.hidden && !sharedSync.pushing) pullShared();
    }, SHARED_POLL_MS);
    const pullWhenVisible = () => {
      if (!document.hidden && sharedSync.status !== "local") pullShared();
    };
    window.addEventListener("focus", pullWhenVisible);
    document.addEventListener("visibilitychange", pullWhenVisible);
  });
}

async function openBackupDialog() {
  const listing = await sharedSync.store.listBackups();
  if (!listing) {
    showToast("Die Sicherungen sind gerade nicht erreichbar.");
    return;
  }
  dom.backupFile.textContent = listing.file || "";
  const backups = Array.isArray(listing.backups) ? listing.backups : [];
  dom.backupEmpty.hidden = backups.length > 0;
  dom.backupList.innerHTML = backups.map((backup) => {
    const saved = new Date(backup.savedAt);
    const when = Number.isNaN(saved.getTime()) ? backup.name
      : `${formatDayLong(saved)}, ${saved.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr`;
    const corrupt = String(backup.name).startsWith("corrupt-") ? " · beschädigte Datei" : "";
    return `<li class="backup-row">
      <span class="backup-when">${escapeHtml(when)}<small>${escapeHtml(`${Math.max(1, Math.round(Number(backup.size) / 1024))} KB${corrupt}`)}</small></span>
      <button type="button" class="btn btn-secondary" data-backup="${escapeHtml(backup.name)}">Prüfen und wiederherstellen</button>
    </li>`;
  }).join("");
  dom.backupDialog.showModal();
  document.body.classList.add("modal-open");
}

async function restoreBackup(name) {
  const payload = await sharedSync.store.readBackup(name);
  if (!payload) {
    showToast("Diese Sicherung ließ sich nicht lesen.");
    return;
  }
  try {
    const imported = prepareImport(payload);
    dom.backupDialog.close();
    // Same preview as a file import: merge it in or replace everything.
    openImportPreview(imported);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Diese Sicherung ließ sich nicht lesen.");
  }
}

/* --------------------------------------------------------------------------
   Derived data
   -------------------------------------------------------------------------- */

function weekTasks() {
  return tasksByWeek;
}

function prepareTaskIndex() {
  quickCategoryIndex = null;
  categoryIndex = new Map(state.tasks.map((task) => [task.id, task.category]));
  const days = weekDays().map(isoDate);
  tasksByDate = new Map(days.map((day) => [day, []]));

  state.tasks.forEach((task) => {
    if (task.repeat) {
      expandSeries(task, days[0], days[days.length - 1], true).forEach(({ key, day }) => {
        tasksByDate.get(day).push(createTaskOccurrence(task, key));
      });
    } else if (tasksByDate.has(task.day)) {
      tasksByDate.get(task.day).push(task);
    }
  });

  tasksByDate.forEach((tasks) => tasks.sort(compareDayTasks));
  tasksByWeek = Array.from(tasksByDate.values()).flat();
}

/**
 * Order inside a day: open before done; fixed commitments by their start
 * time; flexible tasks by priority. Priority never moves a fixed time.
 */
function compareDayTasks(a, b) {
  if (a.done !== b.done) return Number(a.done) - Number(b.done);
  const byTime = compareByTime(a, b);
  if (byTime !== 0) return byTime;
  const priorityDiff = (TASK_PRIORITY_RANK[a.priority] ?? 1) - (TASK_PRIORITY_RANK[b.priority] ?? 1);
  if (priorityDiff !== 0) return priorityDiff;
  return (a.createdAt || 0) - (b.createdAt || 0);
}

/** Tasks (single tasks and series occurrences) for any range of days, also outside the shown week. */
function tasksInRange(fromKey, toKey) {
  const result = new Map();
  for (let day = parseISODate(fromKey); isoDate(day) <= toKey; day = addDays(day, 1)) result.set(isoDate(day), []);
  state.tasks.forEach((task) => {
    if (task.repeat) {
      expandSeries(task, fromKey, toKey, true).forEach(({ key, day }) => {
        if (result.has(day)) result.get(day).push(createTaskOccurrence(task, key));
      });
    } else if (result.has(task.day)) {
      result.get(task.day).push(task);
    }
  });
  result.forEach((tasks) => tasks.sort(compareDayTasks));
  return result;
}

function tasksForDay(day) {
  return tasksByDate.get(day) || [];
}

/**
 * A view of one occurrence of a series that behaves like a task. `key` is
 * the date the rule generated (stable id); `day` is where it lies now
 * (moved occurrences). Values come from the occurrence's own overrides,
 * then – for a completed one – from the snapshot taken when it was done,
 * then from the series. Writing only touches the occurrence record.
 */
function createTaskOccurrence(series, key) {
  const id = `${series.id}~${key}`;
  const getRecord = () => series.repeat.occurrences[key];
  const ensureRecord = () => {
    if (!getRecord()) series.repeat.occurrences[key] = { done: false, completedAt: null, spent: 0 };
    return getRecord();
  };
  const tidy = () => {
    if (isEmptyOccurrence(getRecord())) delete series.repeat.occurrences[key];
  };
  const value = (field) => {
    const record = getRecord();
    if (record && record[field] !== undefined && record[field] !== null) return record[field];
    if (record && record.done && record.snapshot && record.snapshot[field] !== undefined) return record.snapshot[field];
    return series[field];
  };
  return {
    id,
    seriesId: series.id,
    get goalId() { return series.goalId ?? null; },
    get ideaId() { return series.ideaId ?? null; },
    get icon() { return series.icon ?? null; },
    occurrenceKey: key,
    createdAt: series.createdAt,
    repeat: series.repeat,
    get title() { return value("title"); },
    get notes() { return value("notes"); },
    get category() { return value("category"); },
    get priority() { return value("priority"); },
    get estimate() { return value("estimate"); },
    get time() { return value("time") || null; },
    get day() { return (getRecord() && getRecord().day) || key; },
    set day(dayKey) {
      if (dayKey === key) {
        if (getRecord()) delete getRecord().day;
      } else {
        ensureRecord().day = dayKey;
      }
      tidy();
    },
    get moved() { return Boolean(getRecord() && getRecord().day); },
    get skipped() { return Boolean(getRecord()?.skipped); },
    set skipped(value) {
      if (value) ensureRecord().skipped = true;
      else if (getRecord()) {
        delete getRecord().skipped;
        tidy();
      }
    },
    get done() { return Boolean(getRecord() && getRecord().done); },
    set done(done) {
      if (done) {
        const record = ensureRecord();
        record.done = true;
        delete record.skipped;
        // Freeze what this occurrence looked like, so later series edits do not rewrite it.
        record.snapshot = Object.fromEntries(OVERRIDE_FIELDS.map((field) => [field, series[field]]));
      } else if (getRecord()) {
        getRecord().done = false;
        delete getRecord().snapshot;
      }
      tidy();
    },
    get completedAt() { return (getRecord() && getRecord().completedAt) || null; },
    set completedAt(completedAt) {
      if (completedAt === null && !getRecord()) return;
      ensureRecord().completedAt = completedAt;
      tidy();
    },
    get spent() { return (getRecord() && getRecord().spent) || 0; },
    set spent(seconds) {
      if (!seconds && !getRecord()) return;
      ensureRecord().spent = Number(seconds) || 0;
      tidy();
    },
  };
}

function taskById(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (task) return task;

  if (typeof id !== "string") return null;
  const separator = id.lastIndexOf("~");
  if (separator <= 0) return null;
  const series = state.tasks.find((item) => item.id === id.slice(0, separator) && item.repeat);
  const key = id.slice(separator + 1);
  if (!series || !isISODate(key) || key < series.day) return null;
  return createTaskOccurrence(series, key);
}

function taskSeries(task) {
  return task && task.seriesId
    ? state.tasks.find((item) => item.id === task.seriesId) || null
    : task;
}

function getTaskSeconds(task) {
  if (!task) return 0;
  let seconds = Number(task.spent) || 0;
  if (state.activeTimer && state.activeTimer.taskId === task.id) {
    seconds += Math.max(0, Math.floor((Date.now() - state.activeTimer.startedAt) / 1000));
  }
  return seconds;
}

/**
 * Tracked seconds per day for the given ISO dates: every booking (timer and
 * manual) on the day it was worked, plus the live part of a running timer.
 */
function trackedByDate(dates, filter = null) {
  return secondsByDate(state.sessions, dates, { activeTimer: state.activeTimer, filter });
}

/** Category of a booking's task; occurrence ids resolve to their series. */
function entryCategory(taskId) {
  if (categoryIndex.has(taskId)) return categoryIndex.get(taskId);
  const separator = String(taskId).lastIndexOf("~");
  return separator > 0 ? categoryIndex.get(taskId.slice(0, separator)) || null : null;
}

function trackedOn(dates, filter = null) {
  let total = 0;
  trackedByDate(dates, filter).forEach((seconds) => { total += seconds; });
  return total;
}

function weekFocusSeconds() {
  return trackedOn(weekDays().map(isoDate));
}

/** Open tasks planned for today – the only ones the focus can pick or start. */
function todayFocusCandidates() {
  const today = isoDate(new Date());
  return focusCandidates(tasksInRange(today, today).get(today) || [], today);
}

/** The focus task of both panels: running timer, else the chosen task of today, else today's first. */
function getFocusTask() {
  return resolveFocus({
    activeTask: state.activeTimer ? taskById(state.activeTimer.taskId) : null,
    focusTaskId: state.focusTaskId,
    candidates: todayFocusCandidates(),
  });
}

/** Explains in a toast why a task cannot start in the focus; true when it can. */
function guardFocusable(task) {
  const today = isoDate(new Date());
  if (isFocusable(task, today)) return true;
  const reason = focusBlockReason(task, today);
  if (task && isOpen(task) && !task.seriesId && !task.repeat) {
    showToast(reason, { label: "Auf heute legen", action: () => planTaskForToday(task.id) });
  } else {
    showToast(reason);
  }
  return false;
}

/** Deliberately re-plans a single task for today, so it can be focused (with undo). */
function planTaskForToday(taskId) {
  const task = taskById(taskId);
  const today = isoDate(new Date());
  if (!task || isSettled(task) || task.repeat || task.seriesId || task.day === today) return;
  if (task.day < today) {
    moveLeftover(task, today, `„${task.title}“ auf heute geholt.`);
    return;
  }
  const previousDay = task.day;
  task.day = today;
  state.focusTaskId = task.id;
  saveState();
  renderAll();
  showToast(`„${task.title}“ auf heute gelegt.`, {
    label: "Rückgängig",
    action: () => {
      // Undo by id, and only while nobody else moved it in between.
      const current = taskById(taskId);
      if (!current || current.day !== today) return;
      current.day = previousDay;
      saveState();
      renderAll();
    },
  });
}

function priorityMark(task, className = "cal-prio") {
  const level = Object.hasOwn(PRIORITY_LABELS, task.priority) ? task.priority : "normal";
  const label = PRIORITY_LABELS[level];
  const mark = { high: "↑", normal: "=", low: "↓" }[level];
  return `<span class="${className} is-${level}" title="Priorität: ${label}" aria-label="Priorität: ${label}">${mark}${className !== "cal-prio" ? " " + label : ""}</span>`;
}

// One row per series. The check always addresses a real, open occurrence.
function parentSeriesMarkup(series, prefix, today) {
  const id = escapeHtml(series.id);
  const title = escapeHtml(series.title);
  const records = Object.values(series.repeat.occurrences || {});
  const done = records.filter((entry) => entry.done && !entry.skipped).length;
  const next = isOpen(series) && nextOpenOccurrence(series, today);
  const occurrence = next ? createTaskOccurrence(series, next.key) : null;
  const when = next ? `${next.day === today ? "Heute" : formatDayShort(parseISODate(next.day))}${occurrence.time ? " · " + occurrence.time : ""}` : "";
  return `<li class="goal-task-item linked-task-item parent-series" data-row-task="${id}" data-task-title="${escapeHtml(fold(series.title))}">
    ${next ? `<button type="button" class="linked-task-check" data-${prefix}-complete-task="${escapeHtml(occurrence.id)}" aria-label="Termin ${escapeHtml(when)} von „${title}“ erledigen">○</button>` : ""}
    <div class="series-summary">
      <button type="button" class="linked-task-open" data-${prefix}-open-task="${id}">
        <strong>${priorityMark(series)}${renderIcon(series.icon)}${title}</strong>
        <span>↻ ${escapeHtml(describeRuleShort(series.repeat))} · ${done} erledigt</span>
      </button>
      ${next ? `<button type="button" class="series-next" data-${prefix}-open-task="${escapeHtml(occurrence.id)}">Nächster Termin · ${escapeHtml(when)}${occurrence.title !== series.title ? " · " + escapeHtml(occurrence.title) : ""}</button>`
    : `<span>${isCancelled(series) ? "Storniert" : "Kein bevorstehender Termin"}</span>`}
    </div>
  </li>`;
}
// Tiptap-based live Markdown editor. Notes remain stored as plain Markdown so
// legacy clients, phone companion, and field-level sync merge keep working.

const noteToolbarItems = [
  { id: "bold", label: "Fett", symbol: "B", title: "Fett (Strg+B)", active: (e) => e.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
  { id: "italic", label: "Kursiv", symbol: "I", title: "Kursiv (Strg+I)", active: (e) => e.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
  { id: "strike", label: "Durchgestrichen", symbol: "S", title: "Durchgestrichen", active: (e) => e.isActive("strike"), run: (e) => e.chain().focus().toggleStrike().run() },
  { id: "heading", label: "Überschrift", symbol: "H", title: "Überschrift (#)", active: (e) => e.isActive("heading"), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: "bulletList", label: "Liste", symbol: "• Liste", title: "Aufzählung (-)", active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: "taskList", label: "Aufgabe", symbol: "☑ Aufgabe", title: "Checkliste ([ ])", active: (e) => e.isActive("taskList"), run: (e) => e.chain().focus().toggleTaskList().run() },
];

const noteValueDescriptor = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");

function richNote(text) {
  return renderRichMarkdown(text);
}

function installNoteEditor(input) {
  const label = input.closest("label");
  if (label) label.htmlFor = input.id;
  const tools = document.createElement("div");
  tools.className = "note-tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", "Notiz formatieren");

  const surface = document.createElement("div");
  surface.className = "note-tiptap";
  surface.setAttribute("data-note-for", input.id);

  const field = document.createElement("div");
  field.className = "field note-editor";
  if (label) {
    label.before(field);
    field.append(label, tools, surface, input);
    label.classList.remove("field");
  } else {
    input.before(field);
    field.append(tools, surface, input);
  }
  input.classList.add("note-source-input");
  input.setAttribute("aria-hidden", "true");
  input.tabIndex = -1;

  const buttons = new Map();
  let syncingTextarea = false;

  const updateToolbar = () => {
    buttons.forEach(({ button, item }) => {
      button.setAttribute("aria-pressed", String(Boolean(item.active(tiptap.editor))));
    });
  };

  const tiptap = mountTiptapEditor({
    element: surface,
    initialMarkdown: noteValueDescriptor.get.call(input) || "",
    maxLength: input.maxLength > 0 ? input.maxLength : 500,
    onUpdate(md) {
      syncingTextarea = true;
      noteValueDescriptor.set.call(input, md);
      syncingTextarea = false;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    onLimitExceeded() {
      showToast("Die Formatierung würde die 500 Zeichen überschreiten.");
    },
    onSelectionChange: updateToolbar,
  });

  // Keep existing controller code (dom.taskNotes.value = ...) seamlessly synchronized.
  Object.defineProperty(input, "value", {
    configurable: true,
    enumerable: true,
    get() {
      return noteValueDescriptor.get.call(input);
    },
    set(next) {
      const value = next === null || next === undefined ? "" : String(next);
      noteValueDescriptor.set.call(input, value);
      if (!syncingTextarea) tiptap.setMarkdown(value);
      updateToolbar();
    },
  });

  for (const item of noteToolbarItems) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.symbol;
    button.title = item.title;
    button.setAttribute("aria-label", item.label);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      item.run(tiptap.editor);
      updateToolbar();
    });
    buttons.set(item.id, { button, item });
    tools.append(button);
  }

  if (label) {
    label.addEventListener("click", (event) => {
      event.preventDefault();
      tiptap.focus();
    });
  }

  const form = input.closest("form");
  if (form) {
    form.addEventListener("reset", () => {
      window.setTimeout(() => {
        tiptap.setMarkdown(noteValueDescriptor.get.call(input) || "");
        updateToolbar();
      }, 0);
    });
  }

  updateToolbar();
}

document.querySelectorAll("textarea[id$='Notes']").forEach(installNoteEditor);
/* --------------------------------------------------------------------------
   Render: chrome + hero
   -------------------------------------------------------------------------- */

function refreshPlanningContext() {
  const todayKey = isoDate(new Date());
  const frame = loadDayFrame();
  const nowMinutes = minutesNow();
  const horizonEnd = isoDate(addDays(parseISODate(todayKey), 20));
  const byDay = tasksInRange(todayKey, horizonEnd);
  ui.planContext = buildPlanningContext({
    tasks: state.tasks,
    sessions: state.sessions,
    todayKey,
    frame,
    nowMinutes,
    tasksByDay: byDay,
    spentOf: getTaskSeconds,
  });
  return ui.planContext;
}

function getPlanningContext() {
  return ui.planContext || refreshPlanningContext();
}

/**
 * Renders the content of one view from the current indices and planning
 * context. Hidden views are not rendered: applyView() renders a view when it
 * is shown, so it is always drawn from the latest state.
 */
function renderViewContent(view) {
  if (view === "day") {
    renderDayView();
    renderDayRhythmHint();
  }
  if (view === "week") {
    renderHero();
    renderFocus();
    renderBoard();
    renderForecast();
    renderRhythm();
    renderWeekPoolButton();
  }
  if (dom.poolDialog && dom.poolDialog.open) renderPoolDialog();
  if (view === "review") renderReview();
  if (view === "calendar") renderCalendar();
  if (view === "ideas") renderIdeas();
  if (view === "goals") renderGoals();
}

/**
 * One render pass. Shared indices and the planning context are built once;
 * only the visible view is drawn. `allViews` draws every view (tests, debug).
 */
function renderAll(options = {}) {
  refreshCategoryCatalog();
  prepareTaskIndex();
  ui.inRenderPass = true;
  try {
    refreshPlanningContext();
    ui.deadlines = ui.planContext.deadlines;
    // The task dialog reads the calibration; it must not depend on the week view being drawn.
    ui.calibration = ui.planContext.calibration;
    renderWeekChrome();
    // Every pass is a new generation; a view remembers the generation it was
    // drawn from, so showing it again redraws only when something changed.
    ui.renderGeneration = (ui.renderGeneration || 0) + 1;
    const views = options.allViews ? VIEW_ORDER : [ui.view];
    views.forEach((view) => {
      renderViewContent(view);
      ui.drawnGeneration[view] = ui.renderGeneration;
    });
    renderIdeasTabCount();
    renderGoalsTabCount();
    renderDashboard();
    updateDocumentTitle();
    syncLiveTicker();
  } finally {
    ui.inRenderPass = false;
  }
}

function renderWeekChrome() {
  const days = weekDays();
  const weekNumber = `KW ${getISOWeek(days[0])}`;
  const range = formatWeekRange(days[0]);
  const current = isCurrentWeek();

  dom.kwLabel.textContent = weekNumber;
  if (dom.weekEdition) dom.weekEdition.textContent = `Ausgabe ${weekNumber}`;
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
  const tasks = weekTasks().filter((task) => !isCancelled(task));
  const done = tasks.filter((task) => task.done).length;
  const open = tasks.length - done;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const focusSeconds = weekFocusSeconds();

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
  const tasks = tasksForDay(dayKey).filter((task) => !isCancelled(task));
  const openTasks = tasks.filter((task) => isOpen(task));
  const doneTasks = tasks.filter((task) => task.done);
  const focusSeconds = trackedOn([dayKey]);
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
  renderDayTriage(dayKey, today);
  renderDayDeadlines(dayKey, today);
  renderGapPilot(dayKey, tasks);
  renderDayFocus(tasks);
  renderDayTasks(openTasks, doneTasks);
  const cancelled = tasksForDay(dayKey).filter((task) => isCancelled(task) && visibleTask(task));
  if (cancelled.length) {
    if (!openTasks.length) dom.dayTaskList.innerHTML = "";
    dom.dayTaskList.insertAdjacentHTML("beforeend", cancelled.map((task) => `
      <button type="button" class="day-task is-cancelled" data-day-edit-id="${escapeHtml(task.id)}">
        <span>${renderIcon(task.icon)}${escapeHtml(task.title)} · storniert</span>
      </button>`).join(""));
  }
  renderDayBalance(tasks, doneTasks, openTasks, focusSeconds, plannedSeconds, progress);
  // The day has its own focus search box; it must not wait for the week view to be drawn.
  renderFocusSearch();
}

function renderDayStrip(selectedDay) {
  const selectedKey = isoDate(selectedDay);
  const todayKey = isoDate(new Date());
  const days = weekDays(selectedDay);
  const ctx = getPlanningContext();

  dom.dayStrip.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
    const tasks = tasksForDay(dayKey).filter((task) => !isCancelled(task));
    const done = tasks.filter((task) => task.done).length;
    const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const isSelected = dayKey === selectedKey;
    const isToday = dayKey === todayKey;
    const load = dayLoadSummary(ctx, dayKey);
    return `
      <button
        type="button"
        class="day-strip-item ${isSelected ? "is-selected" : ""} ${isToday ? "is-today" : ""}"
        data-day-strip="${dayKey}"
        data-load-state="${load.state}"
        aria-pressed="${isSelected}"
        aria-label="${formatDayLong(day)}, ${done} von ${tasks.length} erledigt"
      >
        <span class="day-strip-top"><span>${WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}</span>${isToday ? '<i class="day-strip-dot" aria-hidden="true"></i>' : ""}</span>
        <strong>${day.getDate()}</strong>
        <small>${tasks.length ? `${done}/${tasks.length}` : "frei"}</small>
        <span class="day-strip-progress" aria-hidden="true"><i style="width:${progress}%"></i></span>
        <span class="day-strip-drop-tag" aria-hidden="true" hidden></span>
      </button>
    `;
  }).join("");
}

/**
 * The focus selection, shared by the week and the day panel. Options marked
 * `locked` are shown but cannot be chosen (focus rule: only today).
 */
function fillFocusSelect(select, { groups, selectedId, emptyLabel }) {
  if (!select) return;
  const options = groups.flatMap((group) => group.tasks);
  if (options.length) {
    select.innerHTML = groups.map((group) => `
      <optgroup label="${escapeHtml(group.label)}">
        ${group.tasks.map((task) => `<option value="${escapeHtml(task.id)}"${group.locked ? " disabled" : ""}>${escapeHtml(task.title)}${group.locked ? " · nur heute startbar" : ""}</option>`).join("")}
      </optgroup>
    `).join("");
  } else {
    select.innerHTML = `<option value="">${escapeHtml(emptyLabel)}</option>`;
  }
  const choosable = groups.filter((group) => !group.locked).flatMap((group) => group.tasks);
  if (selectedId && choosable.some((task) => task.id === selectedId)) {
    select.value = selectedId;
  } else if (choosable.length === 0 && options.length) {
    // Nothing to choose here: show a neutral first line instead of a disabled entry.
    select.insertAdjacentHTML("afterbegin", `<option value="" selected>Keine Aufgabe von heute</option>`);
  }
  select.disabled = Boolean(state.activeTimer) || choosable.length === 0;
}

/**
 * The day panel's selection lists exactly the shown calendar day: its open
 * tasks and series occurrences. On another day than today they are listed
 * but locked, because the focus only starts tasks of today.
 */
function renderDayFocusSelect(selected) {
  if (!dom.dayFocusTaskSelect) return;
  const dayKey = isoDate(ui.anchor);
  const isToday = dayKey === isoDate(new Date());
  const dayTasks = tasksForDay(dayKey).filter((task) => isOpen(task));
  const activeTask = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const groups = [];
  if (activeTask && !dayTasks.some((task) => task.id === activeTask.id)) {
    groups.push({ label: "Laufender Timer", tasks: [activeTask] });
  }
  const date = parseISODate(dayKey);
  if (dayTasks.length) {
    groups.push({
      label: `${isToday ? "Heute" : WEEKDAYS_LONG[(date.getDay() + 6) % 7]} · ${formatDayShort(date)}`,
      tasks: dayTasks,
      locked: !isToday,
    });
  }
  const allTasks = tasksForDay(dayKey);
  fillFocusSelect(dom.dayFocusTaskSelect, {
    groups,
    selectedId: selected ? selected.id : null,
    emptyLabel: allTasks.length ? "Alles erledigt an diesem Tag" : "An diesem Tag ist nichts geplant",
  });
  const note = !isToday && dayTasks.length
    ? `Fokus nur für heute: Die Aufgaben vom ${formatDayShort(date)} siehst du hier, starten lassen sie sich erst, wenn sie auf heute liegen.`
    : "";
  dom.dayFocusSelectNote.textContent = note;
  dom.dayFocusSelectNote.hidden = !note;
}

function renderDayFocus(tasks) {
  const task = getFocusTask();
  const isTodayShown = isoDate(ui.anchor) === isoDate(new Date());
  const isActive = Boolean(task && state.activeTimer && state.activeTimer.taskId === task.id);
  const seconds = task ? getTaskSeconds(task) : 0;
  const target = task ? task.estimate * 60 : 0;
  const percent = target > 0 ? (seconds / target) * 100 : 0;

  renderDayFocusSelect(task);
  dom.dayFocusPanel.classList.toggle("is-running", Boolean(state.activeTimer));
  dom.dayFocusPanel.classList.toggle("is-overtime", isActive && percent >= 100);
  dom.dayFocusClock.textContent = formatClock(seconds);
  dom.dayFocusProgressText.textContent = task ? `${Math.floor(seconds / 60)} von ${task.estimate} Min` : "0 von 0 Min";
  dom.dayFocusProgressPct.textContent = `${Math.round(percent)} %`;
  dom.dayFocusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  dom.dayFocusTaskTitle.textContent = task ? task.title : "Noch keine Aufgabe";
  dom.dayFocusTaskMeta.textContent = task
    ? `${CATEGORIES[task.category].label} · ${formatDuration(task.estimate * 60, "short")} · ${formatDayShort(parseISODate(task.day))}`
    : (isTodayShown ? "Wähle unten eine Aufgabe für den Fokus." : "Im Fokus starten nur Aufgaben von heute.");
  dom.dayFocusDayLabel.textContent = task
    ? (task.day === isoDate(new Date()) ? "Heute" : formatDayShort(parseISODate(task.day)))
    : "Heute";

  const use = dom.dayFocusToggle.querySelector("use");
  if (use) use.setAttribute("href", isActive ? "#i-pause" : "#i-play");
  dom.dayFocusToggleLabel.textContent = isActive ? "Stoppen" : (task && task.spent > 0 ? "Weiter" : "Fokus starten");
  dom.dayFocusToggle.disabled = !task;
  dom.dayFocusToggle.setAttribute("aria-pressed", String(isActive));
  dom.dayFocusDone.disabled = !task;
  renderFocusResume(task, dom.dayFocusResumeNote, dom.dayFocusResumeBar, dom.dayFocusResumeInput);

  if (isActive) {
    dom.dayFocusHint.textContent = "Läuft weiter – auch wenn du die Seite neu lädst.";
  } else if (!isTodayShown) {
    dom.dayFocusHint.textContent = task
      ? "Der Fokus gilt für heute – Aufgaben anderer Tage starten erst, wenn sie auf heute liegen."
      : "Der Fokus gilt für heute, und für heute ist nichts offen.";
  } else if (!tasks.length) {
    dom.dayFocusHint.textContent = "Plane zuerst eine Aufgabe für heute.";
  } else if (!task) {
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
    <article class="day-task ${isFixed(task) ? "is-fixed" : ""}" data-day-task-id="${escapeHtml(task.id)}" tabindex="0" draggable="true" aria-label="${isFixed(task) ? `${timeRangeLabel(task)} ` : ""}${escapeHtml(task.title)} – bearbeiten">
      <button type="button" class="day-task-check" data-day-check-id="${escapeHtml(task.id)}" aria-label="Als erledigt markieren" title="Erledigt">
        <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
      </button>
      <div class="day-task-body">
        <div class="day-task-kicker">
          ${timeChip(task)}
          <span class="task-cat has-icon" style="--cat:${category.color};--cat-ink:${category.ink}">${Object.hasOwn(ICONS, task.icon) ? "" : categoryIcon(task.category)}${escapeHtml(category.label)}</span>
          ${priorityMark(task, "day-task-priority")}
          ${task.seriesId ? repeatBadge(task) : ""}
          ${goalBadgeMarkup(task)}
          ${wandererBadge(task)}
        </div>
        <h3>${renderIcon(task.icon)}${escapeHtml(task.title)}</h3>
        ${task.notes ? `<p class="day-task-notes">${richNote(task.notes)}</p>` : ""}
        <div class="day-task-meta">
          <span><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${formatDuration(task.estimate * 60, "short")}</span>
          ${deadlineMeta(task)}
          ${seconds > 0 || isActive ? `<span class="day-task-actual ${isActive ? "is-live" : ""}" data-day-elapsed="${escapeHtml(task.id)}">${formatTracked(seconds)}</span>` : ""}
        </div>
      </div>
      <div class="day-task-actions">
        ${isActive || isFocusable(task, isoDate(new Date())) ? `<button type="button" class="day-task-action ${isActive ? "is-active" : ""}" data-day-focus-id="${escapeHtml(task.id)}" aria-label="${isActive ? "Timer stoppen" : "Fokus starten"}" title="${isActive ? "Timer stoppen" : "Fokus starten"}">
          <svg class="icon" aria-hidden="true"><use href="${isActive ? "#i-pause" : "#i-play"}"/></svg>
        </button>` : ""}
        <button type="button" class="day-task-action" data-move-id="${escapeHtml(task.id)}" aria-label="Aufgabe verschieben" title="Verschieben (M)" aria-keyshortcuts="M">
          <svg class="icon" aria-hidden="true"><use href="#i-move"/></svg>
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

function renderDayTasks(openTasks, doneTasks) {
  dom.dayOpenCount.textContent = String(openTasks.length);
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
            <button type="button" class="day-done-open" data-day-edit-id="${escapeHtml(task.id)}" title="Details ansehen und bearbeiten"><strong>${renderIcon(task.icon)}${escapeHtml(task.title)}</strong></button>
            <span>${escapeHtml(category.label)} · ${seconds > 0 ? formatTracked(seconds) : "ohne erfasste Zeit"}</span>
            ${seconds > 0 ? "" : `<button type="button" class="log-time-link" data-log-time-id="${escapeHtml(task.id)}">Zeit eintragen</button>`}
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
      <span class="day-category-name" style="--cat-ink:${item.category.ink}">${categoryIcon(item.key)}${escapeHtml(item.category.label)}</span>
      <strong>${item.count}</strong>
      <span class="day-category-track" aria-hidden="true"><i style="width:${(item.count / tasks.length) * 100}%"></i></span>
    </div>
  `).join("");
}

/* --------------------------------------------------------------------------
   Render: focus panel
   -------------------------------------------------------------------------- */

function renderFocus() {
  const tasks = weekTasks().filter((task) => !isCancelled(task));
  const openTasks = tasks.filter((task) => isOpen(task));
  const todayKey = isoDate(new Date());
  // Only today's open tasks can be picked; rendering never changes the stored focus.
  const todayTasks = todayFocusCandidates();
  const activeTask = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const selected = getFocusTask();

  const optionTasks = todayTasks.slice();
  const groups = [];
  if (activeTask && !optionTasks.some((task) => task.id === activeTask.id)) {
    optionTasks.unshift(activeTask);
    groups.push({ label: "Laufender Timer", tasks: [activeTask] });
  }
  if (todayTasks.length) groups.push({ label: `Heute · ${formatDayShort(parseISODate(todayKey))}`, tasks: todayTasks });

  fillFocusSelect(dom.focusTaskSelect, {
    groups,
    selectedId: selected ? selected.id : null,
    emptyLabel: openTasks.length ? "Für heute ist nichts offen" : (tasks.length ? "Alle Aufgaben erledigt" : "Noch nichts geplant"),
  });
  renderFocusSearch();

  const seconds = selected ? getTaskSeconds(selected) : 0;
  const targetSeconds = selected ? selected.estimate * 60 : 0;
  const rawPercent = targetSeconds > 0 ? (seconds / targetSeconds) * 100 : 0;
  const barPercent = clamp(rawPercent, 0, 100);
  const isRunning = Boolean(state.activeTimer);

  dom.focusPanel.classList.toggle("is-running", isRunning);
  dom.focusPanel.classList.toggle("is-overtime", isRunning && rawPercent >= 100);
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
  else if (!selected) toggleLabel = "Keine Aufgabe";

  dom.focusToggleLabel.textContent = toggleLabel;
  dom.focusToggle.disabled = !selected;
  dom.focusToggle.setAttribute("aria-pressed", String(isRunning));
  dom.focusDoneBtn.disabled = !selected;
  dom.focusDoneBtn.title = selected ? `„${selected.title}“ als erledigt markieren` : "Keine Aufgabe ausgewählt";
  renderFocusResume(selected, dom.focusResumeNote, dom.focusResumeBar, dom.focusResumeInput);

  if (isRunning) {
    dom.focusHint.textContent = "Läuft weiter – auch wenn du die Seite neu lädst.";
  } else if (!tasks.length) {
    dom.focusHint.textContent = "Plane zuerst eine Aufgabe für diese Woche.";
  } else if (!openTasks.length) {
    dom.focusHint.textContent = "Alles erledigt. Zeit für eine Pause.";
  } else if (!selected) {
    dom.focusHint.textContent = "Für heute ist nichts offen. Im Fokus starten nur Aufgaben von heute – leg eine auf heute, um sie zu fokussieren.";
  } else if (selected && selected.spent > 0) {
    dom.focusHint.textContent = "Deine bisherige Zeit bleibt erhalten.";
  } else {
    dom.focusHint.textContent = "Der Timer läuft auch beim Neuladen weiter.";
  }
}

/* --------------------------------------------------------------------------
   Focus search: narrows the tasks the focus can start on. Read-only – it
   never changes a task; only picking a result sets the focus task.
   -------------------------------------------------------------------------- */

const FOCUS_RESULT_LIMIT = 8;

/** Lower-case, umlaut-folded search text of a task (title, category, notes, day, priority). */
function focusSearchText(task) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const date = parseISODate(task.day);
  return fold([
    task.title,
    category.label,
    task.category,
    task.notes,
    WEEKDAYS_LONG[(date.getDay() + 6) % 7],
    formatDayShort(date),
    task.priority !== "normal" ? PRIORITY_LABELS[task.priority] : "",
  ].join(" | "));
}

/**
 * Every word of the query must appear somewhere (AND), in any order.
 * "#term" means a category, found by its label or key ("#Gebe" → Glaube & Gebet).
 */
function filterFocusTasks(tasks, query) {
  const filter = categoryFilter(query);
  const words = fold(splitCategoryQuery(query).words.join(" ")).split(/\s+/).filter(Boolean);
  if (!words.length && !filter) return tasks.slice();
  return tasks.filter((task) => {
    if (!passesCategoryFilter(filter, task.category)) return false;
    const text = focusSearchText(task);
    return words.every((word) => text.includes(word));
  });
}

/**
 * Which categories a "#term" in the query stands for, as buttons. Picking
 * one makes the filter exact ("#gebe" → "#glaube").
 */
function focusCategoryHints(query) {
  const hints = splitCategoryQuery(query).categoryTerms.flatMap((term) => {
    const matches = matchCategories(term);
    if (matches.length === 1 && matches[0].key === term.toLowerCase()) return [];
    return matches.slice(0, 4).map((match) => ({ term, ...match }));
  });
  if (!hints.length) return "";
  return `
    <li class="focus-category-hints">
      <span>Kategorie</span>
      ${hints.map((hint) => {
        const category = CATEGORIES[hint.key];
        return `<button type="button" class="focus-category-chip" data-focus-category="${escapeHtml(hint.key)}" data-focus-term="${escapeHtml(hint.term)}"
          aria-label="Nur Kategorie ${escapeHtml(category.label)} zeigen">${categoryIcon(hint.key)}<span>${escapeHtml(category.label)}</span></button>`;
      }).join("")}
    </li>`;
}

/** Replaces "#term" in the shared query with the exact "#key" of the chosen category. */
function chooseFocusCategory(term, key) {
  ui.focusQuery = (ui.focusQuery || "").split(/(\s+)/)
    .map((token) => (token.toLowerCase() === `#${term.toLowerCase()}` ? `#${key}` : token))
    .join("");
  renderFocusSearch();
}

/**
 * Both focus panels have the same search field. They share one query, so it
 * survives switching between day and week; the scope follows the view:
 * the day view searches the shown day, the week view the shown week.
 */
function focusSearchBoxes() {
  return [
    {
      scope: "week", panel: dom.focusPanel, input: dom.focusSearch, clear: dom.focusSearchClear,
      results: dom.focusResults, status: dom.focusResultsStatus, toggle: dom.focusToggle,
    },
    {
      scope: "day", panel: dom.dayFocusPanel, input: dom.dayFocusSearch, clear: dom.dayFocusSearchClear,
      results: dom.dayFocusResults, status: dom.dayFocusResultsStatus, toggle: dom.dayFocusToggle,
    },
  ].filter((box) => box.input && box.results);
}

/** Open tasks the search of a panel looks through: the shown day or the shown week. */
function focusSearchCandidates(scope) {
  const tasks = scope === "day" ? tasksForDay(isoDate(ui.anchor)) : weekTasks();
  return tasks.filter((task) => isOpen(task));
}

function renderFocusSearch() {
  const running = Boolean(state.activeTimer);
  // A running timer locks the focus; the search would only lead to tasks it cannot start.
  if (running) ui.focusQuery = "";
  focusSearchBoxes().forEach((box) => renderFocusSearchBox(box, running));
}

function renderFocusSearchBox(box, running) {
  const candidates = focusSearchCandidates(box.scope);
  const where = box.scope === "day"
    ? (isoDate(ui.anchor) === isoDate(new Date()) ? "von heute" : `vom ${formatDayShort(ui.anchor)}`)
    : "der Woche";
  box.input.disabled = running;
  box.input.placeholder = running
    ? "Timer läuft – zum Suchen erst stoppen"
    : (candidates.length
      ? `In ${candidates.length} ${plural(candidates.length, "Aufgabe", "Aufgaben")} ${where} suchen …`
      : `Keine offenen Aufgaben ${where}`);
  const query = (ui.focusQuery || "").trim();
  if (box.input.value !== (ui.focusQuery || "")) box.input.value = ui.focusQuery || "";

  box.clear.hidden = !query;
  box.panel.classList.toggle("is-searching", Boolean(query));
  if (!query) {
    box.results.hidden = true;
    box.results.innerHTML = "";
    box.status.textContent = "";
    return;
  }

  const matches = filterFocusTasks(candidates, query);
  const hints = focusCategoryHints(query);
  box.results.hidden = false;
  box.status.textContent = matches.length ? `${matches.length} Treffer` : "Keine Treffer";
  if (!matches.length) {
    const wider = box.scope === "day"
      ? '<button type="button" class="focus-results-reset" data-focus-search-week>In der ganzen Woche suchen</button>'
      : "";
    box.results.innerHTML = `${hints}
      <li class="focus-results-empty">
        <span>Keine offene Aufgabe zu „${escapeHtml(query)}“ ${box.scope === "day" ? "an diesem Tag" : "in dieser Woche"}.</span>
        ${wider}
        <button type="button" class="focus-results-reset" data-focus-search-reset>Suche zurücksetzen</button>
      </li>`;
    return;
  }

  const selectedId = getFocusTask()?.id || null;
  const todayKey = isoDate(new Date());
  // Today's tasks first: they are the ones the focus can start.
  matches.sort((a, b) => Number(isFocusable(b, todayKey)) - Number(isFocusable(a, todayKey)));
  box.results.innerHTML = hints + matches.slice(0, FOCUS_RESULT_LIMIT).map((task) => {
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const longDay = formatDayLong(parseISODate(task.day));
    if (!isFocusable(task, todayKey)) {
      // Not today: findable, but it opens the details instead of becoming the focus.
      return `
      <li>
        <button type="button" class="focus-result is-other-day" data-focus-open="${escapeHtml(task.id)}"
          aria-label="${escapeHtml(task.title)}, ${escapeHtml(category.label)}, ${longDay} – nicht heute geplant, Details öffnen">
          <span class="focus-result-dot" style="--cat:${category.color}" aria-hidden="true"></span>
          <span class="focus-result-title">${escapeHtml(task.title)}</span>
          <span class="focus-result-meta">${escapeHtml(category.label)} · ${formatDayShort(parseISODate(task.day))} · <em>nicht heute</em></span>
        </button>
      </li>`;
    }
    return `
      <li>
        <button type="button" class="focus-result ${task.id === selectedId ? "is-selected" : ""}" data-focus-pick="${escapeHtml(task.id)}"
          aria-label="${escapeHtml(task.title)}, ${escapeHtml(category.label)}, heute – als Fokusaufgabe wählen">
          <span class="focus-result-dot" style="--cat:${category.color}" aria-hidden="true"></span>
          <span class="focus-result-title">${escapeHtml(task.title)}</span>
          <span class="focus-result-meta">${escapeHtml(category.label)} · Heute</span>
        </button>
      </li>`;
  }).join("") + (matches.length > FOCUS_RESULT_LIMIT
    ? `<li class="focus-results-more">+ ${matches.length - FOCUS_RESULT_LIMIT} weitere – Suche verfeinern</li>`
    : "");
}

function clearFocusSearch({ refocus = null } = {}) {
  ui.focusQuery = "";
  renderFocusSearch();
  if (refocus) refocus.focus();
}

function pickFocusResult(taskId, box = null) {
  const task = taskById(taskId);
  if (!task || isSettled(task) || state.activeTimer) return;
  if (!guardFocusable(task)) return;
  state.focusTaskId = task.id;
  ui.focusQuery = "";
  saveState();
  renderAll();
  (box ? box.toggle : dom.focusToggle).focus();
  showToast(`Fokus auf „${task.title}“ – starten mit Enter.`);
}

/* --------------------------------------------------------------------------
   Kalender: day, week and month with fixed commitments at their time and
   flexible tasks in their own row. Priority is shown as a mark only and
   never decides where something sits.
   -------------------------------------------------------------------------- */

const HOUR_HEIGHT = 44;

function calendarRange() {
  const anchorKey = isoDate(ui.anchor);
  if (ui.calendarMode === "day") return [anchorKey];
  if (ui.calendarMode === "week") return weekDays().map(isoDate);
  return monthGrid(anchorKey);
}

function shiftCalendar(amount) {
  if (ui.calendarMode === "day") {
    ui.anchor = addDays(ui.anchor, amount);
  } else if (ui.calendarMode === "week") {
    ui.anchor = addDays(ui.anchor, amount * 7);
  } else {
    const next = new Date(ui.anchor.getFullYear(), ui.anchor.getMonth() + amount, 1, 12);
    ui.anchor = next;
  }
  withTransition(amount > 0 ? "next" : "prev", renderAll);
}

function setCalendarMode(mode, dayKey = null) {
  if (!CALENDAR_MODES.includes(mode)) return;
  ui.calendarMode = mode;
  if (dayKey && isISODate(dayKey)) ui.anchor = parseISODate(dayKey);
  try { window.localStorage.setItem(CALENDAR_MODE_KEY, mode); } catch (error) { /* storage may be blocked */ }
  renderAll();
}

function calendarTitle(days) {
  const first = parseISODate(days[0]);
  if (ui.calendarMode === "day") return formatDayLong(first);
  if (ui.calendarMode === "week") return formatWeekRange(first);
  return `${MONTHS[ui.anchor.getMonth()]} ${ui.anchor.getFullYear()}`;
}

/** Open single task on a past day. Series occurrences are never "left over": the next one replaces them. */
function isOverdue(task, todayKey) {
  return Boolean(task && isOpen(task) && !task.seriesId && isISODate(task.day) && task.day < todayKey);
}

/** Every-day series fill every month cell; the month view folds them into one line. */
function isDailySeries(task) {
  return Boolean(task.seriesId && task.repeat && task.repeat.frequency === "daily" && (task.repeat.interval || 1) === 1);
}

function calendarTaskLabel(task) {
  const parts = [task.title];
  if (isFixed(task)) parts.unshift(timeRangeLabel(task));
  parts.push(`Priorität: ${PRIORITY_LABELS[task.priority]}`);
  if (task.seriesId) parts.push("wiederkehrend");
  if (isCancelled(task)) parts.push("storniert");
  if (task.done) parts.push("erledigt");
  return parts.join(", ");
}

function renderCalendar() {
  if (!dom.calendarView) return;
  const days = calendarRange();
  const byDay = tasksInRange(days[0], days[days.length - 1]);
  byDay.forEach((tasks, day) => byDay.set(day, tasks.filter(visibleTask)));
  const todayKey = isoDate(new Date());
  dom.calendarLabel.textContent = calendarTitle(days);
  dom.calendarKw.textContent = ui.calendarMode === "month" ? "Monat" : `KW ${getISOWeek(parseISODate(days[0]))}`;
  dom.calendarModes.querySelectorAll("[data-cal-mode]").forEach((button) => {
    const active = button.dataset.calMode === ui.calendarMode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  dom.calendarTodayBtn.disabled = days.includes(todayKey) && ui.calendarMode !== "month"
    ? isoDate(ui.anchor) === todayKey || ui.calendarMode === "week"
    : false;

  // Summary of the visible period (in month mode: the month itself).
  const inPeriod = ui.calendarMode === "month"
    ? days.filter((day) => day.slice(0, 7) === isoDate(ui.anchor).slice(0, 7))
    : days;
  const tasks = inPeriod.flatMap((day) => byDay.get(day) || []);
  const fixed = tasks.filter(isFixed);
  const flexible = tasks.filter((task) => !isFixed(task));
  const minutes = (items) => items.reduce((total, task) => total + task.estimate, 0);
  let conflicts = 0;
  inPeriod.forEach((day) => {
    const blocks = (byDay.get(day) || []).filter(isFixed).map((task) => ({ id: task.id, ...blockOf(task) }));
    conflicts += layoutBlocks(blocks).filter((block) => block.conflicts.length).length;
  });
  dom.calendarSummary.innerHTML = `
    <span class="cal-sum is-fixed"><i aria-hidden="true"></i><strong>${fixed.length}</strong> ${plural(fixed.length, "fester Termin", "feste Termine")} · ${formatDuration(minutes(fixed) * 60, "short")}</span>
    <span class="cal-sum is-flexible"><i aria-hidden="true"></i><strong>${flexible.length}</strong> flexibel · ${formatDuration(minutes(flexible) * 60, "short")}</span>
    ${conflicts ? `<span class="cal-sum is-conflict"><strong>${conflicts}</strong> ${plural(conflicts, "Termin überschneidet", "Termine überschneiden")} sich</span>` : ""}
  `;

  dom.calendarBody.innerHTML = ui.calendarMode === "month"
    ? renderCalendarMonth(days, byDay, todayKey)
    : renderCalendarGrid(days, byDay, todayKey);
  dom.calendarBody.dataset.mode = ui.calendarMode;
}

function calendarChip(task, todayKey) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const classes = ["cal-chip", isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : "", isOverdue(task, todayKey) ? "is-overdue" : ""].join(" ");
  return `
    <button type="button" class="${classes}" style="--cat:${category.color}" data-cal-task="${escapeHtml(task.id)}" draggable="true"
      title="${escapeHtml(calendarTaskLabel(task))}${isOverdue(task, todayKey) ? " – überfällig" : ""}" aria-label="${escapeHtml(calendarTaskLabel(task))}${isOverdue(task, todayKey) ? ", überfällig" : ""}">
      <span class="cal-chip-dot" aria-hidden="true"></span>
      <span class="cal-chip-title">${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</span>
      ${priorityMark(task)}
      ${task.seriesId ? '<span class="cal-repeat" aria-hidden="true">↻</span>' : ""}
    </button>`;
}

function renderCalendarGrid(days, byDay, todayKey) {
  const allBlocks = [];
  days.forEach((day) => (byDay.get(day) || []).filter(isFixed).forEach((task) => allBlocks.push(blockOf(task))));
  const range = hourRange(allBlocks);
  const hours = range.end - range.start;
  const totalMinutes = hours * 60;
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const flexibleLimit = ui.calendarMode === "day" ? 12 : 4;

  const head = days.map((day) => {
    const date = parseISODate(day);
    const items = byDay.get(day) || [];
    return `
      <button type="button" class="cal-day-head ${day === todayKey ? "is-today" : ""}" data-cal-goto="${day}" aria-label="${formatDayLong(date)} in der Tagesansicht des Kalenders öffnen">
        <span>${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]}</span><strong>${date.getDate()}</strong>
        <small>${items.filter(isFixed).length} fest · ${items.filter((task) => !isFixed(task)).length} flexibel</small>
      </button>`;
  }).join("");

  const allDay = days.map((day) => {
    const flexible = (byDay.get(day) || []).filter((task) => !isFixed(task));
    const shown = flexible.slice(0, flexibleLimit).map((task) => calendarChip(task, todayKey)).join("");
    const more = flexible.length > flexibleLimit
      ? `<button type="button" class="cal-more" data-cal-goto="${day}">+ ${flexible.length - flexibleLimit} weitere</button>` : "";
    return `<div class="cal-allday" data-cal-drop="${day}" data-cal-flexible aria-label="Flexibel am ${formatDayLong(parseISODate(day))}">${shown}${more}${flexible.length ? "" : '<span class="cal-allday-empty">–</span>'}</div>`;
  }).join("");

  const hourLabels = Array.from({ length: hours }, (_, index) => `<span style="top:${index * HOUR_HEIGHT}px">${String(range.start + index).padStart(2, "0")}:00</span>`).join("");

  const columns = days.map((day) => {
    const fixedTasks = (byDay.get(day) || []).filter(isFixed);
    const layout = new Map(layoutBlocks(fixedTasks.map((task) => ({ id: task.id, ...blockOf(task) }))).map((block) => [block.id, block]));
    const titles = new Map(fixedTasks.map((task) => [task.id, task.title]));
    const events = fixedTasks.map((task) => {
      const block = layout.get(task.id);
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const top = ((block.start - range.start * 60) / totalMinutes) * 100;
      const height = Math.max(((block.end - block.start) / totalMinutes) * 100, (18 / (hours * HOUR_HEIGHT)) * 100);
      const conflict = block.conflicts.length
        ? ` – überschneidet sich mit ${block.conflicts.map((id) => `„${titles.get(id)}“`).join(", ")}` : "";
      const overdue = isOverdue(task, todayKey);
      const classes = ["cal-event", isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : "", overdue ? "is-overdue" : "", conflict ? "has-conflict" : "",
        block.end - block.start <= 30 ? "is-short" : ""].join(" ");
      return `
        <button type="button" class="${classes}" data-cal-task="${escapeHtml(task.id)}" draggable="true"
          style="--cat:${category.color};--cat-ink:${category.ink};top:${top}%;height:${height}%;left:${(block.lane / block.lanes) * 100}%;width:${100 / block.lanes}%"
          title="${escapeHtml(calendarTaskLabel(task))}${overdue ? " – überfällig" : ""}${escapeHtml(conflict)}"
          aria-label="${escapeHtml(calendarTaskLabel(task))}${overdue ? ", überfällig" : ""}${escapeHtml(conflict)}">
          <span class="cal-event-time">${escapeHtml(timeRangeLabel(task))}${task.seriesId ? ' <span aria-hidden="true">↻</span>' : ""}${conflict ? ' <span class="cal-conflict-mark" aria-hidden="true">⚠</span>' : ""}</span>
          <span class="cal-event-title">${priorityMark(task)}${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</span>
        </button>`;
    }).join("");
    const nowLine = day === todayKey && nowMinutes >= range.start * 60 && nowMinutes <= range.end * 60
      ? `<span class="cal-now" style="top:${((nowMinutes - range.start * 60) / totalMinutes) * 100}%" aria-hidden="true"></span>` : "";
    return `<div class="cal-col ${day === todayKey ? "is-today" : ""} ${day < todayKey ? "is-past" : ""}" data-cal-drop="${day}" data-cal-slot
      data-range-start="${range.start}" data-range-end="${range.end}" style="height:${hours * HOUR_HEIGHT}px"
      aria-label="${formatDayLong(parseISODate(day))}: Klick auf eine freie Stelle plant einen festen Termin">${events}${nowLine}</div>`;
  }).join("");

  return `
    <div class="cal-scroll">
      <div class="cal-grid" style="--cols:${days.length}">
        <div class="cal-corner" aria-hidden="true"></div>
        ${head}
        <div class="cal-row-label">Flexibel</div>
        ${allDay}
        <div class="cal-hours" style="height:${hours * HOUR_HEIGHT}px" aria-hidden="true">${hourLabels}</div>
        ${columns}
      </div>
    </div>`;
}

function renderCalendarMonth(days, byDay, todayKey) {
  const month = isoDate(ui.anchor).slice(0, 7);
  const head = WEEKDAYS_SHORT.map((name) => `<span class="cal-month-head">${name}</span>`).join("");
  const cells = days.map((day) => {
    const date = parseISODate(day);
    const all = byDay.get(day) || [];
    const daily = all.filter((task) => !isCancelled(task) && isDailySeries(task));
    const items = all.filter((task) => isCancelled(task) || !isDailySeries(task));
    const dailyLine = daily.length
      ? `<button type="button" class="cal-item is-daily" data-cal-goto="${day}" title="${escapeHtml(daily.map((task) => `${task.time ? `${task.time} ` : ""}${task.title}`).join(", "))}">
          <i aria-hidden="true"></i><span>↻ ${daily.length} täglich</span></button>` : "";
    const shown = items.slice(0, 3).map((task) => {
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const overdue = isOverdue(task, todayKey);
      return `<button type="button" class="cal-item ${isFixed(task) ? "is-fixed" : ""} ${isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : ""} ${overdue ? "is-overdue" : ""}"
        style="--cat:${category.color}" data-cal-task="${escapeHtml(task.id)}" title="${escapeHtml(calendarTaskLabel(task))}${overdue ? " – überfällig" : ""}"
        aria-label="${escapeHtml(calendarTaskLabel(task))}${overdue ? ", überfällig" : ""}">
        ${isFixed(task) ? `<time>${escapeHtml(task.time)}</time>` : '<i aria-hidden="true"></i>'}<span>${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</span>${priorityMark(task)}
      </button>`;
    }).join("");
    const more = items.length > 3 ? `<button type="button" class="cal-more" data-cal-goto="${day}">+ ${items.length - 3} weitere</button>` : "";
    return `
      <div class="cal-cell ${day.slice(0, 7) !== month ? "is-outside" : ""} ${day === todayKey ? "is-today" : ""}" data-cal-drop="${day}">
        <button type="button" class="cal-cell-date" data-cal-goto="${day}" aria-label="${formatDayLong(date)} öffnen, ${all.length} ${plural(all.length, "Eintrag", "Einträge")}">${date.getDate()}</button>
        ${shown}${more}${dailyLine}
      </div>`;
  }).join("");
  return `<div class="cal-month">${head}${cells}</div>`;
}

/** Places a task on a day and optionally a time (drag and drop in the calendar). */
function scheduleTask(taskId, day, time) {
  const task = taskById(taskId);
  if (!task || !isISODate(day)) return false;
  const wantTime = time === undefined ? task.time : time;
  if (task.seriesId) {
    const series = taskSeries(task);
    if (wantTime === null && isClockTime(series.time)) {
      showToast("Ein Termin einer festen Serie bleibt fest. Ändere die Serie, um sie flexibel zu machen.");
      return false;
    }
    if (day !== task.day && !moveOccurrence(task, day)) return false;
    const record = series.repeat.occurrences[task.occurrenceKey] || { done: false, completedAt: null, spent: 0 };
    if (wantTime && wantTime !== series.time) record.time = wantTime;
    else delete record.time;
    series.repeat.occurrences[task.occurrenceKey] = record;
    if (isEmptyOccurrence(record)) delete series.repeat.occurrences[task.occurrenceKey];
  } else {
    if (day !== task.day) Object.assign(task, applyDeferral(task, day, isoDate(new Date())));
    task.time = isClockTime(wantTime) ? wantTime : null;
  }
  state.isDemo = false;
  saveState();
  renderAll();
  const when = isClockTime(wantTime) ? ` um ${wantTime}` : " (flexibel)";
  showToast(`„${task.title}“: ${formatDayLong(parseISODate(day))}${when}.`);
  return true;
}

function slotMinutes(column, clientY, step = 15) {
  const rect = column.getBoundingClientRect();
  const start = Number(column.dataset.rangeStart) * 60;
  const end = Number(column.dataset.rangeEnd) * 60;
  const share = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  return snapMinutes(start + share * (end - start), step);
}

/* --------------------------------------------------------------------------
   Render: week board
   -------------------------------------------------------------------------- */

/** Clock chip of a fixed commitment ("16:30–17:30"); flexible tasks get none. */
function timeChip(task) {
  if (!isFixed(task)) return "";
  const range = timeRangeLabel(task);
  return `<span class="time-chip" title="Feste Uhrzeit – steht unabhängig von der Priorität zu dieser Zeit im Kalender"><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${escapeHtml(range)}</span>`;
}

/** Small "↻ Mo + Fr" badge of a series occurrence; the full rule is in the tooltip. */
function repeatBadge(task, compact = false) {
  const series = taskSeries(task);
  const rule = series && series.repeat;
  if (!rule) return "";
  const window = rule.windowStart ? ` · ${rule.windowStart}–${rule.windowEnd}` : "";
  const full = `${describeRule(rule, series.day)}${rule.windowStart ? `, zwischen ${rule.windowStart} und ${rule.windowEnd}` : ""}${task.moved ? " – dieser Termin wurde verschoben" : ""}`;
  // On narrow week cards only the glyph (plus a legacy window) – the rule is in the tooltip.
  const text = compact ? (rule.windowStart ? `${rule.windowStart}–${rule.windowEnd}` : "") : `${describeRuleShort(rule)}${window}`;
  return `<span class="repeat-badge ${task.moved ? "is-moved" : ""} ${text ? "" : "is-glyph"}" title="${escapeHtml(full)}" aria-label="Wiederkehrend: ${escapeHtml(full)}"><span aria-hidden="true">↻</span>${text ? ` ${escapeHtml(text)}` : ""}</span>`;
}

function saveFoldedDays(days) {
  const normalized = normalizeFoldedDays(days);
  ui.foldedDays = normalized;
  try {
    if (normalized.length) {
      window.localStorage.setItem(LEPORELLO_STORAGE_KEY, JSON.stringify(normalized));
    } else {
      window.localStorage.removeItem(LEPORELLO_STORAGE_KEY);
    }
  } catch (error) { /* local storage may be blocked */ }
  return normalized;
}

function renderWeekFoldControl(dayKeys, today, visibleFolded) {
  if (!dom.weekFoldBtn || !dom.weekFoldLabel) return;
  const past = pastDaysInWeek(dayKeys, today);
  const foldablePast = past.length >= dayKeys.length ? past.slice(0, dayKeys.length - 1) : past;
  const hasOpenPast = foldablePast.some((dayKey) => !visibleFolded.has(dayKey));
  const foldedCount = visibleFolded.size;

  if (!foldablePast.length && !foldedCount) {
    dom.weekFoldBtn.hidden = true;
    return;
  }
  dom.weekFoldBtn.hidden = false;
  dom.weekFoldBtn.classList.toggle("is-folded-active", foldedCount > 0);
  if (hasOpenPast) {
    dom.weekFoldLabel.textContent = "Vergangene falten";
    dom.weekFoldBtn.title = "Vergangene Tage dieser Woche falten (F) · Shift+F öffnet alle";
  } else {
    dom.weekFoldLabel.textContent = `Alle entfalten (${foldedCount})`;
    dom.weekFoldBtn.title = "Gefaltete Tage dieser Woche entfalten (F / Shift+F)";
  }
}

function toggleFoldDayUI(dayKey) {
  if (!isISODate(dayKey)) return;
  const dayKeys = weekDays().map(isoDate);
  const currentCol = dom.board.querySelector(`.day-col[data-day="${dayKey}"]`);
  const focusWasInside = Boolean(currentCol && document.activeElement && currentCol.contains(document.activeElement));
  const next = toggleFoldDay(ui.foldedDays, dayKey, dayKeys);
  saveFoldedDays(next);
  renderBoard();
  if (focusWasInside) {
    const foldBtn = dom.board.querySelector(`.day-fold-btn[data-fold-day="${dayKey}"]`);
    if (foldBtn) foldBtn.focus();
  }
}

function toggleFoldPastUI() {
  const dayKeys = weekDays().map(isoDate);
  const today = isoDate(new Date());
  const activeCol = document.activeElement instanceof HTMLElement
    ? document.activeElement.closest("#board .day-col[data-day]")
    : null;
  const activeDay = activeCol ? activeCol.dataset.day : null;
  const next = toggleFoldPast(ui.foldedDays, dayKeys, today);
  saveFoldedDays(next);
  renderBoard();
  if (activeDay && next.includes(activeDay)) {
    const foldBtn = dom.board.querySelector(`.day-fold-btn[data-fold-day="${activeDay}"]`);
    if (foldBtn) foldBtn.focus();
  }
}

function unfoldWeekUI() {
  const dayKeys = weekDays().map(isoDate);
  saveFoldedDays(unfoldWeek(ui.foldedDays, dayKeys));
  renderBoard();
}

function adjustTaskEstimateStep(taskId, deltaMinutes) {
  const task = taskById(taskId);
  if (!task || !isOpen(task) || task.seriesId) return;
  const previousEstimate = task.estimate;
  const nextEstimate = clampEstimateStep(previousEstimate, deltaMinutes);
  if (nextEstimate === previousEstimate) return;
  task.estimate = nextEstimate;
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`Schätzung auf ${formatDuration(nextEstimate * 60, "short")} angepasst.`, {
    label: "Rückgängig",
    duration: 5000,
    action: () => {
      const current = taskById(taskId);
      if (!current || !isOpen(current)) return;
      current.estimate = previousEstimate;
      saveState();
      renderAll();
    },
  });
}

function taskCardMarkup(task, index, today = isoDate(new Date())) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const seconds = getTaskSeconds(task);
  const isActive = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const actual = (seconds > 0 || isActive) && isOpen(task)
    ? `<span class="task-actual ${isActive ? "is-live" : ""}" data-task-elapsed="${escapeHtml(task.id)}" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
    : (seconds > 0 && isSettled(task)
      ? `<span class="task-actual" title="Erfasste Fokuszeit">${formatTracked(seconds)}</span>`
      : "");

  const notePreview = task.notes && task.notes.trim()
    ? `<p class="task-note-preview">${richNote(task.notes.trim())}</p>`
    : "";
  const canStep = isOpen(task) && !task.seriesId;
  const canFocus = isOpen(task) && isFocusable(task, today);
  const zoomActions = (canStep || canFocus)
    ? `<div class="task-zoom-actions">
        ${canStep ? `<button type="button" class="task-step-btn" data-step-estimate="${escapeHtml(task.id)}" data-step-delta="-15" aria-label="Schätzung um 15 Minuten verringern" title="−15 Min">−15m</button>
        <button type="button" class="task-step-btn" data-step-estimate="${escapeHtml(task.id)}" data-step-delta="15" aria-label="Schätzung um 15 Minuten erhöhen" title="+15 Min">+15m</button>` : ""}
        ${canFocus ? `<button type="button" class="task-focus-btn" data-quick-focus="${escapeHtml(task.id)}" aria-label="Fokus-Timer für ${escapeHtml(task.title)} starten" title="Fokus starten">Fokus</button>` : ""}
      </div>`
    : "";

  return `
    <article
      class="task-card ${isFixed(task) ? "is-fixed" : ""} ${isCancelled(task) ? "is-cancelled" : task.done ? "is-done" : ""} ${ui.justDoneId === task.id ? "is-just-done" : ""} ${ui.justMovedId === task.id ? "is-just-moved" : ""}"
      style="--cat:${category.color};--cat-ink:${category.ink};--i:${index}"
      data-priority="${task.priority}"
      data-task-id="${escapeHtml(task.id)}"
      tabindex="0"
      draggable="${!isCancelled(task)}"
      aria-label="${isFixed(task) ? `${timeRangeLabel(task)} ` : ""}${escapeHtml(task.title)} – ${isCancelled(task) ? "storniert" : task.done ? "erledigt" : "offen"}, zum Bearbeiten öffnen"
    >
      <div class="task-top">
        <button
          type="button"
          ${isCancelled(task) ? "disabled" : ""}
          class="task-check ${task.done ? "is-checked" : ""}"
          data-check-id="${escapeHtml(task.id)}"
          aria-label="${task.done ? "Als offen markieren" : "Als erledigt markieren"}"
          aria-pressed="${task.done}"
          title="${task.done ? "Wieder öffnen" : "Erledigt"}"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>
        </button>
        <span class="task-cat" title="${escapeHtml(category.label)}"><span class="task-cat-dot" aria-hidden="true"></span><span>${escapeHtml(category.label)}</span></span>
        ${isOpen(task) ? `<button type="button" class="task-move" data-move-id="${escapeHtml(task.id)}" aria-label="Aufgabe verschieben" title="Verschieben (M)" aria-keyshortcuts="M">
          <svg class="icon" aria-hidden="true"><use href="#i-move"/></svg>
        </button>` : ""}
        <button type="button" class="task-clone" data-clone-id="${escapeHtml(task.id)}" aria-label="Aufgabe duplizieren" title="Duplizieren">
          <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
        </button>
      </div>
      <h3 class="task-title">${isFixed(task) ? `<time class="task-time" title="Feste Uhrzeit ${timeRangeLabel(task)}">${escapeHtml(task.time)}</time> ` : ""}${renderIcon(task.icon)}${escapeHtml(task.title)}${isCancelled(task) ? " · storniert" : ""}</h3>
      ${notePreview}
      <div class="task-meta">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>${formatDuration(task.estimate * 60, "short")}</span>
        ${actual}
        ${wandererBadge(task, true)}
        ${priorityMark(task, "task-priority")}
      </div>
      ${task.seriesId || task.goalId || task.ideaId ? `<div class="series-context">${task.seriesId ? repeatBadge(task, !task.goalId && !task.ideaId) : ""}${goalBadgeMarkup(task, true)}</div>` : ""}
      ${zoomActions}
    </article>
  `;
}

function renderBoard() {
  // Reading scrollLeft forces a layout; a hidden board has no scroll position to keep.
  const visible = !dom.weekView.hidden;
  const previousScroll = visible ? dom.board.scrollLeft : 0;
  const days = weekDays();
  const dayKeys = days.map(isoDate);
  const today = isoDate(new Date());
  const ctx = getPlanningContext();
  const visibleFolded = new Set(visibleFoldedDays(ui.foldedDays, dayKeys));
  const { template, foldedCount } = boardGridTemplate(dayKeys, visibleFolded);
  dom.board.classList.toggle("has-folded-cols", foldedCount > 0);
  if (foldedCount > 0) {
    dom.board.style.setProperty("--leporello-cols", template);
  } else {
    dom.board.style.removeProperty("--leporello-cols");
  }
  renderWeekFoldControl(dayKeys, today, visibleFolded);

  dom.board.innerHTML = days.map((day) => {
    const dayKey = isoDate(day);
    const isFolded = visibleFolded.has(dayKey);
    const visibleTasks = tasksForDay(dayKey).filter(visibleTask);
    const dayTasks = visibleTasks.filter((task) => !isCancelled(task));
    const doneCount = dayTasks.filter((task) => task.done).length;
    const estimateSeconds = dayTasks.reduce((total, task) => total + (task.estimate * 60), 0);
    const progress = dayTasks.length ? Math.round((doneCount / dayTasks.length) * 100) : 0;
    const isToday = dayKey === today;
    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
    const dayName = WEEKDAYS_SHORT[(day.getDay() + 6) % 7];
    const summary = dayTasks.length
      ? `${doneCount}/${dayTasks.length} · ${formatDuration(estimateSeconds, "short")}`
      : "frei";
    const foldCountText = dayTasks.length ? `${doneCount}/${dayTasks.length}` : "–";
    const load = dayLoadSummary(ctx, dayKey);
    const loadPct = load.state === "past" || load.state === "free" ? 0 : clamp(Math.round(load.ratio * 100), 10, 100);
    const loadTitle = load.state === "over"
      ? `Auslastung: voll (${formatDuration(load.loadMinutes * 60, "short")} offen)`
      : (load.state === "tight"
        ? `Auslastung: knapp (${formatDuration(load.loadMinutes * 60, "short")} offen)`
        : (load.openCount ? `Auslastung: passt (${formatDuration(load.loadMinutes * 60, "short")} offen)` : "Noch frei"));

    const cards = visibleTasks.map((task, index) => taskCardMarkup(task, index, today)).join("");
    const empty = !visibleTasks.length
      ? `<div class="day-empty"><span>Nichts geplant</span><small>Platz für etwas Neues</small></div>`
      : "";

    return `
      <section class="day-col ${isToday ? "is-today" : ""} ${isWeekend ? "is-weekend" : ""} ${isFolded ? "is-folded" : ""}" data-day="${dayKey}" data-load-state="${load.state}" aria-label="${formatDayLong(day)}">
        <header class="day-head">
          <div class="day-label">
            <span class="day-name">${dayName}</span>
            <span class="day-date">${day.getDate()}</span>
          </div>
          <span class="day-summary" title="${doneCount} von ${dayTasks.length} erledigt">${summary}</span>
          <button type="button" class="day-fold-btn" data-fold-day="${dayKey}" aria-expanded="${!isFolded}" aria-label="${isFolded ? "Tag entfalten" : "Tag falten"}: ${formatDayLong(day)}" title="${isFolded ? "Tag entfalten" : "Tag falten"}">
            <svg class="icon" aria-hidden="true"><use href="${isFolded ? "#i-chevron-right" : "#i-chevron-left"}"/></svg>
          </button>
          <button type="button" class="day-add" data-add-day="${dayKey}" aria-label="Aufgabe am ${formatDayLong(day)} hinzufügen" title="Aufgabe hinzufügen"${isFolded ? " hidden" : ""}>
            <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          </button>
        </header>
        <div class="day-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
        <div class="day-load-gauge is-${load.state}" title="${escapeHtml(loadTitle)}" aria-hidden="true"><span style="width:${loadPct}%"></span></div>
        <p class="day-drop-badge" aria-hidden="true" hidden></p>
        ${isFolded ? `<div class="day-fold-spine" aria-hidden="true"><span class="day-fold-count">${foldCountText}</span></div>` : ""}
        <div class="task-list"${isFolded ? " hidden" : ""}>${cards}${empty}</div>
        <button type="button" class="add-task" data-add-day="${dayKey}"${isFolded ? " hidden" : ""}>
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          Aufgabe
        </button>
      </section>
    `;
  }).join("");

  if (visible) dom.board.scrollLeft = previousScroll;
}

/* --------------------------------------------------------------------------
   Wochenfahrplan ("Woche durchplanen")
   -------------------------------------------------------------------------- */

let lastWeekPlanMoves = [];

function renderWeekPlanDialog() {
  if (!dom.weekPlanDialog || !dom.weekPlanList || !dom.weekPlanEmpty) return;
  const days = weekDays().map(isoDate);
  const todayKey = isoDate(new Date());
  const plan = buildWeekPlan({
    tasks: state.tasks || [],
    weekDays: days,
    todayKey,
    planningContext: getPlanningContext(),
  });
  lastWeekPlanMoves = plan.moves;

  if (dom.weekPlanIntro) {
    dom.weekPlanIntro.textContent = plan.totalFlexible === 0
      ? "Keine offenen flexiblen Einzelaufgaben in dieser Woche."
      : `${plan.moves.length} ${plural(plan.moves.length, "Vorschlag", "Vorschläge")} zur Umplanung (${plan.keptCount} ${plural(plan.keptCount, "Aufgabe bleibt", "Aufgaben bleiben")} wie geplant). Es ändert sich nur der Tag – keine feste Uhrzeit.`;
  }

  dom.weekPlanList.innerHTML = plan.moves.map(({ task, fromDay, toDay, needMinutes, reason }) => {
    const cat = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    return `
      <li class="pool-item" data-weekplan-row="${escapeHtml(task.id)}">
        <span class="triage-dot" style="--cat:${cat.color};--cat-ink:${cat.ink}" aria-hidden="true">${categoryIcon(task.category)}</span>
        <div class="pool-copy">
          <strong>${escapeHtml(task.title)}</strong>
          <small>${escapeHtml(formatDayShort(parseISODate(fromDay)))} → ${escapeHtml(formatDayShort(parseISODate(toDay)))} · ≈ ${escapeHtml(formatDuration(needMinutes * 60, "short"))} · ${escapeHtml(reason)}</small>
        </div>
        <div class="pool-actions">
          <button type="button" class="triage-btn is-primary" data-weekplan-apply="${escapeHtml(task.id)}" data-target-day="${escapeHtml(toDay)}">Übernehmen</button>
        </div>
      </li>`;
  }).join("");

  if (dom.weekPlanUnplaced) {
    if (plan.unplaced.length) {
      dom.weekPlanUnplaced.hidden = false;
      dom.weekPlanUnplaced.innerHTML = `<p class="week-plan-unplaced-title">Passt in dieser Woche nicht vollständig:</p><ul>${plan.unplaced.map((entry) => `<li><strong>${escapeHtml(entry.task.title)}</strong> · ≈ ${escapeHtml(formatDuration(entry.needMinutes * 60, "short"))} — ${escapeHtml(entry.reason)}</li>`).join("")}</ul>`;
    } else {
      dom.weekPlanUnplaced.hidden = true;
      dom.weekPlanUnplaced.innerHTML = "";
    }
  }

  dom.weekPlanEmpty.hidden = plan.moves.length > 0 || plan.unplaced.length > 0;
  if (dom.applyAllWeekPlanBtn) {
    dom.applyAllWeekPlanBtn.hidden = plan.moves.length === 0;
    dom.applyAllWeekPlanBtn.textContent = plan.moves.length > 1
      ? `Alle übernehmen (${plan.moves.length})`
      : "Übernehmen";
  }
}

function openWeekPlanDialog() {
  if (!dom.weekPlanDialog) return;
  renderWeekPlanDialog();
  if (!dom.weekPlanDialog.open) dom.weekPlanDialog.showModal();
  document.body.classList.add("modal-open");
}

function closeWeekPlanDialog() {
  if (dom.weekPlanDialog && dom.weekPlanDialog.open) dom.weekPlanDialog.close();
  document.body.classList.remove("modal-open");
}

if (dom.weekPlanBtn) {
  dom.weekPlanBtn.addEventListener("click", openWeekPlanDialog);
}
if (dom.weekPlanDialog) {
  dom.weekPlanDialog.querySelectorAll("[data-close-week-plan]").forEach((btn) => btn.addEventListener("click", closeWeekPlanDialog));
  dom.weekPlanDialog.addEventListener("close", () => document.body.classList.remove("modal-open"));
}
if (dom.weekPlanList) {
  dom.weekPlanList.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-weekplan-apply]");
    if (!btn) return;
    const taskId = btn.dataset.weekplanApply;
    const targetDay = btn.dataset.targetDay;
    const task = taskById(taskId);
    if (!task || !isISODate(targetDay)) return;
    const prevDay = task.day;
    task.day = targetDay;
    state.isDemo = false;
    saveState();
    renderAll();
    renderWeekPlanDialog();
    showToast(`„${task.title}“ auf ${formatDayShort(parseISODate(targetDay))} gelegt.`, {
      label: "Rückgängig",
      action: () => {
        const target = taskById(taskId);
        if (!target) return;
        target.day = prevDay;
        saveState();
        renderAll();
      },
    });
  });
}
if (dom.applyAllWeekPlanBtn) {
  dom.applyAllWeekPlanBtn.addEventListener("click", () => {
    if (!lastWeekPlanMoves.length) return;
    const snapshots = lastWeekPlanMoves.map(({ task, fromDay }) => ({ id: task.id, prevDay: fromDay }));
    lastWeekPlanMoves.forEach(({ task, toDay }) => {
      const target = taskById(task.id);
      if (target) target.day = toDay;
    });
    state.isDemo = false;
    saveState();
    closeWeekPlanDialog();
    renderAll();
    showToast(`${snapshots.length} ${plural(snapshots.length, "Aufgabe", "Aufgaben")} nach Wochenfahrplan eingeplant.`, {
      label: "Rückgängig",
      action: () => {
        snapshots.forEach(({ id, prevDay }) => {
          const target = taskById(id);
          if (target) target.day = prevDay;
        });
        saveState();
        renderAll();
      },
    });
  });
}


/* --------------------------------------------------------------------------
   Render: Wochen-Wetter (forecast from the personal estimation factor)
   -------------------------------------------------------------------------- */

const FORECAST_GLYPHS = {
  clear: "#i-sun",
  mixed: "#i-cloud",
  storm: "#i-storm",
  learning: "#i-sprout",
  plain: "#i-cloud",
  free: "#i-sun",
  past: "#i-chart",
};

const FORECAST_WEATHER_LABELS = { clear: "Heiter", mixed: "Wechselhaft", storm: "Stürmisch" };
const FORECAST_DAY_LABELS = { past: "—", free: "frei", ok: "passt", tight: "knapp", over: "voll" };
const FORECAST_DAY_DESCRIPTIONS = {
  past: "vorbei",
  free: "nichts offen",
  ok: "passt in einen guten Tag",
  tight: "wird knapp",
  over: "überbucht",
  unknown: "noch keine Kapazität bekannt",
};
function formatFactor(factor) {
  return `×${factor.toFixed(1).replace(".", ",")}`;
}

function formatRange(low, high) {
  const lowText = formatDuration(low, "long");
  const highText = formatDuration(high, "long");
  return lowText === highText ? lowText : `${lowText} bis ${highText}`;
}

function leftoverTasks() {
  if (!isCurrentWeek()) return [];
  return collectLeftovers(state.tasks, isoDate(new Date()));
}

function currentForecast() {
  const days = weekDays().map(isoDate);
  const todayKey = isoDate(new Date());
  const cached = ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey ? ui.planContext : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const capacity = cached ? cached.capacity : dailyCapacity(state.tasks, todayKey, state.sessions);
  const openByDay = {};
  days.forEach((day) => {
    openByDay[day] = tasksForDay(day)
      .filter((task) => isOpen(task))
      .map((task) => ({ id: task.id, category: task.category, estimate: task.estimate, spent: Number(task.spent) || 0 }));
  });
  return { calibration, capacity, forecast: forecastWeek({ days, openByDay, todayKey, calibration, capacity }) };
}

function forecastHeadline(forecast, calibration, capacity) {
  const planned = formatDuration(forecast.plannedSeconds, "long");
  if (forecast.status === "past") {
    return {
      glyph: "past",
      title: "Woche vorbei.",
      text: calibration.ready
        ? `Im Schnitt brauchst du ${formatFactor(calibration.globalFactor)} deiner Schätzung – gelernt aus ${calibration.sampleCount} erledigten Aufgaben mit Fokuszeit.`
        : "Für eine Prognose sammelt woche. noch erfasste Fokuszeiten.",
    };
  }
  if (forecast.status === "empty") {
    return { glyph: "free", title: "Freie Bahn.", text: "Für den Rest dieser Woche ist nichts mehr offen." };
  }
  if (forecast.status === "learning") {
    const missing = Math.max(1, forecast.minSamples - forecast.sampleCount);
    return {
      glyph: "learning",
      title: "Prognose lernt noch.",
      text: `Offen sind ${planned} geplant. Noch ${missing} ${plural(missing, "erledigte Aufgabe", "erledigte Aufgaben")} mit Fokus-Timer, dann kennt woche. dein Zeitgefühl.`,
    };
  }

  const realistic = formatRange(forecast.p50, forecast.p85);
  if (forecast.probability === null) {
    return {
      glyph: "plain",
      title: `Realistisch: ${formatDuration(forecast.p50, "long")}.`,
      text: `Geplant sind ${planned}, nach deinem Zeitgefühl eher ${realistic}. Für eine Wahrscheinlichkeit braucht woche. noch ein paar abgeschlossene Tage.`,
    };
  }

  // A forecast from a handful of personal samples is never certain: cap the wording.
  const rawPercent = Math.round(forecast.probability * 100);
  let percent = `${rawPercent} %`;
  if (rawPercent > 95) percent = "über 95 %";
  else if (rawPercent < 5) percent = "unter 5 %";
  const overDays = forecast.days.filter((item) => item.state === "over")
    .map((item) => WEEKDAYS_LONG[(parseISODate(item.day).getDay() + 6) % 7]);
  const overText = overDays.length
    ? ` ${overDays.join(" und ")} ${plural(overDays.length, "ist", "sind")} überbucht.`
    : "";
  return {
    glyph: forecast.weather,
    title: `${FORECAST_WEATHER_LABELS[forecast.weather]} – ${percent}.`,
    text: `${percent.charAt(0).toUpperCase()}${percent.slice(1)} Chance, dass dein Plan aufgeht: ${planned} geplant, realistisch eher ${realistic}. An guten Tagen schaffst du ~${formatDuration(capacity.seconds, "long")}.${overText}`,
  };
}

function renderForecastDays(forecast) {
  const scale = Math.max(
    forecast.capacitySeconds || 0,
    ...forecast.days.map((item) => item.p85),
    1,
  );
  dom.forecastDays.innerHTML = forecast.days.map((item, index) => {
    const date = parseISODate(item.day);
    const load = item.state === "past" ? 0 : clamp((item.p50 / scale) * 100, item.count ? 6 : 0, 100);
    const label = item.state === "unknown" ? formatDuration(item.p50, "short") : FORECAST_DAY_LABELS[item.state];
    const detail = item.count
      ? `${item.count} offen, realistisch ${formatRange(item.p50, item.p85)}`
      : FORECAST_DAY_DESCRIPTIONS[item.state];
    return `
      <li class="forecast-day is-${item.state}" data-forecast-day="${item.day}" data-state="${item.state}" title="${escapeHtml(`${formatDayLong(date)}: ${detail}`)}">
        <button type="button" class="forecast-day-btn" data-forecast-jump="${item.day}" aria-label="${escapeHtml(`${formatDayLong(date)}: ${FORECAST_DAY_DESCRIPTIONS[item.state]}${item.count ? `, ${detail}` : ""} – zur Spalte springen`)}">
          <span class="forecast-day-name">${WEEKDAYS_SHORT[index]}</span>
          <span class="forecast-day-track" aria-hidden="true"><i style="height:${load}%"></i></span>
          <small>${escapeHtml(label)}</small>
        </button>
      </li>
    `;
  }).join("");
}

function renderForecastFactors(calibration) {
  if (!calibration.ready) {
    const share = clamp((calibration.sampleCount / calibration.minSamples) * 100, 0, 100);
    dom.forecastFactors.innerHTML = `
      <p class="forecast-side-label">Dein Zeitfaktor</p>
      <p class="forecast-learning"><strong>${calibration.sampleCount} / ${calibration.minSamples}</strong> Aufgaben mit Fokuszeit</p>
      <span class="forecast-learning-track" aria-hidden="true"><i style="width:${share}%"></i></span>
    `;
    return;
  }

  const rows = Object.entries(calibration.categories)
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  const rowMarkup = rows.length
    ? rows.map((row) => {
      const category = CATEGORIES[row.key] || CATEGORIES.sonstiges;
      return `<li style="--cat:${category.color}"><span><i aria-hidden="true"></i>${escapeHtml(category.label)}</span><strong>${formatFactor(row.factor)}</strong></li>`;
    }).join("")
    : "";
  dom.forecastFactors.innerHTML = `
    <p class="forecast-side-label">Dein Zeitfaktor</p>
    <ul class="forecast-factor-list">
      <li class="is-global"><span>Insgesamt</span><strong>${formatFactor(calibration.globalFactor)}</strong></li>
      ${rowMarkup}
    </ul>
  `;
}

function renderForecast() {
  if (!dom.forecastPanel) return;
  const { calibration, capacity, forecast } = currentForecast();
  ui.calibration = calibration;
  ui.forecast = forecast;

  const headline = forecastHeadline(forecast, calibration, capacity);
  dom.forecastPanel.dataset.weather = forecast.weather || forecast.status;
  dom.forecastGlyphUse.setAttribute("href", FORECAST_GLYPHS[headline.glyph] || FORECAST_GLYPHS.plain);
  dom.forecastTitle.textContent = headline.title;
  dom.forecastText.textContent = headline.text;
  renderForecastDays(forecast);
  renderForecastFactors(calibration);

  const leftovers = leftoverTasks();
  dom.forecastLeftover.hidden = leftovers.length === 0;
  if (leftovers.length) {
    const titles = leftovers.slice(0, 2).map((task) => `„${task.title}“`).join(", ");
    const more = leftovers.length > 2 ? ` und ${leftovers.length - 2} weitere` : "";
    dom.forecastLeftoverText.textContent = `${leftovers.length} ${plural(leftovers.length, "Aufgabe", "Aufgaben")} von vergangenen Tagen noch offen: ${titles}${more}.`;
  }
  renderBowWave();
}

/**
 * Renders the Multi-Week Bow-Wave notice inside `#forecastPanel` when the
 * 21-day forward-overflow simulation detects a congestion wave in the current
 * planning horizon, offering up to 2 concrete Wave-Breaker pull-forward actions.
 */
function renderBowWave() {
  if (!dom.bowWaveNotice) return;
  if (!isCurrentWeek()) {
    dom.bowWaveNotice.hidden = true;
    return;
  }
  const context = getPlanningContext();
  const wave = simulateBowWave(context);
  if (!wave.hasWave) {
    dom.bowWaveNotice.hidden = true;
    return;
  }
  const breakers = findWaveBreakers(context, wave, { maxSuggestions: 2 });
  const peakDayLabel = wave.peakDay ? formatDayShort(parseISODate(wave.peakDay)) : "";
  const peakText = formatDuration(wave.peakOverflowMinutes * 60, "short");
  dom.bowWaveSummary.textContent = `Bugwelle voraus: Ab ${formatDayShort(parseISODate(wave.waveStartDay))} staut sich Arbeit über den Rahmen (Spitze ${peakText} am ${peakDayLabel}).`;
  dom.bowWaveActions.innerHTML = breakers.map((item) => `
    <li class="bow-wave-item">
      <span><strong>${escapeHtml(item.task.title)}</strong> (${escapeHtml(formatDuration(item.minutes * 60, "short"))}, bisher ${escapeHtml(formatDayShort(parseISODate(item.fromDay)))})</span>
      <button type="button" class="triage-btn is-primary" data-wave-task="${escapeHtml(item.task.id)}" data-wave-target="${escapeHtml(item.toDay)}">Auf ${escapeHtml(formatDayShort(parseISODate(item.toDay)))} vorziehen</button>
    </li>
  `).join("");
  dom.bowWaveActions.hidden = breakers.length === 0;
  dom.bowWaveNotice.hidden = false;
}

if (dom.bowWaveActions) {
  dom.bowWaveActions.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-wave-task]");
    if (!btn) return;
    const taskId = btn.dataset.waveTask;
    const targetDay = btn.dataset.waveTarget;
    if (!taskId || !isISODate(targetDay)) return;
    const task = taskById(taskId);
    if (!task) return;
    const previousDay = task.day;
    moveTask(taskId, targetDay);
    showToast(`Vorgezogen: „${task.title}“ auf ${formatDayShort(parseISODate(targetDay))}.`, {
      label: "Rückgängig",
      action: () => {
        moveTask(taskId, previousDay);
      },
    });
  });
}

function carryOverLeftovers() {
  const tasks = leftoverTasks();
  if (!tasks.length) return;
  const today = isoDate(new Date());
  const previous = snapshotPlacement(tasks);
  tasks.forEach((task) => Object.assign(task, applyDeferral(task, today, today)));
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`${tasks.length} ${plural(tasks.length, "Aufgabe", "Aufgaben")} auf heute geholt.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      restorePlacement(previous);
      showToast("Aufgaben liegen wieder an ihrem alten Tag.");
    },
  });
}

/* --------------------------------------------------------------------------
   Lückenlotse: the real free gaps between today's fixed commitments and
   which flexible tasks realistically fit into the next one. It suggests;
   picking a suggestion only selects the focus task (the timer stays the
   user's decision). Everything is computed from data that already exists.
   -------------------------------------------------------------------------- */

function loadDayFrame() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(DAY_FRAME_KEY) || "null");
    const frame = normalizeFrame(raw);
    return { start: minutesToTime(frame.start), end: minutesToTime(frame.end) };
  } catch (error) {
    return { ...DEFAULT_FRAME };
  }
}

function saveDayFrame(frame) {
  try { window.localStorage.setItem(DAY_FRAME_KEY, JSON.stringify(frame)); } catch (error) { /* storage may be blocked */ }
}

function minutesNow() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
}

function gapLabel(gap) {
  return `${minutesToTime(gap.start)}–${gap.end >= 1440 ? "24:00" : minutesToTime(gap.end)}`;
}

/** Everything the pilot shows for a day; null for past days. Pure apart from reading state. */
function gapPilotModel(dayKey, tasks) {
  const todayKey = isoDate(new Date());
  if (dayKey < todayKey) return null;
  const isToday = dayKey === todayKey;
  const cached = ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey ? ui.planContext : null;
  const baseFrame = cached ? cached.frame : loadDayFrame();
  const availabilityProfile = loadAvailabilityProfile();
  const availability = resolveDayAvailability(dayKey, availabilityProfile, baseFrame);
  const frame = availability.unavailable ? baseFrame : { start: availability.start, end: availability.end };
  const now = isToday ? (cached ? cached.nowMinutes : minutesNow()) : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const icsEvents = loadIcsEvents();
  const icsBlocks = icsBlocksForDay(dayKey, icsEvents);
  const blocks = [
    ...tasks.filter((task) => isFixed(task) && !isCancelled(task)).map(blockOf),
    ...icsBlocks,
  ];

  // A running timer on a flexible task keeps the user busy until its realistic end.
  const running = state.activeTimer ? taskById(state.activeTimer.taskId) : null;
  const exclude = [];
  if (running && isToday && !isFixed(running)) {
    exclude.push(running.id);
    const left = Math.max(5, neededMinutes({ ...running, spent: getTaskSeconds(running) }, calibration));
    blocks.push({ start: now, end: now + left, title: running.title });
  }

  const gaps = availability.unavailable ? [] : computeGaps({ blocks, frame, now });
  const flexible = tasks.filter((task) => !isFixed(task) && isOpen(task));
  const next = gaps[0] || null;
  const resonance = computeFocusResonance(state.tasks || [], state.sessions || []);
  const suggestions = isToday && next
    ? suggestForGap(next.minutes, flexible, { calibration, exclude }).map((entry) => ({
      ...entry,
      resonance: resonanceForGap(next, entry.task, resonance),
    }))
    : [];
  const balance = dayBalance(gaps, flexible, { calibration, exclude });
  const script = computeDayScript(gaps, flexible, { calibration, exclude });
  const dayBand = availability.unavailable
    ? null
    : buildDayBand({ blocks, gaps, frame, now, tasks: flexible, calibration, exclude });
  const smallest = flexible.filter((task) => !exclude.includes(task.id))
    .reduce((min, task) => Math.min(min, neededMinutes(task, calibration)), Infinity);
  return {
    isToday, frame, baseFrame, availability, availabilityProfile, icsCount: icsEvents.length,
    now, gaps, next, flexible, suggestions, balance, script, dayBand, smallest,
    calibrated: Boolean(calibration.ready), running,
  };
}

function applyPassformEcho(band, selectedGapIdx) {
  if (!dom.dayTaskList) return;
  const rows = dom.dayTaskList.querySelectorAll(".day-task[data-day-task-id]");
  if (!band || selectedGapIdx === null || selectedGapIdx === undefined) {
    rows.forEach((row) => row.classList.remove("is-gap-fit", "is-gap-dim"));
    return;
  }
  const seg = band.segments[selectedGapIdx];
  if (!seg || seg.kind !== "free") {
    rows.forEach((row) => row.classList.remove("is-gap-fit", "is-gap-dim"));
    return;
  }
  const fitSet = new Set(seg.fittingTaskIds || []);
  rows.forEach((row) => {
    const fits = fitSet.has(row.dataset.dayTaskId);
    row.classList.toggle("is-gap-fit", fits);
    row.classList.toggle("is-gap-dim", !fits);
  });
}

function renderGapPilot(dayKey, tasks) {
  if (!dom.gapPilot) return;
  const model = gapPilotModel(dayKey, tasks);
  dom.gapPilot.hidden = !model;
  if (!model) return;
  const { isToday, frame, baseFrame, availability, availabilityProfile, icsCount, now, gaps, next, flexible, suggestions, balance, script, dayBand, smallest, calibrated } = model;
  const free = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
  dom.gapPilotFrameLabel.textContent = availability.unavailable
    ? `Abwesend: ${availability.label}`
    : `Tagesrahmen ${frame.start}–${frame.end}${availability.source === "weekday" ? " (Profil)" : ""}`;
  if (document.activeElement !== dom.dayFrameStart) dom.dayFrameStart.value = baseFrame.start;
  if (document.activeElement !== dom.dayFrameEnd) dom.dayFrameEnd.value = baseFrame.end;
  if (dom.absenceList) {
    dom.absenceList.innerHTML = (availabilityProfile.absences || []).map((ab) => (
      `<li class="gap-absence-item"><span>${escapeHtml(ab.label)} (${escapeHtml(ab.start)}–${escapeHtml(ab.end)})</span><button type="button" class="gap-absence-remove" data-remove-absence="${escapeHtml(ab.id)}" aria-label="Abwesenheit ${escapeHtml(ab.label)} entfernen">×</button></li>`
    )).join("");
  }
  if (dom.icsCountBadge) {
    dom.icsCountBadge.hidden = !icsCount;
    if (icsCount) dom.icsCountBadge.textContent = `${icsCount} ${plural(icsCount, "Termin", "Termine")}`;
  }
  if (dom.icsClearBtn) dom.icsClearBtn.hidden = !icsCount;
  const estimateWord = calibrated ? "realistisch" : "geschätzt";

  if (availability.unavailable) {
    dom.gapPilotTitle.textContent = `Abwesend: ${availability.label}.`;
    dom.gapPilotLead.textContent = "Für diesen Tag ist eine Abwesenheit eingetragen – freie Lücken werden ausgeklammert.";
  } else if (!isToday) {
    dom.gapPilotTitle.textContent = gaps.length
      ? `${formatDuration(free * 60, "long")} frei an diesem Tag.`
      : "An diesem Tag ist kein freies Fenster.";
    dom.gapPilotLead.textContent = gaps.length
      ? `${gaps.length} ${plural(gaps.length, "Lücke", "Lücken")} zwischen den festen Terminen, im Rahmen ${frame.start}–${frame.end}.`
      : `Feste Termine füllen den Rahmen ${frame.start}–${frame.end}.`;
  } else if (!next) {
    dom.gapPilotTitle.textContent = now >= normalizeFrame(frame).end
      ? "Der Tagesrahmen ist vorbei."
      : `Bis ${frame.end} keine freie Lücke mehr.`;
    dom.gapPilotLead.textContent = "Feste Termine belegen den Rest des Tages. Was offen ist, kann morgen weiter.";
  } else {
    const startsNow = next.start <= Math.ceil(now);
    dom.gapPilotTitle.textContent = startsNow
      ? `Jetzt frei bis ${next.end >= 1440 ? "24:00" : minutesToTime(next.end)} · ${formatDuration(next.minutes * 60, "long")}.`
      : `Nächste Lücke ${gapLabel(next)} · ${formatDuration(next.minutes * 60, "long")}.`;
    if (suggestions.length) {
      dom.gapPilotLead.textContent = `Das passt ${startsNow ? "jetzt" : "dann"} hinein (${calibrated ? "realistisch, mit deinem Zeitfaktor" : "nach deiner Schätzung – der Zeitfaktor lernt noch"}):`;
    } else if (flexible.length) {
      dom.gapPilotLead.textContent = Number.isFinite(smallest)
        ? `Keine offene Aufgabe passt ganz hinein – die kleinste braucht ${estimateWord} ≈ ${formatDuration(smallest * 60, "short")}. Zeit für eine Pause oder einen Teil.`
        : "Gut für eine Pause.";
    } else {
      dom.gapPilotLead.textContent = "Keine flexible Aufgabe mehr offen – die Lücke gehört dir.";
    }
  }

  dom.gapPilotSuggestions.innerHTML = suggestions.map(({ task, need, resonance }) => {
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const isFocus = state.focusTaskId === task.id;
    return `
      <li>
        <button type="button" class="gap-suggestion ${isFocus ? "is-selected" : ""}" data-gap-pick="${escapeHtml(task.id)}" style="--cat:${category.color}"
          aria-label="„${escapeHtml(task.title)}“ als Fokusaufgabe wählen, braucht ${estimateWord} etwa ${formatDuration(need * 60, "long")}">
          <span class="gap-suggestion-dot" aria-hidden="true"></span>
          <span class="gap-suggestion-title">${priorityMark(task)}${escapeHtml(task.title)}</span>
          <span class="gap-suggestion-need">≈ ${formatDuration(need * 60, "short")}</span>
          ${resonance && resonance.strong ? `<span class="gap-resonance-badge">${escapeHtml(resonance.reason)}</span>` : ""}
          ${task.nextStep ? `<span class="gap-suggestion-note">weiter bei: ${escapeHtml(task.nextStep)}</span>` : ""}
          ${isWanderer(task) ? `<span class="gap-suggestion-note">${task.deferrals}× gewandert</span>` : ""}
        </button>
      </li>`;
  }).join("");
  dom.gapPilotSuggestions.hidden = !suggestions.length;

  ui.lastDayBand = dayBand;
  if (dom.dayBand) {
    if (!dayBand || !dayBand.segments.length) {
      dom.dayBand.hidden = true;
      dom.dayBand.innerHTML = "";
      applyPassformEcho(null, null);
    } else {
      const selectedIdx = ui.selectedGapIndex;
      const segsHtml = dayBand.segments.map((seg, idx) => {
        const w = Math.max(0.5, seg.widthPct).toFixed(2);
        if (seg.kind === "free") {
          const count = (seg.fittingTaskIds || []).length;
          const active = selectedIdx === idx;
          return `<button type="button" class="day-band-seg is-free day-band-gap ${active ? "is-active" : ""}" data-band-gap="${idx}" style="width:${w}%" aria-pressed="${active}" title="${escapeHtml(seg.label)} · ${seg.minutes} Min frei${count ? ` · ${count} passend` : ""}">${seg.minutes >= 45 ? `<span>${seg.minutes}′</span>` : ""}</button>`;
        }
        return `<span class="day-band-seg is-${seg.kind}" style="width:${w}%" title="${escapeHtml(seg.title || seg.label)} (${escapeHtml(seg.label)})"></span>`;
      }).join("");
      const nowHtml = dayBand.nowPct !== null
        ? `<span class="day-band-now" style="left:${dayBand.nowPct.toFixed(2)}%" aria-hidden="true"></span>`
        : "";
      dom.dayBand.hidden = false;
      dom.dayBand.innerHTML = `<div class="day-band" role="group" aria-label="Tagesband mit Passform-Echo">${segsHtml}${nowHtml}</div>`;
      applyPassformEcho(dayBand, selectedIdx);
    }
  }

  dom.gapPilotGaps.innerHTML = gaps.map((gap, index) => `
    <li class="gap-chip ${index === 0 && isToday ? "is-next" : ""}" title="${formatDuration(gap.minutes * 60, "long")} frei">
      <span>${gapLabel(gap)}</span><small>${formatDuration(gap.minutes * 60, "short")}</small>
    </li>`).join("");
  dom.gapPilotGaps.hidden = !gaps.length;

  if (!flexible.length) {
    dom.gapPilotBalance.textContent = "";
  } else {
    const unfit = balance.unfit.map((entry) => {
      const task = flexible.find((item) => item.id === entry.id);
      return task ? `„${task.title}“ (≈ ${formatDuration(entry.need * 60, "short")})` : null;
    }).filter(Boolean);
    const verdict = balance.overbooked
      ? ` – passt ${isToday ? "heute" : "an diesem Tag"} nicht ganz, ${formatDuration((balance.needMinutes - balance.freeMinutes) * 60, "short")} zu viel.`
      : " – passt.";
    dom.gapPilotBalance.textContent = `Flexibel offen ≈ ${formatDuration(balance.needMinutes * 60, "short")}, frei ≈ ${formatDuration(balance.freeMinutes * 60, "short")}${verdict}`
      + (unfit.length ? ` Keine Lücke ist groß genug für ${unfit.join(", ")} – teilen oder auf einen freieren Tag legen.` : "");
  }
  dom.gapPilotBalance.classList.toggle("is-over", balance.overbooked);
  dom.gapPilot.classList.toggle("is-over", balance.overbooked);

  if (dom.gapDayScript) {
    if (!flexible.length || (!script.entries.length && !script.overflow.length)) {
      dom.gapDayScript.hidden = true;
      dom.gapDayScript.innerHTML = "";
    } else {
      dom.gapDayScript.hidden = false;
      const finishLabel = script.finishMinute !== null ? (script.finishMinute >= 1440 ? "24:00" : minutesToTime(script.finishMinute)) : null;
      const summary = script.overflow.length === 0 && finishLabel
        ? `Tagesdrehbuch · <strong>Feierabend realistisch ${escapeHtml(finishLabel)}</strong>`
        : `Tagesdrehbuch · ${finishLabel ? `bis ${escapeHtml(finishLabel)} verplant · ` : ""}<strong>${script.overflow.length} ${plural(script.overflow.length, "Aufgabe passt", "Aufgaben passen")} ${isToday ? "heute" : "an diesem Tag"} nicht mehr</strong>`;
      const itemsHtml = script.entries.map((entry) => {
        const range = `${minutesToTime(entry.start)}–${entry.end >= 1440 ? "24:00" : minutesToTime(entry.end)}`;
        return `<li><button type="button" class="day-script-pick" data-script-pick="${escapeHtml(entry.task.id)}"><span class="day-script-time">${escapeHtml(range)}</span><span class="day-script-title">${escapeHtml(entry.task.title)}</span><small>≈ ${escapeHtml(formatDuration(entry.need * 60, "short"))}</small></button></li>`;
      }).join("");
      const overflowHtml = script.overflow.map((entry) => (
        `<li class="is-overflow"><span class="day-script-time">offen</span><span class="day-script-title">${escapeHtml(entry.task.title)}</span><small>passt nicht (≈ ${escapeHtml(formatDuration(entry.need * 60, "short"))})</small></li>`
      )).join("");
      dom.gapDayScript.innerHTML = `
        <p class="day-script-summary">${summary}</p>
        <details class="day-script-details">
          <summary>Reihenfolge ansehen (${script.entries.length}${script.overflow.length ? ` + ${script.overflow.length} offen` : ""})</summary>
          <ol class="day-script-list">${itemsHtml}${overflowHtml}</ol>
        </details>`;
    }
  }
}

function pickGapSuggestion(taskId) {
  const task = taskById(taskId);
  if (!task || isSettled(task)) return;
  if (state.activeTimer) {
    showToast("Der Timer läuft noch – erst stoppen, dann die nächste Aufgabe wählen.");
    return;
  }
  if (!guardFocusable(task)) return;
  state.focusTaskId = task.id;
  saveState();
  renderAll();
  dom.dayFocusToggle.focus({ preventScroll: false });
  showToast(`Fokus auf „${task.title}“ – starten mit Enter.`);
}

/* --------------------------------------------------------------------------
   Fristen mit Kipppunkt: from a deadline back to the last day a start still
   works, using only the time a day realistically has (free gaps between fixed
   commitments, capped by the learned daily capacity, minus flexible work
   already planned there). Information only – nothing moves by itself.
   -------------------------------------------------------------------------- */

/** Kipppunkte of all open tasks with a deadline: Map task id -> plan entry. */
function deadlineModel() {
  const todayKey = isoDate(new Date());
  const days = deadlineDays(state.tasks, todayKey);
  const withDeadline = state.tasks.filter((task) => hasDeadline(task) && isOpen(task));
  if (!withDeadline.length) return new Map();

  const calibration = buildCalibration(state.tasks);
  const capacity = dailyCapacity(state.tasks, todayKey, state.sessions);
  const capacityMinutes = capacity ? capacity.seconds / 60 : null;
  const frame = loadDayFrame();
  const usableByDay = new Map();
  if (days.length) {
    const byDay = tasksInRange(days[0], days[days.length - 1]);
    days.forEach((day) => {
      const tasks = byDay.get(day) || [];
      const fixed = tasks.filter((task) => isFixed(task) && isOpen(task));
      const gaps = computeGaps({ blocks: fixed.map(blockOf), frame, now: day === todayKey ? minutesNow() : null });
      const gapMinutes = gaps.reduce((sum, gap) => sum + gap.minutes, 0);
      const fixedMinutes = fixed.reduce((sum, task) => sum + task.estimate, 0);
      // Flexible work already planned that day, except tasks with a deadline: those are being planned here.
      const plannedMinutes = tasks
        .filter((task) => !isFixed(task) && isOpen(task) && !hasDeadline(task))
        .reduce((sum, task) => sum + neededMinutes({ ...task, spent: getTaskSeconds(task) }, calibration), 0);
      usableByDay.set(day, usableMinutes({ gapMinutes, fixedMinutes, plannedMinutes, capacityMinutes }));
    });
  }
  return planDeadlines({
    tasks: withDeadline,
    todayKey,
    usableByDay,
    needOf: (task) => neededMinutes({ ...task, spent: getTaskSeconds(task) }, calibration),
  });
}

function kippText(entry, { short = false } = {}) {
  const todayKey = isoDate(new Date());
  const deadline = formatDayShort(parseISODate(entry.deadline));
  if (entry.status === DEADLINE_STATUS.passed) return `Frist vorbei (${deadline})`;
  if (entry.status === DEADLINE_STATUS.far) return `Frist ${deadline}`;
  if (entry.status === DEADLINE_STATUS.short) {
    return short ? `Frist ${deadline} · reicht nicht mehr` : `Frist ${deadline}: selbst ab heute fehlen ≈ ${formatDuration(entry.shortBy * 60, "short")}`;
  }
  if (entry.status === DEADLINE_STATUS.today) return `Frist ${deadline} · heute anfangen`;
  const kipp = entry.kipp === isoDate(addDays(parseISODate(todayKey), 1)) ? "morgen" : formatDayShort(parseISODate(entry.kipp));
  return `Frist ${deadline} · spätestens ${kipp} anfangen`;
}

/** The quiet line on a task in the day list. */
function deadlineMeta(task) {
  if (!hasDeadline(task) || isSettled(task)) return "";
  const entry = ui.deadlines.get(task.id);
  if (!entry) return "";
  const urgent = needsAttention(entry);
  return `<span class="day-task-deadline ${urgent ? "is-urgent" : ""}" title="Kipppunkt: letzter Tag, an dem ein Start bis zur Frist noch reicht">${escapeHtml(kippText(entry, { short: true }))}</span>`;
}

/** Day view of today: every task whose tipping point is today, tomorrow, or already behind. */
function renderDayDeadlines(dayKey, todayKey) {
  const entries = dayKey === todayKey
    ? Array.from(ui.deadlines.entries())
      .filter(([, entry]) => needsAttention(entry))
      .map(([id, entry]) => ({ ...entry, task: taskById(id) }))
      .filter((entry) => entry.task)
      .sort(compareUrgency)
    : [];
  dom.dayDeadlines.hidden = entries.length === 0;
  if (!entries.length) {
    dom.dayDeadlinesList.innerHTML = "";
    return;
  }
  const capacityKnown = Boolean(ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey
    ? ui.planContext.capacity
    : dailyCapacity(state.tasks, todayKey, state.sessions));
  dom.dayDeadlinesCount.textContent = String(entries.length);
  dom.dayDeadlinesIntro.textContent = `Bei ${entries.length === 1 ? "dieser Aufgabe" : "diesen Aufgaben"} entscheidet sich bald, ob die Frist hält. `
    + (capacityKnown
      ? "Gerechnet mit den freien Lücken zwischen deinen festen Terminen, gedeckelt durch deine übliche Tageskapazität."
      : "Gerechnet mit den freien Lücken zwischen deinen festen Terminen – deine Tageskapazität kennt woche. noch nicht, also eher optimistisch.");
  dom.dayDeadlinesList.innerHTML = entries.map((entry) => {
    const { task } = entry;
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const title = escapeHtml(task.title);
    const id = escapeHtml(task.id);
    const statusClass = {
      [DEADLINE_STATUS.today]: "is-today",
      [DEADLINE_STATUS.short]: "is-short",
      [DEADLINE_STATUS.passed]: "is-passed",
    }[entry.status] || "";
    const free = entry.available !== null && entry.status !== DEADLINE_STATUS.passed
      ? ` · braucht ≈ ${formatDuration(entry.need * 60, "short")}, bis zur Frist frei ≈ ${formatDuration(entry.available * 60, "short")}`
      : "";
    const onToday = task.day === todayKey;
    const action = entry.status === DEADLINE_STATUS.passed
      ? `<button type="button" class="triage-btn" data-deadline-action="open" data-deadline-id="${id}" aria-label="„${title}“ öffnen: Frist oder Tag anpassen">Frist anpassen</button>`
      : (onToday
        ? `<button type="button" class="triage-btn is-primary" data-deadline-action="focus" data-deadline-id="${id}" aria-label="„${title}“ als Fokusaufgabe wählen">Fokus wählen</button>`
        : `<button type="button" class="triage-btn is-primary" data-deadline-action="today" data-deadline-id="${id}" aria-label="„${title}“ auf heute legen und anfangen">Heute anfangen</button>`);
    return `
      <li class="triage-row ${statusClass}" data-deadline-row="${id}">
        <div class="triage-task">
          <span class="triage-dot" style="--cat:${category.color};--cat-ink:${category.ink}" aria-hidden="true">${categoryIcon(task.category)}</span>
          <div class="triage-copy">
            <button type="button" class="triage-open" data-deadline-action="open" data-deadline-id="${id}" aria-label="„${title}“ öffnen" aria-describedby="deadline-meta-${id}"><strong>${title}</strong></button>
            <small id="deadline-meta-${id}"><span class="deadline-kipp">${escapeHtml(kippText(entry))}</span>${escapeHtml(free)}${isISODate(task.day) ? ` · geplant ${escapeHtml(formatDayShort(parseISODate(task.day)))}` : " · ungeplant"}</small>
          </div>
        </div>
        <div class="triage-actions" role="group" aria-label="Aktion für „${title}“">${action}</div>
      </li>`;
  }).join("");
}

function handleDeadlineClick(event) {
  const button = event.target.closest("[data-deadline-action]");
  const row = event.target.closest("[data-deadline-row]");
  if (!button) {
    if (row && !event.target.closest("button, .triage-actions")) openTaskDialog(row.dataset.deadlineRow);
    return;
  }
  const task = taskById(button.dataset.deadlineId);
  if (!task) return;
  const action = button.dataset.deadlineAction;
  if (action === "open") openTaskDialog(task.id, null, { focusDeadline: true });
  else if (action === "today") planTaskForToday(task.id);
  else if (action === "focus") {
    if (state.activeTimer) {
      showToast("Der Timer läuft noch – erst stoppen, dann die nächste Aufgabe wählen.");
      return;
    }
    if (!guardFocusable(task)) return;
    state.focusTaskId = task.id;
    saveState();
    renderAll();
    dom.dayFocusToggle.focus();
    showToast(`Fokus auf „${task.title}“ – starten mit Enter.`);
  }
}

/** Task dialog: fill the optional deadline (single tasks only). */
function fillDeadline(task, cloning = false) {
  dom.taskDeadline.value = task && task.deadline && !cloning ? task.deadline : "";
  dom.taskDeadline.setCustomValidity("");
  dom.taskDeadline.dataset.saved = task && !cloning ? (task.deadline || "") : "";
  syncDeadlineField();
}

function syncDeadlineField() {
  const isSeries = dom.taskRepeat.value !== "none" || ui.editScope === "occurrence";
  dom.deadlineField.hidden = isSeries;
  renderDeadlineHint();
}

function renderDeadlineHint() {
  const value = dom.taskDeadline.value;
  dom.taskDeadlineClear.hidden = !value;
  dom.taskDeadlineHint.classList.remove("is-urgent");
  if (!value) {
    dom.taskDeadlineHint.textContent = "Mit Frist rechnet woche. aus, wann du spätestens anfangen musst.";
    return;
  }
  const entry = ui.editingId && value === dom.taskDeadline.dataset.saved ? ui.deadlines.get(taskSeries(taskById(ui.editingId))?.id) : null;
  if (!entry) {
    dom.taskDeadlineHint.textContent = "Nach dem Speichern rechnet woche. den Kipppunkt aus: den letzten Tag, an dem ein Start noch reicht.";
    return;
  }
  dom.taskDeadlineHint.classList.toggle("is-urgent", needsAttention(entry));
  const texts = {
    [DEADLINE_STATUS.passed]: "Die Frist ist vorbei. Neue Frist setzen oder die Aufgabe loslassen?",
    [DEADLINE_STATUS.far]: "Die Frist ist mehr als drei Wochen entfernt. Den Kipppunkt rechnet woche. ab drei Wochen vorher.",
    [DEADLINE_STATUS.short]: `Selbst ab heute fehlen bis zur Frist ≈ ${formatDuration(entry.shortBy * 60, "short")}. Kleiner machen, Frist klären oder Platz schaffen.`,
    [DEADLINE_STATUS.today]: "Kipppunkt heute: Fängst du später an, reicht die freie Zeit bis zur Frist nicht mehr.",
  };
  dom.taskDeadlineHint.textContent = texts[entry.status]
    || `Kipppunkt ${formatDayLong(parseISODate(entry.kipp))}: bis dahin reicht ein Start. Braucht ≈ ${formatDuration(entry.need * 60, "short")}, bis zur Frist frei ≈ ${formatDuration(entry.available * 60, "short")}.`;
}

/* --------------------------------------------------------------------------
   Weichenstellung: decide every leftover (today, suggested day, done, let go)
   -------------------------------------------------------------------------- */

/** Quiet trace on a card once a task has wandered forward at least three times. */
function wandererBadge(task, compact = false) {
  if (task.seriesId || !isWanderer(task)) return "";
  const text = `${task.deferrals}× gewandert`;
  const detail = `${text}: schon ${task.deferrals}-mal von einem vergangenen Tag weitergeschoben`;
  return `<span class="wander-badge" title="${detail}" aria-label="${detail}">${compact ? `${task.deferrals}×` : text}</span>`;
}

const TRIAGE_REASONS = {
  fits: "passt noch rein",
  lightest: "leichtester Tag",
};

function snapshotPlacement(tasks) {
  return tasks.map((task) => ({
    id: task.id,
    day: task.day,
    time: task.time || null,
    deferrals: Number(task.deferrals) || 0,
  }));
}

/** Undo for moves: only tasks still open and still where we put them go back. */
function restorePlacement(previous, movedTo = null) {
  previous.forEach(({ id, day, time = null, deferrals }) => {
    const task = state.tasks.find((item) => item.id === id);
    if (!task || isSettled(task)) return;
    if (movedTo && movedTo.get(id) !== task.day) return;
    task.day = day;
    task.time = day ? time : null;
    task.deferrals = deferrals;
  });
  saveState();
  renderAll();
}

/** Open tasks (single and series occurrences) for arbitrary days, also outside the shown week. */
function openTasksByDay(days) {
  const result = Object.fromEntries(days.map((day) => [day, []]));
  const sorted = days.slice().sort();
  state.tasks.forEach((task) => {
    if (task.repeat) {
      expandSeries(task, sorted[0], sorted[sorted.length - 1]).forEach(({ key, day }) => {
        const occurrence = createTaskOccurrence(task, key);
        if (!occurrence.done && result[day]) result[day].push(occurrence);
      });
    } else if (isOpen(task) && result[task.day]) {
      result[task.day].push(task);
    }
  });
  return result;
}

function triagePlan(todayKey) {
  const leftovers = collectLeftovers(state.tasks, todayKey);
  if (!leftovers.length) return { leftovers, plan: new Map(), capacitySeconds: null };
  const cached = ui.inRenderPass && ui.planContext && ui.planContext.todayKey === todayKey ? ui.planContext : null;
  const calibration = cached ? cached.calibration : buildCalibration(state.tasks);
  const capacity = cached ? cached.capacity : dailyCapacity(state.tasks, todayKey, state.sessions);
  const capacitySeconds = capacity ? capacity.seconds : null;
  const plan = planLeftovers(leftovers, {
    todayKey,
    openByDay: openTasksByDay(triageHorizon(todayKey)),
    calibration,
    capacitySeconds,
  });
  return { leftovers, plan: new Map(plan.map((entry) => [entry.id, entry])), capacitySeconds };
}

function triageDayLabel(entry) {
  const date = parseISODate(entry.day);
  const day = `${WEEKDAYS_SHORT[(date.getDay() + 6) % 7]} ${date.getDate()}.`;
  return { day, reason: entry.nextWeek ? "neue Woche" : TRIAGE_REASONS[entry.reason] };
}

function isTriageCollapsed() {
  if (typeof ui.triageCollapsed === "boolean") return ui.triageCollapsed;
  try {
    return window.localStorage.getItem(TRIAGE_COLLAPSED_KEY) === "1";
  } catch (error) {
    return Boolean(ui.triageCollapsed);
  }
}

/** Folded: only the head with the count stays, everything else is out of the way. */
function applyTriageCollapsed() {
  const collapsed = isTriageCollapsed();
  dom.dayTriage.classList.toggle("is-collapsed", collapsed);
  dom.dayTriageBody.hidden = collapsed;
  dom.dayTriageToggle.setAttribute("aria-expanded", String(!collapsed));
  dom.dayTriageToggleLabel.textContent = collapsed ? "Ausklappen" : "Einklappen";
  dom.dayTriageToggle.title = collapsed
    ? "Weichenstellung ausklappen: alle liegen gebliebenen Aufgaben zeigen"
    : "Weichenstellung einklappen";
  if (collapsed) dom.dayTriageAllBtn.hidden = true;
}

function toggleTriageCollapsed() {
  const collapsed = !isTriageCollapsed();
  ui.triageCollapsed = collapsed;
  try {
    if (collapsed) window.localStorage.setItem(TRIAGE_COLLAPSED_KEY, "1");
    else window.localStorage.removeItem(TRIAGE_COLLAPSED_KEY);
  } catch (error) {
    // Blocked storage: the choice holds until the page is reloaded.
  }
  renderAll();
  dom.dayTriageToggle.focus();
}

function renderDayTriage(dayKey, todayKey) {
  const { leftovers, plan, capacitySeconds } = dayKey === todayKey
    ? triagePlan(todayKey)
    : { leftovers: [], plan: new Map(), capacitySeconds: null };
  dom.dayTriage.hidden = leftovers.length === 0;
  if (!leftovers.length) {
    dom.dayTriageList.innerHTML = "";
    return;
  }

  const count = `${leftovers.length} ${plural(leftovers.length, "Aufgabe", "Aufgaben")}`;
  dom.dayTriageCount.textContent = String(leftovers.length);
  dom.dayTriageIntro.textContent = `${count} von vergangenen Tagen ${plural(leftovers.length, "wartet", "warten")} auf eine Entscheidung. `
    + (capacitySeconds
      ? `Vorschläge berücksichtigen, was auf den Tagen schon liegt, und deine Tageskapazität von ${formatDuration(capacitySeconds, "long")}.`
      : "Vorschläge legen sie auf die Tage, auf denen am wenigsten liegt.");
  dom.dayTriageAllBtn.hidden = leftovers.length < 2 || isTriageCollapsed();
  applyTriageCollapsed();

  const planCtx = getPlanningContext();
  dom.dayTriageList.innerHTML = leftovers.map((task) => {
    const entry = plan.get(task.id);
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const title = escapeHtml(task.title);
    const wanderer = isWanderer(task);
    const age = wanderAgeDays(task, todayKey);
    const label = entry ? triageDayLabel(entry) : null;
    const longDay = entry ? formatDayLong(parseISODate(entry.day)) : "";
    const conflicts = entry && isFixed(task) ? findTimeConflicts(planCtx, task, entry.day) : [];
    const conflictNote = conflicts.length
      ? ` · <span class="triage-conflict">Konflikt am ${escapeHtml(label.day)} mit ${escapeHtml(conflicts[0].title)} (${escapeHtml(conflicts[0].range)})</span>`
      : "";
    return `
      <li class="triage-row ${wanderer ? "is-wanderer" : ""}" data-triage-row="${escapeHtml(task.id)}">
        <div class="triage-task">
          <span class="triage-dot" style="--cat:${category.color};--cat-ink:${category.ink}" aria-hidden="true">${categoryIcon(task.category)}</span>
          <div class="triage-copy">
            <button type="button" class="triage-open" data-triage-action="open" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ öffnen: Details ansehen und bearbeiten" aria-describedby="triage-meta-${escapeHtml(task.id)}" title="Details ansehen und bearbeiten"><strong>${title}</strong></button>
            <small id="triage-meta-${escapeHtml(task.id)}">${formatDayShort(parseISODate(task.day))} · ${formatDuration(task.estimate * 60, "short")} · ${escapeHtml(category.label)}${task.deadline ? ` · ${task.deadline < todayKey ? "Frist vorbei" : `Frist ${formatDayShort(parseISODate(task.deadline))}`}` : ""}${task.nextStep ? ` · weiter bei: ${escapeHtml(task.nextStep)}` : ""}${conflictNote}</small>
            ${wanderer ? `
              <p class="triage-wander">
                <span>${task.deferrals}× gewandert${age > 0 ? `, seit ${age} ${plural(age, "Tag", "Tagen")} unterwegs` : ""}. Vielleicht ist sie zu groß?</span>
                <button type="button" class="triage-link" data-triage-action="shrink" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ kleiner machen: Schätzung ändern">Kleiner machen</button>
              </p>` : ""}
          </div>
        </div>
        <div class="triage-actions" role="group" aria-label="Entscheidung für „${title}“">
          <button type="button" class="triage-btn is-primary" data-triage-action="today" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ auf heute holen">Heute</button>
          ${entry ? `<button type="button" class="triage-btn" data-triage-action="suggest" data-triage-id="${escapeHtml(task.id)}" data-triage-day="${entry.day}" aria-label="„${title}“ auf ${longDay} legen, ${label.reason}" title="${escapeHtml(label.reason)}">${label.day} <small>${escapeHtml(label.reason)}</small></button>` : ""}
          <button type="button" class="triage-btn" data-triage-action="done" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ als erledigt markieren">Erledigt</button>
          <button type="button" class="triage-btn is-quiet" data-triage-action="drop" data-triage-id="${escapeHtml(task.id)}" aria-label="„${title}“ loslassen">Loslassen</button>
        </div>
      </li>
    `;
  }).join("");
}

/** After a decision the keyboard focus stays in the list instead of falling to <body>. */
function focusTriageRow(index) {
  const rows = dom.dayTriageList.querySelectorAll("[data-triage-row]");
  const row = rows[Math.min(index, rows.length - 1)];
  const target = row ? row.querySelector("[data-triage-action='today']") : dom.dayOpenTitle;
  if (target) {
    if (!row) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: !row });
  }
}

function moveLeftover(task, day, message) {
  const today = isoDate(new Date());
  const previous = snapshotPlacement([task]);
  Object.assign(task, applyDeferral(task, day, today));
  state.isDemo = false;
  saveState();
  ui.justMovedId = task.id;
  renderAll();
  ui.justMovedId = null;
  showToast(message, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      restorePlacement(previous, new Map([[task.id, day]]));
      showToast("Aufgabe liegt wieder an ihrem alten Tag.");
    },
  });
}

/**
 * Lets a task go: removed together with its bookings, restorable for a few
 * seconds. Without a confirm dialog because the undo is the safety net.
 */
function letGoTask(task) {
  if (state.activeTimer && state.activeTimer.taskId === task.id) stopTimer({ silent: true });
  const index = state.tasks.indexOf(task);
  const sessions = state.sessions.filter((session) => session.taskId === task.id);
  const wasFocus = state.focusTaskId === task.id;
  state.tasks = state.tasks.filter((item) => item !== task);
  state.sessions = state.sessions.filter((session) => session.taskId !== task.id);
  if (wasFocus) state.focusTaskId = null;
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`„${task.title}“ losgelassen.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      // A deliberate restore: stamped so it also wins against the tombstone in other tabs.
      const now = Date.now();
      if (!taskById(task.id)) state.tasks.splice(Math.min(index, state.tasks.length), 0, markRestored(task, now));
      const known = new Set(state.sessions.map((session) => session.id));
      state.sessions.push(...sessions.filter((session) => !known.has(session.id))
        .map((session) => markRestored(session, now)));
      if (wasFocus && !state.focusTaskId) state.focusTaskId = task.id;
      syncTrackedTime(state);
      saveState();
      renderAll();
      showToast("Aufgabe ist wieder da.");
    },
  });
}

function distributeLeftovers() {
  const today = isoDate(new Date());
  const { leftovers, plan } = triagePlan(today);
  const tasks = leftovers.filter((task) => plan.has(task.id));
  if (!tasks.length) return;
  const previous = snapshotPlacement(tasks);
  const movedTo = new Map();
  tasks.forEach((task) => {
    const { day } = plan.get(task.id);
    Object.assign(task, applyDeferral(task, day, today));
    movedTo.set(task.id, day);
  });
  state.isDemo = false;
  saveState();
  renderAll();
  const days = new Set(movedTo.values()).size;
  showToast(`${tasks.length} ${plural(tasks.length, "Aufgabe", "Aufgaben")} auf ${days} ${plural(days, "Tag", "Tage")} verteilt.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      restorePlacement(previous, movedTo);
      showToast("Aufgaben liegen wieder an ihrem alten Tag.");
    },
  });
  dom.dayOpenTitle.setAttribute("tabindex", "-1");
  dom.dayOpenTitle.focus({ preventScroll: true });
}

function handleTriageClick(event) {
  const button = event.target.closest("[data-triage-action]");
  if (!button) {
    // The whole row opens the details; buttons inside it keep their own action.
    // Selecting text in the row is not a click on the task.
    // The gap between the decision buttons belongs to the decisions, not to the details.
    const row = event.target.closest("[data-triage-row]");
    if (!row || event.target.closest("button, a, input, select, textarea, .triage-actions")) return;
    const selection = window.getSelection ? window.getSelection() : null;
    if (selection && !selection.isCollapsed && row.contains(selection.anchorNode) && String(selection).trim()) return;
    if (taskById(row.dataset.triageRow)) openTaskDialog(row.dataset.triageRow);
    return;
  }
  const task = taskById(button.dataset.triageId);
  if (!task) return;
  const rows = Array.from(dom.dayTriageList.querySelectorAll("[data-triage-row]"));
  const index = rows.findIndex((row) => row.dataset.triageRow === task.id);
  const action = button.dataset.triageAction;
  const today = isoDate(new Date());

  if (action === "today") {
    moveLeftover(task, today, `„${task.title}“ auf heute geholt.`);
  } else if (action === "suggest" && isISODate(button.dataset.triageDay)) {
    const day = button.dataset.triageDay;
    moveLeftover(task, day, `„${task.title}“ auf ${formatDayLong(parseISODate(day))} gelegt.`);
  } else if (action === "done") {
    requestTaskCompletion(task, event);
  } else if (action === "drop") {
    letGoTask(task);
  } else if (action === "shrink") {
    openTaskDialog(task.id, null, { focusEstimate: true });
    return;
  } else if (action === "open") {
    openTaskDialog(task.id);
    return;
  }
  focusTriageRow(Math.max(0, index));
}

function selectedEstimateMinutes() {
  return dom.taskEstimate.value === "custom"
    ? Number(dom.taskEstimateCustom.value)
    : Number(dom.taskEstimate.value);
}

function updateEstimateHint() {
  if (!dom.estimateHint) return;
  const calibration = ui.calibration || buildCalibration(state.tasks);
  const minutes = selectedEstimateMinutes();
  const info = factorFor(calibration, dom.taskCategory.value);
  if (!info || !Number.isInteger(minutes) || minutes < 1 || minutes > 600) {
    dom.estimateHint.hidden = true;
    dom.estimateHint.textContent = "";
    return;
  }

  const category = CATEGORIES[dom.taskCategory.value] || CATEGORIES.sonstiges;
  const subject = info.scope === "category" ? `${category.label}: Du brauchst meist` : "Du brauchst meist";
  const realistic = Math.max(1, Math.round(minutes * info.factor));
  dom.estimateHint.textContent = Math.abs(info.factor - 1) < 0.1
    ? `${info.scope === "category" ? `${category.label}: Deine` : "Deine"} Schätzungen treffen meist genau.`
    : `${subject} ${formatFactor(info.factor)} deiner Schätzung – realistisch ≈ ${formatDuration(realistic * 60, "short")}.`;
  dom.estimateHint.hidden = false;
  renderTaskDialogImpact();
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
  const tasks = weekTasks().filter((task) => !isCancelled(task));
  document.getElementById("reviewCancelled").textContent = `${weekTasks().length - tasks.length} storniert`;
  const doneTasks = tasks.filter((task) => task.done);
  const openCount = tasks.length - doneTasks.length;
  const focusSeconds = weekFocusSeconds();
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

  const weekKeys = weekDays().map(isoDate);
  const trackedPerDay = trackedByDate(weekKeys);
  const dayStats = weekDays().map((day) => {
    const dayKey = isoDate(day);
    const items = tasks.filter((task) => task.day === dayKey);
    return {
      day,
      planned: items.reduce((sum, task) => sum + (task.estimate * 60), 0),
      actual: trackedPerDay.get(dayKey) || 0,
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
      focus: trackedOn(weekKeys, (entry) => entryCategory(entry.taskId) === key),
    };
  }).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);

  if (categoryStats.length) {
    dom.categoryList.innerHTML = categoryStats.map((item) => {
      const width = tasks.length ? (item.count / tasks.length) * 100 : 0;
      const detail = `${item.count} ${plural(item.count, "Aufgabe", "Aufgaben")}${item.focus > 0 ? ` · ${formatDuration(item.focus, "long")} Fokus` : ""}`;
      return `
        <div class="category-row" style="--cat:${item.category.color}" title="${escapeHtml(detail)}">
          <div class="category-row-head">
            <span class="category-dot" aria-hidden="true">${categoryIcon(item.key)}</span>
            <span>${escapeHtml(item.category.label)}</span>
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
          <button type="button" class="completed-body completed-open" data-completed-open="${escapeHtml(task.id)}" title="Aufgabe ansehen">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${escapeHtml(category.label)} · ${formatDayShort(parseISODate(task.day))}</span>
          </button>
          ${seconds > 0
    ? `<span class="completed-time">${formatDuration(seconds, "short")}</span>`
    : `<button type="button" class="log-time-link" data-log-time-id="${escapeHtml(task.id)}" title="Tatsächlich aufgewendete Zeit eintragen">Zeit eintragen</button>`}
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

  // Bookings are listed by the day they were worked, not by the task's plan day.
  const weekKeySet = new Set(weekKeys);
  const sessions = state.sessions
    .filter((session) => weekKeySet.has(session.date))
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || (Date.parse(b.endedAt) || 0) - (Date.parse(a.endedAt) || 0));

  dom.sessionCount.textContent = String(sessions.length);
  if (sessions.length) {
    dom.sessionList.innerHTML = sessions.map((session) => {
      const task = taskById(session.taskId);
      if (!task) return "";
      const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
      const manual = session.source === "manual";
      return `
        <button type="button" class="session-item" data-session-task-id="${escapeHtml(task.id)}" title="Aufgabe öffnen und Buchungen bearbeiten">
          <span class="session-icon ${manual ? "is-manual" : ""}" aria-hidden="true"><svg class="icon"><use href="${manual ? "#i-pen" : "#i-play"}"/></svg></span>
          <span class="session-body">
            <strong>${escapeHtml(task.title)}</strong>
            <span>${escapeHtml(category.label)} · ${formatDayShort(parseISODate(session.date))} · ${manual ? "nachgetragen" : "Timer"}${session.note ? ` · ${escapeHtml(session.note)}` : ""}</span>
          </span>
          <span class="session-duration">${formatDuration(session.seconds, "short")}</span>
        </button>
      `;
    }).join("");
  } else {
    dom.sessionList.innerHTML = `
      <div class="list-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>
        <span>Noch keine Zeit gebucht</span>
        <small>Starte den Timer oder trage Zeit direkt in einer Aufgabe ein.</small>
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
  if (ui.view === "calendar") {
    document.title = `Kalender · ${dom.calendarLabel ? dom.calendarLabel.textContent : ""} — woche.`;
    return;
  }
  if (ui.view === "ideas") {
    document.title = "Ideen — woche.";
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
  syncOvertime(task, percent);
  dom.focusClock.textContent = formatClock(seconds);
  dom.focusProgressText.textContent = `${Math.floor(seconds / 60)} von ${task.estimate} Min`;
  dom.focusProgressPct.textContent = `${Math.round(percent)} %`;
  dom.focusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  dom.focusMetric.textContent = formatDuration(weekFocusSeconds(), "short");

  // The day view's focus panel and list tick as well.
  const dayTask = dom.dayView.hidden ? null : getFocusTask();
  if (dayTask && dayTask.id === task.id) {
    dom.dayFocusClock.textContent = formatClock(seconds);
    dom.dayFocusProgressText.textContent = `${Math.floor(seconds / 60)} von ${task.estimate} Min`;
    dom.dayFocusProgressPct.textContent = `${Math.round(percent)} %`;
    dom.dayFocusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  }
  dom.dayTaskList.querySelectorAll("[data-day-elapsed]").forEach((element) => {
    if (element.getAttribute("data-day-elapsed") === task.id) element.textContent = formatTracked(seconds);
  });

  const liveElapsed = dom.board.querySelectorAll("[data-task-elapsed]");
  liveElapsed.forEach((element) => {
    if (element.getAttribute("data-task-elapsed") === task.id) {
      element.textContent = formatTracked(seconds);
      element.classList.add("is-live");
    }
  });

  if (dom.completeTaskDialog && dom.completeTaskDialog.open) {
    updateCompleteDialogTimerStatus();
  }

  document.title = `${formatClock(seconds)} · ${task.title} — woche.`;
}

/** Marks both focus panels once the running task exceeds its estimate. Display only. */
function syncOvertime(task, percent) {
  const overtime = Boolean(task && state.activeTimer && state.activeTimer.taskId === task.id && percent >= 100);
  dom.focusPanel.classList.toggle("is-overtime", overtime);
  dom.dayFocusPanel.classList.toggle("is-overtime", overtime);
  if (!task || !state.activeTimer) {
    ui.overtimeNotifiedFor = null;
    return;
  }
  // Only announce a crossing witnessed in this session, never on reload.
  if (!overtime) {
    ui.overtimeNotifiedFor = `below:${task.id}`;
  } else if (ui.overtimeNotifiedFor === `below:${task.id}`) {
    ui.overtimeNotifiedFor = task.id;
    showToast(`Geschätzte Zeit für „${task.title}“ erreicht.`, {
      label: "Erledigt",
      duration: 8000,
      action: () => {
        const current = taskById(task.id);
        if (current && isOpen(current)) requestTaskCompletion(current);
      },
    });
  }
}

const FIELD_LABELS = registryConflictLabels([TASK_FIELD_REGISTRY, IDEA_FIELD_REGISTRY, SESSION_FIELD_REGISTRY]);

const COLLECTION_NOUNS = { tasks: "Aufgabe", sessions: "Zeitbuchung", ideas: "Idee", categoryDefinitions: "Kategorie" };

function recordTitle(record) {
  return record && (record.title || record.note) ? `„${record.title || record.note}“` : "Ein Eintrag";
}

/** Brings a record back that another tab or browser deleted, on explicit request only. */
function restoreDeletedRecord(collection, record) {
  const list = state[collection];
  if (!Array.isArray(list) || list.some((item) => item.id === record.id)) return;
  list.push(markRestored(clone(record), Date.now()));
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`${recordTitle(record)} ist wiederhergestellt.`);
}

/**
 * Tells the user about merges that cost them something: a field another tab
 * changed at the same time (the newer value wins), or a record deleted
 * elsewhere after it was changed here (the deletion wins, restoring is offered).
 */
function reportMergeConflicts(conflicts) {
  if (!conflicts || !conflicts.length) return;
  const deleted = conflicts.find((conflict) => conflict.deleted);
  if (deleted) {
    const noun = COLLECTION_NOUNS[deleted.collection] || "Eintrag";
    showToast(`${recordTitle(deleted.record)} (${noun}) wurde an anderer Stelle gelöscht. Deine Änderung daran ist nicht gespeichert.`, {
      label: "Wiederherstellen",
      duration: 10000,
      action: () => restoreDeletedRecord(deleted.collection, deleted.record),
    });
    return;
  }
  const lost = conflicts.filter((conflict) => conflict.keptSide === "remote");
  if (!lost.length) return;
  const fields = [...new Set(lost.map((conflict) => FIELD_LABELS[conflict.field] || conflict.field))].join(", ");
  showToast(`Gleichzeitig an anderer Stelle geändert (${fields}): Die neuere Fassung gilt.`, { duration: 8000 });
}

/**
 * The toast is a manual popover: showing it again moves it into the top layer
 * above any open modal (e.g. the Zielcockpit), so "Rückgängig" stays clickable.
 */
function raiseToast() {
  // A modal dialog makes everything outside it inert, top layer included:
  // the toast therefore moves into the topmost open dialog while one is open.
  const host = topOpenDialog() || document.body;
  if (dom.toast.parentElement !== host) host.appendChild(dom.toast);
  if (typeof dom.toast.showPopover !== "function") return;
  try {
    if (dom.toast.matches(":popover-open")) dom.toast.hidePopover();
    dom.toast.showPopover();
  } catch {
    // Older webviews without popover support keep the plain fixed toast.
  }
}

// When the dialog that hosts the toast closes, the toast returns to the page.
document.addEventListener("close", (event) => {
  if (!dom.toast || !(event.target instanceof HTMLDialogElement) || !event.target.contains(dom.toast)) return;
  const visible = dom.toast.classList.contains("is-visible");
  (topOpenDialog() || document.body).appendChild(dom.toast);
  if (visible) raiseToast();
}, true);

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

  const duration = options.duration || (options.action ? 6000 : 2800);
  dom.toast.style.setProperty("--toast-duration", `${duration}ms`);
  // Restart the draining undo line for every new toast.
  dom.toast.classList.remove("has-action");
  void dom.toast.offsetWidth;
  dom.toast.classList.toggle("has-action", Boolean(options.action));
  raiseToast();
  dom.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove("is-visible");
  }, duration);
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

const VIEW_ORDER = ["day", "week", "calendar", "review", "ideas", "goals"];
const KEYBOARD_HINTS = {
  day: [["S", "Schnellzeile"], ["/", "Fokus-Suche"], ["M", "Verschieben"], ["I", "Idee"], ["N", "Neue Aufgabe"], ["← →", "Tag"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  calendar: [["N", "Neue Aufgabe"], ["← →", "Zeitraum"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  week: [["S", "Schnellzeile"], ["/", "Fokus-Suche"], ["F", "Tage falten"], ["M", "Verschieben"], ["I", "Idee"], ["N", "Neue Aufgabe"], ["← →", "Woche"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  review: [["← →", "Woche"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  ideas: [["I", "Idee parken"], ["N", "Neue Aufgabe"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  goals: [["N", "Neue Aufgabe"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
};

/**
 * Updates synchronously, then lets the visible view slide in from the
 * direction of time. A plain CSS animation is used on purpose: the View
 * Transitions API routes clicks to the root while it runs, which would
 * swallow quick follow-up clicks.
 */
function withTransition(direction, update) {
  update();
  if (reducedMotion.matches) return;
  const view = [dom.dayView, dom.weekView, dom.reviewView, dom.ideasView, dom.goalsView].find((element) => element && !element.hidden);
  if (!view) return;
  view.classList.remove("is-entering-next", "is-entering-prev");
  void view.offsetWidth;
  view.classList.add(`is-entering-${direction}`);
  view.addEventListener("animationend", () => {
    view.classList.remove("is-entering-next", "is-entering-prev");
  }, { once: true });
}

function renderKeyboardHints() {
  if (!dom.keyboardHints) return;
  dom.keyboardHints.innerHTML = (KEYBOARD_HINTS[ui.view] || KEYBOARD_HINTS.week)
    .map(([keys, label]) => `<span>${keys.split(" ").map((key) => `<kbd>${escapeHtml(key)}</kbd>`).join("")} ${escapeHtml(label)}</span>`)
    .join("");
}

/** Shows a view without drawing its content (init draws everything once in renderAll). */
function showView(view) {
  dom.dayView.hidden = view !== "day";
  dom.weekView.hidden = view !== "week";
  dom.reviewView.hidden = view !== "review";
  dom.calendarView.hidden = view !== "calendar";
  dom.ideasView.hidden = view !== "ideas";
  if (dom.goalsView) dom.goalsView.hidden = view !== "goals";
  syncViewTabs();
  renderKeyboardHints();
  updateDocumentTitle();
}

function applyView(view) {
  showView(view);
  // Hidden views are not kept up to date: the newly shown one is drawn now,
  // unless it was already drawn from the latest render pass.
  const todayKey = isoDate(new Date());
  const current = ui.drawnGeneration[view] === ui.renderGeneration
    && ui.planContext && ui.planContext.todayKey === todayKey;
  if (!current) {
    ui.inRenderPass = true;
    try {
      if (!ui.planContext || ui.planContext.todayKey !== todayKey) refreshPlanningContext();
      renderViewContent(view);
      ui.drawnGeneration[view] = ui.renderGeneration;
    } finally {
      ui.inRenderPass = false;
    }
  }
  if (state.activeTimer) updateLiveUI();
}

function switchView(view) {
  if (!VIEW_ORDER.includes(view) || view === ui.view) {
    if (view === ui.view) window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    return;
  }
  const direction = VIEW_ORDER.indexOf(view) > VIEW_ORDER.indexOf(ui.view) ? "next" : "prev";
  ui.view = view;
  withTransition(direction, () => applyView(view));
  if (view !== "review") {
    try { window.localStorage.setItem(VIEW_STORAGE_KEY, view); } catch (error) { /* local storage may be blocked */ }
  }
  window.scrollTo({ top: 0, behavior: "auto" });
}

function shiftWeek(amount) {
  ui.anchor = addDays(ui.anchor, amount * 7);
  withTransition(amount > 0 ? "next" : "prev", () => {
    renderAll();
    dom.board.scrollLeft = 0;
  });
}

function shiftDay(amount) {
  ui.anchor = addDays(ui.anchor, amount);
  withTransition(amount > 0 ? "next" : "prev", renderAll);
}

/** Arrow navigation follows the current view: one day in the day view, one week elsewhere. */
function shiftPeriod(amount) {
  if (ui.view === "ideas") return; // ideas have no time to browse
  if (ui.view === "day") shiftDay(amount);
  else if (ui.view === "calendar") shiftCalendar(amount);
  else shiftWeek(amount);
}

function goToToday() {
  const before = isoDate(ui.anchor);
  ui.anchor = new Date();
  const after = isoDate(ui.anchor);
  withTransition(after >= before ? "next" : "prev", () => {
    renderAll();
    dom.board.scrollLeft = 0;
  });
}

function selectDay(dayKey) {
  if (!isISODate(dayKey)) return;
  const before = isoDate(ui.anchor);
  ui.anchor = parseISODate(dayKey);
  withTransition(dayKey >= before ? "next" : "prev", renderAll);
}

/* --------------------------------------------------------------------------
   Wiederkehr-Gedächtnis (js/rhythm-memory.js)

   Recurring things that never became a series ("Haare schneiden" every six
   weeks, "Winterreifen" each autumn) are recognised from completed tasks and
   offered again in time. Nothing is stored in the shared document: accepting
   creates an ordinary task or series, and "later" / "never" live only in this
   browser (RHYTHM_DISMISS_KEY).
   -------------------------------------------------------------------------- */

function loadRhythmDismissals(todayKey = isoDate(new Date())) {
  try {
    const raw = window.localStorage.getItem(RHYTHM_DISMISS_KEY);
    return normalizeDismissals(raw ? JSON.parse(raw) : null, todayKey);
  } catch (error) {
    return {};
  }
}

function writeRhythmDismissals(dismissals) {
  try {
    window.localStorage.setItem(RHYTHM_DISMISS_KEY, JSON.stringify(dismissals));
  } catch (error) {
    /* local storage may be blocked: the dismissal then lasts for this session */
  }
  ui.rhythmDismissals = dismissals;
  ui.rhythmCache = null;
}

/**
 * Suggestions for today. Clustering a year of tasks costs a few milliseconds,
 * so the result is kept until the saved data, the day or the dismissals change.
 */
function currentRhythmSuggestions() {
  const todayKey = isoDate(new Date());
  if (!ui.rhythmDismissals || ui.rhythmDismissalsDay !== todayKey) {
    ui.rhythmDismissals = loadRhythmDismissals(todayKey);
    ui.rhythmDismissalsDay = todayKey;
    ui.rhythmCache = null;
  }
  const cache = ui.rhythmCache;
  if (cache && persistedRaw !== null && cache.todayKey === todayKey && cache.raw === persistedRaw
    && cache.tasks === state.tasks && cache.count === state.tasks.length) {
    return cache.value;
  }
  const value = rhythmSuggestions({
    tasks: state.tasks,
    sessions: state.sessions,
    todayKey,
    dismissals: ui.rhythmDismissals,
  });
  ui.rhythmCache = { todayKey, raw: persistedRaw, tasks: state.tasks, count: state.tasks.length, value };
  return value;
}

function rhythmBySignature(signature) {
  return currentRhythmSuggestions().find((item) => item.signature === signature) || null;
}

/** "heute", "morgen" or "Fr, 28. Nov" */
function rhythmDayLabel(dayKey) {
  const today = new Date();
  if (dayKey === isoDate(today)) return "heute";
  if (dayKey === isoDate(addDays(today, 1))) return "morgen";
  return formatDayShort(parseISODate(dayKey));
}

function rhythmItemMarkup(item) {
  const category = CATEGORIES[item.category] || CATEGORIES.sonstiges;
  const meta = explainRhythm(item, (day) => formatDayShort(parseISODate(day)));
  const signature = escapeHtml(item.signature);
  const when = rhythmDayLabel(item.suggestedDay);
  const planLabel = when === "heute" ? "Heute einplanen" : `Für ${when} einplanen`;
  const status = item.kind === "echo" ? RHYTHM_TEXT.echo : RHYTHM_TEXT.status[item.status];
  const series = item.seriesRule
    ? `<button type="button" class="text-btn rhythm-series" data-rhythm-series="${signature}">Als Serie anlegen</button>`
    : "";
  return `
    <li class="rhythm-item" data-rhythm="${signature}" data-status="${item.status}" data-kind="${item.kind}" style="--cat:${category.color};--cat-ink:${category.ink}">
      <span class="rhythm-cat" aria-hidden="true">${categoryIcon(item.category)}</span>
      <div class="rhythm-body">
        <p class="rhythm-title">
          <span class="rhythm-name">${escapeHtml(item.title)}</span>
          <span class="rhythm-status">${escapeHtml(status)}</span>
        </p>
        <p class="rhythm-meta">${escapeHtml(meta)} · ~${escapeHtml(formatDuration(item.estimate * 60, "short"))}</p>
        <div class="rhythm-cycle" aria-hidden="true"><span style="--progress:${rhythmProgress(item)}"></span></div>
      </div>
      <div class="rhythm-actions">
        <button type="button" class="btn btn-secondary rhythm-plan" data-rhythm-plan="${signature}">
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
          <span>${escapeHtml(planLabel)}</span>
        </button>
        ${series}
        <button type="button" class="text-btn rhythm-snooze" data-rhythm-snooze="${signature}">Später</button>
        <button type="button" class="icon-btn rhythm-dismiss" data-rhythm-dismiss="${signature}" aria-label="„${escapeHtml(item.title)}“ nicht mehr vorschlagen" title="Nicht mehr vorschlagen">
          <svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>
        </button>
      </div>
    </li>`;
}

/** How far the current cycle has run, 0..1 (the thin line under each item). */
function rhythmProgress(item) {
  const last = parseISODate(item.lastDay).getTime();
  const next = parseISODate(item.nextDay).getTime();
  const now = parseISODate(isoDate(new Date())).getTime();
  if (!(next > last)) return 1;
  return Math.max(0, Math.min(1, (now - last) / (next - last))).toFixed(3);
}

function renderRhythm() {
  if (!dom.rhythmPanel) return;
  const items = isCurrentWeek() ? currentRhythmSuggestions() : [];
  dom.rhythmPanel.hidden = items.length === 0;
  if (!items.length) {
    dom.rhythmList.innerHTML = "";
    return;
  }
  const due = items.filter((item) => item.status !== "soon").length;
  dom.rhythmLead.textContent = due
    ? `${due} ${plural(due, "Sache steht", "Sachen stehen")} nach deinem eigenen Rhythmus wieder an und ${due === 1 ? "ist" : "sind"} noch nicht geplant.`
    : "Bald wieder dran, nach deinem eigenen Rhythmus. Noch nicht geplant.";
  dom.rhythmList.innerHTML = items.map(rhythmItemMarkup).join("");
}

function renderDayRhythmHint() {
  if (!dom.dayRhythmHint) return;
  const isToday = isoDate(ui.anchor) === isoDate(new Date());
  const due = isToday ? currentRhythmSuggestions().filter((item) => item.status !== "soon") : [];
  dom.dayRhythmHint.hidden = due.length === 0;
  if (!due.length) return;
  const names = due.slice(0, 2).map((item) => `„${item.title}“`).join(" und ");
  dom.dayRhythmHintText.textContent = due.length > 2
    ? `${names} und ${due.length - 2} weitere stehen nach deinem Rhythmus wieder an.`
    : `${names} ${due.length === 1 ? "steht" : "stehen"} nach deinem Rhythmus wieder an.`;
}

function openRhythmPanel() {
  if (!isCurrentWeek()) ui.anchor = new Date();
  if (ui.view !== "week") switchView("week");
  else renderAll();
  if (dom.rhythmPanel && !dom.rhythmPanel.hidden) {
    dom.rhythmPanel.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    const first = dom.rhythmList.querySelector("[data-rhythm-plan]");
    if (first) first.focus({ preventScroll: true });
  }
}

/** Accepts a suggestion: an ordinary task (or a series) through the normal save path. */
function planRhythm(signature, { asSeries = false } = {}) {
  const item = rhythmBySignature(signature);
  if (!item) return;
  const task = newTaskFromDraft({
    title: item.title,
    day: item.suggestedDay,
    category: item.category,
    priority: item.priority,
    estimate: item.estimate,
  });
  if (asSeries && item.seriesRule) {
    const rule = normalizeRule({ ...item.seriesRule, occurrences: {} }, task.day);
    if (rule) task.repeat = rule;
  }
  state.tasks.push(task);
  state.isDemo = false;
  saveState();
  renderAll();
  const message = task.repeat
    ? `„${task.title}“ ist jetzt eine Serie: ${lowerFirst(describeRule(task.repeat, task.day))}.`
    : `„${task.title}“ für ${rhythmDayLabel(task.day)} eingeplant.`;
  showToast(message, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      // Only while untouched: once it was worked on, undo would destroy real data.
      const current = state.tasks.find((candidate) => candidate.id === task.id);
      const booked = state.sessions.some((session) => String(session.taskId).startsWith(task.id));
      if (!current || current.done || booked) return;
      state.tasks = state.tasks.filter((candidate) => candidate.id !== task.id);
      if (state.focusTaskId === task.id) state.focusTaskId = null;
      saveState();
      renderAll();
    },
  });
}

function setRhythmDismissal(signature, until) {
  const item = rhythmBySignature(signature);
  if (!item) return;
  writeRhythmDismissals({ ...loadRhythmDismissals(), [signature]: { until } });
  renderAll();
  const text = until === "never"
    ? `„${item.title}“ wird nicht mehr vorgeschlagen (in diesem Browser).`
    : `„${item.title}“ meldet sich in ${RHYTHM_SNOOZE_LABEL} wieder.`;
  showToast(text, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      const restored = { ...loadRhythmDismissals() };
      delete restored[signature];
      writeRhythmDismissals(restored);
      renderAll();
    },
  });
}

function lowerFirst(text) {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

function handleRhythmClick(event) {
  const plan = event.target.closest("[data-rhythm-plan]");
  if (plan) return planRhythm(plan.dataset.rhythmPlan);
  const series = event.target.closest("[data-rhythm-series]");
  if (series) return planRhythm(series.dataset.rhythmSeries, { asSeries: true });
  const snooze = event.target.closest("[data-rhythm-snooze]");
  if (snooze) return setRhythmDismissal(snooze.dataset.rhythmSnooze, snoozeUntil(isoDate(new Date())));
  const dismiss = event.target.closest("[data-rhythm-dismiss]");
  if (dismiss) return setRhythmDismissal(dismiss.dataset.rhythmDismiss, "never");
  return undefined;
}

/* --------------------------------------------------------------------------
   Board interactions
   -------------------------------------------------------------------------- */

function setTaskDone(task, done, event, options = {}) {
  if (!task) return;
  const currentTask = taskById(task.id);
  if (!currentTask || isCancelled(currentTask)) return;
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
  ui.justDoneId = done ? task.id : null;
  renderAll();
  ui.justDoneId = null;

  if (done) {
    const undoSessionIds = Array.isArray(options.undoSessionIds) ? options.undoSessionIds : [];
    celebrateAt(event, task);
    showToast(`„${task.title}“ erledigt.`, {
      label: "Rückgängig",
      duration: 6000,
      action: () => {
        if (undoSessionIds.length) {
          const removeSet = new Set(undoSessionIds);
          state.sessions = state.sessions.filter((entry) => !removeSet.has(entry.id));
          syncTrackedTime(state);
        }
        const current = taskById(task.id);
        if (current && current.done) setTaskDone(current, false);
        else {
          saveState();
          renderAll();
        }
      },
    });
  } else {
    showToast("Aufgabe wieder auf der Liste.");
  }
}

function setCompleteError(message = "") {
  if (!dom.completeTimeError) return;
  dom.completeTimeError.textContent = message;
  dom.completeTimeError.hidden = !message;
  if (dom.completeDurationInput) {
    dom.completeDurationInput.setAttribute("aria-invalid", String(Boolean(message)));
  }
}

function renderCompleteExistingSummary(task) {
  if (!dom.completeExistingInfo || !task) return;
  const entries = entriesForTask(state.sessions, task.id);
  const existingSeconds = sumSeconds(entries);
  const timerRunning = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const timerSeconds = timerRunning
    ? Math.max(0, Math.floor((Date.now() - state.activeTimer.startedAt) / 1000))
    : 0;

  if (!existingSeconds && !timerRunning) {
    dom.completeExistingInfo.hidden = true;
    dom.completeExistingInfo.innerHTML = "";
    return;
  }

  const parts = [];
  if (existingSeconds > 0) {
    parts.push(`<span>Bereits erfasst: <strong>${escapeHtml(formatTracked(existingSeconds))}</strong> (${entries.length} ${plural(entries.length, "Buchung", "Buchungen")})</span>`);
  }
  if (timerRunning) {
    const liveLabel = timerSeconds >= 60 ? formatTracked(timerSeconds) : `${timerSeconds} Sek`;
    parts.push(`<span class="complete-running-timer">Timer läuft: <strong>${escapeHtml(liveLabel)}</strong> (wird beim Abschließen einmalig gebucht)</span>`);
  }
  dom.completeExistingInfo.innerHTML = parts.join("");
  dom.completeExistingInfo.hidden = false;
}

function updateCompleteDialogTimerStatus() {
  if (!ui.completingTaskId) return;
  const task = taskById(ui.completingTaskId);
  if (task) renderCompleteExistingSummary(task);
}

function closeCompleteTaskDialog() {
  if (dom.completeTaskDialog) hideCloseGuard(dom.completeTaskDialog);
  if (dom.completeTaskDialog && dom.completeTaskDialog.open) dom.completeTaskDialog.close();
  document.body.classList.remove("modal-open");
  ui.completingTaskId = null;
  ui.completingEvent = null;
  ui.completingBusy = false;
  setCompleteError("");
}

function requestTaskCompletion(task, event = null) {
  if (!task) return;
  const currentTask = taskById(task.id);
  if (!currentTask || isCancelled(currentTask)) return;
  if (currentTask.done) {
    setTaskDone(currentTask, false, event);
    return;
  }
  if (!dom.completeTaskDialog) {
    setTaskDone(currentTask, true, event);
    return;
  }

  ui.completingTaskId = currentTask.id;
  ui.completingEvent = event ? {
    clientX: typeof event.clientX === "number" ? event.clientX : 0,
    clientY: typeof event.clientY === "number" ? event.clientY : 0,
  } : null;
  ui.completingBusy = false;

  dom.completeTaskForm.reset();
  setCompleteError("");
  dom.completeTaskTitle.textContent = currentTask.title;

  const existingSeconds = sumSeconds(entriesForTask(state.sessions, currentTask.id));
  const timerRunning = Boolean(state.activeTimer && state.activeTimer.taskId === currentTask.id);
  const hasAnyTime = existingSeconds > 0 || timerRunning;

  renderCompleteExistingSummary(currentTask);

  dom.completeDurationLabel.textContent = hasAnyTime
    ? "Weitere Arbeitszeit hinzufügen (optional)"
    : "Aufgewendete Arbeitszeit";
  dom.completeDurationHint.textContent = hasAnyTime
    ? "Bereits erfasste Zeit wird berücksichtigt. Leer lassen, um ohne weitere Buchung abzuschließen."
    : "Ohne Zeiterfassung bleibt die Aufgabe offen. Schnellwahl oder z. B. 45 / 1:30 eingeben.";
  dom.completeConfirmBtn.textContent = hasAnyTime ? "Abschließen" : "Zeit buchen & erledigen";

  const todayKey = isoDate(new Date());
  dom.completeDateInput.max = todayKey;
  dom.completeDateInput.value = defaultEntryDate(currentTask);
  if (dom.completeEstimateBtn) {
    dom.completeEstimateBtn.textContent = `wie geschätzt (${formatDuration(currentTask.estimate * 60, "short")})`;
    dom.completeEstimateBtn.dataset.minutes = String(currentTask.estimate);
  }

  if (!dom.completeTaskDialog.open) dom.completeTaskDialog.showModal();
  document.body.classList.add("modal-open");
  dom.completeDurationInput.focus();
}

function confirmTaskCompletion(event) {
  event.preventDefault();
  if (ui.completingBusy) return;
  const task = ui.completingTaskId ? taskById(ui.completingTaskId) : null;
  if (!task || isSettled(task)) {
    closeCompleteTaskDialog();
    return;
  }

  const now = Date.now();
  const todayKey = isoDate(new Date(now));
  const existingSeconds = sumSeconds(entriesForTask(state.sessions, task.id));
  const timerRunning = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const timerSeconds = timerRunning
    ? Math.max(0, Math.floor(now / 1000) - Math.floor(state.activeTimer.startedAt / 1000))
    : 0;
  const hasRecordedTime = existingSeconds > 0 || timerSeconds > 0;
  const durationRaw = dom.completeDurationInput.value.trim();

  let additionalSeconds = 0;
  if (durationRaw) {
    const parsed = parseDuration(durationRaw);
    if (parsed === null || parsed < 60) {
      setCompleteError("Bitte gib eine gültige Dauer von mindestens 1 Minute ein, z. B. 30 oder 1:15.");
      dom.completeDurationInput.focus();
      return;
    }
    additionalSeconds = parsed;
  } else if (!hasRecordedTime) {
    setCompleteError("Bitte erfasse die aufgewendete Arbeitszeit (mind. 1 Minute), bevor du die Aufgabe abschließt.");
    dom.completeDurationInput.focus();
    return;
  }

  const candidateDate = dom.completeDateInput.value || defaultEntryDate(task);
  const candidateNote = dom.completeNoteInput.value.trim();
  const plannedTimerEntries = timerRunning
    ? createTimerEntries({
      taskId: task.id,
      startedAt: state.activeTimer.startedAt,
      endedAt: now,
      makeId: () => "preview-timer",
    })
    : [];

  if (additionalSeconds > 0) {
    const candidate = {
      taskId: task.id,
      date: candidateDate,
      seconds: additionalSeconds,
      note: candidateNote,
    };
    const error = validateManualEntry(candidate, [...state.sessions, ...plannedTimerEntries], {
      todayKey,
      now,
      timerRunningForTask: false,
    });
    if (error) {
      setCompleteError(error);
      dom.completeDurationInput.focus();
      return;
    }
  }

  ui.completingBusy = true;
  const createdSessionIds = [];
  if (timerRunning) {
    stopTimer({ silent: true, createdIds: createdSessionIds });
  }
  if (additionalSeconds > 0) {
    const entry = createManualEntry({
      taskId: task.id,
      date: candidateDate,
      seconds: additionalSeconds,
      note: candidateNote,
      makeId: () => uid("session"),
      now,
    });
    state.sessions.push(entry);
    createdSessionIds.push(entry.id);
    syncTrackedTime(state);
  }

  const completeEvent = ui.completingEvent;
  closeCompleteTaskDialog();
  setTaskDone(task, true, completeEvent, { undoSessionIds: createdSessionIds });
}

/** Moves ONE occurrence of a series; refuses a day that already has one of the same series. */
function moveOccurrence(task, day) {
  const series = taskSeries(task);
  const clash = expandSeries(series, day, day).some((entry) => entry.key !== task.occurrenceKey);
  if (clash) {
    showToast(`„${task.title}“ liegt an diesem Tag schon – Termin nicht verschoben.`);
    return false;
  }
  task.day = day;
  return true;
}

function moveTask(taskId, day) {
  const task = taskById(taskId);
  if (!task || !isISODate(day) || task.day === day) return;
  const conflicts = isFixed(task) ? findTimeConflicts(getPlanningContext(), task, day) : [];
  const conflictSuffix = conflicts.length ? ` Hinweis: überschneidet sich mit „${conflicts[0].title}“ (${conflicts[0].range}).` : "";

  if (task.seriesId) {
    const series = taskSeries(task);
    const key = task.occurrenceKey;
    const prevOcc = series && series.repeat.occurrences[key] ? clone(series.repeat.occurrences[key]) : null;
    if (!moveOccurrence(task, day)) return;
    state.isDemo = false;
    saveState();
    ui.justMovedId = task.id;
    renderAll();
    ui.justMovedId = null;
    showToast(`Nur dieser Termin liegt jetzt am ${formatDayLong(parseISODate(day))}. Die Serie bleibt unverändert.${conflictSuffix}`, {
      label: "Rückgängig",
      duration: 6000,
      action: () => {
        const live = series ? taskById(series.id) : null;
        if (!live || !live.repeat) return;
        const current = live.repeat.occurrences[key];
        if (!current || current.day !== day) return;
        if (prevOcc) live.repeat.occurrences[key] = prevOcc;
        else delete live.repeat.occurrences[key];
        saveState();
        renderAll();
      },
    });
    return;
  }

  const previous = snapshotPlacement([task]);
  const movedTo = new Map([[task.id, day]]);
  Object.assign(task, applyDeferral(task, day, isoDate(new Date())));
  state.isDemo = false;
  saveState();
  ui.justMovedId = task.id;
  renderAll();
  ui.justMovedId = null;
  showToast(`Nach ${formatDayLong(parseISODate(day))} verschoben.${conflictSuffix}`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => restorePlacement(previous, movedTo),
  });
}

/* --------------------------------------------------------------------------
   Sehendes Umplanen: Echtzeit-Auswirkungs-Kompass & Barrierefreies Verschieben
   -------------------------------------------------------------------------- */

const IMPACT_SHORT_LABELS = {
  [IMPACT_SEVERITY.ok]: "passt",
  [IMPACT_SEVERITY.tight]: "knapp",
  [IMPACT_SEVERITY.over]: "voll",
  [IMPACT_SEVERITY.conflict]: "Konflikt",
  [IMPACT_SEVERITY.pastDeadline]: "nach Frist",
};

function impactShortLabel(evaluation, { allowCurrent = true } = {}) {
  if (!evaluation) return "";
  if (allowCurrent && evaluation.sameDay && evaluation.severity === IMPACT_SEVERITY.ok) return "aktuell";
  if (evaluation.isPastDay && evaluation.severity === IMPACT_SEVERITY.ok) return "vorbei";
  return IMPACT_SHORT_LABELS[evaluation.severity] || "";
}

function impactTone(evaluation) {
  if (!evaluation) return "ok";
  if (evaluation.isPastDay && evaluation.severity === IMPACT_SEVERITY.ok) return "past";
  return evaluation.severity;
}

function impactRoomMinutes(evaluation) {
  if (!evaluation || evaluation.isPastDay) return null;
  if (evaluation.remainingCapacityMinutes !== null && evaluation.remainingGapMinutes !== null) {
    return Math.min(evaluation.remainingCapacityMinutes, evaluation.remainingGapMinutes);
  }
  return evaluation.remainingCapacityMinutes !== null ? evaluation.remainingCapacityMinutes : evaluation.remainingGapMinutes;
}

function impactSummaryText(evaluation, { task = null, includeDay = false } = {}) {
  if (!evaluation) return "";
  const dayPrefix = includeDay ? `${formatDayShort(parseISODate(evaluation.day))}: ` : "";
  const parts = [];

  if (evaluation.pastDeadline && task && isISODate(task.deadline)) {
    parts.push(`Liegt nach der Frist (${formatDayShort(parseISODate(task.deadline))})`);
  }
  if (evaluation.seriesClash) {
    parts.push("Diese Serie hat an diesem Tag bereits einen Termin");
  }
  if (evaluation.timeConflicts.length) {
    const first = evaluation.timeConflicts[0];
    const more = evaluation.timeConflicts.length > 1 ? ` und ${evaluation.timeConflicts.length - 1} weitere` : "";
    parts.push(`Überschneidet sich mit „${first.title}“ (${first.range})${more}`);
  }
  if (evaluation.overCapacityBy > 0) {
    parts.push(`Über Kapazität (+${formatDuration(evaluation.overCapacityBy * 60, "short")})`);
  } else if (evaluation.overGapBy > 0) {
    parts.push(`Mehr offen als freie Lücken (+${formatDuration(evaluation.overGapBy * 60, "short")})`);
  } else if (evaluation.gapFit === "split-only") {
    parts.push(`Keine einzelne Lücke groß genug (braucht ≈ ${formatDuration(evaluation.taskNeedMinutes * 60, "short")})`);
  }

  if (evaluation.deadlineRipples.length) {
    const first = evaluation.deadlineRipples[0];
    const verb = first.nextStatus === DEADLINE_STATUS.short
      ? "reicht dann nicht mehr"
      : (first.nextStatus === DEADLINE_STATUS.today ? "kippt dadurch auf heute" : "wird dadurch knapp");
    parts.push(`„${first.title}“ (Frist ${formatDayShort(parseISODate(first.deadline))}) ${verb}`);
  }

  if (!parts.length) {
    if (evaluation.isPastDay) return `${dayPrefix}Liegt in der Vergangenheit.`;
    const room = impactRoomMinutes(evaluation);
    if (evaluation.severity === IMPACT_SEVERITY.tight) {
      return room !== null && room > 0
        ? `${dayPrefix}Wird knapp · noch ≈ ${formatDuration(room * 60, "short")} Luft.`
        : `${dayPrefix}Wird knapp.`;
    }
    if (evaluation.sameDay) {
      return room !== null && room > 0
        ? `${dayPrefix}Aktueller Tag · noch ≈ ${formatDuration(room * 60, "short")} frei.`
        : `${dayPrefix}Aktueller Tag.`;
    }
    return room !== null && room > 0
      ? `${dayPrefix}Passt gut · noch ≈ ${formatDuration(room * 60, "short")} frei.`
      : `${dayPrefix}Passt gut.`;
  }
  return `${dayPrefix}${parts.join(" · ")}.`;
}

function impactDropBadgeText(evaluation) {
  if (!evaluation) return "";
  if (evaluation.pastDeadline) return "nach Frist";
  if (evaluation.seriesClash) return "Serie belegt";
  if (evaluation.timeConflicts.length) return `Konflikt ${evaluation.timeConflicts[0].time}`;
  if (evaluation.overCapacityBy > 0) return `voll +${formatDuration(evaluation.overCapacityBy * 60, "short")}`;
  if (evaluation.overGapBy > 0) return `voll +${formatDuration(evaluation.overGapBy * 60, "short")}`;
  if (evaluation.deadlineRipples.length) return "Frist kippt";
  if (evaluation.gapFit === "split-only") return "nur in Teilen";
  const room = impactRoomMinutes(evaluation);
  if (evaluation.severity === IMPACT_SEVERITY.tight) {
    return room !== null && room > 0 ? `knapp · ${formatDuration(room * 60, "short")}` : "knapp";
  }
  return room !== null && room > 0 ? `passt · ${formatDuration(room * 60, "short")} frei` : "passt";
}

function renderMoveDetail(task, evaluation) {
  if (!dom.moveImpactDetail || !evaluation) return;
  dom.moveImpactDetail.dataset.severity = impactTone(evaluation);
  dom.moveImpactText.textContent = impactSummaryText(evaluation, { task, includeDay: true });
  const alt = evaluation.severity !== IMPACT_SEVERITY.ok ? evaluation.bestAlternative : null;
  if (alt && alt.day !== evaluation.day) {
    const freeText = alt.freeMinutes > 0 ? ` (${formatDuration(alt.freeMinutes * 60, "short")} frei)` : "";
    dom.moveBestAltBtn.textContent = `Besser: ${formatDayShort(parseISODate(alt.day))}${freeText}`;
    dom.moveBestAltBtn.dataset.altDay = alt.day;
    dom.moveBestAltBtn.hidden = false;
  } else {
    dom.moveBestAltBtn.hidden = true;
    delete dom.moveBestAltBtn.dataset.altDay;
  }
}

function unscheduleTask(taskId) {
  const task = taskById(taskId);
  if (!task || isSettled(task) || task.repeat || task.seriesId) return false;
  if (!task.goalId && !task.ideaId) return false;
  if (!isISODate(task.day)) return false;

  const previous = snapshotPlacement([task]);
  const movedTo = new Map([[task.id, null]]);
  task.day = null;
  task.time = null;
  if (state.focusTaskId === task.id) state.focusTaskId = null;
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`„${task.title}“ zurück in den ungeplanten Vorrat gelegt.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => restorePlacement(previous, movedTo),
  });
  return true;
}

function renderMoveDialog() {
  if (!dom.moveDialog || !dom.moveDialog.open || !ui.movingTaskId) return;
  const task = taskById(ui.movingTaskId);
  if (!task || isSettled(task)) {
    closeMoveDialog();
    return;
  }
  const ctx = getPlanningContext();
  const todayKey = ctx.todayKey;
  const hasDay = isISODate(task.day);
  const anchor = ui.moveWeekAnchor || (hasDay ? parseISODate(task.day) : new Date());
  const days = getWeekDays(anchor);
  const dayKeys = days.map(isoDate);
  const weekNumber = `KW ${getISOWeek(days[0])}`;
  const range = formatWeekRange(days[0]);
  const isThisWeek = isCurrentWeekDate(days[0]);

  dom.moveDialogKicker.textContent = task.seriesId
    ? "Sehendes Umplanen · einzelner Termin"
    : (hasDay ? "Sehendes Umplanen" : "Sehendes Einplanen");
  dom.moveTaskTitle.textContent = task.title;
  const need = isFixed(task) ? task.estimate : neededMinutes({ ...task, spent: getTaskSeconds(task) }, ctx.calibration);
  const metaParts = [
    hasDay ? `aktuell ${formatDayShort(parseISODate(task.day))}` : "aktuell ungeplant",
    isFixed(task) ? `fest ${timeRangeLabel(task)}` : `≈ ${formatDuration(need * 60, "short")}`,
  ];
  if (hasDeadline(task)) metaParts.push(`Frist ${formatDayShort(parseISODate(task.deadline))}`);
  dom.moveTaskMeta.textContent = metaParts.join(" · ");

  dom.moveWeekLabel.textContent = `${weekNumber} · ${range}`;
  dom.moveThisWeekBtn.disabled = isThisWeek;

  if (dom.moveUnscheduleBtn) {
    dom.moveUnscheduleBtn.hidden = !hasDay || Boolean(task.repeat || task.seriesId) || (!task.goalId && !task.ideaId);
  }

  const evaluations = evaluateWeekTargets(ctx, task, dayKeys);
  const suggested = !hasDay ? suggestBestAlternative(ctx, { ...task, day: todayKey }, { sourceDay: todayKey }) : null;
  const previewDay = ui.movePreviewDay && evaluations.has(ui.movePreviewDay)
    ? ui.movePreviewDay
    : (hasDay && evaluations.has(task.day)
      ? task.day
      : (suggested && evaluations.has(suggested.day)
        ? suggested.day
        : (evaluations.has(todayKey) ? todayKey : dayKeys[0])));
  ui.movePreviewDay = previewDay;

  dom.moveWeekGrid.innerHTML = days.map((day, index) => {
    const dayKey = isoDate(day);
    const ev = evaluations.get(dayKey);
    const isCurrent = hasDay && dayKey === task.day;
    const isToday = dayKey === todayKey;
    const isActive = dayKey === previewDay;
    const statusText = impactShortLabel(ev);
    const tone = impactTone(ev);
    const pct = tone === "past"
      ? 0
      : (ev && ev.capacityMinutes
        ? clamp(Math.round((ev.loadMinutes / ev.capacityMinutes) * 100), ev.loadMinutes ? 10 : 0, 100)
        : (ev && ev.freeGapMinutes > 0
          ? clamp(Math.round((ev.flexMinutes / ev.freeGapMinutes) * 100), ev.flexMinutes ? 10 : 0, 100)
          : (ev && ev.loadMinutes ? 100 : 0)));
    return `
      <button
        type="button"
        class="move-day-btn ${isCurrent ? "is-current" : ""} ${isToday ? "is-today" : ""} ${isActive ? "is-active" : ""}"
        data-move-day="${dayKey}"
        data-impact="${tone}"
        aria-label="${escapeHtml(`${formatDayLong(day)}: ${impactSummaryText(ev, { task })}`)}"
      >
        <span class="move-day-top"><span>${WEEKDAYS_SHORT[index]}</span><strong>${day.getDate()}.</strong></span>
        <span class="move-day-status">${escapeHtml(statusText)}</span>
        <span class="move-day-gauge" aria-hidden="true"><i style="width:${pct}%"></i></span>
      </button>
    `;
  }).join("");

  const previewEval = evaluateTaskPlacement(ctx, task, { targetDay: previewDay });
  renderMoveDetail(task, previewEval);
  if (document.activeElement !== dom.moveCustomDate) dom.moveCustomDate.value = previewDay;
}

function previewMoveDay(dayKey, { updateCustom = true } = {}) {
  if (!ui.movingTaskId || !isISODate(dayKey)) return;
  const task = taskById(ui.movingTaskId);
  if (!task) return;
  ui.movePreviewDay = dayKey;
  dom.moveWeekGrid.querySelectorAll("[data-move-day]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.moveDay === dayKey);
  });
  const evaluation = evaluateTaskPlacement(getPlanningContext(), task, { targetDay: dayKey });
  renderMoveDetail(task, evaluation);
  if (updateCustom && dom.moveCustomDate && document.activeElement !== dom.moveCustomDate) {
    dom.moveCustomDate.value = dayKey;
  }
}

function openMoveDialog(taskId) {
  const task = taskById(taskId);
  if (!task || isSettled(task) || !dom.moveDialog) return;
  const hasDay = isISODate(task.day);
  ui.movingTaskId = task.id;
  ui.moveWeekAnchor = hasDay ? parseISODate(task.day) : new Date();
  ui.movePreviewDay = hasDay ? task.day : null;
  if (!dom.moveDialog.open) dom.moveDialog.showModal();
  document.body.classList.add("modal-open");
  renderMoveDialog();
  const focusSelector = ui.movePreviewDay ? `[data-move-day="${ui.movePreviewDay}"]` : "[data-move-day]";
  const focusTarget = dom.moveWeekGrid.querySelector(focusSelector)
    || dom.moveWeekGrid.querySelector("[data-move-day]");
  if (focusTarget) focusTarget.focus();
}

function closeMoveDialog() {
  ui.movingTaskId = null;
  ui.moveWeekAnchor = null;
  ui.movePreviewDay = null;
  if (dom.moveDialog && dom.moveDialog.open) dom.moveDialog.close();
  document.body.classList.remove("modal-open");
}

function taskDialogDraft() {
  const task = ui.editingId ? taskById(ui.editingId) : null;
  const estimateRaw = dom.taskEstimate.value === "custom" ? Number(dom.taskEstimateCustom.value) : Number(dom.taskEstimate.value);
  const estimate = Number.isFinite(estimateRaw) && estimateRaw > 0 ? clamp(Math.round(estimateRaw), 1, 600) : 30;
  const isSeries = dom.taskRepeat.value !== "none" && ui.editScope !== "occurrence";
  const deadline = isSeries || ui.editScope === "occurrence" ? null : (isISODate(dom.taskDeadline.value) ? dom.taskDeadline.value : null);
  return {
    id: task && !ui.cloneMode ? task.id : null,
    seriesId: task && ui.editScope === "occurrence" ? task.seriesId : null,
    title: dom.taskTitle.value.trim() || (task ? task.title : "Neue Aufgabe"),
    day: ui.modalDay,
    time: selectedTiming() === "fixed" && isClockTime(dom.taskTime.value) ? dom.taskTime.value : null,
    estimate,
    category: dom.taskCategory.value || "arbeit",
    priority: dom.taskPriority.value || "normal",
    spent: task && !ui.cloneMode ? getTaskSeconds(task) : 0,
    done: Boolean(task && !ui.cloneMode && task.done),
    cancelledAt: task && !ui.cloneMode && isCancelled(task) ? (task.cancelledAt ?? 0) : null,
    deadline,
    repeat: isSeries ? { frequency: dom.taskRepeat.value } : null,
  };
}

function renderTaskDialogImpact() {
  if (!dom.taskImpactHint) return;
  if (!isISODate(ui.modalDay)) {
    dom.taskImpactHint.hidden = true;
    return;
  }
  const draft = taskDialogDraft();
  if (isSettled(draft)) {
    dom.taskImpactHint.hidden = true;
    return;
  }
  const existing = ui.editingId && !ui.cloneMode ? taskById(ui.editingId) : null;
  const ctx = getPlanningContext();
  const evaluation = evaluateTaskPlacement(ctx, draft, {
    targetDay: ui.modalDay,
    excludeId: existing ? existing.id : null,
    sourceDay: existing ? existing.day : null,
    isSeries: Boolean(draft.repeat),
  });
  if (!evaluation || (evaluation.isPastDay && evaluation.severity === IMPACT_SEVERITY.ok && dom.taskDayOrigin && !dom.taskDayOrigin.hidden)) {
    dom.taskImpactHint.hidden = true;
    return;
  }
  dom.taskImpactHint.hidden = false;
  dom.taskImpactHint.dataset.severity = impactTone(evaluation);
  dom.taskImpactText.textContent = impactSummaryText(evaluation, { task: draft });
  const alt = evaluation.severity !== IMPACT_SEVERITY.ok ? evaluation.bestAlternative : null;
  if (alt && alt.day !== ui.modalDay) {
    dom.taskImpactAltBtn.textContent = `Stattdessen ${formatDayShort(parseISODate(alt.day))}`;
    dom.taskImpactAltBtn.dataset.altDay = alt.day;
    dom.taskImpactAltBtn.hidden = false;
  } else {
    dom.taskImpactAltBtn.hidden = true;
    delete dom.taskImpactAltBtn.dataset.altDay;
  }
}

function applyBoardDragImpact(taskId) {
  const task = taskById(taskId);
  if (!task || isSettled(task)) return;
  const ctx = getPlanningContext();
  const days = weekDays().map(isoDate);
  const map = evaluateWeekTargets(ctx, task, days);
  ui.dragImpactMap = map;
  dom.board.classList.add("is-dragging-task");
  dom.board.querySelectorAll(".day-col[data-day]").forEach((column) => {
    const ev = map.get(column.dataset.day);
    if (!ev) return;
    column.dataset.dropImpact = ev.severity;
    const badge = column.querySelector(".day-drop-badge");
    if (badge) {
      badge.textContent = ev.sameDay ? "aktueller Tag" : impactDropBadgeText(ev);
      badge.hidden = false;
    }
  });
}

function clearBoardDragImpact() {
  ui.dragImpactMap = null;
  dom.board.classList.remove("is-dragging-task");
  dom.board.querySelectorAll(".day-col[data-day]").forEach((column) => {
    delete column.dataset.dropImpact;
    const badge = column.querySelector(".day-drop-badge");
    if (badge) {
      badge.textContent = "";
      badge.hidden = true;
    }
  });
}

function applyDayStripDragImpact(taskId) {
  const task = taskById(taskId);
  if (!task || isSettled(task)) return;
  const ctx = getPlanningContext();
  const days = weekDays(atNoon(ui.anchor)).map(isoDate);
  const map = evaluateWeekTargets(ctx, task, days);
  ui.dragImpactMap = map;
  dom.dayStrip.classList.add("is-dragging-task");
  dom.dayStrip.querySelectorAll("[data-day-strip]").forEach((button) => {
    const ev = map.get(button.dataset.dayStrip);
    if (!ev) return;
    button.dataset.dropImpact = ev.severity;
    const tag = button.querySelector(".day-strip-drop-tag");
    if (tag) {
      tag.textContent = impactShortLabel(ev);
      tag.hidden = false;
    }
  });
  if (dom.dayStripImpact) {
    dom.dayStripImpact.dataset.severity = "ok";
    dom.dayStripImpact.textContent = `„${task.title}“ auf einen Tag ziehen, um sie zu verschieben.`;
    dom.dayStripImpact.hidden = false;
  }
}

function clearDayStripDragImpact() {
  ui.dayStripDraggingId = null;
  ui.dragImpactMap = null;
  dom.dayStrip.classList.remove("is-dragging-task");
  dom.dayStrip.querySelectorAll("[data-day-strip]").forEach((button) => {
    button.classList.remove("is-drop-target");
    delete button.dataset.dropImpact;
    const tag = button.querySelector(".day-strip-drop-tag");
    if (tag) {
      tag.textContent = "";
      tag.hidden = true;
    }
  });
  if (dom.dayStripImpact) {
    dom.dayStripImpact.hidden = true;
    dom.dayStripImpact.textContent = "";
    delete dom.dayStripImpact.dataset.severity;
  }
}

function jumpToWeekDay(dayKey) {
  if (!isISODate(dayKey)) return;
  if (ui.foldedDays.includes(dayKey)) {
    toggleFoldDayUI(dayKey);
  }
  const column = dom.board.querySelector(`.day-col[data-day="${dayKey}"]`);
  if (!column) return;
  column.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest", inline: "center" });
  column.classList.remove("is-jump-highlight");
  void column.offsetWidth;
  column.classList.add("is-jump-highlight");
  window.setTimeout(() => column.classList.remove("is-jump-highlight"), 1400);
}

/* --------------------------------------------------------------------------
   Focus timer
   -------------------------------------------------------------------------- */

function startTimer() {
  if (state.activeTimer) return;
  const task = getFocusTask();
  if (!task) {
    showToast(todayFocusCandidates().length ? "Wähle zuerst eine Aufgabe für den Fokus." : "Für heute ist nichts offen. Im Fokus starten nur Aufgaben von heute.");
    if (!dom.focusTaskSelect.disabled) dom.focusTaskSelect.focus();
    return;
  }
  // Business rule, not only UI: whatever path leads here, only today's tasks start.
  if (!guardFocusable(task)) return;

  state.focusTaskId = task.id;
  state.activeTimer = { taskId: task.id, startedAt: Date.now() };
  ui.resumePromptTaskId = null;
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
  let elapsed = 0;

  if (task) {
    // Booked on the day(s) actually worked; a session over midnight is split.
    const entries = createTimerEntries({
      taskId: task.id,
      startedAt: timer.startedAt,
      endedAt: Date.now(),
      makeId: () => uid("session"),
    });
    elapsed = sumSeconds(entries);
    state.sessions.push(...entries);
    if (Array.isArray(options.createdIds)) {
      entries.forEach((entry) => options.createdIds.push(entry.id));
    }
  }

  state.activeTimer = null;
  if (elapsed > 0 && task && !options.silent && !options.completing && !task.done) {
    ui.resumePromptTaskId = task.id;
  } else if (!options.silent) {
    ui.resumePromptTaskId = null;
  }
  syncTrackedTime(state);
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
  if (!task || isSettled(task)) return;
  if (!(state.activeTimer && state.activeTimer.taskId === task.id) && !guardFocusable(task)) return;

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

function renderFocusResume(task, noteEl, barEl, inputEl) {
  const showNote = Boolean(task && isOpen(task) && task.nextStep);
  if (noteEl) {
    noteEl.hidden = !showNote;
    noteEl.textContent = showNote ? `Weiter bei: ${task.nextStep}` : "";
  }
  const showBar = Boolean(ui.resumePromptTaskId && task && task.id === ui.resumePromptTaskId && !state.activeTimer && isOpen(task));
  if (barEl) {
    const wasHidden = barEl.hidden;
    barEl.hidden = !showBar;
    if (showBar && wasHidden && inputEl) inputEl.value = task.nextStep || "";
  }
}

function bindResumeBar(barEl, inputEl) {
  if (!barEl || !inputEl) return;
  barEl.addEventListener("submit", (event) => {
    event.preventDefault();
    const targetId = ui.resumePromptTaskId;
    const task = targetId ? taskById(targetId) : null;
    ui.resumePromptTaskId = null;
    if (task && isOpen(task)) {
      const value = inputEl.value.trim().slice(0, NEXT_STEP_MAX);
      if (task.seriesId) applyOccurrenceFields(task, { nextStep: value });
      else task.nextStep = value;
      state.isDemo = false;
      saveState();
      renderAll();
      showToast(value ? "Wiedereinstieg gemerkt." : "Wiedereinstieg geleert.");
      return;
    }
    renderAll();
  });
  const dismiss = barEl.querySelector("[data-resume-dismiss]");
  if (dismiss) {
    dismiss.addEventListener("click", () => {
      ui.resumePromptTaskId = null;
      renderAll();
    });
  }
}

bindResumeBar(dom.focusResumeBar, dom.focusResumeInput);
bindResumeBar(dom.dayFocusResumeBar, dom.dayFocusResumeInput);

/* --------------------------------------------------------------------------
   Ideen-Inbox: park a thought in seconds, without day, duration or priority.
   Ideas live in state.ideas, apart from tasks, so they never count as load,
   never block calendar time and never show up in the focus. Only "Zur
   Aufgabe" turns one into a task – through the normal task dialog.
   -------------------------------------------------------------------------- */

function ideaById(ideaId) {
  return (state.ideas || []).find((idea) => idea.id === ideaId) || null;
}

function renderIdeasTabCount() {
  if (!dom.ideasTabCount) return;
  const open = (state.ideas || []).filter((idea) => isPlainIdea(idea) && !idea.archived).length;
  dom.ideasTabCount.hidden = open === 0;
  dom.ideasTabCount.textContent = String(open);
  dom.ideasTabCount.setAttribute("aria-label", `${open} offene ${plural(open, "Idee", "Ideen")}`);
}

function ideaAge(createdAt) {
  const days = daysBetween(new Date(), new Date(createdAt));
  if (days <= 0) return "heute";
  if (days === 1) return "gestern";
  if (days < 14) return `vor ${days} Tagen`;
  const weeks = Math.round(days / 7);
  return weeks < 9 ? `vor ${weeks} Wochen` : `seit ${formatDayShort(new Date(createdAt))}`;
}

/* ---- Shared atlas pieces (goals and ideas) ------------------------------- */

const ATLAS_MOSAIC_LIMIT = 240;

function parentTaskStatus(task, todayKey) {
  if (isCancelled(task)) return "cancelled";
  if (task.done) return "done";
  if (task.repeat && !task.seriesId) return "series";
  if (!task.day) return "unplanned";
  return task.day < todayKey ? "overdue" : "planned";
}

/** One square per task, ordered like a progress bar: done, overdue, planned, without day. */
function taskMosaicMarkup(tasks) {
  if (!tasks.length) return "";
  const todayKey = isoDate(new Date());
  const rank = { done: 0, overdue: 1, planned: 2, unplanned: 3, series: 4 };
  const labels = { done: "erledigt", overdue: "überfällig", planned: "eingeplant", unplanned: "ohne Tag", series: "wiederkehrend" };
  const cells = tasks.map((task) => ({ task, status: parentTaskStatus(task, todayKey) }))
    .sort((a, b) => rank[a.status] - rank[b.status]);
  const counts = cells.reduce((acc, cell) => ({ ...acc, [cell.status]: (acc[cell.status] || 0) + 1 }), {});
  const summary = Object.keys(rank).filter((key) => counts[key]).map((key) => `${counts[key]} ${labels[key]}`).join(", ");
  const shown = cells.slice(0, ATLAS_MOSAIC_LIMIT);
  return `
    <div class="task-mosaic" role="img" aria-label="Aufgabenmosaik: ${escapeHtml(summary)}">
      ${shown.map(({ task, status }) => `<span class="mosaic-cell is-${status}" data-mosaic-task="${escapeHtml(task.id)}" title="${escapeHtml(`${task.title} · ${labels[status]}`)}"></span>`).join("")}
      ${cells.length > shown.length ? `<span class="mosaic-more">+${cells.length - shown.length}</span>` : ""}
    </div>
    <ul class="mosaic-legend" aria-hidden="true">
      ${Object.keys(rank).filter((key) => counts[key]).map((key) => `<li><i class="is-${key}"></i>${counts[key]} ${labels[key]}</li>`).join("")}
    </ul>`;
}

/** Task row used in goal and idea details (`prefix` = "goal" | "idea" keeps the data attributes). */
function parentTaskRowMarkup(task, prefix, todayKey) {
  const tid = escapeHtml(task.id);
  const tTitle = escapeHtml(task.title);
  if (task.repeat && !task.seriesId) return parentSeriesMarkup(task, prefix, todayKey);
  const status = parentTaskStatus(task, todayKey);
  const dayLabel = isISODate(task.day) ? formatDayShort(parseISODate(task.day)) : "Ungeplant";
  const waiting = isOpen(task) && Array.isArray(task.dependsOn) && task.dependsOn.some((id) => {
    const other = taskById(id);
    return other && isOpen(other);
  });
  return `
    <li class="goal-task-item linked-task-item ${task.done ? "is-done" : ""} ${!task.day ? "is-unscheduled" : ""} is-${status}" data-row-task="${tid}" data-task-title="${escapeHtml(fold(task.title))}">
      <button type="button" class="linked-task-check" ${isCancelled(task) ? "disabled" : ""} data-${prefix}-complete-task="${tid}" aria-label="${escapeHtml(task.done ? `„${task.title}“ wieder öffnen` : `„${task.title}“ erledigen`)}" aria-pressed="${task.done}">
        <span aria-hidden="true">${task.done ? "✓" : "○"}</span>
      </button>
      <button type="button" class="goal-task-link linked-task-open ${task.done ? "is-done" : ""}" data-${prefix}-open-task="${tid}">
        <span class="goal-task-title linked-task-title">${priorityMark(task)}${renderIcon(task.icon)}${tTitle}${isCancelled(task) ? " · storniert" : ""}</span>
        ${waiting ? '<span class="task-waiting-tag" title="Wartet auf einen offenen Vorgänger">wartet</span>' : ""}
        <span class="goal-task-day linked-task-day ${!task.day ? "is-unscheduled" : ""} ${status === "overdue" ? "is-overdue" : ""}">${escapeHtml(dayLabel)}</span>
      </button>
      ${!task.day && isOpen(task) ? `<button type="button" class="triage-btn is-quiet linked-task-plan" data-${prefix}-schedule-task="${tid}" aria-label="„${tTitle}“ einplanen">Einplanen</button>` : ""}
    </li>`;
}

const goalTaskGroups = new Map();

/** Grouped, collapsible task lists; the open state of each group survives re-renders. */
function parentTaskGroupsMarkup(parent, groups, prefix) {
  const todayKey = isoDate(new Date());
  const title = escapeHtml(parent.title);
  return groups.filter(([, , items]) => items.length).map(([key, label, items]) => {
    const groupId = `${parent.id}:${key}`;
    const expanded = goalTaskGroups.has(groupId) ? goalTaskGroups.get(groupId) : key !== "done";
    return `<details class="goal-task-group" data-task-group="${escapeHtml(groupId)}" ${expanded ? "open" : ""}>
      <summary><span class="task-group-label">${label}</span><span class="task-group-count">${items.length}</span><button type="button" class="task-group-copy" data-copy-group="${escapeHtml(groupId)}" title="Titel dieser Gruppe kopieren" aria-label="Titel der Gruppe „${label}“ kopieren"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Kopieren</button></summary>
      <ul class="goal-tasks-list" aria-label="${label} – ${title}">${items.map((task) => parentTaskRowMarkup(task, prefix, todayKey)).join("")}</ul>
    </details>`;
  }).join("");
}

function rememberTaskGroups(container) {
  if (!container) return;
  // Native toggle events are queued: read live state before replacing nodes,
  // even when a refresh immediately follows the user's click.
  container.querySelectorAll("[data-task-group]").forEach((group) => {
    goalTaskGroups.set(group.dataset.taskGroup, group.open);
  });
}

function taskFilterMarkup(parentId, count) {
  if (count < 8) return "";
  const value = ui.parentTaskFilter && ui.parentTaskFilter.id === parentId ? ui.parentTaskFilter.query : "";
  return `
    <div class="ideas-search atlas-task-filter" role="search">
      <svg class="icon" aria-hidden="true"><use href="#i-search"/></svg>
      <input type="search" data-parent-task-filter="${escapeHtml(parentId)}" value="${escapeHtml(value)}" placeholder="${count} Aufgaben filtern …" aria-label="Aufgaben dieses Eintrags filtern" autocomplete="off" spellcheck="false">
    </div>`;
}

function applyParentTaskFilter(container) {
  if (!container) return;
  const input = container.querySelector("[data-parent-task-filter]");
  if (!input) return;
  const words = fold(input.value).split(/\s+/).filter(Boolean);
  container.querySelectorAll("[data-task-title]").forEach((row) => {
    row.hidden = words.length > 0 && !words.every((word) => row.dataset.taskTitle.includes(word));
  });
  if (words.length) container.querySelectorAll(".goal-task-group").forEach((group) => { group.open = true; });
}

function statsMarkup(items) {
  return items.map(([label, value, hint]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(String(value))}${hint ? `<small>${escapeHtml(hint)}</small>` : ""}</dd></div>`).join("");
}

/** Narrow screens show either the index or the detail; wide screens always both. */
function setAtlasDetail(atlas, showDetail) {
  if (atlas) atlas.classList.toggle("is-detail", Boolean(showDetail));
}

function focusAtlasDetail(container) {
  if (!container) return;
  const narrow = window.matchMedia("(max-width: 900px)").matches;
  if (narrow) container.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
}

/** Arrow keys move through an atlas index like a list box. */
function handleAtlasKeys(event, selector) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const rows = Array.from(event.currentTarget.querySelectorAll(selector));
  const index = rows.indexOf(document.activeElement);
  if (index < 0) return;
  event.preventDefault();
  const next = rows[Math.max(0, Math.min(rows.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)))];
  if (next) {
    next.focus();
    next.click();
    next.focus();
  }
}

/* ---- Ideas atlas --------------------------------------------------------- */

function ideaMetaParts(idea) {
  const category = idea.category ? CATEGORIES[idea.category] : null;
  const chip = category
    ? `<span class="idea-cat" style="--cat:${category.color};--cat-ink:${category.ink}">${categoryIcon(idea.category)}${escapeHtml(category.label)}</span>`
    : "";
  const converted = idea.convertedTo
    ? `<span class="idea-converted">→ Aufgabe ${idea.convertedTo.day ? `am ${formatDayShort(parseISODate(idea.convertedTo.day))}` : "(ungeplant)"}</span>`
    : "";
  return [chip, converted, `<span>${idea.archived ? "geparkt " : ""}${ideaAge(idea.createdAt)}</span>`].filter(Boolean);
}

function ideaRowMarkup(idea) {
  const title = escapeHtml(idea.title);
  const id = escapeHtml(idea.id);
  const selected = ui.selectedIdeaId === idea.id;
  const category = idea.category ? CATEGORIES[idea.category] : null;
  const { open: openLinked, done: doneLinked } = ideaTasks(idea.id, state.tasks || []);
  const total = openLinked.length + doneLinked.length;
  const percent = total ? Math.round((doneLinked.length / total) * 100) : 0;
  const side = total
    ? `<span class="atlas-row-side" aria-label="${doneLinked.length} von ${total} Aufgaben erledigt"><span class="atlas-ring is-small" style="--p:${percent}" aria-hidden="true"></span><small>${doneLinked.length}/${total}</small></span>`
    : "";
  return `
    <li class="idea-row atlas-item ${idea.archived ? "is-archived" : ""} ${selected ? "is-selected" : ""}" data-idea-row="${id}">
      <button type="button" class="atlas-row idea-open" data-idea-select="${id}" aria-current="${selected ? "true" : "false"}" aria-describedby="idea-meta-${id}">
        <span class="atlas-glyph" ${category ? `style="--cat:${category.color};--cat-ink:${category.ink}"` : ""} aria-hidden="true">${renderIcon(idea.icon) || categoryIcon(idea.category || "sonstiges")}</span>
        <span class="atlas-row-main">
          <strong>${title}</strong>
          <small class="idea-meta" id="idea-meta-${id}">${ideaMetaParts(idea).join('<span aria-hidden="true">·</span>')}</small>
        </span>
        ${side}
      </button>
    </li>`;
}

function ideaDetailMarkup(idea) {
  const title = escapeHtml(idea.title);
  const id = escapeHtml(idea.id);
  const { open: openLinked, done: doneLinked } = ideaTasks(idea.id, state.tasks || []);
  const linked = [...openLinked, ...doneLinked];
  const actions = idea.archived
    ? `${idea.convertedTo ? "" : `<button type="button" class="triage-btn is-primary" data-idea-action="restore" data-idea-id="${id}" aria-label="„${title}“ zurück in die Inbox">Zurückholen</button>`}
       <button type="button" class="triage-btn" data-idea-action="edit" data-idea-id="${id}">Ansehen</button>
       ${linked.length ? `<button type="button" class="triage-btn" data-idea-action="dashboard" data-idea-id="${id}"><svg class="icon" aria-hidden="true"><use href="#i-cockpit"/></svg>Cockpit</button>` : ""}
       <button type="button" class="triage-btn is-quiet" data-idea-action="delete" data-idea-id="${id}" aria-label="„${title}“ endgültig löschen">Löschen</button>`
    : `<button type="button" class="triage-btn is-primary" data-idea-action="add-task" data-idea-id="${id}" aria-label="Aufgabe zu „${title}“ anlegen">+ Aufgabe</button>
       <button type="button" class="triage-btn" data-idea-action="convert" data-idea-id="${id}" aria-label="„${title}“ als Aufgabe planen">Zur Aufgabe</button>
       <button type="button" class="triage-btn" data-idea-action="to-goal" data-idea-id="${id}" aria-label="„${title}“ in ein Ziel umwandeln">In Ziel umwandeln</button>
       <button type="button" class="triage-btn" data-idea-action="dashboard" data-idea-id="${id}"><svg class="icon" aria-hidden="true"><use href="#i-cockpit"/></svg>Cockpit</button>
       <button type="button" class="triage-btn" data-idea-action="edit" data-idea-id="${id}">Bearbeiten</button>
       <button type="button" class="triage-btn is-quiet" data-idea-action="archive" data-idea-id="${id}" aria-label="„${title}“ archivieren">Archivieren</button>`;
  const groups = [
    ["series", "Wiederkehrend", openLinked.filter((task) => task.repeat)],
    ["open", "Offen", openLinked.filter((task) => !task.repeat)],
    ["done", "Erledigt", doneLinked],
    ["cancelled", "Storniert", state.tasks.filter((t) => t.ideaId === idea.id && isCancelled(t) && visibleTask(t))],
  ];
  const percent = linked.length ? Math.round((doneLinked.length / linked.length) * 100) : 0;
  return `
    <article class="atlas-card idea-detail ${idea.archived ? "is-archived" : ""}" data-idea-detail="${id}">
      <button type="button" class="atlas-back" data-atlas-back="ideas"><svg class="icon" aria-hidden="true"><use href="#i-chevron-left"/></svg>Alle Ideen</button>
      <header class="atlas-card-head">
        <p class="atlas-kicker">${idea.archived ? "Archivierte Idee" : "Idee"}<span aria-hidden="true">·</span>${ideaMetaParts(idea).join('<span aria-hidden="true">·</span>')}</p>
        <h2 class="atlas-title"><button type="button" class="atlas-title-btn" data-idea-action="edit" data-idea-id="${id}" aria-label="Idee „${title}“ bearbeiten">${renderIcon(idea.icon)}${title}</button></h2>
        ${idea.notes ? `<p class="idea-notes atlas-notes" data-idea-action="edit" data-idea-id="${id}">${richNote(idea.notes)}</p>` : ""}
      </header>
      <div class="atlas-actions idea-actions" role="group" aria-label="Aktionen für „${title}“">${actions}</div>
      ${groups.some(([, , items]) => items.length) ? `
        <section class="atlas-progress" aria-label="Fortschritt: ${percent} Prozent">
          <div class="goal-progress-row"><span>${doneLinked.length} von ${linked.length} ${plural(linked.length, "Aufgabe", "Aufgaben")} erledigt</span><strong>${percent} %</strong></div>
          ${taskMosaicMarkup(linked)}
        </section>
        <div class="atlas-task-tools">
          ${taskFilterMarkup(idea.id, linked.length)}
          <button type="button" class="triage-btn copy-titles" data-copy-titles="${id}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Aufgabentitel kopieren</button>
        </div>
        ${parentTaskGroupsMarkup(idea, groups, "idea")}`
    : `<p class="atlas-empty-tasks">${idea.archived ? "Keine verknüpften Aufgaben." : "Noch keine Aufgaben. Mit <strong>+ Aufgabe</strong> legst du Schritte an, die ungeplant bleiben, bis du ihnen einen Tag gibst."}</p>`}
    </article>`;
}

function renderIdeas() {
  if (!dom.ideasView) return;
  const ideas = state.ideas || [];
  const query = ui.ideaQuery.trim();
  const { open, archived } = partitionIdeas(filterIdeas(ideas, query));
  const plain = ideas.filter((idea) => isPlainIdea(idea));
  const totalOpen = plain.filter((idea) => !idea.archived).length;
  const totalArchived = plain.filter((idea) => idea.archived).length;

  if (dom.ideaSearch.value !== ui.ideaQuery) dom.ideaSearch.value = ui.ideaQuery;
  dom.ideaSearchClear.hidden = !query;
  dom.ideasCount.textContent = query
    ? `${open.length + archived.length} ${plural(open.length + archived.length, "Treffer", "Treffer")} zu „${query}“`
    : `${totalOpen} ${plural(totalOpen, "Idee", "Ideen")} geparkt`;

  const visible = [...open, ...archived];
  if (!visible.some((idea) => idea.id === ui.selectedIdeaId)) {
    ui.selectedIdeaId = open.length ? open[0].id : null;
  }
  const selected = ui.selectedIdeaId ? ideaById(ui.selectedIdeaId) : null;

  if (dom.ideasStats) {
    const withTasks = plain.filter((idea) => !idea.archived && (state.tasks || []).some((task) => task.ideaId === idea.id)).length;
    dom.ideasStats.innerHTML = statsMarkup([
      ["Inbox", totalOpen],
      ["Mit Aufgaben", withTasks],
      ["Archiv", totalArchived],
    ]);
  }

  rememberTaskGroups(dom.ideaDetail);
  dom.ideasList.innerHTML = open.map(ideaRowMarkup).join("");
  dom.ideasEmpty.hidden = open.length > 0;
  dom.ideasEmpty.textContent = query
    ? (archived.length ? "In der Inbox nichts dazu – aber im Archiv." : `Keine Idee zu „${query}“.`)
    : "Noch nichts geparkt. Halte oben fest, was dir durch den Kopf geht – ohne Datum, ohne Dauer.";

  dom.ideasArchive.hidden = totalArchived === 0;
  dom.ideasArchiveCount.textContent = String(query ? archived.length : totalArchived);
  dom.ideasArchiveList.innerHTML = archived.map(ideaRowMarkup).join("");
  if (query && archived.length && !open.length) dom.ideasArchive.open = true;
  if (selected && selected.archived) dom.ideasArchive.open = true;

  if (dom.ideaDetail) {
    dom.ideaDetail.innerHTML = selected
      ? ideaDetailMarkup(selected)
      : '<div class="atlas-placeholder"><p>Wähle links eine Idee, um ihre Aufgaben und Aktionen zu sehen.</p></div>';
    applyParentTaskFilter(dom.ideaDetail);
  }
  setAtlasDetail(dom.ideasAtlas, ui.atlasDetail.ideas && selected);
}

/** Adds a parked idea (with undo) and returns it. */
function addIdea({ title, icon = null, notes = "", category = null }) {
  const idea = createIdea({ icon, id: uid("idea"), title, notes, category });
  if (!idea) return null;
  state.ideas = state.ideas || [];
  state.ideas.push(idea);
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`Idee geparkt: „${idea.title}“`, {
    label: "Rückgängig",
    action: () => {
      state.ideas = state.ideas.filter((item) => item.id !== idea.id);
      saveState();
      renderAll();
    },
  });
  return idea;
}

function captureIdeaFromInput() {
  const { title, category } = parseIdeaText(dom.ideaCaptureInput.value);
  if (!title) {
    dom.ideaCaptureInput.focus();
    return;
  }
  addIdea({ title, category });
  dom.ideaCaptureInput.value = "";
  dom.ideaCaptureInput.focus();
}

function populateIdeaCategorySelect() {
  if (!dom.ideaCategory) return;
  dom.ideaCategory.innerHTML = '<option value="">Ohne Kategorie</option>'
    + Object.entries(CATEGORIES).map(([key, category]) => `<option value="${key}" ${category.archived ? "disabled" : ""}>${escapeHtml(category.label)}${category.archived ? " (archiviert)" : ""}</option>`).join("");
}

/** Opens the small idea dialog: empty for a quick capture (key I), filled to edit. */
function openIdeaDialog(ideaId = null) {
  const idea = ideaId ? ideaById(ideaId) : null;
  if (ideaId && !idea) return;
  ui.editingIdeaId = idea ? idea.id : null;
  dom.ideaForm.reset();
  dom.ideaTitle.setCustomValidity("");
  dom.ideaDialogKicker.textContent = idea ? (idea.archived ? "Archivierte Idee" : "Idee") : "Idee parken";
  dom.ideaDialogHeading.textContent = idea ? "Idee ansehen und bearbeiten" : "Was geht dir durch den Kopf?";
  setIconPicker("idea", idea?.icon);
  dom.ideaTitle.value = idea ? idea.title : "";
  dom.ideaNotes.value = idea ? idea.notes : "";
  dom.ideaCategory.value = idea && idea.category ? idea.category : "";
  dom.saveIdeaBtn.textContent = idea ? "Speichern" : "Parken";
  dom.deleteIdeaBtn.hidden = !idea;
  dom.convertIdeaBtn.hidden = !idea || Boolean(idea.convertedTo) || isGoal(idea);
  if (dom.convertIdeaToGoalBtn) {
    dom.convertIdeaToGoalBtn.hidden = !idea || Boolean(idea.convertedTo) || Boolean(idea.archived) || isGoal(idea);
  }
  ui.ideaFormStart = ideaFormSnapshot();
  hideCloseGuard(dom.ideaDialog);
  if (!dom.ideaDialog.open) dom.ideaDialog.showModal();
  document.body.classList.add("modal-open");
  window.setTimeout(() => {
    dom.ideaTitle.focus();
    if (idea) dom.ideaTitle.select();
  }, 40);
}

function ideaFormSnapshot() {
  return JSON.stringify([iconValue("idea"), dom.ideaTitle.value.trim(), dom.ideaNotes.value.trim(), dom.ideaCategory.value]);
}

/* --------------------------------------------------------------------------
   Closing windows from the keyboard: Esc (as always) and Alt+Q.

   Ctrl+Q is not used on purpose: Firefox on Linux quits the whole browser
   with it (a page cannot stop that), macOS quits with Cmd+Q, and Firefox on
   Windows quits with Ctrl+Shift+Q, one finger away. Alt+Q has no browser or
   system meaning on Windows and does not collide with AltGr+Q ("@").
   Unsaved changes are never dropped silently: the first press asks, a second
   press (or "Verwerfen") discards. Closing never saves, deletes or changes data.
   -------------------------------------------------------------------------- */

const CLOSE_SHORTCUT_LABEL = "Alt+Q";

function isCloseShortcut(event) {
  return event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
    && event.code === "KeyQ" && !event.repeat && !event.isComposing;
}

function topOpenDialog() {
  const open = Array.from(document.querySelectorAll("dialog[open]"));
  return open.length ? open[open.length - 1] : null;
}

function dialogIsDirty(dialog) {
  if (dialog === dom.taskDialog) {
    return Boolean(ui.dialogFormStart) && !sameValue(dialogFormValues(), ui.dialogFormStart);
  }
  if (dialog === dom.ideaDialog) return Boolean(ui.ideaFormStart) && ideaFormSnapshot() !== ui.ideaFormStart;
  return false;
}

function hideCloseGuard(dialog) {
  if (!dialog) return;
  delete dialog.dataset.closeGuard;
  const guard = dialog.querySelector(".close-guard");
  if (guard) guard.remove();
}

function showCloseGuard(dialog) {
  hideCloseGuard(dialog);
  dialog.dataset.closeGuard = "armed";
  const guard = document.createElement("div");
  guard.className = "close-guard";
  guard.setAttribute("role", "alert");
  guard.innerHTML = `
    <p><strong>Ungespeicherte Änderungen.</strong> Noch einmal <kbd>Esc</kbd> oder <kbd>${CLOSE_SHORTCUT_LABEL}</kbd> verwirft sie.</p>
    <div class="close-guard-actions">
      <button type="button" class="btn btn-secondary" data-close-guard="keep">Weiter bearbeiten</button>
      <button type="button" class="btn btn-primary" data-close-guard="discard">Verwerfen und schließen</button>
    </div>`;
  const card = dialog.querySelector(".modal-card") || dialog;
  const head = card.querySelector(".modal-head");
  if (head) head.after(guard);
  else card.prepend(guard);
  const keep = guard.querySelector("[data-close-guard='keep']");
  if (keep) keep.focus();
}

function closeDialogNow(dialog) {
  hideCloseGuard(dialog);
  if (dialog === dom.taskDialog) closeTaskDialog();
  else if (dialog === dom.completeTaskDialog) closeCompleteTaskDialog();
  else if (dialog === dom.poolDialog) closePoolDialog();
  else if (dialog === dom.ideaDialog) closeIdeaDialog();
  else if (dialog === dom.moveDialog) closeMoveDialog();
  else if (dialog === dom.importPreviewDialog) closeImportPreview();
  else if (dialog === dom.dashboardDialog) closeDashboard();
  else if (dialog.open) dialog.close();
  // The browser moves focus out of a closed dialog only at its next render;
  // until then the next key (e.g. "I") would land in a hidden field.
  if (dialog.contains(document.activeElement)) document.activeElement.blur();
}

/** Closes the dialog, or asks first when it holds unsaved input. Returns true when it closed. */
function requestCloseDialog(dialog) {
  if (dialogIsDirty(dialog) && dialog.dataset.closeGuard !== "armed") {
    showCloseGuard(dialog);
    return false;
  }
  closeDialogNow(dialog);
  return true;
}

function closeIdeaDialog() {
  hideCloseGuard(dom.ideaDialog);
  ui.ideaFormStart = null;
  if (dom.ideaDialog.open) dom.ideaDialog.close();
  document.body.classList.remove("modal-open");
  ui.editingIdeaId = null;
}

function saveIdeaFromDialog(event) {
  event.preventDefault();
  const parsed = parseIdeaText(dom.ideaTitle.value);
  if (!parsed.title) {
    dom.ideaTitle.setCustomValidity("Gib der Idee ein paar Worte.");
    dom.ideaTitle.reportValidity();
    return;
  }
  const category = dom.ideaCategory.value || parsed.category || null;
  const icon = iconValue("idea");
  const notes = dom.ideaNotes.value.trim();
  const idea = ui.editingIdeaId ? ideaById(ui.editingIdeaId) : null;
  if (ui.editingIdeaId && !idea) {
    // Deleted in another tab meanwhile: keep the text as a new idea instead of losing it.
    closeIdeaDialog();
    addIdea({ title: parsed.title, notes, category, icon });
    return;
  }
  closeIdeaDialog();
  if (!idea) {
    addIdea({ title: parsed.title, notes, category, icon });
    return;
  }
  Object.assign(idea, { icon, title: parsed.title, notes: notes.slice(0, 500), category, updatedAt: Date.now() });
  saveState();
  renderAll();
  showToast("Idee gespeichert.");
}

function setIdeaArchived(ideaId, archived) {
  const idea = ideaById(ideaId);
  if (!idea) return;
  idea.archived = archived;
  idea.updatedAt = Date.now();
  // Archiving moves on to the next idea in the inbox; restoring keeps it in view.
  if (archived && ui.selectedIdeaId === ideaId) ui.selectedIdeaId = null;
  if (!archived) ui.selectedIdeaId = ideaId;
  saveState();
  renderAll();
  showToast(archived ? `„${idea.title}“ archiviert.` : `„${idea.title}“ ist zurück in der Inbox.`, {
    label: "Rückgängig",
    action: () => {
      const current = ideaById(ideaId);
      if (!current) return;
      current.archived = !archived;
      saveState();
      renderAll();
    },
  });
}

function deleteIdea(ideaId) {
  const index = (state.ideas || []).findIndex((idea) => idea.id === ideaId);
  if (index < 0) return;
  const [removed] = state.ideas.splice(index, 1);
  const unlinked = [];
  const fallbackDay = isoDate(new Date());
  (state.tasks || []).forEach((task) => {
    if (task.ideaId === ideaId) {
      unlinked.push({ id: task.id, day: task.day });
      task.ideaId = null;
      if (!task.day && !task.goalId) task.day = fallbackDay;
    }
  });
  saveState();
  renderAll();
  showToast(`„${removed.title}“ gelöscht.`, {
    label: "Rückgängig",
    action: () => {
      if (ideaById(removed.id)) return;
      const restored = markRestored(removed, Date.now());
      state.ideas.splice(Math.min(index, state.ideas.length), 0, restored);
      unlinked.forEach((info) => {
        const t = state.tasks.find((item) => item.id === info.id);
        if (t) {
          t.ideaId = restored.id;
          t.day = info.day;
        }
      });
      saveState();
      renderAll();
    },
  });
}

/** Opens the task dialog prefilled from the idea; the idea is archived only once the task is saved. */
function convertIdea(ideaId) {
  const idea = ideaById(ideaId);
  if (!idea || idea.convertedTo) return;
  closeIdeaDialog();
  openTaskDialog(null, isoDate(new Date()), { fromIdea: idea.id });
}

function selectIdea(ideaId) {
  ui.selectedIdeaId = ideaId;
  ui.atlasDetail.ideas = true;
  renderIdeas();
  focusAtlasDetail(dom.ideaDetail);
}

function handleIdeaListClick(event) {
  const selectBtn = event.target.closest("[data-idea-select]");
  if (selectBtn) {
    selectIdea(selectBtn.dataset.ideaSelect);
    return;
  }
  if (event.target.closest("[data-atlas-back]")) {
    ui.atlasDetail.ideas = false;
    renderIdeas();
    return;
  }
  const mosaic = event.target.closest("[data-mosaic-task]");
  if (mosaic) {
    openTaskDialog(mosaic.dataset.mosaicTask);
    return;
  }
  const completeBtn = event.target.closest("[data-idea-complete-task]");
  if (completeBtn) {
    const task = taskById(completeBtn.dataset.ideaCompleteTask);
    if (task) {
      if (task.done) setTaskDone(task, false, event);
      else requestTaskCompletion(task, event);
    }
    return;
  }
  const openTaskBtn = event.target.closest("[data-idea-open-task]");
  if (openTaskBtn) {
    openTaskDialog(openTaskBtn.dataset.ideaOpenTask);
    return;
  }
  const scheduleBtn = event.target.closest("[data-idea-schedule-task]");
  if (scheduleBtn) {
    openMoveDialog(scheduleBtn.dataset.ideaScheduleTask);
    return;
  }
  const button = event.target.closest("[data-idea-action]");
  if (!button) return;
  const ideaId = button.dataset.ideaId;
  const action = button.dataset.ideaAction;
  if (action === "edit") openIdeaDialog(ideaId);
  else if (action === "add-task") openTaskDialog(null, defaultDayForNewTask(), { fromIdeaTask: ideaId });
  else if (action === "convert") convertIdea(ideaId);
  else if (action === "to-goal") convertIdeaToGoalAndOpen(ideaId);
  else if (action === "dashboard") openDashboard(ideaId);
  else if (action === "archive") setIdeaArchived(ideaId, true);
  else if (action === "restore") setIdeaArchived(ideaId, false);
  else if (action === "delete") deleteIdea(ideaId);
}

populateIdeaCategorySelect();
dom.ideaCaptureForm.addEventListener("submit", (event) => {
  event.preventDefault();
  captureIdeaFromInput();
});
dom.ideaSearch.addEventListener("input", () => {
  ui.ideaQuery = dom.ideaSearch.value;
  renderIdeas();
});
dom.ideaSearch.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dom.ideaSearch.value) {
    event.preventDefault();
    ui.ideaQuery = "";
    renderIdeas();
  }
});
dom.ideaSearchClear.addEventListener("click", () => {
  ui.ideaQuery = "";
  renderIdeas();
  dom.ideaSearch.focus();
});
dom.ideasList.addEventListener("click", handleIdeaListClick);
dom.ideasArchiveList.addEventListener("click", handleIdeaListClick);
if (dom.ideaDetail) dom.ideaDetail.addEventListener("click", handleIdeaListClick);
[dom.ideasList, dom.ideasArchiveList].forEach((list) => list.addEventListener("keydown", (event) => handleAtlasKeys(event, "[data-idea-select]")));
dom.ideaForm.addEventListener("submit", saveIdeaFromDialog);
dom.ideaTitle.addEventListener("input", () => dom.ideaTitle.setCustomValidity(""));
dom.ideaDialog.querySelectorAll("[data-close-idea]").forEach((button) => button.addEventListener("click", closeIdeaDialog));
dom.ideaDialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  ui.editingIdeaId = null;
});
dom.deleteIdeaBtn.addEventListener("click", () => {
  const ideaId = ui.editingIdeaId;
  closeIdeaDialog();
  if (ideaId) deleteIdea(ideaId);
});
dom.convertIdeaBtn.addEventListener("click", () => {
  if (ui.editingIdeaId) convertIdea(ui.editingIdeaId);
});
if (dom.convertIdeaToGoalBtn) {
  dom.convertIdeaToGoalBtn.addEventListener("click", () => {
    const ideaId = ui.editingIdeaId;
    closeIdeaDialog();
    if (ideaId) convertIdeaToGoalAndOpen(ideaId);
  });
}

/* --------------------------------------------------------------------------
   Ziele-System (Idee -> Ziel -> Aufgaben)
   -------------------------------------------------------------------------- */

function goalById(id) {
  if (!id) return null;
  const item = (state.ideas || []).find((entry) => entry.id === id);
  return isGoal(item) ? item : null;
}

/** Subtle clickable badge on task cards linking back to the parent goal. */
function goalBadgeMarkup(task, compact = false) {
  if (!task) return "";
  const idea = ideaById(task.ideaId);
  const source = idea && isPlainIdea(idea)
    ? `<button type="button" class="task-goal-chip" data-open-idea="${escapeHtml(idea.id)}" title="Idee: ${escapeHtml(idea.title)}"><span>Idee · ${escapeHtml(idea.title)}</span></button>` : "";
  if (!task.goalId) return source;
  const goal = goalById(task.goalId);
  if (!goal) return source;
  const title = escapeHtml(goal.title);
  const shortTitle = compact && goal.title.length > 22 ? `${escapeHtml(goal.title.slice(0, 20))}…` : title;
  return `<button type="button" class="task-goal-chip" data-open-goal="${escapeHtml(goal.id)}" title="Ziel: ${title}" aria-label="Zum Ziel „${title}“"><svg class="icon" aria-hidden="true"><use href="#i-target"/></svg><span>${shortTitle}</span></button>${source}`;
}

function renderGoalsTabCount() {
  if (!dom.goalsTabCount) return;
  const active = goalsFromIdeas(state.ideas || []).filter((g) => (g.goalStatus || "active") === "active").length;
  dom.goalsTabCount.hidden = active === 0;
  dom.goalsTabCount.textContent = String(active);
  dom.goalsTabCount.setAttribute("aria-label", `${active} ${plural(active, "aktives Ziel", "aktive Ziele")}`);
}

function populateGoalCategorySelect() {
  if (!dom.goalCategory) return;
  dom.goalCategory.innerHTML = '<option value="">Ohne Kategorie</option>'
    + Object.entries(CATEGORIES).map(([key, category]) => `<option value="${key}" ${category.archived ? "disabled" : ""}>${escapeHtml(category.label)}${category.archived ? " (archiviert)" : ""}</option>`).join("");
}

function populateGoalParentSelect(editingGoalId = null, selectedParentId = null) {
  if (!dom.goalParent) return;
  const allGoals = goalsFromIdeas(state.ideas || []);
  const options = ['<option value="">Kein Oberziel (oberste Ebene)</option>'];
  goalTreeOrder(allGoals).forEach(({ goal, depth }) => {
    if (editingGoalId && !canNestGoal(editingGoalId, goal.id, allGoals)) return;
    if (goal.goalStatus === "archived" && goal.id !== selectedParentId) return;
    const indent = depth > 0 ? `${"— ".repeat(Math.min(depth, 6))}` : "";
    const statusSuffix = goal.goalStatus && goal.goalStatus !== "active" ? ` (${GOAL_STATUSES[goal.goalStatus]})` : "";
    options.push(`<option value="${escapeHtml(goal.id)}">${escapeHtml(indent + goal.title + statusSuffix)}</option>`);
  });
  dom.goalParent.innerHTML = options.join("");
  const validSelected = selectedParentId && (!editingGoalId || canNestGoal(editingGoalId, selectedParentId, allGoals)) && goalById(selectedParentId);
  dom.goalParent.value = validSelected ? selectedParentId : "";
}

function populateTaskGoalSelect(selectedGoalId = null) {
  if (!dom.taskGoal) return;
  const options = ['<option value="">Kein Ziel</option>'];
  goalTreeOrder(goalsFromIdeas(state.ideas || [])).forEach(({ goal, depth }) => {
    if (goal.goalStatus === "archived" && goal.id !== selectedGoalId) return;
    const indent = depth > 0 ? `${"— ".repeat(Math.min(depth, 6))}` : "";
    const statusSuffix = goal.goalStatus && goal.goalStatus !== "active" ? ` (${GOAL_STATUSES[goal.goalStatus]})` : "";
    options.push(`<option value="${escapeHtml(goal.id)}">${escapeHtml(indent + goal.title + statusSuffix)}</option>`);
  });
  dom.taskGoal.innerHTML = options.join("");
  dom.taskGoal.value = selectedGoalId && goalById(selectedGoalId) ? selectedGoalId : "";
}

function populateTaskIdeaSelect(selectedIdeaId = null) {
  if (!dom.taskIdea) return;
  const ideas = (state.ideas || []).filter((item) => isPlainIdea(item) && !item.archived);
  const options = ['<option value="">Keine Idee</option>'];
  ideas.forEach((idea) => {
    options.push(`<option value="${escapeHtml(idea.id)}">${escapeHtml(idea.title)}</option>`);
  });
  if (selectedIdeaId) {
    const existing = ideaById(selectedIdeaId);
    if (existing && isPlainIdea(existing) && existing.archived) {
      options.push(`<option value="${escapeHtml(existing.id)}">${escapeHtml(existing.title)} (Archiv)</option>`);
    }
  }
  dom.taskIdea.innerHTML = options.join("");
  dom.taskIdea.value = selectedIdeaId && ideaById(selectedIdeaId) ? selectedIdeaId : "";
}

/**
 * Idempotently converts an idea into a goal, switches to the Goals view,
 * and offers an undo toast that restores the original idea snapshot.
 */
function convertIdeaToGoalAndOpen(ideaId) {
  const index = (state.ideas || []).findIndex((item) => item.id === ideaId);
  if (index < 0) return null;
  const original = clone(state.ideas[index]);
  const outcome = convertIdeaToGoal(state.ideas[index]);
  if (!outcome.ok || !outcome.goal) {
    if (outcome.reason === "converted_to_task") {
      showToast("Diese Idee wurde bereits in eine Aufgabe umgewandelt.");
    } else if (outcome.reason === "archived") {
      showToast("Hol die Idee zuerst aus dem Archiv zurück, um sie in ein Ziel umzuwandeln.");
    }
    return null;
  }
  if (outcome.alreadyGoal) {
    ui.selectedGoalId = outcome.goal.id;
    ui.view = "goals";
    applyView("goals");
    showToast(`„${outcome.goal.title}“ ist bereits ein Ziel.`);
    return outcome.goal;
  }
  state.ideas[index] = outcome.goal;
  ui.selectedGoalId = outcome.goal.id;
  const migratedTaskIds = [];
  (state.tasks || []).forEach((task) => {
    if (task.ideaId === ideaId) {
      task.ideaId = null;
      task.goalId = outcome.goal.id;
      migratedTaskIds.push(task.id);
    }
  });
  state.isDemo = false;
  saveState();
  ui.view = "goals";
  applyView("goals");
  renderAll();
  showToast(`Ziel erstellt: „${outcome.goal.title}“`, {
    label: "Rückgängig",
    action: () => {
      const idx = (state.ideas || []).findIndex((item) => item.id === original.id);
      if (idx >= 0) {
        state.ideas[idx] = original;
        migratedTaskIds.forEach((tid) => {
          const t = state.tasks.find((item) => item.id === tid);
          if (t) {
            t.goalId = null;
            t.ideaId = original.id;
          }
        });
        saveState();
        renderAll();
      }
    },
  });
  return outcome.goal;
}

function runwayStatus(runway) {
  if (!runway) return { text: "", tone: "ok" };
  if (runway.status === RUNWAY_STATUS.achieved) return { text: "Alle Aufgaben erledigt", tone: "ok" };
  if (runway.status === RUNWAY_STATUS.past) return { text: `Zieldatum vorbei (${formatDayShort(parseISODate(runway.targetDate))})`, tone: "over" };
  if (runway.status === RUNWAY_STATUS.overrun) {
    return {
      tone: "over",
      text: runway.extrapolated
        ? `Braucht ≈ ${formatDuration(runway.requiredMinutesPerWeek * 60, "short")}/Wo · Luft ~${formatDuration((runway.weeklySlack || 0) * 60, "short")}/Wo`
        : `Bis ${formatDayShort(parseISODate(runway.targetDate))} fehlen ≈ ${formatDuration(runway.shortfallMinutes * 60, "short")}`,
    };
  }
  if (runway.status === RUNWAY_STATUS.tight) {
    return {
      tone: "tight",
      text: runway.extrapolated
        ? `Knapp: ≈ ${formatDuration(runway.requiredMinutesPerWeek * 60, "short")}/Wo nötig`
        : `Knapp bis ${formatDayShort(parseISODate(runway.targetDate))} (${formatDuration(Math.max(0, runway.reserveMinutes) * 60, "short")} Reserve)`,
    };
  }
  if (runway.status === RUNWAY_STATUS.onTrack) {
    return {
      tone: "ok",
      text: runway.extrapolated
        ? `Auf Kurs (≈ ${formatDuration(runway.requiredMinutesPerWeek * 60, "short")}/Wo · über 3 Wo geschätzt)`
        : `Passt bis ${formatDayShort(parseISODate(runway.targetDate))} (+${formatDuration(Math.max(0, runway.reserveMinutes) * 60, "short")} Luft)`,
    };
  }
  return { text: "", tone: "ok" };
}

function runwaySummaryMarkup(goal, runway) {
  if (!runway) return "";
  const timeParts = [];
  if (runway.spentMinutes > 0) timeParts.push(`${formatDuration(runway.spentMinutes * 60, "short")} erfasst`);
  if (runway.remainingMinutes > 0) timeParts.push(`≈ ${formatDuration(runway.remainingMinutes * 60, "short")} offen`);
  if (runway.unplannedCount > 0) {
    timeParts.push(`${runway.unplannedCount} ungeplant`);
  }
  const { text: statusText, tone } = runwayStatus(runway);
  const lineParts = [
    timeParts.length ? `<span>${escapeHtml(timeParts.join(" · "))}</span>` : "",
    statusText ? `<span class="goal-runway-status is-${tone}">${escapeHtml(statusText)}</span>` : "",
  ].filter(Boolean);

  const quickMove = runway.nextCandidate && runway.suggestedMove && (goal.goalStatus || "active") === "active"
    ? `<button type="button" class="triage-btn goal-runway-pull" data-goal-quick-schedule="${escapeHtml(runway.nextCandidate.id)}" data-target-day="${escapeHtml(runway.suggestedMove.day)}" aria-label="Nächsten Schritt „${escapeHtml(runway.nextCandidate.title)}“ am ${escapeHtml(formatDayLong(parseISODate(runway.suggestedMove.day)))} einplanen">
        <span>Nächster Schritt → ${escapeHtml(formatDayShort(parseISODate(runway.suggestedMove.day)))}</span>
      </button>`
    : "";

  if (!lineParts.length && !quickMove) return "";
  return `
    <div class="goal-runway" data-runway-tone="${tone}">
      <div class="goal-runway-text">${lineParts.join('<span aria-hidden="true"> · </span>')}</div>
      ${quickMove}
    </div>`;
}

const GOAL_SORTS = {
  progress: (a, b) => a.progress.percent - b.progress.percent || b.progress.open - a.progress.open,
  open: (a, b) => b.progress.open - a.progress.open || a.goal.title.localeCompare(b.goal.title, "de"),
  recent: (a, b) => (b.goal.updatedAt || 0) - (a.goal.updatedAt || 0),
  title: (a, b) => a.goal.title.localeCompare(b.goal.title, "de"),
};

function moveGoalToParent(goalId, targetParentId) {
  const goal = goalById(goalId);
  if (!goal) return false;
  const normalizedTarget = targetParentId ? String(targetParentId) : null;
  const allGoals = goalsFromIdeas(state.ideas || []);
  if (!canNestGoal(goalId, normalizedTarget, allGoals)) {
    showToast("Ein Ziel kann nicht in sich selbst oder eines seiner Unterziele verschoben werden.");
    return false;
  }
  const previousParentId = goal.parentGoalId || null;
  if (previousParentId === normalizedTarget) return true;
  goal.parentGoalId = normalizedTarget;
  goal.updatedAt = Date.now();
  state.isDemo = false;
  saveState();
  renderAll();
  const parentGoal = normalizedTarget ? goalById(normalizedTarget) : null;
  const msg = parentGoal
    ? `„${goal.title}“ ist jetzt Unterziel von „${parentGoal.title}“.`
    : `„${goal.title}“ aus dem Oberziel herausgelöst.`;
  showToast(msg, {
    label: "Rückgängig",
    action: () => {
      const target = goalById(goalId);
      if (!target) return;
      target.parentGoalId = previousParentId;
      target.updatedAt = Date.now();
      saveState();
      renderAll();
    },
  });
  return true;
}

function goalRowMarkup(entry, runway, depth = 0, childCount = 0) {
  const { goal, progress } = entry;
  const id = escapeHtml(goal.id);
  const status = goal.goalStatus || "active";
  const selected = ui.selectedGoalId === goal.id;
  const category = goal.category ? CATEGORIES[goal.category] : null;
  const flag = runway && (runway.status === RUNWAY_STATUS.overrun || runway.status === RUNWAY_STATUS.past)
    ? '<span class="atlas-flag is-over" title="Zeitplan reicht nicht">!</span>'
    : (runway && runway.status === RUNWAY_STATUS.tight ? '<span class="atlas-flag is-tight" title="Zeitplan knapp">~</span>' : "");
  const taskMeta = progress.total
    ? `<span>${progress.open} offen</span>`
    : (childCount ? `<span>${childCount} ${plural(childCount, "Unterziel", "Unterziele")}</span>` : "<span>keine Aufgaben</span>");
  const meta = [
    `<span class="atlas-status is-${escapeHtml(status)}">${escapeHtml(GOAL_STATUSES[status] || "Aktiv")}</span>`,
    category ? `<span>${escapeHtml(category.label)}</span>` : "",
    taskMeta,
    childCount && progress.total ? `<span>${childCount} ${plural(childCount, "Unterziel", "Unterziele")}</span>` : "",
    goal.targetDate ? `<span>bis ${escapeHtml(formatDayShort(parseISODate(goal.targetDate)))}</span>` : "",
  ].filter(Boolean).join('<span aria-hidden="true">·</span>');
  const depthStyle = depth > 0 ? ` style="--goal-depth:${Math.min(depth, 5)}"` : "";
  const subClass = depth > 0 ? "is-subgoal" : "";
  const isCollapsed = childCount > 0 && ui.collapsedGoals.has(goal.id);
  const toggleBtn = childCount > 0
    ? `<button type="button" class="goal-tree-toggle" data-goal-toggle="${id}" aria-expanded="${!isCollapsed}" aria-label="${isCollapsed ? "Unterziele ausklappen" : "Unterziele einklappen"}" title="${isCollapsed ? "Unterziele ausklappen" : "Unterziele einklappen"}"><svg class="icon" aria-hidden="true"><use href="${isCollapsed ? "#i-chevron-right" : "#i-chevron-down"}"/></svg></button>`
    : "";
  return `
    <li class="atlas-item goal-row is-${escapeHtml(status)} ${subClass} ${selected ? "is-selected" : ""}" data-goal-id="${id}"${depthStyle}>
      <div class="goal-row-inner">
        ${toggleBtn}
        <div role="button" tabindex="0" class="atlas-row" draggable="true" data-goal-id="${id}" data-goal-select="${id}" aria-current="${selected ? "true" : "false"}">
          <span class="atlas-ring" style="--p:${progress.percent}" aria-hidden="true"></span>
          <span class="atlas-row-main">
            <strong>${renderIcon(goal.icon)}${escapeHtml(goal.title)}</strong>
            <small>${meta}</small>
          </span>
          <span class="atlas-row-pct">${flag}${(progress.total || childCount) ? `${progress.percent}%` : "–"}</span>
        </div>
      </div>
    </li>`;
}

function goalCardMarkup(goal, runway = null) {
  const id = escapeHtml(goal.id);
  const title = escapeHtml(goal.title);
  const status = goal.goalStatus || "active";
  const statusLabel = GOAL_STATUSES[status] || "Aktiv";
  const category = goal.category ? CATEGORIES[goal.category] : null;
  const allGoals = goalsFromIdeas(state.ideas || []);
  const ancestors = goalAncestors(goal.id, allGoals).reverse();
  const children = sortGoals(goalChildren(goal.id, allGoals));
  const progress = computeGoalProgress(goal.id, state.tasks || [], allGoals);
  const { open, done } = goalTasks(goal.id, state.tasks || []);

  const catChip = category
    ? `<span class="idea-cat" style="--cat:${category.color};--cat-ink:${category.ink}">${categoryIcon(goal.category)}${escapeHtml(category.label)}</span>`
    : "";
  const targetChip = goal.targetDate
    ? `<span>Zieldatum: ${escapeHtml(formatDayShort(parseISODate(goal.targetDate)))}</span>`
    : "";

  const breadcrumbMarkup = ancestors.length
    ? `<nav class="goal-breadcrumb" aria-label="Übergeordnete Ziele">${ancestors.map((anc) => `<button type="button" class="goal-breadcrumb-link" data-open-goal="${escapeHtml(anc.id)}">${escapeHtml(anc.title)}</button>`).join('<span class="goal-breadcrumb-sep" aria-hidden="true">›</span>')}<button type="button" class="goal-breadcrumb-detach" data-goal-action="detach" data-goal-id="${id}" title="Aus dem Oberziel herauslösen">Herauslösen</button></nav>`
    : "";

  const progressText = progress.total === 0
    ? (children.length ? `${children.filter((c) => c.goalStatus === "achieved").length} von ${children.length} ${plural(children.length, "Unterziel", "Unterzielen")} erreicht` : "Noch keine Aufgaben verknüpft")
    : `${progress.done} von ${progress.total} ${plural(progress.total, "Aufgabe", "Aufgaben")} erledigt${children.length ? " (inkl. Unterziele)" : ""}`;
  const timePctSuffix = runway && (runway.spentMinutes > 0 || runway.remainingMinutes > 0)
    ? ` <small class="goal-time-pct">(${runway.timePercent} % Zeit)</small>`
    : "";

  const moveOptions = ['<option value="">Oberste Ebene</option>'];
  goalTreeOrder(allGoals).forEach(({ goal: candidate, depth }) => {
    if (!canNestGoal(goal.id, candidate.id, allGoals)) return;
    if (candidate.goalStatus === "archived" && candidate.id !== goal.parentGoalId) return;
    const indent = depth > 0 ? `${"— ".repeat(Math.min(depth, 5))}` : "";
    const selectedAttr = candidate.id === goal.parentGoalId ? " selected" : "";
    moveOptions.push(`<option value="${escapeHtml(candidate.id)}"${selectedAttr}>${escapeHtml(indent + candidate.title)}</option>`);
  });

  const subgoalsMarkup = children.length
    ? `<details class="goal-subgoals" open aria-label="Unterziele von ${title}">
        <summary class="goal-subgoals-heading">Unterziele (${children.length})</summary>
        <ul class="goal-subgoals-list">
          ${children.map((child) => {
            const childProg = computeGoalProgress(child.id, state.tasks || [], allGoals);
            const childStatus = child.goalStatus || "active";
            return `<li class="goal-subgoal-item is-${escapeHtml(childStatus)}">
              <button type="button" class="goal-subgoal-link" data-open-goal="${escapeHtml(child.id)}">
                <span class="atlas-ring" style="--p:${childProg.percent}" aria-hidden="true"></span>
                <span class="goal-subgoal-title">${renderIcon(child.icon)}${escapeHtml(child.title)}</span>
                <span class="goal-subgoal-meta">${escapeHtml(GOAL_STATUSES[childStatus] || "Aktiv")} · ${childProg.percent} %</span>
              </button>
              <button type="button" class="triage-btn goal-subgoal-detach" data-goal-detach="${escapeHtml(child.id)}" title="Auf oberste Ebene herauslösen" aria-label="„${escapeHtml(child.title)}“ herauslösen">Herauslösen</button>
            </li>`;
          }).join("")}
        </ul>
      </details>`
    : "";

  const allLinked = [...open, ...done];
  const groups = [
    ["series", "Wiederkehrend", open.filter((t) => t.repeat)],
    ["planned", "Eingeplant", open.filter((t) => t.day && !t.repeat)],
    ["pool", "Noch ohne Tag", open.filter((t) => !t.day)],
    ["done", "Erledigt", done],
    ["cancelled", "Storniert", state.tasks.filter((t) => t.goalId === goal.id && isCancelled(t) && visibleTask(t))],
  ];

  return `
    <article class="atlas-card goal-card is-${escapeHtml(status)}" data-goal-card="${id}">
      <button type="button" class="atlas-back" data-atlas-back="goals"><svg class="icon" aria-hidden="true"><use href="#i-chevron-left"/></svg>Alle Ziele</button>
      <header class="atlas-card-head goal-card-head">
        ${breadcrumbMarkup}
        <div class="goal-card-meta">
          <span class="goal-status-pill is-${escapeHtml(status)}">${escapeHtml(statusLabel)}</span>
          ${catChip}
          ${targetChip}
        </div>
        <h2 class="atlas-title goal-card-title">${renderIcon(goal.icon)}${title}</h2>
        ${goal.notes ? `<p class="goal-card-notes atlas-notes">${richNote(goal.notes)}</p>` : ""}
      </header>
      <div class="atlas-actions goal-card-actions" role="group" aria-label="Aktionen für „${title}“">
        <button type="button" class="triage-btn is-primary" data-goal-action="add-task" data-goal-id="${id}">+ Aufgabe</button>
        <button type="button" class="triage-btn" data-goal-action="add-subgoal" data-goal-id="${id}">+ Unterziel</button>
        <button type="button" class="triage-btn" data-goal-action="dashboard" data-goal-id="${id}"><svg class="icon" aria-hidden="true"><use href="#i-cockpit"/></svg>Cockpit</button>
        <button type="button" class="triage-btn" data-goal-action="edit" data-goal-id="${id}">Bearbeiten</button>
        <label class="goal-move-wrap" title="Übergeordnetes Ziel ändern">
          <span class="sr-only">Verschieben nach</span>
          <select class="goal-move-select" data-goal-move="${id}" aria-label="Ziel verschieben nach">${moveOptions.join("")}</select>
        </label>
      </div>
      <section class="atlas-progress goal-progress" aria-label="Fortschritt: ${progress.percent} Prozent">
        <div class="goal-progress-row">
          <span>${progressText}${timePctSuffix}</span>
          <strong>${progress.percent} %</strong>
        </div>
        ${allLinked.length ? taskMosaicMarkup(allLinked) : `<div class="goal-progress-bar" role="progressbar" aria-label="Fortschritt" aria-valuenow="${progress.percent}" aria-valuemin="0" aria-valuemax="100"><div class="goal-progress-fill" style="width:${progress.percent}%"></div></div>`}
      </section>
      ${subgoalsMarkup}
      ${runwaySummaryMarkup(goal, runway)}
      ${groups.some(([, , items]) => items.length) ? `
        <div class="atlas-task-tools">
          ${taskFilterMarkup(goal.id, allLinked.length)}
          <button type="button" class="triage-btn copy-titles" data-copy-titles="${id}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Aufgabentitel kopieren</button>
        </div>
        ${parentTaskGroupsMarkup(goal, groups, "goal")}`
    : (children.length ? "" : '<p class="atlas-empty-tasks">Noch keine Aufgaben. Mit <strong>+ Aufgabe</strong> legst du Schritte an, die ungeplant bleiben, bis du ihnen einen Tag gibst.</p>')}
    </article>`;
}

function renderGoals() {
  if (!dom.goalsView) return;
  const allGoals = goalsFromIdeas(state.ideas || []);
  const runwayReport = evaluateAllGoalsRunway(state.ideas || [], state.tasks || [], getPlanningContext());
  const filtered = filterGoals(allGoals, { status: ui.goalFilter, query: ui.goalQuery });
  const progressById = new Map(allGoals.map((goal) => [goal.id, computeGoalProgress(goal.id, state.tasks || [], allGoals)]));
  const sortFn = GOAL_SORTS[ui.goalSort];
  const entries = sortFn
    ? filtered.map((goal) => ({ goal, progress: progressById.get(goal.id), depth: 0, childCount: goalChildren(goal.id, allGoals).length })).sort(sortFn)
    : goalTreeOrder(filtered)
        .filter(({ goal }) => !goalAncestors(goal.id, allGoals).some((anc) => ui.collapsedGoals.has(anc.id)))
        .map(({ goal, depth, childCount }) => ({
          goal,
          progress: progressById.get(goal.id),
          depth,
          childCount,
        }));
  if (dom.goalSearch && dom.goalSearch.value !== ui.goalQuery) dom.goalSearch.value = ui.goalQuery;
  if (dom.goalSearchClear) dom.goalSearchClear.hidden = !ui.goalQuery.trim();
  if (dom.goalSort && dom.goalSort.value !== ui.goalSort) dom.goalSort.value = ui.goalSort;

  if (dom.goalsStatusFilter) {
    const counts = { all: allGoals.length };
    allGoals.forEach((goal) => {
      const key = goal.goalStatus || "active";
      counts[key] = (counts[key] || 0) + 1;
    });
    dom.goalsStatusFilter.querySelectorAll("[data-goal-filter]").forEach((btn) => {
      const active = btn.dataset.goalFilter === ui.goalFilter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      const count = btn.querySelector("[data-goal-filter-count]");
      if (count) count.textContent = String(counts[btn.dataset.goalFilter] || 0);
    });
  }

  if (dom.goalsStats) {
    const activeGoals = allGoals.filter((goal) => (goal.goalStatus || "active") === "active");
    const activeIds = new Set(activeGoals.map((goal) => goal.id));
    const activeTasks = (state.tasks || []).filter((task) => !isCancelled(task) && activeIds.has(task.goalId));
    const doneTasks = activeTasks.filter((task) => task.done).length;
    const unplanned = activeTasks.filter((task) => isOpen(task) && !task.day).length;
    dom.goalsStats.innerHTML = statsMarkup([
      ["Aktive Ziele", activeGoals.length],
      ["Offene Aufgaben", activeTasks.length - doneTasks, unplanned ? `${unplanned} ohne Tag` : ""],
      ["Erledigt", activeTasks.length ? `${Math.round((doneTasks / activeTasks.length) * 100)} %` : "–", "der aktiven Ziele"],
    ]);
  }

  if (dom.goalsRunwayBanner) {
    if (runwayReport.competingOverrunCount > 0) {
      dom.goalsRunwayBanner.textContent = runwayReport.competingOverrunCount === 1
        ? "Hinweis zur Ziel-Flugbahn: Ein aktives Ziel überschreitet die verbleibende freie Restzeit bis zu seinem Zieldatum."
        : `Hinweis zur Ziel-Flugbahn: ${runwayReport.competingOverrunCount} aktive Ziele belegen zusammen mehr Restzeit bis zu ihren Zieldaten, als frei ist.`;
      dom.goalsRunwayBanner.hidden = false;
    } else {
      dom.goalsRunwayBanner.hidden = true;
    }
  }

  if (dom.goalsCount) {
    dom.goalsCount.textContent = `${filtered.length} ${plural(filtered.length, "Ziel", "Ziele")}`;
  }
  if (!entries.some((entry) => entry.goal.id === ui.selectedGoalId)) {
    ui.selectedGoalId = entries.length ? entries[0].goal.id : null;
  }
  if (dom.goalsIndex) {
    const grouped = (!ui.goalSort || ui.goalSort === "status") && ui.goalFilter === "all";
    const dropRoot = '<li class="goal-root-dropzone" data-goal-drop-root hidden>Auf oberste Ebene herauslösen</li>';
    let lastStatus = null;
    dom.goalsIndex.innerHTML = dropRoot + entries.map((entry) => {
      const status = entry.goal.goalStatus || "active";
      const heading = grouped && entry.depth === 0 && status !== lastStatus
        ? `<li class="atlas-group" role="presentation">${escapeHtml(GOAL_STATUSES[status] || "Aktiv")}</li>`
        : "";
      if (entry.depth === 0) lastStatus = status;
      return heading + goalRowMarkup(entry, runwayReport.byGoalId.get(entry.goal.id), entry.depth, entry.childCount);
    }).join("");
  }
  if (dom.goalsList) {
    rememberTaskGroups(dom.goalsList);
    const selected = ui.selectedGoalId ? goalById(ui.selectedGoalId) : null;
    dom.goalsList.innerHTML = selected
      ? goalCardMarkup(selected, runwayReport.byGoalId.get(selected.id))
      : "";
    applyParentTaskFilter(dom.goalsList);
  }
  if (dom.goalsEmpty) {
    dom.goalsEmpty.hidden = filtered.length > 0;
    dom.goalsEmpty.textContent = allGoals.length === 0
      ? "Noch keine Ziele angelegt. Wandle eine Idee aus der Inbox in ein Ziel um oder lege oben ein neues Ziel an."
      : "Keine Ziele passend zu diesem Filter gefunden.";
  }
  if (dom.goalsAtlas) {
    dom.goalsAtlas.classList.toggle("is-empty", filtered.length === 0);
    setAtlasDetail(dom.goalsAtlas, ui.atlasDetail.goals && ui.selectedGoalId);
  }
}

function selectGoal(goalId) {
  ui.selectedGoalId = goalId;
  ui.atlasDetail.goals = true;
  renderGoals();
  focusAtlasDetail(dom.goalsList);
}

function renderGoalDialogRunway() {
  if (!dom.goalRunwayHint || !dom.goalRunwayHintText) return;
  const targetDate = isISODate(dom.goalTargetDate.value) ? dom.goalTargetDate.value : null;
  const status = dom.goalStatus ? dom.goalStatus.value : "active";
  if (!targetDate || status !== "active" || !ui.editingGoalId) {
    dom.goalRunwayHint.hidden = true;
    return;
  }
  const existing = goalById(ui.editingGoalId);
  if (!existing) {
    dom.goalRunwayHint.hidden = true;
    return;
  }
  const preview = evaluateGoalRunway({ ...existing, targetDate, goalStatus: status }, state.tasks || [], getPlanningContext());
  if (!preview || preview.remainingMinutes <= 0) {
    dom.goalRunwayHint.hidden = true;
    return;
  }
  let tone = "ok";
  let text;
  if (preview.status === RUNWAY_STATUS.past) {
    tone = "over";
    text = "Das gewählte Zieldatum liegt bereits in der Vergangenheit.";
  } else if (preview.status === RUNWAY_STATUS.overrun) {
    tone = "over";
    text = preview.extrapolated
      ? `Mit ≈ ${formatDuration(preview.remainingMinutes * 60, "short")} offen bräuchtest du ≈ ${formatDuration(preview.requiredMinutesPerWeek * 60, "short")}/Wo (frei ~${formatDuration((preview.weeklySlack || 0) * 60, "short")}/Wo).`
      : `Bis ${formatDayShort(parseISODate(targetDate))} fehlen bei der aktuellen Last ≈ ${formatDuration(preview.shortfallMinutes * 60, "short")}.`;
  } else if (preview.status === RUNWAY_STATUS.tight) {
    tone = "tight";
    text = preview.extrapolated
      ? `Knapp: erfordert ≈ ${formatDuration(preview.requiredMinutesPerWeek * 60, "short")}/Wo bei ≈ ${formatDuration(preview.remainingMinutes * 60, "short")} offen.`
      : `Passt knapp bis ${formatDayShort(parseISODate(targetDate))} (noch ${formatDuration(Math.max(0, preview.reserveMinutes) * 60, "short")} Luft).`;
  } else {
    text = preview.extrapolated
      ? `Realistisch: ≈ ${formatDuration(preview.requiredMinutesPerWeek * 60, "short")}/Wo bis ${formatDayShort(parseISODate(targetDate))} (≈ ${formatDuration(preview.remainingMinutes * 60, "short")} offen).`
      : `Passt gut bis ${formatDayShort(parseISODate(targetDate))} (+${formatDuration(Math.max(0, preview.reserveMinutes) * 60, "short")} freie Reserve).`;
  }
  dom.goalRunwayHint.dataset.severity = tone;
  dom.goalRunwayHintText.textContent = text;
  dom.goalRunwayHint.hidden = false;
}

function renderWeekPoolButton() {
  if (!dom.weekPoolBtn || !dom.weekPoolLabel) return;
  const pool = collectUnscheduledPool(state.tasks || [], state.ideas || [], getPlanningContext());
  dom.weekPoolBtn.hidden = pool.length === 0;
  if (pool.length > 0) {
    dom.weekPoolLabel.textContent = `Aus Vorrat · ${pool.length}`;
  }
}

function renderPoolDialog() {
  if (!dom.poolDialog || !dom.poolList || !dom.poolEmpty) return;
  const pool = collectUnscheduledPool(state.tasks || [], state.ideas || [], getPlanningContext());
  dom.poolEmpty.hidden = pool.length > 0;
  if (dom.poolDialogIntro) {
    dom.poolDialogIntro.textContent = pool.length
      ? `${pool.length} ungeplante ${plural(pool.length, "Aufgabe", "Aufgaben")} aus Zielen und Ideen – mit passendem freien Tag aus deinem aktuellen Plan.`
      : "";
    dom.poolDialogIntro.hidden = pool.length === 0;
  }
  dom.poolList.innerHTML = pool.map((item) => {
    const t = item.task;
    const tid = escapeHtml(t.id);
    const cat = CATEGORIES[t.category] || CATEGORIES.sonstiges;
    const sug = item.suggestion;
    const sugLabel = sug ? formatDayShort(parseISODate(sug.day)) : null;
    const parentLabel = `${item.parentKind === "goal" ? "Ziel" : "Idee"}: ${item.parentTitle}`;
    return `
      <li class="pool-item" data-pool-task="${tid}">
        <span class="triage-dot" style="--cat:${cat.color};--cat-ink:${cat.ink}" aria-hidden="true">${categoryIcon(t.category)}</span>
        <div class="pool-copy">
          <strong>${escapeHtml(t.title)}</strong>
          <small>${escapeHtml(parentLabel)} · ≈ ${escapeHtml(formatDuration(item.needMinutes * 60, "short"))}${item.targetDate ? ` · bis ${escapeHtml(formatDayShort(parseISODate(item.targetDate)))}` : ""}</small>
        </div>
        <div class="pool-actions">
          ${sug ? `<button type="button" class="triage-btn is-primary" data-pool-accept="${tid}" data-target-day="${escapeHtml(sug.day)}">→ ${escapeHtml(sugLabel)}</button>` : ""}
          <button type="button" class="triage-btn" data-pool-choose="${tid}">Tag wählen</button>
        </div>
      </li>`;
  }).join("");
}

function openPoolDialog() {
  if (!dom.poolDialog) return;
  renderPoolDialog();
  if (!dom.poolDialog.open) dom.poolDialog.showModal();
  document.body.classList.add("modal-open");
  const firstBtn = dom.poolList.querySelector("button") || dom.poolDialogClose;
  if (firstBtn) firstBtn.focus();
}

function closePoolDialog() {
  if (dom.poolDialog) hideCloseGuard(dom.poolDialog);
  if (dom.poolDialog && dom.poolDialog.open) dom.poolDialog.close();
  document.body.classList.remove("modal-open");
}

function openGoalDialog(goalId = null, options = {}) {
  if (!dom.goalDialog) return;
  const goal = goalId ? goalById(goalId) : null;
  if (goalId && !goal) return;
  ui.editingGoalId = goal ? goal.id : null;
  dom.goalForm.reset();
  dom.goalTitle.setCustomValidity("");
  dom.goalDialogKicker.textContent = goal ? "Ziel bearbeiten" : (options.parentGoalId ? "Neues Unterziel" : "Neues Ziel");
  dom.goalDialogHeading.textContent = goal ? goal.title : "Woran möchtest du länger arbeiten?";
  setIconPicker("goal", goal?.icon);
  dom.goalTitle.value = goal ? goal.title : "";
  dom.goalNotes.value = goal ? goal.notes : "";
  dom.goalCategory.value = goal && goal.category ? goal.category : "";
  dom.goalStatus.value = goal ? (goal.goalStatus || "active") : "active";
  dom.goalTargetDate.value = goal && goal.targetDate ? goal.targetDate : "";
  populateGoalParentSelect(goal ? goal.id : null, goal ? goal.parentGoalId : (options.parentGoalId || null));
  dom.deleteGoalBtn.hidden = !goal;
  dom.saveGoalBtn.textContent = goal ? "Speichern" : "Ziel anlegen";
  renderGoalDialogRunway();
  if (!dom.goalDialog.open) dom.goalDialog.showModal();
  document.body.classList.add("modal-open");
  dom.goalTitle.focus();
  if (goal) dom.goalTitle.select();
}

function closeGoalDialog() {
  if (dom.goalDialog && dom.goalDialog.open) dom.goalDialog.close();
}

function saveGoalFromDialog(event) {
  event.preventDefault();
  const title = dom.goalTitle.value.trim();
  if (!title) {
    dom.goalTitle.setCustomValidity("Bitte einen Titel für das Ziel eingeben.");
    dom.goalTitle.reportValidity();
    dom.goalTitle.focus();
    return;
  }
  dom.goalTitle.setCustomValidity("");
  const notes = dom.goalNotes.value.trim();
  const category = dom.goalCategory.value || null;
  const goalStatus = dom.goalStatus.value || "active";
  const targetDate = isISODate(dom.goalTargetDate.value) ? dom.goalTargetDate.value : null;
  const rawParentId = dom.goalParent ? (dom.goalParent.value || null) : null;
  const allGoals = goalsFromIdeas(state.ideas || []);

  const existing = ui.editingGoalId ? goalById(ui.editingGoalId) : null;
  if (existing) {
    if (!canNestGoal(existing.id, rawParentId, allGoals)) {
      showToast("Ein Ziel kann nicht in sich selbst oder eines seiner Unterziele verschoben werden.");
      return;
    }
    existing.icon = iconValue("goal");
    existing.title = title;
    existing.notes = notes;
    existing.category = category;
    existing.goalStatus = goalStatus;
    existing.targetDate = targetDate;
    existing.parentGoalId = rawParentId;
    existing.archived = goalStatus === "archived";
    existing.updatedAt = Date.now();
  } else {
    const validParentId = rawParentId && goalById(rawParentId) ? rawParentId : null;
    const created = createGoal({ icon: iconValue("goal"), id: uid("goal"), title, notes, category, goalStatus, targetDate, parentGoalId: validParentId });
    if (created) {
      state.ideas = state.ideas || [];
      state.ideas.push(created);
      ui.selectedGoalId = created.id;
    }
  }
  state.isDemo = false;
  saveState();
  closeGoalDialog();
  renderAll();
  showToast(existing ? "Ziel gespeichert." : `Ziel angelegt: „${title}“`);
}

function deleteGoal(goalId) {
  const goal = goalById(goalId);
  if (!goal) return;
  const snapshot = clone(goal);
  const promotedParentId = snapshot.parentGoalId || null;
  const reparentedChildIds = [];
  (state.ideas || []).forEach((item) => {
    if (isGoal(item) && item.parentGoalId === goalId) {
      reparentedChildIds.push(item.id);
      item.parentGoalId = promotedParentId;
      item.updatedAt = Date.now();
    }
  });
  const unlinkedTasks = [];
  const fallbackDay = isoDate(new Date());
  (state.tasks || []).forEach((task) => {
    if (task.goalId === goalId) {
      unlinkedTasks.push({ id: task.id, day: task.day });
      task.goalId = null;
      if (!task.day && !task.ideaId) task.day = fallbackDay;
    }
  });
  state.ideas = (state.ideas || []).filter((item) => item.id !== goalId);
  saveState();
  renderAll();
  showToast(`Ziel gelöscht: „${snapshot.title}“ (Aufgaben bleiben erhalten)`, {
    label: "Rückgängig",
    action: () => {
      const restored = markRestored(clone(snapshot), Date.now());
      state.ideas.push(restored);
      reparentedChildIds.forEach((cid) => {
        const child = goalById(cid);
        if (child) {
          child.parentGoalId = restored.id;
          child.updatedAt = Date.now();
        }
      });
      unlinkedTasks.forEach((info) => {
        const t = state.tasks.find((item) => item.id === info.id);
        if (t) {
          t.goalId = restored.id;
          t.day = info.day;
        }
      });
      saveState();
      renderAll();
    },
  });
}

populateGoalCategorySelect();
if (dom.newGoalBtn) {
  dom.newGoalBtn.addEventListener("click", () => openGoalDialog(null));
}
if (dom.goalsStatusFilter) {
  dom.goalsStatusFilter.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-goal-filter]");
    if (!btn) return;
    ui.goalFilter = btn.dataset.goalFilter || "all";
    renderGoals();
  });
}
if (dom.goalSearch) {
  dom.goalSearch.addEventListener("input", () => {
    ui.goalQuery = dom.goalSearch.value;
    renderGoals();
  });
}
if (dom.goalSearchClear) {
  dom.goalSearchClear.addEventListener("click", () => {
    ui.goalQuery = "";
    renderGoals();
    dom.goalSearch.focus();
  });
}
if (dom.goalsIndex) {
  let draggedGoalId = null;
  let suppressGoalClick = false;
  const clearGoalDropStyles = () => {
    dom.goalsIndex.querySelectorAll(".is-drop-target, .is-dragging").forEach((el) => {
      el.classList.remove("is-drop-target", "is-dragging");
    });
    const rootZone = dom.goalsIndex.querySelector("[data-goal-drop-root]");
    if (rootZone) rootZone.hidden = true;
  };
  dom.goalsIndex.addEventListener("click", (event) => {
    if (suppressGoalClick) return;
    const toggle = event.target.closest("[data-goal-toggle]");
    if (toggle) {
      event.stopPropagation();
      const tid = toggle.dataset.goalToggle;
      if (ui.collapsedGoals.has(tid)) ui.collapsedGoals.delete(tid);
      else ui.collapsedGoals.add(tid);
      renderGoals();
      return;
    }
    const row = event.target.closest("[data-goal-select]");
    if (row) selectGoal(row.dataset.goalSelect);
  });
  dom.goalsIndex.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && !event.target.closest("[data-goal-toggle]")) {
      const row = event.target.closest("[data-goal-select]");
      if (row) {
        event.preventDefault();
        selectGoal(row.dataset.goalSelect);
        return;
      }
    }
    handleAtlasKeys(event, "[data-goal-select]");
  });
  dom.goalsIndex.addEventListener("dragstart", (event) => {
    if (event.target.closest("[data-goal-toggle]")) {
      event.preventDefault();
      return;
    }
    const el = event.target.closest("[data-goal-id]");
    if (!el) return;
    draggedGoalId = el.dataset.goalId;
    suppressGoalClick = true;
    const rowLi = el.closest(".goal-row");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/woche-goal", draggedGoalId);
      event.dataTransfer.setData("text/plain", draggedGoalId);
    }
    const dragged = goalById(draggedGoalId);
    const rootZone = dom.goalsIndex.querySelector("[data-goal-drop-root]");
    window.requestAnimationFrame(() => {
      if (rowLi && draggedGoalId) rowLi.classList.add("is-dragging");
      if (rootZone && dragged && dragged.parentGoalId && draggedGoalId) rootZone.hidden = false;
    });
  });
  dom.goalsIndex.addEventListener("dragover", (event) => {
    const id = draggedGoalId;
    if (!id) return;
    const rootZone = event.target.closest("[data-goal-drop-root]");
    if (rootZone) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      rootZone.classList.add("is-drop-target");
      return;
    }
    const row = event.target.closest(".goal-row[data-goal-id]");
    if (!row || row.dataset.goalId === id) return;
    if (!canNestGoal(id, row.dataset.goalId, goalsFromIdeas(state.ideas || []))) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    dom.goalsIndex.querySelectorAll(".is-drop-target").forEach((el) => {
      if (el !== row) el.classList.remove("is-drop-target");
    });
    row.classList.add("is-drop-target");
  });
  dom.goalsIndex.addEventListener("dragleave", (event) => {
    const target = event.target.closest("[data-goal-drop-root], .goal-row[data-goal-id]");
    if (target && !target.contains(event.relatedTarget)) target.classList.remove("is-drop-target");
  });
  dom.goalsIndex.addEventListener("drop", (event) => {
    const id = draggedGoalId || (event.dataTransfer ? (event.dataTransfer.getData("text/woche-goal") || event.dataTransfer.getData("text/plain")) : null);
    if (!id) return;
    const rootZone = event.target.closest("[data-goal-drop-root]");
    if (rootZone) {
      event.preventDefault();
      clearGoalDropStyles();
      draggedGoalId = null;
      suppressGoalClick = true;
      window.setTimeout(() => { suppressGoalClick = false; }, 60);
      moveGoalToParent(id, null);
      return;
    }
    const row = event.target.closest(".goal-row[data-goal-id]");
    if (row && row.dataset.goalId !== id) {
      event.preventDefault();
      const targetId = row.dataset.goalId;
      clearGoalDropStyles();
      draggedGoalId = null;
      suppressGoalClick = true;
      window.setTimeout(() => { suppressGoalClick = false; }, 60);
      moveGoalToParent(id, targetId);
    }
  });
  dom.goalsIndex.addEventListener("dragend", () => {
    clearGoalDropStyles();
    draggedGoalId = null;
    window.setTimeout(() => { suppressGoalClick = false; }, 60);
  });
}
if (dom.goalSort) {
  dom.goalSort.addEventListener("change", () => {
    ui.goalSort = dom.goalSort.value;
    renderGoals();
  });
}
if (dom.goalsList) {
  dom.goalsList.addEventListener("click", (event) => {
    if (event.target.closest("[data-atlas-back]")) {
      ui.atlasDetail.goals = false;
      renderGoals();
      return;
    }
    const mosaic = event.target.closest("[data-mosaic-task]");
    if (mosaic) {
      openTaskDialog(mosaic.dataset.mosaicTask);
      return;
    }
    const completeBtn = event.target.closest("[data-goal-complete-task]");
    if (completeBtn) {
      const task = taskById(completeBtn.dataset.goalCompleteTask);
      if (task) {
        if (task.done) setTaskDone(task, false, event);
        else requestTaskCompletion(task, event);
      }
      return;
    }
    const quickScheduleBtn = event.target.closest("[data-goal-quick-schedule]");
    if (quickScheduleBtn) {
      const tid = quickScheduleBtn.dataset.goalQuickSchedule;
      const targetDay = quickScheduleBtn.dataset.targetDay;
      if (tid && isISODate(targetDay)) moveTask(tid, targetDay);
      return;
    }
    const scheduleBtn = event.target.closest("[data-goal-schedule-task]");
    if (scheduleBtn) {
      openMoveDialog(scheduleBtn.dataset.goalScheduleTask);
      return;
    }
    const taskBtn = event.target.closest("[data-goal-open-task]");
    if (taskBtn) {
      openTaskDialog(taskBtn.dataset.goalOpenTask);
      return;
    }
    const detachBtn = event.target.closest("[data-goal-detach]");
    if (detachBtn) {
      moveGoalToParent(detachBtn.dataset.goalDetach, null);
      return;
    }
    const actionBtn = event.target.closest("[data-goal-action]");
    if (!actionBtn) return;
    const gid = actionBtn.dataset.goalId;
    const action = actionBtn.dataset.goalAction;
    if (action === "edit") openGoalDialog(gid);
    else if (action === "dashboard") openDashboard(gid);
    else if (action === "add-task") openTaskDialog(null, defaultDayForNewTask(), { fromGoal: gid });
    else if (action === "add-subgoal") openGoalDialog(null, { parentGoalId: gid });
    else if (action === "detach") moveGoalToParent(gid, null);
  });
  dom.goalsList.addEventListener("change", (event) => {
    const select = event.target.closest("[data-goal-move]");
    if (!select) return;
    moveGoalToParent(select.dataset.goalMove, select.value || null);
  });
}
if (dom.goalForm) {
  dom.goalForm.addEventListener("submit", saveGoalFromDialog);
}
if (dom.goalTargetDate) {
  dom.goalTargetDate.addEventListener("input", renderGoalDialogRunway);
  dom.goalTargetDate.addEventListener("change", renderGoalDialogRunway);
}
if (dom.goalStatus) {
  dom.goalStatus.addEventListener("change", renderGoalDialogRunway);
}
if (dom.goalTitle) {
  dom.goalTitle.addEventListener("input", () => dom.goalTitle.setCustomValidity(""));
}
if (dom.goalDialog) {
  dom.goalDialog.querySelectorAll("[data-close-goal]").forEach((btn) => btn.addEventListener("click", closeGoalDialog));
  dom.goalDialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    ui.editingGoalId = null;
  });
}
if (dom.deleteGoalBtn) {
  dom.deleteGoalBtn.addEventListener("click", () => {
    const gid = ui.editingGoalId;
    closeGoalDialog();
    if (gid) deleteGoal(gid);
  });
}
document.addEventListener("click", (event) => {
  const idea = event.target.closest("[data-open-idea]");
  if (idea) {
    event.stopPropagation();
    ui.ideaQuery = "";
    dom.ideaSearch.value = "";
    ui.view = "ideas";
    applyView("ideas");
    selectIdea(idea.dataset.openIdea);
    return;
  }
  const chip = event.target.closest("[data-open-goal]");
  if (!chip) return;
  event.stopPropagation();
  const gid = chip.dataset.openGoal;
  ui.goalFilter = "all";
  ui.goalQuery = "";
  ui.selectedGoalId = gid;
  ui.atlasDetail.goals = true;
  if (dom.dashboardDialog && dom.dashboardDialog.open) closeDashboard();
  ui.view = "goals";
  applyView("goals");
  renderGoals();
  const card = dom.goalsList && dom.goalsList.querySelector(`[data-goal-card="${CSS.escape(gid)}"]`);
  if (card) card.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
});

/* --------------------------------------------------------------------------
   Zielcockpit: optional dashboard for one goal or idea. The model is pure
   (goal-dashboard.js), the markup too (goal-dashboard-view.js); here only the
   dialog, a few interactions and the one mutation it offers: dependencies.
   -------------------------------------------------------------------------- */

const dashboardUi = {
  parentId: null,
  selected: null,
  historyTypes: new Set(HISTORY_TYPES),
  historyAll: false,
  filter: "",
};

function openDashboard(parentId) {
  const parent = ideaById(parentId);
  if (!parent || !dom.dashboardDialog) return;
  if (dashboardUi.parentId !== parentId) {
    dashboardUi.selected = null;
    dashboardUi.historyAll = false;
    dashboardUi.filter = "";
    dashboardUi.historyTypes = new Set(HISTORY_TYPES);
  }
  dashboardUi.parentId = parentId;
  if (!dom.dashboardDialog.open) dom.dashboardDialog.showModal();
  document.body.classList.add("modal-open");
  dom.dashboardBody.scrollTop = 0;
  renderDashboard();
  const heading = document.getElementById("dashboardHeading");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

function closeDashboard() {
  if (dom.dashboardDialog && dom.dashboardDialog.open) dom.dashboardDialog.close();
  document.body.classList.remove("modal-open");
}

function renderDashboard() {
  if (!dom.dashboardDialog || !dom.dashboardDialog.open) return;
  const parent = ideaById(dashboardUi.parentId);
  if (!parent) {
    closeDashboard();
    return;
  }
  const now = Date.now();
  const model = buildDashboardModel({
    parent,
    tasks: state.tasks || [],
    sessions: state.sessions || [],
    ideas: state.ideas || [],
    todayKey: isoDate(new Date(now)),
    now,
  });
  if (dashboardUi.selected && !model.items.some((item) => item.task.id === dashboardUi.selected)) dashboardUi.selected = null;
  let runwayText = "";
  if (isGoal(parent)) {
    const runway = evaluateAllGoalsRunway(state.ideas || [], state.tasks || [], getPlanningContext()).byGoalId.get(parent.id);
    const status = runwayStatus(runway);
    if (status.text) runwayText = `Ziel-Flugbahn: ${status.text}.`;
  }
  const scroll = dom.dashboardBody.scrollTop;
  const graphScroll = dom.dashboardBody.querySelector("[data-dash-graph]");
  const graphLeft = graphScroll ? graphScroll.scrollLeft : 0;
  const graphTop = graphScroll ? graphScroll.scrollTop : 0;
  dom.dashboardBody.innerHTML = dashboardMarkup(model, {
    allTasks: state.tasks || [],
    selectedId: dashboardUi.selected,
    historyTypes: dashboardUi.historyTypes,
    historyAll: dashboardUi.historyAll,
    runwayText,
  });
  dom.dashboardBody.scrollTop = scroll;
  const newGraph = dom.dashboardBody.querySelector("[data-dash-graph]");
  if (newGraph) {
    newGraph.scrollLeft = graphLeft;
    newGraph.scrollTop = graphTop;
  }
  const filter = dom.dashboardBody.querySelector("[data-dash-filter]");
  if (filter) {
    filter.value = dashboardUi.filter;
    applyDashboardFilter();
  }
  highlightDashboardChain(dashboardUi.selected);
  return newGraph;
}

/** Brings the selected node into the visible part of a large graph. */
function revealDashboardNode(id) {
  const scroller = dom.dashboardBody.querySelector("[data-dash-graph]");
  const node = id && scroller ? scroller.querySelector(`[data-dash-node="${CSS.escape(id)}"]`) : null;
  if (!node) return;
  const box = node.getBBox();
  const svg = scroller.querySelector("svg");
  const scale = svg.getBoundingClientRect().width / Number(svg.getAttribute("width"));
  const matrix = node.transform.baseVal.consolidate();
  const x = (matrix ? matrix.matrix.e : 0) * scale;
  const y = (matrix ? matrix.matrix.f : 0) * scale;
  scroller.scrollTo({ left: Math.max(0, x - (scroller.clientWidth - box.width) / 2), top: Math.max(0, y - (scroller.clientHeight - box.height) / 2), behavior: "auto" });
}

function applyDashboardFilter() {
  const words = fold(dashboardUi.filter).split(/\s+/).filter(Boolean);
  dom.dashboardBody.querySelectorAll("[data-dash-search]").forEach((card) => {
    card.hidden = words.length > 0 && !words.every((word) => fold(card.dataset.dashSearch).includes(word));
  });
}

/** Marks the whole chain (all prerequisites and all dependents) of the selected node. */
function highlightDashboardChain(id) {
  const svg = dom.dashboardBody.querySelector(".dash-graph");
  if (!svg) return;
  svg.classList.toggle("has-selection", Boolean(id));
  if (!id) return;
  const edges = Array.from(svg.querySelectorAll("[data-edge-from]")).map((edge) => ({ from: edge.dataset.edgeFrom, to: edge.dataset.edgeTo }));
  const { up, down } = dependencyChain({ edges }, id);
  svg.querySelectorAll("[data-dash-node]").forEach((node) => {
    const nid = node.dataset.dashNode;
    node.classList.toggle("is-upstream", up.has(nid));
    node.classList.toggle("is-downstream", down.has(nid));
  });
  svg.querySelectorAll("[data-edge-from]").forEach((edge) => {
    const inChain = (edge.dataset.edgeTo === id || up.has(edge.dataset.edgeTo)) && (up.has(edge.dataset.edgeFrom))
      || (edge.dataset.edgeFrom === id || down.has(edge.dataset.edgeFrom)) && down.has(edge.dataset.edgeTo);
    edge.classList.toggle("is-chain", Boolean(inChain));
  });
}

function setTaskDependencies(taskId, ids, message) {
  const task = (state.tasks || []).find((item) => item.id === taskId);
  if (!task) return;
  const before = Array.isArray(task.dependsOn) ? task.dependsOn.slice() : [];
  task.dependsOn = normalizeDependsOn(ids, taskId) || [];
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(message, {
    label: "Rückgängig",
    action: () => {
      const current = (state.tasks || []).find((item) => item.id === taskId);
      if (!current) return;
      current.dependsOn = before;
      saveState();
      renderAll();
    },
  });
}

function addTaskDependency(taskId, prerequisiteId) {
  const task = taskById(taskId);
  const prerequisite = taskById(prerequisiteId);
  if (!task || !prerequisite) return;
  if (wouldCreateCycle(state.tasks || [], taskId, prerequisiteId)) {
    showToast("Diese Verbindung würde einen Kreis bilden und wurde nicht angelegt.");
    return;
  }
  const current = Array.isArray(task.dependsOn) ? task.dependsOn : [];
  if (current.includes(prerequisiteId)) return;
  if (current.length >= DEPENDENCY_LIMIT) {
    showToast(`Eine Aufgabe kann auf höchstens ${DEPENDENCY_LIMIT} andere aufbauen.`);
    return;
  }
  dashboardUi.selected = taskId;
  setTaskDependencies(taskId, [...current, prerequisiteId], `„${task.title}“ baut jetzt auf „${prerequisite.title}“ auf.`);
}

function updateDashboardCursor(chart, event) {
  const points = JSON.parse(chart.dataset.points || "[]");
  if (!points.length) return;
  const rect = chart.getBoundingClientRect();
  const total = Number(chart.dataset.total);
  const left = Number(chart.dataset.left);
  const width = Number(chart.dataset.width);
  const x = ((event.clientX - rect.left) / rect.width) * total;
  const ratio = Math.max(0, Math.min(1, (x - left) / width));
  const index = points.length === 1 ? 0 : Math.round(ratio * (points.length - 1));
  const [day, created, done] = points[index];
  const cursorX = left + (points.length === 1 ? width : (index / (points.length - 1)) * width);
  const cursor = chart.querySelector("[data-dash-cursor]");
  cursor.setAttribute("x1", cursorX);
  cursor.setAttribute("x2", cursorX);
  cursor.hidden = false;
  const tooltip = chart.querySelector("[data-dash-tooltip]");
  const open = created - done;
  const percent = created ? Math.round((done / created) * 100) : 0;
  tooltip.innerHTML = `<strong>${escapeHtml(formatDayShort(parseISODate(day)))}</strong>
    <span>${created} angelegt · ${done} erledigt</span><span>${open} offen · ${percent} %</span>`;
  tooltip.hidden = false;
  const px = (cursorX / total) * rect.width;
  tooltip.style.left = `${Math.min(Math.max(px, 70), rect.width - 70)}px`;
}

function handleDashboardClick(event) {
  const anchor = event.target.closest(".dash-nav a");
  if (anchor) {
    event.preventDefault();
    const target = dom.dashboardBody.querySelector(anchor.getAttribute("href"));
    if (target) target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    return;
  }
  const openTask = event.target.closest("[data-dash-open-task]");
  if (openTask) {
    openTaskDialog(openTask.dataset.dashOpenTask);
    return;
  }
  const select = event.target.closest("[data-dash-select]");
  if (select) {
    dashboardUi.selected = select.dataset.dashSelect || null;
    renderDashboard();
    revealDashboardNode(dashboardUi.selected);
    if (dashboardUi.selected && !select.closest("#dashGraph")) {
      const graph = dom.dashboardBody.querySelector("#dashGraph");
      if (graph) graph.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    }
    return;
  }
  const node = event.target.closest("[data-dash-node]");
  if (node) {
    const id = node.dataset.dashNode;
    dashboardUi.selected = dashboardUi.selected === id ? null : id;
    renderDashboard();
    return;
  }
  const remove = event.target.closest("[data-dash-remove-dep]");
  if (remove) {
    const task = taskById(remove.dataset.dashRemoveDep);
    const prerequisite = taskById(remove.dataset.dep);
    if (!task) return;
    setTaskDependencies(task.id, (task.dependsOn || []).filter((id) => id !== remove.dataset.dep),
      `Verbindung zu „${prerequisite ? prerequisite.title : "Vorgänger"}“ entfernt.`);
    return;
  }
  const type = event.target.closest("[data-dash-history-type]");
  if (type) {
    const key = type.dataset.dashHistoryType;
    if (dashboardUi.historyTypes.has(key)) dashboardUi.historyTypes.delete(key);
    else dashboardUi.historyTypes.add(key);
    renderDashboard();
    return;
  }
  if (event.target.closest("[data-dash-history-all]")) {
    dashboardUi.historyAll = true;
    renderDashboard();
  }
}

if (dom.dashboardDialog) {
  dom.dashboardBody.addEventListener("click", handleDashboardClick);
  dom.dashboardBody.addEventListener("keydown", (event) => {
    const node = event.target.closest("[data-dash-node]");
    if (node && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  });
  dom.dashboardBody.addEventListener("submit", (event) => {
    const form = event.target;
    event.preventDefault();
    if (form.matches("[data-dash-add-dep]")) {
      const prerequisite = form.elements.prerequisite.value;
      if (prerequisite) addTaskDependency(form.dataset.dashAddDep, prerequisite);
    } else if (form.matches("[data-dash-link-form]")) {
      const taskId = form.elements.task.value;
      const prerequisite = form.elements.prerequisite.value;
      if (taskId && prerequisite) addTaskDependency(taskId, prerequisite);
    }
  });
  dom.dashboardBody.addEventListener("input", (event) => {
    if (!event.target.matches("[data-dash-filter]")) return;
    dashboardUi.filter = event.target.value;
    applyDashboardFilter();
  });
  dom.dashboardBody.addEventListener("pointermove", (event) => {
    const chart = event.target.closest("[data-dash-chart]");
    if (chart) updateDashboardCursor(chart, event);
  });
  dom.dashboardBody.addEventListener("pointerout", (event) => {
    const chart = event.target.closest("[data-dash-chart]");
    if (!chart || (event.relatedTarget && chart.contains(event.relatedTarget))) return;
    chart.querySelectorAll("[data-dash-tooltip], [data-dash-cursor]").forEach((el) => { el.hidden = true; });
  });
  dom.dashboardDialog.querySelectorAll("[data-close-dashboard]").forEach((button) => button.addEventListener("click", closeDashboard));
  dom.dashboardDialog.addEventListener("close", () => {
    if (!topOpenDialog()) document.body.classList.remove("modal-open");
  });
}

document.addEventListener("input", (event) => {
  const input = event.target.closest("[data-parent-task-filter]");
  if (!input) return;
  ui.parentTaskFilter = { id: input.dataset.parentTaskFilter, query: input.value };
  applyParentTaskFilter(input.closest(".atlas-detail"));
});

// The key is kept independently of the search, including keys from newer clients.
function iconValue(kind) {
  return document.getElementById(`${kind}Icon`).dataset.key || null;
}

function setIconPicker(kind, key, hidden = false) {
  const picker = document.getElementById(`${kind}Icon`);
  picker.hidden = hidden;
  picker.open = false;
  picker.dataset.key = key || "";
  const summary = picker.querySelector("summary");
  const symbol = renderIcon(key);
  summary.innerHTML = `${symbol}Icon wählen: ${symbol ? ICONS[key].label : key ? "unbekannt" : "kein Icon"}`;
  picker.querySelector("input").value = "";
  picker.querySelector("select").value = "";
  picker.querySelector(".icon-grid").replaceChildren();
}

for (const kind of ["task", "idea", "goal"]) {
  const picker = document.getElementById(`${kind}Icon`);
  const search = picker.querySelector("input");
  const grid = picker.querySelector(".icon-grid");
  const category = picker.querySelector("select");
  const names = new Set(Object.values(ICONS).map((icon) => icon.group));
  [...names].sort((a, b) => a.localeCompare(b, "de")).forEach((name) => category.add(new Option(name, name)));
  const draw = () => {
    const term = fold(search.value.trim());
    grid.innerHTML = Object.entries(ICONS).filter(([key, { label, keywords, group }]) =>
      (!category.value || category.value === group) && fold(`${key} ${label} ${keywords} ${group}`).includes(term))
      .map(([key, { label }]) => `<button type="button" data-icon="${key}" aria-label="${label}" title="${label}" aria-pressed="${key === iconValue(kind)}">${renderIcon(key)}</button>`).join("");
    if (!grid.childElementCount) grid.textContent = "Kein passendes Icon gefunden.";
    grid.scrollTop = 0;
  };
  category.addEventListener("change", draw);
  picker.addEventListener("toggle", () => {
    if (!picker.open) return;
    draw();
    search.focus();
  });
  search.addEventListener("input", draw);
  search.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    grid.querySelector("button")?.click();
  });
  picker.addEventListener("click", (event) => {
    const button = event.target.closest("[data-icon]");
    if (!button) return;
    setIconPicker(kind, button.dataset.icon);
    picker.querySelector("summary").focus();
  });
}

/* --------------------------------------------------------------------------
   Task dialog
   -------------------------------------------------------------------------- */

let categoryCatalogFingerprint = "";
function refreshCategoryCatalog() {
  const fingerprint = JSON.stringify([state.categoryDefinitions || [],
    [...state.tasks, ...(state.ideas || [])].map((item) => item.category)]);
  if (fingerprint === categoryCatalogFingerprint) return;
  categoryCatalogFingerprint = fingerprint;
  configureCategories(state);
  quickCategoryIndex = null;
  [dom.taskCategory, dom.ideaCategory, dom.goalCategory].forEach((select) => {
    if (!select) return;
    const value = select.value;
    select.innerHTML = (select === dom.taskCategory ? "" : '<option value="">Ohne Kategorie</option>')
      + Object.entries(CATEGORIES).map(([key, item]) => `<option value="${key}" ${item.archived ? "disabled" : ""}>${escapeHtml(item.label)}${item.archived ? " (archiviert)" : ""}</option>`).join("");
    if ([...select.options].some((option) => option.value === value)) select.value = value;
  });
  const dialog = document.getElementById("categoryDialog");
  if (dialog.open) renderCategoryManager();
}

function renderCategoryManager() {
  document.getElementById("categoryManagerList").innerHTML = Object.entries(CATEGORIES).map(([key, item]) => {
    const count = state.tasks.filter((task) => task.category === key).length;
    return `<li class="category-manager-row" data-category-row="${key}">
      <label class="field"><span>${count} ${plural(count, "Aufgabe", "Aufgaben")}${item.archived ? " · archiviert" : ""}</span>
        <input aria-label="Kategoriename" maxlength="60" value="${escapeHtml(item.label)}" data-category-name="${key}"></label>
      <button type="button" class="triage-btn" data-category-save="${key}">Umbenennen</button>
      <button type="button" class="triage-btn" data-category-archive="${key}" ${key === "sonstiges" ? 'disabled title="Sonstiges bleibt als Standardkategorie verfügbar"' : ""}>${item.archived ? "Wiederherstellen" : "Archivieren"}</button>
    </li>`;
  }).join("");
}

function openCategoryDialog() {
  refreshCategoryCatalog();
  renderCategoryManager();
  const dialog = document.getElementById("categoryDialog");
  dialog.showModal();
  document.getElementById("newCategoryName").focus();
}

function updateCategory(id, changes) {
  state.categoryDefinitions ||= [];
  let item = state.categoryDefinitions.find((entry) => entry.id === id);
  if (!item) {
    item = { id, label: CATEGORIES[id]?.label || changes.label, archived: false };
    state.categoryDefinitions.push(item);
  }
  Object.assign(item, changes);
  state.isDemo = false;
  saveState();
  renderAll();
  renderCategoryManager();
}

document.getElementById("categoryCreateForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("newCategoryName");
  const label = input.value.trim();
  if (!label) return;
  if (Object.values(CATEGORIES).some((item) => fold(item.label) === fold(label))) {
    showToast("Diese Kategorie gibt es bereits. Du kannst sie unten wiederherstellen.");
    return;
  }
  updateCategory(uid("cat"), { label });
  input.value = "";
  input.focus();
  showToast("Kategorie erstellt – in allen Ansichten verfügbar.");
});
document.getElementById("categoryManagerList").addEventListener("click", (event) => {
  const save = event.target.closest("[data-category-save]");
  const archive = event.target.closest("[data-category-archive]");
  if (save) {
    const input = save.closest("li").querySelector("input");
    const label = input.value.trim();
    if (!label) { input.focus(); return; }
    updateCategory(save.dataset.categorySave, { label });
    showToast("Kategorie umbenannt. Alle Zuordnungen bleiben erhalten.");
  }
  if (archive) {
    const id = archive.dataset.categoryArchive;
    if (id === "sonstiges") return;
    updateCategory(id, { archived: !CATEGORIES[id].archived });
    showToast("Kategorie aktualisiert. Bestehende Zuordnungen bleiben erhalten.");
  }
});

/**
 * Titles of the rows the user can currently see: the task filter hides rows,
 * so a filtered list copies only its matches. `scope` is the whole detail or
 * one task group ("Eingeplant", "Noch ohne Tag", "Erledigt").
 */
function visibleTaskTitles(scope) {
  return [...scope.querySelectorAll("[data-row-task]")]
    .filter((row) => !row.hidden)
    .map((row) => taskById(row.dataset.rowTask))
    .filter(Boolean)
    .map((task) => task.title.replace(/[\r\n]+/g, " "));
}

async function copyTitles(titles, label) {
  const text = titles.join("\n");
  if (!titles.length) {
    showToast("Keine sichtbaren Aufgaben zum Kopieren.");
    return;
  }
  try {
    if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
    await navigator.clipboard.writeText(text);
    showToast(`${titles.length} ${plural(titles.length, "Aufgabentitel", "Aufgabentitel")} kopiert${label ? ` (${label})` : ""}.`);
  } catch (error) {
    // Native webviews and denied browser permissions still allow a manual copy.
    const dialog = document.getElementById("copyTitlesDialog");
    const output = document.getElementById("copyTitlesText");
    output.value = text;
    dialog.showModal();
    output.focus();
    output.select();
  }
}

document.addEventListener("click", (event) => {
  const groupButton = event.target.closest("[data-copy-group]");
  if (groupButton) {
    // The button sits in <summary>: copying must not fold the group.
    event.preventDefault();
    event.stopPropagation();
    const group = groupButton.closest("[data-task-group]");
    if (!group) return;
    const label = group.querySelector(".task-group-label")?.textContent || "";
    const filtered = Boolean(group.closest(".atlas-card")?.querySelector("[data-parent-task-filter]")?.value.trim());
    copyTitles(visibleTaskTitles(group), filtered ? `${label}, gefiltert` : label);
    return;
  }
  const button = event.target.closest("[data-copy-titles]");
  if (!button) return;
  const card = button.closest(".atlas-card");
  if (!card) return;
  const filtered = Boolean(card.querySelector("[data-parent-task-filter]")?.value.trim());
  copyTitles(visibleTaskTitles(card), filtered ? "gefiltert" : "");
});

function populateCategorySelect() {
  dom.taskCategory.innerHTML = Object.entries(CATEGORIES)
    .map(([key, category]) => `<option value="${key}" ${category.archived ? "disabled" : ""}>${escapeHtml(category.label)}${category.archived ? " (archiviert)" : ""}</option>`)
    .join("");
}

function defaultDayForNewTask() {
  if (ui.view === "day") return isoDate(ui.anchor);
  const days = weekDays();
  const today = isoDate(new Date());
  return days.some((day) => isoDate(day) === today) ? today : isoDate(days[0]);
}

/**
 * The chips show the displayed week. A task can live on any other date
 * (an overdue task from last week, a trip next month): the date field
 * keeps that date visible and lets the user pick any day.
 */
function renderDayPicker(selectedDay) {
  const today = isoDate(new Date());
  if (dom.taskDayInput) dom.taskDayInput.value = selectedDay || "";
  renderDayOrigin();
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

/** Hint under the day picker for an open task whose day already passed. */
function renderDayOrigin() {
  if (!dom.taskDayOrigin) return;
  const task = ui.editingId ? taskById(ui.editingId) : null;
  const today = isoDate(new Date());
  const overdue = Boolean(task && !task.seriesId && !task.repeat && isOpen(task) && isISODate(task.day) && task.day < today && isISODate(ui.modalDay));
  dom.taskDayOrigin.hidden = !overdue;
  if (!overdue) return;
  const moved = ui.modalDay !== task.day;
  dom.taskDayOrigin.textContent = moved
    ? `Liegen geblieben seit ${formatDayLong(parseISODate(task.day))} – wird auf ${formatDayLong(parseISODate(ui.modalDay))} gelegt.`
    : `Liegen geblieben seit ${formatDayLong(parseISODate(task.day))}. Wähle einen neuen Tag, um sie neu zu planen.`;
}

function selectedScheduleMode() {
  if (!dom.taskScheduleMode) return "scheduled";
  const checked = dom.taskScheduleMode.querySelector("input[name='scheduleMode']:checked");
  return checked ? checked.value : "scheduled";
}

function hasTaskParentSelection() {
  return Boolean((dom.taskGoal && dom.taskGoal.value) || (dom.taskIdea && dom.taskIdea.value) || ui.fromIdeaId);
}

function syncTaskScheduleControls() {
  if (!dom.taskScheduleWrap || !dom.taskScheduleMode) return;
  const canUnschedule = ui.editScope !== "occurrence" && (hasTaskParentSelection() || ui.modalDay === null);
  dom.taskScheduleWrap.hidden = !canUnschedule;
  if (!canUnschedule && selectedScheduleMode() === "unscheduled") {
    const scheduledRadio = dom.taskScheduleMode.querySelector("input[value='scheduled']");
    if (scheduledRadio) scheduledRadio.checked = true;
  }
  const scheduled = selectedScheduleMode() === "scheduled";
  if (dom.taskDayDetails) dom.taskDayDetails.hidden = !scheduled;
  if (dom.taskTimingField) dom.taskTimingField.hidden = !scheduled;
  if (dom.taskRepeatField) dom.taskRepeatField.hidden = !scheduled;
  if (dom.taskScheduleHint) {
    dom.taskScheduleHint.hidden = !canUnschedule;
    dom.taskScheduleHint.textContent = scheduled
      ? "Diese Aufgabe erscheint am gewählten Tag in Wochenplan und Kalender und zählt zur Tagesauslastung."
      : "Bleibt beim Ziel oder der Idee. Kein Kalendereintrag, keine Tagesauslastung – du planst sie später bewusst ein.";
  }
  if (!scheduled) {
    ui.modalDay = null;
    if (dom.taskRepeat && dom.taskRepeat.value !== "none") {
      dom.taskRepeat.value = "none";
      syncRepeatForm();
      syncDeadlineField();
    }
    const flexibleInput = dom.taskTiming && dom.taskTiming.querySelector("input[value='flexible']");
    if (flexibleInput && !flexibleInput.checked) {
      flexibleInput.checked = true;
      syncTiming();
    }
    renderTaskDialogImpact();
  } else {
    if (!isISODate(ui.modalDay)) {
      ui.modalDay = defaultDayForNewTask();
    }
    renderDayPicker(ui.modalDay);
    if (dom.taskDayInput) dom.taskDayInput.value = ui.modalDay;
    renderDayOrigin();
    renderTaskDialogImpact();
  }
}

function setScheduleMode(mode) {
  if (!dom.taskScheduleMode) return;
  const target = mode === "unscheduled" ? "unscheduled" : "scheduled";
  dom.taskScheduleMode.querySelectorAll("input[name='scheduleMode']").forEach((input) => {
    input.checked = input.value === target;
  });
  syncTaskScheduleControls();
}

function setModalDay(dayKey) {
  if (!isISODate(dayKey)) return;
  ui.modalDay = dayKey;
  dom.dayPicker.querySelectorAll(".day-choice").forEach((choice) => {
    const active = choice.dataset.modalDay === dayKey;
    choice.classList.toggle("is-selected", active);
    choice.setAttribute("aria-pressed", String(active));
  });
  if (dom.taskDayInput && dom.taskDayInput.value !== dayKey) dom.taskDayInput.value = dayKey;
  renderDayOrigin();
  if (dom.taskRepeat && dom.taskRepeat.value !== "none") renderRepeatNote();
  renderTaskDialogImpact();
}

function openTaskDialog(taskId = null, day = null, options = {}) {
  const task = taskId ? taskById(taskId) : null;
  if (taskId && !task) return;

  const cloning = Boolean(options.clone && task);
  const series = taskSeries(task);
  const fromIdea = !task && options.fromIdea ? ideaById(options.fromIdea) : null;
  const fromIdeaTask = !task && options.fromIdeaTask ? ideaById(options.fromIdeaTask) : null;
  const fromGoal = !task && options.fromGoal ? goalById(options.fromGoal) : null;
  ui.fromIdeaId = fromIdea ? fromIdea.id : null;
  ui.fromIdeaTaskId = fromIdeaTask ? fromIdeaTask.id : null;
  ui.editingId = cloning ? null : (task ? task.id : null);
  ui.cloneMode = cloning;
  ui.editScope = task && task.seriesId && !cloning ? (options.scope || "occurrence") : null;
  const hasExplicitDay = isISODate(day);
  const initialDay = hasExplicitDay
    ? day
    : (cloning || ui.editScope === "occurrence"
      ? task.day
      : (series ? (options.focusDay && !series.day ? defaultDayForNewTask() : series.day) : defaultDayForNewTask()));
  ui.modalDay = initialDay || null;
  dom.taskForm.reset();
  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");
  dom.taskEstimateCustom.setCustomValidity("");
  dom.repeatWindowEnd.setCustomValidity("");

  const isSeries = Boolean(series && series.repeat && !cloning);
  dom.taskDialogKicker.textContent = cloning ? "Aufgabe duplizieren" : (isSeries ? "Wiederkehrende Aufgabe" : (task ? "Aufgabe bearbeiten" : "Neue Aufgabe"));
  dom.taskDialogHeading.textContent = cloning ? "Kopie anlegen"
    : (ui.editScope === "occurrence" ? "Termin anpassen"
      : (isSeries ? "Serie anpassen" : (task ? "Aufgabe anpassen" : "Was steht an?")));
  dom.saveTaskBtn.textContent = cloning ? "Kopie speichern" : (task ? "Änderungen speichern" : "Aufgabe speichern");
  dom.deleteTaskBtn.hidden = !task || cloning;
  dom.deleteTaskLabel.textContent = isSeries ? "Serie löschen" : "Löschen";
  dom.duplicateTaskBtn.hidden = !task || cloning;
  dom.completeTaskBtn.hidden = !task || cloning || isCancelled(task);
  cancelTaskBtn.hidden = !task || cloning || isSeries || task.done;
  if (task && !cloning && isCancelled(task)) {
    dom.taskDialogKicker.textContent = task.seriesId ? "Termin storniert"
      : `Storniert am ${new Date(task.cancelledAt).toLocaleDateString("de-DE")}`;
  }
  configureCancelButton(cancelTaskBtn, task);

  // A single occurrence shows its own values; the series scope shows the series.
  const source = ui.editScope === "occurrence" || cloning ? task : series;
  setIconPicker("task", (source || fromGoal || fromIdeaTask || fromIdea)?.icon, ui.editScope === "occurrence");
  dom.taskTitle.value = source ? source.title : "";
  dom.taskNotes.value = source ? source.notes : "";
  if (dom.taskNextStep) dom.taskNextStep.value = source && source.nextStep ? source.nextStep : "";
  dom.taskCategory.value = source ? source.category : (CATEGORIES.arbeit.archived ? "sonstiges" : "arbeit");
  dom.taskPriority.value = source ? source.priority : "normal";
  const estimate = source ? source.estimate : 30;
  const hasPresetEstimate = Array.from(dom.taskEstimate.options)
    .some((option) => option.value === String(estimate));
  dom.taskEstimate.value = hasPresetEstimate ? String(estimate) : "custom";
  dom.taskEstimateCustom.value = hasPresetEstimate ? "" : String(estimate);
  dom.taskEstimateCustom.hidden = dom.taskEstimate.value !== "custom";
  dom.taskEstimateCustom.required = dom.taskEstimate.value === "custom";
  dom.completeTaskBtn.textContent = task && task.done ? "Wieder öffnen" : "Als erledigt markieren";
  fillRepeatForm(!cloning && series && series.repeat ? series : null, ui.modalDay || defaultDayForNewTask());
  populateTaskGoalSelect(fromGoal ? fromGoal.id : (source ? source.goalId : null));
  populateTaskIdeaSelect(fromIdeaTask ? fromIdeaTask.id : (fromIdea ? fromIdea.id : (source ? source.ideaId : null)));
  if (dom.taskGoalField) dom.taskGoalField.hidden = ui.editScope === "occurrence";
  if (dom.taskIdeaField) dom.taskIdeaField.hidden = ui.editScope === "occurrence";
  if (fromGoal) {
    const draft = taskDraftFromGoal(fromGoal);
    if (draft.category && !CATEGORIES[draft.category]?.archived) dom.taskCategory.value = draft.category;
    if (dom.taskGoal) dom.taskGoal.value = draft.goalId;
    dom.taskDialogKicker.textContent = `Aufgabe zu Ziel: ${fromGoal.title}`;
  }
  if (fromIdeaTask) {
    if (fromIdeaTask.category && !CATEGORIES[fromIdeaTask.category]?.archived) dom.taskCategory.value = fromIdeaTask.category;
    if (dom.taskIdea) dom.taskIdea.value = fromIdeaTask.id;
    dom.taskDialogKicker.textContent = `Aufgabe zu Idee: ${fromIdeaTask.title}`;
  }
  if (fromIdea) {
    // Everything the idea knows carries over; day, time and priority are chosen now.
    const draft = taskDraftFromIdea(fromIdea);
    dom.taskTitle.value = draft.title;
    dom.taskNotes.value = draft.notes;
    if (draft.category && !CATEGORIES[draft.category]?.archived) dom.taskCategory.value = draft.category;
    if (dom.taskIdea) dom.taskIdea.value = draft.ideaId;
    dom.taskDialogKicker.textContent = "Idee planen";
    dom.taskDialogHeading.textContent = "Aus der Idee wird eine Aufgabe";
    dom.saveTaskBtn.textContent = "Als Aufgabe speichern";
  }
  fillTiming(options.time !== undefined ? options.time : (source ? source.time : null), task);
  fillDeadline(source && !isSeries && ui.editScope !== "occurrence" ? source : null, cloning);
  renderScope(task);
  setScheduleMode(!task && (fromGoal || fromIdeaTask || fromIdea) ? "unscheduled" : (ui.modalDay ? "scheduled" : "unscheduled"));
  updateEstimateHint();
  resetTimeEntryForm(task);
  renderTimeLog();
  if (options.logTime && task && !dom.timeEntryDuration.value) {
    dom.timeEntryDuration.value = String(task.estimate);
  }

  captureDialogBase(task, cloning);
  if (!dom.taskDialog.open) dom.taskDialog.showModal();
  document.body.classList.add("modal-open");
  // Focus synchronously after showModal(): a delayed timeout can steal focus
  // back to #taskTitle while the user (or a fast test) is already typing in
  // another field such as #timeEntryDuration.
  if (options.logTime && !dom.timeLog.hidden) {
    dom.timeLog.scrollIntoView({ block: "nearest" });
    dom.timeEntryDuration.focus();
    dom.timeEntryDuration.select();
  } else if (options.focusDay && dom.taskDayInput && !dom.taskDayDetails.hidden) {
    dom.taskDayInput.focus();
  } else if (options.focusEstimate) {
    dom.taskEstimate.focus();
  } else if (options.focusDeadline && !dom.deadlineField.hidden) {
    dom.taskDeadline.focus();
  } else {
    dom.taskTitle.focus();
    if (task) dom.taskTitle.select();
  }
}

/* --------------------------------------------------------------------------
   Time binding in the task dialog: flexible or a fixed start time
   -------------------------------------------------------------------------- */

function selectedTiming() {
  const checked = dom.taskTiming.querySelector("input[name='timing']:checked");
  return checked ? checked.value : "flexible";
}

function fillTiming(time, task = null) {
  const fixed = isClockTime(time);
  dom.taskTiming.querySelectorAll("input[name='timing']").forEach((input) => {
    input.checked = input.value === (fixed ? "fixed" : "flexible");
  });
  dom.taskTime.value = fixed ? time : "";
  dom.taskTime.setCustomValidity("");
  // One occurrence of a fixed series can get another time, but stays fixed.
  const flexibleInput = dom.taskTiming.querySelector("input[value='flexible']");
  const series = task && task.seriesId ? taskSeries(task) : null;
  const locked = Boolean(ui.editScope === "occurrence" && series && isClockTime(series.time));
  flexibleInput.disabled = locked;
  flexibleInput.closest("label").title = locked ? "Die Serie hat eine feste Uhrzeit – ändere „Ganze Serie“, um sie flexibel zu machen." : "";
  syncTiming();
}

function syncTiming() {
  const fixed = selectedTiming() === "fixed";
  dom.timingTimeWrap.hidden = !fixed;
  if (fixed && !dom.taskTime.value) dom.taskTime.value = "09:00";
  const minutes = selectedEstimateMinutes();
  const start = timeToMinutes(dom.taskTime.value);
  if (fixed && start !== null && Number.isInteger(minutes) && minutes > 0) {
    dom.timingHint.textContent = `Fester Termin ${timeRangeLabel({ time: dom.taskTime.value, estimate: minutes })} – steht zu dieser Zeit im Kalender, egal welche Priorität.`;
  } else if (fixed) {
    dom.timingHint.textContent = "Fester Termin – steht zu dieser Zeit im Kalender, egal welche Priorität.";
  } else {
    dom.timingHint.textContent = "Flexibel: irgendwann an diesem Tag. Die Priorität sagt, wie wichtig – nicht wann.";
  }
  renderTaskDialogImpact();
}

/* --------------------------------------------------------------------------
   Repeat rule in the task dialog
   -------------------------------------------------------------------------- */

function selectedWeekdays() {
  return Array.from(dom.repeatWeekdays.querySelectorAll("[data-weekday][aria-pressed='true']"))
    .map((button) => Number(button.dataset.weekday));
}

function setWeekdays(days) {
  dom.repeatWeekdays.querySelectorAll("[data-weekday]").forEach((button) => {
    button.setAttribute("aria-pressed", String(days.includes(Number(button.dataset.weekday))));
  });
}

function presetForRule(rule) {
  if (!rule) return "none";
  if (rule.frequency === "daily" && rule.interval === 1) return "daily";
  if (rule.frequency === "weekly" && rule.interval === 1) return "weekly";
  if (rule.frequency === "weekly" && rule.interval === 2) return "biweekly";
  if (rule.frequency === "monthly" && rule.interval === 1) return "monthly";
  return "custom";
}

/** Fills the repeat controls from a series (or defaults for a new task). */
function fillRepeatForm(series, startDay) {
  const rule = series ? series.repeat : null;
  const preset = presetForRule(rule);
  dom.taskRepeat.value = preset;
  // A series cannot silently turn into a single task: ending it is an explicit action.
  dom.taskRepeat.querySelector("option[value='none']").disabled = Boolean(rule);
  dom.repeatInterval.value = String(rule && rule.interval > 1 ? rule.interval : 2);
  dom.repeatUnit.value = rule ? rule.frequency : "weekly";
  setWeekdays(rule && rule.weekdays ? rule.weekdays : [isoWeekday(startDay || isoDate(new Date()))]);
  dom.repeatUntil.value = (rule && rule.until) || "";
  dom.repeatWindowStart.value = (rule && rule.windowStart) || "";
  dom.repeatWindowEnd.value = (rule && rule.windowEnd) || "";
  dom.repeatWindowEnd.setCustomValidity("");
  dom.repeatUntil.setCustomValidity("");
  syncRepeatForm();
}

/** Reads the controls into a rule (without occurrences); null for "none". */
function readRepeatForm(startDay) {
  const preset = dom.taskRepeat.value;
  if (preset === "none") return null;
  let frequency = preset;
  let interval = 1;
  if (preset === "biweekly") {
    frequency = "weekly";
    interval = 2;
  } else if (preset === "custom") {
    frequency = dom.repeatUnit.value;
    interval = Math.round(Number(dom.repeatInterval.value)) || 1;
  }
  return normalizeRule({
    frequency,
    interval,
    weekdays: selectedWeekdays(),
    monthDay: Number(startDay.slice(8, 10)),
    until: dom.repeatUntil.value || null,
    windowStart: dom.repeatWindowStart.value || null,
    windowEnd: dom.repeatWindowEnd.value || null,
    occurrences: {},
  }, startDay);
}

function syncRepeatForm() {
  const preset = dom.taskRepeat.value;
  const active = preset !== "none";
  const weekly = preset === "weekly" || preset === "biweekly" || (preset === "custom" && dom.repeatUnit.value === "weekly");
  dom.repeatDetails.hidden = !active;
  dom.repeatCustom.hidden = preset !== "custom";
  dom.repeatWeekdays.hidden = !weekly;
  if (weekly && !selectedWeekdays().length) setWeekdays([isoWeekday(ui.modalDay || isoDate(new Date()))]);
  renderRepeatNote();
}

function renderRepeatNote() {
  const start = ui.editScope === "occurrence" ? taskSeries(taskById(ui.editingId)).day : ui.modalDay;
  const rule = isISODate(start) ? readRepeatForm(start) : null;
  dom.repeatNote.hidden = !rule;
  if (!rule) return;
  const series = { id: "preview", day: start, repeat: rule };
  const next = nextOccurrenceKey(series, isoDate(new Date()));
  const nextText = next ? ` · nächster Termin: ${formatDayShort(parseISODate(next))}` : " · kein weiterer Termin";
  dom.repeatNote.textContent = `${describeRule(rule, start)}${nextText}. Jeder Termin wird einzeln abgehakt und zeitlich erfasst.`;
}

/** Scope switch and occurrence actions are only shown for a single occurrence. */
function renderScope(task) {
  const isOccurrence = Boolean(ui.editScope);
  dom.occurrenceScope.hidden = !isOccurrence;
  dom.occurrenceActions.hidden = ui.editScope !== "occurrence";
  dom.repeatRule.hidden = ui.editScope === "occurrence";
  if (!isOccurrence) return;
  dom.occurrenceScope.querySelectorAll("input[name='editScope']").forEach((input) => {
    input.checked = input.value === ui.editScope;
  });
  const hint = dom.occurrenceScope.querySelector(".occurrence-scope-hint");
  if (hint) {
    hint.textContent = ui.editScope === "occurrence"
      ? `Änderungen gelten nur für den Termin am ${formatDayLong(parseISODate(task.day))}.`
      : "Änderungen gelten für alle offenen Termine. Erledigte Termine behalten ihren Stand.";
  }
  dom.skipOccurrenceBtn.disabled = Boolean(task.done);
  configureCancelButton(dom.skipOccurrenceBtn, task);
}

function configureCancelButton(button, task) {
  button.textContent = isCancelled(task) ? "Reaktivieren" : "Stornieren";
  button.title = isCancelled(task) ? "Wieder als offen einplanen" : "Bleibt sichtbar, zählt nicht zur Planung";
  button.dataset.cancel = String(!isCancelled(task));
}

function changeCancellation(id, cancel) {
  let task = taskById(id);
  if (!task || (task.repeat && !task.seriesId) || task.done || isCancelled(task) === cancel) return;
  if (cancel && state.activeTimer?.taskId === id) {
    stopTimer({ silent: true });
    task = taskById(id);
    if (!isOpen(task)) return;
  }
  if (task.seriesId) task.skipped = cancel;
  else task.cancelledAt = cancel ? Date.now() : null;
  if (cancel && state.focusTaskId === id) state.focusTaskId = null;
  state.isDemo = false;
  saveState();
  renderAll();
  if (!cancel) {
    showToast("Aufgabe reaktiviert.");
    return;
  }
  const freed = state.tasks.filter((next) => isOpen(next) && next.dependsOn?.includes(id)
    && next.dependsOn.every((key) => isSettled(taskById(key)))).length;
  showToast(`Storniert. ${freed} ${plural(freed, "Folgeaufgabe", "Folgeaufgaben")} freigegeben.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => changeCancellation(id, false),
  });
}

/** Ends the series before this occurrence; past and completed occurrences stay. */
function endSeriesAtEditingOccurrence() {
  const task = ui.editingId ? taskById(ui.editingId) : null;
  if (!task || !task.seriesId) return;
  const series = taskSeries(task);
  const lastKey = isoDate(addDays(parseISODate(task.occurrenceKey), -1));
  if (lastKey < series.day) {
    // Nothing would remain before this occurrence: that is deleting the series.
    deleteEditingTask();
    return;
  }
  if (!window.confirm(`„${series.title}“ ab ${formatDayLong(parseISODate(task.occurrenceKey))} beenden? Frühere und erledigte Termine bleiben erhalten.`)) return;
  const previousUntil = series.repeat.until;
  series.repeat.until = lastKey;
  if (state.focusTaskId && state.focusTaskId.startsWith(`${series.id}~`) && state.focusTaskId.slice(series.id.length + 1) > lastKey) {
    state.focusTaskId = null;
  }
  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(`Serie endet am ${formatDayLong(parseISODate(lastKey))}.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      const live = taskById(series.id);
      if (!live || !live.repeat || live.repeat.until !== lastKey) return;
      live.repeat.until = previousUntil;
      saveState();
      renderAll();
      showToast("Serie läuft wieder weiter.");
    },
  });
}

function enterCloneMode() {
  if (!ui.editingId) return;
  ui.editingId = null;
  ui.editScope = null;
  ui.cloneMode = true;
  dom.taskDialogKicker.textContent = "Aufgabe duplizieren";
  dom.taskDialogHeading.textContent = "Kopie anlegen";
  dom.saveTaskBtn.textContent = "Kopie speichern";
  dom.deleteTaskBtn.hidden = true;
  cancelTaskBtn.hidden = true;
  dom.duplicateTaskBtn.hidden = true;
  dom.completeTaskBtn.hidden = true;
  fillRepeatForm(null, ui.modalDay);
  renderScope(null);
  renderTimeLog();
  dom.taskTitle.focus();
  dom.taskTitle.select();
}

/* --------------------------------------------------------------------------
   Schnellzeile: one sentence becomes a task (see quick-entry.js)
   -------------------------------------------------------------------------- */

const quickEntries = Array.from(document.querySelectorAll("[data-quick-entry]")).map((root) => ({
  view: root.dataset.quickEntry,
  root,
  input: root.querySelector(".quick-entry-input"),
  chips: root.querySelector(".quick-entry-chips"),
  override: null,
}));

function quickIndex() {
  if (!quickCategoryIndex) quickCategoryIndex = buildCategoryIndex(state.isDemo ? [] : state.tasks);
  return quickCategoryIndex;
}

/** Without a day in the sentence: the selected day, or today / Monday of the shown week. */
function quickBaseDay(view) {
  if (view === "day") return isoDate(ui.anchor);
  const days = weekDays().map(isoDate);
  const today = isoDate(new Date());
  return days.includes(today) ? today : days[0];
}

function quickDraft(entry) {
  const draft = parseQuickEntry(entry.input.value, {
    todayKey: isoDate(new Date()),
    baseDay: quickBaseDay(entry.view),
    categoryIndex: quickIndex(),
  });
  if (entry.override && draft.categorySource !== "tag") {
    draft.category = entry.override;
    draft.categorySource = "chosen";
  }
  return draft;
}

function renderQuickChips(entry) {
  const value = entry.input.value.trim();
  entry.chips.hidden = !value;
  entry.root.classList.toggle("is-active", Boolean(value));
  if (!value) {
    entry.chips.innerHTML = "";
    return;
  }

  const draft = quickDraft(entry);
  const category = CATEGORIES[draft.category] || CATEGORIES.sonstiges;
  const options = Object.entries(CATEGORIES)
    .map(([key, item]) => `<option value="${key}" ${item.archived ? "disabled" : ""} ${key === draft.category ? "selected" : ""}>${escapeHtml(item.label)}</option>`)
    .join("");
  const categoryNote = { learned: "vorgeschlagen", default: "Standard", chosen: "gewählt", tag: "" }[draft.categorySource];

  entry.chips.innerHTML = `
    <span class="qe-chip ${draft.dayExplicit ? "" : "is-default"}" data-qe="day">
      <svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>${formatDayShort(parseISODate(draft.day))}
    </span>
    <span class="qe-chip ${draft.estimateExplicit ? "" : "is-default"}" data-qe="estimate">
      <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${draft.estimateExplicit ? "" : "~"}${formatDuration(draft.estimate * 60, "short")}${draft.estimateExplicit ? "" : " · Standard"}
    </span>
    <label class="qe-chip qe-chip-select ${draft.categorySource === "default" ? "is-default" : ""}" style="--cat:${category.color}" data-qe="category">
      <i aria-hidden="true"></i>
      <span class="sr-only">Kategorie</span>
      <select data-quick-category aria-label="Kategorie${categoryNote ? ` (${categoryNote})` : ""}">${options}</select>
      ${categoryNote ? `<small>${categoryNote}</small>` : ""}
    </label>
    ${draft.time ? `<span class="qe-chip is-time" data-qe="time"><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${escapeHtml(timeRangeLabel(draft))} fest</span>` : ""}
    ${draft.priority === "high" ? '<span class="qe-chip is-priority" data-qe="priority">! Hoch</span>' : ""}
    ${draft.deadline ? `<span class="qe-chip" data-qe="deadline">Frist ${escapeHtml(formatDayShort(parseISODate(draft.deadline)))}</span>` : ""}
    ${draft.valid ? "" : '<span class="qe-hint is-error">Es fehlt noch ein Titel.</span>'}
    ${draft.hints.map((hint) => `<span class="qe-hint">${escapeHtml(hint)}</span>`).join("")}
  `;
}

function resetQuickEntry(entry) {
  entry.input.value = "";
  entry.override = null;
  renderQuickChips(entry);
}

function newTaskFromDraft(draft) {
  return {
    id: uid("task"),
    title: draft.title,
    notes: "",
    day: draft.day,
    category: draft.category,
    priority: draft.priority,
    estimate: draft.estimate,
    time: draft.time || null,
    repeat: null,
    deadline: draft.deadline && draft.deadline >= draft.day ? draft.deadline : null,
    spent: 0,
    done: false,
    completedAt: null,
    createdAt: Date.now(),
  };
}

function saveQuickEntry(entry) {
  const draft = quickDraft(entry);
  if (!draft.valid) {
    renderQuickChips(entry);
    dom.quickEntryStatus.textContent = "Es fehlt noch ein Titel.";
    return;
  }

  const task = newTaskFromDraft(draft);
  state.tasks.push(task);
  if (!state.focusTaskId) state.focusTaskId = task.id;
  state.isDemo = false;
  saveState();
  renderAll();
  resetQuickEntry(entry);
  entry.input.focus();

  const when = formatDayShort(parseISODate(task.day));
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  dom.quickEntryStatus.textContent = `„${task.title}“ geplant: ${when}, ${formatDuration(task.estimate * 60, "short")}, ${category.label}.`;

  const visible = entry.view === "day"
    ? task.day === isoDate(ui.anchor)
    : weekDays().some((day) => isoDate(day) === task.day);
  if (!visible) {
    showToast(`„${task.title}“ für ${when} geplant.`, {
      label: "Anzeigen",
      duration: 6000,
      action: () => selectDay(task.day),
    });
  } else {
    showToast(`„${task.title}“ geplant.`);
  }
}

/** Ctrl+Enter: continue in the full dialog with everything already recognised. */
function openQuickInDialog(entry) {
  const draft = quickDraft(entry);
  if (!weekDays().some((day) => isoDate(day) === draft.day)) {
    ui.anchor = parseISODate(draft.day);
    renderAll();
  }
  openTaskDialog(null, draft.day, { time: draft.time || null });
  dom.taskTitle.value = draft.title;
  dom.taskCategory.value = draft.category;
  dom.taskPriority.value = draft.priority;
  const preset = Array.from(dom.taskEstimate.options).some((option) => option.value === String(draft.estimate));
  dom.taskEstimate.value = preset ? String(draft.estimate) : "custom";
  dom.taskEstimateCustom.value = preset ? "" : String(draft.estimate);
  dom.taskEstimateCustom.hidden = preset;
  dom.taskEstimateCustom.required = !preset;
  updateEstimateHint();
  resetQuickEntry(entry);
}

function focusQuickEntry() {
  if (ui.view === "review") switchView("week");
  const entry = quickEntries.find((item) => item.view === ui.view);
  if (!entry) return;
  entry.input.focus();
  entry.input.scrollIntoView({ block: "nearest" });
}

quickEntries.forEach((entry) => {
  entry.input.addEventListener("input", () => renderQuickChips(entry));
  entry.input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      openQuickInDialog(entry);
    } else if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      saveQuickEntry(entry);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (entry.input.value) resetQuickEntry(entry);
      else entry.input.blur();
    }
  });
  entry.chips.addEventListener("change", (event) => {
    if (!event.target.matches("[data-quick-category]")) return;
    entry.override = event.target.value;
    renderQuickChips(entry);
    entry.input.focus();
  });
});

/* --------------------------------------------------------------------------
   Zeiterfassung im Aufgabendialog (timer-independent bookings)
   -------------------------------------------------------------------------- */

const TIME_LOG_HINT = "Wird sofort gespeichert – unabhängig vom Timer und vom Status der Aufgabe.";

function timeLogTask() {
  return ui.editingId && !ui.cloneMode ? taskById(ui.editingId) : null;
}

/** Work on a past task most likely happened on its day; otherwise today. */
function defaultEntryDate(task) {
  const today = isoDate(new Date());
  return task && isISODate(task.day) && task.day < today ? task.day : today;
}

function setTimeLogMessage(text, isError = false) {
  dom.timeEntryHint.textContent = text;
  dom.timeEntryHint.classList.toggle("is-error", isError);
  dom.timeEntryDuration.setAttribute("aria-invalid", String(isError));
}

function resetTimeEntryForm(task = timeLogTask()) {
  ui.editingEntryId = null;
  dom.timeEntryDuration.value = "";
  dom.timeEntryNote.value = "";
  dom.timeEntryDate.max = isoDate(new Date());
  dom.timeEntryDate.value = defaultEntryDate(task);
  dom.timeEntrySaveLabel.textContent = "Zeit eintragen";
  dom.timeEntryCancel.hidden = true;
  setTimeLogMessage(TIME_LOG_HINT);
}

function formatEntryDurationInput(seconds) {
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}` : String(minutes);
}

function sortedEntries(taskId) {
  return entriesForTask(state.sessions, taskId)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || (Date.parse(b.endedAt) || 0) - (Date.parse(a.endedAt) || 0));
}

function renderTimeLog() {
  const task = timeLogTask();
  dom.timeLog.hidden = !task;
  document.getElementById("timeLogForm").hidden = isCancelled(task);
  if (!task) return;

  const entries = sortedEntries(task.id);
  const running = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const total = sumSeconds(entries);
  dom.timeLogTotal.textContent = `${total > 0 ? formatTracked(total) : "0 Min"}${running ? " · Timer läuft" : ""}`;
  dom.timeEntryEstimate.textContent = `wie geschätzt (${formatDuration(task.estimate * 60, "short")})`;
  dom.timeEntryEstimate.dataset.minutes = String(task.estimate);

  if (!entries.length) {
    dom.timeLogList.innerHTML = `<li class="time-log-empty">${task.done
      ? "Erledigt, aber noch ohne Zeit. Trag ein, wie lange es wirklich gedauert hat."
      : "Noch keine Zeit gebucht. Starte den Timer oder trag gearbeitete Zeit hier ein."}</li>`;
    return;
  }

  dom.timeLogList.innerHTML = entries.map((entry) => {
    const manual = entry.source === "manual";
    const day = formatDayShort(parseISODate(entry.date));
    return `
      <li class="time-log-item ${ui.editingEntryId === entry.id ? "is-editing" : ""}">
        <span class="time-log-source ${manual ? "is-manual" : ""}">${manual ? "nachgetragen" : "Timer"}</span>
        <span class="time-log-when">${day}${entry.note ? `<small>${escapeHtml(entry.note)}</small>` : ""}</span>
        <strong class="time-log-duration-value">${formatTracked(entry.seconds)}</strong>
        <button type="button" class="time-log-action" data-edit-entry="${escapeHtml(entry.id)}" aria-label="Buchung vom ${day} bearbeiten" title="Bearbeiten">
          <svg class="icon" aria-hidden="true"><use href="#i-pen"/></svg>
        </button>
        <button type="button" class="time-log-action is-danger" data-delete-entry="${escapeHtml(entry.id)}" aria-label="Buchung vom ${day} löschen" title="Löschen">
          <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
        </button>
      </li>
    `;
  }).join("");
}

function afterBookingChange(task) {
  state.isDemo = false;
  syncTrackedTime(state);
  saveState();
  renderAll();
  resetTimeEntryForm(task ? taskById(task.id) : null);
  renderTimeLog();
}

function saveTimeEntry() {
  const task = timeLogTask();
  if (!task) return;
  const seconds = parseDuration(dom.timeEntryDuration.value);
  if (seconds === null) {
    setTimeLogMessage("Bitte gib die Dauer ein, z. B. 45 (Minuten), 1:30 oder 1,5 h.", true);
    dom.timeEntryDuration.focus();
    return;
  }

  const candidate = {
    taskId: task.id,
    date: dom.timeEntryDate.value,
    seconds,
    note: dom.timeEntryNote.value.trim(),
  };
  const error = validateManualEntry(candidate, state.sessions, {
    todayKey: isoDate(new Date()),
    ignoreId: ui.editingEntryId,
    timerRunningForTask: Boolean(state.activeTimer && state.activeTimer.taskId === task.id),
  });
  if (error) {
    setTimeLogMessage(error, true);
    dom.timeEntryDuration.focus();
    return;
  }

  let message;
  if (ui.editingEntryId) {
    const entry = state.sessions.find((item) => item.id === ui.editingEntryId);
    if (!entry) {
      resetTimeEntryForm(task);
      setTimeLogMessage("Diese Buchung gibt es nicht mehr.", true);
      return;
    }
    if (entry.date !== candidate.date) {
      entry.endedAt = parseISODate(candidate.date).toISOString();
    }
    entry.seconds = seconds;
    entry.date = candidate.date;
    entry.note = candidate.note;
    message = "Buchung korrigiert.";
  } else {
    state.sessions.push(createManualEntry({ ...candidate, makeId: () => uid("session") }));
    message = `${formatDuration(seconds, "long")} am ${formatDayShort(parseISODate(candidate.date))} gebucht.`;
  }

  afterBookingChange(task);
  // Feedback stays inside the dialog: a toast behind a modal is not reachable.
  setTimeLogMessage(message);
}

function editTimeEntry(entryId) {
  const entry = state.sessions.find((item) => item.id === entryId);
  if (!entry) return;
  ui.editingEntryId = entry.id;
  dom.timeEntryDuration.value = formatEntryDurationInput(entry.seconds);
  dom.timeEntryDate.value = entry.date;
  dom.timeEntryNote.value = entry.note || "";
  dom.timeEntrySaveLabel.textContent = "Änderung speichern";
  dom.timeEntryCancel.hidden = false;
  setTimeLogMessage(`Du korrigierst die Buchung vom ${formatDayShort(parseISODate(entry.date))}.`);
  renderTimeLog();
  dom.timeEntryDuration.focus();
  dom.timeEntryDuration.select();
}

function deleteTimeEntry(entryId) {
  const index = state.sessions.findIndex((item) => item.id === entryId);
  if (index < 0) return;
  const task = timeLogTask();
  const [removed] = state.sessions.splice(index, 1);
  afterBookingChange(task);
  ui.lastDeletedEntry = removed;
  // Undo lives next to the list: the modal dialog makes toasts unreachable.
  setTimeLogMessage(`Buchung über ${formatTracked(removed.seconds)} gelöscht.`);
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "log-time-link";
  undo.dataset.undoEntry = "true";
  undo.textContent = "Rückgängig";
  dom.timeEntryHint.append(" ", undo);
  undo.focus();
}

function undoDeleteTimeEntry() {
  const removed = ui.lastDeletedEntry;
  ui.lastDeletedEntry = null;
  if (!removed || state.sessions.some((item) => item.id === removed.id)) return;
  state.sessions.push(markRestored(removed, Date.now()));
  afterBookingChange(timeLogTask());
  setTimeLogMessage("Buchung wiederhergestellt.");
}

/* --------------------------------------------------------------------------
   Stale task dialogs (Stufe 0): the dialog remembers what it showed. On save
   it compares that with the current task, which other tabs (or the shared
   file) may have changed or deleted in between:
   - nothing changed elsewhere → save as before;
   - other fields changed elsewhere → keep them, save only what was edited here;
   - the same field changed on both sides → the user decides per field;
   - deleted elsewhere → never recreated; restoring is an explicit choice.
   The field comparison uses the same normalisation as the merge in sync-merge.js.
   -------------------------------------------------------------------------- */

const DIALOG_FIELDS = registryDialogFields(TASK_FIELD_REGISTRY, "task");
const OCCURRENCE_DIALOG_FIELDS = registryDialogFields(TASK_FIELD_REGISTRY, "occurrence");

/** The values the dialog edits, read from a stored task (occurrence or series). */
function dialogRecordValues(task, scope) {
  const source = scope === "occurrence" ? task : taskSeries(task);
  if (!source) return null;
  const rule = scope === "occurrence" ? null : repeatRule(source.repeat);
  return {
    title: source.title,
    notes: source.notes || "",
    nextStep: source.nextStep || "",
    day: source.day,
    icon: source.icon ?? null,
    category: source.category,
    priority: source.priority,
    estimate: source.estimate,
    time: source.time || null,
    deadline: scope === "occurrence" || rule ? null : (source.deadline || null),
    goalId: scope === "occurrence" ? null : (source.goalId || null),
    ideaId: scope === "occurrence" ? null : (source.ideaId || null),
    repeat: rule ? stableStringify(rule) : null,
  };
}

/** The same values as the form holds them right now. */
function dialogFormValues() {
  const estimate = dom.taskEstimate.value === "custom" ? Number(dom.taskEstimateCustom.value) : Number(dom.taskEstimate.value);
  const scheduled = selectedScheduleMode() === "scheduled";
  const rule = scheduled && ui.modalDay && dom.taskRepeat.value !== "none" ? readRepeatForm(ui.modalDay) : null;
  return {
    title: dom.taskTitle.value.trim(),
    notes: dom.taskNotes.value.trim(),
    nextStep: dom.taskNextStep ? dom.taskNextStep.value.trim() : "",
    day: scheduled ? ui.modalDay : null,
    icon: iconValue("task"),
    category: dom.taskCategory.value,
    priority: dom.taskPriority.value,
    estimate,
    time: scheduled && selectedTiming() === "fixed" ? (dom.taskTime.value || null) : null,
    deadline: rule ? null : (isISODate(dom.taskDeadline.value) ? dom.taskDeadline.value : null),
    goalId: dom.taskGoal && dom.taskGoal.value ? dom.taskGoal.value : null,
    ideaId: dom.taskIdea && dom.taskIdea.value ? dom.taskIdea.value : null,
    repeat: rule ? stableStringify(repeatRule(rule)) : null,
  };
}

function captureDialogBase(task, cloning) {
  hideDialogConflict();
  // What the form showed when it opened: tells the close guard whether anything is unsaved.
  ui.dialogFormStart = dialogFormValues();
  if (!task || cloning) {
    ui.dialogBase = null;
    return;
  }
  const scope = ui.editScope === "occurrence" ? "occurrence" : "task";
  const series = taskSeries(task);
  ui.dialogBase = {
    editingId: ui.editingId,
    scope,
    record: clone(series),
    sessions: clone(state.sessions.filter((session) => session.taskId === series.id
      || String(session.taskId).startsWith(`${series.id}~`))),
    recordValues: dialogRecordValues(task, scope),
    formValues: dialogFormValues(),
    choices: {},
  };
}

function sameValue(a, b) {
  return stableStringify(a ?? null) === stableStringify(b ?? null);
}

/**
 * Reconciles the form payload with the current task. Fields only changed
 * elsewhere are taken over into the payload; fields changed on both sides
 * need a decision. Returns false (and shows the decision) when it cannot save yet.
 */
function reconcileDialog(payload, fields) {
  const base = ui.dialogBase;
  if (!base || base.editingId !== ui.editingId) return true;
  const current = taskById(ui.editingId);
  if (!current) {
    showDialogDeleted();
    return false;
  }
  const theirs = dialogRecordValues(current, base.scope);
  const mine = { ...payload, repeat: payload.repeat ? stableStringify(repeatRule(payload.repeat)) : null };
  const adopt = (field) => {
    if (field === "repeat") {
      const series = taskSeries(current);
      payload.repeat = series && series.repeat ? clone(series.repeat) : null;
      if (payload.repeat) payload.deadline = null;
    } else {
      payload[field] = theirs[field];
    }
  };
  const conflicts = [];
  let tookOver = false;
  fields.forEach((field) => {
    if (sameValue(theirs[field], base.recordValues[field])) return;
    if (sameValue(mine[field], base.formValues[field])) {
      adopt(field);
      tookOver = true;
      return;
    }
    if (sameValue(mine[field], theirs[field])) return;
    const choice = base.choices[field];
    if (choice && choice.theirs === stableStringify(theirs[field] ?? null)) {
      if (choice.pick === "theirs") adopt(field);
      return;
    }
    conflicts.push({ field, mine: mine[field], theirs: theirs[field] });
  });
  if (conflicts.length) {
    showDialogConflicts(conflicts);
    return false;
  }
  ui.dialogTookOver = tookOver;
  return true;
}

function conflictValueText(field, value) {
  if (value === null || value === undefined || value === "") {
    return { day: "ungeplant", notes: "(leer)", nextStep: "(leer)", time: "flexibel", deadline: "keine Frist", repeat: "keine Wiederholung" }[field] || "(leer)";
  }
  if (field === "day" || field === "deadline") return formatDayLong(parseISODate(value));
  if (field === "category") return (CATEGORIES[value] || CATEGORIES.sonstiges).label;
  if (field === "priority") return PRIORITY_LABELS[value] || value;
  if (field === "estimate") return formatDuration(Number(value));
  if (field === "time") return `${value} Uhr`;
  if (field === "repeat") {
    try {
      return describeRule(JSON.parse(value), ui.modalDay) || "Wiederholung";
    } catch (error) {
      return "Wiederholung";
    }
  }
  const text = String(value);
  return text.length > 80 ? `${text.slice(0, 79)}…` : text;
}

function setDialogConflict({ tone, title, text, fieldsMarkup = "", actions }) {
  dom.taskConflict.hidden = false;
  dom.taskConflict.dataset.tone = tone;
  dom.taskConflictTitle.textContent = title;
  dom.taskConflictText.textContent = text;
  dom.taskConflictFields.innerHTML = fieldsMarkup;
  dom.taskConflictFields.hidden = !fieldsMarkup;
  dom.taskConflictActions.innerHTML = actions.map(({ action, label, primary }) => `
    <button type="button" class="btn ${primary ? "btn-primary" : "btn-secondary"}" data-conflict-action="${action}">${escapeHtml(label)}</button>`).join("");
  dom.taskConflictActions.hidden = !actions.length;
}

function hideDialogConflict() {
  if (!dom.taskConflict) return;
  dom.taskConflict.hidden = true;
  dom.taskConflict.dataset.tone = "";
  dom.taskConflictFields.innerHTML = "";
  dom.taskConflictActions.innerHTML = "";
}

function showDialogConflicts(conflicts) {
  const markup = conflicts.map(({ field, mine, theirs }) => `
    <fieldset class="task-conflict-field" data-conflict-field="${field}" data-theirs="${escapeHtml(stableStringify(theirs ?? null))}">
      <legend>${escapeHtml(FIELD_LABELS[field] || field)}</legend>
      <label><input type="radio" name="conflict-${field}" value="mine" checked> <span>Deine Eingabe: <strong>${escapeHtml(conflictValueText(field, mine))}</strong></span></label>
      <label><input type="radio" name="conflict-${field}" value="theirs"> <span>Anderer Tab: <strong>${escapeHtml(conflictValueText(field, theirs))}</strong></span></label>
    </fieldset>`).join("");
  setDialogConflict({
    tone: "conflict",
    title: "Gleichzeitig in einem anderen Tab geändert",
    text: "Diese Felder wurden hier und dort verschieden geändert. Wähle je Feld, was gelten soll. Alles andere aus dem anderen Tab bleibt erhalten.",
    fieldsMarkup: markup,
    actions: [
      { action: "apply", label: "Auswahl speichern", primary: true },
      { action: "reload", label: "Aktuelle Version laden" },
    ],
  });
  const first = dom.taskConflictFields.querySelector("input");
  if (first) first.focus();
}

function showDialogDeleted() {
  const base = ui.dialogBase;
  setDialogConflict({
    tone: "deleted",
    title: "In einem anderen Tab gelöscht",
    text: `„${base && base.record ? base.record.title : "Diese Aufgabe"}“ gibt es nicht mehr. Deine Eingaben sind nicht gespeichert, und die Aufgabe wird nicht von selbst neu angelegt.`,
    actions: [
      { action: "restore", label: "Wiederherstellen und speichern" },
      { action: "discard", label: "Verwerfen", primary: true },
    ],
  });
  const discard = dom.taskConflictActions.querySelector("[data-conflict-action='discard']");
  if (discard) discard.focus();
}

/** Called after data arrived from elsewhere while the dialog is open. */
function refreshOpenTaskDialog() {
  const base = ui.dialogBase;
  if (!dom.taskDialog.open || !base || base.editingId !== ui.editingId) return;
  const current = taskById(ui.editingId);
  if (!current) {
    showDialogDeleted();
    return;
  }
  if (dom.taskConflict.dataset.tone === "conflict") return;
  const changed = DIALOG_FIELDS.some((field) => !sameValue(dialogRecordValues(current, base.scope)[field], base.recordValues[field]));
  if (!changed) return;
  setDialogConflict({
    tone: "notice",
    title: "In einem anderen Tab geändert",
    text: "Beim Speichern bleiben die Änderungen von dort erhalten. Hast du dasselbe Feld geändert, fragt woche. nach.",
    actions: [{ action: "reload", label: "Aktuelle Version laden" }],
  });
}

function handleConflictAction(event) {
  const button = event.target.closest("[data-conflict-action]");
  if (!button || !ui.dialogBase) return;
  const action = button.dataset.conflictAction;
  const base = ui.dialogBase;
  if (action === "apply") {
    dom.taskConflictFields.querySelectorAll("[data-conflict-field]").forEach((fieldset) => {
      const picked = fieldset.querySelector("input:checked");
      base.choices[fieldset.dataset.conflictField] = { pick: picked ? picked.value : "mine", theirs: fieldset.dataset.theirs };
    });
    hideDialogConflict();
    dom.taskForm.requestSubmit(dom.saveTaskBtn);
  } else if (action === "reload") {
    const options = base.scope === "occurrence" ? { scope: "occurrence" } : { scope: "series" };
    openTaskDialog(base.editingId, null, options);
    showToast("Aktuelle Version geladen. Deine Eingaben wurden verworfen.");
  } else if (action === "discard") {
    closeTaskDialog();
    showToast("Eingaben verworfen. Die Aufgabe bleibt gelöscht.");
  } else if (action === "restore") {
    // A deliberate restore of what this dialog showed, with its bookings; then the edits are saved on top.
    const now = Date.now();
    if (!state.tasks.some((item) => item.id === base.record.id)) {
      state.tasks.push(markRestored(clone(base.record), now));
    }
    const known = new Set(state.sessions.map((session) => session.id));
    base.sessions.filter((session) => !known.has(session.id))
      .forEach((session) => state.sessions.push(markRestored(clone(session), now)));
    syncTrackedTime(state);
    base.recordValues = dialogRecordValues(taskById(base.editingId) || base.record, base.scope);
    hideDialogConflict();
    dom.taskForm.requestSubmit(dom.saveTaskBtn);
  }
}

/** The task the dialog edits, or a clear message if it vanished elsewhere. */
function editingTaskOrNotify() {
  const task = ui.editingId ? taskById(ui.editingId) : null;
  if (!task && ui.editingId) {
    closeTaskDialog();
    showToast("Diese Aufgabe wurde inzwischen an anderer Stelle gelöscht.");
  }
  return task;
}

function closeTaskDialog() {
  if (dom.taskDialog.open) dom.taskDialog.close();
  document.body.classList.remove("modal-open");
  hideDialogConflict();
  hideCloseGuard(dom.taskDialog);
  ui.dialogBase = null;
  ui.dialogFormStart = null;
  ui.editingId = null;
  ui.editScope = null;
  ui.cloneMode = false;
  ui.fromIdeaId = null;
  ui.fromIdeaTaskId = null;
}

function saveTaskFromForm(event) {
  let convertedIdea = null;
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
  if (ui.editingId && !task) {
    // Deleted elsewhere while this dialog was open: never recreate it silently.
    showDialogDeleted();
    return;
  }
  const estimateValue = dom.taskEstimate.value === "custom"
    ? Number(dom.taskEstimateCustom.value)
    : Number(dom.taskEstimate.value);
  if (!Number.isInteger(estimateValue) || estimateValue < 1 || estimateValue > 600) {
    dom.taskEstimateCustom.setCustomValidity("Bitte gib eine Dauer zwischen 1 und 600 Minuten ein.");
    dom.taskEstimateCustom.reportValidity();
    dom.taskEstimateCustom.focus();
    return;
  }
  dom.taskEstimateCustom.setCustomValidity("");

  const scheduled = selectedScheduleMode() === "scheduled";
  const fixed = scheduled && selectedTiming() === "fixed";
  if (fixed && !isClockTime(dom.taskTime.value)) {
    dom.taskTime.setCustomValidity("Bitte eine Uhrzeit angeben – oder „Flexibel“ wählen.");
    dom.taskTime.reportValidity();
    dom.taskTime.focus();
    return;
  }
  dom.taskTime.setCustomValidity("");

  const goalId = dom.taskGoal && dom.taskGoal.value && goalById(dom.taskGoal.value) ? dom.taskGoal.value : null;
  const ideaId = dom.taskIdea && dom.taskIdea.value && ideaById(dom.taskIdea.value) ? dom.taskIdea.value : null;
  const effectiveDay = scheduled ? (isISODate(ui.modalDay) ? ui.modalDay : defaultDayForNewTask()) : null;
  if (!effectiveDay && !goalId && !ideaId && !ui.fromIdeaId) {
    setScheduleMode("scheduled");
    if (dom.taskDayInput) dom.taskDayInput.focus();
    return;
  }

  const payload = {
    title,
    notes: dom.taskNotes.value.trim(),
    nextStep: dom.taskNextStep ? dom.taskNextStep.value.trim().slice(0, NEXT_STEP_MAX) : "",
    day: effectiveDay,
    icon: iconValue("task"),
    category: dom.taskCategory.value,
    priority: dom.taskPriority.value,
    estimate: clamp(estimateValue, 1, 600),
    time: fixed ? dom.taskTime.value : null,
  };
  ui.dialogTookOver = false;
  if (ui.editScope === "occurrence" && task && task.seriesId) {
    if (!reconcileDialog(payload, OCCURRENCE_DIALOG_FIELDS)) return;
    saveOccurrenceFromForm(taskById(ui.editingId), payload);
    return;
  }

  if (scheduled && dom.taskRepeat.value !== "none") {
    const windowStart = dom.repeatWindowStart.value;
    const windowEnd = dom.repeatWindowEnd.value;
    if ((windowStart || windowEnd) && !(isClockTime(windowStart) && isClockTime(windowEnd) && windowStart < windowEnd)) {
      dom.repeatWindowEnd.setCustomValidity("Beide Zeiten angeben – das Ende muss nach dem Beginn liegen. Oder beide leer lassen.");
      dom.repeatWindowEnd.reportValidity();
      dom.repeatWindowEnd.focus();
      return;
    }
    dom.repeatWindowEnd.setCustomValidity("");
    if (dom.repeatUntil.value && dom.repeatUntil.value < payload.day) {
      dom.repeatUntil.setCustomValidity("Das Ende darf nicht vor dem ersten Termin liegen.");
      dom.repeatUntil.reportValidity();
      dom.repeatUntil.focus();
      return;
    }
    dom.repeatUntil.setCustomValidity("");
    const existingSeries = taskSeries(task);
    payload.repeat = readRepeatForm(payload.day);
    // Keep every stored occurrence (done, booked, skipped, moved): history is never rewritten.
    payload.repeat.occurrences = (existingSeries && existingSeries.repeat && existingSeries.repeat.occurrences) || {};
  } else {
    payload.repeat = null;
  }
  // A deadline belongs to single tasks only; a series has its own rhythm.
  payload.deadline = payload.repeat ? null : (isISODate(dom.taskDeadline.value) ? dom.taskDeadline.value : null);
  payload.goalId = goalId;
  payload.ideaId = ideaId || (ui.fromIdeaId ? ui.fromIdeaId : null);
  if (payload.deadline && payload.day && payload.deadline < payload.day) {
    dom.taskDeadline.setCustomValidity("Die Frist liegt vor dem geplanten Tag – Frist oder Tag anpassen.");
    dom.taskDeadline.reportValidity();
    dom.taskDeadline.focus();
    return;
  }
  dom.taskDeadline.setCustomValidity("");
  if (task && !reconcileDialog(payload, DIALOG_FIELDS)) return;
  const tookOver = ui.dialogTookOver;

  if (task) {
    const target = taskSeries(taskById(ui.editingId));
    if (!payload.repeat && !target.repeat && isOpen(target) && payload.day && payload.day !== target.day) {
      // Rescheduling a leftover from the dialog wanders it like the triage does.
      Object.assign(payload, applyDeferral(target, payload.day, isoDate(new Date())));
    }
    Object.assign(target, payload);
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
    if (!state.focusTaskId && newTask.day) {
      const firstKey = newTask.repeat ? nextOccurrenceKey(newTask, isoDate(new Date())) : null;
      state.focusTaskId = newTask.repeat ? (firstKey ? `${newTask.id}~${firstKey}` : null) : newTask.id;
    }
    // Only a saved task archives its idea; cancelling the dialog leaves the idea parked.
    const idea = ui.fromIdeaId ? ideaById(ui.fromIdeaId) : null;
    if (idea) {
      Object.assign(idea, markConverted(idea, newTask));
      convertedIdea = idea;
    }
  }

  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(convertedIdea
    ? (convertedIdea.convertedTo.day
      ? `Idee geplant für ${formatDayLong(parseISODate(convertedIdea.convertedTo.day))} – sie liegt jetzt im Archiv.`
      : "Idee als ungeplante Aufgabe übernommen – sie liegt jetzt im Archiv.")
    : (task
      ? (tookOver ? "Aufgabe aktualisiert. Änderungen aus einem anderen Tab sind erhalten geblieben." : "Aufgabe aktualisiert.")
      : (wasClone ? "Kopie gespeichert." : (payload.day ? "Aufgabe geplant." : "Ungeplante Aufgabe gespeichert."))));
}

/** Saves the form as overrides of ONE occurrence; the series stays untouched. */
function applyOccurrenceFields(task, payload) {
  const series = taskSeries(task);
  if (payload.day !== task.day && !moveOccurrence(task, payload.day)) return false;
  const key = task.occurrenceKey;
  const record = series.repeat.occurrences[key] || { done: false, completedAt: null, spent: 0 };
  OVERRIDE_FIELDS.forEach((field) => {
    // Only what differs from the series is stored, so later series edits still reach the other fields.
    const same = payload[field] === series[field]
      || ((field === "notes" || field === "time") && !payload[field] && !series[field]);
    if (same || payload[field] === null) delete record[field];
    else record[field] = payload[field];
  });
  series.repeat.occurrences[key] = record;
  if (isEmptyOccurrence(record)) delete series.repeat.occurrences[key];
  return true;
}

function saveOccurrenceFromForm(task, payload) {
  if (!applyOccurrenceFields(task, payload)) return;
  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(`Nur der Termin am ${formatDayLong(parseISODate(task.day))} wurde geändert.`);
}

function deleteEditingTask() {
  const task = editingTaskOrNotify();
  if (!task) return;
  const series = taskSeries(task);
  const taskId = series.id;

  const activeNote = state.activeTimer && (state.activeTimer.taskId === taskId
    || state.activeTimer.taskId.startsWith(`${taskId}~`))
    ? " Der laufende Timer wird dabei verworfen."
    : "";
  if (!window.confirm(`„${series.title}“ wirklich löschen?${activeNote}`)) return;

  state.tasks = state.tasks.filter((item) => item.id !== taskId);
  state.sessions = state.sessions.filter((session) => session.taskId !== taskId
    && !session.taskId.startsWith(`${taskId}~`));

  if (state.activeTimer && (state.activeTimer.taskId === taskId
    || state.activeTimer.taskId.startsWith(`${taskId}~`))) state.activeTimer = null;
  if (state.focusTaskId === task.id || state.focusTaskId === taskId
    || (state.focusTaskId && state.focusTaskId.startsWith(`${taskId}~`))) state.focusTaskId = null;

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
    ideas: state.ideas,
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
  const isTauri = typeof window !== "undefined" && typeof window.__TAURI__?.core?.invoke === "function";
  const promptText = isTauri
    ? "woche. beenden?\n\nDeine Daten bleiben gespeichert."
    : "woche. beenden?\n\nDer lokale Server wird gestoppt. Deine Daten bleiben gespeichert. Zum Öffnen startest du die App später erneut.";
  const confirmed = window.confirm(promptText);
  if (!confirmed) return;

  setMenuOpen(false);
  if (isTauri) {
    try {
      await window.__TAURI__.core.invoke("quit_app");
      return;
    } catch (error) {
      // Fallback to browser shutdown below if invoke fails.
    }
  }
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
  const source = importSource(payload);
  const validGoalOrIdeaIds = new Set(
    (Array.isArray(source.ideas) ? source.ideas : [])
      .filter((item) => ideaSchema.safeParse(item).success)
      .map((item) => item.id),
  );

  const taskIds = new Set();
  for (const task of source.tasks) {
    const hasParent = !task?.repeat && (
      (typeof task?.goalId === "string" && validGoalOrIdeaIds.has(task.goalId))
      || (typeof task?.ideaId === "string" && validGoalOrIdeaIds.has(task.ideaId))
    );
    if (!taskSchema.safeParse(task).success || (!isISODate(task.day) && !hasParent)) {
      throw new Error("Mindestens eine Aufgabe hat keinen gültigen Titel oder Tag.");
    }
    if (typeof task.id === "string" && ID_PATTERN.test(task.id)) {
      if (taskIds.has(task.id)) throw new Error("Der Export enthält doppelte Aufgaben-IDs.");
      taskIds.add(task.id);
    }
  }

  const taskMap = new Map(source.tasks.map((task) => [task.id, task]));
  const findTaskReference = (taskId) => {
    if (taskMap.has(taskId)) return { task: taskMap.get(taskId), day: taskMap.get(taskId).day, occurrence: false };
    if (typeof taskId !== "string") return null;
    const separator = taskId.lastIndexOf("~");
    if (separator <= 0) return null;
    const series = taskMap.get(taskId.slice(0, separator));
    const day = taskId.slice(separator + 1);
    // Same validator as loading (state-model.js), so import and load agree on what a series is.
    if (!series || !series.repeat || !isISODate(series.day) || !normalizeRule(series.repeat, series.day)
      || !isISODate(day) || day < series.day) return null;
    return { task: series, day, occurrence: true };
  };

  for (const session of source.sessions || []) {
    if (!sessionSchema.safeParse(session).success || !findTaskReference(session.taskId)) {
      throw new Error("Mindestens eine Zeiterfassung ist unvollständig oder gehört zu keiner Aufgabe.");
    }
  }

  if (source.activeTimer) {
    const activeReference = findTaskReference(source.activeTimer.taskId);
    const activeTask = activeReference && activeReference.task;
    const activeDay = activeReference && activeReference.occurrence
      ? activeReference.day
      : (activeTask?.repeat ? activeTask.day : null);
    const occurrence = activeDay && activeTask.repeat
      ? activeTask.repeat.occurrences && activeTask.repeat.occurrences[activeDay]
      : null;
    const activeDone = occurrence ? Boolean(occurrence.done) : Boolean(activeTask && activeTask.done);
    const startedAt = Number(source.activeTimer.startedAt);
    const now = Date.now();
    if (!activeReference || activeDone || !Number.isFinite(startedAt)
      || startedAt > now + 60000 || startedAt < now - 7 * 86400000) {
      throw new Error("Der Export enthält einen ungültigen oder zu alten laufenden Timer.");
    }
  }

  return normalizeState(payload);
}

function openImportPreview(imported) {
  pendingImport = imported;
  const days = imported.tasks.map((task) => task.day).filter(isISODate).sort();
  dom.importTaskCount.textContent = String(imported.tasks.length);
  dom.importCompletedCount.textContent = String(imported.tasks.filter((task) => task.done).length);
  dom.importSessionCount.textContent = String(imported.sessions.length);
  if (dom.importIdeaCount) dom.importIdeaCount.textContent = String(imported.ideas.length);
  dom.importDateRange.textContent = days.length
    ? `${days[0]} – ${days[days.length - 1]}`
    : (imported.tasks.length ? "Nur ungeplante Aufgaben" : "Keine Aufgaben");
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

  const mode = event.submitter && event.submitter.value === "merge" ? "merge" : "replace";
  const imported = pendingImport;
  pendingImport = null;
  const previousState = clone(state);
  const previousBaseline = baseline;
  const countBefore = state.tasks.length;
  const now = Date.now();
  if (mode === "merge") {
    // Field by field with the stamps of both sides; deletions recorded in the file count too.
    const { state: merged, conflicts } = mergeStates({ ...state, isDemo: false }, { ...imported, isDemo: false }, null, { now });
    applyInPlace(state, merged);
    settleDeviceFields();
    reportMergeConflicts(conflicts);
  } else {
    // Replace: the file becomes the current version everywhere. Its records are
    // stamped as written now; everything else vanishes here (and gets a tombstone).
    ["tasks", "sessions", "ideas", "categoryDefinitions"].forEach((collection) => {
      imported[collection].forEach((record) => restampRecord(collection, record, now));
    });
    applyInPlace(state, {
      ...imported,
      tombstones: state.tombstones,
      activeTimer: imported.activeTimer || null,
      focusTaskId: imported.focusTaskId,
    });
    settleDeviceFields();
  }
  state.isDemo = false;
  const firstOpenTask = state.tasks.find((task) => isOpen(task)) || null;
  state.focusTaskId = state.focusTaskId || (firstOpenTask
    ? (firstOpenTask.repeat
      ? `${firstOpenTask.id}~${nextOccurrenceKey(firstOpenTask, isoDate(new Date())) || firstOpenTask.day}`
      : firstOpenTask.id)
    : null);
  if (!saveState()) {
    applyInPlace(state, previousState);
    baseline = previousBaseline;
    renderAll();
    closeImportPreview();
    return;
  }

  closeImportPreview();
  renderAll();
  const added = Math.max(0, state.tasks.length - countBefore);
  showToast(mode === "merge"
    ? `Zusammengeführt: ${added} ${plural(added, "Aufgabe", "Aufgaben")} neu, ${state.tasks.length} insgesamt.`
    : "Daten erfolgreich importiert.");
});

dom.importPreviewDialog.addEventListener("close", () => {
  pendingImport = null;
  dom.importInput.value = "";
  document.body.classList.remove("modal-open");
});
dom.importPreviewClose.addEventListener("click", closeImportPreview);
dom.importPreviewCancel.addEventListener("click", closeImportPreview);

// The phone can request one day and edit a small set of fields. All changes
// pass through the same desktop state, revision stamps and ETag merge.
const phoneDialog = document.getElementById("phoneDialog");
const phoneMenu = document.getElementById("phoneMenu");
const phoneStart = document.getElementById("phoneStart");
const phoneClose = document.getElementById("phoneClose");
const phoneQr = document.getElementById("phoneQr");
const phoneStatus = document.getElementById("phoneStatus");
const phoneActive = document.getElementById("phoneActive");
const phoneMinimize = document.getElementById("phoneMinimize");
let phoneSession = null;
const phoneFields = ["title", "day", "category", "estimate", "priority", "notes"];

function phoneTask(task) {
  return {
    id: task.id, title: task.title, day: task.day, category: task.category,
    estimate: task.estimate, priority: task.priority, notes: task.notes || "",
    time: task.time || "", series: Boolean(task.seriesId),
  };
}

function phoneDay(day) {
  return tasksInRange(day, day).get(day).filter(isOpen);
}

function validPhoneDate(day) {
  return typeof day === "string" && isISODate(day) && day >= "1000-01-01" && day < "9999-12-31";
}

function applyPhoneChange({ base, fields, changeId }, session) {
  if (typeof changeId !== "string" || !/^[0-9-]{7,48}$/.test(changeId)
      || !fields || typeof fields.title !== "string" || !fields.title.trim() || fields.title.length > 120
      || typeof fields.notes !== "string" || fields.notes.length > 500 || !validPhoneDate(fields.day)
      || !Number.isInteger(fields.estimate) || fields.estimate < 1 || fields.estimate > 600
      || typeof fields.priority !== "string" || !Object.hasOwn(PRIORITY_LABELS, fields.priority)
      || typeof fields.category !== "string" || !Object.hasOwn(CATEGORIES, fields.category)) {
    return { error: "Bitte Titel, Tag, Kategorie und Dauer (1–600 Minuten) prüfen." };
  }
  const signature = stableStringify(fields);
  const previous = session.changes.get(changeId);
  if (previous) {
    if (previous.signature === signature && previous.baseId === base?.id) return previous;
    return { error: "Die erste Änderung wurde bereits verarbeitet. Bitte die Liste neu laden." };
  }
  const conflict = { error: "Die Aufgabe wurde inzwischen geändert oder entfernt. Deine Eingabe bleibt hier. Mit „Zurück“ lädst du den aktuellen Stand." };
  const task = base && validPhoneDate(base.day) && phoneDay(base.day).find((item) => item.id === base.id);
  if (base && (!task || Boolean(task.seriesId) !== base.series)) return conflict;
  const patch = Object.fromEntries(phoneFields.map((key) => [key, fields[key]]));
  patch.title = patch.title.trim();
  if (task) {
    const current = phoneTask(task);
    for (const key of phoneFields) {
      if (current[key] === base[key] || current[key] === patch[key]) continue;
      if (patch[key] !== base[key]) return conflict;
      patch[key] = current[key];
    }
  }
  if (CATEGORIES[patch.category].archived && task?.category !== patch.category) return conflict;
  if (task?.deadline && patch.day > task.deadline) return { error: "Der gewählte Tag liegt nach der Frist." };
  let saved = task;
  if (!task) {
    saved = newTaskFromDraft(patch);
    saved.notes = patch.notes;
    state.tasks.push(saved);
  } else if (task.seriesId) {
    if (task.day !== patch.day) return { error: "Serientermine bitte am PC verschieben." };
    applyOccurrenceFields(task, { ...patch, time: task.time });
  } else {
    if (patch.day !== task.day) Object.assign(task, applyDeferral(task, patch.day, isoDate(new Date())));
    Object.assign(task, patch);
  }
  const change = { signature, baseId: base?.id, id: saved.id, patch };
  session.changes.set(changeId, change);
  state.isDemo = false;
  saveState();
  renderAll();
  return change;
}

async function handlePhoneRequest(body, session) {
  const active = () => session === phoneSession && session.until > Date.now();
  if (!active()) return { error: "Zugriff beendet." };
  await syncSharedNow();
  if (!active() || sharedSync.status !== "connected") return { error: "PC-Speicher nicht erreichbar." };
  let day = body?.day || isoDate(new Date());
  if (body?.action === "save") {
    const change = applyPhoneChange(body, session);
    if (change.error) return change;
    day = change.patch.day;
    await syncSharedNow();
    const saved = phoneDay(day).find((task) => task.id === change.id);
    const confirmed = saved && phoneTask(saved);
    if (!confirmed || phoneFields.some((key) => confirmed[key] !== change.patch[key])
        || sharedSync.status !== "connected" || holdsUnsentChanges()) {
      return { error: "Speicherung nicht bestätigt. Bitte am PC prüfen." };
    }
  } else if (body?.action !== "list" || !validPhoneDate(day)) {
    return { error: "Bitte einen gültigen Tag wählen." };
  }
  const categories = Object.fromEntries(Object.entries(CATEGORIES)
    .filter(([, category]) => !category.archived).map(([id, category]) => [id, category.label]));
  session.connected = true;
  return { day, categories, tasks: phoneDay(day).map(phoneTask), seconds: Math.max(0, Math.floor((session.until - Date.now()) / 1000)) };
}

function openPhoneDialog() {
  if (!phoneSession) phoneStatus.textContent = "";
  phoneDialog.returnValue = "";
  phoneDialog.showModal();
}

async function stopPhoneSession() {
  const session = phoneSession;
  if (!session) return;
  phoneSession = null;
  window.clearInterval(session.timer);
  phoneQr.hidden = true;
  phoneQr.removeAttribute("src");
  phoneStart.hidden = false;
  phoneActive.hidden = true;
  phoneMinimize.hidden = true;
  phoneMenu.textContent = "Handy verbinden";
  phoneClose.textContent = "Schließen";
  phoneStatus.textContent = "Zugriff beendet.";
  await window.__TAURI__.core.invoke("phone_stop");
}

phoneStart.addEventListener("click", async () => {
  const { invoke, Channel } = window.__TAURI__.core;
  phoneStart.disabled = true;
  const session = { changes: new Map(), connected: false };
  phoneSession = session;
  try {
    const channel = new Channel();
    channel.onmessage = async ({ id, body }) => {
      let result;
      try {
        result = await handlePhoneRequest(body, session);
      } catch {
        result = { error: "Bitte Angaben prüfen und erneut versuchen." };
      }
      if (session === phoneSession) await invoke("phone_reply", { id, result });
    };
    const { qr, seconds } = await invoke("phone_start", { channel });
    if (phoneSession !== session) {
      await invoke("phone_stop");
      return;
    }
    session.until = Date.now() + seconds * 1000;
    phoneQr.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qr);
    phoneQr.hidden = false;
    phoneStart.hidden = true;
    phoneActive.hidden = false;
    phoneMinimize.hidden = false;
    phoneMenu.textContent = "Handyzugriff verwalten";
    phoneMinimize.focus();
    phoneClose.textContent = "Zugriff beenden";
    const tick = () => {
      const remaining = Math.ceil((session.until - Date.now()) / 1000);
      if (remaining <= 0) return stopPhoneSession();
      phoneQr.hidden = session.connected;
      phoneActive.title = `Handyzugriff aktiv · noch ${Math.ceil(remaining / 60)} Min.`;
      phoneStatus.textContent = `${session.connected ? "Handy verbunden" : "Bereit zum Scannen"} · noch ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")} Min.`;
      return undefined;
    };
    tick();
    session.timer = window.setInterval(tick, 1000);
  } catch (error) {
    phoneSession = null;
    phoneStatus.textContent = `Kein Handyzugriff möglich. ${String(error)}`;
  } finally {
    phoneStart.disabled = false;
  }
});
phoneActive.addEventListener("click", openPhoneDialog);
phoneMinimize.addEventListener("click", () => phoneDialog.close("minimize"));
phoneClose.addEventListener("click", () => phoneDialog.close("stop"));
phoneDialog.addEventListener("close", () => {
  if (phoneDialog.returnValue === "minimize" && phoneSession) {
    phoneActive.focus();
    return;
  }
  stopPhoneSession();
  dom.menuBtn.focus();
});
if (window.__TAURI__?.core?.Channel && !/Android|iPhone|iPad/.test(navigator.userAgent)) phoneMenu.hidden = false;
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

/** Both focus selections pick the same focus task, under the same rule. */
function handleFocusSelectChange(select) {
  if (state.activeTimer || !select.value) return;
  const picked = taskById(select.value);
  if (picked && !guardFocusable(picked)) {
    renderAll();
    return;
  }
  state.focusTaskId = select.value || null;
  saveState();
  renderAll();
}

dom.focusTaskSelect.addEventListener("change", () => handleFocusSelectChange(dom.focusTaskSelect));
dom.dayFocusTaskSelect.addEventListener("change", () => handleFocusSelectChange(dom.dayFocusTaskSelect));

focusSearchBoxes().forEach((box) => {
  box.input.addEventListener("input", () => {
    ui.focusQuery = box.input.value;
    renderFocusSearch();
  });
  box.input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (box.input.value) {
        event.preventDefault();
        clearFocusSearch({ refocus: box.input });
      } else {
        box.input.blur();
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      const first = box.results.querySelector("[data-focus-pick]");
      if (first) pickFocusResult(first.dataset.focusPick, box);
    } else if (event.key === "ArrowDown") {
      const first = box.results.querySelector("button");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  box.clear.addEventListener("click", () => clearFocusSearch({ refocus: box.input }));
  box.results.addEventListener("click", (event) => {
    if (event.target.closest("[data-focus-search-reset]")) {
      clearFocusSearch({ refocus: box.input });
      return;
    }
    const chip = event.target.closest("[data-focus-category]");
    if (chip) {
      chooseFocusCategory(chip.dataset.focusTerm, chip.dataset.focusCategory);
      box.input.focus();
      return;
    }
    if (event.target.closest("[data-focus-search-week]")) {
      // Same query, wider scope: the week of the shown day.
      switchView("week");
      dom.focusSearch.focus();
      return;
    }
    const pick = event.target.closest("[data-focus-pick]");
    if (pick) {
      pickFocusResult(pick.dataset.focusPick, box);
      return;
    }
    const open = event.target.closest("[data-focus-open]");
    if (open) openTaskDialog(open.dataset.focusOpen);
  });
  box.results.addEventListener("keydown", (event) => {
    const buttons = Array.from(box.results.querySelectorAll("button"));
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      if (next < 0) box.input.focus();
      else if (buttons[next]) buttons[next].focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      clearFocusSearch({ refocus: box.input });
    }
  });
});

dom.focusToggle.addEventListener("click", toggleTimer);
dom.focusDoneBtn.addEventListener("click", (event) => {
  const task = getFocusTask();
  if (task) requestTaskCompletion(task, event);
});

dom.board.addEventListener("click", (event) => {
  if (ui.suppressClick) {
    event.preventDefault();
    return;
  }

  const foldButton = event.target.closest("[data-fold-day]");
  if (foldButton) {
    event.stopPropagation();
    toggleFoldDayUI(foldButton.dataset.foldDay);
    return;
  }

  const stepButton = event.target.closest("[data-step-estimate]");
  if (stepButton) {
    event.stopPropagation();
    adjustTaskEstimateStep(stepButton.dataset.stepEstimate, Number(stepButton.dataset.stepDelta));
    return;
  }

  const quickFocusButton = event.target.closest("[data-quick-focus]");
  if (quickFocusButton) {
    event.stopPropagation();
    const focusTask = taskById(quickFocusButton.dataset.quickFocus);
    if (focusTask) activateFocusTask(focusTask);
    return;
  }

  const foldedCol = event.target.closest(".day-col.is-folded");
  if (foldedCol && !event.target.closest("button")) {
    toggleFoldDayUI(foldedCol.dataset.day);
    return;
  }

  const addButton = event.target.closest("[data-add-day]");
  if (addButton) {
    openTaskDialog(null, addButton.dataset.addDay);
    return;
  }

  const moveButton = event.target.closest("[data-move-id]");
  if (moveButton) {
    event.stopPropagation();
    openMoveDialog(moveButton.dataset.moveId);
    return;
  }

  const cloneButton = event.target.closest("[data-clone-id]");
  if (cloneButton) {
    openTaskDialog(cloneButton.dataset.cloneId, null, { clone: true });
    return;
  }

  const checkButton = event.target.closest("[data-check-id]");
  if (checkButton) {
    event.stopPropagation();
    const task = taskById(checkButton.dataset.checkId);
    if (task) {
      if (task.done) setTaskDone(task, false, event);
      else requestTaskCompletion(task, event);
    }
    return;
  }

  const card = event.target.closest("[data-task-id]");
  if (card && !event.target.closest("button")) openTaskDialog(card.dataset.taskId);
});

dom.calendarView.addEventListener("click", (event) => {
  const mode = event.target.closest("[data-cal-mode]");
  if (mode) {
    setCalendarMode(mode.dataset.calMode);
    return;
  }
  if (event.target.closest("[data-cal-shift]")) {
    shiftCalendar(Number(event.target.closest("[data-cal-shift]").dataset.calShift));
    return;
  }
  if (event.target.closest("#calendarTodayBtn, #calendarLabelBtn")) {
    goToToday();
    return;
  }
  const taskButton = event.target.closest("[data-cal-task]");
  if (taskButton) {
    openTaskDialog(taskButton.dataset.calTask);
    return;
  }
  const goto = event.target.closest("[data-cal-goto]");
  if (goto) {
    setCalendarMode("day", goto.dataset.calGoto);
    return;
  }
  const column = event.target.closest("[data-cal-slot]");
  if (column && event.target === column) {
    // An empty slot: plan a fixed commitment there (rounded to half hours).
    openTaskDialog(null, column.dataset.calDrop, { time: minutesToTime(slotMinutes(column, event.clientY, 30)) });
  }
});

dom.calendarView.addEventListener("dragstart", (event) => {
  const item = event.target.closest("[data-cal-task]");
  if (!item || !event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", item.dataset.calTask);
  item.classList.add("is-dragging");
});
dom.calendarView.addEventListener("dragend", (event) => {
  const item = event.target.closest("[data-cal-task]");
  if (item) item.classList.remove("is-dragging");
  dom.calendarView.querySelectorAll(".is-drop-target").forEach((element) => element.classList.remove("is-drop-target"));
});
dom.calendarView.addEventListener("dragover", (event) => {
  const target = event.target.closest("[data-cal-drop]");
  if (!target) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  dom.calendarView.querySelectorAll(".is-drop-target").forEach((element) => {
    if (element !== target) element.classList.remove("is-drop-target");
  });
  target.classList.add("is-drop-target");
});
dom.calendarView.addEventListener("drop", (event) => {
  const target = event.target.closest("[data-cal-drop]");
  const taskId = event.dataTransfer ? event.dataTransfer.getData("text/plain") : "";
  if (!target || !taskId) return;
  event.preventDefault();
  target.classList.remove("is-drop-target");
  const day = target.dataset.calDrop;
  if (target.hasAttribute("data-cal-slot")) {
    scheduleTask(taskId, day, minutesToTime(slotMinutes(target, event.clientY)));
  } else if (target.hasAttribute("data-cal-flexible")) {
    scheduleTask(taskId, day, null);
  } else {
    scheduleTask(taskId, day, undefined);
  }
});

dom.gapPilot.addEventListener("click", (event) => {
  const bandGap = event.target.closest("[data-band-gap]");
  if (bandGap) {
    const idx = Number(bandGap.dataset.bandGap);
    ui.selectedGapIndex = ui.selectedGapIndex === idx ? null : idx;
    dom.gapPilot.querySelectorAll("[data-band-gap]").forEach((btn) => {
      const active = Number(btn.dataset.bandGap) === ui.selectedGapIndex;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    applyPassformEcho(ui.lastDayBand || null, ui.selectedGapIndex);
    return;
  }
  const removeAbsence = event.target.closest("[data-remove-absence]");
  if (removeAbsence) {
    const id = removeAbsence.dataset.removeAbsence;
    const profile = loadAvailabilityProfile();
    profile.absences = (profile.absences || []).filter((ab) => ab.id !== id);
    saveAvailabilityProfile(profile);
    renderAll();
    return;
  }
  if (event.target.closest("#addAbsenceBtn")) {
    const start = dom.absenceStart && dom.absenceStart.value;
    const end = (dom.absenceEnd && dom.absenceEnd.value) || start;
    const label = ((dom.absenceLabel && dom.absenceLabel.value) || "Urlaub").trim();
    if (!start || !isISODate(start) || !isISODate(end) || end < start) {
      showToast("Bitte gültigen Zeitraum für die Abwesenheit wählen.");
      return;
    }
    const profile = loadAvailabilityProfile();
    profile.absences = [...(profile.absences || []), { id: uid("abs"), label, start, end, unavailable: true }];
    saveAvailabilityProfile(profile);
    if (dom.absenceLabel) dom.absenceLabel.value = "";
    renderAll();
    showToast(`Abwesenheit „${label}“ gespeichert.`);
    return;
  }
  if (event.target.closest("#icsClearBtn")) {
    clearIcsEvents();
    renderAll();
    showToast("Importierte ICS-Termine entfernt.");
    return;
  }
  const pick = event.target.closest("[data-gap-pick], [data-script-pick]");
  if (pick) pickGapSuggestion(pick.dataset.gapPick || pick.dataset.scriptPick);
});
if (dom.icsImportInput) {
  dom.icsImportInput.addEventListener("change", () => {
    const file = dom.icsImportInput.files && dom.icsImportInput.files[0];
    if (!file) return;
    file.text().then((text) => {
      const parsed = parseIcs(text);
      saveIcsEvents(parsed);
      dom.icsImportInput.value = "";
      renderAll();
      showToast(`${parsed.length} ${plural(parsed.length, "ICS-Termin", "ICS-Termine")} importiert.`);
    }).catch(() => {
      showToast("ICS-Datei konnte nicht gelesen werden.");
    });
  });
}
dom.gapPilotFrame.addEventListener("change", (event) => {
  if (event.target !== dom.dayFrameStart && event.target !== dom.dayFrameEnd) return;
  const start = dom.dayFrameStart.value;
  const end = dom.dayFrameEnd.value;
  if (!start || !end || end <= start) {
    dom.dayFrameEnd.setCustomValidity("Das Ende muss nach dem Beginn liegen.");
    dom.dayFrameEnd.reportValidity();
    return;
  }
  dom.dayFrameEnd.setCustomValidity("");
  saveDayFrame({ start, end });
  renderAll();
});
// The pilot depends on the clock: refresh it once a minute while the day view is open.
window.setInterval(() => {
  if (ui.view === "day" && !document.hidden) renderGapPilot(isoDate(ui.anchor), tasksForDay(isoDate(ui.anchor)));
}, 60000);

dom.prevDay.addEventListener("click", () => shiftDay(-1));
dom.nextDay.addEventListener("click", () => shiftDay(1));
dom.dayLabelBtn.addEventListener("click", goToToday);
dom.dayTodayBtn.addEventListener("click", goToToday);

dom.dayStrip.addEventListener("click", (event) => {
  const item = event.target.closest("[data-day-strip]");
  if (item) selectDay(item.dataset.dayStrip);
});

dom.dayFocusToggle.addEventListener("click", () => {
  if (state.activeTimer) {
    stopTimer();
    return;
  }
  const task = getFocusTask();
  if (task) activateFocusTask(task);
});

dom.dayFocusDone.addEventListener("click", (event) => {
  const task = getFocusTask();
  if (task) requestTaskCompletion(task, event);
});

dom.reviewView.addEventListener("click", (event) => {
  const logButton = event.target.closest("[data-log-time-id]");
  if (logButton) {
    openTaskDialog(logButton.dataset.logTimeId, null, { logTime: true });
    return;
  }
  const sessionItem = event.target.closest("[data-session-task-id]");
  if (sessionItem) {
    openTaskDialog(sessionItem.dataset.sessionTaskId);
    return;
  }
  const completedItem = event.target.closest("[data-completed-open]");
  if (completedItem) {
    openTaskDialog(completedItem.dataset.completedOpen);
    return;
  }
  const reopenButton = event.target.closest("[data-reopen-id]");
  if (!reopenButton) return;
  const task = taskById(reopenButton.dataset.reopenId);
  if (task) setTaskDone(task, false);
});

dom.timeLog.addEventListener("click", (event) => {
  const quick = event.target.closest("[data-quick-duration]");
  if (quick) {
    const minutes = quick.dataset.quickDuration === "estimate" ? quick.dataset.minutes : quick.dataset.quickDuration;
    dom.timeEntryDuration.value = String(minutes);
    setTimeLogMessage(TIME_LOG_HINT);
    dom.timeEntryDuration.focus();
    return;
  }
  const edit = event.target.closest("[data-edit-entry]");
  if (edit) {
    editTimeEntry(edit.dataset.editEntry);
    return;
  }
  const remove = event.target.closest("[data-delete-entry]");
  if (remove) {
    deleteTimeEntry(remove.dataset.deleteEntry);
    return;
  }
  if (event.target.closest("[data-undo-entry]")) {
    undoDeleteTimeEntry();
    return;
  }
  if (event.target.closest("#timeEntrySave")) {
    saveTimeEntry();
    return;
  }
  if (event.target.closest("#timeEntryCancel")) {
    resetTimeEntryForm();
    renderTimeLog();
  }
});

// Enter inside the booking fields books time instead of submitting the task form.
dom.timeLog.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !event.target.matches("input")) return;
  event.preventDefault();
  saveTimeEntry();
});

dom.dayView.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  if (event.target.closest("button")) return;
  const card = event.target.closest("[data-day-task-id]");
  if (!card) return;
  event.preventDefault();
  openTaskDialog(card.dataset.dayTaskId);
});

dom.dayView.addEventListener("click", (event) => {
  const logButton = event.target.closest("[data-log-time-id]");
  if (logButton) {
    openTaskDialog(logButton.dataset.logTimeId, null, { logTime: true });
    return;
  }

  const focusButton = event.target.closest("[data-day-focus-id]");
  if (focusButton) {
    const task = taskById(focusButton.dataset.dayFocusId);
    if (task) activateFocusTask(task);
    return;
  }

  const checkButton = event.target.closest("[data-day-check-id]");
  if (checkButton) {
    const task = taskById(checkButton.dataset.dayCheckId);
    if (task) requestTaskCompletion(task, event);
    return;
  }

  const reopenButton = event.target.closest("[data-reopen-id]");
  if (reopenButton) {
    const task = taskById(reopenButton.dataset.reopenId);
    if (task) setTaskDone(task, false);
    return;
  }

  const moveButton = event.target.closest("[data-move-id]");
  if (moveButton) {
    event.stopPropagation();
    openMoveDialog(moveButton.dataset.moveId);
    return;
  }

  const cloneButton = event.target.closest("[data-clone-id]");
  if (cloneButton) {
    openTaskDialog(cloneButton.dataset.cloneId, null, { clone: true });
    return;
  }

  const editButton = event.target.closest("[data-day-edit-id]");
  if (editButton) {
    openTaskDialog(editButton.dataset.dayEditId);
    return;
  }

  if (event.target.closest("#dayAddBtn, [data-day-empty-add]")) {
    openTaskDialog(null, isoDate(ui.anchor));
    return;
  }

  const card = event.target.closest("[data-day-task-id]");
  if (card && !event.target.closest("button")) openTaskDialog(card.dataset.dayTaskId);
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
  applyBoardDragImpact(card.dataset.taskId);
  window.requestAnimationFrame(() => card.classList.add("is-dragging"));
});

dom.board.addEventListener("dragend", (event) => {
  const card = event.target.closest(".task-card");
  if (card) card.classList.remove("is-dragging");
  clearDropTargets();
  clearBoardDragImpact();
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
  clearBoardDragImpact();
  ui.suppressClick = true;
  if (taskId) moveTask(taskId, column.dataset.day);
  window.setTimeout(() => {
    ui.suppressClick = false;
  }, 80);
});

// Day view: drag open tasks directly onto the 7-day strip with live impact preview.
dom.dayTaskList.addEventListener("dragstart", (event) => {
  const row = event.target.closest("[data-day-task-id]");
  if (!row) return;
  ui.dayStripDraggingId = row.dataset.dayTaskId;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", row.dataset.dayTaskId);
  }
  applyDayStripDragImpact(row.dataset.dayTaskId);
  window.requestAnimationFrame(() => row.classList.add("is-dragging"));
});

dom.dayTaskList.addEventListener("dragend", (event) => {
  const row = event.target.closest("[data-day-task-id]");
  if (row) row.classList.remove("is-dragging");
  clearDayStripDragImpact();
});

dom.dayStrip.addEventListener("dragover", (event) => {
  const target = event.target.closest("[data-day-strip]");
  if (!target || !ui.dayStripDraggingId) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  dom.dayStrip.querySelectorAll("[data-day-strip].is-drop-target").forEach((item) => {
    if (item !== target) item.classList.remove("is-drop-target");
  });
  target.classList.add("is-drop-target");
  const ev = ui.dragImpactMap && ui.dragImpactMap.get(target.dataset.dayStrip);
  const task = taskById(ui.dayStripDraggingId);
  if (ev && dom.dayStripImpact) {
    dom.dayStripImpact.dataset.severity = ev.severity;
    dom.dayStripImpact.textContent = impactSummaryText(ev, { task, includeDay: true });
    dom.dayStripImpact.hidden = false;
  }
});

dom.dayStrip.addEventListener("dragleave", (event) => {
  const target = event.target.closest("[data-day-strip]");
  if (target && !target.contains(event.relatedTarget)) {
    target.classList.remove("is-drop-target");
  }
});

dom.dayStrip.addEventListener("drop", (event) => {
  const target = event.target.closest("[data-day-strip]");
  if (!target) return;
  const taskId = (event.dataTransfer && event.dataTransfer.getData("text/plain")) || ui.dayStripDraggingId;
  if (!taskId) return;
  event.preventDefault();
  const targetDay = target.dataset.dayStrip;
  clearDayStripDragImpact();
  moveTask(taskId, targetDay);
});

// Clickable Wochen-Wetter days jump directly to the matching column in the week board.
dom.forecastDays.addEventListener("click", (event) => {
  const button = event.target.closest("[data-forecast-jump]");
  if (button) jumpToWeekDay(button.dataset.forecastJump);
});

// Sehendes Umplanen: move dialog controls.
if (dom.moveDialog) {
  dom.moveDialogClose.addEventListener("click", closeMoveDialog);
  dom.moveDialog.addEventListener("click", (event) => {
    if (event.target === dom.moveDialog) closeMoveDialog();
  });
  dom.moveDialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    if (!dom.moveDialog.open && ui.movingTaskId) closeMoveDialog();
  });
  dom.movePrevWeek.addEventListener("click", () => {
    if (!ui.moveWeekAnchor) return;
    ui.moveWeekAnchor = addDays(ui.moveWeekAnchor, -7);
    ui.movePreviewDay = null;
    renderMoveDialog();
  });
  dom.moveNextWeek.addEventListener("click", () => {
    if (!ui.moveWeekAnchor) return;
    ui.moveWeekAnchor = addDays(ui.moveWeekAnchor, 7);
    ui.movePreviewDay = null;
    renderMoveDialog();
  });
  dom.moveThisWeekBtn.addEventListener("click", () => {
    ui.moveWeekAnchor = atNoon(new Date());
    ui.movePreviewDay = isoDate(new Date());
    renderMoveDialog();
  });
  dom.moveWeekGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-move-day]");
    if (!button || !ui.movingTaskId) return;
    const taskId = ui.movingTaskId;
    const targetDay = button.dataset.moveDay;
    closeMoveDialog();
    moveTask(taskId, targetDay);
  });
  dom.moveWeekGrid.addEventListener("mouseover", (event) => {
    const button = event.target.closest("[data-move-day]");
    if (button) previewMoveDay(button.dataset.moveDay);
  });
  dom.moveWeekGrid.addEventListener("focusin", (event) => {
    const button = event.target.closest("[data-move-day]");
    if (button) previewMoveDay(button.dataset.moveDay);
  });
  dom.moveWeekGrid.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const buttons = Array.from(dom.moveWeekGrid.querySelectorAll("[data-move-day]"));
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const next = buttons[index + (event.key === "ArrowRight" ? 1 : -1)];
    if (next) {
      next.focus();
      previewMoveDay(next.dataset.moveDay);
    }
  });
  dom.moveBestAltBtn.addEventListener("click", () => {
    const altDay = dom.moveBestAltBtn.dataset.altDay;
    if (!altDay || !ui.movingTaskId) return;
    const taskId = ui.movingTaskId;
    closeMoveDialog();
    moveTask(taskId, altDay);
  });
  dom.moveCustomDate.addEventListener("change", () => {
    if (isISODate(dom.moveCustomDate.value)) {
      previewMoveDay(dom.moveCustomDate.value, { updateCustom: false });
    }
  });
  dom.moveCustomApply.addEventListener("click", () => {
    if (!ui.movingTaskId || !isISODate(dom.moveCustomDate.value)) return;
    const taskId = ui.movingTaskId;
    const targetDay = dom.moveCustomDate.value;
    closeMoveDialog();
    moveTask(taskId, targetDay);
  });
  if (dom.moveUnscheduleBtn) {
    dom.moveUnscheduleBtn.addEventListener("click", () => {
      if (!ui.movingTaskId) return;
      const taskId = ui.movingTaskId;
      closeMoveDialog();
      unscheduleTask(taskId);
    });
  }
  if (dom.moveEditDetailsBtn) {
    dom.moveEditDetailsBtn.addEventListener("click", () => {
      if (!ui.movingTaskId) return;
      const taskId = ui.movingTaskId;
      closeMoveDialog();
      openTaskDialog(taskId);
    });
  }
}
if (dom.weekFoldBtn) {
  dom.weekFoldBtn.addEventListener("click", () => {
    const dayKeys = weekDays().map(isoDate);
    const today = isoDate(new Date());
    const visibleFolded = new Set(visibleFoldedDays(ui.foldedDays, dayKeys));
    const past = pastDaysInWeek(dayKeys, today);
    const foldablePast = past.length >= dayKeys.length ? past.slice(0, dayKeys.length - 1) : past;
    const hasOpenPast = foldablePast.some((dayKey) => !visibleFolded.has(dayKey));
    if (visibleFolded.size > 0 && !hasOpenPast) {
      unfoldWeekUI();
    } else {
      toggleFoldPastUI();
    }
  });
}
if (dom.weekPoolBtn) {
  dom.weekPoolBtn.addEventListener("click", openPoolDialog);
}
if (dom.poolDialogClose) {
  dom.poolDialogClose.addEventListener("click", closePoolDialog);
}
if (dom.poolDialog) {
  dom.poolDialog.addEventListener("click", (event) => {
    if (event.target === dom.poolDialog) {
      closePoolDialog();
      return;
    }
    const accept = event.target.closest("[data-pool-accept]");
    if (accept) {
      const tid = accept.dataset.poolAccept;
      const targetDay = accept.dataset.targetDay;
      if (tid && isISODate(targetDay)) moveTask(tid, targetDay);
      return;
    }
    const choose = event.target.closest("[data-pool-choose]");
    if (choose) {
      const tid = choose.dataset.poolChoose;
      closePoolDialog();
      openMoveDialog(tid);
    }
  });
  dom.poolDialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
  });
}

if (dom.taskImpactAltBtn) {
  dom.taskImpactAltBtn.addEventListener("click", () => {
    const altDay = dom.taskImpactAltBtn.dataset.altDay;
    if (isISODate(altDay)) setModalDay(altDay);
  });
}

dom.taskTitle.addEventListener("input", () => {
  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");
});

dom.taskForm.addEventListener("submit", saveTaskFromForm);
if (dom.taskScheduleMode) {
  dom.taskScheduleMode.addEventListener("change", syncTaskScheduleControls);
}
if (dom.taskGoal) {
  dom.taskGoal.addEventListener("change", () => {
    if (!ui.editingId && hasTaskParentSelection()) setScheduleMode("unscheduled");
    else syncTaskScheduleControls();
  });
}
if (dom.taskIdea) {
  dom.taskIdea.addEventListener("change", () => {
    if (!ui.editingId && hasTaskParentSelection()) setScheduleMode("unscheduled");
    else syncTaskScheduleControls();
  });
}
dom.duplicateTaskBtn.addEventListener("click", enterCloneMode);
dom.taskRepeat.addEventListener("change", () => {
  syncRepeatForm();
  syncDeadlineField();
  renderTaskDialogImpact();
});
dom.taskDeadline.addEventListener("input", () => {
  dom.taskDeadline.setCustomValidity("");
  renderDeadlineHint();
  renderTaskDialogImpact();
});
dom.taskDeadlineClear.addEventListener("click", () => {
  dom.taskDeadline.value = "";
  dom.taskDeadline.setCustomValidity("");
  renderDeadlineHint();
  renderTaskDialogImpact();
  dom.taskDeadline.focus();
});
dom.dayDeadlinesList.addEventListener("click", handleDeadlineClick);
dom.taskTiming.addEventListener("change", () => {
  syncTiming();
  if (selectedTiming() === "fixed") dom.taskTime.focus();
});
dom.taskTime.addEventListener("input", () => {
  dom.taskTime.setCustomValidity("");
  syncTiming();
});
dom.repeatUnit.addEventListener("change", syncRepeatForm);
dom.repeatInterval.addEventListener("input", renderRepeatNote);
dom.repeatUntil.addEventListener("input", () => {
  dom.repeatUntil.setCustomValidity("");
  renderRepeatNote();
});
dom.repeatWeekdays.addEventListener("click", (event) => {
  const preset = event.target.closest("[data-weekday-preset]");
  if (preset) {
    setWeekdays(preset.dataset.weekdayPreset.split(",").map(Number));
    renderRepeatNote();
    return;
  }
  const button = event.target.closest("[data-weekday]");
  if (!button) return;
  const pressed = button.getAttribute("aria-pressed") === "true";
  // At least one weekday stays selected.
  if (pressed && selectedWeekdays().length === 1) return;
  button.setAttribute("aria-pressed", String(!pressed));
  renderRepeatNote();
});
dom.occurrenceScope.addEventListener("change", (event) => {
  const input = event.target.closest("input[name='editScope']");
  if (!input || !ui.editingId) return;
  openTaskDialog(ui.editingId, null, { scope: input.value });
});
const cancelTaskBtn = document.getElementById("cancelTaskBtn");
[cancelTaskBtn, dom.skipOccurrenceBtn].forEach((button) => {
  button.addEventListener("click", () => {
    const id = ui.editingId;
    closeTaskDialog();
    changeCancellation(id, button.dataset.cancel === "true");
  });
});
const hideCancelled = document.getElementById("hideCancelled");
try {
  hideCancelled.checked = localStorage.getItem("woche.hideCancelled") === "true";
} catch { /* Storage may be disabled. */ }
hideCancelled.addEventListener("change", () => {
  try { localStorage.setItem("woche.hideCancelled", String(hideCancelled.checked)); } catch { /* Session only. */ }
  renderAll();
});
function visibleTask(task) {
  return !hideCancelled.checked || !isCancelled(task);
}
dom.endSeriesBtn.addEventListener("click", endSeriesAtEditingOccurrence);
dom.repeatWindowStart.addEventListener("input", () => dom.repeatWindowEnd.setCustomValidity(""));
dom.repeatWindowEnd.addEventListener("input", () => dom.repeatWindowEnd.setCustomValidity(""));
dom.taskEstimateCustom.addEventListener("input", syncTiming);
dom.taskEstimate.addEventListener("change", () => {
  syncTiming();
  const isCustom = dom.taskEstimate.value === "custom";
  dom.taskEstimateCustom.hidden = !isCustom;
  dom.taskEstimateCustom.required = isCustom;
  dom.taskEstimateCustom.setCustomValidity("");
  if (isCustom) dom.taskEstimateCustom.focus();
  updateEstimateHint();
});
dom.taskEstimateCustom.addEventListener("input", () => {
  updateEstimateHint();
  renderTaskDialogImpact();
});
dom.taskCategory.addEventListener("change", () => {
  updateEstimateHint();
  renderTaskDialogImpact();
});
dom.forecastCarryBtn.addEventListener("click", carryOverLeftovers);
if (dom.rhythmList) dom.rhythmList.addEventListener("click", handleRhythmClick);
if (dom.dayRhythmHint) {
  dom.dayRhythmHint.addEventListener("click", (event) => {
    if (event.target.closest("[data-rhythm-open]")) openRhythmPanel();
  });
}
dom.dayTriageList.addEventListener("click", handleTriageClick);
dom.dayTriageAllBtn.addEventListener("click", distributeLeftovers);
dom.dayTriageToggle.addEventListener("click", toggleTriageCollapsed);
dom.completeTaskBtn.addEventListener("click", () => {
  const task = editingTaskOrNotify();
  if (!task) return;
  const done = isOpen(task);
  closeTaskDialog();
  if (done) requestTaskCompletion(task);
  else setTaskDone(task, false);
});
if (dom.completeTaskForm) {
  dom.completeTaskForm.addEventListener("submit", confirmTaskCompletion);
}
if (dom.completeQuickDurations) {
  dom.completeQuickDurations.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-complete-duration]");
    if (!btn) return;
    const raw = btn.dataset.completeDuration === "estimate" ? btn.dataset.minutes : btn.dataset.completeDuration;
    dom.completeDurationInput.value = String(raw || "");
    setCompleteError("");
    dom.completeDurationInput.focus();
  });
}
if (dom.completeDurationInput) {
  dom.completeDurationInput.addEventListener("input", () => setCompleteError(""));
}
if (dom.completeCancelBtn) {
  dom.completeCancelBtn.addEventListener("click", closeCompleteTaskDialog);
}
if (dom.completeTaskClose) {
  dom.completeTaskClose.addEventListener("click", closeCompleteTaskDialog);
}
if (dom.completeTaskDialog) {
  dom.completeTaskDialog.addEventListener("click", (event) => {
    if (event.target === dom.completeTaskDialog) closeCompleteTaskDialog();
  });
  dom.completeTaskDialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    ui.completingTaskId = null;
    ui.completingEvent = null;
    ui.completingBusy = false;
    setCompleteError("");
  });
}
dom.closeDialogButtons.forEach((button) => button.addEventListener("click", () => {
  const dialog = button.closest("dialog");
  if (dialog === dom.taskDialog) closeTaskDialog();
  else if (dialog) requestCloseDialog(dialog);
}));

dom.dayPicker.addEventListener("click", (event) => {
  const button = event.target.closest("[data-modal-day]");
  if (!button) return;
  setModalDay(button.dataset.modalDay);
});

dom.taskDayInput.addEventListener("change", () => {
  if (isISODate(dom.taskDayInput.value)) setModalDay(dom.taskDayInput.value);
  else dom.taskDayInput.value = ui.modalDay || "";
});

dom.taskDialog.addEventListener("click", (event) => {
  if (event.target === dom.taskDialog) closeTaskDialog();
});

dom.taskDialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  // Closed by the browser (Esc): leave no editing state behind. The event
  // arrives asynchronously; if the dialog was reopened in between, it is not ours to reset.
  if (!dom.taskDialog.open && (ui.editingId || ui.dialogBase || ui.dialogFormStart)) closeTaskDialog();
});

// Esc keeps working as before; with unsaved input it asks first, like Alt+Q.
[dom.taskDialog, dom.ideaDialog].forEach((dialog) => {
  dialog.addEventListener("cancel", (event) => {
    if (dialogIsDirty(dialog) && dialog.dataset.closeGuard !== "armed") {
      event.preventDefault();
      showCloseGuard(dialog);
    }
  });
  dialog.addEventListener("click", (event) => {
    const action = event.target.closest("[data-close-guard]");
    if (!action) return;
    if (action.dataset.closeGuard === "discard") {
      closeDialogNow(dialog);
    } else {
      hideCloseGuard(dialog);
      const field = dialog.querySelector("input:not([type='hidden']), textarea");
      if (field) field.focus();
    }
  });
});

window.addEventListener("keydown", (event) => {
  if (!isCloseShortcut(event)) return;
  const dialog = topOpenDialog();
  if (dialog) {
    event.preventDefault();
    event.stopPropagation();
    requestCloseDialog(dialog);
  } else if (!dom.dataMenu.hidden) {
    event.preventDefault();
    setMenuOpen(false);
  }
}, true);

dom.deleteTaskBtn.addEventListener("click", deleteEditingTask);
dom.taskConflict.addEventListener("click", handleConflictAction);

dom.menuBtn.addEventListener("click", () => {
  setMenuOpen(dom.dataMenu.hidden);
});

dom.dataMenu.addEventListener("click", (event) => {
  const themeButton = event.target.closest("[data-theme-choice]");
  if (themeButton) {
    const choice = themeButton.dataset.themeChoice;
    try {
      if (choice === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, choice);
    } catch (error) { /* local storage may be blocked */ }
    applyTheme(choice);
    return;
  }

  const item = event.target.closest("[data-action]");
  if (!item) return;
  const action = item.dataset.action;
  setMenuOpen(false);

  if (action === "phone") {
    openPhoneDialog();
  } else if (action === "categories") {
    openCategoryDialog();
  } else if (action === "export") {
    exportData();
  } else if (action === "import") {
    dom.importInput.click();
  } else if (action === "demo") {
    if (window.confirm("Beispielwoche laden? Deine aktuellen Daten werden ersetzt.")) {
      // Keep the deletion history: the replaced records stay deleted in other tabs too.
      state = { ...createSeedState(), tombstones: state.tombstones };
      saveState();
      ui.anchor = new Date();
      switchView("week");
      renderAll();
      showToast("Beispielwoche geladen.");
    }
  } else if (action === "clear") {
    if (window.confirm("Wirklich alle Aufgaben und Zeiten löschen? Das lässt sich nicht rückgängig machen.")) {
      state = { ...createEmptyState(), tombstones: state.tombstones };
      saveState();
      renderAll();
      showToast("Alle Daten gelöscht.");
    }
  } else if (action === "backups") {
    openBackupDialog();
  } else if (action === "quit") {
    quitApp();
  }
});

dom.backupList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-backup]");
  if (button) restoreBackup(button.dataset.backup);
});
dom.backupClose.addEventListener("click", () => dom.backupDialog.close());
dom.backupDialog.addEventListener("close", () => document.body.classList.remove("modal-open"));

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
  // A field inside a dialog that just closed is not where the user types.
  const isTyping = target instanceof HTMLElement
    && (target.matches("input, textarea, select") || target.isContentEditable)
    && !target.closest("dialog:not([open])");

  if (dom.taskDialog.open
    || (dom.completeTaskDialog && dom.completeTaskDialog.open)
    || (dom.poolDialog && dom.poolDialog.open)
    || dom.importPreviewDialog.open
    || dom.ideaDialog.open
    || (dom.goalDialog && dom.goalDialog.open)
    || (dom.moveDialog && dom.moveDialog.open)
    || isTyping) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;

  if (event.key.toLowerCase() === "n") {
    event.preventDefault();
    openTaskDialog();
  } else if (event.key.toLowerCase() === "u" && ui.view === "week" && dom.weekPoolBtn && !dom.weekPoolBtn.hidden) {
    event.preventDefault();
    openPoolDialog();
  } else if (event.key.toLowerCase() === "f" && ui.view === "week") {
    event.preventDefault();
    if (event.shiftKey) unfoldWeekUI();
    else toggleFoldPastUI();
  } else if (event.key.toLowerCase() === "m" && (ui.view === "day" || ui.view === "week")) {
    const focused = target instanceof HTMLElement ? target.closest("[data-task-id], [data-day-task-id]") : null;
    const focusedId = focused ? (focused.dataset.taskId || focused.dataset.dayTaskId) : null;
    const candidate = (focusedId && taskById(focusedId)) || getFocusTask();
    if (candidate && isOpen(candidate)) {
      event.preventDefault();
      openMoveDialog(candidate.id);
    }
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    shiftPeriod(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    shiftPeriod(1);
  } else if (event.key.toLowerCase() === "t") {
    event.preventDefault();
    goToToday();
  } else if (event.key === "/" && (ui.view === "week" || ui.view === "day")) {
    // Only the visible panel's field takes the focus.
    const input = ui.view === "day" ? dom.dayFocusSearch : dom.focusSearch;
    if (input && !input.disabled) {
      event.preventDefault();
      input.focus();
    }
  } else if (event.key.toLowerCase() === "i") {
    // Park a thought from anywhere without leaving the current view.
    event.preventDefault();
    if (ui.view === "ideas") dom.ideaCaptureInput.focus();
    else openIdeaDialog();
  } else if (event.key.toLowerCase() === "s") {
    event.preventDefault();
    focusQuickEntry();
  } else if (["1", "2", "3", "4", "5", "6"].includes(event.key)) {
    event.preventDefault();
    switchView(VIEW_ORDER[Number(event.key) - 1]);
  }
});

// Guards against two tabs answering each other forever; a correct merge settles after one round.
const echoWrites = [];

function applyDeviceState(raw) {
  persistedDeviceRaw = raw;
  let device;
  try {
    device = raw ? JSON.parse(raw) : null;
  } catch (error) {
    return;
  }
  const timer = device && device.activeTimer && typeof device.activeTimer.taskId === "string"
    && Number.isFinite(Number(device.activeTimer.startedAt))
    ? { taskId: device.activeTimer.taskId, startedAt: Number(device.activeTimer.startedAt) }
    : null;
  state.activeTimer = timer;
  state.focusTaskId = device && typeof device.focusTaskId === "string" ? device.focusTaskId : null;
  settleDeviceFields();
}

window.addEventListener("storage", (event) => {
  if (event.key === DEVICE_STORAGE_KEY) {
    applyDeviceState(event.newValue);
    renderAll();
    return;
  }
  if (event.key !== STORAGE_KEY || !event.newValue || event.newValue === persistedRaw) return;
  try {
    // Anything changed here but not yet saved is stamped first, so the merge keeps it.
    stampChanges(state, baseline, Date.now());
    const remote = mergeStoredState(event.newValue);
    if (sharedFingerprint(state) === sharedFingerprint(remote)) {
      persistedRaw = event.newValue;
      baseline = clone(state);
    } else {
      // This tab holds something the other write lacks (a race): write the merged state back once.
      const now = Date.now();
      while (echoWrites.length && now - echoWrites[0] > 2000) echoWrites.shift();
      if (echoWrites.length < 5) {
        echoWrites.push(now);
        saveState();
      }
    }
    renderAll();
    refreshOpenTaskDialog();
    if (dom.taskDialog.open) renderTaskDialogImpact();
    if (dom.moveDialog && dom.moveDialog.open) renderMoveDialog();
    // Never push away a toast that still offers an action (Rückgängig, Wiederherstellen).
    const busyToast = dom.toast && dom.toast.classList.contains("is-visible") && dom.toast.classList.contains("has-action");
    if (!busyToast) showToast("Daten aus einem anderen Tab übernommen.");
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

// The one-second tick only exists while a focus timer runs; day changes are
// handled by the day watcher below. renderAll() runs after every state change
// (start, stop, import, sync from another tab) and keeps the tick in step.
let liveTicker = null;

function syncLiveTicker() {
  if (state.activeTimer && liveTicker === null) {
    liveTicker = window.setInterval(() => {
      if (state.activeTimer) updateLiveUI();
      else syncLiveTicker();
    }, 1000);
  } else if (!state.activeTimer && liveTicker !== null) {
    window.clearInterval(liveTicker);
    liveTicker = null;
  }
}

/**
 * A new calendar day began while the app was open. Views that showed today
 * move on to the new today; a day or week picked on purpose stays, but every
 * "today" marker, metric and the forecast are recomputed. Open dialogs,
 * drafts in the quick entry and a running timer are left untouched.
 */
function handleDayChange(todayKey, previousKey) {
  const anchor = followAnchor(ui.anchor, previousKey, ui.view, new Date());
  if (anchor) ui.anchor = anchor;
  dom.timeEntryDate.max = todayKey;
  if (dom.completeDateInput) dom.completeDateInput.max = todayKey;
  dom.dayPicker.querySelectorAll("[data-modal-day]").forEach((button) => {
    button.classList.toggle("is-today", button.dataset.modalDay === todayKey);
  });
  renderAll();
  if (dom.taskDialog.open) {
    renderDayOrigin();
    renderDeadlineHint();
    renderTaskDialogImpact();
  }
  if (dom.moveDialog && dom.moveDialog.open) renderMoveDialog();
  quickEntries.forEach((entry) => renderQuickChips(entry));
  if (state.activeTimer) updateLiveUI();
}

/* --------------------------------------------------------------------------
   Init
   -------------------------------------------------------------------------- */

populateCategorySelect();
// Only show the view here; renderAll() below draws it once (no double render on start).
showView(ui.view);
darkScheme.addEventListener("change", () => applyTheme(storedTheme()));

const isLocalServer = window.location.protocol === "http:"
  && (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost");
if (!isLocalServer && dom.quitAppMenuItem) {
  dom.quitAppMenuItem.hidden = true;
}

renderAll();
if (state.activeTimer) updateLiveUI();
const dayWatcher = createDayWatcher({ onDayChange: handleDayChange });
maybeShowBackupReminder();
// After the first paint the entrance stagger is done; re-renders stay still.
window.setTimeout(() => document.body.classList.add("is-booted"), 900);

startSharedSync();

Object.defineProperties(window, {
  state: { configurable: true, get: () => state, set: (value) => { state = value; } },
  ui: { configurable: true, get: () => ui },
  dom: { configurable: true, get: () => dom },
});
Object.assign(window, {
  openDashboard,
  closeDashboard,
  addTaskDependency,
  setTaskDependencies,
  selectGoal,
  selectIdea,
  dashboardUi,
  dayWatcher,
  followAnchor,
  applyDeferral,
  candidateDays,
  collectLeftovers,
  planLeftovers,
  suggestDay,
  wanderAgeDays,
  msUntilNextLocalDay,
  addDays,
  buildCategoryIndex,
  CATEGORIES,
  filterFocusTasks,
  computeGaps,
  suggestForGap,
  dayBalance,
  neededMinutes,
  gapPilotModel,
  scheduleTask,
  layoutBlocks,
  monthGrid,
  setCalendarMode,
  tasksInRange,
  expandSeries,
  ruleKeys,
  completedEntries,
  prepareImport,
  parseQuickEntry,
  parseDuration,
  syncTrackedTime,
  validateManualEntry,
  buildCalibration,
  carryOverLeftovers,
  currentForecast,
  dailyCapacity,
  forecastWeek,
  daysBetween,
  formatDuration,
  formatWeekRange,
  getISOWeek,
  isISODate,
  moveTask,
  normalizeState,
  mergeStates,
  stampChanges,
  syncSharedNow,
  sharedSync,
  setTaskDone,
  requestTaskCompletion,
  openTaskDialog,
  parseISODate,
  renderAll,
  saveState,
  startOfWeek,
  taskById,
  activateFocusTask,
  planDeadlines,
  usableMinutes,
  deadlineModel,
  buildPlanningContext,
  dayLoadSummary,
  evaluateTaskPlacement,
  evaluateWeekTargets,
  findTimeConflicts,
  suggestBestAlternative,
  IMPACT_SEVERITY,
  simulateBowWave,
  findWaveBreakers,
  openMoveDialog,
  closeMoveDialog,
  parseIdeaText,
  filterIdeas,
  ideaTasks,
  addIdea,
  convertIdeaToGoal,
  convertIdeaToGoalAndOpen,
  canNestGoal,
  computeGoalProgress,
  goalAncestors,
  goalChildren,
  goalDepth,
  goalDescendants,
  goalsFromIdeas,
  goalTasks,
  goalTreeOrder,
  wouldCreateGoalCycle,
  filterGoals,
  sortGoals,
  createGoal,
  moveGoalToParent,
  openGoalDialog,
  deleteGoal,
  RUNWAY_STATUS,
  evaluateGoalRunway,
  evaluateAllGoalsRunway,
  collectUnscheduledPool,
  unscheduleTask,
  openPoolDialog,
  pickGapSuggestion,
  computeDayScript,
  buildWeekPlan,
  openWeekPlanDialog,
  startTimer,
  getFocusTask,
  isFocusable,
  focusCandidates,
  weekDays,
  applyView,
  rhythmSuggestions,
  titleTokens,
  currentRhythmSuggestions,
  isoDate,
  normalizeFoldedDays,
  pastDaysInWeek,
  visibleFoldedDays,
  toggleFoldDay,
  toggleFoldPast,
  unfoldWeek,
  boardGridTemplate,
  clampEstimateStep,
  toggleFoldDayUI,
  toggleFoldPastUI,
  unfoldWeekUI,
  TASK_FIELD_REGISTRY,
  IDEA_FIELD_REGISTRY,
  SESSION_FIELD_REGISTRY,
  registryFieldNames,
  registryConflictLabels,
  registryDialogFields,
  preserveUnknownFields,
  AVAILABILITY_STORAGE_KEY,
  DEFAULT_AVAILABILITY_PROFILE,
  normalizeAvailabilityProfile,
  resolveDayAvailability,
  loadAvailabilityProfile,
  saveAvailabilityProfile,
  buildDayBand,
  ICS_STORAGE_KEY,
  parseIcs,
  icsBlocksForDay,
  loadIcsEvents,
  saveIcsEvents,
  clearIcsEvents,
  MIN_RESONANCE_SAMPLES,
  RESONANCE_WINDOWS,
  computeFocusResonance,
  resonanceForGap,
});

if (freshlySeeded) {
  window.setTimeout(() => {
    showToast("Beispielwoche geladen. Klicke auf eine Karte, um sie zu bearbeiten.");
  }, 700);
}

// Desktop auto-update check (Tauri v2): silently checks GitHub Releases when
// the updater plugin is enabled and offers a calm one-click update toast.
async function checkForDesktopUpdate() {
  const updater = window.__TAURI__?.updater;
  if (!updater || typeof updater.check !== "function") return;
  try {
    const update = await updater.check();
    if (!update || !update.available) return;
    showToast(`Version ${update.version} von woche. ist verfügbar.`, {
      label: "Aktualisieren",
      action: async () => {
        try {
          showToast("Update wird geladen …");
          await update.downloadAndInstall();
          if (typeof window.__TAURI__?.process?.relaunch === "function") {
            await window.__TAURI__.process.relaunch();
          }
        } catch (err) {
          showToast("Update konnte nicht installiert werden.");
        }
      },
    });
  } catch (error) {
    // Offline or updater not configured yet — stay silent.
  }
}

// Fallback for every app device (Android, unsigned desktop builds): ask GitHub
// for the newest release and point to its download page (Android: the APK).
async function checkForReleaseNotice() {
  const tauri = window.__TAURI__;
  if (!tauri || typeof tauri.app?.getVersion !== "function") return;
  try {
    const release = await findNewerRelease(await tauri.app.getVersion());
    if (!release) return;
    // Android: load the APK directly. Signed with the same key it installs over
    // the existing app (data stays); Android asks once to confirm the update.
    const isAndroid = /Android/i.test(navigator.userAgent || "");
    const target = isAndroid && release.apkUrl ? release.apkUrl : release.url;
    showToast(`Version ${release.version} von woche. ist verfügbar.`, {
      label: isAndroid && release.apkUrl ? "Update laden" : "Herunterladen",
      action: async () => {
        try {
          if (typeof tauri.opener?.openUrl === "function") await tauri.opener.openUrl(target);
          else window.open(target, "_blank", "noopener");
          if (target === release.apkUrl) {
            showToast("Nach dem Download die APK öffnen und „Aktualisieren“ bestätigen. Deine Daten bleiben erhalten.");
          }
        } catch (err) {
          showToast("Download konnte nicht geöffnet werden.");
        }
      },
    });
  } catch (error) {
    // Offline or GitHub not reachable — stay silent.
  }
}

if (typeof window !== "undefined" && window.__TAURI__?.updater) {
  window.setTimeout(checkForDesktopUpdate, 4000);
} else if (typeof window !== "undefined" && window.__TAURI__) {
  window.setTimeout(checkForReleaseNotice, 4000);
}
