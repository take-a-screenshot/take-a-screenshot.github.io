/* More for the word counter: editing buttons and extra numbers. English for now. Loaded before words.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var known = new Map();
  /* Syllables of an English word, by rule. Good enough for an average over a whole text. */
  function syllables(word) {
    var w = word.toLowerCase().replace(/['’]s$/, "").replace(/[^a-z]/g, "");
    if (!w) return 1;
    if (known.has(w)) return known.get(w);
    var s = w.length > 3 ? w.replace(/(?:[^laeiouy]es|[^td]ed|[^laeiouy]e)$/, function (m) { return m[0]; }) : w;
    var n = (s.replace(/^y/, "").match(/[aeiouy]+/g) || []).length;
    n += (s.match(/[^cgtsq]i[ao]|eo(?!u)|ua(?!r)|[^q]uou/g) || []).length;
    n = Math.max(1, n);
    known.set(w, n);
    return n;
  }
  function level(words, sentences) {
    var english = words.filter(function (w) { return /^[A-Za-z][A-Za-z'’-]*$/.test(w); });
    if (english.length < 30 || english.length < words.length * 0.8) return "–";
    var total = english.reduce(function (n, w) { return n + syllables(w); }, 0);
    var g = Math.round(0.39 * words.length / Math.max(1, sentences) + 11.8 * total / english.length - 15.59);
    return g > 12 ? "College" : "Grade " + Math.max(1, g);
  }
  window.wordExtra = function (text, c, fmt) {
    var words = (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) || []), unique = new Set(), long = "", letters = 0;
    words.forEach(function (w) {
      unique.add(w.toLowerCase().replace(/’/g, "'"));
      letters += w.length;
      if (w.length > long.length) long = w;
    });
    var one = function (n) { return n.toLocaleString("en", { maximumFractionDigits: 1 }); };
    $("wc-level").textContent = level(words, c.sent);
    $("wc-unique").textContent = fmt.format(unique.size);
    $("wc-perword").textContent = words.length ? one(letters / words.length) : "0";
    $("wc-persent").textContent = c.sent ? one(c.words / c.sent) : "0";
    $("wc-long").textContent = long.length > 28 ? long.slice(0, 27) + "…" : long || "–";
    $("wc-pages").textContent = one(c.words / 500);
    $("wc-pages2").textContent = one(c.words / 250);
  };

  var SMALL = new Set("a an and as at but by for from in nor of on or the to up via vs with".split(" "));
  var KEEP = /:\/\/|@|^www\./i; // links and addresses are left alone
  var cap = function (w) { return w.replace(/\p{L}/u, function (x) { return x.toUpperCase(); }); };
  var words = function (t, fn) { return t.replace(/\S+/g, function (w, i) { return KEEP.test(w) ? w : fn(w, i); }); };
  var CASE = {
    upper: function (t) { return words(t, function (w) { return w.toUpperCase(); }); },
    lower: function (t) { return words(t, function (w) { return w.toLowerCase(); }); },
    title: function (t) {
      return t.split("\n").map(function (line) {
        var all = line.match(/\S+/g) || [], i = -1, start = true;
        return line.replace(/\S+/g, function (w) {
          i++;
          var first = start, bare = w.toLowerCase().replace(/[^\p{L}'’-]/gu, "");
          start = /[.!?:]["'”’)]*$/.test(w);
          if (KEEP.test(w)) return w;
          w = w.toLowerCase();
          if (!first && i < all.length - 1 && SMALL.has(bare)) return w;
          return w.split("-").map(function (p, k) { return k && SMALL.has(p) ? p : cap(p); }).join("-");
        });
      }).join("\n");
    },
    sentence: function (t) {
      // A long line without a full stop was probably cut in the middle of a sentence, so the next one goes on
      var start = true, line = 0;
      return t.replace(/\S+|\n/g, function (w, i) {
        if (w === "\n") { if (i - line < 25) start = true; line = i + 1; return w; }
        var out = KEEP.test(w) ? w : w.toLowerCase().replace(/^([("'“‘]*)i(?=$|['’.,!?;:)"”])/, "$1I");
        if (start && !KEEP.test(w) && /\p{L}/u.test(w)) out = /^[^\p{L}]*\p{N}/u.test(w) ? out : cap(out);
        if (/[\p{L}\p{N}]/u.test(w)) start = false;
        if (/[.!?…]["'”’)]*$/.test(w)) start = true;
        return out;
      });
    }
  };
  var CLEAN = {
    spaces: function (t) { return t.replace(/[^\S\n]+/g, " ").replace(/ *\n */g, "\n").replace(/^ +| +$/g, ""); },
    lines: function (t) { return t.replace(/\n[^\S\n]*(?=\n)/g, "").replace(/^\s*\n|\n\s*$/g, ""); },
    join: function (t) {
      // A blank line still starts a new paragraph
      return t.split(/\n[^\S\n]*\n\s*/).map(function (p) { return p.replace(/[^\S\n]*\n[^\S\n]*/g, " "); }).join("\n\n");
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    var tool = window.wordTool, area = tool.area, a = 0, b = 0;
    // A click on a button can take the selection away, so the last one is remembered
    document.addEventListener("selectionchange", function () { if (document.activeElement === area) { a = area.selectionStart; b = area.selectionEnd; } });
    area.addEventListener("wc-change", function () { a = b = 0; });
    function apply(fn) {
      var t = area.value, part = b > a && b <= t.length, from = part ? a : 0, to = part ? b : t.length;
      var now = fn(t.slice(from, to));
      var did = tool.put(t.slice(0, from) + now + t.slice(to), part ? from : 0, part ? from + now.length : 0);
      if (part) { a = from; b = from + now.length; } else a = b = 0;
      tool.say(!t ? "The box is empty." : did ? (part ? "Changed the selected text." : "Changed the whole text.") : "Nothing to change.");
    }
    document.querySelectorAll("[data-case]").forEach(function (x) { x.addEventListener("click", function () { apply(CASE[x.dataset.case]); }); });
    document.querySelectorAll("[data-clean]").forEach(function (x) { x.addEventListener("click", function () { apply(CLEAN[x.dataset.clean]); }); });

    function pattern() {
      return new RegExp($("wc-find").value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gu" + ($("wc-same").checked ? "" : "i"));
    }
    function found() {
      var q = $("wc-find").value, n = q ? (area.value.match(pattern()) || []).length : 0;
      $("wc-found").textContent = q ? n + " found" : "";
      $("wc-replace").disabled = !n;
      return n;
    }
    ["wc-find", "wc-same"].forEach(function (i) { $(i).addEventListener("input", found); });
    area.addEventListener("wc-change", found);
    function replace() {
      var n = found(), by = $("wc-with").value;
      if (!n) return;
      tool.put(area.value.replace(pattern(), function () { return by; }));
      a = b = 0;
      tool.say("Replaced " + n + ".");
      found();
    }
    $("wc-replace").addEventListener("click", replace);
    $("wc-with").addEventListener("keydown", function (e) { if (e.key === "Enter") replace(); });

    $("wc-save").addEventListener("click", function () {
      if (!area.value) return tool.say("The box is empty.");
      var link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([area.value.replace(/\r?\n/g, "\r\n")], { type: "text/plain;charset=utf-8" }));
      link.download = "text.txt";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000);
      tool.say("Saved as text.txt.");
    });
    if (navigator.clipboard && navigator.clipboard.readText) {
      $("wc-paste").hidden = false;
      $("wc-paste").addEventListener("click", function () {
        navigator.clipboard.readText().then(function (t) {
          if (!t) return tool.say("There is no text to paste.");
          var v = area.value, from = b <= v.length && (a || b) ? a : v.length, to = b <= v.length && (a || b) ? b : v.length;
          tool.put(v.slice(0, from) + t + v.slice(to));
          a = b = from + t.length;
          tool.say("Pasted.");
        }, function () { tool.say("The browser blocked pasting. Click in the box and press Ctrl + V, or press and hold on a phone."); });
      });
    }
  });
})();
