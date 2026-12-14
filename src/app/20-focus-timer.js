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

