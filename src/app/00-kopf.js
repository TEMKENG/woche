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

