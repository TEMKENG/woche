// ESLint-Konfiguration für die Browser-Module.
// Aufruf aus dem Projektordner:  npm run lint
import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["js/validation.js", "js/rich-editor.js"] },
  js.configs.recommended,
  {
    files: ["js/**/*.js", "src-tauri/src/phone.js"],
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
