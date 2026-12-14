import { isOpen, isCancelled } from "./state-model.js";
/*
 * Fokus-Regel: Im Fokusmodus startet nur, was für den heutigen Kalendertag
 * geplant ist. Reine Funktionen ohne DOM.
 *
 * "Heute" ist der Tag der Aufgabe (`task.day`), also bei einem verschobenen
 * Serientermin der neue Tag und nicht das Datum in seiner ID. Überfällige
 * Aufgaben (Tag vor heute) zählen nicht: Sie werden erst nach einer bewussten
 * Neuplanung auf heute fokussierbar. Ein laufender Timer bleibt immer die
 * Fokusaufgabe, auch wenn er vor Mitternacht gestartet wurde.
 */

/** True when the task may be picked or started in the focus today. */
export function isFocusable(task, todayKey) {
  return Boolean(task) && isOpen(task) && task.day === todayKey;
}

/** Open tasks planned for today, in the given order. */
export function focusCandidates(tasks, todayKey) {
  return (tasks || []).filter((task) => isFocusable(task, todayKey));
}

/**
 * The task the focus panels show and the timer starts:
 * the running timer's task, else the chosen focus task if it is focusable
 * today, else the first open task of today, else none.
 */
export function resolveFocus({ activeTask = null, focusTaskId = null, candidates = [] } = {}) {
  if (isOpen(activeTask)) return activeTask;
  return candidates.find((task) => task.id === focusTaskId) || candidates[0] || null;
}

/** Why a task cannot be focused, as a short German reason (or "" when it can). */
export function focusBlockReason(task, todayKey) {
  if (!task) return "Wähle zuerst eine Aufgabe für den Fokus.";
  if (isCancelled(task)) return "Diese Aufgabe wurde storniert.";
  if (task.done) return "Diese Aufgabe ist bereits erledigt.";
  if (!task.day) return "Diese Aufgabe ist noch nicht eingeplant. Plane sie für heute ein, um sie im Fokus zu starten.";
  if (task.day < todayKey) return "Diese Aufgabe ist liegen geblieben. Hol sie erst auf heute, dann kannst du sie fokussieren.";
  if (task.day > todayKey) return "Diese Aufgabe ist für einen anderen Tag geplant. Im Fokus starten nur Aufgaben von heute.";
  return "";
}
