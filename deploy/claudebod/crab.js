/* ============================================================================
   CLAUDE BOD — the crab.
   He is drawn on the logo's grid: an orange block 23 squares wide and 13 tall,
   two square eyes, four legs. Every scene is SVG rects on that grid plus CSS
   keyframes (claudebod.css, "THE CRAB") that move in whole squares.

   Two kinds of arm:
   - lifting scenes keep the logo's arm, the one with the bicep
   - everything else gets stick arms, one square thick

   Alex is on the same grid: 15 squares wide and 36 tall, brown hair, fitted tee
   (alexBody(), below). No glasses: at this size they read as sunglasses. He shares two scenes with the crab, "board"
   and "origin", and all of the "duo" ones: thirteen little scenes 68 squares by 38 in which the two of them do
   something together (a high five, a spot on the bench, the tape measure, lunch under a serving dome, the step
   counter, the day's grade, a set of curls, the chart, pull-ups, the weigh-in, the shake, the spin bike, a finish
   line). Each stands in one place on the page.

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
  ALEX_ARM.palm = [[15, 12, 2, 2], [17, 11, 2, 2], [19, 9, 2, 2], [21, 7, 2, 4]];   // up and out, the hand open: a high five
  ALEX_ARM.swing = [[13, 15, 2, 5], [15, 18, 2, 2]];                                  // bent at the elbow, the fist forward: mid-stride
  ALEX_ARM.curl = [[13, 15, 2, 5], [15, 14, 2, 6], [13, 13, 3, 2]];                     // the forearm folded up, the hand at the collarbone
  ALEX_ARM.apart = [[15, 13, 2, 3], [17, 16, 2, 4], [18, 20, 2, 3]];                    // held away from his sides, as for a tape measure
  // a row of squares from one square to another, a square at a time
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
      // the spotting arm: out from his side, up to the bar's height, and a claw three squares tall against the plate. It is one solid line, so it shows at two pixels a square
      function reach(dy, touch) {
        var hub = 9 + dy, ex = cx + 23, hx = AX - (touch ? 5 : 6);
        return R(ex, cy + 7, hx - 1 - ex, 1, "o") + R(hx - 1, Math.min(hub, cy + 7), 1, Math.abs(cy + 7 - hub) + 1, "o") + R(hx, hub - 1, 1, 4, "o");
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
  /* A slot that takes turns: one scene at a time, in the order given, round and round. A scene stays for at least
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
        max: +n.getAttribute("data-max") || 0, h: +n.getAttribute("data-h") || 0, hold: +n.getAttribute("data-hold") || 0 };
      for (var j = 0; j < n.attributes.length; j++) if (n.attributes[j].name.indexOf("data-value-") === 0) { o.values = o.values || {}; o.values[n.attributes[j].name.slice(11)] = n.attributes[j].value; }
      if (n.getAttribute("data-cycle")) { o.own = n.getAttribute("data-crab"); cycle(n, n.getAttribute("data-cycle").split(","), o); }
      else mount(n, n.getAttribute("data-crab"), o);
    }
  }

  window.Crab = { mount: mount, auto: auto, cycle: cycle, scenes: Object.keys(SCENES) };
})();
