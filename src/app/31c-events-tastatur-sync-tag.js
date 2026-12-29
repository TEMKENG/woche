// Esc keeps working as before; with unsaved input it asks first, like Alt+Q.
[dom.taskDialog, dom.ideaDialog].forEach((dialog) => {
  dialog.addEventListener("cancel", (event) => {
    if (dialogIsDirty(dialog) && dialog.dataset.closeGuard !== "armed") {
      event.preventDefault();
      showCloseGuard(dialog);
    }
  });
  dialog.addEventListener("click", (event) => {
    const action = event.target.closest("[data-close-guard]");
    if (!action) return;
    if (action.dataset.closeGuard === "discard") {
      closeDialogNow(dialog);
    } else {
      hideCloseGuard(dialog);
      const field = dialog.querySelector("input:not([type='hidden']), textarea");
      if (field) field.focus();
    }
  });
});

window.addEventListener("keydown", (event) => {
  if (!isCloseShortcut(event)) return;
  const dialog = topOpenDialog();
  if (dialog) {
    event.preventDefault();
    event.stopPropagation();
    requestCloseDialog(dialog);
  } else if (!dom.dataMenu.hidden) {
    event.preventDefault();
    setMenuOpen(false);
  }
}, true);

dom.deleteTaskBtn.addEventListener("click", deleteEditingTask);
dom.taskConflict.addEventListener("click", handleConflictAction);

dom.menuBtn.addEventListener("click", () => {
  setMenuOpen(dom.dataMenu.hidden);
});

dom.dataMenu.addEventListener("click", (event) => {
  const themeButton = event.target.closest("[data-theme-choice]");
  if (themeButton) {
    const choice = themeButton.dataset.themeChoice;
    try {
      if (choice === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, choice);
    } catch (error) { /* local storage may be blocked */ }
    applyTheme(choice);
    return;
  }

  const item = event.target.closest("[data-action]");
  if (!item) return;
  const action = item.dataset.action;
  setMenuOpen(false);

  if (action === "phone") {
    openPhoneDialog();
  } else if (action === "categories") {
    openCategoryDialog();
  } else if (action === "export") {
    exportData();
  } else if (action === "import") {
    dom.importInput.click();
  } else if (action === "demo") {
    if (window.confirm("Beispielwoche laden? Deine aktuellen Daten werden ersetzt.")) {
      // Keep the deletion history: the replaced records stay deleted in other tabs too.
      state = { ...createSeedState(), tombstones: state.tombstones };
      saveState();
      ui.anchor = new Date();
      switchView("week");
      renderAll();
      showToast("Beispielwoche geladen.");
    }
  } else if (action === "clear") {
    if (window.confirm("Wirklich alle Aufgaben und Zeiten löschen? Das lässt sich nicht rückgängig machen.")) {
      state = { ...createEmptyState(), tombstones: state.tombstones };
      saveState();
      renderAll();
      showToast("Alle Daten gelöscht.");
    }
  } else if (action === "backups") {
    openBackupDialog();
  } else if (action === "quit") {
    quitApp();
  }
});

dom.backupList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-backup]");
  if (button) restoreBackup(button.dataset.backup);
});
dom.backupClose.addEventListener("click", () => dom.backupDialog.close());
dom.backupDialog.addEventListener("close", () => document.body.classList.remove("modal-open"));

dom.importInput.addEventListener("change", () => {
  const file = dom.importInput.files && dom.importInput.files[0];
  if (file) importData(file);
});

document.addEventListener("click", (event) => {
  if (!dom.dataMenu.hidden && !event.target.closest(".menu-wrap")) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!dom.dataMenu.hidden) {
      setMenuOpen(false);
      return;
    }
  }

  const target = event.target;
  // A field inside a dialog that just closed is not where the user types.
  const isTyping = target instanceof HTMLElement
    && (target.matches("input, textarea, select") || target.isContentEditable)
    && !target.closest("dialog:not([open])");

  if (dom.taskDialog.open
    || (dom.completeTaskDialog && dom.completeTaskDialog.open)
    || (dom.poolDialog && dom.poolDialog.open)
    || dom.importPreviewDialog.open
    || dom.ideaDialog.open
    || (dom.goalDialog && dom.goalDialog.open)
    || (dom.moveDialog && dom.moveDialog.open)
    || isTyping) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;

  if (event.key.toLowerCase() === "n") {
    event.preventDefault();
    openTaskDialog();
  } else if (event.key.toLowerCase() === "u" && ui.view === "week" && dom.weekPoolBtn && !dom.weekPoolBtn.hidden) {
    event.preventDefault();
    openPoolDialog();
  } else if (event.key.toLowerCase() === "f" && ui.view === "week") {
    event.preventDefault();
    if (event.shiftKey) unfoldWeekUI();
    else toggleFoldPastUI();
  } else if (event.key.toLowerCase() === "m" && (ui.view === "day" || ui.view === "week")) {
    const focused = target instanceof HTMLElement ? target.closest("[data-task-id], [data-day-task-id]") : null;
    const focusedId = focused ? (focused.dataset.taskId || focused.dataset.dayTaskId) : null;
    const candidate = (focusedId && taskById(focusedId)) || getFocusTask();
    if (candidate && isOpen(candidate)) {
      event.preventDefault();
      openMoveDialog(candidate.id);
    }
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    shiftPeriod(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    shiftPeriod(1);
  } else if (event.key.toLowerCase() === "t") {
    event.preventDefault();
    goToToday();
  } else if (event.key === "/" && (ui.view === "week" || ui.view === "day")) {
    // Only the visible panel's field takes the focus.
    const input = ui.view === "day" ? dom.dayFocusSearch : dom.focusSearch;
    if (input && !input.disabled) {
      event.preventDefault();
      input.focus();
    }
  } else if (event.key.toLowerCase() === "i") {
    // Park a thought from anywhere without leaving the current view.
    event.preventDefault();
    if (ui.view === "ideas") dom.ideaCaptureInput.focus();
    else openIdeaDialog();
  } else if (event.key.toLowerCase() === "s") {
    event.preventDefault();
    focusQuickEntry();
  } else if (["1", "2", "3", "4", "5", "6"].includes(event.key)) {
    event.preventDefault();
    switchView(VIEW_ORDER[Number(event.key) - 1]);
  }
});

// Guards against two tabs answering each other forever; a correct merge settles after one round.
const echoWrites = [];

function applyDeviceState(raw) {
  persistedDeviceRaw = raw;
  let device;
  try {
    device = raw ? JSON.parse(raw) : null;
  } catch (error) {
    return;
  }
  const timer = device && device.activeTimer && typeof device.activeTimer.taskId === "string"
    && Number.isFinite(Number(device.activeTimer.startedAt))
    ? { taskId: device.activeTimer.taskId, startedAt: Number(device.activeTimer.startedAt) }
    : null;
  state.activeTimer = timer;
  state.focusTaskId = device && typeof device.focusTaskId === "string" ? device.focusTaskId : null;
  settleDeviceFields();
}

window.addEventListener("storage", (event) => {
  if (event.key === DEVICE_STORAGE_KEY) {
    applyDeviceState(event.newValue);
    renderAll();
    return;
  }
  if (event.key !== STORAGE_KEY || !event.newValue || event.newValue === persistedRaw) return;
  try {
    // Anything changed here but not yet saved is stamped first, so the merge keeps it.
    stampChanges(state, baseline, Date.now());
    const remote = mergeStoredState(event.newValue);
    if (sharedFingerprint(state) === sharedFingerprint(remote)) {
      persistedRaw = event.newValue;
      baseline = clone(state);
    } else {
      // This tab holds something the other write lacks (a race): write the merged state back once.
      const now = Date.now();
      while (echoWrites.length && now - echoWrites[0] > 2000) echoWrites.shift();
      if (echoWrites.length < 5) {
        echoWrites.push(now);
        saveState();
      }
    }
    renderAll();
    refreshOpenTaskDialog();
    if (dom.taskDialog.open) renderTaskDialogImpact();
    if (dom.moveDialog && dom.moveDialog.open) renderMoveDialog();
    // Never push away a toast that still offers an action (Rückgängig, Wiederherstellen).
    const busyToast = dom.toast && dom.toast.classList.contains("is-visible") && dom.toast.classList.contains("has-action");
    if (!busyToast) showToast("Daten aus einem anderen Tab übernommen.");
  } catch (error) {
    console.warn("woche: storage sync failed", error);
  }
});

window.addEventListener("focus", () => {
  maybeShowBackupReminder();
  if (state.activeTimer) updateLiveUI();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    maybeShowBackupReminder();
    if (state.activeTimer) updateLiveUI();
  }
});

// The one-second tick only exists while a focus timer runs; day changes are
// handled by the day watcher below. renderAll() runs after every state change
// (start, stop, import, sync from another tab) and keeps the tick in step.
let liveTicker = null;

function syncLiveTicker() {
  if (state.activeTimer && liveTicker === null) {
    liveTicker = window.setInterval(() => {
      if (state.activeTimer) updateLiveUI();
      else syncLiveTicker();
    }, 1000);
  } else if (!state.activeTimer && liveTicker !== null) {
    window.clearInterval(liveTicker);
    liveTicker = null;
  }
}

/**
 * A new calendar day began while the app was open. Views that showed today
 * move on to the new today; a day or week picked on purpose stays, but every
 * "today" marker, metric and the forecast are recomputed. Open dialogs,
 * drafts in the quick entry and a running timer are left untouched.
 */
function handleDayChange(todayKey, previousKey) {
  const anchor = followAnchor(ui.anchor, previousKey, ui.view, new Date());
  if (anchor) ui.anchor = anchor;
  dom.timeEntryDate.max = todayKey;
  if (dom.completeDateInput) dom.completeDateInput.max = todayKey;
  dom.dayPicker.querySelectorAll("[data-modal-day]").forEach((button) => {
    button.classList.toggle("is-today", button.dataset.modalDay === todayKey);
  });
  renderAll();
  if (dom.taskDialog.open) {
    renderDayOrigin();
    renderDeadlineHint();
    renderTaskDialogImpact();
  }
  if (dom.moveDialog && dom.moveDialog.open) renderMoveDialog();
  quickEntries.forEach((entry) => renderQuickChips(entry));
  if (state.activeTimer) updateLiveUI();
}

