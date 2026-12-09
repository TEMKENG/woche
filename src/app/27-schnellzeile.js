/* --------------------------------------------------------------------------
   Schnellzeile: one sentence becomes a task (see quick-entry.js)
   -------------------------------------------------------------------------- */

const quickEntries = Array.from(document.querySelectorAll("[data-quick-entry]")).map((root) => ({
  view: root.dataset.quickEntry,
  root,
  input: root.querySelector(".quick-entry-input"),
  chips: root.querySelector(".quick-entry-chips"),
  override: null,
}));

function quickIndex() {
  if (!quickCategoryIndex) quickCategoryIndex = buildCategoryIndex(state.isDemo ? [] : state.tasks);
  return quickCategoryIndex;
}

/** Without a day in the sentence: the selected day, or today / Monday of the shown week. */
function quickBaseDay(view) {
  if (view === "day") return isoDate(ui.anchor);
  const days = weekDays().map(isoDate);
  const today = isoDate(new Date());
  return days.includes(today) ? today : days[0];
}

function quickDraft(entry) {
  const draft = parseQuickEntry(entry.input.value, {
    todayKey: isoDate(new Date()),
    baseDay: quickBaseDay(entry.view),
    categoryIndex: quickIndex(),
  });
  if (entry.override && draft.categorySource !== "tag") {
    draft.category = entry.override;
    draft.categorySource = "chosen";
  }
  return draft;
}

function renderQuickChips(entry) {
  const value = entry.input.value.trim();
  entry.chips.hidden = !value;
  entry.root.classList.toggle("is-active", Boolean(value));
  if (!value) {
    entry.chips.innerHTML = "";
    return;
  }

  const draft = quickDraft(entry);
  const category = CATEGORIES[draft.category] || CATEGORIES.sonstiges;
  const options = Object.entries(CATEGORIES)
    .map(([key, item]) => `<option value="${key}" ${item.archived ? "disabled" : ""} ${key === draft.category ? "selected" : ""}>${escapeHtml(item.label)}</option>`)
    .join("");
  const categoryNote = { learned: "vorgeschlagen", default: "Standard", chosen: "gewählt", tag: "" }[draft.categorySource];

  entry.chips.innerHTML = `
    <span class="qe-chip ${draft.dayExplicit ? "" : "is-default"}" data-qe="day">
      <svg class="icon" aria-hidden="true"><use href="#i-calendar"/></svg>${formatDayShort(parseISODate(draft.day))}
    </span>
    <span class="qe-chip ${draft.estimateExplicit ? "" : "is-default"}" data-qe="estimate">
      <svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${draft.estimateExplicit ? "" : "~"}${formatDuration(draft.estimate * 60, "short")}${draft.estimateExplicit ? "" : " · Standard"}
    </span>
    <label class="qe-chip qe-chip-select ${draft.categorySource === "default" ? "is-default" : ""}" style="--cat:${category.color}" data-qe="category">
      <i aria-hidden="true"></i>
      <span class="sr-only">Kategorie</span>
      <select data-quick-category aria-label="Kategorie${categoryNote ? ` (${categoryNote})` : ""}">${options}</select>
      ${categoryNote ? `<small>${categoryNote}</small>` : ""}
    </label>
    ${draft.time ? `<span class="qe-chip is-time" data-qe="time"><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>${escapeHtml(timeRangeLabel(draft))} fest</span>` : ""}
    ${draft.priority === "high" ? '<span class="qe-chip is-priority" data-qe="priority">! Hoch</span>' : ""}
    ${draft.deadline ? `<span class="qe-chip" data-qe="deadline">Frist ${escapeHtml(formatDayShort(parseISODate(draft.deadline)))}</span>` : ""}
    ${draft.valid ? "" : '<span class="qe-hint is-error">Es fehlt noch ein Titel.</span>'}
    ${draft.hints.map((hint) => `<span class="qe-hint">${escapeHtml(hint)}</span>`).join("")}
  `;
}

function resetQuickEntry(entry) {
  entry.input.value = "";
  entry.override = null;
  renderQuickChips(entry);
}

function newTaskFromDraft(draft) {
  return {
    id: uid("task"),
    title: draft.title,
    notes: "",
    day: draft.day,
    category: draft.category,
    priority: draft.priority,
    estimate: draft.estimate,
    time: draft.time || null,
    repeat: null,
    deadline: draft.deadline && draft.deadline >= draft.day ? draft.deadline : null,
    spent: 0,
    done: false,
    completedAt: null,
    createdAt: Date.now(),
  };
}

function saveQuickEntry(entry) {
  const draft = quickDraft(entry);
  if (!draft.valid) {
    renderQuickChips(entry);
    dom.quickEntryStatus.textContent = "Es fehlt noch ein Titel.";
    return;
  }

  const task = newTaskFromDraft(draft);
  state.tasks.push(task);
  if (!state.focusTaskId) state.focusTaskId = task.id;
  state.isDemo = false;
  saveState();
  renderAll();
  resetQuickEntry(entry);
  entry.input.focus();

  const when = formatDayShort(parseISODate(task.day));
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  dom.quickEntryStatus.textContent = `„${task.title}“ geplant: ${when}, ${formatDuration(task.estimate * 60, "short")}, ${category.label}.`;

  const visible = entry.view === "day"
    ? task.day === isoDate(ui.anchor)
    : weekDays().some((day) => isoDate(day) === task.day);
  if (!visible) {
    showToast(`„${task.title}“ für ${when} geplant.`, {
      label: "Anzeigen",
      duration: 6000,
      action: () => selectDay(task.day),
    });
  } else {
    showToast(`„${task.title}“ geplant.`);
  }
}

/** Ctrl+Enter: continue in the full dialog with everything already recognised. */
function openQuickInDialog(entry) {
  const draft = quickDraft(entry);
  if (!weekDays().some((day) => isoDate(day) === draft.day)) {
    ui.anchor = parseISODate(draft.day);
    renderAll();
  }
  openTaskDialog(null, draft.day, { time: draft.time || null });
  dom.taskTitle.value = draft.title;
  dom.taskCategory.value = draft.category;
  dom.taskPriority.value = draft.priority;
  const preset = Array.from(dom.taskEstimate.options).some((option) => option.value === String(draft.estimate));
  dom.taskEstimate.value = preset ? String(draft.estimate) : "custom";
  dom.taskEstimateCustom.value = preset ? "" : String(draft.estimate);
  dom.taskEstimateCustom.hidden = preset;
  dom.taskEstimateCustom.required = !preset;
  updateEstimateHint();
  resetQuickEntry(entry);
}

function focusQuickEntry() {
  if (ui.view === "review") switchView("week");
  const entry = quickEntries.find((item) => item.view === ui.view);
  if (!entry) return;
  entry.input.focus();
  entry.input.scrollIntoView({ block: "nearest" });
}

quickEntries.forEach((entry) => {
  entry.input.addEventListener("input", () => renderQuickChips(entry));
  entry.input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      openQuickInDialog(entry);
    } else if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      saveQuickEntry(entry);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (entry.input.value) resetQuickEntry(entry);
      else entry.input.blur();
    }
  });
  entry.chips.addEventListener("change", (event) => {
    if (!event.target.matches("[data-quick-category]")) return;
    entry.override = event.target.value;
    renderQuickChips(entry);
    entry.input.focus();
  });
});

