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
