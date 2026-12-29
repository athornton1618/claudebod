/* ============================================================================
   CLAUDE BOD — the crab.
   He is drawn on the logo's grid: an orange block 23 squares wide and 13 tall,
   two square eyes, four legs. Every scene is SVG rects on that grid plus CSS
   keyframes (claudebod.css, "THE CRAB") that move in whole squares.

   Two kinds of arm:
   - lifting scenes keep the logo's arm, the one with the bicep, and its thin forearm up to the bar
   - everything else gets stick arms, two squares thick like his legs (Alex's word, Dec 12 2026: one square read as too thin)

   Alex is on the same grid: 15 squares wide and 36 tall, brown hair, fitted tee
   (alexBody(), below). No glasses: at this size they read as sunglasses. He shares two scenes with the crab, "board"
   and "origin", and all of the "duo" ones: fifty little scenes 68 squares by 38 in which the two of them do
   something together (a high five, a spot on the bench, the tape measure, lunch under a serving dome, the step
   counter, the day's grade, a set of curls, the chart, pull-ups, the weigh-in, the shake, the spin bike, a finish
   line, and thirty-seven more: an egg flipped onto his head, a trust fall, a heavy bag, a walk in the rain).
   Each stands in one place on the page. There are five such places, each with ten scenes of its own, and a
   visit opens each place on any one of its ten (data-shuffle).

   The exercises (the "gym" scenes, one to a movement) are smaller: 32 squares by 24, a crab 13 by 8, on the tile of
   that movement's loads in Workouts. Their sources and what they share: claudebod/scenes/gym/ and the gy... helpers below.

   Four scenes have no crab in them: chicken, shake, arrow and shoe, the small pictures over the day's four numbers
   on the Today card. They are 20 squares wide and drawn from rows of characters (pix(), below).

   window.Crab.mount(el, scene, opts)   draw a scene into a block element
   window.Crab.cycle(el, names, opts)   a slot that takes turns through several scenes (see cycle(), below)
   window.Crab.auto()                   mount every [data-crab] on the page; one with data-cycle="a,b,c" takes turns
   opts: label, value (scale reading / grade letter / "up" for the arrow / duoTape: a waist in inches /
         cobweb: days missed / duoWalk: the step count the counter reaches / duoScale: the day's weight, "191.0"),
         values (cycle: a value for a scene by name, { duoScale: "191.0" }; in markup, data-value-duoscale="191.0".
         In a slot that takes turns the one value, data-value, is for the slot's own scene, the one named in
         data-crab, and no other scene sees it: another scene gets a number only if it is given one by name. So a
         number never turns up in a scene it was not meant for; duoWalk, duoScale and duoTape show none when given
         none, or one that cannot be theirs),
         build (heavier bar), happy (the weigh-in went well), cls, max (largest pixel size of a square),
         h (pad the drawing to this many rows, so a row of scenes shares a floor), hold (cycle: seconds a scene stays)

   A square is always a whole number of CSS pixels (fit(), below), which is what
   keeps the edges even on a phone. Animations pause off-screen and stop under
   prefers-reduced-motion, where the drawn pose is the resting pose.
   ============================================================================ */
(function () {
  "use strict";

  // one rect; cls: o crab · k iron · e eye · w paper · m grey · b blue · t teal · r red · y yellow · bl blush
  //           (and, in the scenes further down: cw cobweb thread · gd the green of an A)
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
  // a stick arm: squares [k, dy, w, h], k counted outward from the body's edge, dy down from its top. The poses are written
  // one square thick and arm() draws them two thick, as thick as his legs: a bar that runs up and down gets a second
  // column on its outer side, any other bar a second row under it, and a lone square (a step of a slanted arm) is 2 by 2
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
  function thick(w, h) { return w === 1 && h === 1 ? [2, 2] : h > w ? [w === 1 ? 2 : w, h] : [w, h === 1 ? 2 : h]; }
  function arm(side, x, y, pose) {
    return (POSE[pose] || pose).map(function (a) {
      var d = thick(a[2] || 1, a[3] || 1), w = d[0], h = d[1];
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
  // pose: a name from ALEX_ARM, or squares of the same form written out by the scene that needs them
  function alexArm(side, x, y, pose, cls) {
    return (ALEX_ARM[pose] || pose).map(function (a) { return R(side < 0 ? x + 15 - a[0] - a[2] : x + a[0], y + a[1], a[2], a[3], a[4] || cls || "sk"); }).join("");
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

  /* ---------- Alex and the crab together: what the "duo" scenes share ----------
     A duo scene is 68 squares wide and 38 tall, with the floor line on row 37 and everybody's feet on row 36, so
     the scenes can take turns in one slot (cycle(), below) without anything jumping.
     Each is told in a handful of drawings. st() wraps one; the scene's keyframes in claudebod.css ("Alex and the
     crab together") show them in turn on a single loop, --cb-loop, and mark the one that stands when nothing moves. */
  var UID = 0;                                           // for ids that must differ from one mounted scene to the next
  function st(pre, n, inner) { return G("st " + pre + "-" + n, inner); }
  function duoFloor() { return R(4, 37, 60, 1, "m"); }
  // his legs n rows long (a crouch, a landing), and his body with no face, for drawings that bring their own
  function legsN(x, y, n, spread) {
    return [x - (spread ? 1 : 0), x + 3, x + 18, x + 21 + (spread ? 1 : 0)].map(function (lx) { return R(lx, y + 13, 2, n, "o"); }).join("");
  }
  function shell(x, y) { return R(x, y, 23, 13, "o"); }
  // his eyes somewhere other than straight ahead: moved dx, dy squares, and h rows tall (3 unless told)
  function gaze(x, y, dx, dy, h) { return R(x + 5 + dx, y + 4 + (dy || 0), 3, h || 3, "e") + R(x + 16 + dx, y + 4 + (dy || 0), 3, h || 3, "e"); }
  function star(x, y, cls) { return R(x + 1, y, 1, 3, cls || "y") + R(x, y + 1, 3, 1, cls || "y"); }
  // The same rects turned a quarter turn anticlockwise and moved: what was drawn upright at (0, 0) lies on its back
  // with its head to the left. A rect (x, y, w, h) lands at (X0 + y, Y0 - x - w) and is h wide and w tall.
  function turned(html, X0, Y0) {
    return html.replace(/x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)"/g, function (m, x, y, w, h) {
      return 'x="' + (X0 + +y) + '" y="' + (Y0 - +x - +w) + '" width="' + h + '" height="' + w + '"';
    });
  }
  // The same rects moved, mirrored left to right about the line between columns X0 - 1 and X0, or stood on their head
  // about the line between rows Y0 - 1 and Y0: for a figure drawn once and wanted somewhere else, facing the other way,
  // or upside down (a handstand). Only rects are moved; a scene that turns lettering round has to place it itself.
  function shift(html, dx, dy) {
    return html.replace(/x="(-?\d+)" y="(-?\d+)"/g, function (m, x, y) { return 'x="' + (+x + dx) + '" y="' + (+y + dy) + '"'; });
  }
  function flipH(html, X0) {
    return html.replace(/x="(-?\d+)" y="(-?\d+)" width="(\d+)"/g, function (m, x, y, w) { return 'x="' + (2 * X0 - +x - +w) + '" y="' + y + '" width="' + w + '"'; });
  }
  function flipV(html, Y0) {
    return html.replace(/y="(-?\d+)" width="(\d+)" height="(\d+)"/g, function (m, y, w, h) { return 'y="' + (2 * Y0 - +y - +h) + '" width="' + w + '" height="' + h + '"'; });
  }
  ALEX_ARM.palm = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 9, 2, 2], [21, 7, 2, 4]];   // up and out, the hand open: a high five
  ALEX_ARM.swing = [[13, 15, 2, 5], [15, 18, 2, 2]];                                  // bent at the elbow, the fist forward: mid-stride
  ALEX_ARM.curl = [[13, 15, 2, 5], [15, 14, 2, 6], [13, 13, 3, 2]];                     // the forearm folded up, the hand at the collarbone
  ALEX_ARM.apart = [[15, 13, 2, 3], [17, 16, 2, 4], [18, 20, 2, 3]];                    // held away from his sides, as for a tape measure
  // a row of squares from one square to another, a square at a time
  // a slanted arm: the line from (x0, y0) to (x1, y1) drawn with a 2 by 2 square at every step, two squares thick as his legs are
  function thick2(x0, y0, x1, y1, cls) {
    var s = "", dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, e2;
    for (;;) { s += R(x0, y0, 2, 2, cls); if (x0 === x1 && y0 === y1) break; e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
    return s;
  }
  function thread(x0, y0, x1, y1, cls) {
    var s = "", dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, e2;
    for (;;) { s += R(x0, y0, 1, 1, cls); if (x0 === x1 && y0 === y1) break; e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
    return s;
  }
  // digits three squares wide and five tall, a square apart
  var DIGITS = { 0: ["###", "#.#", "#.#", "#.#", "###"], 1: [".#.", "##.", ".#.", ".#.", "###"], 2: ["###", "..#", "###", "#..", "###"], 3: ["###", "..#", "###", "..#", "###"],
    4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "###", "..#", "###"], 6: ["###", "#..", "###", "#.#", "###"],
    7: ["###", "..#", "..#", ".#.", ".#."], 8: ["###", "#.#", "###", "#.#", "###"], 9: ["###", "#.#", "###", "..#", "###"] };
  function digits(x, y, text, cls) { return String(text).split("").map(function (c, i) { return pix(x + i * 4, y, DIGITS[c] || [], { "#": cls }); }).join(""); }

  /* ---------- food on a plate, eaten: the "eat" scenes, with nobody in the picture ----------
     An eat scene is 34 squares wide and 19 tall, half a duo scene each way, with the floor line on row 18 and the
     plate standing on it, so that they take turns in a duo's slot at twice the pixels a square and nothing jumps.
     One loop is one food eaten: whole, then five bites, the last leaving what nobody eats. */
  function eatPlate() { return R(2, 18, 30, 1, "m") + R(4, 16, 26, 1, "k") + R(8, 17, 18, 1, "gt"); }
  // A picture (rows of characters) with bites out of it. Each bite [x, y, r] empties the squares within r of (x, y) and
  // paints those left within a square and a half of the hole with the character `flesh` (the inside showing), if one is
  // given. The characters in `keep` are neither taken nor painted (a stem, a crust).
  function eatBitten(rows, bites, flesh, keep) {
    var wide = 0;
    rows.forEach(function (r) { wide = Math.max(wide, r.length); });
    var g = rows.map(function (r) { while (r.length < wide) r += "."; return r.split(""); });
    bites.forEach(function (b) {
      g.forEach(function (row, y) {
        row.forEach(function (c, x) {
          var d = (x - b[0]) * (x - b[0]) + (y - b[1]) * (y - b[1]);
          if (c === "." || (keep && keep.indexOf(c) >= 0)) return;
          if (d <= b[2] * b[2]) row[x] = "."; else if (flesh && d <= (b[2] + 1.5) * (b[2] + 1.5)) row[x] = flesh;
        });
      });
    });
    return g.map(function (r) { return r.join(""); });
  }
  // a few crumbs off a bite at (x, y), away to side d (-1 left, 1 right): close by for the first half of the tick, further out and lower for the second
  function eatCrumbs(x, y, d, a, b) {
    return frames(R(x, y, 1, 1, a) + R(x + 2 * d, y - 2, 1, 1, b || a) + R(x + d, y + 2, 1, 1, a),
      R(x + 2 * d, y + 1, 1, 1, a) + R(x + 4 * d, y - 1, 1, 1, b || a) + R(x + 3 * d, y + 3, 1, 1, a));
  }
  // an eat scene from its six pictures (whole, and after each bite) and the crumbs of the five bites ("" for a bite that sheds none)
  function eatScene(pre, cpre, label, pics, bits) {
    return { w: 34, h: 19, label: label, html: eatPlate() + pics.map(function (p, n) { return st(pre, n + 1, p); }).join("") +
      bits.map(function (c, n) { return st(cpre, n + 1, c); }).join("") };
  }
  /* ---------- the exercise pictures: what the "gym" scenes share ----------
     A gym scene is 32 squares wide and 24 tall, with the floor line on row 23 and soles on row 22, so that the pictures
     line up from tile to tile. He is smaller here (13 by 8, on legs two squares thick) and a machine is one steel frame,
     blue pads and iron for whatever is gripped or loaded. One drawing (st()) is one position of the movement. */
  function gyScene(label, html) { return { w: 32, h: 24, label: label, html: R(0, 23, 32, 1, "m") + html }; }
  // the drawings of a scene: draw(position, i) for each position in the list; i counts from 0
  function gyTurns(pre, list, draw) { return list.map(function (p, i) { return st(pre, i + 1, draw(p, i)); }).join(""); }
  // a limb or a rail two squares thick through the points x, y, x, y ..., each the top left corner of a 2 by 2 square
  function gyLine(cls, p) {
    for (var s = "", i = 0; i < p.length - 2; i += 2) {
      var a = p[i], b = p[i + 1], c = p[i + 2], d = p[i + 3];
      s += a === c || b === d ? R(Math.min(a, c), Math.min(b, d), Math.abs(a - c) + 2, Math.abs(b - d) + 2, cls) : thick2(a, b, c, d, cls);
    }
    return s;
  }
  // his body, 8 rows of whole squares standing on row y with its bottom row's left end at x: w wide (13 from the front, 11
  // from the side). It leans in steps: the top is k squares to the right of the bottom. look: his eyes, moved so many
  // squares to one side; shut: closed with the effort; down: he hangs upside down, the "top" being the lower end
  function gyBody(x, y, k, look, shut, w, down) {
    w = w || 11;
    for (var s = "", v = 0, from = 0; v < 8; v++) if (v === 7 || at(v + 1) !== at(v)) { s += R(x + at(v), down ? y + from : y - v - 1, w, v - from + 1, "o"); from = v + 1; }
    function at(v) { return Math.round((k || 0) * v / 7); }
    var ex = x + at(5) + (w > 11 ? 3 : 2) + (look || 0), ey = down ? y + 4 : y - 6 + (shut ? 1 : 0);
    return s + R(ex, ey, 2, shut ? 1 : 2, "e") + R(ex + 5, ey, 2, shut ? 1 : 2, "e");
  }
  // from the front: block and legs n rows long, block's top left corner at (9, y)
  function gyFront(y, n, shut) { return [9, 12, 17, 20].map(function (x) { return R(x, y + 8, 2, n, "o"); }).join("") + gyBody(9, y + 8, 0, 0, shut, 13); }
  // the left half of something, and the same on the right, about the middle of a crab drawn from the front
  function gyBoth(html) { return html + flipH(html, 15.5); }
  // a dumbbell gripped at (x, y), the top left of a 2 by 2 hand: lying (up: standing on end)
  function gyBell(x, y, up) {
    return up ? R(x, y - 1, 2, 4, "k") + R(x - 1, y - 3, 4, 2, "k") + R(x - 1, y + 3, 4, 2, "k") + R(x, y, 2, 2, "o")
      : R(x - 1, y, 4, 2, "k") + R(x - 3, y - 1, 2, 4, "k") + R(x + 3, y - 1, 2, 4, "k") + R(x, y, 2, 2, "o");
  }
  // a plate seen face on, its middle at the hand
  function gyPlate(x, y) { return R(x - 1, y - 2, 4, 6, "k") + R(x - 2, y - 1, 6, 4, "k") + R(x, y, 2, 2, "gy"); }
  // the weights in a machine's tower, lifted so many rows
  function gyStack(x, up) { return R(x, 1, 4, 22, "gy") + R(x + 1, 3, 2, 18, "w") + [0, 2, 4].map(function (k) { return R(x + 1, 11 - up + k, 2, 1, "k"); }).join("") + R(x + 1, 17, 2, 1, "k") + R(x + 1, 19, 2, 1, "k"); }
  function gyDrop(x, y) { return R(x, y, 1, 2, "b"); }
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
        at(26, R(56, 26, 1, 1, "chb") + chalk(53.4, 33.4, 3.8, "160")) +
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
      var say = seg(1, ask("160?", 16) + idea("DEAL!", 18)) + seg(2, ask("ABS?", 16) + idea("AT 10%", 21)) + seg(3, ask("PIZZA?", 22) + idea("COUNTED!", 27));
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
    /* deadlift: the bar hangs from straight arms and starts on the floor */
    deadlift: function () {
      var y = 2;
      return { h: 19, html: legs(X, y) + G("cb-top", torso(X, y) + bicep(X, y) + R(6, y + 7, 1, 2, "o") + R(40, y + 7, 1, 2, "o") +
        barbell(2, y + 9) + R(6, y + 9, 1, 1, "o") + R(40, y + 9, 1, 1, "o")) };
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
        R(6, 12, 2, 8, "o cb-arm") + R(39, 12, 2, 8, "o cb-arm") + R(6, 20, 6, 2, "o") + R(35, 20, 6, 2, "o") +
        legs(X, y) + torso(X, y) };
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
    /* outside, headphones on, the neighbourhood going by, and the audiobook playing in his head: a thought bubble whose
       picture changes while he walks. Five scenes take turns on one loop ("the walk's thought bubble" in
       claudebod.css says when): a dungeon fight, a ride through a tangle of rail lines, a bomb out of a cookbook, a
       world inside a bubble, and a nightclub: a drink at the bar, then a dance. The same two are in all of them: a cat in
       a tiara with laser eyes, and a man in a zipped leather vest, a cape, a bandana over his mouth, heart boxers and
       one spiked gauntlet. Every moving thing is a few st() drawings shown in turn; with nothing moving, the fight
       stands there. The scene is 54 squares wide so that a square is six pixels on a phone. */
    stroll: function () {
      var W2 = 54, bx = 1, by = 1, x = 15, y = 41, g = y + 17;        // the scene's width; where the inside of the bubble starts; the crab; the ground
      function pine(tx) { return R(tx + 2, g - 11, 1, 2, "t") + R(tx + 1, g - 9, 3, 2, "t") + R(tx, g - 7, 5, 3, "t") + R(tx + 2, g - 4, 1, 4, "k"); }
      function lamp(lx) { return R(lx + 2, g - 14, 1, 14, "k") + R(lx, g - 15, 5, 1, "k") + R(lx + 1, g - 14, 3, 2, "y"); }
      function bush(sx) { return R(sx, g - 3, 4, 3, "t") + R(sx + 1, g - 4, 2, 1, "t"); }
      function block(o) { return pine(o + 1) + lamp(o + 12) + bush(o + 22) + pine(o + 31) + bush(o + 41) + pine(o + 50) + bush(o + 58); }   // 64 squares, then again
      var dashes = "", i;
      for (i = 0; i < 9; i++) dashes += R(i * 8, g + 2, 3, 1, "m");

      /* ---- the bubble: 52 squares by 30 inside, with the corners off. (dx, dy) below are squares inside it ---- */
      function put(dx, dy, rows, key) { return pix(bx + dx, by + dy, rows, key); }
      function B(dx, dy, w, h, cls) { return R(bx + dx, by + dy, w, h, cls); }
      function back(cls) { return B(1, 0, 50, 1, cls) + B(0, 1, 52, 28, cls) + B(1, 29, 50, 1, cls); }
      function act(pre, list) { return list.map(function (d, n) { return st(pre, n + 1, d); }).join(""); }   // drawings 1 … n of one moving thing
      var clip = "cb-bub" + (++UID);                                 // whatever slides inside is cut to the bubble's shape
      var cloud = R(bx + 1, by - 1, 50, 1, "k") + R(bx, by, 52, 1, "k") + R(bx - 1, by + 1, 54, 28, "k") + R(bx, by + 29, 52, 1, "k") + R(bx + 1, by + 30, 50, 1, "k") +
        back("dz") + R(x + 23, y - 8, 3, 3, "k") + R(x + 20, y - 4, 2, 2, "k") +      // and the two small puffs up from his head
        '<clipPath id="' + clip + '">' + back("") + "</clipPath>";

      /* ---- the two of them ---- */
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

      /* ---- the fight: what they see off, one after another. The cat's come from the left, the man's from the right ---- */
      // g the slime · p the horned thing · m the bat · l the spider · w, c the eye · o the ogre, b its belt
      var MK = { g: "hk", G: "hk2", p: "dm", P: "dm2", h: "fl", m: "mg", M: "mg2", l: "lj", o: "t", O: "t2", b: "wd", D: "wd2", c: "ub", y: "y", k: "e", w: "pw", r: "lz", R: "lz2" };
      var slime = ["..ggg", ".ggggg", "ggggggg", "gkggkgg", "ggggggg", "gGgggGg"];
      var imp = ["h........h", "hh......hh", ".pppppppp", "pppppppppp", "pkyyppkyyp", "pkyyppkyyp", "pppppppppp", "pwwpwwpwwp", "pPPPPPPPPp", "pppppppppp", ".pppppppp", ".ppp..ppp", "pppp..pppp"];
      var batUp = ["m.......m", "mm.m.m.mm", "mMmmmmmMm", ".mmwmwmm.", "...mmm..."];
      var batDn = ["...m.m...", ".mmmmmmm.", "mMmwmwmMm", "mm.mmm.mm", "m.......m"];
      var spider = ["l..lll..l", ".lllllll.", "l.lrlrl.l", ".lllllll.", "l..lll..l"];
      var eye = ["..www..", ".wwwww.", "wwcccww", "wwckcww", "wwcccww", ".wwwww.", "..www..", "...r...", "...r..."];
      var ogre = [
        "...ooooo...",
        "..ooooooo..",
        ".ooooooooo.",
        ".okyoookyo.",
        ".ooooooooo.",
        ".owooooowo.",
        ".owOOOOOwo.",
        "..ooooooo..",
        "ooooooooooo",
        "ooooooooooo",
        "ooOoooooOoo",
        "ooOoooooOoo",
        "ooObbbbbOoo",
        "oo.bbbbb.oo",
        "oo.bDbDb.oo",
        "...ooooo...",
        "...oo.oo...",
        "...oo.oo...",
        "...oo.oo...",
        "..ooo.ooo.."];
      var ogreMad = ogre.slice(); ogreMad[2] = ".oOOoooOOo."; ogreMad[3] = ".okroookro."; ogreMad[5] = ".owOOOOOwo.";
      function white(rows, c) { return rows.map(function (r) { return r.replace(/[^.]/g, c || "w"); }); }           // the flash of a thing that is hit
      function bar(dx, dy, n, cls, len) { return B(dx, dy, len || 7, 1, "dz2") + B(dx, dy, n, 1, cls); }             // what a thing has left
      function poof(dx, dy) { return B(dx + 3, dy, 1, 7, "pw") + B(dx, dy + 3, 7, 1, "pw") + B(dx + 1, dy + 1, 1, 1, "y") + B(dx + 5, dy + 1, 1, 1, "y") + B(dx + 1, dy + 5, 1, 1, "y") + B(dx + 5, dy + 5, 1, 1, "y"); }
      function pow(dx, dy) { return B(dx + 2, dy, 1, 5, "y") + B(dx, dy + 2, 5, 1, "y"); }                           // where a punch lands
      function beam(o) {                                             // two squares thick, from the cat's eyes to whatever is on its left
        var s2 = B(4, 20, 8, 2, "lz"), k;
        for (k = 5 + o; k < 11; k += 4) s2 += B(k, 20, 2, 1, "lz2");
        return s2 + B(3, 19, 1, 4, "lz2") + B(2, 20, 1, 2, "lz2");
      }
      function beamUp(o) {                                           // and up at what flies
        var s2 = "", k;
        for (k = 1; k < 8; k++) s2 += B(11 - k, 20 - k, 1, 2, (k + o) % 3 ? "lz" : "lz2");
        return s2 + B(2, 12, 4, 1, "lz2") + B(4, 11, 1, 3, "lz2");
      }
      var dungeon = [[2, 4, 9], [14, 4, 6], [5, 9, 8], [44, 3, 6], [38, 8, 5], [1, 14, 5], [12, 13, 7]].map(function (c) {   // a few courses of stone, drawn as the mortar between them
        return B(c[0], c[1], c[2], 1, "dz4") + B(c[0] + (c[2] >> 1), c[1] - 2, 1, 2, "dz4");
      }).join("") + B(0, 26, 52, 1, "dz3") + B(0, 27, 52, 2, "dz2") + B(1, 29, 50, 1, "dz2");
      var bat = frames(put(0, 9, batUp, MK), put(0, 9, batDn, MK));
      var fight = st("fa", 1, dungeon) +
        act("fl", [                                                  // on the cat's side: a slime, a bat, an eye
          put(1, 20, slime, MK) + bar(1, 17, 7, "bt-hp"),
          put(1, 20, white(slime), MK) + bar(1, 17, 2, "bt-hp3"),
          poof(1, 19),
          bat + bar(1, 7, 7, "bt-hp"),
          put(0, 9, white(batUp), MK) + bar(1, 7, 2, "bt-hp3"),
          poof(1, 8),
          G("dd-slow", frames(put(1, 16, eye, MK), put(1, 17, eye, MK))) + bar(1, 14, 7, "bt-hp"),
          put(1, 17, white(eye, "R"), MK) + bar(1, 14, 2, "bt-hp3"),
          poof(1, 17)]) +
        act("fr", [                                                  // on his: the horned thing, a spider down its thread, and an ogre that takes two
          put(41, 13, imp, MK) + bar(43, 10, 7, "bt-hp"),
          put(41, 13, white(imp), MK) + bar(43, 10, 2, "bt-hp3") + pow(44, 5),
          poof(43, 15),
          B(45, 0, 1, 3, "pw") + put(41, 3, spider, MK),
          B(45, 0, 1, 8, "pw") + put(41, 8, spider, MK) + bar(42, 15, 7, "bt-hp"),
          B(45, 0, 1, 8, "pw") + put(41, 8, white(spider), MK) + bar(42, 15, 2, "bt-hp3") + pow(45, 2),
          poof(42, 7),
          put(41, 6, ogre, MK) + bar(42, 3, 9, "bt-hp", 9),
          put(41, 6, white(ogre), MK) + bar(42, 3, 5, "bt-hp2", 9) + pow(37, 3),
          put(41, 6, ogreMad, MK) + bar(42, 3, 5, "bt-hp2", 9),
          put(41, 6, white(ogre), MK) + bar(42, 3, 2, "bt-hp3", 9) + pow(37, 3),
          poof(42, 7) + poof(44, 15)]) +
        act("fm", [
          man(22, manIdle),
          man(23, manHit, true),
          man(22, manWin) + G("cb-twinkle", star(42, 2) + star(16, 11) + star(45, 14))]) +
        act("fc", [
          put(10, 17, cat, CT),
          put(10, 17, catFire, CT) + G("dd-fast", frames(beam(0), beam(2))),
          put(10, 17, catFire, CT) + G("dd-fast", frames(beamUp(0), beamUp(1)))]) +
        st("fx", 1, bat + bar(1, 7, 7, "bt-hp") + B(45, 0, 1, 3, "pw") + put(41, 3, spider, MK));     // only when nothing moves: two more of them, waiting

      /* ---- the two of them again, small, for when the picture is of what they ride ---- */
      var mini = [
        "..HHHH",
        ".HHHHH",
        ".Hsese",
        "Kkkkkk",
        "...kkk",
        ".sjjjjs",
        ".sjjJjs",
        ".sjjJjgg",
        "..wwwwggG",
        "..rwwr",
        "..s..s",
        "..s..s",
        "..ss.ss"];
      var miniPoint = mini.slice(); miniPoint[5] = ".sjjjjsgg"; miniPoint[6] = ".sjjJj.ggG"; miniPoint[7] = ".sjjJj"; miniPoint[8] = "..wwww";
      var miniDown = mini.slice(0, 10).concat(["..ss.ss"]);            // on his haunches
      var flyA = ["....cccc", ".cccCCc", "cc.cc"], flyB = ["...ccccc", "cccCCc", ".c..cc"];      // the cape, straight out behind him
      var kit = [                                                    // the cat, facing the way they are going
        ".....Y.Y",
        "d...fYYYf",
        "f...fLfLf",
        "d...fffpf",
        "ffdfdfccf",
        ".fdfdfccf",
        ".ff.f.f.f"];
      function rider(dx, dy, rows) { return G("dd-fast", frames(put(dx - 6, dy + 5, flyA, CK), put(dx - 6, dy + 5, flyB, CK))) + put(dx, dy, rows, CK); }

      /* ---- the tangle of trains: on the roof of one, through a knot of other lines ---- */
      function run(pts, off, cls, up) {                              // a line through these points: level stretches and 45-degree ones
        var s2 = "", k, a, b2;
        for (k = 1; k < pts.length; k++) {
          a = pts[k - 1]; b2 = pts[k];
          s2 += a[1] === b2[1] ? B(off + a[0], a[1] + (up || 0), b2[0] - a[0] + 1, 1, cls) : thread(bx + off + a[0], by + a[1] + (up || 0), bx + off + b2[0], by + b2[1] + (up || 0), cls);
        }
        return s2;
      }
      function over(pts, off, cls) { return run(pts, off, "dz", -1) + run(pts, off, "dz", 1) + run(pts, off, cls); }   // it goes over whatever it crosses
      function knot(off) {                                           // 32 squares of three lines plaited, and a train standing on one of them
        return run([[0, 8], [31, 8]], off, "mg") + B(off + 14, 6, 6, 2, "pw") + B(off + 15, 6, 1, 1, "dz2") + B(off + 17, 6, 1, 1, "dz2") +
          over([[0, 3], [3, 3], [13, 13], [19, 13], [29, 3], [31, 3]], off, "t") +
          over([[0, 13], [7, 13], [17, 3], [22, 3], [31, 12], [31, 13]], off, "y");
      }
      var ties = "", wheels = "", panes = "";
      for (i = -1; i < 8; i++) ties += B(i * 8, 28, 3, 1, "dz3");
      [3, 13, 26, 40].forEach(function (wx) { wheels += B(wx, 25, 4, 2, "lj") + frames(B(wx + 1, 25, 1, 1, "gt2"), B(wx + 2, 26, 1, 1, "gt2")); });
      [2, 7, 12, 24, 29, 34, 39].forEach(function (px) { panes += B(px, 19, 3, 3, "y"); });
      var train = B(0, 17, 20, 1, "gt2") + B(22, 17, 25, 1, "gt2") + B(0, 18, 20, 7, "gt") + B(22, 18, 25, 7, "gt") + B(47, 19, 2, 6, "gt") + B(49, 21, 1, 4, "gt") +
        B(20, 21, 2, 2, "lj") + panes + B(44, 19, 3, 3, "ub") + B(0, 23, 20, 1, "b") + B(22, 23, 28, 1, "b") + B(50, 22, 1, 2, "y") +
        G("dd-fast", wheels) + B(0, 27, 52, 1, "gt2") + G("tr-ties", ties) + B(0, 29, 52, 1, "dz2");
      var girder = G("tr-gird", B(54, 0, 2, 2, "lj") + [0, 2, 4, 6].map(function (k) { return B(51 + k, 2, 2, 3, k % 4 ? "lj" : "y"); }).join(""));
      var trains = st("ta", 1, G("tr-far", knot(0) + knot(32) + knot(64)) + train + put(28, 10, kit, CT)) +
        act("tm", [rider(14, 4, mini), rider(14, 6, miniDown), rider(14, 4, miniPoint)]) +
        st("tz", 1, G("dd-fast", frames(B(37, 12, 15, 1, "lz") + B(39, 12, 2, 1, "lz2") + B(45, 12, 2, 1, "lz2"), B(37, 12, 15, 1, "lz") + B(42, 12, 2, 1, "lz2") + B(48, 12, 2, 1, "lz2")))) +
        st("tg", 1, girder);

      /* ---- the bomb: he looks it up in a book with a bomb on its cover, lights one, and throws it at a heap of slimes ---- */
      function flip(rows) {                                          // the same picture, facing the other way
        var w = 0; rows.forEach(function (r) { w = Math.max(w, r.length); });
        return rows.map(function (r) { while (r.length < w) r += "."; return r.split("").reverse().join(""); });
      }
      var OK = { d: "wd", b: "fl", k: "lj", y: "lz", w: "gt2" };
      var book = ["ddddddddd", "dbbbbbybd", "dbbbbkbbd", "dbbkkkbbd", "dbkkkkkbd", "dbkkkkkbd", "dbbkkkbbd", "dbbbbbbbd", "ddddddddd"];
      var ball = [".kkk.", "kwkkk", "kkkkk", "kkkkk", ".kkk."];
      function bomb(dx, dy) {                                        // round and black, with a fuse and a spark that flickers
        return put(dx, dy, ball, OK) + B(dx + 2, dy - 1, 1, 1, "wd") + B(dx + 3, dy - 2, 1, 1, "wd") +
          G("dd-fast", frames(B(dx + 4, dy - 4, 1, 3, "y") + B(dx + 3, dy - 3, 3, 1, "y"), B(dx + 4, dy - 3, 1, 1, "lz")));
      }
      function boom(cx, cy, r) {                                     // a ball of fire with a ragged edge: every third row sticks out
        var s2 = "", k, w;
        for (k = -r; k <= r; k++) {
          w = Math.round(Math.sqrt(r * r - k * k)) + ((k + r) % 3 ? 0 : 2);
          s2 += B(cx - w, cy + k, 2 * w + 1, 1, "fg");
          w = Math.round(w * 0.68); if (w > 0) s2 += B(cx - w, cy + k, 2 * w + 1, 1, "y");
          w = Math.round(w * 0.5); if (w > 0 && Math.abs(k) < r * 0.6) s2 += B(cx - w, cy + k, 2 * w + 1, 1, "pw");
        }
        return s2;
      }
      function puff(dx, dy) { return B(dx + 1, dy, 2, 1, "dz3") + B(dx, dy + 1, 4, 2, "dz3") + B(dx + 1, dy + 3, 2, 1, "dz3"); }
      var heap = put(38, 20, slime, MK) + put(45, 20, slime, MK);
      var bombing = st("ba", 1, dungeon + put(0, 17, flip(cat), CT)) +
        st("bs", 1, heap + frames(put(42, 14, slime, MK), put(42, 13, slime, MK))) +
        act("bm", [
          man(11, manHit) + put(28, 1, book, OK),
          man(11, manHit) + bomb(28, 5),
          man(11, manHit),
          man(10, manWin) + G("cb-twinkle", star(4, 6) + star(33, 9))]) +
        act("bo", [bomb(34, 3), bomb(39, 6), bomb(43, 11)]) +
        act("bx", [
          boom(45, 16, 6),
          boom(45, 15, 12),
          boom(45, 15, 11),
          B(38, 25, 12, 1, "dz2") + B(40, 24, 8, 1, "dz2") + frames(puff(40, 17) + puff(46, 12), puff(41, 15) + puff(45, 10))]);

      /* ---- the bubbles: the two of them inside one, more of them around, and a wall that will not give ---- */
      function half(r, k) { return Math.abs(k) > r ? -1 : Math.floor(Math.sqrt(r * r + r - k * k)); }      // how far a circle of radius r reaches on row k
      function ball2(cx, cy, r, inner) {                             // a bubble: a thin wall, a little light in it, a glint, and whatever is inside
        var s2 = "", k, a, b2;
        for (k = -r; k <= r; k++) {
          a = half(r, k); b2 = half(r - 1, k);
          s2 += B(cx - a, cy + k, 2 * a + 1, 1, "uf") + B(cx - a, cy + k, a - b2, 1, "ub2") + B(cx + b2 + 1, cy + k, a - b2, 1, "ub2");
        }
        return (inner || "") + s2 + (r > 3 ? B(cx - r + 3, cy - r + 2, 2, 1, "gt2") + B(cx - r + 2, cy - r + 3, 1, 2, "gt2") : B(cx - 1, cy - 1, 1, 1, "gt2"));
      }
      function fillTo(cx, cy, r, from, cls) {                        // what lies in the bottom of one, from row `from` down
        var s2 = "", k, a;
        for (k = from - cy; k < r; k++) { a = half(r - 1, k); if (a >= 0) s2 += B(cx - a, cy + k, 2 * a + 1, 1, cls); }
        return s2;
      }
      function bob(a, b2) { return G("dd-slow", frames(a, b2)); }
      function hang(dx, dy) { return G("dd-slow", frames(put(dx, dy, ["..c", ".cc", ".cC", "ccC", "cCc", "cCc", "cc."], CK), put(dx, dy, ["..c", "..c", ".cC", ".cC", "ccc", "cCc", ".cc"], CK))); }   // the small cape, hanging
      var others = bob(ball2(6, 10, 5, fillTo(6, 10, 5, 11, "kb")), ball2(6, 11, 5, fillTo(6, 11, 5, 12, "kb"))) +
        bob(ball2(46, 21, 5, fillTo(46, 21, 5, 23, "hk") + B(45, 19, 3, 3, "hk2") + B(46, 22, 1, 1, "wd")), ball2(46, 20, 5, fillTo(46, 20, 5, 22, "hk") + B(45, 18, 3, 3, "hk2") + B(46, 21, 1, 1, "wd"))) +
        bob(ball2(45, 6, 3), ball2(45, 5, 3)) + bob(ball2(9, 23, 2) + ball2(3, 2, 1), ball2(9, 22, 2) + ball2(3, 3, 1)) + bob(ball2(49, 13, 1), ball2(49, 12, 1));
      var bubbles = st("ua", 1, back("sy") + others + ball2(26, 14, 13, fillTo(26, 14, 13, 21, "sd") + B(19, 23, 3, 1, "sd2") + B(29, 24, 4, 1, "sd2")) + put(15, 14, kit, CT)) +
        act("um", [
          hang(25, 13) + put(27, 8, mini, CK),
          hang(27, 13) + put(29, 8, mini, CK),
          hang(28, 13) + put(30, 8, miniPoint, CK),
          put(22, 14, ["cc", "ccc", "cCcc", "ccCc"], CK) + put(24, 10, miniDown, CK) + G("cb-twinkle", star(24, 5) + star(30, 6))]) +
        act("uw", [
          B(39, 12, 1, 5, "sy") + B(40, 12, 1, 1, "ub2") + B(41, 13, 1, 3, "ub2") + B(40, 16, 1, 1, "ub2") + star(43, 9),
          B(41, 12, 1, 5, "ub2") + B(43, 13, 1, 3, "ub2") + B(37, 13, 1, 3, "ub2")]);

      /* ---- the club: a nightclub, and no word anywhere in it. Two views of it. First the bar: a lit shelf of bottles
         with the man in front of it, a neon cocktail glass on the wall, and the cat up on the counter with a tall red
         drink, a cherry on the glass and a straw in it. A mirror ball comes down over the cat and the lights go low.
         Then the dance floor: the ball hanging, beams of coloured light swinging off it, floor tiles lighting in turn,
         a speaker thumping out notes, the cat dancing in the middle and the man dancing with it ---- */
      var BT = 22, CX = 23, MB = 4;                                  // the bar's top row; where the cat sits on it; where the man stands behind it
      var FT = 23, FX = 21, MX = 6;                                  // the floor's top row; where the cat dances on it (under the ball, as it was on the bar); where the man does
      var puss = ["..Y.Y", "f.YYY.f", "fffffff", "fLLfLLf", "fLLfLLf", "fffpfff"];                 // the cat from the front: its head,
      var pussShut = puss.slice(0, 3).concat(["fffffff", "fddfddf", "fffpfff"]);                      // its eyes shut over the straw,
      var pussUp = puss.slice(0, 3).concat(["fllfllf", "fLLfLLf", "fffpfff"]);                        // and looking up at what is coming down
      var seat = [".fffff", ".fcccf", ".fcccf", "ffcccff..d", "dfcccfd..f", "ffffffffff", "ff.f.ff"];   // sitting up, the tail round to one side
      var stepA = [                                                  // on its hind legs, both paws in the air
        "....Y.Y",
        "..f.YYY.f",
        "..fffffff",
        "f.fLLfLLf.f",
        "f.fLLfLLf.f",
        "f.fffpfff.f",
        "fffffffffff",
        "...fcccf",
        "...fcccf...d",
        "...dcccd..f",
        "...ffffffff",
        "...ff.ff",
        "...ff.ff",
        "..fff.fff"];
      var stepB = [                                                  // one paw pointing up and out, the other on its hip, feet apart
        "....Y.Y",
        "..f.YYY.f",
        "..fffffff....f",
        "..fLLfLLf...f",
        "..fLLfLLf..f",
        "..fffpfff.f",
        "..ffffffff",
        ".f.fcccf",
        ".f.fcccf...d",
        "..fdcccd..f",
        "...ffffffff",
        "..ff..ff",
        "..ff..ff",
        ".fff..fff"];
      var stepL = [                                                  // down low, paws straight out, feet wide
        "",
        "",
        "....Y.Y",
        "..f.YYY.f",
        "..fffffff",
        "..fLLfLLf",
        "..fLLfLLf",
        "..fffpfff",
        "fffffffffff",
        "...fcccf...d",
        "...fcccf..f",
        "..fffffffff",
        ".fff...fff",
        "fff.....fff"];
      function sit(rows, dx) { return put(CX + (dx || 0), BT - 13, rows, CT) + put(CX, BT - 7, seat, CT); }
      function dance(rows, dx, dy) { return put(FX + (dx || 0), FT - 13 + (dy || 0), rows, CT); }
      function glass(n) {                                            // a tall glass with n rows of the drink left in it (of five), a cherry on its rim and a bent straw
        var gx = CX - 8;
        return B(gx, BT - 6, 1, 6, "gt2") + B(gx + 4, BT - 6, 1, 6, "gt2") + B(gx + 1, BT - 1, 3, 1, "gt2") + B(gx + 1, BT - 1 - n, 3, n, "cp") + (n > 1 ? B(gx + 1, BT - 1 - n, 3, 1, "mg") : "") +
          B(gx + 3, BT - 8, 1, 6, "y") + B(gx + 4, BT - 8, 4, 1, "y") + B(gx - 1, BT - 8, 2, 2, "lz") + B(gx, BT - 9, 1, 1, "hk") + B(gx + 1, BT - 10, 1, 1, "hk");
      }
      function bottle(dx, foot, h, cls) { return B(dx, foot - h + 1, 2, h, cls) + B(dx, foot - h - 1, 1, 2, cls); }   // standing on row `foot`
      // behind the bar: a panel of light with bottles against it on two shelves, dark shapes and three that catch the light
      var shelf = B(1, 3, 14, 19, "dm2") + B(1, 3, 14, 1, "dm") + B(1, 12, 14, 1, "dm") +
        bottle(2, 11, 4, "lj") + bottle(5, 11, 5, "ub") + bottle(8, 11, 4, "lj") + bottle(11, 11, 6, "mg") +
        bottle(2, 21, 5, "lj") + bottle(12, 21, 6, "sd");
      var martini = ["ppppppppppp", ".p.......p", "..p.....p", "...p...p", "....p.p", ".....c", ".....c", ".....c", ".....c", "...ccccc"];
      var neon = put(38, 4, martini, { p: "mg", c: "ub" }) + B(42, 5, 2, 2, "lz");                 // the neon on the wall: a cocktail glass, a cherry in it
      function stool(dx) { return B(dx, BT + 3, 5, 1, "mg2") + B(dx + 1, BT + 4, 3, 1, "dz3") + B(dx + 2, BT + 5, 1, 2, "dz3") + B(dx + 1, BT + 7, 3, 1, "dz3"); }
      // a dark bar with a strip of light under its lip, a rail along its foot and four stools in front of it
      var counter = B(0, BT, 52, 1, "dz3") + B(0, BT + 1, 52, 1, "mg") + B(0, BT + 2, 52, 6, "lj") + B(0, BT + 5, 52, 1, "dz4") + [6, 18, 30, 42].map(stool).join("");
      // the man with nothing in his hands; both arms in the air; one arm up and out, the other on his hip; and down on his haunches
      var gent = mini.slice(0, 7).concat([".sjjJjs", "..wwww"], mini.slice(9));
      var gentUp = gent.slice(0, 2).concat(["sHsese.s", "skkkkk.s", "s..kkk.s", ".sjjjjs", "..jjJj", "..jjJj"], gent.slice(8));
      var gentPoint = gent.slice(0, 2).concat([".Hsese...s", "Kkkkkk..s", "...kkk.s", ".sjjjjs", ".sjjJj", "..jjJj"], gent.slice(8));
      var gentDown = gentUp.slice(0, 10).concat(["..ss.ss"]);
      var LIT = ["mg", "ub", "y", "dm", "hk"];
      function tiles(k) {                                            // the dance floor, two rows of ten tiles: with 0 the floor itself, unlit; with 1 to 3 a third of the tiles lit, a different third each time
        var s2 = k ? "" : B(0, FT, 52, 7, "lj") + B(0, FT, 52, 1, "dz4"), r, c, on;
        for (r = 0; r < 2; r++) for (c = 0; c < 10; c++) { on = k && (c + 2 * r + k) % 3 === 0; if (on || !k) s2 += B(1 + 5 * c, FT + 1 + 3 * r, 4, 2, on ? LIT[(c + r) % 5] : "dz4"); }
        return s2;
      }
      var SK = { T: "dz3", C: "dz", r: "gt", k: "lj", g: "gt2" };
      var spk = ["TTTTTTTTTT", "CCCrrrrCCC", "CCCrkkrCCC", "CCCrrrrCCC", "CCCCCCCCCC", "CCrrrrrrCC", "CrrkkkkrrC", "CrkkkkkkrC", "CrkkggkkrC", "CrkkggkkrC", "CrkkkkkkrC", "CrrkkkkrrC", "CCrrrrrrCC", "CCCCCCCCCC"];
      var spkOut = spk.map(function (r, n) { return n > 6 && n < 11 ? "CrkggggkrC" : r; });
      function speaker(out) {                                        // a speaker; on the beat its cone pushes out, it hops, and the air in front of it shakes
        return put(41, FT - 13 - (out ? 1 : 0), out ? spkOut : spk, SK) + (!out ? "" :
          B(39, FT - 7, 1, 1, "gt2") + B(38, FT - 6, 1, 2, "gt2") + B(39, FT - 4, 1, 1, "gt2") + B(37, FT - 8, 1, 1, "gt") + B(36, FT - 7, 1, 4, "gt") + B(37, FT - 3, 1, 1, "gt"));
      }
      var GK = { g: "gt", G: "gt2" }, mirrorA = ["..gGg", ".gGgGg", "gGgGgGg", "GgGgGgG", "gGgGgGg", ".gGgGg", "..gGg"];
      var mirrorB = mirrorA.map(function (r) { return r.replace(/[gG]/g, function (c) { return c === "g" ? "G" : "g"; }); });
      function mirror(x, top) { return (top > 0 ? B(x + 3, 0, 1, top, "gt") : "") + frames(put(x, top, mirrorA, GK), put(x, top, mirrorB, GK)); }   // the ball on its line, every facet winking
      var twinkle = frames(B(21, 1, 1, 1, "pw") + B(31, 7, 1, 1, "pw"), B(31, 1, 1, 1, "pw") + B(21, 7, 1, 1, "pw"));
      function ray(xb, wide, cls) {                                  // a beam off the ball, down to the floor at column xb, `wide` squares across by the time it gets there
        var s2 = "", r, a, b2, lo, hi;
        function edge(t, side) { return 26.5 + (xb - 26.5) * t + side * (0.5 + (wide / 2 - 0.5) * t); }
        for (r = 6; r < FT; r++) {
          a = (r - 4.5) / (FT - 4.5); b2 = (r - 3.5) / (FT - 4.5);
          lo = Math.max(0, Math.round(Math.min(edge(a, -1), edge(b2, -1)))); hi = Math.min(52, Math.round(Math.max(edge(a, 1), edge(b2, 1))));
          if (hi > lo) s2 += B(lo, r, hi - lo, 1, cls);
        }
        return s2;
      }
      function beam(xb, wide, cls) { return ray(xb, wide, cls) + ray(xb, wide / 2, cls); }       // one wedge inside another: the middle of a beam is the brighter
      // four of them, in three places: the outer two (the man stands in front of one) sway a little, the inner two swing in to the cat and out again
      function rays(k) { return beam(2 + 1.5 * k, 12, "rm") + beam(13 + 3 * k, 7, "rc") + beam(40 - 3 * k, 7, "rl") + beam(51 - 1.5 * k, 12, "rm"); }
      var tune = [".##", ".#.", ".#.", "##.", "##."];
      function notes(k) { return put(37, 6 - 3 * k, tune, { "#": "pw" }) + put(46, 4 - 3 * ((k + 1) % 3), tune, { "#": "y" }); }      // going up from the speaker
      var club = st("ja", 1, back("nz")) + st("ja", 2, back("nz2")) +
        st("jf", 1, shelf + neon) +
        act("jl", [rays(0), rays(1), rays(2)]) +
        st("jf", 2, tiles(0)) +
        act("jt", [tiles(1), tiles(2), tiles(3)]) +
        act("js", [speaker(false), speaker(true)]) +
        act("jm", [put(MB, BT - 8, gent.slice(0, 8), CK), put(MX, FT - 12, gentUp, CK), put(MX, FT - 12, gentPoint, CK), put(MX - 2, FT - 12, flip(gentPoint), CK),
          put(MX, FT - 10, gentDown, CK), put(MX, FT - 14, gentUp, CK)]) +
        st("jf", 1, counter) +
        act("jg", [glass(5), glass(3), glass(1)]) +
        act("jc", [sit(puss), sit(pussShut, -1) + B(CX - 1, BT - 8, 3, 1, "y"), sit(pussUp), put(CX - 2, BT - 14, stepA, CT),
          dance(stepA), dance(stepB, 2), dance(flip(stepB), -5), dance(stepL),
          dance(stepA, 0, -2) + pow(FX - 7, FT - 18) + pow(FX + 12, FT - 14)]) +
        act("jb", [mirror(CX, -4), mirror(CX, -1), mirror(23, 1) + twinkle]) +
        act("jn", [notes(0), notes(1), notes(2)]);

      var inside = fight + trains + bombing + bubbles + club;
      return { w: W2, h: g + 4, clip: true, label: "The crab out walking in headphones. In a thought bubble over its head the audiobook plays: a cat in a tiara with laser eyes and a ripped man in a cape, a bandana, heart boxers and one spiked gauntlet see off six monsters, ride the roof of a train through a tangle of rail lines, throw a bomb out of a cookbook, find themselves inside a bubble among bubbles, and end up in a nightclub, where the cat sips a red drink at the bar until a mirror ball comes down and it dances under the lights.",
        html: G("cb-scroll", block(0) + block(64)) + R(0, g, W2, 1, "k") + G("cb-road", dashes) +
        note(x - 7, y - 3, "cb-n1") + note(x - 8, y + 6, "cb-n2") + legs(x, y) +
        G("cb-top", torso(x, y, "happy") + phones(x, y) + frames(arm(-1, x, y, "low") + arm(1, x, y, "out"), arm(-1, x, y, "out") + arm(1, x, y, "low"))) +
        cloud + '<g class="bub" clip-path="url(#' + clip + ')">' + inside + "</g>" };
    },
    /* warm-up: jumping jacks */
    jacks: function () {
      var y = 10;
      return { h: 27, html: frames(
        legs(X, y) + torso(X, y) + sweatband(X, y) + arms(X, y, "low"),
        legs(X, y - 2, true) + torso(X, y - 2, "happy") + sweatband(X, y - 2) + arms(X, y - 2, "vee")) };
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
          torso(x, y, "closed") + cap + R(x - 4, y + 9, 4, 2, "o") + R(x + 23, y + 9, 4, 2, "o")) };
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
    /* ================= Alex and the crab, together (the "duo" scenes) =================
       Every one is 68 by 38 with the feet on row 36 (see st(), above). Each acts one thing out, in steps. */
    /* a high five. The crab has to jump for it: he crouches, goes up eleven rows, their hands meet, he lands, they cheer */
    duoFive: function () {
      var ax = 8, ay = 1, cx = 36, F = 20;
      function man(look, grin, l, r) { return alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      function bot(cy, mode, l, r, n) { return legsN(cx, cy, n || 4, cy < F - 2) + torso(cx, cy, mode) + arm(-1, cx, cy, l) + arm(1, cx, cy, r || l); }
      function air(cy) { return R(cx + 5, cy + 19, 1, 3, "m") + R(cx + 11, cy + 20, 1, 3, "m") + R(cx + 17, cy + 19, 1, 3, "m"); }   // he left the floor: three streaks
      var shade = R(cx + 3, 36, 17, 1, "m");
      var raysA = R(31, 3, 1, 3, "y") + R(27, 5, 1, 2, "y") + R(34, 6, 1, 2, "y") + R(24, 8, 2, 1, "y") + R(29, 14, 1, 2, "y"),
        raysB = R(31, 4, 1, 2, "y") + R(28, 6, 1, 1, "y") + R(33, 7, 1, 1, "y") + R(25, 8, 1, 1, "y") + R(29, 13, 1, 2, "y");
      var dust = R(cx - 3, 36, 2, 1, "m") + R(cx - 5, 35, 1, 1, "m") + R(cx + 24, 36, 2, 1, "m") + R(cx + 27, 35, 1, 1, "m");
      return { w: 68, h: 38, label: "Alex and the Claude Bod crab high-five: the crab has to jump for it", html: duoFloor() + alexBody(ax, ay) +
        st("fv", 1, man("r", false, "down", "hip") + bot(F, undefined, "low")) +
        st("fv", 2, man("r", true, "down", "palm") + bot(F + 2, undefined, "down", "down", 2)) +
        st("fv", 3, man("r", true, "down", "palm") + shade + air(14) + bot(14, undefined, "vee", "high")) +
        st("fv", 4, man("r", true, "down", "palm") + shade + air(9) + bot(9, "happy", "vee") + frames(raysA, raysB)) +
        st("fv", 5, man("r", true, "down", "palm") + shade + bot(15, "happy", "vee", "high")) +
        st("fv", 6, man("f", true, "down", "hip") + dust + bot(F + 2, "happy", "out", "out", 2)) +
        st("fv", 7, alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + frames(
          alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + bot(F, "happy", "vee"),
          alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2") + bot(F - 1, "happy", "high"))) };
    },
    /* the crab spots his bench press. Alex is on his back on the bench (his head is the usual one, turned on its
       side; from the neck down he is seen from the side), and the crab is behind his head on a box, because he is
       short. The bar goes down to the chest and the claw goes down under it; on the way up it stalls, the claw
       gives it a nudge, and it locks out. The near plate is all that shows of the bar. */
    duoSpot: function () {
      var cx = 8, cy = 10, HX = 27, HY = 30, AX = 42;
      var box = R(5, 27, 22, 10, "wd") + R(5, 27, 22, 1, "wd2") + R(5, 36, 22, 1, "wd2") + R(5, 27, 1, 10, "wd2") + R(16, 28, 1, 8, "wd2");
      var bench = R(26, 27, 33, 2, "r") + R(29, 29, 2, 8, "m") + R(53, 29, 2, 8, "m") + R(27, 36, 6, 1, "m") + R(51, 36, 6, 1, "m");
      var body = R(38, 20, 13, 7, "te") + R(51, 21, 9, 6, "pa") + R(58, 21, 4, 14, "pa") + R(58, 35, 6, 1, "o") + R(58, 36, 6, 1, "m");
      var calm = alexMouth(0, 0), grin = alexMouth(0, 0, true), strain = R(6, 7, 3, 2, "e");
      function head(look, mouth) { return turned(alexHead(0, 0) + alexEyes(0, 0, look) + mouth, HX, HY); }
      function plate(top) {
        return [[3, 4], [1, 8], [1, 8], [0, 10], [0, 10], [0, 10], [0, 10], [1, 8], [1, 8], [3, 4]].map(function (r, i) { return R(AX - 4 + r[0], top + i, r[1], 1, "k"); }).join("") +
          R(AX - 2, top + 2, 6, 1, "m") + R(AX - 2, top + 7, 6, 1, "m") + R(AX - 2, top + 3, 1, 4, "m") + R(AX + 3, top + 3, 1, 4, "m") + R(AX, top + 4, 2, 2, "e");
      }
      function lift(dy) {                                  // the bar dy rows below lockout: the plate, and what shows of his arm under it
        var top = 15 + dy;
        return (top < 18 ? R(AX, top, 2, 18 - top, "sk") : "") + (top < 20 ? R(AX, Math.max(18, top), 2, 20 - Math.max(18, top), "te") : "") + plate(5 + dy);
      }
      // the spotting arm: out from his side, up to the bar's height, and a claw three squares tall against the plate. Two squares thick, as every stick arm is
      function reach(dy, touch) {
        var hub = 9 + dy, ex = cx + 23, hx = AX - (touch ? 5 : 6);
        return R(ex, cy + 7, hx - 1 - ex, 2, "o") + R(hx - 2, Math.min(hub, cy + 7), 2, Math.abs(cy + 7 - hub) + 2, "o") + R(hx, hub - 1, 1, 4, "o");
      }
      function bot(face, l, dy, touch) { return shell(cx, cy) + face + arm(-1, cx, cy, l) + reach(dy, touch); }
      var sweat = R(31, 15, 1, 2, "b") + R(34, 13, 1, 2, "b"), wide = gaze(cx, cy, 1, -1, 4);
      return { w: 68, h: 38, label: "Alex bench-presses, and the crab, on a box behind his head, keeps a claw at the bar", html:
        duoFloor() + box + legs(cx, cy) + bench + body +
        st("sp", 1, bot(gaze(cx, cy, 1, 0), "hip", 0) + head("r", calm) + lift(0)) +
        st("sp", 2, bot(gaze(cx, cy, 1, 1), "hip", 4) + head("r", calm) + lift(4)) +
        st("sp", 3, bot(gaze(cx, cy, 1, 1), "hip", 8) + head("r", strain) + lift(8)) +
        st("sp", 4, bot(wide, "hip", 4) + head("r", strain) + sweat + lift(4)) +
        st("sp", 5, bot(wide, "out", 5) + head("r", strain) + sweat + lift(5) + R(3, 8, 1, 3, "y") + R(3, 12, 1, 1, "y")) +
        st("sp", 6, bot(wide, "hip", 2, true) + head("r", strain) + lift(2) + R(34, 8, 1, 2, "y") + R(32, 11, 2, 1, "y") + R(34, 15, 1, 2, "y")) +
        st("sp", 7, shell(cx, cy) + eyes(cx, cy, "happy") + blush(cx, cy) + arms(cx, cy, "vee", "high") + head("f", grin) + lift(0) + frames(star(50, 3) + star(33, 2), star(51, 9) + star(34, 6))) };
    },
    /* the crab measures his waist. He holds the roll up in one claw, Alex gets his arms out of the way, the tape
       runs out of the roll across his front and round the back, it is pulled snug, and the crab reads it out
       (o.value, in inches; a tick if the page gives none). Then one of them flexes. The tape is
       yellow and four squares tall in the roll, with marks along its top edge and a darker bottom edge (a white one
       with marks all the way down read as a row of teeth). */
    duoTape: function (o) {
      var ax = 10, ay = 1, cx = 31, cy = 20, TY = ay + 18, RX = ax + 15, v = /^\d{2}(\.\d)?$/.test(String(o.value)) && +o.value >= 20 && +o.value <= 70 ? String(o.value) : "";   // a waist in inches, or nothing
      function ticks(x0, x1) { for (var s = "", i = x0; i < x1; i++) if ((i - ax) % 2 === 0) s += R(i, TY, 1, (i - ax) % 4 === 0 ? 2 : 1, "e"); return s; }
      function strip(x0, x1) { return R(x0, TY, x1 - x0, 3, "tm") + R(x0, TY + 3, x1 - x0, 1, "tm2") + ticks(x0, x1); }
      function roll(x, top) { return R(x, top, 5, 5, "tm") + R(x + 1, top + 1, 3, 3, "e") + R(x + 2, top + 2, 1, 1, "tm"); }
      function loose(x, top) { return roll(x, top) + R(x, top + 5, 1, 2, "tm") + R(x, top + 7, 1, 1, "r"); }            // held up, the end hanging out of it
      var claw = arm(-1, cx, cy, "vee"), wave = frames(loose(RX + 1, TY - 3), loose(RX + 1, TY - 4));
      function run(x0) { return strip(x0, RX) + R(x0 - 1, TY, 1, 4, "r") + roll(RX, TY - 1); }                         // the tape, out of the roll as far as column x0
      var band = strip(ax + 2, RX) + R(ax + 2, TY, 1, 4, "tm2") + R(RX - 2, TY - 1, 1, 6, "r") + roll(RX, TY - 1);      // all the way round: the red end is back at the roll
      function man(eyes, grin, pose) { return eyes + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, pose) + alexArm(1, ax, ay, pose); }
      var down = R(ax + 5, ay + 6, 1, 2, "e") + R(ax + 9, ay + 6, 1, 2, "e");                                          // he looks down at it
      function bot(face, r) { return shell(cx, cy) + face + claw + arm(1, cx, cy, r); }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy);
      var tick = R(43, 12, 1, 2, "t") + R(44, 13, 1, 2, "t") + R(45, 12, 1, 2, "t") + R(46, 11, 1, 2, "t") + R(47, 10, 1, 2, "t") + R(48, 9, 1, 2, "t");
      var says = bubble(v ? 36 : 39, 6, v ? 24 : 14, v ? v + "&quot;" : "", 43) + (v ? "" : tick);
      return { w: 68, h: 38, label: "The crab runs a tape measure round Alex's waist and " + (v ? "reads it out: " + v + " inches" : "ticks it off"), html:
        duoFloor() + alexBody(ax, ay) + legs(cx, cy) +
        st("tw", 1, man(alexEyes(ax, ay, "r"), false, "down") + bot(eyes(cx, cy), "down") + wave) +
        st("tw", 2, man(alexEyes(ax, ay, "r"), false, "rip") + bot(gaze(cx, cy, -1, 0), "down") + run(ax + 9)) +
        st("tw", 3, man(down, false, "rip") + bot(gaze(cx, cy, -1, 0), "down") + run(ax + 5)) +
        st("tw", 4, man(down, false, "rip") + bot(gaze(cx, cy, -1, 0), "down") + strip(ax + 2, RX) + roll(RX, TY - 1)) +
        st("tw", 5, man(down, false, "rip") + bot(gaze(cx, cy, -1, 1), "down") + band) +
        st("tw", 6, man(down, true, "rip") + bot(glad, "high") + band + says) +
        st("tw", 7, man(alexEyes(ax, ay, "f"), true, "flex") + frames(star(3, 6) + star(30, 3), "") + bot(glad, "vee") + wave) };
    },
    /* lunch is served. The crab is the waiter, up on the table with a napkin over one arm: he lifts the dome off a
       drumstick, Alex takes it, eats it down to the bone in three bites and puts the bone back, and the dome goes
       down over it. When it comes up again there is another drumstick under it. */
    duoServe: function () {
      var ax = 2, ay = 1, cx = 40, cy = 6, T = 23, px = 24, py = 17, DX = 23;
      var table = R(0, T, 68, 1, "wd") + R(0, T + 1, 68, 1, "wd2") + R(1, T + 2, 2, 12, "wd2") + R(65, T + 2, 2, 12, "wd2");
      var tray = R(DX - 2, T - 1, 17, 1, "k") + R(px + 8, py + 3, 2, 2, "t");
      var meat = R(px, py + 1, 1, 3, "bn") + R(px + 1, py + 2, 2, 1, "bn") + R(px + 4, py, 3, 1, "ck") + R(px + 3, py + 1, 5, 3, "ck") + R(px + 4, py + 4, 3, 1, "ck") + R(px + 5, py + 1, 2, 1, "ck2");
      var bone = R(px, py + 2, 1, 3, "bn") + R(px + 1, py + 3, 5, 1, "bn") + R(px + 6, py + 2, 1, 3, "bn");
      function dome(top) {                                 // thirteen squares across and eight tall, a knob on it; top is its top row
        return R(DX + 5, top - 2, 3, 1, "k") + R(DX + 6, top - 1, 1, 1, "k") + R(DX + 3, top, 7, 1, "k") + R(DX + 1, top + 1, 11, 1, "k") + R(DX, top + 2, 13, 5, "k") +
          R(DX, top + 7, 13, 1, "m") + R(DX + 2, top + 2, 1, 3, "pw");
      }
      var napkin = R(cx + 24, cy + 8, 3, 5, "pw");
      function bot(face, up) { return shell(cx, cy) + face + arm(-1, cx, cy, up ? "high" : "low") + arm(1, cx, cy, "out") + napkin + dome(up ? 4 : 14); }
      function face(look, mouth) { return alexEyes(ax, ay, look) + mouth; }
      var open = R(ax + 6, ay + 8, 3, 2, "e"), chew = frames(alexMouth(ax, ay), R(ax + 6, ay + 8, 2, 1, "mo") + R(ax + 10, ay + 7, 1, 2, "sk2"));
      var idle = alexArm(-1, ax, ay, "down"), stand = idle + alexArm(1, ax, ay, "down");
      function bite(n) { return face("r", open) + idle + R(ax + 14, ay + 10, 2, 5, "sk") + R(ax + 13, ay + 8, 2, 2, "sk") + R(ax + 12, ay + 8, 1, 1, "bn") + R(ax + 12 - n, ay + 7, n, 3, "ck") + (n > 2 ? R(ax + 10, ay + 7, 1, 1, "ck2") : ""); }
      function hold(n, look, mouth) {                      // n: 2 = a bite out of it, 1 = half gone, 0 = the bone
        var hx = ax + 16, hy = ay + 11, left = n === 2 ? R(hx - 1, hy - 2, 4, 2, "ck") + R(hx + 1, hy - 4, 2, 2, "ck") : n === 1 ? R(hx - 1, hy - 2, 3, 2, "ck") + R(hx, hy - 3, 1, 1, "bn") : R(hx, hy - 3, 1, 3, "bn") + R(hx - 1, hy - 4, 3, 1, "bn");
        return face(look, mouth) + idle + R(ax + 15, ay + 13, 2, 3, "sk") + R(hx, hy, 2, 2, "sk") + left;
      }
      var hand = idle + R(ax + 15, ay + 14, 2, 2, "sk") + R(ax + 17, ay + 15, 2, 2, "sk") + R(ax + 19, ay + 16, 2, 2, "sk") + R(ax + 21, ay + 17, 2, 2, "sk");
      var glad = eyes(cx, cy, "happy") + blush(cx, cy), grin = alexMouth(ax, ay, true);
      return { w: 68, h: 38, label: "The crab, a napkin over one arm, lifts the lid off a drumstick and Alex eats it down to the bone", html:
        duoFloor() + alexBody(ax, ay) + table + tray + st("vp", 1, meat) + st("vp", 2, bone) + legs(cx, cy) +
        st("vc", 1, bot(eyes(cx, cy), 0)) + st("vc", 2, bot(glad, 1) + frames(star(19, 13) + star(35, 16), star(20, 15) + star(34, 14))) + st("vc", 3, bot(gaze(cx, cy, -1, 0), 1)) + st("vc", 4, bot(glad, 0)) +
        st("va", 1, face("r", alexMouth(ax, ay)) + stand) + st("va", 2, face("r", grin) + stand) + st("va", 3, face("r", grin) + hand) +
        st("va", 4, bite(4)) + st("va", 5, hold(2, "f", chew)) + st("va", 6, bite(3)) + st("va", 7, hold(1, "f", chew)) + st("va", 8, bite(2)) + st("va", 9, hold(0, "f", chew)) +
        st("va", 10, face("r", grin) + hand) + st("va", 11, face("f", grin) + stand) };
    },
    /* out getting the steps in. They march side by side and the crab carries the step counter over his head: it goes
       up one with every step, and when it gets to the day's number it lights up and they both jump. o.value is that
       number (a step count from 1,000 to 99,999); without one it is ten thousand. */
    duoWalk: function (o) {
      var ax = 8, ay = 1, cx = 38, cy = 20, SX = cx - 2, SY = 6, hold = [[0, 7, 2, 1], [1, -5, 1, 12]];   // the counter is 27 wide and 9 tall, an arm under each end
      var v = Math.round(+o.value), goal = v >= 1000 && v <= 99999 ? v : 0;      // told no count, the counter fills with dots: it shows no number nobody walked
      function sign(k, cls, dy) {                          // k: 1 to 5 on the way, 6 when it is reached
        var y = SY + (dy || 0), t = String(goal - 6 + k), s = R(SX, y, 27, 9, "k") + R(SX + 1, y + 1, 25, 7, "w"), i;
        if (goal) return s + digits(SX + 4 + (5 - t.length) * 4, y + 2, t, cls);
        for (i = 0; i < 5; i++) s += R(SX + 2 + i * 5, y + 3, 3, 3, i < k ? cls : "m");
        return s;
      }
      function stride(n) {                                 // n: which foot is off the floor (0 his right, the reader's left)
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + up, ay + 24, 4, 8, "pa") + R(ax + up - 1, ay + 32, 5, 1, "o") + R(ax + up - 1, ay + 33, 5, 1, "m") +
          R(ax + dn, ay + 24, 4, 10, "pa") + R(ax + dn - 1, ay + 34, 5, 1, "o") + R(ax + dn - 1, ay + 35, 5, 1, "m");
      }
      function man(n, look, grin) {
        return stride(n) + alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, n ? "swing" : "down") + alexArm(1, ax, ay, n ? "down" : "swing");
      }
      function bot(n, face, dy) {                          // n: which pair of legs is off the floor (2: neither); dy: how far he is off his usual height
        var y = cy + (dy || 0);
        return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, y + 13, 2, (i % 2 === n ? 3 : 4) - (dy || 0), "o"); }).join("") + shell(cx, y) + face + arms(cx, y, hold);
      }
      function step(k, look) {                             // step k of five: he and the counter bob up on every other one
        var dy = k % 2 ? -1 : 0;
        return st("wk", k, man(k % 2, look) + bot(k % 2, eyes(cx, cy + dy), dy) + sign(k, "t", dy));
      }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy), stars = star(31, 3) + star(64, 9) + star(27, 12);
      return { w: 68, h: 38, label: "Alex and the crab out walking: the crab carries the step counter, and it " + (goal ? "reaches " + goal.toLocaleString("en-US") : "fills up"), html:
        duoFloor() + alexHead(ax, ay) + alexTorso(ax, ay, "tee") +
        step(1, "f") + step(2, "f") + step(3, "f") + step(4, "r") + step(5, "r") +
        st("wk", 6, man(0, "r", true) + bot(0, glad) + sign(6, "y") + stars) +
        st("wk", 7, alexLegs(ax, ay) + alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + frames(
          alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + legsN(cx, cy - 2, 4) + shell(cx, cy - 2) + eyes(cx, cy - 2, "happy") + blush(cx, cy - 2) + arms(cx, cy - 2, hold) + sign(6, "y", -2) + stars,
          alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2") + bot(2, glad) + sign(6, "y"))) };
    },
    /* the day's grade. The crab is at his easel with a pencil: he looks Alex over, writes, and it is an A. */
    duoGrade: function () {
      var ax = 6, ay = 1, cx = 43, cy = 20, BX = 28, BY = 9;                                     // the board is 13 wide and 17 tall, on an easel
      var easel = R(BX + 1, BY + 17, 1, 11, "wd2") + R(BX + 11, BY + 17, 1, 11, "wd2") + R(BX + 6, BY + 17, 1, 7, "wd2") +
        R(BX, BY, 13, 17, "wd") + R(BX + 1, BY + 1, 11, 15, "pw") + R(BX + 4, BY - 1, 5, 2, "m");
      var A = ["..###..", ".#####.", "##...##", "##...##", "#######", "#######", "##...##", "##...##", "##...##"];
      function letter(rows) { return pix(BX + 3, BY + 4, A.slice(0, rows), { "#": "gd" }); }
      function pencil(x, y) { return R(x + 2, y + 2, 1, 1, "y") + R(x + 1, y + 1, 1, 1, "y") + R(x, y, 1, 1, "e"); }        // its point at (x, y), held from below and to the right
      function man(look, grin, l, r) { return alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      function bot(face, l, r) { return shell(cx, cy) + face + arm(-1, cx, cy, l) + arm(1, cx, cy, r); }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy), stars = star(BX + 15, BY - 6) + star(BX + 4, BY - 7) + star(62, 12);
      return { w: 68, h: 38, label: "The crab grades Alex's day at an easel: he writes a big A, and Alex cheers", html:
        duoFloor() + alexBody(ax, ay) + easel + legs(cx, cy) +
        st("gr", 1, man("r", false, "down", "down") + bot(gaze(cx, cy, -2, 0), "low", "down")) +
        st("gr", 2, man("r", false, "down", "down") + letter(4) + bot(gaze(cx, cy, -2, -1), "vee", "down") + frames(pencil(BX + 8, BY + 8), pencil(BX + 7, BY + 9))) +
        st("gr", 3, man("r", false, "down", "hip") + letter(9) + bot(gaze(cx, cy, -2, 0), "high", "down") + frames(pencil(BX + 9, BY + 12), pencil(BX + 9, BY + 11))) +
        st("gr", 4, alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + letter(9) + bot(glad, "out", [[0, 7, 2, 1], [1, 5, 1, 2]]) + frames(
          alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + stars,
          alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2"))) };
    },
    /* a set together. Alex curls a barbell and the crab presses his two dumbbells in time with him, counting the reps
       out loud: one, two, three. Then the bar is down and they both flex. */
    duoLift: function () {
      var ax = 7, ay = 1, cx = 36, cy = 20, LB = cx - 6, RB = cx + 28;                              // LB, RB: where the crab's dumbbells are
      function bar(row) { return R(ax - 6, row, 26, 1, "k") + R(ax - 6, row - 3, 2, 7, "k") + R(ax - 4, row - 2, 1, 5, "k") + R(ax + 18, row - 3, 2, 7, "k") + R(ax + 17, row - 2, 1, 5, "k"); }
      function bell(c, top) { return R(c - 2, top, 1, 3, "k") + R(c + 2, top, 1, 3, "k") + R(c - 1, top + 1, 3, 1, "k") + R(c, top, 1, 3, "o"); }
      function man(look, mouth, pose) { return alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, pose) + alexArm(1, ax, ay, pose); }
      function bot(face, up) {                             // his dumbbells on his shoulders, or pressed overhead
        return shell(cx, cy) + face + bicep(cx, cy) + (up ? R(LB, cy - 1, 1, 6, "o") + R(RB, cy - 1, 1, 6, "o") + bell(LB, cy - 4) + bell(RB, cy - 4) : bell(LB, cy + 2) + bell(RB, cy + 2));
      }
      var effort = R(ax + 6, ay + 7, 3, 2, "e"), glad = eyes(cx, cy, "happy") + blush(cx, cy);
      function says(n) { return bubble(cx + 5, 2, 13, n, cx + 10); }
      return { w: 68, h: 38, label: "Alex curls a barbell while the crab presses two dumbbells beside him and counts the reps", html:
        duoFloor() + alexBody(ax, ay) + legs(cx, cy) +
        st("lc", 1, says(1)) + st("lc", 2, says(2)) + st("lc", 3, says(3)) +
        st("lf", 1, bar(ay + 23) + man("f", alexMouth(ax, ay), "down") + bot(eyes(cx, cy), false)) +
        st("lf", 2, bar(ay + 13) + man("f", effort, "curl") + bot(gaze(cx, cy, 0, -1), true) + R(ax + 16, ay + 3, 1, 2, "b")) +
        st("lf", 3, bar(ay + 32) + alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + frames(
          alexArm(-1, ax, ay, "flex") + alexArm(1, ax, ay, "flex") + bot(glad, true) + star(25, 6) + star(cx + 9, 9),
          alexArm(-1, ax, ay, "hip") + alexArm(1, ax, ay, "hip") + bot(glad, false))) };
    },
    /* the numbers. The crab is at the chart with a pointer and puts the weigh-ins up one at a time; the line keeps
       going down, and Alex likes where it ends. */
    duoChart: function () {
      var ax = 4, ay = 1, cx = 43, cy = 20, BX = 24, BY = 2;                                        // the board is 24 wide and 18 tall, on two legs
      var P = [[BX + 4, BY + 3], [BX + 9, BY + 6], [BX + 14, BY + 8], [BX + 19, BY + 11]];
      var board = R(BX + 2, BY + 18, 1, 17, "m") + R(BX + 21, BY + 18, 1, 17, "m") + R(BX, BY, 24, 18, "k") + R(BX + 1, BY + 1, 22, 16, "w") +
        R(BX + 2, BY + 2, 1, 13, "m") + R(BX + 2, BY + 14, 20, 1, "m");
      function plot(n) {                                   // the first n weigh-ins and the line through them
        var s = "", i;
        for (i = 1; i < n; i++) s += thread(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], "o") + thread(P[i - 1][0], P[i - 1][1] + 1, P[i][0], P[i][1] + 1, "o");
        for (i = 0; i < n; i++) s += R(P[i][0] - 1, P[i][1] - 1, 3, 3, "o");
        return s;
      }
      function stick(n) { var q = P[n - 1]; return thread(cx - 6, cy + 1, q[0] + 2, q[1] + 3, "k"); }   // from his claw to just under the newest one
      function man(look, grin, r) { return alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, "down") + alexArm(1, ax, ay, r); }
      function bot(face) { return shell(cx, cy) + face + arm(-1, cx, cy, "vee") + arm(1, cx, cy, "down"); }
      function step(k) { return st("dc", k, man("r", false, k > 2 ? "hip" : "down") + plot(k) + stick(k) + bot(gaze(cx, cy, -2, -1))); }
      return { w: 68, h: 38, label: "The crab at a chart with a pointer, putting up the weigh-ins one by one: the line goes down, and Alex likes it", html:
        duoFloor() + alexBody(ax, ay) + board + legs(cx, cy) +
        step(1) + step(2) + step(3) +
        st("dc", 4, plot(4) + stick(4) + bot(eyes(cx, cy, "happy") + blush(cx, cy)) + star(P[3][0] + 2, P[3][1] - 5) + alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "down") +
          frames(alexArm(1, ax, ay, "flex"), alexArm(1, ax, ay, "hip"))) };
    },
    /* pull-ups, the first in five years. A bar on two posts: Alex hangs from it with his knees tucked and gets his head
       over it three times while the crab counts; then he drops to the floor and they both celebrate */
    duoPull: function () {
      var ax = 10, B = 7, cx = 41, cy = 20;                 // B: the row the bar is on
      var rack = R(ax - 9, B, 33, 1, "k") + R(ax - 9, B + 1, 2, 29, "k") + R(ax + 22, B + 1, 2, 29, "k") + R(ax - 11, 36, 6, 1, "k") + R(ax + 20, 36, 6, 1, "k");
      function hung(y, up, mouth) {                         // him off the floor, his box starting on row y; up: an arm, square by square
        return alexHead(ax, y) + alexTorso(ax, y, "tee") + alexLegs(ax, y, "tuck") + alexEyes(ax, y, "f") + mouth +
          [-1, 1].map(function (s) { return up.map(function (a) { return R(s < 0 ? ax + 15 - a[0] - a[2] : ax + a[0], y + a[1], a[2], a[3], "sk"); }).join(""); }).join("");
      }
      function bot(face, l, r) { return legs(cx, cy) + shell(cx, cy) + face + arm(-1, cx, cy, l) + arm(1, cx, cy, r); }
      function says(n) { return bubble(cx + 5, 2, 13, n, cx + 10); }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy);
      return { w: 68, h: 38, label: "Alex does pull-ups on a bar while the crab counts them, and then they celebrate", html:
        duoFloor() + rack +
        st("pc", 1, says(1)) + st("pc", 2, says(2)) + st("pc", 3, says(3)) +
        st("pu", 1, hung(B - 1, ALEX_ARM.hang, alexMouth(ax, B - 1)) + bot(gaze(cx, cy, -1, 0), "down", "down")) +
        st("pu", 2, hung(0, [[15, 7, 2, 8], [13, 14, 3, 2]], R(ax + 6, 7, 3, 2, "e")) + bot(gaze(cx, cy, -1, -1), "down", "up") + R(ax + 18, 2, 1, 2, "b")) +
        st("pu", 3, alexBody(ax, 1) + alexEyes(ax, 1, "f") + alexMouth(ax, 1, true) + frames(
          alexArm(-1, ax, 1, "cheer1") + alexArm(1, ax, 1, "cheer1") + legsN(cx, cy - 2, 4) + shell(cx, cy - 2) + eyes(cx, cy - 2, "happy") + blush(cx, cy - 2) + arms(cx, cy - 2, "vee") + star(cx - 7, 9) + star(cx + 24, 6),
          alexArm(-1, ax, 1, "cheer2") + alexArm(1, ax, 1, "cheer2") + bot(glad, "high", "high"))) };
    },
    /* the morning weigh-in. Alex is on a scale with a dial on a post: its needle swings out, back, and settles. The crab
       holds up what it says when the page gives the day's weight (o.value, "191.0"), and a tick when it does not */
    duoScale: function (o) {
      var ax = 6, ay = 0, cx = 43, cy = 20, DX = 33, DY = 14, SX = cx - 2, SY = 6, hold = [[0, 7, 2, 1], [1, -5, 1, 12]];
      var text = /^\d{2,3}(\.\d)?$/.test(String(o.value)) && +o.value >= 80 && +o.value <= 500 ? String(o.value) : "", k, a, dial = "";   // a weight in pounds, or nothing
      for (k = -5; k <= 5; k++) { a = Math.floor(Math.sqrt(30 - k * k)); dial += R(DX - a, DY + k, 2 * a + 1, 1, "k"); }
      for (k = -4; k <= 4; k++) { a = Math.floor(Math.sqrt(20 - k * k)); dial += R(DX - a, DY + k, 2 * a + 1, 1, "w"); }
      dial += R(DX - 3, DY - 2, 1, 1, "m") + R(DX + 3, DY - 2, 1, 1, "m") + R(DX, DY - 4, 1, 1, "m");
      var scale = R(ax - 3, 36, 31, 1, "k") + R(DX - 1, DY + 6, 2, 16, "k") + dial;
      function needle(nx, ny) { return thread(DX, DY, DX + nx, DY + ny, "r") + R(DX, DY, 1, 1, "k"); }
      function blank(y) { return R(SX + 7, y + 4, 3, 1, "m") + R(SX + 12, y + 4, 3, 1, "m") + R(SX + 17, y + 4, 3, 1, "m"); }
      function reading(y) {
        if (!text) return pix(SX + 10, y + 2, ["......#", ".....#.", "#...#..", ".#.#...", "..#...."], { "#": "gd" });
        var w = -1, s = "", x;
        text.split("").forEach(function (c) { w += c === "." ? 2 : 4; }); x = SX + 1 + ((25 - w) >> 1);
        text.split("").forEach(function (c) { if (c === ".") { s += R(x, y + 6, 1, 1, "t"); x += 2; } else { s += pix(x, y + 2, DIGITS[c], { "#": "t" }); x += 4; } });
        return s;
      }
      function man(look, grin, pose) { return alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, pose) + alexArm(1, ax, ay, pose); }
      function bot(face, inner, dy) {                      // the crab under the board he holds up; dy: how far off the floor
        var y = cy + (dy || 0);
        return legsN(cx, y, 4) + shell(cx, y) + face(y) + arms(cx, y, hold) + R(SX, SY + (dy || 0), 27, 9, "k") + R(SX + 1, SY + (dy || 0) + 1, 25, 7, "w") + inner(SY + (dy || 0));
      }
      function watching(y) { return gaze(cx, y, -1, 0); }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      return { w: 68, h: 38, label: "Alex on the scale: the needle settles, and the crab " + (text ? "holds up the reading, " + text + " lb" : "ticks the weigh-in off"), html:
        duoFloor() + scale + alexBody(ax, ay) +
        st("ws", 1, needle(3, -3) + man("r", false, "down") + bot(watching, blank)) +
        st("ws", 2, needle(-3, -3) + man("r", false, "down") + bot(watching, blank)) +
        st("ws", 3, needle(2, -4) + man("r", false, "down") + bot(watching, blank)) +
        st("ws", 4, needle(-1, -4) + man("r", true, "hip") + bot(glad, reading)) +
        st("ws", 5, needle(-1, -4) + alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + frames(
          alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + bot(glad, reading, -2) + star(SX - 5, 3),
          alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2") + bot(glad, reading))) };
    },
    /* the shake. The crab tips a scoop of powder into the bottle on the table; Alex picks it up, shakes it, drinks it
       down, and is left holding the empty */
    duoShake: function () {
      var ax = 8, ay = 1, cx = 38, cy = 20, TX = 27;        // TX: the table's left edge
      var key = { L: "b", C: "pw", S: "pt", F: "fm" };
      var full = ["LLLLL", "LLLLL", "CFFFC", "CSSSC", "CSSSC", "CSSSC", "CSSSC", ".CCC."];
      var open = [".....", ".....", "C...C", "C...C", "CSSSC", "CSSSC", "CSSSC", ".CCC."];
      var empty = ["LLLLL", "LLLLL", "C...C", "C...C", "C...C", "C...C", "CFFFC", ".CCC."];
      var lying = ["....CCCC", "LLCCSSSC", "LLFSSCCC", "LLCCC"];                    // tipped up to his mouth, the lid end first
      var table = R(TX, 30, 10, 1, "wd") + R(TX + 1, 31, 1, 6, "wd2") + R(TX + 8, 31, 1, 6, "wd2");
      function armR(list) { return list.map(function (a) { return R(ax + a[0], ay + a[1], a[2], a[3], "sk"); }).join(""); }   // his arm on the reader's right, square by square
      function man(look, mouth, left) { return alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, left); }
      function marks(dy) { return R(ax + 13, ay + 3 + dy, 1, 3, "m") + R(ax + 21, ay + 2 + dy, 1, 3, "m") + R(ax + 22, ay + 6 + dy, 1, 2, "m"); }
      function bot(face, l, r) { return legs(cx, cy) + shell(cx, cy) + face + arm(-1, cx, cy, l) + arm(1, cx, cy, r); }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy), up = gaze(cx, cy, -1, -1);
      return { w: 68, h: 38, label: "The crab scoops powder into a shaker bottle; Alex shakes it and drinks it down", html:
        duoFloor() + table + alexBody(ax, ay) +
        st("dk", 1, man("r", alexMouth(ax, ay), "hip") + alexArm(1, ax, ay, "hip") + pix(TX + 2, 22, open, key) +
          bot(gaze(cx, cy, -1, 0), "vee", "down") + R(TX + 2, 19, 4, 2, "gt") + R(TX + 6, 20, 1, 2, "gt") + R(TX + 3, 18, 2, 1, "pt") + R(TX + 3, 21, 1, 1, "pt") + R(TX + 4, 23, 1, 1, "pt")) +
        st("dk", 2, man("r", alexMouth(ax, ay, true), "down") + armR([[13, 15, 2, 6], [15, 20, 2, 2], [17, 22, 4, 2]]) + pix(TX + 2, 22, full, key) + bot(glad, "low", "down")) +
        st("dk", 3, man("f", alexMouth(ax, ay, true), "down") + armR([[15, 13, 3, 2], [17, 10, 2, 4]]) + pix(ax + 15, ay + 2, full, key) + marks(0) + bot(up, "down", "down")) +
        st("dk", 4, man("f", alexMouth(ax, ay, true), "down") + armR([[15, 14, 3, 2], [17, 12, 2, 3]]) + pix(ax + 15, ay + 4, full, key) + marks(2) + bot(up, "down", "down")) +
        st("dk", 5, R(ax + 4, ay + 6, 2, 1, "e") + R(ax + 9, ay + 6, 2, 1, "e") + alexArm(-1, ax, ay, "down") + armR([[13, 11, 2, 4]]) + pix(ax + 7, ay + 7, lying, key) + bot(glad, "down", "down")) +
        st("dk", 6, man("f", alexMouth(ax, ay, true), "flex") + armR([[13, 15, 2, 9]]) + pix(ax + 12, ay + 24, empty, key) + bot(glad, "vee", "vee") + star(cx - 9, 9) + star(cx + 26, 12)) };
    },
    /* a ride on the spin bike. Alex pedals, one hand on the bars, his knees coming up in turn and the flywheel going
       round; the crab stands by with a towel, and when the ride is done he throws it: it lands on Alex's head */
    duoRide: function () {
      var ax = 5, ay = 0, cx = 43, cy = 20, WX = ax + 24, WY = 29, k, a, disc = "";       // WX, WY: the flywheel's centre
      for (k = -5; k <= 5; k++) { a = Math.floor(Math.sqrt(30 - k * k)); disc += R(WX - a, WY + k, 2 * a + 1, 1, "k"); }
      var spokeA = R(WX, WY - 4, 1, 3, "w") + R(WX, WY + 2, 1, 3, "w") + R(WX - 4, WY, 3, 1, "w") + R(WX + 2, WY, 3, 1, "w");
      var spokeB = R(WX - 3, WY - 3, 2, 2, "w") + R(WX + 2, WY - 3, 2, 2, "w") + R(WX - 3, WY + 2, 2, 2, "w") + R(WX + 2, WY + 2, 2, 2, "w");
      var bike = R(ax - 2, 36, 33, 1, "k") + R(ax + 7, 24, 1, 12, "k") + R(ax + 12, 29, 8, 2, "k") + disc + R(WX - 1, WY - 1, 3, 3, "w") +
        R(WX - 3, 13, 2, 11, "k") + R(WX - 7, 13, 5, 1, "k");
      var grip = R(WX - 8, 12, 2, 3, "m");
      function pedal(n) {                                  // n: which knee is up (0 his right, the reader's left); 2: neither
        var up = n ? 8 : 3, dn = n ? 3 : 8, s = R(ax + 3, ay + 22, 9, 2, "pa");
        if (n === 2) return s + alexLegs(ax, ay);
        return s + R(ax + up, ay + 24, 4, 6, "pa") + R(ax + up - 1, ay + 30, 5, 1, "o") + R(ax + up - 1, ay + 31, 5, 1, "m") + R(ax + up - 1, ay + 32, 5, 1, "k") +
          R(ax + dn, ay + 24, 4, 10, "pa") + R(ax + dn - 1, ay + 34, 5, 1, "o") + R(ax + dn - 1, ay + 35, 5, 1, "m");
      }
      function riding(n, spokes, drop) {
        return pedal(n) + spokes + alexEyes(ax, ay, "f") + R(ax + 6, ay + 7, 3, 2, "e") + alexArm(-1, ax, ay, "hip") + R(ax + 15, ay + 12, 3, 2, "sk") + grip + drop;
      }
      function bot(face, l, r) { return legs(cx, cy) + shell(cx, cy) + face + arm(-1, cx, cy, l) + arm(1, cx, cy, r); }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy), towel = R(cx - 6, 27, 3, 7, "pw") + R(cx - 6, 32, 3, 1, "b");
      return { w: 68, h: 38, label: "Alex pedals a spin bike; when the ride is done the crab throws him a towel, and it lands on his head", html:
        duoFloor() + bike + alexHead(ax, ay) + alexTorso(ax, ay, "tee") +
        st("rd", 1, riding(0, spokeA, R(ax - 2, ay + 4, 1, 2, "b")) + bot(eyes(cx, cy), "out", "down") + towel) +
        st("rd", 2, riding(1, spokeB, R(ax + 17, ay + 2, 1, 2, "b") + R(ax - 3, ay + 8, 1, 2, "b")) + bot(eyes(cx, cy), "out", "down") + towel) +
        st("rd", 3, pedal(2) + spokeA + alexEyes(ax, ay, "r") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + grip +
          bot(gaze(cx, cy, -1, 0), "vee", "down") + R(cx - 7, 19, 4, 3, "pw")) +
        st("rd", 4, pedal(2) + spokeA + alexEyes(ax, ay, "r") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + grip +
          bot(gaze(cx, cy, -1, -1), "high", "down") + R(ax + 22, 3, 6, 3, "pw") + R(ax + 29, 4, 2, 1, "m") + R(ax + 32, 5, 2, 1, "m")) +
        st("rd", 5, pedal(2) + spokeA + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "hip") + alexArm(1, ax, ay, "hip") + grip +
          R(ax + 2, ay, 11, 5, "pw") + R(ax + 1, ay + 2, 1, 6, "pw") + R(ax + 13, ay + 2, 1, 7, "pw") + R(ax + 1, ay + 7, 1, 1, "b") + R(ax + 13, ay + 8, 1, 1, "b") + R(ax + 2, ay + 4, 11, 1, "b") +
          bot(glad, "vee", "vee") + star(cx - 8, 10) + star(cx + 25, 8)) };
    },
    /* the half marathon, walked. Alex marches up to the tape between two posts and goes through it; the crab waves the
       chequered flag, then hangs a medal round his neck */
    duoFinish: function () {
      var ax = 10, ay = 1, cx = 43, cy = 20, CQ = { a: "ch", b: "e" };
      var CH = ["aabbaabb", "aabbaabb", "bbaabbaa", "bbaabbaa", "aabbaabb", "aabbaabb"];
      var posts = R(1, 13, 2, 24, "k") + R(32, 13, 2, 24, "k") + R(0, 12, 4, 1, "k") + R(31, 12, 4, 1, "k");
      var tape = "", torn = "", i;                         // the tape, red and white, whole and then in two halves hanging from the posts
      for (i = 0; i < 29; i++) tape += R(3 + i, ay + 15, 1, 1, i % 4 < 2 ? "r" : "ch");
      for (i = 0; i < 7; i++) torn += R(3 + (i >> 1), ay + 15 + i, 1, 1, i % 4 < 2 ? "r" : "ch") + R(31 - (i >> 1), ay + 15 + i, 1, 1, i % 4 < 2 ? "r" : "ch");
      function stride(n) {                                 // n: which foot is off the floor (0 his right, the reader's left)
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + up, ay + 24, 4, 8, "pa") + R(ax + up - 1, ay + 32, 5, 1, "o") + R(ax + up - 1, ay + 33, 5, 1, "m") +
          R(ax + dn, ay + 24, 4, 10, "pa") + R(ax + dn - 1, ay + 34, 5, 1, "o") + R(ax + dn - 1, ay + 35, 5, 1, "m");
      }
      function march(n) { return stride(n) + alexEyes(ax, ay, "f") + alexMouth(ax, ay) + alexArm(-1, ax, ay, n ? "swing" : "down") + alexArm(1, ax, ay, n ? "down" : "swing") + tape; }
      function flag(px, fx, dy) { return R(px, 4 + (dy || 0), 1, 24 - (dy || 0), "k") + pix(fx, 4 + (dy || 0), CH, CQ); }      // a pole at px with the chequered flag at fx
      function bot(face, l, r, dy) { var y = cy + (dy || 0); return legsN(cx, y, 4) + shell(cx, y) + face(y) + arm(-1, cx, y, l) + arm(1, cx, y, r); }
      function watching(y) { return gaze(cx, y, -1, 0); }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      var medal = R(ax + 5, ay + 11, 1, 3, "r") + R(ax + 9, ay + 11, 1, 3, "r") + R(ax + 6, ay + 14, 1, 1, "r") + R(ax + 8, ay + 14, 1, 1, "r") + R(ax + 6, ay + 15, 3, 3, "y") + R(ax + 7, ay + 16, 1, 1, "ch");
      var held = [[0, 7, 2, 1]], right = flag(67, 59);
      return { w: 68, h: 38, label: "Alex walks through a finish tape; the crab waves a chequered flag and hangs a medal round his neck", html:
        duoFloor() + posts + alexHead(ax, ay) + alexTorso(ax, ay, "tee") +
        st("fn", 1, march(0) + bot(watching, held, "down") + flag(41, 42)) +
        st("fn", 2, march(1) + bot(watching, held, "down") + flag(41, 42)) +
        st("fn", 3, alexLegs(ax, ay) + alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + torn +
          frames(bot(glad, held, "down") + flag(41, 42), bot(glad, [[0, 7, 3, 1]], "down") + flag(40, 41, 1))) +
        st("fn", 4, alexLegs(ax, ay) + alexEyes(ax, ay, "r") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "down") + alexArm(1, ax, ay, "down") + torn +
          bot(glad, "high", held) + right + R(cx - 4, cy + 5, 1, 3, "r") + R(cx - 5, cy + 8, 3, 3, "y") + R(cx - 4, cy + 9, 1, 1, "ch")) +
        st("fn", 5, alexLegs(ax, ay) + alexEyes(ax, ay, "f") + alexMouth(ax, ay, true) + medal + torn + frames(
          alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + bot(glad, "vee", held, -2) + flag(67, 59, -2) + star(36, 5) + star(52, 12),
          alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2") + bot(glad, "high", held) + right)) };
    },
    /* ===== the scale, when there is no weigh-in to show. Both are the size of "scale" and stand where it does ===== */
    /* no weigh-in yet today: he is on the scale, waiting, and nodding off. His eyes get heavy, he sinks, the Zs come
       one at a time, and then his head jerks up and it starts again. The display has nothing to say. */
    doze: function () {
      var y = 3;
      function Z(zx, zy, n) { var s = R(zx, zy, n, 1, "k") + R(zx, zy + n - 1, n, 1, "k"), k; for (k = 1; k < n - 1; k++) s += R(zx + n - 1 - k, zy + k, 1, 1, "k"); return s; }
      var shut = R(X + 5, 0, 3, 1, "e") + R(X + 16, 0, 3, 1, "e");                                          // drawn on row 0 and moved to where his eyes are
      function bot(dy, face, pose) { return legsN(X, y + dy, 4 - dy) + shell(X, y + dy) + face + arms(X, y + dy, pose); }
      function asleep(dy) { return bot(dy, shut.replace(/y="0"/g, 'y="' + (y + dy + 6) + '"') + blush(X, y + dy), "down"); }
      var z1 = Z(37, 10, 3), z2 = Z(40, 5, 4), z3 = Z(42, 0, 5);
      return { h: 27, label: "The crab on the scale, dozing off: no weigh-in yet today", html:
        R(X - 3, 20, 29, 6, "k") + R(X - 4, 25, 31, 1, "k") + R(X + 3, 21, 17, 4, "w") +
        '<text x="' + (X + 11.5) + '" y="24.45" class="cb-read" text-anchor="middle">- - -</text>' +
        st("dz", 1, bot(0, gaze(X, y, 0, 1, 2), "low")) +
        st("dz", 2, asleep(1)) +
        st("dz", 3, asleep(2) + z1) +
        st("dz", 4, asleep(3) + z1 + z2) +
        st("dz", 5, asleep(3) + z1 + z2 + z3) +
        st("dz", 6, legs(X, y - 1) + shell(X, y - 1) + gaze(X, y - 1, 0, -1, 4) + arms(X, y - 1, "out") + R(X + 26, y - 2, 1, 3, "y") + R(X + 26, y + 2, 1, 1, "y")) };
    },
    /* a weigh-in was missed: cobwebs, and he does not like it. o.value is how many days: one web in a corner after
       one day, two after two, and from three days on both corners are full, a spider has moved in and there is a web
       on the scale. He keeps looking over one shoulder and then the other. Nothing here says why. */
    cobweb: function (o) {
      var y = 3, n = Math.max(1, Math.min(3, Math.round(+o.value) || 1));
      function seg(x0, y0, x1, y1) {                       // a thread from one square to another, a square at a time
        var s = "", dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, e2;
        for (;;) { s += R(x0, y0, 1, 1, "cw"); if (x0 === x1 && y0 === y1) break; e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
        return s;
      }
      // a web in a top corner: r squares along each edge, a spoke between them, and a sagging thread across every four squares. side: 1 = the left corner, -1 = the right
      function web(side, r) {
        function P(a, b) { return [side > 0 ? a : W - 1 - a, b]; }
        function L(a, b) { return seg(a[0], a[1], b[0], b[1]); }
        var O = P(0, 0), d = Math.round(r * 0.72), s = L(O, P(r, 0)) + L(O, P(0, r)) + L(O, P(d, d)), q, m;
        for (q = 4; q <= r; q += 4) { m = Math.round(q * 0.55); s += L(P(q, 0), P(m, m)) + L(P(m, m), P(0, q)); }
        return s;
      }
      var webs = web(1, [9, 13, 16][n - 1]) + (n > 1 ? web(-1, n > 2 ? 13 : 9) : "") +
        (n > 1 ? seg(X + 23, y, X + 28, 0) : "") + (n > 2 ? seg(X - 1, y, X - 4, 0) + seg(X + 24, y + 3, 46, 9) : "");   // threads from his corners to the ceiling and the wall
      function spider(sy) { return R(42, 11, 1, sy - 11, "cw") + R(41, sy, 3, 2, "cw") + R(40, sy - 1, 1, 2, "cw") + R(44, sy - 1, 1, 2, "cw") + R(40, sy + 2, 1, 1, "cw") + R(44, sy + 2, 1, 1, "cw"); }
      function bot(face, pose, extra) { return shell(X, y) + face + arms(X, y, pose) + (extra || ""); }
      return { h: 27, label: "The crab on the scale among cobwebs, glancing over one shoulder and then the other", html:
        webs + (n > 2 ? frames(spider(14), spider(16)) : "") +
        R(X - 3, 20, 29, 6, "k") + R(X - 4, 25, 31, 1, "k") + R(X + 3, 21, 17, 4, "w") +
        '<text x="' + (X + 11.5) + '" y="24.45" class="cb-read" text-anchor="middle">- - -</text>' +
        legs(X, y) +
        st("cw", 1, bot(gaze(X, y, -2, 0), "low")) +
        st("cw", 2, bot(gaze(X, y, 2, 0), "low")) +
        st("cw", 3, bot(gaze(X, y, 0, -1, 4), "out", R(X + 25, y + 1, 1, 2, "b"))) };
    },
    /* a chocolate bar of four fingers in a red wrapper (our own: there is no word on it). He holds it up, the wrapper
       comes down off it, one finger snaps off and goes over his head into the other claw, and he eats it in two
       bites. For the Kit Kat counter: the count is the counter's own, and there is no number in the picture. */
    kitkat: function () {
      var x = 7, y = 10, bx = x + 25, top = y - 7;         // he stands left of his usual place: the bar is fifteen squares across, held up to his right
      function finger(fx, fy, n) { return R(fx, fy, 1, n, "wd") + R(fx + 1, fy, 2, n, "wd2"); }
      function bar(rows, from) {                           // the fingers from number `from` on, and the wrapper over the lowest `rows` rows of the eleven, foil at both its ends
        var s = "", k, wy = top + 11 - rows;
        for (k = from || 0; k < 4; k++) s += finger(bx + 4 * k, top, 9);
        return s + R(bx, wy, 15, rows, "r") + R(bx, wy, 15, 1, "k") + R(bx, top + 10, 15, 1, "k") + (rows > 6 ? R(bx + 2, wy + 2, 1, 3, "lz2") : "");
      }
      function bot(face, l, rest) { return shell(x, y) + face + arm(-1, x, y, l) + arm(1, x, y, "high") + rest; }
      var glad = eyes(x, y, "happy") + blush(x, y), shut = eyes(x, y, "closed") + blush(x, y);
      return { h: 27, label: "The crab unwraps a four-finger chocolate bar in a red wrapper, snaps a finger off and eats it", html: legs(x, y) +
        st("kk", 1, bot(gaze(x, y, 1, 0), "low", bar(11))) +
        st("kk", 2, bot(gaze(x, y, 1, 0), "low", bar(6))) +
        st("kk", 3, bot(gaze(x, y, 1, 0), "low", bar(3))) +
        st("kk", 4, bot(gaze(x, y, 1, -1), "out", bar(3, 1) + finger(bx - 3, top - 2, 8) + R(bx + 1, top + 4, 1, 5, "y") + R(bx - 1, top + 6, 5, 1, "y") + R(bx - 1, top + 4, 1, 1, "pw") + R(bx + 3, top + 4, 1, 1, "pw") + R(bx - 1, top + 8, 1, 1, "pw"))) +
        st("kk", 5, bot(gaze(x, y, 0, -1), "high", bar(3, 1) + R(x + 7, 3, 9, 1, "wd") + R(x + 7, 4, 9, 2, "wd2") + R(x + 18, 4, 3, 1, "m") + R(x + 22, 5, 2, 1, "m"))) +
        st("kk", 6, bot(gaze(x, y, -1, 0), "high", bar(3, 1) + finger(x - 6, y - 5, 9))) +
        st("kk", 7, bot(shut, "high", bar(3, 1) + finger(x - 6, y - 1, 5) + R(x - 7, y - 3, 1, 1, "wd") + R(x - 3, y - 2, 1, 1, "wd") + R(x - 5, y - 4, 1, 1, "wd2"))) +
        st("kk", 8, bot(shut, "high", bar(3, 1) + finger(x - 6, y + 2, 2) + R(x - 7, y, 1, 1, "wd") + R(x - 3, y + 1, 1, 1, "wd2"))) +
        st("kk", 9, frames(bot(glad, "vee", bar(3, 1)), bot(glad, "high", bar(3, 1)) + star(1, y - 5))) };
    },
    /* ================= food on a plate, eaten (Food's slot): nobody in the picture =================
       They take turns: a drumstick, a four-finger wafer bar, a slice of pizza, a banana, an apple, a carrot. Each is
       whole, then bitten five times (helpers: eatScene, eatBitten, eatCrumbs), down to what nobody eats. */
    eatChicken: function () {
      var X = 4, Y = 4;                                   // lying down, the meat to the left and the bone out to the right, eaten from the meaty end: not the Today tile's little drumstick
      var MEAT = [
        "....MMMMMMM",
        "..MMMMMMMMMMM",
        ".MMHHHMMMMMMMM",
        "MMHHMMMMMMMMMMM",
        "MMHMMMMMMMMMMMMM",
        "MMMMMMMMMMMMMMMMM",
        "MMMMMMMMMMMMMMMMM",
        "MMMMMMMMMMMMMMMD",
        "MMMMMMMMMMMMMDD",
        ".MMMMMMMMMMDDD",
        "..MMMMMMDDDD",
        "....DDDDDD"];
      var BONE = ["", "", "", "......................BBB", ".BB...................BBBB", "BBBBBBBBBBBBBBBBBBBBBBBBB", "BBBBBBBBBBBBBBBBBBBBBBBBB", ".BB...................BBBB", "......................BBB"];
      var K = { M: "ck", H: "ck3", D: "ck2", F: "sd", B: "gt2" };
      var b = [[0, 2, 4.5], [0.5, 9.5, 4.8], [7, 1.5, 5], [7.5, 10.5, 5]];
      function pic(n) { return pix(X, Y, BONE, K) + pix(X, Y, eatBitten(MEAT, b.slice(0, n), "F"), K); }
      return eatScene("ea", "ha", "A drumstick on a plate, eaten down to the bone",
        [pic(0), pic(1), pic(2), pic(3), pic(4), pix(X, Y + 3, BONE, K) + R(8, 15, 1, 1, "ck") + R(13, 15, 2, 1, "sd") + R(19, 15, 1, 1, "ck")],
        [eatCrumbs(X + 1, Y + 2, -1, "ck", "sd"), eatCrumbs(X + 1, Y + 9, -1, "ck", "sd"), eatCrumbs(X + 6, Y - 1, -1, "ck", "sd"), eatCrumbs(X + 7, Y + 10, -1, "ck", "sd"),
          eatCrumbs(X + 14, Y + 1, 1, "ck", "sd")]);
    },
    eatKitkat: function () {
      var X = 5, Y = 5;                                   // lying along the plate: the wrapper on the left, the four fingers out of it to the right, one above another; no word on it
      function finger(k) { return R(X + 8, Y + 3 * k, 15, 1, "wd") + R(X + 8, Y + 3 * k + 1, 16, 1, "wd2"); }     // lit along its top, its end rounded off
      // red, a shine along it, and the torn foil at its mouth
      var wrap = R(X, Y, 10, 11, "r") + R(X, Y, 1, 11, "cp2") + R(X + 2, Y + 1, 6, 1, "lz2") + R(X + 1, Y + 10, 9, 1, "cp2") +
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (j) { return R(X + 10, Y + j, 1 + j % 2, 1, "k"); }).join("");
      function pic(from) { var s = "", k; for (k = from; k < 4; k++) s += finger(k); return s + wrap; }
      // the wrapper pressed flat, its foil, and a crumb
      var flat = R(X, 13, 14, 3, "r") + R(X, 13, 1, 3, "cp2") + R(X + 2, 13, 8, 1, "lz2") + R(X + 14, 13, 2, 1, "k") + R(X + 14, 14, 1, 1, "k") + R(X + 14, 15, 3, 1, "k") +
        R(X + 19, 15, 2, 1, "k") + R(X + 22, 15, 1, 1, "wd2");
      return eatScene("eb", "hb", "A four-finger chocolate wafer bar in a red wrapper, eaten one finger at a time",
        [pic(0), pic(1), pic(2), pic(3), pic(4), flat],
        [eatCrumbs(X + 13, Y, 1, "wd", "wd2"), eatCrumbs(X + 13, Y + 3, 1, "wd", "wd2"), eatCrumbs(X + 13, Y + 6, 1, "wd", "wd2"), eatCrumbs(X + 13, Y + 9, 1, "wd", "wd2"),
          eatCrumbs(X + 12, Y + 6, 1, "k", "r")]);
    },
    eatPizza: function () {
      var X = 6, Y = 3;                                   // a slice standing on its crust, the point up, eaten from the point down
      var SLICE = [
        "..........Y..........",
        ".........YYY.........",
        "........YYYYY........",
        ".......YYYYYYY.......",
        "......YYYPPPYYY......",
        ".....YYYYPPPYYYY.....",
        "....YYYYYPPPYYYYY....",
        "...YYYYYYYYYYYYYYY...",
        "..YYYPPPYYYYYYPPPYY..",
        ".YYYYPPPYYYYYYPPPYYY.",
        "YYYYYPPPYYYYYYPPPYYYY",
        "CCCCCCCCCCCCCCCCCCCCC",
        ".DCCCCCCCCCCCCCCCCCD."];
      var K = { Y: "y", P: "r", C: "ck3", D: "ck" };
      var b = [[10, 0.5, 3.8], [6.5, 5.5, 3.6], [14, 5, 3.6], [5, 9.5, 4.2]];
      function pic(n) { return pix(X, Y, eatBitten(SLICE, b.slice(0, n), null, "CD"), K); }
      // the crust where it stood, and what dropped off
      var crust = pix(X, Y, SLICE.map(function (r, n) { return n < 11 ? "" : r; }), K) + R(X + 6, Y + 10, 1, 1, "y") + R(X + 13, Y + 10, 2, 1, "y") + R(4, 15, 1, 1, "r") + R(28, 15, 1, 1, "y");
      return eatScene("ec", "hc", "A slice of pizza, eaten down to the crust",
        [pic(0), pic(1), pic(2), pic(3), pic(4), crust],
        [eatCrumbs(X + 12, Y + 1, 1, "y", "r"), eatCrumbs(X + 4, Y + 4, -1, "y", "r"), eatCrumbs(X + 16, Y + 4, 1, "y", "r"), eatCrumbs(X + 2, Y + 7, -1, "y", "r"),
          eatCrumbs(X + 13, Y + 7, 1, "y", "r")]);
    },
    eatBanana: function () {
      var X = 5, Y = 7;                                   // lying on its back like a smile, the stalk to the left; peeled from the right, and the fruit eaten down to the peel
      var WHOLE = [
        ".S....................K.",
        ".YY..................YY.",
        ".YYY................YYY.",
        "..YYYY............YYYY..",
        "..YYYYYYY......YYYYYYY..",
        "...YYYYYYYYYYYYYYYYYY...",
        "....YYYYYYYYYYYYYYYY....",
        "......YYYYYYYYYYYY......",
        ".........YYYYYY........."];
      var K = { Y: "y", S: "ck2", K: "ck2", C: "fl" };
      // peeled: right of the middle the fruit is out, the lowest square of each column still peel under it, and a strip of peel is folded back over the top
      var OPEN = WHOLE.map(function (r, y) {
        return r.split("").map(function (c, x) {
          if (c === "K") return ".";
          if (c !== "Y" || x < 12) return c;
          return y + 1 < WHOLE.length && WHOLE[y + 1].charAt(x) === "Y" ? "C" : "Y";
        }).join("");
      });
      var flap = R(X + 10, Y + 4, 2, 1, "y") + R(X + 9, Y + 3, 2, 1, "y") + R(X + 8, Y + 2, 2, 1, "y") + R(X + 8, Y + 1, 1, 1, "y");
      var b = [[22, 1, 2.7], [20, 3, 3.3], [16.5, 5, 3.7]];
      function pic(n) { return pix(X, Y, eatBitten(OPEN, b.slice(0, n), null, "YS"), K) + flap; }
      // the peel: the half that was never opened, the strip folded back, and the other strip lying out along the plate
      var peel = pix(X, Y, WHOLE.map(function (r) { return r.slice(0, 12); }), K) + flap + R(X + 12, Y + 7, 4, 1, "y") + R(X + 12, Y + 8, 9, 1, "y");
      return eatScene("ed", "hd", "A banana, peeled and eaten down to the peel",
        [pix(X, Y, WHOLE, K), pic(0), pic(1), pic(2), pic(3), peel],
        ["", eatCrumbs(X + 23, Y - 1, 1, "fl"), eatCrumbs(X + 21, Y + 1, 1, "fl"), eatCrumbs(X + 19, Y + 2, 1, "fl"), eatCrumbs(X + 15, Y + 3, 1, "fl")]);
    },
    eatApple: function () {
      var X = 9, Y = 2;                                   // bitten from one side and then the other, down to the core
      var APPLE = [
        ".......S.LLL...",
        ".......SLLL....",
        "..RRRR.S.RRRR..",
        ".RRRRRRRRRRRRR.",
        "RRRHHRRRRRRRRRR",
        "RRHHRRRRRRRRRRR",
        "RRHRRRRRRRRRRRR",
        "RRRRRRRRRRRRRRR",
        "RRRRRRRRRRRRRRR",
        "RRRRRRRRRRRRRRR",
        ".RRRRRRRRRRRRR.",
        ".RRRRRRRRRRRRR.",
        "..RRRRRRRRRRR..",
        "...RRRR.RRRR..."];
      var CORE = [
        ".......S.LLL...",
        ".......SLLL....",
        "....RRRSRRR....",
        "....RRRRRRR....",
        ".....FFFFF.....",
        "......FFF......",
        "......FeF......",
        "......FFF......",
        "......FFF......",
        "......FeF......",
        "......FFF......",
        ".....FFFFF.....",
        "....RRRRRRR....",
        ".....RRRRR....."];
      var K = { R: "r", H: "lz2", S: "ck2", L: "hk", F: "fl", e: "ck2" };
      var b = [[-0.5, 7.5, 3.8], [14.5, 7.5, 3.8], [0.5, 7.5, 4.9], [13.5, 7.5, 4.9]];
      function pic(n) { return pix(X, Y, eatBitten(APPLE, b.slice(0, n), "F", "SL"), K); }
      return eatScene("ee", "he", "An apple, eaten down to the core",
        [pic(0), pic(1), pic(2), pic(3), pic(4), pix(X, Y, CORE, K) + R(6, 15, 1, 1, "r") + R(26, 15, 2, 1, "fl")],
        [eatCrumbs(X - 1, Y + 6, -1, "r", "fl"), eatCrumbs(X + 15, Y + 6, 1, "r", "fl"), eatCrumbs(X + 1, Y + 4, -1, "r", "fl"), eatCrumbs(X + 13, Y + 9, 1, "r", "fl"),
          eatCrumbs(X + 3, Y + 3, -1, "r", "fl")]);
    },
    eatCarrot: function () {
      var X = 4, Y = 7;                                   // lying with its point to the left and its leaves to the right, eaten from the point
      var CARROT = [
        "......................GGG.",
        "...............OOO..GGG...",
        "...........OOODOOOGGG.....",
        ".......OOODOOODOOOGG......",
        "...OOODOOODOOOOOOOGGGGGG..",
        "OOOOOODOOOOOOOOOOOGGGGGGGG",
        "..OOOOOOOOOODOOOOOGGGGGG..",
        ".......OOOOODOOOOOggg.....",
        "............OOOOOO..gggg.."];
      var TOP = [
        "......................GGG.",
        "....................GGG...",
        "..................GGG.....",
        "................FOGG......",
        "................FOGGGGGG..",
        "................FOGGGGGGGG",
        "................FOGGGGGG..",
        "..................ggg.....",
        "....................gggg.."];
      var K = { O: "o", D: "ck", G: "hk", g: "hk2", F: "y" };
      var b = [[0, 5, 4.2], [4.5, 5, 4.4], [9, 4.5, 4.6], [12.5, 4.5, 4.4]];
      function pic(n) { return pix(X, Y, eatBitten(CARROT, b.slice(0, n), "F", "Gg"), K); }
      return eatScene("ef", "hf", "A carrot, eaten down to its green top",
        [pic(0), pic(1), pic(2), pic(3), pic(4), pix(X, Y, TOP, K) + R(7, 15, 1, 1, "o") + R(12, 15, 2, 1, "o")],
        [eatCrumbs(X + 1, Y + 3, -1, "o", "y"), eatCrumbs(X + 5, Y + 2, -1, "o", "y"), eatCrumbs(X + 9, Y + 1, -1, "o", "y"), eatCrumbs(X + 13, Y, -1, "o", "y"),
          eatCrumbs(X + 15, Y + 1, -1, "o", "y")]);
    },
    /* ===== his middle, a square to the pound (the Body fat figure; section 7 of claudebod.js moves the squares) =====
       Alex with his arms held away from his sides, as for a tape, and the tape round him at the navel. o.value is how
       many pounds there are between where he started and the finish (1 to 70): he is drawn with that many squares
       more on his middle, a pair at a time from the navel outward, and beside him stands a tower with a slot for each
       under a chequered flag. The squares (.sx) and the slots (.sl) are numbered in the order they leave him, the
       outermost first; the tape's columns (.tc) are numbered outward from his middle. The picture holds no number.
       Told no count, it is Alex as he is drawn everywhere else, and no tower. */
    slim: function (o) {
      var ax = 5, ay = 1, xc = ax + 7, tx = 27, n = Math.round(+o.value), CAP = { 15: 7, 16: 8, 17: 9, 18: 9, 19: 9, 20: 9, 21: 9, 22: 7, 23: 6, 24: 5 };
      var list = [], r, h, k, extra = "", tape = "", tower = "", hw = 4, top, CHK = { "#": "ch", ".": "m" };
      n = n > 0 && n <= 70 ? n : 0;
      // every square his middle can take on one side, nearest the navel first: row r of his box, h squares out from his centre line.
      // Under the belt (row 22 on) it counts for less, so the belly stands out over it and the hips stay narrow
      for (r = 15; r <= 24; r++) for (h = (r < 18 ? 5 : 4) + 1; h <= CAP[r]; h++) list.push({ r: r, h: h, d: (h - 3) * (h - 3) * .83 + (r - 19.5) * (r - 19.5) * (r > 21 ? 1.8 : 1) });
      list.sort(function (a, b) { return a.d - b.d || b.r - a.r; });
      function sq(x, y, cls, i) { return '<rect x="' + x + '" y="' + y + '" width="1" height="1" class="' + cls + '" data-i="' + i + '"/>'; }
      for (k = 0; k < n; k++) {
        r = list[k >> 1];
        extra += sq(k % 2 ? xc + r.h : xc - r.h, ay + r.r, (r.r > 21 ? "pa" : "te") + " sx", n - 1 - k);
        if (r.r >= 19 && r.r <= 21) hw = Math.max(hw, r.h);
      }
      // the tape: three rows at the navel, as wide as he is there, marks on its top edge, the loose end hanging at one side
      function col(x, j) { return R(x, ay + 19, 1, 2, "tm") + R(x, ay + 21, 1, 1, "tm2") + (j % 2 ? "" : R(x, ay + 19, 1, j % 4 ? 1 : 2, "e")); }
      for (h = 0; h <= hw; h++) tape += '<g class="tc" data-h="' + h + '">' + col(xc - h, h) + (h ? col(xc + h, h) : "") + "</g>";
      tape += '<g class="tce" transform="translate(' + (hw - 4) + ' 0)">' + R(xc + 5, ay + 19, 1, 3, "tm") +   // the loose end sways a square out and back
        frames(R(xc + 5, ay + 22, 1, 2, "tm") + R(xc + 5, ay + 24, 1, 1, "r"), R(xc + 6, ay + 22, 1, 2, "tm") + R(xc + 6, ay + 24, 1, 1, "r")) + "</g>";
      for (k = 0; k < n; k++) tower += sq(tx + k % 3, ay + 35 - Math.floor(k / 3), "sl", k);
      if (n) {
        top = ay + 35 - Math.ceil(n / 3);                  // the row over the tower's top one
        tower += R(tx + 2, top - 6, 1, 7, "k") +           // the pole, and the flag on it: its free end dips and lifts
          pix(tx, top - 6, ["#.", ".#", "#."], CHK) + frames(pix(tx - 2, top - 6, ["#.", ".#", "#."], CHK), pix(tx - 2, top - 5, ["#.", ".#", "#."], CHK));
      }
      return { w: 31, h: 37, label: "Alex with a tape measure round his middle" + (n ? ", and beside him a tower of squares under a chequered flag" : ""), html:
        G("who", G("a-rest", alexArm(-1, ax, ay, "apart") + alexArm(1, ax, ay, "apart")) + G("a-flex", alexArm(-1, ax, ay, "flex") + alexArm(1, ax, ay, "flex")) +
          alexBody(ax, ay) + extra + tape + alexEyes(ax, ay, "f") + alexMouth(ax, ay) + G("m-grin", R(ax + 5, ay + 7, 1, 1, "mo") + R(ax + 9, ay + 7, 1, 1, "mo")) +
          G("sl-bl", R(ax + 5, ay + 5, 1, 1, "sk") + R(ax + 9, ay + 5, 1, 1, "sk"))) + tower };
    },
    /* the sums, on a giant abacus. Every row of beads starts at Alex's end. The crab, in a green eyeshade, hooks the
       bottom row across and then the second; the third rod is over his head, and on tiptoe his claw is still a
       square short of it. Alex, one hand on his hip and not even looking, slides it across with a finger, and then
       the top one, and the crab jumps for joy. */
    duoAbacusRows: function () {
      var cx = 2, F = 20, T = 17, ax = 52, ay = 1, RODS = [31, 23, 15, 8];                            // T: the crab's top when he is on tiptoe
      var frame = R(27, 4, 24, 2, "wd") + R(27, 35, 24, 2, "wd") + R(27, 6, 2, 29, "wd") + R(49, 6, 2, 29, "wd") + R(27, 5, 24, 1, "wd2") + R(27, 36, 24, 1, "wd2");
      RODS.forEach(function (r) { frame += R(29, r, 20, 1, "dz3"); });
      function row(r, left) { var x = left ? 31 : 40, s = "", i; for (i = 0; i < 3; i++) s += R(x + 3 * i, r - 1, 2, 3, "r") + R(x + 3 * i + 2, r - 1, 1, 3, "cp2"); return s; }
      function beads(n) { return RODS.map(function (r, i) { return row(r, i < n); }).join(""); }      // the first n rows, from the bottom, are across at the crab's end
      function visor(cy) { return R(cx, cy, 23, 1, "gd2") + R(cx - 1, cy + 1, 25, 2, "gd"); }         // a band round his head and a brim over his eyes
      function hook(cy, top, end) { return R(cx + 23, cy + 7, 6, 2, "o") + R(29, top, 2, end - top + 1, "o"); }   // his arm out into the frame, then up or down to a row of beads
      function bot(cy, face, r, n) { return legsN(cx, cy, n || 4) + shell(cx, cy) + face + visor(cy) + arm(-1, cx, cy, "down") + r; }
      function tiptoe(face) { return bot(T, face, frames(hook(T, 17, 24), hook(T, 18, 24)), 7) + R(26, T - 3, 1, 2, "b"); }
      var flick3 = [[15, 13, 3, 2], [18, 13, 3, 2], [21, 14, 2, 1]], flick4 = [[15, 12, 2, 2], [17, 10, 2, 3], [19, 8, 2, 3], [21, 7, 2, 1]];
      function man(look, grin, left) { return alexBody(ax, ay) + alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, left) + alexArm(1, ax, ay, "hip"); }
      function glad(cy) { return eyes(cx, cy, "happy") + blush(cx, cy); }
      var air = R(cx + 5, 34, 1, 2, "m") + R(cx + 11, 35, 1, 2, "m") + R(cx + 17, 34, 1, 2, "m");
      return { w: 68, h: 38, label: "The crab, in a green eyeshade, works the low rows of a giant abacus, and Alex slides across the rows he cannot reach", html:
        duoFloor() + frame +
        st("zaba", 1, beads(0) + bot(F, gaze(cx, F, 1, 0), arm(1, cx, F, "down")) + man("r", false, "down")) +
        st("zaba", 2, beads(1) + bot(F, gaze(cx, F, 2, 1), hook(F, 27, 32)) + man("r", false, "down")) +
        st("zaba", 3, beads(2) + bot(F, gaze(cx, F, 2, 0), hook(F, 22, 27)) + man("r", false, "down")) +
        st("zaba", 4, beads(2) + tiptoe(gaze(cx, T, 1, 0, 4)) + man("r", false, "down")) +
        st("zaba", 5, beads(2) + tiptoe(gaze(cx, T, 2, 1)) + man("l", false, "down")) +
        st("zaba", 6, beads(3) + tiptoe(gaze(cx, T, 2, 0, 4)) + man("r", false, flick3)) +
        st("zaba", 7, beads(4) + air + bot(F - 3, glad(F - 3), arm(1, cx, F - 3, "down")) + man("l", true, flick4) + star(21, 1)) +
        st("zaba", 8, beads(4) + bot(F, glad(F), arm(1, cx, F, "down")) + man("l", true, "down") + frames(star(21, 2) + star(9, 9), star(22, 4))) };
    },
    /* a boost to tick today off. The wall calendar hangs too high for the crab: two days have their ticks and today's
       box is lit. He holds a fat green marker up and is short, hops and is still short, and turns to Alex with both
       arms up. Alex comes round behind him, takes him by the sides and lifts him: the marker reaches, and today gets
       its tick. Set down again, they both cheer. */
    duoCalendarBoost: function () {
      var K = 2, T = K + 18, cx = T + 7, F = 20, L = 11, ax = cx + 4, ay = 1, bx = 53;       // K: the calendar's left column, T: today's box; L: the crab's top row when he is held up; bx: where Alex waits
      function tick(x, y) { return pix(x, y, ["....g", "...gg", "g.gg.", "ggg..", ".g..."], { g: "gd" }); }
      var cal = R(K + 11, 0, 1, 1, "k") + R(K, 1, 23, 14, "pw") + R(K, 1, 23, 3, "r") + R(K + 4, 2, 2, 1, "pw") + R(K + 17, 2, 2, 1, "pw") +       // four days across, two rows
        R(K + 5, 4, 1, 11, "gt") + R(K + 11, 4, 1, 11, "gt") + R(K + 17, 4, 1, 11, "gt") + R(K, 9, 23, 1, "gt") + tick(K, 4) + tick(K + 6, 4) + tick(K + 12, 4);
      var lit = R(T, 4, 5, 5, "tm"), done = tick(T, 4);
      function pen(x, y) { return R(x, y, 1, 1, "gd2") + R(x, y + 1, 2, 4, "gd") + R(x, y + 5, 2, 1, "k"); }     // the marker, point up: (x, y) is its point
      var GRAB = [[15, 13, 2, 4], [17, 16, 2, 4], [19, 19, 2, 4]];
      function bot(y, face, l, r) { return legsN(cx, y, 4) + shell(cx, y) + face + arm(-1, cx, y, l) + arm(1, cx, y, r); }
      function idle(y) { return pen(cx - 5, y + 2); }      // the marker in the claw of an arm held "out"
      function upTo(y) { return pen(cx - 3, y - 3); }      // and at the top of an arm held "up"
      function man(x, eyes, mouth, l, r) { return alexBody(x, ay) + eyes + mouth + alexArm(-1, x, ay, l) + alexArm(1, x, ay, r); }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      var hands = R(cx - 2, L + 9, 3, 4, "sk") + R(cx + 22, L + 9, 3, 4, "sk");
      var lookDown = R(ax + 5, ay + 6, 1, 2, "e") + R(ax + 9, ay + 6, 1, 2, "e"), effort = R(ax + 6, ay + 7, 3, 2, "e");
      var air = R(cx + 5, F + 14, 1, 3, "m") + R(cx + 11, F + 15, 1, 3, "m") + R(cx + 17, F + 14, 1, 3, "m");
      return { w: 68, h: 38, label: "The crab cannot reach today's box on the wall calendar with his marker, so Alex lifts him up and he ticks it", html:
        duoFloor() + cal +
        st("zcba", 1, lit + man(bx, alexEyes(bx, ay, "l"), alexMouth(bx, ay), "down", "down") + bot(F, gaze(cx, F, -1, -1), "out", "down") + idle(F)) +
        st("zcba", 2, lit + man(bx, alexEyes(bx, ay, "l"), alexMouth(bx, ay), "down", "down") + bot(F, gaze(cx, F, -1, -1), "up", "down") + upTo(F) + R(cx + 20, F - 3, 1, 2, "b")) +
        st("zcba", 3, lit + man(bx, alexEyes(bx, ay, "l"), alexMouth(bx, ay), "hip", "down") + air + bot(F - 4, gaze(cx, F - 4, -1, -1), "up", "down") + upTo(F - 4) + R(cx + 20, F - 7, 1, 2, "b")) +
        st("zcba", 4, lit + man(bx, alexEyes(bx, ay, "l"), alexMouth(bx, ay, true), "rip", "down") + legsN(cx, F - 1, 5) + shell(cx, F - 1) + gaze(cx, F - 1, 2, 0) + arms(cx, F - 1, "up") + upTo(F - 1)) +
        st("zcba", 5, lit + man(ax, lookDown, alexMouth(ax, ay, true), GRAB, GRAB) + bot(F, gaze(cx, F, -1, -1), "out", "down") + idle(F)) +
        st("zcba", 6, lit + man(ax, alexEyes(ax, ay, "l"), effort, "down", "down") + bot(L, gaze(cx, L, -1, -1), "up", "down") + upTo(L) + hands) +
        st("zcba", 7, done + man(ax, alexEyes(ax, ay, "l"), alexMouth(ax, ay, true), "down", "down") + bot(L, glad(L), "up", "vee") + upTo(L) + hands +
          frames(star(T + 7, 3) + star(T - 4, 17), star(T + 6, 0) + star(T - 9, 16))) +
        st("zcba", 8, done + alexBody(ax, ay) + alexEyes(ax, ay, "l") + alexMouth(ax, ay, true) + alexArm(-1, ax, ay, "hip") + bot(F, glad(F), "out", "vee") + idle(F) + frames(
          alexArm(1, ax, ay, "cheer1") + star(T - 4, 17), alexArm(1, ax, ay, "cheer2") + star(T + 6, 0))) };
    },
    /* push-ups in the cave, and the butler. A slate cave: stalactites, two bats hanging and one on the wing, a cape and
       a cowl on a stand at the back. Alex, in a dark sleeveless top, does push-ups (seen from the side, his head turned
       to us). The crab is the butler: tailcoat and tails, a white shirt front, a bow tie, a white moustache, a towel
       over one arm. He brings a tall green drink on a silver tray, reaches over and sets it on Alex's back, it rides
       up and down dead level, and then he holds the glass for him to drink through the straw. */
    duoCaveTray: function () {
      var HX = 27, cx = 45, cy = 20, C = "zct3", TOP = "zct5", TR = "zct6";         // HX: the left of his head's box; C: the tailcoat
      function spike(c, ws) { return ws.map(function (w, i) { return R(c - (w >> 1), i + 1, w, 1, "zct2"); }).join(""); }
      var cave = R(2, 0, 64, 1, "zct2") + R(1, 1, 66, 1, "zct1") + R(0, 2, 68, 33, "zct1") + R(1, 35, 66, 1, "zct1") + R(2, 36, 64, 1, "zct1") + R(2, 37, 64, 1, "zct2") +
        spike(3, [5, 3, 3, 1]) + spike(16, [7, 5, 5, 3, 3, 1, 1]) + spike(22, [3, 3, 1]) + spike(34, [5, 5, 3, 3, 1]) + spike(39, [3, 1]) +
        spike(50, [5, 3, 3, 1]) + spike(56, [3, 3, 1]) + spike(63, [7, 5, 5, 3, 3, 1, 1]);
      function bat(x) { return pix(x, 1, ["..#..", ".###.", "#####", "#####", ".y#y.", ".#.#."], { "#": C, y: "y" }); }      // hanging by its feet, head down
      var flier = frames(pix(53, 9, ["#.......#", "##.#.#.##", ".#######.", "...###..."], { "#": C }), pix(53, 10, ["...#.#...", ".#######.", "##.###.##", "#.......#"], { "#": C }));
      // the cape and the cowl on their stand, a step lighter than the wall: scenery, behind everything
      var stand = pix(1, 9, ["...#.....#...", "...#.....#...", "...#######...", "...#######...", "...#..#..#...", "...#######...", "...#######...", "....#####....",
        "..#########..", "..#########..", ".###########.", ".###########.", ".###########.", "#############", "#############", "#############", "#############",
        "##.###.###.##", "#...#...#...#"], { "#": "zct4" }) + R(7, 28, 1, 8, "zct4") + R(4, 36, 7, 1, "zct4");
      function glass(x, y, straw) { return R(x, y, 3, 7, "zct7") + R(x, y + 1, 3, 6, "gd") + (straw ? R(x + 2, y - 3, 1, 4, "r") : ""); }
      function tray(x, top, full) { return R(x, top, 11, 1, "k") + R(x, top - 1, 1, 1, "k") + R(x + 10, top - 1, 1, 1, "k") + (full ? glass(x + 3, top - 7, true) : ""); }
      var foot = R(2, 31, 2, 6, "o") + R(1, 31, 1, 6, "m"), hand = R(27, 36, 3, 1, "sk");
      function face(y, look, mouth) { return alexHead(HX, y) + alexEyes(HX, y, look) + (mouth || alexMouth(HX, y)); }
      function strain(y) { return R(HX + 6, y + 7, 3, 2, "e"); }
      // the top of a push-up (a plank, feet to shoulders, on straight arms) and the bottom (flat, a square off the floor, the elbow bent)
      function up(look, mouth, arm) {
        return foot + R(4, 31, 4, 4, TR) + R(8, 29, 4, 4, TR) + R(12, 27, 5, 4, TR) + R(17, 26, 3, 5, TOP) + R(20, 24, 4, 6, TOP) + R(24, 22, 7, 7, TOP) +
          (arm || R(27, 25, 2, 11, "sk")) + hand + face(18, look, mouth);
      }
      function down(look, mouth) {
        return foot + R(4, 31, 13, 4, TR) + R(17, 30, 7, 6, TOP) + R(24, 29, 7, 7, TOP) + R(22, 31, 5, 2, "sk") + R(27, 31, 2, 5, "sk") + hand + face(25, look, mouth);
      }
      // the crab, dressed, at column x. His eyes sit two rows higher than usual to make room for the moustache; l: the arm on Alex's side
      function butler(x, look, l) {
        var y = cy, eye = look === "happy" ? shift(eyes(x, y, "happy") + blush(x, y), 0, -2) : gaze(x, y, look ? look[0] : 0, (look ? look[1] : 0) - 2);
        return legsN(x, y, 4) + R(x + 5, y + 13, 5, 1, C) + R(x + 6, y + 14, 3, 1, C) + R(x + 7, y + 15, 1, 1, C) + R(x + 13, y + 13, 5, 1, C) + R(x + 14, y + 14, 3, 1, C) + R(x + 15, y + 15, 1, 1, C) +
          shell(x, y) + eye + R(x + 8, y + 5, 3, 1, "pw") + R(x + 12, y + 5, 3, 1, "pw") + R(x + 7, y + 6, 2, 1, "pw") + R(x + 14, y + 6, 2, 1, "pw") +
          R(x, y + 9, 23, 4, C) + R(x + 7, y + 9, 9, 4, "pw") + pix(x + 9, y + 9, ["##.##", "#####", "##.##"], { "#": C }) +
          R(x + 16, y + 10, 7, 2, "o") + R(x + 19, y + 10, 4, 5, "pw") + R(x + 19, y + 13, 4, 1, "cu") + arm(-1, x, y, l);
      }
      var sweat = R(40, 19, 1, 2, "b") + R(25, 16, 1, 2, "b") + R(41, 24, 1, 2, "b");
      return { w: 68, h: 38, label: "In a cave with bats, Alex does push-ups while the crab, dressed as a butler, sets a tray with a tall drink on his back and then holds the glass for him to drink", html:
        cave + bat(7) + bat(26) + flier + stand +
        st("zcta", 1, up("r") + butler(cx, 0, [[0, 7, 2, 1], [1, -3, 1, 10]]) + tray(cx - 7, 16, true)) +
        st("zcta", 2, down("f", strain(25)) + tray(18, 28, true) + butler(cx - 3, [-1, 1], [[0, 2, 14, 1], [13, 3, 1, 4]])) +
        st("zcta", 3, up("f") + tray(18, 21, true) + butler(cx, 0, "down")) +
        st("zcta", 4, down("f", strain(25)) + tray(18, 28, true) + butler(cx, 0, "down")) +
        st("zcta", 5, up("f", strain(18), frames(R(27, 25, 2, 11, "sk"), R(27, 25, 2, 4, "sk") + R(26, 29, 2, 4, "sk") + R(27, 33, 2, 3, "sk"))) + sweat + tray(18, 21, true) +
          butler(cx, [-1, 0], "down")) +
        st("zcta", 6, up("r", R(HX + 8, 26, 1, 1, "e")) + tray(18, 21) + butler(cx, "happy", [[0, 7, 2, 1], [1, 8, 1, 2]]) +
          glass(40, 27) + R(36, 26, 5, 1, "r")) };
    },
    /* chef Claude flips an egg. The crab, in a chef's hat, has a pan over the flame; he snaps it up and the egg
       sails clean over the plate Alex is holding out and lands on his head. Nobody moves. Then it slides down
       onto the plate and Alex eats it with his fork, two bites, while the chef hops. */
    duoChefFlip: function () {
      var cx = 3, cy = 20, ax = 51, ay = 1, SX = 29, EK = { W: "pw", Y: "tm" };
      var stove = R(SX, 28, 10, 9, "dz") + R(SX, 27, 10, 1, "dz3") + R(SX + 2, 31, 6, 5, "dz2") + R(SX + 3, 32, 4, 1, "gt") +
        R(SX + 2, 29, 1, 1, "r") + R(SX + 5, 29, 1, 1, "gt") + R(SX + 7, 29, 1, 1, "gt");
      var flame = frames(
        R(SX + 2, 26, 6, 1, "r") + R(SX + 3, 26, 4, 1, "y") + R(SX + 3, 25, 1, 1, "r") + R(SX + 5, 25, 1, 1, "r") + R(SX + 7, 25, 1, 1, "r"),
        R(SX + 2, 26, 6, 1, "r") + R(SX + 3, 26, 4, 1, "y") + R(SX + 2, 25, 1, 1, "r") + R(SX + 4, 25, 1, 1, "r") + R(SX + 6, 25, 1, 1, "r"));
      var HAT = ["..#######..", ".#########.", "###########", "###########", ".#########.", "..#######..", "..#######..", "..#######.."];
      function egg(x, y, flip) { return pix(x, y, flip ? ["WWWWWWW", "WWYYYWW", ".WYYYW."] : [".WYYYW.", "WWYYYWW", "WWWWWWW"], EK); }
      function dots(list) { return list.map(function (d) { return R(d[0], d[1], 1, 1, "gt"); }).join(""); }
      function pan(up, full) {                             // up: rows above its place over the flame. Ten across, three deep, a handle to his claw
        var y = 22 - up;
        return (full ? pix(SX + 1, y - 2, [".WYYYW.", "WWYYYWW"], EK) : "") + R(SX - 3, y, 13, 1, "gt") + R(SX + 1, y + 1, 8, 1, "dz3") + R(SX + 2, y + 2, 6, 1, "dz3");
      }
      function bot(face, up, full, l, hop) {               // up: how far he has snapped the pan up; hop: how far he is off the floor
        var y = cy - (hop || 0);
        return legsN(cx, y, 4) + shell(cx, y) + face(y) + pix(cx + 6, y - 8, HAT, { "#": "pw" }) + R(cx + 8, y - 3, 7, 1, "gt") +
          arm(-1, cx, y, l || "down") + arm(1, cx, y, [[0, 7, 2, 1], [1, 3 - up, 1, 4 + up]]) + pan(up + (hop || 0), full);
      }
      function look(dy, h) { return function (y) { return gaze(cx, y, 2, dy, h); }; }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      var bib = R(ax + 5, ay + 11, 5, 2, "pw") + R(ax + 6, ay + 13, 3, 1, "pw") + R(ax + 7, ay + 14, 1, 1, "pw");
      function plate(up) {                                 // held out to the crab's side on his left hand
        var y = ay + 14 - up;
        return R(ax - 11, y, 9, 1, "pw") + R(ax - 9, y + 1, 4, 1, "gt") + alexArm(-1, ax, ay, [[15, 14 - up, 2, 2], [17, 15 - up, 3, 2]]);
      }
      var fork = R(ax + 15, ay + 8, 1, 5, "k") + R(ax + 14, ay + 7, 3, 1, "k") + R(ax + 14, ay + 5, 1, 2, "k") + R(ax + 16, ay + 5, 1, 2, "k");
      var forkUp = alexArm(1, ax, ay, [[13, 15, 2, 4], [15, 13, 2, 6]]) + fork;
      var open = R(ax + 6, ay + 8, 3, 2, "e"), shut = R(ax + 4, ay + 6, 2, 1, "e") + R(ax + 9, ay + 6, 2, 1, "e");
      // on his head it has flopped: the white hangs over his hair on both sides and drips, the yolk sits on top
      var onHead = R(ax + 4, 0, 7, 1, "pw") + R(ax + 2, 1, 11, 1, "pw") + R(ax + 1, 2, 4, 1, "pw") + R(ax + 10, 2, 4, 1, "pw") + R(ax + 1, 3, 2, 1, "pw") + R(ax + 12, 3, 2, 1, "pw") +
        R(ax + 2, 4, 1, 1, "pw") + R(ax + 12, 4, 1, 2, "pw") + R(ax + 6, 0, 3, 2, "tm") + R(ax + 6, 0, 1, 1, "fl");
      var LEFT = [[".WYYY", "WWYYY", "WWWWW"], [".W", "WWY", "WWW"]];
      function bite(n) {                                   // the fork at his mouth with a piece on it; n: 1 the first forkful, 2 the second
        return bot(glad, 0, false) + plate(0) + pix(ax - 10, ay + 11, LEFT[n - 1], EK) + alexEyes(ax, ay, "f") + open +
          alexArm(1, ax, ay, [[14, 10, 2, 5], [13, 8, 2, 2]]) + R(ax + 11, ay + 8, 2, 1, "k") + R(ax + 9, ay + 7, 2, 2, "pw");
      }
      function chew(n) {
        return bot(glad, 0, false, [[0, 7, 3, 1], [2, 4, 1, 3]], 3) + plate(0) + pix(ax - 10, ay + 11, LEFT[n - 1], EK) + shut + alexMouth(ax, ay, true) + R(ax + 10, ay + 7, 1, 2, "sk2") + forkUp;
      }
      return { w: 68, h: 38, label: "The crab, in a chef's hat, flips a fried egg out of his pan; it lands on Alex's head, slides onto his plate, and he eats it", html:
        duoFloor() + stove + flame + alexBody(ax, ay) + bib +
        st("zcfa", 1, bot(look(0), 0, true) + alexEyes(ax, ay, "l") + alexMouth(ax, ay, true) + plate(0) + forkUp) +
        st("zcfa", 2, bot(look(-1), 4, false) + egg(33, 8) + dots([[33, 15], [34, 12]]) + alexEyes(ax, ay, "l") + alexMouth(ax, ay, true) + plate(0) + forkUp) +
        st("zcfa", 3, bot(look(-1), 0, false) + egg(42, 1, true) + dots([[35, 9], [37, 6], [40, 4]]) + alexEyes(ax, ay, "l") + open + plate(4) + forkUp) +
        st("zcfa", 4, bot(look(-1, 4), 0, false) + R(cx + 19, cy - 5, 1, 2, "b") + onHead + alexEyes(ax, ay, "f") + R(ax + 6, ay + 8, 3, 1, "mo") + plate(0) + forkUp) +
        st("zcfa", 5, bot(glad, 0, false) + plate(0) + egg(ax - 10, ay + 11) + dots([[ax, ay + 4], [ax - 3, ay + 8]]) + alexEyes(ax, ay, "l") + alexMouth(ax, ay, true) + forkUp + star(ax - 15, ay + 6)) +
        st("zcfa", 6, bite(1)) + st("zcfa", 7, chew(1)) + st("zcfa", 8, bite(2)) + st("zcfa", 9, chew(2)) };
    },
    /* the computer freezes. The crab is the computer: he stands on a desk with the keyboard in front of him, and Alex
       types the day's numbers in, the crab's eyes going from side to side with the keys. A last key from on high, and
       the crab's eyes go flat and three dots start up in a box over his head. Alex folds his arms; taps the key again and
       leans in; then thumps him on the top with a flat hand, and he is back, wide-eyed, with a green tick. */
    duoCrabComputer: function () {
      var ax = 10, ay = 1, cx = 34, cy = 8, D = 26, KX = 27, i;
      var desk = R(D, 25, 36, 2, "wd") + R(D + 1, 27, 2, 10, "wd2") + R(D + 22, 27, 13, 10, "wd2") + R(D + 23, 28, 11, 3, "wd") + R(D + 23, 32, 11, 4, "wd") +
        R(D + 27, 29, 3, 1, "wd2") + R(D + 27, 33, 3, 1, "wd2");
      var keys = R(KX, 22, 15, 3, "dz3") + R(KX + 4, 24, 7, 1, "gt2");
      for (i = 0; i < 7; i++) keys += R(KX + 1 + 2 * i, 22, 1, 1, "gt2") + (i < 6 ? R(KX + 2 + 2 * i, 23, 1, 1, "gt2") : "");
      var TICK = ["......##", ".....##.", "##..##..", ".####...", "..##...."];
      function panel(inner) { return R(cx + 7, 0, 14, 7, "k") + R(cx + 8, 1, 12, 5, "w") + inner; }   // what he has to say, in a box over his head: a green tick on his orange top read as a leaf
      var tick = panel(pix(cx + 10, 1, TICK, { "#": "gd" }));
      function dots(n) { for (var s = "", k = 0; k < n; k++) s += R(cx + 9 + 4 * k, 3, 2, 2, "k"); return panel(s); }
      function bot(dy, face, pose) { var y = cy + dy; return legsN(cx, y, 4 - dy) + shell(cx, y) + face(y) + arms(cx, y, pose) + keys; }
      function at(dx, dy, h) { return function (y) { return gaze(cx, y, dx, dy, h); }; }
      function flat(y) { return eyes(cx, y, "closed"); }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      function man(lean, look, mouth, r, l) {              // leaning, everything above his legs is three squares nearer the crab and one lower
        var x = ax + (lean ? 3 : 0), y = ay + (lean ? 1 : 0);
        return alexLegs(ax, ay) + alexHead(x, y) + alexTorso(x, y, "tee") + alexEyes(x, y, look) + mouth(x, y) + alexArm(-1, x, y, l || "down") + r(x, y);
      }
      function hand(pose) { return function (x, y) { return alexArm(1, x, y, pose); }; }
      function calm(x, y) { return alexMouth(x, y); }
      function grin(x, y) { return alexMouth(x, y, true); }
      function hmm(x, y) { return R(x + 6, y + 8, 2, 1, "mo"); }
      var dn = [[13, 15, 2, 3], [15, 17, 2, 2], [17, 19, 2, 3]], up = [[13, 15, 2, 3], [15, 16, 2, 2], [17, 16, 2, 3]];     // a finger on the keys, and off them
      function typing(x, y) { return frames(alexArm(1, x, y, dn), alexArm(1, x, y, up)); }
      var high = [[15, 12, 2, 2], [17, 9, 2, 3], [18, 5, 2, 4], [19, 3, 1, 2]];
      var thump = [[15, 12, 2, 2], [17, 10, 2, 2], [19, 8, 2, 2], [21, 7, 3, 2], [24, 6, 5, 2]], lifted = [[15, 12, 2, 2], [17, 10, 2, 2], [19, 7, 2, 3], [21, 5, 3, 3], [24, 3, 5, 2]];
      function folded(x, y) {                              // his arms folded across his chest
        return R(x, y + 15, 2, 4, "sk") + R(x + 13, y + 15, 2, 4, "sk") + R(x + 2, y + 17, 11, 2, "sk") + R(x + 7, y + 17, 1, 2, "sk2") + R(x + 3, y + 16, 2, 1, "sk") + R(x + 10, y + 16, 2, 1, "sk");
      }
      var bang = R(cx - 1, 4, 1, 2, "y") + R(cx + 3, 2, 1, 3, "y") + R(cx + 8, 4, 1, 2, "y") + R(cx - 3, 7, 2, 1, "y");
      return { w: 68, h: 38, label: "Alex types his numbers into the crab, who stands on a desk behind a keyboard as the computer; the crab freezes, Alex thumps him on the top, and he comes back with a green tick", html:
        duoFloor() + desk +
        st("zcca", 1, frames(bot(0, at(-1, 1), "low"), bot(0, at(1, 0), "low")) + man(false, "r", calm, typing)) +
        st("zcca", 2, bot(0, at(-1, 0), "low") + man(false, "r", calm, hand(high))) +
        st("zcca", 3, bot(0, flat, "low") + frames(dots(1), dots(3)) + alexBody(ax, ay) + alexEyes(ax, ay, "r") + hmm(ax, ay) + folded(ax, ay)) +
        st("zcca", 4, bot(0, flat, "low") + frames(dots(2), dots(3)) + man(true, "r", hmm, typing)) +
        st("zcca", 5, bot(1, flat, "out") + man(false, "r", hmm, hand(thump)) + bang) +
        st("zcca", 6, bot(0, at(0, 0, 4), "high") + tick + man(false, "r", grin, hand(lifted))) +
        st("zcca", 7, bot(0, glad, "high") + tick + man(false, "r", grin, typing)) };
    },
    /* the coach gets the cup. Alex holds a gold cup up by its handle, then stands it on the crab's flat head and
       lets go. The crab, very proud, marches on the spot; the cup rocks, tips over towards Alex, and he stops it
       with one finger. Then they pose: his hand on the cup, the crab beaming under it. */
    duoCupHat: function () {
      var cx = 8, cy = 20, ax = 35, ay = 1, CX = cx + 6, KEY = { G: "tm", H: "pw", B: "wd2" };
      var CUP = ["..GGGGGGG..", "GGGHGGGGGGG", "G.GHGGGGG.G", "G.GHGGGGG.G", ".GGGGGGGGG.", "...GGGGG...", "....GGG....",
        ".....G.....", ".....G.....", "...GGGGG...", "..BBBBBBB..", "..BBBBBBB..", ".BBBBBBBBB."];
      var ROCK = ["...GGGG.....", ".GGGHGGGGG..", ".G.GHGGGGGGG", ".G.GHGGGGG.G", "..GGGGGGGG.G", "...GGGGGGGG.", "....GGGG....",
        ".....G......", ".....G......", "...GGGG.....", ".BBBBBGG....", "BBBBBBBB....", ".BBBBBBBB...", "......BBB..."];
      var TIP = ["....GGGG......", "....G.GHGG....", "...G.GHGGGGG..", "....GGHGGGGGG.", ".....GGGGGGGGG", ".....GGGGGGG.G", ".....GGGGGG.G.", "......GGGG.G..",
        "...G..G.......", ".BBBGG........", "BBBBBBGG......", ".BBBBBBB......", "...BBBBB......", ".....BBB......", ".......B......"];
      // the cup, eleven across and thirteen tall, its top-left at (x, y). how: 0 upright · 1 rocked to the right, one edge of its base off the crab · -1 to the left · 2 going over to the right
      function cup(x, y, how) {
        if (how === 2) return pix(x + 2, y - 2, TIP, KEY);
        if (how === 1) return pix(x + 1, y - 1, ROCK, KEY);
        if (how === -1) return pix(x - 2, y - 1, ROCK.map(function (r) { return r.split("").reverse().join(""); }), KEY);
        return pix(x, y, CUP, KEY);
      }
      function man(look, mouth, l, r) { return alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      function bot(y, n, face, l, r) { return legsN(cx, y, n) + shell(cx, y) + face + arm(-1, cx, y, l) + arm(1, cx, y, r || l); }
      function march(n) {                                  // one pair of legs up, then the other; he bobs a row with it
        var y = cy - n;
        return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, y + 13, 2, (i % 2 === n ? 2 : 4) + n, "o"); }).join("") +
          shell(cx, y) + eyes(cx, y, "happy") + blush(cx, y) + arm(-1, cx, y, n ? "pumpUp" : "pumpDn") + arm(1, cx, y, n ? "pumpDn" : "pumpUp");
      }
      var grin = alexMouth(ax, ay, true), gasp = R(ax + 6, ay + 8, 3, 2, "e");
      var hoist = [[15, 2, 2, 12]];                                                   // straight up beside his head, the cup's handle in his fist
      var reach = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 10, 2, 2], [21, 9, 2, 2], [23, 7, 2, 3]];   // out to the cup on the crab's head
      var finger = [[15, 12, 2, 2], [16, 9, 2, 4], [18, 9, 2, 1]];                     // one finger against the handle
      var stiff = [[0, 7, 3, 1]], rolled = gaze(cx, cy, 0, -2), glad = eyes(cx, cy, "happy") + blush(cx, cy);
      return { w: 68, h: 38, label: "Alex stands his gold cup on the crab's head; the crab marches proudly, the cup tips, and Alex steadies it with one finger", html:
        duoFloor() + alexBody(ax, ay) +
        st("zcha", 1, man("r", grin, "hip", hoist) + cup(ax + 17, 1) + frames(
          bot(cy, 4, gaze(cx, cy, 2, -1), "up") + star(64, 1, "pw"),
          bot(cy - 2, 4, gaze(cx, cy - 2, 2, -1), "up") + star(64, 10, "pw"))) +
        st("zcha", 2, man("l", grin, reach, "down") + cup(CX, 7) + bot(cy, 4, rolled, "down")) +
        st("zcha", 3, man("l", grin, "down", "hip") + cup(CX, 7) + bot(cy, 4, rolled, stiff)) +
        st("zcha", 4, man("l", grin, "down", "hip") + frames(march(0) + cup(CX, 7, -1), march(1) + cup(CX, 6, 1))) +
        st("zcha", 5, man("l", gasp, finger, "down") + cup(CX, 7, 2) + bot(cy, 4, gaze(cx, cy, 1, -1, 4), stiff)) +
        st("zcha", 6, man("f", grin, reach, "hip") + cup(CX, 7) + bot(cy, 4, glad, "hip") + frames(star(5, 9, "pw") + star(27, 2, "pw"), star(7, 4, "pw") + star(29, 4, "pw"))) };
    },
    /* up before the coach. It is not light yet and Alex is ready for his walk, but the crab is still asleep on his
       feet in a floppy striped nightcap, a bubble at his nose. Alex gives him a prod: nothing. So he takes him by the
       arm and walks off with him, into the sunrise: the sun comes up ahead of them, the sky goes from plum to rose to
       day, and the crab shuffles along behind with his eyes shut and the bubble growing. When the sun is clear of
       the ground the bubble bursts, his eyes snap open, and then the nightcap is in the air and he is marching. The
       sky is a panel behind them, so that it can turn from night to morning. */
    duoDawnTow: function () {
      var ay = 1, F = 20, cx = 8, ax = 37, SX = 60;         // SX: the sun's middle column
      var stars = [[3, 4], [23, 2], [28, 6], [31, 13], [53, 4], [63, 9], [56, 15], [50, 20]].map(function (p) { return R(p[0], p[1], 1, 1, "pw"); }).join("");
      function sky(n) { return R(0, 0, 68, 37, "zdt" + n) + (n === 1 ? stars : ""); }
      function sun(top) {                                  // the disc, fifteen across, as much of it as is over the floor line; top: its top row
        var s = "", k, a;
        for (k = -7; k <= 7 && top + 7 + k < 37; k++) { a = Math.floor(Math.sqrt(56 - k * k)); s += R(SX - a, top + 7 + k, 2 * a + 1, 1, "tm"); }
        return s;
      }
      function rays(k) { return k ? R(SX, 9, 1, 4, "tm") + R(SX - 7, 11, 1, 3, "tm") + R(SX + 7, 11, 1, 3, "tm") : R(SX, 11, 1, 2, "tm") + R(SX - 6, 13, 1, 2, "tm") + R(SX + 6, 13, 1, 2, "tm"); }
      // the nightcap on a crab whose top-left square is (x, y): a white brim, and a striped cone that flops over to the left, a bobble hanging off its end
      function cap(x, y) {
        return R(x + 4, y - 2, 15, 2, "pw") + R(x + 4, y - 3, 14, 1, "b") + R(x + 3, y - 4, 14, 1, "b") + R(x + 2, y - 5, 13, 1, "pw") + R(x + 1, y - 6, 12, 1, "pw") +
          R(x, y - 7, 11, 1, "b") + R(x - 2, y - 8, 10, 1, "b") + R(x - 3, y - 9, 8, 1, "pw") + R(x - 4, y - 10, 5, 1, "pw") + R(x - 6, y - 10, 2, 4, "b") + R(x - 7, y - 6, 4, 3, "pw");
      }
      function snore(n) {                                 // at his nose: n squares across (0: none)
        var x = cx + 12 - (n >> 1) - 1, y = F + 7;
        return n ? R(x + 1, y, n - 2, n, "zdt4") + R(x, y + 1, n, n - 2, "zdt4") + R(x + 1, y + 1, 1, n > 4 ? 2 : 1, "pw") : "";
      }
      var pop = [[0, -5, 1, 2], [0, 4, 1, 2], [-5, 0, 2, 1], [4, 0, 2, 1], [-3, -3, 1, 1], [3, -3, 1, 1], [-3, 3, 1, 1], [3, 3, 1, 1]].map(function (p) { return R(cx + 11 + p[0], F + 10 + p[1], p[2], p[3], "pw"); }).join("");   // the bubble, burst: a ring where it was
      function shuffle(n) { return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, F + 13, 2, i % 2 === n ? 3 : 4, "o"); }).join(""); }   // n: which pair of legs is off the floor (2: neither)
      var shut = eyes(cx, F, "closed"), held = [[0, 6, 5, 1]];                                    // his near arm, out straight in Alex's fist
      function towed(n, b) { return shuffle(n) + shell(cx, F) + shut + cap(cx, F) + arm(-1, cx, F, "down") + arm(1, cx, F, held) + snore(b) + (n ? R(cx - 4, 36, 2, 1, "gt") + R(cx - 6, 35, 1, 1, "gt") : R(cx - 6, 36, 2, 1, "gt") + R(cx - 3, 35, 1, 1, "gt")); }
      function stride(n) {                                 // n: which foot is off the floor (0 his right, the reader's left)
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + up, ay + 24, 4, 8, "pa") + R(ax + up - 1, ay + 32, 5, 1, "o") + R(ax + up - 1, ay + 33, 5, 1, "m") +
          R(ax + dn, ay + 24, 4, 10, "pa") + R(ax + dn - 1, ay + 34, 5, 1, "o") + R(ax + dn - 1, ay + 35, 5, 1, "m");
      }
      function top(look, grin) { return alexHead(ax, ay) + alexTorso(ax, ay, "tee") + alexEyes(ax, ay, look) + alexMouth(ax, ay, grin); }
      var TOW = [[13, 15, 2, 4], [15, 18, 2, 4], [17, 21, 2, 6]], PROD = [[15, 13, 2, 2], [17, 15, 2, 2], [19, 17, 2, 2]];   // his arm back and down to the crab's; and out to the crab's top
      function tow(n, b) { return towed(n, b) + stride(n) + alexArm(-1, ax, ay, TOW) + alexArm(1, ax, ay, n ? "down" : "swing"); }
      return { w: 68, h: 38, label: "Before sunrise Alex takes the crab, asleep on his feet in a nightcap, by the arm and walks him along until the sun comes up and wakes him", html:
        duoFloor() +
        st("zdta", 1, sky(1) + top("l") + alexLegs(ax, ay) + alexArm(1, ax, ay, "hip") + legs(cx, F) + shell(cx, F) + shut + cap(cx, F) + arms(cx, F, "down") + frames(
          snore(4) + alexArm(-1, ax, ay, PROD) + R(cx + 25, F - 5, 1, 2, "pw") + R(cx + 27, F - 3, 2, 1, "pw"),
          snore(6) + alexArm(-1, ax, ay, "rip"))) +
        st("zdta", 2, sky(1) + sun(35) + top("r") + frames(tow(0, 6), tow(1, 4))) +
        st("zdta", 3, sky(2) + sun(31) + top("r", true) + frames(tow(1, 6), tow(0, 4))) +
        st("zdta", 4, sky(2) + sun(26) + top("r", true) + frames(tow(0, 8), tow(1, 8))) +
        st("zdta", 5, sky(3) + sun(15) + rays(0) + top("l", true) + alexLegs(ax, ay) + alexArm(-1, ax, ay, TOW) + alexArm(1, ax, ay, "down") +
          shuffle(2) + shell(cx, F) + gaze(cx, F, 0, -1, 5) + cap(cx, F - 2) + arm(-1, cx, F, "out") + arm(1, cx, F, held) + pop) +
        st("zdta", 6, sky(3) + sun(15) + top("l", true) + alexLegs(ax, ay) + alexArm(-1, ax, ay, "hip") + alexArm(1, ax, ay, "hip") + shell(cx, F) + eyes(cx, F, "happy") + blush(cx, F) +
          R(cx + 6, F - 5, 1, 3, "pw") + R(cx + 11, F - 4, 1, 3, "pw") + R(cx + 16, F - 5, 1, 3, "pw") + frames(
            rays(1) + shuffle(0) + arm(-1, cx, F, "pumpUp") + arm(1, cx, F, "pumpDn") + cap(cx, F - 7),
            rays(0) + shuffle(1) + arm(-1, cx, F, "pumpDn") + arm(1, cx, F, "pumpUp") + cap(cx, F - 8))) };
    },
    /* he is the filing system. Alex goes to the filing cabinet for a sheet, and whichever drawer he pulls open the
       crab is already in it, holding the sheet out: the top one, then the middle one. He stands there with two
       sheets and scratches his head, and the bottom drawer comes open by itself with a third. An open drawer is its
       front dropped three rows and a square wider each side, with the dark inside showing at its ends. */
    duoFileDrawer: function () {
      var CX = 2, cx = 5, ax = 41, ay = 1, TOPS = [8, 17, 26], SX = 33;
      var LINE = [".......", ".r.....", ".r.r...", "..rr...", "..r.r..", "....rr.", ".....r.", "......."];
      function sheet(x, y) { return R(x, y, 7, 8, "pw") + pix(x, y, LINE, { r: "r" }); }
      function back(x, y, cls) { return R(x, y, 7, 8, cls || "zfd1"); }                         // a sheet behind another: its chart does not show
      function front(x, y, w) { return R(x, y, w, 8, "gt") + R(x + ((w - 5) >> 1), y + 1, 5, 2, "pw") + R(x + ((w - 9) >> 1), y + 4, 9, 2, "dz2"); }
      var body = R(CX, 6, 29, 29, "dz3") + R(CX, 6, 29, 1, "gt") + R(CX + 1, 35, 27, 2, "dz");
      function cab(k, face, wave) {                        // k: which drawer is open (0 the top one), or -1; the crab is in it up to his eyes, and further out to wave
        var s = body, i, T, cy;
        for (i = 0; i < 3; i++) if (i !== k) s += front(CX + 2, TOPS[i], 25);
        if (k < 0) return s;
        T = TOPS[k]; cy = T - (wave ? 8 : 6);
        return s + R(CX + 1, T, 27, 3, "dz2") + shell(cx, cy) + face(cy) + front(CX + 1, T + 3, 27) + R(CX + 1, T + 3, 27, 1, "gt2") +
          (wave ? wave(cy) : arm(1, cx, cy, [[0, 7, 5, 1]]) + sheet(SX, T - 3));
      }
      function at(dx, dy) { return function (cy) { return gaze(cx, cy, dx, dy); }; }
      function glad(cy) { return eyes(cx, cy, "happy") + blush(cx, cy); }
      function wave(cy) { return arm(-1, cx, cy, "out") + frames(arm(1, cx, cy, "up"), arm(1, cx, cy, "vee")); }
      // Alex: his legs stay where they are; leaning, the rest of him is three squares nearer the cabinet and one lower
      function man(lean, look, mouth, l, r, held) {
        var x = ax - (lean ? 3 : 0), y = ay + (lean ? 1 : 0);
        return alexLegs(ax, ay) + alexHead(x, y) + alexTorso(x, y, "tee") + look(x, y) + mouth(x, y) + alexArm(-1, x, y, l) + (held || "") + alexArm(1, x, y, r);
      }
      function look(d) { return function (x, y) { return d === "d" ? R(x + 4, y + 6, 1, 2, "e") + R(x + 8, y + 6, 1, 2, "e") : alexEyes(x, y, d); }; }
      function calm(x, y) { return alexMouth(x, y); }
      function grin(x, y) { return alexMouth(x, y, true); }
      function oh(x, y) { return R(x + 6, y + 7, 3, 2, "e"); }
      function hmm(x, y) { return R(x + 6, y + 8, 2, 1, "mo"); }
      var reachTop = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 10, 2, 2], [21, 10, 2, 2], [23, 9, 4, 3]];
      var reachMid = [[15, 13, 2, 2], [17, 14, 2, 2], [19, 15, 2, 2], [21, 16, 2, 2], [23, 17, 4, 3]];
      var takeTop = [[15, 12, 2, 2], [17, 10, 2, 3]], takeMid = [[15, 13, 2, 3], [17, 15, 2, 3]];
      var scratchA = [[15, 12, 2, 2], [16, 6, 2, 6], [13, 3, 4, 3]], scratchB = [[15, 12, 2, 2], [16, 5, 2, 7], [12, 2, 5, 3]];
      var carry = [[13, 15, 2, 5], [15, 18, 2, 2]], show = [[15, 12, 2, 2], [17, 10, 2, 3]];
      function pile(n, lean) {                             // the sheets he has so far, in his far hand
        var x = ax - (lean ? 3 : 0) + 16, y = ay + (lean ? 1 : 0) + 11;
        return (n > 1 ? back(x + 2, y - 2) : "") + sheet(x, y);
      }
      var fan = back(ax + 20, ay + 1, "pw") + back(ax + 18, ay + 3) + sheet(ax + 16, ay + 5);
      return { w: 68, h: 38, label: "Alex opens a filing cabinet drawer by drawer, and the crab is in every one of them, holding out the sheet he wants", html:
        duoFloor() +
        st("zfda", 1, cab(-1) + man(true, look("l"), calm, reachTop, "down")) +
        st("zfda", 2, cab(0, at(1, 0)) + man(false, look("l"), oh, takeTop, "down")) +
        st("zfda", 3, cab(-1) + man(true, look("l"), calm, reachMid, carry, pile(1, true))) +
        st("zfda", 4, cab(1, at(1, 0)) + man(false, look("l"), hmm, takeMid, carry, pile(1))) +
        st("zfda", 5, cab(-1) + alexLegs(ax, ay) + alexHead(ax, ay) + alexTorso(ax, ay, "tee") + alexEyes(ax, ay, "l") + hmm(ax, ay) + pile(2) + alexArm(1, ax, ay, carry) +
          frames(alexArm(-1, ax, ay, scratchA), alexArm(-1, ax, ay, scratchB))) +
        st("zfda", 6, cab(2, at(1, -1)) + man(false, look("d"), oh, "down", carry, pile(2))) +
        st("zfda", 7, cab(2, glad, wave) + man(false, look("f"), grin, "hip", show, fan)) };
    },
    /* the midnight fridge guard. Night, a moon in the window: Alex, in a red robe, tiptoes up to the fridge, looks
       over his shoulder and pulls the door open. The crab is sitting inside, under the shelf with the cake on it,
       staring out. Alex's hair stands on end. The crab's eyes go left and right, a slow no; he holds out an apple
       instead; Alex takes it and goes off chewing, and a claw waves from the shut door. */
    duoFridgeGuard: function () {
      var FX = 38, cx = 40, cy = 22, RB = "zfg2", TR = "zfg3";                                   // the fridge is 27 wide and 34 tall; the crab sits in its lower half
      var win = R(0, 0, 9, 10, "gt") + R(1, 1, 7, 8, "zfg4") + R(0, 10, 9, 1, "dz3") + pix(2, 2, ["..##", ".##", "###", "###", ".##", "..##"], { "#": "tm" }) + R(6, 4, 1, 1, "pw") + R(2, 8, 1, 1, "pw");
      var fridge = R(FX, 3, 27, 8, "gt") + R(FX + 2, 5, 2, 4, "dz3") + R(FX + 23, 4, 1, 6, "gt2") + R(FX, 11, 27, 1, "dz3") + R(FX, 35, 27, 2, "dz3");   // the freezer door, which stays shut, and the base
      var shut = R(FX, 12, 27, 23, "gt") + R(FX + 2, 17, 2, 9, "dz3") + R(FX + 23, 13, 1, 21, "gt2");
      var cake = R(44, 20, 11, 1, "gt") + R(47, 15, 7, 1, "mg") + R(45, 16, 9, 1, "mg") + R(45, 17, 9, 1, "fl") + R(45, 18, 9, 1, "mg") + R(45, 19, 9, 1, "fl") + R(50, 13, 2, 2, "r");
      function open(face, more) {                          // the door swung right round to the far edge, the light on, the crab where the food should be
        return R(FX, 12, 27, 23, "gt") + R(FX + 1, 13, 25, 22, "zfg1") + R(FX + 1, 21, 25, 1, "gt") + cake + R(FX + 27, 12, 3, 23, "gt") + R(FX + 27, 12, 1, 23, "dz3") +
          shell(cx, cy) + face + (more || "");
      }
      var APPLE = ["...S.", ".GG.G", "GGGGG", "GGGGG", ".GGG."], BIT = ["...S.", "..G.G", ".FGGG", "FFGGG", ".GGG."], AK = { G: "gd", S: "wd2", F: "fl" };
      // him in the robe: (x, y) is the top-left of his box; y is 1 when he stands, more when his knees give. up: which foot is off the floor (1 the reader's left, 2 the right)
      function man(x, y, up, face, l, r) {
        function leg(lx, off) {
          return off ? R(lx, y + 29, 4, 2, "sk") + R(lx - 1, y + 31, 5, 1, "bn") + R(lx - 1, y + 32, 5, 1, "m") : R(lx, y + 29, 4, 6 - y, "sk") + R(lx - 1, 35, 5, 1, "bn") + R(lx - 1, 36, 5, 1, "m");
        }
        return leg(x + 3, up === 1) + leg(x + 8, up === 2) + alexHead(x, y) +
          R(x + 2, y + 11, 11, 1, RB) + R(x, y + 12, 15, 3, RB) + R(x + 2, y + 15, 11, 3, RB) + R(x + 3, y + 18, 9, 4, RB) + R(x + 2, y + 22, 11, 7, RB) +
          R(x + 6, y + 11, 3, 1, "sk") + R(x + 7, y + 12, 1, 2, "sk") + R(x + 5, y + 11, 1, 2, TR) + R(x + 9, y + 11, 1, 2, TR) + R(x + 6, y + 13, 1, 2, TR) + R(x + 8, y + 13, 1, 2, TR) +
          R(x + 3, y + 20, 9, 1, TR) + R(x + 6, y + 21, 1, 3, TR) + R(x + 2, y + 28, 11, 1, TR) + face + alexArm(-1, x, y, l) + alexArm(1, x, y, r);
      }
      var down = [[13, 15, 2, 7, RB], [13, 22, 2, 2, "sk"]], paw = [[13, 15, 2, 2, RB], [15, 14, 2, 3, RB], [15, 12, 3, 2, "sk"]];        // a sleeve and a hand; paw: held up in front, creeping
      var reach = [[13, 15, 2, 2, RB], [15, 15, 2, 2, RB], [17, 16, 2, 2, RB], [19, 16, 2, 2, "sk"]];                                       // to the door handle
      var flung = [[15, 11, 2, 2, RB], [17, 9, 2, 2, RB], [18, 5, 2, 4, RB], [17, 3, 4, 2, "sk"]];                                          // both of these go up
      var hold = [[13, 15, 2, 3, RB], [15, 14, 2, 3, RB], [16, 12, 2, 2, "sk"]];                                                           // the apple, held up beside him
      function face(x, y, look, mouth) { return alexEyes(x, y, look) + (mouth || alexMouth(x, y)); }
      function frown(x, y) { return R(x + 6, y + 8, 3, 1, "mo") + R(x + 5, y + 9, 1, 1, "mo") + R(x + 9, y + 9, 1, 1, "mo"); }
      function shock(x, y) {
        return R(x + 4, y - 3, 1, 3, "hr") + R(x + 6, y - 3, 1, 3, "hr") + R(x + 8, y - 3, 1, 3, "hr") + R(x + 10, y - 3, 1, 3, "hr") +
          R(x + 4, y + 4, 2, 3, "pw") + R(x + 5, y + 5, 1, 1, "e") + R(x + 9, y + 4, 2, 3, "pw") + R(x + 10, y + 5, 1, 1, "e") + R(x + 6, y + 8, 3, 2, "e");
      }
      var stare = eyes(cx, cy), glad = eyes(cx, cy, "happy") + blush(cx, cy);
      var offer = arm(-1, cx, cy, [[0, 6, 5, 1]]) + pix(30, 25, APPLE, AK);                       // his claw out of the fridge, an apple on the end of it
      var A = 16, B = 12;                                  // where Alex stands when the door opens, and a step back from it
      return { w: 68, h: 38, label: "At night Alex, in a robe, tiptoes to the fridge and opens it: the crab is sitting inside, guarding the cake, and hands him an apple instead", html:
        duoFloor() + win + fridge +
        st("zfga", 1, shut + man(7, 1, 1, face(7, 1, "r"), paw, paw)) +
        st("zfga", 2, shut + man(14, 1, 2, face(14, 1, "r"), paw, paw)) +
        st("zfga", 3, shut + man(21, 1, 0, face(21, 1, "l"), down, reach)) +
        st("zfga", 4, open(stare) + man(A, 3, 0, shock(A, 3), flung, flung)) +
        st("zfga", 5, open(frames(gaze(cx, cy, -2, 0), gaze(cx, cy, 2, 0))) + man(B, 1, 0, face(B, 1, "r"), down, down)) +
        st("zfga", 6, open(gaze(cx, cy, -1, 0), offer) + man(B, 1, 0, R(B + 5, 7, 1, 2, "e") + R(B + 10, 7, 1, 2, "e") + frown(B, 1), down, down)) +
        st("zfga", 7, open(glad) + man(B, 1, 0, face(B, 1, "r", frown(B, 1)), down, hold) + pix(B + 15, 8, APPLE, AK)) +
        st("zfga", 8, shut + frames(R(FX - 5, 28, 5, 2, "o") + R(FX - 6, 24, 2, 4, "o"), R(FX - 5, 28, 5, 2, "o") + R(FX - 7, 25, 2, 3, "o")) +
          man(9, 1, 1, alexEyes(9, 1, "l") + frames(alexMouth(9, 1), R(9 + 6, 9, 2, 1, "mo") + R(9 + 10, 8, 1, 2, "sk2")), down, hold) + pix(9 + 15, 8, BIT, AK)) };
    },
    /* keeping up. Out walking, Alex in his headphones strides ahead and the crab, in a coach's sweatband, cannot keep
       up on his short legs. So he jumps, gets both claws on the back of Alex's belt, and is flown along behind him
       like a kite, his legs and the sweatband's two tails streaming. When Alex stops he lands on his back with his legs in
       the air; then he is up and pointing the way, as if that had been the plan. */
    duoHangOn: function () {
      var ay = 1, F = 20, AX = 46;
      function cans(x) { return R(x + 3, ay - 1, 9, 1, "k") + R(x + 2, ay, 1, 3, "k") + R(x + 12, ay, 1, 3, "k") + R(x + 1, ay + 3, 2, 5, "t") + R(x + 12, ay + 3, 2, 5, "t"); }
      var belt = R(AX + 3, ay + 22, 9, 1, "wd2");
      function stride(x, n) {                              // n: which foot is off the floor (0 his right, the reader's left)
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(x + 3, ay + 22, 9, 2, "pa") + R(x + up, ay + 24, 4, 8, "pa") + R(x + up - 1, ay + 32, 5, 1, "o") + R(x + up - 1, ay + 33, 5, 1, "m") +
          R(x + dn, ay + 24, 4, 10, "pa") + R(x + dn - 1, ay + 34, 5, 1, "o") + R(x + dn - 1, ay + 35, 5, 1, "m");
      }
      function top(x, look, grin) { return alexHead(x, ay) + alexTorso(x, ay, "tee") + cans(x) + alexEyes(x, ay, look) + alexMouth(x, ay, grin); }
      function march(x, n, look, grin) { return top(x, look, grin) + stride(x, n) + alexArm(-1, x, ay, n ? "swing" : "down") + alexArm(1, x, ay, n ? "down" : "swing"); }
      // the sweatband, its two tails hanging by his side, or streaming out behind him (k: which of two flutters)
      function band(x, y, k) {
        var s = R(x, y + 1, 23, 2, "r") + R(x - 1, y + 1, 1, 2, "r");
        if (k === undefined) return s + R(x - 2, y + 2, 1, 4, "r") + R(x - 3, y + 1, 1, 3, "r");
        return s + (k ? R(x - 5, y + 1, 4, 1, "r") + R(x - 9, y, 4, 1, "r") + R(x - 5, y + 3, 4, 1, "r") + R(x - 8, y + 2, 3, 1, "r")
          : R(x - 5, y, 4, 1, "r") + R(x - 9, y + 1, 4, 1, "r") + R(x - 5, y + 3, 4, 1, "r") + R(x - 8, y + 4, 3, 1, "r"));
      }
      function trot(x, n, face, l, r) {                    // on his feet; n: which pair of legs is off the floor (2: neither)
        return [x, x + 3, x + 18, x + 21].map(function (lx, i) { return R(lx, F + 13, 2, i % 2 === n ? 2 : 4, "o"); }).join("") + shell(x, F) + face + band(x, F) + arm(-1, x, F, l) + arm(1, x, F, r);
      }
      // off the floor behind Alex, his top on row y: both claws on the belt (one line, two squares thick), his legs swept back
      function kite(x, y, face, k) {
        return [x, x + 3, x + 18, x + 21].map(function (lx) { return R(lx, y + 13, 2, 1, "o") + R(lx - 1, y + 14, 2, 1, "o") + R(lx - 2, y + 15, 2, 1, "o") + R(lx - 3, y + 16, 2, 1, "o"); }).join("") +
          shell(x, y) + face + band(x, y, k) + thick2(x + 23, y + 8, AX + 1, ay + 21, "o") + R(AX + 2, ay + 20, 2, 4, "o");
      }
      function wind(y, k) { return R(1 + k * 2, y + 7, 5, 1, "gt") + R(3 - k * 2, y + 11, 4, 1, "gt") + R(0 + k * 2, y + 16, 5, 1, "gt"); }
      function dashes(k) { return [8, 20, 32].map(function (x) { return R(x - k * 6, 35, 5, 1, "dz"); }).join(""); }
      var glad = function (x, y) { return eyes(x, y, "happy") + blush(x, y); };
      // flat on his back where he fell: the same crab stood on his head, his legs in the air
      function over(kick) { return shift(flipV(kick + shell(X5, F) + R(X5 + 5, F + 5, 3, 1, "e") + R(X5 + 16, F + 5, 3, 1, "e") + band(X5, F), 28), 0, 1); }
      var X1 = 5, X3 = 21, X4 = 11, X5 = 18;
      return { w: 68, h: 38, label: "Out walking, the crab cannot keep up with Alex's long stride, so he grabs the back of Alex's belt and is flown along behind him like a kite", html:
        duoFloor() +
        st("zhoa", 1, frames(march(34, 0, "r") + trot(X1, 0, gaze(X1, F, 1, 0), "down", "down"), march(34, 1, "r") + trot(X1, 1, gaze(X1, F, 1, 0), "down", "down"))) +
        st("zhoa", 2, R(AX - 7, 14, 4, 1, "gt") + R(AX - 9, 20, 5, 1, "gt") + R(AX - 6, 27, 3, 1, "gt") + frames(
          march(AX, 0, "r", true) + trot(X1, 0, gaze(X1, F, 2, 0, 4), "out", "out") + R(X1 + 25, F - 3, 1, 2, "b") + R(X1 - 3, F - 2, 1, 2, "b"),
          march(AX, 1, "r", true) + trot(X1, 1, gaze(X1, F, 2, 0, 4), "out", "out") + R(X1 + 27, F - 1, 1, 2, "b") + R(X1 - 5, F + 2, 1, 2, "b"))) +
        st("zhoa", 3, march(AX, 0, "r", true) + belt + R(X3 + 5, 33, 1, 3, "m") + R(X3 + 11, 34, 1, 2, "m") + R(X3 + 17, 33, 1, 3, "m") +
          legsN(X3, 15, 4, true) + shell(X3, 15) + gaze(X3, 15, 2, 0, 4) + band(X3, 15, 0) + R(X3 + 23, 22, AX + 2 - X3 - 23, 2, "o") + R(AX + 2, ay + 20, 2, 4, "o")) +
        st("zhoa", 4, R(X4 + 3, 36, 17, 1, "m") + frames(
          wind(7, 0) + dashes(0) + march(AX, 1, "r", true) + belt + kite(X4, 7, glad(X4, 7), 0),
          wind(7, 1) + dashes(1) + march(AX, 0, "r", true) + belt + kite(X4, 5, glad(X4, 5), 1))) +
        st("zhoa", 5, top(AX, "l") + alexLegs(AX, ay) + belt + alexArm(-1, AX, ay, "down") + alexArm(1, AX, ay, "hip") +
          R(X5 - 8, 36, 3, 1, "dz") + R(X5 - 6, 33, 1, 1, "dz") + R(X5 + 25, 36, 2, 1, "dz") + frames(
            over(legsN(X5, F, 4, true)) + star(X5 + 1, 13) + star(X5 + 16, 11),
            over(legsN(X5, F, 3) + R(X5 - 1, F + 16, 2, 1, "o") + R(X5 + 22, F + 16, 2, 1, "o")) + star(X5 + 6, 11) + star(X5 + 20, 14))) +
        st("zhoa", 6, top(AX, "l", true) + alexLegs(AX, ay) + belt + alexArm(-1, AX, ay, "rip") + alexArm(1, AX, ay, "rip") +
          legs(X5, F) + shell(X5, F) + glad(X5, F) + band(X5, F) + arm(-1, X5, F, "hip") + frames(arm(1, X5, F, [[0, 7, 5, 1], [4, 6, 1, 3]]), arm(1, X5, F, "vee"))) };
    },
    /* the heavy bag. Alex, in a grey sweatsuit and red gloves, works a bag that the crab, his coach (a sweatband, a
       whistle in his mouth), hugs from the far side. A jab shoves the crab a step; he whistles for another; Alex winds
       up; and the big one, stepped into, swings the bag away with the crab hanging on to it, back again past Alex's
       nose, and leaves him sat on the floor seeing stars. The bag hangs from a fixed point: it swings as a stepped
       slant (sh), never turned. */
    duoHeavyBag: function () {
      var ax = 5, ay = 1, cx = 37, cy = 20, BX = 28, P = BX + 4, SL = "zrb3";       // BX: the bag's left edge at rest; P: the column its chain hangs from
      function sh(D, y) { return Math.round(D * y / 31); }                           // how far row y is pushed when the bag's foot is pushed D
      function bag(D, up) {                                // up: rows its foot has risen on the swing
        var s = R(P - 2, 0, 5, 1, "k"), end = 31 - (up || 0), y, y0, d;
        for (y = 1; y < 6; y++) s += R(P + sh(D, y), y, 1, 1, "gt");
        s += R(BX + 1 + sh(D, 6), 6, 7, 1, "zrb1") + R(BX + 1 + sh(D, end), end, 7, 1, "zrb1");
        for (y0 = 7; y0 < end; y0 = y) { d = sh(D, y0); for (y = y0; y < end && sh(D, y) === d; y++) {} s += R(BX + d, y0, 9, y - y0, "zrb1"); }
        return s + R(BX + sh(D, 9), 9, 9, 1, "zrb2") + R(BX + sh(D, end - 4), end - 4, 9, 1, "zrb2");
      }
      function sweats(x) {
        return R(x + 2, ay + 11, 11, 1, SL) + R(x, ay + 12, 15, 3, SL) + R(x + 2, ay + 15, 11, 3, SL) + R(x + 3, ay + 18, 9, 4, SL) +
          R(x + 3, ay + 10, 3, 1, "zrb4") + R(x + 9, ay + 10, 3, 1, "zrb4") + R(x + 6, ay + 12, 1, 3, "pw") + R(x + 8, ay + 12, 1, 3, "pw") +
          R(x + 4, ay + 18, 7, 1, "zrb4") + R(x + 3, ay + 21, 9, 1, "zrb4");
      }
      // his arms, sleeve and glove: the guard, a jab, cocked back, the big one, covering up, and down by his sides
      var guard = [[13, 15, 2, 3, SL], [15, 12, 2, 5, SL], [14, 8, 4, 4, "r"]], jab = [[15, 12, 5, 2, SL], [20, 11, 4, 4, "r"]],
        cock = [[15, 12, 4, 2, SL], [16, 8, 4, 4, "r"]], hit = [[15, 12, 4, 2, SL], [19, 11, 4, 4, "r"]],
        cover = [[13, 15, 2, 2, SL], [14, 8, 2, 8, SL], [12, 4, 4, 4, "r"]], low = [[13, 15, 2, 7, SL], [12, 22, 4, 4, "r"]];
      function calm(x) { return alexMouth(x, ay); }
      function shout(x) { return R(x + 6, ay + 7, 3, 2, "e"); }
      function man(x, look, mouth, l, r, legs) {
        return alexHead(x, ay) + sweats(x) + (legs || alexLegs(x, ay)) + alexEyes(x, ay, look) + mouth(x) + alexArm(-1, x, ay, l) + alexArm(1, x, ay, r);
      }
      var LX = ax + 3;                                     // he steps into the big one: three squares on, the back foot left where it was
      var lunge = R(LX + 3, ay + 22, 9, 2, "pa") + R(LX + 8, ay + 24, 4, 10, "pa") + R(LX + 8, ay + 34, 5, 1, "o") + R(LX + 8, ay + 35, 5, 1, "m") +
        R(LX + 2, ay + 24, 4, 3, "pa") + R(LX + 1, ay + 27, 4, 3, "pa") + R(LX, ay + 30, 4, 4, "pa") + R(LX - 1, ay + 34, 5, 1, "o") + R(LX - 1, ay + 35, 5, 1, "m");
      function whistle(x, y) { return R(x + 9, y + 8, 2, 1, "gt") + R(x + 11, y + 7, 3, 3, "gt") + R(x + 12, y + 8, 1, 1, "e"); }
      function coach(x, y, face, n) { return legsN(x, y, n || 4, true) + shell(x, y) + face + sweatband(x, y) + whistle(x, y); }
      function bot(x, y, D, face, r) {                     // the crab at (x, y) with both arms round the bag, which is pushed D
        function hug(row) { var x0 = BX - 1 + sh(D, row); return R(x0, row, x - x0, 2, "o"); }
        return coach(x, y, face) + arm(1, x, y, r) + hug(y + 4) + hug(y + 8);
      }
      function air(x, y) { return R(x + 5, y + 19, 1, 3, "m") + R(x + 11, y + 20, 1, 3, "m") + R(x + 17, y + 19, 1, 3, "m"); }
      var skid = R(cx - 2, 36, 3, 1, "m") + R(cx - 4, 35, 1, 1, "m") + R(cx + 12, 36, 4, 1, "m");
      var toot = frames(R(cx + 8, cy - 4, 1, 2, "y") + R(cx + 12, cy - 6, 1, 3, "y") + R(cx + 16, cy - 4, 1, 2, "y"),
        R(cx + 7, cy - 5, 1, 2, "y") + R(cx + 12, cy - 7, 1, 3, "y") + R(cx + 17, cy - 5, 1, 2, "y"));
      var sx = cx + 3, sy = cy + 2;                         // where he ends up, sat down
      var sat = coach(sx, sy, R(sx + 4, sy + 3, 3, 3, "e") + R(sx + 17, sy + 5, 3, 3, "e"), 2) + arm(-1, sx, sy, "down") + arm(1, sx, sy, "up");
      var dizzy = frames(star(sx + 3, sy - 5) + star(sx + 15, sy - 7), star(sx + 8, sy - 7) + star(sx + 19, sy - 5));
      return { w: 68, h: 38, label: "Alex, in a grey sweatsuit and red boxing gloves, punches a heavy bag that the crab is holding, and the big punch swings the crab off his feet", html:
        duoFloor() +
        st("zrba", 1, bag(0) + bot(cx, cy, 0, gaze(cx, cy, -1, 0), "down") + man(ax, "r", calm, guard, guard)) +
        st("zrba", 2, bag(3) + bot(cx + 3, cy, 3, eyes(cx + 3, cy, "closed"), "out") + skid + man(ax, "r", calm, guard, jab) + star(BX + 2, ay + 7)) +
        st("zrba", 3, bag(0) + bot(cx, cy, 0, gaze(cx, cy, -1, 0), "up") + toot + man(ax, "r", calm, guard, guard)) +
        st("zrba", 4, bag(0) + bot(cx, cy, 0, gaze(cx, cy, -1, 0, 4), "down") + man(ax, "r", shout, cock, guard)) +
        st("zrba", 5, bag(7, 2) + R(cx + 8, 36, 17, 1, "m") + air(cx + 5, cy - 5) + bot(cx + 5, cy - 5, 7, gaze(cx + 5, cy - 5, 0, -1, 4), "up") +
          man(LX, "r", shout, guard, hit, lunge) + star(BX + 4, ay + 7)) +
        st("zrba", 6, bag(-4, 1) + R(cx, 36, 17, 1, "m") + bot(cx - 3, cy - 3, -4, gaze(cx - 3, cy - 3, -1, 0, 4), "up") + man(ax, "f", shout, cover, cover)) +
        st("zrba", 7, bag(0) + sat + dizzy + man(ax, "r", calm, low, low)) };
    },
    /* the foot bath. Alex is back from his walk with his trainers smoking. He sits down on the bench, the trainers
       come off (one goes on smoking beside the bench, the other is under it) and his feet are bright red and
       throbbing: he holds them out, soles to us. The crab has a tub of water on his head and a towel over one arm: the tub
       goes down under them, the feet go in, and a great cloud of steam goes up that hides him to the eyes. When it
       clears he is sitting there smiling with his feet in the tub and the crab is fanning him with the towel.
       Seated, he is his usual head and chest with his legs seen from the side. */
    duoHotFeet: function () {
      var ax = 10, ay = 1, S = 4, cx = 42, cy = 20, TX = 27;                  // S: the top of his box when he sits; TX: the tub on the floor
      var bench = R(9, 30, 17, 2, "wd") + R(9, 31, 17, 1, "wd2") + R(10, 32, 2, 5, "wd2") + R(23, 32, 2, 5, "wd2");
      var SHOE = ["......WWW", "....WWWWW", ".WWWGWGWW", "WWWWWWWOO", "GGGGGGGGG"], SK = { W: "pw", G: "gt", O: "o" };
      var pair = pix(0, 32, SHOE, SK) + pix(13, 32, SHOE, SK);                                    // kicked off: one beside the bench, one under it
      function wisps(x, y, k) { return k ? R(x + 1, y + 5, 1, 3, "gt") + R(x + 2, y + 2, 1, 2, "gt") + R(x + 6, y + 6, 1, 2, "gt") + R(x + 5, y + 1, 1, 3, "gt") + R(x + 4, y - 2, 1, 2, "gt")
        : R(x + 2, y + 6, 1, 2, "gt") + R(x + 1, y + 3, 1, 2, "gt") + R(x + 2, y, 1, 2, "gt") + R(x + 5, y + 4, 1, 3, "gt") + R(x + 6, y + 1, 1, 2, "gt"); }
      // the tub: a basin fifteen across at the rim and six tall; y is the row of its rim
      function tub(x, y) { return R(x - 1, y, 15, 1, "pw") + R(x, y + 1, 13, 3, "cu") + R(x + 1, y + 4, 11, 2, "cu") + R(x + 2, y + 2, 1, 3, "zhf2"); }
      // a bare sole, toes up, six across and nine tall; the two are held out at us, the far one behind the near one
      var SOLE = ["##.#.#", "######", "######", "######", ".####.", ".####.", ".####.", ".####.", "..##.."], ELOS = ["#.#.##", "######", "######", "######", ".####.", ".####.", ".####.", ".####.", "..##.."];
      function sole(x, y, rows, cls, k) { return pix(x, y, rows, { "#": cls }) + (k ? pix(x, y - 2, rows, { "#": cls }) + R(x - 1, y + 1, 1, 4, cls) + R(x + 6, y + 1, 1, 4, cls) : ""); }
      function feet(k) {                                   // k: the throb
        return sole(33, 19, SOLE, "r", k) + sole(27, 21, ELOS, "zhf1", k) +
          (k ? R(26, 13, 1, 3, "fg") + R(31, 11, 1, 4, "fg") + R(36, 11, 1, 3, "fg") : R(28, 16, 1, 2, "fg") + R(32, 15, 1, 2, "fg") + R(37, 14, 1, 2, "fg"));
      }
      var legsOut = R(ax + 3, S + 22, 14, 4, "pa"), legsIn = R(ax + 3, S + 22, 20, 4, "pa") + R(ax + 19, S + 26, 4, 2, "pa");
      function sat(face, l, r) { return alexHead(ax, S) + alexTorso(ax, S, "tee") + face + alexArm(-1, ax, S, l) + alexArm(1, ax, S, r); }
      var shut = R(ax + 4, S + 6, 2, 1, "e") + R(ax + 9, S + 6, 2, 1, "e"), ow = R(ax + 6, S + 7, 3, 3, "e");
      var wide = R(ax + 4, S + 4, 2, 3, "pw") + R(ax + 5, S + 5, 1, 1, "e") + R(ax + 9, S + 4, 2, 3, "pw") + R(ax + 9, S + 5, 1, 1, "e");
      var towel = R(cx + 23, cy + 7, 3, 2, "o") + R(cx + 23, cy + 9, 3, 6, "pw") + R(cx + 23, cy + 13, 3, 1, "b");                // over the arm away from Alex
      var steady = [[0, 7, 2, 1], [1, -3, 1, 10], [0, -3, 1, 1]];                                                           // a claw up to the tub on his head
      function bot(face, l) { return legs(cx, cy) + shell(cx, cy) + face + (l ? arm(-1, cx, cy, l) : ""); }
      function laden(face, k) { return bot(face, steady) + towel + tub(cx, cy - 6) + (k ? R(cx + 3, cy - 8, 2, 1, "ub") + R(cx + 9, cy - 9, 1, 1, "ub") : R(cx + 8, cy - 8, 2, 1, "ub") + R(cx + 2, cy - 9, 1, 1, "ub")); }
      // the steam: thirty-seven across and twenty-four tall, white and solid, with a few puffs loose of it
      var cloud = R(13, 16, 30, 13, "pw") + R(11, 19, 2, 7, "pw") + R(14, 12, 9, 4, "pw") + R(25, 9, 11, 7, "pw") + R(28, 7, 6, 2, "pw") + R(36, 12, 6, 4, "pw") + R(43, 18, 3, 8, "pw") + R(46, 21, 2, 4, "pw") +
        R(15, 29, 26, 2, "pw") + R(18, 21, 6, 1, "zhf2") + R(29, 14, 5, 1, "zhf2") + R(33, 24, 6, 1, "zhf2") + R(21, 26, 4, 1, "zhf2");
      var puffA = R(6, 11, 2, 2, "pw") + R(48, 13, 3, 2, "pw") + R(38, 5, 3, 2, "pw"), puffB = R(4, 9, 2, 2, "pw") + R(50, 11, 3, 2, "pw") + R(39, 2, 3, 2, "pw") + R(45, 8, 2, 2, "pw");
      function fan(k) {                                    // the towel in his near claw, flapped at Alex: up, and down
        return k ? arm(-1, cx, cy, "high") + R(27, 20, 11, 5, "pw") + R(29, 20, 1, 5, "b") + R(35, 20, 1, 5, "b") + R(23, 8, 5, 1, "gt") + R(24, 11, 3, 1, "gt") + R(26, 15, 4, 1, "gt")
          : arm(-1, cx, cy, "vee") + R(32, 11, 6, 11, "pw") + R(32, 13, 6, 1, "b") + R(32, 19, 6, 1, "b") + R(25, 9, 4, 1, "gt") + R(27, 13, 3, 1, "gt");
      }
      var glad = eyes(cx, cy, "happy") + blush(cx, cy);
      return { w: 68, h: 38, label: "Alex sits down with smoking trainers and bright red feet; the crab brings a tub of water, the feet go in with a great cloud of steam, and the crab fans him with a towel", html:
        duoFloor() + bench +
        st("zhfa", 1, alexBody(ax, ay) + R(ax + 4, ay + 6, 2, 1, "e") + R(ax + 9, ay + 6, 2, 1, "e") + R(ax + 6, ay + 8, 3, 2, "e") + alexArm(-1, ax, ay, "down") + alexArm(1, ax, ay, "down") +
          R(ax + 2, ay + 34, 5, 1, "zhf1") + R(ax + 8, ay + 34, 5, 1, "zhf1") + R(ax + 2, ay + 35, 5, 1, "fg") + R(ax + 8, ay + 35, 5, 1, "fg") +
          frames(wisps(ax - 3, 24, 0) + wisps(ax + 11, 25, 1), wisps(ax - 3, 24, 1) + wisps(ax + 11, 25, 0)) +
          frames(laden(gaze(cx, cy, -2, 0), 0), laden(gaze(cx, cy, -2, 0), 1))) +
        st("zhfa", 2, pair + legsOut + sat(shut + ow, "rip", "rip") + frames(wisps(0, 20, 0) + feet(0) + laden(gaze(cx, cy, -2, 0, 4), 0), wisps(0, 20, 1) + feet(1) + laden(gaze(cx, cy, -2, 0, 4), 1))) +
        st("zhfa", 3, pair + legsOut + sat(alexEyes(ax, S, "r") + alexMouth(ax, S), "down", "down") + tub(TX, 31) + bot(gaze(cx, cy, -2, 1), "low") + towel +
          frames(wisps(0, 20, 0) + feet(0), wisps(0, 20, 1) + feet(1))) +
        st("zhfa", 4, pair + legsIn + sat(wide, "rip", "down") + tub(TX, 31) + bot(gaze(cx, cy, -1, 0, 4)) + towel + cloud + frames(wisps(0, 20, 0) + puffA, wisps(0, 20, 1) + puffB)) +
        st("zhfa", 5, pair + legsIn + sat(shut + alexMouth(ax, S, true), "down", "down") + tub(TX, 31) + legs(cx, cy) + shell(cx, cy) + glad + arm(1, cx, cy, "down") +
          frames(wisps(0, 20, 0) + fan(0) + R(35, 28, 2, 2, "pw") + R(37, 26, 1, 1, "pw"), wisps(0, 20, 1) + fan(1) + R(36, 27, 2, 2, "pw") + R(34, 29, 1, 1, "pw"))) };
    },
    /* the chart is a bar short. A wall chart with two orange bars and a dotted outline where the third should be. Alex
       scratches his head at it, points the crab at the place, and slides him across the floor into the outline. The
       crab stands there as the last and shortest bar, shuts his eyes to be a better one, and then one eye peeks at Alex. */
    duoLastBar: function () {
      var ax = 53, ay = 1, F = 20, C0 = 29, SX = 17, i;       // C0: where the crab starts; SX: where he stands as the bar
      var sheet = R(0, 2, 43, 1, "wd") + R(0, 3, 43, 34, "zlb1") + R(0, 37, 43, 1, "gt") + R(0, 5, 1, 32, "gt");
      for (i = 9; i < 36; i += 7) sheet += R(1, i, 42, 1, "zlb2");
      sheet += R(2, 7, 5, 30, "o") + R(9, 14, 5, 23, "o");
      for (i = 15; i < 42; i += 3) sheet += R(i, 18, Math.min(2, 42 - i), 1, "dz3");            // the place of the bar that is not there
      for (i = 21; i < 36; i += 3) sheet += R(15, i, 1, 2, "dz3") + R(41, i, 1, 2, "dz3");
      var point = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 9, 2, 3]];                               // his arm up and out towards the chart
      var scratchA = [[15, 12, 2, 2], [16, 6, 2, 6], [13, 3, 4, 3]], scratchB = [[15, 12, 2, 2], [16, 5, 2, 7], [12, 2, 5, 3]];
      var shove = [[15, 13, 2, 3], [17, 16, 2, 3], [19, 19, 2, 3]];                              // straight down to the crab's side, the palm flat on it
      function man(x, look, mouth, left, lower) { return alexHead(x, ay) + alexTorso(x, ay, "tee") + (lower || alexLegs(x, ay)) + look + mouth + alexArm(-1, x, ay, left) + alexArm(1, x, ay, "down"); }
      function stride(x, n) {                              // his legs in mid-step at column x; n: which foot is off the floor
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(x + 3, ay + 22, 9, 2, "pa") + R(x + up, ay + 24, 4, 8, "pa") + R(x + up - 1, ay + 32, 5, 1, "o") + R(x + up - 1, ay + 33, 5, 1, "m") +
          R(x + dn, ay + 24, 4, 10, "pa") + R(x + dn - 1, ay + 34, 5, 1, "o") + R(x + dn - 1, ay + 35, 5, 1, "m");
      }
      function bot(cx, face, l) { return legs(cx, F) + shell(cx, F) + face + (l ? arm(-1, cx, F, l) : ""); }
      function skid(cx) { return R(cx + 6, 36, 6, 1, "dz3") + R(cx + 13, 35, 4, 1, "dz3") + R(cx + 24, 36, 4, 1, "dz3") + R(cx + 25, 34, 3, 1, "dz3"); }
      var lookDown = R(ax + 4, ay + 6, 1, 2, "e") + R(ax + 8, ay + 6, 1, 2, "e"), hmm = R(ax + 6, ay + 8, 2, 1, "mo"), grin = alexMouth(ax, ay, true);
      var peek = R(SX + 5, F + 5, 3, 1, "e") + R(SX + 18, F + 4, 3, 3, "e");
      return { w: 68, h: 38, label: "Alex slides the crab into the empty place on a bar chart, and the crab stands there as its last bar", html:
        duoFloor() + sheet +
        st("zlba", 1, bot(C0, gaze(C0, F, -1, 0), "down") + alexBody(ax, ay) + alexEyes(ax, ay, "l") + hmm + alexArm(1, ax, ay, "down") +
          frames(alexArm(-1, ax, ay, scratchA), alexArm(-1, ax, ay, scratchB))) +
        st("zlba", 2, bot(C0, gaze(C0, F, 1, -1), "down") + man(ax, lookDown, grin, point)) +
        st("zlba", 3, bot(23, gaze(23, F, 1, 0, 4), "high") + skid(23) + man(52, alexEyes(52, ay, "l"), alexMouth(52, ay), shove)) +
        st("zlba", 4, bot(SX, gaze(SX, F, 0, 0, 4)) + skid(SX) + man(46, alexEyes(46, ay, "l"), alexMouth(46, ay), shove, stride(46, 1)) + R(60, ay + 2, 1, 2, "b")) +
        st("zlba", 5, bot(SX, eyes(SX, F)) + man(ax, alexEyes(ax, ay, "l"), grin, point)) +
        st("zlba", 6, bot(SX, eyes(SX, F, "closed")) + man(ax, alexEyes(ax, ay, "f"), grin, point)) +
        st("zlba", 7, bot(SX, peek) + man(ax, alexEyes(ax, ay, "l"), alexMouth(ax, ay), point)) };
    },
    /* leapfrog: one down, on to the next. The crab is the hurdle and wears a number on his front, a 1. Alex runs up,
       plants his hands on the crab's back and goes over with his legs wide while the crab ducks and peeks; he lands
       on the other side, and the crab lets the 1 drop: there is a 2 under it, the next one. */
    duoLeapfrog: function () {
      var cx = 21, F = 20, A0 = 0, A1 = 4, A2 = 25, A3 = 47;                                   // where Alex stands: start, run-up, over the crab, landed
      var ONE = [".##..", "###..", ".##..", ".##..", "#####"], TWO = ["#####", "...##", "#####", "##...", "#####"];
      function bib(cy, rows) { return R(cx + 7, cy + 7, 9, 7, "pw") + pix(cx + 9, cy + 8, rows, { "#": "e" }); }   // nine wide and seven tall, under his eyes
      function sheet(x, y) { return R(x, y, 9, 7, "pw") + pix(x + 2, y + 1, ONE, { "#": "e" }); }                    // the 1, torn off and on its way down
      function bot(cy, n, face, l, r) { return legsN(cx, cy, n, n < 3) + shell(cx, cy) + face + (l ? arm(-1, cx, cy, l) : "") + (r ? arm(1, cx, cy, r) : ""); }
      function face(ax, ay, look, grin) { return alexEyes(ax, ay, look) + alexMouth(ax, ay, grin); }
      function stride(ax, ay) {                            // his run-up step: the foot nearer the crab is off the floor
        return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + 8, ay + 24, 4, 8, "pa") + R(ax + 7, ay + 32, 5, 1, "o") + R(ax + 7, ay + 33, 5, 1, "m") +
          R(ax + 3, ay + 24, 4, 10, "pa") + R(ax + 2, ay + 34, 5, 1, "o") + R(ax + 2, ay + 35, 5, 1, "m");
      }
      function fly(ax) {                                   // over the top: his legs out to both sides, toes up, and his arms straight down to the crab's back
        var leg = R(ax - 1, 17, 4, 4, "pa") + R(ax - 5, 16, 4, 4, "pa") + R(ax - 9, 15, 4, 4, "pa") + R(ax - 11, 13, 2, 6, "o") + R(ax - 12, 13, 1, 6, "m");
        return alexHead(ax, 0) + R(ax + 2, 11, 11, 1, "te") + R(ax, 12, 15, 3, "te") + R(ax + 2, 15, 11, 2, "te") + R(ax + 4, 15, 3, 1, "te2") + R(ax + 8, 15, 3, 1, "te2") +
          R(ax + 3, 17, 9, 4, "pa") + leg + flipH(leg, ax + 7.5) +
          alexArm(-1, ax, 0, [[13, 15, 2, 8]]) + alexArm(1, ax, 0, [[13, 15, 2, 8]]) + alexEyes(ax, 0, "f") + R(ax + 6, 7, 3, 2, "e");
      }
      function land(ax) {                                  // down on the far side, three rows low, knees bent and feet apart
        var ay = 4;
        return alexHead(ax, ay) + alexTorso(ax, ay, "tee") + R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + 2, ay + 24, 4, 6, "pa") + R(ax + 9, ay + 24, 4, 6, "pa") +
          R(ax + 1, 34, 5, 1, "o") + R(ax + 1, 35, 5, 1, "m") + R(ax + 9, 34, 5, 1, "o") + R(ax + 9, 35, 5, 1, "m") +
          face(ax, ay, "f", true) + alexArm(-1, ax, ay, "rip") + alexArm(1, ax, ay, "rip");
      }
      var shut = R(cx + 5, F + 5, 3, 1, "e") + R(cx + 16, F + 5, 3, 1, "e");
      var peek = R(cx + 5, 23 + 5, 3, 1, "e") + R(cx + 16, 23 + 3, 3, 3, "e");                  // one eye shut, the other on the man going over
      var path = [[6, 33], [8, 29], [10, 25], [12, 21]].map(function (q) { return R(q[0], q[1], 2, 2, "dz3") + R(62 - q[0], q[1], 2, 2, "dz3"); }).join("");   // the way he goes: up from the left, down to the right
      var dust = R(A3 - 3, 36, 2, 1, "gt") + R(A3 - 5, 34, 1, 1, "gt") + R(A3 + 16, 36, 2, 1, "gt") + R(A3 + 18, 34, 1, 1, "gt") + R(A3 + 6, 36, 2, 1, "gt");
      var thumb = [[15, 13, 2, 2], [17, 11, 2, 3], [18, 8, 3, 3], [19, 6, 1, 2]];               // out to the side, a fist with the thumb up
      var glad = eyes(cx, F, "happy") + blush(cx, F);
      return { w: 68, h: 38, label: "Alex leapfrogs over the crab, who wears a number 1 on his front and then drops it to show a 2", html:
        duoFloor() +
        st("zlfa", 1, alexBody(A0, 1) + face(A0, 1, "r", false) + alexArm(-1, A0, 1, "down") + alexArm(1, A0, 1, "down") + bot(F, 4, shut, "down", "down") + bib(F, ONE)) +
        st("zlfa", 2, alexHead(A1, 1) + alexTorso(A1, 1, "tee") + stride(A1, 1) + face(A1, 1, "r", false) + alexArm(-1, A1, 1, "swing") + alexArm(1, A1, 1, "down") +
          bot(F + 2, 2, R(cx + 5, F + 7, 3, 1, "e") + R(cx + 16, F + 7, 3, 1, "e")) + bib(F + 2, ONE)) +
        st("zlfa", 3, bot(23, 1, peek, "out", "out") + bib(23, ONE) + path + fly(A2)) +
        st("zlfa", 4, land(A3) + dust + bot(F, 4, gaze(cx, F, 2, 0), "down", "down") + bib(F, ONE)) +
        st("zlfa", 5, alexBody(A3, 1) + face(A3, 1, "l", false) + alexArm(-1, A3, 1, "down") + alexArm(1, A3, 1, "hip") + bot(F, 4, gaze(cx, F, -1, 1), "low", "down") + bib(F, TWO) + sheet(cx - 3, F + 10)) +
        st("zlfa", 6, alexBody(A3, 1) + face(A3, 1, "l", true) + alexArm(-1, A3, 1, thumb) + alexArm(1, A3, 1, "hip") + bot(F, 4, glad, "vee", "down") + bib(F, TWO) + R(7, 36, 9, 1, "pw") +
          frames(star(10, 14) + star(cx + 2, 11), star(13, 19) + star(cx + 5, 8))) };
    },
    /* staying on the line. A yellow rope is strung between two short posts, four squares off the floor. Alex
       balances along it with his arms out while the crab stands by, hugging a red crash mat taller than he is.
       The moment Alex tips, the crab has the mat down flat under him and is shoving it along the floor, and when
       he tips the other way the crab shoves it further. Then he steps down, all of four squares, and is fine;
       the crab is flat out on the floor. */
    duoLowRope: function () {
      var RY = 31, cy = 20;                                // RY: the rope's top row (it is two thick), with four rows of air under it
      var posts = R(1, 27, 2, 10, "wd") + R(0, 26, 4, 1, "wd2") + R(65, 27, 2, 10, "wd") + R(64, 26, 4, 1, "wd2");
      var rope = R(1, RY, 66, 2, "tm");
      // the crash mat lying down (22 across, four thick: a lit top, a dark underside, two seams) and stood on its end
      function mat(mx) { return R(mx, RY + 2, 22, 4, "r") + R(mx, RY + 2, 22, 1, "zlr1") + R(mx, RY + 5, 22, 1, "cp2") + R(mx + 7, RY + 2, 1, 3, "cp2") + R(mx + 14, RY + 2, 1, 3, "cp2"); }
      function matUp(x) { return R(x, 15, 5, 22, "r") + R(x, 15, 1, 22, "zlr1") + R(x + 4, 15, 1, 22, "cp2") + R(x, 22, 4, 1, "cp2") + R(x, 29, 4, 1, "cp2"); }
      var T = [[15, 12, 7, 2]], UP = [[15, 11, 2, 2], [17, 9, 2, 2], [19, 7, 2, 2], [21, 5, 2, 2]], DN = [[15, 13, 2, 2], [17, 15, 2, 2]];
      // him on the rope: knees bent, feet on row 30. s: -1 tipping to the left, 0 upright, 1 tipping to the right (his head six squares over his feet)
      function perched(ax, s, mouth, arms) {
        var hx = ax + 6 * s, sx = ax + 5 * s, bx = ax + 3 * s, wx = ax + s;
        return R(ax + 3, 22, 9, 2, "pa") + R(ax + 2, 24, 5, 3, "pa") + R(ax + 8, 24, 5, 3, "pa") + R(ax + 2, 27, 4, 2, "pa") + R(ax + 9, 27, 4, 2, "pa") +
          R(ax + 1, 29, 5, 1, "o") + R(ax + 1, 30, 5, 1, "m") + R(ax + 9, 29, 5, 1, "o") + R(ax + 9, 30, 5, 1, "m") +
          R(sx + 2, 11, 11, 1, "te") + R(sx, 12, 15, 3, "te") + R(bx + 2, 15, 11, 3, "te") + R(wx + 3, 18, 9, 4, "te") + R(bx + 4, 16, 3, 1, "te2") + R(bx + 8, 16, 3, 1, "te2") +
          alexHead(hx, 0) + alexEyes(hx, 0, "f") + (mouth ? R(hx + 6, 7, 3, 2, "e") : alexMouth(hx, 0)) + arms(sx);
      }
      function level(sx) { return alexArm(-1, sx, 0, T) + alexArm(1, sx, 0, T); }
      function flailR(sx) { return frames(alexArm(-1, sx, 0, UP) + alexArm(1, sx, 0, T), alexArm(-1, sx, 0, DN) + alexArm(1, sx, 0, UP)); }   // tipping right: the arm nearer the crab never comes down on him
      function flailL(sx) { return frames(alexArm(1, sx, 0, UP) + alexArm(-1, sx, 0, T), alexArm(1, sx, 0, DN) + alexArm(-1, sx, 0, UP)); }
      // the crab shoving the mat: down low against its end, scurrying (he bobs a row and his legs change), a claw on it and the other in the air
      function shove(cx) {
        function at(y, n, spread, up) { return legsN(cx, y, n, spread) + shell(cx, y) + gaze(cx, y, -2, -1, 4) + arm(-1, cx, y, [[0, 8, 2, 1], [1, 9, 1, 34 - y - 10]]) + arm(1, cx, y, up); }
        return frames(at(cy + 2, 2, false, "up") + R(cx + 24, 36, 2, 1, "gt") + R(cx + 27, 35, 1, 1, "gt") + R(cx + 26, 24, 3, 1, "gt") + R(cx + 27, 30, 3, 1, "gt"),      // dust at his heels, and two streaks behind him
          at(cy + 1, 3, true, "high") + R(cx + 25, 35, 2, 1, "gt") + R(cx + 27, 33, 1, 1, "gt") + R(cx + 27, 22, 3, 1, "gt") + R(cx + 26, 29, 3, 1, "gt")) +
          R(cx + 9, cy - 2, 1, 2, "b") + R(cx + 15, cy - 4, 1, 2, "b");
      }
      function flat(cx) {                                  // the crab flat out: his block on the floor, a leg stuck out each side
        var y = cy + 4;
        return shell(cx, y) + eyes(cx, y, "closed") + blush(cx, y) + R(cx - 3, 35, 3, 2, "o") + R(cx + 23, 35, 3, 2, "o") + arm(-1, cx, y, "low") + arm(1, cx, y, "low") +
          frames(R(cx + 10, y - 4, 1, 2, "b") + R(cx + 25, y + 3, 2, 1, "gt"), R(cx + 10, y - 2, 1, 2, "b") + R(cx + 27, y + 2, 2, 1, "gt"));   // a drop of sweat, and he is out of puff
      }
      return { w: 68, h: 38, label: "Alex wobbles along a rope strung at ankle height while the crab, in a panic, shoves a crash mat under him", html: duoFloor() + posts +
        st("zlra", 1, perched(9, 0, false, level) + rope + matUp(35) + legs(41, cy) + shell(41, cy) + gaze(41, cy, -2, -1) + arm(-1, 41, cy, [[0, 7, 7, 1], [6, 6, 1, 3]]) + arm(1, 41, cy, "down")) +
        st("zlra", 2, mat(11) + perched(16, 1, true, flailR) + rope + shove(34)) +
        st("zlra", 3, mat(5) + perched(13, -1, true, flailL) + rope + shove(28)) +
        st("zlra", 4, mat(5) + alexBody(11, 1) + alexEyes(11, 1, "r") + alexMouth(11, 1, true) + alexArm(-1, 11, 1, "hip") + alexArm(1, 11, 1, "hip") + rope + flat(32)) };
    },
    /* room for two. It starts to rain on their walk. The crab puts up a big red umbrella, but he is short: held as
       high as he can reach, it comes to Alex's chest and the rain goes on landing on his head. So Alex gets down into
       a deep squat, fits under it, and they waddle on together in the dry. */
    duoLowUmbrella: function () {
      var cx = 5, F = 20, ay = 1, ax = 46, C = cx + 25, T = 8, SQ = 34;        // C: the umbrella's shaft; T: the canopy's top row; SQ: where he squats
      var cloud = R(0, 0, 68, 1, "dz") + [[0, 9], [12, 14], [29, 8], [40, 13], [57, 11]].map(function (c) { return R(c[0], 1, c[1], 1, "dz"); }).join("") + R(14, 2, 8, 1, "dz") + R(43, 2, 7, 1, "dz");
      function roof(x) { var d = Math.abs(x - C); return d <= 5 ? T : d <= 10 ? T + 1 : d <= 14 ? T + 2 : d <= 16 ? T + 3 : d <= 18 ? T + 4 : T + 5; }
      function rain(ph, dry, few) {                         // ph: which of the two frames; dry: nothing falls under the canopy; few: the first drops
        var s = "", i, j, x, y;
        for (i = 0; i < 17; i++) for (j = 0; j < 2; j++) {
          if (few && (i + j) % 3) continue;
          x = 1 + i * 4 + j * 2; y = 3 + (i * 7 + j * 16 + ph * 5) % 31;
          if (dry && (Math.abs(x - C) <= 20 && y >= roof(x) || x >= cx - 1 && x < C && y > F - 6)) continue;   // nor on the crab, whose far side is out from under it
          s += R(x, y, 1, 3, "zlu1");
        }
        return s;
      }
      var shaft = R(C, T + 8, 1, 13, "k") + R(C, F + 8, 1, 1, "wd") + R(C - 1, F + 9, 2, 1, "wd");
      var furled = R(C, T, 1, 2, "k") + R(C, T + 2, 1, 2, "r") + R(C - 1, T + 4, 3, 10, "r") + R(C, T + 5, 1, 8, "cp2") + shaft;
      // the canopy: forty-one squares across and eight tall, five scallops along its edge
      var open = R(C, T - 1, 1, 1, "k") + R(C - 5, T, 11, 1, "r") + R(C - 10, T + 1, 21, 1, "r") + R(C - 14, T + 2, 29, 1, "r") + R(C - 16, T + 3, 33, 1, "r") + R(C - 18, T + 4, 37, 1, "r") +
        R(C - 20, T + 5, 41, 2, "r") + [[-20, 8], [-11, 7], [-3, 7], [5, 7], [13, 8]].map(function (g) { return R(C + g[0], T + 7, g[1], 1, "r"); }).join("") +
        R(C - 12, T + 3, 1, 4, "cp2") + R(C - 4, T + 1, 1, 6, "cp2") + R(C + 4, T + 1, 1, 6, "cp2") + R(C + 12, T + 3, 1, 4, "cp2") + shaft;
      function bot(face, n) {                               // his claw is on the shaft; n: which pair of legs is off the floor (2: neither)
        return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, F + 13, 2, i % 2 === n ? 3 : 4, "o"); }).join("") + shell(cx, F) + face + arm(-1, cx, F, "down") + arm(1, cx, F, [[0, 7, 3, 1]]);
      }
      function man(eyes, mouth, l, r) { return alexBody(ax, ay) + eyes + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      var flat = alexMouth(ax, ay), down = R(ax + 5, ay + 6, 1, 2, "e") + R(ax + 9, ay + 6, 1, 2, "e");
      function pelt(n) { return n ? R(ax + 12, ay + 9, 1, 1, "zlu1") + R(ax + 15, ay + 10, 1, 1, "zlu1") : R(ax + 13, ay + 10, 1, 1, "zlu1") + R(ax + 16, ay + 8, 1, 1, "zlu1"); }
      // down in a deep squat: his head at the crab's height, his knees up and out at his sides with a hand on each, his seat off the floor.
      // A leg is a knee, a shin down to the foot and a thigh in to the hip, with a gap under it. s: which leg; L: how far its foot is off the floor
      function leg(s, L) {
        var x = SQ, k = s < 0 ? x - 2 : x + 13, sh = s < 0 ? x - 2 : x + 14, t1 = s < 0 ? x + 1 : x + 12, t2 = s < 0 ? x + 2 : x + 11, f = s < 0 ? x - 3 : x + 14;
        return R(k, 30 - L, 4, 2, "pa") + R(sh, 32 - L, 3, 3, "pa") + R(t1, 32 - L, 2, 1, "pa") + R(t2, 33 - L, 2, 1 + L, "pa") + R(f, 35 - L, 4, 1, "o") + R(f, 36 - L, 4, 1, "m") + R(sh, 29 - L, 3, 1, "sk");
      }
      function squat(n, look, grin) {                       // n: which foot is off the floor (2: neither)
        var x = SQ, y = 17;
        return alexHead(x, y) + alexEyes(x, y, look) + alexMouth(x, y, grin) + R(x + 2, 28, 11, 1, "te") + R(x + 1, 29, 13, 1, "te") + R(x + 4, 30, 7, 3, "te") + R(x + 4, 33, 7, 2, "pa") +
          leg(-1, n === 0 ? 2 : 0) + leg(1, n === 1 ? 2 : 0);
      }
      // the rain coming off the top of the canopy
      function spray(n) { return (n ? [[-16, 1], [-7, -1], [3, -2], [14, 0]] : [[-13, 0], [-2, -2], [9, -1], [17, 2]]).map(function (d) { return R(C + d[0], T + d[1], 1, 1, "zlu1"); }).join(""); }
      var glad = eyes(cx, F, "happy") + blush(cx, F);
      return { w: 68, h: 38, label: "In the rain the crab holds up a red umbrella that only comes to Alex's chest, so Alex squats down under it and they walk on together", html:
        duoFloor() + cloud +
        st("zlub", 1, frames(rain(0, false, true), rain(1, false, true))) + st("zlub", 2, frames(rain(0), rain(1))) + st("zlub", 3, frames(rain(0, true) + spray(0), rain(1, true) + spray(1))) +
        st("zlua", 1, furled + bot(gaze(cx, F, 0, -1), 2) + man(alexEyes(ax, ay, "f"), flat, "down", "down")) +
        st("zlua", 2, furled + bot(R(cx + 5, F + 5, 3, 1, "e") + R(cx + 16, F + 5, 3, 1, "e"), 2) + man(alexEyes(ax, ay, "f"), flat, "down", [[13, 4, 2, 8], [7, -1, 8, 2]]) + frames(pelt(0), pelt(1))) +
        st("zlua", 3, man(alexEyes(ax, ay, "l"), flat, "down", "down") + open + bot(glad, 2) + frames(pelt(0), pelt(1))) +
        st("zlua", 4, man(down, flat, "down", "hip") + open + bot(gaze(cx, F, 1, -1), 2) + frames(pelt(0), pelt(1))) +
        st("zlua", 5, squat(2, "f", false) + open + bot(gaze(cx, F, 1, 0), 2)) +
        st("zlua", 6, open + frames(squat(0, "f", true) + bot(glad, 0), squat(1, "f", true) + bot(glad, 1))) };
    },
    /* the small one lifts it. A swamp: vines, and a pond with a barbell sunk in it. Alex (a sleeveless sand top, khaki
       trousers, a hilt hanging from his belt) puts a hand out at it: it comes up level, shakes, and drops back in. The
       crab, in a tan hooded robe with long pointed ears and a short walking stick, shuts his eyes and holds out one arm, and the whole barbell comes up out
       of the water and hangs in the air, dripping. He opens one eye to see how Alex takes it. */
    duoMasterLift: function () {
      var ax = 1, ay = 1, cx = 38, cy = 20, BX = 15, WL = 35, D = BX - 17;   // BX: the barbell's left end; WL: the row the water starts on; D: how far the pond's marks move with it
      function V(x, y, w, h, cls) { return y >= WL ? "" : R(x, y, w, Math.min(h, WL - y), cls); }   // a rect, as much of it as is above the water
      function bell(row, dx) {                             // the barbell level, its bar on this row: 21 across, the plates 9 tall
        var x = BX + (dx || 0);
        return V(x, row, 21, 1, "k") + V(x + 1, row - 3, 1, 7, "gt") + V(x + 2, row - 4, 2, 9, "k") + V(x + 17, row - 4, 2, 9, "k") + V(x + 19, row - 3, 1, 7, "gt");
      }
      function tilt(r0) {                                  // and lying in the pond, its left end down on row r0 and its right end six rows higher
        var s = "", x;
        for (x = 0; x < 21; x++) s += V(BX + x, r0 - Math.round(x * .3), 1, 1, "k");
        [[1, 3, "gt"], [2, 4, "k"], [3, 4, "k"], [17, 4, "k"], [18, 4, "k"], [19, 3, "gt"]].forEach(function (p) { s += V(BX + p[0], r0 - Math.round(p[0] * .3) - p[1], 1, 2 * p[1] + 1, p[2]); });
        return s;
      }
      function weed(row, dx) { var x = BX + (dx || 0); return V(x + 6, row + 1, 1, 3, "hk") + V(x + 10, row + 1, 1, 2, "hk") + V(x + 14, row + 1, 1, 4, "hk"); }
      function drips(list) { return list.map(function (d) { return V(d[0] + D, d[1], 1, 2, "cu"); }).join(""); }
      var pond = R(BX, WL, 22, 3, "zml5") + R(BX, WL, 22, 1, "zml6");
      function rings(list) { return list.map(function (c) { return R(c[0] + D, WL, c[1], 1, "ub2"); }).join(""); }
      var splash = R(BX + 1, 31, 1, 3, "cu") + R(BX + 3, 29, 1, 5, "cu") + R(BX + 5, 32, 1, 2, "cu") + R(BX + 15, 32, 1, 2, "cu") + R(BX + 17, 28, 1, 5, "cu") + R(BX + 20, 31, 1, 3, "cu") +
        R(BX + 8, 27, 1, 2, "cu") + R(BX + 12, 30, 1, 2, "cu") + V(BX + 17, 33, 2, 2, "k") + rings([[19, 3], [27, 4], [33, 4]]);
      function vine(x, n) { for (var s = R(x, 0, 1, n, "hk2"), j = 2; j < n; j += 3) s += R(x + (j % 2 ? 1 : -1), j, 1, 1, "hk"); return s; }
      var swamp = vine(19, 4) + vine(24, 7) + vine(29, 3) + vine(40, 5) + vine(44, 11) + vine(48, 4) + vine(52, 14) + vine(56, 9) + vine(61, 12) + vine(65, 6);
      // Alex in the pupil's outfit: bare shoulders, a sand top, a belt, khaki trousers, and the hilt on his left hip
      var pupil = alexHead(ax, ay) + R(ax, ay + 12, 2, 3, "sk") + R(ax + 13, ay + 12, 2, 3, "sk") +
        R(ax + 3, ay + 11, 3, 1, "zml3") + R(ax + 9, ay + 11, 3, 1, "zml3") + R(ax + 6, ay + 11, 3, 1, "sk") +
        R(ax + 2, ay + 12, 11, 6, "zml3") + R(ax + 3, ay + 18, 9, 3, "zml3") + R(ax + 3, ay + 21, 9, 1, "wd2") + R(ax + 7, ay + 21, 1, 1, "sd") +
        R(ax + 3, ay + 22, 9, 2, "zml4") + R(ax + 3, ay + 24, 4, 10, "zml4") + R(ax + 8, ay + 24, 4, 10, "zml4") +
        R(ax + 2, ay + 34, 5, 1, "o") + R(ax + 2, ay + 35, 5, 1, "m") + R(ax + 8, ay + 34, 5, 1, "o") + R(ax + 8, ay + 35, 5, 1, "m") +
        R(ax + 4, ay + 21, 1, 2, "m") + R(ax + 3, ay + 23, 3, 1, "m") + R(ax + 3, ay + 24, 3, 7, "k") + R(ax + 3, ay + 26, 3, 1, "lj") + R(ax + 3, ay + 28, 3, 1, "lj") +
        R(ax + 4, ay + 25, 1, 1, "r") + R(ax + 3, ay + 31, 3, 1, "m");
      function man(eyes, mouth, r) { return eyes + mouth + alexArm(-1, ax, ay, "down") + alexArm(1, ax, ay, r); }
      var shut = R(ax + 4, ay + 6, 2, 1, "e") + R(ax + 9, ay + 6, 2, 1, "e"), down = R(ax + 5, ay + 6, 1, 2, "e") + R(ax + 9, ay + 6, 1, 2, "e");
      var reach = [[15, 13, 2, 2], [17, 14, 2, 2], [19, 15, 2, 2], [21, 13, 2, 5]], gape = R(ax + 6, ay + 7, 3, 3, "e");
      // the crab in his robe: a hood round his head, cloth from under his eyes to his feet, a fold and a belt, and the stick in his right claw
      var robe = R(cx + 1, cy - 2, 21, 1, "zml1") + R(cx, cy - 1, 23, 1, "zml1") + R(cx, cy, 1, 8, "zml1") + R(cx + 22, cy, 1, 8, "zml1") +
        R(cx, cy + 8, 23, 7, "zml1") + thread(cx + 15, cy + 8, cx + 9, cy + 11, "zml2") + R(cx, cy + 12, 23, 1, "zml2") + R(cx + 7, cy + 13, 1, 2, "zml2") + R(cx + 9, cy + 13, 1, 1, "zml2");
      var ears = R(cx - 2, cy + 1, 2, 3, "zml7") + R(cx - 4, cy + 1, 2, 2, "zml7") + R(cx - 6, cy, 2, 2, "zml7") + R(cx - 2, cy + 2, 1, 1, "zml8") +
        R(cx + 23, cy + 1, 2, 3, "zml7") + R(cx + 25, cy + 1, 2, 2, "zml7") + R(cx + 27, cy, 2, 2, "zml7") + R(cx + 24, cy + 2, 1, 1, "zml8");
      // a short gnarled walking stick, a knob on its top, planted by his right foot
      var stick = R(cx + 25, cy + 6, 2, 11, "wd") + R(cx + 24, cy + 4, 4, 2, "wd") + R(cx + 24, cy + 4, 1, 1, "wd2") + R(cx + 27, cy + 10, 1, 1, "wd") + R(cx + 25, cy + 13, 1, 1, "wd2") + R(cx + 24, cy + 16, 4, 1, "wd2") +
        R(cx + 23, cy + 7, 2, 3, "zml1") + R(cx + 25, cy + 8, 2, 1, "o");
      var armDown = R(cx - 2, cy + 7, 2, 4, "zml1") + R(cx - 2, cy + 11, 2, 1, "o"),
        armUp = R(cx - 2, cy + 8, 2, 2, "zml1") + R(cx - 4, cy + 7, 2, 2, "zml1") + R(cx - 6, cy + 6, 2, 2, "zml1") + R(cx - 8, cy + 5, 2, 2, "o") + R(cx - 9, cy + 4, 1, 1, "o") + R(cx - 9, cy + 7, 1, 1, "o");
      var calm = gaze(cx, cy, 0, 1, 2), closed = eyes(cx, cy, "closed"), peek = R(cx + 4, cy + 4, 3, 3, "e") + R(cx + 16, cy + 5, 3, 1, "e");
      return { w: 68, h: 38, label: "In a swamp, Alex holds a hand out at a barbell sunk in a pond and cannot raise it; the crab, in a tan hooded robe with long pointed green ears and a short walking stick, holds out one arm and the barbell floats up out of the water", html:
        duoFloor() + swamp + pond + pupil + legs(cx, cy) + shell(cx, cy) + ears + robe + stick +
        st("zmla", 1, tilt(36) + rings([[17, 2], [22, 2], [32, 2]]) + man(alexEyes(ax, ay, "r"), alexMouth(ax, ay), "hip") + calm + armDown) +
        st("zmla", 2, man(shut, R(ax + 6, ay + 7, 3, 2, "e"), reach) + calm + armDown + rings([[17, 5], [33, 5]]) +
          frames(bell(29) + weed(29) + drips([[24, 32]]), bell(30) + weed(30) + drips([[30, 33]]))) +
        st("zmla", 3, splash + man(down, alexMouth(ax, ay), "down") + R(ax + 14, ay + 4, 1, 2, "b") + calm + armDown) +
        st("zmla", 4, V(BX + 17, 33, 2, 2, "k") + rings([[32, 6]]) + man(alexEyes(ax, ay, "r"), alexMouth(ax, ay), "down") + closed + armUp) +
        st("zmla", 5, bell(13) + weed(13) + drips([[18, 20], [20, 26], [32, 21], [33, 29], [25, 18], [30, 25], [27, 31]]) + rings([[18, 4], [26, 5], [34, 4]]) +
          man(alexEyes(ax, ay, "r"), R(ax + 6, ay + 8, 3, 1, "e"), "down") + closed + armUp) +
        st("zmla", 6, man(alexEyes(ax, ay, "r"), gape, "down") + peek + armUp + rings([[19, 3], [34, 3]]) + frames(
          bell(7, 2) + weed(7, 2) + drips([[21, 14], [29, 11], [31, 20], [25, 27]]),
          bell(8, 2) + weed(8, 2) + drips([[21, 19], [29, 16], [31, 26], [25, 32]]))) };
    },
    /* new shoes day. Alex stands on one leg and holds the other foot out over a shoebox: his walking shoe is brown and
       worn out, its sole flapping (grey, it could not be told from his trouser leg). The crab takes it by the toe and pulls; it comes off all at once, and he gets the
       smell of it full in the face, eyes crossed, green fumes going up. He throws it over his shoulder, lifts the lid
       off the box, and there is a bright yellow trainer in it. Then it is on Alex's foot, held out where the old one
       was, and the two of them cheer. The yellow of the trainers is the only yellow in the picture. */
    duoNewShoes: function () {
      var ax = 47, ay = 1, F = 20, SX = ax - 14, LY = ay + 21, SY = LY - 1, BX = 33;        // SX: the toe of the foot he holds out; LY: that leg's top row; BX: the box
      // a shoe in profile, ten by five, its toe to the left; flap: the old one's sole hanging open at the toe
      function upper(x, y, c) { return pix(x, y, ["......uuuu", ".....uuuuu", ".uuuuuuuuu", "uuuuuuuuuu"], { u: c }); }
      function old(x, y, flap) {
        return upper(x, y, "wd") + R(x + 7, y + 1, 2, 2, "wd2") + R(x + 3, y + 3, 1, 1, "wd2") +
          (flap ? R(x + 5, y + 4, 5, 1, "bn") + R(x + 2, y + 5, 3, 1, "bn") + R(x, y + 6, 2, 1, "bn") : R(x, y + 4, 10, 1, "bn"));
      }
      function trainer(x, y) { return upper(x, y, "tm") + R(x, y + 3, 2, 1, "pw") + R(x + 1, y + 2, 1, 1, "pw") + R(x + 4, y + 2, 1, 1, "pw") + R(x + 5, y + 1, 1, 1, "pw") + R(x + 6, y, 1, 1, "pw") + R(x + 8, y + 1, 2, 2, "tm2") + R(x, y + 4, 10, 1, "pw"); }
      // the box: shut, open with the trainer in it, and open and empty with its lid stood against it
      var body = R(BX, 31, 13, 6, "t") + R(BX + 4, 33, 5, 2, "pw");
      var shut = body + R(BX - 1, 29, 15, 2, "t2");
      var inside = R(BX, 29, 13, 2, "t2") + R(BX + 1, 30, 11, 1, "pw") + R(BX + 1, 29, 2, 1, "pw") + R(BX + 10, 29, 2, 1, "pw");
      var full = inside + trainer(BX + 1, 27) + body, empty = inside + R(BX + 5, 28, 3, 1, "pw") + body + R(BX - 3, 30, 2, 7, "t2");
      // Alex: the leg he stands on, and the other one straight out to the side, tucked up, or down
      function stand(c, sole, tall) { return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + 8, ay + 24, 4, 10 - (tall ? 1 : 0), "pa") + R(ax + 7, ay + 34 - (tall ? 1 : 0), 5, tall ? 2 : 1, c) + R(ax + 7, ay + 35, 5, 1, sole); }
      var out = R(ax - 3, LY, 7, 4, "pa"), cuff = R(ax - 4, LY, 1, 4, "pw"), sock = R(ax - 8, LY + 1, 4, 3, "pw") + cuff;
      var tucked = R(ax + 3, ay + 24, 4, 5, "pa") + R(ax + 2, ay + 29, 5, 2, "pw");
      function man(look, mouth, l, r) { return alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      var calm = alexMouth(ax, ay), grin = alexMouth(ax, ay, true), oh = R(ax + 6, ay + 8, 3, 2, "e");
      function bot(cx, y, face, l, r, n, spread) { return legsN(cx, y, n || 4, spread) + shell(cx, y) + face + arm(-1, cx, y, l) + arm(1, cx, y, r); }
      function glad(cx) { return eyes(cx, F, "happy") + blush(cx, F); }
      // the smell: wavy green lines going up; ph: which of the two frames
      function wig(x, y, n, ph) { var s = "", i; for (i = 0; i < n; i++) s += R(x + [0, 1, 2, 1][(i + ph) % 4], y - i, 2, 1, "gd"); return s; }
      function fumes(ph) { return wig(26, 16, 8, ph) + wig(31, 17, 9, ph + 2) + wig(19, 18, 6, ph + 1); }
      var Y3 = F + 2, crossed = R(2 + 7, Y3 + 4, 3, 3, "e") + R(2 + 13, Y3 + 4, 3, 3, "e") + R(2 + 2, Y3 + 8, 2, 1, "gd") + R(2 + 19, Y3 + 8, 2, 1, "gd");
      var LID = [[0, 7, 2, 1], [1, 1, 1, 6]];
      return { w: 68, h: 38, label: "The crab pulls Alex's worn-out shoe off, reels from the smell of it, and takes a bright yellow new trainer out of a shoebox for him", html:
        duoFloor() + alexHead(ax, ay) + alexTorso(ax, ay, "tee") +
        st("znsa", 1, shut + stand("wd", "m") + out + cuff + man("l", calm, "hip", "hip") + bot(6, F, gaze(6, F, 2, 0), "down", "down") + frames(old(SX, SY, false), old(SX, SY, true))) +
        st("znsa", 2, shut + stand("wd", "m") + out + sock + man("l", oh, "rip", "rip") + old(SX - 3, SY, true) +
          bot(3, F, eyes(3, F, "closed"), "down", "high", 4, true) + R(1, F - 3, 1, 2, "b") + R(27, F - 4, 1, 2, "b")) +
        st("znsa", 3, shut + stand("wd", "m") + out + sock + man("l", grin, "hip", "hip") + R(ax - 11, LY - 2, 1, 2, "pw") + R(ax - 12, LY + 2, 2, 1, "pw") + R(ax - 10, LY + 5, 1, 2, "pw") +
          bot(2, Y3, crossed, "down", "up", 2) + old(25, Y3 - 3, false) + frames(fumes(0), fumes(2))) +
        st("znsa", 4, full + stand("wd", "m") + tucked + man("l", grin, "down", "down") + bot(6, F, glad(6), "vee", LID) + R(BX - 4, 19, 15, 2, "t2") + star(BX + 6, 22, "pw") +
          old(1, 3, true) + R(10, 9, 3, 1, "m") + R(12, 12, 3, 1, "m") + R(11, 5, 2, 1, "m")) +
        st("znsa", 5, empty + stand("tm", "pw", true) + out + cuff + trainer(SX, SY) + alexEyes(ax, ay, "f") + grin + frames(
          alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1") + bot(6, F, glad(6), "vee", "high") + star(SX + 1, SY - 6, "pw") + star(SX + 9, SY - 4, "pw"),
          alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2") + bot(6, F, glad(6), "high", "high") + star(SX + 5, SY - 5, "pw"))) };
    },
    /* one more plate. Alex deadlifts a barbell, seen from the front: the plates are upright slabs at each end. While
       he lifts, the crab stands by with the next plate, seen face-on, a disc. Every time the bar is set down he puts
       it on: red, then blue, then yellow, each four squares taller. The third lift only just leaves the floor, and
       by then the crab is rolling up a green one as tall as himself. Alex holds up a flat hand. */
    duoOneMorePlate: function () {
      var ax = 9, ay = 1, cy = 20, HOME = 43, AT = 36, H = [5, 9, 13], PC = ["r", "kb", "y"];   // HOME, AT: the crab standing by, and at the end of the bar
      function bar(B, n) {                                 // the bar on row B with n plates a side, the smallest outermost
        var s = R(ax - 8, B, 31, 1, "gt"), i, h;
        for (i = 0; i < n; i++) { h = H[i]; s += R(ax - 8 + 2 * i, B - (h >> 1), 2, h, PC[i]) + R(ax + 21 - 2 * i, B - (h >> 1), 2, h, PC[i]); }
        return s;
      }
      function added(n) {                                  // a glint over the pair that has just gone on
        var top = 36 - H[n - 1];
        return star(ax - 9 + 2 * (n - 1), top - 4, "pw") + star(ax + 21 - 2 * (n - 1), top - 4, "pw");
      }
      function disc(c, r, cls) {                           // a plate face-on, standing on the floor: centre column c, radius r
        var s = "", m = 36 - r, k, a;
        for (k = -r; k <= r; k++) { a = Math.floor(Math.sqrt(r * r + r - k * k)); s += R(c - a, m + k, 2 * a + 1, 1, cls); }
        return s + R(c - 1, m - 1, 3, 3, "gt") + R(c, m, 1, 1, "e");
      }
      function legs(dy) {                                  // standing, or his hips dy rows down and his knees out
        if (!dy) return alexLegs(ax, ay);
        var hy = ay + 22 + dy;
        return R(ax + 3, hy, 9, 2, "pa") + R(ax + 1, hy + 2, 5, 33 - hy, "pa") + R(ax + 9, hy + 2, 5, 33 - hy, "pa") +
          R(ax, 35, 6, 1, "o") + R(ax, 36, 6, 1, "m") + R(ax + 9, 35, 6, 1, "o") + R(ax + 9, 36, 6, 1, "m");
      }
      // him dy rows down, the bar (iron) in front of him and his hands on it; l, r: his arms, "down" to hold the bar
      function man(dy, look, mouth, iron, l, r) {
        var y = ay + dy;
        return alexHead(ax, y) + alexTorso(ax, y, "tee") + legs(dy) + alexEyes(ax, y, look) + mouth(y) + iron + alexArm(-1, ax, y, l || "down") + alexArm(1, ax, y, r || "down");
      }
      function calm(y) { return alexMouth(ax, y); }
      function set(y) { return R(ax + 6, y + 8, 3, 1, "e"); }
      function grit(y) { return R(ax + 6, y + 7, 3, 2, "e"); }
      function red(y) { return grit(y) + R(ax + 3, y + 7, 2, 2, "cr") + R(ax + 10, y + 7, 2, 2, "cr"); }
      function bot(x, face, l) { return legsN(x, cy, 4) + shell(x, cy) + face + arm(-1, x, cy, l) + arm(1, x, cy, "down"); }
      var reach = [[13, 15, 2, 11]];                        // his arms at full stretch, to a bar that sits low
      var stop = [[15, 12, 5, 2], [20, 9, 2, 6]];           // his arm straight out at the crab, the hand flat and upright
      var sweat = R(ax - 2, ay + 6, 1, 2, "b") + R(ax + 16, ay + 4, 1, 2, "b") + R(ax + 17, ay + 9, 1, 2, "b");
      return { w: 68, h: 38, label: "Each time Alex sets his barbell down the crab adds a bigger plate, until he rolls up one as tall as himself and Alex holds up a hand", html:
        duoFloor() +
        st("zopa", 1, man(0, "f", calm, bar(24, 1)) + bot(HOME, gaze(HOME, cy, -1, 0), [[0, 7, 3, 1]]) + disc(40, 4, "kb")) +
        st("zopa", 2, man(6, "f", calm, bar(32, 2), reach, reach) + added(2) + bot(AT, gaze(AT, cy, -1, 1), "low")) +
        st("zopa", 3, man(0, "f", set, bar(24, 2)) + bot(HOME, gaze(HOME, cy, -1, 0), [[0, 3, 3, 1]]) + disc(41, 6, "y")) +
        st("zopa", 4, man(6, "f", calm, bar(30, 3)) + added(3) + bot(AT, gaze(AT, cy, -1, 1), "low")) +
        st("zopa", 5, man(3, "f", red, frames(bar(27, 3), bar(28, 3))) + shift(sweat, 0, 3) + bot(HOME, gaze(HOME, cy, -1, 0), "down") + disc(47, 8, "gd") + R(48, 19, 3, 1, "o")) +
        st("zopa", 6, man(0, "r", grit, bar(30, 3), "down", stop) + sweat + bot(HOME - 4, eyes(HOME - 4, cy, "happy") + blush(HOME - 4, cy), "down") +
          frames(disc(43, 8, "gd") + R(44, 19, 3, 1, "o"), disc(44, 8, "gd") + R(45, 19, 3, 1, "o"))) };
    },
    /* the days pile up. A tear-off calendar hangs over the crab's head. Alex tears the days off it, one, two, three,
       with his eyes on the calendar, and every page lands on the crab: over one eye, then over the other (a claw lifts
       its corner to see), and by day 8 he is a heap of paper on four legs with one eye showing. The heap walks off a
       few steps; Alex stops and stares at it; the crab bursts out and the pages fly. Every loose page keeps its red
       strip, its hard corners and an angle of its own (a white heap without them read as snow). */
    duoPagePile: function () {
      var cx = 12, F = 20, BX = cx + 7, ax = cx + 28, ay = 1, wx = cx - 6;    // BX: the calendar's left column (it is fourteen wide); wx: where the heap has walked to
      function big(n) { var rows = []; DIGITS[n].forEach(function (r) { var d = r.replace(/./g, "$&$&"); rows.push(d, d); }); return pix(BX + 4, 3, rows, { "#": "dz" }); }
      function block(n) { return R(BX, 0, 14, 2, "r") + R(BX + 3, 0, 2, 1, "k") + R(BX + 9, 0, 2, 1, "k") + R(BX, 2, 14, 12, "pw") + R(BX, 14, 14, 1, "gt") + big(n); }
      function page(x, y, lean) {                          // a torn-off page, eight by eight: lean 1 tips its top to the right, -1 to the left
        var s = "", q, dx;
        for (q = 0; q < 4; q++) {
          dx = lean > 0 ? 3 - q : lean < 0 ? q : 0;
          s += R(x + dx, y + 2 * q, 8, 2, q ? "pw" : "r") + (q ? R(x + dx + 7, y + 2 * q, 1, 2, "gt") : "");
        }
        return s + R(x + (lean < 0 ? 3 : 0), y + 7, 8, 1, "gt");
      }
      function flat(x, y) { return R(x + 1, y, 8, 1, "r") + R(x, y + 1, 9, 3, "pw") + R(x, y + 4, 9, 1, "gt"); }           // one lying nearly flat
      function walk(x, n) { return [x, x + 3, x + 18, x + 21].map(function (lx, i) { return R(lx, F + 13, 2, i % 2 === n ? 3 : 4, "o"); }).join(""); }
      function buried(x, n) {                              // the heap on its four legs, an eye showing through it; n: which pair of legs is off the floor (2: neither)
        return walk(x, n) + shell(x, F) + R(x + 16, F + 5, 3, 3, "e") +
          page(x + 12, 16, -1) + page(x + 1, 17, 1) + page(x + 20, 22, 0) + page(x - 3, 22, -1) + page(x + 5, 25, 0) + flat(x + 13, 29) + flat(x - 4, 30);
      }
      function man(look, mouth, l, r) { return alexBody(ax, ay) + look + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      var left = alexEyes(ax, ay, "l"), down = R(ax + 4, ay + 6, 1, 2, "e") + R(ax + 8, ay + 6, 1, 2, "e");
      var laugh = R(ax + 4, ay + 5, 2, 1, "e") + R(ax + 9, ay + 5, 2, 1, "e") + R(ax + 6, ay + 7, 3, 2, "e") + R(ax + 5, ay + 7, 1, 1, "mo") + R(ax + 9, ay + 7, 1, 1, "mo");
      var peek = [[0, 7, 2, 1], [1, 4, 1, 3], [0, 3, 1, 1]];
      return { w: 68, h: 38, label: "Alex tears day after day off a calendar and the pages bury the crab standing under it, until the crab bursts out of the heap", html:
        duoFloor() +
        st("zppa", 1, block(1) + legsN(cx, F, 4) + shell(cx, F) + gaze(cx, F, 0, -1) + arms(cx, F, "down") + man(left, alexMouth(ax, ay), "palm", "down")) +
        st("zppa", 2, block(2) + legsN(cx, F, 4) + shell(cx, F) + gaze(cx, F, 0, -1) + arms(cx, F, "down") + page(cx + 1, 19, -1) + man(left, alexMouth(ax, ay), "rip", "down")) +
        st("zppa", 3, block(3) + legsN(cx, F, 4) + shell(cx, F) + gaze(cx, F, 0, 1) + arm(-1, cx, F, "down") + arm(1, cx, F, peek) + page(cx + 1, 21, -1) + page(cx + 14, 16, 1) +
          man(left, alexMouth(ax, ay), "palm", "down")) +
        st("zppa", 4, block(8) + buried(cx, 2) + alexBody(ax, ay) + left + alexMouth(ax, ay) + alexArm(1, ax, ay, "down") + frames(alexArm(-1, ax, ay, "palm"), alexArm(-1, ax, ay, "rip"))) +
        st("zppa", 5, block(8) + buried(cx - 3, 0) + man(down, alexMouth(ax, ay), "palm", "down")) +
        st("zppa", 6, block(8) + buried(wx, 1) + man(down, R(ax + 6, ay + 8, 2, 2, "e"), "palm", "down")) +
        st("zppa", 7, block(8) + legsN(wx, F - 3, 4, true) + shell(wx, F - 3) + eyes(wx, F - 3, "happy") + blush(wx, F - 3) + arm(-1, wx, F - 3, "vee") + arm(1, wx, F - 3, "up") +
          man(laugh, "", "hip", "hip") + frames(
            page(2, 5, -1) + page(8, 8, 1) + page(31, 19, 0) + page(57, 9, 1) + page(56, 25, -1) + flat(30, 32) + flat(wx + 4, 32),
            page(0, 2, -1) + page(8, 6, 0) + page(31, 22, 0) + page(57, 6, 0) + page(57, 28, 1) + flat(30, 32) + flat(wx + 4, 32))) };
    },
    /* up the pole by dawn (one of Alex's own five: the training camp, acted out by the two of them). A pole as tall as
       the picture with a red pennant on its cap. Alex, in a wrap tunic and a red sash, has a heavy gold disc tied to
       each wrist: he jumps at the pole and they drag him off it, and he sits on the ground. Then he throws the two
       ribbons round the pole, leans back on the loop and walks up it while the moon crosses the sky. The sun is up
       when he gets to the top: he takes the pennant and holds it out, and the crab, who has shaken two pompoms at
       him all night, jumps. While he is on the pole he is seen from the side from the waist down. The sky is a
       panel behind them, so that it can turn from night to morning. */
    duoPoleDawn: function () {
      var cx = 4, F = 20, ax = 38, P = ax + 19, k, a, sun = "";      // P: the pole's left column; it is three wide
      var pole = R(P, 2, 3, 35, "wd") + R(P + 2, 2, 1, 35, "wd2") + R(P - 1, 0, 5, 2, "wd2");
      function flag(x, y) { return pix(x, y, ["...rrr", ".rrrrr", "rrrrrr", ".rrrrr", "...rrr"], { r: "r" }); }       // it points left, away from its staff
      function disc(x, y) { return R(x + 1, y, 3, 5, "tm") + R(x, y + 1, 5, 3, "tm") + R(x + 2, y + 2, 1, 1, "tm2"); }
      function moon(x) { return R(x + 2, 1, 3, 7, "ch") + R(x + 1, 2, 5, 5, "ch") + R(x, 3, 7, 3, "ch") + R(x + 2, 3, 1, 1, "gt") + R(x + 4, 5, 1, 1, "gt"); }
      for (k = -4; k <= 4; k++) { a = Math.floor(Math.sqrt(20 - k * k)); sun += R(13 - a, 6 + k, 2 * a + 1, 1, "y"); }
      sun += R(13, 0, 1, 1, "y") + R(13, 12, 1, 2, "y") + R(6, 6, 2, 1, "y") + R(19, 6, 2, 1, "y") + R(8, 1, 1, 1, "y") + R(18, 1, 1, 1, "y") + R(8, 11, 1, 1, "y") + R(18, 11, 1, 1, "y");
      var night = R(0, 0, 68, 37, "zpd3") + R(22, 12, 1, 1, "gt") + R(33, 5, 1, 1, "gt") + R(46, 1, 1, 1, "gt") + R(64, 4, 1, 1, "gt") + R(65, 31, 1, 1, "gt") + R(3, 10, 1, 1, "gt"),
        dawn = R(0, 0, 68, 31, "zpd4") + R(0, 31, 68, 6, "zpd5");
      function tunic(x, y) {                               // his torso's shape in cream, wrapped left over right, with a sash
        return R(x + 2, y + 11, 11, 1, "zpd1") + R(x, y + 12, 15, 3, "zpd1") + R(x + 2, y + 15, 11, 3, "zpd1") + R(x + 3, y + 18, 9, 4, "zpd1") +
          R(x + 6, y + 11, 3, 1, "sk") + R(x + 7, y + 12, 1, 1, "sk") + thread(x + 8, y + 13, x + 4, y + 17, "zpd2") + R(x + 4, y + 18, 1, 1, "zpd2") +
          R(x + 3, y + 19, 9, 2, "r");
      }
      var LEG = ["..........ppp", ".........ppppp", "........ppppppom", ".......pppp.ppom", "......pppp...pom", "pppppppppp....om", "ppppppppp", ".ppppppp"];
      function up(y, look, mouth) {                        // on the pole, his box starting on row y: a knee up, a foot flat on it
        return alexHead(ax, y) + tunic(ax, y) + pix(ax + 3, y + 17, LEG, { p: "pa", o: "o", m: "m" }) + alexEyes(ax, y, look) + mouth;
      }
      function loop(y) {                                   // the two ribbons round the pole, a fist on each, the discs hanging together beyond it
        return R(ax + 15, y + 12, 4, 2, "sk") + R(ax + 13, y + 15, 6, 2, "sk") + R(P, y + 12, 4, 2, "r") + R(P, y + 15, 4, 2, "r") + R(P + 3, y + 12, 1, 5, "r") +
          disc(P + 4, y + 10) + disc(P + 5, y + 16);
      }
      function pom(x, y) { return R(x + 1, y, 3, 5, "t") + R(x, y + 1, 5, 3, "t") + R(x + 3, y + 1, 1, 1, "t2") + R(x + 1, y + 2, 1, 1, "t2") + R(x + 3, y + 3, 1, 1, "t2"); }
      function poms(y, l, r) {                             // l, r: how far over his top each pompom is held (0: down at his side)
        return [[-1, l, cx - 4], [1, r, cx + 22]].map(function (s) {
          return s[1] ? arm(s[0], cx, y, [[0, 7, 2, 1], [1, 1 - s[1], 1, 6 + s[1]]]) + pom(s[2], y - 4 - s[1]) : arm(s[0], cx, y, "down") + pom(s[2], y + 10);
        }).join("");
      }
      function body(y, face) { return legsN(cx, y, 4, y < F - 2) + shell(cx, y) + face; }
      function shake(face) { return body(F, face) + frames(poms(F, 4, 2), poms(F, 2, 4)); }
      var glad = eyes(cx, F, "happy") + blush(cx, F), strain = R(ax + 6, 6 + 7, 3, 2, "e");
      var air = R(cx + 5, F + 14, 1, 3, "m") + R(cx + 11, F + 15, 1, 3, "m") + R(cx + 17, F + 14, 1, 3, "m");
      var top = up(0, "r", alexMouth(ax, 0, true)), held = alexArm(-1, ax, 0, [[15, 12, 2, 2], [17, 11, 2, 2], [19, 10, 2, 2]]) + R(ax - 6, 1, 1, 9, "k");
      var sat = alexHead(ax, 14) + tunic(ax, 14) + R(ax + 4, 20, 2, 1, "e") + R(ax + 9, 20, 2, 1, "e") + R(ax + 7, 22, 1, 1, "e") +          // down on the ground, his feet towards us, eyes shut
        alexArm(-1, ax, 14, [[13, 15, 2, 6]]) + alexArm(1, ax, 14, [[13, 15, 2, 6]]) + R(ax + 2, 31, 3, 1, "pa") + R(ax + 10, 31, 3, 1, "pa") +
        R(ax + 1, 32, 5, 5, "o") + R(ax + 2, 33, 3, 3, "m") + R(ax + 9, 32, 5, 5, "o") + R(ax + 10, 33, 3, 3, "m") +
        disc(ax - 6, 32) + R(ax - 1, 34, 1, 1, "r") + disc(ax + 16, 32) + R(ax + 15, 34, 1, 1, "r") +
        R(ax + 1, 9, 1, 3, "gt") + R(ax + 13, 8, 1, 3, "gt") + R(ax + 7, 7, 1, 3, "gt");
      return { w: 68, h: 38, label: "Alex, a heavy gold disc tied to each wrist, cannot climb a tall pole until he loops the ribbons round it; he reaches the pennant at sunrise, and the crab cheers him on with pompoms", html:
        duoFloor() +
        st("zpda", 1, night + moon(8) + pole + flag(P - 6, 2) + shake(gaze(cx, F, 1, 0)) + up(6, "r", strain) +
          R(ax + 15, 6 + 12, 9, 2, "sk") + R(P + 4, 6 + 14, 1, 2, "r") + disc(P + 2, 6 + 16) +
          R(ax - 2, 6 + 13, 2, 9, "sk") + R(ax - 2, 6 + 22, 1, 2, "r") + disc(ax - 4, 6 + 24) + R(ax + 1, 6 + 1, 1, 2, "b") + R(ax + 13, 6 + 3, 1, 2, "b")) +
        st("zpda", 2, night + moon(14) + pole + flag(P - 6, 2) + body(F, gaze(cx, F, 1, 1)) + poms(F, 0, 0) + sat) +
        st("zpda", 3, night + moon(20) + pole + flag(P - 6, 2) + body(F, gaze(cx, F, 1, 0)) + poms(F, 2, 2) + up(9, "r", alexMouth(ax, 9)) + loop(9)) +
        st("zpda", 4, night + moon(26) + pole + flag(P - 6, 2) + shake(gaze(cx, F, 1, -1)) + up(4, "r", alexMouth(ax, 4)) + loop(4)) +
        st("zpda", 5, dawn + sun + pole + flag(P - 6, 2) + shake(gaze(cx, F, 1, -1)) + top + R(ax + 15, 7, 2, 7, "sk") + R(ax + 13, 15, 6, 2, "sk") +
          R(P, 15, 4, 2, "r") + R(P + 3, 13, 1, 4, "r") + disc(P + 4, 10) + disc(P + 5, 16)) +
        st("zpda", 6, dawn + sun + pole + air + body(F - 4, eyes(cx, F - 4, "happy") + blush(cx, F - 4)) + poms(F - 4, 4, 4) + top + loop(0) + held + flag(ax - 12, 1)) +
        st("zpda", 7, dawn + sun + pole + shake(glad) + top + loop(0) + held + frames(flag(ax - 12, 1), flag(ax - 12, 2))) };
    },
    /* press once, print forever. The crab is the printer: up on a stand, a slot under his eyes. Alex presses his top
       and the paper comes, a chart on a long strip: down to the floor, into a pile at his feet, up to his knees, up
       to his waist, the crab shuddering away with his eyes shut. Alex presses again and it stops; then he holds a
       length of it up to read, standing in the rest of it. The strip is seven squares wide and its red line two. */
    duoPrintout: function () {
      var cx = 5, cy = 13, ax = 37, ay = 1, TX = cx + 8;       // TX: the left edge of the strip where it leaves the slot
      var stand = R(4, 30, 25, 7, "wd") + R(4, 30, 25, 1, "wd2") + R(4, 30, 1, 7, "wd2") + R(28, 30, 1, 7, "wd2");
      function strip(x, top, bottom, ph) {                 // the printout hanging: a red line wandering down it; ph moves the line along
        var s = R(x, top, 7, bottom - top + 1, "pw"), y;
        for (y = top; y <= bottom; y++) s += R(x + [1, 2, 3, 4, 4, 3, 2, 1][(y + ph) % 8], y, 2, 1, "r");
        return s;
      }
      function heap(n, R0) {                               // n folds of two rows each, climbing from the foot of the strip towards Alex and as far as column R0
        var s = "", j, L, E, y;
        for (j = 0; j < n; j++) {
          L = 11 + 3 * j + (j % 2); E = R0 - j - 2 * (j % 2); y = 35 - 2 * j;
          s += R(L, y, E - L + 1, 2, "pw") + R(L + 1, y + 1, E - L - 1, 1, "zpo1") + R(L + 5 + (j * 5) % 9, y, 2, 1, "r") + (E - L > 30 ? R(E - 7 - (j * 7) % 11, y, 2, 1, "r") : "");
        }
        return s;
      }
      var slot = R(cx + 6, cy + 9, 11, 1, "e");
      function bot(face, l) { return legs(cx, cy) + shell(cx, cy) + face + slot + arms(cx, cy, l || "low"); }
      var shut = eyes(cx, cy, "closed");
      function printing(bottom) {                          // he shudders, and the paper runs
        return frames(bot(shut) + strip(TX, cy + 10, bottom, 0) + R(cx - 2, cy + 1, 1, 3, "k") + R(cx + 24, cy + 1, 1, 3, "k"),
          shift(bot(shut), 1, 0) + strip(TX, cy + 10, bottom, 4) + R(cx - 3, cy + 3, 1, 3, "k") + R(cx + 26, cy + 3, 1, 3, "k"));
      }
      var still = strip(TX, cy + 10, 36, 0);                                                         // the paper has stopped: it hangs where it was
      function man(lean, look, mouth, l, r) {              // leaning, everything above his legs is two squares nearer the crab and one lower
        var x = ax - (lean ? 2 : 0), y = ay + (lean ? 1 : 0);
        return alexLegs(ax, ay) + alexHead(x, y) + alexTorso(x, y, "tee") + (look === "d" ? R(x + 4, y + 6, 1, 2, "e") + R(x + 8, y + 6, 1, 2, "e") : alexEyes(x, y, look)) +
          mouth(x, y) + alexArm(-1, x, y, l) + (r ? alexArm(1, x, y, r) : "");
      }
      function calm(x, y) { return alexMouth(x, y); }
      function grin(x, y) { return alexMouth(x, y, true); }
      function oh(x, y) { return R(x + 6, y + 7, 3, 2, "e"); }
      function hmm(x, y) { return R(x + 6, y + 8, 2, 1, "mo"); }
      var press = [[15, 11, 2, 2], [17, 10, 2, 2], [19, 9, 2, 2], [21, 8, 3, 2], [23, 10, 2, 1]];     // out over the crab, one finger down on his top
      var ticks = R(22, 9, 1, 2, "y") + R(20, 11, 2, 1, "y") + R(29, 8, 1, 2, "y");
      var raise = [[15, 11, 2, 2], [16, 5, 2, 6], [16, 3, 3, 2]];                     // up beside his head, the end of the strip in his fingers
      return { w: 68, h: 38, label: "Alex presses the crab like a button and the crab prints a chart on a strip of paper that piles up to Alex's waist before he can switch him off", html:
        duoFloor() + stand +
        st("zpoa", 1, bot(gaze(cx, cy, 1, -1)) + man(true, "l", calm, press, "down") + ticks) +
        st("zpoa", 2, printing(36) + man(false, "l", grin, "hip", "hip")) +
        st("zpoa", 3, printing(36) + man(false, "d", grin, "down", "down") + heap(3, 36)) +
        st("zpoa", 4, printing(36) + man(false, "d", hmm, "apart", "apart") + heap(5, 58)) +
        st("zpoa", 5, printing(36) + man(false, "l", oh, "cheer2", "cheer2") + R(ax + 15, ay + 3, 1, 2, "b") + heap(7, 62)) +
        st("zpoa", 6, bot(gaze(cx, cy, 0, 0, 4)) + still + man(true, "l", hmm, press, "down") + ticks + heap(7, 62)) +
        st("zpoa", 7, bot(eyes(cx, cy, "happy") + blush(cx, cy), "high") + still + man(false, "r", grin, "down") +
          strip(ax + 18, 3, 34, 2) + alexArm(1, ax, ay, raise) + heap(7, 62) + star(30, 5)) };
    },
    /* the puddle. Out walking, Alex hops over a puddle and waves the crab across. The crab crouches, jumps, and comes
       down in the middle of it: the water goes up in two sheets, and the one on Alex's side breaks over his head.
       He stands there dripping; the crab, in the empty puddle, is dry and pleased with himself. */
    duoPuddle: function () {
      var ay = 1, F = 20, ax = 50, PX = 26, K = { "#": "zpu1", "+": "zpu2" };
      var puddle = R(PX - 1, 37, 18, 1, "zpu1") + R(PX, 36, 16, 1, "zpu1") + R(PX + 3, 36, 4, 1, "zpu2") + R(PX + 10, 36, 2, 1, "zpu2");
      var damp = R(PX + 2, 37, 12, 1, "dz") + R(PX + 5, 37, 3, 1, "zpu1");
      function man(x, legs, eyes, mouth, l, r) { return alexHead(x, ay) + alexTorso(x, ay, "tee") + alexLegs(x, ay, legs) + eyes + mouth + alexArm(-1, x, ay, l) + alexArm(1, x, ay, r); }
      function bot(x, y, face, l, r, n) { return legsN(x, y, n || 4) + shell(x, y) + face + arm(-1, x, y, l) + arm(1, x, y, r); }
      var oh = R(ax + 6, ay + 8, 3, 2, "e"), shut = R(ax + 4, ay + 6, 2, 1, "e") + R(ax + 9, ay + 6, 2, 1, "e"),
        wide = R(ax + 4, ay + 5, 2, 2, "e") + R(ax + 9, ay + 5, 2, 2, "e");
      var AWAY = [[15, 13, 2, 3], [16, 16, 2, 5], [16, 21, 2, 2]];             // held off his wet sides
      // the two sheets as he lands
      var upL = pix(8, 20, ["..#", "#", "...##", "..###", "...###", "....###", "....####", ".....###", ".....####", "......####", "......+###", ".......####", ".......+####", "........####", "........+####", ".........####", ".........#####"], K);
      var upR = pix(45, 13, ["...#", "", ".#..#", "..##", ".###", ".####", ".###+", "####+", "####", "#+##", "#+###", "#+###", "#####", "####", "####", "#+###", "#+###", "#####", "####", "#####", "#####", "#####", "#####", "#####"], K);
      // and a moment later: the near one falling apart, the far one a wave that breaks over his head
      var fallL = R(10, 21, 2, 2, "zpu1") + R(15, 25, 2, 2, "zpu1") + R(6, 27, 2, 2, "zpu1") + R(12, 30, 2, 2, "zpu1") + R(18, 31, 2, 2, "zpu1") + R(8, 34, 2, 2, "zpu1") + R(16, 35, 4, 2, "zpu1");
      var wave = pix(45, 0, [".......############", ".....######+++++#####", "...######........#####", "..#####+..........####", "..#####+...........+++", ".######+.............#", ".#####+", ".#####+",
        "######+", "#+####+", "#+#####+", "#+#####+", "#+#####+", "##+####+", "##+#####", "##+#####", ".#+#####", ".#+#####", "##+#####", "########", "########",
        "#+#####", "#+#####", "#+#####", ".+#####", ".#####", "######", "##+###", "##+###", "##+###", "######", "######", ".#####", "######", "######", "######", "######"], K);
      // soaked: his hair down flat, his shoulders dark, drips, and a puddle of his own
      var wet = R(ax + 8, ay + 3, 3, 1, "hr") + R(ax + 3, ay + 4, 9, 1, "hr") + R(ax + 3, ay + 5, 1, 3, "hr") + R(ax + 11, ay + 5, 1, 2, "hr") + R(ax + 7, ay + 5, 1, 1, "hr") +
        R(ax + 2, ay + 11, 11, 1, "te2") + R(ax, ay + 12, 15, 2, "te2");
      var pool = R(ax - 4, 37, 22, 1, "zpu1") + R(ax - 1, 36, 3, 1, "zpu1") + R(ax + 13, 36, 3, 1, "zpu1");
      function drips(d) {
        return [[-3, 8, 2], [16, 5, 2], [-4, 26, 1], [17, 25, 1], [-2, 16, 1], [7, 0, 1], [13, 9, 1]].map(function (p) { return R(ax + p[0], ay + p[1] + d, p[2], 2, "zpu1"); }).join("");
      }
      var streaks = R(30, 32, 1, 3, "m") + R(34, 33, 1, 2, "m") + R(38, 32, 1, 3, "m");
      return { w: 68, h: 38, label: "Alex hops over a puddle; the crab jumps after him, lands in the middle of it, and the splash soaks Alex", html:
        duoFloor() +
        st("zpua", 1, puddle + streaks + man(27, "tuck", alexEyes(27, ay, "r"), alexMouth(27, ay, true), "rip", "rip") + bot(2, F, gaze(2, F, 1, -1), "down", "down")) +
        st("zpua", 2, puddle + bot(2, F, gaze(2, F, 1, 1), "down", "down") + alexHead(ax, ay) + alexTorso(ax, ay, "tee") + alexLegs(ax, ay) + alexEyes(ax, ay, "l") + alexMouth(ax, ay, true) + alexArm(1, ax, ay, "down") +
          frames(alexArm(-1, ax, ay, "palm"), alexArm(-1, ax, ay, "rip"))) +
        st("zpua", 3, puddle + bot(2, F + 2, gaze(2, F + 2, 1, 0, 2), "down", "down", 2) + man(ax, "std", alexEyes(ax, ay, "l"), alexMouth(ax, ay, true), "palm", "down")) +
        st("zpua", 4, puddle + R(15, 26, 1, 3, "m") + R(21, 27, 1, 3, "m") + R(27, 26, 1, 3, "m") + bot(10, 9, R(15, 14, 3, 1, "e") + R(26, 14, 3, 1, "e"), "vee", "vee") +
          man(ax, "std", alexEyes(ax, ay, "l"), oh, "down", "down")) +
        st("zpua", 5, man(ax, "std", wide, oh, "down", "down") + bot(22, F + 2, gaze(22, F + 2, 0, 0, 4), "out", "out", 2) + upL + upR) +
        st("zpua", 6, man(ax, "std", shut, alexMouth(ax, ay), "down", "down") + bot(22, F, gaze(22, F, 1, -1), "low", "low") + damp + fallL + wave) +
        st("zpua", 7, man(ax, "std", alexEyes(ax, ay, "f"), alexMouth(ax, ay), AWAY, AWAY) + wet + pool + damp + frames(
          drips(0) + bot(22, F, eyes(22, F, "happy") + blush(22, F), "hip", "hip"),
          drips(4) + bot(22, F, eyes(22, F, "happy") + blush(22, F), "out", "out"))) };
    },
    /* the coach adds himself. A cable machine: a beam on a post, a pulley at each end, and a yellow cable from the bar
       in Alex's hands over both of them to a weight stack. He sits and pulls the bar down behind his neck and the
       stack goes up exactly as far as the bar came down: easy. So the crab hops on to the stack. The next pull gets
       it part of the way; the one after gets it all the way, and the crab rides up to the beam with his arms out.
       Then down, and he wants another. */
    duoPulleyRide: function () {
      var ax = 5, y0 = 7, SX = 33, CC = 38, cx = 27, SC = 45, cy = 20;   // y0: Alex's box, sitting; SX: the stack's left edge; CC: the column its cable hangs on; SC: the crab, standing by
      var frame = R(0, 0, 46, 2, "dz3") + R(0, 2, 2, 35, "dz3") + R(SX + 2, 2, 1, 35, "dz") + R(SX + 8, 2, 1, 35, "dz") +
        R(ax + 6, 2, 3, 2, "k") + R(CC - 1, 2, 3, 2, "k") + R(ax + 7, 2, CC - ax - 6, 1, "tm");
      var stool = R(ax, y0 + 24, 15, 1, "dz3") + R(ax, y0 + 25, 1, 5, "dz3") + R(ax + 14, y0 + 25, 1, 5, "dz3");
      var seated = R(ax + 3, y0 + 22, 9, 2, "pa") + R(ax + 2, y0 + 24, 5, 2, "pa") + R(ax + 8, y0 + 24, 5, 2, "pa") + R(ax + 3, y0 + 26, 3, 2, "pa") + R(ax + 9, y0 + 26, 3, 2, "pa") +
        R(ax + 2, y0 + 28, 5, 1, "o") + R(ax + 2, y0 + 29, 5, 1, "m") + R(ax + 8, y0 + 28, 5, 1, "o") + R(ax + 8, y0 + 29, 5, 1, "m");
      var UP = [[13, 6, 2, 6], [15, -2, 2, 9]], HALF = [[15, 3, 2, 11]], DOWN = [[15, 10, 2, 5], [13, 14, 3, 2]];
      // Alex with the bar `drop` rows below where it hangs: the cable and the bar go behind his head, his hands on the bar's ends
      function man(drop, pose, face) {
        var bar = y0 - 2 + drop;
        return R(ax + 7, 4, 1, bar - 4, "tm") + R(ax - 2, bar, 19, 1, "k") +
          alexHead(ax, y0) + alexTorso(ax, y0, "tee") + face + alexArm(-1, ax, y0, pose) + alexArm(1, ax, y0, pose);
      }
      // the stack `rise` rows off the floor on its cable: three slabs
      function stack(rise) {
        var top = 29 - rise;
        return R(CC, 4, 1, top - 4, "tm") + R(SX, top, 11, 8, "zpr1") + R(SX, top + 2, 11, 1, "zpr2") + R(SX, top + 5, 11, 1, "zpr2") + R(SX + 4, top + 3, 3, 1, "k");
      }
      function rider(rise, face, l, r) { var y = 16 - rise; return legsN(cx, y, 2) + shell(cx, y) + face(y) + (l ? arm(-1, cx, y, l) + arm(1, cx, y, r || l) : ""); }
      function by(face) { return legs(SC, cy) + shell(SC, cy) + face; }
      function open(dx, dy) { return function (y) { return gaze(cx, y, dx || 0, dy || 0); }; }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      var calm = alexEyes(ax, y0, "f") + alexMouth(ax, y0), easy = alexEyes(ax, y0, "f") + alexMouth(ax, y0, true), look = alexEyes(ax, y0, "r") + alexMouth(ax, y0);
      var shut = R(ax + 4, y0 + 6, 2, 1, "e") + R(ax + 9, y0 + 6, 2, 1, "e"), red = R(ax + 3, y0 + 7, 2, 1, "cr") + R(ax + 10, y0 + 7, 2, 1, "cr");
      var strain = shut + red + R(ax + 6, y0 + 7, 3, 2, "e"), spent = R(ax + 5, y0 + 6, 1, 2, "e") + R(ax + 9, y0 + 6, 1, 2, "e") + R(ax + 6, y0 + 7, 3, 3, "e");
      var dust = R(SX - 3, 35, 2, 2, "gt") + R(SX - 5, 33, 2, 1, "gt") + R(SX + 12, 35, 2, 2, "gt") + R(SX + 15, 33, 2, 1, "gt") + R(SX - 2, 32, 1, 1, "gt") + R(SX + 13, 31, 1, 1, "gt");
      return { w: 68, h: 38, label: "Alex pulls down on a cable machine and its weight stack goes up; the crab sits on the stack, and the next pull lifts him to the top", html:
        duoFloor() + frame + stool + seated +
        st("zpra", 1, man(0, UP, calm) + stack(0) + by(gaze(SC, cy, -1, 0))) +
        st("zpra", 2, man(12, DOWN, easy) + stack(12) + by(gaze(SC, cy, -1, -1)) + star(SC + 10, 13)) +
        st("zpra", 3, man(0, UP, look) + stack(0) + rider(0, open(-1, 0), "down")) +
        st("zpra", 4, man(5, HALF, strain) + R(ax + 19, y0 + 1, 1, 2, "b") + stack(5) + rider(5, open(0, 0), "out")) +
        st("zpra", 5, man(12, DOWN, strain) + R(ax + 13, y0 + 2, 1, 2, "b") + R(ax + 1, y0 + 4, 1, 2, "b") + stack(12) +
          frames(rider(12, glad, "high", "low"), rider(12, glad, "low", "high"))) +
        st("zpra", 6, man(0, UP, spent) + R(ax + 19, y0 + 3, 1, 2, "b") + stack(0) + dust + rider(0, glad, "low", "vee")) };
    },
    /* the crab is the audiobook. Alex, in big headphones, holds out the plug of their cord, and it goes into the top
       of the crab. The crab holds a big open book out at his side and reads it out, walking backwards ahead of Alex:
       the words go up the cord in pulses and Alex strolls after him with his eyes shut. Nobody is looking where the
       crab is going, and he backs into a lamp post: the book drops, the cord yanks the headphones down round Alex's
       neck, and the crab sits against the post seeing stars with the book face down on the pavement. (The book is
       held beside him because on his front, under his eyes, its two cream pages read as a mouth full of teeth.) */
    duoReadAloud: function () {
      var ay = 1, F = 20, PX = 63;                          // PX: the lamp post's left column
      var post = R(PX, 9, 3, 25, "dz3") + R(PX, 9, 1, 25, "gt") + R(PX - 1, 34, 5, 3, "dz3") + R(PX - 1, 8, 5, 1, "dz3") + R(PX - 2, 7, 7, 1, "dz3") +
        R(PX - 2, 2, 7, 1, "dz3") + R(PX - 1, 1, 5, 1, "dz3") + R(PX - 2, 3, 1, 4, "dz3") + R(PX + 4, 3, 1, 4, "dz3") + R(PX - 1, 3, 5, 4, "y") + R(64, 37, 4, 1, "m");
      function stride(x, n) {                               // n: which foot is off the floor (2: neither)
        if (n === 2) return alexLegs(x, ay);
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(x + 3, ay + 22, 9, 2, "pa") + R(x + up, ay + 24, 4, 8, "pa") + R(x + up - 1, ay + 32, 5, 1, "o") + R(x + up - 1, ay + 33, 5, 1, "m") +
          R(x + dn, ay + 24, 4, 10, "pa") + R(x + dn - 1, ay + 34, 5, 1, "o") + R(x + dn - 1, ay + 35, 5, 1, "m");
      }
      function cans(x) { return R(x + 3, ay - 1, 9, 1, "k") + R(x + 2, ay, 1, 4, "k") + R(x + 12, ay, 1, 4, "k") + R(x, ay + 4, 3, 5, "t") + R(x + 12, ay + 4, 3, 5, "t"); }   // the headphones, on
      function collar(x) { return R(x + 5, ay + 11, 5, 1, "k") + R(x + 2, ay + 10, 3, 4, "t") + R(x + 10, ay + 10, 3, 4, "t"); }                                               // and pulled down round his neck
      function man(x, n, eyes, mouth, l, r) { return alexHead(x, ay) + alexTorso(x, ay, "tee") + stride(x, n) + eyes + mouth + alexArm(-1, x, ay, l) + alexArm(1, x, ay, r); }
      function shut(x) { return R(x + 4, ay + 6, 2, 1, "e") + R(x + 9, ay + 6, 2, 1, "e"); }
      // the cord from one square to another; ph 0 or 1: the words going up it, a white bead every six squares
      function cord(x0, y0, x1, y1, ph) {
        var s = "", dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, e2, i = 0;
        for (;;) {
          s += R(x0, y0, 1, 1, "t") + (ph !== undefined && i % 6 === ph * 3 + 1 ? R(x0 - 1, y0 - 1, 3, 2, "pw") : "");
          if (x0 === x1 && y0 === y1) break;
          e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } i++;
        }
        return s;
      }
      function jack(cx, y) { return R(cx + 2, y - 2, 3, 2, "k"); }             // the plug, in the top of him
      function wire(ax, hy, cx, y, ph) { return cord(ax + 15, hy, cx + 3, y - 3, ph); }
      function book(x, y) {                                 // open, thirteen across and ten tall: the cover's edge and two cream pages
        return R(x, y, 13, 10, "cp2") + R(x + 1, y + 1, 5, 8, "fl") + R(x + 7, y + 1, 5, 8, "fl") + R(x + 5, y + 1, 1, 8, "bn") + R(x + 7, y + 1, 1, 8, "bn");
      }
      function walk(cx, n) { return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, F + 13, 2, i % 2 === n ? 3 : 4, "o"); }).join(""); }
      function reader(cx, n, face) {                        // the book out at his side in one claw
        return walk(cx, n) + shell(cx, F) + face + jack(cx, F) + arm(-1, cx, F, [[0, 7, 2, 1]]) + arm(1, cx, F, "down") + book(cx - 15, F - 1);
      }
      function stroll(ax, cx, n) {
        return man(ax, n, shut(ax), alexMouth(ax, ay, true), n ? "swing" : "down", "down") + cans(ax) + reader(cx, n, gaze(cx, F, -2, 0)) + wire(ax, ay + 6, cx, F, n);
      }
      var OFFER = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 10, 2, 2]];
      var wide = R(8 + 4, ay + 5, 2, 2, "e") + R(8 + 9, ay + 5, 2, 2, "e"), oh = R(8 + 6, ay + 8, 3, 2, "e");
      // on the pavement, open, its pages up
      var dropped = pix(24, 32, [".ffff...ffff.", "ffffff.ffffff", "fffffbfbfffff", "cffffbcbffffc", "ccccccccccccc"], { c: "cp2", f: "fl", b: "bn" });
      var S = F + 3;                                        // sat down against the post
      var dazed = legsN(40, S, 1) + shell(40, S) + R(44, S + 3, 3, 3, "e") + R(57, S + 6, 3, 3, "e") + arm(-1, 40, S, "down") + jack(40, S);
      return { w: 68, h: 38, label: "Alex, in headphones plugged into the crab, strolls with his eyes shut while the crab walks backwards reading a book aloud, until the crab backs into a lamp post", html:
        duoFloor() + post +
        st("zraa", 1, man(2, 2, alexEyes(2, ay, "r"), alexMouth(2, ay), "down", OFFER) + cans(2) + thread(17, ay + 6, 22, ay + 9, "t") + R(23, ay + 9, 3, 2, "k") +
          reader(34, 2, gaze(34, F, -2, -1)).replace(jack(34, F), "")) +
        st("zraa", 2, man(2, 2, alexEyes(2, ay, "r"), alexMouth(2, ay, true), "down", "down") + cans(2) + reader(34, 2, eyes(34, F, "happy") + blush(34, F)) + wire(2, ay + 6, 34, F) + star(41, F - 8)) +
        st("zraa", 3, frames(stroll(2, 34, 0), stroll(2, 34, 1))) +
        st("zraa", 4, frames(stroll(5, 37, 0), stroll(5, 37, 1))) +
        st("zraa", 5, man(8, 2, wide, oh, "rip", "rip") + cans(8) + wire(8, ay + 6, 40, F) + walk(40, 2) + shell(40, F) + gaze(40, F, 0, -1, 4) + arm(-1, 40, F, "vee") + jack(40, F) +
          book(23, F + 5) + R(26, F + 1, 1, 3, "m") + R(32, F + 1, 1, 3, "m") + star(55, 11) + star(59, 15) + R(52, 16, 2, 1, "y") + R(57, 9, 1, 2, "y")) +
        st("zraa", 6, man(8, 2, alexEyes(8, ay, "r"), alexMouth(8, ay), "down", "hip") + collar(8) + cord(21, ay + 12, 43, S - 3) + dazed + dropped +
          frames(star(48, S - 7) + star(57, S - 9), star(52, S - 10) + star(59, S - 5))) };
    },
    /* room for two. Alex has his old trousers on over his own: a big brown pair that he has to hold up at both
       sides. He pulls the waistband out at arm's length to show the room in them, and the crab takes it as an
       invitation: he crouches, jumps and lands in the gap, the cloth stretching round him, his eyes and claws over
       the waistband. A hand on his head and a thumbs up. Then the pair gives way and ends up round their feet. */
    duoRoomForTwo: function () {
      var ax = 38, ay = 1, F = 20, B = 23, LL = ax - 1, RR = ax + 15;       // B: the row the old pair's waistband is on · LL, RR: its legs' outer seams
      // the old pair from the front: the waistband from column L to column Rt, with its belt loops, and the cloth running in from its ends
      // to the two legs over `drop` rows. pouch: the cloth out on the left hangs as a bag instead (somebody is in it)
      function pair(L, Rt, drop, pouch) {
        var s = R(L, B, Rt - L + 1, 2, "zrt2"), r, t, a, b, x;
        for (x = ax + 2; x > L + 1; x -= 5) s += R(x, B, 1, 2, "zrt1");
        for (x = ax + 12; x < Rt - 1; x += 5) s += R(x, B, 1, 2, "zrt1");
        for (r = 0; r < 9; r++) {
          t = Math.min(1, r / drop); a = pouch ? LL : Math.round(L + (LL - L) * t); b = Math.round(Rt + (RR - Rt) * t);
          s += r < 3 ? R(a, B + 2 + r, b - a + 1, 1, "zrt1") : R(a, B + 2 + r, ax + 7 - a, 1, "zrt1") + R(ax + 8, B + 2 + r, b - ax - 7, 1, "zrt1");
        }
        if (pouch) s += R(L, B + 2, LL - L, 3, "zrt1") + R(L + 1, B + 5, LL - L - 1, 2, "zrt1") + R(L + 3, B + 7, LL - L - 3, 1, "zrt1") + R(LL - 8, B + 8, 8, 1, "zrt1") + R(LL - 4, B + 9, 4, 1, "zrt1") +
          R(L + 5, B + 4, 6, 1, "zrt3") + R(L + 13, B + 5, 7, 1, "zrt3") + R(LL - 5, B + 6, 4, 1, "zrt3");   // and pulls on his leg: three creases
        return s + R(LL, B + 11, 8, 1, "zrt2") + R(ax + 8, B + 11, 8, 1, "zrt2") + R(ax + 7, B + 2, 1, 3, "zrt2") + R(ax + 7, B, 1, 1, "pw");
      }
      function inside(L, Rt) { return R(L + 1, B - 2, Rt - L - 1, 2, "zrt3"); }      // the far side of the waistband, seen over the near one
      function man(look, mouth, l, r) { return (look.length < 2 ? alexEyes(ax, ay, look) : look) + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      function bot(x, y, n, face, l, r) { return legsN(x, y, n, n < 4) + shell(x, y) + face + arm(-1, x, y, l) + arm(1, x, y, r || l); }
      var grin = alexMouth(ax, ay, true), gasp = R(ax + 6, ay + 8, 3, 2, "e");
      var peer = R(ax + 4, ay + 6, 1, 2, "e") + R(ax + 9, ay + 6, 1, 2, "e");                                // down and to the left, into the gap
      var hold = [[13, 15, 2, 5], [15, 19, 2, 3], [17, 21, 2, 3]];                                              // a fist on the waistband at his side
      var pull = [[15, 13, 2, 3], [17, 15, 2, 3], [19, 17, 2, 3], [21, 19, 2, 3], [22, 21, 2, 3]];              // the waistband out at arm's length
      var pat = [[15, 13, 2, 2], [17, 13, 3, 2]];                                                               // a hand on the crab's head
      var thumb = [[15, 12, 4, 2], [17, 9, 2, 3], [16, 6, 4, 3], [16, 4, 2, 2], [18, 8, 2, 1, "sk2"]];            // a fist, the thumb up
      var cx = 14, cy = 16;                                                                                  // where he hangs in the gap
      var claws = R(cx + 1, B - 1, 2, 4, "o") + R(cx + 20, B - 1, 2, 4, "o");
      var heap = R(11, 32, 44, 5, "zrt1") + R(13, 30, 9, 2, "zrt1") + R(24, 31, 10, 1, "zrt1") + R(36, 29, 15, 3, "zrt1") + R(52, 31, 2, 1, "zrt1") +
        R(13, 30, 6, 1, "zrt2") + R(27, 31, 5, 1, "zrt2") + R(38, 29, 9, 1, "zrt2") + R(17, 34, 8, 1, "zrt2") + R(44, 33, 6, 1, "zrt2") + R(ax + 7, 30, 1, 1, "pw");
      function air(x, y) { return R(x + 5, y + 19, 1, 3, "m") + R(x + 11, y + 20, 1, 3, "m") + R(x + 17, y + 19, 1, 3, "m"); }
      return { w: 68, h: 38, label: "Alex holds out the waistband of his old, far bigger trousers, and the crab jumps into the spare room in them", html:
        duoFloor() +
        st("zrta", 1, inside(ax - 4, ax + 18) + alexBody(ax, ay) + pair(ax - 4, ax + 18, 3) + man("f", grin, hold, hold) + bot(2, F, 4, gaze(2, F, 2, 0), "down")) +
        st("zrta", 2, inside(ax - 9, RR) + alexBody(ax, ay) + pair(ax - 9, RR, 7) + man(peer, grin, pull, "hip") + bot(2, F, 4, gaze(2, F, 2, 0, 4), "down")) +
        st("zrta", 3, inside(ax - 9, RR) + alexBody(ax, ay) + pair(ax - 9, RR, 7) + man(peer, grin, pull, "hip") + bot(2, F + 2, 2, gaze(2, F + 2, 2, -1), "down")) +
        st("zrta", 4, inside(ax - 9, RR) + alexBody(ax, ay) + pair(ax - 9, RR, 7) + man("l", gasp, pull, "hip") + R(5, 36, 17, 1, "m") + air(5, 5) + bot(5, 5, 4, gaze(5, 5, 2, 1), "vee")) +
        st("zrta", 5, inside(cx - 2, RR) + alexBody(ax, ay) + shell(cx, cy) + eyes(cx, cy, "happy") + pair(cx - 2, RR, 1, true) + claws + man("f", grin, pat, thumb) +
          frames(star(6, 12) + star(60, 14), star(8, 8) + star(61, 18))) +
        st("zrta", 6, alexBody(ax, ay) + shell(cx, F) + eyes(cx, F, "happy") + blush(cx, F) + heap + alexEyes(ax, ay, "f") + gasp +
          frames(alexArm(-1, ax, ay, "cheer1") + alexArm(1, ax, ay, "cheer1"), alexArm(-1, ax, ay, "cheer2") + alexArm(1, ax, ay, "cheer2"))) };
    },
    /* anchored against the sofa. A plump sofa stands at one side and Alex is making for it, both arms out, with a
       rope round his waist; the crab has the other end and is dragged along behind him. Then the crab digs in, one
       big arm on the rope: Alex is held at full stretch, tipped right over the sofa with his fingertips just short
       of it. The crab hauls him back upright, and Alex turns round and gives him a thumbs up. He is tipped in one
       piece: his squares are turned about the foot he leans on. */
    duoSofaAnchor: function () {
      var cy = 20, HX = 43, SX = 49, ax = HX - 13, ay = 1;   // HX: the outer corner of the foot he tips about. Upright, his box starts at ax
      // the sofa, 19 across: a low back, round at the top, two fat arms, two seat cushions and the front under them. Its lit edges and its cushions are the paler plum
      var sofa = R(SX + 4, 25, 11, 1, "zsa2") + R(SX + 3, 26, 13, 4, "zsa1") + R(SX + 9, 26, 1, 4, "zsa3") +
        R(SX + 1, 27, 2, 1, "zsa2") + R(SX, 28, 4, 8, "zsa1") + R(SX + 16, 27, 2, 1, "zsa2") + R(SX + 15, 28, 4, 8, "zsa1") +
        R(SX + 4, 30, 11, 3, "zsa2") + R(SX + 9, 30, 1, 3, "zsa3") + R(SX + 4, 33, 11, 3, "zsa1") + R(SX + 4, 33, 11, 1, "zsa3") +
        R(SX + 1, 36, 2, 1, "wd2") + R(SX + 16, 36, 2, 1, "wd2");
      function grid(html) {                                // the squares of a drawing, by "column,row"
        var g = {};
        html.replace(/x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" class="([^"]*)"/g, function (m, x, y, w, h, c) {
          for (var i = 0; i < +w; i++) for (var j = 0; j < +h; j++) g[(+x + i) + "," + (+y + j)] = c;
        });
        return g;
      }
      function trig(deg) { var a = deg * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; }
      function tipped(M, deg) {                            // the drawing M (made at 0, 0) tipped deg degrees towards the sofa
        var t = trig(deg), c = t[0], s = t[1], out = "", X, Y, dx, dy, k, run, start;
        for (Y = 0; Y < 37; Y++) {
          run = null;
          for (X = 0; X <= 68; X++) {
            dx = X + .5 - HX; dy = 37 - (Y + .5);
            k = (X < 68 && M[Math.floor(dx * c - dy * s + 13) + "," + Math.floor(36 - (dx * s + dy * c))]) || null;
            if (k !== run) { if (run) out += R(start, Y, X - start, 1, run); run = k; start = X; }
          }
        }
        return out;
      }
      function where(deg, px, py) { var t = trig(deg), u = px + .5 - 13, v = 36 - py - .5; return [Math.floor(HX + u * t[0] + v * t[1]), Math.floor(37 + u * t[1] - v * t[0])]; }   // where a square of his lands once he is tipped
      function dots(deg, list, cls) { return list.map(function (p) { var q = where(deg, p[0], p[1]); return R(q[0], q[1], 1, 1, cls); }).join(""); }
      var EYES = [[5, 5], [5, 6], [10, 5], [10, 6]], GRIN = [[6, 8], [7, 8], [8, 8], [5, 7], [9, 7]], FLAT = [[6, 8], [7, 8], [8, 8]];
      var reach = R(15, 12, 8, 2, "sk") + R(13, 15, 9, 2, "sk"), belt = R(3, 19, 9, 2, "sd") + R(2, 19, 1, 2, "sd2");      // both arms out towards it; the rope round his waist
      function step(up, dn) { return R(3, 22, 9, 2, "pa") + R(up, 24, 4, 8, "pa") + R(up - 1, 32, 5, 1, "o") + R(up - 1, 33, 5, 1, "m") + R(dn, 24, 4, 10, "pa") + R(dn - 1, 34, 5, 1, "o") + R(dn - 1, 35, 5, 1, "m"); }
      var top = alexHead(0, 0) + alexTorso(0, 0, "tee") + reach + belt, WALK = [grid(top + step(3, 8)), grid(top + step(8, 3))], LEAN = grid(top + alexLegs(0, 0));
      function rope(x0, y0, x1, y1) { return thread(x0, y0, x1, y1, "sd") + thread(x0, y0 + 1, x1, y1 + 1, "sd"); }
      function held(deg, M, mouth, mcls, x0, y0) {         // him tipped, his face, and the rope from the crab's claw at (x0, y0) to his waist
        var w = where(deg, 2, 19);
        return tipped(M, deg) + dots(deg, EYES, "e") + dots(deg, mouth, mcls) + rope(x0, y0, w[0] - 1, w[1]);
      }
      function bot(cx, y, n, spread, face, l, r) { return legsN(cx, y, n, spread) + shell(cx, y) + face + (l ? arm(-1, cx, y, l) : "") + (r ? arm(1, cx, y, r) : ""); }
      function big(cx, y) { return R(cx + 23, y + 5, 5, 2, "o") + R(cx + 24, y + 4, 3, 1, "o") + R(cx + 26, y - 2, 2, 7, "o"); }   // the big arm, bent up: its claw is on rows y-2 and y-1
      function dragged(cx, n, d) {                         // on stick arms, skidding after him as he walks (n: which foot is off the floor)
        return bot(cx, cy, 4, false, gaze(cx, cy, 2, 0, 4), "out", "high") + held(11, WALK[n], GRIN, "mo", cx + 27, cy + 3) + d;
      }
      function dug(cx, deg, d) {                           // dug in, low, the big arm on the rope
        var y = cy + 2;
        return bot(cx, y, 2, true, gaze(cx, y, 1, 1, 2), "down") + big(cx, y) + held(deg, LEAN, FLAT, "mo", cx + 28, y - 2) + d;
      }
      function man(look, mouth, l, r) { return alexBody(ax, ay) + shift(belt, ax, ay) + alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, l) + (r ? alexArm(1, ax, ay, r) : ""); }
      // a thumbs up: the arm out and up, a fist five across with the fingers curled, the thumb standing at its inner side
      var thumb = R(ax + 15, ay + 12, 3, 2, "sk") + R(ax + 17, ay + 9, 2, 4, "sk") + R(ax + 16, ay + 5, 5, 4, "sk") + R(ax + 16, ay + 2, 2, 3, "sk") + R(ax + 18, ay + 6, 3, 1, "sk2") + R(ax + 18, ay + 8, 3, 1, "sk2");
      var slack = R(ax, ay + 21, 2, 11, "sd") + R(ax - 1, 33, 2, 2, "sd") + R(27, 35, ax - 27, 2, "sd") + R(26, 32, 2, 4, "sd");                          // the rope let go: down from his hip, along the floor, up to the claw
      var glad = eyes(2, cy, "happy") + blush(2, cy);
      return { w: 68, h: 38, label: "Alex strains towards a plump sofa and the crab, on the other end of a rope round his waist, digs in and hauls him back", html: duoFloor() + sofa +
        st("zsaa", 1, frames(dragged(4, 0, R(1, 36, 2, 1, "gt") + R(0, 34, 1, 1, "gt")), dragged(5, 1, R(2, 35, 2, 1, "gt") + R(0, 33, 1, 1, "gt")))) +
        st("zsaa", 2, frames(dug(3, 28, R(12, 17, 1, 2, "b") + R(18, 15, 1, 2, "b")), dug(2, 25, R(10, 16, 1, 2, "b") + R(17, 18, 1, 2, "b")))) +
        st("zsaa", 3, man("f", R(ax + 6, ay + 7, 3, 2, "e"), "rip", "rip") + bot(2, cy, 4, false, gaze(2, cy, 1, -1), "down") + big(2, cy) + rope(30, cy - 2, ax + 1, ay + 19) +
          R(ax + 20, 8, 3, 1, "gt") + R(ax + 19, 23, 3, 1, "gt") + R(ax + 16, 30, 2, 1, "gt")) +
        st("zsaa", 4, man("f", alexMouth(ax, ay, true), "hip") + thumb + slack + frames(
          bot(2, cy, 4, false, glad, "up", "down") + R(8, cy - 4, 1, 2, "b"),
          bot(2, cy, 4, false, glad, [[0, 7, 2, 1], [1, 4, 1, 3]], "down") + R(5, cy - 2, 1, 2, "b"))) };
    },
    /* day approved. The crab is the inspector, in a peaked cap, with a rubber stamp on a pole, because Alex's chest
       is a long way up: he dabs it on the ink pad on the floor, reaches up and presses it flat on the front of
       Alex's tee, and puts it back. It has printed a big tick. Alex looks down at it, and likes it. The ink, the
       splashes and the tick are one pale green. */
    duoStampedTee: function () {
      var ax = 47, ay = 1, cx = 6, cy = 20, PX = 31, HX = PX + 1;   // PX: the ink pad's left edge. The stamp's head stands on it from column HX
      var pad = R(PX, 34, 11, 3, "gd2") + R(PX + 1, 33, 9, 2, "chg");
      var tick = pix(ax + 4, ay + 13, ["......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."], { "#": "chg" });
      function cap(y) { return R(cx + 5, y - 4, 13, 2, "zst1") + R(cx + 6, y - 2, 11, 1, "zst1") + R(cx + 6, y - 1, 11, 1, "y") + R(cx + 5, y, 13, 1, "e") + R(cx + 6, y + 1, 11, 1, "e"); }
      // the stamp stood on the pad, head down, or lifted `up` rows off it: a pole, a wooden back nine across, a rubber face (inked, once it is off the pad)
      function upright(up) {
        var top = 28 - up;
        return R(HX + 3, top - 17, 2, 17, "wd") + R(HX, top, 9, 3, "wd") + R(HX, top, 9, 1, "wd2") + R(HX, top + 3, 9, 2, "cp2") + (up ? R(HX, top + 4, 9, 1, "chg") : "");
      }
      // and pressed flat on his chest: its back, and the pole coming down to the crab's claw
      function pressed() {
        var bx = ax + 3, by = ay + 12;
        return R(bx, by, 9, 7, "cp2") + R(bx + 1, by + 1, 7, 5, "wd") + thread(cx + 27, cy + 3, bx + 4, by + 3, "wd") + thread(cx + 27, cy + 4, bx + 4, by + 4, "wd") + R(bx + 3, by + 2, 3, 3, "wd2");
      }
      function bot(face, l, r, dy) {
        var y = cy + (dy || 0);
        return legsN(cx, y, 4 - (dy || 0)) + shell(cx, y) + face(y) + cap(y) + arm(-1, cx, y, l) + arm(1, cx, y, r);
      }
      function look(dx, dy) { return function (y) { return gaze(cx, y, dx, dy); }; }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      var GRIP = [[0, 7, 8, 1]], LIFT = [[0, 7], [1, 6], [2, 5], [3, 4], [4, 3, 4, 1]];
      var splash = R(PX - 1, 31, 1, 1, "chg") + R(PX - 2, 29, 1, 1, "chg") + R(PX + 11, 31, 1, 1, "chg") + R(PX + 12, 28, 1, 1, "chg") + R(PX - 3, 32, 1, 1, "chg");
      var drips = R(HX + 2, 30, 1, 2, "chg") + R(HX + 6, 31, 1, 1, "chg");
      function man(eyes, mouth, l, r) { return eyes + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      var down = R(ax + 5, ay + 6, 1, 2, "e") + R(ax + 9, ay + 6, 1, 2, "e"), oh = R(ax + 6, ay + 7, 3, 2, "e");
      return { w: 68, h: 38, label: "The crab, in an inspector's peaked cap, inks a rubber stamp on a long pole and prints a big tick on the front of Alex's tee", html:
        duoFloor() + alexBody(ax, ay) + pad +
        st("zsta", 1, man(alexEyes(ax, ay, "l"), alexMouth(ax, ay), "down", "down") + frames(
          upright(0) + splash + bot(look(2, 1), "down", GRIP),
          upright(4) + drips + bot(look(2, 0), "down", LIFT))) +
        st("zsta", 2, man(alexEyes(ax, ay, "l"), oh, "down", "apart") + pressed() + bot(look(2, -1), "down", "high")) +
        st("zsta", 3, tick + man(down, alexMouth(ax, ay), "apart", "apart") + upright(0) + bot(look(2, -1), "down", GRIP)) +
        st("zsta", 4, tick + man(alexEyes(ax, ay, "f"), alexMouth(ax, ay, true), "hip", "hip") + upright(0) + frames(
          bot(glad, "vee", GRIP) + star(41, 5) + star(63, 10),
          bot(glad, "high", [[0, 6, 8, 1]], 1) + star(42, 8) + star(64, 7))) };
    },
    /* the top of the steps. Alex, in a grey sweatsuit, jogs at the foot of a great flight of stone steps and runs up
       it; the crab, in a sweatband, hops at the first one and cannot get onto it. At the top, over the rooftops at
       sunrise, Alex hauls the puffing crab onto the landing by one claw, and the two of them throw their arms up. */
    duoStoneSteps: function () {
      var ay = 1, F = 20, SX = 47, i, k, a;
      // the flight: seven steps, each three wide and four high, climbing out of the right edge
      var stairs = "";
      for (i = 0; i < 7; i++) stairs += R(SX + 3 * i, 33 - 4 * i, 68 - SX - 3 * i, 4, "zrs1") + R(SX + 3 * i, 33 - 4 * i, 3, 1, "zrs2");
      // the top: a stone landing, rooftops along it and the sun coming up behind them
      var sun = "";
      for (k = -8; k <= 2; k++) { a = Math.floor(Math.sqrt(68 - k * k)); sun += R(59 - a, 30 + k, 2 * a + 1, 1, "zrs4"); }
      var city = [[0, 5, 3], [5, 4, 4], [9, 6, 2], [15, 5, 3], [20, 3, 4], [23, 6, 2], [29, 5, 3], [34, 4, 2], [38, 6, 3], [44, 4, 4], [48, 5, 5], [53, 6, 7], [59, 4, 4], [63, 5, 6]]
        .map(function (b) { return R(b[0], 37 - b[2], b[1], b[2], "zrs3"); }).join("") +
        R(50, 34, 1, 1, "y") + R(55, 32, 1, 1, "y") + R(57, 34, 1, 1, "y") + R(65, 33, 1, 1, "y") + R(0, 37, 68, 1, "zrs1");
      // Alex in the sweatsuit: the top is the trousers' grey, with a hood bunched at the neck, two drawstrings and a pouch pocket
      function top(x) {
        return alexHead(x, ay) + R(x + 2, ay + 11, 11, 1, "pa") + R(x, ay + 12, 15, 3, "pa") + R(x + 2, ay + 15, 11, 3, "pa") + R(x + 3, ay + 18, 9, 4, "pa") +
          R(x + 2, ay + 10, 4, 1, "pa") + R(x + 9, ay + 10, 4, 1, "pa") + R(x + 2, ay + 9, 2, 1, "pa") + R(x + 11, ay + 9, 2, 1, "pa") +
          R(x + 5, ay + 11, 1, 3, "pw") + R(x + 9, ay + 11, 1, 3, "pw") + R(x + 4, ay + 17, 7, 3, "dz3") + R(x + 3, ay + 21, 9, 1, "dz3");
      }
      function run(x, n, lift) {                            // n: which knee is up (0 the reader's left, 1 the right, 2 neither)
        if (n === 2) return alexLegs(x, ay);
        var up = n ? 8 : 3, dn = n ? 3 : 8, L = lift || 5;
        return R(x + 3, ay + 22, 9, 2, "pa") + R(x + up, ay + 24, 4, 10 - L, "pa") + R(x + up - 1, ay + 34 - L, 5, 1, "o") + R(x + up - 1, ay + 35 - L, 5, 1, "m") +
          R(x + dn, ay + 24, 4, 10, "pa") + R(x + dn - 1, ay + 34, 5, 1, "o") + R(x + dn - 1, ay + 35, 5, 1, "m");
      }
      // sleeves in the suit's grey, a cuff, and a bare hand
      var DOWN = [[13, 15, 2, 6], [13, 21, 2, 1, "dz3"], [13, 22, 2, 2, "sk"]], SWING = [[13, 15, 2, 4], [15, 17, 2, 2], [16, 15, 2, 2, "sk"]],
        UP1 = [[15, 11, 2, 2], [16, 7, 2, 4], [17, 2, 2, 5], [17, -1, 3, 3, "sk"]], UP2 = [[15, 12, 2, 2], [16, 8, 2, 4], [17, 4, 2, 4], [17, 1, 3, 3, "sk"]],
        TOW = [[13, 15, 2, 5], [15, 19, 2, 3], [16, 22, 2, 3, "sk"]];
      function sl(side, x, pose) { return alexArm(side, x, ay, pose, "pa"); }
      function man(x, n, look, grin, l, r, lift) { return top(x) + run(x, n, lift) + alexEyes(x, ay, look) + alexMouth(x, ay, grin) + sl(-1, x, l) + sl(1, x, r); }
      // the crab in his red sweatband
      function bot(x, y, face, l, r, n) { return legsN(x, y, n || 4) + shell(x, y) + R(x, y + 1, 23, 2, "r") + face + arm(-1, x, y, l) + arm(1, x, y, r); }
      function air(x, y, n) { return R(x + 5, y + 17, 1, 2, "m") + R(x + 11, y + 18, 1, 2, "m") + (n ? "" : R(x + 17, y + 17, 1, 2, "m")); }   // he is off the floor: streaks under him
      function beat(x, y) { return gaze(x, y, 0, 1, 2); }                        // his eyes half shut
      var half = R(7, F + 13, 2, 4, "o") + R(10, F + 13, 2, 4, "o") + R(0, F, 12, 13, "o") + R(0, F + 1, 12, 2, "r") + R(5, F + 5, 3, 2, "e") + R(12, F + 7, 2, 2, "o") + R(13, F + 8, 2, 4, "o");
      var foot = R(64, 0, 4, 5, "pa") + R(63, 5, 5, 1, "o") + R(63, 6, 5, 1, "m");
      var dust = R(49, 30, 2, 1, "m") + R(55, 22, 2, 1, "m") + R(61, 14, 2, 1, "m");
      return { w: 68, h: 38, label: "Alex, in a grey sweatsuit, runs up a flight of stone steps, pulls the puffing crab onto the top, and both throw their arms up at sunrise", html:
        duoFloor() + st("zrsb", 1, stairs) + st("zrsb", 2, sun + city) +
        st("zrsa", 1, frames(
          man(30, 0, "r", false, DOWN, SWING) + bot(2, F, gaze(2, F, 1, 0), "down", "pumpUp"),
          man(30, 1, "r", false, SWING, DOWN) + bot(2, F, gaze(2, F, 1, 0), "down", "high"))) +
        st("zrsa", 2, man(38, 1, "r", true, SWING, DOWN, 4) + bot(9, F, gaze(9, F, 1, -1), "down", "up")) +
        st("zrsa", 3, foot + dust + frames(
          bot(23, F + 2, gaze(23, F + 2, 1, -1), "down", "down", 2) + R(20, F - 1, 1, 2, "b"),
          air(26, 16, 1) + bot(26, 16, gaze(26, 16, 1, 0, 4), "high", "high") + R(22, 12, 1, 2, "b"))) +
        st("zrsa", 4, frames(man(35, 0, "r", false, DOWN, SWING), man(35, 1, "r", false, SWING, DOWN))) +
        st("zrsa", 5, man(35, 2, "l", false, DOWN, DOWN) + half + R(15, F - 2, 1, 2, "b") + R(18, F + 2, 1, 2, "b")) +
        st("zrsa", 6, man(35, 2, "l", true, TOW, DOWN) + bot(5, F, beat(5, F), "down", [[0, 7, 2, 1], [2, 6, 1, 1], [3, 5, 1, 1]]) + R(3, F - 3, 1, 2, "b") + R(29, F - 3, 1, 2, "b")) +
        st("zrsa", 7, frames(
          man(35, 2, "f", true, UP1, UP1) + air(5, F - 3) + bot(5, F - 3, eyes(5, F - 3, "happy") + blush(5, F - 3), "vee", "vee"),
          man(35, 2, "f", true, UP2, UP2) + bot(5, F, eyes(5, F, "happy") + blush(5, F), "high", "high"))) };
    },
    /* the tired scoreboard. The crab holds a big slate over his head and Alex chalks a tally on it, next to the five
       already there. With every stroke the slate sinks: on straight arms, then shaking, then on bent ones, then on his
       head, and then down over his eyes as Alex strikes the five through. Alex lifts it off him with one hand, and the
       crab is flat on the floor with one claw up. */
    duoTallySlate: function () {
      var cx = 14, F = 20, ax = 41, ay = 1, SL = 11, XS = [27, 30, 33, 36];                       // SL: the slate's left edge; XS: where the four new strokes go
      function slash(x, top) { return thread(x - 1, top + 8, x + 11, top + 3, "ch"); }           // the stroke through the four, one square thick so that the four still show
      function slate(top, n, done) {                       // 29 wide and 12 tall in a wooden frame: a finished five, and n strokes of the next
        var s = R(SL, top, 29, 12, "wd") + R(SL + 1, top + 1, 27, 10, "dz2"), i;
        for (i = 0; i < 4; i++) s += R(13 + 3 * i, top + 2, 2, 8, "ch");
        s += slash(13, top);
        for (i = 0; i < n; i++) s += R(XS[i], top + 2, 2, 8, "ch");
        return s + (done ? slash(27, top) : "");
      }
      function up(cy, top) { return [[0, 7, 2, 1], [1, top + 12 - cy, 1, cy + 7 - top - 12]]; }   // a straight arm from his side to the slate's bottom edge
      var bent = [[0, 7, 3, 1], [2, 3, 1, 4], [1, -2, 1, 5]];
      function bot(cy, face, pose, n) { return legsN(cx, cy, n || 4) + shell(cx, cy) + face + arms(cx, cy, pose); }
      function drops(list) { return list.map(function (d) { return R(d[0], d[1], 1, 2, "b"); }).join(""); }
      var reach = [[15, 12, 2, 2], [17, 10, 2, 2], [19, 8, 2, 2], [21, 6, 3, 2], [24, 5, 1, 2, "ch"]];
      var near = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 10, 1, 2], [20, 10, 1, 2, "ch"]], close = [[15, 13, 2, 2], [17, 14, 1, 2, "ch"]], low = [[15, 14, 2, 3], [17, 17, 1, 2, "ch"]];
      var lift = [[14, 9, 2, 5], [15, 7, 2, 3]];
      function man(look, grin, left, right) { return alexBody(ax, ay) + alexEyes(ax, ay, look) + alexMouth(ax, ay, grin) + alexArm(-1, ax, ay, left) + alexArm(1, ax, ay, right || "down"); }
      var lean = alexLegs(ax, ay) + alexHead(ax - 2, ay + 1) + alexTorso(ax - 2, ay + 1, "tee") + alexEyes(ax - 2, ay + 1, "l") + alexMouth(ax - 2, ay + 1) +
        alexArm(-1, ax - 2, ay + 1, reach) + alexArm(1, ax - 2, ay + 1, "down");
      var flat = R(cx - 4, 35, 4, 2, "o") + R(cx + 23, 35, 4, 2, "o") + shell(cx, 24) + R(cx + 5, 29, 3, 2, "e") + R(cx + 16, 29, 3, 2, "e") + blush(cx, 24) +
        arm(-1, cx, 24, [[0, 9, 3, 1]]) + arm(1, cx, 24, "up");
      return { w: 68, h: 38, label: "The crab holds a slate over his head while Alex chalks a tally on it, and it sinks lower with every stroke", html:
        duoFloor() +
        st("ztsa", 1, bot(F, gaze(cx, F, 1, -1), up(F, 2)) + slate(2, 1) + lean) +
        st("ztsa", 2, legsN(cx, F, 4) + shell(cx, F) + gaze(cx, F, 0, -1, 4) + drops([[9, 21]]) + man("l", false, "write1") +
          frames(arms(cx, F, up(F, 2)) + slate(2, 2), arms(cx, F, up(F, 3)) + slate(3, 2))) +
        st("ztsa", 3, bot(F, eyes(cx, F, "closed"), bent) + drops([[8, 21], [9, 26]]) + slate(6, 3) + man("l", false, near)) +
        st("ztsa", 4, bot(F + 1, eyes(cx, F + 1, "closed"), up(F + 1, 9), 3) + drops([[8, 22], [9, 28]]) + slate(9, 4) + man("l", false, close)) +
        st("ztsa", 5, bot(F + 1, "", "down", 3) + slate(15, 4, true) + man("l", true, low)) +
        st("ztsa", 6, flat + drops([[9, 25]]) + slate(2, 4, true) + man("l", true, lift, "hip")) };
    },
    /* a photo of the team, on the timer. The crab presses the button on a camera on a tripod, a red light comes on
       and he races back to Alex, who sits down on the floor to be at his height and puts an arm over him. They
       pose, the light blinks, the flash lights the whole wall, and Alex ruffles the top of his head. */
    duoTimerPhoto: function () {
      var ax = 51, F = 20, S = 14, TX = 1, PX = 23;        // S: the top of Alex's box when he sits; TX: the tripod's left foot; PX: where the crab poses
      var tripod = thread(TX + 5, 22, TX, 36, "sd") + thread(TX + 6, 22, TX + 1, 36, "sd") + thread(TX + 7, 22, TX + 12, 36, "sd") + thread(TX + 6, 22, TX + 11, 36, "sd") +
        R(TX + 6, 22, 1, 15, "sd2") + R(TX + 4, 20, 5, 2, "sd2");
      var LENS = ["..###..", ".#TTT#.", "#TTTTT#", "#TTETT#", "#TTTTT#", ".#TTT#.", "..###.."];
      var camera = R(TX, 11, 11, 9, "dz") + R(TX, 11, 11, 1, "dz3") + R(TX + 6, 9, 4, 2, "dz3") + pix(TX + 2, 12, LENS, { "#": "k", T: "t", E: "e" }) +
        R(TX + 4, 14, 1, 1, "pw") + R(TX + 11, 14, 1, 2, "gt");
      var lit = R(TX + 1, 8, 2, 3, "r"), dark = R(TX + 1, 9, 2, 2, "dz3");
      function bot(x, y, n, face, l, r) { return legsN(x, y, n, n < 4) + shell(x, y) + face + (l ? arm(-1, x, y, l) : "") + (r ? arm(1, x, y, r) : ""); }
      function glad(x, y) { return eyes(x, y, "happy") + blush(x, y); }
      var wave = frames(alexArm(-1, ax, 1, "cheer1"), alexArm(-1, ax, 1, "cheer2"));
      var stand = alexBody(ax, 1) + alexEyes(ax, 1, "l") + alexMouth(ax, 1, true) + alexArm(1, ax, 1, "hip") + wave;
      function sit(look, grin) {                           // cross-legged on the floor: knees out wide, feet tucked in the middle, a hand on one thigh
        return alexHead(ax, S) + alexTorso(ax, S, "tee") +
          R(ax + 1, 33, 4, 1, "pa") + R(ax + 10, 33, 4, 1, "pa") + R(ax - 1, 34, 6, 1, "pa") + R(ax + 10, 34, 6, 1, "pa") + R(ax - 2, 35, 19, 1, "pa") + R(ax - 1, 36, 17, 1, "pa") +
          R(ax + 3, 36, 4, 1, "o") + R(ax + 8, 36, 4, 1, "o") +
          alexEyes(ax, S, look) + alexMouth(ax, S, grin) + alexArm(1, ax, S, [[13, 15, 2, 4]]);
      }
      function hug(hx) {                                   // his other arm, up and over, the hand on the crab's top from column hx
        return R(ax - 2, S + 11, 2, 2, "sk") + R(ax - 4, S + 8, 2, 3, "sk") + R(ax - 6, S + 5, 2, 3, "sk") + R(hx, F - 2, ax - 4 - hx, 2, "sk");
      }
      var FX = TX + 8, FY = 9;
      var burst = R(FX - 2, FY - 1, 4, 2, "pw") + R(FX - 1, FY - 6, 1, 4, "y") + R(FX + 3, FY - 1, 5, 1, "y") + R(FX - 8, FY - 1, 5, 1, "y") +
        [2, 3, 4, 5].map(function (k) { return R(FX + 1 + k, FY - 2 - k, 1, 1, "y") + R(FX - 2 - k, FY - 2 - k, 1, 1, "y"); }).join("");
      var dust = R(PX - 4, 36, 2, 1, "m") + R(PX - 6, 35, 1, 1, "m") + R(PX - 3, 34, 1, 1, "m");
      var pose = bot(PX, F, 4, glad(PX, F), "vee", "down") + sit("f", true) + hug(PX + 18);
      return { w: 68, h: 38, label: "The crab sets the timer on a camera on a tripod and races back to Alex, who sits down to be at his height for the photo", html:
        duoFloor() + tripod + camera +
        st("ztpa", 1, dark + bot(16, F, 4, gaze(16, F, -2, -1), 0, "down") + thick2(15, F + 6, 13, 15, "o") + stand) +
        st("ztpa", 2, lit + bot(20, F + 1, 3, gaze(20, F + 1, 2, 0), "low", "low") + R(15, F + 4, 3, 1, "m") + R(13, F + 8, 4, 1, "m") + R(16, F + 12, 2, 1, "m") + stand) +
        st("ztpa", 3, lit + bot(PX, F, 4, gaze(PX, F, 1, 0), "down", "down") + dust + sit("l", false) + hug(PX + 18)) +
        st("ztpa", 4, frames(lit + R(TX, 6, 1, 1, "r") + R(TX + 3, 6, 1, 1, "r"), dark) + pose) +
        st("ztpa", 5, R(2, 0, 64, 37, "ub2") + R(1, 1, 66, 36, "ub2") + R(0, 2, 68, 35, "ub2") + tripod + camera + dark + burst + pose) +
        st("ztpa", 6, dark + star(TX + 9, 12, "pw") + bot(PX, F, 4, glad(PX, F), "down", "down") + sit("l", true) +
          frames(hug(PX + 14) + R(PX + 12, F - 4, 1, 2, "m"), hug(PX + 17) + R(PX + 22, F - 4, 1, 2, "m"))) };
    },
    /* off the back. The two of them share a treadmill, Alex in front with a hand on the grip and the crab behind him,
       in step. Alex presses the green arrow for faster. The belt doubles its speed and so does he; the crab's short
       legs cannot: they scramble, the belt carries him back to the end of it, and he goes off it backwards, heels
       over head, and lands on his back on the floor behind the machine with his legs in the air. Alex walks on,
       then looks over his shoulder. */
    duoTreadmill: function () {
      var ax = 45, ay = 0, T = 19, D0 = 20, D1 = 60;        // T: the crab's top row when he is on the belt; D0 to D1: the belt
      var machine = R(2, 37, D0 - 2, 1, "m") + R(D0, 36, D1 - D0 + 1, 1, "k") + R(D0, 37, 68 - D0, 1, "dz3") +
        R(59, 32, 9, 5, "dz3") + R(59, 32, 9, 1, "gt") + R(63, 17, 3, 15, "gt") +
        R(61, 8, 7, 9, "k") + R(62, 9, 5, 7, "w") + pix(62, 10, ["..#..", ".###.", "#####", "..#..", "..#.."], { "#": "gd" });
      var rail = R(47, 20, 16, 1, "gt");                    // the near handrail, across his front
      var lit = R(61, 8, 7, 1, "gd") + R(61, 16, 7, 1, "gd") + R(61, 8, 1, 9, "gd") + R(67, 8, 1, 9, "gd");   // the panel once he has pressed it
      function marks(step, w, off) { var s = "", x; for (x = D0 + off; x + w - 1 <= D1; x += step) s += R(x, 36, w, 1, "e"); return s; }
      function stride(n, lift) {                            // n: which foot is off the belt (2: neither); lift: how far
        if (n === 2) return alexLegs(ax, ay);
        var up = n ? 8 : 3, dn = n ? 3 : 8;
        return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + up, ay + 24, 4, 10 - lift, "pa") + R(ax + up - 1, ay + 34 - lift, 5, 1, "o") + R(ax + up - 1, ay + 35 - lift, 5, 1, "m") +
          R(ax + dn, ay + 24, 4, 10, "pa") + R(ax + dn - 1, ay + 34, 5, 1, "o") + R(ax + dn - 1, ay + 35, 5, 1, "m");
      }
      var HOLD = [[13, 15, 2, 4], [15, 18, 2, 2]], PRESS = [[15, 12, 2, 2], [17, 11, 2, 2]];
      var calm = alexMouth(ax, ay), grin = alexMouth(ax, ay, true), oh = R(ax + 6, ay + 8, 3, 2, "e");
      function man(n, lift, look, mouth, l, r) { return stride(n, lift) + alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      function bot(cx, n, face, lift) {                     // on the belt; n: which pair of legs is off it
        return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, T + 13, 2, i % 2 === n ? 4 - (lift || 1) : 4, "o"); }).join("") + shell(cx, T) + face;
      }
      function fast(n) { return man(n, 5, "f", grin, n ? "down" : "swing", HOLD); }
      // heels over head in the air behind the belt: on his side, his feet still towards the machine
      var tumble = turned(legsN(0, 0, 4) + shell(0, 0) + gaze(0, 0, 0, -1, 4) + arm(-1, 0, 0, "vee") + arm(1, 0, 0, "vee"), 8, 30) +
        R(27, 9, 5, 1, "m") + R(29, 16, 6, 1, "m") + R(27, 23, 4, 1, "m");
      // and on his back on the floor; n: which pair of legs is kicking; e1, e2: how high each eye sits
      function down(n, e1, e2) {
        return flipV([0, 3, 18, 21].map(function (lx, i) { return R(lx, 16, 2, i % 2 === n ? 2 : 4, "o"); }).join("") + shell(0, 3) + R(5, e1, 3, 3, "e") + R(16, e2, 3, 3, "e"), 20);
      }
      var dust = R(24, 33, 3, 2, "dz3") + R(27, 31, 2, 2, "dz3") + R(25, 29, 1, 1, "dz3") + R(3, 16, 1, 2, "dz3") + R(11, 14, 1, 3, "dz3") + R(19, 16, 1, 2, "dz3");
      return { w: 68, h: 38, label: "Alex and the crab share a treadmill; Alex presses the faster button and the belt carries the short-legged crab off the back of it", html:
        machine + alexHead(ax, ay) + alexTorso(ax, ay, "tee") + rail +
        st("ztdb", 1, marks(6, 2, 1)) + st("ztdb", 2, marks(6, 2, 4)) + st("ztdb", 3, frames(marks(4, 2, 0), marks(4, 2, 2))) +
        st("ztda", 1, man(0, 2, "f", calm, "down", HOLD) + bot(21, 0, eyes(21, T))) +
        st("ztda", 2, man(1, 2, "f", calm, "down", HOLD) + bot(21, 1, eyes(21, T))) +
        st("ztda", 3, man(0, 2, "r", grin, "down", PRESS) + lit + R(59, 9, 1, 1, "y") + R(60, 6, 1, 2, "y") + R(64, 5, 1, 2, "y") + bot(21, 0, gaze(21, T, 1, 0))) +
        st("ztda", 4, lit + frames(
          fast(0) + bot(18, 0, gaze(18, T, 0, -1, 4), 2) + arm(-1, 18, T, "high") + arm(1, 18, T, "low") + R(42, T - 3, 1, 2, "b") + R(15, T - 1, 1, 2, "b"),
          fast(1) + bot(18, 1, gaze(18, T, 0, -1, 4), 2) + arm(-1, 18, T, "low") + arm(1, 18, T, "high") + R(43, T, 1, 2, "b") + R(14, T + 2, 1, 2, "b"))) +
        st("ztda", 5, lit + tumble + frames(fast(0), fast(1))) +
        st("ztda", 6, lit + dust + frames(fast(0) + down(0, 6, 9), fast(1) + down(1, 6, 9))) +
        st("ztda", 7, man(2, 0, "l", oh, "down", PRESS) + frames(down(0, 6, 9), down(1, 9, 6))) };
    },
    /* riding the trend down. A wall chart with two axes and a grid; its line runs flat and then falls away to the floor.
       The crab sits on the flat part, pushes off and slides down the falling part like a playground slide, tilted with
       the line and his arms in the air. Alex waves him on from the bottom and stops him with a hand; then the crab
       wants another go. On the slope the crab is drawn sheared, two squares across for one down, as the line is. */
    duoTrendSlide: function () {
      var ax = 52, ay = 1, L = 20, K = 22, E = 47, F = 20, C = 26, i, x;      // L: the row of the line's flat part; K: where it starts to fall; E: its last column; C: where the crab lands
      function d(x) { return Math.max(0, (x - K) >> 1); }                    // how far the line has fallen by column x
      function tilt(html) {                                                  // the same rects, each column let down as far as the line under it
        return html.replace(/<rect x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" class="([^"]*)"\/>/g, function (m, x, y, w, h, c) {
          var s = "", a = +x, b, end = +x + +w;
          while (a < end) { b = a + 1; while (b < end && d(b) === d(a)) b++; s += R(a, +y + d(a), b - a, +h, c); a = b; }
          return s;
        });
      }
      var chart = "";
      for (i = 8; i < 36; i += 6) chart += R(3, i, 47, 1, "m");                                   // the grid
      for (i = 14; i < 50; i += 12) chart += R(i, 2, 1, 34, "m");
      chart += R(2, 1, 1, 36, "gt") + R(2, 36, 48, 1, "gt");                                      // the two axes, with ticks
      for (i = 2; i < 36; i += 6) chart += R(1, i, 1, 1, "gt");
      var line = R(3, L, K - 3, 3, "t");
      for (x = K; x < E; x += 2) line += R(x, L + d(x), 2, 3, "t");
      [3, 12, 21, 30, 38].forEach(function (px) { line += R(px, L + d(px + 1), 3, 3, "pw"); });   // the readings on it
      function man(look, mouth, l, r) { return alexEyes(ax, ay, look) + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r || "down"); }
      var grin = alexMouth(ax, ay, true), oh = R(ax + 6, ay + 7, 3, 2, "e");
      var stop = [[15, 13, 2, 3], [17, 16, 2, 3], [18, 19, 2, 4]];                                // his arm out and down: a flat hand on the crab's corner
      function rider(c, face) { return tilt(shell(c, L - 13) + face(c, L - 13) + arms(c, L - 13, "up")); }
      function glad(cx, cy) { return eyes(cx, cy, "happy") + blush(cx, cy); }
      function wide(cx, cy) { return gaze(cx, cy, 1, 0, 4); }
      function whoosh(c) { var y = L - 13 + d(c); return R(c - 8, y - 2, 5, 1, "pw") + R(c - 11, y + 3, 6, 1, "pw") + R(c - 7, y + 8, 4, 1, "pw"); }   // speed marks behind him
      var dust = R(C - 4, 36, 3, 1, "gt") + R(C - 6, 34, 2, 1, "gt") + R(C - 9, 35, 2, 1, "gt") + R(C - 3, 32, 1, 1, "gt");
      function landed(cy, face, l, r, n) { return legsN(C, cy, n || 4) + shell(C, cy) + face + arm(-1, C, cy, l) + arm(1, C, cy, r); }
      return { w: 68, h: 38, label: "The crab slides down the falling line of a wall chart like a playground slide, and Alex stops him at the bottom", html:
        duoFloor() + chart + line + alexBody(ax, ay) +
        st("ztra", 1, shell(5, L - 13) + gaze(5, L - 13, 2, 1) + arms(5, L - 13, "down") + man("l", grin, "palm")) +
        st("ztra", 2, rider(20, glad) + whoosh(20) + man("l", grin, "palm")) +
        st("ztra", 3, rider(C, wide) + whoosh(C) + man("l", oh, "palm")) +
        st("ztra", 4, landed(F + 2, eyes(C, F + 2, "closed") + blush(C, F + 2), "out", "down", 2) + dust + man("l", oh, stop)) +
        st("ztra", 5, man("l", grin, "palm") + frames(
          landed(F - 2, glad(C, F - 2), "vee", "up") + R(C + 5, 36, 13, 1, "m"),
          landed(F, glad(C, F), "high", "up"))) };
    },
    /* the trust fall. Alex shuts his eyes, crosses his arms and tips over, stiff as a plank, towards the crab, who
       is far too short: he catches him on one big arm just above the floor, squashed under the weight. Alex opens
       an eye and gives a thumbs up. He is tipped in one piece: his squares are turned about the heel he falls on. */
    duoTrustFall: function () {
      var cx = 43, F = 20;
      function grid(html) {                                // the squares of a drawing, by "column,row"
        var g = {};
        html.replace(/x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" class="([^"]*)"/g, function (m, x, y, w, h, c) {
          for (var i = 0; i < +w; i++) for (var j = 0; j < +h; j++) g[(+x + i) + "," + (+y + j)] = c;
        });
        return g;
      }
      var crossed = R(0, 15, 2, 3, "sk") + R(13, 15, 2, 3, "sk") + R(2, 16, 10, 2, "sk") + R(4, 17, 9, 2, "sk") + R(4, 17, 7, 1, "sk2");
      var MAN = grid(alexBody(0, 0) + crossed);
      function trig(deg) { var a = deg * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; }
      // him tipped deg degrees clockwise about the outer corner of his right foot, which stands at column hx on the floor
      function tipped(deg, hx) {
        var t = trig(deg), c = t[0], s = t[1], out = "", X, Y, dx, dy, k, run, start;
        for (Y = 0; Y < 37; Y++) {
          run = null;
          for (X = 0; X <= 68; X++) {
            dx = X + .5 - hx; dy = 37 - (Y + .5);
            k = (X < 68 && MAN[Math.floor(dx * c - dy * s + 13) + "," + Math.floor(36 - (dx * s + dy * c))]) || null;
            if (k !== run) { if (run) out += R(start, Y, X - start, 1, run); run = k; start = X; }
          }
        }
        return out;
      }
      // squares of his face ([column, row] in his own box), put where they are once he is tipped
      function stamp(deg, hx, list, cls) {
        var t = trig(deg), c = t[0], s = t[1];
        return list.map(function (p) { var u = p[0] + .5 - 13, v = 36 - p[1] - .5; return R(Math.floor(hx + u * c + v * s), Math.floor(37 + u * s - v * c), 1, 1, cls); }).join("");
      }
      var SHUT = [[4, 6], [5, 6], [9, 6], [10, 6]], WINK = [[4, 6], [5, 6], [9, 5], [9, 6]], FLAT = [[6, 8], [7, 8], [8, 8]], GRIN = FLAT.concat([[5, 7], [9, 7]]);
      function face(deg, hx, eyes, mouth) { return stamp(deg, hx, eyes, "e") + stamp(deg, hx, mouth, "mo"); }
      function bot(y, n, look, l, r) { return legsN(cx, y, n, n < 4) + shell(cx, y) + look + (l ? arm(-1, cx, y, l) : "") + arm(1, cx, y, r || "down"); }
      function big(y) { return R(cx - 10, y + 3, 10, 2, "o") + R(cx - 5, y + 2, 3, 1, "o") + R(cx - 10, y + 1, 2, 2, "o"); }   // the arm he catches with
      // a thumbs up, off the top end of his folded arms: a forearm, a fist five across with the fingers curled, the thumb up at one side
      var thumb = R(23, 12, 2, 4, "sk") + R(22, 8, 5, 4, "sk") + R(22, 5, 2, 3, "sk") + R(24, 9, 3, 1, "sk2") + R(24, 11, 3, 1, "sk2");
      var up = [[0, 7, 2, 1], [1, 2, 1, 5]];
      return { w: 68, h: 38, label: "Alex falls backwards with his arms crossed and the crab, far too short, catches him just above the floor", html:
        duoFloor() +
        st("ztfb", 1, alexBody(1, 1) + shift(crossed, 1, 1)) + st("ztfb", 2, tipped(20, 13)) + st("ztfb", 3, tipped(45, 12)) + st("ztfb", 4, tipped(65, 10)) +
        st("ztfa", 1, face(0, 14, SHUT, GRIN) + bot(F, 4, gaze(cx, F, -2, 0), "high")) +
        st("ztfa", 2, face(20, 13, SHUT, GRIN) + bot(F, 4, gaze(cx, F, -2, 0), "high")) +
        st("ztfa", 3, face(45, 12, SHUT, FLAT) + bot(F, 4, gaze(cx, F, -2, 0, 4), 0, up) + big(F)) +
        st("ztfa", 4, face(65, 10, SHUT, FLAT) + bot(F + 2, 2, gaze(cx, F + 2, -2, 0, 4), 0, up) + big(F + 2) +
          frames(R(cx + 9, F - 2, 1, 2, "b") + R(cx + 14, F - 3, 1, 2, "b"), R(cx + 8, F - 4, 1, 2, "b") + R(cx + 15, F - 1, 1, 2, "b"))) +
        st("ztfa", 5, face(65, 10, WINK, GRIN) + thumb + bot(F + 2, 2, eyes(cx, F + 2, "happy") + blush(cx, F + 2), 0, "down") + big(F + 2) + R(cx + 12, F - 2, 1, 2, "b")) };
    },
    /* two marks on one measuring stick. Alex's blue marker sits on his head at the top of the stick; he slides the red
       one down onto the crab, half way up. Alex shuts his eyes, pleased with himself, and the crab goes up on tiptoe
       and takes his marker up with him, one eye on Alex. Alex looks round, puts a hand on the marker and presses him
       back down to size. On tiptoe the crab is five rows taller: each leg goes on down to a point. */
    duoTwoMarks: function () {
      var cx = 10, F = 20, SX = 37, ax = 44, ay = 1, i;
      var stick = R(SX, 0, 4, 37, "tm") + R(SX + 3, 0, 1, 37, "tm2") + R(SX - 2, 36, 8, 1, "tm2");
      for (i = 0; i < 12; i++) stick += R(SX, 2 + i * 3, i % 2 ? 2 : 3, 1, "e");                    // plain notches, a long one and a short one in turn
      var blue = R(SX - 1, 0, 6, 3, "b") + R(SX + 5, 0, ax + 12 - SX - 5, 1, "b");                   // his marker: a slider on the stick and its arm across the top of his head
      function red(top) { return R(SX - 1, top, 6, 3, "r") + R(cx + 8, top + 1, SX - 1 - cx - 8, 2, "r"); }   // the crab's: its arm lies on his head when top is three rows above him
      var holdHigh = [[15, 11, 2, 3], [16, 9, 3, 2]], holdLow = [[15, 13, 2, 4], [16, 16, 2, 3]];   // Alex's hand on the red slider, up the stick and down on the crab
      var lookDown = R(ax + 4, ay + 6, 1, 2, "e") + R(ax + 8, ay + 6, 1, 2, "e");
      var smug = R(ax + 4, ay + 6, 2, 1, "e") + R(ax + 9, ay + 6, 2, 1, "e");                         // his eyes shut: pleased with himself, and not watching
      function man(look, mouth, l, r) { return (look === "d" ? lookDown : look === "s" ? smug : alexEyes(ax, ay, look)) + mouth + alexArm(-1, ax, ay, l) + alexArm(1, ax, ay, r); }
      var calm = alexMouth(ax, ay), grin = alexMouth(ax, ay, true), oh = R(ax + 6, ay + 8, 2, 1, "mo");
      function toes(cy) { return [cx, cx + 4, cx + 18, cx + 22].map(function (lx) { return R(lx, cy + 17, 1, F - cy, "o"); }).join(""); }   // on tiptoe: each leg goes on down to a point
      function bot(cy, face, l, r) { return legsN(cx, cy, 4) + (cy < F ? toes(cy) : "") + shell(cx, cy) + face + arm(-1, cx, cy, l) + arm(1, cx, cy, r); }
      var push = [[0, 6, 2, 1], [1, 0, 1, 6]];                                                     // his claw straight up under the marker's arm
      var T = 15;                                                                                   // how high his top is on tiptoe: five rows of leg more
      var drop = frames(R(cx - 4, T + 1, 1, 2, "ub") + R(cx - 3, 29, 1, 2, "dz3") + R(cx - 5, 32, 1, 2, "dz3"),
        R(cx - 4, T + 4, 1, 2, "ub") + R(cx - 5, 28, 1, 2, "dz3") + R(cx - 3, 33, 1, 2, "dz3"));       // a bead of sweat, and his legs shaking
      var dust = R(cx - 4, 36, 2, 1, "dz3") + R(cx - 6, 35, 1, 1, "dz3") + R(cx + 24, 35, 1, 1, "dz3");
      return { w: 68, h: 38, label: "Alex and the crab are measured against the same stick; the crab goes up on tiptoe to lift his mark, and Alex presses him back down", html:
        duoFloor() + stick + blue + alexBody(ax, ay) +
        st("ztma", 1, red(8) + man("l", calm, holdHigh, "down") + bot(F, gaze(cx, F, 1, -1), "down", "down")) +
        st("ztma", 2, red(F - 3) + man("d", calm, holdLow, "down") + bot(F, eyes(cx, F), "down", "down")) +
        st("ztma", 3, red(F - 3) + man("s", grin, "hip", "hip") + bot(F, gaze(cx, F, 1, -1), "down", "down")) +
        st("ztma", 4, red(T - 3) + man("s", grin, "hip", "hip") + bot(T, gaze(cx, T, 2, 0), "low", push) + drop) +
        st("ztma", 5, red(T - 3) + man("l", oh, "hip", "hip") + bot(T, gaze(cx, T, 0, 0, 4), "low", push) + R(cx - 4, T + 4, 1, 2, "ub")) +
        st("ztma", 6, red(F - 3) + man("d", calm, holdLow, "hip") + bot(F, eyes(cx, F, "closed") + blush(cx, F), "down", "down") + dust) +
        st("ztma", 7, red(F - 3) + man("l", grin, "hip", "hip") + bot(F, eyes(cx, F, "happy") + blush(cx, F), "pumpUp", "pumpUp")) };
    },
    /* the tyre flip. Alex squats and gets a hand under a tractor tyre, heaves it up on edge and shoves it over; the
       crab, who was waving him on, is standing exactly where it comes down. The dust settles on a tyre and no crab.
       Then he stands up in the middle of it, wearing it round his middle, and waddles off in it. The tyre is seen
       from the side: a slab with round ends, a lit edge and the tread cut across it. */
    duoTyreFlip: function () {
      var ay = 1, cy = 20, L = 27, T = 6, AX = 14, CX = 43;
      // the tyre lying down, L across and T tall, its left end `lift` rows off the floor (a stepped slant)
      function flat(x0, top, lift) {
        for (var s = "", u = 0, y, end; u < L; u++) {
          y = top - Math.round((L - 1 - u) * (lift || 0) / (L - 1)); end = u === 0 || u === L - 1;
          s += R(x0 + u, y + (end ? 1 : 0), 1, T - (end ? 2 : 0), "zty1") + (end ? "" : R(x0 + u, y, 1, 1, "zty3")) + (u % 4 === 3 ? R(x0 + u, y + 1, 1, T - 2, "zty2") : "");
        }
        return s;
      }
      // and stood on its end, T across and L tall, its top `lean` squares over to the right
      function onEdge(x0, bottom, lean) {
        for (var s = "", w = 0, x, end; w < L; w++) {
          x = x0 + Math.round(w * (lean || 0) / (L - 1)); end = w === 0 || w === L - 1;
          s += R(x + (end ? 1 : 0), bottom - w, T - (end ? 2 : 0), 1, "zty1") + (end ? "" : R(x, bottom - w, 1, 1, "zty3")) + (w % 4 === 3 ? R(x + 1, bottom - w, T - 2, 1, "zty2") : "");
        }
        return s;
      }
      function squat(ax, face) {                           // down on his haunches, knees out, one hand under the tyre's end
        var y = ay + 5;
        return alexHead(ax, y) + alexTorso(ax, y, "tee") + R(ax + 3, y + 22, 9, 2, "pa") + R(ax + 1, y + 24, 5, 3, "pa") + R(ax + 9, y + 24, 5, 3, "pa") +
          R(ax + 1, y + 27, 3, 2, "pa") + R(ax + 11, y + 27, 3, 2, "pa") +
          R(ax, y + 29, 5, 1, "o") + R(ax, y + 30, 5, 1, "m") + R(ax + 10, y + 29, 5, 1, "o") + R(ax + 10, y + 30, 5, 1, "m") +
          alexEyes(ax, y, "r") + face(y) + alexArm(-1, ax, y, [[13, 15, 2, 8]]) + alexArm(1, ax, y, [[13, 15, 2, 11], [14, 26, 3, 2]]);
      }
      function stride(ax) {                                // a step into the shove
        return R(ax + 3, ay + 22, 9, 2, "pa") + R(ax + 8, ay + 24, 4, 8, "pa") + R(ax + 7, ay + 32, 5, 1, "o") + R(ax + 7, ay + 33, 5, 1, "m") +
          R(ax + 3, ay + 24, 4, 10, "pa") + R(ax + 2, ay + 34, 5, 1, "o") + R(ax + 2, ay + 35, 5, 1, "m");
      }
      function man(legs, look, mouth, l, r) { return alexHead(AX, ay) + alexTorso(AX, ay, "tee") + legs + alexEyes(AX, ay, look) + mouth + alexArm(-1, AX, ay, l) + alexArm(1, AX, ay, r); }
      var shove = [[15, 12, 3, 2], [18, 10, 2, 6]], effort = R(AX + 6, ay + 7, 3, 2, "e"), gape = R(AX + 6, ay + 7, 3, 3, "e");
      function bot(y, face, l, r, n) { return legsN(CX, y, n || 4) + shell(CX, y) + face + (l ? arm(-1, CX, y, l) : "") + (r ? arm(1, CX, y, r) : ""); }
      function puff(list) { return list.map(function (d) { return R(d[0], d[1], d[2], d[3], "gt"); }).join(""); }
      var dustA = puff([[38, 34, 2, 2], [36, 32, 2, 2], [39, 30, 1, 1], [45, 28, 3, 2], [54, 27, 2, 2], [61, 28, 3, 2]]),
        dustB = puff([[36, 34, 2, 1], [34, 30, 2, 2], [38, 28, 1, 1], [43, 25, 2, 2], [54, 24, 2, 1], [63, 25, 2, 2], [49, 27, 1, 1], [58, 27, 1, 1]]);
      function worn(cx, y, face, pose, step) {             // the crab with the tyre round his middle: his eyes over it, his legs under it
        return [cx, cx + 3, cx + 18, cx + 21].map(function (lx, i) { return R(lx, y + 13, 2, 36 - y - 12 - (step && i % 2 ? 1 : 0), "o"); }).join("") +
          shell(cx, y) + face + (pose ? arms(cx, y, pose) : "") + flat(cx - 2, y + 7);
      }
      function glad(cx, y) { return eyes(cx, y, "happy") + blush(cx, y); }
      return { w: 68, h: 38, label: "Alex flips a huge tyre; it lands over the crab, who stands up wearing it round his middle", html: duoFloor() +
        st("ztya", 1, frames(flat(15, 31) + bot(cy, eyes(CX, cy), "vee", "up"), flat(15, 31, 4) + bot(cy, eyes(CX, cy), "high", [[0, 7, 2, 1], [1, 4, 1, 3]])) +
          squat(0, function (y) { return R(6, y + 7, 3, 2, "e"); }) + R(15, 10, 1, 2, "b")) +
        st("ztya", 2, onEdge(34, 36) + man(stride(AX), "r", effort, "swing", shove) + bot(cy, gaze(CX, cy, -1, -1, 4), "down", "down")) +
        st("ztya", 3, man(stride(AX), "r", effort, "swing", shove) + bot(cy + 2, gaze(CX, cy + 2, -1, -1, 4), "", "up", 2) + onEdge(34, 36, 9) + puff([[36, 12, 3, 1], [35, 16, 2, 1], [35, 21, 1, 1]])) +
        st("ztya", 4, flat(41, 31) + man(alexLegs(AX, ay), "r", gape, "apart", "apart") + frames(dustA, dustB)) +
        st("ztya", 5, man(alexLegs(AX, ay), "r", gape, "apart", "apart") + worn(CX, cy, eyes(CX, cy)) + puff([[37, 35, 2, 1], [39, 33, 1, 1]])) +
        st("ztya", 6, man(alexLegs(AX, ay), "r", alexMouth(AX, ay, true), "hip", "hip") + frames(worn(CX - 4, cy, glad(CX - 4, cy), "vee"), worn(CX - 4, cy - 1, glad(CX - 4, cy - 1), "high", true))) };
    },
    /* the wake-up call. Night: Alex is asleep in bed, the duvet rising and falling, and the crab tiptoes up with an
       alarm clock on his head. He holds it out over the pillow; Alex pulls the duvet over his face. It rings, the
       window goes from moon to sun, and Alex is bolt upright with his hair on end. Then the crab holds out his
       trainers and Alex, half awake, reaches for them. */
    duoWakeUp: function () {
      var cx = 43, F = 20, ax = 10, S = 5;                 // S: the top of Alex's box when he sits up in bed
      var CLOCK = [".KK.....KK.", "KKKK.K.KKKK", ".KK.KKK.KK.", "..RRRRRRR..", ".RRWWWWWRR.", "RRWWWEWWWRR", "RRWWWEWWWRR", "RRWWWEEEWRR", "RRWWWWWWWRR", ".RRWWWWWRR.", "..RRRRRRR..", ".RR.....RR."];
      function clock(x, y) { return pix(x, y, CLOCK, { R: "r", W: "pw", E: "e", K: "k" }); }
      function rings(x, y, far) {
        var d = far ? 1 : 0;
        return R(x - 2 - d, y, 1, 2, "y") + R(x + 12 + d, y, 1, 2, "y") + R(x + 1, y - 2 - d, 2, 1, "y") + R(x + 8, y - 2 - d, 2, 1, "y") + R(x - 2 - d, y + 4, 1, 1, "y") + R(x + 12 + d, y + 4, 1, 1, "y");
      }
      function win(day) {
        return R(0, 1, 9, 10, "k") + R(1, 2, 7, 8, day ? "cu" : "zwu3") + R(0, 11, 9, 1, "gt") +
          (day ? R(3, 4, 3, 3, "tm") + R(2, 5, 5, 1, "tm") + R(4, 3, 1, 5, "tm") : pix(3, 3, [".##", "..##", "..##", ".##"], { "#": "fl" }) + R(2, 8, 1, 1, "pw") + R(6, 3, 1, 1, "pw"));
      }
      var bed = R(36, 16, 2, 15, "wd") + R(0, 23, 2, 8, "wd") + R(0, 31, 38, 3, "wd") + R(0, 33, 38, 1, "wd2") + R(1, 34, 2, 3, "wd2") + R(35, 34, 2, 3, "wd2") +
        R(2, 28, 34, 3, "fl") + R(26, 25, 10, 3, "pw");
      var asleep = flipH(turned(alexHead(0, 0) + R(4, 6, 2, 1, "e") + R(9, 6, 2, 1, "e") + R(6, 8, 2, 1, "mo"), 0, 28), 18);   // his head on the pillow, the top of it to the right
      function duvet(over) {                               // over him as he sleeps; over: pulled up over his face as well
        return R(2, 22, 24, 6, "t") + R(4, 21, 20, 1, "t") + R(3, 20, 3, 1, "t") + R(2, 28, 24, 3, "t2") +
          (over ? R(26, 17, 6, 11, "t") + R(27, 16, 5, 1, "t") + R(26, 28, 6, 3, "t2") + R(30, 16, 2, 3, "sk") : "");
      }
      var breath = frames(R(9, 19, 14, 2, "t"), "");
      var lap = R(2, 24, 27, 4, "t") + R(8, 23, 20, 1, "t") + R(2, 28, 27, 3, "t2");            // the duvet flung down to his lap
      function tee(x, y) {
        return R(x + 2, y + 11, 11, 1, "zwu1") + R(x, y + 12, 15, 3, "zwu1") + R(x + 2, y + 15, 11, 3, "zwu1") + R(x + 3, y + 18, 9, 4, "zwu1") + R(x + 4, y + 16, 3, 1, "zwu2") + R(x + 8, y + 16, 3, 1, "zwu2");
      }
      var spikes = R(ax + 4, S - 3, 1, 3, "hr") + R(ax + 6, S - 4, 1, 4, "hr") + R(ax + 8, S - 3, 1, 3, "hr") + R(ax + 10, S - 4, 1, 4, "hr");
      var wide = R(ax + 4, S + 4, 2, 3, "pw") + R(ax + 5, S + 5, 1, 1, "e") + R(ax + 9, S + 4, 2, 3, "pw") + R(ax + 9, S + 5, 1, 1, "e") + R(ax + 6, S + 8, 3, 2, "e");
      var sleepy = R(ax + 4, S + 6, 2, 1, "e") + R(ax + 9, S + 6, 2, 1, "e") + alexMouth(ax, S, true);
      var take = [[15, 13, 2, 2], [17, 11, 2, 3], [19, 9, 2, 3]];                                // his arm up and out to the trainers
      function sat(face, r) { return spikes + alexHead(ax, S) + tee(ax, S) + face + alexArm(-1, ax, S, "down") + alexArm(1, ax, S, r) + lap; }
      function bot(y, n, face, l) { return legsN(cx, y, n) + shell(cx, y) + face(y) + (l ? arm(-1, cx, y, l) : "") + arm(1, cx, y, "down"); }
      function look(dx, dy) { return function (y) { return gaze(cx, y, dx, dy); }; }
      function glad(y) { return eyes(cx, y, "happy") + blush(cx, y); }
      var reach = thick2(42, F + 6, 40, 15, "o");          // his arm, up and out over the pillow
      var SHOE = ["......WWW", "....WWWWW", ".WWWGWGWW", "WWWWWWWOO", "GGGGGGGGG"], SK = { W: "pw", G: "gt", O: "o" };
      var shoes = pix(31, 3, SHOE, SK) + pix(30, 9, SHOE, SK) + thick2(42, F + 6, 40, 15, "o") + R(38, 14, 4, 2, "o");   // the pair, one on the other, on his claw
      return { w: 68, h: 38, label: "The crab holds a ringing alarm clock over the sleeping Alex, who shoots bolt upright in bed, and then holds out his trainers", html:
        duoFloor() + bed +
        st("zwua", 1, win(false) + asleep + duvet(false) + breath + frames(
          bot(F, 4, look(-2, 0), "down") + clock(cx + 6, F - 12),
          bot(F - 2, 6, look(-2, 0), "down") + clock(cx + 6, F - 14))) +
        st("zwua", 2, win(false) + asleep + duvet(true) + bot(F, 4, look(-2, -1)) + reach + clock(30, 3)) +
        st("zwua", 3, win(true) + sat(wide, "down") + bot(F, 4, glad) + reach + frames(clock(29, 3) + rings(29, 3), clock(31, 3) + rings(31, 3, true))) +
        st("zwua", 4, win(true) + sat(sleepy, take) + bot(F, 4, glad) + shoes + clock(cx + 6, F - 12)) };
    },
    /* back extension: hips on a slanted pad, feet held; he bends down over it and comes up into one straight line */
    gymBackExt: function () {
      return gyScene("The crab, hips on a slanted pad, bends down over it and straightens up again",
        R(27, 13, 2, 10, "gy") + R(17, 17, 2, 6, "gy") + R(14, 22, 16, 1, "gy") + R(24, 18, 3, 4, "kb2") +
        gyTurns("gbe", [0, 1, 2], function (i) {
          return (i === 1 ? R(6, 6, 8, 11, "o") + R(8, 9, 2, 2, "e") + R(8, 14, 2, 2, "e") : gyBody(i ? 6 : 5, i ? 11 : 12, i ? -2 : -1, i ? -1 : 0, i > 1, 11, !i)) +
            gyLine("o", [13, 9, 15, 9, 25, 19]) + thick2(14, 13, 17, 16, "kb2") + thick2(15, 13, 19, 17, "kb2");
        }));
    },
    /* any movement without a picture of its own: two dumbbells pressed overhead, one and then the other */
    gymBell: function () {
      return gyScene("The crab presses two dumbbells overhead, one and then the other", gyTurns("gbl", [[4, 11], [8, 8], [11, 4], [8, 8]], function (p, i) {
        function side(h) { return gyLine("o", [7, 16, 4, 16, 4, h]) + gyBell(4, h); }
        return gyFront(12, 3, i % 2) + side(p[0]) + flipH(side(p[1]), 15.5);
      }));
    },
    /* standing calf raise: flat feet in red shoes, then right up on his toes, the dumbbell going up with him */
    gymCalf: function () {
      return gyScene("The crab rises onto his toes and comes down again, one dumbbell in his hand", gyTurns("gcf", [0, 2, 5], function (u, i) {
        var y = 16 - u;
        function foot(x) {
          return R(x, y, 2, 5, "o") + (i ? i > 1 ? R(x - 1, 16, 3, 2, "r") + R(x, 18, 3, 2, "r") + R(x + 1, 20, 3, 1, "r") + R(x + 2, 21, 4, 2, "r") : R(x - 1, 19, 4, 2, "r") + R(x + 1, 21, 5, 2, "r") : R(x - 1, 21, 7, 2, "r"));
        }
        return foot(5) + foot(13) + gyBody(4, y, 0, 1, i > 1) + gyLine("o", [15, y - 4, 23, y - 4, 23, y]) + gyBell(23, y + 1);
      }));
    },
    /* machine chest press: back against a pad, and the handles go straight out in front of him */
    gymChest: function () {
      return gyScene("The crab, back against a pad, pushes a machine's handles straight out in front of him",
        R(1, 1, 2, 22, "gy") + R(3, 1, 17, 2, "gy") + R(3, 6, 3, 13, "kb2") + R(6, 17, 11, 2, "kb2") + R(8, 19, 3, 4, "gy") + gyLine("o", [15, 15, 18, 15, 18, 21]) +
        gyTurns("gcp", [17, 20, 23, 26], function (x, i) {
          return thread(19, 3, x + 1, 8, "gy") + gyBody(6, 17, 0, 1, i > 1) + R(16, 11, x - 15, 2, "o") + R(x, 8, 2, 8, "k") + R(x, 11, 2, 2, "o");
        }));
    },
    /* ab crunch machine: a padded arm over his shoulders, folded forward and down from the waist */
    gymCrunch: function () {
      return gyScene("The crab, seated in a machine, folds forward from the waist against a padded arm, and the weights rise", R(7, 17, 10, 2, "kb2") + R(10, 19, 3, 4, "gy") + gyLine("o", [14, 15, 20, 15, 20, 21]) + R(22, 18, 2, 3, "kb2") +
        gyTurns("gcr", [[0, 5, 7, 16, 7], [3, 7, 7, 19, 8], [6, 10, 8, 22, 9], [9, 13, 9, 25, 10]], function (p, i) {
          return gyStack(0, i * 2) + gyBody(6, 17, p[0], 1, i > 1) + gyLine("gy", [5, 15, p[1], p[2], p[3], p[4]]) + R(p[3], p[4] - 1, 3, 6, "kb2");
        }));
    },
    /* single-leg hip extension: chest on a pad, standing on one leg, the other drives a roller back and up behind him */
    gymGlute: function () {
      return gyScene("The crab, leaning on a pad, drives one leg back and up behind him against a roller", R(25, 9, 2, 14, "gy") + R(20, 22, 10, 1, "gy") + R(22, 7, 3, 7, "kb2") +
        gyTurns("ggl", [[14, 20, 11, 18], [8, 20, 5, 17], [4, 17, 2, 13], [2, 13, 1, 9]], function (p, i) {
          return gyLine("o", [14, 14, 15, 21]) + gyLine("o", [12, 13, p[0], p[1]]) + R(p[2], p[3], 3, 3, "k") + gyBody(8, 16, 4, 1, i > 1) + gyLine("o", [19, 11, 22, 5]) + R(21, 4, 6, 2, "k") + R(22, 4, 2, 2, "o");
        }));
    },
    /* incline dumbbell press: lying back on a slanted bench, a dumbbell straight up from the chest */
    gymIncline: function () {
      return gyScene("The crab, lying back on a slanted bench, presses dumbbells up from his chest",
        thick2(4, 12, 13, 21, "kb2") + thick2(5, 12, 14, 21, "kb2") + R(14, 20, 8, 2, "kb2") + R(6, 17, 2, 6, "gy") + R(17, 22, 3, 1, "gy") + gyLine("o", [19, 16, 25, 16, 25, 21]) +
        gyTurns("gin", [8, 6, 4, 1], function (h, i) {
          return gyBody(13, 20, -8, 1, i > 1) + R(17, h, 2, 13 - h, "o") + gyBell(17, h);
        }));
    },
    /* knee raise: held up on the forearms at a tall frame, feet off the floor, the knees come up to the chest */
    gymKnee: function () {
      return gyScene("The crab, held up on his forearms at a tall frame, raises his knees to his chest", R(3, 1, 2, 22, "gy") + R(1, 22, 14, 1, "gy") + R(5, 1, 2, 9, "kb2") +
        gyTurns("gkr", [0, 1, 2], function (i) {
          return (i ? i > 1 ? R(13, 11, 10, 3, "o") + R(18, 13, 2, 5, "o") + R(21, 13, 2, 5, "o") : gyLine("o", [10, 11, 14, 15, 14, 19]) + gyLine("o", [13, 11, 17, 15, 17, 19]) : R(9, 11, 2, 9, "o") + R(14, 11, 2, 9, "o")) +
            gyBody(7, 11, 0, 1, i > 1);
        }) + R(17, 8, 8, 2, "kb2") + R(17, 6, 7, 2, "o") + R(23, 3, 2, 5, "k") + R(23, 5, 2, 2, "o"));
    },
    /* lateral raise: straight arms from his sides out to the height of his shoulders */
    gymLateral: function () {
      return gyScene("The crab raises two dumbbells out to his sides, arms straight, to shoulder height", gyTurns("glr", [[5, 18], [2, 17], [1, 13]], function (p, i) {
        return gyFront(12, 3, i > 1) + gyBoth(gyLine("o", [7, 13, p[0], p[1]]) + gyBell(p[0], p[1], 1));
      }));
    },
    /* seated leg curl: legs straight out in front, then the heels pull a roller down and under the seat */
    gymLegCurl: function () {
      return gyScene("The crab, seated with his legs out in front, pulls a roller down and under the seat with his heels",
        R(2, 5, 2, 14, "kb2") + R(4, 15, 12, 2, "kb2") + R(4, 17, 3, 6, "gy") + R(1, 22, 9, 1, "gy") +
        gyTurns("glc", [[27, 13, 25, 15], [25, 18, 22, 19], [20, 21, 17, 20], [15, 20, 12, 18]], function (p, i) {
          return thread(19, 16, p[2] + 1, p[3] + 1, "gy") + gyLine("o", [15, 13, 19, 13, p[0], p[1]]) + R(p[2], p[3], 3, 3, "k") + gyBody(4, 15, 0, 1, i > 1);
        }) + R(16, 10, 5, 3, "kb2"));
    },
    /* leg extension: shins hanging, then kicked up straight in front with the roller on top of them */
    gymLegExt: function () {
      return gyScene("The crab, seated, kicks his shins up in front of him against a roller",
        R(2, 5, 2, 12, "kb2") + R(4, 15, 14, 2, "kb2") + R(8, 17, 3, 6, "gy") + R(5, 22, 9, 1, "gy") +
        gyTurns("gle", [[19, 20, 22, 18], [24, 19, 26, 15], [27, 16, 26, 12], [28, 13, 26, 10]], function (p, i) {
          return gyLine("o", [15, 13, 19, 13, p[0], p[1]]) + R(p[2], p[3], 3, 3, "k") + gyBody(4, 15, 0, 1, i > 1) + (i > 2 ? gyDrop(17, 6) : "");
        }));
    },
    /* walking lunge: a long step forward, down until the back knee is by the floor, and up again; dumbbells hanging */
    gymLunge: function () {
      return gyScene("The crab steps forward and sinks into a lunge, a dumbbell hanging in each hand", gyTurns("glu", [
        [9, 12, 0, [10, 11, 10, 21], [17, 11, 17, 21]], [9, 13, 0, [10, 12, 8, 16, 3, 21], [17, 12, 23, 16, 23, 21]], [10, 17, 1, [11, 16, 9, 20, 2, 20], [18, 17, 26, 17, 26, 21]]], function (p, i) {
          var x = p[0], y = p[1];
          return gyLine("o", p[3]) + gyLine("o", p[4]) + (i > 1 ? R(1, 20, 2, 3, "o") : "") + gyBody(x, y, 0, 1, i > 1) +
            [x - 4, x + 13].map(function (h) { return R(h > x ? x + 11 : h, y - 5, 4, 2, "o") + R(h, y - 4, 2, 4, "o") + gyBell(h, y - 2 - p[2]); }).join("");
        }));
    },
    /* plank: nothing moves but the clock, a tremble and the sweat */
    gymPlank: function () {
      return gyScene("The crab holds a plank on his forearms, trembling, while a stopwatch goes round", R(3, 1, 7, 9, "k") + R(2, 2, 9, 7, "k") + R(5, 0, 3, 1, "gy") +
        gyTurns("gpk", [[6, 3, 1, 3], [6, 5, 3, 1], [6, 5, 1, 3], [4, 5, 3, 1]], function (p, i) {
          var y = i % 2;
          return R(p[0], p[1], p[2], p[3], "e") + R(11, 16 + y, 5, 3, "o") + R(6, 17 + y, 6, 3, "o") + R(2, 18 + y, 5, 3 - y, "o") + R(2, 20, 2, 3, "o") +
            gyBody(14, 20 + y, 0, 1, i > 1, 13) + R(22, 20, 2, 3, "o") + R(22, 21, 8, 2, "o") + (i > 1 ? gyDrop(29, 10 + i) : "");
        }));
    },
    /* preacher curl: the upper arm lies on a slanted pad and only the forearm moves, the bar's plate at the end of it */
    gymPreacher: function () {
      return gyScene("The crab, his upper arm on a slanted pad, curls a bar up to his chin", R(3, 17, 9, 2, "kb2") + R(6, 19, 3, 4, "gy") + R(17, 17, 2, 6, "gy") + R(14, 22, 8, 1, "gy") + gyLine("o", [11, 15, 14, 16, 14, 21]) +
        gyTurns("gpc", [[26, 19], [28, 14], [25, 8], [19, 7]], function (p, i) {
          return gyBody(2, 17, 1, 1, i > 1) + thick2(14, 13, 19, 18, "kb2") + thick2(15, 13, 20, 18, "kb2") + gyLine("o", [12, 9, 19, 15, p[0], p[1]]) + gyPlate(p[0], p[1]);
        }));
    },
    /* lat pulldown: seated under a long bar on a cable, and the bar comes down to the chest */
    gymPulldown: function () {
      return gyScene("The crab, seated, pulls a long bar down to his chest on a cable", R(8, 0, 15, 1, "gy") + R(13, 20, 5, 1, "kb2") + R(14, 21, 3, 2, "gy") +
        gyTurns("gpd", [3, 6, 10, 15], function (b, i) {
          return R(15, 1, 1, b - 1, "k") + R(9, 19, 13, 1, "o") + gyBoth(R(9, 19, 2, 4, "o")) + gyBody(9, 19, 0, 0, i > 2, 13) +
            R(2, b, 27, 1, "k") + gyBoth(R(1, b + 1, 2, 1, "k") + gyLine("o", i > 2 ? [7, 14, 4, 18, 4, b] : [7, 14, 4, b]));
        }));
    },
    /* pull-up: the bar stays, he goes up: from a dead hang to chin over the bar */
    gymPullup: function () {
      return gyScene("The crab pulls himself up from a dead hang until his chin is over the bar", gyBoth(R(1, 5, 2, 18, "gy")) + 
        gyTurns("gpu", [12, 9, 5, 1], function (y, i) {
          return gyFront(y, 2, i === 2) + R(1, 5, 29, 2, "k") + gyBoth(gyLine("o", y > 5 ? [7, y + 3, 6, 5] : [7, y + 3, 5, y + 7, 5, 5]));
        }));
    },
    /* the ride: a spin bike, the near leg going round, the wheel turning, a sweatband */
    gymRide: function () {
      return gyScene("The crab rides a spin bike in a sweatband", R(4, 22, 26, 1, "gy") + R(8, 14, 2, 8, "gy") + R(5, 12, 8, 2, "kb2") + R(9, 18, 14, 1, "gy") + R(25, 8, 2, 7, "gy") + R(21, 7, 6, 2, "k") +
        R(23, 14, 6, 9, "k") + R(22, 15, 8, 7, "k") + R(24, 16, 4, 5, "w") +
        gyTurns("gri", [[17, 15, 15, 20], [18, 13, 12, 18], [20, 12, 15, 15], [20, 13, 18, 18]], function (p, i) {
          var b = i % 2;
          return (b ? R(24, 18, 4, 1, "gy") : R(25, 16, 2, 5, "gy")) + gyLine("o", [12, 11, p[0], p[1], p[2], p[3]]) + R(p[2] - 1, p[3] + 2, 4, 1, "k") +
            gyBody(5, 12 + b, 0, 1) + R(5, 5 + b, 11, 1, "r") + R(3, 5 + b, 2, 1, "r") + R(3, 6 + b, 1, 2, "r") + gyLine("o", [15, 8 + b, 21, 7]);
        }));
    },
    /* seated row: feet against a plate, a handle on a level cable pulled in to the body, elbows out behind */
    gymRow: function () {
      return gyScene("The crab, seated, pulls a handle in to his body on a cable, and the weights rise", R(3, 17, 10, 2, "kb2") + R(6, 19, 3, 4, "gy") + R(24, 15, 2, 8, "gy") +
        gyTurns("grw", [[22, 2], [19, 1], [15, -1]], function (p, i) {
          var x = p[0];
          return gyStack(28, i * 2) + R(x + 2, 11, 26 - x, 1, "k") + gyLine("o", [12, 15, 18, 14, 22, 20]) + (i > 1 ? gyLine("o", [2, 11, 0, 11, 0, 13]) : "") +
            gyBody(3, 17, p[1], 1, i > 1) + R(13, 11, x - 13, 2, "o") + R(x, 9, 2, 6, "k") + R(x, 11, 2, 2, "o");
        }));
    },
    /* machine shoulder press: two loaded handles on rails, from the shoulders to overhead */
    gymShoulder: function () {
      return gyScene("The crab, seated between two rails, presses a machine's handles overhead",
        gyBoth(R(2, 2, 1, 21, "gy") + R(1, 22, 4, 1, "gy") + R(9, 20, 2, 3, "o")) + R(2, 2, 27, 1, "gy") + R(12, 20, 7, 1, "kb2") + R(14, 21, 3, 2, "gy") +
        gyTurns("gsp", [13, 10, 7, 4], function (h, i) {
          return gyBody(9, 20, 0, 0, i > 0, 13) + gyBoth(gyLine("o", [7, 16, 5, 16, 5, h]) + R(3, h, 6, 1, "k") + R(1, h - 2, 3, 5, "k"));
        }));
    },
    /* goblet squat, from the side: one dumbbell on end held out in front of the chest, hips back and down until the
       thighs are level, and up again */
    gymSquat: function () {
      return gyScene("The crab squats low and stands up again, one dumbbell held upright in front of his chest", gyTurns("gsq", [[8, 13, 10, 10], [7, 15, 8, 12], [5, 17, 6, 13], [4, 18, 5, 13]], function (p, i) {
        var x = p[0], y = p[1];                                                 // the row under him; then the hip and the knee of the leg behind
        return [0, 6].map(function (n) { return gyLine("o", i ? [p[2] + n, y, p[3] + n, i > 1 ? y : y + 2, 10 + n, i > 1 ? y + 2 : 20, 10 + n, 21] : [10 + n - n / 6, y, 10 + n - n / 6, 21]); }).join("") +
          gyBody(x, y, 0, 1, i > 1) + R(x + 11, y - 5, 4, 2, "o") + gyBell(x + 15, y - 5, 1);
      }));
    },
    /* triceps pushdown: elbows pinned to his sides, a short bar on a high cable pushed down until the arms are straight */
    gymTriceps: function () {
      return gyScene("The crab, standing, pushes a short bar down on a cable from overhead, and the weights rise", R(18, 0, 13, 2, "gy") + R(4, 17, 2, 6, "o") + R(11, 17, 2, 6, "o") +
        gyTurns("gtr", [[20, 9], [21, 13], [20, 17], [18, 20]], function (p, i) {
          return gyStack(28, i * 2) + R(20, 2, 1, p[1] - 2, "k") + gyBody(3, 17, 1, 1, i > 1) + gyLine("o", [13, 11, 16, 15, p[0], p[1]]) + R(17, p[1], 7, 2, "k") + R(p[0] > 19 ? 20 : 18, p[1], 2, 2, "o");
        }));
    },
    /* the mark in the bar: two dumbbells held up. While the page scrolls he does a set instead (.is-busy), a
       different one for each section (data-act picks .rp-1 to .rp-6): dumbbell press, squat, jumping jacks,
       jump rope, pull-ups, a run. 27 squares wide so that it fits the bar of a 320 px phone at one pixel a
       square, and 22 tall so that it fits the desktop bar at two. */
    reps: function () {
      var x = 2, y = 5;
      function bell(cx, top) { return R(cx - 3, top, 2, 3, "k") + R(cx + 2, top, 2, 3, "k") + R(cx - 1, top + 1, 3, 1, "k") + R(cx, top, 2, 3, "o"); }
      function hold(by, l, r) {                           // a dumbbell over each shoulder; l, r: is that one pressed up
        return [[x + 1, l], [x + 21, r]].map(function (s) { return s[1] ? bell(s[0], by - 5) + R(s[0], by - 2, 2, 2, "o") : bell(s[0], by - 3); }).join("");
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
        act(5, rig + R(x + 1, 1, 2, 4, "o") + R(x + 20, 1, 2, 4, "o") + stand(y), rig + stand(1, "happy")) +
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
    if (io && el.firstChild && el.firstChild.nodeType === 1) io.unobserve(el.firstChild);
    el.innerHTML = '<svg class="crab sc-' + scene + (s.clip ? " cb-clip" : "") + (opts.cls ? " " + opts.cls : "") + '" viewBox="0 ' + (s.h - h) + " " + w + " " + h +
      '" role="img" aria-label="' + ((opts.turn && s.label) || opts.label || s.label || "The Claude Bod crab") + '" shape-rendering="crispEdges">' + s.html +
      (opts.turn ? '<rect class="cb-clock" width="1" height="1"/>' : "") + "</svg>";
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
  /* A slot that takes turns: one scene at a time, in the order given, round and round (opts.shuffle, data-shuffle in
     markup: in an order drawn afresh for every visit, so that a slot of ten opens on any one of them). A scene stays for at least
     opts.hold seconds (4.4 unless told otherwise) and always to the end of its own loop, so nothing is cut off half
     way through: its loop is --cb-loop in claudebod.css, and the drawing carries a clock (.cb-clock) that runs
     exactly that long and says when it has come round. The clock stops with everything else when the drawing is
     off screen, and it never runs under prefers-reduced-motion, where the slot keeps its first scene's resting
     picture. Every scene in a slot is padded to the tallest of them, so the slot keeps its size; give it scenes of
     one width. Each scene brings its own label for screen readers (opts.label is used for one that has none). */
  // What one scene of a slot is told. The slot's one value (opts.value, data-value) is for its own scene: the one named
  // in data-crab (opts.own), or the first of the names. Any other scene gets a value only if it is given one by name
  // (opts.values, data-value-<scene>). A step count must never be read out as a weight because the two share a slot.
  function told(o, n, own) {
    var c = {}, k, vs = o.values || {}, v = vs[n] != null ? vs[n] : vs[n.toLowerCase()];
    for (k in o) c[k] = o[k];
    c.value = v != null && v !== "" ? v : n === own ? o.value : undefined;
    return c;
  }
  function cycle(el, names, opts) {
    if (typeof el === "string") el = document.getElementById(el);
    names = (names || []).map(function (n) { return String(n).trim(); }).filter(function (n) { return SCENES[n]; });
    if (!el || !names.length) return null;
    var o = {}, k, h = 0;
    for (k in opts || {}) o[k] = opts[k];
    var own = SCENES[o.own] ? o.own : names[0];
    if (o.shuffle) for (k = names.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), sw = names[k]; names[k] = names[j]; names[j] = sw; }
    names.forEach(function (n) { h = Math.max(h, SCENES[n](told(o, n, own)).h); });
    o.h = Math.max(h, o.h || 0); o.turn = names.length > 1;
    var first = !el.__turn;
    el.__turn = { names: names, i: 0, opts: o, own: own, hold: +o.hold || 4.4 };
    var svg = mount(el, names[0], told(o, names[0], own));
    el.setAttribute("data-now", names[0]);
    if (first) el.addEventListener("animationiteration", function (e) {
      var t = el.__turn;
      if (t.names.length < 2 || !e.target.classList || !e.target.classList.contains("cb-clock") || e.elapsedTime + 0.05 < t.hold) return;
      t.i = (t.i + 1) % t.names.length;
      mount(el, t.names[t.i], told(t.opts, t.names[t.i], t.own));
      el.setAttribute("data-now", t.names[t.i]);
    });
    return svg;
  }
  // every <span data-crab="scene"> on the page becomes that scene; with data-cycle="a,b,c" it takes turns through those
  function auto() {
    var nodes = document.querySelectorAll("[data-crab]");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.firstChild) continue;
      var o = { label: n.getAttribute("data-label") || undefined, build: n.hasAttribute("data-build"),
        happy: n.hasAttribute("data-happy"), cls: n.getAttribute("data-cls") || undefined, value: n.getAttribute("data-value") || undefined,
        max: +n.getAttribute("data-max") || 0, h: +n.getAttribute("data-h") || 0, hold: +n.getAttribute("data-hold") || 0,
        shuffle: n.hasAttribute("data-shuffle") };
      for (var j = 0; j < n.attributes.length; j++) if (n.attributes[j].name.indexOf("data-value-") === 0) { o.values = o.values || {}; o.values[n.attributes[j].name.slice(11)] = n.attributes[j].value; }
      if (n.getAttribute("data-cycle")) { o.own = n.getAttribute("data-crab"); cycle(n, n.getAttribute("data-cycle").split(","), o); }
      else mount(n, n.getAttribute("data-crab"), o);
    }
  }

  window.Crab = { mount: mount, auto: auto, cycle: cycle, scenes: Object.keys(SCENES) };
})();
