/* The page's scenery: the top, the sled run in Execution, and the end. Each is one small canvas (a cell is three CSS
   pixels on a phone, four on a desk) in which everything is drawn on the same squares: the ground, what stands on it, and
   Alex and the crab, who are the page's own drawings (Crab.kit) and stand on the ground row. Only the sled run reads the log.
   A scene is a clock T in seconds that runs while it is on screen; frame(p, T) draws the whole picture for that moment. */
(function () {
  "use strict";
  var D = window.CLAUDEBOD, K = window.Crab && Crab.kit; if (!D || !K) return;
  var CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function rng(s) { s = (s * 7919 + 13) % 2147483647 || 1; var f = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; f(); f(); return f; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return "#" + A.map(function (v, i) { return ("0" + Math.round(v + (B[i] - v) * t).toString(16)).slice(-2); }).join(""); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function lerpAt(a, f) { f = clamp(f, 0, 1) * (a.length - 1); var i = Math.floor(f); return i >= a.length - 1 ? a[a.length - 1] : lerp(a[i], a[i + 1], f - i); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }

  // ---------- a pen on any canvas, in whole cells ----------
  function Pen(cv) {
    var g = cv.getContext("2d", { willReadFrequently: true }), q = { g: g, w: cv.width, h: cv.height, cv: cv };
    q.R = function (col, x, y, w, h) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    // colours from y0 to y1, each worked into the next with an ordered dither. under: one top per column, nothing above it
    q.grad = function (cols, y0, y1, under) {
      y0 = Math.max(0, Math.round(y0)); y1 = Math.min(q.h, Math.round(y1)); if (y1 <= y0) return;
      var im = g.getImageData(0, y0, q.w, y1 - y0), a = im.data, C = cols.map(hex), n = Math.max(1, C.length - 1);
      for (var y = 0; y < y1 - y0; y++) { var f = y / Math.max(1, y1 - y0 - 1) * n, i = Math.min(n - 1, Math.floor(f)), fr = clamp((f - i - .25) * 2, 0, 1);
        for (var x = 0; x < q.w; x++) { if (under && y + y0 < under[x]) continue; var c = fr * 16 > BAYER[(y % 4) * 4 + x % 4] + .5 ? C[Math.min(i + 1, C.length - 1)] : C[i], k = (y * q.w + x) * 4; a[k] = c[0]; a[k + 1] = c[1]; a[k + 2] = c[2]; a[k + 3] = 255; } }
      g.putImageData(im, 0, y0);
    };
    q.ridge = function (top, cols, edge, foot) {
      q.grad(cols, Math.floor(Math.min.apply(null, top)), foot, top);
      for (var x = 0; x < q.w; x++) { var t = top[x], l = x ? top[x - 1] : t, r = x < q.w - 1 ? top[x + 1] : t; q.R(edge, x, t, 1, Math.max(1, Math.max(l, r) - t)); }
    };
    q.disc = function (cx, cy, r, col) { for (var y = -r; y <= r; y++) { var h = Math.floor(Math.sqrt(r * r + r * .8 - y * y)); q.R(col, cx - h, cy + y, h * 2 + 1, 1); } };
    // light that thins out in a dither: no see-through colour, only fewer squares
    q.glow = function (cx, cy, r0, r1, col, amt) {
      cx = Math.round(cx); cy = Math.round(cy); g.fillStyle = col;
      for (var y = -r1; y <= r1; y++) for (var x = -r1; x <= r1; x++) { var d = Math.sqrt(x * x + y * y); if (d < r0 || d > r1) continue;
        if ((1 - (d - r0) / (r1 - r0)) * 16 * amt > BAYER[mod(cy + y, 4) * 4 + mod(cx + x, 4)] + .5) g.fillRect(cx + x, cy + y, 1, 1); }
    };
    q.line = function (col, x0, y0, x1, y1, t) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (var i = 0; i <= n; i++) q.R(col, lerp(x0, x1, i / n), lerp(y0, y1, i / n), t || 1, t || 1); };
    q.pic = function (rows, key, x, y) { rows.forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (key[r[i]]) q.R(key[r[i]], x + i, y + j, 1, 1); }); };
    return q;
  }

  // ---------- the page's drawings as sprites ----------
  var lab = document.createElementNS("http://www.w3.org/2000/svg", "svg"); lab.setAttribute("class", "crab"); lab.setAttribute("style", "position:absolute;width:0;height:0;visibility:hidden"); lab.setAttribute("aria-hidden", "true"); document.body.appendChild(lab);
  function flatten(html) {                                   // every rect with its colour and when it shows: track drawing, first or second of two
    lab.innerHTML = html; var out = [], seen = {};
    (function walk(n, on, f) {
      [].forEach.call(n.children, function (c) {
        var k = c.getAttribute("class") || "", m = /(?:^| )st (\w+)-(\d+)/.exec(k), F = /(?:^| )cb-f([12])/.exec(k);
        if (c.tagName === "g") return walk(c, m ? on.concat([[m[1], +m[2]]]) : on, F ? +F[1] : f);
        if (c.tagName !== "rect") return;
        if (!seen[k]) { var s = getComputedStyle(c), z = /[\d.]+/g, v = s.fill.match(z) || [0, 0, 0]; seen[k] = ["#" + v.slice(0, 3).map(function (q) { return ("0" + (+q).toString(16)).slice(-2); }).join(""), +c.getAttribute("class").indexOf("bl") === 0 ? .55 : 1]; }
        out.push({ x: +c.getAttribute("x"), y: +c.getAttribute("y"), w: +c.getAttribute("width"), h: +c.getAttribute("height"), c: seen[k][0], a: seen[k][1], k: k, on: on, f: f });
      });
    })(lab, [], 0);
    lab.innerHTML = ""; return out;
  }
  var X0 = 14, Y0 = 26, SP = {};
  function stamp(list, w, h) { var c = canvas(w || 100, h || 80), g = c.getContext("2d"); list.forEach(function (r) { g.globalAlpha = r.a; g.fillStyle = r.c; g.fillRect(r.x + X0, r.y + Y0, r.w, r.h); }); return c; }
  function sprite(key, draw) { return SP[key] || (SP[key] = stamp(flatten(draw()))); }
  function put(p, s, x, y) { p.g.drawImage(s, Math.round(x) - X0, Math.round(y) - Y0); }     // (x, y): where the figure's own (0, 0) goes

  // ---------- the two of them on the move ----------
  var R = K.R;
  function shoes(x, y, w) { return R(x, y, w || 5, 1, "o") + R(x, y + 1, w || 5, 1, "m"); }
  var RUN = {
    // both legs flung apart and off the ground, then the pass, one knee up. The arms change over every stride
    a: R(3, 22, 9, 2, "pa") + R(8, 24, 5, 4, "pa") + R(11, 27, 4, 5, "pa") + shoes(11, 32, 6) + R(1, 24, 5, 4, "pa") + R(-3, 27, 6, 4, "pa") + R(-5, 26, 2, 6, "o") + R(-6, 26, 1, 6, "m"),
    b: R(3, 22, 9, 2, "pa") + R(4, 24, 4, 10, "pa") + shoes(3, 34) + R(8, 24, 5, 4, "pa") + R(9, 28, 4, 4, "pa") + shoes(8, 32)
  };
  var FWD = [[13, 15, 3, 4], [15, 17, 4, 2], [18, 14, 2, 4]], AFT = [[13, 15, 2, 4], [14, 18, 3, 2]];
  function alexRun(n) {
    return sprite("ar" + n, function () { var leg = n % 2 ? RUN.b : RUN.a, r = n < 2; return K.alexHead(0, 0) + leg + K.alexTorso(0, 0, "tee") + K.alexEyes(0, 0, "r") + K.alexMouth(0, 0, n === 2) + K.alexArm(1, 0, 0, n % 2 ? "swing" : r ? FWD : AFT) + K.alexArm(-1, 0, 0, n % 2 ? "swing" : r ? AFT : FWD.map(function (q) { return [q[0], q[1], q[2], q[3]]; })); });
  }
  function crabRun(n, mood) {
    return sprite("cr" + n + (mood || ""), function () { var up = n % 2; return [0, 3, 18, 21].map(function (lx, i) { var fwd = (i % 2 === (n >> 1)); return R(lx + (up ? 0 : fwd ? 2 : -1), 13, 2, up ? (i % 2 === (n >> 1) ? 2 : 4) : 3, "o"); }).join("") + K.shell(0, 0) + (mood === "happy" ? K.eyes(0, 0, "happy") + K.blush(0, 0) : K.gaze(0, 0, 1, 0)) + K.sweatband(0, 0) + K.arm(-1, 0, 0, n < 2 ? "pumpUp" : "pumpDn") + K.arm(1, 0, 0, n < 2 ? "pumpDn" : "pumpUp"); });
  }
  function alexStand(kind, y) { return sprite("as" + kind, function () { return K.alexBody(0, 0) + K.alexEyes(0, 0, kind[0]) + K.alexMouth(0, 0, kind[1] === "g") + K.alexArm(-1, 0, 0, kind.slice(2).split("/")[0]) + K.alexArm(1, 0, 0, kind.slice(2).split("/")[1]); }); }
  // knees bent, d rows lower: drawn from its own (0, 0), so that the feet are on row 35 - d
  function alexSquat(d, arms, strain) { return sprite("aq" + d + arms + strain, function () {
    return K.alexHead(0, 0) + K.alexTorso(0, 0, "tee") + R(3, 22, 9, 2, "pa") + R(1, 24, 5, 10 - d, "pa") + R(9, 24, 5, 10 - d, "pa") + shoes(0, 34 - d) + shoes(10, 34 - d) +
      (strain ? R(4, 6, 2, 1, "e") + R(9, 6, 2, 1, "e") + R(6, 7, 3, 2, "e") : K.alexEyes(0, 0, "f") + K.alexMouth(0, 0)) + (arms ? K.alexArm(-1, 0, 0, arms) + K.alexArm(1, 0, 0, arms) : ""); }); }
  function crab(legs, face, l, r) { return sprite("cb" + [legs, face, l, r].join(), function () { return K.legsN(0, 0, legs, legs < 3) + K.shell(0, 0) + (face === "happy" ? K.eyes(0, 0, "happy") + K.blush(0, 0) : face === "shut" ? K.eyes(0, 0, "closed") : face === "l" ? K.gaze(0, 0, -2, 0) : face === "up" ? K.gaze(0, 0, 0, -2) : face === "r" ? K.gaze(0, 0, 2, 0) : K.eyes(0, 0)) + (l ? K.arm(-1, 0, 0, l) : "") + (r ? K.arm(1, 0, 0, r) : ""); }); }
  function puff(p, x, y, k, col) { if (k <= 0 || k >= 1) return; for (var i = 0; i < 16; i++) { var a = Math.PI * (i / 15), d = 8 + 30 * ease(k) * (i % 2 ? 1 : .72), s = Math.max(1, Math.round((1 - k) * (i % 3 ? 7 : 10))); p.R(i % 2 ? col[0] : col[1], x + Math.cos(a) * d - s / 2, y - Math.sin(a) * d * .8 - s / 2, s, s); } }

  // ---------- the engine ----------
  function Land(host, o) {
    if (!host) return null;
    var cv = host.querySelector("canvas"), p = null, on = false, raf = 0, last = 0, L = { host: host, T: o.start || 0, hold: false };
    function size() {
      var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; var c = o.cell ? o.cell(w, h) : w < 760 ? 3 : 4, W = Math.ceil(w / c), H = Math.ceil(h / c);
      if (p && p.w === W && p.h === H) return;
      cv.width = W; cv.height = H; cv.style.width = W * c + "px"; cv.style.height = H * c + "px";
      p = Pen(cv); p.c = c; p.px = w; p.wide = w >= 900; p.rnd = rng(o.seed || 7);
      var hb = host.getBoundingClientRect(), off = H * c - hb.height;
      p.no = [].map.call(host.querySelectorAll("h1, h2, .part-d, .dek, .kicker, .fin, .fin ~ p"), function (e) { var b = e.getBoundingClientRect(); return [(b.left - hb.left) / c - 2, (b.top - hb.top + off) / c - 2, (b.right - hb.left) / c + 2, (b.bottom - hb.top + off) / c + 2]; });
      p.clear = function (x, y) { return !p.no.some(function (q) { return x > q[0] && x < q[2] && y > q[1] && y < q[3]; }); };
      o.make(p); draw();
    }
    function draw() { if (p) o.frame(p, CALM ? o.rest : L.T, CALM ? 0 : performance.now() / 1000); }
    function tick(t) { raf = 0; if (!on) return; var dt = (t - last) / 1000; if (dt > .03) { last = t; if (!L.hold) L.T += Math.min(dt, .1); draw(); } raf = requestAnimationFrame(tick); }
    function look() { var r = host.getBoundingClientRect(), v = r.bottom > 0 && r.top < innerHeight * (o.at || 1); if (v !== on) { on = v; if (on && !CALM && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } } }
    L.draw = draw; host.__land = L;
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(host);
    addEventListener("resize", size); addEventListener("scroll", look, { passive: true }); addEventListener("load", look);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { p = null; size(); });
    size(); look(); return L;
  }
  window.Scenery = { Land: Land, Pen: Pen, sprite: sprite, put: put, crab: crab, clamp: clamp, ease: ease, lerp: lerp, mod: mod };      // for the scenes that live in files of their own (walk.js, bodyfat.js)
  function starfield(p, n, y1, col) { var s = []; for (var i = 0; i < n; i++) { var x = Math.floor(p.rnd() * p.w), y = Math.floor(p.rnd() * y1); if (p.clear(x, y)) s.push([x, y, p.rnd() < .25 ? "#ffffff" : col, p.rnd()]); } return s; }
  function stars(p, S, now, amt) { S.forEach(function (s, i) { if (amt != null && s[3] > amt) return; p.R(s[2], s[0], s[1], 1, 1); if (now && i % 7 === 0 && Math.floor(now * 2.4 + i * 1.7) % 11 === 0) { p.R("#8fa3d9", s[0] - 1, s[1], 3, 1); p.R("#8fa3d9", s[0], s[1] - 1, 1, 3); p.R("#ffffff", s[0], s[1], 1, 1); } }); }
  function shooting(p, now, y) { if (!now) return; var k = mod(now, 9) / .7, n = Math.floor(now / 9); if (k > 1) return; var x = p.w * (.35 + .6 * mod(n * .37, 1)) - k * 46, q = y + k * 20; for (var i = 0; i < 9; i++) if (p.clear(x + i * 2, q - i)) p.R(i < 2 ? "#ffffff" : i < 5 ? "#b9c6ec" : "#5b6fa8", x + i * 2, q - i, 2, 1); }
  function pine(q, x, y, h, a, b, snow) { q.R("#1a1830", x, y - 2, 1, 2); for (var i = 0; i < h; i++) { var w = Math.floor((i % 4) + i / 3.2); q.R(i % 4 === 3 ? b : a, x - w, y - 2 - h + i, w * 2 + 1, 1); if (snow && i % 4 === 0) q.R(snow, x - w, y - 2 - h + i, Math.max(1, w), 1); } }
  function strip(p, img, off, y) { var w = img.width, x = -mod(Math.round(off), w); for (; x < p.w; x += w) p.g.drawImage(img, x, y); }
  function wave(x, w, list) { var s = 0; list.forEach(function (q) { s += q[1] * Math.sin(x / w * Math.PI * 2 * q[0] + q[2]); }); return s; }   // whole turns only, so that a strip joins up with itself

  // ====================================================================================================================
  // the top: a night run through a cave, a town, a swamp and a park. Each place is one screen wide, and at each they do
  // something that takes the whole of it, wall to wall ("the animations themselves are still confined to the small space.
  // Use the new space, redraw the animations"). Then they run off its right edge and the picture moves on one screen.
  // An act is {zone, from, d, play}: from = where the two stand when it starts ([Alex, crab], the left of each), d = its
  // seconds, play(p, t, X, T) draws the two and everything they use, X being the left edge of the act's screen. prop() is what
  // belongs to the place and is there before and after. Nothing may stand higher than 46 squares: the words are over it.
  // ====================================================================================================================
  (function () {
    var LIST = ["train", "truck", "lift", "pass", "train", "dinner", "lift", "tug"], FIRST = Math.random() < .5 ? 0 : 2, land, Z, ROOF = 45, far, mid, sky, S, zones, ends, A = 0, C = 0, NAVY = "#1c2748", WHITE = "#f3f6fd";
    function name(n) { return LIST[mod(n + FIRST, LIST.length)]; }

    // ---------- the two of them, dressed ----------
    function dress(key, base, over, under) { return SP["d" + key] || (SP["d" + key] = (function () { var c = canvas(100, 80), q = Pen(c); if (under) { q.g.translate(X0, Y0); under(q); q.g.translate(-X0, -Y0); } q.g.drawImage(base, 0, 0); q.g.translate(X0, Y0); over(q); return c; })()); }
    function fig(key, look, mouth, l, r, legs) { return sprite("fg" + key, function () { return K.alexHead(0, 0) + K.alexTorso(0, 0, "tee") + (legs || K.alexLegs(0, 0, "std")) + (look === "x" ? R(4, 6, 2, 1, "e") + R(9, 6, 2, 1, "e") : K.alexEyes(0, 0, look)) + (mouth === "o" ? R(6, 7, 3, 3, "e") : mouth === "x" ? R(6, 7, 3, 2, "e") : K.alexMouth(0, 0, mouth === "g")) + K.alexArm(-1, 0, 0, l) + K.alexArm(1, 0, 0, r); }); }
    function mirror(p, s, x, y, w, flip) { if (!flip) return put(p, s, x, y); p.g.save(); p.g.translate(Math.round(x) * 2 + w, 0); p.g.scale(-1, 1); put(p, s, Math.round(x), y); p.g.restore(); }
    function turned(p, s, cx, cy, q) { var m = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]][mod(q, 4)]; p.g.save(); p.g.transform(m[0], m[1], m[2], m[3], Math.round(cx), Math.round(cy)); p.g.drawImage(s, -7 - X0, -18 - Y0); p.g.restore(); }   // Alex round his own middle, by quarters: 1 = head to the right
    function jog(p, x, T, flip, wear) { var n = Math.floor(T * 9), s = alexRun(n % 4); mirror(p, wear ? wear(s, "r" + n % 4) : s, x, p.G - 36 - (n % 2 ? 0 : 2), 15, flip); dust(p, flip ? x + 17 : x - 3, n, flip); }
    function dust(p, x, n, flip) { if (n % 2 === 0) { p.R("#7f8fc0", x, p.G - 1, 2, 1); p.R("#5b6fa8", x + (flip ? 4 : -4), p.G - 2, 1, 1); } }
    function trot(p, x, T, flip) { var n = Math.floor(T * 9) + 1; mirror(p, crabRun(n % 4), x, p.G - 17 - (n % 2 ? 0 : 1), 23, flip); }
    function he(p, s, x, up) { put(p, s, x, p.G - 36 - (up || 0)); }
    function it(p, s, x, up) { put(p, s, x, p.G - 17 - (up || 0)); }
    function step(t) { return Math.floor(t * 9) % 2 ? 3 : 4; }
    function hop(t, h) { return Math.round((h || 9) * Math.abs(Math.sin(t * 5))); }
    function face(key, legs, eyes, l, r) { return sprite("fc" + [key, legs, l, r].join(), function () { return K.legsN(0, 0, legs) + K.shell(0, 0) + eyes + (l ? K.arm(-1, 0, 0, l) : "") + (r ? K.arm(1, 0, 0, r) : ""); }); }
    function flash(p, x, g, k) { puff(p, x, g, k, ["#dfe6fb", "#8fa3d9"]); }

    // ---------- training clothes, the tailcoat, the robe, the chef's hat ----------
    // training clothes: the same drawing in a grey sleeveless top and black trousers. The suit stays on its stand
    var INK = null;                                          // the colours of his trousers and his tee
    function gym(s, key) { return redress(s, "gym" + key, [[31, 35, 45], [122, 131, 150], [98, 106, 124]]); }
    function redress(s, key, to) {                           // to: his trousers, his top and the shade on it. The arms are bare
      return SP[key] || (SP[key] = (function () {
        var c = canvas(100, 80), g = c.getContext("2d", { willReadFrequently: true }), was = INK || (INK = (function () { var d = alexStand("f-down/down").getContext("2d").getImageData(0, 0, 100, 80).data; return [[5, 23], [7, 13], [5, 16]].map(function (q) { var o = ((Y0 + q[1]) * 100 + X0 + q[0]) * 4; return [d[o], d[o + 1], d[o + 2]]; }); })()); g.drawImage(s, 0, 0);
        var im = g.getImageData(0, 0, 100, 80), a = im.data; for (var i = 0; i < a.length; i += 4) for (var k = 0; k < 3; k++) if (a[i + 3] && a[i] === was[k][0] && a[i + 1] === was[k][1] && a[i + 2] === was[k][2]) { var x = i / 4 % 100 - X0, y = Math.floor(i / 400) - Y0, n = k && y < 15 && (x < 2 || x > 12) ? [240, 197, 160] : to[k]; a[i] = n[0]; a[i + 1] = n[1]; a[i + 2] = n[2]; break; }
        g.putImageData(im, 0, 0); return c; })());
    }
    // a push-up from the side, his head turned to us: x is his heel, 42 long. down: the bottom of it
    function plank(p, x, down, look) {
      var G = p.G - 37, top = "#7a8396", tr = "#1f232d", sk = "#f0c5a0", r = function (c, a, b, w, h) { p.R(c, x + a, G + b, w, h); }; x = Math.round(x); r("#f58a3c", 2, 31, 2, 6); r("#4a5880", 1, 31, 1, 6);
      if (down) { r(tr, 4, 31, 13, 4); r(top, 17, 30, 7, 6); r(top, 24, 29, 7, 7); r(sk, 22, 31, 5, 2); r(sk, 27, 31, 2, 5); } else { r(tr, 4, 31, 4, 4); r(tr, 8, 29, 4, 4); r(tr, 12, 27, 5, 4); r(top, 17, 26, 3, 5); r(top, 20, 24, 4, 6); r(top, 24, 22, 7, 7); r(sk, 27, 25, 2, 11); }
      r(sk, 27, 36, 3, 1); put(p, sprite("hd" + look, function () { return K.alexHead(0, 0) + (look === "x" ? R(4, 6, 2, 1, "e") + R(9, 6, 2, 1, "e") + R(6, 7, 3, 2, "e") : K.alexEyes(0, 0, look) + K.alexMouth(0, 0)); }), x + 27, G + (down ? 25 : 18));
    }
    function butler(legs, mood, l, r) {
      return dress("but" + [legs, mood, l, r].join(), face("b" + mood, legs, mood === "happy" ? K.eyes(0, -2, "happy") : mood === "up" ? K.gaze(0, 0, 1, -3) : K.gaze(0, 0, mood === "l" ? -2 : 1, -2), l, r), function (q) {
        q.R(WHITE, 8, 5, 3, 1); q.R(WHITE, 12, 5, 3, 1); q.R(WHITE, 6, 6, 3, 1); q.R(WHITE, 14, 6, 3, 1); q.R(NAVY, 0, 9, 23, 4); q.R(NAVY, 5, 13, 5, 2); q.R(NAVY, 13, 13, 5, 2); q.R(WHITE, 7, 9, 9, 4); q.R(NAVY, 9, 9, 2, 3); q.R(NAVY, 12, 9, 2, 3); q.R(NAVY, 11, 10, 1, 1); });
    }
    function drink(p, x, y, full) { p.R("#d7f3df", x, y - 7, 4, 7); if (full) p.R("#4fbf5a", x, y - 6, 4, 6); p.R("#d8362f", x + 2, y - 10, 1, 4); }
    function master(legs, mood, l) {
      return dress("mas" + [legs, mood, l].join(), face("m" + mood, legs, mood === "shut" ? K.eyes(0, 0, "closed") : mood === "peek" ? R(5, 4, 3, 3, "e") + R(16, 5, 3, 1, "e") : mood === "happy" ? K.eyes(0, 0, "happy") : K.gaze(0, 0, mood === "l" ? -2 : 1, 1, 2), l, "down"), function (q) {
        var a = "#cdb285", b = "#8f744a", g = "#9dbb5c"; q.R(a, 1, -2, 21, 1); q.R(a, 0, -1, 23, 1); q.R(a, 0, 0, 1, 8); q.R(a, 22, 0, 1, 8); q.R(a, 0, 8, 23, 7); q.R(b, 0, 12, 23, 1); q.R(b, 13, 8, 2, 1); q.R(b, 11, 9, 2, 1); q.R(b, 9, 10, 2, 2);
        [[-2, 1, 2, 3], [-4, 1, 2, 2], [-6, 0, 2, 2], [23, 1, 2, 3], [25, 1, 2, 2], [27, 0, 2, 2]].forEach(function (e) { q.R(g, e[0], e[1], e[2], e[3]); });
        q.R("#a8713d", 25, 6, 2, 11); q.R("#a8713d", 24, 4, 4, 2); q.R("#74491f", 24, 4, 1, 1); q.R("#74491f", 25, 13, 1, 1); q.R("#74491f", 24, 16, 4, 1); q.R(a, 23, 7, 2, 3); q.R("#ef8532", 25, 8, 2, 1); });   // "Have him wearing a tan robe and holding a walking stick"
    }
    // the pupil: "have the Alex wearing a outfit like Luke has in that scene, with lightsaber dupe on belt". A sleeveless sand
    // top, khaki trousers, a belt with a buckle, and the hilt hanging on his hip, in every pose he strikes here
    function pupil(s, key, drawn) {                          // drawn: the hilt is in his hand, not on his belt
      return dress("pup" + key + (drawn ? "x" : ""), redress(s, "sand" + key, [[169, 157, 104], [232, 226, 204], [203, 194, 164]]), function (q) {
        q.R("#7a4a24", 3, 21, 9, 1); q.R("#ffd23f", 7, 21, 1, 1); if (drawn) return; q.R("#46568f", 4, 21, 1, 2); q.R("#46568f", 3, 23, 3, 1); q.R(WHITE, 3, 24, 3, 7); q.R("#1b2030", 3, 26, 3, 1); q.R("#1b2030", 3, 28, 3, 1); q.R("#e5383b", 4, 25, 1, 1); q.R("#46568f", 3, 31, 3, 1); });
    }
    // the lesson before the lesson ("Throw a lightsaber animation in there too before picking up the dumbbell"): Alex charges
    // with a blue blade, the crab goes clean over him and back with a green one, and Alex has not touched it once
    var BLUE = ["#2f7bff", "#e4f1ff"], GREEN = ["#35c94a", "#eaffdf"];
    function blade(p, x, y, deg, len, col) {
      var a = deg * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a), i; if (len < 1) { p.R("#dfe6fb", x - 1, y - 1, 2, 3); return; }
      for (i = 3; i < 3 + len; i++) p.R(col[0], Math.round(x + dx * i) - 1, Math.round(y + dy * i) - 1, 3, 3);
      for (i = 3; i < 2 + len; i++) p.R(col[1], Math.round(x + dx * i), Math.round(y + dy * i), 1, 1);
      for (i = -1; i < 3; i++) p.R(i === 1 ? "#1b2030" : "#dfe6fb", Math.round(x + dx * i) - 1, Math.round(y + dy * i) - 1, 2, 2);
    }
    function spark(p, x, y, k) { if (k < 0 || k > 1) return; var r = 2 + Math.round(k * 5); p.R("#ffffff", x - 1, y - 1, 3, 3); [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]].forEach(function (d, i) { p.R(i % 2 ? "#ffd23f" : "#ffffff", x + d[0] * r, y + d[1] * r, 1, 1); }); }
    var duel = {
      at: function (f, m) { var a = .75, b = a + Math.max(.5, (m - 36 - f) / 75), c = b + 1.26, d = c + .7, e = d + 1.26, g = e + .7, h = g + .7; return [a, b, c, d, e, g, h, h + Math.max(.45, (m - 36 - f) / 62)]; },
      len: function (f, m) { return this.at(f, m)[7] + .25; },
      play: function (p, u, X, f, m, T) {                    // u: seconds since they stood still; f, m: where Alex and the crab stand, and where they are again at its end
        var q = this.at(f, m), G = p.G, xa = m - 36, x2 = Math.max(7, xa - 30), xb = x2 + 43, left = u >= q[2] + .35 && u < q[4] + .35, len = 15 * ease((u - .3) / .3) * (1 - ease((u - q[5] - .45) / .25)), cl = len * 12 / 15, hit, k, n = Math.floor(T * 9), ax, up = 0, deg = 58, legs = null, look = left ? "l" : "r", mouth = "", cx, cu = 0, cd = 112, flip = false, roll = 0;
        ax = u < q[0] ? f : u < q[1] ? lerp(f, xa, (u - q[0]) / (q[1] - q[0])) : u < q[2] ? xa : u < q[3] ? lerp(xa, xb, (u - q[2]) / (q[3] - q[2])) : u < q[4] ? xb : u < q[5] ? lerp(xb, xa, (u - q[4]) / (q[5] - q[4])) : xa;
        if (u >= q[0] && u < q[1] || u >= q[2] && u < q[3] || u >= q[4] && u < q[5]) { legs = n % 2 ? "b" : "a"; up = n % 2 ? 0 : 2; mouth = "o"; deg = 52; }
        cx = u < q[2] ? m : u < q[3] ? lerp(m, x2, (u - q[2]) / (q[3] - q[2])) : u < q[4] ? x2 : u < q[5] ? lerp(x2, m, (u - q[4]) / (q[5] - q[4])) : m;
        [[q[2], q[3], -1], [q[4], q[5], 1]].forEach(function (z) { k = (u - z[0]) / (z[1] - z[0]); if (k > 0 && k < 1) { cu = 20 * Math.sin(k * Math.PI); roll = z[2] * Math.floor(k * 4 + .5); mouth = "o"; } });
        [[q[1], q[2]], [q[3], q[4]]].forEach(function (z) { if (u < z[0] || u >= z[1]) return; k = ((u - z[0]) % .42) / .42; var w = k < .45 ? ease(k / .45) : 1 - ease((k - .55) / .45); deg = lerp(62, 4, w); cd = lerp(128, 96, w); mouth = "x"; hit = k > .4 ? (k - .4) / .4 : -1; });
        if (u >= q[5]) { k = (u - q[5]) / .45; if (k < 1) { up = 9 * Math.sin(k * Math.PI); mouth = "o"; look = "x"; deg = 14; } cd = lerp(170, 112, ease(k)); }     // prodded, on the way past
        flip = u >= q[3] && u < q[4] || u >= q[4] && u < q[4] + .35;
        // the crab goes behind him, turning over once
        var cs = master(cu ? 3 : 4, u > q[5] ? "happy" : "l", "vee"), cy = G - 17 - cu, over = X + cx;
        if (roll) { p.g.save(); var t4 = mod(roll, 4), M = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]][t4]; p.g.transform(M[0], M[1], M[2], M[3], Math.round(over + 11), Math.round(cy + 8)); p.g.drawImage(cs, -11 - X0, -8 - Y0); p.g.restore(); blade(p, over + 11 + 4 * Math.cos(u * 13), cy + 8 - 4 * Math.sin(u * 13), u * 13 * 57.3, Math.min(cl, 11), GREEN); }
        else { mirror(p, cs, over, cy, 23, flip); blade(p, flip ? over + 27 : over - 5, cy + 5, flip ? 180 - cd : cd, cl, GREEN); }
        // Alex: drawn facing right, and turned over when the crab is behind him
        if (u >= q[6]) { if (u < q[7]) { jog(p, X + lerp(xa, f, (u - q[6]) / (q[7] - q[6])), T, true, function (s, key) { return pupil(s, "du" + key); }); return; } he(p, pupil(alexStand("r-hip/hip"), "h"), X + f); return; }
        var out = len >= 1, sp = fig("du" + [look, mouth, legs, out].join(), left && look === "l" ? "r" : look, mouth, out ? [[13, 15, 2, 3], [11, 17, 3, 2]] : "hip", out ? [[15, 13, 3, 2], [18, 12, 3, 2]] : "hip", legs ? RUN[legs] : null);
        ax = Math.round(X + ax); mirror(p, pupil(sp, "du" + [look, mouth, legs, out].join(), out), ax, G - 36 - Math.round(up), 15, left);
        if (out) blade(p, left ? ax - 6 : ax + 21, G - 24 - Math.round(up), left ? 180 - deg : deg, len, BLUE);
        if (hit >= 0) spark(p, left ? ax - 16 : ax + 31, G - 25, hit);
      } };
    function chef(legs, mood, l, r) { return dress("chf" + [legs, mood, l, r].join(), crab(legs, mood, l, r), function (q) { q.R(WHITE, 4, -6, 15, 4); q.R(WHITE, 6, -8, 4, 2); q.R(WHITE, 12, -8, 5, 2); q.R("#c6cde0", 5, -2, 13, 2); q.R(WHITE, 5, 9, 13, 5); }); }

    // ---------- the things ----------
    var FOOD = [
      [["..rrrr..", ".rRRRRr.", "rRRwwRRr", "rRRRRRr.", ".rrrrr.."], { r: "#8a3b2c", R: "#c4604a", w: "#f0c5a0" }],            // a steak
      [["wo.....", "wwobbb.", ".wbbBBb", "..bBBBb", "..bbBb."], { w: "#f3f6fd", o: "#dfe6fb", b: "#b0641f", B: "#d98a3a" }],   // a drumstick
      [[".gGg.g.", "gGGGgGg", ".gGGGg.", "..ll...", "..ll..."], { g: "#2f8a57", G: "#63bf6a", l: "#a5d98c" }],               // broccoli
      [["..ssss.s", ".sSSSSss", "sSkSSSs.", ".sSSSSss", "..ssss.s"], { s: "#e0705a", S: "#ff9a80", k: "#1a1430" }]];             // a fish
    function food(p, i, x, y) { var f = FOOD[i % 4]; p.pic(f[0], f[1], Math.round(x) - 4, Math.round(y) - 5); }
    function bell(p, x, y, low) {                             // a barbell round (x, y): 33 across. low: the row it goes under at
      function v(c, a, b, w, h) { if (low != null) h = Math.min(h, low - b); if (h > 0) p.R(c, a, b, w, h); }
      x = Math.round(x); y = Math.round(y); v("#dfe6fb", x - 16, y, 33, 1); [-1, 1].forEach(function (d) { v("#0b1020", x + d * 11 - 1, y - 4, 3, 9); v("#46568f", x + d * 11 - 1, y - 4, 1, 9); v("#8fa3d9", x + d * 14 - 1, y - 3, 2, 7); });
    }
    function truck(p, x, G, roll) {                           // 54 long, 24 high; its nose is on the right
      x = Math.round(x); var r = "#c8402f", d = "#8f2a26", h = "#e8705a";
      p.R(r, x, G - 15, 33, 11); p.R(h, x, G - 15, 33, 1); p.R(d, x, G - 8, 33, 1); p.R("#46568f", x + 2, G - 19, 29, 1); for (var i = 0; i < 5; i++) p.R("#46568f", x + 2 + i * 7, G - 19, 1, 4);
      p.R(r, x + 32, G - 24, 14, 20); p.R(h, x + 32, G - 24, 14, 1); p.R("#9fd4ee", x + 35, G - 21, 9, 7); p.R("#e3f5ff", x + 35, G - 21, 3, 3); p.R(r, x + 45, G - 14, 9, 10); p.R(h, x + 46, G - 14, 8, 1); p.R("#ffe6a0", x + 52, G - 11, 2, 3); p.R("#dfe6fb", x + 51, G - 5, 5, 2); p.R("#dfe6fb", x - 2, G - 5, 3, 2);
      [9, 43].forEach(function (w) { var X = x + w, s = mod(Math.floor(roll / 3), 2); p.R("#0b1020", X - 4, G - 8, 9, 7); p.R("#0b1020", X - 3, G - 9, 7, 9); p.R("#8fa3d9", X - 1, G - 6, 3, 3); p.R("#0b1020", s ? X : X - 1, s ? G - 6 : G - 5, s ? 1 : 3, s ? 3 : 1); });
    }
    function ball(p, x, y, n) { x = Math.round(x); y = Math.round(y); p.R("#8a4a24", x - 4, y - 1, 9, 3); p.R("#8a4a24", x - 3, y - 2, 7, 5); p.R("#b0683a", x - 2, y - 2, 4, 1); p.R(WHITE, x - 1, n % 2 ? y - 1 : y, 3, 1); }
    function rope(p, x0, y0, x1, y1, sag) { x0 = Math.round(x0); x1 = Math.round(x1); for (var x = x0; x <= x1; x++) { var k = (x - x0) / Math.max(1, x1 - x0); p.R(x % 4 < 2 ? "#f0d9a0" : "#c9a05c", x, lerp(y0, y1, k) + sag * 4 * k * (1 - k), 1, 2); } }
    function splash(p, x, y, k) { if (k <= 0 || k >= 1) return; for (var i = -3; i <= 3; i++) p.R("#bfeee6", x + i * (2 + k * 4), y - Math.sin(k * Math.PI) * (13 - Math.abs(i) * 3), 2, 2); }

    var ACTS = {
      // training in the cave ("I shouldn't be Batman, I should be Bruce Wayne training"): the bag, cartwheels the length of the
      // cave, and push-ups with the drink on his back. The suit only hangs there. Never put him in it
      train: { zone: "cave", from: function () { var a = Math.round(Z * .05); return [a, a + 46]; }, end: function () { return Z < 200 ? Z - 70 : Math.round(Z * .86) - 68; }, go: function () { return 1 + (this.end() - this.from()[0]) / 95; }, d: function () { return this.go() + 9.6; }, rest: 7,
        prop: function (p, t, X) {
          var x = X + this.from()[0] + 25, G = p.G, hit = 0; if (t > .7 && t < 4) { var u = mod(t - .7, .4), amp = t < 2.5 ? 1 : Math.exp(-(t - 2.5) * 2); hit = t < 2.5 ? 5 * Math.sin(Math.min(1, u / .4) * Math.PI) : 4 * amp * Math.sin((t - 2.5) * 9); }
          for (var i = 0; i < 9; i++) p.R("#8792ab", x + hit * i / 26, G - ROOF + 8 + i, 1, 1); for (i = 0; i < 21; i++) p.R(i === 3 || i === 16 ? "#6b1f2a" : "#a63242", x - 4 + hit * (9 + i) / 26, G - ROOF + 17 + i, 9, 1); for (i = 1; i < 20; i++) p.R("#cf5563", x - 3 + hit * (9 + i) / 26, G - ROOF + 17 + i, 1, 1);
        },
        play: function (p, t, X, T) {
          var f = this.from(), e = this.end(), g = this.go(), t0 = 2.7, t1 = t0 + g, t2 = t1 + .45, t3 = t2 + 4.1, G = p.G, k = clamp((t - t0) / g, 0, 1), i, off = t > t3 + 1.7, on = t > .3 && !off; A = t < t1 ? lerp(f[0], e + 12, k) : e + 12; C = lerp(f[1], e + 45, k); var x = X + A, c = X + C, tx = c - 14, ty = G - 12, full = true;
          if (!on) { he(p, off ? alexStand("rgflex/flex") : alexStand("r-hip/hip"), x); it(p, crab(4, off ? "happy" : "l", off ? "vee" : "down", off ? "vee" : "down"), c); }
          else {
            if (k > 0 && k < 1) for (i = 0; i < 6; i++) { var w = mod(i * .19 + t * .13, 1) * (Z + 30) - 15, fl = Math.floor(t * 8 + i) % 2; p.pic(fl ? ["#.....#", "##.#.##", ".#####.", "...#..."] : ["...#...", ".#####.", "##.#.##", "#.....#"], { "#": "#0b1020" }, Math.round(X + w), Math.round(G - ROOF + 11 + 4 * Math.sin(t * 2 + i * 2) + (i % 3) * 3)); }
            var guard = [[13, 14, 3, 2], [14, 9, 3, 5]], over = [[8, 13, 5, 2], [-2, 9, 3, 5]], jab = [[13, 12, 8, 2], [20, 11, 3, 4]], cross = [[-6, 12, 21, 2], [-8, 11, 3, 4]];
            if (t < t0) { var n = Math.floor((t - .7) / .4), out = t > .7 && t < 2.5 && mod(t - .7, .4) < .17; he(p, gym(fig("bx" + (out ? n % 2 : 2), "r", out ? "x" : "", out && n % 2 ? cross : over, out && !(n % 2) ? jab : guard), "bx" + (out ? n % 2 : 2)), x + (out ? 1 : 0), t < .7 || out ? 0 : 1); }
            else if (k < 1) { var turns = Math.max(1, Math.round((e - f[0]) / 52)), q = Math.floor(k * turns * 4 + .5); turned(p, gym(fig("cw", "r", "g", "lock", "lock"), "cw"), x + 7, G - (q % 2 ? 19 : q % 4 === 2 ? 21 : 18) - Math.round(3 * Math.abs(Math.sin(k * turns * 4 * Math.PI))), q); dust(p, x + 2, Math.floor(t * 9)); }
            else if (t < t2) put(p, gym(alexSquat(8, "", false), "sq"), x, G - 28);
            else if (t < t3) {
              var r = (t - t2) / .82, down = mod(r, 1) > .5, lay = ease(clamp((t - t2 - .45) / .5, 0, 1)); plank(p, X + e, down, down ? "x" : r < 1 ? "r" : "f"); tx = lerp(tx, X + e + 17, lay); ty = lerp(ty, G - (down ? 9 : 16), lay);
              if (!down && r > 1.4) { p.R("#9fd4ee", X + e + 24, G - 20, 1, 2); p.R("#9fd4ee", X + e + 43, G - 17, 1, 2); }
            } else { full = t < t3 + 1.1; he(p, gym(fig("sip", "r", "", "hip", [[13, 14, 2, 3], [11, 11, 3, 3]]), "sip"), x); drink(p, x + 9, G - 23, full); full = null; }
            var held = t < t2 + .95 || t >= t3, walk = k > 0 && k < 1, bob = walk ? step(t) - 3 : 0; it(p, butler(walk ? step(t) : 4, t >= t2 + 1 ? "happy" : "l", held ? "out" : "down", "down"), c, bob);
            p.R("#dfe6fb", tx, ty - bob, 12, 1); if (full) drink(p, Math.round(tx) + 4, Math.round(ty) - bob, true);
          }
          [.3, t3 + 1.7].forEach(function (z) { flash(p, x + 7, G - 14, (t - z) / .5); flash(p, c + 11, G - 8, (t - z) / .5); });
        } },
      // Alex cannot lift it ("Alex should fail to lift the dumbbell", then the crab does): he runs over, heaves three times, his
      // grip goes and he tumbles back to where he started. Then the small one lifts it: the barbell, the stones, a frog, and Alex,
      // over its own head and all the way across
      lift: { zone: "swamp", from: function () { return [Math.round(Z * .05), Math.round(Z * .05) + 24]; }, walk: function () { return Math.max(.5, (Z / 2 - 12 - this.from()[1]) / 62); }, air: function () { return Z < 200 ? 2.8 : 2 + Z / 170; }, duel: function () { return duel.len(this.from()[0], Math.round(Z / 2) - 12); }, to: function () { return Z - (Z < 200 ? 28 : Math.round(Z * .2)); }, run: function () { return .3 + (this.to() - this.from()[0]) / 110; }, tries: function () { return this.run() + 4.7; }, d: function () { return this.walk() + this.duel() + this.tries() + this.air() + 4.3; }, get rest() { return 3.3 + this.duel() + this.tries(); },
        // u: seconds into it; e: when his grip goes. How far the bar is off the bottom, 0 to 7: a little more each time, never out of the water
        heave: function (u, e) { var k = (u - this.run() - .25) / .72, n = Math.floor(k); if (k < 0 || u >= e) return 0; return Math.round([3, 4, 7][Math.min(n, 2)] * Math.sin(Math.min(1, (k - Math.min(n, 2)) * (n > 1 ? .9 : 1)) * Math.PI * (n > 1 ? .5 : 1))); },
        fail: function (p, u, X, T) {
          var f = this.from()[0], a = this.to(), r = this.run(), e = r + 2.5, G = p.G, k, x, h, d, y, low, i;
          if (u < r) { jog(p, X + lerp(f, a, u / r), T, false, function (s, key) { return pupil(s, "du" + key); }); return; }
          if (u < e) {                                         // bent over it, both hands on the bar
            h = this.heave(u, e); d = 8 - Math.floor(h / 3); y = G - 36 + d; low = G + 4 - h - y; x = X + a + (h > 1 && Math.floor(u * 16) % 2 ? 1 : 0);
            put(p, pupil(sprite("dl" + [d, low, h > 1].join(), function () { return K.alexHead(0, 0) + K.alexTorso(0, 0, "tee") + R(3, 22, 9, 2, "pa") + R(1, 24, 5, 10 - d, "pa") + R(9, 24, 5, 10 - d, "pa") + shoes(0, 34 - d) + shoes(10, 34 - d) + (h > 1 ? R(4, 6, 2, 1, "e") + R(9, 6, 2, 1, "e") + R(6, 7, 3, 2, "e") : K.alexEyes(0, 0, "f") + K.alexMouth(0, 0)) + K.alexArm(-1, 0, 0, [[13, 12, 3, 3], [15, 14, 2, low - 14]]) + K.alexArm(1, 0, 0, [[13, 12, 3, 3], [15, 14, 2, low - 14]]); }), "dl" + [d, low, h > 1].join(), true), x, y);
            if (h > 1) for (i = 0; i < 2; i++) { k = mod(u * 1.8 + i * .5, 1); p.R("#9fd4ee", X + a + (i ? 17 + k * 4 : -3 - k * 4), y + 2 + k * 7, 1, 2); }
            return;
          }
          k = clamp((u - e) / .9, 0, 1); x = lerp(a, f, 1 - (1 - k) * (1 - k));                        // backwards through the air, then over and over along the boards
          if (k < 1) { i = k < .5 ? 3 : k < .68 ? 2 : k < .84 ? 1 : 0; turned(p, pupil(fig("slip", "x", "o", "cheer2", "cheer2"), "slip"), X + x + 7, k < .5 ? G - 14 - 14 * Math.sin(k * 2 * Math.PI) : G - (i % 2 ? 9 : 18), i); if (k > .45) dust(p, X + x + 16, Math.floor(u * 14), true); return; }
          if (u < e + 1.85) { put(p, pupil(alexSquat(8, "hip", true), "sat", true), X + f, G - 28); for (i = 0; i < 3; i++) { h = u * 5 + i * 2.1; p.R("#ffd166", X + f + 6 + 11 * Math.cos(h), G - 31 + 2 * Math.sin(h), 2, 2); } }
          else he(p, pupil(alexStand("r-hip/hip"), "h"), X + f);
        },
        play: function (p, t, X, T) {
          var f = this.from(), w = this.walk(), m = Math.round(Z / 2) - 12, a1 = this.to(), t1 = .4 + w, tr = this.run(), slip = tr + 2.5, t2 = t1 + this.tries(), t3 = t2 + this.air() + .8, t4 = t3 + .5, G = p.G, W = G + 4, i, held = t - t1, k, up, down; if (held > 0) t = Math.max(t1, t - this.duel()); k = clamp((t - t2 - .6) / (t3 - t2 - .6), 0, 1); up = ease((t - t2) / .8); down = ease((t - t3) / .45);
          A = lerp(f[0], a1, ease(k)); C = lerp(f[1], m, clamp((t - .4) / w, 0, 1)); var x = X + A, c = X + C, on = t > .3 && t < t4 + 2;
          // the stones and the frog come up out of the water, each in its own time, and go back all at once
          for (i = 0; i < 8; i++) { var fx = X + Z * [.05, .17, .29, .4, .62, .72, .84, .95][i], u = ease((t - t2 - i * .09) / 1) * (1 - ease((t - t4 - 1) / .35)), hh = [15, 34, 22, 38, 36, 20, 38, 24][i], sy = W + 5 - u * hh + (u > .9 ? Math.round(1.5 * Math.sin(t * 2.4 + i * 2)) : 0), r = [4, 3, 5, 3, 3, 5, 3, 4][i];
            if (u > 0) { p.R("#4a5a78", fx - r, sy - r + 1, r * 2 + 1, r + 1); p.R("#4a5a78", fx - r + 1, sy - r, r * 2 - 1, r + 3); p.R("#7d8fb4", fx - r + 1, sy - r, r * 2 - 2, 1); p.R("#4c8a2a", fx - 1, sy - r, 3, 2); if (i === 5) { p.R("#76b947", fx - 2, sy - r - 4, 6, 4); p.R("#76b947", fx - 2, sy - r - 5, 2, 1); p.R("#76b947", fx + 2, sy - r - 5, 2, 1); p.R("#0b1020", fx - 1, sy - r - 4, 1, 1); p.R("#0b1020", fx + 2, sy - r - 4, 1, 1); } if (now(t) && u > .5) p.R("#7fc8bf", fx, sy + r + 1 + mod(t * 16 + i * 3, 12), 1, 2); }
            splash(p, fx, W, (t - t2 - i * .09 - .1) / .5); splash(p, fx, W, (t - t4 - 1.25) / .5); }
          var bx = X + a1 + 7, by = lerp(lerp(W - 1, G - (Z < 200 ? 40 : 43), up), G - 39, down) + (up === 1 && !down ? Math.round(Math.sin(t * 2.4)) : 0); if (t > t1 && t < t2) { by -= this.heave(t - t1, slip); splash(p, bx, W, (t - t1 - slip) / .6); for (i = 1; i < 3; i++) splash(p, bx, W, (t - t1 - tr - .25 - i * .72) / .4); }
          if (t > t4 + 1) by = Math.min(W + 14, G - 39 + 90 * Math.pow(t - t4 - 1, 2)); bell(p, bx, by, t > t4 + 1 || up < 1 ? W : null); splash(p, bx, W, (t - t2) / .6); splash(p, bx, W, (t - t4 - 1.7) / .5);
          // the two of them
          if (held > 0 && held < this.duel()) duel.play(p, held, X, f[0], m, T);
          else if (!on) { he(p, t < 1 ? alexStand("r-hip/hip") : alexStand("rghip/palm"), x); it(p, crab(4, t < 1 ? "r" : "happy", "down", t < 1 ? "down" : "vee"), c); }
          else {
            if (t < t1) he(p, pupil(alexStand("r-hip/hip"), "h"), x);
            else if (t < t2) this.fail(p, t - t1, X, T);
            else if (k < 1 || down < 1) { var n = Math.floor(t * 5) % 2, q = k < .06 ? 0 : k < .24 ? 3 : k < .32 ? 2 : k < .86 ? 1 : 0; turned(p, pupil(fig("fl" + n, "f", "o", n ? "cheer1" : "cheer2", n ? "cheer2" : "cheer1"), "fl" + n), x + 7, lerp(G - 18, G - (q === 0 ? 24 : 30), up * (1 - down)) + Math.round(1.4 * Math.sin(t * 2.6)), q); }
            else he(p, pupil(t < t4 + 1 ? fig("lk", "r", t > t4 ? "g" : "o", "lock", "lock") : alexStand("rgcheer1/cheer1"), t < t4 + 1 ? t > t4 ? "lk" : "lo" : "ch"), x);
            it(p, t < t1 ? master(step(t), "r", "down") : t < t2 ? master(4, t - t1 > tr * .5 && t - t1 < slip + .4 ? "r" : "l", "down") : t < t3 ? master(4, k > .3 && k < .62 ? "peek" : "shut", "vee") : master(4, "happy", "vee"), c, t < t1 && t > .5 ? step(t) - 3 : 0);
          }
          [[.3, 0], [t4 + 2, 0]].forEach(function (z) { flash(p, x + 7, G - 14, (t - z[0]) / .5); flash(p, c + 11, G - 8, (t - z[0]) / .5); });
        } },
      // he pulls a truck the length of the street. Nobody has put the brake on
      truck: { zone: "town", x0: function () { return Math.round(Z * .03); }, far: function () { return Z - this.x0() - 92; }, from: function () { return [this.x0() + 71, this.x0() + 33]; }, haul: function () { return 2.6 + this.far() / 42; }, back: function () { return .9 + this.far() / 130; }, d: function () { return this.haul() + this.back() + 3.2; }, rest: 2.6,
        at: function (t) { var h = this.haul(), k = clamp((t - .9) / h, 0, 1), b = clamp((t - .9 - h - .9) / this.back(), 0, 1); return this.x0() + this.far() * ((k * .7 + ease(k) * .3) - b * b); },
        prop: function (p, t, X) { truck(p, X + this.at(t), p.G, this.at(t)); },
        play: function (p, t, X, T) {
          var h = .9 + this.haul(), at = this.at(t), G = p.G, x = X + at + 71, b0 = h + .9, b1 = b0 + this.back(); if (t >= h) x = X + this.x0() + this.far() + 71; A = x - X; C = at + 33 - (t > b1 ? 0 : 0);
          var ride = Math.min(1, t / .45), cy = 24 * ride + (ride < 1 ? 9 * Math.sin(ride * Math.PI) : 0);
          if (t < h) {
            var n = Math.floor(t * 5.5) % 2, pull = t > .9; rope(p, X + at + 55, G - 6, x + 3, G - 22, pull ? 0 : 5);
            if (pull) { put(p, fig("pl" + n, "x", "x", [[-1, 12, 3, 3], [1, 14, 5, 2]], [[13, 14, 2, 3], [8, 15, 6, 2]], n ? R(3, 22, 9, 2, "pa") + R(0, 24, 5, 4, "pa") + R(-4, 27, 5, 5, "pa") + shoes(-6, 32) + R(9, 24, 5, 4, "pa") + R(11, 28, 4, 6, "pa") + shoes(11, 34) : R(3, 22, 9, 2, "pa") + R(3, 24, 4, 5, "pa") + R(1, 29, 4, 5, "pa") + shoes(0, 34) + R(7, 24, 5, 4, "pa") + R(8, 28, 4, 6, "pa") + shoes(8, 34)), x + 2, G - 36); if (n) p.R("#9fd4ee", x + 15, G - 33, 1, 2); else p.R("#9fd4ee", x - 1, G - 34, 1, 2); dust(p, x - 6, n); }
            else he(p, alexStand("r-hip/hip"), x);
            put(p, crab(ride < 1 ? 4 : 2, pull ? "happy" : "r", pull ? n ? "pumpUp" : "pumpDn" : "vee", pull ? n ? "pumpDn" : "pumpUp" : "vee"), X + at + 33 - 5, G - (ride < 1 ? 17 : 15) - cy);
          } else {
            var rolling = t > b0, gone = t > b1; he(p, !rolling ? alexStand("fgcheer1/cheer1") : gone ? fig("oh", "l", "", "hip", "rack") : fig("hey", "l", "o", "cheer2", "cheer2"), x, rolling ? 0 : hop(t - h, 6));
            put(p, crab(2, rolling && !gone ? "r" : gone ? "shut" : "happy", "vee", "vee"), X + at + 28, G - 39 - (rolling && !gone ? Math.floor(t * 12) % 2 : 0)); if (gone && t < b1 + .9) for (var i = 0; i < 3; i++) { var a = t * 5 + i * 2.1; p.R("#ffd166", X + at + 39 + 13 * Math.cos(a), G - 43 + 2 * Math.sin(a), 2, 2); }
            if (rolling && !gone) for (i = 0; i < 5; i++) p.R("#8fa3d9", X + at + 60 + i * 8 + mod(t * 60, 8), G - 6 - i * 3, 5, 1);
          } C -= 5;
        } },
      // the crab cooks at one end of the street and Alex eats at the other. It does not walk the plates over
      dinner: { zone: "town", from: function () { return [Math.round(Z * .46), Math.round(Z * .03) + 3]; }, one: function () { return Z < 200 ? 1.35 : 1.7; }, d: function () { return this.one() * 5 + 3.6; }, rest: 3.6, to: [.42, .74, .5, .8, .62],
        prop: function (p, t, X) { var x = X + this.from()[1] + 31, G = p.G; p.R("#2b3252", x, G - 13, 17, 6); p.R("#46568f", x - 1, G - 14, 19, 2); p.R("#0b1020", x + 2, G - 7, 2, 7); p.R("#0b1020", x + 13, G - 7, 2, 7); p.R(Math.floor(t * 8) % 2 ? "#ff6a1a" : "#ffd166", x + 3, G - 11, 11, 2); if (t > 0) for (var i = 0; i < 3; i++) p.R("#7f8fc0", x + 4 + i * 4 + Math.sin(t * 3 + i) * 2, G - 17 - mod(t * 9 + i * 5, 14), 2, 2); },
        play: function (p, t, X, T) {
          var f = this.from(), u = this.one(), G = p.G, n = Math.floor((t - .5) / u), s = t < .5 ? 0 : mod(t - .5, u) / u, i, c = X + f[1], self = this; if (n > 4) { s = 1; n = 5; } C = f[1];
          function spot(j) { return j < 0 ? f[0] : Math.round(Z * self.to[j]) - 14; }
          var last = n >= 4, k = ease(clamp(s / .62, 0, 1)), was = spot(n - 1), next = spot(Math.min(n, 4)), run = n < 5 && t > .5 && k < 1 && Math.abs(next - was) > 2; if (t < .5) { was = next = f[0]; } A = n > 4 ? spot(4) : lerp(was, next, k); var x = X + A, left = next < was, q = t - .5 - u * 5, got = Math.min(4, Math.max(0, n + (s > .97 ? 1 : 0)));
          // his plate goes in front of him, and the stack on it grows
          var px = left && run ? x - 7 : x + 21, py = G - 19; if (run) jog(p, x, T, left); else if (q < 0) he(p, fig("pt", "l", "g", "hip", [[14, 14, 3, 2], [16, 16, 5, 2]]), x); else if (q < .7) he(p, fig("spl", "x", "x", "cheer2", [[14, 14, 3, 2], [16, 16, 5, 2]]), x, 0); else if (q < 2.2) he(p, fig("eat" + Math.floor(q * 6) % 2, "f", Math.floor(q * 6) % 2 ? "x" : "", [[13, 14, 2, 3], [11, 11, 3, 3]], [[14, 14, 3, 2], [16, 16, 5, 2]]), x); else he(p, fig("tu", "l", "g", "cheer1", [[14, 14, 3, 2], [16, 16, 5, 2]]), x, hop(q, 5));
          var lift = q > 2.2 ? hop(q, 5) : 0; p.R("#f3f6fd", px - 6, py - lift, 13, 1); p.R("#aab8dc", px - 4, py + 1 - lift, 9, 1); for (i = 0; i < got; i++) food(p, i, px + (i % 2 ? 1 : -1), py - i * 4 - lift);
          // and the next one is on its way; the fifth has his face on it
          if (t > .5 && n < 5) { var gx = c + 40, tx = n === 4 ? X + spot(4) + 7 : X + spot(n) + 21, ty = n === 4 ? G - 28 : py - n * 4, fk = clamp((s - .12) / .85, 0, 1); if (fk > 0 && s < .97) food(p, n, lerp(gx, tx, fk), lerp(G - 16, ty, fk) - (Z < 200 ? 10 : 15) * Math.sin(fk * Math.PI)); }
          if (q >= 0 && q < .7) food(p, 0, x + 7, G - 27 + q * 6);
          var toss = t > .5 && n < 5 && s < .3; it(p, chef(4, q > .3 ? "happy" : toss ? "up" : "r", "hip", toss ? "high" : q > .3 ? "vee" : "out"), c, 0); if (!(q > .3)) { p.R("#0b1020", c + 26, G - (toss ? 16 : 11), 4, 1); p.R("#0b1020", c + 30, G - (toss ? 17 : 12), 11, 2); }
        } },
      // the long pass. The crab runs under it from one end of the park to the other
      pass: { zone: "park", from: function () { return [Math.round(Z * .05), Math.round(Z * .05) + 24]; }, air: function () { return Z < 200 ? 1.9 : 1.5 + Z / 210; }, d: function () { return this.air() + 5; }, rest: 2,
        prop: function (p, t, X) { var x = X + Z - 14, G = p.G; p.R("#ffd166", x, G - 18, 2, 18); p.R("#ffd166", x - 7, G - 19, 16, 2); p.R("#ffd166", x - 7, G - 41, 2, 23); p.R("#ffd166", x + 7, G - 41, 2, 23); for (var i = 1; i < 10; i++) p.R("#8fc4b4", X + Z * i / 10, G + 2, 1, 5); },
        play: function (p, t, X, T) {
          var f = this.from(), g = this.air(), t0 = 1.15, t1 = t0 + g, c1 = Z - 44, a1 = c1 - 25, G = p.G, k = (t - t0) / g, ck = clamp((t - .35) / (t1 - .5), 0, 1), ak = clamp((t - t0 - .5) / (g + .3), 0, 1), i; C = lerp(f[1], c1, ck); A = lerp(f[0], a1, ak); var x = X + A, c = X + C, wind = t > .7 && t < t0, bx0 = X + f[0] + 17, by0 = G - 31, done = t > t1 + 1;
          if (t < t0) he(p, wind ? fig("wd", "r", "x", [[-3, 12, 4, 2], [-4, 6, 2, 7]], [[14, 13, 4, 2], [18, 12, 4, 2]]) : fig("hd", "r", "", "hip", [[13, 14, 2, 3], [14, 13, 5, 2]]), x); else if (t < t0 + .5) he(p, fig("th", "r", "g", "down", [[15, 11, 3, 2], [18, 9, 3, 2]]), x); else if (ak < 1) jog(p, x, T); else he(p, alexStand("rgcheer1/cheer1"), x, hop(t, Z < 200 ? 4 : 9));
          if (t < .35) it(p, crab(4, "r", "down", "down"), c); else if (t < t1 - .15) trot(p, c, T); else { var j = clamp((t - t1 + .15) / .55, 0, 1), h = j < 1 ? 16 * Math.sin(j * Math.PI) : t > t1 + 1 ? hop(t + .4, 13) : 0; it(p, crab(4, "happy", "vee", "vee"), c, h); }
          if (t < t0) ball(p, wind ? x + 18 - 21 : x + 19, wind ? G - 32 : G - 24, 0);
          else if (k < 1) { var y = function (q) { return lerp(by0, G - 31, q) - (Z < 200 ? 6 : 13) * Math.sin(q * Math.PI); }, bx = lerp(bx0, X + c1 + 11, k); for (i = 1; i < 5; i++) if (k > i * .035) p.R("#8fa3d9", lerp(bx0, X + c1 + 11, k - i * .035) - 3, y(k - i * .035), 4, 1); ball(p, bx, y(k), Math.floor(t * 12)); }
          else { var s = t - t1 - .55; if (s < 0) ball(p, c + 11, G - 19 - 16 * Math.sin(clamp((t - t1 + .15) / .55, 0, 1) * Math.PI) - 2, 0); else ball(p, c + 26 + Math.min(16, s * 12), G - 2 - Math.abs(Math.sin(s * 5)) * 17 * Math.max(0, 1 - s / 2.2), Math.floor(t * 12)); }
          if (t > t1 + .4) for (i = 0; i < 26; i++) { var u = mod((t - t1 - .4) * .5 + i * .37, 1); p.R(["#ffd166", "#57d3f0", "#ff5fa2", "#a5e08c"][i % 4], X + Z - 6 - mod(i * 53, 90), G - 44 + u * 42, 2, 1); }
        } },
      // tug of war, the rope from one side of the park to the other. The crab is only being polite
      tug: { zone: "park", from: function () { return [Math.round(Z * .08), Math.round(Z * .08) + 24]; }, walk: function () { return (Z - 34 - this.from()[1]) / 78; }, d: function () { return this.walk() + 8; }, rest: 3,
        play: function (p, t, X, T) {
          var f = this.from(), w = this.walk(), c1 = Z - 34, G = p.G, t1 = .3 + w, t2 = t1 + 3.4, k = clamp((t - t2 - .5) / (.8 + Z / 500), 0, 1), a1 = c1 - 39, sway = t > t1 + .4 && t < t2 ? 5 * Math.sin((t - t1) * 2.6) : 0, n = Math.floor(t * 8) % 2, i; C = lerp(f[1], c1, clamp((t - .3) / w, 0, 1)) + sway; A = f[0] + sway + (a1 + 10 - f[0]) * (1 - (1 - k) * (1 - k)); var x = X + A, c = X + C, late = t > t2 + .5;
          var hx = late && k < 1 ? x + 26 : x + 15, hy = late && k < 1 ? G - 9 : G - 20; if (k < 1 || t < t2 + 2.4) rope(p, k >= 1 ? c - 26 : hx, k >= 1 ? G - 2 : hy, c - (t < t1 ? -1 : 3), G - 10, t < t1 ? Math.min(18, 3 + (c - hx) * .2) - 6 : t < t2 && t > t1 + .4 ? 0 : k >= 1 ? 0 : 3);
          if (t > t1 && !late) { var mx = (hx + c) / 2; p.R("#d8362f", mx, G - 14, 4, 5); p.R("#8f2a26", mx, G - 11, 4, 1); }
          var hold = [[13, 14, 3, 2], [15, 15, 4, 2]], over = [[10, 14, 4, 3], [-1, 16, 12, 2]]; if (t < t1 + .4) he(p, fig("tr", "r", "g", over, hold), x); else if (!late) { put(p, fig("tp" + n, "x", "x", over, hold, R(3, 22, 9, 2, "pa") + R(4, 24, 5, 5, "pa") + R(5, 28, 5, 6, "pa") + shoes(5, 34) + R(9, 24, 5, 4, "pa") + R(12, 27, 4, 7, "pa") + shoes(13, 34)), x - 3, G - 36); p.R("#9fd4ee", x + (n ? 14 : -3), G - 35, 1, 2); dust(p, x + 18, n, true); }
          else if (k < 1) { turned(p, fig("sl", "f", "o", "lock", "lock"), x + 7, G - 8, 1); for (i = 0; i < 7; i++) p.R(i % 2 ? "#5fae98" : "#a5d98c", x - 12 - i * 5 - mod(t * 50, 5), G - 2 - mod(i * 7 + t * 30, 9), 2, 2); }
          else if (t < t2 + 2.6) { turned(p, fig("sl2", "x", "", "lock", "lock"), x + 7, G - 8, 1); for (i = 0; i < 3; i++) { var a = t * 5 + i * 2.1; p.R("#ffd166", x + 19 + 9 * Math.cos(a), G - 21 + 2 * Math.sin(a), 2, 2); } } else he(p, alexStand("rghip/palm"), x);
          var strong = t > t2 && t < t2 + .9; if (t < .3) it(p, crab(4, "r", "down", "down"), c); else if (t < t1) trot(p, c, T); else it(p, crab(4, t < t1 + 1.6 ? "l" : t < t2 ? "shut" : strong ? "l" : "happy", strong || t < t2 ? "out" : "vee", strong ? "vee" : t < t2 ? "hip" : "vee"), c + (strong ? 4 : 0), t > t2 + 1.2 && t < t2 + 2.6 ? hop(t, 9) : 0);
        } }
    };
    function now(t) { return !CALM; }

    // ---------- the four places, each drawn once, Z wide ----------
    function build(kind) {
      var H = 64, q = Pen(canvas(Z, H)), r = rng(kind.length * 7 + 5), x, y, i, j, L = { cv: q.cv, lit: [], bugs: [] };
      function lamp(x) { for (var j = 0; j < 27; j++) for (var i = -Math.floor(j / 2.6) - 2; i <= j / 2.6 + 2; i++) if (BAYER[(j % 4) * 4 + mod(x + i, 4)] < 4 - j / 12) q.R("#6d6a86", x + 5 + i, H - 28 + j, 1, 1); q.R("#7f8fc0", x, H - 34, 1, 34); q.R("#7f8fc0", x, H - 34, 6, 1); q.R("#ffe6a0", x + 3, H - 33, 5, 2); q.R("#ffffff", x + 4, H - 33, 3, 1); q.R("#5566a0", x - 1, H - 2, 3, 2); }
      if (kind === "town") {
        for (x = 1; x < Z - 12;) {
          var w = Math.min(Z - x - 1, 22 + Math.floor(r() * 16)), h = 26 + Math.floor(r() * 15), C = [["#23316b", "#2d3e82", "#16204c"], ["#2b2a66", "#38387f", "#1b1a47"], ["#1f3a66", "#2a4c80", "#142749"]][Math.floor(r() * 3)]; y = H - h;
          q.R(C[0], x, y, w, h); q.R(C[1], x, y, 1, h); if (r() < .6) for (i = 0; i <= w / 2; i++) q.R(C[2], x - 1 + i, y - 1 - Math.floor(i * .45), w + 2 - i * 2, 1); else { q.R(C[2], x - 1, y - 2, w + 2, 2); q.R(C[1], x - 1, y - 3, w + 2, 1); }
          if (r() < .5) { var hx = x + 4 + Math.floor(r() * 3); q.R(C[1], hx, y - 8, 4, 7); L.lit.push(["smoke", hx + 2, y - 8]); }
          for (var wy = y + 4; wy < H - 14; wy += 9) for (var wx = x + 4; wx < x + w - 5; wx += 8) { var on = r() < .5; q.R(on ? "#ffd166" : "#111a40", wx, wy, 4, 5); if (on) { q.R("#fff0bd", wx, wy, 4, 1); if (r() < .22) L.lit.push(["who", wx, wy]); else if (r() < .3) L.lit.push(["blink", wx, wy]); } }
          var dx = x + Math.floor(w / 2) - 3; q.R(C[2], dx - 1, H - 11, 8, 11); q.R("#b8553a", dx, H - 10, 6, 10); q.R("#ffd166", dx + 4, H - 5, 1, 1); x += w + 1 + Math.floor(r() * 4);
        }
        for (i = 0, j = Math.max(2, Math.round(Z / 90)); i < j; i++) lamp(Math.round((i + .5) / j * Z));
      } else if (kind === "park") {
        for (i = 0, j = Math.round(Z / 22); i < j; i++) { x = Math.round((i + .5) / j * Z + r() * 8 - 4); var R0 = 7 + Math.floor(r() * 5), ty = H - 15 - R0 - Math.floor(r() * 7); q.R("#2b2440", x - 1, ty, 3, H - ty); q.disc(x, ty, R0, "#1a4250"); q.disc(x - 2, ty - 2, R0 - 3, "#215864"); q.disc(x - 3, ty - 4, Math.max(2, R0 - 6), "#2c6e70"); }
        for (i = 0; i < Z; i += 9) { var b = 3 + Math.floor(r() * 3); q.disc(i, H - 1, b, "#143240"); q.disc(i - 1, H - 2, b - 2, "#1a4450"); }
        var n = Math.max(2, Math.round(Z / 64)), gap = (Z - 4) / n;                          // a string of lights right across the park
        for (i = 0; i <= n; i++) q.R("#6c7fc0", Math.round(2 + i * gap) - 1, H - ROOF, 2, ROOF);
        for (x = 2; x < Z - 2; x++) { var fr = mod((x - 2) / gap, 1), sag = Math.round(6 * 4 * fr * (1 - fr)); q.R("#46568f", x, H - ROOF + 1 + sag, 1, 1); if (x % 8 === 4) L.lit.push(["bulb", x, H - ROOF + 2 + sag, ["#ffd166", "#ff7a5c", "#57d3f0", "#a5e08c"][(x >> 3) % 4]]); }
      } else if (kind === "swamp") {
        for (i = 0, j = Math.round(Z / 38); i < j; i++) { x = Math.round((i + .5) / j * Z + r() * 14 - 7); var tw = 4 + Math.floor(r() * 4); q.R("#1c3a3c", x, 20, tw, H - 20); q.R("#2a5450", x, 20, 1, H - 20); for (var e = 0; e < 7; e++) { q.R("#1c3a3c", x - e, H - 7 + e, 1, 7 - e); q.R("#1c3a3c", x + tw + e, H - 7 + e, 1, 7 - e); } }
        for (x = 0; x < Z; x++) { var u0 = Math.round(H - ROOF + 3 - 2.2 * Math.abs(Math.sin(x / 6.5)) - Math.abs(Math.sin(x / 2.9))), d = Math.round(H - ROOF + 8 + 1.6 * Math.sin(x / 5) + 1.2 * Math.sin(x / 2.3)); q.R("#17393c", x, u0, 1, d - u0); q.R("#2a5f58", x, u0, 1, 1); if (BAYER[(x % 4) + 4 * (u0 % 4)] < 6) q.R("#235049", x, u0 + 2, 2, 1); if (x % 9 === 3) { var dr = 3 + Math.floor(r() * 12); q.R("#2a5f4c", x, d, 1, dr); q.R("#4c8a2a", x, d + dr, 1, 2); } }
        for (x = 4; x < Z; x += 8 + Math.floor(r() * 14)) { var rh = 5 + Math.floor(r() * 7); q.R("#4c8a2a", x, H - rh, 1, rh); q.R("#a8713d", x, H - rh - 3, 1, 4); q.R("#3a6e34", x + 2, H - rh + 3, 1, rh - 3); }
        for (i = 0; i < Z / 12; i++) L.bugs.push([r() * Z, 26 + r() * 34, r() * 6, r()]);
      } else {                                               // the cave: a roof of rock with teeth, a back wall, and the suit on its stand
        for (x = 0; x < Z; x++) { var top = Math.round(H - ROOF + 2 + 1.6 * Math.sin(x / 9) + 1.2 * Math.sin(x / 3.1)), roof = Math.round(H - ROOF + 8 + 1.4 * Math.sin(x / 6) + Math.sin(x / 2.2)), wall = Math.min(x, Z - 1 - x) < 5 + 2 * Math.sin(x); q.R("#3a4a70", x, roof, 1, H - roof); q.R("#26315a", x, top, 1, roof - top); q.R("#566594", x, top, 1, 1); q.R("#1b2447", x, roof, 1, 1); if (wall) q.R("#26315a", x, top + 1, 1, H - top); }
        for (x = 9; x < Z - 9; x += 7 + Math.floor(r() * 11)) { var sl = 3 + Math.floor(r() * 7); for (i = 0; i < sl; i++) { var sw = Math.max(1, Math.round((1 - i / sl) * 5)); q.R("#26315a", x - (sw >> 1), H - ROOF + 8 + i, sw, 1); } }
        for (i = 0; i < Z / 7; i++) { x = Math.floor(8 + r() * (Z - 24)); y = H - 30 + Math.floor(r() * 26); q.R("#46568a", x, y, 4 + r() * 6, 1); q.R("#2f3d63", x + 1, y + 1, 5, 1); }
        // whose cave it is ("the batcave scene isn't screaming batcave to me, there's just the one costume")
        if (Z < 200) { penny(q, 9, H - 12, 11); car(q, L, 38, H, 50); q.R("#26315a", 41, H - 17, 46, 2); q.R("#7f8fc0", 41, H - 18, 46, 1); [0, 1, 2].forEach(function (n) { suit(q, 42 + n * 15, H - 18, n, 18); }); computer(q, L, Z - 43, H, 40); }
        else {
          var u = Z / 320; penny(q, Math.round(6 * u) + 9, H - 14, 13); [0, 1, 2].forEach(function (n) { suit(q, Math.round(60 * u) + n * 18, H - 3, n, 22); }); q.R("#26315a", Math.round(60 * u) - 2, H - 3, 55, 3); q.R("#7f8fc0", Math.round(60 * u) - 2, H - 3, 55, 1);
          car(q, L, Math.round(119 * u), H, 62); var cx = Math.round(Z * .86) - 59; rex(q, cx - 29, H); computer(q, L, cx, H, 76); if (Z - cx > 98) suit(q, cx + 82, H, 0, 22, true);
        }
      }
      return L;
    }
    // what stands in the cave
    var BAT = ["#.......#.#.......#", "##.....#####.....##", "####..#######..####", "###################", ".#################.", "..###.#######.###..", "...#....###....#...", ".........#........."];
    function suit(q, x, base, n, h, plain) {                 // a lit glass case, 14 wide: the black one, the grey and blue one, the black and red one
      var k = [["#0b1020", "#1d2440", "#ffd166"], ["#2f4fa8", "#9aa3b8", "#ffd166"], ["#0b1020", "#0b1020", "#d8362f"]][plain ? (n ? 1 : 2) : n], y = base - h; q.R("#8fa3d9", x, y, 14, h); q.R("#5b8fb8", x + 1, y + 1, 12, h - 2); q.R("#dff4ff", x + 1, y + 1, 12, 1); q.R("#7fb4d6", x + 1, y + 2, 2, h - 4); q.R("#46568f", x, base - 2, 14, 2);
      q.pic(["..c.....c..", "..ccccccc..", "..cwwcwwc..", "..ccccccc..", "cccbbbbbccc", "ccbbbbbbbcc", "ccbeebeebcc", "ccbbeeebbcc", "c.bbbbbbb.c", "c.yyyyyyy.c", "c.bbbbbbb.c", "c.bb...bb.c", "c.bb...bb.c", "..cc...cc.."], { c: k[0], b: k[1], w: "#f3f6fd", e: n === 1 && !plain ? k[0] : k[2], y: k[2] }, x + 2, base - 16);
    }
    function car(q, L, x, base, w) {                         // long, black and finned, on its turntable. Its nose is on the right
      var b = "#0b1020", e = "#4a5c96", m = Math.round(w * .42), y = base - 2; q.R("#7f8fc0", x - 2, base - 2, w + 4, 1); q.R("#26315a", x - 2, base - 1, w + 4, 1);
      for (var i = 0; i < 13; i++) { q.R(b, x + 1, y - 14 + i * .6, 13 - i, 1); } for (i = 0; i < 8; i++) { q.R(b, x + 1 + Math.floor(i / 2), y - 15 + i, 5 + i * 2, 1); q.R(e, x + 1 + Math.floor(i / 2), y - 15 + i, 1, 1); }
      q.R(b, x, y - 8, w - 3, 6); q.R(b, x + w - 3, y - 6, 3, 4); q.R(e, x + 16, y - 8, w - 20, 1); q.R("#d8362f", x + 6, y - 5, w - 12, 1);
      q.R(b, x + m - 7, y - 12, 18, 4); q.R(b, x + m - 5, y - 13, 13, 1); q.R("#9fd4ee", x + m, y - 12, 4, 3); q.R("#9fd4ee", x + m + 5, y - 11, 4, 2); q.R("#ffe6a0", x + w - 3, y - 6, 2, 2);
      [x + 11, x + w - 13].forEach(function (c) { q.disc(c, y - 3, 4, "#05070f"); q.disc(c, y - 3, 2, "#8fa3d9"); q.R("#0b1020", c, y - 3, 1, 1); }); L.lit.push(["jet", x - 1, y - 6]);
    }
    function penny(q, x, y, r) { q.disc(x, y, r, "#8a4a24"); q.disc(x, y, r - 1, "#c97a3e"); q.disc(x, y, r - 3, "#a8602e"); q.pic(["...###...", "..#####..", ".######..", ".#######.", ".########", ".#######.", ".######..", "..#####..", "...###...", "..#####..", ".#######."], { "#": "#e09a5a" }, x - 4, y - 6); }
    function rex(q, x, base) { q.pic(["................gggggggg", "...............gggggggggg", "...............ggkgggggggg", "...............ggggggggggg", "...............gggggwgwgwg", "...............ggggggg", "...............gggggwgwg", "..............gggggggggg", ".............ggggggg", "g............gggggggg", "gg..........gggggggggg", "gg.........gggggggg..gg", "ggg.......ggggggggg..g", "gggg....ggggggggggg", ".gggggggggggggggggg", "..ggggggggggggggggg", "...gggggggggggggggg", "....ggggggggggggggg", "......gggggggggggg", "........gggggggggg", "........ggggg.gggg", "........dddd...ggg", ".........ddd...ggg", ".........dd....gg", ".........dd....gg", ".........ddd...ggg"], { g: "#4f8f6a", d: "#3a6e54", k: "#ffd166", w: "#f3f6fd" }, x, base - 26); }
    function computer(q, L, x, base, w) {                    // a wall of screens over a long desk; what is on them moves (lit "comp")
      var mw = w < 60 ? 24 : 36, mx = x + ((w - mw) >> 1), t = base - 36; q.R("#1b2447", x, t, w, 24); q.R("#5566a0", x, t, w, 1); q.R("#8fa3d9", mx - 1, t + 1, mw + 2, 20); q.R("#0d3350", mx, t + 2, mw, 18);
      var sw = ((w - mw) >> 1) - 3; [x + 1, mx + mw + 2].forEach(function (a) { [t + 2, t + 12].forEach(function (b) { q.R("#5566a0", a, b, sw, 9); q.R("#0d3350", a + 1, b + 1, sw - 2, 7); }); });
      q.R("#5566a0", x - 2, base - 12, w + 4, 2); q.R("#26315a", x, base - 10, w, 10); for (var i = 0; i < w - 6; i += 4) q.R(["#57d3f0", "#ffd166", "#57d3f0", "#d8362f", "#a5e08c"][i / 4 % 5], x + 3 + i, base - 8 + (i % 3) * 2, 2, 1); L.lit.push(["comp", x, t, w, mw, mx, sw]);
    }
    function screens(p, l, X, Y, now) {
      var x = X + l[1], t = Y + l[2], w = l[3], mw = l[4], mx = X + l[5], sw = l[6], c = "#57d3f0", i, T = now || 2, big = mw > 30, bx = mx + ((mw - 19) >> 1);
      p.R("#12486c", mx, t + 2 + Math.floor(T * 7) % 18, mw, 1); p.pic(BAT, { "#": "#ffd166" }, Math.round(bx), t + 6); if (big) { for (i = 0; i < 5; i++) { p.R(c, mx + 2, t + 4 + i * 3, 2 + mod(Math.floor(T * 1.5) + i * 3, 4), 1); p.R(c, mx + mw - 6, t + 4 + i * 3, 2 + mod(Math.floor(T * 1.2) + i * 5, 3), 1); } }
      var a = Math.round(x + 2), b = Math.round(mx + mw + 3), n = sw - 2; for (i = 0; i < n; i++) p.R("#a5e08c", a + i, t + 4 + Math.round(i / n * 4), 1, 1);                                        // his weight, going down
      for (i = 0; i < n; i++) { var u = mod(i - Math.floor(T * 8), 8); p.R(c, a + i, t + 17 - (u === 3 ? 3 : u === 4 ? -1 : 0), 1, 1); }
      for (i = 0; i < Math.floor(n / 2); i++) { var h = 1 + Math.floor(3 + 2.9 * Math.sin(T * 2 + i * 1.7)); p.R("#ffb46a", b + i * 2, t + 10 - h, 1, h); } for (i = 0; i < 3; i++) p.R(c, b, t + 14 + i * 2, 1 + mod(Math.floor(T * 2) + i * 4, n), 1);
    }
    function zone(kind) { return zones[kind] || (zones[kind] = build(kind)); }

    // ---------- where everything is at T ----------
    function when(T) {                                       // stop n, t seconds into it; past its act (t > d) they are on their way to the next
      var n = 0, t = T; for (; n < 4000; n++) { var a = ACTS[name(n)], d = a.d(), g = 1.9; if (t < d + g) return { n: n, a: a, t: t, d: d, k: clamp((t - d) / g, 0, 1) }; t -= d + g; }
      return { n: 0, a: ACTS[name(0)], t: 0, d: 9, k: 0 };
    }
    land = Land(document.querySelector(".land-top"), {
      seed: 11, rest: 0, start: 0, cell: function (w, h) { return w < 760 || h < 400 ? 3 : h < 540 ? 4 : 5; },
      make: function (p) {
        var G = p.G = p.h - (p.wide ? 9 : 7), x; Z = p.w; zones = {};
        if (p.no.length) ROOF = clamp(G - Math.round(Math.max.apply(null, p.no.map(function (q) { return q[3]; }))) + 1, 38, 46);   // the cave's roof and the swamp's leaves stay under the words
        sky = Pen(canvas(p.w, p.h)); sky.grad(["#0b132b", "#0e1836", "#15245a", "#22397c", "#33509a"], 0, G);
        if (p.wide) { var mx = Math.round(p.w * .8), my = Math.round(G * .24), r = Math.min(13, Math.round(G * .13)); sky.glow(mx, my, r, r * 2 + 4, "#2b4286", .7); sky.disc(mx, my, r, "#dfe6fb"); sky.disc(mx - 2, my - 2, r - 3, "#f3f6ff"); if (r > 8) [[3, 3, 4], [-6, 5, 3], [4, -6, 3], [-3, -5, 2]].forEach(function (c) { sky.R("#b9c5ea", mx + c[0], my + c[1], c[2], 2); }); }
        var ghost = Pen(canvas(p.w, p.h)); ghost.G = G; ends = {}; LIST.forEach(function (n) { ACTS[n].play(ghost, ACTS[n].d() - .001, 0, 0); ends[n] = [A, C]; });   // where each act leaves them
        S = starfield(p, p.wide ? 150 : 70, G * .7, "#8fa3d9"); if (p.wide) S = S.filter(function (s) { return Math.hypot(s[0] - mx, s[1] - my) > r + 5; });
        far = Pen(canvas(420, 44)); var t = []; for (x = 0; x < 420; x++) t.push(Math.round(16 - Math.abs(mod(x, 105) - 52) * .32 + wave(x, 420, [[3, 5, 1], [13, 2, 2], [31, 1.3, 0]]) + 4)); far.ridge(t, ["#2a4186", "#223671"], "#4b66b4", 44);
        for (x = 0; x < 420; x++) if (t[x] < 15) far.R("#8fa8e4", x, t[x], 1, 2 + (x % 3));
        mid = Pen(canvas(360, 40)); t = []; for (x = 0; x < 360; x++) t.push(Math.round(20 + wave(x, 360, [[2, 5, 0], [5, 3, 2], [17, 1, 1]]))); mid.ridge(t, ["#1b2c62", "#17254f"], "#33498e", 40);
        var rr = rng(9); for (x = 5; x < 352; x += 6 + Math.floor(rr() * 9)) pine(mid, x, t[x] + 3, 8 + Math.floor(rr() * 8), "#1a2f63", "#142450");
      },
      frame: function (p, T, now) {
        var W = when(T), G = p.G, w; if (CALM) W.t = W.a.rest;
        var pan = ease(W.k), cam = Math.round((W.n + pan) * Z), shown = [[W.n, W.a, W.t]]; if (W.k > 0) shown.push([W.n + 1, ACTS[name(W.n + 1)], 0]);
        p.g.drawImage(sky.cv, 0, 0); stars(p, S, now); shooting(p, now, 10); strip(p, far.cv, cam * .1, G - Math.min(44, ROOF - 1)); strip(p, mid.cv, cam * .32, G - 36);
        shown.forEach(function (z) {
          var X = z[0] * Z - cam, Y = G - 64, kind = z[1].zone, L = zone(kind); p.g.drawImage(L.cv, X, Y);
          if (kind === "swamp") { p.R("#1e6a6e", X, G + 3, Z, p.h - G); p.R("#3a9a92", X, G + 3, Z, 1); for (w = 0; w < Z - 5; w += 13) p.R("#7fc8bf", X + w + Math.round(3 * Math.sin((now || 0) * 1.3 + w)), G + 5 + (w % 2), 5, 1); p.R("#a8713d", X, G, Z, 1); p.R("#74491f", X, G + 1, Z, 2); for (w = 2; w < Z; w += 6) p.R("#4a2f1a", X + w, G + 1, 1, 2); }
          else { var gc = kind === "town" ? ["#7487c4", "#2b3a75"] : kind === "park" ? ["#3f8a78", "#1c4650"] : ["#7f8fc0", "#2b3560"]; p.R(gc[0], X, G, Z, 1); p.R(gc[1], X, G + 1, Z, p.h - G); for (w = 4; w < Z; w += kind === "town" ? 16 : 11) p.R(kind === "town" ? "#8fa3d9" : gc[0], X + w, G + (kind === "town" ? 4 : 2 + w % 3), kind === "town" ? 7 : 2, 1); }
          L.lit.forEach(function (l, j) { if (l[0] === "comp") return screens(p, l, X, Y, now); var x = X + l[1], y = Y + l[2]; if (x < -12 || x > p.w + 12) return;
            if (l[0] === "bulb") { p.R(l[3], x, y, 2, 2); if (now && Math.floor(now * 2 + j) % 3 === 0) { p.R("#ffffff", x, y, 1, 1); p.R(l[3], x - 1, y, 4, 1); p.R(l[3], x, y - 1, 1, 4); } }
            else if (l[0] === "smoke") for (w = 0; w < 3; w++) { var q = mod((now || 1) * .35 + w / 3 + j * .3, 1); if (p.clear(x + 2, y - 2 - q * 7)) p.R("#4a5b98", x + Math.round(5 * q * q * 2 + Math.sin(q * 8)), y - 1 - q * 7, q > .5 ? 3 : 2, 2); }
            else if (l[0] === "jet") { var jf = Math.floor((now || 0) * 10) % 3; p.R("#ff6a1a", x - 2 - jf, y, 3 + jf, 3); p.R("#ffd166", x - 1, y + 1, 2, 1); }
            else if (l[0] === "who") { var on = Math.floor((now || 0) / 1.7 + j * 1.3) % 4; if (on < 2) { p.R("#7a4a24", x + on, y + 1, 2, 1); p.R("#0b132b", x + on, y + 2, 2, 3); } }
            else if (Math.floor((now || 0) * .5 + j * 2.1) % 6 === 0) p.R("#111a40", x, y, 4, 5); });
          L.bugs.forEach(function (b) { var t = now || 0; if (Math.sin(t * 1.6 + b[2] * 3) < -.1) return; var x = X + b[0] + 7 * Math.sin(t * .5 + b[2]), y = Y + b[1] + 4 * Math.sin(t * .8 + b[2] * 2); p.R("#e8ff8a", x, y, 1, 1); if (b[3] > .5) { p.R("#7da04a", x - 1, y, 3, 1); p.R("#7da04a", x, y - 1, 1, 3); p.R("#e8ff8a", x, y, 1, 1); } });
          if (z[1].prop) z[1].prop(p, z[2], X);
        });
        if (W.k <= 0) return W.a.play(p, W.t, -pan * Z, T);
        // on their way: in the world they only ever run to the right
        var end = ends[name(W.n)], to = shown[1][1].from(), X = W.n * Z - cam;
        jog(p, X + lerp(end[0], Z + to[0], W.k), T); trot(p, X + lerp(end[1], Z + to[1], W.k), T);
      }
    });
    if (land) land.stop = function (n) { for (var t = 0, i = 0; i < n; i++) t += ACTS[name(i)].d() + 1.9; return [t, name(n), ACTS[name(n)].d()]; };
  })();

  // ====================================================================================================================
  // Execution: his weight as a snowy slope. They sled down it, cheer, and take the lift back up
  // ====================================================================================================================
  (function () {
    var host = document.getElementById("execution"); if (!host) return;
    var w = D.weights.filter(function (q) { return q.n >= 1; }), v = w.map(function (q) { return q.avg7 != null ? q.avg7 : q.lb; }), raw = w.map(function (q) { return q.lb; });
    var hi = Math.max.apply(null, v), lo = Math.min.apply(null, v), tag = document.createElement("p"), last = "", back, far, S, flakes, WAIT = 1, DOWN = 5.4, YAY = 2.6, UP = 6, OFF = .8, ALL = WAIT + DOWN + YAY + UP + OFF;
    tag.className = "sled-tag"; tag.setAttribute("aria-hidden", "true"); host.appendChild(tag);
    var CR = ["o.......o", "o.......o", "ooooooooo", "ookoookoo", "ooooooooo", "ooooooooo", ".o.o.o.o."], AL = [".hhhh.", ".hhhh.", ".hsss.", ".sksk.", ".ssss.", "bbbbbb", "bbbbbb", ".bbbb.", ".pppp.", ".p..p.", ".p..p.", ".O..O."];
    var KEY = { o: "#ef8532", k: "#0b132b", h: "#7a4a24", s: "#f0c5a0", b: "#4b86c8", p: "#8f97a8", O: "#ef8532" };
    function mini(p, rows, x, y, up) { p.pic(rows, KEY, x, y - rows.length + 1); if (up) { p.R(KEY.s, x - 1, y - 9, 1, 3); p.R(KEY.s, x + 6, y - 9, 1, 3); } }
    function sled(p, x, y, now, tilt, going) {
      p.R("#d8362f", x - 11, y - 2, 21, 1); p.R("#ffd166", x - 10, y, 19, 1); p.R("#ffd166", x - 8, y - 1, 1, 1); p.R("#ffd166", x + 5, y - 1, 1, 1); p.R("#ffd166", x + 9, y - 3 + (tilt ? 1 : 0), 2, 2);
      p.pic(AL.slice(0, 8), KEY, x - 10, y - 10); p.R(KEY.p, x - 6, y - 4, 6, 2); p.R(KEY.s, x - 5, y - 6, 5, 1);
      p.pic(CR.slice(0, 6), KEY, x, y - 8 - (going && Math.floor(now * 8) % 2 ? 1 : 0)); if (going) { p.R("#d8362f", x - 10, y - 6, 6, 1); for (var i = 0; i < 4; i++) p.R("#d8362f", x - 12 - i, y - 6 - (Math.floor(now * 11) + i) % 2, 1, 1); }
    }
    var land = Land(host, {
      seed: 5, rest: WAIT + DOWN + .3, start: 0, at: .8,
      make: function (p) {
        var g = p.g0 = p.h - 15, x, top = p.top = [], drop = p.drop = p.wide ? Math.min(74, g * .56) : 56, end = p.end = Math.round(p.w * (p.wide ? .9 : .84));
        for (x = 0; x < p.w; x++) top.push(Math.round(g - 4 - (lerpAt(v, (x - 14) / (end - 14)) - lo) / (hi - lo) * drop));
        back = Pen(canvas(p.w, p.h)); back.grad(["#0b132b", "#0f1c42", "#173061", "#27508a", "#3f74ad"], 0, g); S = starfield(p, p.wide ? 120 : 50, g * .5, "#a9c4ee");
        far = Pen(canvas(p.w + 60, p.h)); var ft = [], tri = function (x, n) { return 1 - Math.abs((x % n) / n * 2 - 1); };
        for (x = 0; x < p.w + 60; x++) ft.push(Math.round(lerp(g - drop * .55, g - 4, x / (p.w + 60)) - 8 - tri(x, 46) * 22 - tri(x + 13, 21) * 9 - tri(x, 7) * 2)); far.ridge(ft, ["#2c5288", "#254679"], "#4f7db4", g);
        p.fg = Pen(canvas(p.w, p.h)); var f = p.fg, rr = p.rnd;
        for (x = 24; x < end - 26; x += p.wide ? 13 : 11) if (rr() < .72) { var tx = x + Math.round(rr() * 4); pine(f, tx, top[tx] + 2, 9 + Math.floor(rr() * 6), "#173a4e", "#122e42", "#c9dcf7"); }
        f.ridge(top, ["#dbe7fb", "#4a6aa6", "#304c86", "#27407a", "#223a70"], "#ffffff", g + 2);
        f.R("#f3f8ff", 0, g, p.w, 1); f.R("#cfdef7", 0, g + 1, p.w, 1); f.grad(["#a9c0e8", "#4f6eab", "#22386c", "#0e1a3a", "#0d1836"], g + 2, p.h);
        // the lift: a mast at the foot, one at the top, the rope over the trees
        p.x0 = 12; p.lift = function (k) { var x = lerp(end - 22, p.x0 + 12, k), a = top[end - 22] - 33, b = top[p.x0 + 12] - 27; return [x, lerp(a, b, k) + 5 * Math.sin(k * Math.PI)]; };
        p.span = end - 34 - p.x0; [0, .5, 1].forEach(function (k) { var q = p.lift(k), xx = Math.round(q[0]); f.R("#93a7d6", xx, q[1], 1, top[clamp(xx, 0, p.w - 1)] - q[1] + 1); f.R("#c9dcf7", xx - 2, q[1], 5, 1); });
        for (x = 0; x <= p.span; x++) { var q3 = p.lift(x / p.span); f.R("#5f7cb8", q3[0], q3[1], 1, 1); }
        flakes = []; for (x = 0; x < (p.wide ? 90 : 42); x++) flakes.push([rr() * p.w, rr(), 6 + rr() * 7, rr() < .3 ? 2 : 1, rr() * 6]);
      },
      frame: function (p, T, now) {
        var t = mod(T, ALL), g = p.g0, top = p.top, end = p.end, i, chairs = Math.max(2, Math.round(p.span / 62)), moving = now || 0;
        function Y(x) { return top[clamp(Math.round(x), 0, p.w - 1)]; }
        var go = clamp((t - WAIT) / DOWN, 0, 1), k = go * go * (3 - 2 * go) * .55 + go * .45, x = p.x0 + 6 + (end - 14 - p.x0) * k, up = clamp((t - WAIT - DOWN - YAY) / UP, 0, 1), phase = t < WAIT + DOWN ? 0 : t < WAIT + DOWN + YAY ? 1 : t < WAIT + DOWN + YAY + UP ? 2 : 3;
        p.g.drawImage(back.cv, 0, 0); stars(p, S, now); shooting(p, now, 14);
        p.g.drawImage(far.cv, -Math.round(phase < 2 ? k * 40 : phase === 2 ? 40 * (1 - up) : 0) - 8, 0);
        p.g.drawImage(p.fg.cv, 0, 0);
        // chairs on the rope, always moving; the pair's own chair leaves the foot of the lift when they get on
        var clock = phase === 2 ? up : mod(moving / UP, 1);
        for (i = 0; i < chairs; i++) { var ck = mod(clock + i / chairs, 1), q = p.lift(ck), mine = phase === 2 && i === 0; var qx = Math.round(q[0]), qy = Math.round(q[1]); p.R("#93a7d6", qx, qy, 1, mine ? 5 : 8); if (!mine) { p.R("#d8362f", qx - 4, qy + 8, 9, 2); p.R("#d8362f", qx - 4, qy + 12, 9, 1); p.R("#93a7d6", qx - 4, qy + 10, 1, 2); p.R("#93a7d6", qx + 4, qy + 10, 1, 2); } else { p.R("#93a7d6", qx - 8, qy + 5, 17, 1); p.R("#93a7d6", qx - 8, qy + 5, 1, 11); p.R("#93a7d6", qx + 8, qy + 5, 1, 11); p.R("#d8362f", qx - 8, qy + 16, 17, 1); }
          if (mine) { p.pic(AL.slice(0, 9), KEY, qx - 7, qy + 6); p.pic(CR, KEY, qx - 1, qy + 8); p.R(KEY.p, qx - 6, qy + 16, 1, 3); p.R(KEY.p, qx - 3, qy + 16, 1, 3); } }
        // the finish: two poles and a chequered banner
        var fx = end - 3, fy = Y(end); for (i = 0; i < 9; i++) for (var j = 0; j < 5; j++) p.R(((i >> 1) + (j >> 1)) % 2 ? "#0b132b" : "#ffffff", fx + 1 + i, fy - 17 + j + (Math.floor(moving * 4 + i / 3) % 2), 1, 1); p.R("#e9ece6", fx, fy - 18, 1, 19);
        if (phase === 0) {
          var air = Y(x - 5) < Y(x) - 4 ? 2 : 0; sled(p, Math.round(x), Y(x) - air, moving, Y(x + 7) > Y(x), go > 0 && go < 1);
          if (go > 0 && go < 1) for (i = 0; i < 10; i++) p.R("#ffffff", x - 13 - i * 1.7 - mod(moving * 22 + i * 3, 5), Y(x - 13 - i) - mod(moving * 16 + i * 5, 6), i % 3 ? 1 : 2, 1);
        } else if (phase === 1) {
          var h = Math.floor((t - WAIT - DOWN) * 5) % 2, bx = Math.round(x); sled(p, bx - 0, Y(bx), 0, 0, 0);
          for (i = 0; i < 26; i++) { var a = i * 2.4, d = (t - WAIT - DOWN) / YAY; p.R(["#ffd166", "#57d3f0", "#ff5fa2", "#a5e08c"][i % 4], bx + Math.cos(a) * (6 + 26 * Math.sqrt(d)) * (.4 + mod(i * .37, .6)), Y(bx) - 14 - 22 * Math.sin(Math.min(1, d * 1.3) * Math.PI) * (.4 + mod(i * .53, .6)) + d * 10, 1, 1); }
          if (h) { p.R(KEY.s, bx - 11, Y(bx) - 11, 1, 4); p.R(KEY.s, bx - 3, Y(bx) - 11, 1, 4); }
        } else if (phase === 3) { sled(p, p.x0 + 6, Y(p.x0 + 6), moving, false, false); }
        if (now) flakes.forEach(function (f) { var q = mod(now / f[2] + f[1], 1), X = mod(f[0] + 5 * Math.sin(q * 7 + f[4]) - now * 2, p.w); if (p.clear(X, q * g)) p.R("#e8f1ff", X, q * g, f[3], f[3]); });
        // the weight goes down with the sled, and stays at the finish until they are back at the top
        var fin = phase === 1 || phase === 2, tx = phase === 3 ? p.x0 + 6 : fin ? end - 8 : x, s = phase === 3 || k === 0 ? raw[0].toFixed(1) : fin ? raw[raw.length - 1].toFixed(1) : raw[clamp(Math.round((x - 14) / (end - 14) * (raw.length - 1)), 0, raw.length - 1)].toFixed(1);
        if (s !== last) { tag.innerHTML = "<b>" + s + "</b> lb"; last = s; }
        tag.style.transform = "translate(" + Math.round(clamp(tx * p.c, 52, p.px - 54)) + "px," + Math.round((Y(tx) - (fin ? 21 : 13)) * p.c - (p.h * p.c - host.clientHeight)) + "px) translate(-50%,-100%)";
      }
    });
    function again() { land.T = WAIT * .6; land.draw(); }
    host.addEventListener("click", again);
  })();

  // ====================================================================================================================
  // the end: the resort's own banner as an 8-bit game would have had it. A volcano, a sun, a palm, the sea and the sand,
  // each one plain shape in two flat colours, and nothing else ("it is trying to do the same level of detail as the main
  // page, which won't work"); and Alex and the crab on the sand. Do not add to it.
  // Things answer a press: the volcano, the sun, the palm, the statue, the water, the sand
  // ====================================================================================================================
  (function () {
    var host = document.getElementById("dawn"); if (!host) return;
    var SKY = [["#24548c", "#0b1430"], ["#7a5f9e", "#141f4c"], ["#d9748c", "#1f2f6b"], ["#ffc48c", "#2f4488"]], SEA = ["#2f74b4", "#1c3478"], NEAR = ["#55a6dc", "#3a5cb4"], SAND = ["#f2d29a", "#6a70a4"], WET = ["#d3a56c", "#4c5186"];
    var base, level = -1, S, land, night = 0, dark = false, tide = 0, blow = -99, dol = [], nuts = [], hot = {}, statue = null;
    var A = { x: 0, y: 0 }, C = { x: 0, y: 0 }, cur = null, turn = 0, ready = false, pend = null;
    var DOLPHIN = ["......##.......", "....######.....", "..##########...", ".####wwww####..", "###.......####.", "............##.", "...........##.."];
    var TIKI = ["..rrrrrrrrr..", "..rrrrrrrrr..", "wwwwwwwwwwwww", "wwwwwwwwwwwww", "wwkkkwwwkkkww", "wwkkkwwwkkkww", "wwkkkwwwkkkww", "wwwwwwwwwwwww", "wwwwwwwwwwwww", "wwkkkkkkkkkww", "wwkpkpkpkpkww", "wwkkkkkkkkkww", "wwwwwwwwwwwww", "wwwwwwwwwwwww"];
    var CROWN = ["........LLLL.....", "......LLGGGGLL...", "....LLGGGGGGGGL.L", "...LGGGG..GGGGGGL", "..LGGG......GGGGG", "..GG..LLLLLLGGGGG", "..G.LLGGGGGGGGGGG", "...LGGGG..GGGGGGG", "...GGG......GG.GG", "...GG......GGG...", "...G......GGG....", "..........GG.....", "..........G......"];   // the left half; the right is its mirror
    var TK = { r: "#d8362f", w: "#a8713d", k: "#1a1430", p: "#f8f6ef" };
    function n0(a, b) { return mix(a, b, Math.round(night * 4) / 4); }
    function hue(c) { return n0(c[0], c[1]); }

    function paint(p, n) {                                   // all that changes only with the hour
      var q = base, y, hz = p.hz, tb = Math.min(hz - 16, p.no.length ? Math.max.apply(null, p.no.map(function (z) { return z[3]; })) + 2 : hz * .5), V = p.vol, n4 = V.h / 4;
      function c(a) { return mix(a[0], a[1], n); }
      SKY.forEach(function (b, i) { q.R(c(b), 0, i ? lerp(tb, hz, (i - 1) / 3) : 0, p.w, hz); });
      q.R(c(SEA), 0, hz, p.w, p.h);
      for (y = 0; y < n4; y++) { var half = V.r + y * V.s; q.R(c(["#43305f", "#0f1838"]), V.x - half, hz - V.h + y * 4, half * 2, 4); q.R(c(["#74507c", "#1b2856"]), V.x + V.r - 1, hz - V.h + y * 4, half - V.r + 1, 4); }
      q.R(c(SAND), 0, p.sh, p.w, p.h); q.R(c(WET), 0, p.h - 4, p.w, 4);
    }
    function palm(p, P) {                                    // a trunk in five blocks and a crown in two greens
      var jolt = P.hit > land.T - .6 ? Math.round(Math.sin((land.T - P.hit) * 40) * 1.4) : 0, i, j, n = 6, step = P.h / n, cx = P.x - 9 + jolt, cy = P.y - P.h, g = n0("#2f8a57", "#17405a"), l = n0("#63bf6a", "#2a6474"), b = n0("#8a5a34", "#2c3262"), d = n0("#6b4226", "#20264e");
      for (i = 0; i < n; i++) { var k = i / (n - 1), x = Math.round(P.x - 9 * k * k + jolt * k), y = Math.round(P.y - (i + 1) * step); p.R(b, x - 2, y, 5, Math.ceil(step)); p.R(d, x - 2, y, 5, 1); }
      CROWN.forEach(function (r, j) { for (i = 0; i < 17; i++) if (r[i] !== ".") { var col = r[i] === "L" ? l : g; p.R(col, cx - 16 + i, cy - 7 + j, 1, 1); if (i < 16) p.R(col, cx + 16 - i, cy - 7 + j, 1, 1); } });
      [[-4, 1], [2, 1], [-1, 3]].forEach(function (c, i) { if (i < P.nuts) p.R(n0("#5c3517", "#141a3c"), cx + c[0], cy + c[1], 3, 3); });
      P.top = [P.x - 9, cy + 5];
    }
    function nut(p, x, y) { x = Math.round(x); y = Math.round(y); p.R("#74491f", x - 3, y - 5, 7, 5); p.R("#74491f", x - 2, y - 6, 5, 7); p.R("#a8713d", x - 2, y - 5, 2, 2); }
    function tiki(p, x, y) { p.pic(TIKI, TK, Math.round(x) - 6, Math.round(y) - TIKI.length); }

    // ---------- the two of them ----------
    function alex(p, kind, x, y, flip) { mirror(p, alexStand(kind), x, y, 15, flip); }
    function mirror(p, s, x, y, w, flip) { if (!flip) return put(p, s, x, y); p.g.save(); p.g.translate(Math.round(x) * 2 + w, 0); p.g.scale(-1, 1); put(p, s, Math.round(x), y); p.g.restore(); }
    function stand(p, kind, up) { alex(p, kind, A.x, p.G - 36 - (up || 0)); }
    function claw(p, legs, face, l, r, up) { put(p, crab(legs, face, l, r), C.x, p.G - 13 - legs - (up || 0)); }
    function board(p, x, y) { p.R("#f8f6ef", x - 3, y, 29, 2); p.R("#57d3f0", x - 1, y, 25, 1); p.R("#d8362f", x + 10, y, 3, 2); p.R("#f8f6ef", x + 25, y - 1, 3, 2); }
    var ACTS = {
      // the crab takes a board out on the near wave and Alex runs it home along the sand
      surf: { d: 8.4, at: function (p) { return [p.a0, p.a0 + 24]; }, play: function (p, t, now) {
        var a0 = p.a0, end = p.wide ? p.w * .8 - 24 : p.w - 27, k = clamp((t - 1.2) / 5, 0, 1), e = k * .75 + ease(k) * .25, x = lerp(a0 + 24, end, e), wy = p.sh - 1 + Math.round(1.5 * Math.sin(t * 4));
        C.x = x; A.x = lerp(a0, end - 26, clamp((t - 1.6) / 5, 0, 1));
        if (t < .7) { stand(p, "rghip/apart"); claw(p, 4, "happy", "high", "down"); board(p, C.x, p.G - 23); }
        else if (t < 1.2) { var j = (t - .7) / .5; stand(p, "rghip/apart"); put(p, crab(4, "r", "vee", "vee"), C.x, lerp(p.G - 17, wy - 17, j) - 13 * Math.sin(j * Math.PI)); }
        else if (t < 6.2) {
          for (var i = 0; i < 14; i++) p.R(i % 3 ? "#ffffff" : "#9fdcf0", x - 5 - i * 1.6 - mod((now || 0) * 20 + i * 5, 5), wy - mod((now || 0) * 18 + i * 4, 9) * (1 - i / 16), i % 2 ? 1 : 2, 1);
          board(p, x, wy); put(p, crab(3, k > .55 ? "happy" : "r", Math.floor(t * 3) % 2 ? "vee" : "out", Math.floor(t * 3) % 2 ? "out" : "vee"), x, wy - 16); p.R("#ffffff", x + 27, wy + 1, 4, 1);
          if (t > 1.6) put(p, alexRun(Math.floor(t * 8.4) % 4), A.x, p.G - 36 - (Math.floor(t * 8.4) % 2 ? 0 : 2)); else stand(p, "rgdown/cheer1");
        } else if (t < 6.8) { var q = (t - 6.2) / .6; stand(p, "rgdown/down"); put(p, crab(4, "happy", "vee", "vee"), C.x, lerp(wy - 17, p.G - 17, q) - 15 * Math.sin(q * Math.PI)); }
        else { var h = Math.round(11 * Math.abs(Math.sin((t - 6.8) * 4))); stand(p, "rgdown/palm"); claw(p, 4, "happy", h > 7 ? "high" : "vee", "vee", h); if (h > 7) p.R("#ffffff", A.x + 24, p.G - 32, 3, 1); }
      } },
      // the statue goes overhead, and the crab goes on top of the statue
      statue: { d: 8.2, at: function (p) { return [p.stat - 7, p.stat + 12]; }, play: function (p, t, now) {
        var J = now && Math.floor(now * 14) % 2, x = p.stat, y = p.G, sq = 0, arm = "", str = false, H = TIKI.length, over = p.G - 36 - 2; A.x = x - 7; C.x = x + 12; statue = null;
        if (t < 1) { put(p, alexSquat(8, "", false), A.x, p.G - 28); tiki(p, x, y); hands(p, x, y, 0); claw(p, 4, "l", "down", "down"); }
        else if (t < 2.4) { var k = ease((t - 1) / 1.2); str = true; sq = Math.round(8 * (1 - k)); y = lerp(p.G, p.G - 15, k); put(p, alexSquat(sq, "", true), A.x + J, p.G - 36 + sq); tiki(p, x + J, y); hands(p, x + J, y, 0); claw(p, 4, "l", J ? "up" : "vee", J ? "vee" : "up"); }
        else if (t < 3.4) { var k2 = ease((t - 2.4) / .8); y = lerp(p.G - 15, over, k2); sq = Math.round(5 * Math.sin(k2 * Math.PI)); put(p, alexSquat(sq, k2 > .5 ? "lock" : "rack", true), A.x + J, p.G - 36 + sq); tiki(p, x + J, y + sq); claw(p, 4, "up", J ? "up" : "vee", J ? "vee" : "up"); }
        else {
          var up = clamp((t - 3.8) / .7, 0, 1), dn = clamp((t - 6.7) / .5, 0, 1), top = over - H, wob = up === 1 && !dn ? Math.round(1.3 * Math.sin(t * 7)) : 0, low = ease(clamp((t - 7.2) / .7, 0, 1));
          y = lerp(over, p.G, low);
          if (low < .15) put(p, up === 1 && !dn ? alexSquat(0, "lock", Math.floor(t * 2) % 2) : sprite("lockg", function () { return K.alexBody(0, 0) + K.alexEyes(0, 0, "f") + K.alexMouth(0, 0, true) + K.alexArm(-1, 0, 0, "lock") + K.alexArm(1, 0, 0, "lock"); }), A.x + wob, p.G - 36); else { put(p, alexSquat(Math.round(8 * low), "", false), A.x, p.G - 36 + Math.round(8 * low)); }
          tiki(p, x + wob, y); if (low >= .15) hands(p, x, y, 0);
          if (!up) claw(p, 2, "up", "down", "down"); else if (!dn) { var jx = lerp(x + 12, x - 11, ease(up)), jy = lerp(p.G - 17, top - 17, up) - 14 * Math.sin(up * Math.PI); put(p, crab(4, up === 1 ? "happy" : "up", "vee", "vee"), jx + wob, jy); if (up === 1) [[-16, 4], [16, 0], [-12, -9]].forEach(function (s, i) { if (Math.floor(t * 4) % 3 !== i) { p.R("#ffd166", x + s[0] + 1, top - 12 + s[1], 1, 3); p.R("#ffd166", x + s[0], top - 11 + s[1], 3, 1); } }); }
          else { put(p, crab(4, "happy", "vee", "vee"), lerp(x - 11, x + 12, dn), lerp(top - 17, p.G - 17, dn * dn) - 5 * Math.sin(dn * Math.PI)); }
        }
      } },
      // three knocks on the palm. Alex is under it
      coconut: { d: 7.6, at: function (p) { return [p.palm.top[0] - 44, p.palm.x - 27]; }, play: function (p, t, now) {
        var P = p.palm, ax = P.top[0] - 40, bump = t < 2.4 ? Math.max(0, Math.sin(t * Math.PI / .8 * 1)) : 0; A.x = ax; C.x = P.x - 31 + bump * 7;
        if (t < 2.4) { if (Math.floor(t / .8) !== P.k && t % .8 > .38) { P.k = Math.floor(t / .8); P.hit = land.T; } stand(p, t > 1.4 ? "rgcheer1/cheer1" : "r-hip/hip"); claw(p, 4, bump > .6 ? "shut" : "r", "out", "out"); }
        else if (t < 3.2) { P.k = -1; P.nuts = 2; var k = (t - 2.4) / .8; stand(p, "rgcheer1/cheer1"); claw(p, 4, "up", "down", "down"); nut(p, lerp(P.top[0], ax + 7, k), lerp(P.top[1], p.G - 37, k * k) - 7 * Math.sin(k * Math.PI)); }
        else if (t < 6.6) { var r = Math.sin((t - 3.2) * 3.7), up = r > 0, s = up ? 0 : 5; put(p, up ? sprite("lockg", function () { return K.alexBody(0, 0) + K.alexEyes(0, 0, "f") + K.alexMouth(0, 0, true) + K.alexArm(-1, 0, 0, "lock") + K.alexArm(1, 0, 0, "lock"); }) : alexSquat(s, "rack", true), ax, p.G - 36 + s); p.R("#74491f", ax - 5, p.G - 40 + s + (up ? 0 : 3), 25, 1); nut(p, ax - 4, p.G - 37 + s + (up ? 0 : 3)); nut(p, ax + 18, p.G - 37 + s + (up ? 0 : 3)); claw(p, 4, "l", up ? "up" : "down", up ? "up" : "down"); }
        else { P.nuts = 3; stand(p, "rghip/palm"); claw(p, 4, "happy", "high", "down"); var o = (t - 6.6); nut(p, ax - 6 - o * 24, p.G + 1 - Math.abs(Math.sin(o * 7)) * 6 * (1 - o * .8)); }
      } },
      // the crab builds the mountain in sand. Then the tide comes in
      castle: { d: 10, at: function (p) { return [p.w * (p.wide ? .52 : .26), p.w * (p.wide ? .52 : .26) + 40]; }, play: function (p, t, now) {
        var bx = Math.round(p.w * (p.wide ? .52 : .26)), sx = bx + 30, k = t < 4.4 ? Math.min(3, Math.floor(t / 1.2) + 1) : 3, w = clamp((t - 4.8) / .8, 0, 1) - clamp((t - 7) / 1.4, 0, 1), gone = t > 5.7; tide = 19 * ease(w); A.x = bx; C.x = bx + 40;
        var sand = n0("#d9b174", "#6a6f9c"), shade = n0("#a87d48", "#474c78"), hh = gone ? 2 : k * 5; for (var i = 0; i < hh; i++) { p.R(sand, sx - 2 - i * .7 - (gone ? 3 : 0), p.G - hh + i, 5 + i * 1.4 + (gone ? 6 : 0), 1); p.R(shade, sx - 2 - i * .7, p.G - hh + i, 2, 1); }
        if (!gone && k === 3) { p.R("#ff6a1a", sx - 1, p.G - 16, 3, 1); p.R("#d8362f", sx + 1, p.G - 21, 1, 5); p.R("#d8362f", sx + 2, p.G - 21, 4, 3); }
        if (t < 3.6) { stand(p, Math.floor(t / 1.2) % 2 ? "rghip/palm" : "r-hip/hip"); claw(p, Math.floor(t * 5) % 2 ? 4 : 3, "l", Math.floor(t * 5) % 2 ? "low" : "out", "down"); if (Math.floor(t * 5) % 2) { p.R(sand, C.x - 5, p.G - 7, 2, 1); p.R(sand, C.x - 8, p.G - 10, 1, 1); } }
        else if (t < 4.8) { stand(p, "rgdown/cheer1"); claw(p, 4, "happy", "vee", "vee"); }
        else {                                               // and he is not having wet feet
          var j = clamp((t - 4.8) / .6, 0, 1), d = clamp((t - 8.4) / .5, 0, 1), y0 = p.G - 17, y1 = p.G - 36 - 17, cxx = lerp(bx + 40, bx - 4, ease(j) - ease(d)), cyy = lerp(y0, y1, j - d) - 13 * Math.sin((d ? d : j) * Math.PI); C.x = cxx;
          stand(p, t > 6 && t < 8.4 ? "rghip/hip" : "f-down/down"); put(p, crab(4, t < 8.4 && t > 5.4 ? "l" : t > 8.9 ? "shut" : "up", j < 1 ? "vee" : "hip", j < 1 ? "vee" : "hip"), cxx, cyy);
        }
      } },
      cheer: { d: 1.8, play: function (p, t) { var h = Math.round(9 * Math.abs(Math.sin(t * 5))); alex(p, "fgcheer1/cheer1", A.x, p.G - 36 - h); claw(p, 4, "happy", "vee", "vee", Math.round(9 * Math.abs(Math.sin(t * 5 + 1)))); } },
      look: { d: 3.2, play: function (p, t, now) { alex(p, t < 2 ? "r-cheer2/cheer2" : "fghip/hip", A.x, p.G - 36, true); claw(p, t < 1.6 ? 1 : 4, t < 1.6 ? "shut" : "l", t < 1.6 ? "up" : "down", t < 1.6 ? "up" : "down"); } }
    };
    function hands(p, x, y) { var sh = "#f0c5a0"; p.line(sh, x - 9, y - 13, x - 7, y - 7, 2); p.line(sh, x + 8, y - 13, x + 6, y - 7, 2); p.R(sh, x - 8, y - 6, 4, 2); p.R(sh, x + 5, y - 6, 4, 2); }
    var LOOP = ["surf", "statue", "coconut", "castle"];
    function begin(p, name, spot) {                          // they run to where it starts, then do it
      var to = spot || (ACTS[name].at ? ACTS[name].at(p) : [A.x, C.x]); tide = 0; p.palm.nuts = 3; p.palm.k = -1;
      var far = Math.max(Math.abs(to[0] - A.x), Math.abs(to[1] - C.x)), d = far < 3 ? 0 : clamp(far / 52, .45, 3.4); cur = { name: name, t0: land.T, run: d, a: A.x, c: C.x, to: to };
    }
    function pair(p, now) {
      var t = land.T - cur.t0;
      if (t < cur.run) { var k = t / cur.run, n = Math.floor(land.T * 8.4), la = cur.to[0] < cur.a, lc = cur.to[1] < cur.c; A.x = lerp(cur.a, cur.to[0], k); C.x = lerp(cur.c, cur.to[1], k);
        mirror(p, Math.abs(cur.to[0] - cur.a) < 2 ? alexStand("f-down/down") : alexRun(n % 4), A.x, p.G - 36 - (n % 2 ? 0 : 2), 15, la); mirror(p, Math.abs(cur.to[1] - cur.c) < 2 ? crab(4, "", "down", "down") : crabRun((n + 1) % 4), C.x, p.G - 17, 23, lc); return; }
      t -= cur.run; var act = ACTS[cur.name]; act.play(p, Math.min(t, act.d - .01), now);
      if (t >= act.d) { tide = 0; if (pend) { var q = pend; pend = null; begin(p, q); } else { if (LOOP.indexOf(cur.name) >= 0) turn = LOOP.indexOf(cur.name) + 1; begin(p, LOOP[turn % LOOP.length]); } }
    }
    function erupt(p, now) {
      var t = land.T - blow, V = p.vol, top = p.hz - V.h, i; if (t < 0 || t > 5) return 0;
      for (i = 0; i < 10; i++) { var u = t - i * .24; if (u < 0 || u > 1.6) continue; var y = top - 32 * u * (.6 + mod(i * .37, .5)) + 32 * u * u; if (y < p.hz - 2) p.R(i % 2 ? "#ffd166" : "#ff6a1a", V.x - 1 + (mod(i * .618, 1) - .5) * 30 * u, y, 3, 3); }
      for (i = 0; i < V.h / 4 - 1; i++) if (t > .4 + i * .3 && t < 4 + i * .15) p.R("#ff6a1a", V.x - 2 - i * Math.max(1, V.s - 2), top + i * 4, 4, 4);
      return t < 1.6 && !CALM ? Math.floor(t * 20) % 2 : 0;
    }
    land = Land(host, {
      seed: 3, start: 0, rest: 5, at: .8, cell: function (w) { return w < 760 ? 4 : w < 1100 ? 5 : 6; },
      make: function (p) {
        var w = p.w, wide = p.px >= 761; p.wide = wide; p.G = p.h - 8; p.sh = p.G - 9; p.hz = p.sh - (wide ? 26 : 25);
        p.vol = wide ? { x: Math.round(w * .3), r: 5, s: 5, h: 28 } : { x: Math.round(w * .21), r: 4, s: 4, h: 20 }; p.vol.w = p.vol.r + p.vol.s * (p.vol.h / 4 - 1);
        p.sun = { x: Math.round(w * (wide ? .55 : .53)), y: p.hz - (wide ? 14 : 15), r: wide ? 9 : 7 }; p.stat = wide ? Math.round(w * .1) : 16; p.a0 = wide ? Math.round(w * .18) : 21;
        p.palm = { x: wide ? Math.round(w * .9) : w - 8, y: p.G - 3, h: wide ? 42 : 48, nuts: 3, hit: -9, k: -1 }; p.palm.top = [p.palm.x - 9, p.palm.y - p.palm.h + 5];
        base = Pen(canvas(w, p.h)); level = -1; S = starfield(p, wide ? 34 : 16, p.hz * .8, "#a9b4ee"); S = S.filter(function (s) { return !(s[1] > p.hz - p.vol.h - 3 && Math.abs(s[0] - p.vol.x) < p.vol.w + 2) && !(s[1] > p.palm.y - p.palm.h - 10 && Math.abs(s[0] - p.palm.top[0]) < 19) && !(Math.abs(s[0] - p.sun.x) < 12 && Math.abs(s[1] - p.sun.y) < 12); });
        A.x = p.a0; C.x = p.a0 + 24; cur = null; places(p); ready = p;
      },
      frame: function (p, T, now) {
        if (!land) land = host.__land || { T: 0 }; if (CALM) land.T = T; if (!cur) begin(p, CALM ? "statue" : "surf");
        if (CALM) { cur.t0 = 0; cur.run = 0; }
        var tn = dark ? 1 : 0; night = CALM ? tn : night + clamp(tn - night, -.022, .022); var n = Math.round(night * 4); if (n !== level) { level = n; paint(p, n / 4); }
        var hz = p.hz, i, j, x, y, sn = p.sun, q = now || 3; p.g.drawImage(base.cv, 0, 0);
        if (night > .3) { stars(p, S, now, night * 1.2 - .2); }
        // the sun goes down into the lagoon, and the moon comes up out of it
        var sy = sn.y + night * (hz - sn.y + sn.r + 3) * 1.6, my = hz + sn.r + 4 - ease(night * 2 - 1) * (hz + sn.r + 4 - sn.y); p.g.save(); p.g.beginPath(); p.g.rect(0, 0, p.w, hz); p.g.clip();
        if (night < .7) p.disc(sn.x, sy, sn.r, "#fff0a8"); if (night > .5) { p.disc(sn.x, my, sn.r, "#f3f1d8"); p.R("#c9cbd6", sn.x - 4, my - 3, 4, 4); p.R("#c9cbd6", sn.x + 2, my + 2, 3, 3); }
        p.g.restore();
        // the mountain's mouth, always lit
        p.R(Math.floor(q * 2) % 3 ? "#ff6a1a" : "#ffd166", p.vol.x - p.vol.r, hz - p.vol.h, p.vol.r * 2, 2);
        var shake = erupt(p, now);
        // the road of light under the sun or the moon, in five bars
        for (i = 0; i < 5; i++) { y = hz + 2 + i * 4; if (y < p.sh - 5) p.R(n0("#ffdf9a", "#8fa3d9"), sn.x - sn.r + i + Math.round(1.5 * Math.sin(q * 1.4 + i * 2)), y, (sn.r - i) * 2 + 1, 2); }
        // whoever was called up out of the water
        dol = dol.filter(function (d) { return land.T - d.t < 1.7 && land.T >= d.t; }); dol.forEach(function (d) { var u = (land.T - d.t) / 1.5; if (u < 1) { var X = d.x + (u - .5) * 38 * d.dir, Y = d.y - Math.sin(u * Math.PI) * 19, tilt = u < .33 ? 0 : u < .66 ? 1 : 2; p.g.save(); p.g.beginPath(); p.g.rect(0, 0, p.w, d.y + 1); p.g.clip(); DOLPHIN.forEach(function (r, jj) { for (var ii = 0; ii < r.length; ii++) if (r[ii] !== ".") { var sl = tilt === 0 ? -(7 - ii) * -.6 : tilt === 2 ? (7 - ii) * -.6 : 0, dx = d.dir > 0 ? 14 - ii : ii; p.R(r[ii] === "w" ? "#c9dcf7" : "#1b3566", X - 7 + dx, Y - 4 + jj + sl, 1, 2); } }); p.g.restore(); } [[-19, 0], [19, 1.5]].forEach(function (e) { var s = land.T - d.t - e[1]; if (s < 0 || s > .5) return; for (var z = 0; z < 5; z++) p.R("#ffffff", d.x + e[0] * d.dir + (z - 2) * (2 + s * 7), d.y - Math.sin(s * 2 * Math.PI) * (7 - Math.abs(z - 2) * 2), 2, 2); }); });
        // one row of waves, and then the foam on the sand
        row(p.sh - 1, 0, p.w);
        function row(at, x0, x1) { for (x = Math.round(x0); x < x1; x++) { var ph = mod(x + Math.round(q * 5), 16), yy = at - (ph < 4 ? 0 : ph < 6 || ph > 13 ? 1 : 3); if (ph > 5 && ph < 14) yy = at - 3; p.R(hue(NEAR), x, yy, 1, p.sh + 2 - yy); if (ph > 5 && ph < 14) p.R("#f4fbff", x, yy, 1, 1); } }
        function surfing() { return cur.name === "surf" && land.T - cur.t0 - cur.run > 1.2 && land.T - cur.t0 - cur.run < 6.2; }
        function foam() { for (x = 0; x < p.w; x += 4) { var fy = p.sh + 2 + Math.round(tide * .8 + Math.sin(x / 11 + q * .7) + .8 * Math.sin(q * .9)); p.R(hue(NEAR), x, p.sh + 1, 4, Math.max(0, fy - p.sh - 1)); p.R("#f4fbff", x, fy, 4, 2); } }
        foam();
        // the palm, the statue where it stands, and the two of them
        palm(p, p.palm); statue = [p.stat, p.G - 2]; if (cur.name === "statue" && land.T - cur.t0 >= cur.run || CALM) statue = null; if (statue) tiki(p, statue[0], statue[1]);
        nuts = nuts.filter(function (d) { return land.T - d.t < 2.4 && land.T >= d.t; }); nuts.forEach(function (d) { var u = land.T - d.t, f = Math.sqrt(2 * (p.G - 1 - d.y) / 150); if (u < f) nut(p, d.x, d.y + 75 * u * u); else { u -= f; nut(p, d.x + d.dir * u * 16, p.G - Math.abs(Math.sin(u * 6)) * 9 * Math.max(0, 1 - u / 1.5)); } });
        pair(p, now); if (surfing()) row(p.sh + 1, C.x - 2, C.x + 27);
        if (tide > 8) p.R(hue(NEAR), 0, p.G - 2, p.w, 3);
        if (shake) p.g.drawImage(p.cv, 1, 0);
      }
    });
    // ---------- what answers a press: real buttons, so that a keyboard finds them too ----------
    function places(p) {
      if (!host.querySelector(".hot")) [["vol", "Set off the volcano", function (p) { blow = land.T; if (LOOP.indexOf(cur.name) < 0 || land.T - cur.t0 < cur.run) begin(p, "look", [A.x, C.x]); }], ["sun", "Bring on the night, or the evening back", function () { dark = !dark; }], ["palm", "Shake the palm", drop], ["stat", "Have the statue lifted", function (p) { if (cur.name !== "statue") begin(p, "statue"); }]].forEach(function (b) {
        var e = document.createElement("button"); e.type = "button"; e.className = "hot"; e.setAttribute("aria-label", b[1]); e.addEventListener("click", function (ev) { ev.stopPropagation(); b[2](ready); land.draw(); }); host.appendChild(e); hot[b[0]] = e; });
      function put(k, x, y, w, h) { var c = p.c, off = p.h * c - host.clientHeight, W = Math.max(44, w * c), H = Math.max(44, h * c), e = hot[k]; e.style.width = W + "px"; e.style.height = H + "px"; e.style.left = clamp(x * c - W / 2, 0, host.clientWidth - W) + "px"; e.style.top = y * c - off - H / 2 + "px"; }
      put("vol", p.vol.x, p.hz - p.vol.h / 2, p.vol.w * 1.4, p.vol.h); put("sun", p.sun.x, p.sun.y, 22, 20); put("palm", p.palm.top[0], p.palm.top[1] - 4, 32, 18); put("stat", p.stat, p.G - 11, 15, 20);
    }
    function drop(p) { var P = p.palm; P.hit = land.T; if (nuts.length < 4) nuts.push({ x: P.top[0], y: P.top[1], t: land.T + .15, dir: -1 }); }
    host.addEventListener("click", function (ev) {
      if (ev.target.closest("a, button") || !ready) return; var p = ready, b = host.getBoundingClientRect(), x = (ev.clientX - b.left) / p.c, y = (ev.clientY - b.top + p.h * p.c - b.height) / p.c;
      if (y > p.sh - 2) { x = clamp(x, 26, p.w - 26); begin(p, "cheer", [x - 21, x + 1]); } else if (y > p.hz) dol.push({ x: x, y: Math.min(y, p.sh - 9), t: land.T, dir: x < p.w / 2 ? 1 : -1 });
      land.draw();
    });
    land.act = function (name, t) { var p = ready; begin(p, name); cur.run = 0; cur.t0 = land.T - t; land.draw(); };
  })();
})();
