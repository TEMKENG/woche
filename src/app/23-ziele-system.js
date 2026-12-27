/* --------------------------------------------------------------------------
   Ziele-System (Idee -> Ziel -> Aufgaben)
   -------------------------------------------------------------------------- */

function goalById(id) {
  if (!id) return null;
  const item = (state.ideas || []).find((entry) => entry.id === id);
  return isGoal(item) ? item : null;
}

/** Subtle clickable badge on task cards linking back to the parent goal. */
function goalBadgeMarkup(task, compact = false) {
  if (!task) return "";
  const idea = ideaById(task.ideaId);
  const source = idea && isPlainIdea(idea)
    ? `<button type="button" class="task-goal-chip" data-open-idea="${escapeHtml(idea.id)}" title="Idee: ${escapeHtml(idea.title)}"><span>Idee · ${escapeHtml(idea.title)}</span></button>` : "";
  if (!task.goalId) return source;
  const goal = goalById(task.goalId);
  if (!goal) return source;
  const title = escapeHtml(goal.title);
  const shortTitle = compact && goal.title.length > 22 ? `${escapeHtml(goal.title.slice(0, 20))}…` : title;
  return `<button type="button" class="task-goal-chip" data-open-goal="${escapeHtml(goal.id)}" title="Ziel: ${title}" aria-label="Zum Ziel „${title}“"><svg class="icon" aria-hidden="true"><use href="#i-target"/></svg><span>${shortTitle}</span></button>${source}`;
}

function renderGoalsTabCount() {
  if (!dom.goalsTabCount) return;
  const active = goalsFromIdeas(state.ideas || []).filter((g) => (g.goalStatus || "active") === "active").length;
  dom.goalsTabCount.hidden = active === 0;
  dom.goalsTabCount.textContent = String(active);
  dom.goalsTabCount.setAttribute("aria-label", `${active} ${plural(active, "aktives Ziel", "aktive Ziele")}`);
}

function populateGoalCategorySelect() {
  if (!dom.goalCategory) return;
  dom.goalCategory.innerHTML = '<option value="">Ohne Kategorie</option>'
    + Object.entries(CATEGORIES).map(([key, category]) => `<option value="${key}" ${category.archived ? "disabled" : ""}>${escapeHtml(category.label)}${category.archived ? " (archiviert)" : ""}</option>`).join("");
}

function populateGoalParentSelect(editingGoalId = null, selectedParentId = null) {
  if (!dom.goalParent) return;
  const allGoals = goalsFromIdeas(state.ideas || []);
  const options = ['<option value="">Kein Oberziel (oberste Ebene)</option>'];
  goalTreeOrder(allGoals).forEach(({ goal, depth }) => {
    if (editingGoalId && !canNestGoal(editingGoalId, goal.id, allGoals)) return;
    if (goal.goalStatus === "archived" && goal.id !== selectedParentId) return;
    const indent = depth > 0 ? `${"— ".repeat(Math.min(depth, 6))}` : "";
    const statusSuffix = goal.goalStatus && goal.goalStatus !== "active" ? ` (${GOAL_STATUSES[goal.goalStatus]})` : "";
    options.push(`<option value="${escapeHtml(goal.id)}">${escapeHtml(indent + goal.title + statusSuffix)}</option>`);
  });
  dom.goalParent.innerHTML = options.join("");
  const validSelected = selectedParentId && (!editingGoalId || canNestGoal(editingGoalId, selectedParentId, allGoals)) && goalById(selectedParentId);
  dom.goalParent.value = validSelected ? selectedParentId : "";
}

function populateTaskGoalSelect(selectedGoalId = null) {
  if (!dom.taskGoal) return;
  const options = ['<option value="">Kein Ziel</option>'];
  goalTreeOrder(goalsFromIdeas(state.ideas || [])).forEach(({ goal, depth }) => {
    if (goal.goalStatus === "archived" && goal.id !== selectedGoalId) return;
    const indent = depth > 0 ? `${"— ".repeat(Math.min(depth, 6))}` : "";
    const statusSuffix = goal.goalStatus && goal.goalStatus !== "active" ? ` (${GOAL_STATUSES[goal.goalStatus]})` : "";
    options.push(`<option value="${escapeHtml(goal.id)}">${escapeHtml(indent + goal.title + statusSuffix)}</option>`);
  });
  dom.taskGoal.innerHTML = options.join("");
  dom.taskGoal.value = selectedGoalId && goalById(selectedGoalId) ? selectedGoalId : "";
}

function populateTaskIdeaSelect(selectedIdeaId = null) {
  if (!dom.taskIdea) return;
  const ideas = (state.ideas || []).filter((item) => isPlainIdea(item) && !item.archived);
  const options = ['<option value="">Keine Idee</option>'];
  ideas.forEach((idea) => {
    options.push(`<option value="${escapeHtml(idea.id)}">${escapeHtml(idea.title)}</option>`);
  });
  if (selectedIdeaId) {
    const existing = ideaById(selectedIdeaId);
    if (existing && isPlainIdea(existing) && existing.archived) {
      options.push(`<option value="${escapeHtml(existing.id)}">${escapeHtml(existing.title)} (Archiv)</option>`);
    }
  }
  dom.taskIdea.innerHTML = options.join("");
  dom.taskIdea.value = selectedIdeaId && ideaById(selectedIdeaId) ? selectedIdeaId : "";
}

/**
 * Idempotently converts an idea into a goal, switches to the Goals view,
 * and offers an undo toast that restores the original idea snapshot.
 */
function convertIdeaToGoalAndOpen(ideaId) {
  const index = (state.ideas || []).findIndex((item) => item.id === ideaId);
  if (index < 0) return null;
  const original = clone(state.ideas[index]);
  const outcome = convertIdeaToGoal(state.ideas[index]);
  if (!outcome.ok || !outcome.goal) {
    if (outcome.reason === "converted_to_task") {
      showToast("Diese Idee wurde bereits in eine Aufgabe umgewandelt.");
    } else if (outcome.reason === "archived") {
      showToast("Hol die Idee zuerst aus dem Archiv zurück, um sie in ein Ziel umzuwandeln.");
    }
    return null;
  }
  if (outcome.alreadyGoal) {
    ui.selectedGoalId = outcome.goal.id;
    ui.view = "goals";
    applyView("goals");
    showToast(`„${outcome.goal.title}“ ist bereits ein Ziel.`);
    return outcome.goal;
  }
  state.ideas[index] = outcome.goal;
  ui.selectedGoalId = outcome.goal.id;
  const migratedTaskIds = [];
  (state.tasks || []).forEach((task) => {
    if (task.ideaId === ideaId) {
      task.ideaId = null;
      task.goalId = outcome.goal.id;
      migratedTaskIds.push(task.id);
    }
  });
  state.isDemo = false;
  saveState();
  ui.view = "goals";
  applyView("goals");
  renderAll();
  showToast(`Ziel erstellt: „${outcome.goal.title}“`, {
    label: "Rückgängig",
    action: () => {
      const idx = (state.ideas || []).findIndex((item) => item.id === original.id);
      if (idx >= 0) {
        state.ideas[idx] = original;
        migratedTaskIds.forEach((tid) => {
          const t = state.tasks.find((item) => item.id === tid);
          if (t) {
            t.goalId = null;
            t.ideaId = original.id;
          }
        });
        saveState();
        renderAll();
      }
    },
  });
  return outcome.goal;
}

function runwayStatus(runway) {
  if (!runway) return { text: "", tone: "ok" };
  if (runway.status === RUNWAY_STATUS.achieved) return { text: "Alle Aufgaben erledigt", tone: "ok" };
  if (runway.status === RUNWAY_STATUS.past) return { text: `Zieldatum vorbei (${formatDayShort(parseISODate(runway.targetDate))})`, tone: "over" };
  if (runway.status === RUNWAY_STATUS.overrun) {
    return {
      tone: "over",
      text: runway.extrapolated
        ? `Braucht ≈ ${formatDuration(runway.requiredMinutesPerWeek * 60, "short")}/Wo · Luft ~${formatDuration((runway.weeklySlack || 0) * 60, "short")}/Wo`
        : `Bis ${formatDayShort(parseISODate(runway.targetDate))} fehlen ≈ ${formatDuration(runway.shortfallMinutes * 60, "short")}`,
    };
  }
  if (runway.status === RUNWAY_STATUS.tight) {
    return {
      tone: "tight",
      text: runway.extrapolated
        ? `Knapp: ≈ ${formatDuration(runway.requiredMinutesPerWeek * 60, "short")}/Wo nötig`
        : `Knapp bis ${formatDayShort(parseISODate(runway.targetDate))} (${formatDuration(Math.max(0, runway.reserveMinutes) * 60, "short")} Reserve)`,
    };
  }
  if (runway.status === RUNWAY_STATUS.onTrack) {
    return {
      tone: "ok",
      text: runway.extrapolated
        ? `Auf Kurs (≈ ${formatDuration(runway.requiredMinutesPerWeek * 60, "short")}/Wo · über 3 Wo geschätzt)`
        : `Passt bis ${formatDayShort(parseISODate(runway.targetDate))} (+${formatDuration(Math.max(0, runway.reserveMinutes) * 60, "short")} Luft)`,
    };
  }
  return { text: "", tone: "ok" };
}

function runwaySummaryMarkup(goal, runway) {
  if (!runway) return "";
  const timeParts = [];
  if (runway.spentMinutes > 0) timeParts.push(`${formatDuration(runway.spentMinutes * 60, "short")} erfasst`);
  if (runway.remainingMinutes > 0) timeParts.push(`≈ ${formatDuration(runway.remainingMinutes * 60, "short")} offen`);
  if (runway.unplannedCount > 0) {
    timeParts.push(`${runway.unplannedCount} ungeplant`);
  }
  const { text: statusText, tone } = runwayStatus(runway);
  const lineParts = [
    timeParts.length ? `<span>${escapeHtml(timeParts.join(" · "))}</span>` : "",
    statusText ? `<span class="goal-runway-status is-${tone}">${escapeHtml(statusText)}</span>` : "",
  ].filter(Boolean);

  const quickMove = runway.nextCandidate && runway.suggestedMove && (goal.goalStatus || "active") === "active"
    ? `<button type="button" class="triage-btn goal-runway-pull" data-goal-quick-schedule="${escapeHtml(runway.nextCandidate.id)}" data-target-day="${escapeHtml(runway.suggestedMove.day)}" aria-label="Nächsten Schritt „${escapeHtml(runway.nextCandidate.title)}“ am ${escapeHtml(formatDayLong(parseISODate(runway.suggestedMove.day)))} einplanen">
        <span>Nächster Schritt → ${escapeHtml(formatDayShort(parseISODate(runway.suggestedMove.day)))}</span>
      </button>`
    : "";

  if (!lineParts.length && !quickMove) return "";
  return `
    <div class="goal-runway" data-runway-tone="${tone}">
      <div class="goal-runway-text">${lineParts.join('<span aria-hidden="true"> · </span>')}</div>
      ${quickMove}
    </div>`;
}

const GOAL_SORTS = {
  progress: (a, b) => a.progress.percent - b.progress.percent || b.progress.open - a.progress.open,
  open: (a, b) => b.progress.open - a.progress.open || a.goal.title.localeCompare(b.goal.title, "de"),
  recent: (a, b) => (b.goal.updatedAt || 0) - (a.goal.updatedAt || 0),
  title: (a, b) => a.goal.title.localeCompare(b.goal.title, "de"),
};

function moveGoalToParent(goalId, targetParentId) {
  const goal = goalById(goalId);
  if (!goal) return false;
  const normalizedTarget = targetParentId ? String(targetParentId) : null;
  const allGoals = goalsFromIdeas(state.ideas || []);
  if (!canNestGoal(goalId, normalizedTarget, allGoals)) {
    showToast("Ein Ziel kann nicht in sich selbst oder eines seiner Unterziele verschoben werden.");
    return false;
  }
  const previousParentId = goal.parentGoalId || null;
  if (previousParentId === normalizedTarget) return true;
  goal.parentGoalId = normalizedTarget;
  goal.updatedAt = Date.now();
  state.isDemo = false;
  saveState();
  renderAll();
  const parentGoal = normalizedTarget ? goalById(normalizedTarget) : null;
  const msg = parentGoal
    ? `„${goal.title}“ ist jetzt Unterziel von „${parentGoal.title}“.`
    : `„${goal.title}“ aus dem Oberziel herausgelöst.`;
  showToast(msg, {
    label: "Rückgängig",
    action: () => {
      const target = goalById(goalId);
      if (!target) return;
      target.parentGoalId = previousParentId;
      target.updatedAt = Date.now();
      saveState();
      renderAll();
    },
  });
  return true;
}

function goalRowMarkup(entry, runway, depth = 0, childCount = 0) {
  const { goal, progress } = entry;
  const id = escapeHtml(goal.id);
  const status = goal.goalStatus || "active";
  const selected = ui.selectedGoalId === goal.id;
  const category = goal.category ? CATEGORIES[goal.category] : null;
  const flag = runway && (runway.status === RUNWAY_STATUS.overrun || runway.status === RUNWAY_STATUS.past)
    ? '<span class="atlas-flag is-over" title="Zeitplan reicht nicht">!</span>'
    : (runway && runway.status === RUNWAY_STATUS.tight ? '<span class="atlas-flag is-tight" title="Zeitplan knapp">~</span>' : "");
  const taskMeta = progress.total
    ? `<span>${progress.open} offen</span>`
    : (childCount ? `<span>${childCount} ${plural(childCount, "Unterziel", "Unterziele")}</span>` : "<span>keine Aufgaben</span>");
  const meta = [
    `<span class="atlas-status is-${escapeHtml(status)}">${escapeHtml(GOAL_STATUSES[status] || "Aktiv")}</span>`,
    category ? `<span>${escapeHtml(category.label)}</span>` : "",
    taskMeta,
    childCount && progress.total ? `<span>${childCount} ${plural(childCount, "Unterziel", "Unterziele")}</span>` : "",
    goal.targetDate ? `<span>bis ${escapeHtml(formatDayShort(parseISODate(goal.targetDate)))}</span>` : "",
  ].filter(Boolean).join('<span aria-hidden="true">·</span>');
  const depthStyle = depth > 0 ? ` style="--goal-depth:${Math.min(depth, 5)}"` : "";
  const subClass = depth > 0 ? "is-subgoal" : "";
  const isCollapsed = childCount > 0 && ui.collapsedGoals.has(goal.id);
  const toggleBtn = childCount > 0
    ? `<button type="button" class="goal-tree-toggle" data-goal-toggle="${id}" aria-expanded="${!isCollapsed}" aria-label="${isCollapsed ? "Unterziele ausklappen" : "Unterziele einklappen"}" title="${isCollapsed ? "Unterziele ausklappen" : "Unterziele einklappen"}"><svg class="icon" aria-hidden="true"><use href="${isCollapsed ? "#i-chevron-right" : "#i-chevron-down"}"/></svg></button>`
    : "";
  return `
    <li class="atlas-item goal-row is-${escapeHtml(status)} ${subClass} ${selected ? "is-selected" : ""}" data-goal-id="${id}"${depthStyle}>
      <div class="goal-row-inner">
        ${toggleBtn}
        <div role="button" tabindex="0" class="atlas-row" draggable="true" data-goal-id="${id}" data-goal-select="${id}" aria-current="${selected ? "true" : "false"}">
          <span class="atlas-ring" style="--p:${progress.percent}" aria-hidden="true"></span>
          <span class="atlas-row-main">
            <strong>${renderIcon(goal.icon)}${escapeHtml(goal.title)}</strong>
            <small>${meta}</small>
          </span>
          <span class="atlas-row-pct">${flag}${(progress.total || childCount) ? `${progress.percent}%` : "–"}</span>
        </div>
      </div>
    </li>`;
}

function goalCardMarkup(goal, runway = null) {
  const id = escapeHtml(goal.id);
  const title = escapeHtml(goal.title);
  const status = goal.goalStatus || "active";
  const statusLabel = GOAL_STATUSES[status] || "Aktiv";
  const category = goal.category ? CATEGORIES[goal.category] : null;
  const allGoals = goalsFromIdeas(state.ideas || []);
  const ancestors = goalAncestors(goal.id, allGoals).reverse();
  const children = sortGoals(goalChildren(goal.id, allGoals));
  const progress = computeGoalProgress(goal.id, state.tasks || [], allGoals);
  const { open, done } = goalTasks(goal.id, state.tasks || []);

  const catChip = category
    ? `<span class="idea-cat" style="--cat:${category.color};--cat-ink:${category.ink}">${categoryIcon(goal.category)}${escapeHtml(category.label)}</span>`
    : "";
  const targetChip = goal.targetDate
    ? `<span>Zieldatum: ${escapeHtml(formatDayShort(parseISODate(goal.targetDate)))}</span>`
    : "";

  const breadcrumbMarkup = ancestors.length
    ? `<nav class="goal-breadcrumb" aria-label="Übergeordnete Ziele">${ancestors.map((anc) => `<button type="button" class="goal-breadcrumb-link" data-open-goal="${escapeHtml(anc.id)}">${escapeHtml(anc.title)}</button>`).join('<span class="goal-breadcrumb-sep" aria-hidden="true">›</span>')}<button type="button" class="goal-breadcrumb-detach" data-goal-action="detach" data-goal-id="${id}" title="Aus dem Oberziel herauslösen">Herauslösen</button></nav>`
    : "";

  const progressText = progress.total === 0
    ? (children.length ? `${children.filter((c) => c.goalStatus === "achieved").length} von ${children.length} ${plural(children.length, "Unterziel", "Unterzielen")} erreicht` : "Noch keine Aufgaben verknüpft")
    : `${progress.done} von ${progress.total} ${plural(progress.total, "Aufgabe", "Aufgaben")} erledigt${children.length ? " (inkl. Unterziele)" : ""}`;
  const timePctSuffix = runway && (runway.spentMinutes > 0 || runway.remainingMinutes > 0)
    ? ` <small class="goal-time-pct">(${runway.timePercent} % Zeit)</small>`
    : "";

  const moveOptions = ['<option value="">Oberste Ebene</option>'];
  goalTreeOrder(allGoals).forEach(({ goal: candidate, depth }) => {
    if (!canNestGoal(goal.id, candidate.id, allGoals)) return;
    if (candidate.goalStatus === "archived" && candidate.id !== goal.parentGoalId) return;
    const indent = depth > 0 ? `${"— ".repeat(Math.min(depth, 5))}` : "";
    const selectedAttr = candidate.id === goal.parentGoalId ? " selected" : "";
    moveOptions.push(`<option value="${escapeHtml(candidate.id)}"${selectedAttr}>${escapeHtml(indent + candidate.title)}</option>`);
  });

  const subgoalsMarkup = children.length
    ? `<details class="goal-subgoals" open aria-label="Unterziele von ${title}">
        <summary class="goal-subgoals-heading">Unterziele (${children.length})</summary>
        <ul class="goal-subgoals-list">
          ${children.map((child) => {
            const childProg = computeGoalProgress(child.id, state.tasks || [], allGoals);
            const childStatus = child.goalStatus || "active";
            return `<li class="goal-subgoal-item is-${escapeHtml(childStatus)}">
              <button type="button" class="goal-subgoal-link" data-open-goal="${escapeHtml(child.id)}">
                <span class="atlas-ring" style="--p:${childProg.percent}" aria-hidden="true"></span>
                <span class="goal-subgoal-title">${renderIcon(child.icon)}${escapeHtml(child.title)}</span>
                <span class="goal-subgoal-meta">${escapeHtml(GOAL_STATUSES[childStatus] || "Aktiv")} · ${childProg.percent} %</span>
              </button>
              <button type="button" class="triage-btn goal-subgoal-detach" data-goal-detach="${escapeHtml(child.id)}" title="Auf oberste Ebene herauslösen" aria-label="„${escapeHtml(child.title)}“ herauslösen">Herauslösen</button>
            </li>`;
          }).join("")}
        </ul>
      </details>`
    : "";

  const allLinked = [...open, ...done];
  const groups = [
    ["series", "Wiederkehrend", open.filter((t) => t.repeat)],
    ["planned", "Eingeplant", open.filter((t) => t.day && !t.repeat)],
    ["pool", "Noch ohne Tag", open.filter((t) => !t.day)],
    ["done", "Erledigt", done],
    ["cancelled", "Storniert", state.tasks.filter((t) => t.goalId === goal.id && isCancelled(t) && visibleTask(t))],
  ];

  return `
    <article class="atlas-card goal-card is-${escapeHtml(status)}" data-goal-card="${id}">
      <button type="button" class="atlas-back" data-atlas-back="goals"><svg class="icon" aria-hidden="true"><use href="#i-chevron-left"/></svg>Alle Ziele</button>
      <header class="atlas-card-head goal-card-head">
        ${breadcrumbMarkup}
        <div class="goal-card-meta">
          <span class="goal-status-pill is-${escapeHtml(status)}">${escapeHtml(statusLabel)}</span>
          ${catChip}
          ${targetChip}
        </div>
        <h2 class="atlas-title goal-card-title">${renderIcon(goal.icon)}${title}</h2>
        ${goal.notes ? `<p class="goal-card-notes atlas-notes">${richNote(goal.notes)}</p>` : ""}
      </header>
      <div class="atlas-actions goal-card-actions" role="group" aria-label="Aktionen für „${title}“">
        <button type="button" class="triage-btn is-primary" data-goal-action="add-task" data-goal-id="${id}">+ Aufgabe</button>
        <button type="button" class="triage-btn" data-goal-action="add-subgoal" data-goal-id="${id}">+ Unterziel</button>
        <button type="button" class="triage-btn" data-goal-action="dashboard" data-goal-id="${id}"><svg class="icon" aria-hidden="true"><use href="#i-cockpit"/></svg>Cockpit</button>
        <button type="button" class="triage-btn" data-goal-action="edit" data-goal-id="${id}">Bearbeiten</button>
        <label class="goal-move-wrap" title="Übergeordnetes Ziel ändern">
          <span class="sr-only">Verschieben nach</span>
          <select class="goal-move-select" data-goal-move="${id}" aria-label="Ziel verschieben nach">${moveOptions.join("")}</select>
        </label>
      </div>
      <section class="atlas-progress goal-progress" aria-label="Fortschritt: ${progress.percent} Prozent">
        <div class="goal-progress-row">
          <span>${progressText}${timePctSuffix}</span>
          <strong>${progress.percent} %</strong>
        </div>
        ${allLinked.length ? taskMosaicMarkup(allLinked) : `<div class="goal-progress-bar" role="progressbar" aria-label="Fortschritt" aria-valuenow="${progress.percent}" aria-valuemin="0" aria-valuemax="100"><div class="goal-progress-fill" style="width:${progress.percent}%"></div></div>`}
      </section>
      ${subgoalsMarkup}
      ${runwaySummaryMarkup(goal, runway)}
      ${groups.some(([, , items]) => items.length) ? `
        <div class="atlas-task-tools">
          ${taskFilterMarkup(goal.id, allLinked.length)}
          <button type="button" class="triage-btn copy-titles" data-copy-titles="${id}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Aufgabentitel kopieren</button>
        </div>
        ${parentTaskGroupsMarkup(goal, groups, "goal")}`
    : (children.length ? "" : '<p class="atlas-empty-tasks">Noch keine Aufgaben. Mit <strong>+ Aufgabe</strong> legst du Schritte an, die ungeplant bleiben, bis du ihnen einen Tag gibst.</p>')}
    </article>`;
}

function renderGoals() {
  if (!dom.goalsView) return;
  const allGoals = goalsFromIdeas(state.ideas || []);
  const runwayReport = evaluateAllGoalsRunway(state.ideas || [], state.tasks || [], getPlanningContext());
  const filtered = filterGoals(allGoals, { status: ui.goalFilter, query: ui.goalQuery });
  const progressById = new Map(allGoals.map((goal) => [goal.id, computeGoalProgress(goal.id, state.tasks || [], allGoals)]));
  const sortFn = GOAL_SORTS[ui.goalSort];
  const entries = sortFn
    ? filtered.map((goal) => ({ goal, progress: progressById.get(goal.id), depth: 0, childCount: goalChildren(goal.id, allGoals).length })).sort(sortFn)
    : goalTreeOrder(filtered)
        .filter(({ goal }) => !goalAncestors(goal.id, allGoals).some((anc) => ui.collapsedGoals.has(anc.id)))
        .map(({ goal, depth, childCount }) => ({
          goal,
          progress: progressById.get(goal.id),
          depth,
          childCount,
        }));
  if (dom.goalSearch && dom.goalSearch.value !== ui.goalQuery) dom.goalSearch.value = ui.goalQuery;
  if (dom.goalSearchClear) dom.goalSearchClear.hidden = !ui.goalQuery.trim();
  if (dom.goalSort && dom.goalSort.value !== ui.goalSort) dom.goalSort.value = ui.goalSort;

  if (dom.goalsStatusFilter) {
    const counts = { all: allGoals.length };
    allGoals.forEach((goal) => {
      const key = goal.goalStatus || "active";
      counts[key] = (counts[key] || 0) + 1;
    });
    dom.goalsStatusFilter.querySelectorAll("[data-goal-filter]").forEach((btn) => {
      const active = btn.dataset.goalFilter === ui.goalFilter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      const count = btn.querySelector("[data-goal-filter-count]");
      if (count) count.textContent = String(counts[btn.dataset.goalFilter] || 0);
    });
  }

  if (dom.goalsStats) {
    const activeGoals = allGoals.filter((goal) => (goal.goalStatus || "active") === "active");
    const activeIds = new Set(activeGoals.map((goal) => goal.id));
    const activeTasks = (state.tasks || []).filter((task) => !isCancelled(task) && activeIds.has(task.goalId));
    const doneTasks = activeTasks.filter((task) => task.done).length;
    const unplanned = activeTasks.filter((task) => isOpen(task) && !task.day).length;
    dom.goalsStats.innerHTML = statsMarkup([
      ["Aktive Ziele", activeGoals.length],
      ["Offene Aufgaben", activeTasks.length - doneTasks, unplanned ? `${unplanned} ohne Tag` : ""],
      ["Erledigt", activeTasks.length ? `${Math.round((doneTasks / activeTasks.length) * 100)} %` : "–", "der aktiven Ziele"],
    ]);
  }

  if (dom.goalsRunwayBanner) {
    if (runwayReport.competingOverrunCount > 0) {
      dom.goalsRunwayBanner.textContent = runwayReport.competingOverrunCount === 1
        ? "Hinweis zur Ziel-Flugbahn: Ein aktives Ziel überschreitet die verbleibende freie Restzeit bis zu seinem Zieldatum."
        : `Hinweis zur Ziel-Flugbahn: ${runwayReport.competingOverrunCount} aktive Ziele belegen zusammen mehr Restzeit bis zu ihren Zieldaten, als frei ist.`;
      dom.goalsRunwayBanner.hidden = false;
    } else {
      dom.goalsRunwayBanner.hidden = true;
    }
  }

  if (dom.goalsCount) {
    dom.goalsCount.textContent = `${filtered.length} ${plural(filtered.length, "Ziel", "Ziele")}`;
  }
  if (!entries.some((entry) => entry.goal.id === ui.selectedGoalId)) {
    ui.selectedGoalId = entries.length ? entries[0].goal.id : null;
  }
  if (dom.goalsIndex) {
    const grouped = (!ui.goalSort || ui.goalSort === "status") && ui.goalFilter === "all";
    const dropRoot = '<li class="goal-root-dropzone" data-goal-drop-root hidden>Auf oberste Ebene herauslösen</li>';
    let lastStatus = null;
    dom.goalsIndex.innerHTML = dropRoot + entries.map((entry) => {
      const status = entry.goal.goalStatus || "active";
      const heading = grouped && entry.depth === 0 && status !== lastStatus
        ? `<li class="atlas-group" role="presentation">${escapeHtml(GOAL_STATUSES[status] || "Aktiv")}</li>`
        : "";
      if (entry.depth === 0) lastStatus = status;
      return heading + goalRowMarkup(entry, runwayReport.byGoalId.get(entry.goal.id), entry.depth, entry.childCount);
    }).join("");
  }
  if (dom.goalsList) {
    rememberTaskGroups(dom.goalsList);
    const selected = ui.selectedGoalId ? goalById(ui.selectedGoalId) : null;
    dom.goalsList.innerHTML = selected
      ? goalCardMarkup(selected, runwayReport.byGoalId.get(selected.id))
      : "";
    applyParentTaskFilter(dom.goalsList);
  }
  if (dom.goalsEmpty) {
    dom.goalsEmpty.hidden = filtered.length > 0;
    dom.goalsEmpty.textContent = allGoals.length === 0
      ? "Noch keine Ziele angelegt. Wandle eine Idee aus der Inbox in ein Ziel um oder lege oben ein neues Ziel an."
      : "Keine Ziele passend zu diesem Filter gefunden.";
  }
  if (dom.goalsAtlas) {
    dom.goalsAtlas.classList.toggle("is-empty", filtered.length === 0);
    setAtlasDetail(dom.goalsAtlas, ui.atlasDetail.goals && ui.selectedGoalId);
  }
}

function selectGoal(goalId) {
  ui.selectedGoalId = goalId;
  ui.atlasDetail.goals = true;
  renderGoals();
  focusAtlasDetail(dom.goalsList);
}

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

