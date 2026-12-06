import { isoDate, parseISODate, startOfWeek } from "./date-utils.js";

/**
 * Day clock: notices when the local calendar day changes while the app stays
 * open, without polling every second.
 *
 * - One timeout is armed for the next local midnight. It is computed from the
 *   local calendar (not "now + 24 h"), so 23- and 25-hour days around a
 *   daylight-saving switch and any time zone are handled by the browser.
 * - The timeout is capped (default 1 h). Timers can stall while a laptop
 *   sleeps or a background tab is frozen, and the system time zone or clock
 *   can change; a capped re-arm catches all of that at negligible cost.
 * - Returning to the tab (visibilitychange, focus, pageshow from bfcache)
 *   checks immediately, so a tab left open overnight is current the moment
 *   it is looked at.
 */

export const DAY_CHECK_MAX_DELAY_MS = 60 * 60 * 1000;
// Timers may fire a few milliseconds before the wall clock reaches midnight.
const MIDNIGHT_SLACK_MS = 500;

/** Milliseconds from `now` until the next local midnight. */
export function msUntilNextLocalDay(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

/**
 * Where the view anchor should go after the calendar day moved on.
 * The view only follows "today" when it was showing today: the previous day
 * in the day view, or the previous day's week in the week and review views.
 * A day or week the user picked on purpose stays put. Returns the new anchor,
 * or null to keep the current one.
 */
export function followAnchor(anchor, previousDayKey, view, now = new Date()) {
  const anchorKey = isoDate(anchor);
  if (anchorKey === previousDayKey) return new Date(now);
  if (view === "day") return null;
  const shownWeek = isoDate(startOfWeek(anchor));
  const previousWeek = isoDate(startOfWeek(parseISODate(previousDayKey)));
  return shownWeek === previousWeek ? new Date(now) : null;
}

/**
 * Starts watching for day changes and calls `onDayChange(todayKey, previousKey)`
 * once per change. Dependencies are injectable for tests.
 */
export function createDayWatcher({
  onDayChange,
  now = () => new Date(),
  timers = window,
  target = window,
  doc = document,
  maxDelay = DAY_CHECK_MAX_DELAY_MS,
} = {}) {
  let current = isoDate(now());
  let handle = null;

  function schedule() {
    if (handle !== null) timers.clearTimeout(handle);
    const delay = Math.min(msUntilNextLocalDay(now()) + MIDNIGHT_SLACK_MS, maxDelay);
    handle = timers.setTimeout(check, delay);
  }

  function check() {
    const today = isoDate(now());
    if (today !== current) {
      const previous = current;
      current = today;
      try {
        onDayChange(today, previous);
      } catch (error) {
        console.warn("woche: day change handling failed", error);
      }
    }
    schedule();
  }

  const onVisibility = () => { if (!doc.hidden) check(); };
  doc.addEventListener("visibilitychange", onVisibility);
  target.addEventListener("focus", check);
  target.addEventListener("pageshow", check);
  schedule();

  return {
    check,
    get today() { return current; },
    stop() {
      if (handle !== null) timers.clearTimeout(handle);
      handle = null;
      doc.removeEventListener("visibilitychange", onVisibility);
      target.removeEventListener("focus", check);
      target.removeEventListener("pageshow", check);
    },
  };
}
