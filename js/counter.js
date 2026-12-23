// Day counter: a list of countdowns kept in this browser.
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function all(q, root) { return [].slice.call((root || document).querySelectorAll(q)); }
  function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var DAY = 86400000;
  var KEY = "day-counter-v1";
  var T = JSON.parse(el("dc-text").textContent);
  var lang = document.documentElement.lang;
  var embed = document.documentElement.classList.contains("embed");
  var FORMATS = ["days", "dhms", "wd", "md", "ymd", "hours", "pct"];
  var REPEATS = ["", "daily", "weekly", "monthly", "yearly"];
  var COLORS = all(".dc-colors button").map(function (b) { return b.dataset.color; });
  var LUNAR = { 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: lang === "vi" ? "02-02" : "02-03", 2031: "01-23", 2032: "02-11" };

  // ---------- dates ----------
  function dayNo(d) { return Date.UTC(d[0], d[1] - 1, d[2]) / DAY; }
  function fromNo(n) { var d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }
  function todayOf(ms) { var d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()]; }
  function parse(s) { return s.split("-").map(Number); }
  function iso(d) { return d[0] + "-" + pad(d[1]) + "-" + pad(d[2]); }
  function at(d, time) { var t = (time || "0:0").split(":").map(Number); return new Date(d[0], d[1] - 1, d[2], t[0], t[1]).getTime(); }
  function addMonths(d, n) {
    var m = d[0] * 12 + d[1] - 1 + n;
    var y = Math.floor(m / 12);
    m = m - y * 12;
    return [y, m + 1, Math.min(d[2], new Date(Date.UTC(y, m + 1, 0)).getUTCDate())];
  }
  function nth(e, k) {
    var d = parse(e.date);
    if (e.repeat === "daily") return fromNo(dayNo(d) + k);
    if (e.repeat === "weekly") return fromNo(dayNo(d) + 7 * k);
    if (e.repeat === "monthly") return addMonths(d, k);
    if (e.repeat === "yearly") return addMonths(d, 12 * k);
    return d;
  }
  // A repeating date stays on "today" until the day is over, then moves on.
  function over(e, d) {
    if (e.repeat === "daily" && e.time) return at(d, e.time) + 60000;
    return at(fromNo(dayNo(d) + 1));
  }
  function occurrence(e, now) {
    if (!e.repeat) return { k: 0, day: parse(e.date) };
    var gap = dayNo(todayOf(now)) - dayNo(parse(e.date));
    var k = Math.max(0, Math.floor(gap / { daily: 1, weekly: 7, monthly: 31, yearly: 366 }[e.repeat]) - 1);
    while (over(e, nth(e, k)) <= now) k++;
    return { k: k, day: nth(e, k) };
  }
  function workdays(a, b) { // days after a, up to and including b, without Saturday and Sunday
    var whole = Math.floor((b - a) / 7);
    var n = whole * 5;
    for (var i = a + whole * 7 + 1; i <= b; i++) { var w = (i + 4) % 7; if (w !== 0 && w !== 6) n++; }
    return n;
  }
  function state(e, now) {
    var o = occurrence(e, now);
    var t = at(o.day, e.time);
    var days = dayNo(o.day) - dayNo(todayOf(now));
    return { k: o.k, day: o.day, at: t, days: days, arrived: t <= now, past: days < 0 };
  }
  function months(a, b) { // whole months from a to b, then the days that remain
    var n = (b[0] - a[0]) * 12 + b[1] - a[1];
    if (dayNo(addMonths(a, n)) > dayNo(b)) n--;
    return [n, dayNo(b) - dayNo(addMonths(a, n))];
  }
  // What to show: a list of [number, unit], or a word such as "Today"
  function reading(e, now) {
    var s = state(e, now);
    var left = Math.abs(s.at - now);
    var sec = s.past ? Math.floor(left / 1000) : Math.ceil(left / 1000);
    var clock = [[Math.floor(sec / 3600) % 24, "h"], [Math.floor(sec / 60) % 60, "m"], [sec % 60, "s"]];
    var out = { s: s, side: s.past ? T.ago : T.left };
    if (s.days === 0 && s.arrived) { out.word = e.time ? T.now : T.today; return out; }
    if (e.format === "dhms") out.parts = [[Math.floor(sec / 86400), "d"]].concat(clock);
    else if (e.format === "hours") out.parts = [[Math.floor(sec / 3600), "h"], clock[1], clock[2]];
    else if (e.format === "pct" && !s.past) {
      var from = s.k ? at(nth(e, s.k - 1), e.time) : Math.min(e.created || now, s.at - 1);
      out.parts = [[Math.max(0, Math.min(99, Math.floor(100 * (now - from) / (s.at - from)))) + "%", "p"]];
      out.pct = parseInt(out.parts[0][0], 10);
      out.side = "";
    } else if (s.days === 0) out.parts = clock;
    else {
      var n = Math.abs(s.days);
      var t = todayOf(now);
      if (e.work) {
        var a = dayNo(t), b = dayNo(s.day);
        out.parts = [[workdays(Math.min(a, b), Math.max(a, b)), "wd"]];
      } else if (e.format === "wd") out.parts = [[Math.floor(n / 7), "w"], [n % 7, "d"]];
      else if (e.format === "md" || e.format === "ymd") {
        var md = s.past ? months(s.day, t) : months(t, s.day);
        out.parts = e.format === "md" ? [[md[0], "mo"], [md[1], "d"]] : [[Math.floor(md[0] / 12), "y"], [md[0] % 12, "mo"], [md[1], "d"]];
      } else out.parts = [[n, "d"]];
    }
    while (out.parts.length > 1 && out.parts[0][0] === 0 && e.format !== "dhms") out.parts.shift();
    return out;
  }
  function unit(n, u) { return T.units[u][n === 1 ? 0 : 1]; }
  function dateText(e, s, style) {
    var f = { day: "numeric", month: style || "long", year: "numeric" };
    if (!style) f.weekday = "short";
    if (e.time) { f.hour = "2-digit"; f.minute = "2-digit"; }
    return new Intl.DateTimeFormat(lang, f).format(s.at);
  }

  // ---------- the list, kept in this browser ----------
  var hex = /^#[0-9a-f]{6}$/i;
  function clean(x) { // accepts data from storage, a backup, or a shared link
    if (!x || typeof x !== "object") return null;
    var date = String(x.date || "");
    if (!/^[12]\d{3}-\d\d-\d\d$/.test(date) || iso(fromNo(dayNo(parse(date)))) !== date) return null;
    var name = String(x.name || "").trim().slice(0, 80);
    if (!name) return null;
    return {
      id: typeof x.id === "string" && /^[\w-]{1,40}$/.test(x.id) ? x.id : newId(),
      name: name,
      emoji: String(x.emoji || "").slice(0, 16),
      date: date,
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.time) ? x.time : "",
      repeat: REPEATS.indexOf(x.repeat) > 0 ? x.repeat : "",
      format: FORMATS.indexOf(x.format) >= 0 ? x.format : "days",
      work: x.work === true,
      color: hex.test(x.color) ? x.color.toLowerCase() : COLORS[0],
      tags: (Array.isArray(x.tags) ? x.tags : []).map(function (t) { return String(t).trim().slice(0, 30); }).filter(Boolean).slice(0, 8),
      note: String(x.note || "").slice(0, 2000),
      remind: (Array.isArray(x.remind) ? x.remind : []).filter(function (n) { return n === 0 || n === 1 || n === 7; }),
      after: x.after === "up" ? "up" : "archive",
      created: Number(x.created) > 0 ? Number(x.created) : Date.now(),
      archived: x.archived === true
    };
  }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  var data = { events: [], fired: {}, shown: "" };
  var canStore = true;
  function load() {
    if (embed) return;
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      data.events = (raw.events || []).map(clean).filter(Boolean);
      data.fired = raw.fired || {};
      data.shown = raw.shown || "";
    } catch (err) { canStore = false; }
  }
  function store() {
    if (embed) return;
    try { localStorage.setItem(KEY, JSON.stringify(data)); canStore = true; }
    catch (err) { canStore = false; toast(T.noStore); }
  }
  function byId(id) { return data.events.filter(function (e) { return e.id === id; })[0]; }
  function tidy() {
    var now = Date.now(), changed = false;
    data.events.forEach(function (e) {
      if (!e.archived && !e.repeat && e.after === "archive" && state(e, now).past) { e.archived = true; changed = true; }
    });
    Object.keys(data.fired).forEach(function (k) { if (data.fired[k] < now - 40 * DAY) { delete data.fired[k]; changed = true; } });
    if (changed) store();
    return changed;
  }
  function sorted(list) {
    var now = Date.now();
    return list.map(function (e) { return { e: e, s: state(e, now) }; }).sort(function (a, b) {
      if (a.s.past !== b.s.past) return a.s.past ? 1 : -1;
      return a.s.past ? b.s.at - a.s.at : a.s.at - b.s.at;
    }).map(function (x) { return x.e; });
  }

  // ---------- shared links ----------
  function encode(e) {
    var o = { n: e.name, e: e.emoji, d: e.date, f: e.format, c: e.color };
    if (e.repeat) o.r = e.repeat;
    if (e.work) o.w = 1;
    if (e.format === "pct") o.s = e.created;
    if (e.time) { o.t = e.time; if (!e.repeat) o.z = at(parse(e.date), e.time); }
    var bytes = new TextEncoder().encode(JSON.stringify(o));
    return btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decode(code) {
    try {
      var bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
      var o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, function (c) { return c.charCodeAt(0); })));
      if (o.z && isFinite(o.z)) { // a moment in time: show it on this device's clock
        var d = new Date(o.z);
        o.d = iso(todayOf(o.z));
        o.t = pad(d.getHours()) + ":" + pad(d.getMinutes());
      }
      return clean({ name: o.n, emoji: o.e, date: o.d, time: o.t, repeat: o.r, format: o.f, work: o.w === 1, color: o.c, created: o.s });
    } catch (err) { return null; }
  }
  var pageUrl = location.origin + location.pathname;
  function linkTo(e) { return pageUrl + "#e=" + encode(e); }

  // ---------- the big screen ----------
  function mix(c, other, k) {
    function part(h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); }
    return "#" + [0, 1, 2].map(function (i) { return pad2(Math.round(part(c, i) * (1 - k) + part(other, i) * k)); }).join("");
  }
  function pad2(n) { return n.toString(16).padStart(2, "0"); }
  function light(c) {
    var v = [1, 3, 5].map(function (i) { var x = parseInt(c.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function ratio(a, b) { var x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function scheme(c) {
    var dark = ratio(c, "#f8eee6") >= ratio(c, "#2c0818");
    var fg = dark ? "#f8eee6" : "#2c0818";
    var hot = dark ? "#e6c79c" : "#7d1541";
    // The glow must not wash out the words, so it stops where the contrast would drop too low.
    var glow = c;
    [0.05, 0.1, 0.16].forEach(function (k) { var g = mix(c, "#ffffff", k); if (ratio(g, fg) >= 4.5) glow = g; });
    return { bg: c, fg: fg, hot: ratio(c, hot) >= 3.4 && ratio(glow, hot) >= 3 ? hot : fg, glow: glow, shade: mix(c, dark ? "#000000" : "#7a5a4a", dark ? 0.42 : 0.14) };
  }
  function paintStage(root, e, now) {
    var r = reading(e, now);
    var sig = [e.id, e.name, e.emoji, e.color, e.format, e.note, r.word || r.parts.map(function (p) { return p[1]; }).join(), r.side, dateText(e, r.s)].join("|");
    var clock = root.querySelector(".clock");
    if (root.dataset.sig !== sig) {
      root.dataset.sig = sig;
      var c = scheme(e.color);
      Object.keys(c).forEach(function (k) { root.style.setProperty("--" + k, c[k]); });
      root.querySelector(".dc-emoji").textContent = e.emoji;
      root.querySelector(".dc-name").textContent = e.name;
      root.querySelector(".dc-date").textContent = dateText(e, r.s) + (e.repeat ? " · " + T.every[e.repeat] : "");
      var bar = root.querySelector(".dc-bar");
      bar.hidden = r.pct == null;
      clock.textContent = "";
      clock.dataset.n = r.word ? 0 : r.parts.length;
      if (r.word) clock.appendChild(make("div", "boom", r.word));
      else r.parts.forEach(function (p, i) {
        var box = make("div", "unit");
        box.appendChild(make("div", "num"));
        box.appendChild(make("span"));
        clock.appendChild(box);
      });
    }
    if (r.word) return;
    if (r.pct != null) root.querySelector(".dc-bar i").style.width = r.pct + "%";
    all(".unit", clock).forEach(function (box, i) {
      var p = r.parts[i];
      var text = i && /^[hms]$/.test(p[1]) ? pad(p[0]) : String(p[0]);
      var num = box.firstChild;
      if (num.textContent !== text) { num.textContent = text; num.style.setProperty("--len", Math.max(text.length, 2)); }
      var last = i === r.parts.length - 1;
      var label = unit(p[0], p[1]) + (last && r.side ? " " + r.side : "");
      if (box.lastChild.textContent !== label) box.lastChild.textContent = label;
    });
  }

  var stage = el("stage");
  var guest = null; // a shared countdown, or the example on a first visit
  var guestKind = "";
  var current = null;
  var filter = "";
  function example() {
    var year = new Date().getFullYear() + 1;
    return clean({ id: "example", name: T.holiday.ny + " " + year, emoji: "🎆", date: year + "-01-01", format: "dhms", color: COLORS[0] });
  }
  function choose() {
    if (guestKind === "shared" && guest) { current = guest; return; }
    var live = sorted(data.events.filter(function (e) { return !e.archived; }));
    var kept = byId(data.shown);
    current = kept || live[0] || null;
    if (!current) { guest = example(); guestKind = "example"; current = guest; }
    else if (guestKind === "example") { guest = null; guestKind = ""; }
  }
  function isGuest() { return current === guest; }

  function render() {
    choose();
    paintStage(stage, current, Date.now());
    if (embed) return;
    var g = isGuest();
    el("dc-hint").hidden = !g;
    el("dc-hint").textContent = g ? (guestKind === "shared" ? T.shared : T.demo) : "";
    el("dc-save").hidden = !(g && guestKind === "shared");
    el("dc-new").classList.toggle("quiet", g && guestKind === "shared");
    el("dc-tools").hidden = g;
    el("dc-note").hidden = g || !current.note;
    el("dc-note").textContent = g ? "" : current.note;
    // Filters
    var live = data.events.filter(function (e) { return !e.archived; });
    var old = data.events.filter(function (e) { return e.archived; });
    var tags = [];
    live.forEach(function (e) { e.tags.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); });
    tags.sort(function (a, b) { return a.localeCompare(b, lang); });
    var chips = [["", T.all]].concat(tags.map(function (t) { return ["#" + t, t]; }));
    if (old.length) chips.push(["@", T.archive + " (" + old.length + ")"]);
    if (!chips.some(function (c) { return c[0] === filter; })) filter = "";
    var box = el("dc-filters");
    box.textContent = "";
    box.hidden = chips.length < 2;
    chips.forEach(function (c) {
      var b = make("button", "", c[1]);
      b.type = "button";
      b.setAttribute("aria-pressed", String(filter === c[0]));
      b.addEventListener("click", function () { filter = c[0]; render(); });
      box.appendChild(b);
    });
    // Rows
    var list = filter === "@" ? old : filter ? live.filter(function (e) { return e.tags.indexOf(filter.slice(1)) >= 0; }) : live;
    var ul = el("dc-list");
    ul.textContent = "";
    sorted(list).forEach(function (e) {
      var li = make("li");
      var b = make("button", "dc-row");
      b.type = "button";
      b.dataset.id = e.id;
      if (e === current) b.setAttribute("aria-current", "true");
      var sw = make("span", "dc-sw", e.emoji);
      var look = scheme(e.color);
      b.style.setProperty("--card", e.color);
      b.style.setProperty("--on", look.fg);
      if (!e.emoji) sw.textContent = e.name.charAt(0).toUpperCase();
      if (e.repeat) sw.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" role="img" aria-label="' + T.every[e.repeat] + '"><circle cx="12" cy="12" r="12"/><path d="M6.5 11.5V10a2 2 0 0 1 2-2h8M14.3 5.6 16.8 8l-2.5 2.4M17.5 12.5V14a2 2 0 0 1-2 2h-8M9.7 18.4 7.2 16l2.5-2.4"/></svg>');
      var mid = make("span", "dc-mid");
      mid.appendChild(make("b", "", e.name));
      mid.appendChild(make("small"));
      var end = make("span", "dc-end");
      end.appendChild(make("span", "num"));
      end.appendChild(make("small"));
      b.appendChild(sw); b.appendChild(mid); b.appendChild(end);
      b.addEventListener("click", function () { show(e.id); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    el("dc-empty").hidden = list.length > 0 || !data.events.length;
    el("dc-empty").textContent = filter === "@" ? T.emptyArchive : T.empty;
    el("dc-listbox").hidden = !data.events.length;
    el("dc-back").hidden = !data.events.length;
    rows();
  }
  function rows() {
    var now = Date.now();
    all(".dc-row").forEach(function (b) {
      var e = byId(b.dataset.id);
      if (!e) return;
      var s = state(e, now);
      var n = Math.abs(s.days), u = "d";
      if (e.work && s.days) { var a = dayNo(todayOf(now)), z = dayNo(s.day); n = workdays(Math.min(a, z), Math.max(a, z)); u = "wd"; }
      var end = b.lastChild;
      end.firstChild.textContent = s.days ? String(n) : "";
      end.lastChild.textContent = s.days ? unit(n, u) + " " + (s.past ? T.ago : T.left) : T.today;
      b.children[1].lastChild.textContent = dateText(e, s, "short");
    });
  }
  function show(id) {
    data.shown = id;
    guest = null; guestKind = "";
    store();
    render();
    if (stage.getBoundingClientRect().top < 0) window.scrollTo({ top: 0 });
  }

  // ---------- messages ----------
  var toastTimer = 0;
  function toast(text, action, run) {
    if (embed) return;
    var box = el("dc-toast");
    clearTimeout(toastTimer);
    box.textContent = "";
    box.appendChild(make("span", "", text));
    if (action) {
      var b = make("button", "", action);
      b.type = "button";
      b.addEventListener("click", function () { box.hidden = true; run(); });
      box.appendChild(b);
    }
    // A dialog covers the page, so the message moves into it
    (document.querySelector("dialog[open]") || document.body).appendChild(box);
    box.hidden = false;
    toastTimer = setTimeout(function () { box.hidden = true; }, action ? 8000 : 4500);
  }

  // ---------- the form ----------
  // The icon follows the name until one is picked by hand
  var ICONS = [
    [/women.?s day|phụ nữ|8\/3|20\/10/, "💐"], [/wedding|marr|cưới|kết hôn/, "💍"], [/anniversary|together|\bsince\b|kỷ niệm|yêu|valentine/, "❤️"],
    [/birthday|b-?day|born|sinh nhật/, "🎂"], [/baby|due date|dự sinh|em bé|chào đời/, "👶"], [/christmas|xmas|giáng sinh|noel/, "🎄"],
    [/lunar|tết nguyên|tết âm|giao thừa|\btết\b(?! dương)/, "🧧"], [/new year|năm mới|dương lịch/, "🎆"], [/halloween/, "🎃"], [/easter|phục sinh/, "🐣"], [/mid.?autumn|trung thu/, "🏮"],
    [/beach|\bsea\b|biển|đảo/, "🏖️"], [/\bcamp|cắm trại|leo núi|hik/, "🏕️"], [/flight|\bfly\b|chuyến bay|bay đi/, "✈️"], [/trip|travel|holiday|vacation|chuyến đi|du lịch|nghỉ/, "🧳"],
    [/graduat|tốt nghiệp/, "🎓"], [/exam|\btest\b|kỳ thi|thi /, "📝"], [/school|trường|khai giảng|đi học/, "🎒"], [/deadline|project|\bwork\b|\bjob\b|hạn |dự án|công việc/, "💼"],
    [/salary|\bpay|\bbills?\b|\brent\b|lương|tiền|trả nợ/, "💰"], [/\bmov(e|ing)\b|house|\bhome\b|nhà/, "🏠"], [/concert|\bshow\b|music|ca nhạc|nhạc/, "🎤"], [/movie|film|phim/, "🎬"],
    [/\bmatch|football|soccer|world cup|bóng đá|trận/, "⚽"], [/\brun|marathon|chạy/, "🏃"], [/doctor|dentist|hospital|khám|bệnh viện|nha sĩ/, "🩺"], [/\bdog|puppy|\bchó\b/, "🐶"], [/\bcat\b|kitten|mèo/, "🐱"],
    [/smok|thuốc lá/, "🚭"], [/\bcar\b|\bxe\b/, "🚗"], [/party|tiệc|họp mặt/, "🎉"], [/giỗ|hùng vương|memorial/, "🕯️"]
  ];
  var ownIcon = false;
  function guessIcon() {
    if (ownIcon) return;
    var name = (el("f-name").value + " ").normalize("NFC").toLowerCase();
    var hit = ICONS.filter(function (x) { return x[0].test(name); })[0];
    pickEmoji(hit ? hit[1] : "🎉");
  }
  var form = el("dc-form");
  var editing = null;
  function pickColor(c) {
    var known = COLORS.indexOf(c) >= 0;
    all(".dc-colors button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.color === c)); });
    el("f-own").value = c;
    el("f-own").parentNode.classList.toggle("on", !known);
    form.dataset.color = c;
  }
  function pickEmoji(x) {
    all(".dc-emojis button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.textContent === x)); });
    form.dataset.emoji = x;
    var listed = all(".dc-emojis button").some(function (b) { return b.textContent === x; });
    if (document.activeElement !== el("f-emoji")) el("f-emoji").value = listed ? "" : x;
    el("f-emoji").classList.toggle("on", !!x && !listed);
  }
  function openForm(e, isNew) {
    editing = isNew ? null : e;
    el("dc-form-title").textContent = isNew ? T.add : T.edit;
    el("f-name").value = e.name || "";
    ownIcon = !isNew || !!e.emoji;
    pickEmoji(e.emoji || "");
    guessIcon();
    el("f-icons").scrollTop = 0;
    el("f-date").value = e.date || "";
    el("f-time").value = e.time || "";
    el("f-repeat").value = e.repeat || "";
    el("f-format").value = e.format || "days";
    el("f-work").checked = !!e.work;
    pickColor(e.color || COLORS[data.events.length % COLORS.length]);
    all("[name=remind]").forEach(function (c) { c.checked = (e.remind || []).indexOf(Number(c.value)) >= 0; });
    el("f-tags").value = (e.tags || (filter.charAt(0) === "#" ? [filter.slice(1)] : [])).join(", ");
    el("f-note").value = e.note || "";
    el("f-after").value = e.after || "archive";
    el("f-more").open = !!(e.note || (e.tags && e.tags.length));
    el("f-tail").hidden = isNew;
    el("f-arch").textContent = e.archived ? el("f-arch").dataset.out : el("f-arch").dataset.in;
    el("f-error").hidden = true;
    sync();
    el("dc-edit").showModal();
    el("dc-edit").querySelector(".dc-scroll").scrollTop = 0;
    if (isNew && matchMedia("(pointer: fine)").matches) el(e.name && !e.date ? "f-date" : "f-name").focus();
  }
  function sync() {
    el("f-after-box").hidden = !!el("f-repeat").value;
    el("f-work-box").hidden = el("f-format").value !== "days";
  }
  function saveForm() {
    var old = editing;
    var date = el("f-date").value;
    var x = clean({
      id: old ? old.id : newId(), name: el("f-name").value, emoji: form.dataset.emoji.trim(), date: date, time: el("f-time").value,
      repeat: el("f-repeat").value, format: el("f-format").value, work: el("f-work").checked && el("f-format").value === "days",
      color: form.dataset.color, tags: el("f-tags").value.split(/[,，、]/), note: el("f-note").value.trim(), after: el("f-after").value,
      remind: all("[name=remind]:checked").map(function (c) { return Number(c.value); }), created: old ? old.created : Date.now(), archived: false
    });
    if (!x) {
      el("f-error").hidden = false;
      el("f-error").textContent = T.need;
      el(el("f-name").value.trim() ? "f-date" : "f-name").focus();
      return;
    }
    // A date that has already passed is there to count up
    if (!x.repeat && state(x, Date.now()).past && (!old || old.date !== x.date)) x.after = "up";
    if (old) data.events[data.events.indexOf(old)] = x; else data.events.push(x);
    markPast(x);
    el("dc-edit").close();
    if (filter && filter !== "#" + x.tags[0]) filter = "";
    show(x.id);
    if (!x.remind.length) { toast(T.saved); return; }
    askNotify(function (ok) { toast(ok ? T.saved + " " + T.noAlarm : T.alarmOff + " " + T.noAlarm); });
  }
  function askNotify(done) {
    if (!("Notification" in window)) { done(false); return; }
    if (Notification.permission !== "default") { done(Notification.permission === "granted"); return; }
    var asked = Notification.requestPermission(function (p) { if (!asked || !asked.then) done(p === "granted"); });
    if (asked && asked.then) asked.then(function (p) { done(p === "granted"); });
  }

  // ---------- reminders ----------
  function alarms(e, now) {
    var s = state(e, now);
    return e.remind.map(function (before) {
      var d = fromNo(dayNo(s.day) - before);
      var t = at(d, e.time || "09:00");
      return { key: e.id + ":" + before + ":" + t, at: t, before: before };
    });
  }
  // Reminders whose moment has gone by when the countdown is made should stay silent
  function markPast(e) {
    var now = Date.now();
    alarms(e, now).forEach(function (a) { if (a.at <= now) data.fired[a.key] = now; });
  }
  var ringing = [];
  var snoozed = [];
  function checkAlarms() {
    var now = Date.now(), changed = false;
    data.events.forEach(function (e) {
      if (e.archived || !e.remind.length) return;
      alarms(e, now).forEach(function (a) {
        if (a.at > now || data.fired[a.key]) return;
        data.fired[a.key] = now;
        changed = true;
        if (now - a.at < DAY) ring(e, a.before);
      });
    });
    snoozed = snoozed.filter(function (x) { if (x.at > now) return true; ring(x.e, x.before); return false; });
    if (changed) store();
  }
  var audio = null, beat = 0;
  function wakeAudio() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!audio) audio = new A();
    if (audio.state === "suspended") audio.resume().catch(function () {});
  }
  function chime() {
    if (!audio || audio.state !== "running") return;
    [[659, 0], [784, 0.18], [988, 0.36], [784, 0.72], [988, 0.9]].forEach(function (n) {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + n[1];
      o.type = "triangle";
      o.frequency.value = n[0];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.4, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + 0.55);
    });
  }
  function ring(e, before) {
    ringing.push({ e: e, before: before });
    var line = before ? (before === 1 ? T.d1 : T.d7) : e.time ? T.now : T.today;
    if ("Notification" in window && Notification.permission === "granted") {
      var note = { body: line, icon: "/icons/icon-192.png", tag: e.id, requireInteraction: true };
      var title = (e.emoji + " " + e.name).trim();
      var ready = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration() : Promise.resolve(null);
      ready.then(function (reg) { if (reg && reg.active) return reg.showNotification(title, note); new Notification(title, note); }).catch(function () {});
    }
    if (isFull) leave();
    showRing();
    wakeAudio();
    clearInterval(beat);
    chime();
    var until = Date.now() + 120000;
    beat = setInterval(function () { if (Date.now() > until) clearInterval(beat); else chime(); }, 2200);
  }
  function showRing() {
    var x = ringing[0];
    if (!x) { clearInterval(beat); if (el("dc-ring").open) el("dc-ring").close(); return; }
    el("ring-emoji").textContent = x.e.emoji || "⏰";
    el("ring-name").textContent = x.e.name;
    el("ring-line").textContent = x.before ? (x.before === 1 ? T.d1 : T.d7) : x.e.time ? T.now : T.today;
    if (!el("dc-ring").open) el("dc-ring").showModal();
  }

  // ---------- files ----------
  function save(name, blob) {
    var a = make("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function fileName(e) { return e.name.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 50) || "countdown"; }
  function toIcs(e) {
    function safe(s) { return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
    function stamp(ms) { return new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ""); }
    var plain = e.date.replace(/-/g, "");
    var start = !e.time ? ";VALUE=DATE:" + plain : e.repeat ? ":" + plain + "T" + e.time.replace(":", "") + "00" : ":" + stamp(at(parse(e.date), e.time));
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//take-a-screenshot.one//Day counter//EN", "BEGIN:VEVENT", "UID:" + e.id + "@take-a-screenshot.one", "DTSTAMP:" + stamp(Date.now()), "DTSTART" + start, "SUMMARY:" + safe((e.emoji + " " + e.name).trim())];
    if (e.repeat) lines.push("RRULE:FREQ=" + e.repeat.toUpperCase());
    if (e.note) lines.push("DESCRIPTION:" + safe(e.note));
    (e.remind.length ? e.remind : [0]).forEach(function (n) {
      var t = e.time ? { 0: "PT0S", 1: "-P1D", 7: "-P7D" }[n] : { 0: "PT9H", 1: "-PT15H", 7: "-P6DT15H" }[n];
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + safe(e.name), "TRIGGER:" + t, "END:VALARM");
    });
    lines.push("END:VEVENT", "END:VCALENDAR");
    var enc = new TextEncoder();
    return lines.map(function (line) { // a line may hold 75 bytes
      var out = "", size = 0;
      Array.from(line).forEach(function (ch) {
        var n = enc.encode(ch).length;
        if (size + n > 73) { out += "\r\n "; size = 1; }
        out += ch; size += n;
      });
      return out;
    }).join("\r\n") + "\r\n";
  }
  function zoneTime(p, zone) { // the instant of a wall clock time in a named zone
    var want = Date.UTC(p[0], p[1] - 1, p[2], p[3], p[4]);
    try {
      var f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
      var t = want;
      for (var i = 0; i < 2; i++) {
        var q = {};
        f.formatToParts(t).forEach(function (x) { q[x.type] = Number(x.value); });
        t += want - Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute);
      }
      return t;
    } catch (err) { return null; }
  }
  function fromIcs(text) {
    var out = [], ev = null, depth = 0, now = Date.now();
    text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/).forEach(function (line) {
      if (line === "BEGIN:VEVENT") { ev = {}; depth = 0; return; }
      if (!ev) return;
      if (/^BEGIN:/.test(line)) { depth++; return; }
      if (line !== "END:VEVENT" && /^END:/.test(line)) { depth--; return; }
      if (line === "END:VEVENT") {
        var x = convert(ev);
        ev = null;
        if (x) out.push(x);
        return;
      }
      var m = /^([A-Z-]+)((?:;[^:"]*(?:"[^"]*")?)*):(.*)$/.exec(line);
      if (m && !depth) ev[m[1]] = { p: m[2], v: m[3] };
    });
    function convert(v) {
      if (!v.SUMMARY || !v.DTSTART || (v.STATUS && v.STATUS.v === "CANCELLED")) return null;
      var m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?$/.exec(v.DTSTART.v);
      if (!m) return null;
      var x = { name: v.SUMMARY.v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1"), date: m[1] + "-" + m[2] + "-" + m[3], time: m[4] ? m[4] + ":" + m[5] : "" };
      var tz = /TZID="?([^";:]+)/.exec(v.DTSTART.p);
      if (m[4] && (m[6] || tz)) {
        var p = m.slice(1, 6).map(Number);
        var t = m[6] ? Date.UTC(p[0], p[1] - 1, p[2], p[3], p[4]) : zoneTime(p, tz[1]);
        if (t) { var d = new Date(t); x.date = iso(todayOf(t)); x.time = pad(d.getHours()) + ":" + pad(d.getMinutes()); }
      }
      if (v.RRULE) {
        var r = {};
        v.RRULE.v.split(";").forEach(function (kv) { kv = kv.split("="); r[kv[0]] = kv[1]; });
        var many = /,/.test(r.BYDAY || "") || (/^(MONTHLY|YEARLY)$/.test(r.FREQ) && r.BYDAY) || (r.FREQ === "DAILY" && r.BYDAY);
        // Only simple rules are kept. The rest come in as one date.
        if ((!r.INTERVAL || r.INTERVAL === "1") && !many && !r.COUNT && !r.UNTIL && !/,/.test(r.BYMONTHDAY || "") && !r.BYSETPOS) x.repeat = String(r.FREQ).toLowerCase();
      }
      var name = x.name.toLowerCase();
      x.emoji = /birthday|sinh nhật/.test(name) ? "🎂" : /flight|chuyến bay|trip|travel|du lịch/.test(name) ? "✈️" : /exam|thi /.test(name) ? "📝" : "📅";
      x = clean(x);
      return x && !state(x, now).past ? x : null;
    }
    return out;
  }
  var found = [];
  function offer(list) {
    var have = {};
    data.events.forEach(function (e) { have[e.name + e.date] = 1; });
    list = list.filter(function (e) { var k = e.name + e.date; if (have[k]) return false; have[k] = 1; return true; });
    found = sorted(list).slice(0, 300);
    if (!found.length) { toast(T.icsNone); return; }
    el("imp-line").textContent = T.pick.replace("{n}", found.length);
    var ul = el("imp-list");
    ul.textContent = "";
    var now = Date.now();
    found.forEach(function (e, i) {
      var li = make("li"), lab = make("label"), c = make("input");
      c.type = "checkbox"; c.value = i; c.checked = found.length <= 30;
      var t = make("span");
      t.appendChild(make("b", "", e.name));
      t.appendChild(make("small", "", dateText(e, state(e, now), "short") + (e.repeat ? " · " + T.every[e.repeat] : "")));
      lab.appendChild(c); lab.appendChild(t); li.appendChild(lab); ul.appendChild(li);
    });
    countPicked();
    el("dc-import").showModal();
  }
  function countPicked() {
    var n = all("#imp-list input:checked").length;
    el("imp-add").textContent = T.addN.replace("{n}", n);
    el("imp-add").disabled = !n;
  }
  function readFile(file) {
    if (!file) return;
    var r = new FileReader();
    r.onerror = function () { toast(T.icsBad); };
    r.onload = function () {
      var text = String(r.result);
      if (text.slice(0, 2) === "PK") { toast(T.icsZip); return; }
      if (/BEGIN:VCALENDAR/.test(text)) { offer(fromIcs(text)); return; }
      try {
        var raw = JSON.parse(text.replace(/^\uFEFF/, ""));
        var list = raw.events.map(clean).filter(Boolean);
        var n = 0;
        list.forEach(function (e) {
          var mine = byId(e.id);
          if (mine) return;
          markPast(e);
          data.events.push(e); n++;
        });
        store(); tidy(); render();
        toast(T.added.replace("{n}", n));
      } catch (err) { toast(T.icsBad); }
    };
    r.readAsText(file);
  }

  // ---------- picture ----------
  function picture(e, w, h) {
    var c = make("canvas"), x = c.getContext("2d"), s = scheme(e.color), now = Date.now();
    c.width = w; c.height = h;
    var css = getComputedStyle(document.documentElement);
    var body = getComputedStyle(document.body).fontFamily, serif = getComputedStyle(document.querySelector("h1")).fontFamily;
    var g = x.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 0.95);
    g.addColorStop(0, s.glow); g.addColorStop(0.5, s.bg); g.addColorStop(1, s.shade);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.textAlign = "center";
    var r = reading(Object.assign({}, e, { format: /dhms|hours|pct/.test(e.format) ? "days" : e.format }), now);
    var clockOnly = r.parts && /^[hms]$/.test(r.parts[0][1]);
    var big = r.word || (clockOnly ? T.today : String(r.parts[0][0]));
    var rest = r.word || clockOnly ? "" : r.parts.length > 1 ? unit(r.parts[0][0], r.parts[0][1]) + " " + r.parts.slice(1).map(function (p) { return p[0] + " " + unit(p[0], p[1]); }).join(" ") : unit(r.parts[0][0], r.parts[0][1]);
    var tall = h > w * 1.3;
    var y = tall ? h * 0.40 : h * 0.2; // the clock of the lock screen needs the top of a wallpaper
    function fit(text, size, font, weight, max) {
      do { x.font = weight + " " + size + "px " + font; size -= 4; } while (x.measureText(text).width > max && size > 24);
    }
    x.fillStyle = s.fg;
    if (e.emoji) { x.font = w * 0.11 + "px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; x.fillText(e.emoji, w / 2, y); }
    y += w * 0.11;
    fit(e.name, w * 0.062, body, 500, w * 0.84); x.fillText(e.name, w / 2, y);
    var size = w * (tall ? 0.46 : 0.36);
    y += size * 0.95;
    fit(big, size, serif, 300, w * 0.84); x.fillStyle = s.fg; x.fillText(big, w / 2, y);
    y += w * 0.09;
    x.fillStyle = s.hot;
    var made = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(now);
    if (rest) {
      var line = lang === "vi" ? rest + " " + r.side + ", tính từ " + made : rest + " " + (r.s.past ? T.ago + ", on " : "left on ") + made;
      fit(line, w * 0.042, body, 500, w * 0.86); x.fillText(line, w / 2, y);
      y += w * 0.075;
    }
    x.fillStyle = s.fg; x.globalAlpha = 0.85;
    fit(dateText(e, r.s), w * 0.038, body, 400, w * 0.84); x.fillText(dateText(e, r.s), w / 2, y);
    c.toBlob(function (blob) { save(fileName(e) + (tall ? "-wallpaper" : "") + ".png", blob); }, "image/png");
  }

  // ---------- small window that stays on top (desktop Chrome and Edge) ----------
  var pip = null;
  function float() {
    if (pip) { pip.close(); return; }
    window.documentPictureInPicture.requestWindow({ width: 340, height: 230 }).then(function (w) {
      pip = w;
      document.head.querySelectorAll('link[rel="stylesheet"]').forEach(function (l) { var n = w.document.createElement("link"); n.rel = "stylesheet"; n.href = l.href; w.document.head.appendChild(n); });
      w.document.documentElement.lang = lang;
      w.document.documentElement.className = "embed";
      w.document.title = current.name;
      var copy = w.document.importNode(stage, true);
      copy.removeAttribute("id");
      copy.dataset.sig = "";
      copy.classList.add("dc-pip");
      w.document.body.appendChild(copy);
      w.addEventListener("pagehide", function () { pip = null; });
      tick();
    }).catch(function () {});
  }

  // ---------- full screen (iPhone may lack the API, so the stage fills the page) ----------
  var isFull = false, lock = null, noteTimer = 0;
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
  function setFull(on) {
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
    setFull(true);
    if (!request) return;
    try { var p = request.call(stage); if (p && p.catch) p.catch(function () {}); } catch (err) { /* already filling the page */ }
  }
  function leave() {
    if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    setFull(false);
  }

  // ---------- start ----------
  var lastDay = "";
  function tick() {
    var now = Date.now();
    paintStage(stage, current, now);
    if (pip) { var s = pip.document.querySelector(".stage"); if (s) paintStage(s, current, now); }
    if (embed) return;
    checkAlarms();
    var day = iso(todayOf(now));
    if (day !== lastDay) { if (lastDay) { tidy(); render(); } lastDay = day; }
  }

  load();
  var code = window.sharedCountdown || (/^#e=/.test(location.hash) ? location.hash.slice(3) : "");
  var got = code && decode(code);
  if (got) { guest = got; guestKind = "shared"; }
  tidy();
  render();
  setInterval(tick, 250);
  if (embed) { el("dc-credit").href = pageUrl; return; }

  // Opening another shared link while the page is already open
  window.addEventListener("hashchange", function () {
    var x = /^#e=/.test(location.hash) && decode(location.hash.slice(3));
    if (!x) return;
    history.replaceState(null, "", location.pathname);
    guest = x; guestKind = "shared";
    render();
    window.scrollTo({ top: 0 });
  });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { load(); render(); } });
  document.addEventListener("pointerdown", wakeAudio);
  document.addEventListener("keydown", wakeAudio);

  el("dc-new").addEventListener("click", function () { openForm({}, true); });
  el("dc-save").addEventListener("click", function () {
    var e = guest;
    e.id = newId();
    markPast(e);
    if (state(e, Date.now()).past) e.after = "up";
    data.events.push(e);
    try { sessionStorage.removeItem("shared-countdown"); } catch (err) { /* blocked */ }
    show(e.id);
    toast(T.savedShared);
  });
  function idea(kind) {
    var now = new Date(), y = now.getFullYear();
    var x = { name: T.holiday[kind], repeat: "yearly", format: "days" };
    function next(md) { return (at(parse(y + "-" + md)) + DAY > now.getTime() ? y : y + 1) + "-" + md; }
    if (kind === "xmas") { x.emoji = "🎄"; x.date = next("12-25"); x.color = "#0f4a3c"; }
    if (kind === "ny") { x.emoji = "🎆"; x.date = next("01-01"); x.format = "dhms"; x.color = "#16284f"; }
    if (kind === "val") { x.emoji = "💝"; x.date = next("02-14"); x.color = "#a81522"; }
    if (kind === "women") { x.emoji = "💐"; x.date = next("03-08"); x.color = "#f0b7c4"; }
    if (kind === "bday") x.emoji = "🎂";
    if (kind === "trip") { x.emoji = "🧳"; x.repeat = ""; }
    if (kind === "exam") { x.emoji = "📝"; x.repeat = ""; }
    if (kind === "lny") {
      x.emoji = "🧧"; x.repeat = ""; x.color = "#a81522";
      [y, y + 1].some(function (n) { if (LUNAR[n] && at(parse(n + "-" + LUNAR[n])) + DAY > now.getTime()) { x.date = n + "-" + LUNAR[n]; return true; } });
    }
    openForm(x, true);
  }
  all("[data-idea]").forEach(function (b) { b.addEventListener("click", function () { idea(b.dataset.idea); }); });

  form.addEventListener("submit", function (e) { e.preventDefault(); saveForm(); });
  ["f-repeat", "f-format"].forEach(function (id) { el(id).addEventListener("change", sync); });
  all(".dc-emojis button").forEach(function (b) { b.addEventListener("click", function () {
    var off = ownIcon && form.dataset.emoji === b.textContent;
    ownIcon = true;
    pickEmoji(off ? "" : b.textContent);
  }); });
  el("f-name").addEventListener("input", guessIcon);
  el("f-emoji").addEventListener("input", function () { ownIcon = true; pickEmoji(el("f-emoji").value); });
  all(".dc-colors button").forEach(function (b) { b.addEventListener("click", function () { pickColor(b.dataset.color); }); });
  el("f-own").addEventListener("input", function () { pickColor(el("f-own").value); });
  el("f-delete").addEventListener("click", function () {
    var gone = editing, i = data.events.indexOf(gone);
    data.events.splice(i, 1);
    data.shown = "";
    store();
    el("dc-edit").close();
    render();
    toast(T.deleted, T.undo, function () { data.events.splice(i, 0, gone); show(gone.id); });
  });
  el("f-arch").addEventListener("click", function () {
    editing.archived = !editing.archived;
    if (!editing.archived) editing.after = "up"; // otherwise a past date would go straight back
    data.shown = editing.archived ? "" : editing.id;
    filter = "";
    store();
    el("dc-edit").close();
    render();
  });
  all("dialog").forEach(function (d) {
    all("[data-close]", d).forEach(function (b) { b.addEventListener("click", function () { d.close(); }); });
    if (d.id !== "dc-edit" && d.id !== "dc-ring") d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
  });

  el("t-edit").addEventListener("click", function () { openForm(current, false); });
  el("t-cal").addEventListener("click", function () { save(fileName(current) + ".ics", new Blob([toIcs(current)], { type: "text/calendar" })); });
  el("t-pic").addEventListener("click", function () { el("dc-pic").showModal(); });
  el("p-wall").addEventListener("click", function () { picture(current, 1170, 2532); });
  el("p-square").addEventListener("click", function () { picture(current, 1080, 1080); });
  el("t-share").addEventListener("click", function () {
    el("s-link").value = linkTo(current);
    el("s-code").value = '<iframe src="' + pageUrl + "?embed#e=" + encode(current) + '" title="' + current.name.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;") + '" width="100%" height="360" style="border:0;border-radius:8px" loading="lazy"></iframe>';
    el("s-send").hidden = !navigator.share;
    el("dc-share").showModal();
  });
  function copy(id) {
    var box = el(id);
    box.select();
    (navigator.clipboard ? navigator.clipboard.writeText(box.value) : Promise.reject()).then(function () { toast(T.copied); }, function () {
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { /* blocked */ }
      toast(ok ? T.copied : T.copyFail);
    });
  }
  el("s-copy").addEventListener("click", function () { copy("s-link"); });
  el("s-copycode").addEventListener("click", function () { copy("s-code"); });
  el("s-send").addEventListener("click", function () { navigator.share({ title: current.name, url: el("s-link").value }).catch(function () {}); });
  if ("documentPictureInPicture" in window) { el("t-float").hidden = false; el("t-float").addEventListener("click", float); }

  el("ring-stop").addEventListener("click", function () { ringing.shift(); showRing(); });
  el("ring-snooze").addEventListener("click", function () { var x = ringing.shift(); snoozed.push({ e: x.e, before: x.before, at: Date.now() + 300000 }); showRing(); });
  el("dc-ring").addEventListener("cancel", function () { ringing = []; clearInterval(beat); });

  ["dc-imp", "dc-rest"].forEach(function (id) { el(id).addEventListener("click", function () { el("dc-file").accept = id === "dc-imp" ? ".ics,text/calendar" : ".json,application/json"; el("dc-file").click(); }); });
  el("dc-file").addEventListener("change", function () { readFile(el("dc-file").files[0]); el("dc-file").value = ""; });
  el("imp-list").addEventListener("change", countPicked);
  el("imp-add").addEventListener("click", function () {
    var picked = all("#imp-list input:checked").map(function (c) { return found[Number(c.value)]; });
    picked.forEach(function (e, i) { e.color = COLORS[(data.events.length) % COLORS.length]; data.events.push(e); });
    if (guestKind === "example") data.shown = "";
    store();
    el("dc-import").close();
    render();
    toast(T.added.replace("{n}", picked.length));
  });
  el("dc-back").addEventListener("click", function () { save(T.backup + "-" + iso(todayOf(Date.now())) + ".json", new Blob([JSON.stringify({ app: "day-counter", events: data.events }, null, 1)], { type: "application/json" })); });
  var prompt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); prompt = e; el("dc-install").hidden = false; });
  el("dc-install").addEventListener("click", function () { if (!prompt) return; prompt.prompt(); prompt = null; el("dc-install").hidden = true; });

  el("dc-full").addEventListener("click", enter);
  stage.addEventListener("click", function () { if (isFull) leave(); });
  stage.addEventListener("pointermove", function (e) { if (isFull && e.pointerType === "mouse" && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) showNote(); });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function (n) { document.addEventListener(n, function () { setFull(native() === stage); }); });
  document.addEventListener("visibilitychange", function () { keepAwake(); tick(); });
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector("dialog[open]")) return;
    var f = e.key.toLowerCase() === "f";
    if (isFull && (e.key === "Escape" || f)) { e.preventDefault(); leave(); }
    else if (f && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); enter(); }
  });
})();
