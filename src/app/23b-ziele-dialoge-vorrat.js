function renderGoalDialogRunway() {
  if (!dom.goalRunwayHint || !dom.goalRunwayHintText) return;
  const targetDate = isISODate(dom.goalTargetDate.value) ? dom.goalTargetDate.value : null;
  const status = dom.goalStatus ? dom.goalStatus.value : "active";
  if (!targetDate || status !== "active" || !ui.editingGoalId) {
    dom.goalRunwayHint.hidden = true;
    return;
  }
  const existing = goalById(ui.editingGoalId);
  if (!existing) {
    dom.goalRunwayHint.hidden = true;
    return;
  }
  const preview = evaluateGoalRunway({ ...existing, targetDate, goalStatus: status }, state.tasks || [], getPlanningContext());
  if (!preview || preview.remainingMinutes <= 0) {
    dom.goalRunwayHint.hidden = true;
    return;
  }
  let tone = "ok";
  let text;
  if (preview.status === RUNWAY_STATUS.past) {
    tone = "over";
    text = "Das gewählte Zieldatum liegt bereits in der Vergangenheit.";
  } else if (preview.status === RUNWAY_STATUS.overrun) {
    tone = "over";
    text = preview.extrapolated
      ? `Mit ≈ ${formatDuration(preview.remainingMinutes * 60, "short")} offen bräuchtest du ≈ ${formatDuration(preview.requiredMinutesPerWeek * 60, "short")}/Wo (frei ~${formatDuration((preview.weeklySlack || 0) * 60, "short")}/Wo).`
      : `Bis ${formatDayShort(parseISODate(targetDate))} fehlen bei der aktuellen Last ≈ ${formatDuration(preview.shortfallMinutes * 60, "short")}.`;
  } else if (preview.status === RUNWAY_STATUS.tight) {
    tone = "tight";
    text = preview.extrapolated
      ? `Knapp: erfordert ≈ ${formatDuration(preview.requiredMinutesPerWeek * 60, "short")}/Wo bei ≈ ${formatDuration(preview.remainingMinutes * 60, "short")} offen.`
      : `Passt knapp bis ${formatDayShort(parseISODate(targetDate))} (noch ${formatDuration(Math.max(0, preview.reserveMinutes) * 60, "short")} Luft).`;
  } else {
    text = preview.extrapolated
      ? `Realistisch: ≈ ${formatDuration(preview.requiredMinutesPerWeek * 60, "short")}/Wo bis ${formatDayShort(parseISODate(targetDate))} (≈ ${formatDuration(preview.remainingMinutes * 60, "short")} offen).`
      : `Passt gut bis ${formatDayShort(parseISODate(targetDate))} (+${formatDuration(Math.max(0, preview.reserveMinutes) * 60, "short")} freie Reserve).`;
  }
  dom.goalRunwayHint.dataset.severity = tone;
  dom.goalRunwayHintText.textContent = text;
  dom.goalRunwayHint.hidden = false;
}

function renderWeekPoolButton() {
  if (!dom.weekPoolBtn || !dom.weekPoolLabel) return;
  const pool = collectUnscheduledPool(state.tasks || [], state.ideas || [], getPlanningContext());
  dom.weekPoolBtn.hidden = pool.length === 0;
  if (pool.length > 0) {
    dom.weekPoolLabel.textContent = `Aus Vorrat · ${pool.length}`;
  }
}

function renderPoolDialog() {
  if (!dom.poolDialog || !dom.poolList || !dom.poolEmpty) return;
  const pool = collectUnscheduledPool(state.tasks || [], state.ideas || [], getPlanningContext());
  dom.poolEmpty.hidden = pool.length > 0;
  if (dom.poolDialogIntro) {
    dom.poolDialogIntro.textContent = pool.length
      ? `${pool.length} ungeplante ${plural(pool.length, "Aufgabe", "Aufgaben")} aus Zielen und Ideen – mit passendem freien Tag aus deinem aktuellen Plan.`
      : "";
    dom.poolDialogIntro.hidden = pool.length === 0;
  }
  dom.poolList.innerHTML = pool.map((item) => {
    const t = item.task;
    const tid = escapeHtml(t.id);
    const cat = CATEGORIES[t.category] || CATEGORIES.sonstiges;
    const sug = item.suggestion;
    const sugLabel = sug ? formatDayShort(parseISODate(sug.day)) : null;
    const parentLabel = `${item.parentKind === "goal" ? "Ziel" : "Idee"}: ${item.parentTitle}`;
    return `
      <li class="pool-item" data-pool-task="${tid}">
        <span class="triage-dot" style="--cat:${cat.color};--cat-ink:${cat.ink}" aria-hidden="true">${categoryIcon(t.category)}</span>
        <div class="pool-copy">
          <strong>${escapeHtml(t.title)}</strong>
          <small>${escapeHtml(parentLabel)} · ≈ ${escapeHtml(formatDuration(item.needMinutes * 60, "short"))}${item.targetDate ? ` · bis ${escapeHtml(formatDayShort(parseISODate(item.targetDate)))}` : ""}</small>
        </div>
        <div class="pool-actions">
          ${sug ? `<button type="button" class="triage-btn is-primary" data-pool-accept="${tid}" data-target-day="${escapeHtml(sug.day)}">→ ${escapeHtml(sugLabel)}</button>` : ""}
          <button type="button" class="triage-btn" data-pool-choose="${tid}">Tag wählen</button>
        </div>
      </li>`;
  }).join("");
}

function openPoolDialog() {
  if (!dom.poolDialog) return;
  renderPoolDialog();
  if (!dom.poolDialog.open) dom.poolDialog.showModal();
  document.body.classList.add("modal-open");
  const firstBtn = dom.poolList.querySelector("button") || dom.poolDialogClose;
  if (firstBtn) firstBtn.focus();
}

function closePoolDialog() {
  if (dom.poolDialog) hideCloseGuard(dom.poolDialog);
  if (dom.poolDialog && dom.poolDialog.open) dom.poolDialog.close();
  document.body.classList.remove("modal-open");
}

function openGoalDialog(goalId = null, options = {}) {
  if (!dom.goalDialog) return;
  const goal = goalId ? goalById(goalId) : null;
  if (goalId && !goal) return;
  ui.editingGoalId = goal ? goal.id : null;
  dom.goalForm.reset();
  dom.goalTitle.setCustomValidity("");
  dom.goalDialogKicker.textContent = goal ? "Ziel bearbeiten" : (options.parentGoalId ? "Neues Unterziel" : "Neues Ziel");
  dom.goalDialogHeading.textContent = goal ? goal.title : "Woran möchtest du länger arbeiten?";
  setIconPicker("goal", goal?.icon);
  dom.goalTitle.value = goal ? goal.title : "";
  dom.goalNotes.value = goal ? goal.notes : "";
  dom.goalCategory.value = goal && goal.category ? goal.category : "";
  dom.goalStatus.value = goal ? (goal.goalStatus || "active") : "active";
  dom.goalTargetDate.value = goal && goal.targetDate ? goal.targetDate : "";
  populateGoalParentSelect(goal ? goal.id : null, goal ? goal.parentGoalId : (options.parentGoalId || null));
  dom.deleteGoalBtn.hidden = !goal;
  dom.saveGoalBtn.textContent = goal ? "Speichern" : "Ziel anlegen";
  renderGoalDialogRunway();
  if (!dom.goalDialog.open) dom.goalDialog.showModal();
  document.body.classList.add("modal-open");
  dom.goalTitle.focus();
  if (goal) dom.goalTitle.select();
}

function closeGoalDialog() {
  if (dom.goalDialog && dom.goalDialog.open) dom.goalDialog.close();
}

function saveGoalFromDialog(event) {
  event.preventDefault();
  const title = dom.goalTitle.value.trim();
  if (!title) {
    dom.goalTitle.setCustomValidity("Bitte einen Titel für das Ziel eingeben.");
    dom.goalTitle.reportValidity();
    dom.goalTitle.focus();
    return;
  }
  dom.goalTitle.setCustomValidity("");
  const notes = dom.goalNotes.value.trim();
  const category = dom.goalCategory.value || null;
  const goalStatus = dom.goalStatus.value || "active";
  const targetDate = isISODate(dom.goalTargetDate.value) ? dom.goalTargetDate.value : null;
  const rawParentId = dom.goalParent ? (dom.goalParent.value || null) : null;
  const allGoals = goalsFromIdeas(state.ideas || []);

  const existing = ui.editingGoalId ? goalById(ui.editingGoalId) : null;
  if (existing) {
    if (!canNestGoal(existing.id, rawParentId, allGoals)) {
      showToast("Ein Ziel kann nicht in sich selbst oder eines seiner Unterziele verschoben werden.");
      return;
    }
    existing.icon = iconValue("goal");
    existing.title = title;
    existing.notes = notes;
    existing.category = category;
    existing.goalStatus = goalStatus;
    existing.targetDate = targetDate;
    existing.parentGoalId = rawParentId;
    existing.archived = goalStatus === "archived";
    existing.updatedAt = Date.now();
  } else {
    const validParentId = rawParentId && goalById(rawParentId) ? rawParentId : null;
    const created = createGoal({ icon: iconValue("goal"), id: uid("goal"), title, notes, category, goalStatus, targetDate, parentGoalId: validParentId });
    if (created) {
      state.ideas = state.ideas || [];
      state.ideas.push(created);
      ui.selectedGoalId = created.id;
    }
  }
  state.isDemo = false;
  saveState();
  closeGoalDialog();
  renderAll();
  showToast(existing ? "Ziel gespeichert." : `Ziel angelegt: „${title}“`);
}

function deleteGoal(goalId) {
  const goal = goalById(goalId);
  if (!goal) return;
  const snapshot = clone(goal);
  const promotedParentId = snapshot.parentGoalId || null;
  const reparentedChildIds = [];
  (state.ideas || []).forEach((item) => {
    if (isGoal(item) && item.parentGoalId === goalId) {
      reparentedChildIds.push(item.id);
      item.parentGoalId = promotedParentId;
      item.updatedAt = Date.now();
    }
  });
  const unlinkedTasks = [];
  const fallbackDay = isoDate(new Date());
  (state.tasks || []).forEach((task) => {
    if (task.goalId === goalId) {
      unlinkedTasks.push({ id: task.id, day: task.day });
      task.goalId = null;
      if (!task.day && !task.ideaId) task.day = fallbackDay;
    }
  });
  state.ideas = (state.ideas || []).filter((item) => item.id !== goalId);
  saveState();
  renderAll();
  showToast(`Ziel gelöscht: „${snapshot.title}“ (Aufgaben bleiben erhalten)`, {
    label: "Rückgängig",
    action: () => {
      const restored = markRestored(clone(snapshot), Date.now());
      state.ideas.push(restored);
      reparentedChildIds.forEach((cid) => {
        const child = goalById(cid);
        if (child) {
          child.parentGoalId = restored.id;
          child.updatedAt = Date.now();
        }
      });
      unlinkedTasks.forEach((info) => {
        const t = state.tasks.find((item) => item.id === info.id);
        if (t) {
          t.goalId = restored.id;
          t.day = info.day;
        }
      });
      saveState();
      renderAll();
    },
  });
}

