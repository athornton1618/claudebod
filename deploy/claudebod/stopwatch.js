/* stopwatch.js: what a first visit to this page waits for, timed on the device that opens it.

   Open the page with ?stopwatch at the end of its address. A few seconds after the first scene is drawn, a panel
   lists when the server answered, when each file arrived, when the scripts were done, when the first scene was on
   screen, and how many frames the device drew in each second (with the longest time it was too busy to draw). Nothing is sent anywhere: the numbers stay on the
   screen until the reader copies them.

   The page loads this file only when asked (the first script in index.html), so a normal visit never fetches it.
   It watches and does not change the page: it reads the browser's own timing records, counts frames, and notes how
   long a 20 ms timer was kept waiting, which is how long the page was too busy to draw. */
(function () {
  "use strict";
  var P = window.performance, raf = window.requestAnimationFrame;
  if (!P || !P.now || !raf || window.__cbStopwatch) return;
  window.__cbStopwatch = true;

  var M = {}, FPS = [], HELD = [], away = document.visibilityState !== "visible", box = null, done = false, lastTick = P.now();
  function mark(k) { if (M[k] == null) M[k] = P.now(); }
  function sec(ms) { return ms == null || isNaN(ms) ? "?" : (ms / 1000).toFixed(1) + " s"; }
  function size(n) { return n == null ? "" : n === 0 ? "cached" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function pad(s, n) { s = String(s); while (s.length < n) s += " "; return s; }

  document.addEventListener("DOMContentLoaded", function () { mark("ready"); });
  window.addEventListener("load", function () { mark("load"); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState !== "visible") away = true; });

  // crab.js has run when it sets window.Crab; from then on Crab is an ordinary property again
  try {
    Object.defineProperty(window, "Crab", { configurable: true, enumerable: true, get: function () { return undefined; },
      set: function (v) { mark("scenesRan"); Object.defineProperty(window, "Crab", { configurable: true, enumerable: true, writable: true, value: v }); } });
  } catch (e) { /* the page works the same without this mark */ }

  // the first scene is in the page (the scripts are done), and then the first frame that can show it
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { if (document.querySelector("svg.crab")) { mark("scene"); mo.disconnect(); } });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
  function frame() {
    var s = Math.floor(P.now() / 1000);
    FPS[s] = (FPS[s] || 0) + 1;
    if (M.scene != null) mark("seen");
    if (!done) raf(frame);
  }
  raf(frame);

  var beat = setInterval(function () {
    var n = P.now(), s = Math.floor(n / 1000), gap = n - lastTick;
    lastTick = n;
    if (gap > (HELD[s] || 0)) HELD[s] = gap;
    if (!box && document.body) panel("Stopwatch running. Leave the page alone until the numbers appear.");
    if ((M.seen != null && n > M.seen + 6000) || n > 45000) { done = true; clearInterval(beat); report(); }
  }, 20);

  function panel(text) {
    if (!box) {
      box = document.createElement("div");
      box.id = "cb-stopwatch";
      box.setAttribute("role", "status");
      box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:2147483647;max-height:82vh;overflow:auto;box-sizing:border-box;" +
        "padding:10px 12px;background:var(--paper,#0b132b);color:var(--ink,#eef1fb);border-bottom:2px solid var(--scale,#ef8532);" +
        "font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;-webkit-text-size-adjust:100%;text-align:left";
      document.body.appendChild(box);
    }
    box.textContent = "";
    var pre = document.createElement("pre");
    pre.style.cssText = "margin:0;white-space:pre-wrap;word-break:break-word;font:inherit";
    pre.textContent = text;
    box.appendChild(pre);
    return pre;
  }
  function button(label, fn) {                               // the buttons go above the numbers, where a thumb finds them without scrolling the panel
    var b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.style.cssText = "margin:0 10px 10px 0;min-height:44px;padding:0 16px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;border-radius:4px";
    b.addEventListener("click", function () { fn(b); });
    box.insertBefore(b, box.lastChild);
  }

  function report() {
    var list = function (t) { try { return P.getEntriesByType(t) || []; } catch (e) { return []; } };
    var nav = list("navigation")[0] || null, res = list("resource"), fcp = null, L = [];
    list("paint").forEach(function (e) { if (e.name === "first-contentful-paint") fcp = e.startTime; });
    function file(re) { for (var i = 0; i < res.length; i++) if (re.test(res[i].name.split("?")[0])) return res[i]; return null; }
    var files = [["styles", file(/claudebod\.css$/)], ["data.js", file(/\/data\.js$/)], ["crab.js, the scenes", file(/crab\.js$/)], ["claudebod.js", file(/claudebod\.js$/)]];
    var fonts = res.filter(function (e) { return /\.woff2$/.test(e.name.split("?")[0]); });
    var down = 0, last = "";
    files.forEach(function (f) { if (f[1] && f[1].responseEnd > down) { down = f[1].responseEnd; last = f[0]; } });

    // how fast this device runs plain script, for comparing one phone with another
    var t0 = P.now(), a = 0, i;
    for (i = 0; i < 3000000; i++) a = (a + i * i) % 1000003;
    var speed = P.now() - t0;

    var ua = navigator.userAgent;
    var dev = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "another device";
    // the browser and its version; not the system's, which Safari no longer reports truthfully
    var br = /EdgiOS|Edg\//.test(ua) ? "Edge" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Version\/[\d.]+.*Safari\//.test(ua) ? "Safari" : "an in-app browser";
    var ver = (/(?:EdgiOS|Edg|FxiOS|Firefox|CriOS|Chrome|Version)\/(\d+(?:\.\d+)?)/.exec(ua) || ["", ""])[1];
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var c = navigator.connection;

    L.push("CLAUDE BOD STOPWATCH");
    L.push(dev + " · " + br + (ver ? " " + ver : "") + " · screen " + window.innerWidth + " x " + window.innerHeight + " at " + (window.devicePixelRatio || 1) + "x");
    if (nav) L.push("visit: " + (nav.type || "?") + (nav.nextHopProtocol ? " · " + nav.nextHopProtocol : "") + (nav.transferSize != null ? " · page " + size(nav.transferSize) : "") +
      (nav.redirectEnd > 0 ? " · redirected, " + Math.round(nav.redirectEnd - nav.redirectStart) + " ms" : ""));
    if (c && c.effectiveType) L.push("connection: " + c.effectiveType + (c.downlink ? ", about " + c.downlink + " Mbit/s" : "") + (c.saveData ? ", data saver on" : ""));
    if (still) L.push("Reduce Motion is ON: the page holds its pictures still on purpose.");
    if (away) L.push("The page was in the background for part of this run: run it again and keep it in front.");
    L.push("");
    L.push("WHAT THE WAIT WAS");
    L.push(pad("first words on screen", 28) + sec(fcp));
    L.push(pad("first picture on screen", 28) + sec(M.seen));
    if (nav) {
      L.push(pad("  the server answered at", 28) + sec(nav.responseStart));
      L.push("    lookup " + Math.round(nav.domainLookupEnd - nav.domainLookupStart) + " ms, connect " + Math.round(nav.connectEnd - nav.connectStart) +
        " ms, wait " + Math.round(nav.responseStart - nav.requestStart) + " ms");
    }
    L.push(pad("  the files were in at", 28) + sec(down || null));
    if (last) L.push("    last to arrive: " + last);
    L.push(pad("  the scripts were done at", 28) + sec(M.scene));
    if (down && M.scene != null) L.push("    " + sec(Math.max(0, M.scene - down)) + " of work after the last file");
    L.push(pad("  everything had loaded at", 28) + sec(M.load));
    var scenes = document.querySelectorAll("svg.crab").length, moving = document.querySelectorAll("svg.crab:not(.is-paused)").length, running = 0;
    try { running = document.getAnimations().filter(function (x) { return x.playState === "running"; }).length; } catch (e) { running = -1; }
    L.push(scenes + " pictures in the page, " + moving + " on screen and moving" + (running >= 0 ? " (" + running + " animations running)" : ""));
    L.push("");
    L.push("FILES  (start to end, sent over the air)");
    L.push("cached = already on this device, not sent");
    function span(a, b) { return pad((a / 1000).toFixed(1) + " to " + sec(b), 16); }
    if (nav) L.push(pad("page", 20) + span(0, nav.responseEnd) + size(nav.transferSize));
    files.forEach(function (f) { L.push(pad(f[0], 20) + (f[1] ? span(f[1].startTime, f[1].responseEnd) + size(f[1].transferSize) : "not seen")); });
    if (fonts.length) {
      var f0 = Infinity, f1 = 0, fs = 0, known = true;
      fonts.forEach(function (e) { f0 = Math.min(f0, e.startTime); f1 = Math.max(f1, e.responseEnd); if (e.transferSize == null) known = false; else fs += e.transferSize; });
      L.push(pad(fonts.length + " fonts", 20) + span(f0, f1) + (known ? size(fs) : ""));
    }
    L.push("");
    L.push("FRAMES IN EACH SECOND  (longest freeze)");
    var end = Math.floor(P.now() / 1000), row = [];
    for (i = 0; i < end; i++) {
      row.push(pad((i + 1) + ": " + (FPS[i] || 0) + (HELD[i] >= 100 ? " (" + sec(HELD[i]) + ")" : ""), 14));
      if (row.length === 3 || i === end - 1) { L.push(row.join("").replace(/\s+$/, "")); row = []; }
    }
    L.push("");
    L.push("speed test: " + Math.round(speed) + " ms");
    L.push(ua);

    var text = L.join("\n");
    panel(text);
    button("Copy", function (b) {
      var ok = function () { b.textContent = "Copied"; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { b.textContent = "Select the text instead"; });
      else {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.cssText = "position:fixed;left:0;top:0;opacity:0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) { b.textContent = "Select the text instead"; }
        document.body.removeChild(ta);
      }
    });
    button("Close", function () { box.parentNode.removeChild(box); });
    window.__cbStopwatchText = text;
  }
})();
