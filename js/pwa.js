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
// A video is a picture until it is tapped. Then the YouTube player takes its place.
document.addEventListener("click", function (event) {
  var link = event.target.closest("a[data-yt]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  var box = document.createElement("div"), player = document.createElement("iframe");
  box.className = "video-frame";
  player.src = "https://www.youtube-nocookie.com/embed/" + link.dataset.yt + "?autoplay=1";
  player.title = link.getAttribute("aria-label");
  player.allow = "autoplay; encrypted-media; picture-in-picture; web-share; fullscreen";
  player.allowFullscreen = true;
  box.appendChild(player);
  link.replaceWith(box);
  player.focus();
});
