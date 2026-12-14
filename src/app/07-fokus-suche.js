/* --------------------------------------------------------------------------
   Focus search: narrows the tasks the focus can start on. Read-only – it
   never changes a task; only picking a result sets the focus task.
   -------------------------------------------------------------------------- */

const FOCUS_RESULT_LIMIT = 8;

/** Lower-case, umlaut-folded search text of a task (title, category, notes, day, priority). */
function focusSearchText(task) {
  const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
  const date = parseISODate(task.day);
  return fold([
    task.title,
    category.label,
    task.category,
    task.notes,
    WEEKDAYS_LONG[(date.getDay() + 6) % 7],
    formatDayShort(date),
    task.priority !== "normal" ? PRIORITY_LABELS[task.priority] : "",
  ].join(" | "));
}

/**
 * Every word of the query must appear somewhere (AND), in any order.
 * "#term" means a category, found by its label or key ("#Gebe" → Glaube & Gebet).
 */
function filterFocusTasks(tasks, query) {
  const filter = categoryFilter(query);
  const words = fold(splitCategoryQuery(query).words.join(" ")).split(/\s+/).filter(Boolean);
  if (!words.length && !filter) return tasks.slice();
  return tasks.filter((task) => {
    if (!passesCategoryFilter(filter, task.category)) return false;
    const text = focusSearchText(task);
    return words.every((word) => text.includes(word));
  });
}

/**
 * Which categories a "#term" in the query stands for, as buttons. Picking
 * one makes the filter exact ("#gebe" → "#glaube").
 */
function focusCategoryHints(query) {
  const hints = splitCategoryQuery(query).categoryTerms.flatMap((term) => {
    const matches = matchCategories(term);
    if (matches.length === 1 && matches[0].key === term.toLowerCase()) return [];
    return matches.slice(0, 4).map((match) => ({ term, ...match }));
  });
  if (!hints.length) return "";
  return `
    <li class="focus-category-hints">
      <span>Kategorie</span>
      ${hints.map((hint) => {
        const category = CATEGORIES[hint.key];
        return `<button type="button" class="focus-category-chip" data-focus-category="${escapeHtml(hint.key)}" data-focus-term="${escapeHtml(hint.term)}"
          aria-label="Nur Kategorie ${escapeHtml(category.label)} zeigen">${categoryIcon(hint.key)}<span>${escapeHtml(category.label)}</span></button>`;
      }).join("")}
    </li>`;
}

/** Replaces "#term" in the shared query with the exact "#key" of the chosen category. */
function chooseFocusCategory(term, key) {
  ui.focusQuery = (ui.focusQuery || "").split(/(\s+)/)
    .map((token) => (token.toLowerCase() === `#${term.toLowerCase()}` ? `#${key}` : token))
    .join("");
  renderFocusSearch();
}

/**
 * Both focus panels have the same search field. They share one query, so it
 * survives switching between day and week; the scope follows the view:
 * the day view searches the shown day, the week view the shown week.
 */
function focusSearchBoxes() {
  return [
    {
      scope: "week", panel: dom.focusPanel, input: dom.focusSearch, clear: dom.focusSearchClear,
      results: dom.focusResults, status: dom.focusResultsStatus, toggle: dom.focusToggle,
    },
    {
      scope: "day", panel: dom.dayFocusPanel, input: dom.dayFocusSearch, clear: dom.dayFocusSearchClear,
      results: dom.dayFocusResults, status: dom.dayFocusResultsStatus, toggle: dom.dayFocusToggle,
    },
  ].filter((box) => box.input && box.results);
}

/** Open tasks the search of a panel looks through: the shown day or the shown week. */
function focusSearchCandidates(scope) {
  const tasks = scope === "day" ? tasksForDay(isoDate(ui.anchor)) : weekTasks();
  return tasks.filter((task) => isOpen(task));
}

function renderFocusSearch() {
  const running = Boolean(state.activeTimer);
  // A running timer locks the focus; the search would only lead to tasks it cannot start.
  if (running) ui.focusQuery = "";
  focusSearchBoxes().forEach((box) => renderFocusSearchBox(box, running));
}

function renderFocusSearchBox(box, running) {
  const candidates = focusSearchCandidates(box.scope);
  const where = box.scope === "day"
    ? (isoDate(ui.anchor) === isoDate(new Date()) ? "von heute" : `vom ${formatDayShort(ui.anchor)}`)
    : "der Woche";
  box.input.disabled = running;
  box.input.placeholder = running
    ? "Timer läuft – zum Suchen erst stoppen"
    : (candidates.length
      ? `In ${candidates.length} ${plural(candidates.length, "Aufgabe", "Aufgaben")} ${where} suchen …`
      : `Keine offenen Aufgaben ${where}`);
  const query = (ui.focusQuery || "").trim();
  if (box.input.value !== (ui.focusQuery || "")) box.input.value = ui.focusQuery || "";

  box.clear.hidden = !query;
  box.panel.classList.toggle("is-searching", Boolean(query));
  if (!query) {
    box.results.hidden = true;
    box.results.innerHTML = "";
    box.status.textContent = "";
    return;
  }

  const matches = filterFocusTasks(candidates, query);
  const hints = focusCategoryHints(query);
  box.results.hidden = false;
  box.status.textContent = matches.length ? `${matches.length} Treffer` : "Keine Treffer";
  if (!matches.length) {
    const wider = box.scope === "day"
      ? '<button type="button" class="focus-results-reset" data-focus-search-week>In der ganzen Woche suchen</button>'
      : "";
    box.results.innerHTML = `${hints}
      <li class="focus-results-empty">
        <span>Keine offene Aufgabe zu „${escapeHtml(query)}“ ${box.scope === "day" ? "an diesem Tag" : "in dieser Woche"}.</span>
        ${wider}
        <button type="button" class="focus-results-reset" data-focus-search-reset>Suche zurücksetzen</button>
      </li>`;
    return;
  }

  const selectedId = getFocusTask()?.id || null;
  const todayKey = isoDate(new Date());
  // Today's tasks first: they are the ones the focus can start.
  matches.sort((a, b) => Number(isFocusable(b, todayKey)) - Number(isFocusable(a, todayKey)));
  box.results.innerHTML = hints + matches.slice(0, FOCUS_RESULT_LIMIT).map((task) => {
    const category = CATEGORIES[task.category] || CATEGORIES.sonstiges;
    const longDay = formatDayLong(parseISODate(task.day));
    if (!isFocusable(task, todayKey)) {
      // Not today: findable, but it opens the details instead of becoming the focus.
      return `
      <li>
        <button type="button" class="focus-result is-other-day" data-focus-open="${escapeHtml(task.id)}"
          aria-label="${escapeHtml(task.title)}, ${escapeHtml(category.label)}, ${longDay} – nicht heute geplant, Details öffnen">
          <span class="focus-result-dot" style="--cat:${category.color}" aria-hidden="true"></span>
          <span class="focus-result-title">${escapeHtml(task.title)}</span>
          <span class="focus-result-meta">${escapeHtml(category.label)} · ${formatDayShort(parseISODate(task.day))} · <em>nicht heute</em></span>
        </button>
      </li>`;
    }
    return `
      <li>
        <button type="button" class="focus-result ${task.id === selectedId ? "is-selected" : ""}" data-focus-pick="${escapeHtml(task.id)}"
          aria-label="${escapeHtml(task.title)}, ${escapeHtml(category.label)}, heute – als Fokusaufgabe wählen">
          <span class="focus-result-dot" style="--cat:${category.color}" aria-hidden="true"></span>
          <span class="focus-result-title">${escapeHtml(task.title)}</span>
          <span class="focus-result-meta">${escapeHtml(category.label)} · Heute</span>
        </button>
      </li>`;
  }).join("") + (matches.length > FOCUS_RESULT_LIMIT
    ? `<li class="focus-results-more">+ ${matches.length - FOCUS_RESULT_LIMIT} weitere – Suche verfeinern</li>`
    : "");
}

function clearFocusSearch({ refocus = null } = {}) {
  ui.focusQuery = "";
  renderFocusSearch();
  if (refocus) refocus.focus();
}

function pickFocusResult(taskId, box = null) {
  const task = taskById(taskId);
  if (!task || isSettled(task) || state.activeTimer) return;
  if (!guardFocusable(task)) return;
  state.focusTaskId = task.id;
  ui.focusQuery = "";
  saveState();
  renderAll();
  (box ? box.toggle : dom.focusToggle).focus();
  showToast(`Fokus auf „${task.title}“ – starten mit Enter.`);
}

