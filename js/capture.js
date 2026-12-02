(function () {
  var choose = document.getElementById("capture-choose");
  var go = document.getElementById("capture-go");
  var video = document.getElementById("capture-video");
  var stage = document.getElementById("capture-stage");
  var countEl = document.getElementById("capture-count");
  var status = document.getElementById("capture-status");
  var bg = document.getElementById("capture-bg");
  var delay = document.getElementById("capture-delay");
  var format = document.getElementById("capture-format");
  var result = document.getElementById("capture-result");
  var preview = document.getElementById("capture-preview");
  var download = document.getElementById("capture-download");
  var copyBtn = document.getElementById("capture-copy");
  var stream = null;
  var lastBlob = null;
  var lastUrl = "";

  var gradients = {
    rose: ["#3a1020", "#c44569"],
    dusk: ["#241028", "#e45480"],
    ink: ["#10040a", "#5c3144"],
    sea: ["#062028", "#1a7a8c"]
  };

  function setStatus(text) {
    status.textContent = text;
  }

  function say(name, fallback) {
    var custom = status && status.getAttribute("data-" + name);
    setStatus(custom || fallback);
  }

  function stopStream() {
    if (!stream) return;
    stream.getTracks().forEach(function (track) {
      track.stop();
    });
    stream = null;
    video.srcObject = null;
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function blobFrom(canvas, mime, quality) {
    return new Promise(function (resolve) {
      canvas.toBlob(resolve, mime, quality);
    });
  }

  choose.addEventListener("click", function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      say("unsupported", "This browser cannot capture the screen. Use Chrome, Edge, or Firefox on a computer.");
      return;
    }
    var options = {
      video: { frameRate: { ideal: 30 } },
      audio: false,
      monitorTypeSurfaces: "include",
      selfBrowserSurface: "include",
      surfaceSwitching: "include"
    };
    if (typeof CaptureController === "function") {
      try {
        var controller = new CaptureController();
        controller.setFocusBehavior("no-focus-change");
        options.controller = controller;
      } catch (err) {
        options.controller = undefined;
      }
    }
    navigator.mediaDevices.getDisplayMedia(options).then(function (next) {
      stopStream();
      stream = next;
      video.srcObject = stream;
      stage.classList.add("is-live");
      go.disabled = false;
      say("ready", "The live view is ready. Set the options, then take the screenshot.");
      var track = stream.getVideoTracks()[0];
      if (track) {
        track.addEventListener("ended", function () {
          stopStream();
          stage.classList.remove("is-live");
          go.disabled = true;
          say("stopped", "The capture stopped. Choose a target again.");
        });
      }
    }).catch(function (err) {
      if (err && err.name === "NotAllowedError") {
        say("blocked", "The browser blocked the capture. Choose a screen, window, or tab to continue.");
      } else {
        say("failed", "The capture did not start. Try again in Chrome, Edge, or Firefox.");
      }
    });
  });

  go.addEventListener("click", function () {
    if (!stream || !video.videoWidth) {
      say("need", "Choose a capture target first.");
      return;
    }
    go.disabled = true;
    choose.disabled = true;
    var seconds = Math.max(0, Math.min(10, Number(delay.value) || 0));
    var job = Promise.resolve();
    if (seconds > 0) {
      countEl.hidden = false;
      job = (async function () {
        for (var n = seconds; n > 0; n -= 1) {
          countEl.textContent = String(n);
          await wait(1000);
        }
      })();
    }
    job.then(function () {
      countEl.hidden = true;
      var vw = video.videoWidth;
      var vh = video.videoHeight;
      var canvas = document.createElement("canvas");
      var ctx = canvas.getContext("2d");
      var choice = bg.value;
      if (choice === "none" || !gradients[choice]) {
        canvas.width = vw;
        canvas.height = vh;
        ctx.drawImage(video, 0, 0, vw, vh);
      } else {
        var pad = Math.round(Math.min(vw, vh) * 0.06);
        var radius = Math.round(Math.min(vw, vh) * 0.025);
        canvas.width = vw + pad * 2;
        canvas.height = vh + pad * 2;
        var paint = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        paint.addColorStop(0, gradients[choice][0]);
        paint.addColorStop(1, gradients[choice][1]);
        ctx.fillStyle = paint;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = pad * 0.4;
        ctx.shadowOffsetY = Math.round(pad * 0.15);
        roundRect(ctx, pad, pad, vw, vh, radius);
        ctx.fillStyle = "#000";
        ctx.fill();
        ctx.restore();
        ctx.save();
        roundRect(ctx, pad, pad, vw, vh, radius);
        ctx.clip();
        ctx.drawImage(video, pad, pad, vw, vh);
        ctx.restore();
      }
      var mime = format.value === "jpeg" ? "image/jpeg" : format.value === "webp" ? "image/webp" : "image/png";
      var quality = mime === "image/png" ? undefined : 0.92;
      return blobFrom(canvas, mime, quality).then(function (blob) {
        if (!blob && mime !== "image/png") return blobFrom(canvas, "image/png");
        return blob;
      });
    }).then(function (blob) {
      if (!blob) throw new Error("empty");
      lastBlob = blob;
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(blob);
      preview.src = lastUrl;
      var ext = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
      download.href = lastUrl;
      download.download = "screenshot." + ext;
      result.hidden = false;
      say("saved", "Screenshot ready. It stays in this browser and is not uploaded.");
    }).catch(function () {
      countEl.hidden = true;
      say("again", "The screenshot could not be saved. Try again.");
    }).then(function () {
      go.disabled = !stream;
      choose.disabled = false;
    });
  });

  copyBtn.addEventListener("click", function () {
    if (!lastBlob || !navigator.clipboard || !window.ClipboardItem) {
      say("nocopy", "This browser cannot copy the picture. Download the file instead.");
      return;
    }
    var item = {};
    item[lastBlob.type] = lastBlob;
    navigator.clipboard.write([new ClipboardItem(item)]).then(function () {
      say("copied", "Copied. Paste it with Ctrl + V.");
    }).catch(function () {
      say("copyblocked", "The browser blocked the copy. Download the file instead.");
    });
  });

  window.addEventListener("pagehide", stopStream);
})();
