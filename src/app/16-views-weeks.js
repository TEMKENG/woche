/* --------------------------------------------------------------------------
   Views + weeks
   -------------------------------------------------------------------------- */

function syncViewTabs() {
  dom.viewTabs.forEach((tab) => {
    const isActive = tab.dataset.view === ui.view;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-pressed", String(isActive));
  });
}

const VIEW_ORDER = ["day", "week", "calendar", "review", "ideas", "goals"];
const KEYBOARD_HINTS = {
  day: [["S", "Schnellzeile"], ["/", "Fokus-Suche"], ["M", "Verschieben"], ["I", "Idee"], ["N", "Neue Aufgabe"], ["← →", "Tag"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  calendar: [["N", "Neue Aufgabe"], ["← →", "Zeitraum"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  week: [["S", "Schnellzeile"], ["/", "Fokus-Suche"], ["F", "Tage falten"], ["M", "Verschieben"], ["I", "Idee"], ["N", "Neue Aufgabe"], ["← →", "Woche"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  review: [["← →", "Woche"], ["T", "Heute"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  ideas: [["I", "Idee parken"], ["N", "Neue Aufgabe"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
  goals: [["N", "Neue Aufgabe"], ["1 2 3 4 5 6", "Ansicht"], ["Alt+Q", "Fenster schließen"]],
};

/**
 * Updates synchronously, then lets the visible view slide in from the
 * direction of time. A plain CSS animation is used on purpose: the View
 * Transitions API routes clicks to the root while it runs, which would
 * swallow quick follow-up clicks.
 */
function withTransition(direction, update) {
  update();
  if (reducedMotion.matches) return;
  const view = [dom.dayView, dom.weekView, dom.reviewView, dom.ideasView, dom.goalsView].find((element) => element && !element.hidden);
  if (!view) return;
  view.classList.remove("is-entering-next", "is-entering-prev");
  void view.offsetWidth;
  view.classList.add(`is-entering-${direction}`);
  view.addEventListener("animationend", () => {
    view.classList.remove("is-entering-next", "is-entering-prev");
  }, { once: true });
}

function renderKeyboardHints() {
  if (!dom.keyboardHints) return;
  dom.keyboardHints.innerHTML = (KEYBOARD_HINTS[ui.view] || KEYBOARD_HINTS.week)
    .map(([keys, label]) => `<span>${keys.split(" ").map((key) => `<kbd>${escapeHtml(key)}</kbd>`).join("")} ${escapeHtml(label)}</span>`)
    .join("");
}

/** Shows a view without drawing its content (init draws everything once in renderAll). */
function showView(view) {
  dom.dayView.hidden = view !== "day";
  dom.weekView.hidden = view !== "week";
  dom.reviewView.hidden = view !== "review";
  dom.calendarView.hidden = view !== "calendar";
  dom.ideasView.hidden = view !== "ideas";
  if (dom.goalsView) dom.goalsView.hidden = view !== "goals";
  syncViewTabs();
  renderKeyboardHints();
  updateDocumentTitle();
}

function applyView(view) {
  showView(view);
  // Hidden views are not kept up to date: the newly shown one is drawn now,
  // unless it was already drawn from the latest render pass.
  const todayKey = isoDate(new Date());
  const current = ui.drawnGeneration[view] === ui.renderGeneration
    && ui.planContext && ui.planContext.todayKey === todayKey;
  if (!current) {
    ui.inRenderPass = true;
    try {
      if (!ui.planContext || ui.planContext.todayKey !== todayKey) refreshPlanningContext();
      renderViewContent(view);
      ui.drawnGeneration[view] = ui.renderGeneration;
    } finally {
      ui.inRenderPass = false;
    }
  }
  if (state.activeTimer) updateLiveUI();
}

function switchView(view) {
  if (!VIEW_ORDER.includes(view) || view === ui.view) {
    if (view === ui.view) window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    return;
  }
  const direction = VIEW_ORDER.indexOf(view) > VIEW_ORDER.indexOf(ui.view) ? "next" : "prev";
  ui.view = view;
  withTransition(direction, () => applyView(view));
  if (view !== "review") {
    try { window.localStorage.setItem(VIEW_STORAGE_KEY, view); } catch (error) { /* local storage may be blocked */ }
  }
  window.scrollTo({ top: 0, behavior: "auto" });
}

function shiftWeek(amount) {
  ui.anchor = addDays(ui.anchor, amount * 7);
  withTransition(amount > 0 ? "next" : "prev", () => {
    renderAll();
    dom.board.scrollLeft = 0;
  });
}

function shiftDay(amount) {
  ui.anchor = addDays(ui.anchor, amount);
  withTransition(amount > 0 ? "next" : "prev", renderAll);
}

/** Arrow navigation follows the current view: one day in the day view, one week elsewhere. */
function shiftPeriod(amount) {
  if (ui.view === "ideas") return; // ideas have no time to browse
  if (ui.view === "day") shiftDay(amount);
  else if (ui.view === "calendar") shiftCalendar(amount);
  else shiftWeek(amount);
}

function goToToday() {
  const before = isoDate(ui.anchor);
  ui.anchor = new Date();
  const after = isoDate(ui.anchor);
  withTransition(after >= before ? "next" : "prev", () => {
    renderAll();
    dom.board.scrollLeft = 0;
  });
}

function selectDay(dayKey) {
  if (!isISODate(dayKey)) return;
  const before = isoDate(ui.anchor);
  ui.anchor = parseISODate(dayKey);
  withTransition(dayKey >= before ? "next" : "prev", renderAll);
}

