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

