# Quellteile – Symbolindex (generiert, `npm run build`)

Nur den passenden Teil lesen und bearbeiten. `js/app.js` und `styles.css` sind daraus generiert.

## src/app/ → js/app.js

| Teil | Zeilen | Größe | Enthält |
|---|---:|---:|---|
| `00-kopf.js` | 226 | 4.9 KB | – |
| `01a-dom-und-ui-zustand.js` | 520 | 26.9 KB | storedTheme, applyTheme |
| `01b-speicher-und-zustand.js` | 149 | 4.7 KB | weekDays, isCurrentWeek, weekRelation, readDeviceState, loadState, settleDeviceFields, mergeStoredState, writeDeviceState, saveState |
| `02-shared-local-file.js` | 239 | 9.0 KB | sharedSyncPossible, setSyncStatus, isUntouchedDemo, adoptSharedDoc, pullShared, holdsUnsentChanges, scheduleSharedPush, pushShared, syncSharedNow, startSharedSync, openBackupDialog, restoreBackup |
| `03-derived-data.js` | 255 | 8.8 KB | weekTasks, prepareTaskIndex, compareDayTasks, tasksInRange, tasksForDay, createTaskOccurrence, taskById, taskSeries, getTaskSeconds, trackedByDate, entryCategory, trackedOn, weekFocusSeconds, todayFocusCandidates, getFocusTask, guardFocusable, planTaskForToday |
| `04-aufgabenanzeige.js` | 28 | 2.0 KB | priorityMark, parentSeriesMarkup |
| `04-notizen.js` | 120 | 4.3 KB | richNote, installNoteEditor |
| `04-render-chrome-hero.js` | 122 | 4.1 KB | refreshPlanningContext, getPlanningContext, renderViewContent, renderAll, renderWeekChrome, renderHero |
| `05-render-day-view.js` | 313 | 16.4 KB | renderDayView, renderDayStrip, fillFocusSelect, renderDayFocusSelect, renderDayFocus, dayTaskMarkup, renderDayTasks, renderDayBalance |
| `06-render-focus-panel.js` | 76 | 3.7 KB | renderFocus |
| `07-fokus-suche.js` | 189 | 8.0 KB | focusSearchText, filterFocusTasks, focusCategoryHints, chooseFocusCategory, focusSearchBoxes, focusSearchCandidates, renderFocusSearch, renderFocusSearchBox, clearFocusSearch, pickFocusResult |
| `08-kalender.js` | 257 | 14.4 KB | calendarRange, shiftCalendar, setCalendarMode, calendarTitle, isOverdue, isDailySeries, calendarTaskLabel, renderCalendar, calendarChip, renderCalendarGrid, renderCalendarMonth, scheduleTask, slotMinutes |
| `09-render-week-board.js` | 392 | 18.6 KB | timeChip, repeatBadge, saveFoldedDays, renderWeekFoldControl, toggleFoldDayUI, toggleFoldPastUI, unfoldWeekUI, adjustTaskEstimateStep, taskCardMarkup, renderBoard, renderWeekPlanDialog, openWeekPlanDialog, closeWeekPlanDialog |
| `10-render-wochen-wetter.js` | 252 | 10.6 KB | formatFactor, formatRange, leftoverTasks, currentForecast, forecastHeadline, renderForecastDays, renderForecastFactors, renderForecast, renderBowWave, carryOverLeftovers |
| `11-luckenlotse.js` | 265 | 14.3 KB | loadDayFrame, saveDayFrame, minutesNow, gapLabel, gapPilotModel, applyPassformEcho, renderGapPilot, pickGapSuggestion |
| `12-fristen-kipppunkt.js` | 183 | 9.8 KB | deadlineModel, kippText, deadlineMeta, renderDayDeadlines, handleDeadlineClick, fillDeadline, syncDeadlineField, renderDeadlineHint |
| `13-weichenstellung.js` | 329 | 14.8 KB | wandererBadge, snapshotPlacement, restorePlacement, openTasksByDay, triagePlan, triageDayLabel, isTriageCollapsed, applyTriageCollapsed, toggleTriageCollapsed, renderDayTriage, focusTriageRow, moveLeftover, letGoTask, distributeLeftovers, handleTriageClick, selectedEstimateMinutes, updateEstimateHint |
| `14-render-review.js` | 226 | 10.5 KB | buildReviewSummary, renderReview |
| `15-render-helpers.js` | 250 | 9.4 KB | updateDocumentTitle, updateLiveUI, syncOvertime, recordTitle, restoreDeletedRecord, reportMergeConflicts, raiseToast, showToast, celebrateAt |
| `16-views-weeks.js` | 133 | 5.2 KB | syncViewTabs, withTransition, renderKeyboardHints, showView, applyView, switchView, shiftWeek, shiftDay, shiftPeriod, goToToday, selectDay |
| `17-wiederkehr-gedachtnis.js` | 223 | 9.2 KB | loadRhythmDismissals, writeRhythmDismissals, currentRhythmSuggestions, rhythmBySignature, rhythmDayLabel, rhythmItemMarkup, rhythmProgress, renderRhythm, renderDayRhythmHint, openRhythmPanel, planRhythm, setRhythmDismissal, lowerFirst, handleRhythmClick |
| `18-board-interactions.js` | 303 | 10.3 KB | setTaskDone, setCompleteError, renderCompleteExistingSummary, updateCompleteDialogTimerStatus, closeCompleteTaskDialog, requestTaskCompletion, confirmTaskCompletion, moveOccurrence, moveTask |
| `19-sehendes-umplanen.js` | 412 | 17.0 KB | impactShortLabel, impactTone, impactRoomMinutes, impactSummaryText, impactDropBadgeText, renderMoveDetail, unscheduleTask, renderMoveDialog, previewMoveDay, openMoveDialog, closeMoveDialog, taskDialogDraft, renderTaskDialogImpact, applyBoardDragImpact, clearBoardDragImpact, applyDayStripDragImpact, clearDayStripDragImpact, jumpToWeekDay |
| `20-focus-timer.js` | 135 | 3.9 KB | startTimer, stopTimer, toggleTimer, activateFocusTask, renderFocusResume, bindResumeBar |
| `21-ideen-inbox.js` | 367 | 20.1 KB | ideaById, renderIdeasTabCount, ideaAge, parentTaskStatus, taskMosaicMarkup, parentTaskRowMarkup, parentTaskGroupsMarkup, rememberTaskGroups, taskFilterMarkup, applyParentTaskFilter, statsMarkup, setAtlasDetail, focusAtlasDetail, handleAtlasKeys, ideaMetaParts, ideaRowMarkup, ideaDetailMarkup, renderIdeas, addIdea, captureIdeaFromInput, populateIdeaCategorySelect, openIdeaDialog, ideaFormSnapshot |
| `22-fenster-schliessen-tastatur.js` | 288 | 10.2 KB | isCloseShortcut, topOpenDialog, dialogIsDirty, hideCloseGuard, showCloseGuard, closeDialogNow, requestCloseDialog, closeIdeaDialog, saveIdeaFromDialog, setIdeaArchived, deleteIdea, convertIdea, selectIdea, handleIdeaListClick |
| `23a-ziele-markup.js` | 501 | 26.4 KB | goalById, goalBadgeMarkup, renderGoalsTabCount, populateGoalCategorySelect, populateGoalParentSelect, populateTaskGoalSelect, populateTaskIdeaSelect, convertIdeaToGoalAndOpen, runwayStatus, runwaySummaryMarkup, moveGoalToParent, goalRowMarkup, goalCardMarkup, renderGoals, selectGoal |
| `23b-ziele-dialoge-vorrat.js` | 226 | 9.8 KB | renderGoalDialogRunway, renderWeekPoolButton, renderPoolDialog, openPoolDialog, closePoolDialog, openGoalDialog, closeGoalDialog, saveGoalFromDialog, deleteGoal |
| `23c-ziele-events.js` | 255 | 9.4 KB | – |
| `24-zielcockpit.js` | 296 | 11.9 KB | openDashboard, closeDashboard, renderDashboard, revealDashboardNode, applyDashboardFilter, highlightDashboardChain, setTaskDependencies, addTaskDependency, updateDashboardCursor, handleDashboardClick |
| `25-task-dialog.js` | 487 | 22.1 KB | iconValue, setIconPicker, refreshCategoryCatalog, renderCategoryManager, openCategoryDialog, updateCategory, visibleTaskTitles, copyTitles, populateCategorySelect, defaultDayForNewTask, renderDayPicker, renderDayOrigin, selectedScheduleMode, hasTaskParentSelection, syncTaskScheduleControls, setScheduleMode, setModalDay, openTaskDialog, selectedTiming, fillTiming, syncTiming |
| `26-wiederholung-dialog.js` | 196 | 7.8 KB | selectedWeekdays, setWeekdays, presetForRule, fillRepeatForm, readRepeatForm, syncRepeatForm, renderRepeatNote, renderScope, configureCancelButton, changeCancellation, endSeriesAtEditingOccurrence, enterCloneMode |
| `27-schnellzeile.js` | 187 | 7.0 KB | quickIndex, quickBaseDay, quickDraft, renderQuickChips, resetQuickEntry, newTaskFromDraft, saveQuickEntry, openQuickInDialog, focusQuickEntry |
| `28-zeiterfassung-dialog.js` | 186 | 7.0 KB | timeLogTask, defaultEntryDate, setTimeLogMessage, resetTimeEntryForm, formatEntryDurationInput, sortedEntries, renderTimeLog, afterBookingChange, saveTimeEntry, editTimeEntry, deleteTimeEntry, undoDeleteTimeEntry |
| `29-veraltete-dialoge.js` | 494 | 20.3 KB | dialogRecordValues, dialogFormValues, captureDialogBase, sameValue, reconcileDialog, conflictValueText, setDialogConflict, hideDialogConflict, showDialogConflicts, showDialogDeleted, refreshOpenTaskDialog, handleConflictAction, editingTaskOrNotify, closeTaskDialog, saveTaskFromForm, applyOccurrenceFields, saveOccurrenceFromForm, deleteEditingTask |
| `30-daten-import-export.js` | 305 | 11.2 KB | setMenuOpen, exportData, maybeShowBackupReminder, showShutdownScreen, quitApp, prepareImport, openImportPreview, closeImportPreview, importData |
| `30-handysitzung.js` | 186 | 8.0 KB | phoneTask, phoneDay, validPhoneDate, applyPhoneChange, handlePhoneRequest, openPhoneDialog, stopPhoneSession |
| `31a-events-fokus-dialoge.js` | 563 | 18.6 KB | handleFocusSelectChange, clearDropTargets |
| `31b-events-ziehen-umplanen.js` | 399 | 14.5 KB | visibleTask |
| `31c-events-tastatur-sync-tag.js` | 289 | 10.2 KB | applyDeviceState, syncLiveTicker, handleDayChange |
| `32-init.js` | 255 | 6.7 KB | checkForDesktopUpdate, checkForReleaseNotice |

## src/styles/ → styles.css

| Teil | Zeilen | Größe | Enthält |
|---|---:|---:|---|
| `01-basis-und-tokens.css` | 343 | 8.4 KB | Hallmark · built: the project · redesign: polish · scope: app · "Nachtausgabe": warm night paper, ivory ink, dimmed lime |
| `02-top-bar.css` | 351 | 6.6 KB | – |
| `03-hero.css` | 252 | 4.6 KB | – |
| `04-focus-panel.css` | 539 | 10.5 KB | – |
| `05-week-board.css` | 467 | 8.5 KB | – |
| `06-review.css` | 668 | 12.0 KB | – |
| `07-modal.css` | 357 | 6.8 KB | – |
| `08-shutdown-screen.css` | 78 | 1.5 KB | – |
| `09-gemeinsame-komponenten.css` | 360 | 8.5 KB | Lesebändchen: a lime ribbon hangs from today's column · Card actions that previously had no styling · Review panels now use h2 (correct heading order) · Keyboard focus mirrors hover so cards never feel inert · Entrance stagger plays once on boot, never on re-render · Check: the tick is drawn, the card exhales · Drag & drop: the card that just landed glows once · Toast: the undo window is visible as a draining line · Theme switch in the data menu · Touch: every control reaches a comfortable target |
| `10-responsive.css` | 996 | 14.3 KB | – |
| `11-wochen-wetter.css` | 261 | 5.1 KB | – |
| `12-tagesseite.css` | 440 | 8.1 KB | Week strip: seven days as a ruled table of contents · Agenda + sidebar |
| `13-zeiterfassung.css` | 382 | 7.2 KB | "Zeit eintragen" on finished work without bookings · Review: every booking opens its task · Wiedereinstiegs-Zettel (task.nextStep) · Tagesdrehbuch im Lückenlotsen · Wochenfahrplan |
| `14-schnellzeile.css` | 174 | 3.2 KB | – |
| `15-weichenstellung.css` | 244 | 4.7 KB | – |
| `16-zeitliche-bindung.css` | 88 | 1.6 KB | – |
| `17-kalender-view.css` | 529 | 9.0 KB | – |
| `18-luckenlotse.css` | 326 | 5.8 KB | – |
| `19-ideen-inbox.css` | 323 | 5.7 KB | – |
| `20-fristen-mit-kipppunkt.css` | 63 | 1.1 KB | – |
| `21-veraltete-dialoge.css` | 71 | 1.3 KB | – |
| `22-sync-status.css` | 194 | 3.9 KB | – |
| `23-sehendes-umplanen.css` | 574 | 12.9 KB | Clickable Wochen-Wetter day buttons · Day strip capacity state & live drop impact · Weichenstellung fixed-appointment conflict notice · Live impact line in Task Dialog and Move Dialog · Compact Sehendes Umplanen dialog (#moveDialog) |
| `24-wiederkehr-gedaechtnis.css` | 318 | 6.4 KB | How far the current cycle has run: last time ... next time. · The day view only gets one quiet line that leads to the week. |
| `25-premium-schliff.css` | 237 | 5.2 KB | The legend swatch looks like the events it explains. · Long forms on phones: the save button stays reachable · ---- Small typographic polish ---- |
| `26-ziele-system.css` | 530 | 9.8 KB | – |
| `27-bugwellen-simulator.css` | 290 | 5.5 KB | Complete-task time capture dialog · Optional scheduling for goal & idea tasks |
| `28-ziel-flugbahn.css` | 204 | 6.3 KB | – |
| `29-atlas-ziele-ideen.css` | 685 | 13.0 KB | Progress ring from a single custom property (0–100). |
| `30a-zielcockpit-lagebild.css` | 436 | 8.0 KB | Lagebild |
| `30b-zielcockpit-verlauf-graph.css` | 437 | 7.9 KB | Verlauf · Abhängigkeiten |
| `30c-zielcockpit-board-historie.css` | 330 | 7.3 KB | Aufgabenübersicht · Historie · Copy one task group (respects the task filter). · Completed tasks in the review open the task again. |
| `31-wochen-leporello.css` | 292 | 6.4 KB | Folded spine (44px paper fold on desktop/tablet) · Semantic Zoom inside widened open columns (>= 245px) |
| `32-aufgabenanzeige.css` | 177 | 5.7 KB | – |
| `33-handysitzung.css` | 10 | 0.7 KB | – |

## js/ — Fachmodule (direkt bearbeiten)

| Modul | Zeilen | Größe | Exporte |
|---|---:|---:|---|
| `availability.js` | 152 | 5.1 KB | AVAILABILITY_STORAGE_KEY, DEFAULT_AVAILABILITY_PROFILE, normalizeAvailabilityProfile, resolveDayAvailability, loadAvailabilityProfile, saveAvailabilityProfile |
| `boot-check.js` | 57 | 2.4 KB | – |
| `bow-wave.js` | 257 | 9.7 KB | BOW_WAVE_MIN_OVERFLOW_MIN, BOW_WAVE_MIN_STREAK_DAYS, VALLEY_MIN_SLACK_MIN, netFlexibleCapacity, simulateBowWave, findWaveBreakers |
| `calendar.js` | 126 | 4.8 KB | DEFAULT_DAY_START_HOUR, DEFAULT_DAY_END_HOUR, MIN_BLOCK_MINUTES, isFixed, timeToMinutes, minutesToTime, blockOf, timeRangeLabel, compareByTime, layoutBlocks, hourRange, monthGrid, snapMinutes |
| `category-search.js` | 89 | 3.9 KB | searchVariants, matchCategories, splitCategoryQuery, categoryFilter, passesCategoryFilter |
| `date-utils.js` | 139 | 5.0 KB | WEEKDAYS_SHORT, WEEKDAYS_LONG, MONTHS, MONTHS_SHORT, atNoon, addDays, startOfWeek, isoDate, parseISODate, isISODate, getWeekDays, getISOWeek, sameDay, isCurrentWeek, weekRelation, daysBetween, plural, formatWeekRange, formatDayShort, formatDayLong, formatDuration, formatClock, formatTracked |
| `day-band.js` | 154 | 4.9 KB | formatClock, buildDayBand |
| `day-clock.js` | 96 | 3.4 KB | DAY_CHECK_MAX_DELAY_MS, msUntilNextLocalDay, followAnchor, createDayWatcher |
| `deadline.js` | 139 | 6.2 KB | DEADLINE_HORIZON_DAYS, TIGHT_DAYS, DEADLINE_STATUS, hasDeadline, deadlineDays, usableMinutes, planDeadlines, needsAttention, compareUrgency |
| `focus-policy.js` | 42 | 2.0 KB | isFocusable, focusCandidates, resolveFocus, focusBlockReason |
| `focus-resonance.js` | 251 | 7.6 KB | MIN_RESONANCE_SAMPLES, RESONANCE_WINDOWS, computeFocusResonance, resonanceForGap |
| `free-time.js` | 182 | 8.0 KB | DEFAULT_FRAME, MIN_GAP_MINUTES, MAX_SUGGESTIONS, normalizeFrame, mergeBlocks, computeGaps, neededMinutes, suggestForGap, dayBalance, computeDayScript |
| `goal-dashboard-view.js` | 540 | 29.6 KB | HISTORY_TYPES, insightSentences, dashboardMarkup |
| `goal-dashboard.js` | 472 | 18.6 KB | localDayKey, dependencyIds, wouldCreateCycle, parentTasks, taskStatus, collectHistory, buildTimeline, buildWeekly, buildDependencyGraph, dependencyChain, buildDashboardModel |
| `goal-runway.js` | 432 | 16.2 KB | RUNWAY_STATUS, evaluateGoalRunway, evaluateAllGoalsRunway, collectUnscheduledPool, summarizeIdeaPool |
| `goals.js` | 420 | 15.9 KB | isGoal, isPlainIdea, goalsFromIdeas, createGoal, convertIdeaToGoal, goalTasks, goalChildren, goalAncestors, goalDescendants, goalDepth, wouldCreateGoalCycle, canNestGoal, goalTreeOrder, computeGoalProgress, filterGoals, sortGoals, taskDraftFromGoal |
| `ics-bridge.js` | 381 | 12.1 KB | ICS_STORAGE_KEY, parseIcs, icsBlocksForDay, loadIcsEvents, saveIcsEvents, clearIcsEvents |
| `ideas.js` | 107 | 4.4 KB | parseIdeaText, createIdea, filterIdeas, sortIdeas, partitionIdeas, markConverted, taskDraftFromIdea, ideaTasks |
| `insights.js` | 284 | 10.8 KB | MIN_SAMPLES, MIN_CATEGORY_SAMPLES, MIN_CAPACITY_DAYS, SIMULATION_RUNS, median, percentile, completedEntries, collectSamples, buildCalibration, factorFor, dailyCapacity, seedFromString, createRandom, weatherFor, forecastWeek |
| `leftover-triage.js` | 159 | 7.3 KB | LEFTOVER_LOOKBACK_DAYS, WANDERER_THRESHOLD, MAX_DEFERRALS, collectLeftovers, remainingSeconds, isWeekend, candidateDays, triageHorizon, dayLoads, suggestDay, planLeftovers, applyDeferral, isWanderer, wanderAgeDays |
| `leporello.js` | 123 | 4.7 KB | MAX_FOLDED_DAYS, MIN_ESTIMATE_MINUTES, MAX_ESTIMATE_MINUTES, normalizeFoldedDays, pastDaysInWeek, visibleFoldedDays, toggleFoldDay, toggleFoldPast, unfoldWeek, boardGridTemplate, clampEstimateStep |
| `plan-impact.js` | 578 | 22.7 KB | IMPACT_HORIZON_DAYS, IMPACT_SEVERITY, expandTasksByDay, buildPlanningContext, statsForDay, dayLoadSummary, findTimeConflicts, evaluateTaskPlacement, suggestBestAlternative, evaluateWeekTargets |
| `quick-entry.js` | 336 | 13.2 KB | CATEGORY_KEYS, DEFAULT_ESTIMATE, MIN_SUGGESTION_VOTES, MIN_SUGGESTION_SHARE, fold, stem, buildCategoryIndex, suggestCategory, resolveCategoryTag, parseQuickEntry |
| `recurrence.js` | 277 | 12.5 KB | FREQUENCIES, MAX_INTERVAL, MAX_RANGE_DAYS, OVERRIDE_FIELDS, isClockTime, dayNumber, fromDayNumber, isoWeekday, isEmptyOccurrence, normalizeRule, ruleMatches, ruleKeys, expandSeries, nextOccurrenceKey, nextOpenOccurrence, describeRuleShort, describeRule |
| `release-check.js` | 55 | 2.5 KB | RELEASES_API_URL, RELEASES_PAGE_URL, isNewerVersion, findAndroidApkUrl, findNewerRelease |
| `rhythm-memory.js` | 438 | 19.0 KB | MIN_RHYTHM_DAYS, MIN_INTERVAL_DAYS, MAX_INTERVAL_DAYS, MAX_RELATIVE_SPREAD, LOOKBACK_DAYS, ECHO_MIN_AGE, ECHO_MAX_AGE, MAX_SUGGESTIONS, SNOOZE_DAYS, ECHO_CATEGORIES, RHYTHM_TEXT, titleTokens, jaccard, clusterCompletedTasks, describeRhythm, suggestionWindow, isDismissed, seriesRuleFor, rhythmSuggestions, explainRhythm, normalizeDismissals, snoozeUntil |
| `schema-registry.js` | 108 | 8.0 KB | TASK_FIELD_REGISTRY, VIRTUAL_OCCURRENCE_FIELDS, IDEA_FIELD_REGISTRY, SESSION_FIELD_REGISTRY, registryFieldNames, registryConflictLabels, registryDialogFields, preserveUnknownFields |
| `shared-store.js` | 141 | 5.4 KB | createSharedStore |
| `state-model.js` | 548 | 24.2 KB | DEPENDENCY_LIMIT, isCancelled, isSettled, isOpen, normalizeDependsOn, LEGACY_ENTRY_NOTE, DEFAULT_CATEGORIES, CATEGORIES, isCategoryKey, normalizeCategoryDefinitions, configureCategories, categoryIcon, PRIORITY_LABELS, GOAL_STATUSES, IDEA_TITLE_MAX, IDEA_NOTES_MAX, NEXT_STEP_MAX, IDEA_LIMIT, normalizeIdea, normalizeIdeas, createSeedState, createEmptyState, normalizeState |
| `sync-merge.js` | 565 | 21.8 KB | COLLECTIONS, TOMBSTONE_TTL_MS, stableStringify, clone, normalizeMeta, normalizeTombstones, passThrough, restampRecord, markRestored, stampChanges, mergeRecord, mergeStates, settleTombstones, pruneTombstones, DEVICE_FIELDS, sharedDocument, sharedFingerprint, applyInPlace, repeatRule |
| `time-entries.js` | 192 | 7.7 KB | ENTRY_SOURCES, MAX_ENTRY_SECONDS, MAX_DAY_SECONDS, MAX_NOTE_LENGTH, DUPLICATE_WINDOW_MS, splitIntervalByDay, createTimerEntries, parseDuration, sumSeconds, entriesForTask, validateManualEntry, createManualEntry, syncTrackedTime, secondsByDate, weekDateKeys |
| `utils.js` | 24 | 0.6 KB | escapeHtml, clamp, pad, uid |
| `validation.js` | 24 | 19.0 KB | – |
| `week-plan.js` | 138 | 5.2 KB | buildWeekPlan |

## index.html — Sektions- & Dialog-Anker

| ID | Tag | Zeilen |
|---|---|---:|
| `#main` | `<main>` | 168–873 |
| `#dayView` | `<section>` | 169–441 |
| `#gapPilot` | `<section>` | 315–354 |
| `#dayTriage` | `<section>` | 355–373 |
| `#dayDeadlines` | `<section>` | 374–383 |
| `#weekView` | `<section>` | 443–629 |
| `#forecastPanel` | `<section>` | 552–573 |
| `#rhythmPanel` | `<section>` | 575–586 |
| `#calendarView` | `<section>` | 631–662 |
| `#ideasView` | `<section>` | 664–707 |
| `#goalsView` | `<section>` | 710–761 |
| `#reviewView` | `<section>` | 763–863 |
| `#phoneDialog` | `<dialog>` | 878–895 |
| `#moveDialog` | `<dialog>` | 897–946 |
| `#ideaDialog` | `<dialog>` | 948–1004 |
| `#goalDialog` | `<dialog>` | 1007–1089 |
| `#taskDialog` | `<dialog>` | 1091–1367 |
| `#taskConflict` | `<section>` | 1103–1108 |
| `#timeLog` | `<section>` | 1311–1349 |
| `#completeTaskDialog` | `<dialog>` | 1369–1419 |
| `#poolDialog` | `<dialog>` | 1421–1436 |
| `#importPreviewDialog` | `<dialog>` | 1438–1468 |
| `#categoryDialog` | `<dialog>` | 1470–1481 |
| `#dashboardDialog` | `<dialog>` | 1482–1489 |
| `#copyTitlesDialog` | `<dialog>` | 1491–1498 |
| `#backupDialog` | `<dialog>` | 1500–1516 |
| `#weekPlanDialog` | `<dialog>` | 1519–1540 |
