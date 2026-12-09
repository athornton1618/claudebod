/* ============================================================================
   The pixel art: the robot, you, and the scenes the two of you share.

   Everything here is SVG rectangles on a grid of squares. No image files.
   - The robot is the Claude Bod mascot: an orange block 23 squares wide and 13
     tall, two square eyes, four legs, stick arms.
   - You are drawn on the same grid, in a box 15 squares wide and 36 tall. How
     you look comes from "avatar" in profile.json (see AVATAR below).
   - A scene is a function that returns { w, h, label, base, frames, ms }.
     `base` is drawn all the time, `frames` are drawings shown one after the
     other, and `ms` says how long each one stays. That is all the animation
     there is: no tweening, things move by whole squares.

   Pixel.avatar(cfg)               set how you look (the page calls this once)
   Pixel.mount(el, scene, opts)    draw a scene into a block element
   Pixel.cycle(el, names, opts)    a slot that takes turns through several scenes
   Pixel.auto()                    mount every <span data-px="scene"> on the page
   Pixel.scene(name, fn)           add a scene of your own (fn gets the kit below)
   Pixel.scenes()                  the names of the scenes

   A square is always a whole number of screen pixels (fit(), below): that is
   what keeps the edges sharp on a phone. Scenes stop when they are off screen,
   and under prefers-reduced-motion they show one finished drawing.
   ============================================================================ */
(function () {
  "use strict";

  // one square or block of squares. Colour classes (bod.css, "the pixel art"):
  //   o robot · e eye · bl blush · k iron · m grey · w paper · y yellow · b blue · g green · r red · t teal
  //   sk skin · s2 skin in shade · hr hair · tp top · t2 top in shade · bt bottoms · sh shoes · so soles · mo mouth · gl lens
  function R(x, y, w, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="' + c + '"/>'; }

  /* ---------- the robot ---------- */
  function eyes(x, y, mode) {
    function arc(ex) { return R(ex, y + 4, 3, 1, "e") + R(ex, y + 5, 1, 1, "e") + R(ex + 2, y + 5, 1, 1, "e"); }
    if (mode === "closed") return R(x + 5, y + 5, 3, 1, "e") + R(x + 16, y + 5, 3, 1, "e");
    if (mode === "happy") return arc(x + 5) + arc(x + 16);
    return R(x + 5, y + 4, 3, 3, "e") + R(x + 16, y + 4, 3, 3, "e");
  }
  function shell(x, y, mode) {
    return R(x, y, 23, 13, "o") + eyes(x, y, mode) + (mode ? R(x + 2, y + 8, 2, 1, "bl") + R(x + 19, y + 8, 2, 1, "bl") : "");
  }
  // four legs n rows long; step 1 or 2 lifts every other one a row (a walk)
  function feet(x, y, n, spread, step) {
    return [x - (spread ? 1 : 0), x + 3, x + 18, x + 21 + (spread ? 1 : 0)].map(function (lx, i) {
      return R(lx, y + 13, 2, n - (step && i % 2 === step - 1 ? 1 : 0), "o");
    }).join("");
  }
  // a stick arm: squares [k, dy, w, h], k counted outward from the body's edge, dy down from its top
  var POSE = {
    down: [[0, 7, 2, 1], [1, 8, 1, 4]],
    low: [[0, 7], [1, 8], [2, 9], [3, 10]],
    out: [[0, 7, 4, 1]],
    high: [[0, 7], [1, 6], [2, 5], [3, 4]],
    vee: [[0, 6], [1, 5], [2, 4], [3, 3], [4, 2]],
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
  // o: face ("happy", "closed"), l and r (arm poses), legs (rows), spread, step
  function robot(x, y, o) {
    o = o || {};
    return feet(x, y, o.legs || 4, o.spread, o.step) + shell(x, y, o.face) + arm(-1, x, y, o.l || "down") + arm(1, x, y, o.r || o.l || "down");
  }

  /* ---------- you ----------
     AVATAR is what profile.json's "avatar" may say. Colours are any CSS colour.
       skin, hair, top, bottom, shoes   colours
       hairStyle     short · buzz · bald · curly · bob · long · bun · ponytail
       beard         none · stubble · moustache · goatee · beard
       glasses       true or false
       topStyle      tee · tank · long
       bottomStyle   pants · shorts
       build         slim · medium · broad                                      */
  var AVATAR = { skin: "#e8b88f", hair: "#4a3324", top: "#3f7fd0", bottom: "#27304d", shoes: "#eef0f4",
    hairStyle: "short", beard: "none", glasses: false, topStyle: "tee", bottomStyle: "pants", build: "medium" };
  var AV = {};
  function shade(hex, k) {            // a colour k times as bright (for the shaded side of things)
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim()); if (!m) return hex;
    var n = parseInt(m[1], 16);
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) { return ("0" + Math.round(Math.max(0, Math.min(255, c * k))).toString(16)).slice(-2); }).join("");
  }
  function avatar(cfg) {
    var k, root = document.documentElement.style;
    for (k in AVATAR) AV[k] = cfg && cfg[k] != null && cfg[k] !== "" ? cfg[k] : AVATAR[k];
    root.setProperty("--av-skin", AV.skin); root.setProperty("--av-skin2", shade(AV.skin, 0.84));
    root.setProperty("--av-hair", AV.hair); root.setProperty("--av-top", AV.top); root.setProperty("--av-top2", shade(AV.top, 0.8));
    root.setProperty("--av-bottom", AV.bottom); root.setProperty("--av-shoes", AV.shoes);
    return AV;
  }
  avatar();

  // (x, y) is the top-left of your box; your feet are on row y + 35
  function head(x, y) {
    var s = AV.hairStyle, b = AV.beard,
      cap = R(x + 4, y + 1, 7, 1, "hr") + R(x + 3, y + 2, 9, 2, "hr"),
      scalp = R(x + 4, y + 1, 7, 1, "sk") + R(x + 3, y + 2, 9, 2, "sk"),
      out = R(x + 3, y + 4, 9, 5, "sk") + R(x + 4, y + 9, 7, 1, "sk") + R(x + 6, y + 10, 3, 1, "sk");            // face, chin, neck
    if (s === "bald") out += scalp;
    else if (s === "buzz") out += scalp + R(x + 4, y + 1, 7, 1, "hr") + R(x + 3, y + 2, 9, 1, "hr");
    else if (s === "curly") out += R(x + 4, y, 7, 1, "hr") + R(x + 2, y + 1, 11, 3, "hr") + R(x + 2, y + 4, 1, 2, "hr") + R(x + 12, y + 4, 1, 2, "hr");
    else if (s === "bob") out += cap + R(x + 2, y + 2, 1, 7, "hr") + R(x + 12, y + 2, 1, 7, "hr");
    else if (s === "long") out += cap + R(x + 6, y + 3, 3, 1, "sk") + R(x + 2, y + 2, 1, 11, "hr") + R(x + 12, y + 2, 1, 11, "hr") + R(x + 3, y + 9, 1, 3, "hr") + R(x + 11, y + 9, 1, 3, "hr");
    else if (s === "bun") out += cap + R(x + 6, y - 1, 3, 2, "hr");
    else if (s === "ponytail") out += cap + R(x + 6, y + 3, 4, 1, "sk") + R(x + 12, y + 2, 2, 2, "hr") + R(x + 13, y + 4, 1, 5, "hr");
    else out += cap + R(x + 7, y + 3, 4, 1, "sk");                                                               // short, with a side part
    out += R(x + 4, y + 4, 2, 1, "hr") + R(x + 9, y + 4, 2, 1, "hr");                                            // eyebrows
    if (b === "stubble") out += R(x + 3, y + 7, 1, 2, "s2") + R(x + 11, y + 7, 1, 2, "s2") + R(x + 4, y + 9, 7, 1, "s2");
    if (b === "moustache" || b === "goatee" || b === "beard") out += R(x + 5, y + 7, 5, 1, "hr");
    if (b === "goatee") out += R(x + 5, y + 9, 5, 1, "hr");
    if (b === "beard") out += R(x + 3, y + 6, 1, 3, "hr") + R(x + 11, y + 6, 1, 3, "hr") + R(x + 4, y + 8, 2, 1, "hr") + R(x + 9, y + 8, 2, 1, "hr") + R(x + 4, y + 9, 7, 1, "hr");
    return out;
  }
  function torso(x, y) {
    var b = AV.build, tank = AV.topStyle === "tank", slim = b === "slim", sx = slim ? 1 : 0, s;
    if (tank) s = R(x + 2 + sx, y + 11, 11 - 2 * sx, 1, "sk") + R(x + sx, y + 12, 15 - 2 * sx, 3, "sk") + R(x + 4, y + 11, 2, 1, "tp") + R(x + 9, y + 11, 2, 1, "tp") + R(x + 3, y + 12, 9, 3, "tp");
    else s = R(x + 2 + sx, y + 11, 11 - 2 * sx, 1, "tp") + R(x + sx, y + 12, 15 - 2 * sx, 3, "tp") + R(x + 6, y + 11, 3, 1, "sk");
    if (slim) s += R(x + 3, y + 15, 9, 7, "tp");
    else if (b === "broad") s += R(x + 1, y + 15, 13, 4, "tp") + R(x + 2, y + 19, 11, 3, "tp");
    else s += R(x + 2, y + 15, 11, 3, "tp") + R(x + 3, y + 18, 9, 4, "tp");
    return s + R(x + 4, y + 16, 3, 1, "t2") + R(x + 8, y + 16, 3, 1, "t2");
  }
  // step 1 or 2 lifts that foot a row (a walk on the spot)
  function legs(x, y, step) {
    var shorts = AV.bottomStyle === "shorts", s = R(x + 3, y + 22, 9, 2, "bt");
    [3, 8].forEach(function (lx, i) {
      var up = step === i + 1 ? 1 : 0, len = 10 - up;
      s += shorts ? R(x + lx, y + 24, 4, 4, "bt") + R(x + lx, y + 28, 4, len - 4, "sk") : R(x + lx, y + 24, 4, len, "bt");
      s += R(x + lx - 1, y + 34 - up, 5, 1, "sh") + R(x + lx - 1, y + 35 - up, 5, 1, "so");
    });
    return s;
  }
  // where you are looking: "r" at the robot, "l" away, anything else at the reader
  function face(x, y, look, grin) {
    var a = look === "l" ? 4 : 5, b = look === "r" ? 10 : 9, s = "";
    if (AV.glasses) s += R(x + 4, y + 5, 3, 2, "gl") + R(x + 8, y + 5, 3, 2, "gl") + R(x + 7, y + 5, 1, 1, "k") + R(x + 3, y + 5, 1, 1, "k") + R(x + 11, y + 5, 1, 1, "k");
    return s + R(x + a, y + 5, 1, 2, "e") + R(x + b, y + 5, 1, 2, "e") + R(x + 6, y + 8, 3, 1, "mo") + (grin ? R(x + 5, y + 7, 1, 1, "mo") + R(x + 9, y + 7, 1, 1, "mo") : "");
  }
  // your arms, written for the reader's right and mirrored for the left: [dx, dy, w, h]. The last square is the hand.
  var ARM = {
    down: [[13, 15, 2, 7], [13, 22, 2, 2]],
    swing: [[13, 15, 2, 5], [13, 20, 2, 2]],
    hip: [[14, 15, 2, 4], [12, 19, 3, 2]],
    palm: [[15, 12, 2, 2], [17, 10, 2, 2], [19, 8, 2, 2], [21, 6, 2, 3]],
    cheer1: [[15, 11, 2, 2], [17, 9, 2, 2], [18, 5, 2, 4], [17, 3, 4, 2]],
    cheer2: [[15, 12, 2, 2], [17, 10, 2, 2], [18, 7, 2, 3], [17, 5, 4, 2]],
    flex: [[15, 12, 4, 2], [17, 7, 2, 5], [16, 5, 3, 2]],
    rack: [[15, 13, 2, 2], [17, 11, 2, 2], [16, 9, 2, 2]],        // a bar held at the collarbone
    mid: [[15, 11, 2, 1], [16, 5, 2, 6], [16, 3, 2, 2]],          // half way up
    lock: [[14, 11, 2, 1], [15, -1, 2, 12], [15, -3, 2, 2]],      // locked out overhead
    reach: [[13, 15, 2, 4], [15, 18, 2, 2], [17, 20, 2, 2]],      // a hand out to the table
    bite: [[13, 15, 2, 3], [11, 13, 3, 2], [9, 10, 2, 3]]         // and up to the mouth
  };
  function pArm(side, x, y, pose) {
    var list = ARM[pose] || pose, sleeve = AV.topStyle === "long";
    return list.map(function (a, i) {
      return R(side < 0 ? x + 15 - a[0] - a[2] : x + a[0], y + a[1], a[2], a[3], sleeve && i < list.length - 1 ? "tp" : "sk");
    }).join("");
  }
  // o: look, grin, l and r (arm poses), step
  function person(x, y, o) {
    o = o || {};
    return head(x, y) + torso(x, y) + legs(x, y, o.step) + face(x, y, o.look, o.grin) + pArm(-1, x, y, o.l || "down") + pArm(1, x, y, o.r || o.l || "down");
  }

  /* ---------- the scenes ----------
     The ones with both of you are 68 squares wide and 42 tall with the floor on the last row, so they can take
     turns in one slot without anything jumping. You stand at (AX, AY); the robot stands at (CX, F). */
  var SW = 68, SH = 42, AX = 8, AY = 5, CX = 36, F = 24;
  function floor() { return R(4, 41, 60, 1, "m"); }
  function you(o) { return person(AX, AY, o); }
  function bot(y, o) { return robot(CX, y == null ? F : y, o); }
  function bar(y) {        // a barbell across your hands on row y
    return R(AX - 5, y, 25, 1, "k") + R(AX - 7, y - 3, 2, 7, "k") + R(AX - 5, y - 2, 1, 5, "k") + R(AX + 20, y - 3, 2, 7, "k") + R(AX + 19, y - 2, 1, 5, "k");
  }
  var SCENES = {
    // a high five: the robot has to jump for it
    duoFive: function () {
      var shadow = R(CX + 3, 40, 17, 1, "m"),
        rays = R(31, 6, 1, 3, "y") + R(27, 8, 1, 2, "y") + R(34, 9, 1, 2, "y") + R(24, 11, 2, 1, "y") + R(29, 17, 1, 2, "y"),
        dust = R(CX - 3, 40, 2, 1, "m") + R(CX - 5, 39, 1, 1, "m") + R(CX + 24, 40, 2, 1, "m") + R(CX + 27, 39, 1, 1, "m");
      function air(y) { return R(CX + 5, y + 19, 1, 3, "m") + R(CX + 11, y + 20, 1, 3, "m") + R(CX + 17, y + 19, 1, 3, "m"); }
      var up = { look: "r", grin: true, l: "down", r: "palm" };
      return { w: SW, h: SH, label: "You and the robot high-five: the robot has to jump for it", base: floor(), rest: 3,
        frames: [
          you({ look: "r", l: "down", r: "hip" }) + bot(F, { l: "low" }),
          you(up) + bot(F + 2, { legs: 2 }),
          you(up) + shadow + air(17) + bot(17, { l: "vee", r: "high" }),
          you(up) + shadow + air(11) + bot(11, { face: "happy", l: "vee" }) + rays,
          you(up) + shadow + bot(18, { face: "happy", l: "vee", r: "high" }),
          you({ grin: true, l: "down", r: "hip" }) + dust + bot(F + 2, { face: "happy", l: "out", legs: 2 }),
          you({ grin: true, l: "cheer1" }) + bot(F, { face: "happy", l: "vee" }),
          you({ grin: true, l: "cheer2" }) + bot(F - 1, { face: "happy", l: "high" }),
          you({ grin: true, l: "cheer1" }) + bot(F, { face: "happy", l: "vee" }),
          you({ grin: true, l: "cheer2" }) + bot(F - 1, { face: "happy", l: "high" })
        ],
        ms: [1100, 320, 200, 700, 200, 380, 300, 300, 300, 300] };
    },
    // an overhead press, with the robot counting
    duoLift: function () {
      return { w: SW, h: SH, label: "You press a barbell overhead while the robot cheers", base: floor(), rest: 2,
        frames: [
          you({ look: "f", l: "rack" }) + bar(AY + 10) + bot(F, { l: "low" }),
          bar(AY + 3) + you({ look: "f", l: "mid" }) + bot(F, { l: "high" }),
          you({ look: "f", grin: true, l: "lock" }) + bar(AY - 3) + bot(F - 2, { face: "happy", l: "vee" }) + R(CX + 5, F + 17, 1, 2, "m") + R(CX + 17, F + 17, 1, 2, "m"),
          bar(AY + 3) + you({ look: "f", l: "mid" }) + bot(F, { face: "happy", l: "high" })
        ],
        ms: [800, 180, 900, 180] };
    },
    // a walk, side by side
    duoWalk: function () {
      var frames = [], i, k, ground, phones = R(CX - 2, F - 1, 27, 1, "k") + R(CX - 3, F, 3, 6, "k") + R(CX + 23, F, 3, 6, "k") + R(CX - 3, F + 1, 1, 4, "t") + R(CX + 25, F + 1, 1, 4, "t");
      for (i = 0; i < 4; i++) {
        ground = "";
        for (k = 0; k < 6; k++) ground += R(4 + ((k * 12 - i * 3 + 60) % 60), 41, 5, 1, "m");
        frames.push(ground + you({ look: "f", grin: true, step: i % 2 + 1, l: i % 2 ? "swing" : "down", r: i % 2 ? "down" : "swing" }) +
          bot(F - (i % 2), { step: i % 2 + 1, l: i % 2 ? "pumpUp" : "pumpDn", r: i % 2 ? "pumpDn" : "pumpUp" }) + (i % 2 ? phones.replace(/y="(\d+)"/g, function (m, v) { return 'y="' + (v - 1) + '"'; }) : phones));
      }
      return { w: SW, h: SH, label: "You and the robot out for a walk, the robot in headphones", base: R(50, 5, 9, 2, "w") + R(52, 4, 5, 1, "w") + R(27, 2, 7, 2, "w") + R(29, 1, 4, 1, "w"), frames: frames, ms: [260, 260, 260, 260], rest: 0 };
    },
    // a meal: you eat, the robot writes it down
    duoMeal: function () {
      var table = R(23, 28, 13, 1, "m") + R(29, 29, 1, 11, "m") + R(26, 40, 7, 1, "m") + R(24, 27, 7, 1, "w") + R(25, 26, 5, 1, "g") + R(26, 25, 2, 1, "r") + R(32, 23, 3, 5, "w") + R(33, 21, 1, 2, "r"),
        pad = R(CX - 9, F + 3, 7, 9, "w") + R(CX - 7, F + 2, 3, 1, "k") + R(CX - 8, F + 5, 4, 1, "m");
      function tick(n) { var s = ""; if (n > 0) s += R(CX - 8, F + 7, 5, 1, "m"); if (n > 1) s += R(CX - 8, F + 9, 3, 1, "m") + R(CX - 4, F + 9, 1, 1, "g"); return s; }
      return { w: SW, h: SH, label: "You eat at a small table while the robot writes the meal down", base: floor() + table, rest: 2,
        frames: [
          you({ look: "r", l: "down", r: "reach" }) + pad + bot(F, { l: "out", r: "pumpDn" }),
          you({ look: "f", l: "down", r: "bite" }) + R(AX + 8, AY + 9, 2, 1, "g") + pad + tick(1) + bot(F, { l: "out", r: "pumpUp" }),
          you({ look: "f", grin: true, l: "down", r: "down" }) + pad + tick(2) + bot(F, { face: "happy", l: "out", r: "pumpDn" }),
          you({ look: "r", grin: true, l: "down", r: "down" }) + pad + tick(2) + bot(F, { face: "happy", l: "out", r: "pumpUp" })
        ],
        ms: [600, 600, 500, 500] };
    },
    /* The robot on his own, 37 squares wide: the small pictures beside a number. One bold shape each, because they
       are drawn at two or three pixels a square. A metric's "picture" in plan.json is one of these names. */
    wave: function () {
      return { w: 37, h: 23, label: "The robot waves", base: R(4, 22, 29, 1, "m"), rest: 0,
        frames: [robot(7, 5, { face: "happy", l: "down", r: "high" }), robot(7, 5, { face: "happy", l: "down", r: "vee" })], ms: [320, 320] };
    },
    scale: function () {
      var plate = R(5, 20, 27, 1, "k") + R(4, 21, 29, 3, "m") + R(13, 21, 11, 2, "w");
      function needle(n) { return R(14 + n, 21, 1, 2, "r"); }
      return { w: 37, h: 24, label: "The robot on the scale", base: plate, rest: 3,
        frames: [robot(7, 3, {}) + needle(1), robot(7, 3, {}) + needle(7), robot(7, 3, {}) + needle(4), robot(7, 3, { face: "happy", l: "high" }) + needle(5)], ms: [260, 260, 260, 1700] };
    },
    sleep: function () {
      function z(x, y) { return R(x, y, 3, 1, "w") + R(x + 1, y + 1, 1, 1, "w") + R(x, y + 2, 3, 1, "w"); }
      var b = robot(5, 8, { face: "closed", l: "down" });
      return { w: 37, h: 26, label: "The robot, dozing", base: R(2, 25, 29, 1, "m"), rest: 1,
        frames: [b, b + z(29, 6), b + z(31, 3) + z(28, 8), b + z(32, 0) + z(30, 5)], ms: [700, 700, 700, 700] };
    },
    walk: function () {
      var frames = [], i, k, g;
      for (i = 0; i < 4; i++) {
        g = "";
        for (k = 0; k < 4; k++) g += R(((k * 10 - i * 3 + 40) % 40) - 2, 22, 5, 1, "m");
        frames.push(g + R(5, 3 - i % 2, 27, 1, "k") + R(4, 4 - i % 2, 3, 6, "k") + R(30, 4 - i % 2, 3, 6, "k") + R(4, 5 - i % 2, 1, 4, "t") + R(32, 5 - i % 2, 1, 4, "t") +
          robot(7, 5 - i % 2, { step: i % 2 + 1, legs: 4 + i % 2, l: i % 2 ? "pumpUp" : "pumpDn", r: i % 2 ? "pumpDn" : "pumpUp" }));
      }
      return { w: 37, h: 23, label: "The robot out for a walk in headphones", base: "", frames: frames, ms: [240, 240, 240, 240], rest: 0 };
    },
    meal: function () {
      var plate = R(0, 12, 7, 1, "w") + R(1, 11, 5, 1, "g") + R(2, 10, 2, 1, "r");
      function fork(dy) { return R(33, 6 + dy, 1, 4, "k") + R(32, 5 + dy, 3, 1, "k") + R(32, 4 + dy, 1, 1, "k") + R(34, 4 + dy, 1, 1, "k"); }
      return { w: 37, h: 23, label: "The robot with a plate and a fork", base: R(4, 22, 29, 1, "m") + plate, rest: 1,
        frames: [robot(7, 5, { l: "out", r: "pumpDn" }) + fork(3), robot(7, 5, { face: "happy", l: "out", r: "pumpUp" }) + fork(0)], ms: [520, 520] };
    },
    lift: function () {
      function bell(y) { return R(1, y, 35, 1, "k") + R(0, y - 3, 2, 7, "k") + R(2, y - 2, 1, 5, "k") + R(35, y - 3, 2, 7, "k") + R(34, y - 2, 1, 5, "k"); }
      var lo = [[0, 7, 2, 1], [1, 3, 1, 4]], hi = [[0, 7, 2, 1], [1, -3, 1, 10]];
      return { w: 37, h: 29, label: "The robot presses a barbell overhead", base: R(4, 28, 29, 1, "m"), rest: 1,
        frames: [bell(13) + robot(7, 11, { l: lo }), bell(6) + robot(7, 10, { face: "happy", l: hi, spread: true }), bell(6) + robot(7, 10, { face: "happy", l: hi, spread: true }), bell(13) + robot(7, 12, { l: lo, legs: 3 })],
        ms: [700, 500, 400, 220] };
    },
    notes: function () {
      var pad = R(1, 6, 8, 11, "w") + R(3, 5, 4, 1, "k");
      function lines(n) { var s = "", i; for (i = 0; i < n; i++) s += R(2, 8 + i * 2, i === 2 ? 4 : 6, 1, "m"); return s + (n > 3 ? R(6, 14, 2, 1, "g") : ""); }
      return { w: 41, h: 23, label: "The robot writes on a clipboard", base: R(4, 22, 33, 1, "m") + pad, rest: 3,
        frames: [1, 2, 3, 4].map(function (n) { return lines(n) + robot(13, 5, { face: n === 4 ? "happy" : "", l: "out", r: n % 2 ? "pumpDn" : "pumpUp" }); }), ms: [450, 450, 450, 1200] };
    }
  };

  /* ---------- drawing a scene into the page ---------- */
  var QUIET = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ro = "ResizeObserver" in window ? new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target); }); }) : null;
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { var p = e.target.__px; if (p) { p.seen = e.isIntersecting; p.seen ? p.go() : p.stop(); } });
  }, { rootMargin: "80px" }) : null;

  // a whole number of screen pixels to a square: the largest that fits the host's width (opts.max caps it)
  function fit(host) {
    var svg = host.firstChild, p = host.__px; if (!svg || !p) return;
    var room = host.clientWidth; if (!room) return;
    var u = Math.max(1, Math.floor(room / p.w)); if (p.max) u = Math.min(u, p.max);
    svg.style.width = u * p.w + "px"; svg.style.height = u * p.h + "px";
  }
  function mount(el, name, opts) {
    if (typeof el === "string") el = document.getElementById(el);
    if (!el || !SCENES[name]) return null;
    opts = opts || {};
    if (el.__px) el.__px.stop();
    var s = SCENES[name](opts), h = Math.max(s.h, opts.h || 0), n = s.frames.length, i = QUIET ? (s.rest || 0) : 0, timer = 0;
    el.innerHTML = '<svg class="px" viewBox="0 ' + (s.h - h) + " " + s.w + " " + h + '" role="img" aria-label="' + (opts.label || s.label) + '" shape-rendering="crispEdges">' +
      s.base + s.frames.map(function (f, k) { return '<g style="display:' + (k === i ? "inline" : "none") + '">' + f + "</g>"; }).join("") + "</svg>";
    var groups = el.firstChild.querySelectorAll(":scope > g");
    function show(k) { groups[i].style.display = "none"; i = k; groups[i].style.display = "inline"; }
    var p = el.__px = { w: s.w, h: h, max: opts.max || 0, seen: !io, scene: name,
      stop: function () { clearTimeout(timer); timer = 0; },
      go: function () {
        if (QUIET || timer || n < 2) return;
        timer = setTimeout(function step() {
          var k = (i + 1) % n; show(k);
          if (k === 0 && opts.onLoop && opts.onLoop() === false) { timer = 0; return; }
          timer = setTimeout(step, s.ms[k] || 300);
        }, s.ms[i] || 300);
      } };
    el.classList.add("px-host");
    fit(el);
    if (ro) ro.observe(el);
    if (io) io.observe(el); else p.go();
    return p;
  }
  // a slot that takes turns: each scene plays through `plays` times (twice unless told), then the next one comes on.
  // Give it scenes of one size (the ones with both of you are).
  function cycle(el, names, opts) {
    if (typeof el === "string") el = document.getElementById(el);
    names = names.filter(function (n) { return SCENES[n]; });
    if (!el || !names.length) return;
    opts = opts || {};
    var k = opts.shuffle ? Math.floor(Math.random() * names.length) : 0, left;
    (function next() {
      left = opts.plays || 2;
      var p = mount(el, names[k], { max: opts.max, h: opts.h, onLoop: function () {
        if (--left > 0 || names.length < 2) return true;
        k = (k + 1) % names.length; setTimeout(next, 0); return false;
      } });
      if (p && p.seen) p.go();
    })();
  }
  function auto(root) {
    (root || document).querySelectorAll("[data-px]").forEach(function (el) {
      var max = +el.getAttribute("data-max") || 0, list = el.getAttribute("data-cycle");
      if (list) cycle(el, list.split(","), { max: max, shuffle: el.hasAttribute("data-shuffle") });
      else mount(el, el.getAttribute("data-px"), { max: max, label: el.getAttribute("data-label") });
    });
  }

  window.Pixel = {
    mount: mount, cycle: cycle, auto: auto, avatar: avatar, AVATAR: AVATAR,
    scenes: function () { return Object.keys(SCENES); },
    // add a scene of your own: fn(kit, opts) returns { w, h, label, base, frames, ms, rest }
    scene: function (name, fn) { SCENES[name] = function (opts) { return fn(kit, opts); }; },
    STYLES: { hairStyle: ["short", "buzz", "bald", "curly", "bob", "long", "bun", "ponytail"], beard: ["none", "stubble", "moustache", "goatee", "beard"],
      topStyle: ["tee", "tank", "long"], bottomStyle: ["pants", "shorts"], build: ["slim", "medium", "broad"] }
  };
  var kit = { R: R, robot: robot, person: person, you: you, bot: bot, floor: floor, bar: bar, POSE: POSE, ARM: ARM, SW: SW, SH: SH, AX: AX, AY: AY, CX: CX, F: F };
})();
