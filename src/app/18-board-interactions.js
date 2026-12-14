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

