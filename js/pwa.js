// Old links and bookmarks may still end in index.html. Show the clean address.
if (/\/index\.html$/.test(location.pathname)) {
  history.replaceState(history.state, "", location.pathname.slice(0, -10) + location.search + location.hash);
}

(function () {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").catch(function () {});
  });
})();
// One menu group open at a time. A tap outside, a chosen link or Esc closes it.
(function () {
  var groups = [].slice.call(document.querySelectorAll(".menu details, .lang-nav details"));
  function shut(except) {
    groups.forEach(function (group) { if (group !== except) group.open = false; });
  }
  groups.forEach(function (group) {
    group.addEventListener("toggle", function () { if (group.open) shut(group); });
  });
  document.addEventListener("click", function (event) {
    var link = event.target.closest(".drop a");
    shut(link ? null : event.target.closest(".menu details, .lang-nav details"));
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var open = groups.filter(function (group) { return group.open; })[0];
    if (!open) return;
    open.open = false;
    open.querySelector("summary").focus();
  });
})();
