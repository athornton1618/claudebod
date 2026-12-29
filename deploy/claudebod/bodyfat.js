/* Body fat: Alex getting smaller, on a slider from Day 1 to the end of Phase 2 (#shrink).
   He is drawn big, in whole squares, and he is as wide as the pounds still to come off make him. A pound is a box, three
   squares by three. Slide, and the boxes pop off him one by one and land on a stack that lifts the crab: yellow for the
   pounds that are really gone, the plan's blue for the ones that are projected. The season behind them follows the date.
   Up to today every weight is the morning's own weigh-in, ups and downs and all. Past today it is Phase 2's line, eased from
   today's weight, and says "projected". The body fat is the estimate the chart below draws, for the same day.
   All of it comes from D.body (claudebod.js, section 7). For pictures: document.getElementById("shrink").__at(day). */
(function () {
  "use strict";
  var D = window.CLAUDEBOD, S = window.Scenery, box = document.getElementById("shrink"); if (!box) return;
  var Q = D && D.body; if (!Q || !S) { box.hidden = true; return; }
  function $(id) { return document.getElementById(id); }
  var CALM = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = S.clamp, ease = S.ease, lerp = S.lerp, mod = S.mod;
  var pic = $("shrinkPic"), cv = pic.querySelector("canvas"), bar = $("shrinkBar"), knob = bar.querySelector(".sh-knob"), read = pic.querySelector(".sh-read");
  var LAST = Q.end - Q.start, NOW = clamp(Q.today - Q.start, 0, LAST), LB0 = Math.round(Q.lb(Q.start)), N = clamp(LB0 - Math.round(Q.lb(Q.end)), 1, 70);
  function gone(n) { return clamp(LB0 - Math.round(Q.lb(Q.start + n)), 0, N); }
  var REAL = gone(NOW);

  // ---------- the colours ----------
  var C = { sky: "#232b5c", H: "#7d5535", h: "#664228", s: "#f0c5a0", S: "#d9a27c", b: "#664228", e: "#10142b", m: "#a8503f", w: "#ffffff", tee: "#4b8fd6", tee2: "#3a74b5", pa: "#8d949e", pa2: "#717885", sky2: "#5c6475", o: "#ef8532", sole: "#f3f6fd",
    box: "#ffd24d", box2: "#d99a26", soon: "#8cc4ff", soon2: "#5a93d6", white: "#f3f6fd" };
  // the hills, the ground and the trees through the year: [day of the year counted from September 1, hill, ground, its edge, leaves]
  var YEAR = [[0, "#2b6a5c", "#2f8a5a", "#59b37a", "#3a9a63"], [30, "#3f6350", "#5d8a4a", "#93b45c", "#c98a2e"], [52, "#6a4a42", "#8a6a3a", "#c79a4c", "#d8662c"], [82, "#3f3f63", "#4c5270", "#7a83a8", ""], [100, "#8fa3d6", "#dfe8fb", "#ffffff", ""], [172, "#8fa3d6", "#dfe8fb", "#ffffff", ""], [192, "#3a6f6a", "#4a9a68", "#8bd08f", "#e79ab8"], [212, "#2b7a5f", "#35a066", "#7fd49a", "#5cc487"]];
  function mix(a, b, k) { var o = "#", i; for (i = 1; i < 7; i += 2) o += ("0" + Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k)).toString(16)).slice(-2); return o; }
  function season(n) {
    var q = n + Q.sep, i = 1; while (i < YEAR.length - 1 && YEAR[i][0] < q) i++; var a = YEAR[i - 1], b = YEAR[i], k = clamp((q - a[0]) / (b[0] - a[0]), 0, 1);
    return { q: q, hill: mix(a[1], b[1], k), ground: mix(a[2], b[2], k), edge: mix(a[3], b[3], k), leaf: a[4] && b[4] ? mix(a[4], b[4], k) : k < .5 ? a[4] : b[4], snow: clamp(Math.min((q - 88) / 12, (186 - q) / 12), 0, 1) };
  }

  // ---------- Alex, 62 squares tall ----------
  var FACE = [".....HHHHHHH.....", "...HHHHHHHHHHH...", "..HHHHHHHHHHHHH..", "..HHHHHHHHHHHHHH.", "..HHHHHHHHssHHHH.", "..HHHHHssssssHHH.", "..HHssssssssssHH.", "..HsbbbsssbbbsH..", "..sssssssssssss..", ".SsssssssssssssS.", ".SsssssssssssssS.", "..sssssssssssss..", "..ssssssSSsssss..", "..sssssssssssss..", "...sssssssssss...", "....sssssssss....", ".....sssssss....."];
  var HALF = [7, 10, 11, 11, 11, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 8, 8, 8, 8, 8, 8];       // half his width, shoulder to hip, with nothing on him
  // and trained: wider at the shoulders and narrow at the waist. He gets there over the last half of the pounds ("He should
  // look skinnier and more fit with abs at the end")
  var LEAN = [7, 11, 12, 12, 12, 12, 12, 12, 11, 10, 9, 9, 8, 8, 7, 7, 6, 6, 6, 6, 7];
  function trim() { return clamp((.5 - load()) / .5, 0, 1); }
  // the weight on him: a round belly, widest a little under the middle, and what goes with it on the chest, the hips and the legs
  function belly(r) { return 12.5 * Math.exp(-Math.pow((r - 33.5) / (r < 33.5 ? 8.2 : 9), 2)); }
  // the boxes: which side of him each comes off, and at what height
  var BOX = (function () {
    var a = [], i; for (i = 0; i < N; i++) a.push({ i: i, p: 0, on: false, s: i % 2 ? 1 : -1, r: 24 + (i * 7) % 15 }); return a;
  })();
  var arm = [], P = null, A = { cx: 0, y: 0 }, ST = { x: 0 }, cur = 0, want = 0, day = NOW, T = 0, top = 0, joy = -9, blink = 0;
  function home(b) { var h = reach(b.r) - 1; return { x: b.s < 0 ? A.cx - h - 2 : A.cx + h, y: A.y + b.r }; }
  function slot(i) { return { x: ST.x + i % 8 * 4, y: P.gy - 3 - Math.floor(i / 8) * 4 }; }
  function brick(p, x, y, a, b) { p.R(a, x, y, 3, 2); p.R(b, x, y + 2, 3, 1); }
  function load() { return 1 - cur / N; }                         // how much of it is still on him, 1 to 0
  function reach(r) { r = clamp(r, 19, 39); r = Math.round(r); return Math.round(lerp(HALF[r - 19], LEAN[r - 19], trim()) + belly(r) * load()); }      // half his width on a row, counted from his crown
  function arms() {                                              // they hang from the shoulder and lie against whatever is there
    var r, at = 11; for (r = 0; r < 24; r++) { at = Math.min(at + .62, Math.max(11, reach(20 + r) - 1)); if (r > 17) at = Math.min(at, arm[17] + .4); arm[r] = at; }
    for (var n = 0; n < 3; n++) for (var was = arm[0], r2 = 1; r2 < 23; r2++) { var o = arm[r2]; arm[r2] = (was + o * 2 + arm[r2 + 1]) / 4; was = o; }      // one even curve, no loose squares
  }
  function alex(p) {
    var c = A.cx, y = A.y, f = load(), fat = Math.round(f * 2.3), fin = day >= LAST && cur >= N - .5, r, h, busy = T - joy < .5, fit = trim(), bare = f < .12, hip = 8 + Math.round(4 * f - fit), thick = Math.round(f * 1.4), leg = 8 + thick - Math.round(fit), CUT = "#bd8159";
    function pair(col, x, yy, w, hh) { p.R(col, c - x - w + 1, yy, w, hh); p.R(col, c + x, yy, w, hh); }                  // the same thing on both sides of him, x from his middle
    // jeans and shoes
    for (r = 40; r < 58; r++) { h = Math.round(lerp(hip, leg, clamp((r - 41) / 12, 0, 1))); p.R(C.pa, c - h, y + r, h * 2 + 1, 1); if (r > 45) p.R(C.sky2, c, y + r, 1, 1); }
    p.R(C.pa2, c, y + 43, 1, 3); pair(C.o, 1, y + 58, 10 + thick, 3); pair(C.sole, 1, y + 61, 10 + thick, 1);
    if (bare) {                                                  // the last of the pounds: the shirt comes off, and there are the abs
      for (r = 19; r < 40; r++) { h = reach(r); p.R(C.s, c - h, y + r, h * 2 + 1, 1); if (r > 27) pair(C.S, h, y + r, 1, 1); }
      pair(C.S, 2, y + 21, 6, 1); pair(CUT, 1, y + 28, 7, 1); pair(CUT, 8, y + 26, 1, 2); p.R(CUT, c, y + 23, 1, 16);      // collarbones, chest, and the line down the middle
      [31, 34, 37].forEach(function (q) { pair(CUT, 1, y + q, 4, 1); }); pair(C.S, 5, y + 30, 1, 8); p.R("#4a3020", c - hip, y + 40, hip * 2 + 1, 2); p.R("#dfe6fb", c - 1, y + 40, 3, 2);
    } else {                                                     // the tee, down over the belly
      for (r = 19; r < 40; r++) { h = reach(r); p.R(C.tee, c - h, y + r, h * 2 + 1, 1); }
      if (f > .08) { h = reach(39); p.R(C.tee, c - h + 1, y + 40, h * 2 - 1, 1); p.R(C.tee2, c - h + 2, y + 41, h * 2 - 3, 1); }
      p.R(C.S, c - 3, y + 19, 7, 1); p.R(C.S, c - 2, y + 20, 5, 1);
      if (f < .5) { p.R(C.tee2, c - 7, y + 27, 6, 1); p.R(C.tee2, c + 2, y + 27, 6, 1); }
    }
    // neck, and the face with what it carries
    p.R(C.S, c - 3 - (fat > 1 ? 1 : 0), y + 16, 7 + (fat > 1 ? 2 : 0), 3);
    if (fat) { p.R(C.s, c - 6 - fat, y + 11, 13 + fat * 2, 3); p.R(C.s, c - 5 - fat, y + 14, 11 + fat * 2, 2); p.R(C.s, c - 5, y + 16, 11, 1); }
    FACE.forEach(function (row, n) { for (var x = 0; x < 17; x++) if (C[row[x]]) p.R(C[row[x]], c - 8 + x, y + n, 1, 1); });
    var lk = busy || (T % 6 > 3.4 && T % 6 < 5) ? 1 : 0;
    if (fin) [-4, 2].forEach(function (x) { p.R(C.e, c + x, y + 9, 3, 1); p.R(C.e, c + x, y + 10, 1, 1); p.R(C.e, c + x + 2, y + 10, 1, 1); });
    else if (T % 4.3 < .13 && !CALM) [-4, 3].forEach(function (x) { p.R(C.e, c + x, y + 10, 2, 1); });
    else [-4, 3].forEach(function (x) { p.R(C.e, c + x + lk, y + 9, 2, 2); });
    p.R(C.m, c - 2, y + 14, 5, 1); if (f < .85) { p.R(C.m, c - 3, y + 13, 1, 1); p.R(C.m, c + 3, y + 13, 1, 1); if (fin || busy && f < .6) p.R(C.w, c - 2, y + 13, 5, 1); }
    // arms: flexed at the finish, and otherwise at his sides
    if (fin) {
      var up = Math.floor(T * 2.4) % 2; pair(C.s, 14, y + 20, 8, 5); pair(C.s, 15, y + 19 - up, 5, 2); pair(C.S, 15, y + 25, 6, 1); pair(C.s, 9, y + 20, 6, 6); pair(C.S, 12, y + 22, 1, 5); pair(CUT, 16, y + 24, 4, 1);
      pair(C.s, 18, y + 10, 4, 11); pair(C.s, 16, y + 6, 6, 5); pair(C.S, 16, y + 10, 3, 1); return;
    }
    for (r = 0; r < 24; r++) { h = Math.round(arm[r]); var skin = bare || r > 8, w = r === 0 ? 3 : r > 21 ? 4 : 5 + (skin ? 0 : thick); pair(skin ? C.s : C.tee, h, y + 20 + r, w, 1); pair(skin ? C.S : C.tee2, h, y + 20 + r, 1, 1); if (r === 8 && !bare) pair(C.tee2, h, y + 28, w, 1); }
  }

  // ---------- what is around him ----------
  function tree(p, x, s, h) {
    var y = P.gy; p.R("#5a3d2b", x, y - h, 2, h);
    if (s.leaf) { p.R(s.leaf, x - 5, y - h - 6, 12, 7); p.R(s.leaf, x - 3, y - h - 9, 8, 13); p.R(mix(s.leaf, "#10142b", .22), x - 5, y - h - 1, 12, 2); }
    else { p.R("#5a3d2b", x - 3, y - h - 2, 1, 3); p.R("#5a3d2b", x - 2, y - h + 1, 2, 1); p.R("#5a3d2b", x + 4, y - h - 4, 1, 4); p.R("#5a3d2b", x + 2, y - h, 2, 1); p.R("#5a3d2b", x, y - h - 5, 1, 5); if (s.snow > .5) { p.R(C.white, x - 3, y - h - 3, 1, 1); p.R(C.white, x + 4, y - h - 5, 1, 1); p.R(C.white, x, y - h - 6, 1, 1); p.R(C.white, x - 2, y - h, 2, 1); } }
  }
  function clear(x, y) { return x < P.words[0] || y > P.words[1]; }
  function draw() {
    if (!P) return; var p = P, w = p.w, s = season(day), i, x, k, q, y;
    p.R(C.sky, 0, 0, w, p.h);
    for (i = 0; i < w; i += 4) { k = 13 + 2 * Math.round(2.6 * Math.sin(i * .045 + 2.2) + 1.6 * Math.sin(i * .11)); p.R(s.hill, i, p.gy - k, 4, k); }
    P.trees.forEach(function (t) { tree(p, t[0], s, t[1]); });
    p.R(s.ground, 0, p.gy, w, p.h - p.gy); p.R(s.edge, 0, p.gy, w, 1); for (i = 3; i < w; i += 11) p.R(s.edge, i, p.gy + 2 + i % 3, 2, 1);
    // leaves come down in autumn, snow in winter
    if (s.q > 34 && s.q < 84) for (i = 0; i < w / 9; i++) { k = mod(T * (.11 + i % 3 * .03) + i * .37, 1); x = mod(i * 23.7 + Math.sin(T * 1.6 + i) * 4 + k * 10, w); if (clear(x + 2, k * p.gy)) p.R(i % 2 ? "#e07b2f" : "#d9a02f", x, k * p.gy, 2, 1); }
    if (s.snow > 0) for (i = 0; i < w / 4 * s.snow; i++) { k = mod(T * (.07 + i % 4 * .02) + i * .618, 1); x = mod(i * 17.3 + Math.sin(T + i) * 3, w); if (clear(x + 1, k * p.gy)) p.R("#c8d5f5", x, k * p.gy, 1, 1); }
    // the stack, the crab on it, and whatever is in the air
    BOX.forEach(function (b) { if (b.p >= 1) { q = slot(b.i); brick(p, q.x, q.y, b.i < REAL ? C.box : C.soon, b.i < REAL ? C.box2 : C.soon2); } });
    var fin = day >= LAST && cur >= N - .5, hop = T - joy < .3 ? Math.round(3 * Math.sin((T - joy) / .3 * Math.PI)) : 0, cy = p.gy - 17 - Math.round(top) - hop, beat = Math.floor(T * 2.4) % 2;
    S.put(p, S.crab(4, fin || T - joy < .5 ? "happy" : "l", fin ? (beat ? "vee" : "high") : T - joy < .5 ? "vee" : "down", fin ? (beat ? "vee" : "high") : T - joy < .5 ? "vee" : "down"), ST.x + 4, cy);
    alex(p);
    BOX.forEach(function (b) {
      if (!b.on || b.p >= 1) return; var a = home(b), z = slot(b.i), e = ease(b.p); x = lerp(a.x, z.x, e); y = lerp(a.y, z.y, e) - (16 + b.i % 5 * 3) * 4 * e * (1 - e) * .9;
      brick(p, Math.round(x), Math.round(y), b.p < .12 ? C.white : b.i < REAL ? C.box : C.soon, b.p < .12 ? C.white : b.i < REAL ? C.box2 : C.soon2);
    });
  }

  // ---------- the words ----------
  function put(el, s) { if (el.textContent !== s) el.textContent = s; }
  var eDay = $("shDay"), eLb = $("shLb"), eBf = $("shBf"), eOff = $("shOff"), sumEl = $("shSum"), told = -1;
  function words() {
    var n = Math.round(day), d = Q.start + n, soon = n > NOW, lb = Q.lb(d), off = Q.lb(Q.start) - lb, t = Q.tape(d);
    if (n === told) return; told = n;
    put(eDay, n === 0 ? "Day 1, " + Q.day(d) : n === NOW ? "Today, " + Q.day(d) : Q.day(d) + (soon ? ", projected" : "")); put(eLb, lb.toFixed(1)); put(eBf, Q.bf(d).toFixed(1) + "%");
    put(eOff, Math.abs(off) < .05 ? "a box is a pound" : off < 0 ? (-off).toFixed(1) + " lb on" : off.toFixed(1) + (soon ? " lb off by then" : " lb off")); read.classList.toggle("is-soon", soon);
    // the sum works the last tape there was on that day
    if (t) { put(sumEl.querySelector(".f-w"), t.waist.toFixed(1)); put(sumEl.querySelector(".f-n"), t.neck.toFixed(1)); put(sumEl.querySelector(".f-h"), String(Q.heightIn)); put(sumEl.querySelector(".f-a"), t.bf.toFixed(1)); put($("shTape"), "His tape on " + Q.day(t.d)); }
    knob.style.left = n / LAST * 100 + "%"; bar.setAttribute("aria-valuenow", n);
    bar.setAttribute("aria-valuetext", eDay.textContent + ": " + lb.toFixed(1) + " pounds, about " + eBf.textContent + " body fat");
  }

  // ---------- the clock ----------
  var on = false, raf = 0, last = 0, story = null, seen = false;
  function settle() { cur = want = gone(Math.round(day)); BOX.forEach(function (b) { b.on = b.i < cur; b.p = b.on ? 1 : 0; }); top = Math.ceil(cur / 8) * 4; arms(); words(); draw(); }
  function step(dt) {
    T += dt; if (story) { story.t += dt; var k = clamp((story.t - .8) / story.d, 0, 1); day = k * NOW; if (k >= 1) { day = NOW; story = null; } }
    want = gone(Math.round(day)); var gap = want - cur, v = (18 + Math.abs(gap) * 5) * dt; cur = Math.abs(gap) <= v ? want : cur + (gap > 0 ? v : -v);
    var n = Math.round(cur), landed = 0;
    BOX.forEach(function (b) { if (b.i < n) b.on = true; if (b.on) { var was = b.p; b.p = clamp(b.p + (b.i < n ? dt / .55 : -dt / .4), 0, 1); if (b.p >= 1) { landed++; if (was < 1) joy = Math.max(joy, T - joy > .45 ? T : joy); } if (b.p <= 0 && b.i >= n) b.on = false; } });
    top = lerp(top, Math.ceil(landed / 8) * 4, 1 - Math.exp(-dt * 14)); arms(); words();
  }
  function tick(t) { raf = 0; if (!on) return; var dt = Math.min((t - last) / 1000, .05); last = t; if (dt > 0) { step(dt); draw(); } raf = requestAnimationFrame(tick); }
  function wake() { if (on && !raf && !CALM) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function look() {
    var r = pic.getBoundingClientRect(), v = r.bottom > 0 && r.top < innerHeight; if (v !== on) { on = v; wake(); }
    if (!seen && v && !CALM && r.top < innerHeight * .6) { seen = true; day = 0; settle(); story = { t: 0, d: 5.5 }; }      // once, on arrival: Day 1 to today. The first touch takes over
  }

  // ---------- the slider ----------
  function go(n) { story = null; seen = true; box.classList.add("is-used"); day = clamp(Math.round(n), 0, LAST); if (Math.abs(day - NOW) === 1 && dragging) day = NOW; if (CALM) settle(); else words(); }
  var dragging = false, slack = 0, rail = bar.querySelector(".sh-rail");
  function at(e) { var r = rail.getBoundingClientRect(); return (e.clientX - r.left) / r.width * LAST; }
  bar.addEventListener("pointerdown", function (e) {
    if (e.button) return; dragging = true; var k = knob.getBoundingClientRect(), mid = k.left + k.width / 2; slack = Math.abs(e.clientX - mid) < 30 ? e.clientX - mid : 0;      // taken by the knob, it does not jump under the finger
    try { bar.setPointerCapture(e.pointerId); } catch (x) { } if (!slack) go(at(e)); else { story = null; box.classList.add("is-used"); } bar.focus({ preventScroll: true });
  });
  bar.addEventListener("pointermove", function (e) { if (dragging) go(at({ clientX: e.clientX - slack })); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { bar.addEventListener(n, function () { dragging = false; }); });
  bar.addEventListener("keydown", function (e) { var n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 14, PageDown: -14 }[e.key]; if (n) n += Math.round(day); else if (e.key === "Home") n = 0; else if (e.key === "End") n = LAST; else return; e.preventDefault(); go(n); });

  // ---------- setting up ----------
  function size() {
    var w = pic.clientWidth, h = pic.clientHeight; if (!w || !h) return; var c = w < 380 ? 3 : w < 700 ? 4 : w < 1000 ? 5 : 6, W = Math.ceil(w / c), H = Math.ceil(h / c);
    if (P && P.w === W && P.h === H && P.c === c) return; cv.width = W; cv.height = H; cv.style.width = W * c + "px"; cv.style.height = H * c + "px"; P = S.Pen(cv); P.c = c; P.gy = H - 5;
    var wide = W > 125; A.cx = wide ? Math.round(W * .27) : 28 + Math.max(0, Math.round((W - 101) / 4)); A.y = P.gy - 62; ST.x = wide ? Math.round(W * .5) - 8 : W - 38 - Math.max(0, Math.round((W - 101) / 4));
    P.trees = wide ? [[Math.round(W * .07), 15], [Math.round(W * .74), 12], [Math.round(W * .92), 17]] : [];
    read.style.left = (wide ? ST.x + 44 : ST.x - 3) * c + "px"; P.words = [Math.floor(read.offsetLeft / c) - 5, Math.ceil((read.offsetTop + read.offsetHeight) / c)]; settle();
  }
  bar.setAttribute("aria-valuemax", LAST); rail.style.setProperty("--now", NOW / LAST * 100 + "%");
  put($("shT0"), Q.day(Q.start)); put($("shT1"), Q.day(Q.start + NOW)); put($("shT2"), Q.day(Q.end)); $("shNow").style.left = NOW / LAST * 100 + "%"; $("shNow").hidden = NOW / LAST > .8 || NOW / LAST < .2;
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(pic); addEventListener("resize", size);
  addEventListener("scroll", look, { passive: true }); addEventListener("load", look); look();
  box.__at = function (n) { on = false; seen = true; story = null; day = n; settle(); };
})();
