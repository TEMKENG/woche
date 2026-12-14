/* --------------------------------------------------------------------------
   Closing windows from the keyboard: Esc (as always) and Alt+Q.

   Ctrl+Q is not used on purpose: Firefox on Linux quits the whole browser
   with it (a page cannot stop that), macOS quits with Cmd+Q, and Firefox on
   Windows quits with Ctrl+Shift+Q, one finger away. Alt+Q has no browser or
   system meaning on Windows and does not collide with AltGr+Q ("@").
   Unsaved changes are never dropped silently: the first press asks, a second
   press (or "Verwerfen") discards. Closing never saves, deletes or changes data.
   -------------------------------------------------------------------------- */

const CLOSE_SHORTCUT_LABEL = "Alt+Q";

function isCloseShortcut(event) {
  return event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
    && event.code === "KeyQ" && !event.repeat && !event.isComposing;
}

function topOpenDialog() {
  const open = Array.from(document.querySelectorAll("dialog[open]"));
  return open.length ? open[open.length - 1] : null;
}

function dialogIsDirty(dialog) {
  if (dialog === dom.taskDialog) {
    return Boolean(ui.dialogFormStart) && !sameValue(dialogFormValues(), ui.dialogFormStart);
  }
  if (dialog === dom.ideaDialog) return Boolean(ui.ideaFormStart) && ideaFormSnapshot() !== ui.ideaFormStart;
  return false;
}

function hideCloseGuard(dialog) {
  if (!dialog) return;
  delete dialog.dataset.closeGuard;
  const guard = dialog.querySelector(".close-guard");
  if (guard) guard.remove();
}

function showCloseGuard(dialog) {
  hideCloseGuard(dialog);
  dialog.dataset.closeGuard = "armed";
  const guard = document.createElement("div");
  guard.className = "close-guard";
  guard.setAttribute("role", "alert");
  guard.innerHTML = `
    <p><strong>Ungespeicherte Änderungen.</strong> Noch einmal <kbd>Esc</kbd> oder <kbd>${CLOSE_SHORTCUT_LABEL}</kbd> verwirft sie.</p>
    <div class="close-guard-actions">
      <button type="button" class="btn btn-secondary" data-close-guard="keep">Weiter bearbeiten</button>
      <button type="button" class="btn btn-primary" data-close-guard="discard">Verwerfen und schließen</button>
    </div>`;
  const card = dialog.querySelector(".modal-card") || dialog;
  const head = card.querySelector(".modal-head");
  if (head) head.after(guard);
  else card.prepend(guard);
  const keep = guard.querySelector("[data-close-guard='keep']");
  if (keep) keep.focus();
}

function closeDialogNow(dialog) {
  hideCloseGuard(dialog);
  if (dialog === dom.taskDialog) closeTaskDialog();
  else if (dialog === dom.completeTaskDialog) closeCompleteTaskDialog();
  else if (dialog === dom.poolDialog) closePoolDialog();
  else if (dialog === dom.ideaDialog) closeIdeaDialog();
  else if (dialog === dom.moveDialog) closeMoveDialog();
  else if (dialog === dom.importPreviewDialog) closeImportPreview();
  else if (dialog === dom.dashboardDialog) closeDashboard();
  else if (dialog.open) dialog.close();
  // The browser moves focus out of a closed dialog only at its next render;
  // until then the next key (e.g. "I") would land in a hidden field.
  if (dialog.contains(document.activeElement)) document.activeElement.blur();
}

/** Closes the dialog, or asks first when it holds unsaved input. Returns true when it closed. */
function requestCloseDialog(dialog) {
  if (dialogIsDirty(dialog) && dialog.dataset.closeGuard !== "armed") {
    showCloseGuard(dialog);
    return false;
  }
  closeDialogNow(dialog);
  return true;
}

function closeIdeaDialog() {
  hideCloseGuard(dom.ideaDialog);
  ui.ideaFormStart = null;
  if (dom.ideaDialog.open) dom.ideaDialog.close();
  document.body.classList.remove("modal-open");
  ui.editingIdeaId = null;
}

function saveIdeaFromDialog(event) {
  event.preventDefault();
  const parsed = parseIdeaText(dom.ideaTitle.value);
  if (!parsed.title) {
    dom.ideaTitle.setCustomValidity("Gib der Idee ein paar Worte.");
    dom.ideaTitle.reportValidity();
    return;
  }
  const category = dom.ideaCategory.value || parsed.category || null;
  const icon = iconValue("idea");
  const notes = dom.ideaNotes.value.trim();
  const idea = ui.editingIdeaId ? ideaById(ui.editingIdeaId) : null;
  if (ui.editingIdeaId && !idea) {
    // Deleted in another tab meanwhile: keep the text as a new idea instead of losing it.
    closeIdeaDialog();
    addIdea({ title: parsed.title, notes, category, icon });
    return;
  }
  closeIdeaDialog();
  if (!idea) {
    addIdea({ title: parsed.title, notes, category, icon });
    return;
  }
  Object.assign(idea, { icon, title: parsed.title, notes: notes.slice(0, 500), category, updatedAt: Date.now() });
  saveState();
  renderAll();
  showToast("Idee gespeichert.");
}

function setIdeaArchived(ideaId, archived) {
  const idea = ideaById(ideaId);
  if (!idea) return;
  idea.archived = archived;
  idea.updatedAt = Date.now();
  // Archiving moves on to the next idea in the inbox; restoring keeps it in view.
  if (archived && ui.selectedIdeaId === ideaId) ui.selectedIdeaId = null;
  if (!archived) ui.selectedIdeaId = ideaId;
  saveState();
  renderAll();
  showToast(archived ? `„${idea.title}“ archiviert.` : `„${idea.title}“ ist zurück in der Inbox.`, {
    label: "Rückgängig",
    action: () => {
      const current = ideaById(ideaId);
      if (!current) return;
      current.archived = !archived;
      saveState();
      renderAll();
    },
  });
}

function deleteIdea(ideaId) {
  const index = (state.ideas || []).findIndex((idea) => idea.id === ideaId);
  if (index < 0) return;
  const [removed] = state.ideas.splice(index, 1);
  const unlinked = [];
  const fallbackDay = isoDate(new Date());
  (state.tasks || []).forEach((task) => {
    if (task.ideaId === ideaId) {
      unlinked.push({ id: task.id, day: task.day });
      task.ideaId = null;
      if (!task.day && !task.goalId) task.day = fallbackDay;
    }
  });
  saveState();
  renderAll();
  showToast(`„${removed.title}“ gelöscht.`, {
    label: "Rückgängig",
    action: () => {
      if (ideaById(removed.id)) return;
      const restored = markRestored(removed, Date.now());
      state.ideas.splice(Math.min(index, state.ideas.length), 0, restored);
      unlinked.forEach((info) => {
        const t = state.tasks.find((item) => item.id === info.id);
        if (t) {
          t.ideaId = restored.id;
          t.day = info.day;
        }
      });
      saveState();
      renderAll();
    },
  });
}

/** Opens the task dialog prefilled from the idea; the idea is archived only once the task is saved. */
function convertIdea(ideaId) {
  const idea = ideaById(ideaId);
  if (!idea || idea.convertedTo) return;
  closeIdeaDialog();
  openTaskDialog(null, isoDate(new Date()), { fromIdea: idea.id });
}

function selectIdea(ideaId) {
  ui.selectedIdeaId = ideaId;
  ui.atlasDetail.ideas = true;
  renderIdeas();
  focusAtlasDetail(dom.ideaDetail);
}

function handleIdeaListClick(event) {
  const selectBtn = event.target.closest("[data-idea-select]");
  if (selectBtn) {
    selectIdea(selectBtn.dataset.ideaSelect);
    return;
  }
  if (event.target.closest("[data-atlas-back]")) {
    ui.atlasDetail.ideas = false;
    renderIdeas();
    return;
  }
  const mosaic = event.target.closest("[data-mosaic-task]");
  if (mosaic) {
    openTaskDialog(mosaic.dataset.mosaicTask);
    return;
  }
  const completeBtn = event.target.closest("[data-idea-complete-task]");
  if (completeBtn) {
    const task = taskById(completeBtn.dataset.ideaCompleteTask);
    if (task) {
      if (task.done) setTaskDone(task, false, event);
      else requestTaskCompletion(task, event);
    }
    return;
  }
  const openTaskBtn = event.target.closest("[data-idea-open-task]");
  if (openTaskBtn) {
    openTaskDialog(openTaskBtn.dataset.ideaOpenTask);
    return;
  }
  const scheduleBtn = event.target.closest("[data-idea-schedule-task]");
  if (scheduleBtn) {
    openMoveDialog(scheduleBtn.dataset.ideaScheduleTask);
    return;
  }
  const button = event.target.closest("[data-idea-action]");
  if (!button) return;
  const ideaId = button.dataset.ideaId;
  const action = button.dataset.ideaAction;
  if (action === "edit") openIdeaDialog(ideaId);
  else if (action === "add-task") openTaskDialog(null, defaultDayForNewTask(), { fromIdeaTask: ideaId });
  else if (action === "convert") convertIdea(ideaId);
  else if (action === "to-goal") convertIdeaToGoalAndOpen(ideaId);
  else if (action === "dashboard") openDashboard(ideaId);
  else if (action === "archive") setIdeaArchived(ideaId, true);
  else if (action === "restore") setIdeaArchived(ideaId, false);
  else if (action === "delete") deleteIdea(ideaId);
}

populateIdeaCategorySelect();
dom.ideaCaptureForm.addEventListener("submit", (event) => {
  event.preventDefault();
  captureIdeaFromInput();
});
dom.ideaSearch.addEventListener("input", () => {
  ui.ideaQuery = dom.ideaSearch.value;
  renderIdeas();
});
dom.ideaSearch.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dom.ideaSearch.value) {
    event.preventDefault();
    ui.ideaQuery = "";
    renderIdeas();
  }
});
dom.ideaSearchClear.addEventListener("click", () => {
  ui.ideaQuery = "";
  renderIdeas();
  dom.ideaSearch.focus();
});
dom.ideasList.addEventListener("click", handleIdeaListClick);
dom.ideasArchiveList.addEventListener("click", handleIdeaListClick);
if (dom.ideaDetail) dom.ideaDetail.addEventListener("click", handleIdeaListClick);
[dom.ideasList, dom.ideasArchiveList].forEach((list) => list.addEventListener("keydown", (event) => handleAtlasKeys(event, "[data-idea-select]")));
dom.ideaForm.addEventListener("submit", saveIdeaFromDialog);
dom.ideaTitle.addEventListener("input", () => dom.ideaTitle.setCustomValidity(""));
dom.ideaDialog.querySelectorAll("[data-close-idea]").forEach((button) => button.addEventListener("click", closeIdeaDialog));
dom.ideaDialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  ui.editingIdeaId = null;
});
dom.deleteIdeaBtn.addEventListener("click", () => {
  const ideaId = ui.editingIdeaId;
  closeIdeaDialog();
  if (ideaId) deleteIdea(ideaId);
});
dom.convertIdeaBtn.addEventListener("click", () => {
  if (ui.editingIdeaId) convertIdea(ui.editingIdeaId);
});
if (dom.convertIdeaToGoalBtn) {
  dom.convertIdeaToGoalBtn.addEventListener("click", () => {
    const ideaId = ui.editingIdeaId;
    closeIdeaDialog();
    if (ideaId) convertIdeaToGoalAndOpen(ideaId);
  });
}

