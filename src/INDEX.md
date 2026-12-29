# Quellteile – Symbolindex (generiert, `npm run build`)

Nur den passenden Teil lesen und bearbeiten. `js/app.js` und `styles.css` sind daraus generiert.

## src/app/ → js/app.js

| Teil | Zeilen | Enthält |
|---|---|---|
| `00-kopf.js` | 194 | – |
| `01a-dom-und-ui-zustand.js` | 511 | storedTheme, applyTheme |
| `01b-speicher-und-zustand.js` | 149 | weekDays, isCurrentWeek, weekRelation, readDeviceState, loadState, settleDeviceFields, mergeStoredState, writeDeviceState, saveState |
| `02-shared-local-file.js` | 239 | sharedSyncPossible, setSyncStatus, isUntouchedDemo, adoptSharedDoc, pullShared, holdsUnsentChanges, scheduleSharedPush, pushShared, syncSharedNow, startSharedSync, openBackupDialog, restoreBackup |
| `03-derived-data.js` | 255 | weekTasks, prepareTaskIndex, compareDayTasks, tasksInRange, tasksForDay, createTaskOccurrence, taskById, taskSeries, getTaskSeconds, trackedByDate, entryCategory, trackedOn, weekFocusSeconds, todayFocusCandidates, getFocusTask, guardFocusable, planTaskForToday |
| `04-aufgabenanzeige.js` | 28 | priorityMark, parentSeriesMarkup |
| `04-notizen.js` | 120 | richNote, installNoteEditor |
| `04-render-chrome-hero.js` | 122 | refreshPlanningContext, getPlanningContext, renderViewContent, renderAll, renderWeekChrome, renderHero |
| `05-render-day-view.js` | 313 | renderDayView, renderDayStrip, fillFocusSelect, renderDayFocusSelect, renderDayFocus, dayTaskMarkup, renderDayTasks, renderDayBalance |
| `06-render-focus-panel.js` | 76 | renderFocus |
| `07-fokus-suche.js` | 189 | focusSearchText, filterFocusTasks, focusCategoryHints, chooseFocusCategory, focusSearchBoxes, focusSearchCandidates, renderFocusSearch, renderFocusSearchBox, clearFocusSearch, pickFocusResult |
| `08-kalender.js` | 257 | calendarRange, shiftCalendar, setCalendarMode, calendarTitle, isOverdue, isDailySeries, calendarTaskLabel, renderCalendar, calendarChip, renderCalendarGrid, renderCalendarMonth, scheduleTask, slotMinutes |
| `09-render-week-board.js` | 392 | timeChip, repeatBadge, saveFoldedDays, renderWeekFoldControl, toggleFoldDayUI, toggleFoldPastUI, unfoldWeekUI, adjustTaskEstimateStep, taskCardMarkup, renderBoard, renderWeekPlanDialog, openWeekPlanDialog, closeWeekPlanDialog |
| `10-render-wochen-wetter.js` | 252 | formatFactor, formatRange, leftoverTasks, currentForecast, forecastHeadline, renderForecastDays, renderForecastFactors, renderForecast, renderBowWave, carryOverLeftovers |
| `11-luckenlotse.js` | 182 | loadDayFrame, saveDayFrame, minutesNow, gapLabel, gapPilotModel, renderGapPilot, pickGapSuggestion |
| `12-fristen-kipppunkt.js` | 183 | deadlineModel, kippText, deadlineMeta, renderDayDeadlines, handleDeadlineClick, fillDeadline, syncDeadlineField, renderDeadlineHint |
| `13-weichenstellung.js` | 329 | wandererBadge, snapshotPlacement, restorePlacement, openTasksByDay, triagePlan, triageDayLabel, isTriageCollapsed, applyTriageCollapsed, toggleTriageCollapsed, renderDayTriage, focusTriageRow, moveLeftover, letGoTask, distributeLeftovers, handleTriageClick, selectedEstimateMinutes, updateEstimateHint |
| `14-render-review.js` | 226 | buildReviewSummary, renderReview |
| `15-render-helpers.js` | 268 | updateDocumentTitle, updateLiveUI, syncOvertime, recordTitle, restoreDeletedRecord, reportMergeConflicts, raiseToast, showToast, celebrateAt |
| `16-views-weeks.js` | 133 | syncViewTabs, withTransition, renderKeyboardHints, showView, applyView, switchView, shiftWeek, shiftDay, shiftPeriod, goToToday, selectDay |
| `17-wiederkehr-gedachtnis.js` | 223 | loadRhythmDismissals, writeRhythmDismissals, currentRhythmSuggestions, rhythmBySignature, rhythmDayLabel, rhythmItemMarkup, rhythmProgress, renderRhythm, renderDayRhythmHint, openRhythmPanel, planRhythm, setRhythmDismissal, lowerFirst, handleRhythmClick |
| `18-board-interactions.js` | 303 | setTaskDone, setCompleteError, renderCompleteExistingSummary, updateCompleteDialogTimerStatus, closeCompleteTaskDialog, requestTaskCompletion, confirmTaskCompletion, moveOccurrence, moveTask |
| `19-sehendes-umplanen.js` | 412 | impactShortLabel, impactTone, impactRoomMinutes, impactSummaryText, impactDropBadgeText, renderMoveDetail, unscheduleTask, renderMoveDialog, previewMoveDay, openMoveDialog, closeMoveDialog, taskDialogDraft, renderTaskDialogImpact, applyBoardDragImpact, clearBoardDragImpact, applyDayStripDragImpact, clearDayStripDragImpact, jumpToWeekDay |
| `20-focus-timer.js` | 135 | startTimer, stopTimer, toggleTimer, activateFocusTask, renderFocusResume, bindResumeBar |
| `21-ideen-inbox.js` | 367 | ideaById, renderIdeasTabCount, ideaAge, parentTaskStatus, taskMosaicMarkup, parentTaskRowMarkup, parentTaskGroupsMarkup, rememberTaskGroups, taskFilterMarkup, applyParentTaskFilter, statsMarkup, setAtlasDetail, focusAtlasDetail, handleAtlasKeys, ideaMetaParts, ideaRowMarkup, ideaDetailMarkup, renderIdeas, addIdea, captureIdeaFromInput, populateIdeaCategorySelect, openIdeaDialog, ideaFormSnapshot |
| `22-fenster-schliessen-tastatur.js` | 288 | isCloseShortcut, topOpenDialog, dialogIsDirty, hideCloseGuard, showCloseGuard, closeDialogNow, requestCloseDialog, closeIdeaDialog, saveIdeaFromDialog, setIdeaArchived, deleteIdea, convertIdea, selectIdea, handleIdeaListClick |
| `23a-ziele-markup.js` | 501 | goalById, goalBadgeMarkup, renderGoalsTabCount, populateGoalCategorySelect, populateGoalParentSelect, populateTaskGoalSelect, populateTaskIdeaSelect, convertIdeaToGoalAndOpen, runwayStatus, runwaySummaryMarkup, moveGoalToParent, goalRowMarkup, goalCardMarkup, renderGoals, selectGoal |
| `23b-ziele-dialoge-vorrat.js` | 226 | renderGoalDialogRunway, renderWeekPoolButton, renderPoolDialog, openPoolDialog, closePoolDialog, openGoalDialog, closeGoalDialog, saveGoalFromDialog, deleteGoal |
| `23c-ziele-events.js` | 255 | – |
| `24-zielcockpit.js` | 296 | openDashboard, closeDashboard, renderDashboard, revealDashboardNode, applyDashboardFilter, highlightDashboardChain, setTaskDependencies, addTaskDependency, updateDashboardCursor, handleDashboardClick |
| `25-task-dialog.js` | 487 | iconValue, setIconPicker, refreshCategoryCatalog, renderCategoryManager, openCategoryDialog, updateCategory, visibleTaskTitles, copyTitles, populateCategorySelect, defaultDayForNewTask, renderDayPicker, renderDayOrigin, selectedScheduleMode, hasTaskParentSelection, syncTaskScheduleControls, setScheduleMode, setModalDay, openTaskDialog, selectedTiming, fillTiming, syncTiming |
| `26-wiederholung-dialog.js` | 196 | selectedWeekdays, setWeekdays, presetForRule, fillRepeatForm, readRepeatForm, syncRepeatForm, renderRepeatNote, renderScope, configureCancelButton, changeCancellation, endSeriesAtEditingOccurrence, enterCloneMode |
| `27-schnellzeile.js` | 187 | quickIndex, quickBaseDay, quickDraft, renderQuickChips, resetQuickEntry, newTaskFromDraft, saveQuickEntry, openQuickInDialog, focusQuickEntry |
| `28-zeiterfassung-dialog.js` | 186 | timeLogTask, defaultEntryDate, setTimeLogMessage, resetTimeEntryForm, formatEntryDurationInput, sortedEntries, renderTimeLog, afterBookingChange, saveTimeEntry, editTimeEntry, deleteTimeEntry, undoDeleteTimeEntry |
| `29-veraltete-dialoge.js` | 494 | dialogRecordValues, dialogFormValues, captureDialogBase, sameValue, reconcileDialog, conflictValueText, setDialogConflict, hideDialogConflict, showDialogConflicts, showDialogDeleted, refreshOpenTaskDialog, handleConflictAction, editingTaskOrNotify, closeTaskDialog, saveTaskFromForm, applyOccurrenceFields, saveOccurrenceFromForm, deleteEditingTask |
| `30-daten-import-export.js` | 305 | setMenuOpen, exportData, maybeShowBackupReminder, showShutdownScreen, quitApp, prepareImport, openImportPreview, closeImportPreview, importData |
| `30-handysitzung.js` | 186 | phoneTask, phoneDay, validPhoneDate, applyPhoneChange, handlePhoneRequest, openPhoneDialog, stopPhoneSession |
| `31a-events-fokus-dialoge.js` | 504 | handleFocusSelectChange, clearDropTargets |
| `31b-events-ziehen-umplanen.js` | 399 | visibleTask |
| `31c-events-tastatur-sync-tag.js` | 289 | applyDeviceState, syncLiveTicker, handleDayChange |
| `32-init.js` | 231 | checkForDesktopUpdate, checkForReleaseNotice |

## src/styles/ → styles.css

| Teil | Zeilen | Enthält |
|---|---|---|
| `01-basis-und-tokens.css` | 343 | Hallmark · built: the project · redesign: polish · scope: app · "Nachtausgabe": warm night paper, ivory ink, dimmed lime |
| `02-top-bar.css` | 351 | – |
| `03-hero.css` | 252 | – |
| `04-focus-panel.css` | 539 | – |
| `05-week-board.css` | 467 | – |
| `06-review.css` | 668 | – |
| `07-modal.css` | 357 | – |
| `08-shutdown-screen.css` | 78 | – |
| `09-gemeinsame-komponenten.css` | 360 | Lesebändchen: a lime ribbon hangs from today's column · Card actions that previously had no styling · Review panels now use h2 (correct heading order) · Keyboard focus mirrors hover so cards never feel inert · Entrance stagger plays once on boot, never on re-render · Check: the tick is drawn, the card exhales · Drag & drop: the card that just landed glows once · Toast: the undo window is visible as a draining line · Theme switch in the data menu · Touch: every control reaches a comfortable target |
| `10-responsive.css` | 996 | – |
| `11-wochen-wetter.css` | 261 | – |
| `12-tagesseite.css` | 440 | Week strip: seven days as a ruled table of contents · Agenda + sidebar |
| `13-zeiterfassung.css` | 382 | "Zeit eintragen" on finished work without bookings · Review: every booking opens its task · Wiedereinstiegs-Zettel (task.nextStep) · Tagesdrehbuch im Lückenlotsen · Wochenfahrplan |
| `14-schnellzeile.css` | 174 | – |
| `15-weichenstellung.css` | 244 | – |
| `16-zeitliche-bindung.css` | 88 | – |
| `17-kalender-view.css` | 529 | – |
| `18-luckenlotse.css` | 183 | – |
| `19-ideen-inbox.css` | 323 | – |
| `20-fristen-mit-kipppunkt.css` | 63 | – |
| `21-veraltete-dialoge.css` | 71 | – |
| `22-sync-status.css` | 194 | – |
| `23-sehendes-umplanen.css` | 574 | Clickable Wochen-Wetter day buttons · Day strip capacity state & live drop impact · Weichenstellung fixed-appointment conflict notice · Live impact line in Task Dialog and Move Dialog · Compact Sehendes Umplanen dialog (#moveDialog) |
| `24-wiederkehr-gedaechtnis.css` | 318 | How far the current cycle has run: last time ... next time. · The day view only gets one quiet line that leads to the week. |
| `25-premium-schliff.css` | 237 | The legend swatch looks like the events it explains. · Long forms on phones: the save button stays reachable · ---- Small typographic polish ---- |
| `26-ziele-system.css` | 530 | – |
| `27-bugwellen-simulator.css` | 290 | Complete-task time capture dialog · Optional scheduling for goal & idea tasks |
| `28-ziel-flugbahn.css` | 204 | – |
| `29-atlas-ziele-ideen.css` | 685 | Progress ring from a single custom property (0–100). |
| `30a-zielcockpit-lagebild.css` | 436 | Lagebild |
| `30b-zielcockpit-verlauf-graph.css` | 437 | Verlauf · Abhängigkeiten |
| `30c-zielcockpit-board-historie.css` | 330 | Aufgabenübersicht · Historie · Copy one task group (respects the task filter). · Completed tasks in the review open the task again. |
| `31-wochen-leporello.css` | 292 | Folded spine (44px paper fold on desktop/tablet) · Semantic Zoom inside widened open columns (>= 245px) |
| `32-aufgabenanzeige.css` | 177 | – |
| `33-handysitzung.css` | 10 | – |
