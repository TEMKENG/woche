// ESLint-Konfiguration für app.js (klassisches Browser-Skript, kein Modul).
// Aufruf aus dem Projektordner:  npx eslint -c tests/eslint.config.mjs app.js
import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["app.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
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
