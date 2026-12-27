/* Local offline Mermaid renderer for Zensical (Material-compatible DOM).
   Uses custom class .woche-mermaid so Material's built-in CDN loader never races or
   hides diagrams inside a shadow DOM. Works on localhost, GitHub Pages, and file://. */
(function () {
  var renderSeq = 0;

  function isDarkScheme() {
    var palette = document.body && document.body.getAttribute("data-md-color-scheme");
    return palette === "slate";
  }

  function renderMermaidBlocks() {
    if (typeof window.mermaid === "undefined") return;
    var blocks = document.querySelectorAll("pre.woche-mermaid, div.woche-mermaid");
    if (!blocks.length) return;

    window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: "loose",
      theme: isDarkScheme() ? "dark" : "neutral",
      fontFamily: "Segoe UI Variable Text, Segoe UI, sans-serif",
    });

    blocks.forEach(function (block, idx) {
      if (block.getAttribute("data-mermaid-src") === null) {
        var code = block.querySelector("code");
        block.setAttribute("data-mermaid-src", (code ? code.textContent : block.textContent) || "");
      }
      var src = (block.getAttribute("data-mermaid-src") || "").trim();
      if (!src) return;
      var id = "woche-mmd-" + (++renderSeq) + "-" + idx;
      Promise.resolve(window.mermaid.render(id, src))
        .then(function (result) {
          var host = document.createElement("div");
          host.className = "woche-mermaid";
          host.setAttribute("data-mermaid-src", src);
          host.innerHTML = result.svg;
          block.replaceWith(host);
        })
        .catch(function (err) {
          console.error("Mermaid render error:", err && (err.message || err.str || String(err)));
        });
    });
  }

  if (typeof window.document$ !== "undefined" && window.document$.subscribe) {
    window.document$.subscribe(function () {
      renderMermaidBlocks();
    });
  } else {
    document.addEventListener("DOMContentLoaded", renderMermaidBlocks);
  }

  if (document.body) {
    new MutationObserver(function (mutations) {
      if (mutations.some(function (m) { return m.attributeName === "data-md-color-scheme"; })) {
        renderMermaidBlocks();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
  }
})();
