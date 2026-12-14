/* --------------------------------------------------------------------------
   Zeiterfassung im Aufgabendialog (timer-independent bookings)
   -------------------------------------------------------------------------- */

const TIME_LOG_HINT = "Wird sofort gespeichert – unabhängig vom Timer und vom Status der Aufgabe.";

function timeLogTask() {
  return ui.editingId && !ui.cloneMode ? taskById(ui.editingId) : null;
}

/** Work on a past task most likely happened on its day; otherwise today. */
function defaultEntryDate(task) {
  const today = isoDate(new Date());
  return task && isISODate(task.day) && task.day < today ? task.day : today;
}

function setTimeLogMessage(text, isError = false) {
  dom.timeEntryHint.textContent = text;
  dom.timeEntryHint.classList.toggle("is-error", isError);
  dom.timeEntryDuration.setAttribute("aria-invalid", String(isError));
}

function resetTimeEntryForm(task = timeLogTask()) {
  ui.editingEntryId = null;
  dom.timeEntryDuration.value = "";
  dom.timeEntryNote.value = "";
  dom.timeEntryDate.max = isoDate(new Date());
  dom.timeEntryDate.value = defaultEntryDate(task);
  dom.timeEntrySaveLabel.textContent = "Zeit eintragen";
  dom.timeEntryCancel.hidden = true;
  setTimeLogMessage(TIME_LOG_HINT);
}

function formatEntryDurationInput(seconds) {
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}` : String(minutes);
}

function sortedEntries(taskId) {
  return entriesForTask(state.sessions, taskId)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || (Date.parse(b.endedAt) || 0) - (Date.parse(a.endedAt) || 0));
}

function renderTimeLog() {
  const task = timeLogTask();
  dom.timeLog.hidden = !task;
  document.getElementById("timeLogForm").hidden = isCancelled(task);
  if (!task) return;

  const entries = sortedEntries(task.id);
  const running = Boolean(state.activeTimer && state.activeTimer.taskId === task.id);
  const total = sumSeconds(entries);
  dom.timeLogTotal.textContent = `${total > 0 ? formatTracked(total) : "0 Min"}${running ? " · Timer läuft" : ""}`;
  dom.timeEntryEstimate.textContent = `wie geschätzt (${formatDuration(task.estimate * 60, "short")})`;
  dom.timeEntryEstimate.dataset.minutes = String(task.estimate);

  if (!entries.length) {
    dom.timeLogList.innerHTML = `<li class="time-log-empty">${task.done
      ? "Erledigt, aber noch ohne Zeit. Trag ein, wie lange es wirklich gedauert hat."
      : "Noch keine Zeit gebucht. Starte den Timer oder trag gearbeitete Zeit hier ein."}</li>`;
    return;
  }

  dom.timeLogList.innerHTML = entries.map((entry) => {
    const manual = entry.source === "manual";
    const day = formatDayShort(parseISODate(entry.date));
    return `
      <li class="time-log-item ${ui.editingEntryId === entry.id ? "is-editing" : ""}">
        <span class="time-log-source ${manual ? "is-manual" : ""}">${manual ? "nachgetragen" : "Timer"}</span>
        <span class="time-log-when">${day}${entry.note ? `<small>${escapeHtml(entry.note)}</small>` : ""}</span>
        <strong class="time-log-duration-value">${formatTracked(entry.seconds)}</strong>
        <button type="button" class="time-log-action" data-edit-entry="${escapeHtml(entry.id)}" aria-label="Buchung vom ${day} bearbeiten" title="Bearbeiten">
          <svg class="icon" aria-hidden="true"><use href="#i-pen"/></svg>
        </button>
        <button type="button" class="time-log-action is-danger" data-delete-entry="${escapeHtml(entry.id)}" aria-label="Buchung vom ${day} löschen" title="Löschen">
          <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
        </button>
      </li>
    `;
  }).join("");
}

function afterBookingChange(task) {
  state.isDemo = false;
  syncTrackedTime(state);
  saveState();
  renderAll();
  resetTimeEntryForm(task ? taskById(task.id) : null);
  renderTimeLog();
}

function saveTimeEntry() {
  const task = timeLogTask();
  if (!task) return;
  const seconds = parseDuration(dom.timeEntryDuration.value);
  if (seconds === null) {
    setTimeLogMessage("Bitte gib die Dauer ein, z. B. 45 (Minuten), 1:30 oder 1,5 h.", true);
    dom.timeEntryDuration.focus();
    return;
  }

  const candidate = {
    taskId: task.id,
    date: dom.timeEntryDate.value,
    seconds,
    note: dom.timeEntryNote.value.trim(),
  };
  const error = validateManualEntry(candidate, state.sessions, {
    todayKey: isoDate(new Date()),
    ignoreId: ui.editingEntryId,
    timerRunningForTask: Boolean(state.activeTimer && state.activeTimer.taskId === task.id),
  });
  if (error) {
    setTimeLogMessage(error, true);
    dom.timeEntryDuration.focus();
    return;
  }

  let message;
  if (ui.editingEntryId) {
    const entry = state.sessions.find((item) => item.id === ui.editingEntryId);
    if (!entry) {
      resetTimeEntryForm(task);
      setTimeLogMessage("Diese Buchung gibt es nicht mehr.", true);
      return;
    }
    if (entry.date !== candidate.date) {
      entry.endedAt = parseISODate(candidate.date).toISOString();
    }
    entry.seconds = seconds;
    entry.date = candidate.date;
    entry.note = candidate.note;
    message = "Buchung korrigiert.";
  } else {
    state.sessions.push(createManualEntry({ ...candidate, makeId: () => uid("session") }));
    message = `${formatDuration(seconds, "long")} am ${formatDayShort(parseISODate(candidate.date))} gebucht.`;
  }

  afterBookingChange(task);
  // Feedback stays inside the dialog: a toast behind a modal is not reachable.
  setTimeLogMessage(message);
}

function editTimeEntry(entryId) {
  const entry = state.sessions.find((item) => item.id === entryId);
  if (!entry) return;
  ui.editingEntryId = entry.id;
  dom.timeEntryDuration.value = formatEntryDurationInput(entry.seconds);
  dom.timeEntryDate.value = entry.date;
  dom.timeEntryNote.value = entry.note || "";
  dom.timeEntrySaveLabel.textContent = "Änderung speichern";
  dom.timeEntryCancel.hidden = false;
  setTimeLogMessage(`Du korrigierst die Buchung vom ${formatDayShort(parseISODate(entry.date))}.`);
  renderTimeLog();
  dom.timeEntryDuration.focus();
  dom.timeEntryDuration.select();
}

function deleteTimeEntry(entryId) {
  const index = state.sessions.findIndex((item) => item.id === entryId);
  if (index < 0) return;
  const task = timeLogTask();
  const [removed] = state.sessions.splice(index, 1);
  afterBookingChange(task);
  ui.lastDeletedEntry = removed;
  // Undo lives next to the list: the modal dialog makes toasts unreachable.
  setTimeLogMessage(`Buchung über ${formatTracked(removed.seconds)} gelöscht.`);
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "log-time-link";
  undo.dataset.undoEntry = "true";
  undo.textContent = "Rückgängig";
  dom.timeEntryHint.append(" ", undo);
  undo.focus();
}

function undoDeleteTimeEntry() {
  const removed = ui.lastDeletedEntry;
  ui.lastDeletedEntry = null;
  if (!removed || state.sessions.some((item) => item.id === removed.id)) return;
  state.sessions.push(markRestored(removed, Date.now()));
  afterBookingChange(timeLogTask());
  setTimeLogMessage("Buchung wiederhergestellt.");
}

