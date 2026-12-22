(function () {
  var stage = document.getElementById("ws-stage");
  if (!stage) return;
  function el(id) { return document.getElementById(id); }
  var open = el("ws-open");
  var note = el("ws-note");
  var picker = el("ws-picker");
  var hexInput = el("ws-hex");
  var bright = el("ws-bright");
  var brightOut = el("ws-bright-out");
  var warmth = el("ws-warmth");
  var warmthOut = el("ws-warmth-out");
  var awake = el("ws-awake");
  var grid = el("ws-grid");
  var size = el("ws-size");
  var widthInput = el("ws-width");
  var heightInput = el("ws-height");
  var customSize = el("ws-custom");
  var status = el("ws-status");
  var saveStatus = el("ws-save-status");
  var swatches = Array.prototype.slice.call(document.querySelectorAll(".ws-swatch"));

  var MAX_SIDE = 7680;
  var base = "#ffffff";
  var name = "white";
  var isFull = false;
  var cleaning = false;
  var wantsLock = false;
  var lock = null;
  var noteTimer = 0;

  // Translated pages carry their messages as data attributes on the status line.
  function text(key, fallback) { return status.getAttribute("data-" + key) || fallback; }
  function say(key, fallback, line) { (line || status).textContent = text(key, fallback); }

  function parseHex(typed) {
    var value = typed.trim().replace(/^#/, "").toLowerCase();
    if (/^[0-9a-f]{3}$/.test(value)) value = value.replace(/./g, "$&$&");
    return /^[0-9a-f]{6}$/.test(value) ? "#" + value : null;
  }

  // The base color after the brightness and warmth sliders.
  function shown() {
    var level = Number(bright.value) / 100;
    var warm = Number(warmth.value) / 100;
    var gain = warm >= 0 ? [1, 1 - 0.2 * warm, 1 - 0.5 * warm] : [1 + 0.4 * warm, 1 + 0.15 * warm, 1];
    return "#" + [1, 3, 5].map(function (at, i) {
      var channel = Math.round(parseInt(base.slice(at, at + 2), 16) * level * gain[i]);
      return ("0" + channel.toString(16)).slice(-2);
    }).join("");
  }

  function render() {
    var color = shown();
    var rgb = [1, 3, 5].map(function (at) { return parseInt(color.slice(at, at + 2), 16); });
    var light = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140;
    var warm = Number(warmth.value);
    stage.style.setProperty("--ws-color", color);
    stage.classList.toggle("is-dark", !light);
    stage.classList.toggle("has-grid", grid.checked);
    picker.value = base;
    if (document.activeElement !== hexInput) hexInput.value = base.toUpperCase();
    brightOut.textContent = bright.value + "%";
    warmthOut.textContent = warm === 0
      ? text("neutral", "Neutral")
      : (warm > 0 ? text("warm", "Warm {n}") : text("cool", "Cool {n}")).replace("{n}", Math.abs(warm));
    swatches.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.name === name));
    });
  }

  function setColor(hex, colorName) {
    base = hex;
    name = colorName || "custom";
    swatches.forEach(function (button) {
      if (button.dataset.color === hex) name = button.dataset.name;
    });
    hexInput.removeAttribute("aria-invalid");
    render();
  }

  function pick(button) {
    setColor(button.dataset.color, button.dataset.name);
    history.replaceState(null, "", "#" + button.dataset.name);
  }

  function step(by) {
    var at = swatches.findIndex(function (button) { return button.dataset.name === name; });
    if (at < 0) at = by > 0 ? -1 : 0;
    pick(swatches[(at + by + swatches.length) % swatches.length]);
  }

  // Full screen. iPhone browsers may lack the API, so the stage then fills the page instead.
  function nativeElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  var touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  var exitText = note.textContent;

  function showNote() {
    clearTimeout(noteTimer);
    note.textContent = cleaning
      ? text("note-clean", "Double-tap or press Esc to leave")
      : touch ? text("note-touch", "Tap to leave, swipe to change color") : exitText;
    note.hidden = false;
    noteTimer = setTimeout(function () { note.hidden = true; }, 2500);
  }

  function showFull(on) {
    if (on === isFull) return;
    isFull = on;
    stage.classList.toggle("is-full", on);
    document.documentElement.classList.toggle("ws-locked", on);
    if (on) {
      lastTap = -1000;
      showNote();
    } else {
      clearTimeout(noteTimer);
      note.hidden = true;
      cleaning = false;
      open.focus({ preventScroll: true });
    }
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
    if (nativeElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
    showFull(false);
  }

  function onNativeChange() {
    if (nativeElement() === stage) showFull(true);
    else showFull(false);
  }

  // Keep the display awake. The browser drops the lock whenever the tab is hidden.
  function takeLock() {
    if (!wantsLock || lock || document.visibilityState !== "visible") return;
    navigator.wakeLock.request("screen").then(function (got) {
      if (!wantsLock) { got.release(); return; }
      lock = got;
      got.addEventListener("release", function () { if (lock === got) lock = null; });
      say("awake-on", "The display will stay awake while this tab is in front.");
    }).catch(function () {
      wantsLock = false;
      awake.checked = false;
      say("awake-refused", "The browser refused to keep the display awake. Low battery mode can cause this.");
    });
  }

  function side(input) {
    var value = Math.round(Number(input.value));
    return value >= 1 && value <= MAX_SIDE ? value : 0;
  }

  function save() {
    var width = side(widthInput);
    var height = side(heightInput);
    if (!width || !height) {
      say("bad-size", "Enter a width and height from 1 to 7680 pixels.", saveStatus);
      return;
    }
    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    var context = canvas.getContext("2d");
    if (!context) { say("too-big", "This device could not make an image that large. Try a smaller size.", saveStatus); return; }
    context.fillStyle = shown();
    context.fillRect(0, 0, width, height);
    canvas.toBlob(function (blob) {
      if (!blob) { say("too-big", "This device could not make an image that large. Try a smaller size.", saveStatus); return; }
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = name + "-screen-" + width + "x" + height + ".png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      saveStatus.textContent = text("saved", "Saved {file}.").replace("{file}", link.download);
    }, "image/png");
  }

  function deviceSize() {
    var ratio = window.devicePixelRatio || 1;
    return [Math.round(screen.width * ratio), Math.round(screen.height * ratio)];
  }

  function setSize() {
    customSize.hidden = size.value !== "custom";
    if (!customSize.hidden) { widthInput.focus(); return; }
    var pair = size.value === "device" ? deviceSize() : size.value.split("x");
    widthInput.value = pair[0];
    heightInput.value = pair[1];
  }

  function tune(hex, level, warm) {
    bright.value = level;
    warmth.value = warm;
    setColor(hex);
    history.replaceState(null, "", "#" + name);
  }

  swatches.forEach(function (button) {
    button.addEventListener("click", function () { pick(button); });
  });
  // One tap leaves full screen and a sideways swipe changes the color. While cleaning,
  // wiping the glass must do neither, so leaving takes a double tap.
  var start = null;
  var lastTap = -1000;

  function tap(time) {
    var again = time - lastTap < 400;
    lastTap = again ? -1000 : time;
    if (cleaning && !again) showNote();
    else leave();
  }

  // Touches are read directly: browsers can drop the click of a tap that follows a swipe.
  stage.addEventListener("touchstart", function (event) {
    var one = event.touches.length === 1;
    start = isFull && one ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener("touchend", function (event) {
    if (!isFull) return;
    if (event.cancelable) event.preventDefault();
    if (!start) return;
    var across = event.changedTouches[0].clientX - start.x;
    var down = event.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(across) < 12 && Math.abs(down) < 12) tap(event.timeStamp);
    else if (!cleaning && Math.abs(across) > 40 && Math.abs(across) > Math.abs(down)) step(across < 0 ? 1 : -1);
  });
  stage.addEventListener("click", function (event) {
    if (isFull) tap(event.timeStamp);
    else enter();
  });
  stage.addEventListener("pointermove", function (event) {
    if (isFull && event.pointerType === "mouse" && Math.abs(event.movementX) + Math.abs(event.movementY) > 3) showNote();
  });
  picker.addEventListener("input", function () { setColor(picker.value); });
  hexInput.addEventListener("input", function () {
    var hex = parseHex(hexInput.value);
    if (hex) setColor(hex);
    else hexInput.setAttribute("aria-invalid", "true");
  });
  hexInput.addEventListener("blur", function () {
    hexInput.removeAttribute("aria-invalid");
    hexInput.value = base.toUpperCase();
  });
  bright.addEventListener("input", render);
  warmth.addEventListener("input", render);
  grid.addEventListener("change", render);
  size.addEventListener("change", setSize);
  el("ws-save").addEventListener("click", save);
  el("ws-call").addEventListener("click", function () {
    tune("#ffffff", 100, 35);
    say("call", "Call light: white, full brightness, slightly warm.");
  });
  el("ws-clean").addEventListener("click", function () {
    tune("#000000", 100, 0);
    status.textContent = "";
    cleaning = true;
    enter();
  });
  el("ws-reset").addEventListener("click", function () {
    grid.checked = false;
    tune("#ffffff", 100, 0);
    say("reset", "Back to plain white.");
  });

  if (!("wakeLock" in navigator)) {
    awake.disabled = true;
    el("ws-awake-label").title = text("awake-missing", "This browser cannot keep the display awake.");
  }
  awake.addEventListener("change", function () {
    wantsLock = awake.checked;
    if (wantsLock) { takeLock(); return; }
    if (lock) lock.release();
    lock = null;
    say("awake-off", "The display can sleep again.");
  });
  document.addEventListener("visibilitychange", takeLock);
  document.addEventListener("fullscreenchange", onNativeChange);
  document.addEventListener("webkitfullscreenchange", onNativeChange);

  document.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (isFull) {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      } else if (event.key === "Escape" || event.key.toLowerCase() === "f") {
        event.preventDefault();
        leave();
      }
      return;
    }
    var typing = /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName) && !/^(range|checkbox)$/.test(event.target.type);
    if (!typing && event.key.toLowerCase() === "f") {
      event.preventDefault();
      enter();
    }
  });

  function fromHash() {
    var wanted = location.hash.slice(1).toLowerCase();
    swatches.forEach(function (button) {
      if (button.dataset.name === wanted) setColor(button.dataset.color, wanted);
    });
  }
  window.addEventListener("hashchange", fromHash);
  size.querySelector("[value=device]").textContent += " (" + deviceSize().join(" × ") + ")";
  render();
  fromHash();
})();
