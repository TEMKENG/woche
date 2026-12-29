/* ==========================================================================
   schema-registry.js — Zentrale Schema-Registry & Vorwärtskompatibilität
   Deklarative Beschreibung aller bekannten Felder für Aufgaben, Ideen/Ziele
   und Zeitbuchungen. Dient als Single Source of Truth für Feldlisten,
   Dialogfelder, Konflikt-Labels und das unveränderte Durchreichen unbekannter
   Felder künftiger Versionen (Forward Compatibility).
   Reine Funktionen ohne DOM-Zugriff.
   ========================================================================== */

export const TASK_FIELD_REGISTRY = {
  id: { type: "string", default: null, clearValue: null, label: "ID", dialog: false, occurrenceDialog: false, sync: "identity" },
  title: { type: "string", default: "", clearValue: "", label: "Titel", dialog: true, occurrenceDialog: true, sync: "lww" },
  icon: { type: "string|null", default: null, clearValue: null, label: "Icon", dialog: true, occurrenceDialog: false, sync: "lww" },
  notes: { type: "string", default: "", clearValue: "", label: "Notiz", dialog: true, occurrenceDialog: true, sync: "lww" },
  nextStep: { type: "string", default: "", clearValue: "", label: "Nächster Schritt", dialog: true, occurrenceDialog: true, sync: "lww" },
  day: { type: "isoDate|null", default: null, clearValue: null, label: "Tag", dialog: true, occurrenceDialog: true, sync: "lww" },
  category: { type: "categoryKey", default: "sonstiges", clearValue: "sonstiges", label: "Kategorie", dialog: true, occurrenceDialog: true, sync: "lww" },
  priority: { type: "priority", default: "normal", clearValue: "normal", label: "Priorität", dialog: true, occurrenceDialog: true, sync: "lww" },
  estimate: { type: "minutes", default: 30, clearValue: 30, label: "Dauer", dialog: true, occurrenceDialog: true, sync: "lww" },
  spent: { type: "seconds", default: 0, clearValue: 0, label: "Erfasste Zeit", dialog: false, occurrenceDialog: false, sync: "derived" },
  done: { type: "boolean", default: false, clearValue: false, label: "Erledigt-Status", dialog: false, occurrenceDialog: false, sync: "lww" },
  completedAt: { type: "timestamp|null", default: null, clearValue: null, label: "Erledigt am", dialog: false, occurrenceDialog: false, sync: "lww" },
  cancelledAt: { type: "timestamp|null", default: null, clearValue: null, label: "Storniert am", dialog: false, occurrenceDialog: false, sync: "lww" },
  createdAt: { type: "timestamp", default: 0, clearValue: 0, label: "Erstellt am", dialog: false, occurrenceDialog: false, sync: "immutable" },
  deferrals: { type: "integer", default: 0, clearValue: 0, label: "Verschiebungen", dialog: false, occurrenceDialog: false, sync: "lww" },
  time: { type: "clock|null", default: null, clearValue: null, label: "Uhrzeit", dialog: true, occurrenceDialog: true, sync: "lww" },
  repeat: { type: "rule|null", default: null, clearValue: null, label: "Wiederholung", dialog: true, occurrenceDialog: false, sync: "lww" },
  deadline: { type: "isoDate|null", default: null, clearValue: null, label: "Frist", dialog: true, occurrenceDialog: false, sync: "lww" },
  goalId: { type: "id|null", default: null, clearValue: null, label: "Ziel", dialog: true, occurrenceDialog: false, sync: "lww" },
  ideaId: { type: "id|null", default: null, clearValue: null, label: "Idee", dialog: true, occurrenceDialog: false, sync: "lww" },
  dependsOn: { type: "id[]|null", default: null, clearValue: null, label: "Abhängig von", dialog: false, occurrenceDialog: false, sync: "lww" },
  meta: { type: "meta", default: null, clearValue: null, label: "Sync-Metadaten", dialog: false, occurrenceDialog: false, sync: "meta" },
};

// Virtuelle Felder expandierter Serien-Instanzen; nie als Task gespeichert.
export const VIRTUAL_OCCURRENCE_FIELDS = ["seriesId", "occurrenceKey", "isOccurrence"];

export const IDEA_FIELD_REGISTRY = {
  id: { type: "string", default: null, clearValue: null, label: "ID", dialog: false, sync: "identity" },
  title: { type: "string", default: "", clearValue: "", label: "Titel", dialog: true, sync: "lww" },
  icon: { type: "string|null", default: null, clearValue: null, label: "Icon", dialog: true, sync: "lww" },
  notes: { type: "string", default: "", clearValue: "", label: "Notiz", dialog: true, sync: "lww" },
  category: { type: "categoryKey|null", default: null, clearValue: null, label: "Kategorie", dialog: true, sync: "lww" },
  archived: { type: "boolean", default: false, clearValue: false, label: "Archiv-Status", dialog: false, sync: "lww" },
  convertedTo: { type: "object|null", default: null, clearValue: null, label: "Umgewandelt in", dialog: false, sync: "lww" },
  createdAt: { type: "timestamp", default: 0, clearValue: 0, label: "Erstellt am", dialog: false, sync: "immutable" },
  updatedAt: { type: "timestamp", default: 0, clearValue: 0, label: "Aktualisiert am", dialog: false, sync: "lww" },
  meta: { type: "meta", default: null, clearValue: null, label: "Sync-Metadaten", dialog: false, sync: "meta" },
  kind: { type: "string", default: "idea", clearValue: "idea", label: "Typ", dialog: false, sync: "lww" },
  goalStatus: { type: "goalStatus", default: "active", clearValue: "active", label: "Ziel-Status", dialog: true, sync: "lww" },
  targetDate: { type: "isoDate|null", default: null, clearValue: null, label: "Zieldatum", dialog: true, sync: "lww" },
  convertedAt: { type: "timestamp|null", default: null, clearValue: null, label: "Umgewandelt am", dialog: false, sync: "lww" },
  parentGoalId: { type: "id|null", default: null, clearValue: null, label: "Oberziel", dialog: true, sync: "lww" },
};

export const SESSION_FIELD_REGISTRY = {
  id: { type: "string", default: null, clearValue: null, label: "ID", sync: "identity" },
  taskId: { type: "id", default: null, clearValue: null, label: "Aufgabe", sync: "immutable" },
  date: { type: "isoDate", default: null, clearValue: null, label: "Tag", sync: "lww" },
  seconds: { type: "seconds", default: 0, clearValue: 0, label: "Dauer", sync: "lww" },
  endedAt: { type: "timestamp|null", default: null, clearValue: null, label: "Beendet am", sync: "lww" },
  source: { type: "string", default: "manual", clearValue: "manual", label: "Quelle", sync: "immutable" },
  note: { type: "string", default: "", clearValue: "", label: "Notiz", sync: "lww" },
  createdAt: { type: "timestamp", default: 0, clearValue: 0, label: "Erstellt am", sync: "immutable" },
  meta: { type: "meta", default: null, clearValue: null, label: "Sync-Metadaten", sync: "meta" },
};

/** Set aller bekannten Feldnamen einer Registry (optional inkl. Zusatzfelder). */
export function registryFieldNames(registry, extra = []) {
  return new Set([...Object.keys(registry || {}), ...(Array.isArray(extra) ? extra : [])]);
}

/** Konflikt-Labels als flaches Dictionary (Feldname -> deutsche Bezeichnung). */
export function registryConflictLabels(registries = [TASK_FIELD_REGISTRY, IDEA_FIELD_REGISTRY, SESSION_FIELD_REGISTRY]) {
  const labels = {};
  for (const reg of registries) {
    if (!reg || typeof reg !== "object") continue;
    for (const [key, spec] of Object.entries(reg)) {
      if (spec && typeof spec.label === "string" && !Object.prototype.hasOwnProperty.call(labels, key)) {
        labels[key] = spec.label;
      }
    }
  }
  return labels;
}

/** Feldliste für Dialog-Abgleich (`dialog` oder `occurrenceDialog`). */
export function registryDialogFields(registry, scope = "task") {
  const flag = scope === "occurrence" ? "occurrenceDialog" : "dialog";
  return Object.entries(registry || {})
    .filter(([, spec]) => Boolean(spec && spec[flag]))
    .map(([key]) => key);
}

/**
 * Reicht unbekannte Felder künftiger Schema-Versionen unverändert durch
 * (Forward Compatibility), ohne bekannte Felder zu überschreiben.
 */
export function preserveUnknownFields(clean, raw, registry, extra = []) {
  if (!clean || typeof clean !== "object" || !raw || typeof raw !== "object") return clean;
  const known = registryFieldNames(registry, extra);
  for (const [key, value] of Object.entries(raw)) {
    if (!known.has(key) && !Object.prototype.hasOwnProperty.call(clean, key)) {
      clean[key] = value;
    }
  }
  return clean;
}
