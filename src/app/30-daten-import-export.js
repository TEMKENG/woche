/* --------------------------------------------------------------------------
   Data menu + import/export
   -------------------------------------------------------------------------- */

function setMenuOpen(open) {
  dom.dataMenu.hidden = !open;
  dom.menuBtn.setAttribute("aria-expanded", String(open));
}

function exportData() {
  const payload = {
    app: "woche",
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks: state.tasks,
    sessions: state.sessions,
    ideas: state.ideas,
    focusTaskId: state.focusTaskId,
    activeTimer: state.activeTimer,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `woche-${isoDate(startOfWeek(ui.anchor))}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  try {
    window.localStorage.setItem(BACKUP_EXPORTED_AT_KEY, String(Date.now()));
    window.localStorage.removeItem(BACKUP_REMINDER_AT_KEY);
  } catch (error) {
    console.warn("woche: Backup-Zeitpunkt konnte nicht gespeichert werden.", error);
  }
  showToast("Daten als JSON exportiert.");
}

function maybeShowBackupReminder() {
  if (!state.tasks.length || state.isDemo) return;

  const now = Date.now();
  let lastExportedAt;
  let lastReminderAt;
  try {
    lastExportedAt = Number(window.localStorage.getItem(BACKUP_EXPORTED_AT_KEY)) || 0;
    lastReminderAt = Number(window.localStorage.getItem(BACKUP_REMINDER_AT_KEY)) || 0;
  } catch (error) {
    console.warn("woche: Backup-Erinnerung konnte nicht geprüft werden.", error);
    return;
  }

  if (now - Math.max(lastExportedAt, lastReminderAt) < BACKUP_REMINDER_INTERVAL_MS) return;

  try {
    window.localStorage.setItem(BACKUP_REMINDER_AT_KEY, String(now));
  } catch (error) {
    console.warn("woche: Zeitpunkt der Backup-Erinnerung konnte nicht gespeichert werden.", error);
    return;
  }

  showToast("Zeit für dein Wochen-Backup.", {
    label: "Jetzt exportieren",
    duration: 8000,
    action: exportData,
  });
}

function showShutdownScreen() {
  if (document.querySelector(".shutdown-screen")) return;
  document.body.classList.add("is-shut-down");

  const overlay = document.createElement("div");
  overlay.className = "shutdown-screen";
  overlay.innerHTML = `
    <div class="shutdown-card">
      <div class="shutdown-brand">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
        <span>woche<span class="brand-dot">.</span></span>
      </div>
      <p class="section-kicker">Bis bald</p>
      <h2>Woche<br><em>beendet.</em></h2>
      <p>Der lokale Server ist gestoppt. Deine Aufgaben und Zeiten bleiben sicher in diesem Browser gespeichert.</p>
      <button type="button" class="btn btn-primary" id="closeWindowBtn">Fenster schließen</button>
      <p class="shutdown-hint">Falls sich das Fenster nicht schließt, kannst du den Tab manuell zumachen.</p>
    </div>
  `;
  document.body.appendChild(overlay);

  const closeButton = overlay.querySelector("#closeWindowBtn");
  if (closeButton) {
    closeButton.addEventListener("click", () => window.close());
  }

  window.setTimeout(() => {
    try { window.close(); } catch (error) { /* Browsers may block this. */ }
  }, 250);
}

async function quitApp() {
  const isTauri = typeof window !== "undefined" && typeof window.__TAURI__?.core?.invoke === "function";
  const promptText = isTauri
    ? "woche. beenden?\n\nDeine Daten bleiben gespeichert."
    : "woche. beenden?\n\nDer lokale Server wird gestoppt. Deine Daten bleiben gespeichert. Zum Öffnen startest du die App später erneut.";
  const confirmed = window.confirm(promptText);
  if (!confirmed) return;

  setMenuOpen(false);
  if (isTauri) {
    try {
      await window.__TAURI__.core.invoke("quit_app");
      return;
    } catch (error) {
      // Fallback to browser shutdown below if invoke fails.
    }
  }
  try {
    await fetch("/__shutdown", {
      method: "POST",
      headers: { "X-Woche-Shutdown": "1" },
      cache: "no-store",
    });
  } catch (error) {
    // The server may close the connection while shutting down.
  }
  showShutdownScreen();
}

function prepareImport(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Die Datei enthält kein woche.-Datenobjekt.");
  }
  if (payload.app !== undefined && payload.app !== "woche") {
    throw new Error("Diese Datei stammt nicht aus woche.");
  }

  const source = payload.state && typeof payload.state === "object" ? payload.state : payload;
  const version = payload.version ?? source.version;
  if (version !== undefined && Number(version) !== 1) {
    throw new Error("Diese Exportversion wird nicht unterstützt.");
  }
  if (!Array.isArray(source.tasks)) {
    throw new Error("Der Export enthält keine gültige Aufgabenliste.");
  }
  if (source.sessions !== undefined && !Array.isArray(source.sessions)) {
    throw new Error("Der Export enthält keine gültige Zeiterfassungsliste.");
  }
  // Older exports have no ideas at all; that is fine and gives an empty inbox.
  if (source.ideas !== undefined && !Array.isArray(source.ideas)) {
    throw new Error("Der Export enthält keine gültige Ideenliste.");
  }

  if (source.categoryDefinitions !== undefined && !Array.isArray(source.categoryDefinitions)) {
    throw new Error("Der Export enthält keine gültige Kategorienliste.");
  }

  const validGoalOrIdeaIds = new Set(
    (Array.isArray(source.ideas) ? source.ideas : [])
      .filter((item) => item && typeof item.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(item.id))
      .map((item) => item.id),
  );

  const taskIds = new Set();
  for (const task of source.tasks) {
    const hasParent = !task?.repeat && (
      (typeof task?.goalId === "string" && validGoalOrIdeaIds.has(task.goalId))
      || (typeof task?.ideaId === "string" && validGoalOrIdeaIds.has(task.ideaId))
    );
    if (!task || typeof task.title !== "string" || !task.title.trim() || (!isISODate(task.day) && !hasParent)) {
      throw new Error("Mindestens eine Aufgabe hat keinen gültigen Titel oder Tag.");
    }
    if (typeof task.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(task.id)) {
      if (taskIds.has(task.id)) throw new Error("Der Export enthält doppelte Aufgaben-IDs.");
      taskIds.add(task.id);
    }
  }

  const taskMap = new Map(source.tasks.map((task) => [task.id, task]));
  const findTaskReference = (taskId) => {
    if (taskMap.has(taskId)) return { task: taskMap.get(taskId), day: taskMap.get(taskId).day, occurrence: false };
    if (typeof taskId !== "string") return null;
    const separator = taskId.lastIndexOf("~");
    if (separator <= 0) return null;
    const series = taskMap.get(taskId.slice(0, separator));
    const day = taskId.slice(separator + 1);
    // Same validator as loading (state-model.js), so import and load agree on what a series is.
    if (!series || !series.repeat || !isISODate(series.day) || !normalizeRule(series.repeat, series.day)
      || !isISODate(day) || day < series.day) return null;
    return { task: series, day, occurrence: true };
  };

  for (const session of source.sessions || []) {
    if (!session || !findTaskReference(session.taskId)
      || !Number.isFinite(Number(session.seconds)) || Number(session.seconds) <= 0) {
      throw new Error("Mindestens eine Zeiterfassung ist unvollständig oder gehört zu keiner Aufgabe.");
    }
  }

  if (source.activeTimer) {
    const activeReference = findTaskReference(source.activeTimer.taskId);
    const activeTask = activeReference && activeReference.task;
    const activeDay = activeReference && activeReference.occurrence
      ? activeReference.day
      : (activeTask.repeat ? activeTask.day : null);
    const occurrence = activeDay && activeTask.repeat
      ? activeTask.repeat.occurrences && activeTask.repeat.occurrences[activeDay]
      : null;
    const activeDone = occurrence ? Boolean(occurrence.done) : Boolean(activeTask && activeTask.done);
    const startedAt = Number(source.activeTimer.startedAt);
    const now = Date.now();
    if (!activeReference || activeDone || !Number.isFinite(startedAt)
      || startedAt > now + 60000 || startedAt < now - 7 * 86400000) {
      throw new Error("Der Export enthält einen ungültigen oder zu alten laufenden Timer.");
    }
  }

  return normalizeState(payload);
}

function openImportPreview(imported) {
  pendingImport = imported;
  const days = imported.tasks.map((task) => task.day).filter(isISODate).sort();
  dom.importTaskCount.textContent = String(imported.tasks.length);
  dom.importCompletedCount.textContent = String(imported.tasks.filter((task) => task.done).length);
  dom.importSessionCount.textContent = String(imported.sessions.length);
  if (dom.importIdeaCount) dom.importIdeaCount.textContent = String(imported.ideas.length);
  dom.importDateRange.textContent = days.length
    ? `${days[0]} – ${days[days.length - 1]}`
    : (imported.tasks.length ? "Nur ungeplante Aufgaben" : "Keine Aufgaben");
  dom.importPreviewDialog.showModal();
  document.body.classList.add("modal-open");
  dom.importPreviewCancel.focus();
}

function closeImportPreview() {
  if (dom.importPreviewDialog.open) dom.importPreviewDialog.close();
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let payload;
    try {
      payload = JSON.parse(String(reader.result));
    } catch (error) {
      console.warn("woche: Importdatei ist kein gültiges JSON.", error);
      showToast("Die Datei enthält kein gültiges JSON.");
      dom.importInput.value = "";
      return;
    }

    try {
      openImportPreview(prepareImport(payload));
    } catch (error) {
      console.warn("woche: Importdatei ist ungültig.", error);
      showToast(error instanceof Error ? error.message : "Diese Datei konnte nicht gelesen werden.");
      dom.importInput.value = "";
    }
  };
  reader.onerror = () => {
    showToast("Die Datei konnte nicht geladen werden.");
    dom.importInput.value = "";
  };
  reader.readAsText(file);
}

dom.importPreviewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!pendingImport) {
    showToast("Es liegt kein geprüfter Import vor.");
    closeImportPreview();
    return;
  }

  const mode = event.submitter && event.submitter.value === "merge" ? "merge" : "replace";
  const imported = pendingImport;
  pendingImport = null;
  const previousState = clone(state);
  const previousBaseline = baseline;
  const countBefore = state.tasks.length;
  const now = Date.now();
  if (mode === "merge") {
    // Field by field with the stamps of both sides; deletions recorded in the file count too.
    const { state: merged, conflicts } = mergeStates({ ...state, isDemo: false }, { ...imported, isDemo: false }, null, { now });
    applyInPlace(state, merged);
    settleDeviceFields();
    reportMergeConflicts(conflicts);
  } else {
    // Replace: the file becomes the current version everywhere. Its records are
    // stamped as written now; everything else vanishes here (and gets a tombstone).
    ["tasks", "sessions", "ideas", "categoryDefinitions"].forEach((collection) => {
      imported[collection].forEach((record) => restampRecord(collection, record, now));
    });
    applyInPlace(state, {
      ...imported,
      tombstones: state.tombstones,
      activeTimer: imported.activeTimer || null,
      focusTaskId: imported.focusTaskId,
    });
    settleDeviceFields();
  }
  state.isDemo = false;
  const firstOpenTask = state.tasks.find((task) => isOpen(task)) || null;
  state.focusTaskId = state.focusTaskId || (firstOpenTask
    ? (firstOpenTask.repeat
      ? `${firstOpenTask.id}~${nextOccurrenceKey(firstOpenTask, isoDate(new Date())) || firstOpenTask.day}`
      : firstOpenTask.id)
    : null);
  if (!saveState()) {
    applyInPlace(state, previousState);
    baseline = previousBaseline;
    renderAll();
    closeImportPreview();
    return;
  }

  closeImportPreview();
  renderAll();
  const added = Math.max(0, state.tasks.length - countBefore);
  showToast(mode === "merge"
    ? `Zusammengeführt: ${added} ${plural(added, "Aufgabe", "Aufgaben")} neu, ${state.tasks.length} insgesamt.`
    : "Daten erfolgreich importiert.");
});

dom.importPreviewDialog.addEventListener("close", () => {
  pendingImport = null;
  dom.importInput.value = "";
  document.body.classList.remove("modal-open");
});
dom.importPreviewClose.addEventListener("click", closeImportPreview);
dom.importPreviewCancel.addEventListener("click", closeImportPreview);

