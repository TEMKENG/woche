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

