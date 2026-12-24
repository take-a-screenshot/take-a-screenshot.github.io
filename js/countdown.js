// New Year and Lunar New Year countdowns, and the live tiles on the tools page.
(function () {
  function el(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, "0"); }
  var lang = document.documentElement.lang;
  var here = Intl.DateTimeFormat().resolvedOptions().timeZone;
  var DAY = 86400000;

  // First day of the lunar year. Vietnam and Korea keep their own calendar, and in some
  // years the new moon falls so near midnight that their date differs from China's.
  var LUNAR = {
    2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11],
    VN: { 2030: [2, 2] },
    KR: { 2027: [2, 7], 2028: [1, 27] }
  };

  // The instant a calendar day starts in a time zone.
  function midnight(day, zone) {
    var want = Date.UTC(day[0], day[1] - 1, day[2]);
    var format = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    var at = want;
    for (var i = 0; i < 2; i++) {
      var p = {};
      format.formatToParts(at).forEach(function (part) { p[part.type] = Number(part.value); });
      at += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    }
    return at;
  }
  function dayOf(event, year, region) {
    if (event === "ny") return [year, 1, 1];
    var date = (LUNAR[region] && LUNAR[region][year]) || LUNAR[year];
    return date ? [year].concat(date) : null;
  }
  // The coming one. The greeting stays up for the first day itself.
  function comingYear(event, region, zone) {
    var year = new Date().getFullYear();
    for (var y = year; y < year + 2; y++) {
      var day = dayOf(event, y, region);
      if (day && midnight(day, zone) + DAY > Date.now()) return y;
    }
    return year + 1;
  }
  function split(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
  }
  function put(node, text) { if (node.textContent !== text) node.textContent = text; }
  var home = { ko: "KR", vi: "VN" }[lang] || "CN";

  // Tiles on the tools page
  var tile = el("tile-ny");
  if (tile) {
    var paint = function () {
      var ny = split(midnight(dayOf("ny", comingYear("ny", home, here), home), here) - Date.now());
      put(tile, String(ny[0]));
      put(el("tile-hms"), ny.slice(1).map(pad).join(":"));
      var lunar = dayOf("lny", comingYear("lny", home, here), home);
      put(el("tile-lny"), lunar ? String(split(midnight(lunar, here) - Date.now())[0]) : "");
    };
    paint();
    setInterval(paint, 500);
  }

  var stage = el("stage");
  if (!stage) return;
  var T = JSON.parse(el("cd-text").textContent);
  var page = stage.dataset.event;
  var event = page;
  var preview = 0;
  var over = null;
  var isFull = false;
  var units = [].slice.call(document.querySelectorAll(".unit .num"));
  var looks = [].slice.call(document.querySelectorAll(".looks button"));
  var PLACES = {
    ny: [["KI", "Pacific/Kiritimati"], ["NZ", "Pacific/Auckland"], ["AU", "Australia/Sydney"], ["JP", "Asia/Tokyo"], ["KR", "Asia/Seoul"], ["CN", "Asia/Shanghai"], ["VN", "Asia/Ho_Chi_Minh"], ["TH", "Asia/Bangkok"], ["ID", "Asia/Jakarta"], ["IN", "Asia/Kolkata"], ["AE", "Asia/Dubai"], ["SA", "Asia/Riyadh"], ["RU", "Europe/Moscow"], ["DE", "Europe/Berlin"], ["FR", "Europe/Paris"], ["ES", "Europe/Madrid"], ["GB", "Europe/London"], ["BR", "America/Sao_Paulo"], ["US", "America/New_York", "New York"], ["MX", "America/Mexico_City"], ["US", "America/Los_Angeles", "Los Angeles"]],
    lny: [["AU", "Australia/Sydney"], ["KR", "Asia/Seoul"], ["CN", "Asia/Shanghai"], ["SG", "Asia/Singapore"], ["MY", "Asia/Kuala_Lumpur"], ["VN", "Asia/Ho_Chi_Minh"], ["TH", "Asia/Bangkok"], ["ID", "Asia/Jakarta"], ["FR", "Europe/Paris"], ["GB", "Europe/London"], ["US", "America/New_York", "New York"], ["US", "America/Los_Angeles", "Los Angeles"]]
  };
  var names = Intl.DisplayNames ? new Intl.DisplayNames([lang], { type: "region" }) : { of: function (c) { return c; } };
  function placeName(p) { return names.of(p[0]) + (p[2] ? ", " + p[2] : ""); }
  function offset(zone) { return midnight([2027, 1, 15], zone); }
  function isHere(p) { return p[1] === here || (here === "Asia/Saigon" && p[0] === "VN") || (here === "Asia/Calcutta" && p[0] === "IN"); }
  function format(at, options) { return new Intl.DateTimeFormat(lang + "-u-nu-latn-ca-gregory", options).format(at); }

  function zone() { return el("zone").value || here; }
  function region() {
    var picked = el("zone").selectedOptions[0].dataset.region;
    if (picked) return picked;
    var mine = PLACES.ny.filter(isHere)[0];
    return mine && LUNAR[mine[0]] ? mine[0] : home;
  }
  function year() { return comingYear(event, region(), zone()); }
  function eventDay(forRegion) {
    if (event === "own") {
      var typed = el("own").value.split("-").map(Number);
      return typed.length === 3 && typed[0] > 1000 ? typed : [2027, 3, 8];
    }
    return dayOf(event, year(), forRegion || region());
  }
  function target() {
    var day = eventDay();
    return preview || (day ? midnight(day, zone()) : Date.now());
  }
  function fill(text, y) { return text.replace("{y}", y); }

  var end = 0;
  function tick() {
    var left = end - Date.now();
    var parts = split(left);
    units.forEach(function (unit, i) { put(unit, i ? pad(parts[i]) : String(parts[0])); });
    var now = left <= 0;
    if (now !== over) {
      over = now;
      el("clock").hidden = now;
      el("msg").hidden = now;
      el("boom").hidden = !now;
      if (now) {
        el("boom").textContent = el("text").value.trim() || (event === "own" ? T.done : fill(T[event].hi, year()));
        if (left > -DAY) fireworks();
      }
    }
    if (preview && left < -9000) { preview = 0; end = target(); }
    else if (!preview && event !== "own" && left < -DAY) draw();
  }

  function draw() {
    end = target();
    var own = event === "own";
    var name = own ? "" : fill(T[event].name, year());
    el("msg").textContent = el("text").value.trim() || (own ? format(end, { dateStyle: "long" }) : T.left.replace("{n}", name));
    el("own-box").hidden = !own;
    el("flora").hidden = event !== "lny";
    // The page is written for 2027. Later years only change the year in its heading.
    var ownYear = comingYear(page, home, here);
    if (ownYear !== 2027) el("cd-title").textContent = fill(T[page].h1, ownYear);
    el("first").innerHTML = "";
    PLACES[own ? "ny" : event].filter(function (p) { return eventDay(p[0]); }).map(function (p) { return { p: p, at: midnight(eventDay(p[0]), p[1]) }; })
      .sort(function (a, b) { return a.at - b.at; })
      .forEach(function (row) {
        var item = document.createElement("li");
        [["b", placeName(row.p)], ["div", format(row.at, { hour: "2-digit", minute: "2-digit" })], ["small", format(row.at, { day: "numeric", month: "short" })]].forEach(function (pair) {
          var node = document.createElement(pair[0]);
          if (pair[0] === "div") node.className = "t";
          node.textContent = pair[1];
          item.appendChild(node);
        });
        if (isHere(row.p)) item.className = "you";
        el("first").appendChild(item);
      });
    var mine = el("first").querySelector(".you");
    if (mine) {
      var box = el("first").getBoundingClientRect();
      var at = mine.getBoundingClientRect();
      el("first").scrollLeft += at.left + at.width / 2 - box.left - box.width / 2;
    }
    tick();
  }

  function look(name) {
    stage.dataset.look = name;
    looks.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.look === name)); });
  }

  // Full screen. iPhone browsers may lack the API, so the stage then fills the page instead.
  var lock = null;
  var noteTimer = 0;
  function native() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function keepAwake() {
    if (!isFull || lock || !("wakeLock" in navigator) || document.visibilityState !== "visible") return;
    navigator.wakeLock.request("screen").then(function (got) {
      if (!isFull) { got.release(); return; }
      lock = got;
      got.addEventListener("release", function () { if (lock === got) lock = null; });
    }).catch(function () {});
  }
  function showNote() {
    clearTimeout(noteTimer);
    el("stage-note").hidden = false;
    noteTimer = setTimeout(function () { el("stage-note").hidden = true; }, 2500);
  }
  function showFull(on) {
    if (on === isFull) return;
    isFull = on;
    stage.classList.toggle("is-full", on);
    document.documentElement.classList.toggle("locked", on);
    if (on) { showNote(); keepAwake(); return; }
    clearTimeout(noteTimer);
    el("stage-note").hidden = true;
    if (lock) lock.release();
  }
  function enter() {
    var request = stage.requestFullscreen || stage.webkitRequestFullscreen;
    showFull(true);
    if (!request) return;
    try {
      var pending = request.call(stage);
      if (pending && pending.catch) pending.catch(function () {});
    } catch (err) { /* The page-filling view is already showing. */ }
  }
  function leave() {
    if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    showFull(false);
  }
  function onNative() { showFull(native() === stage); }

  // Fine gold threads
  var show = 0;
  function fireworks() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = el("sky");
    var ink = canvas.getContext("2d");
    var mine = ++show;
    var sparks = [];
    var began = performance.now();
    var next = 0;
    var last = began;
    var hues = stage.dataset.look === "ivory" ? ["#cf0049", "#ff6f97", "#1a0a12"] : ["#ffffff", "#ffd2df", "#ffd166", "#ff9db8"];
    canvas.width = canvas.clientWidth * 2;
    canvas.height = canvas.clientHeight * 2;
    ink.lineCap = "round";
    ink.lineWidth = Math.max(2.4, canvas.height / 420);
    requestAnimationFrame(function step(now) {
      var age = now - began;
      var pace = Math.min(3, (now - last) / 16.7);
      last = now;
      ink.clearRect(0, 0, canvas.width, canvas.height);
      if (mine !== show || !over) return;
      if (age > next && age < 7000) {
        next = age + 420;
        var x = canvas.width * (0.12 + Math.random() * 0.76);
        var y = canvas.height * (0.12 + Math.random() * 0.5);
        var hue = hues[Math.floor(Math.random() * hues.length)];
        for (var i = 0; i < 90; i++) {
          var angle = Math.random() * 6.283;
          var speed = (0.55 + 0.45 * Math.random()) * canvas.height / 95;
          sparks.push({ x: x, y: y, u: Math.cos(angle) * speed, v: Math.sin(angle) * speed, life: 1, hue: hue });
        }
      }
      sparks = sparks.filter(function (s) { return s.life > 0; });
      sparks.forEach(function (s) {
        s.x += s.u * pace;
        s.y += s.v * pace;
        s.u *= Math.pow(0.98, pace);
        s.v = s.v * Math.pow(0.98, pace) + 0.03 * pace;
        s.life -= 0.012 * pace;
        ink.globalAlpha = Math.max(0, s.life);
        ink.strokeStyle = s.hue;
        ink.beginPath();
        ink.moveTo(s.x, s.y);
        ink.lineTo(s.x - s.u * 3.2, s.y - s.v * 3.2);
        ink.stroke();
      });
      ink.globalAlpha = 1;
      if (age < 7000 || sparks.length) requestAnimationFrame(step);
    });
  }

  PLACES.ny.slice().sort(function (a, b) { return placeName(a).localeCompare(placeName(b), lang); }).forEach(function (p) {
    var option = new Option(placeName(p), p[1]);
    option.dataset.region = p[0];
    el("zone").add(option);
  });
  ["ny", "lny"].forEach(function (name) {
    var option = el("event").querySelector("[value=" + name + "]");
    option.textContent = fill(T[name].name, comingYear(name, home, here));
  });
  el("event").value = page;
  el("event").addEventListener("change", function () {
    event = el("event").value;
    preview = 0;
    look(event === "lny" ? "red" : "plum");
    draw();
  });
  ["zone", "own"].forEach(function (id) { el(id).addEventListener("change", function () { preview = 0; draw(); }); });
  el("text").addEventListener("input", function () { over = null; draw(); });
  looks.forEach(function (b) { b.addEventListener("click", function () { look(b.dataset.look); }); });
  el("try").addEventListener("click", function () {
    preview = Date.now() + 5000;
    over = null;
    end = preview;
    tick();
    stage.scrollIntoView({ block: "nearest" });
  });
  [].forEach.call(document.querySelectorAll(".full, .go"), function (b) {
    b.addEventListener("click", function (e) { e.stopPropagation(); enter(); });
  });
  stage.addEventListener("click", function () { if (isFull) leave(); });
  stage.addEventListener("pointermove", function (e) {
    if (isFull && e.pointerType === "mouse" && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) showNote();
  });
  document.addEventListener("fullscreenchange", onNative);
  document.addEventListener("webkitfullscreenchange", onNative);
  document.addEventListener("visibilitychange", keepAwake);
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (isFull && (e.key === "Escape" || e.key.toLowerCase() === "f")) { e.preventDefault(); leave(); return; }
    if (!isFull && e.key.toLowerCase() === "f" && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); enter(); }
  });
  var wide = matchMedia("(min-width: 700px)");
  function fold() { el("opts").open = wide.matches; }
  fold();
  if (wide.addEventListener) wide.addEventListener("change", fold);
  look(page === "lny" ? "red" : "plum");
  draw();
  setInterval(tick, 200);
})();
