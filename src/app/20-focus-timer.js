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

