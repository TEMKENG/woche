// ESLint-Konfiguration für die Browser-Module.
// Aufruf aus dem Projektordner:  npm run lint
import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["app.js", "date-utils.js", "state-model.js", "utils.js", "insights.js", "time-entries.js", "quick-entry.js", "day-clock.js", "leftover-triage.js", "recurrence.js", "calendar.js", "free-time.js", "focus-policy.js", "ideas.js", "deadline.js", "sync-merge.js", "shared-store.js", "category-search.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      "no-unused-vars": ["warn", { args: "after-used", caughtErrors: "none" }],
      eqeqeq: "error",
      "no-implicit-globals": "warn",
      "prefer-const": "warn",
      "no-alert": "warn",
    },
  },
];
