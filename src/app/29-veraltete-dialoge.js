/* --------------------------------------------------------------------------
   Stale task dialogs (Stufe 0): the dialog remembers what it showed. On save
   it compares that with the current task, which other tabs (or the shared
   file) may have changed or deleted in between:
   - nothing changed elsewhere → save as before;
   - other fields changed elsewhere → keep them, save only what was edited here;
   - the same field changed on both sides → the user decides per field;
   - deleted elsewhere → never recreated; restoring is an explicit choice.
   The field comparison uses the same normalisation as the merge in sync-merge.js.
   -------------------------------------------------------------------------- */

const DIALOG_FIELDS = ["icon", "title", "notes", "nextStep", "day", "category", "priority", "estimate", "time", "deadline", "goalId", "ideaId", "repeat"];
const OCCURRENCE_DIALOG_FIELDS = ["title", "notes", "nextStep", "day", "category", "priority", "estimate", "time"];

/** The values the dialog edits, read from a stored task (occurrence or series). */
function dialogRecordValues(task, scope) {
  const source = scope === "occurrence" ? task : taskSeries(task);
  if (!source) return null;
  const rule = scope === "occurrence" ? null : repeatRule(source.repeat);
  return {
    title: source.title,
    notes: source.notes || "",
    nextStep: source.nextStep || "",
    day: source.day,
    icon: source.icon ?? null,
    category: source.category,
    priority: source.priority,
    estimate: source.estimate,
    time: source.time || null,
    deadline: scope === "occurrence" || rule ? null : (source.deadline || null),
    goalId: scope === "occurrence" ? null : (source.goalId || null),
    ideaId: scope === "occurrence" ? null : (source.ideaId || null),
    repeat: rule ? stableStringify(rule) : null,
  };
}

/** The same values as the form holds them right now. */
function dialogFormValues() {
  const estimate = dom.taskEstimate.value === "custom" ? Number(dom.taskEstimateCustom.value) : Number(dom.taskEstimate.value);
  const scheduled = selectedScheduleMode() === "scheduled";
  const rule = scheduled && ui.modalDay && dom.taskRepeat.value !== "none" ? readRepeatForm(ui.modalDay) : null;
  return {
    title: dom.taskTitle.value.trim(),
    notes: dom.taskNotes.value.trim(),
    nextStep: dom.taskNextStep ? dom.taskNextStep.value.trim() : "",
    day: scheduled ? ui.modalDay : null,
    icon: iconValue("task"),
    category: dom.taskCategory.value,
    priority: dom.taskPriority.value,
    estimate,
    time: scheduled && selectedTiming() === "fixed" ? (dom.taskTime.value || null) : null,
    deadline: rule ? null : (isISODate(dom.taskDeadline.value) ? dom.taskDeadline.value : null),
    goalId: dom.taskGoal && dom.taskGoal.value ? dom.taskGoal.value : null,
    ideaId: dom.taskIdea && dom.taskIdea.value ? dom.taskIdea.value : null,
    repeat: rule ? stableStringify(repeatRule(rule)) : null,
  };
}

function captureDialogBase(task, cloning) {
  hideDialogConflict();
  // What the form showed when it opened: tells the close guard whether anything is unsaved.
  ui.dialogFormStart = dialogFormValues();
  if (!task || cloning) {
    ui.dialogBase = null;
    return;
  }
  const scope = ui.editScope === "occurrence" ? "occurrence" : "task";
  const series = taskSeries(task);
  ui.dialogBase = {
    editingId: ui.editingId,
    scope,
    record: clone(series),
    sessions: clone(state.sessions.filter((session) => session.taskId === series.id
      || String(session.taskId).startsWith(`${series.id}~`))),
    recordValues: dialogRecordValues(task, scope),
    formValues: dialogFormValues(),
    choices: {},
  };
}

function sameValue(a, b) {
  return stableStringify(a ?? null) === stableStringify(b ?? null);
}

/**
 * Reconciles the form payload with the current task. Fields only changed
 * elsewhere are taken over into the payload; fields changed on both sides
 * need a decision. Returns false (and shows the decision) when it cannot save yet.
 */
function reconcileDialog(payload, fields) {
  const base = ui.dialogBase;
  if (!base || base.editingId !== ui.editingId) return true;
  const current = taskById(ui.editingId);
  if (!current) {
    showDialogDeleted();
    return false;
  }
  const theirs = dialogRecordValues(current, base.scope);
  const mine = { ...payload, repeat: payload.repeat ? stableStringify(repeatRule(payload.repeat)) : null };
  const adopt = (field) => {
    if (field === "repeat") {
      const series = taskSeries(current);
      payload.repeat = series && series.repeat ? clone(series.repeat) : null;
      if (payload.repeat) payload.deadline = null;
    } else {
      payload[field] = theirs[field];
    }
  };
  const conflicts = [];
  let tookOver = false;
  fields.forEach((field) => {
    if (sameValue(theirs[field], base.recordValues[field])) return;
    if (sameValue(mine[field], base.formValues[field])) {
      adopt(field);
      tookOver = true;
      return;
    }
    if (sameValue(mine[field], theirs[field])) return;
    const choice = base.choices[field];
    if (choice && choice.theirs === stableStringify(theirs[field] ?? null)) {
      if (choice.pick === "theirs") adopt(field);
      return;
    }
    conflicts.push({ field, mine: mine[field], theirs: theirs[field] });
  });
  if (conflicts.length) {
    showDialogConflicts(conflicts);
    return false;
  }
  ui.dialogTookOver = tookOver;
  return true;
}

function conflictValueText(field, value) {
  if (value === null || value === undefined || value === "") {
    return { day: "ungeplant", notes: "(leer)", nextStep: "(leer)", time: "flexibel", deadline: "keine Frist", repeat: "keine Wiederholung" }[field] || "(leer)";
  }
  if (field === "day" || field === "deadline") return formatDayLong(parseISODate(value));
  if (field === "category") return (CATEGORIES[value] || CATEGORIES.sonstiges).label;
  if (field === "priority") return PRIORITY_LABELS[value] || value;
  if (field === "estimate") return formatDuration(Number(value));
  if (field === "time") return `${value} Uhr`;
  if (field === "repeat") {
    try {
      return describeRule(JSON.parse(value), ui.modalDay) || "Wiederholung";
    } catch (error) {
      return "Wiederholung";
    }
  }
  const text = String(value);
  return text.length > 80 ? `${text.slice(0, 79)}…` : text;
}

function setDialogConflict({ tone, title, text, fieldsMarkup = "", actions }) {
  dom.taskConflict.hidden = false;
  dom.taskConflict.dataset.tone = tone;
  dom.taskConflictTitle.textContent = title;
  dom.taskConflictText.textContent = text;
  dom.taskConflictFields.innerHTML = fieldsMarkup;
  dom.taskConflictFields.hidden = !fieldsMarkup;
  dom.taskConflictActions.innerHTML = actions.map(({ action, label, primary }) => `
    <button type="button" class="btn ${primary ? "btn-primary" : "btn-secondary"}" data-conflict-action="${action}">${escapeHtml(label)}</button>`).join("");
  dom.taskConflictActions.hidden = !actions.length;
}

function hideDialogConflict() {
  if (!dom.taskConflict) return;
  dom.taskConflict.hidden = true;
  dom.taskConflict.dataset.tone = "";
  dom.taskConflictFields.innerHTML = "";
  dom.taskConflictActions.innerHTML = "";
}

function showDialogConflicts(conflicts) {
  const markup = conflicts.map(({ field, mine, theirs }) => `
    <fieldset class="task-conflict-field" data-conflict-field="${field}" data-theirs="${escapeHtml(stableStringify(theirs ?? null))}">
      <legend>${escapeHtml(FIELD_LABELS[field] || field)}</legend>
      <label><input type="radio" name="conflict-${field}" value="mine" checked> <span>Deine Eingabe: <strong>${escapeHtml(conflictValueText(field, mine))}</strong></span></label>
      <label><input type="radio" name="conflict-${field}" value="theirs"> <span>Anderer Tab: <strong>${escapeHtml(conflictValueText(field, theirs))}</strong></span></label>
    </fieldset>`).join("");
  setDialogConflict({
    tone: "conflict",
    title: "Gleichzeitig in einem anderen Tab geändert",
    text: "Diese Felder wurden hier und dort verschieden geändert. Wähle je Feld, was gelten soll. Alles andere aus dem anderen Tab bleibt erhalten.",
    fieldsMarkup: markup,
    actions: [
      { action: "apply", label: "Auswahl speichern", primary: true },
      { action: "reload", label: "Aktuelle Version laden" },
    ],
  });
  const first = dom.taskConflictFields.querySelector("input");
  if (first) first.focus();
}

function showDialogDeleted() {
  const base = ui.dialogBase;
  setDialogConflict({
    tone: "deleted",
    title: "In einem anderen Tab gelöscht",
    text: `„${base && base.record ? base.record.title : "Diese Aufgabe"}“ gibt es nicht mehr. Deine Eingaben sind nicht gespeichert, und die Aufgabe wird nicht von selbst neu angelegt.`,
    actions: [
      { action: "restore", label: "Wiederherstellen und speichern" },
      { action: "discard", label: "Verwerfen", primary: true },
    ],
  });
  const discard = dom.taskConflictActions.querySelector("[data-conflict-action='discard']");
  if (discard) discard.focus();
}

/** Called after data arrived from elsewhere while the dialog is open. */
function refreshOpenTaskDialog() {
  const base = ui.dialogBase;
  if (!dom.taskDialog.open || !base || base.editingId !== ui.editingId) return;
  const current = taskById(ui.editingId);
  if (!current) {
    showDialogDeleted();
    return;
  }
  if (dom.taskConflict.dataset.tone === "conflict") return;
  const changed = DIALOG_FIELDS.some((field) => !sameValue(dialogRecordValues(current, base.scope)[field], base.recordValues[field]));
  if (!changed) return;
  setDialogConflict({
    tone: "notice",
    title: "In einem anderen Tab geändert",
    text: "Beim Speichern bleiben die Änderungen von dort erhalten. Hast du dasselbe Feld geändert, fragt woche. nach.",
    actions: [{ action: "reload", label: "Aktuelle Version laden" }],
  });
}

function handleConflictAction(event) {
  const button = event.target.closest("[data-conflict-action]");
  if (!button || !ui.dialogBase) return;
  const action = button.dataset.conflictAction;
  const base = ui.dialogBase;
  if (action === "apply") {
    dom.taskConflictFields.querySelectorAll("[data-conflict-field]").forEach((fieldset) => {
      const picked = fieldset.querySelector("input:checked");
      base.choices[fieldset.dataset.conflictField] = { pick: picked ? picked.value : "mine", theirs: fieldset.dataset.theirs };
    });
    hideDialogConflict();
    dom.taskForm.requestSubmit(dom.saveTaskBtn);
  } else if (action === "reload") {
    const options = base.scope === "occurrence" ? { scope: "occurrence" } : { scope: "series" };
    openTaskDialog(base.editingId, null, options);
    showToast("Aktuelle Version geladen. Deine Eingaben wurden verworfen.");
  } else if (action === "discard") {
    closeTaskDialog();
    showToast("Eingaben verworfen. Die Aufgabe bleibt gelöscht.");
  } else if (action === "restore") {
    // A deliberate restore of what this dialog showed, with its bookings; then the edits are saved on top.
    const now = Date.now();
    if (!state.tasks.some((item) => item.id === base.record.id)) {
      state.tasks.push(markRestored(clone(base.record), now));
    }
    const known = new Set(state.sessions.map((session) => session.id));
    base.sessions.filter((session) => !known.has(session.id))
      .forEach((session) => state.sessions.push(markRestored(clone(session), now)));
    syncTrackedTime(state);
    base.recordValues = dialogRecordValues(taskById(base.editingId) || base.record, base.scope);
    hideDialogConflict();
    dom.taskForm.requestSubmit(dom.saveTaskBtn);
  }
}

/** The task the dialog edits, or a clear message if it vanished elsewhere. */
function editingTaskOrNotify() {
  const task = ui.editingId ? taskById(ui.editingId) : null;
  if (!task && ui.editingId) {
    closeTaskDialog();
    showToast("Diese Aufgabe wurde inzwischen an anderer Stelle gelöscht.");
  }
  return task;
}

function closeTaskDialog() {
  if (dom.taskDialog.open) dom.taskDialog.close();
  document.body.classList.remove("modal-open");
  hideDialogConflict();
  hideCloseGuard(dom.taskDialog);
  ui.dialogBase = null;
  ui.dialogFormStart = null;
  ui.editingId = null;
  ui.editScope = null;
  ui.cloneMode = false;
  ui.fromIdeaId = null;
  ui.fromIdeaTaskId = null;
}

function saveTaskFromForm(event) {
  let convertedIdea = null;
  event.preventDefault();
  const wasClone = ui.cloneMode;
  const title = dom.taskTitle.value.trim();

  if (!title) {
    dom.taskTitle.setCustomValidity("Bitte gib eine Aufgabe ein.");
    dom.taskTitle.classList.add("is-invalid");
    dom.taskTitle.reportValidity();
    dom.taskTitle.focus();
    return;
  }

  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");

  const task = ui.editingId ? taskById(ui.editingId) : null;
  if (ui.editingId && !task) {
    // Deleted elsewhere while this dialog was open: never recreate it silently.
    showDialogDeleted();
    return;
  }
  const estimateValue = dom.taskEstimate.value === "custom"
    ? Number(dom.taskEstimateCustom.value)
    : Number(dom.taskEstimate.value);
  if (!Number.isInteger(estimateValue) || estimateValue < 1 || estimateValue > 600) {
    dom.taskEstimateCustom.setCustomValidity("Bitte gib eine Dauer zwischen 1 und 600 Minuten ein.");
    dom.taskEstimateCustom.reportValidity();
    dom.taskEstimateCustom.focus();
    return;
  }
  dom.taskEstimateCustom.setCustomValidity("");

  const scheduled = selectedScheduleMode() === "scheduled";
  const fixed = scheduled && selectedTiming() === "fixed";
  if (fixed && !isClockTime(dom.taskTime.value)) {
    dom.taskTime.setCustomValidity("Bitte eine Uhrzeit angeben – oder „Flexibel“ wählen.");
    dom.taskTime.reportValidity();
    dom.taskTime.focus();
    return;
  }
  dom.taskTime.setCustomValidity("");

  const goalId = dom.taskGoal && dom.taskGoal.value && goalById(dom.taskGoal.value) ? dom.taskGoal.value : null;
  const ideaId = dom.taskIdea && dom.taskIdea.value && ideaById(dom.taskIdea.value) ? dom.taskIdea.value : null;
  const effectiveDay = scheduled ? (isISODate(ui.modalDay) ? ui.modalDay : defaultDayForNewTask()) : null;
  if (!effectiveDay && !goalId && !ideaId && !ui.fromIdeaId) {
    setScheduleMode("scheduled");
    if (dom.taskDayInput) dom.taskDayInput.focus();
    return;
  }

  const payload = {
    title,
    notes: dom.taskNotes.value.trim(),
    nextStep: dom.taskNextStep ? dom.taskNextStep.value.trim().slice(0, NEXT_STEP_MAX) : "",
    day: effectiveDay,
    icon: iconValue("task"),
    category: dom.taskCategory.value,
    priority: dom.taskPriority.value,
    estimate: clamp(estimateValue, 1, 600),
    time: fixed ? dom.taskTime.value : null,
  };
  ui.dialogTookOver = false;
  if (ui.editScope === "occurrence" && task && task.seriesId) {
    if (!reconcileDialog(payload, OCCURRENCE_DIALOG_FIELDS)) return;
    saveOccurrenceFromForm(taskById(ui.editingId), payload);
    return;
  }

  if (scheduled && dom.taskRepeat.value !== "none") {
    const windowStart = dom.repeatWindowStart.value;
    const windowEnd = dom.repeatWindowEnd.value;
    if ((windowStart || windowEnd) && !(isClockTime(windowStart) && isClockTime(windowEnd) && windowStart < windowEnd)) {
      dom.repeatWindowEnd.setCustomValidity("Beide Zeiten angeben – das Ende muss nach dem Beginn liegen. Oder beide leer lassen.");
      dom.repeatWindowEnd.reportValidity();
      dom.repeatWindowEnd.focus();
      return;
    }
    dom.repeatWindowEnd.setCustomValidity("");
    if (dom.repeatUntil.value && dom.repeatUntil.value < payload.day) {
      dom.repeatUntil.setCustomValidity("Das Ende darf nicht vor dem ersten Termin liegen.");
      dom.repeatUntil.reportValidity();
      dom.repeatUntil.focus();
      return;
    }
    dom.repeatUntil.setCustomValidity("");
    const existingSeries = taskSeries(task);
    payload.repeat = readRepeatForm(payload.day);
    // Keep every stored occurrence (done, booked, skipped, moved): history is never rewritten.
    payload.repeat.occurrences = (existingSeries && existingSeries.repeat && existingSeries.repeat.occurrences) || {};
  } else {
    payload.repeat = null;
  }
  // A deadline belongs to single tasks only; a series has its own rhythm.
  payload.deadline = payload.repeat ? null : (isISODate(dom.taskDeadline.value) ? dom.taskDeadline.value : null);
  payload.goalId = goalId;
  payload.ideaId = ideaId || (ui.fromIdeaId ? ui.fromIdeaId : null);
  if (payload.deadline && payload.day && payload.deadline < payload.day) {
    dom.taskDeadline.setCustomValidity("Die Frist liegt vor dem geplanten Tag – Frist oder Tag anpassen.");
    dom.taskDeadline.reportValidity();
    dom.taskDeadline.focus();
    return;
  }
  dom.taskDeadline.setCustomValidity("");
  if (task && !reconcileDialog(payload, DIALOG_FIELDS)) return;
  const tookOver = ui.dialogTookOver;

  if (task) {
    const target = taskSeries(taskById(ui.editingId));
    if (!payload.repeat && !target.repeat && isOpen(target) && payload.day && payload.day !== target.day) {
      // Rescheduling a leftover from the dialog wanders it like the triage does.
      Object.assign(payload, applyDeferral(target, payload.day, isoDate(new Date())));
    }
    Object.assign(target, payload);
  } else {
    const newTask = {
      id: uid("task"),
      ...payload,
      spent: 0,
      done: false,
      completedAt: null,
      createdAt: Date.now(),
    };
    state.tasks.push(newTask);
    if (!state.focusTaskId && newTask.day) {
      const firstKey = newTask.repeat ? nextOccurrenceKey(newTask, isoDate(new Date())) : null;
      state.focusTaskId = newTask.repeat ? (firstKey ? `${newTask.id}~${firstKey}` : null) : newTask.id;
    }
    // Only a saved task archives its idea; cancelling the dialog leaves the idea parked.
    const idea = ui.fromIdeaId ? ideaById(ui.fromIdeaId) : null;
    if (idea) {
      Object.assign(idea, markConverted(idea, newTask));
      convertedIdea = idea;
    }
  }

  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(convertedIdea
    ? (convertedIdea.convertedTo.day
      ? `Idee geplant für ${formatDayLong(parseISODate(convertedIdea.convertedTo.day))} – sie liegt jetzt im Archiv.`
      : "Idee als ungeplante Aufgabe übernommen – sie liegt jetzt im Archiv.")
    : (task
      ? (tookOver ? "Aufgabe aktualisiert. Änderungen aus einem anderen Tab sind erhalten geblieben." : "Aufgabe aktualisiert.")
      : (wasClone ? "Kopie gespeichert." : (payload.day ? "Aufgabe geplant." : "Ungeplante Aufgabe gespeichert."))));
}

/** Saves the form as overrides of ONE occurrence; the series stays untouched. */
function applyOccurrenceFields(task, payload) {
  const series = taskSeries(task);
  if (payload.day !== task.day && !moveOccurrence(task, payload.day)) return false;
  const key = task.occurrenceKey;
  const record = series.repeat.occurrences[key] || { done: false, completedAt: null, spent: 0 };
  OVERRIDE_FIELDS.forEach((field) => {
    // Only what differs from the series is stored, so later series edits still reach the other fields.
    const same = payload[field] === series[field]
      || ((field === "notes" || field === "time") && !payload[field] && !series[field]);
    if (same || payload[field] === null) delete record[field];
    else record[field] = payload[field];
  });
  series.repeat.occurrences[key] = record;
  if (isEmptyOccurrence(record)) delete series.repeat.occurrences[key];
  return true;
}

function saveOccurrenceFromForm(task, payload) {
  if (!applyOccurrenceFields(task, payload)) return;
  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast(`Nur der Termin am ${formatDayLong(parseISODate(task.day))} wurde geändert.`);
}

function deleteEditingTask() {
  const task = editingTaskOrNotify();
  if (!task) return;
  const series = taskSeries(task);
  const taskId = series.id;

  const activeNote = state.activeTimer && (state.activeTimer.taskId === taskId
    || state.activeTimer.taskId.startsWith(`${taskId}~`))
    ? " Der laufende Timer wird dabei verworfen."
    : "";
  if (!window.confirm(`„${series.title}“ wirklich löschen?${activeNote}`)) return;

  state.tasks = state.tasks.filter((item) => item.id !== taskId);
  state.sessions = state.sessions.filter((session) => session.taskId !== taskId
    && !session.taskId.startsWith(`${taskId}~`));

  if (state.activeTimer && (state.activeTimer.taskId === taskId
    || state.activeTimer.taskId.startsWith(`${taskId}~`))) state.activeTimer = null;
  if (state.focusTaskId === task.id || state.focusTaskId === taskId
    || (state.focusTaskId && state.focusTaskId.startsWith(`${taskId}~`))) state.focusTaskId = null;

  state.isDemo = false;
  saveState();
  closeTaskDialog();
  renderAll();
  showToast("Aufgabe gelöscht.");
}

