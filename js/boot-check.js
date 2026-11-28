/* ==========================================================================
   boot-check.js: says so when the app cannot start.

   A classic (non-module) script that runs before js/app.js. If the module
   graph cannot load (e.g. a local server from an older serve.ps1 answers 404
   for a new module) or app.js throws while starting, the page would otherwise
   show only the static placeholders of index.html ("KW 46", empty week) and
   silently ignore every click. This shows a plain hint instead.
   Nothing here touches the stored data.
   ========================================================================== */
(function bootCheck() {
  "use strict";

  var STARTUP_GRACE_MS = 8000;
  var shown = false;

  function show(reason) {
    if (shown || typeof window.renderAll === "function") return;
    var box = document.getElementById("bootError");
    if (!box) return;
    shown = true;
    var isApp = Boolean(window.__TAURI__);
    var hint = document.getElementById("bootErrorHint");
    if (hint) {
      hint.textContent = isApp
        ? "Bitte schließe woche. ganz und öffne es neu."
        : "Meist läuft noch ein älterer lokaler Server. Starte woche. neu: beenden.bat ausführen, dann start.bat. Danach diese Seite mit Strg+F5 neu laden.";
    }
    var detail = document.getElementById("bootErrorDetail");
    if (detail && reason) detail.textContent = reason;
    box.hidden = false;
  }

  // The module script (or one of its imports) could not be fetched.
  document.addEventListener("DOMContentLoaded", function watchModule() {
    var app = document.querySelector('script[type="module"][src$="js/app.js"]');
    if (app) {
      app.addEventListener("error", function onModuleError() {
        show("Ein Programmteil (js/…) konnte nicht geladen werden.");
      });
    }
  });

  // app.js loaded but threw while starting.
  window.addEventListener("error", function onError(event) {
    if (typeof window.renderAll === "function") return;
    var file = event && event.filename ? String(event.filename) : "";
    if (file.indexOf("/js/") !== -1) show("Fehler beim Start: " + (event.message || "unbekannt"));
  });

  // Last resort: nothing happened at all within a generous grace period.
  window.addEventListener("load", function onLoad() {
    window.setTimeout(function checkStarted() {
      show("Die App hat nach dem Laden nicht reagiert.");
    }, STARTUP_GRACE_MS);
  });
})();
