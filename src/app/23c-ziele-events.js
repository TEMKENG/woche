populateGoalCategorySelect();
if (dom.newGoalBtn) {
  dom.newGoalBtn.addEventListener("click", () => openGoalDialog(null));
}
if (dom.goalsStatusFilter) {
  dom.goalsStatusFilter.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-goal-filter]");
    if (!btn) return;
    ui.goalFilter = btn.dataset.goalFilter || "all";
    renderGoals();
  });
}
if (dom.goalSearch) {
  dom.goalSearch.addEventListener("input", () => {
    ui.goalQuery = dom.goalSearch.value;
    renderGoals();
  });
}
if (dom.goalSearchClear) {
  dom.goalSearchClear.addEventListener("click", () => {
    ui.goalQuery = "";
    renderGoals();
    dom.goalSearch.focus();
  });
}
if (dom.goalsIndex) {
  let draggedGoalId = null;
  let suppressGoalClick = false;
  const clearGoalDropStyles = () => {
    dom.goalsIndex.querySelectorAll(".is-drop-target, .is-dragging").forEach((el) => {
      el.classList.remove("is-drop-target", "is-dragging");
    });
    const rootZone = dom.goalsIndex.querySelector("[data-goal-drop-root]");
    if (rootZone) rootZone.hidden = true;
  };
  dom.goalsIndex.addEventListener("click", (event) => {
    if (suppressGoalClick) return;
    const toggle = event.target.closest("[data-goal-toggle]");
    if (toggle) {
      event.stopPropagation();
      const tid = toggle.dataset.goalToggle;
      if (ui.collapsedGoals.has(tid)) ui.collapsedGoals.delete(tid);
      else ui.collapsedGoals.add(tid);
      renderGoals();
      return;
    }
    const row = event.target.closest("[data-goal-select]");
    if (row) selectGoal(row.dataset.goalSelect);
  });
  dom.goalsIndex.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && !event.target.closest("[data-goal-toggle]")) {
      const row = event.target.closest("[data-goal-select]");
      if (row) {
        event.preventDefault();
        selectGoal(row.dataset.goalSelect);
        return;
      }
    }
    handleAtlasKeys(event, "[data-goal-select]");
  });
  dom.goalsIndex.addEventListener("dragstart", (event) => {
    if (event.target.closest("[data-goal-toggle]")) {
      event.preventDefault();
      return;
    }
    const el = event.target.closest("[data-goal-id]");
    if (!el) return;
    draggedGoalId = el.dataset.goalId;
    suppressGoalClick = true;
    const rowLi = el.closest(".goal-row");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/woche-goal", draggedGoalId);
      event.dataTransfer.setData("text/plain", draggedGoalId);
    }
    const dragged = goalById(draggedGoalId);
    const rootZone = dom.goalsIndex.querySelector("[data-goal-drop-root]");
    window.requestAnimationFrame(() => {
      if (rowLi && draggedGoalId) rowLi.classList.add("is-dragging");
      if (rootZone && dragged && dragged.parentGoalId && draggedGoalId) rootZone.hidden = false;
    });
  });
  dom.goalsIndex.addEventListener("dragover", (event) => {
    const id = draggedGoalId;
    if (!id) return;
    const rootZone = event.target.closest("[data-goal-drop-root]");
    if (rootZone) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      rootZone.classList.add("is-drop-target");
      return;
    }
    const row = event.target.closest(".goal-row[data-goal-id]");
    if (!row || row.dataset.goalId === id) return;
    if (!canNestGoal(id, row.dataset.goalId, goalsFromIdeas(state.ideas || []))) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    dom.goalsIndex.querySelectorAll(".is-drop-target").forEach((el) => {
      if (el !== row) el.classList.remove("is-drop-target");
    });
    row.classList.add("is-drop-target");
  });
  dom.goalsIndex.addEventListener("dragleave", (event) => {
    const target = event.target.closest("[data-goal-drop-root], .goal-row[data-goal-id]");
    if (target && !target.contains(event.relatedTarget)) target.classList.remove("is-drop-target");
  });
  dom.goalsIndex.addEventListener("drop", (event) => {
    const id = draggedGoalId || (event.dataTransfer ? (event.dataTransfer.getData("text/woche-goal") || event.dataTransfer.getData("text/plain")) : null);
    if (!id) return;
    const rootZone = event.target.closest("[data-goal-drop-root]");
    if (rootZone) {
      event.preventDefault();
      clearGoalDropStyles();
      draggedGoalId = null;
      suppressGoalClick = true;
      window.setTimeout(() => { suppressGoalClick = false; }, 60);
      moveGoalToParent(id, null);
      return;
    }
    const row = event.target.closest(".goal-row[data-goal-id]");
    if (row && row.dataset.goalId !== id) {
      event.preventDefault();
      const targetId = row.dataset.goalId;
      clearGoalDropStyles();
      draggedGoalId = null;
      suppressGoalClick = true;
      window.setTimeout(() => { suppressGoalClick = false; }, 60);
      moveGoalToParent(id, targetId);
    }
  });
  dom.goalsIndex.addEventListener("dragend", () => {
    clearGoalDropStyles();
    draggedGoalId = null;
    window.setTimeout(() => { suppressGoalClick = false; }, 60);
  });
}
if (dom.goalSort) {
  dom.goalSort.addEventListener("change", () => {
    ui.goalSort = dom.goalSort.value;
    renderGoals();
  });
}
if (dom.goalsList) {
  dom.goalsList.addEventListener("click", (event) => {
    if (event.target.closest("[data-atlas-back]")) {
      ui.atlasDetail.goals = false;
      renderGoals();
      return;
    }
    const mosaic = event.target.closest("[data-mosaic-task]");
    if (mosaic) {
      openTaskDialog(mosaic.dataset.mosaicTask);
      return;
    }
    const completeBtn = event.target.closest("[data-goal-complete-task]");
    if (completeBtn) {
      const task = taskById(completeBtn.dataset.goalCompleteTask);
      if (task) {
        if (task.done) setTaskDone(task, false, event);
        else requestTaskCompletion(task, event);
      }
      return;
    }
    const quickScheduleBtn = event.target.closest("[data-goal-quick-schedule]");
    if (quickScheduleBtn) {
      const tid = quickScheduleBtn.dataset.goalQuickSchedule;
      const targetDay = quickScheduleBtn.dataset.targetDay;
      if (tid && isISODate(targetDay)) moveTask(tid, targetDay);
      return;
    }
    const scheduleBtn = event.target.closest("[data-goal-schedule-task]");
    if (scheduleBtn) {
      openMoveDialog(scheduleBtn.dataset.goalScheduleTask);
      return;
    }
    const taskBtn = event.target.closest("[data-goal-open-task]");
    if (taskBtn) {
      openTaskDialog(taskBtn.dataset.goalOpenTask);
      return;
    }
    const detachBtn = event.target.closest("[data-goal-detach]");
    if (detachBtn) {
      moveGoalToParent(detachBtn.dataset.goalDetach, null);
      return;
    }
    const actionBtn = event.target.closest("[data-goal-action]");
    if (!actionBtn) return;
    const gid = actionBtn.dataset.goalId;
    const action = actionBtn.dataset.goalAction;
    if (action === "edit") openGoalDialog(gid);
    else if (action === "dashboard") openDashboard(gid);
    else if (action === "add-task") openTaskDialog(null, defaultDayForNewTask(), { fromGoal: gid });
    else if (action === "add-subgoal") openGoalDialog(null, { parentGoalId: gid });
    else if (action === "detach") moveGoalToParent(gid, null);
  });
  dom.goalsList.addEventListener("change", (event) => {
    const select = event.target.closest("[data-goal-move]");
    if (!select) return;
    moveGoalToParent(select.dataset.goalMove, select.value || null);
  });
}
if (dom.goalForm) {
  dom.goalForm.addEventListener("submit", saveGoalFromDialog);
}
if (dom.goalTargetDate) {
  dom.goalTargetDate.addEventListener("input", renderGoalDialogRunway);
  dom.goalTargetDate.addEventListener("change", renderGoalDialogRunway);
}
if (dom.goalStatus) {
  dom.goalStatus.addEventListener("change", renderGoalDialogRunway);
}
if (dom.goalTitle) {
  dom.goalTitle.addEventListener("input", () => dom.goalTitle.setCustomValidity(""));
}
if (dom.goalDialog) {
  dom.goalDialog.querySelectorAll("[data-close-goal]").forEach((btn) => btn.addEventListener("click", closeGoalDialog));
  dom.goalDialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    ui.editingGoalId = null;
  });
}
if (dom.deleteGoalBtn) {
  dom.deleteGoalBtn.addEventListener("click", () => {
    const gid = ui.editingGoalId;
    closeGoalDialog();
    if (gid) deleteGoal(gid);
  });
}
document.addEventListener("click", (event) => {
  const idea = event.target.closest("[data-open-idea]");
  if (idea) {
    event.stopPropagation();
    ui.ideaQuery = "";
    dom.ideaSearch.value = "";
    ui.view = "ideas";
    applyView("ideas");
    selectIdea(idea.dataset.openIdea);
    return;
  }
  const chip = event.target.closest("[data-open-goal]");
  if (!chip) return;
  event.stopPropagation();
  const gid = chip.dataset.openGoal;
  ui.goalFilter = "all";
  ui.goalQuery = "";
  ui.selectedGoalId = gid;
  ui.atlasDetail.goals = true;
  if (dom.dashboardDialog && dom.dashboardDialog.open) closeDashboard();
  ui.view = "goals";
  applyView("goals");
  renderGoals();
  const card = dom.goalsList && dom.goalsList.querySelector(`[data-goal-card="${CSS.escape(gid)}"]`);
  if (card) card.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
});

