/* --------------------------------------------------------------------------
   Render helpers
   -------------------------------------------------------------------------- */

function updateDocumentTitle() {
  if (state.activeTimer) {
    const task = taskById(state.activeTimer.taskId);
    if (task) {
      document.title = `${formatClock(getTaskSeconds(task))} · ${task.title} — woche.`;
      return;
    }
  }
  if (ui.view === "review") {
    document.title = `Rückblick · ${dom.weekRange.textContent} — woche.`;
    return;
  }
  if (ui.view === "day") {
    document.title = `${formatDayLong(ui.anchor)} — woche.`;
    return;
  }
  if (ui.view === "calendar") {
    document.title = `Kalender · ${dom.calendarLabel ? dom.calendarLabel.textContent : ""} — woche.`;
    return;
  }
  if (ui.view === "ideas") {
    document.title = "Ideen — woche.";
    return;
  }
  document.title = "woche. — Dein Wochen-Tracker";
}

function updateLiveUI() {
  if (!state.activeTimer) return;
  const task = taskById(state.activeTimer.taskId);
  if (!task) {
    state.activeTimer = null;
    saveState();
    renderAll();
    return;
  }

  const seconds = getTaskSeconds(task);
  const percent = task.estimate > 0 ? (seconds / (task.estimate * 60)) * 100 : 0;
  dom.focusPanel.classList.add("is-running");
  syncOvertime(task, percent);
  dom.focusClock.textContent = formatClock(seconds);
  dom.focusProgressText.textContent = `${Math.floor(seconds / 60)} von ${task.estimate} Min`;
  dom.focusProgressPct.textContent = `${Math.round(percent)} %`;
  dom.focusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  dom.focusMetric.textContent = formatDuration(weekFocusSeconds(), "short");

  // The day view's focus panel and list tick as well.
  const dayTask = dom.dayView.hidden ? null : getFocusTask();
  if (dayTask && dayTask.id === task.id) {
    dom.dayFocusClock.textContent = formatClock(seconds);
    dom.dayFocusProgressText.textContent = `${Math.floor(seconds / 60)} von ${task.estimate} Min`;
    dom.dayFocusProgressPct.textContent = `${Math.round(percent)} %`;
    dom.dayFocusProgressFill.style.width = `${clamp(percent, 0, 100)}%`;
  }
  dom.dayTaskList.querySelectorAll("[data-day-elapsed]").forEach((element) => {
    if (element.getAttribute("data-day-elapsed") === task.id) element.textContent = formatTracked(seconds);
  });

  const liveElapsed = dom.board.querySelectorAll("[data-task-elapsed]");
  liveElapsed.forEach((element) => {
    if (element.getAttribute("data-task-elapsed") === task.id) {
      element.textContent = formatTracked(seconds);
      element.classList.add("is-live");
    }
  });

  if (dom.completeTaskDialog && dom.completeTaskDialog.open) {
    updateCompleteDialogTimerStatus();
  }

  document.title = `${formatClock(seconds)} · ${task.title} — woche.`;
}

/** Marks both focus panels once the running task exceeds its estimate. Display only. */
function syncOvertime(task, percent) {
  const overtime = Boolean(task && state.activeTimer && state.activeTimer.taskId === task.id && percent >= 100);
  dom.focusPanel.classList.toggle("is-overtime", overtime);
  dom.dayFocusPanel.classList.toggle("is-overtime", overtime);
  if (!task || !state.activeTimer) {
    ui.overtimeNotifiedFor = null;
    return;
  }
  // Only announce a crossing witnessed in this session, never on reload.
  if (!overtime) {
    ui.overtimeNotifiedFor = `below:${task.id}`;
  } else if (ui.overtimeNotifiedFor === `below:${task.id}`) {
    ui.overtimeNotifiedFor = task.id;
    showToast(`Geschätzte Zeit für „${task.title}“ erreicht.`, {
      label: "Erledigt",
      duration: 8000,
      action: () => {
        const current = taskById(task.id);
        if (current && isOpen(current)) requestTaskCompletion(current);
      },
    });
  }
}

const FIELD_LABELS = {
  icon: "Icon",
  title: "Titel",
  notes: "Notiz",
  day: "Tag",
  category: "Kategorie",
  priority: "Priorität",
  estimate: "Dauer",
  time: "Uhrzeit",
  deadline: "Frist",
  goalId: "Ziel",
  ideaId: "Idee",
  repeat: "Wiederholung",
  done: "Erledigt-Status",
  archived: "Archiv-Status",
  seconds: "Dauer",
  note: "Notiz",
  date: "Tag",
};

const COLLECTION_NOUNS = { tasks: "Aufgabe", sessions: "Zeitbuchung", ideas: "Idee", categoryDefinitions: "Kategorie" };

function recordTitle(record) {
  return record && (record.title || record.note) ? `„${record.title || record.note}“` : "Ein Eintrag";
}

/** Brings a record back that another tab or browser deleted, on explicit request only. */
function restoreDeletedRecord(collection, record) {
  const list = state[collection];
  if (!Array.isArray(list) || list.some((item) => item.id === record.id)) return;
  list.push(markRestored(clone(record), Date.now()));
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`${recordTitle(record)} ist wiederhergestellt.`);
}

/**
 * Tells the user about merges that cost them something: a field another tab
 * changed at the same time (the newer value wins), or a record deleted
 * elsewhere after it was changed here (the deletion wins, restoring is offered).
 */
function reportMergeConflicts(conflicts) {
  if (!conflicts || !conflicts.length) return;
  const deleted = conflicts.find((conflict) => conflict.deleted);
  if (deleted) {
    const noun = COLLECTION_NOUNS[deleted.collection] || "Eintrag";
    showToast(`${recordTitle(deleted.record)} (${noun}) wurde an anderer Stelle gelöscht. Deine Änderung daran ist nicht gespeichert.`, {
      label: "Wiederherstellen",
      duration: 10000,
      action: () => restoreDeletedRecord(deleted.collection, deleted.record),
    });
    return;
  }
  const lost = conflicts.filter((conflict) => conflict.keptSide === "remote");
  if (!lost.length) return;
  const fields = [...new Set(lost.map((conflict) => FIELD_LABELS[conflict.field] || conflict.field))].join(", ");
  showToast(`Gleichzeitig an anderer Stelle geändert (${fields}): Die neuere Fassung gilt.`, { duration: 8000 });
}

/**
 * The toast is a manual popover: showing it again moves it into the top layer
 * above any open modal (e.g. the Zielcockpit), so "Rückgängig" stays clickable.
 */
function raiseToast() {
  // A modal dialog makes everything outside it inert, top layer included:
  // the toast therefore moves into the topmost open dialog while one is open.
  const host = topOpenDialog() || document.body;
  if (dom.toast.parentElement !== host) host.appendChild(dom.toast);
  if (typeof dom.toast.showPopover !== "function") return;
  try {
    if (dom.toast.matches(":popover-open")) dom.toast.hidePopover();
    dom.toast.showPopover();
  } catch {
    // Older webviews without popover support keep the plain fixed toast.
  }
}

// When the dialog that hosts the toast closes, the toast returns to the page.
document.addEventListener("close", (event) => {
  if (!dom.toast || !(event.target instanceof HTMLDialogElement) || !event.target.contains(dom.toast)) return;
  const visible = dom.toast.classList.contains("is-visible");
  (topOpenDialog() || document.body).appendChild(dom.toast);
  if (visible) raiseToast();
}, true);

function showToast(message, options = {}) {
  if (!dom.toast) return;
  window.clearTimeout(toastTimer);
  dom.toast.textContent = "";

  const text = document.createElement("span");
  text.textContent = message;
  dom.toast.appendChild(text);

  if (options.action && options.label) {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "toast-action";
    action.textContent = options.label;
    action.addEventListener("click", () => {
      dom.toast.classList.remove("is-visible");
      window.clearTimeout(toastTimer);
      options.action();
    });
    dom.toast.appendChild(action);
  }

  const duration = options.duration || (options.action ? 6000 : 2800);
  dom.toast.style.setProperty("--toast-duration", `${duration}ms`);
  // Restart the draining undo line for every new toast.
  dom.toast.classList.remove("has-action");
  void dom.toast.offsetWidth;
  dom.toast.classList.toggle("has-action", Boolean(options.action));
  raiseToast();
  dom.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove("is-visible");
  }, duration);
}

function celebrateAt(event, task) {
  if (reducedMotion.matches) return;

  let x = window.innerWidth / 2;
  let y = 100;

  if (event && typeof event.clientX === "number" && (event.clientX || event.clientY)) {
    x = event.clientX;
    y = event.clientY;
  } else if (event && event.currentTarget && event.currentTarget.getBoundingClientRect) {
    const rect = event.currentTarget.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }

  const palette = [
    (CATEGORIES[task && task.category] || CATEGORIES.sonstiges).color,
    "#1d1c18",
    "#d8f26b",
    "#e86c4b",
  ];

  for (let index = 0; index < 12; index += 1) {
    const piece = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const distance = 24 + Math.random() * 42;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 12;
    const rotation = (Math.random() * 220) - 110;
    piece.style.cssText = `position:fixed;z-index:300;left:${x}px;top:${y}px;width:${3 + Math.random() * 4}px;height:${6 + Math.random() * 7}px;border-radius:2px;pointer-events:none;background:${palette[index % palette.length]};`;
    document.body.appendChild(piece);

    const animation = piece.animate([
      { transform: "translate(-50%, -50%) rotate(0deg) scale(1)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 30}px)) rotate(${rotation}deg) scale(.75)`, opacity: 0 },
    ], {
      duration: 520 + Math.random() * 380,
      easing: "cubic-bezier(.16,.72,.3,1)",
    });

    animation.onfinish = () => piece.remove();
  }
}

