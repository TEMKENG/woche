/* --------------------------------------------------------------------------
   Zielcockpit: optional dashboard for one goal or idea. The model is pure
   (goal-dashboard.js), the markup too (goal-dashboard-view.js); here only the
   dialog, a few interactions and the one mutation it offers: dependencies.
   -------------------------------------------------------------------------- */

const dashboardUi = {
  parentId: null,
  selected: null,
  historyTypes: new Set(HISTORY_TYPES),
  historyAll: false,
  filter: "",
};

function openDashboard(parentId) {
  const parent = ideaById(parentId);
  if (!parent || !dom.dashboardDialog) return;
  if (dashboardUi.parentId !== parentId) {
    dashboardUi.selected = null;
    dashboardUi.historyAll = false;
    dashboardUi.filter = "";
    dashboardUi.historyTypes = new Set(HISTORY_TYPES);
  }
  dashboardUi.parentId = parentId;
  if (!dom.dashboardDialog.open) dom.dashboardDialog.showModal();
  document.body.classList.add("modal-open");
  dom.dashboardBody.scrollTop = 0;
  renderDashboard();
  const heading = document.getElementById("dashboardHeading");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

function closeDashboard() {
  if (dom.dashboardDialog && dom.dashboardDialog.open) dom.dashboardDialog.close();
  document.body.classList.remove("modal-open");
}

function renderDashboard() {
  if (!dom.dashboardDialog || !dom.dashboardDialog.open) return;
  const parent = ideaById(dashboardUi.parentId);
  if (!parent) {
    closeDashboard();
    return;
  }
  const now = Date.now();
  const model = buildDashboardModel({
    parent,
    tasks: state.tasks || [],
    sessions: state.sessions || [],
    ideas: state.ideas || [],
    todayKey: isoDate(new Date(now)),
    now,
  });
  if (dashboardUi.selected && !model.items.some((item) => item.task.id === dashboardUi.selected)) dashboardUi.selected = null;
  let runwayText = "";
  if (isGoal(parent)) {
    const runway = evaluateAllGoalsRunway(state.ideas || [], state.tasks || [], getPlanningContext()).byGoalId.get(parent.id);
    const status = runwayStatus(runway);
    if (status.text) runwayText = `Ziel-Flugbahn: ${status.text}.`;
  }
  const scroll = dom.dashboardBody.scrollTop;
  const graphScroll = dom.dashboardBody.querySelector("[data-dash-graph]");
  const graphLeft = graphScroll ? graphScroll.scrollLeft : 0;
  const graphTop = graphScroll ? graphScroll.scrollTop : 0;
  dom.dashboardBody.innerHTML = dashboardMarkup(model, {
    allTasks: state.tasks || [],
    selectedId: dashboardUi.selected,
    historyTypes: dashboardUi.historyTypes,
    historyAll: dashboardUi.historyAll,
    runwayText,
  });
  dom.dashboardBody.scrollTop = scroll;
  const newGraph = dom.dashboardBody.querySelector("[data-dash-graph]");
  if (newGraph) {
    newGraph.scrollLeft = graphLeft;
    newGraph.scrollTop = graphTop;
  }
  const filter = dom.dashboardBody.querySelector("[data-dash-filter]");
  if (filter) {
    filter.value = dashboardUi.filter;
    applyDashboardFilter();
  }
  highlightDashboardChain(dashboardUi.selected);
  return newGraph;
}

/** Brings the selected node into the visible part of a large graph. */
function revealDashboardNode(id) {
  const scroller = dom.dashboardBody.querySelector("[data-dash-graph]");
  const node = id && scroller ? scroller.querySelector(`[data-dash-node="${CSS.escape(id)}"]`) : null;
  if (!node) return;
  const box = node.getBBox();
  const svg = scroller.querySelector("svg");
  const scale = svg.getBoundingClientRect().width / Number(svg.getAttribute("width"));
  const matrix = node.transform.baseVal.consolidate();
  const x = (matrix ? matrix.matrix.e : 0) * scale;
  const y = (matrix ? matrix.matrix.f : 0) * scale;
  scroller.scrollTo({ left: Math.max(0, x - (scroller.clientWidth - box.width) / 2), top: Math.max(0, y - (scroller.clientHeight - box.height) / 2), behavior: "auto" });
}

function applyDashboardFilter() {
  const words = fold(dashboardUi.filter).split(/\s+/).filter(Boolean);
  dom.dashboardBody.querySelectorAll("[data-dash-search]").forEach((card) => {
    card.hidden = words.length > 0 && !words.every((word) => fold(card.dataset.dashSearch).includes(word));
  });
}

/** Marks the whole chain (all prerequisites and all dependents) of the selected node. */
function highlightDashboardChain(id) {
  const svg = dom.dashboardBody.querySelector(".dash-graph");
  if (!svg) return;
  svg.classList.toggle("has-selection", Boolean(id));
  if (!id) return;
  const edges = Array.from(svg.querySelectorAll("[data-edge-from]")).map((edge) => ({ from: edge.dataset.edgeFrom, to: edge.dataset.edgeTo }));
  const { up, down } = dependencyChain({ edges }, id);
  svg.querySelectorAll("[data-dash-node]").forEach((node) => {
    const nid = node.dataset.dashNode;
    node.classList.toggle("is-upstream", up.has(nid));
    node.classList.toggle("is-downstream", down.has(nid));
  });
  svg.querySelectorAll("[data-edge-from]").forEach((edge) => {
    const inChain = (edge.dataset.edgeTo === id || up.has(edge.dataset.edgeTo)) && (up.has(edge.dataset.edgeFrom))
      || (edge.dataset.edgeFrom === id || down.has(edge.dataset.edgeFrom)) && down.has(edge.dataset.edgeTo);
    edge.classList.toggle("is-chain", Boolean(inChain));
  });
}

function setTaskDependencies(taskId, ids, message) {
  const task = (state.tasks || []).find((item) => item.id === taskId);
  if (!task) return;
  const before = Array.isArray(task.dependsOn) ? task.dependsOn.slice() : [];
  task.dependsOn = normalizeDependsOn(ids, taskId) || [];
  state.isDemo = false;
  saveState();
  renderAll();
  showToast(message, {
    label: "Rückgängig",
    action: () => {
      const current = (state.tasks || []).find((item) => item.id === taskId);
      if (!current) return;
      current.dependsOn = before;
      saveState();
      renderAll();
    },
  });
}

function addTaskDependency(taskId, prerequisiteId) {
  const task = taskById(taskId);
  const prerequisite = taskById(prerequisiteId);
  if (!task || !prerequisite) return;
  if (wouldCreateCycle(state.tasks || [], taskId, prerequisiteId)) {
    showToast("Diese Verbindung würde einen Kreis bilden und wurde nicht angelegt.");
    return;
  }
  const current = Array.isArray(task.dependsOn) ? task.dependsOn : [];
  if (current.includes(prerequisiteId)) return;
  if (current.length >= DEPENDENCY_LIMIT) {
    showToast(`Eine Aufgabe kann auf höchstens ${DEPENDENCY_LIMIT} andere aufbauen.`);
    return;
  }
  dashboardUi.selected = taskId;
  setTaskDependencies(taskId, [...current, prerequisiteId], `„${task.title}“ baut jetzt auf „${prerequisite.title}“ auf.`);
}

function updateDashboardCursor(chart, event) {
  const points = JSON.parse(chart.dataset.points || "[]");
  if (!points.length) return;
  const rect = chart.getBoundingClientRect();
  const total = Number(chart.dataset.total);
  const left = Number(chart.dataset.left);
  const width = Number(chart.dataset.width);
  const x = ((event.clientX - rect.left) / rect.width) * total;
  const ratio = Math.max(0, Math.min(1, (x - left) / width));
  const index = points.length === 1 ? 0 : Math.round(ratio * (points.length - 1));
  const [day, created, done] = points[index];
  const cursorX = left + (points.length === 1 ? width : (index / (points.length - 1)) * width);
  const cursor = chart.querySelector("[data-dash-cursor]");
  cursor.setAttribute("x1", cursorX);
  cursor.setAttribute("x2", cursorX);
  cursor.hidden = false;
  const tooltip = chart.querySelector("[data-dash-tooltip]");
  const open = created - done;
  const percent = created ? Math.round((done / created) * 100) : 0;
  tooltip.innerHTML = `<strong>${escapeHtml(formatDayShort(parseISODate(day)))}</strong>
    <span>${created} angelegt · ${done} erledigt</span><span>${open} offen · ${percent} %</span>`;
  tooltip.hidden = false;
  const px = (cursorX / total) * rect.width;
  tooltip.style.left = `${Math.min(Math.max(px, 70), rect.width - 70)}px`;
}

function handleDashboardClick(event) {
  const anchor = event.target.closest(".dash-nav a");
  if (anchor) {
    event.preventDefault();
    const target = dom.dashboardBody.querySelector(anchor.getAttribute("href"));
    if (target) target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    return;
  }
  const openTask = event.target.closest("[data-dash-open-task]");
  if (openTask) {
    openTaskDialog(openTask.dataset.dashOpenTask);
    return;
  }
  const select = event.target.closest("[data-dash-select]");
  if (select) {
    dashboardUi.selected = select.dataset.dashSelect || null;
    renderDashboard();
    revealDashboardNode(dashboardUi.selected);
    if (dashboardUi.selected && !select.closest("#dashGraph")) {
      const graph = dom.dashboardBody.querySelector("#dashGraph");
      if (graph) graph.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    }
    return;
  }
  const node = event.target.closest("[data-dash-node]");
  if (node) {
    const id = node.dataset.dashNode;
    dashboardUi.selected = dashboardUi.selected === id ? null : id;
    renderDashboard();
    return;
  }
  const remove = event.target.closest("[data-dash-remove-dep]");
  if (remove) {
    const task = taskById(remove.dataset.dashRemoveDep);
    const prerequisite = taskById(remove.dataset.dep);
    if (!task) return;
    setTaskDependencies(task.id, (task.dependsOn || []).filter((id) => id !== remove.dataset.dep),
      `Verbindung zu „${prerequisite ? prerequisite.title : "Vorgänger"}“ entfernt.`);
    return;
  }
  const type = event.target.closest("[data-dash-history-type]");
  if (type) {
    const key = type.dataset.dashHistoryType;
    if (dashboardUi.historyTypes.has(key)) dashboardUi.historyTypes.delete(key);
    else dashboardUi.historyTypes.add(key);
    renderDashboard();
    return;
  }
  if (event.target.closest("[data-dash-history-all]")) {
    dashboardUi.historyAll = true;
    renderDashboard();
  }
}

if (dom.dashboardDialog) {
  dom.dashboardBody.addEventListener("click", handleDashboardClick);
  dom.dashboardBody.addEventListener("keydown", (event) => {
    const node = event.target.closest("[data-dash-node]");
    if (node && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  });
  dom.dashboardBody.addEventListener("submit", (event) => {
    const form = event.target;
    event.preventDefault();
    if (form.matches("[data-dash-add-dep]")) {
      const prerequisite = form.elements.prerequisite.value;
      if (prerequisite) addTaskDependency(form.dataset.dashAddDep, prerequisite);
    } else if (form.matches("[data-dash-link-form]")) {
      const taskId = form.elements.task.value;
      const prerequisite = form.elements.prerequisite.value;
      if (taskId && prerequisite) addTaskDependency(taskId, prerequisite);
    }
  });
  dom.dashboardBody.addEventListener("input", (event) => {
    if (!event.target.matches("[data-dash-filter]")) return;
    dashboardUi.filter = event.target.value;
    applyDashboardFilter();
  });
  dom.dashboardBody.addEventListener("pointermove", (event) => {
    const chart = event.target.closest("[data-dash-chart]");
    if (chart) updateDashboardCursor(chart, event);
  });
  dom.dashboardBody.addEventListener("pointerout", (event) => {
    const chart = event.target.closest("[data-dash-chart]");
    if (!chart || (event.relatedTarget && chart.contains(event.relatedTarget))) return;
    chart.querySelectorAll("[data-dash-tooltip], [data-dash-cursor]").forEach((el) => { el.hidden = true; });
  });
  dom.dashboardDialog.querySelectorAll("[data-close-dashboard]").forEach((button) => button.addEventListener("click", closeDashboard));
  dom.dashboardDialog.addEventListener("close", () => {
    if (!topOpenDialog()) document.body.classList.remove("modal-open");
  });
}

document.addEventListener("input", (event) => {
  const input = event.target.closest("[data-parent-task-filter]");
  if (!input) return;
  ui.parentTaskFilter = { id: input.dataset.parentTaskFilter, query: input.value };
  applyParentTaskFilter(input.closest(".atlas-detail"));
});

