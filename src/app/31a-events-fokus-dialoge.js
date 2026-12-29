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

