// The key is kept independently of the search, including keys from newer clients.
function iconValue(kind) {
  return document.getElementById(`${kind}Icon`).dataset.key || null;
}

function setIconPicker(kind, key, hidden = false) {
  const picker = document.getElementById(`${kind}Icon`);
  picker.hidden = hidden;
  picker.open = false;
  picker.dataset.key = key || "";
  const summary = picker.querySelector("summary");
  const symbol = renderIcon(key);
  summary.innerHTML = `${symbol}Icon wählen: ${symbol ? ICONS[key].label : key ? "unbekannt" : "kein Icon"}`;
  picker.querySelector("input").value = "";
  picker.querySelector("select").value = "";
  picker.querySelector(".icon-grid").replaceChildren();
}

for (const kind of ["task", "idea", "goal"]) {
  const picker = document.getElementById(`${kind}Icon`);
  const search = picker.querySelector("input");
  const grid = picker.querySelector(".icon-grid");
  const category = picker.querySelector("select");
  const names = new Set(Object.values(ICONS).map((icon) => icon.group));
  [...names].sort((a, b) => a.localeCompare(b, "de")).forEach((name) => category.add(new Option(name, name)));
  const draw = () => {
    const term = fold(search.value.trim());
    grid.innerHTML = Object.entries(ICONS).filter(([key, { label, keywords, group }]) =>
      (!category.value || category.value === group) && fold(`${key} ${label} ${keywords} ${group}`).includes(term))
      .map(([key, { label }]) => `<button type="button" data-icon="${key}" aria-label="${label}" title="${label}" aria-pressed="${key === iconValue(kind)}">${renderIcon(key)}</button>`).join("");
    if (!grid.childElementCount) grid.textContent = "Kein passendes Icon gefunden.";
    grid.scrollTop = 0;
  };
  category.addEventListener("change", draw);
  picker.addEventListener("toggle", () => {
    if (!picker.open) return;
    draw();
    search.focus();
  });
  search.addEventListener("input", draw);
  search.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    grid.querySelector("button")?.click();
  });
  picker.addEventListener("click", (event) => {
    const button = event.target.closest("[data-icon]");
    if (!button) return;
    setIconPicker(kind, button.dataset.icon);
    picker.querySelector("summary").focus();
  });
}

/* --------------------------------------------------------------------------
   Task dialog
   -------------------------------------------------------------------------- */

let categoryCatalogFingerprint = "";
function refreshCategoryCatalog() {
  const fingerprint = JSON.stringify([state.categoryDefinitions || [],
    [...state.tasks, ...(state.ideas || [])].map((item) => item.category)]);
  if (fingerprint === categoryCatalogFingerprint) return;
  categoryCatalogFingerprint = fingerprint;
  configureCategories(state);
  quickCategoryIndex = null;
  [dom.taskCategory, dom.ideaCategory, dom.goalCategory].forEach((select) => {
    if (!select) return;
    const value = select.value;
    select.innerHTML = (select === dom.taskCategory ? "" : '<option value="">Ohne Kategorie</option>')
      + Object.entries(CATEGORIES).map(([key, item]) => `<option value="${key}" ${item.archived ? "disabled" : ""}>${escapeHtml(item.label)}${item.archived ? " (archiviert)" : ""}</option>`).join("");
    if ([...select.options].some((option) => option.value === value)) select.value = value;
  });
  const dialog = document.getElementById("categoryDialog");
  if (dialog.open) renderCategoryManager();
}

function renderCategoryManager() {
  document.getElementById("categoryManagerList").innerHTML = Object.entries(CATEGORIES).map(([key, item]) => {
    const count = state.tasks.filter((task) => task.category === key).length;
    return `<li class="category-manager-row" data-category-row="${key}">
      <label class="field"><span>${count} ${plural(count, "Aufgabe", "Aufgaben")}${item.archived ? " · archiviert" : ""}</span>
        <input aria-label="Kategoriename" maxlength="60" value="${escapeHtml(item.label)}" data-category-name="${key}"></label>
      <button type="button" class="triage-btn" data-category-save="${key}">Umbenennen</button>
      <button type="button" class="triage-btn" data-category-archive="${key}" ${key === "sonstiges" ? 'disabled title="Sonstiges bleibt als Standardkategorie verfügbar"' : ""}>${item.archived ? "Wiederherstellen" : "Archivieren"}</button>
    </li>`;
  }).join("");
}

function openCategoryDialog() {
  refreshCategoryCatalog();
  renderCategoryManager();
  const dialog = document.getElementById("categoryDialog");
  dialog.showModal();
  document.getElementById("newCategoryName").focus();
}

function updateCategory(id, changes) {
  state.categoryDefinitions ||= [];
  let item = state.categoryDefinitions.find((entry) => entry.id === id);
  if (!item) {
    item = { id, label: CATEGORIES[id]?.label || changes.label, archived: false };
    state.categoryDefinitions.push(item);
  }
  Object.assign(item, changes);
  state.isDemo = false;
  saveState();
  renderAll();
  renderCategoryManager();
}

document.getElementById("categoryCreateForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("newCategoryName");
  const label = input.value.trim();
  if (!label) return;
  if (Object.values(CATEGORIES).some((item) => fold(item.label) === fold(label))) {
    showToast("Diese Kategorie gibt es bereits. Du kannst sie unten wiederherstellen.");
    return;
  }
  updateCategory(uid("cat"), { label });
  input.value = "";
  input.focus();
  showToast("Kategorie erstellt – in allen Ansichten verfügbar.");
});
document.getElementById("categoryManagerList").addEventListener("click", (event) => {
  const save = event.target.closest("[data-category-save]");
  const archive = event.target.closest("[data-category-archive]");
  if (save) {
    const input = save.closest("li").querySelector("input");
    const label = input.value.trim();
    if (!label) { input.focus(); return; }
    updateCategory(save.dataset.categorySave, { label });
    showToast("Kategorie umbenannt. Alle Zuordnungen bleiben erhalten.");
  }
  if (archive) {
    const id = archive.dataset.categoryArchive;
    if (id === "sonstiges") return;
    updateCategory(id, { archived: !CATEGORIES[id].archived });
    showToast("Kategorie aktualisiert. Bestehende Zuordnungen bleiben erhalten.");
  }
});

/**
 * Titles of the rows the user can currently see: the task filter hides rows,
 * so a filtered list copies only its matches. `scope` is the whole detail or
 * one task group ("Eingeplant", "Noch ohne Tag", "Erledigt").
 */
function visibleTaskTitles(scope) {
  return [...scope.querySelectorAll("[data-row-task]")]
    .filter((row) => !row.hidden)
    .map((row) => taskById(row.dataset.rowTask))
    .filter(Boolean)
    .map((task) => task.title.replace(/[\r\n]+/g, " "));
}

async function copyTitles(titles, label) {
  const text = titles.join("\n");
  if (!titles.length) {
    showToast("Keine sichtbaren Aufgaben zum Kopieren.");
    return;
  }
  try {
    if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
    await navigator.clipboard.writeText(text);
    showToast(`${titles.length} ${plural(titles.length, "Aufgabentitel", "Aufgabentitel")} kopiert${label ? ` (${label})` : ""}.`);
  } catch (error) {
    // Native webviews and denied browser permissions still allow a manual copy.
    const dialog = document.getElementById("copyTitlesDialog");
    const output = document.getElementById("copyTitlesText");
    output.value = text;
    dialog.showModal();
    output.focus();
    output.select();
  }
}

document.addEventListener("click", (event) => {
  const groupButton = event.target.closest("[data-copy-group]");
  if (groupButton) {
    // The button sits in <summary>: copying must not fold the group.
    event.preventDefault();
    event.stopPropagation();
    const group = groupButton.closest("[data-task-group]");
    if (!group) return;
    const label = group.querySelector(".task-group-label")?.textContent || "";
    const filtered = Boolean(group.closest(".atlas-card")?.querySelector("[data-parent-task-filter]")?.value.trim());
    copyTitles(visibleTaskTitles(group), filtered ? `${label}, gefiltert` : label);
    return;
  }
  const button = event.target.closest("[data-copy-titles]");
  if (!button) return;
  const card = button.closest(".atlas-card");
  if (!card) return;
  const filtered = Boolean(card.querySelector("[data-parent-task-filter]")?.value.trim());
  copyTitles(visibleTaskTitles(card), filtered ? "gefiltert" : "");
});

function populateCategorySelect() {
  dom.taskCategory.innerHTML = Object.entries(CATEGORIES)
    .map(([key, category]) => `<option value="${key}" ${category.archived ? "disabled" : ""}>${escapeHtml(category.label)}${category.archived ? " (archiviert)" : ""}</option>`)
    .join("");
}

function defaultDayForNewTask() {
  if (ui.view === "day") return isoDate(ui.anchor);
  const days = weekDays();
  const today = isoDate(new Date());
  return days.some((day) => isoDate(day) === today) ? today : isoDate(days[0]);
}

/**
 * The chips show the displayed week. A task can live on any other date
 * (an overdue task from last week, a trip next month): the date field
 * keeps that date visible and lets the user pick any day.
 */
function renderDayPicker(selectedDay) {
  const today = isoDate(new Date());
  if (dom.taskDayInput) dom.taskDayInput.value = selectedDay || "";
  renderDayOrigin();
  dom.dayPicker.innerHTML = weekDays().map((day) => {
    const dayKey = isoDate(day);
    const isSelected = dayKey === selectedDay;
    return `
      <button
        type="button"
        class="day-choice ${isSelected ? "is-selected" : ""} ${dayKey === today ? "is-today" : ""}"
        data-modal-day="${dayKey}"
        aria-pressed="${isSelected}"
        aria-label="${formatDayLong(day)}"
      >
        <span>${WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}</span>
        <strong>${day.getDate()}</strong>
      </button>
    `;
  }).join("");
}

/** Hint under the day picker for an open task whose day already passed. */
function renderDayOrigin() {
  if (!dom.taskDayOrigin) return;
  const task = ui.editingId ? taskById(ui.editingId) : null;
  const today = isoDate(new Date());
  const overdue = Boolean(task && !task.seriesId && !task.repeat && isOpen(task) && isISODate(task.day) && task.day < today && isISODate(ui.modalDay));
  dom.taskDayOrigin.hidden = !overdue;
  if (!overdue) return;
  const moved = ui.modalDay !== task.day;
  dom.taskDayOrigin.textContent = moved
    ? `Liegen geblieben seit ${formatDayLong(parseISODate(task.day))} – wird auf ${formatDayLong(parseISODate(ui.modalDay))} gelegt.`
    : `Liegen geblieben seit ${formatDayLong(parseISODate(task.day))}. Wähle einen neuen Tag, um sie neu zu planen.`;
}

function selectedScheduleMode() {
  if (!dom.taskScheduleMode) return "scheduled";
  const checked = dom.taskScheduleMode.querySelector("input[name='scheduleMode']:checked");
  return checked ? checked.value : "scheduled";
}

function hasTaskParentSelection() {
  return Boolean((dom.taskGoal && dom.taskGoal.value) || (dom.taskIdea && dom.taskIdea.value) || ui.fromIdeaId);
}

function syncTaskScheduleControls() {
  if (!dom.taskScheduleWrap || !dom.taskScheduleMode) return;
  const canUnschedule = ui.editScope !== "occurrence" && (hasTaskParentSelection() || ui.modalDay === null);
  dom.taskScheduleWrap.hidden = !canUnschedule;
  if (!canUnschedule && selectedScheduleMode() === "unscheduled") {
    const scheduledRadio = dom.taskScheduleMode.querySelector("input[value='scheduled']");
    if (scheduledRadio) scheduledRadio.checked = true;
  }
  const scheduled = selectedScheduleMode() === "scheduled";
  if (dom.taskDayDetails) dom.taskDayDetails.hidden = !scheduled;
  if (dom.taskTimingField) dom.taskTimingField.hidden = !scheduled;
  if (dom.taskRepeatField) dom.taskRepeatField.hidden = !scheduled;
  if (dom.taskScheduleHint) {
    dom.taskScheduleHint.hidden = !canUnschedule;
    dom.taskScheduleHint.textContent = scheduled
      ? "Diese Aufgabe erscheint am gewählten Tag in Wochenplan und Kalender und zählt zur Tagesauslastung."
      : "Bleibt beim Ziel oder der Idee. Kein Kalendereintrag, keine Tagesauslastung – du planst sie später bewusst ein.";
  }
  if (!scheduled) {
    ui.modalDay = null;
    if (dom.taskRepeat && dom.taskRepeat.value !== "none") {
      dom.taskRepeat.value = "none";
      syncRepeatForm();
      syncDeadlineField();
    }
    const flexibleInput = dom.taskTiming && dom.taskTiming.querySelector("input[value='flexible']");
    if (flexibleInput && !flexibleInput.checked) {
      flexibleInput.checked = true;
      syncTiming();
    }
    renderTaskDialogImpact();
  } else {
    if (!isISODate(ui.modalDay)) {
      ui.modalDay = defaultDayForNewTask();
    }
    renderDayPicker(ui.modalDay);
    if (dom.taskDayInput) dom.taskDayInput.value = ui.modalDay;
    renderDayOrigin();
    renderTaskDialogImpact();
  }
}

function setScheduleMode(mode) {
  if (!dom.taskScheduleMode) return;
  const target = mode === "unscheduled" ? "unscheduled" : "scheduled";
  dom.taskScheduleMode.querySelectorAll("input[name='scheduleMode']").forEach((input) => {
    input.checked = input.value === target;
  });
  syncTaskScheduleControls();
}

function setModalDay(dayKey) {
  if (!isISODate(dayKey)) return;
  ui.modalDay = dayKey;
  dom.dayPicker.querySelectorAll(".day-choice").forEach((choice) => {
    const active = choice.dataset.modalDay === dayKey;
    choice.classList.toggle("is-selected", active);
    choice.setAttribute("aria-pressed", String(active));
  });
  if (dom.taskDayInput && dom.taskDayInput.value !== dayKey) dom.taskDayInput.value = dayKey;
  renderDayOrigin();
  if (dom.taskRepeat && dom.taskRepeat.value !== "none") renderRepeatNote();
  renderTaskDialogImpact();
}

function openTaskDialog(taskId = null, day = null, options = {}) {
  const task = taskId ? taskById(taskId) : null;
  if (taskId && !task) return;

  const cloning = Boolean(options.clone && task);
  const series = taskSeries(task);
  const fromIdea = !task && options.fromIdea ? ideaById(options.fromIdea) : null;
  const fromIdeaTask = !task && options.fromIdeaTask ? ideaById(options.fromIdeaTask) : null;
  const fromGoal = !task && options.fromGoal ? goalById(options.fromGoal) : null;
  ui.fromIdeaId = fromIdea ? fromIdea.id : null;
  ui.fromIdeaTaskId = fromIdeaTask ? fromIdeaTask.id : null;
  ui.editingId = cloning ? null : (task ? task.id : null);
  ui.cloneMode = cloning;
  ui.editScope = task && task.seriesId && !cloning ? (options.scope || "occurrence") : null;
  const hasExplicitDay = isISODate(day);
  const initialDay = hasExplicitDay
    ? day
    : (cloning || ui.editScope === "occurrence"
      ? task.day
      : (series ? (options.focusDay && !series.day ? defaultDayForNewTask() : series.day) : defaultDayForNewTask()));
  ui.modalDay = initialDay || null;
  dom.taskForm.reset();
  dom.taskTitle.setCustomValidity("");
  dom.taskTitle.classList.remove("is-invalid");
  dom.taskEstimateCustom.setCustomValidity("");
  dom.repeatWindowEnd.setCustomValidity("");

  const isSeries = Boolean(series && series.repeat && !cloning);
  dom.taskDialogKicker.textContent = cloning ? "Aufgabe duplizieren" : (isSeries ? "Wiederkehrende Aufgabe" : (task ? "Aufgabe bearbeiten" : "Neue Aufgabe"));
  dom.taskDialogHeading.textContent = cloning ? "Kopie anlegen"
    : (ui.editScope === "occurrence" ? "Termin anpassen"
      : (isSeries ? "Serie anpassen" : (task ? "Aufgabe anpassen" : "Was steht an?")));
  dom.saveTaskBtn.textContent = cloning ? "Kopie speichern" : (task ? "Änderungen speichern" : "Aufgabe speichern");
  dom.deleteTaskBtn.hidden = !task || cloning;
  dom.deleteTaskLabel.textContent = isSeries ? "Serie löschen" : "Löschen";
  dom.duplicateTaskBtn.hidden = !task || cloning;
  dom.completeTaskBtn.hidden = !task || cloning || isCancelled(task);
  cancelTaskBtn.hidden = !task || cloning || isSeries || task.done;
  if (task && !cloning && isCancelled(task)) {
    dom.taskDialogKicker.textContent = task.seriesId ? "Termin storniert"
      : `Storniert am ${new Date(task.cancelledAt).toLocaleDateString("de-DE")}`;
  }
  configureCancelButton(cancelTaskBtn, task);

  // A single occurrence shows its own values; the series scope shows the series.
  const source = ui.editScope === "occurrence" || cloning ? task : series;
  setIconPicker("task", (source || fromGoal || fromIdeaTask || fromIdea)?.icon, ui.editScope === "occurrence");
  dom.taskTitle.value = source ? source.title : "";
  dom.taskNotes.value = source ? source.notes : "";
  if (dom.taskNextStep) dom.taskNextStep.value = source && source.nextStep ? source.nextStep : "";
  dom.taskCategory.value = source ? source.category : (CATEGORIES.arbeit.archived ? "sonstiges" : "arbeit");
  dom.taskPriority.value = source ? source.priority : "normal";
  const estimate = source ? source.estimate : 30;
  const hasPresetEstimate = Array.from(dom.taskEstimate.options)
    .some((option) => option.value === String(estimate));
  dom.taskEstimate.value = hasPresetEstimate ? String(estimate) : "custom";
  dom.taskEstimateCustom.value = hasPresetEstimate ? "" : String(estimate);
  dom.taskEstimateCustom.hidden = dom.taskEstimate.value !== "custom";
  dom.taskEstimateCustom.required = dom.taskEstimate.value === "custom";
  dom.completeTaskBtn.textContent = task && task.done ? "Wieder öffnen" : "Als erledigt markieren";
  fillRepeatForm(!cloning && series && series.repeat ? series : null, ui.modalDay || defaultDayForNewTask());
  populateTaskGoalSelect(fromGoal ? fromGoal.id : (source ? source.goalId : null));
  populateTaskIdeaSelect(fromIdeaTask ? fromIdeaTask.id : (fromIdea ? fromIdea.id : (source ? source.ideaId : null)));
  if (dom.taskGoalField) dom.taskGoalField.hidden = ui.editScope === "occurrence";
  if (dom.taskIdeaField) dom.taskIdeaField.hidden = ui.editScope === "occurrence";
  if (fromGoal) {
    const draft = taskDraftFromGoal(fromGoal);
    if (draft.category && !CATEGORIES[draft.category]?.archived) dom.taskCategory.value = draft.category;
    if (dom.taskGoal) dom.taskGoal.value = draft.goalId;
    dom.taskDialogKicker.textContent = `Aufgabe zu Ziel: ${fromGoal.title}`;
  }
  if (fromIdeaTask) {
    if (fromIdeaTask.category && !CATEGORIES[fromIdeaTask.category]?.archived) dom.taskCategory.value = fromIdeaTask.category;
    if (dom.taskIdea) dom.taskIdea.value = fromIdeaTask.id;
    dom.taskDialogKicker.textContent = `Aufgabe zu Idee: ${fromIdeaTask.title}`;
  }
  if (fromIdea) {
    // Everything the idea knows carries over; day, time and priority are chosen now.
    const draft = taskDraftFromIdea(fromIdea);
    dom.taskTitle.value = draft.title;
    dom.taskNotes.value = draft.notes;
    if (draft.category && !CATEGORIES[draft.category]?.archived) dom.taskCategory.value = draft.category;
    if (dom.taskIdea) dom.taskIdea.value = draft.ideaId;
    dom.taskDialogKicker.textContent = "Idee planen";
    dom.taskDialogHeading.textContent = "Aus der Idee wird eine Aufgabe";
    dom.saveTaskBtn.textContent = "Als Aufgabe speichern";
  }
  fillTiming(options.time !== undefined ? options.time : (source ? source.time : null), task);
  fillDeadline(source && !isSeries && ui.editScope !== "occurrence" ? source : null, cloning);
  renderScope(task);
  setScheduleMode(!task && (fromGoal || fromIdeaTask || fromIdea) ? "unscheduled" : (ui.modalDay ? "scheduled" : "unscheduled"));
  updateEstimateHint();
  resetTimeEntryForm(task);
  renderTimeLog();
  if (options.logTime && task && !dom.timeEntryDuration.value) {
    dom.timeEntryDuration.value = String(task.estimate);
  }

  captureDialogBase(task, cloning);
  if (!dom.taskDialog.open) dom.taskDialog.showModal();
  document.body.classList.add("modal-open");
  // Focus synchronously after showModal(): a delayed timeout can steal focus
  // back to #taskTitle while the user (or a fast test) is already typing in
  // another field such as #timeEntryDuration.
  if (options.logTime && !dom.timeLog.hidden) {
    dom.timeLog.scrollIntoView({ block: "nearest" });
    dom.timeEntryDuration.focus();
    dom.timeEntryDuration.select();
  } else if (options.focusDay && dom.taskDayInput && !dom.taskDayDetails.hidden) {
    dom.taskDayInput.focus();
  } else if (options.focusEstimate) {
    dom.taskEstimate.focus();
  } else if (options.focusDeadline && !dom.deadlineField.hidden) {
    dom.taskDeadline.focus();
  } else {
    dom.taskTitle.focus();
    if (task) dom.taskTitle.select();
  }
}

/* --------------------------------------------------------------------------
   Time binding in the task dialog: flexible or a fixed start time
   -------------------------------------------------------------------------- */

function selectedTiming() {
  const checked = dom.taskTiming.querySelector("input[name='timing']:checked");
  return checked ? checked.value : "flexible";
}

function fillTiming(time, task = null) {
  const fixed = isClockTime(time);
  dom.taskTiming.querySelectorAll("input[name='timing']").forEach((input) => {
    input.checked = input.value === (fixed ? "fixed" : "flexible");
  });
  dom.taskTime.value = fixed ? time : "";
  dom.taskTime.setCustomValidity("");
  // One occurrence of a fixed series can get another time, but stays fixed.
  const flexibleInput = dom.taskTiming.querySelector("input[value='flexible']");
  const series = task && task.seriesId ? taskSeries(task) : null;
  const locked = Boolean(ui.editScope === "occurrence" && series && isClockTime(series.time));
  flexibleInput.disabled = locked;
  flexibleInput.closest("label").title = locked ? "Die Serie hat eine feste Uhrzeit – ändere „Ganze Serie“, um sie flexibel zu machen." : "";
  syncTiming();
}

function syncTiming() {
  const fixed = selectedTiming() === "fixed";
  dom.timingTimeWrap.hidden = !fixed;
  if (fixed && !dom.taskTime.value) dom.taskTime.value = "09:00";
  const minutes = selectedEstimateMinutes();
  const start = timeToMinutes(dom.taskTime.value);
  if (fixed && start !== null && Number.isInteger(minutes) && minutes > 0) {
    dom.timingHint.textContent = `Fester Termin ${timeRangeLabel({ time: dom.taskTime.value, estimate: minutes })} – steht zu dieser Zeit im Kalender, egal welche Priorität.`;
  } else if (fixed) {
    dom.timingHint.textContent = "Fester Termin – steht zu dieser Zeit im Kalender, egal welche Priorität.";
  } else {
    dom.timingHint.textContent = "Flexibel: irgendwann an diesem Tag. Die Priorität sagt, wie wichtig – nicht wann.";
  }
  renderTaskDialogImpact();
}

