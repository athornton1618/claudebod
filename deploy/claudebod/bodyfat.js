/* The bout (#bout, Body fat): Alex and the crab against the belly, a round fellow made of the fat itself, one square to the
   pound. One canvas in whole squares, drawn with the pen and the figures of scenery.js.
   Alex wears the tape: his middle, the inches on it, the percentage and the sum under the picture always say the same thing.
   It opens by playing the tapes back: every tape is a turn, with its date, and a tape that read higher is a turn he lost.
   Then it is the reader's move. Three moves, each a scene of its own: Walk (the floor runs and the fellow cannot keep up),
   Lift (Alex lifts him) and Shake (he drinks it). A move done twice running takes one square less; after every second move
   he finds a cookie, unless he has just had a shake. It ends at the forecast's 10%, and the squares left then are his to keep.
   Everything measured comes from D.bout (claudebod.js: the tapes, the forecast's last row) and is written with its date, in
   white. Everything the game makes up is written in the plan's blue and says "would be".
   For pictures of a moment: document.getElementById("bout").__bout has .skip(), .press(name), .run(seconds), .hold. */
(function () {
  "use strict";
  var D = window.CLAUDEBOD, S = window.Scenery, box = document.getElementById("bout"); if (!box) return;
  var Q = D && D.bout; if (!Q || !S || !Q.tapes.length) { box.hidden = true; return; }
  function $(id) { return document.getElementById(id); }
  var CALM = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = S.clamp, ease = S.ease, lerp = S.lerp, mod = S.mod;
  var pic = $("boutPic"), cv = pic.querySelector("canvas"), top = pic.querySelector(".bout-top"), set = [].slice.call(box.querySelectorAll("[data-move]"));
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function put(el, s) { if (el.textContent !== s) el.textContent = s; }

  // ---------- the numbers ----------
  var T = Q.tapes.map(function (t) { return { iso: t.date, day: Q.day(t.date), waist: t.waist, neck: t.neck, bf: t.bf, n: Math.round(t.lb * t.bf / 100) }; });
  var L = T.length - 1, now = T[L], goal = Q.goal, done = !goal || now.bf <= 10 || now.n - Math.round(goal.fat) < 1;
  // where a game starts and where it is won. Once a tape reads 10% there is nothing left to imagine: then the game is the
  // whole way again, from Day 1 to that tape
  var FROM = done ? T[0] : now, TO = done ? { bf: now.bf, n: Math.min(now.n, T[0].n - 1) } : { bf: 10, n: Math.round(goal.fat) }, NEED = FROM.n - TO.n;
  function pctOf(n) { return TO.bf + (FROM.bf - TO.bf) * (n - TO.n) / NEED; }
  var WEEKS = Math.max(1, Math.round((Date.parse(done ? now.iso : goal.iso) - Date.parse(FROM.iso)) / 6048e5));   // what the game's few moves are in real life
  var KH = 70.041 * Math.log(Q.heightIn) / Math.LN10;
  function waistFor(bf) { return now.neck + Math.pow(10, (bf - 36.76 + KH) / 86.010); }     // the tape that would read bf with the neck of the latest one
  var HIT = { walk: Math.max(1, Math.round(NEED / 5)) }; HIT.shake = HIT.walk; HIT.lift = Math.max(1, Math.round(NEED / 4.3));
  function worth(m, last) { return Math.max(1, HIT[m] - (m === last ? 1 : 0)); }
  function cookieAfter(turn, m) { return NEED >= 8 && turn % 2 === 0 && m !== "shake"; }

  // ---------- the colours ----------
  var C = { sky: "#232b5c", hill: "#1f4866", cloud: "#333e80", floor: "#121938", lip: "#8b9bd6", tick: "#4d5a96", slot: "#39447f", fat: "#ffd879", seam: "#f7c55f", side: "#e2a640", lit: "#ffeeb4", tape: "#ffe04a", edge: "#c99700", tee: "#4b86c2", tee2: "#3c70a5", keep: "#c9924a", foot: "#c9803a", ink: "#0b132b", white: "#f3f6fd", rose: "#e26d7c", teal: "#12b594", blue: "#7db4f5", bark: "#8a4f2b", bark2: "#4f2a18" };
  var ART = {
    shoe: [["ooo.........", "oooo........", "ooooow......", "ooooooowoo..", "oooooooooooo", "oooooooooooo", "wwwwwwwwwwww"], { o: "#ef8532", w: "#f3f6fd" }],
    bell: [[".kk.......kk.", "kkk.......kkk", "kkk.......kkk", "kkkmmmmmmmkkk", "kkkmmmmmmmkkk", "kkk.......kkk", "kkk.......kkk", ".kk.......kk."], { k: "#e9ece6", m: "#8b9bd6" }],
    jug: [["...tt...", ".tttttt.", ".tttttt.", "wwwwwwww", "wrrrrrrw", "wrrrrrrw", "wrrrrrrw", "wrrrrrrw", "wrrrrrrw", ".wwwwww."], { t: "#3987e5", w: "#f3f6fd", r: "#b07a48" }],
    cookie: [[".bbbb.", "bbbkbb", "bkbbbb", "bbbbkb", "bbkbbb", ".bbbb."], { b: "#c98546", k: "#4f2a18" }]
  };
  function turned(rows) { var o = [], x, y; for (x = 0; x < rows[0].length; x++) { o.push(""); for (y = rows.length - 1; y >= 0; y--) o[x] += rows[y][x]; } return o; }
  function art(p, name, cx, cy, turn) { var r = ART[name][0]; for (var i = 0; i < mod(turn || 0, 4); i++) r = turned(r); p.pic(r, ART[name][1], Math.round(cx - r[0].length / 2), Math.round(cy - r.length / 2)); }
  set.forEach(function (b, i) {                                 // the three pictures on the buttons
    var A = ART[["shoe", "bell", "jug"][i]], h = "", key = A[1], w = A[0][0].length;
    A[0].forEach(function (r, y) { for (var x = 0; x < w; x++) if (key[r[x]]) h += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + (i === 1 && r[x] === "m" ? "#0b132b" : key[r[x]]) + '"/>'; });
    b.firstChild.innerHTML = '<svg viewBox="0 0 ' + w + " " + A[0].length + '" style="--w:' + w + ";--h:" + A[0].length + '" shape-rendering="crispEdges" aria-hidden="true">' + h + "</svg>";
  });

  // ---------- Alex, his middle and the tape round it ----------
  // his figures come in parts, so that the waist and the tape go on after his body and before his arms
  function st(kind) { return { b: S.alexStand(kind, "b"), l: S.alexStand(kind, "l"), r: S.alexStand(kind, "r") }; }
  function rn(n) { return { b: S.alexRun(n, "b"), l: S.alexRun(n, "l"), r: S.alexRun(n, "r") }; }
  function sq(d) { return { b: S.alexSquat(d, "rack", true, "b"), l: S.alexSquat(d, "rack", true, "l"), r: S.alexSquat(d, "rack", true, "r") }; }
  var ROWS = [[15, 5, .3], [16, 5, .6], [17, 5, .85], [18, 4, 1], [19, 4, 1], [20, 4, 1], [21, 4, 1], [22, 4, .8]];       // row, half his width at the finish, how much of the belly it carries
  var belt = $("boutBelt"), W10 = waistFor(TO.bf);
  function girth() { return clamp(6.4 * (G.waist - W10) / Math.max(1, T[0].waist - W10), 0, 7); }
  function alex(p, m) {
    var f = m[0], x = Math.round(m[1]), y = Math.round(m[2]), c = x + 7, g = girth(), a = Math.round(g * .42), h = 4 + Math.round(g) - (G.T - G.nip < .14 ? 1 : 0);
    S.put(p, f.b, x, y);
    if (a) p.R(C.tee, x - a, y + 13, 15 + a * 2, 2);
    ROWS.forEach(function (r) { var k = r[1] + Math.round(g * r[2]); if (k > r[1]) p.R(r[0] === 22 ? C.tee2 : C.tee, c - k, y + r[0], k * 2 + 1, 1); });
    p.R(C.tape, x + 6, y + 10, 3, 1);                           // the other place the tape goes: his neck
    p.R(C.tape, c - h, y + 18, h * 2 + 1, 4); p.R(C.edge, c - h, y + 21, h * 2 + 1, 1); p.R(C.tape, c + h - 2, y + 22, 2, 4); p.R(C.edge, c + h - 2, y + 25, 2, 1);
    S.put(p, f.l, x - a, y); S.put(p, f.r, x + a, y);
    var to = "translate(" + (c + .5) * P.c + "px," + (y + 18) * P.c + "px) translateX(-50%)"; if (belt.style.transform !== to) belt.style.transform = to;
    var hid = b.lift < 20 && b.x - wide(G.n) * 2 * b.sx < c + 5 ? "hidden" : ""; if (belt.style.visibility !== hid) belt.style.visibility = hid;      // the fellow is in front of it
  }

  // ---------- the last of the belly ----------
  // Which square stands where: every square has a place in the heap, nearest his middle first, so that he is the same round
  // fellow at any count and it is always the outermost that goes. A square is four cells wide.
  var HEAP = (function () {
    var a = [], c, r;
    for (r = 0; r < 14; r++) for (c = -7; c <= 7; c++) a.push({ c: c, r: r, d: Math.pow(Math.abs(c), 2.6) + Math.pow(r * .68 + (r === 0 ? 1.2 : 0), 2.6) + (c > 0 ? .02 : 0) });
    return a.sort(function (p, q) { return p.d - q.d; });
  })();
  function tall(n) { var h = 0; for (var i = 0; i < n; i++) h = Math.max(h, HEAP[i].r + 1); return h; }
  function wide(n) { var h = 0; for (var i = 0; i < n; i++) h = Math.max(h, Math.abs(HEAP[i].c)); return h * 2 + 1; }
  var b = {}, FEET = 2;
  function rest() { b.x = P.bx; b.lift = 0; b.sy = 1; b.sx = 1; b.amp = 0; b.eyes = "open"; b.look = -1; b.up = 0; b.mouth = "smile"; b.al = b.ar = 0; b.step = 0; b.feet = true; }
  function sway(r) { return b.amp ? Math.round(b.amp * Math.sin(G.T * 22 - r * .8) * (r + 1) / Math.max(1, tall(G.n))) : 0; }
  function cell(i) {                                            // where square i is this instant
    var q = HEAP[i], base = P.gy - FEET - b.lift, y0 = Math.round(base - q.r * 4 * b.sy), y1 = Math.round(base - (q.r + 1) * 4 * b.sy), x0 = Math.round((q.c * 4 - 2) * b.sx), x1 = Math.round((q.c * 4 + 2) * b.sx);
    return { x: Math.round(b.x) + x0 + sway(q.r), y: y1, w: x1 - x0, h: y0 - y1 };
  }
  var AT = {}; HEAP.forEach(function (q, i) { AT[q.c + "," + q.r] = i; });
  function has(c, r) { return AT[c + "," + r] < G.n; }
  function blob(p) {
    var n = G.n, H = tall(n), base = Math.round(P.gy - FEET - b.lift), x = Math.round(b.x), hw = Math.floor(wide(n) * 2 * b.sx), i, q, z, e = Math.max(4, hw - 8);
    if (b.feet) { [-1, 1].forEach(function (s) { var up = b.step && (Math.floor(b.step) % 2 === (s > 0 ? 1 : 0)) ? 2 : 0; p.R(C.foot, x + s * Math.min(e, 7) - 3, base - up, 6, FEET); }); }
    // arms: two stubs, up or down
    [[-1, b.al], [1, b.ar]].forEach(function (a) {
      var ay = base - Math.round(Math.min(H * 2.4, 12) * b.sy), ro = Math.floor(Math.min(H * 2.4, 12) / 4), w = 0;
      for (i = 0; i < n; i++) if (HEAP[i].r === ro) w = Math.max(w, Math.abs(HEAP[i].c)); if (a[0] > 0 && !HEAP.slice(0, n).some(function (z) { return z.r === ro && z.c === w; })) w--;
      var ax = x + sway(ro) + (a[0] < 0 ? -Math.round((w * 4 + 2) * b.sx) - 3 : Math.round((w * 4 + 2) * b.sx) - 1);
      if (a[1] === 2) p.R(C.side, ax, ay - 5, 4, 7); else if (a[1] === 1) p.R(C.side, ax + (a[0] < 0 ? -2 : 1), ay - 1, 5, 4); else p.R(C.side, ax, ay, 4, 6);
    });
    // two butters in a chequer, so that every pound can be counted, and a cell off every corner that stands out
    for (i = 0; i < n; i++) {
      q = HEAP[i]; z = cell(i); var t = !has(q.c, q.r + 1), cl = t && !has(q.c - 1, q.r) ? 1 : 0, cr = t && !has(q.c + 1, q.r) ? 1 : 0, col = (q.c + q.r) & 1 ? C.fat : C.seam;
      p.R(col, z.x, z.y + (cl || cr), z.w, z.h - (cl || cr)); if (cl || cr) p.R(col, z.x + cl, z.y, z.w - cl - cr, 1);
    }
    // the face, on his front, as high as his heap allows
    var fr = Math.max(1.6, H * .56), fy = Math.round(base - fr * 4 * b.sy), fx = x + sway(Math.floor(fr)), lk = b.look * 1;
    [-1, 1].forEach(function (s) {
      var ex = fx + (s < 0 ? -7 : 2) + lk;
      if (b.eyes === "open" || b.eyes === "wide") { var h = b.eyes === "wide" ? 6 : 5; p.R("#ffffff", ex, fy - h + 1, 5, h); p.R(C.ink, ex + 1 + clamp(lk, -1, 1), fy - h + 2 + (b.up ? 0 : 1), 3, 3); }
      else if (b.eyes === "happy") { p.R(C.ink, ex + 1, fy - 2, 3, 1); p.R(C.ink, ex, fy - 1, 1, 2); p.R(C.ink, ex + 4, fy - 1, 1, 2); }
      else if (b.eyes === "dizzy") { for (var k = 0; k < 5; k++) { p.R(C.ink, ex + k, fy - 3 + k, 1, 1); p.R(C.ink, ex + 4 - k, fy - 3 + k, 1, 1); } }
      else p.R(C.ink, ex, fy - 1, 5, 1);
    });
    p.R(C.rose, fx - 9 + lk, fy + 2, 2, 2); p.R(C.rose, fx + 7 + lk, fy + 2, 2, 2);
    var mx = fx - 3 + lk, my = fy + 3;
    if (b.mouth === "smile") { p.R(C.ink, mx, my, 1, 1); p.R(C.ink, mx + 5, my, 1, 1); p.R(C.ink, mx + 1, my + 1, 4, 1); }
    else if (b.mouth === "grin") { p.R(C.ink, mx, my, 6, 3); p.R("#ffffff", mx + 1, my, 4, 1); }
    else if (b.mouth === "o") p.R(C.ink, mx + 1, my, 4, 4);
    else if (b.mouth === "gape") { p.R(C.ink, mx - 2, my - 1, 10, 8); p.R(C.rose, mx, my + 5, 6, 2); }
    else if (b.mouth === "full") { p.R(C.ink, mx + 1, my + 1, 4, 1); p.R(C.lit, mx - 5, my - 1, 4, 4); p.R(C.lit, mx + 7, my - 1, 4, 4); }
    else if (b.mouth === "wob") { p.R(C.ink, mx, my + 1, 2, 1); p.R(C.ink, mx + 2, my, 2, 1); p.R(C.ink, mx + 4, my + 1, 2, 1); }
    else p.R(C.ink, mx, my + 1, 6, 1);
  }

  // ---------- the state ----------
  var P = null, on = false, raf = 0, last = 0, queue = null, bits = [], act = null;
  // G.n: his squares. G.bar: what the bar reads, G.lag: the white piece of it still draining. T: the clock
  var G = { T: 0, waist: now.waist, nip: -9, n: now.n, bar: now.bf, lag: now.bf, mode: "wait", turn: 0, last: "", belt: 0, jolt: 0, tickle: -9, idle: 0, hold: false };
  function layout() {
    var w = P.w, m = Math.max(0, (w - 101) / 2);
    P.gy = P.h - Math.round((P.phone ? 38 : 48) / P.c); P.ax = Math.round(4 + m * .6); P.cx = P.ax + 21 + Math.round(m * .12); P.bx = Math.round(w - 25 - m * .6);
    P.u = Math.floor((P.phone ? w : w - 6) / 30); P.x0 = Math.round((w - P.u * 30) / 2); top.style.paddingInline = Math.max(16, P.x0 * P.c) + "px"; P.by = Math.ceil((top.offsetHeight + 4) / P.c); P.bh = 4;
  }
  function size() {
    var w = pic.clientWidth, h = pic.clientHeight; if (!w || !h) return;
    var phone = innerWidth < 761, c = phone ? (w < 360 ? 3 : 4) : w < 580 ? 5 : 6, W = Math.ceil(w / c), H = Math.ceil(h / c);
    if (P && P.w === W && P.h === H && P.topH === top.offsetHeight) return;
    cv.width = W; cv.height = H; cv.style.width = W * c + "px"; cv.style.height = H * c + "px";
    P = S.Pen(cv); P.c = c; P.phone = phone; box.style.setProperty("--c", c + "px"); P.topH = top.offsetHeight; layout();
    var ty = (P.by + P.bh) * c + 4, ten = $("boutTen"), one = $("boutOne");
    ten.style.top = one.style.top = ty + "px"; ten.style.left = (P.x0 + 10 * P.u) * c + 5 + "px"; one.style.right = Math.max(0, w - (P.x0 + Math.ceil(T[0].bf * P.u)) * c) + "px";
    if (!act) rest(); draw();
  }

  // ---------- squares that come off him ----------
  function pop(k, how) {
    for (; k > 0 && G.n > (G.mode === "story" ? 1 : TO.n); k--) {
      var z = cell(G.n - 1), s = z.x < b.x ? -1 : 1, r = Math.random();
      var v = how === "back" ? [-30 - 14 * r, -34 - 18 * r] : how === "up" ? [s * (6 + 16 * r), -62 - 26 * r] : how === "side" ? [s * (26 + 22 * r), -30 - 24 * r] : [18 + 22 * r, -36 - 26 * r];
      G.n--; bits.push({ x: z.x, y: z.y, vx: v[0], vy: v[1], hops: 0, s: 4, c: C.fat, age: 0 });
    }
    if (G.mode !== "story") show();
  }
  function grow() { G.n++; if (G.mode !== "story") show(); }
  function fly(dt) {
    bits = bits.filter(function (q) {
      q.age += dt; q.vy += 190 * dt; q.x += q.vx * dt - (G.belt - G.belt0) * (q.hops ? 1 : 0); q.y += q.vy * dt;
      if (q.y > P.gy - q.s) { q.y = P.gy - q.s; q.vy = -q.vy * .55; q.hops++; if (q.hops > 2) { q.vy = 0; q.vx *= .8; } }
      if (q.age > .9) q.s = 3; if (q.age > 1.05) q.s = 2; if (q.age > 1.2) return false;
      return q.x > -6 && q.x < P.w + 6;
    });
  }

  // ---------- the words ----------
  var num = $("boutNum"), numB = num.querySelector("i"), numS = num.lastElementChild, out = $("boutSum");
  function say(s) { put($("boutSay"), s); }
  // the waist of the moment: on the tape round him, and in the sum, which is worked out with it
  function sum(w, n, bf, would) {
    if (f1(w) !== f1(G.waist)) G.nip = G.T; G.waist = w; put(belt, f1(w)); box.classList.toggle("is-would", !!would); out.classList.toggle("is-would", !!would);
    put(out.querySelector(".f-w"), f1(w)); put(out.querySelector(".f-n"), f1(n)); put(out.querySelector(".f-h"), String(Q.heightIn)); put(out.querySelector(".f-a"), f1(bf)); put(out.querySelector(".f-a + em"), would ? "would be" : "body fat");
  }
  function pounds(n, would) { put($("boutLb"), would ? n + " lb would be left" : n + " lb of fat, a square each"); }
  function tape(t) { put(numB, f1(t.bf) + "%"); put(numS, "by tape, " + t.day); pounds(t.n); sum(t.waist, t.neck, t.bf); G.bar = t.bf; }
  function show() {                                             // after anything the reader did: the tape's own number at the start, and a "would be" from then on
    if (G.n >= FROM.n && G.turn === 0) return tape(FROM);
    var v = pctOf(G.n); put(numB, f1(v) + "%"); put(numS, "would be"); pounds(G.n, true); G.bar = v; sum(waistFor(v), now.neck, v, true);
  }
  function pips() { set.forEach(function (n) { var m = n.getAttribute("data-move"), k = worth(m, G.last), s = n.lastChild, h = m.charAt(0).toUpperCase() + m.slice(1) + '<span class="pips' + (HIT.lift > 6 ? " many" : "") + '" aria-hidden="true">'; for (var i = 0; i < HIT[m]; i++) h += "<u" + (i < k ? "" : ' class="off"') + "></u>"; if (s.innerHTML !== h + "</span>") s.innerHTML = h + "</span>"; n.setAttribute("aria-label", n.getAttribute("data-move") + ": takes " + k + (k === 1 ? " square" : " squares") + " off"); }); }
  function describe() {
    pic.setAttribute("role", "img");
    pic.setAttribute("aria-label", "Alex and the Claude Bod crab face the last of the belly, a friendly round fellow made of squares, one for every pound of fat. By tape measure Alex was " + f1(T[0].bf) + "% body fat on Day 1, " + T[0].day + ", and " + f1(now.bf) + "% on " + now.day + ", about " + now.n + " pounds of fat." +
      (done ? "" : " At 10% it would be about " + TO.n + " pounds. The estimate is good to about three points either way."));
  }

  // ---------- what can happen. An act is {d, ev: [[second, what]], f: function (t)}: f sets the figures for that instant ----------
  var man, crb, props;                                          // this instant: [sprite, x, y], [sprite, x, y], and things to draw on top
  function stand() {
    var w = mod(G.T, 5.2), bob = Math.floor(G.T * 1.6) % 2;
    man = [st((w < .12 ? "f" : "r") + "gdown/down"), P.ax, P.gy - 36];
    crb = [S.crab(4, w > 2.4 && w < 2.55 ? "shut" : "r", bob ? "down" : "low", bob ? "low" : "down"), P.cx, P.gy - 17]; props = [];
  }
  function runA(t) { return Math.floor(t * 11) % 4; }
  function spread(k, t0, t1, how) { var e = []; for (var i = 0; i < k; i++) e.push([lerp(t0, t1, k > 1 ? i / (k - 1) : .5), function () { pop(1, how); }]); return e; }
  function sweat(t) { [0, .33, .66].forEach(function (o, i) { var k = mod(t * 1.8 + o, 1); props.push(function (p) { p.R(C.blue, b.x - 6 - 12 * k + i * 6, P.gy - b.lift - tall(G.n) * 4 - 5 - 8 * k * (1 - k) * 3 + 6 * k, 1, 2); }); }); }

  var ACT = {
    // the floor runs, all three run on it, and his squares drop off behind him and roll away under the other two
    walk: function (k) {
      var d = 2.6;
      return { d: d, ev: spread(k, .6, 2, "back"), f: function (t, dt) {
        var go = ease(t / .4) * ease((d - t) / .45), gap = P.bx - P.cx - 23 - wide(G.n) * 2 - 4, fast = go > .15, hop = Math.abs(Math.sin(t * 10));
        G.belt += 52 * go * dt;
        man = [fast ? rn(runA(t)) : st("rgdown/down"), P.ax + gap * .3 * go, P.gy - 36 - (fast && runA(t) % 2 === 0 ? 1 : 0)];
        crb = [fast ? S.crabRun(runA(t + .1)) : S.crab(4, "r", "down", "down"), P.cx + gap * .55 * go, P.gy - 17 - (fast && runA(t + .1) % 2 === 0 ? 1 : 0)];
        b.x = P.bx + 4 * go; b.lift = hop * 4 * go; b.sy = 1 + (hop - .5) * .22 * go; b.step = fast ? t * 7 : 0; b.eyes = t > d - .5 ? "shut" : "wide"; b.look = -1; b.mouth = t > d - .5 ? "gape" : "o"; b.al = b.ar = Math.floor(t * 7) % 2 ? 2 : 1;
        if (fast) sweat(t);
      } };
    },
    // Alex gets under him, presses him twice, and lets go: he hangs there a moment, sees it, and comes down
    lift: function (k) {
      var a = Math.ceil(k / 2), ev = spread(a, .98, 1.08, "side").concat(spread(k - a, 1.5, 1.6, "side"));
      ev.push([2.36, function () { G.jolt = G.T; }]);
      return { d: 2.9, ev: ev, f: function (t) {
        var under = P.bx - 7, x = t < .4 ? lerp(P.ax, under, ease(t / .4)) : t < 1.78 ? under : lerp(under, P.ax, ease((t - 1.78) / .5)), dq, y, up = 0;
        if (t < .42) man = [rn(runA(t)), x, P.gy - 36];
        else if (t < 1.78) {
          dq = t < .62 ? 10 : t < .72 ? 10 : t < .95 ? lerp(10, 0, ease((t - .72) / .2)) : t < 1.16 ? 0 : t < 1.32 ? lerp(0, 8, ease((t - 1.16) / .14)) : t < 1.5 ? lerp(8, 0, ease((t - 1.32) / .16)) : 0;
          dq = Math.round(dq); up = dq < 2 ? 3 : 0;
          man = [dq > 1 ? sq(dq) : st("fg" + "lock/lock"), x, P.gy - 36 + dq];
          b.lift = (36 - dq + up - FEET) * ease((t - .42) / .14); b.feet = false; b.sy = Math.min(up ? .86 : .8, (P.gy - P.by - P.bh - 4 - 39) / (tall(G.n) * 4)); b.sx = up ? 1.05 : 1.12;
        } else {
          man = [t < 2.3 ? st("lgdown/down") : st("rgdown/down"), x, P.gy - 36]; if (t < 2.24) man[0] = rn(runA(t));
          y = t < 2.14 ? 37 : 37 * (1 - Math.pow((t - 2.14) / .22, 2)); b.lift = Math.max(0, y);
          if (t < 2.36) { b.step = t * 9; }
          else { var q = (t - 2.36) / .5; b.sy = 1 - .45 * Math.max(0, 1 - q * 2.2) + .12 * Math.sin(q * 9) * Math.max(0, 1 - q); b.sx = 1 + (1 - b.sy) * .7; }
        }
        b.eyes = t < .42 ? "wide" : t < 1.78 ? "wide" : t < 2.02 ? "open" : t < 2.36 ? "wide" : "dizzy"; b.look = t < .5 ? -1 : 0; b.up = 0; b.mouth = t < 1.78 ? "o" : t < 2.02 ? "smile" : t < 2.36 ? "gape" : "wob"; b.al = b.ar = t > .42 && t < 2.36 ? 2 : 0;
        crb = [t > .9 && t < 1.8 ? S.crab(4, "happy", Math.floor(t * 6) % 2 ? "vee" : "high", Math.floor(t * 6) % 2 ? "vee" : "high") : S.crab(4, "r", "down", "down"), P.cx, P.gy - 17 - (t > .95 && t < 1.7 ? Math.round(3 * Math.abs(Math.sin(t * 9))) : 0)];
      } };
    },
    // the crab throws him a shake. He drinks the lot, it rumbles, and the squares go off him like popcorn
    shake: function (k) {
      return { d: 2.5, ev: spread(k, 1.32, 1.95, "up"), f: function (t) {
        var fr = Math.max(1.6, tall(G.n) * .56) * 4, sx = P.cx + 25, sy = P.gy - 22, ex = b.x - 1, ey = P.gy - FEET - fr + 5, q = clamp((t - .34) / .46, 0, 1), jump = t > .2 && t < .6 ? Math.sin((t - .2) / .4 * Math.PI) * 6 : 0;
        man = [st(t > .3 && t < .85 ? "rgpalm/hip" : t > 1.3 ? "rgflex/flex" : "rgdown/down"), P.ax, P.gy - 36]; if (t > .3 && t <= .85) man[0] = st("rgdown/hip");
        crb = [S.crab(4, t > 1.3 ? "happy" : "r", "down", t < .34 ? "up" : t < .7 ? "vee" : "down"), P.cx, P.gy - 17 - jump];
        if (t < .8) props.push(function (p) { if (t < .34) art(p, "jug", P.cx + 26, P.gy - 17 - jump - 4, 0); else art(p, "jug", lerp(sx, ex, q), lerp(sy, ey, q) - 60 * q * (1 - q), Math.floor(q * 6)); });
        b.look = t < .8 ? -1 : 0; b.up = t > .4 && t < .7; b.eyes = t < .84 ? "wide" : t < 1.14 ? "happy" : t < 2.05 ? "wide" : "happy"; b.mouth = t < .45 ? "o" : t < .8 ? "gape" : t < 1.14 ? "full" : t < 2.05 ? "wob" : "grin"; b.al = b.ar = t > .5 && t < .8 ? 1 : t > 1.2 && t < 2.05 ? 2 : 0;
        if (t > .8 && t < 1.14) { b.sx = 1.08; b.sy = Math.floor(t * 16) % 2 ? .94 : 1; }
        if (t > 1.14 && t < 2.05) { b.amp = 3; b.x = P.bx + (Math.floor(t * 30) % 2 ? 1 : -1); b.sy = 1 + .06 * Math.sin(t * 40); }
      } };
    },
    // his turn: a cookie from behind his back, and a square back on
    cookie: function () {
      return { d: 1.25, ev: [[.78, grow]], f: function (t) {
        stand(); if (t > .4) crb[0] = S.crab(4, "r", "hip", "hip");
        var fr = Math.max(1.6, tall(G.n) * .56) * 4, hx = P.bx + wide(G.n) * 2 + 3, hy = P.gy - 14, q = ease((t - .35) / .25);
        b.look = t < .6 ? 1 : 0; b.eyes = t < .6 ? "open" : "happy"; b.mouth = t < .35 ? "smile" : t < .6 ? "gape" : Math.floor(t * 12) % 2 ? "full" : "grin"; b.ar = t < .6 ? 1 : 0;
        if (t > .1 && t < .62) props.push(function (p) { art(p, "cookie", lerp(hx, b.x, q), lerp(hy, P.gy - FEET - fr + 5, q), 0); });
        if (t > .78) b.sy = 1 + .14 * Math.sin((t - .78) * 20) * Math.max(0, 1 - (t - .78) * 2.4);
      } };
    },
    // one tape of the story: something small thrown at him, or, when the tape read higher, a cookie
    tape: function (j, d) {
      var t = T[j], was = T[j - 1], worse = t.bf > was.bf, thing = ["shoe", "bell", "jug"][j % 3], crab = j % 2 === 1, h = d * .42;
      return { d: d, ev: [[h, function () { var k = was.n - t.n; tape(t); say(t.day + ". Waist " + f1(t.waist) + ", neck " + f1(t.neck) + "." + (worse ? " Up a bit." : "")); if (k > 0) pop(k, "hit"); for (; k < 0; k++) G.n++; }]], f: function (s) {
        var q = clamp(s / h, 0, 1), fr = P.gy - 16;
        man = [st(!worse && !crab && s < h * 1.3 ? "rgdown/cheer2" : worse ? "rndown/down" : "rgdown/down"), P.ax, P.gy - 36];
        crb = [S.crab(4, "r", "down", !worse && crab && s < h * 1.3 ? "vee" : "down"), P.cx, P.gy - 17 - (!worse && crab ? Math.round(4 * Math.sin(q * Math.PI)) : 0)];
        if (q < 1) props.push(function (p) { if (worse) art(p, "cookie", lerp(b.x + 22, b.x, q), lerp(P.gy - 34, fr, q), 0); else art(p, thing, lerp(crab ? P.cx + 26 : P.ax + 20, b.x - wide(G.n) * 2, q), lerp(P.gy - 28, fr, q) - 40 * q * (1 - q), Math.floor(q * 4)); });
        b.eyes = worse ? "happy" : q < 1 ? "wide" : "shut"; b.mouth = worse ? (q < 1 ? "gape" : "grin") : "o"; b.look = worse ? 1 : -1;
        if (q >= 1) { var z = (s - h) / (d - h); if (worse) b.sy = 1 + .12 * Math.sin(z * 9) * (1 - z); else { b.x = P.bx + Math.round(4 * Math.sin(z * Math.PI)); b.amp = 2 * (1 - z); } }
      } };
    },
    // a new game: he fills up again
    refill: function () {
      return { d: .7, ev: [], f: function (t) { stand(); var n = Math.round(lerp(TO.n, FROM.n, ease(t / .6))); if (n !== G.n) { G.n = n; G.bar = pctOf(n); G.waist = waistFor(G.bar); } b.eyes = "happy"; b.mouth = "full"; b.sy = 1 + .08 * Math.sin(t * 24); if (t > .62) { G.n = FROM.n; show(); } } };
    },
    // ten per cent. He is small enough to ride home on the crab, and nobody minds him any more
    win: function () {
      return { d: 1e9, ev: [], f: function (t) {
        var m = P.w / 2, q = ease(t / .5), ax = lerp(P.ax, m - 38, q), cx = lerp(P.cx, m - 9, q), h = clamp((t - .35) / .6, 0, 1), beat = Math.floor(t * 3.2) % 2, run = t < .5, up = t > 1.1 && beat ? 2 : 0;
        man = [run ? rn(runA(t)) : t < 1 ? st("rgdown/down") : st("fg" + (beat ? "cheer1/cheer1" : "cheer2/cheer2")), ax, P.gy - 36];
        crb = [run ? S.crabRun(runA(t)) : S.crab(4, t < .95 ? "up" : "happy", t < 1 ? "out" : beat ? "vee" : "high", t < 1 ? "out" : beat ? "vee" : "high"), cx, P.gy - 17 - up];
        b.x = lerp(P.bx, m - 9 + 11.5, ease(h)); b.lift = lerp(0, 17, h) + 70 * h * (1 - h) + up; b.look = h < 1 ? -1 : 0; b.eyes = h > 0 && h < 1 ? "wide" : "happy"; b.mouth = h < 1 ? "o" : "grin"; b.al = b.ar = t > 1 ? (beat ? 2 : 1) : 0; b.feet = true;
        if (h >= 1 && t < 1.3) b.sy = 1 - .2 * Math.sin((t - .95) / .35 * Math.PI);
        var fx = Math.round(m + 34), rise = ease((t - .5) / .5), py = P.gy - Math.round(44 * rise);
        if (rise > 0) props.push(function (p) {
          p.R(C.white, fx, py, 2, P.gy - py); if (rise < 1) return;
          for (var y = 0; y < 4; y++) for (var x = 0; x < 5; x++) p.R((x + y) % 2 ? C.ink : C.white, fx - 15 + x * 3, py + 1 + y * 3 + (beat && x < 2 ? 1 : 0), 3, 3);
        });
        if (t > .9 && t < 7) props.push(function (p) { for (var i = 0; i < Math.round(P.w / 4); i++) { var s = t - .9 - mod(i * .37, 1.1), x = mod(i * 41.7, P.w), y = P.by + P.bh + 6 + s * (22 + i % 5 * 5); if (s > 0 && y < P.gy - 2) p.R([C.fat, C.teal, C.rose, C.blue][i % 4], x + Math.sin(s * 3 + i) * 3, y, 2, 2); } });
      } };
    }
  };
  function begin(a, then) { act = a; act.t = 0; act.i = 0; act.then = then; act.ev.sort(function (x, y) { return x[0] - y[0]; }); }

  // ---------- drawing one instant ----------
  function idle() {                                             // between turns: he breathes, blinks and shows off a little
    var w = mod(G.T - G.idle, 9); b.sy = 1 + .045 * Math.sin(G.T * 3.2); b.eyes = mod(G.T, 3.4) < .13 ? "shut" : "open";
    if (w > 3 && w < 4.6) { var k = Math.floor(w * 7) % 2; b.al = k ? 1 : 2; b.ar = k ? 2 : 1; b.mouth = "grin"; b.x = P.bx + (k ? -1 : 1); b.step = w * 7; }     // shadow boxing
    if (w > 6.6 && w < 8) { b.eyes = "shut"; b.mouth = "gape"; b.sy = 1.05; b.al = w < 7.6 ? 2 : 0; }                                                        // a yawn
  }
  function bar(p) {
    var x = P.x0, u = P.u, y = P.by, h = P.bh, i, w, full = Math.round(G.bar * u), lag = Math.round(G.lag * u), max = Math.round(T[0].bf * u);
    p.R(C.ink, x - 1, y - 1, 30 * u + 1, h + 2);
    for (i = 0; i < 30; i++) {
      w = u - 1; if (i * u < max) p.R(C.slot, x + i * u, y, Math.min(w, max - i * u), h);
      if (i * u < lag) p.R(C.white, x + i * u, y, Math.min(w, lag - i * u), h);
      if (i * u < full) { p.R(i < 10 ? C.keep : C.fat, x + i * u, y, Math.min(w, full - i * u), h); if (i >= 10) p.R(C.lit, x + i * u, y, Math.min(w, full - i * u), 1); }
    }
    p.R(C.white, x + 10 * u - 1, y - 2, 1, h + 7);
  }
  function draw() {
    if (!P) return; var p = P, w = p.w, h = p.h, i, j = G.T - G.jolt < .3 && G.jolt ? (Math.floor(G.T * 30) % 2 ? 1 : -1) : 0;
    p.R(C.sky, 0, 0, w, h);
    // two clouds and a line of hills, which go by when the floor runs
    for (i = 0; i < Math.ceil(w / 70); i++) { var kx = Math.round(mod(i * 74 + 40 - G.belt * .12 - G.T * .5, Math.ceil(w / 70) * 74 + 10) - 26), ky = p.by + p.bh + 9 + (i % 2) * 7; p.R(C.cloud, kx, ky + 3, 24, 4); p.R(C.cloud, kx + 5, ky, 10, 3); }
    for (i = 0; i < w + 4; i += 4) { var hx = Math.floor((i + G.belt * .3) / 4) * 4, hy = 12 + 2 * Math.round(2.4 * Math.sin(hx * .055 + 1) + 1.4 * Math.sin(hx * .13)); p.R(C.hill, i - Math.floor(mod(G.belt * .3, 4)), p.gy - hy, 5, hy); }
    if (!man) stand();
    S.put(p, crb[0], crb[1], crb[2] + (j > 0 ? -1 : 0)); alex(p, [man[0], man[1], man[2] + (j > 0 ? -1 : 0)]);
    blob(p); bits.forEach(function (q) { p.R(q.age < .09 ? C.white : q.c, q.x, q.y, q.s, q.s); });
    p.R(C.floor, 0, p.gy + j, w, h - p.gy + 1); p.R(C.lip, 0, p.gy + j, w, 1);
    for (i = -mod(Math.floor(G.belt), 20); i < w; i += 4) p.R(C.tick, i, p.gy + 1 + j, 1, mod(i + Math.floor(G.belt), 20) === 0 ? 2 : 1);
    props.forEach(function (f) { f(p); }); bar(p);
  }

  // ---------- the clock ----------
  function step(dt) {
    G.T += dt; G.belt0 = G.belt; rest(); stand();
    if (act) {
      var a = act, t = a.t += dt; a.f(t, dt);
      while (act === a && a.i < a.ev.length && t >= a.ev[a.i][0]) a.ev[a.i++][1]();
      if (act === a && t >= a.d) { act = null; rest(); stand(); if (a.then) a.then(); }
    } else idle();
    var tk = G.T - G.tickle; if (tk < .9 && (!act || G.mode === "won")) { b.amp = 3 * (1 - tk / .9); b.eyes = "happy"; b.mouth = "grin"; b.al = b.ar = Math.floor(tk * 12) % 2 ? 2 : 1; }
    if (G.lag < G.bar) G.lag = G.bar; else if (G.lag > G.bar) G.lag = Math.max(G.bar, G.lag - dt * (6 + (G.lag - G.bar) * 3));
    fly(dt);
  }
  function tick(t) {
    raf = 0; if (!on || G.hold) return; var dt = Math.min((t - last) / 1000, .05); last = t;
    if (dt > 0) { step(dt * (queue ? 2 : 1)); draw(); }
    raf = requestAnimationFrame(tick);
  }
  function wake() { if (on && !raf && !CALM && !G.hold) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  // ---------- the tapes, played back ----------
  function ready() { G.mode = "ready"; G.idle = G.T; box.classList.add("is-ready"); if (done) return win(); say(G.turn ? "Your move." : "Your move. 10% is " + NEED + " squares away."); if (queue) { var m = queue; queue = null; press(m); } }
  function story() {
    G.mode = "story"; G.n = T[0].n; tape(T[0]); G.lag = G.bar; say("Day 1, " + T[0].day + ". Waist " + f1(T[0].waist) + ", neck " + f1(T[0].neck) + ".");
    var j = 0, d = clamp(6.4 / Math.max(1, L), .42, .85);
    begin({ d: .9, ev: [], f: function () { stand(); b.mouth = "grin"; b.look = 0; b.sy = 1 + .05 * Math.sin(G.T * 6); } }, next);
    function next() { if (++j > L) { G.n = now.n; return ready(); } begin(ACT.tape(j, d), next); }
  }
  function skip() { act = null; bits = []; G.mode = "ready"; G.n = now.n; tape(now); G.lag = G.bar; box.classList.add("is-ready"); }

  // ---------- a game ----------
  var SAY = { walk: "It can't keep up. ", lift: "Up it goes, twice. ", shake: "It drank the lot. " };
  function off(k) { return k === 1 ? "1 lb would go." : k + " lb would go."; }
  function mark() { set.forEach(function (n) { n.classList.toggle("is-next", queue === n.getAttribute("data-move")); }); }
  function press(m) {
    if (G.mode === "won") return; if (G.mode === "wait" || G.mode === "story") { skip(); if (done) return win(); }
    if (act) { queue = m; mark(); return; }
    var same = m === G.last, k = Math.min(worth(m, G.last), G.n - TO.n), snack; G.turn++; snack = G.n - k > TO.n && cookieAfter(G.turn, m); G.last = m; pips(); mark(); box.classList.toggle("is-up", m === "lift" && !CALM);
    box.classList.add("is-played"); set.forEach(function (n) { n.classList.toggle("is-on", n.getAttribute("data-move") === m); });
    say((same ? "Twice running takes less. " : SAY[m]) + off(k));
    function over() {
      set.forEach(function (n) { n.classList.remove("is-on"); }); box.classList.remove("is-up");
      if (G.n <= TO.n) return win();
      put($("boutLive"), m + ": " + k + " squares off" + (snack ? ", one back for a cookie" : "") + ". " + G.n + " pounds of fat would be left, " + f1(pctOf(G.n)) + "% body fat.");
      G.mode = "ready"; G.idle = G.T; if (queue) { var q = queue; queue = null; return press(q); }
      if (!snack && !CALM) say(m === "shake" && G.turn % 2 === 0 ? "Too full for a cookie. Your move." : "Your move.");
    }
    G.mode = "act";
    if (CALM) { G.n -= k; if (snack) G.n++; show(); G.lag = G.bar; rest(); stand(); b.mouth = snack ? "grin" : "o"; over(); if (snack) say("It found a cookie. 1 lb would come back."); draw(); return; }
    begin(ACT[m](k), function () { if (snack) { say("It found a cookie. 1 lb would come back."); begin(ACT.cookie(), over); } else over(); });
  }
  function win() {
    queue = null; G.mode = "won"; G.n = TO.n; box.classList.add("is-won"); set.forEach(function (n) { n.disabled = true; }); mark(); $("boutAgain").disabled = false; wonAt = Date.now(); hush = wonAt + 700;
    if (!done || G.turn) show();
    if (done) { if (!G.turn) tape(now); } else { put(numB, "10%"); put(numS, "forecast, " + Q.day(goal.iso)); }
    pounds(TO.n, !done); say("The last " + TO.n + " can stay. Everybody needs some.");
    $("boutEnd").innerHTML = G.turn ? "<b>" + G.turn + (G.turn === 1 ? " move" : " moves") + "</b>here, " + (done ? "" : "about ") + WEEKS + (WEEKS === 1 ? " week" : " weeks") + " in real life" : "<b>10%</b>by tape, " + now.day;
    put($("boutLive"), "10 percent. About " + TO.n + " pounds of fat are left, and those can stay." + (done ? "" : " The plan has him there on " + Q.day(goal.iso) + "."));
    begin(ACT.win()); if (CALM) { act.t = 3.2; rest(); act.f(3.2, 0); draw(); }
  }
  // Play again stands where Shake was: it takes no press for the first second and a bit, and then not until the hammering stops
  var wonAt = 0, hush = 0;
  function again() {
    var t = Date.now(), early = t < wonAt + 1200 || t < hush; hush = t + 700; if (early && box.classList.contains("is-won")) return;
    var had = document.activeElement === $("boutAgain"); box.classList.remove("is-won"); set.forEach(function (n) { n.disabled = false; }); $("boutAgain").disabled = true; if (had) set[0].focus({ preventScroll: true });
    act = null; bits = []; queue = null; G.turn = 0; G.last = ""; pips(); G.mode = "act"; say("Your move. 10% is " + NEED + " squares away.");
    function go() { G.n = FROM.n; tape(FROM); G.mode = "ready"; G.idle = G.T; if (queue) { var m = queue; queue = null; press(m); } }
    if (CALM) { G.n = FROM.n; tape(FROM); G.lag = G.bar; G.mode = "ready"; rest(); stand(); draw(); } else begin(ACT.refill(), go);
  }
  set.forEach(function (n) { n.addEventListener("click", function () { press(n.getAttribute("data-move")); }); });
  $("boutAgain").addEventListener("click", again); $("boutAgain").disabled = true;
  pic.addEventListener("click", function (e) {                  // a poke tickles him
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / P.c, y = (e.clientY - r.top) / P.c, base = P.gy - b.lift;
    if (CALM || Math.abs(x - b.x) > wide(G.n) * 2 + 3 || y > base + 1 || y < base - tall(G.n) * 4 - 4) return;
    if (G.mode === "ready" || G.mode === "won") { G.tickle = G.T; if (G.mode === "ready") say("Hee hee. Your move."); }
  });

  // ---------- setting up ----------
  put($("boutOne"), "Day 1, " + f1(T[0].bf) + "%"); describe(); pips(); tape(now); G.lag = G.bar; say(CALM ? "Your move. 10% is " + NEED + " squares away." : now.day + ". Waist " + f1(now.waist) + ", neck " + f1(now.neck) + ".");
  size(); rest(); stand(); draw(); if (CALM && done) win();
  if ("ResizeObserver" in window) new ResizeObserver(size).observe(pic); addEventListener("resize", size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  function look() { var r = pic.getBoundingClientRect(), v = r.bottom > 0 && r.top < innerHeight; if (v !== on) { on = v; wake(); } if (G.mode === "wait" && !CALM && v && r.top < innerHeight * .55) story(); }
  addEventListener("scroll", look, { passive: true }); addEventListener("load", look); addEventListener("resize", look); look();
  box.__bout = { G: G, need: NEED, to: TO, skip: function () { skip(); }, press: press, run: function (s) { for (var k = 0; k < s; k += .016) step(.016); draw(); }, set hold(v) { G.hold = v; wake(); }, get hold() { return G.hold; }, busy: function () { return !!act; } };
})();
