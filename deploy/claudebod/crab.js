/* ============================================================================
   CLAUDE BOD — the crab.
   He is drawn on the logo's grid: an orange block 23 squares wide and 13 tall,
   two square eyes, four legs. Every scene is SVG rects on that grid plus CSS
   keyframes (claudebod.css, "THE CRAB") that move in whole squares.

   Two kinds of arm:
   - lifting scenes keep the logo's arm, the one with the bicep
   - everything else gets stick arms, one square thick

   Alex is on the same grid: 15 squares wide and 36 tall, brown hair, fitted tee
   (alexBody(), below). No glasses: at this size they read as sunglasses. He shares two scenes with the crab: "board" and "origin".

   Four scenes have no crab in them: chicken, shake, arrow and shoe, the small pictures over the day's four numbers
   on the Today card. They are 20 squares wide and drawn from rows of characters (pix(), below).

   window.Crab.mount(el, scene, opts)   draw a scene into a block element
   window.Crab.auto()                   mount every [data-crab] on the page
   opts: label, value (scale reading / grade letter / "up" for the arrow), build (heavier bar),
         happy (the weigh-in went well), cls, max (largest pixel size of a square),
         h (pad the drawing to this many rows, so a row of scenes shares a floor)

   A square is always a whole number of CSS pixels (fit(), below), which is what
   keeps the edges even on a phone. Animations pause off-screen and stop under
   prefers-reduced-motion, where the drawn pose is the resting pose.
   ============================================================================ */
(function () {
  "use strict";

  // one rect; cls: o crab · k iron · e eye · w paper · m grey · b blue · t teal · r red · y yellow · bl blush
  function R(x, y, w, h, cls) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="' + cls + '"/>'; }
  function G(cls, inner) { return '<g class="' + cls + '">' + inner + "</g>"; }
  var W = 47, X = 12;                                   // every station scene is 47 wide with the body at 12, so he is one size everywhere

  /* ---------- the body ---------- */
  function eyes(x, y, mode) {
    function arc(ex) { return R(ex, y + 4, 3, 1, "e") + R(ex, y + 5, 1, 1, "e") + R(ex + 2, y + 5, 1, 1, "e"); }   // ∩ : pleased
    if (mode === "closed") return R(x + 5, y + 5, 3, 1, "e") + R(x + 16, y + 5, 3, 1, "e");
    if (mode === "happy") return arc(x + 5) + arc(x + 16);
    return R(x + 5, y + 4, 3, 3, "e cb-eye") + R(x + 16, y + 4, 3, 3, "e cb-eye");
  }
  function blush(x, y) { return R(x + 2, y + 8, 2, 1, "bl") + R(x + 19, y + 8, 2, 1, "bl"); }
  function torso(x, y, mode) { return R(x, y, 23, 13, "o") + eyes(x, y, mode) + (mode === "happy" || mode === "closed" ? blush(x, y) : ""); }
  function legs(x, y, spread) {
    return [x - (spread ? 1 : 0), x + 3, x + 18, x + 21 + (spread ? 1 : 0)].map(function (lx, i) {
      return R(lx, y + 13, 2, 4, "o cb-leg " + (i % 2 ? "cb-leg-b" : "cb-leg-a"));
    }).join("");
  }
  // the logo's arm, with the bicep: lifting only
  function bicep(x, y) { return R(x - 6, y + 5, 6, 2, "o") + R(x - 4, y + 4, 3, 1, "o") + R(x + 23, y + 5, 6, 2, "o") + R(x + 24, y + 4, 3, 1, "o"); }
  // a stick arm: squares [k, dy, w, h], k counted outward from the body's edge, dy down from its top
  var POSE = {
    down: [[0, 7, 2, 1], [1, 8, 1, 4]],
    low: [[0, 7], [1, 8], [2, 9], [3, 10]],
    out: [[0, 7, 4, 1]],
    high: [[0, 7], [1, 6], [2, 5], [3, 4]],
    vee: [[0, 6], [1, 5], [2, 4], [3, 3], [4, 2]],
    up: [[0, 7, 2, 1], [1, 2, 1, 5]],
    hip: [[0, 6, 3, 1], [2, 7, 1, 2], [0, 9, 3, 1]],
    pumpUp: [[0, 7, 3, 1], [2, 5, 1, 2]],
    pumpDn: [[0, 7, 3, 1], [2, 8, 1, 2]]
  };
  function arm(side, x, y, pose) {
    return (POSE[pose] || pose).map(function (a) {
      var w = a[2] || 1, h = a[3] || 1;
      return R(side < 0 ? x - a[0] - w : x + 23 + a[0], y + a[1], w, h, "o");
    }).join("");
  }
  function arms(x, y, l, r) { return arm(-1, x, y, l) + arm(1, x, y, r || l); }

  /* ---------- things he wears and carries ---------- */
  function sweatband(x, y) { return R(x, y + 1, 23, 2, "r") + R(x + 23, y + 1, 2, 1, "r") + G("cb-flap", R(x + 24, y + 2, 1, 2, "r")); }
  function phones(x, y) {
    return R(x - 2, y - 1, 27, 1, "k") + R(x - 3, y, 3, 6, "k") + R(x + 23, y, 3, 6, "k") + R(x - 3, y + 1, 1, 4, "t") + R(x + 25, y + 1, 1, 4, "t");
  }
  function note(nx, ny, cls) { return G("cb-note " + cls, R(nx + 2, ny, 1, 4, "k") + R(nx, ny + 3, 2, 2, "k") + R(nx + 3, ny, 1, 2, "k")); }
  function drops(list) { return list.map(function (d, i) { return G("cb-drop cb-drop" + (i % 3), R(d[0], d[1], 1, 2, "b")); }).join(""); }
  function barbell(x, y, heavy) {
    var s = R(x, y, 43, 1, "k") + R(x + 1, y - 4, 2, 9, "k") + R(x + 40, y - 4, 2, 9, "k");
    if (heavy) s += R(x + 3, y - 3, 1, 7, "k") + R(x + 39, y - 3, 1, 7, "k");
    return s;
  }
  function treadmill(top) {                              // belt on rows top..top+2, console on the right
    var marks = "", i;
    for (i = 0; i < 6; i++) marks += R(9 + i * 6, top + 1, 2, 1, "w");
    return R(5, top, 37, 3, "k") + R(4, top + 3, 3, 1, "k") + R(40, top + 3, 3, 1, "k") + G("cb-belt", marks) +
      R(42, top - 13, 2, 13, "k") + R(39, top - 18, 8, 6, "k") + R(40, top - 17, 6, 4, "t");
  }
  function frames(a, b) { return G("cb-f1", a) + G("cb-f2", b); }

  /* ---------- little pictures ---------- */
  // a picture from rows of characters: key maps a character to a colour class, and anything not in it is left empty
  function pix(x, y, rows, key) {
    var s = "", j, i, n, c;
    for (j = 0; j < rows.length; j++) for (i = 0; i < rows[j].length; i += n) {
      c = rows[j].charAt(i); n = 1;
      while (rows[j].charAt(i + n) === c) n++;
      if (key[c]) s += R(x + i, y + j, n, 1, key[c]);
    }
    return s;
  }
  // one drawing of several, shown in turn: ic-1 … ic-n (claudebod.css). The first is the resting picture
  function turn(n, inner) { return G("ic ic-" + n, inner); }

  /* ---------- Alex ---------- */
  // (x, y) is the top-left of a box 15 wide and 36 tall; his feet are on row y+35.
  // Everything that changes with a pose (eyes, mouth, arms) is drawn by the caller, so poses can be swapped as frames.
  function alexHead(x, y) {
    var face = R(x + 3, y + 4, 9, 5, "sk") + R(x + 4, y + 9, 7, 1, "sk") + R(x + 6, y + 10, 3, 1, "sk");                                                       // face, chin, neck
    return R(x + 6, y, 5, 1, "hr") + R(x + 4, y + 1, 8, 1, "hr") + R(x + 3, y + 2, 9, 1, "hr") + R(x + 3, y + 3, 5, 1, "hr") + R(x + 11, y + 3, 1, 1, "hr") +   // hair, swept from a side part
      R(x + 8, y + 3, 3, 1, "sk") + face + R(x + 4, y + 4, 2, 1, "hr") + R(x + 9, y + 4, 2, 1, "hr");                                                          // eyebrows
  }
  // "tee" (fitted: wide at the shoulder, narrow at the waist), "bare" (the same shape with a six-pack),
  // or "open" (the tee torn down the middle)
  function alexTorso(x, y, kind) {
    var c = kind === "tee" ? "te" : "sk";
    var t = R(x + 2, y + 11, 11, 1, c) + R(x, y + 12, 15, 3, c) + R(x + 2, y + 15, 11, 3, c) + R(x + 3, y + 18, 9, 4, c);
    if (kind === "tee") return t + R(x + 4, y + 16, 3, 1, "te2") + R(x + 8, y + 16, 3, 1, "te2");
    t += R(x + 4, y + 15, 3, 1, "sk2") + R(x + 8, y + 15, 3, 1, "sk2") +                                                            // chest, then six tiles
      [17, 19, 21].map(function (r) { return R(x + 5, y + r, 2, 1, "sk2") + R(x + 8, y + r, 2, 1, "sk2"); }).join("");
    if (kind === "open") t += R(x, y + 12, 4, 3, "te") + R(x + 11, y + 12, 4, 3, "te") + R(x + 2, y + 15, 2, 3, "te") + R(x + 11, y + 15, 2, 3, "te") +
      R(x + 3, y + 18, 1, 4, "te") + R(x + 11, y + 18, 1, 4, "te");
    return t;
  }
  // "std" or "tuck" (knees bent and feet behind him: a pull-up from the front)
  function alexLegs(x, y, kind) {
    if (kind === "tuck")
      return R(x + 3, y + 22, 9, 2, "pa") + R(x + 3, y + 24, 4, 4, "pa") + R(x + 8, y + 24, 4, 4, "pa") +
        R(x + 2, y + 28, 5, 1, "o") + R(x + 2, y + 29, 5, 1, "m") + R(x + 8, y + 28, 5, 1, "o") + R(x + 8, y + 29, 5, 1, "m");
    return R(x + 3, y + 22, 9, 2, "pa") + R(x + 3, y + 24, 4, 10, "pa") + R(x + 8, y + 24, 4, 10, "pa") +
      R(x + 2, y + 34, 5, 1, "o") + R(x + 2, y + 35, 5, 1, "m") + R(x + 8, y + 34, 5, 1, "o") + R(x + 8, y + 35, 5, 1, "m");
  }
  function alexBody(x, y, torso, legs) { return alexHead(x, y) + alexTorso(x, y, torso || "tee") + alexLegs(x, y, legs || "std"); }
  // where he is looking: "r" at the board, "f" at you, "l" over his shoulder
  function alexEyes(x, y, look, cls) { var a = look === "l" ? 4 : 5, b = look === "r" ? 10 : 9; return R(x + a, y + 5, 1, 2, cls || "e") + R(x + b, y + 5, 1, 2, cls || "e"); }
  function alexMouth(x, y, grin) { return R(x + 6, y + 8, 3, 1, "mo") + (grin ? R(x + 5, y + 7, 1, 1, "mo") + R(x + 9, y + 7, 1, 1, "mo") : ""); }
  // arms, written for his right (the reader's right) and mirrored for his left: [dx, dy, w, h, class]
  var ALEX_ARM = {
    down: [[13, 15, 2, 9]],
    hip: [[14, 15, 2, 4], [12, 19, 3, 2]],
    write1: [[15, 12, 2, 2], [17, 10, 2, 2], [19, 8, 2, 2], [21, 6, 2, 2], [23, 5, 1, 2, "ch"]],
    write2: [[15, 13, 2, 2], [17, 12, 2, 2], [19, 10, 2, 2], [21, 8, 2, 2], [23, 7, 1, 2, "ch"]],
    cheer1: [[15, 11, 2, 2], [17, 9, 2, 2], [18, 5, 2, 4], [17, 3, 4, 2]],
    cheer2: [[15, 12, 2, 2], [17, 10, 2, 2], [18, 7, 2, 3], [17, 5, 4, 2]],
    flex: [[15, 12, 4, 2], [15, 11, 2, 1], [17, 7, 2, 5], [16, 5, 3, 2]],
    grab: [[13, 15, 2, 3], [11, 15, 2, 2], [9, 13, 2, 2]],                    // both hands on the collar
    rip: [[15, 13, 2, 2], [17, 12, 2, 2], [19, 11, 2, 2]],                    // flung wide
    hang: [[15, 1, 2, 10], [13, 11, 3, 1]],                                   // straight up to a bar at y+1
    pull: [[15, 10, 2, 5], [13, 14, 3, 2]],                                   // elbows down, hands on a bar at y+11
    rack: [[13, 0, 2, 11]],                                                   // straight up beside the head, palms flat
    lock: [[13, -3, 2, 14]]                                                   // and three rows higher: locked out
  };
  function alexArm(side, x, y, pose, cls) {
    return ALEX_ARM[pose].map(function (a) { return R(side < 0 ? x + 15 - a[0] - a[2] : x + a[0], y + a[1], a[2], a[3], a[4] || cls || "sk"); }).join("");
  }
  // a speech bubble: a word or two in the pixel face, big enough to read on a phone. The tail drops from column `tail`.
  function bubble(x, y, w, text, tail) {
    return R(x + 1, y, w - 2, 1, "k") + R(x, y + 1, w, 7, "k") + R(x + 1, y + 8, w - 2, 1, "k") + R(x + 1, y + 1, w - 2, 7, "w") +
      R(tail, y + 9, 3, 1, "k") + R(tail, y + 10, 2, 1, "k") + R(tail, y + 11, 1, 1, "k") +
      '<text x="' + (x + w / 2) + '" y="' + (y + 6.9) + '" class="bb-say" font-size="7" text-anchor="middle">' + text + "</text>";
  }
  function chalk(x, y, size, text, anchor, cls) {
    return '<text x="' + x + '" y="' + y + '" class="bb-txt' + (cls ? " " + cls : "") + '" font-size="' + size + '"' + (anchor ? ' text-anchor="' + anchor + '"' : "") + ">" + text + "</text>";
  }
  // board items appear in turn: at(12, …) shows its contents from 12% of its board's turn until the board is wiped
  function at(pct, inner) { return G("bb-i bb-i" + (pct < 10 ? "0" : "") + pct, inner); }

  var SCENES = {
    /* ================= Alex and the crab ================= */
    /* the planning session: a blackboard, a pennant, a poster, and the resort on the wall.
       Three boards take turns (.bb-s1 to .bb-s3): the plan, the workouts, the food. On each he draws the first half,
       they trade a word, the crab finishes it, and then they are both pleased.
       The wall keeps its place; everything that stands on the floor sits eight rows lower, which leaves room
       above their heads for speech bubbles. */
    board: function () {
      var ax = 18, ay = 21, cx = 89, cy = 30;
      // --- the room
      var pennant = [[3, 3, 5, 13], [8, 4, 5, 11], [13, 5, 4, 9], [17, 6, 4, 7], [21, 7, 4, 5], [25, 8, 4, 3], [29, 9, 4, 1]]
        .map(function (r) { return R(r[0], r[1], r[2], r[3], "cu"); }).join("") + R(3, 3, 2, 13, "cun") +
        '<text x="6.6" y="11.1" class="bb-wall" font-size="4.3">COLUMBIA</text>';
      var buffalo = [[4, 0, 4], [3, 1, 6], [2, 2, 9], [1, 3, 11], [1, 4, 12], [2, 5, 10], [2, 6, 2], [6, 6, 2], [9, 6, 2], [2, 7, 1], [6, 7, 1], [10, 7, 1]]
        .map(function (r) { return R(88 + r[0], 6 + r[1], r[2], 1, "bb"); }).join("") + R(92, 10, 8, 1, "br") + R(98, 8, 1, 1, "pw");
      var poster = R(87, 3, 14, 20, "bb") + R(88, 4, 12, 11, "pw") + buffalo + R(88, 16, 12, 1, "br") +
        '<text x="94" y="21.6" class="bb-wall" font-size="4.6" text-anchor="middle">BILLS</text>';
      var framed = R(103, 5, 14, 14, "wd2") + R(104, 6, 12, 12, "pw") + '<image href="../favicon.svg" x="105" y="7" width="10" height="10"/>';
      var bell = R(5, 49, 4, 1, "k") + R(4, 50, 1, 2, "k") + R(9, 50, 1, 2, "k") + R(4, 52, 6, 1, "k") + R(3, 53, 8, 3, "k") + R(4, 56, 6, 1, "k");
      var stand = R(40, 41, 2, 15, "wd") + R(79, 41, 2, 15, "wd") + R(38, 56, 6, 1, "wd2") + R(77, 56, 6, 1, "wd2") +
        R(37, 7, 47, 34, "wd") + R(38, 8, 45, 32, "bd") + R(36, 41, 49, 2, "wd2") + R(45, 40, 3, 1, "ch") + R(50, 40, 2, 1, "chy") + R(72, 39, 5, 2, "m");
      var crate = R(87, 47, 27, 10, "wd") + R(87, 47, 27, 1, "wd2") + R(87, 56, 27, 1, "wd2") + R(87, 47, 1, 10, "wd2") + R(113, 47, 1, 10, "wd2") + R(100, 48, 1, 8, "wd2");
      // --- what goes on the board, in the order it is drawn
      function tick(tx, ty) { return R(tx + 3, ty, 1, 1, "chy") + R(tx, ty + 1, 1, 1, "chy") + R(tx + 2, ty + 1, 1, 1, "chy") + R(tx + 1, ty + 2, 1, 1, "chy"); }
      function words(tx, ty, a, b) { return R(tx, ty, a, 1, "ch") + R(tx + a + 1, ty, b, 1, "ch"); }
      var potato = [[2, 0, 4], [1, 1, 6], [0, 2, 8], [0, 3, 7], [1, 4, 5]]
        .map(function (r) { return R(59 + r[0], 32 + r[1], r[2], 1, "ch"); }).join("") + R(62, 33, 1, 1, "bd") + R(64, 35, 1, 1, "bd") + R(60, 34, 1, 1, "bd");
      var arrow = R(68, 34, 5, 1, "ch") + R(71, 33, 1, 1, "ch") + R(71, 35, 1, 1, "ch") + R(70, 32, 1, 1, "ch") + R(70, 36, 1, 1, "ch");
      function dots(x, y0, y1) { var d = "", yy; for (yy = y0; yy <= y1; yy += 2) d += R(x, yy, 1, 1, "bb-dot"); return d; }
      var strong = [[3, 0, 2], [0, 1, 1], [3, 1, 2], [7, 1, 1], [0, 2, 2], [6, 2, 2], [1, 3, 6], [2, 4, 4], [3, 5, 2], [3, 6, 2], [2, 7, 1], [5, 7, 1], [2, 8, 1], [5, 8, 1]]
        .map(function (r) { return R(74 + r[0], 30 + r[1], r[2], 1, "cho"); }).join("");
      var plan =
        at(5, chalk(60.5, 13.6, 5, "THE PLAN", "middle")) +
        at(8, R(41, 16, 1, 14, "ch") + R(41, 29, 22, 1, "ch")) +
        at(11, chalk(44, 16.4, 3.8, "216") + R(43, 17, 2, 1, "chb") + R(45, 18, 1, 1, "chb")) +
        at(14, R(46, 19, 2, 1, "chb") + R(48, 20, 1, 1, "chb")) +
        at(17, R(49, 21, 2, 1, "chb") + dots(50, 23, 27)) +
        at(20, R(51, 22, 1, 1, "chb") + R(52, 23, 1, 1, "chb")) +
        at(23, R(53, 24, 2, 1, "chb") + R(55, 25, 1, 1, "chb")) +
        at(26, R(56, 26, 1, 1, "chb") + chalk(53.4, 33.4, 3.8, "162")) +
        at(29, R(57, 25, 2, 1, "chb")) + at(31, R(59, 24, 2, 1, "chb")) + at(33, R(61, 23, 2, 1, "chb")) +
        at(43, tick(67, 16)) + at(45, words(72, 17, 4, 4)) +
        at(48, tick(67, 20)) + at(50, words(72, 21, 3, 6)) +
        at(53, tick(67, 24)) + at(55, words(72, 25, 5, 3)) +
        at(59, potato) + at(63, arrow) + at(66, strong);
      // board two: where the work goes. He draws the figure; the crab colours it in, one muscle group at a time.
      var fx = 43, fy = 16;
      function fig(parts, cls) { return parts.map(function (r) { return R(fx + r[0], fy + r[1], r[2], r[3], cls); }).join(""); }
      function key(i, cls, name) { return R(63, 17 + i * 5, 3, 3, cls) + chalk(67.5, 19.9 + i * 5, 3.8, name); }
      var work =
        at(5, chalk(60.5, 13.6, 5, "WORKOUTS", "middle")) +
        at(8, fig([[6, 0, 3, 3]], "ch")) + at(11, fig([[7, 3, 1, 1], [3, 4, 9, 2]], "ch")) +                    // head, neck and shoulders
        at(14, fig([[4, 6, 7, 3]], "ch")) + at(17, fig([[5, 9, 5, 4], [4, 13, 7, 1]], "ch")) +                  // chest, middle and hips
        at(20, fig([[1, 4, 2, 5], [0, 9, 2, 4]], "ch")) + at(23, fig([[12, 4, 2, 5], [13, 9, 2, 4]], "ch")) +   // arms
        at(26, fig([[4, 14, 3, 8]], "ch")) + at(29, fig([[8, 14, 3, 8]], "ch")) +                               // legs
        at(31, fig([[3, 22, 4, 1], [8, 22, 4, 1]], "ch")) +
        at(33, fig([[12, 13, 5, 1], [12, 12, 1, 3], [16, 12, 1, 3]], "ch")) +                                   // and a dumbbell in one hand
        at(43, fig([[4, 6, 3, 3], [8, 6, 3, 3]], "cho")) + at(45, key(0, "cho", "CHEST")) +
        at(48, fig([[1, 4, 2, 5], [12, 4, 2, 5], [0, 9, 2, 4], [13, 9, 2, 4]], "chb")) + at(50, key(1, "chb", "ARMS")) +
        at(53, fig([[5, 9, 5, 4]], "chy") + fig([[7, 9, 1, 4], [5, 11, 5, 1]], "bd")) + at(55, key(2, "chy", "CORE")) +
        at(59, fig([[4, 14, 3, 8], [8, 14, 3, 8]], "chg")) + at(63, key(3, "chg", "LEGS")) +
        at(66, chalk(63, 38.1, 3.4, "3X A WEEK", "", "chy"));
      // board three: what he eats. He draws the food (the pizza last); the crab ticks every row and writes the protein floor.
      function shake(sx, sy) { return R(sx + 1, sy, 1, 1, "chb") + R(sx, sy + 1, 3, 5, "ch") + R(sx, sy + 3, 3, 1, "chb"); }
      function px(ox, oy, parts, cls) { return parts.map(function (r) { return R(ox + r[0], oy + r[1], r[2], r[3], cls); }).join(""); }
      var fuel =
        at(5, chalk(60.5, 13.6, 5, "FOOD", "middle")) +
        at(8, shake(41, 16)) + at(11, shake(45, 16)) + at(14, shake(49, 16)) +
        at(17, px(41, 24, [[1, 0, 3, 1], [0, 1, 5, 3], [1, 4, 3, 1]], "cho")) + at(20, px(41, 24, [[5, 2, 2, 1], [7, 1, 1, 1], [7, 3, 1, 1]], "ch")) +   // a drumstick
        at(23, px(51, 24, [[0, 2, 7, 1], [1, 3, 5, 1], [2, 4, 3, 1]], "chb")) + at(26, px(51, 24, [[1, 1, 5, 1], [2, 0, 3, 1]], "ch")) +                 // a bowl of rice
        at(29, px(42, 31, [[0, 0, 8, 1]], "cho")) + at(31, px(42, 31, [[0, 1, 8, 1], [1, 2, 6, 1], [2, 3, 4, 1], [3, 4, 2, 1]], "chy")) +                // a slice of pizza
        at(33, px(42, 31, [[2, 1, 1, 1], [5, 1, 1, 1], [3, 3, 1, 1]], "chr")) +
        at(43, tick(61, 18)) + at(45, chalk(54, 21.4, 3.8, "X3")) + at(48, tick(61, 25)) + at(53, tick(61, 32)) +
        at(55, chalk(74, 20.5, 3.8, "PROTEIN", "middle")) + at(59, chalk(74, 28, 6.5, "165 G", "middle", "chy")) +
        at(63, R(67, 30, 14, 1, "chy")) + at(66, chalk(74, 35, 3.8, "A DAY", "middle"));
      function seg(n, inner) { return G("bb-seg bb-s" + n, inner); }
      function star(sx, sy, cls) { return R(sx + 1, sy, 1, 3, cls) + R(sx, sy + 1, 3, 1, cls); }
      var stars = G("bb-cheer", G("bb-tw", star(39, 9, "chy") + star(33, 17, "y") + star(113, 24, "y")) + G("bb-tw bb-tw2", star(79, 9, "chy") + star(43, 35, "chy") + star(84, 26, "y")));
      // --- the two of them
      var man = alexBody(ax, ay) +
        G("bb-al-write", alexEyes(ax, ay, "r") + alexMouth(ax, ay) + alexArm(-1, ax, ay, "down") + frames(alexArm(1, ax, ay, "write1"), alexArm(1, ax, ay, "write2"))) +
        G("bb-al-watch", alexEyes(ax, ay, "r") + alexMouth(ax, ay) + alexArm(-1, ax, ay, "down") + alexArm(1, ax, ay, "hip")) +
        G("bb-al-cheer", alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) +
          frames(alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1"), alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2")));
      var reachA = [[0, 7], [1, 6], [2, 5], [3, 4], [4, 3], [5, 2]], reachB = [[0, 8, 2, 1], [2, 7], [3, 6], [4, 5], [5, 4]];
      var bot = G("bb-crab", legs(cx, cy) + R(cx, cy, 23, 13, "o") +
        G("bb-cr-watch", eyes(cx, cy) + arms(cx, cy, "low")) +
        G("bb-cr-write", eyes(cx, cy) + arm(1, cx, cy, "low") +
          frames(arm(-1, cx, cy, reachA) + R(cx - 7, cy, 1, 2, "ch"), arm(-1, cx, cy, reachB) + R(cx - 7, cy + 2, 1, 2, "ch"))) +
        G("bb-cr-cheer", eyes(cx, cy, "happy") + blush(cx, cy) + frames(arms(cx, cy, "vee"), arms(cx, cy, "high"))));
      // what they say to each other, one exchange per board, in the wall's own coordinates
      function ask(text, w) { return G("bb-emote bb-ask", bubble(25 - Math.round(w / 2), 17, w, text, 24)); }
      function idea(text, w) { return G("bb-emote bb-idea", bubble(Math.min(117 - w, 101 - Math.round(w / 2)), 25, w, text, 99)); }
      var say = seg(1, ask("162?", 16) + idea("DEAL!", 18)) + seg(2, ask("ABS?", 16) + idea("AT 10%", 21)) + seg(3, ask("PIZZA?", 22) + idea("COUNTED!", 27));
      return { w: 118, h: 65, html: pennant + poster + framed +
        '<g transform="translate(0 8)">' + bell + stand + seg(1, plan) + seg(2, work) + seg(3, fuel) + stars + crate + man + bot + "</g>" + say };
    },
    /* where it started and where it is going: a potato with his hair, and the man himself. Seven acts take turns
       (.og-a1 to .og-a7, timed in claudebod.css): the flex, a hand on the collar, the tee torn off, the six-pack,
       pull-ups, the potato pressed overhead, and last a battle on a handheld screen, fought with lunch. The potato
       watches, and his eyes go wide when there is something to see. */
    origin: function () {
      var px = 1, py = 28, ax = 32, ay = 8, bar = 11;
      // a long, lumpy one: 16 wide, 12 tall, with a tuft of his hair and no enthusiasm
      function spudShape(px, py) {
        return [[5, 0, 5], [3, 1, 9], [1, 2, 13], [0, 3, 15], [0, 4, 16], [0, 5, 16], [0, 6, 16], [0, 7, 16], [1, 8, 15], [1, 9, 14], [2, 10, 12], [4, 11, 8]]
          .map(function (r) { return R(px + r[0], py + r[1], r[2], 1, "pt"); }).join("") +
          R(px + 13, py + 8, 1, 1, "pt2") + R(px + 2, py + 9, 1, 1, "pt2") + R(px + 6, py - 1, 4, 1, "hr") + R(px + 7, py - 2, 2, 1, "hr") +
          R(px - 1, py + 6, 1, 4, "pt2") + R(px + 16, py + 6, 1, 4, "pt2");
      }
      function spudCalm(px, py) {
        return R(px + 4, py + 4, 2, 1, "e") + R(px + 10, py + 4, 2, 1, "e") + R(px + 5, py + 5, 1, 1, "e") + R(px + 11, py + 5, 1, 1, "e") +
          R(px + 7, py + 8, 3, 1, "pt2") + R(px + 6, py + 9, 1, 1, "pt2") + R(px + 10, py + 9, 1, 1, "pt2");
      }
      function spudWide(px, py) {
        return R(px + 4, py + 3, 2, 3, "pw") + R(px + 10, py + 3, 2, 3, "pw") + R(px + 5, py + 4, 1, 1, "e") + R(px + 10, py + 4, 1, 1, "e") + R(px + 7, py + 8, 2, 2, "e");
      }
      function spudLegs(px, py) { return R(px + 4, py + 12, 1, 3, "pt2") + R(px + 3, py + 15, 2, 1, "pt2") + R(px + 11, py + 12, 1, 3, "pt2") + R(px + 11, py + 15, 2, 1, "pt2"); }
      var spud = G("og-spud", spudLegs(px, py) + G("cb-sag", spudShape(px, py) + G("og-pe0", spudCalm(px, py)) + G("og-pe1", spudWide(px, py))) +
        G("cb-drop cb-drop0", R(px + 17, py, 1, 2, "b")));
      var arrow = G("cb-arrow", R(20, 35, 6, 1, "k") + R(24, 34, 1, 1, "k") + R(24, 36, 1, 1, "k") + R(23, 33, 1, 1, "k") + R(23, 37, 1, 1, "k"));
      function shine(list) { return list.map(function (c) { return R(c[0] + 1, c[1], 1, 3, "y") + R(c[0], c[1] + 1, 3, 1, "y"); }).join(""); }
      function face(y, grin) { return alexEyes(ax, y, "f") + alexMouth(ax, y, grin); }
      function both(y, pose, cls) { return alexArm(-1, ax, y, pose, cls) + alexArm(1, ax, y, pose, cls); }
      function act(n, inner) { return G("og-act og-a" + n, inner); }
      var scraps = R(ax - 8, ay + 8, 3, 3, "te") + R(ax + 20, ay + 8, 3, 3, "te");            // what is left of the tee, one piece in each fist
      // 1 · the tee, and a flex
      var a1 = alexBody(ax, ay) + alexEyes(ax, ay, "f") +
        frames(alexMouth(ax, ay, true) + both(ay, "flex") + shine([[25, 9], [51, 7]]), alexMouth(ax, ay) + both(ay, "down"));
      // 2 · he takes hold of the collar   3 · and the tee does not survive it
      var a2 = alexBody(ax, ay) + face(ay) + both(ay, "grab");
      var a3 = alexBody(ax, ay, "open") + face(ay, true) + both(ay, "rip") + scraps;
      // 4 · the six-pack
      var a4 = alexBody(ax, ay, "bare") + face(ay, true) + frames(both(ay, "flex") + shine([[25, 9], [51, 7]]), both(ay, "hip"));
      // 5 · pull-ups: the bar stays put, he goes from a dead hang (y = bar − 1) to chin over it (y = bar − 11)
      var rig = R(ax - 3, bar, 22, 1, "k") + R(ax - 3, bar, 1, 33, "k") + R(ax + 18, bar, 1, 33, "k") + R(ax - 4, 43, 3, 1, "k") + R(ax + 17, 43, 3, 1, "k");
      var a5 = rig + frames(alexBody(ax, bar - 1, "bare", "tuck") + face(bar - 1) + both(bar - 1, "hang"),
        alexBody(ax, bar - 11, "bare", "tuck") + face(bar - 11, true) + both(bar - 11, "pull"));
      function at(dx, dy, html) { return '<g transform="translate(' + dx + " " + dy + ')">' + html + "</g>"; }
      // 6 · the potato goes overhead: off the palms and up three rows to lockout
      function lifted(y, pose) { return spudLegs(ax - 1, y) + alexBody(ax, ay, "bare") + spudShape(ax - 1, y) + spudWide(ax - 1, y) + both(ay, pose); }
      var a6 = frames(lifted(-2, "rack") + face(ay), lifted(-5, "lock") + face(ay, true) + shine([[25, 1], [51, -1]]));
      // 7 · cut to a handheld: a monster battle, fought with lunch. The screen is 55 squares by 40 and stands on the
      //      floor, over the potato and the arrow. The potato throws a ball and out comes junk food; Alex throws one and
      //      out comes meal prep; Alex uses Claude Bod (the crab crosses the screen), and it is very effective. Every
      //      piece is one group, shown between two moments of the loop by a bt-* keyframe set (claudebod.css).
      function bt(name, inner) { return G("bt bt-" + name, inner); }
      function words(x, y, size, text) { return '<text x="' + x + '" y="' + y + '" class="bt-txt" font-size="' + size + '">' + text + "</text>"; }
      function say(name, l1, l2) { return bt(name, words(3, 33.7, 4.3, l1) + (l2 ? words(3, 37.9, 4.3, l2) : "")); }
      function plat(x, y, w) {                                      // a patch of grass to stand on, 5 rows
        return R(x + 4, y, w - 8, 1, "bt-g1") + R(x + 1, y + 1, w - 2, 1, "bt-g1") + R(x, y + 2, w, 1, "bt-g1") + R(x + 1, y + 3, w - 2, 1, "bt-g2") + R(x + 4, y + 4, w - 8, 1, "bt-g2");
      }
      function hpBox(x, y, name, bars) {                            // a name and a bar, 26 by 8
        return R(x, y, 26, 8, "bt-k") + R(x + 1, y + 1, 24, 6, "bt-w") + words(x + 2.4, y + 4.3, 3.5, name) + R(x + 2, y + 5, 22, 1, "bt-tr") + bars;
      }
      function ball(x, y, top) {
        return R(x + 1, y, 3, 1, top) + R(x, y + 1, 5, 1, top) + R(x, y + 2, 5, 1, "e") + R(x + 2, y + 2, 1, 1, "pw") + R(x, y + 3, 5, 1, "pw") + R(x + 1, y + 4, 3, 1, "pw");
      }
      function popped(x, y, top) {                                  // the two halves apart, and the light that comes out
        return R(x - 3, y + 2, 11, 1, "bt-fl") + R(x + 2, y - 4, 1, 12, "bt-fl") + R(x, y, 5, 5, "bt-fl") + R(x - 1, y + 1, 7, 3, "bt-fl") +
          R(x - 2, y - 1, 1, 1, "bt-fl") + R(x + 6, y - 1, 1, 1, "bt-fl") + R(x - 2, y + 5, 1, 1, "bt-fl") + R(x + 6, y + 5, 1, 1, "bt-fl") +
          R(x + 1, y - 3, 3, 1, top) + R(x, y - 2, 5, 1, top) + R(x, y + 6, 5, 1, "pw") + R(x + 1, y + 7, 3, 1, "pw");
      }
      var junk = pix(29, 12, [".BBBBBBB.", "BBsBBsBBB", "BBBBBBBBB", "GGGGGGGGG", "YYYYYYYYY", "PPPPPPPPP", ".bbbbbbb."], { B: "ck3", s: "fl", G: "hk", Y: "y", P: "ck2", b: "ck" }) +
        pix(39, 11, ["Y.Y.YY", "YyYyYY", "YyYyYy", "RRRRRR", "RRWWRR", "RRRRRR", ".RRRR.", ".RRRR."], { Y: "chy", y: "y", R: "r", W: "pw" }) +
        pix(46, 10, ["...S.", "..S..", "WWWWW", "CCCCC", "CWWWC", "CCCCC", "CCCCC", ".CCC.", ".CCC."], { S: "b", W: "pw", C: "r" });
      var prep = pix(5, 18, [".LL....", "LLLLLLl", "LLLLLLl", ".CCCCC.", "C.....C", "CFFFFFC", "CSSSSsC", "CSSSSsC", "CSSSSsC", "CSSSSsC", ".CCCCC."], { L: "b", l: "b2", C: "pw", S: "pt", s: "pt2", F: "fm" }) +
        pix(13, 23, ["...CCCCC....", ".CCgCCgCC.VV", "CCgCCgCCgCVV", ".CCCCCCCCC.v", "PPPPPPPPPPPP", ".pppppppppp."], { C: "ck3", g: "ck2", P: "pw", p: "bn", V: "hk", v: "hk2" });
      function back(x, y, arms) {                                   // Alex from behind, as act 6 left him: the hair, a bare back, and whatever his arms are doing
        return R(x + 6, y, 5, 1, "hr") + R(x + 4, y + 1, 8, 1, "hr") + R(x + 3, y + 2, 9, 7, "hr") + R(x + 2, y + 5, 1, 2, "sk") + R(x + 12, y + 5, 1, 2, "sk") +
          R(x + 5, y + 9, 5, 1, "sk") + R(x + 3, y + 10, 9, 1, "sk") + R(x + 1, y + 11, 13, 1, "sk") + R(x - 1, y + 12, 17, 4, "sk") + R(x + 2, y + 16, 11, 6, "sk") +
          R(x + 7, y + 11, 1, 11, "sk2") + R(x + 2, y + 16, 1, 6, "sk2") + R(x + 12, y + 16, 1, 6, "sk2") + arms;
      }
      var armDown = R(3, 26, 3, 8, "sk") + R(17, 26, 3, 8, "sk"), armUp = R(3, 26, 3, 8, "sk") + R(18, 19, 3, 3, "sk") + R(19, 15, 3, 5, "sk");
      function mini(x, y) {                                         // the crab at half size: Claude Bod, on its way
        return R(x - 3, y + 1, 2, 1, "pw") + R(x - 5, y + 3, 3, 1, "pw") + R(x - 3, y + 5, 2, 1, "pw") +
          R(x, y, 11, 6, "o") + R(x + 2, y + 2, 2, 2, "e") + R(x + 7, y + 2, 2, 2, "e") + R(x, y + 6, 1, 2, "o") + R(x + 2, y + 6, 1, 2, "o") + R(x + 8, y + 6, 1, 2, "o") + R(x + 10, y + 6, 1, 2, "o");
      }
      var bang = R(36, 9, 1, 11, "y") + R(31, 14, 11, 1, "y") + R(33, 11, 1, 1, "y") + R(39, 11, 1, 1, "y") + R(33, 17, 1, 1, "y") + R(39, 17, 1, 1, "y") + R(34, 12, 5, 5, "y") + R(35, 13, 3, 3, "pw");
      var stripes = "", sy;
      for (sy = 2; sy < 30; sy += 4) stripes += R(0, sy, 55, 1, "bt-bg2");
      var a7 = '<clipPath id="og-scr"><rect x="0" y="4" width="55" height="40"/></clipPath><clipPath id="og-foe"><rect x="0" y="4" width="55" height="19"/></clipPath>' +
        '<g clip-path="url(#og-scr)">' + at(0, 4,
          R(0, 0, 55, 40, "bt-bg") + stripes + plat(27, 16, 27) + plat(0, 26, 31) +
          bt("foeT", spudLegs(35, 4) + spudShape(35, 4) + spudCalm(35, 4)) +
          bt("b1", ball(31, 8, "ck2")) + bt("b2", ball(27, 4, "ck2")) + bt("b3", ball(26, 9, "ck2")) + bt("b4", ball(28, 14, "ck2")) + bt("b5", popped(28, 14, "ck2")) +
          bt("foeBox", hpBox(1, 1, "JUNK FOOD", bt("hp4", R(3, 6, 22, 1, "bt-hp")) + bt("hp3", R(3, 6, 14, 1, "bt-hp")) + bt("hp2", R(3, 6, 8, 1, "bt-hp2")) + bt("hp1", R(3, 6, 3, 1, "bt-hp3")))) +
          bt("meT", back(4, 10, armDown)) + bt("meT2", back(4, 10, armUp)) +
          bt("q1", ball(22, 11, "o")) + bt("q2", ball(26, 9, "o")) + bt("q3", ball(27, 15, "o")) + bt("q4", ball(24, 23, "o")) + bt("q5", popped(24, 23, "o")) +
          bt("prep", prep) + bt("meBox", hpBox(28, 21, "MEAL PREP", R(30, 26, 22, 1, "bt-hp")))) +
        '<g clip-path="url(#og-foe)">' + at(0, 4, bt("junk", junk)) + "</g>" +
        at(0, 4, bt("c1", mini(14, 16)) + bt("c2", mini(18, 13)) + bt("c3", mini(22, 11)) + bt("bang", bang) + R(0, 29, 55, 11, "bt-k") + R(1, 30, 53, 9, "bt-w") +
          say("tA", "POTATO wants to battle!") + say("tC", "POTATO sent out", "JUNK FOOD!") + say("tF", "Go! MEAL PREP!") +
          say("tG", "ALEX used CLAUDE BOD!") + bt("tI", words(3, 37.9, 4.3, "It is very effective!")) +
          frames(R(49, 36, 3, 1, "r") + R(50, 37, 1, 1, "r"), "")) + "</g>";
      return { w: 55, h: 44, html: spud + arrow + G("og-scrap", scraps) +
        [a1, a2, a3, a4, a5, a6, a7].map(function (a, i) { return act(i + 1, a); }).join("") };
    },

    /* ================= lifting: the logo's arms ================= */
    /* the logo itself. Drawn at lockout; the rack position is 7 rows lower */
    press: function (o) {
      var y = 13;
      return { h: 30, html:
        G("cb-bar", barbell(2, 4, o.build) + R(6, 4, 1, 1, "o") + R(40, 4, 1, 1, "o")) +
        R(6, 4, 1, 14, "o cb-arm") + R(40, 4, 1, 14, "o cb-arm") +
        legs(X, y) + torso(X, y) + bicep(X, y) + G("cb-strain", R(X + 24, y + 1, 1, 2, "b")) };
    },
    /* back squat: the bar on the shoulders, the top drops 3 rows, the legs take it */
    squat: function () {
      var y = 6;
      return { h: 23, html: legs(X, y) + G("cb-top", barbell(2, y - 1) + R(6, y - 1, 1, 6, "o") + R(40, y - 1, 1, 6, "o") + torso(X, y) + bicep(X, y)) };
    },
    /* deadlift: the bar hangs from straight arms and starts on the floor */
    deadlift: function () {
      var y = 2;
      return { h: 19, html: legs(X, y) + G("cb-top", torso(X, y) + bicep(X, y) + R(6, y + 7, 1, 2, "o") + R(40, y + 7, 1, 2, "o") +
        barbell(2, y + 9) + R(6, y + 9, 1, 1, "o") + R(40, y + 9, 1, 1, "o")) };
    },
    /* pull-up: a rig, a dead hang, 8 rows of travel */
    pullup: function () {
      var y = 12;
      return { h: 30, html:
        R(0, 1, 47, 1, "k") + R(0, 1, 2, 29, "k") + R(45, 1, 2, 29, "k") +
        R(6, 2, 1, 15, "o cb-arm") + R(40, 2, 1, 15, "o cb-arm") + R(6, 1, 1, 1, "o") + R(40, 1, 1, 1, "o") +
        G("cb-all", legs(X, y) + torso(X, y) + bicep(X, y)) };
    },
    /* dumbbell press, one side at a time */
    dumbbell: function () {
      var y = 10;
      function side(ax, cls) {
        return G(cls, R(ax, y - 1, 1, 6, "o cb-fx-arm") +
          G("cb-fx-fist", R(ax - 3, y - 3, 7, 1, "k") + R(ax - 4, y - 4, 2, 3, "k") + R(ax + 3, y - 4, 2, 3, "k") + R(ax - 1, y - 4, 3, 3, "o")));
      }
      return { h: 27, html: legs(X, y) + torso(X, y) + bicep(X, y) + side(6, "cb-fa") + side(40, "cb-fb") };
    },
    /* a farmer's carry of paperwork, for the archive */
    carry: function () {
      var y = 2;
      function box(bx) {
        return R(bx, y + 9, 7, 7, "k") + R(bx + 1, y + 10, 5, 5, "w") + R(bx + 2, y + 11, 3, 1, "m") + R(bx + 2, y + 13, 3, 1, "m") +
          R(bx + 1, y + 8, 2, 1, "w") + R(bx + 4, y + 7, 2, 2, "w");
      }
      return { h: 20, html: legs(X, y) + G("cb-top", torso(X, y) + bicep(X, y) + R(6, y + 7, 1, 2, "o") + R(40, y + 7, 1, 2, "o") + box(3) + box(37)) };
    },

    /* ================= everything else: stick arms ================= */
    /* the morning weigh-in. o.value lands on the display; o.happy is how he takes it */
    scale: function (o) {
      var y = 3, v = o.value != null ? String(o.value) : "---";
      var wait = eyes(X, y) + arms(X, y, "low"), read = o.happy ? eyes(X, y, "happy") + blush(X, y) + arms(X, y, "vee") : eyes(X, y) + arms(X, y, "out");
      var spark = o.happy ? G("cb-read-on", G("cb-twinkle", R(4, 2, 1, 3, "y") + R(3, 3, 3, 1, "y") + R(42, 5, 1, 3, "y") + R(41, 6, 3, 1, "y"))) : "";
      return { h: 27, html:
        R(X - 3, 20, 29, 6, "k") + R(X - 4, 25, 31, 1, "k") + R(X + 3, 21, 17, 4, "w") +
        '<text x="' + (X + 11.5) + '" y="24.45" class="cb-read cb-read-on" text-anchor="middle">' + v + "</text>" +
        '<text x="' + (X + 11.5) + '" y="24.45" class="cb-read cb-read-off" text-anchor="middle">- - -</text>' +
        spark + G("cb-top", legs(X, y) + R(X, y, 23, 13, "o") + G("cb-read-off", wait) + G("cb-read-on", read)) };
    },
    /* a protein shake in one hand, a plate of chicken in the other */
    fuel: function () {
      var y = 5;
      function shake(sy) { return R(X - 8, sy + 2, 4, 5, "k") + R(X - 7, sy + 3, 2, 3, "w") + R(X - 7, sy, 2, 2, "b"); }
      function plate(py) {                               // a drumstick, bone to the left, and something green; the rim is row py+5
        var px = X + 26;
        return R(px, py + 5, 9, 1, "k") + R(px + 2, py + 6, 5, 1, "k") +
          R(px, py + 1, 1, 3, "bn") + R(px + 1, py + 2, 2, 1, "bn") +
          R(px + 4, py, 3, 1, "ck") + R(px + 3, py + 1, 5, 3, "ck") + R(px + 4, py + 4, 3, 1, "ck") + R(px + 5, py + 1, 2, 1, "ck2") +
          R(px + 7, py + 4, 2, 1, "t");
      }
      return { h: 22, html: legs(X, y) + torso(X, y) + frames(
        arm(-1, X, y, "high") + shake(y) + arm(1, X, y, "low") + plate(y + 6),
        arm(-1, X, y, "low") + shake(y + 6) + arm(1, X, y, "high") + plate(y - 1)) };
    },
    /* batch-cook Sunday: a hat, a pan, and something flipping in it */
    cook: function () {
      var y = 11;
      // a toque: three puffs over a band, outlined so it reads on white
      var hat = R(X + 3, y - 8, 17, 5, "k") + R(X + 4, y - 9, 4, 1, "k") + R(X + 9, y - 9, 5, 1, "k") + R(X + 15, y - 9, 4, 1, "k") + R(X + 6, y - 3, 11, 3, "k") +
        R(X + 4, y - 7, 15, 3, "w") + R(X + 5, y - 8, 2, 1, "w") + R(X + 10, y - 8, 3, 1, "w") + R(X + 16, y - 8, 2, 1, "w") + R(X + 7, y - 4, 9, 3, "w");
      var pan = R(X + 27, y + 7, 2, 1, "k") + R(X + 29, y + 6, 6, 2, "k");
      return { h: 28, html: legs(X, y) + torso(X, y) + hat + arm(-1, X, y, "hip") + arm(1, X, y, "out") + pan +
        G("cb-flip", R(X + 30, y + 4, 4, 2, "y")) };
    },
    /* the coach: a cap, a clipboard, and three boxes to tick */
    coach: function () {
      var y = 9, bx = X - 11, by = y + 2, i, rows = "";
      for (i = 0; i < 3; i++) rows += R(bx + 4, by + 3 + i * 3, 3, 1, "m") + G("cb-tick cb-tick" + i, R(bx + 2, by + 3 + i * 3, 1, 1, "t"));
      var cap = R(X + 3, y - 4, 17, 1, "b") + R(X + 1, y - 3, 21, 3, "b") + R(X - 2, y, 27, 1, "b");
      return { h: 26, html: legs(X, y) + torso(X, y) + cap +
        arm(-1, X, y, [[0, 7, 2, 1]]) + R(bx, by, 9, 12, "k") + R(bx + 1, by + 1, 7, 10, "w") + R(bx + 3, by - 1, 3, 2, "m") + rows +
        frames(arm(1, X, y, "pumpUp") + R(X + 25, y + 2, 1, 3, "y"), arm(1, X, y, "pumpDn") + R(X + 25, y + 10, 1, 3, "y")) };
    },
    /* the daily grade, held up like a round card. o.value is the letter */
    grade: function (o) {
      var y = 13, v = (o.value != null ? String(o.value) : "A").replace("−", "-");
      return { h: 30, html:
        G("cb-sign", R(5, 2, 37, 10, "k") + R(6, 3, 35, 8, "w") + '<text x="23.5" y="9.7" class="cb-read cb-grade" text-anchor="middle">' + v + "</text>") +
        R(6, 12, 1, 8, "o cb-arm") + R(40, 12, 1, 8, "o cb-arm") + R(6, 20, 6, 1, "o") + R(35, 20, 6, 1, "o") +
        legs(X, y) + torso(X, y) };
    },
    /* the tape measure: the other scale. A yellow tape in a roll, four squares tall: marks along the top edge, a darker
       bottom edge (a white one with marks all the way down read as a row of teeth). Ten drawings, shown in turn by
       tp-1 … tp-10 (claudebod.css): he holds the roll up, rolls it out across his front from one claw to the other,
       pulls it round his middle, looks down, and the reading (o.value) comes up on a piece of the tape */
    tape: function (o) {
      var y = 10, v = o.value != null ? String(o.value) : "--";
      var REACH = [[0, 7, 4, 1]], PINCH = [[0, 7, 5, 1]], HOLD = [[0, 5, 3, 1], [2, 6, 1, 1], [0, 7, 3, 1]];   // arms that stay above the tape
      function ticks(x0, x1, top) {                                // a mark every other square, a long one every fourth
        for (var s = "", i = x0; i < x1; i++) if ((i - X) % 2 === 0) s += R(i, top, 1, (i - X) % 4 === 0 ? 2 : 1, "e");
        return s;
      }
      function strip(x0, x1) { return R(x0, y + 8, x1 - x0, 3, "tm") + R(x0, y + 11, x1 - x0, 1, "tm2") + ticks(x0, x1, y + 8); }
      function roll(x, top, n) {
        return R(x, top, n, n, "tm") + (n > 3 ? R(x + 1, top + 1, n - 2, n - 2, "e") + (n > 4 ? R(x + 2, top + 2, n - 4, n - 4, "tm") : "") : R(x + 1, top + 1, 1, 1, "e"));
      }
      function shown(top) { return roll(X + 25, top, 5) + R(X + 29, top + 5, 1, 2, "tm") + R(X + 29, top + 7, 1, 1, "r"); }   // held up, the loose end hanging
      function step(n, inner) { return G("tp tp-" + n, inner); }
      function rolling(n, rx, size, left) {                        // the tape so far, pinned under his right claw, and the roll on its way to the left one
        return step(n, eyes(X, y) + strip(rx + size, X + 28) + R(X + 28, y + 8, 1, 4, "r") + roll(rx, y + 12 - size, size) + arm(-1, X, y, left || REACH) + arm(1, X, y, PINCH));
      }
      var band = strip(X - 1, X + 24) + R(X - 1, y + 8, 1, 4, "tm2") + R(X + 23, y + 8, 1, 4, "tm2") + R(X + 15, y + 7, 1, 6, "r");   // round his middle; the red mark is where it reads
      var reading = R(X + 1, 0, 21, 7, "tm") + ticks(X + 1, X + 22, 0) + R(X + 10, 7, 3, 1, "tm") + R(X + 11, 8, 1, 1, "tm") +
        '<text x="' + (X + 11.5) + '" y="6" class="cb-read cb-tape-n" text-anchor="middle">' + v + "&quot;</text>" +
        (o.happy ? G("cb-twinkle", R(X - 3, 2, 1, 3, "pw") + R(X - 4, 3, 3, 1, "pw") + R(X + 25, 4, 1, 3, "pw") + R(X + 24, 5, 3, 1, "pw")) : "");
      return { h: 27, html: legs(X, y) + R(X, y, 23, 13, "o") +
        step(1, eyes(X, y) + arm(-1, X, y, "down") + frames(arm(1, X, y, "high") + shown(y - 1), arm(1, X, y, [[0, 6], [1, 5], [2, 4], [3, 3]]) + shown(y - 2))) +
        step(2, eyes(X, y) + arm(-1, X, y, REACH) + arm(1, X, y, [[0, 7, 2, 1]]) + roll(X + 25, y + 7, 5)) +
        rolling(3, X + 17, 5) + rolling(4, X + 9, 4) + rolling(5, X + 1, 4) + rolling(6, X - 8, 3, PINCH) +
        step(7, eyes(X, y) + strip(X - 3, X + 26) + R(X + 25, y + 8, 1, 4, "r") + arms(X, y, HOLD)) +
        step(8, eyes(X, y) + band + arms(X, y, HOLD)) +
        step(9, R(X + 5, y + 5, 3, 2, "e") + R(X + 16, y + 5, 3, 2, "e") + band + arms(X, y, HOLD)) +
        step(10, reading + (o.happy ? eyes(X, y, "happy") + blush(X, y) : eyes(X, y)) + band + arms(X, y, HOLD)) };
    },
    /* the treadmill, with headphones: where most of the deficit comes from */
    walk: function () {
      var y = 5;
      return { h: 27, html: treadmill(22) + note(2, 1, "cb-n1") + note(6, 5, "cb-n2") + legs(X, y) +
        G("cb-top", torso(X, y) + phones(X, y) + frames(arm(-1, X, y, "low") + arm(1, X, y, "out"), arm(-1, X, y, "out") + arm(1, X, y, "low"))) };
    },
    /* the same treadmill, faster, in a sweatband */
    run: function () {
      var y = 5;
      return { h: 27, html: treadmill(22) + legs(X, y) +
        G("cb-top", torso(X, y) + sweatband(X, y) + frames(arm(-1, X, y, "pumpUp") + arm(1, X, y, "pumpDn"), arm(-1, X, y, "pumpDn") + arm(1, X, y, "pumpUp"))) +
        drops([[X - 2, y + 2], [X + 27, y + 3], [X - 4, y + 5]]) };
    },
    /* outside, headphones on, the neighbourhood going by, and the audiobook playing in his head: a thought bubble with
       a dungeon in it. A cat in a tiara with laser eyes, and a man in a zipped leather vest, a cape, a bandana over
       his mouth, heart boxers and one spiked gauntlet, back to back, see off a slime and a horned thing. The pieces
       that come and go are .dd groups, on between two moments of a 7.2 s loop (dd-* in claudebod.css); with nothing
       moving, all four stand there. The scene is 54 squares wide so that a square is six pixels on a phone. */
    stroll: function () {
      var W2 = 54, bx = 1, by = 1, x = 15, y = 41, g = y + 17;        // the scene's width; where the inside of the bubble starts; the crab; the ground
      function pine(tx) { return R(tx + 2, g - 11, 1, 2, "t") + R(tx + 1, g - 9, 3, 2, "t") + R(tx, g - 7, 5, 3, "t") + R(tx + 2, g - 4, 1, 4, "k"); }
      function lamp(lx) { return R(lx + 2, g - 14, 1, 14, "k") + R(lx, g - 15, 5, 1, "k") + R(lx + 1, g - 14, 3, 2, "y"); }
      function bush(sx) { return R(sx, g - 3, 4, 3, "t") + R(sx + 1, g - 4, 2, 1, "t"); }
      function block(o) { return pine(o + 1) + lamp(o + 12) + bush(o + 22) + pine(o + 31) + bush(o + 41) + pine(o + 50) + bush(o + 58); }   // 64 squares, then again
      var dashes = "", i;
      for (i = 0; i < 9; i++) dashes += R(i * 8, g + 2, 3, 1, "m");
      function dd(name, inner, on) { return G("dd dd-" + name + (on ? " dd-on" : ""), inner); }
      function put(dx, dy, rows, key) { return pix(bx + dx, by + dy, rows, key); }
      var cloud = R(bx + 1, by - 1, 50, 1, "k") + R(bx, by, 52, 1, "k") + R(bx - 1, by + 1, 54, 28, "k") + R(bx, by + 29, 52, 1, "k") + R(bx + 1, by + 30, 50, 1, "k") +
        R(bx + 1, by, 50, 1, "dz") + R(bx, by + 1, 52, 28, "dz") + R(bx + 1, by + 29, 50, 1, "dz") +
        R(bx, by + 26, 52, 1, "dz3") + R(bx, by + 27, 52, 2, "dz2") + R(bx + 1, by + 29, 50, 1, "dz2") +
        R(x + 23, y - 8, 3, 3, "k") + R(x + 20, y - 4, 2, 2, "k");                                // the two small puffs up from his head
      // the wall: a few courses of stone, drawn as the mortar between them
      var wall = [[2, 4, 9], [14, 4, 6], [5, 9, 8], [44, 3, 6], [38, 8, 5], [1, 14, 5], [12, 13, 7]].map(function (c) {
        return R(bx + c[0], by + c[1], c[2], 1, "dz4") + R(bx + c[0] + (c[2] >> 1), by + c[1] - 2, 1, 2, "dz4");
      }).join("");
      // the man, facing right: H hair · k the bandana, K its knot · s skin, S its shadow · j the vest, J its zip and collar · w boxers · r hearts · g the gauntlet, G its spikes
      var CK = { H: "hr", k: "kb", K: "kb2", s: "sk", S: "sk2", e: "e", j: "lj", J: "lj2", w: "pw", r: "r", g: "gt", G: "gt2", c: "cp", C: "cp2" };
      var head = [
        ".....HHHHHH",
        "....HHHHHHHH",
        "....HHHsssss",
        "....HHsseses",
        "...kkkkkkkkk",
        "..KK.skkkkkk",
        ".......kkkk"];
      var below = [                                                  // the heart boxers, and nothing below them
        ".....rwrwwrwr",
        ".....rrrwwrrr",
        ".....wrwwwwrw",
        ".....sss..sss",
        ".....sSs..sSs",
        ".....sss..sss",
        ".....sss..sss",
        ".....sss..sss",
        ".....ssss.ssss"];
      var manIdle = ["", ""].concat(head, [
        "...ssjjjkkjjjss",
        "..sssjjJjjJjjsss",
        "..sSsjjjjJjjjsSs",
        "..sssjjjjJjjjsss",
        "..sss.jjjJjj.gggg",
        "..ss..jjjJjj.ggggG",
        "..ss.wwwwwwwwgggg",
        ".....rwrwwrwrggggG",
        ".....rrrwwrrr.G.G"], below.slice(2));
      var manHit = ["", ""].concat(head, [
        "...ssjjjkkjjjss..gggg",
        "..sssjjJjjJjjssssggggG",
        "..sSsjjjjJjjjsSssgggg",
        "..sssjjjjJjjj....ggggG",
        "..sss.jjjJjj......G.G",
        "..ss..jjjJjj",
        "..ss.wwwwwwww"], below);
      var manWin = [
        "..............G.G",
        ".............gggg",
        ".....HHHHHH..ggggG",
        "....HHHHHHHH.gggg",
        "....HHHsssss.gggg",
        "....HHsseses.sss",
        "...kkkkkkkkk.sss",
        "..KK.skkkkkk.sss",
        ".......kkkk..sss",
        "...ssjjjkkjjjsss",
        "..sssjjJjjJjjss",
        "..sSsjjjjJjjj",
        "..sssjjjjJjjj",
        "..sss.jjjJjj",
        "..ss..jjjJjj",
        "..ss.wwwwwwww"].concat(below);
      // the cape hangs behind all of that: clasped at both shoulders and wide at the hem. Two drawings, so it moves
      var capeA = ["", "", "", "", "", "", "", "", "",
        "..c............c",
        ".c",
        ".c",
        ".cc",
        ".cCc",
        ".cCcc",
        ".cCcc",
        "ccCcc",
        "cCccc",
        "cCccc",
        "cCCcc",
        "ccCcc",
        "cccCc",
        "cc.cc"];
      var capeB = ["", "", "", "", "", "", "", "", "",
        "..c............c",
        ".c",
        ".c",
        ".cc",
        "ccCc",
        "ccCcc",
        "cCccc",
        "cCccc",
        ".cCcc",
        ".cCcc",
        "ccCcc",
        "cCCcc",
        "ccCCc",
        "c.cc"];
      function man(dx, rows, still) { return (still ? put(dx, 1, capeB, CK) : G("dd-slow", frames(put(dx, 1, capeA, CK), put(dx, 1, capeB, CK)))) + put(dx, 1, rows, CK); }
      // the cat, facing left: a tiara, a striped tail, and eyes that are already glowing
      var CT = { f: "ck3", d: "ck2", c: "fl", L: "lz", l: "lz2", Y: "y", p: "r" };
      var cat = [
        "..Y.Y.....f",
        "f.YYY.f..fd",
        "fffffff..d",
        "fLLfLLf..ff",
        "fLLfLLf...d",
        "fffpffffdff",
        ".fcccfdfdff",
        ".fccffdfdff",
        ".ff.ff.f.ff"];
      var catFire = cat.slice(); catFire[3] = "fllfllf..ff"; catFire[4] = "fllfllf...d";
      var slime = ["..ggg", ".ggggg", "ggggggg", "gkggkgg", "ggggggg", "gGgggGg"], SK = { g: "hk", G: "hk2", k: "e", w: "pw" };
      var imp = ["h........h", "hh......hh", ".pppppppp", "pppppppppp", "pkyyppkyyp", "pkyyppkyyp", "pppppppppp", "pttpttpttp", "pPPPPPPPPp", "pppppppppp", ".pppppppp", ".ppp..ppp", "pppp..pppp"],
        IK = { p: "dm", P: "dm2", h: "fl", y: "y", k: "e", t: "pw", w: "pw" };
      function white(rows) { return rows.map(function (r) { return r.replace(/[^.]/g, "w"); }); }
      function bar(dx, dy, n, cls) { return R(bx + dx, by + dy, 7, 1, "dz2") + R(bx + dx, by + dy, n, 1, cls); }
      function poof(dx, dy) { return R(bx + dx + 3, by + dy, 1, 7, "pw") + R(bx + dx, by + dy + 3, 7, 1, "pw") + R(bx + dx + 1, by + dy + 1, 1, 1, "y") + R(bx + dx + 5, by + dy + 1, 1, 1, "y") + R(bx + dx + 1, by + dy + 5, 1, 1, "y") + R(bx + dx + 5, by + dy + 5, 1, 1, "y"); }
      function beam(o) {                                             // two squares thick, from the cat's eyes into the slime
        var s2 = R(bx + 4, by + 20, 8, 2, "lz"), k;
        for (k = 5 + o; k < 11; k += 4) s2 += R(bx + k, by + 20, 2, 1, "lz2");
        return s2 + R(bx + 3, by + 19, 1, 4, "lz2") + R(bx + 2, by + 20, 1, 2, "lz2");
      }
      var inside = wall +
        dd("slime", put(1, 20, slime, SK) + bar(1, 17, 7, "bt-hp"), true) +
        dd("imp", put(41, 13, imp, IK) + bar(43, 10, 7, "bt-hp"), true) +
        dd("idle", man(22, manIdle), true) +
        dd("hit", put(41, 13, white(imp), IK) + bar(43, 10, 2, "bt-hp3") + man(23, manHit, true) + R(bx + 46, by + 5, 1, 5, "y") + R(bx + 44, by + 7, 5, 1, "y")) +
        dd("poofB", poof(43, 15)) +
        dd("win", man(22, manWin) + G("cb-twinkle", R(bx + 43, by + 2, 1, 3, "y") + R(bx + 42, by + 3, 3, 1, "y") + R(bx + 17, by + 11, 1, 3, "y") + R(bx + 16, by + 12, 3, 1, "y"))) +
        dd("cat", put(10, 17, cat, CT), true) +
        dd("zap", put(1, 20, white(slime), SK) + bar(1, 17, 2, "bt-hp3") + put(10, 17, catFire, CT) + G("dd-fast", frames(beam(0), beam(2)))) +
        dd("poofA", poof(1, 19));
      return { w: W2, h: g + 4, clip: true, html: G("cb-scroll", block(0) + block(64)) + R(0, g, W2, 1, "k") + G("cb-road", dashes) +
        note(x - 7, y - 3, "cb-n1") + note(x - 8, y + 6, "cb-n2") + legs(x, y) +
        G("cb-top", torso(x, y, "happy") + phones(x, y) + frames(arm(-1, x, y, "low") + arm(1, x, y, "out"), arm(-1, x, y, "out") + arm(1, x, y, "low"))) +
        cloud + inside };
    },
    /* the spin bike: he still rides it, though most of the deficit is walked */
    bike: function () {
      var x = 7, y = 3;
      var disc = [[34, 14, 5], [33, 15, 7], [32, 16, 9], [32, 17, 9], [32, 18, 9], [32, 19, 9], [32, 20, 9], [33, 21, 7], [34, 22, 5]]
        .map(function (r) { return R(r[0], r[1], r[2], 1, "k"); }).join("");
      var spokeA = R(36, 15, 1, 2, "w") + R(36, 20, 1, 2, "w") + R(33, 18, 2, 1, "w") + R(38, 18, 2, 1, "w");
      var spokeB = R(34, 16, 1, 1, "w") + R(38, 16, 1, 1, "w") + R(34, 20, 1, 1, "w") + R(38, 20, 1, 1, "w");
      return { h: 27, html:
        R(5, 25, 37, 1, "k") + R(4, 25, 3, 2, "k") + R(40, 25, 3, 2, "k") + R(17, 16, 3, 9, "k") + R(17, 21, 17, 2, "k") + R(35, 23, 3, 2, "k") +
        disc + R(35, 17, 3, 3, "w") + R(36, 18, 1, 1, "k") + G("cb-spoke-a", spokeA) + G("cb-spoke-b", spokeB) +
        R(35, 7, 2, 7, "k") + R(30, 7, 7, 1, "k") + R(36, 1, 8, 6, "k") + R(37, 2, 6, 4, "b") +
        legs(x, y) + G("cb-top", torso(x, y) + sweatband(x, y) + arm(-1, x, y, "low") + arm(1, x, y, "high")) +
        drops([[x - 2, y + 3], [x - 4, y + 6]]) };
    },
    /* warm-up: jumping jacks */
    jacks: function () {
      var y = 10;
      return { h: 27, html: frames(
        legs(X, y) + torso(X, y) + sweatband(X, y) + arms(X, y, "low"),
        legs(X, y - 2, true) + torso(X, y - 2, "happy") + sweatband(X, y - 2) + arms(X, y - 2, "vee")) };
    },
    /* the jump rope */
    rope: function () {
      var y = 11;
      function over(top) {                               // the rope above him: hands at row top+13
        return R(X - 5, top + 3, 1, 10, "k") + R(X + 27, top + 3, 1, 10, "k") + R(X - 4, top + 2, 1, 1, "k") + R(X + 26, top + 2, 1, 1, "k") +
          R(X - 3, top + 1, 2, 1, "k") + R(X + 24, top + 1, 2, 1, "k") + R(X - 1, top, 25, 1, "k");
      }
      function under(top) {                              // the rope below him: hands at row top
        return R(X - 5, top + 1, 1, 7, "k") + R(X + 27, top + 1, 1, 7, "k") + R(X - 4, top + 8, 1, 1, "k") + R(X + 26, top + 8, 1, 1, "k") + R(X - 3, top + 9, 29, 1, "k");
      }
      return { h: 29, html: frames(
        legs(X, y) + torso(X, y) + arms(X, y, "low") + over(y - 3),
        legs(X, y - 3) + torso(X, y - 3, "happy") + arms(X, y - 3, "low") + under(y + 7)) };
    },
    /* between sets */
    water: function () {
      var y = 5;
      function bottle(bx, by) { return R(bx, by + 1, 3, 6, "b") + R(bx + 1, by, 1, 1, "w") + R(bx + 1, by - 1, 1, 1, "k"); }
      return { h: 22, html: legs(X, y) + torso(X, y) + sweatband(X, y) + arm(-1, X, y, "hip") + R(X - 2, y + 11, 2, 2, "w") +
        frames(arm(1, X, y, "low") + bottle(X + 27, y + 7), arm(1, X, y, "high") + bottle(X + 27, y)) + drops([[X - 2, y + 3]]) };
    },
    /* the gap years: a nightcap and three Zs */
    sleep: function () {
      var x = 8, y = 12;
      function Z(zx, zy, n, cls) {
        var s = R(zx, zy, n, 1, "k") + R(zx, zy + n - 1, n, 1, "k"), k;
        for (k = 1; k < n - 1; k++) s += R(zx + n - 1 - k, zy + k, 1, 1, "k");
        return G(cls, s);
      }
      var cap = R(x + 3, y - 2, 17, 2, "b") + R(x + 6, y - 4, 12, 2, "b") + R(x + 10, y - 6, 9, 2, "b") + R(x + 17, y - 7, 5, 1, "b") + R(x + 21, y - 6, 2, 4, "b") + R(x + 21, y - 2, 2, 2, "y");
      return { h: 26, html: Z(33, 11, 3, "cb-z cb-z1") + Z(37, 6, 4, "cb-z cb-z2") + Z(41, 0, 5, "cb-z cb-z3") +
        G("cb-doze", R(x, y + 13, 2, 1, "o") + R(x + 3, y + 13, 2, 1, "o") + R(x + 18, y + 13, 2, 1, "o") + R(x + 21, y + 13, 2, 1, "o") +
          torso(x, y, "closed") + cap + R(x - 4, y + 9, 4, 1, "o") + R(x + 23, y + 9, 4, 1, "o")) };
    },
    /* Phase 2 has not started: jogging on the spot beside a sign that counts the days. o.value is the number */
    soon2: function (o) {
      var x = 22, y = 6, v = o.value != null ? String(o.value) : "?";
      return { h: 27, html: R(7, 17, 2, 9, "k") + R(4, 26, 8, 1, "k") + R(0, 2, 16, 16, "k") + R(1, 3, 14, 14, "w") + R(1, 3, 14, 3, "r") +
        '<text x="8" y="12.6" class="bb-say" font-size="7.4" text-anchor="middle">' + v + "</text>" +
        '<text x="8" y="16" class="bb-say" font-size="3.3" text-anchor="middle">DAYS</text>' +
        R(18, 26, 29, 1, "k") + legs(x, y + 3) +
        G("cb-top", torso(x, y + 3) + sweatband(x, y + 3) + frames(arm(-1, x, y + 3, "pumpUp") + arm(1, x, y + 3, "pumpDn"), arm(-1, x, y + 3, "pumpDn") + arm(1, x, y + 3, "pumpUp"))) +
        drops([[x - 3, y + 5], [x + 26, y + 6]]) };
    },
    /* Phase 3 is still being built: a hard hat, a hammer, and half a squat rack behind a striped barrier */
    soon3: function () {
      var y = 10, i, r, stripes = "";
      for (r = 0; r < 4; r++) for (i = 0; i < 20; i++) if (Math.floor((i + r) / 3) % 2) stripes += R(i, 17 + r, 1, 1, "e");
      stripes = R(0, 16, 20, 6, "k") + R(0, 17, 20, 4, "y") + stripes;
      var hat = R(X + 9, y - 5, 5, 1, "y") + R(X + 4, y - 4, 15, 1, "y") + R(X + 2, y - 3, 19, 3, "y") + R(X - 1, y, 25, 1, "y");
      var rack = R(44, 3, 2, 24, "ck") + R(42, 26, 5, 1, "ck2") + R(42, 12, 2, 1, "ck2");
      return { h: 27, html: rack + legs(X, y) + torso(X, y) + hat + arm(-1, X, y, "low") +
        frames(arm(1, X, y, "high") + R(39, y - 1, 1, 5, "ck") + R(37, y - 3, 5, 2, "k"),
          arm(1, X, y, "out") + R(39, y + 7, 3, 1, "ck") + R(42, y + 5, 2, 5, "k") + R(40, y + 3, 1, 1, "y") + R(42, y + 2, 1, 2, "y") + R(41, y + 12, 1, 1, "y")) +
        stripes + R(2, 22, 1, 5, "k") + R(17, 22, 1, 5, "k") + R(1, 26, 3, 1, "k") + R(16, 26, 3, 1, "k") };
    },
    /* counting days into bins: three stacks of blocks, and one more going on */
    stack: function () {
      var y = 9, x = 20, cols = [[2, 3, "b"], [7, 5, "t"], [12, 4, "y"]], s = R(0, 26, 18, 1, "k"), i;
      cols.forEach(function (c) { for (i = 0; i < c[1]; i++) s += R(c[0], 23 - i * 3, 4, 2, c[2]); });
      return { h: 27, html: s + legs(x, y) + torso(x, y, "happy") +
        frames(arm(-1, x, y, "high") + arm(1, x, y, "low") + R(13, y + 1, 4, 2, "y"), arm(-1, x, y, "out") + arm(1, x, y, "low") + R(12, 11, 4, 2, "y")) };
    },
    /* the brief, held out for the taking */
    file: function () {
      var y = 10;
      function sheet(sx, sy) {
        return R(sx, sy, 9, 12, "pw") + R(sx + 7, sy, 2, 2, "m") + R(sx + 2, sy + 2, 2, 1, "o") + R(sx + 2, sy + 4, 5, 1, "m") + R(sx + 2, sy + 6, 5, 1, "m") + R(sx + 2, sy + 8, 3, 1, "m");
      }
      return { h: 27, html: legs(X, y) + torso(X, y, "happy") + arm(-1, X, y, "low") +
        frames(arm(1, X, y, "out") + sheet(X + 27, y + 1), arm(1, X, y, "high") + sheet(X + 27, y - 3) + R(X + 26, y - 6, 1, 3, "y") + R(X + 25, y - 5, 3, 1, "y")) };
    },
    /* ===== the day's four numbers (Today): no crab, one thing each, all on a 20 by 16 grid ===== */
    /* eaten: a drumstick, bitten down to the bone in three bites, and then there is another one */
    chicken: function () {
      var MEAT = [
        "..........MMMMMM....",
        "........MMMMMMMMMM..",
        ".......MMMHHMMMMMMM.",
        "......MMMHMMMMMMMMMM",
        "......MMHMMMMMMMMMMD",
        "......MMMMMMMMMMMMMD",
        "......MMMMMMMMMMMMDD",
        "......MMMMMMMMMMMDD.",
        ".......MMMMMMMMDDD..",
        "........MMMMDDDD....",
        "..........DDDD......"];
      var BONE = [
        "....................",
        "....................",
        "....................",
        "....................",
        "....................",
        "...........BB.......",
        "..........BBBB......",
        "..........BBB.......",
        ".........BBB........",
        "........BBB.........",
        ".......BBB..........",
        "......BBB...........",
        ".BB..BBB............",
        "BBBBBBB.............",
        "BBBBBB..............",
        ".BB.BBB.............",
        "....BB.............."];
      var key = { M: "ck", D: "ck2", H: "ck3", F: "fl", B: "bn" };
      function bitten(bites) {                                     // what is left of the meat: a bite is a circle [x, y, r], and its edge shows the inside
        function gone(i, j) { return bites.some(function (b) { return (i - b[0]) * (i - b[0]) + (j - b[1]) * (j - b[1]) < b[2] * b[2]; }); }
        function meat(i, j) { return "MDH".indexOf((MEAT[j] || "").charAt(i) || ".") >= 0; }
        function open(i, j) { return meat(i, j) && gone(i, j); }
        return MEAT.map(function (row, j) {
          return row.split("").map(function (c, i) {
            if (!meat(i, j)) return ".";
            if (gone(i, j)) return ".";
            return open(i + 1, j) || open(i - 1, j) || open(i, j - 1) || open(i, j + 1) ? "F" : c;
          }).join("");
        });
      }
      function crumbs(list) { return list.map(function (c) { return R(c[0], c[1], 1, 1, c[2] || "ck"); }).join(""); }
      var bone = pix(0, 0, BONE, key);
      var b1 = [[19, 0, 5.2]], b2 = b1.concat([[20, 7, 5.4], [12, -1, 3.6]]), b3 = b2.concat([[14, 5, 4.6], [9, 1, 3.4], [15, 10, 4.2]]);
      return { w: 20, h: 17, html: bone +
        turn(1, pix(0, 0, MEAT, key)) +
        turn(2, pix(0, 0, bitten(b1), key) + crumbs([[18, 0], [19, 3, "fl"]])) +
        turn(3, pix(0, 0, bitten(b2), key) + crumbs([[19, 8], [17, 10, "fl"], [14, 0]])) +
        turn(4, pix(0, 0, bitten(b3), key) + crumbs([[16, 7], [12, 1, "fl"]])) +
        turn(5, G("cb-twinkle", R(17, 1, 1, 3, "pw") + R(16, 2, 3, 1, "pw"))) };
    },
    /* protein: a shaker. It stands, it gets shaken, and the foam settles */
    shake: function () {
      var key = { L: "b", l: "b2", C: "pw", S: "pt", s: "pt2", F: "fm", m: "m" };
      function bottle(x, y, fill) {
        return pix(x, y, [
          ".LLL.....",
          ".LLL..ll.",
          "LLLLLLLLl",
          "LLLLLLLLl",
          ".CCCCCCC."], key) + pix(x, y + 5, fill, key) + pix(x, y + 14, [".CCCCCCC."], key);
      }
      var still = ["C.......C", "C......CC", "CFFFFFFFC", "CSSSSSSsC", "CSSSSSSCC", "CSSSSSSsC", "CSSSSSSsC", ".CSSSSsC.", ".CSSSSsC."];
      var left  = ["CFF.....C", "CSSFF..CC", "CSSSSFF.C", "CSSSSSSFC", "CSSSSSSCC", "CSSSSSSsC", "CSSSSSSsC", ".CSSSSsC.", ".CSSSSsC."];
      var right = ["C.....FFC", "C...FFSCC", "C.FFSSSsC", "CFSSSSSsC", "CSSSSSSCC", "CSSSSSSsC", "CSSSSSSsC", ".CSSSSsC.", ".CSSSSsC."];
      var foamy = ["CFFFFFFFC", "CFFFFFFCC", "CFFFFFFFC", "CSFSSSFsC", "CSSSFSSCC", "CSFSSSSsC", "CSSSSSSsC", ".CSSFSsC.", ".CSSSSsC."];
      function marks(dy) { return R(3, 5 + dy, 1, 1, "m") + R(2, 6 + dy, 1, 3, "m") + R(3, 9 + dy, 1, 1, "m") + R(16, 5 + dy, 1, 1, "m") + R(17, 6 + dy, 1, 3, "m") + R(16, 9 + dy, 1, 1, "m"); }
      return { w: 20, h: 17, html:
        turn(1, bottle(5, 2, still)) +
        turn(2, bottle(4, 0, left) + marks(0)) +
        turn(3, bottle(6, 2, right) + marks(2)) +
        turn(4, bottle(5, 2, foamy)) };
    },
    /* the deficit: an arrow, down for a deficit and up for a surplus (o.value "up"), that keeps going that way */
    arrow: function (o) {
      var up = o.value === "up", c = up ? "cr" : "gd", key = { X: c, x: c + "2" };
      var rows = [
        ".......XXXXXx.......",
        ".......XXXXXx.......",
        ".......XXXXXx.......",
        ".......XXXXXx.......",
        ".......XXXXXx.......",
        "...XXXXXXXXXXXXXx...",
        "....XXXXXXXXXXXx....",
        ".....XXXXXXXXXx.....",
        "......XXXXXXXx......",
        ".......XXXXXx.......",
        "........XXXx........",
        ".........Xx........."];
      var trail = [".......X............", ".......X...X........", "...........X........"];
      if (up) return { w: 20, h: 17, html: G("ar ar-up", pix(0, 3, rows.slice().reverse(), key)) + G("ar-t", pix(0, 14, trail.slice().reverse(), key)) };
      return { w: 20, h: 17, html: G("ar-t", pix(0, 0, trail, key)) + G("ar ar-dn", pix(0, 2, rows, key)) };
    },
    /* steps: a running shoe, mid-stride, and the ground going by under it */
    shoe: function () {
      var key = { T: "t", t: "t2", W: "pw", S: "y", K: "m", k: "k" };
      var SHOE = [
        "TT................",
        "TTT...TTT.........",
        "TTTT.TTTTW........",
        "TTTTTTTTTTWT......",
        "TTSSTTTTTTTWTTT...",
        "TTTTSSTTTTTTTTTTT.",
        "tTTTTTSSTTTTTTTTTT",
        "WWWWWWWWWWWWWWWWWW",
        ".WWWWWWWWWWWWWWWW."];
      function lean(rows, cuts) {                                  // the heel comes up: every column left of a cut rises one more square
        var w = rows[0].length, n = cuts.length, out = [], x, y, d;
        for (y = 0; y < rows.length + n; y++) out.push(new Array(w + 1).join(".").split(""));
        for (x = 0; x < w; x++) { d = cuts.filter(function (c) { return x < c; }).length; for (y = 0; y < rows.length; y++) out[y + n - d][x] = rows[y].charAt(x); }
        return out.map(function (r) { return r.join(""); });
      }
      var dashes = "", i;
      for (i = 0; i < 4; i++) dashes += R(i * 8, 16, 4, 1, "m");
      return { w: 20, h: 17, clip: true, html: G("cb-road", dashes) +
        turn(1, pix(1, 7, SHOE, key)) +
        turn(2, pix(1, 4, lean(SHOE, [4, 8, 12]), key) + R(0, 14, 1, 1, "m")) +
        turn(3, pix(2, 4, SHOE, key) + R(0, 13, 2, 1, "m") + R(0, 10, 1, 1, "m") + R(1, 15, 1, 1, "m")) };
    },
    /* the rail's thumb: the body and nothing else, one screen pixel to the square */
    dot: function (o) { return { w: 23, h: 17, html: legs(0, 0) + torso(0, 0, o.happy ? "happy" : undefined) }; },
    /* the share card's picture (claudebod/tools/card.html), not used on the page: Alex with his shirt off and the crab,
       mid high five. The crab has had to jump for it, and has not put his dumbbell down. A still: nothing moves. */
    five: function () {
      var ax = 6, ay = 1, cx = 34, cy = 9, FLOOR = 37;
      var palm = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 9, 2, 2], [21, 7, 2, 4]];                       // his arm up and out, the hand open
      var man = alexBody(ax, ay, "bare") + alexEyes(ax, ay, "r") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "flex") +
        palm.map(function (a) { return R(ax + a[0], ay + a[1], a[2], a[3], "sk"); }).join("");
      var lift = [[0, 7, 6, 1], [5, -1, 1, 8]];                                                         // his other arm: out, then straight up
      var bell = R(cx + 25, cy - 4, 2, 5, "k") + R(cx + 31, cy - 4, 2, 5, "k") + R(cx + 27, cy - 2, 4, 1, "k") + R(cx + 28, cy - 3, 2, 3, "o");   // the dumbbell over his head, and the claw round its handle
      var crab = legs(cx, cy, true) + torso(cx, cy, "happy") + arm(-1, cx, cy, "vee") + arm(1, cx, cy, lift) + bell;
      var air = R(cx + 5, cy + 20, 1, 3, "m") + R(cx + 11, cy + 21, 1, 3, "m") + R(cx + 17, cy + 20, 1, 3, "m") + R(cx + 3, FLOOR - 1, 17, 1, "m");   // he left the floor: three streaks and his shadow
      function ray(x, y, w, h) { return R(x, y, w, h, "y"); }
      var smack = ray(29, 3, 1, 3) + ray(25, 4, 1, 2) + ray(33, 5, 1, 2) + ray(26, 13, 1, 2) + ray(31, 14, 1, 2) + ray(23, 9, 2, 1) + ray(35, 12, 2, 1);
      return { w: 69, h: FLOOR, html: air + man + crab + smack };
    },
    /* the mark in the bar: two dumbbells held up. While the page scrolls he does a set instead (.is-busy), a
       different one for each section (data-act picks .rp-1 to .rp-6): dumbbell press, squat, jumping jacks,
       jump rope, pull-ups, a run. 27 squares wide so that it fits the bar of a 320 px phone at one pixel a
       square, and 22 tall so that it fits the desktop bar at two. */
    reps: function () {
      var x = 2, y = 5;
      function bell(cx, top) { return R(cx - 3, top, 2, 3, "k") + R(cx + 2, top, 2, 3, "k") + R(cx - 1, top + 1, 3, 1, "k") + R(cx, top, 1, 3, "o"); }
      function hold(by, l, r) {                           // a dumbbell over each shoulder; l, r: is that one pressed up
        return [[x + 1, l], [x + 21, r]].map(function (s) { return s[1] ? bell(s[0], by - 5) + R(s[0], by - 2, 1, 2, "o") : bell(s[0], by - 3); }).join("");
      }
      function stand(by, mode, spread) { return legs(x, by, spread) + torso(x, by, mode); }
      function stubs(by, which) {                         // legs two squares long: all four (a squat) or every other one (a stride)
        return [x, x + 3, x + 18, x + 21].map(function (lx, i) { return R(lx, by + 13, 2, which == null || i % 2 === which ? 2 : 4, "o"); }).join("");
      }
      function act(n, a, b) { return G("rp rp-" + n, b == null ? a : frames(a, b)); }
      var hands = [[0, 8, 2, 1]], up = [[0, 6], [1, 5], [1, 4]], pumpA = [[0, 7, 2, 1], [1, 5, 1, 2]], pumpB = [[0, 7, 2, 1], [1, 8, 1, 2]];
      var over = R(0, 2, 1, 12, "k") + R(1, 1, 1, 1, "k") + R(2, 0, 23, 1, "k") + R(25, 1, 1, 1, "k") + R(26, 2, 1, 12, "k");
      var under = R(0, 11, 1, 9, "k") + R(1, 20, 1, 1, "k") + R(2, 21, 23, 1, "k") + R(25, 20, 1, 1, "k") + R(26, 11, 1, 9, "k");
      var rig = R(0, 0, 27, 1, "k") + R(x + 1, 0, 1, 1, "o") + R(x + 21, 0, 1, 1, "o");
      return { w: 27, h: 22, html:
        act(0, stand(y) + hold(y, 1, 1)) +
        act(1, stand(y) + hold(y, 1, 0), stand(y) + hold(y, 0, 1)) +
        act(2, stand(y) + hold(y, 0, 0), stubs(y + 2) + torso(x, y + 2) + hold(y + 2, 0, 0)) +
        act(3, stand(y) + sweatband(x, y) + arms(x, y, "down"), stand(y - 2, "happy", true) + sweatband(x, y - 2) + arms(x, y - 2, up)) +
        act(4, stand(y) + arms(x, y, hands) + over, stand(y - 3, "happy") + arms(x, y - 3, hands) + under) +
        act(5, rig + R(x + 1, 1, 1, 4, "o") + R(x + 21, 1, 1, 4, "o") + stand(y), rig + stand(1, "happy")) +
        act(6, stubs(y, 1) + torso(x, y) + sweatband(x, y) + arms(x, y, pumpA, pumpB), stubs(y, 0) + torso(x, y) + sweatband(x, y) + arms(x, y, pumpB, pumpA)) };
    },
    /* the mark for charts and the footer: no gear. With cls "is-walking" he walks */
    mini: function () {
      var x = 6;
      return { w: 35, h: 17, html: legs(x, 0) + torso(x, 0) + frames(arm(-1, x, 0, "low") + arm(1, x, 0, "out"), arm(-1, x, 0, "out") + arm(1, x, 0, "low")) };
    }
  };

  /* ---------- mounting ---------- */
  var io = null, ro = null;
  function watch(svg) {
    if (!("IntersectionObserver" in window)) return;
    if (!io) io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { e.target.classList.toggle("is-paused", !e.isIntersecting); });
    }, { rootMargin: "80px" });
    io.observe(svg);
  }
  // one square = a whole number of CSS pixels, as many as fit the host's width
  function fit(host) {
    var svg = host.firstChild; if (!svg || !svg.__cb) return;
    var avail = host.clientWidth; if (!avail) return;
    var u = Math.max(1, Math.floor(avail / svg.__cb.w)); if (svg.__cb.max) u = Math.min(u, svg.__cb.max);
    if (u === svg.__cb.u) return;
    svg.__cb.u = u; svg.style.width = u * svg.__cb.w + "px"; svg.style.height = u * svg.__cb.h + "px";
  }
  function mount(el, scene, opts) {
    if (typeof el === "string") el = document.getElementById(el);
    if (!el || !SCENES[scene]) return null;
    opts = opts || {};
    var s = SCENES[scene](opts), w = s.w || W, h = Math.max(s.h, opts.h || 0);
    el.innerHTML = '<svg class="crab sc-' + scene + (s.clip ? " cb-clip" : "") + (opts.cls ? " " + opts.cls : "") + '" viewBox="0 ' + (s.h - h) + " " + w + " " + h +
      '" role="img" aria-label="' + (opts.label || "The Claude Bod crab") + '" shape-rendering="crispEdges">' + s.html + "</svg>";
    var svg = el.firstChild;
    svg.__cb = { w: w, h: h, max: opts.max || 0, u: 0 };
    el.classList.add("crab-host");
    fit(el);
    if ("ResizeObserver" in window) {
      if (!ro) ro = new ResizeObserver(function (ents) { ents.forEach(function (e) { fit(e.target); }); });
      ro.observe(el);
    }
    watch(svg);
    return svg;
  }
  // every <span data-crab="scene"> on the page becomes that scene
  function auto() {
    var nodes = document.querySelectorAll("[data-crab]");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.firstChild) continue;
      mount(n, n.getAttribute("data-crab"), { label: n.getAttribute("data-label") || undefined, build: n.hasAttribute("data-build"),
        happy: n.hasAttribute("data-happy"), cls: n.getAttribute("data-cls") || undefined, value: n.getAttribute("data-value") || undefined,
        max: +n.getAttribute("data-max") || 0, h: +n.getAttribute("data-h") || 0 });
    }
  }

  window.Crab = { mount: mount, auto: auto, scenes: Object.keys(SCENES) };
})();
