/* --------------------------------------------------------------------------
   Ideen-Inbox: park a thought in seconds, without day, duration or priority.
   Ideas live in state.ideas, apart from tasks, so they never count as load,
   never block calendar time and never show up in the focus. Only "Zur
   Aufgabe" turns one into a task – through the normal task dialog.
   -------------------------------------------------------------------------- */

function ideaById(ideaId) {
  return (state.ideas || []).find((idea) => idea.id === ideaId) || null;
}

function renderIdeasTabCount() {
  if (!dom.ideasTabCount) return;
  const open = (state.ideas || []).filter((idea) => isPlainIdea(idea) && !idea.archived).length;
  dom.ideasTabCount.hidden = open === 0;
  dom.ideasTabCount.textContent = String(open);
  dom.ideasTabCount.setAttribute("aria-label", `${open} offene ${plural(open, "Idee", "Ideen")}`);
}

function ideaAge(createdAt) {
  const days = daysBetween(new Date(), new Date(createdAt));
  if (days <= 0) return "heute";
  if (days === 1) return "gestern";
  if (days < 14) return `vor ${days} Tagen`;
  const weeks = Math.round(days / 7);
  return weeks < 9 ? `vor ${weeks} Wochen` : `seit ${formatDayShort(new Date(createdAt))}`;
}

/* ---- Shared atlas pieces (goals and ideas) ------------------------------- */

const ATLAS_MOSAIC_LIMIT = 240;

function parentTaskStatus(task, todayKey) {
  if (isCancelled(task)) return "cancelled";
  if (task.done) return "done";
  if (task.repeat && !task.seriesId) return "series";
  if (!task.day) return "unplanned";
  return task.day < todayKey ? "overdue" : "planned";
}

/** One square per task, ordered like a progress bar: done, overdue, planned, without day. */
function taskMosaicMarkup(tasks) {
  if (!tasks.length) return "";
  const todayKey = isoDate(new Date());
  const rank = { done: 0, overdue: 1, planned: 2, unplanned: 3, series: 4 };
  const labels = { done: "erledigt", overdue: "überfällig", planned: "eingeplant", unplanned: "ohne Tag", series: "wiederkehrend" };
  const cells = tasks.map((task) => ({ task, status: parentTaskStatus(task, todayKey) }))
    .sort((a, b) => rank[a.status] - rank[b.status]);
  const counts = cells.reduce((acc, cell) => ({ ...acc, [cell.status]: (acc[cell.status] || 0) + 1 }), {});
  const summary = Object.keys(rank).filter((key) => counts[key]).map((key) => `${counts[key]} ${labels[key]}`).join(", ");
  const shown = cells.slice(0, ATLAS_MOSAIC_LIMIT);
  return `
    <div class="task-mosaic" role="img" aria-label="Aufgabenmosaik: ${escapeHtml(summary)}">
      ${shown.map(({ task, status }) => `<span class="mosaic-cell is-${status}" data-mosaic-task="${escapeHtml(task.id)}" title="${escapeHtml(`${task.title} · ${labels[status]}`)}"></span>`).join("")}
      ${cells.length > shown.length ? `<span class="mosaic-more">+${cells.length - shown.length}</span>` : ""}
    </div>
    <ul class="mosaic-legend" aria-hidden="true">
      ${Object.keys(rank).filter((key) => counts[key]).map((key) => `<li><i class="is-${key}"></i>${counts[key]} ${labels[key]}</li>`).join("")}
    </ul>`;
}

/** Task row used in goal and idea details (`prefix` = "goal" | "idea" keeps the data attributes). */
function parentTaskRowMarkup(task, prefix, todayKey) {
  const tid = escapeHtml(task.id);
  const tTitle = escapeHtml(task.title);
  if (task.repeat && !task.seriesId) return parentSeriesMarkup(task, prefix, todayKey);
  const status = parentTaskStatus(task, todayKey);
  const dayLabel = isISODate(task.day) ? formatDayShort(parseISODate(task.day)) : "Ungeplant";
  const waiting = isOpen(task) && Array.isArray(task.dependsOn) && task.dependsOn.some((id) => {
    const other = taskById(id);
    return other && isOpen(other);
  });
  return `
    <li class="goal-task-item linked-task-item ${task.done ? "is-done" : ""} ${!task.day ? "is-unscheduled" : ""} is-${status}" data-row-task="${tid}" data-task-title="${escapeHtml(fold(task.title))}">
      <button type="button" class="linked-task-check" ${isCancelled(task) ? "disabled" : ""} data-${prefix}-complete-task="${tid}" aria-label="${escapeHtml(task.done ? `„${task.title}“ wieder öffnen` : `„${task.title}“ erledigen`)}" aria-pressed="${task.done}">
        <span aria-hidden="true">${task.done ? "✓" : "○"}</span>
      </button>
      <button type="button" class="goal-task-link linked-task-open ${task.done ? "is-done" : ""}" data-${prefix}-open-task="${tid}">
        <span class="goal-task-title linked-task-title">${priorityMark(task)}${renderIcon(task.icon)}${tTitle}${isCancelled(task) ? " · storniert" : ""}</span>
        ${waiting ? '<span class="task-waiting-tag" title="Wartet auf einen offenen Vorgänger">wartet</span>' : ""}
        <span class="goal-task-day linked-task-day ${!task.day ? "is-unscheduled" : ""} ${status === "overdue" ? "is-overdue" : ""}">${escapeHtml(dayLabel)}</span>
      </button>
      ${!task.day && isOpen(task) ? `<button type="button" class="triage-btn is-quiet linked-task-plan" data-${prefix}-schedule-task="${tid}" aria-label="„${tTitle}“ einplanen">Einplanen</button>` : ""}
    </li>`;
}

const goalTaskGroups = new Map();

/** Grouped, collapsible task lists; the open state of each group survives re-renders. */
function parentTaskGroupsMarkup(parent, groups, prefix) {
  const todayKey = isoDate(new Date());
  const title = escapeHtml(parent.title);
  return groups.filter(([, , items]) => items.length).map(([key, label, items]) => {
    const groupId = `${parent.id}:${key}`;
    const expanded = goalTaskGroups.has(groupId) ? goalTaskGroups.get(groupId) : key !== "done";
    return `<details class="goal-task-group" data-task-group="${escapeHtml(groupId)}" ${expanded ? "open" : ""}>
      <summary><span class="task-group-label">${label}</span><span class="task-group-count">${items.length}</span><button type="button" class="task-group-copy" data-copy-group="${escapeHtml(groupId)}" title="Titel dieser Gruppe kopieren" aria-label="Titel der Gruppe „${label}“ kopieren"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Kopieren</button></summary>
      <ul class="goal-tasks-list" aria-label="${label} – ${title}">${items.map((task) => parentTaskRowMarkup(task, prefix, todayKey)).join("")}</ul>
    </details>`;
  }).join("");
}

function rememberTaskGroups(container) {
  if (!container) return;
  // Native toggle events are queued: read live state before replacing nodes,
  // even when a refresh immediately follows the user's click.
  container.querySelectorAll("[data-task-group]").forEach((group) => {
    goalTaskGroups.set(group.dataset.taskGroup, group.open);
  });
}

function taskFilterMarkup(parentId, count) {
  if (count < 8) return "";
  const value = ui.parentTaskFilter && ui.parentTaskFilter.id === parentId ? ui.parentTaskFilter.query : "";
  return `
    <div class="ideas-search atlas-task-filter" role="search">
      <svg class="icon" aria-hidden="true"><use href="#i-search"/></svg>
      <input type="search" data-parent-task-filter="${escapeHtml(parentId)}" value="${escapeHtml(value)}" placeholder="${count} Aufgaben filtern …" aria-label="Aufgaben dieses Eintrags filtern" autocomplete="off" spellcheck="false">
    </div>`;
}

function applyParentTaskFilter(container) {
  if (!container) return;
  const input = container.querySelector("[data-parent-task-filter]");
  if (!input) return;
  const words = fold(input.value).split(/\s+/).filter(Boolean);
  container.querySelectorAll("[data-task-title]").forEach((row) => {
    row.hidden = words.length > 0 && !words.every((word) => row.dataset.taskTitle.includes(word));
  });
  if (words.length) container.querySelectorAll(".goal-task-group").forEach((group) => { group.open = true; });
}

function statsMarkup(items) {
  return items.map(([label, value, hint]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(String(value))}${hint ? `<small>${escapeHtml(hint)}</small>` : ""}</dd></div>`).join("");
}

/** Narrow screens show either the index or the detail; wide screens always both. */
function setAtlasDetail(atlas, showDetail) {
  if (atlas) atlas.classList.toggle("is-detail", Boolean(showDetail));
}

function focusAtlasDetail(container) {
  if (!container) return;
  const narrow = window.matchMedia("(max-width: 900px)").matches;
  if (narrow) container.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
}

/** Arrow keys move through an atlas index like a list box. */
function handleAtlasKeys(event, selector) {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const rows = Array.from(event.currentTarget.querySelectorAll(selector));
  const index = rows.indexOf(document.activeElement);
  if (index < 0) return;
  event.preventDefault();
  const next = rows[Math.max(0, Math.min(rows.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)))];
  if (next) {
    next.focus();
    next.click();
    next.focus();
  }
}

/* ---- Ideas atlas --------------------------------------------------------- */

function ideaMetaParts(idea) {
  const category = idea.category ? CATEGORIES[idea.category] : null;
  const chip = category
    ? `<span class="idea-cat" style="--cat:${category.color};--cat-ink:${category.ink}">${categoryIcon(idea.category)}${escapeHtml(category.label)}</span>`
    : "";
  const converted = idea.convertedTo
    ? `<span class="idea-converted">→ Aufgabe ${idea.convertedTo.day ? `am ${formatDayShort(parseISODate(idea.convertedTo.day))}` : "(ungeplant)"}</span>`
    : "";
  return [chip, converted, `<span>${idea.archived ? "geparkt " : ""}${ideaAge(idea.createdAt)}</span>`].filter(Boolean);
}

function ideaRowMarkup(idea) {
  const title = escapeHtml(idea.title);
  const id = escapeHtml(idea.id);
  const selected = ui.selectedIdeaId === idea.id;
  const category = idea.category ? CATEGORIES[idea.category] : null;
  const { open: openLinked, done: doneLinked } = ideaTasks(idea.id, state.tasks || []);
  const total = openLinked.length + doneLinked.length;
  const percent = total ? Math.round((doneLinked.length / total) * 100) : 0;
  const side = total
    ? `<span class="atlas-row-side" aria-label="${doneLinked.length} von ${total} Aufgaben erledigt"><span class="atlas-ring is-small" style="--p:${percent}" aria-hidden="true"></span><small>${doneLinked.length}/${total}</small></span>`
    : "";
  return `
    <li class="idea-row atlas-item ${idea.archived ? "is-archived" : ""} ${selected ? "is-selected" : ""}" data-idea-row="${id}">
      <button type="button" class="atlas-row idea-open" data-idea-select="${id}" aria-current="${selected ? "true" : "false"}" aria-describedby="idea-meta-${id}">
        <span class="atlas-glyph" ${category ? `style="--cat:${category.color};--cat-ink:${category.ink}"` : ""} aria-hidden="true">${renderIcon(idea.icon) || categoryIcon(idea.category || "sonstiges")}</span>
        <span class="atlas-row-main">
          <strong>${title}</strong>
          <small class="idea-meta" id="idea-meta-${id}">${ideaMetaParts(idea).join('<span aria-hidden="true">·</span>')}</small>
        </span>
        ${side}
      </button>
    </li>`;
}

function ideaDetailMarkup(idea) {
  const title = escapeHtml(idea.title);
  const id = escapeHtml(idea.id);
  const { open: openLinked, done: doneLinked } = ideaTasks(idea.id, state.tasks || []);
  const linked = [...openLinked, ...doneLinked];
  const actions = idea.archived
    ? `${idea.convertedTo ? "" : `<button type="button" class="triage-btn is-primary" data-idea-action="restore" data-idea-id="${id}" aria-label="„${title}“ zurück in die Inbox">Zurückholen</button>`}
       <button type="button" class="triage-btn" data-idea-action="edit" data-idea-id="${id}">Ansehen</button>
       ${linked.length ? `<button type="button" class="triage-btn" data-idea-action="dashboard" data-idea-id="${id}"><svg class="icon" aria-hidden="true"><use href="#i-cockpit"/></svg>Cockpit</button>` : ""}
       <button type="button" class="triage-btn is-quiet" data-idea-action="delete" data-idea-id="${id}" aria-label="„${title}“ endgültig löschen">Löschen</button>`
    : `<button type="button" class="triage-btn is-primary" data-idea-action="add-task" data-idea-id="${id}" aria-label="Aufgabe zu „${title}“ anlegen">+ Aufgabe</button>
       <button type="button" class="triage-btn" data-idea-action="convert" data-idea-id="${id}" aria-label="„${title}“ als Aufgabe planen">Zur Aufgabe</button>
       <button type="button" class="triage-btn" data-idea-action="to-goal" data-idea-id="${id}" aria-label="„${title}“ in ein Ziel umwandeln">In Ziel umwandeln</button>
       <button type="button" class="triage-btn" data-idea-action="dashboard" data-idea-id="${id}"><svg class="icon" aria-hidden="true"><use href="#i-cockpit"/></svg>Cockpit</button>
       <button type="button" class="triage-btn" data-idea-action="edit" data-idea-id="${id}">Bearbeiten</button>
       <button type="button" class="triage-btn is-quiet" data-idea-action="archive" data-idea-id="${id}" aria-label="„${title}“ archivieren">Archivieren</button>`;
  const groups = [
    ["series", "Wiederkehrend", openLinked.filter((task) => task.repeat)],
    ["open", "Offen", openLinked.filter((task) => !task.repeat)],
    ["done", "Erledigt", doneLinked],
    ["cancelled", "Storniert", state.tasks.filter((t) => t.ideaId === idea.id && isCancelled(t) && visibleTask(t))],
  ];
  const percent = linked.length ? Math.round((doneLinked.length / linked.length) * 100) : 0;
  return `
    <article class="atlas-card idea-detail ${idea.archived ? "is-archived" : ""}" data-idea-detail="${id}">
      <button type="button" class="atlas-back" data-atlas-back="ideas"><svg class="icon" aria-hidden="true"><use href="#i-chevron-left"/></svg>Alle Ideen</button>
      <header class="atlas-card-head">
        <p class="atlas-kicker">${idea.archived ? "Archivierte Idee" : "Idee"}<span aria-hidden="true">·</span>${ideaMetaParts(idea).join('<span aria-hidden="true">·</span>')}</p>
        <h2 class="atlas-title"><button type="button" class="atlas-title-btn" data-idea-action="edit" data-idea-id="${id}" aria-label="Idee „${title}“ bearbeiten">${renderIcon(idea.icon)}${title}</button></h2>
        ${idea.notes ? `<p class="idea-notes atlas-notes" data-idea-action="edit" data-idea-id="${id}">${richNote(idea.notes)}</p>` : ""}
      </header>
      <div class="atlas-actions idea-actions" role="group" aria-label="Aktionen für „${title}“">${actions}</div>
      ${groups.some(([, , items]) => items.length) ? `
        <section class="atlas-progress" aria-label="Fortschritt: ${percent} Prozent">
          <div class="goal-progress-row"><span>${doneLinked.length} von ${linked.length} ${plural(linked.length, "Aufgabe", "Aufgaben")} erledigt</span><strong>${percent} %</strong></div>
          ${taskMosaicMarkup(linked)}
        </section>
        <div class="atlas-task-tools">
          ${taskFilterMarkup(idea.id, linked.length)}
          <button type="button" class="triage-btn copy-titles" data-copy-titles="${id}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Aufgabentitel kopieren</button>
        </div>
        ${parentTaskGroupsMarkup(idea, groups, "idea")}`
    : `<p class="atlas-empty-tasks">${idea.archived ? "Keine verknüpften Aufgaben." : "Noch keine Aufgaben. Mit <strong>+ Aufgabe</strong> legst du Schritte an, die ungeplant bleiben, bis du ihnen einen Tag gibst."}</p>`}
    </article>`;
}

function renderIdeas() {
  if (!dom.ideasView) return;
  const ideas = state.ideas || [];
  const query = ui.ideaQuery.trim();
  const { open, archived } = partitionIdeas(filterIdeas(ideas, query));
  const plain = ideas.filter((idea) => isPlainIdea(idea));
  const totalOpen = plain.filter((idea) => !idea.archived).length;
  const totalArchived = plain.filter((idea) => idea.archived).length;

  if (dom.ideaSearch.value !== ui.ideaQuery) dom.ideaSearch.value = ui.ideaQuery;
  dom.ideaSearchClear.hidden = !query;
  dom.ideasCount.textContent = query
    ? `${open.length + archived.length} ${plural(open.length + archived.length, "Treffer", "Treffer")} zu „${query}“`
    : `${totalOpen} ${plural(totalOpen, "Idee", "Ideen")} geparkt`;

  const visible = [...open, ...archived];
  if (!visible.some((idea) => idea.id === ui.selectedIdeaId)) {
    ui.selectedIdeaId = open.length ? open[0].id : null;
  }
  const selected = ui.selectedIdeaId ? ideaById(ui.selectedIdeaId) : null;

  if (dom.ideasStats) {
    const withTasks = plain.filter((idea) => !idea.archived && (state.tasks || []).some((task) => task.ideaId === idea.id)).length;
    dom.ideasStats.innerHTML = statsMarkup([
      ["Inbox", totalOpen],
      ["Mit Aufgaben", withTasks],
      ["Archiv", totalArchived],
    ]);
  }

  rememberTaskGroups(dom.ideaDetail);
  dom.ideasList.innerHTML = open.map(ideaRowMarkup).join("");
  dom.ideasEmpty.hidden = open.length > 0;
  dom.ideasEmpty.textContent = query
    ? (archived.length ? "In der Inbox nichts dazu – aber im Archiv." : `Keine Idee zu „${query}“.`)
    : "Noch nichts geparkt. Halte oben fest, was dir durch den Kopf geht – ohne Datum, ohne Dauer.";

  dom.ideasArchive.hidden = totalArchived === 0;
  dom.ideasArchiveCount.textContent = String(query ? archived.length : totalArchived);
  dom.ideasArchiveList.innerHTML = archived.map(ideaRowMarkup).join("");
  if (query && archived.length && !open.length) dom.ideasArchive.open = true;
  if (selected && selected.archived) dom.ideasArchive.open = true;

  if (dom.ideaDetail) {
    dom.ideaDetail.innerHTML = selected
      ? ideaDetailMarkup(selected)
      : '<div class="atlas-placeholder"><p>Wähle links eine Idee, um ihre Aufgaben und Aktionen zu sehen.</p></div>';
    applyParentTaskFilter(dom.ideaDetail);
  }
  setAtlasDetail(dom.ideasAtlas, ui.atlasDetail.ideas && selected);
}

/** Adds a parked idea (with undo) and returns it. */
function addIdea({ title, icon = null, notes = "", category = null }) {
  const idea = createIdea({ icon, id: uid("idea"), title, notes, category });
  if (!idea) return null;
  state.ideas = state.ideas || [];
  state.ideas.push(idea);
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(`Idee geparkt: „${idea.title}“`, {
    label: "Rückgängig",
    action: () => {
      state.ideas = state.ideas.filter((item) => item.id !== idea.id);
      saveState();
      renderAll();
    },
  });
  return idea;
}

function captureIdeaFromInput() {
  const { title, category } = parseIdeaText(dom.ideaCaptureInput.value);
  if (!title) {
    dom.ideaCaptureInput.focus();
    return;
  }
  addIdea({ title, category });
  dom.ideaCaptureInput.value = "";
  dom.ideaCaptureInput.focus();
}

function populateIdeaCategorySelect() {
  if (!dom.ideaCategory) return;
  dom.ideaCategory.innerHTML = '<option value="">Ohne Kategorie</option>'
    + Object.entries(CATEGORIES).map(([key, category]) => `<option value="${key}" ${category.archived ? "disabled" : ""}>${escapeHtml(category.label)}${category.archived ? " (archiviert)" : ""}</option>`).join("");
}

/** Opens the small idea dialog: empty for a quick capture (key I), filled to edit. */
function openIdeaDialog(ideaId = null) {
  const idea = ideaId ? ideaById(ideaId) : null;
  if (ideaId && !idea) return;
  ui.editingIdeaId = idea ? idea.id : null;
  dom.ideaForm.reset();
  dom.ideaTitle.setCustomValidity("");
  dom.ideaDialogKicker.textContent = idea ? (idea.archived ? "Archivierte Idee" : "Idee") : "Idee parken";
  dom.ideaDialogHeading.textContent = idea ? "Idee ansehen und bearbeiten" : "Was geht dir durch den Kopf?";
  setIconPicker("idea", idea?.icon);
  dom.ideaTitle.value = idea ? idea.title : "";
  dom.ideaNotes.value = idea ? idea.notes : "";
  dom.ideaCategory.value = idea && idea.category ? idea.category : "";
  dom.saveIdeaBtn.textContent = idea ? "Speichern" : "Parken";
  dom.deleteIdeaBtn.hidden = !idea;
  dom.convertIdeaBtn.hidden = !idea || Boolean(idea.convertedTo) || isGoal(idea);
  if (dom.convertIdeaToGoalBtn) {
    dom.convertIdeaToGoalBtn.hidden = !idea || Boolean(idea.convertedTo) || Boolean(idea.archived) || isGoal(idea);
  }
  ui.ideaFormStart = ideaFormSnapshot();
  hideCloseGuard(dom.ideaDialog);
  if (!dom.ideaDialog.open) dom.ideaDialog.showModal();
  document.body.classList.add("modal-open");
  window.setTimeout(() => {
    dom.ideaTitle.focus();
    if (idea) dom.ideaTitle.select();
  }, 40);
}

function ideaFormSnapshot() {
  return JSON.stringify([iconValue("idea"), dom.ideaTitle.value.trim(), dom.ideaNotes.value.trim(), dom.ideaCategory.value]);
}

