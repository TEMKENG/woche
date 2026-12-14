/* --------------------------------------------------------------------------
   Repeat rule in the task dialog
   -------------------------------------------------------------------------- */

function selectedWeekdays() {
  return Array.from(dom.repeatWeekdays.querySelectorAll("[data-weekday][aria-pressed='true']"))
    .map((button) => Number(button.dataset.weekday));
}

function setWeekdays(days) {
  dom.repeatWeekdays.querySelectorAll("[data-weekday]").forEach((button) => {
    button.setAttribute("aria-pressed", String(days.includes(Number(button.dataset.weekday))));
  });
}

function presetForRule(rule) {
  if (!rule) return "none";
  if (rule.frequency === "daily" && rule.interval === 1) return "daily";
  if (rule.frequency === "weekly" && rule.interval === 1) return "weekly";
  if (rule.frequency === "weekly" && rule.interval === 2) return "biweekly";
  if (rule.frequency === "monthly" && rule.interval === 1) return "monthly";
  return "custom";
}

/** Fills the repeat controls from a series (or defaults for a new task). */
function fillRepeatForm(series, startDay) {
  const rule = series ? series.repeat : null;
  const preset = presetForRule(rule);
  dom.taskRepeat.value = preset;
  // A series cannot silently turn into a single task: ending it is an explicit action.
  dom.taskRepeat.querySelector("option[value='none']").disabled = Boolean(rule);
  dom.repeatInterval.value = String(rule && rule.interval > 1 ? rule.interval : 2);
  dom.repeatUnit.value = rule ? rule.frequency : "weekly";
  setWeekdays(rule && rule.weekdays ? rule.weekdays : [isoWeekday(startDay || isoDate(new Date()))]);
  dom.repeatUntil.value = (rule && rule.until) || "";
  dom.repeatWindowStart.value = (rule && rule.windowStart) || "";
  dom.repeatWindowEnd.value = (rule && rule.windowEnd) || "";
  dom.repeatWindowEnd.setCustomValidity("");
  dom.repeatUntil.setCustomValidity("");
  syncRepeatForm();
}

/** Reads the controls into a rule (without occurrences); null for "none". */
function readRepeatForm(startDay) {
  const preset = dom.taskRepeat.value;
  if (preset === "none") return null;
  let frequency = preset;
  let interval = 1;
  if (preset === "biweekly") {
    frequency = "weekly";
    interval = 2;
  } else if (preset === "custom") {
    frequency = dom.repeatUnit.value;
    interval = Math.round(Number(dom.repeatInterval.value)) || 1;
  }
  return normalizeRule({
    frequency,
    interval,
    weekdays: selectedWeekdays(),
    monthDay: Number(startDay.slice(8, 10)),
    until: dom.repeatUntil.value || null,
    windowStart: dom.repeatWindowStart.value || null,
    windowEnd: dom.repeatWindowEnd.value || null,
    occurrences: {},
  }, startDay);
}

function syncRepeatForm() {
  const preset = dom.taskRepeat.value;
  const active = preset !== "none";
  const weekly = preset === "weekly" || preset === "biweekly" || (preset === "custom" && dom.repeatUnit.value === "weekly");
  dom.repeatDetails.hidden = !active;
  dom.repeatCustom.hidden = preset !== "custom";
  dom.repeatWeekdays.hidden = !weekly;
  if (weekly && !selectedWeekdays().length) setWeekdays([isoWeekday(ui.modalDay || isoDate(new Date()))]);
  renderRepeatNote();
}

function renderRepeatNote() {
  const start = ui.editScope === "occurrence" ? taskSeries(taskById(ui.editingId)).day : ui.modalDay;
  const rule = isISODate(start) ? readRepeatForm(start) : null;
  dom.repeatNote.hidden = !rule;
  if (!rule) return;
  const series = { id: "preview", day: start, repeat: rule };
  const next = nextOccurrenceKey(series, isoDate(new Date()));
  const nextText = next ? ` · nächster Termin: ${formatDayShort(parseISODate(next))}` : " · kein weiterer Termin";
  dom.repeatNote.textContent = `${describeRule(rule, start)}${nextText}. Jeder Termin wird einzeln abgehakt und zeitlich erfasst.`;
}

/** Scope switch and occurrence actions are only shown for a single occurrence. */
function renderScope(task) {
  const isOccurrence = Boolean(ui.editScope);
  dom.occurrenceScope.hidden = !isOccurrence;
  dom.occurrenceActions.hidden = ui.editScope !== "occurrence";
  dom.repeatRule.hidden = ui.editScope === "occurrence";
  if (!isOccurrence) return;
  dom.occurrenceScope.querySelectorAll("input[name='editScope']").forEach((input) => {
    input.checked = input.value === ui.editScope;
  });
  const hint = dom.occurrenceScope.querySelector(".occurrence-scope-hint");
  if (hint) {
    hint.textContent = ui.editScope === "occurrence"
      ? `Änderungen gelten nur für den Termin am ${formatDayLong(parseISODate(task.day))}.`
      : "Änderungen gelten für alle offenen Termine. Erledigte Termine behalten ihren Stand.";
  }
  dom.skipOccurrenceBtn.disabled = Boolean(task.done);
  configureCancelButton(dom.skipOccurrenceBtn, task);
}

function configureCancelButton(button, task) {
  button.textContent = isCancelled(task) ? "Reaktivieren" : "Stornieren";
  button.title = isCancelled(task) ? "Wieder als offen einplanen" : "Bleibt sichtbar, zählt nicht zur Planung";
  button.dataset.cancel = String(!isCancelled(task));
}

function changeCancellation(id, cancel) {
  let task = taskById(id);
  if (!task || (task.repeat && !task.seriesId) || task.done || isCancelled(task) === cancel) return;
  if (cancel && state.activeTimer?.taskId === id) {
    stopTimer({ silent: true });
    task = taskById(id);
    if (!isOpen(task)) return;
  }
  if (task.seriesId) task.skipped = cancel;
  else task.cancelledAt = cancel ? Date.now() : null;
  if (cancel && state.focusTaskId === id) state.focusTaskId = null;
  state.isDemo = false;
  saveState();
  renderAll();
  if (!cancel) {
    showToast("Aufgabe reaktiviert.");
    return;
  }
  const freed = state.tasks.filter((next) => isOpen(next) && next.dependsOn?.includes(id)
    && next.dependsOn.every((key) => isSettled(taskById(key)))).length;
  showToast(`Storniert. ${freed} ${plural(freed, "Folgeaufgabe", "Folgeaufgaben")} freigegeben.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => changeCancellation(id, false),
  });
}

/** Ends the series before this occurrence; past and completed occurrences stay. */
function endSeriesAtEditingOccurrence() {
  const task = ui.editingId ? taskById(ui.editingId) : null;
  if (!task || !task.seriesId) return;
  const series = taskSeries(task);
  const lastKey = isoDate(addDays(parseISODate(task.occurrenceKey), -1));
  if (lastKey < series.day) {
    // Nothing would remain before this occurrence: that is deleting the series.
    deleteEditingTask();
    return;
  }
  if (!window.confirm(`„${series.title}“ ab ${formatDayLong(parseISODate(task.occurrenceKey))} beenden? Frühere und erledigte Termine bleiben erhalten.`)) return;
  const previousUntil = series.repeat.until;
  series.repeat.until = lastKey;
  if (state.focusTaskId && state.focusTaskId.startsWith(`${series.id}~`) && state.focusTaskId.slice(series.id.length + 1) > lastKey) {
    state.focusTaskId = null;
  }
  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(`Serie endet am ${formatDayLong(parseISODate(lastKey))}.`, {
    label: "Rückgängig",
    duration: 6000,
    action: () => {
      const live = taskById(series.id);
      if (!live || !live.repeat || live.repeat.until !== lastKey) return;
      live.repeat.until = previousUntil;
      saveState();
      renderAll();
      showToast("Serie läuft wieder weiter.");
    },
  });
}

function enterCloneMode() {
  if (!ui.editingId) return;
  ui.editingId = null;
  ui.editScope = null;
  ui.cloneMode = true;
  dom.taskDialogKicker.textContent = "Aufgabe duplizieren";
  dom.taskDialogHeading.textContent = "Kopie anlegen";
  dom.saveTaskBtn.textContent = "Kopie speichern";
  dom.deleteTaskBtn.hidden = true;
  cancelTaskBtn.hidden = true;
  dom.duplicateTaskBtn.hidden = true;
  dom.completeTaskBtn.hidden = true;
  fillRepeatForm(null, ui.modalDay);
  renderScope(null);
  renderTimeLog();
  dom.taskTitle.focus();
  dom.taskTitle.select();
}

