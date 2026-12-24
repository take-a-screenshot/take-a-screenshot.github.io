/* Word counter. The text stays on the page: nothing here sends it anywhere. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var area = $("wc-text");
  if (!area) return;
  var lang = document.documentElement.lang || "en";
  var T = JSON.parse($("wc-strings").textContent);
  var KEY = "word-counter-text";
  var stop = new Set(T.stop);
  var fmt = new Intl.NumberFormat(lang);
  var size = lang === "vi" ? 2 : 1; // a Vietnamese word is often two syllables
  var timer = 0, slow = 0, store = null;
  try { store = window.localStorage; } catch (err) {}

  var Seg = window.Intl && Intl.Segmenter;
  var cache = {};
  function segment(text, l) {
    if (!Seg) return null;
    if (!cache[l]) cache[l] = new Seg(l, { granularity: "word" });
    return cache[l].segment(text);
  }
  var KANA = /[\p{sc=Hiragana}\p{sc=Katakana}]/u;
  var HAN = /\p{sc=Han}/gu;
  var CJK = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/gu;
  // Written without spaces between words
  var DENSE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u;
  var LETTER = /[\p{L}\p{N}]/u;
  var EMOJI = /\p{RI}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{EMod})*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{EMod})*)*/gu;

  function pieces(text, l) {
    var n = 0, s = segment(text, l);
    if (!s) return 1;
    for (var x of s) if (x.isWordLike) n++;
    return n;
  }
  function countWords(text) {
    var n = 0, japanese = KANA.test(text);
    text.split(/[\s\u200B\u2014]+/).forEach(function (w) {
      if (!LETTER.test(w)) return;
      if (!DENSE.test(w)) { n++; return; }
      if (japanese) { n += pieces(w, "ja"); return; }
      // Chinese: every character is one, and the rest is counted as usual
      var han = w.match(HAN);
      if (han) n += han.length;
      w.replace(HAN, " ").split(/[^\p{L}\p{M}\p{N}'’.-]+/u).forEach(function (r) {
        if (LETTER.test(r)) n += DENSE.test(r) ? pieces(r, "th") : 1;
      });
    });
    return n;
  }
  function count(text) {
    text = text.normalize("NFC");
    var lines = text.split(/\r\n|\r|\n/).filter(function (x) { return x.trim(); });
    var plain = text.replace(/[\r\n\u200B]/g, "").replace(EMOJI, "x");
    var sentences = 0;
    lines.forEach(function (x) {
      // A full stop ends a sentence unless a small letter follows, as in "e.g. this"
      x.split(/[。！？｡।]+|[.!?…؟۔]+["'”’»)\]]*(?=\s+(?!\p{Ll})|$)/u).forEach(function (s) { if (LETTER.test(s)) sentences++; });
    });
    var words = countWords(text), cjk = (text.match(CJK) || []).length;
    var spaced = cjk ? countWords(text.replace(CJK, " ")) : words;
    return { words: words, chars: Array.from(plain).length, nosp: Array.from(plain.replace(/\s/g, "")).length, sent: sentences, para: lines.length,
      read: spaced / 240 + cjk / 400, speak: spaced / 140 + cjk / 250 };
  }
  function unit(n, u) { return new Intl.NumberFormat(lang, { style: "unit", unit: u, unitDisplay: "short" }).format(n); }
  function time(min) {
    var s = Math.round(min * 60), m = Math.floor(s / 60);
    if (min > 0 && s < 1) s = 1;
    if (m >= 60) return unit(Math.floor(m / 60), "hour") + (m % 60 ? " " + unit(m % 60, "minute") : "");
    return (m ? unit(m, "minute") : "") + (m && s % 60 ? " " : "") + (!m || s % 60 ? unit(s % 60, "second") : "");
  }

  var last = null;
  function show() {
    var a = area.selectionStart, b = area.selectionEnd;
    var part = document.activeElement === area && b > a && b - a < area.value.length;
    var c = count(part ? area.value.slice(a, b) : area.value);
    ["words", "chars", "nosp", "sent", "para"].forEach(function (k) { $("wc-" + k).textContent = fmt.format(c[k]); });
    $("wc-read").textContent = time(c.read);
    $("wc-speak").textContent = time(c.speak);
    $("wc-sel").hidden = !part;
    last = c;
    if (window.wordExtra) window.wordExtra(part ? area.value.slice(a, b) : area.value, c, fmt);
    limit();
  }
  function limit() {
    var max = parseInt($("wc-max").value, 10), out = $("wc-left"), bar = $("wc-bar");
    var on = max > 0;
    out.hidden = bar.hidden = !on;
    if (!on || !last) return;
    var left = max - last[$("wc-unit").value];
    out.textContent = (left < 0 ? T.over : T.left) + " " + fmt.format(Math.abs(left));
    out.classList.toggle("is-over", left < 0);
    bar.classList.toggle("is-over", left < 0);
    bar.firstElementChild.style.width = Math.min(100, (max - left) / max * 100) + "%";
  }

  /* The words that come up most, alone or in groups of two and three */
  function top() {
    var text = area.value.normalize("NFC"), list = $("wc-list"), found = new Map(), total = 0, run = [];
    function flush() {
      for (var i = 0; i + size <= run.length; i++) {
        var g = run.slice(i, i + size);
        if (stop.has(g[0]) || stop.has(g[size - 1])) continue;
        if (g.some(function (w) { return !/\p{L}/u.test(w); })) continue;
        if (size === 1 && Array.from(g[0]).length < 2) continue;
        var k = g.reduce(function (s, w) { return s + (s && !(DENSE.test(s.slice(-1)) && DENSE.test(w)) ? " " : "") + w; }, "");
        found.set(k, (found.get(k) || 0) + 1);
      }
      run = [];
    }
    function add(w) { run.push(w.toLocaleLowerCase(lang).replace(/’/g, "'")); total++; }
    var s = DENSE.test(text) && segment(text, KANA.test(text) ? "ja" : lang);
    if (s) for (var x of s) {
      if (x.isWordLike) add(x.segment);
      else if (!/^[ \t\u00A0-]+$/.test(x.segment)) flush();
    } else (text.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*|[^\p{L}\p{M}\p{N} \t\u00A0-]+/gu) || []).forEach(function (w) {
      if (LETTER.test(w)) add(w); else flush();
    });
    flush();
    var rows = Array.from(found).filter(function (r) { return r[1] > 1; }).sort(function (p, q) { return q[1] - p[1]; }).slice(0, 10);
    list.textContent = "";
    rows.forEach(function (r) {
      var li = document.createElement("li"), w = document.createElement("bdi"), n = document.createElement("span");
      w.textContent = r[0];
      n.textContent = fmt.format(r[1]) + " · " + new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 1 }).format(r[1] * size / total);
      li.style.setProperty("--w", r[1] / rows[0][1] * 100 + "%");
      li.append(w, n);
      list.append(li);
    });
    list.hidden = !rows.length;
    $("wc-none").hidden = !!rows.length;
  }
  function save() {
    if (!store || !$("wc-keep").checked) return;
    try { store.setItem(KEY, area.value); } catch (err) {}
  }
  function changed() {
    clearTimeout(timer);
    clearTimeout(slow);
    if (area.value.length < 20000) show(); else timer = setTimeout(show, 200);
    slow = setTimeout(function () { top(); save(); }, 350);
    $("wc-copy").disabled = $("wc-clear").disabled = !area.value;
    $("wc-said").textContent = "";
    area.dispatchEvent(new Event("wc-change"));
  }

  /* Undo and redo. Setting the text from a script breaks the browser's own undo, so pages with a Redo button
     keep their own history, typing included. The others can only take back what a button did. */
  var redo = $("wc-redo"), past = [], future = [], typed = 0, kind = "";
  function state() { return { v: area.value, a: area.selectionStart, b: area.selectionEnd }; }
  var now = state();
  function buttons() {
    if (redo) { $("wc-undo").disabled = !past.length; redo.disabled = !future.length; }
    else $("wc-undo").hidden = !past.length;
  }
  function remember() {
    past.push(now);
    future = [];
    var size = past.reduce(function (n, x) { return n + x.v.length; }, 0);
    while (past.length > 200 || (size > 2e7 && past.length > 1)) size -= past.shift().v.length;
  }
  function go(from, to) {
    if (!from.length) return;
    to.push(now);
    now = from.pop();
    area.value = now.v;
    typed = 0;
    changed();
    buttons();
    area.focus({ preventScroll: true });
    area.setSelectionRange(now.a, now.b);
  }
  area.addEventListener("input", function (e) {
    var t = Date.now(), k = e.inputType || "";
    // Letters typed in one go are taken back together
    var same = k === kind && /^(insertText|insertCompositionText|deleteContent)/.test(k) && t - typed < 700;
    if (!redo) past = [];
    else if (!(same || e.isComposing && typed)) remember();
    else future = [];
    typed = t;
    kind = k;
    now = state();
    buttons();
    changed();
  });
  if (redo) {
    area.addEventListener("keydown", function (e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing) return;
      var k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) go(future, past); else go(past, future);
    });
    // Undo from a menu, or from shaking an iPhone
    area.addEventListener("beforeinput", function (e) {
      if (e.inputType === "historyUndo") { e.preventDefault(); go(past, future); }
      if (e.inputType === "historyRedo") { e.preventDefault(); go(future, past); }
    });
    redo.addEventListener("click", function () { go(future, past); });
  }
  // A change made by a button
  function put(text, from, to) {
    if (text === area.value) return false;
    now = state();
    remember();
    area.value = text;
    if (to > from) { area.focus(); area.setSelectionRange(from, to); }
    now = state();
    typed = 0;
    changed();
    buttons();
    return true;
  }
  window.wordTool = { area: area, put: put, say: function (t) { $("wc-said").textContent = t; } };
  var picked = false;
  function selection() {
    var now = document.activeElement === area && area.selectionEnd > area.selectionStart;
    if (!now && !picked) return;
    picked = now;
    clearTimeout(timer);
    timer = setTimeout(show, 80);
  }
  document.addEventListener("selectionchange", selection);
  area.addEventListener("select", selection);
  area.addEventListener("blur", selection);

  $("wc-copy").addEventListener("click", function () {
    var done = function () { $("wc-said").textContent = T.copied; };
    var old = function () { area.focus(); area.select(); if (document.execCommand("copy")) done(); };
    if (navigator.clipboard) navigator.clipboard.writeText(area.value).then(done, old); else old();
  });
  $("wc-clear").addEventListener("click", function () {
    put("");
    if (redo) area.focus(); else $("wc-undo").focus();
  });
  $("wc-undo").addEventListener("click", function () { go(past, future); });
  $("wc-max").addEventListener("input", limit);
  $("wc-unit").addEventListener("change", limit);
  var sizes = Array.from(document.querySelectorAll("[data-size]"));
  function mark() { sizes.forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.size === size)); }); }
  sizes.forEach(function (b) { b.addEventListener("click", function () { size = +b.dataset.size; mark(); top(); }); });

  if (!store) $("wc-keep").closest("label").hidden = true;
  else {
    var kept = null;
    try { kept = store.getItem(KEY); } catch (err) {}
    if (kept !== null) { $("wc-keep").checked = true; if (!area.value) { area.value = kept; now = state(); } }
    $("wc-keep").addEventListener("change", function () {
      if (this.checked) save(); else try { store.removeItem(KEY); } catch (err) {}
    });
    window.addEventListener("pagehide", save);
  }
  mark();
  buttons();
  changed();
  top();
})();
