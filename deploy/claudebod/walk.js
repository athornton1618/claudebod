/* The walk in Steps: the crab out walking at night in headphones, and over its head a wide thought bubble in which the
   audiobook plays. The bubble is a stage of its own (V, 28 squares high and as wide as the scene lets it), and seven acts
   take turns on it in a shuffled order; a press goes on to the next. An act is {d, play(t)}: its seconds, and a function that
   draws the whole stage for the moment t. The same two are in all of them: a cat in a tiara with laser eyes, and a man in a
   leather vest, a cape, a bandana over his mouth, heart boxers and one spiked gauntlet. Every drawing is our own, made from
   what happens in the books: no name, no lettering and no artwork of theirs is in it. Drawn with scenery.js's engine. */
(function () {
  "use strict";
  var E = window.Scenery, K = window.Crab && Crab.kit, host = document.getElementById("film"); if (!E || !K || !host) return;
  var clamp = E.clamp, ease = E.ease, lerp = E.lerp, mod = E.mod, BH = 28, FL = 26, V, W, C, now = 0, shake = 0;      // FL: the stage's floor. W its width, C its middle

  // ---------- colours, and pictures kept as little canvases ----------
  var MAN = { H: "#6b4424", k: "#3fa7ff", K: "#1f6fd0", s: "#f0c5a0", S: "#d39a70", e: "#10131c", j: "#17181d", J: "#565b69", w: "#f8f6ef", r: "#d8362f", g: "#aab6c4", G: "#f4f8fc", c: "#dc3a3f", C: "#9f2331", M: "#ffd166" };
  var CAT = { f: "#d98b3e", d: "#8a4a12", c: "#f3dcae", L: "#ff3b30", l: "#ffd0cb", Y: "#ffd166", p: "#d8362f", v: "#8f5be8", V: "#6a3cc0", e: "#10131c", M: "#ffd166" };
  var MON = { g: "#76b947", G: "#4c8a2a", p: "#a06cf5", P: "#6f43c4", h: "#f3dcae", m: "#ff5fa2", M: "#b93670", l: "#17181d", o: "#35b58f", O: "#0c8a70", b: "#a8713d", D: "#74491f", c: "#57d3f0", y: "#ffd166", k: "#10131c", w: "#f8f6ef", r: "#ff3b30", R: "#ffd0cb" };
  var kept = new Map();
  function img(rows, key, flip, flat) {                      // flat: the whole shape in one colour, the flash of a thing that is hit
    var a = kept.get(rows), n = (flip ? "f" : "") + (flat || ""); if (!a) kept.set(rows, a = {});
    if (a[n]) return a[n];
    var w = Math.max.apply(null, rows.map(function (r) { return r.length; })), c = document.createElement("canvas"), g; c.width = w; c.height = rows.length; g = c.getContext("2d");
    rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (key[r[x]]) { g.fillStyle = flat || key[r[x]]; g.fillRect(flip ? w - 1 - x : x, y, 1, 1); } });
    return a[n] = c;
  }
  function put(rows, key, x, y, flip, flat) { V.g.drawImage(img(rows, key, flip, flat), Math.round(x), Math.round(y)); }
  function R(c, x, y, w, h) { V.R(c, x, y, w, h); }
  function flick(hz, n) { return Math.floor(now * hz) % (n || 2); }
  function k01(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }

  // ---------- the two of them ----------
  var HEAD = [".....HHHHHH", "....HHHHHHHH", "....HHHsssss", "....HHsseses", "...kkkkkkkkk", "..KK.skkkkkk", ".......kkkk"], LEGS = [".....rwrwwrwr", ".....rrrwwrrr", ".....wrwwwwrw", ".....sss..sss", ".....sSs..sSs", ".....sss..sss", ".....sss..sss", ".....ssss.ssss"];
  var man = {
    idle: ["", ""].concat(HEAD, ["...ssjjjkkjjjss", "..sssjjJjjJjjsss", "..sSsjjjjJjjjsSs", "..sssjjjjJjjjsss", "..sss.jjjJjj.gggg", "..ss..jjjJjj.ggggG", "..ss.wwwwwwwwgggg", ".....rwrwwrwrggggG", ".....rrrwwrrr.G.G"], LEGS.slice(2)),
    hit: ["", ""].concat(HEAD, ["...ssjjjkkjjjss..gggg", "..sssjjJjjJjjssssggggG", "..sSsjjjjJjjjsSssgggg", "..sssjjjjJjjj....ggggG", "..sss.jjjJjj......G.G", "..ss..jjjJjj", "..ss.wwwwwwww"], LEGS),
    win: ["..............G.G", ".............gggg", ".....HHHHHH..ggggG", "....HHHHHHHH.gggg", "....HHHsssss.gggg", "....HHsseses.sss", "...kkkkkkkkk.sss", "..KK.skkkkkk.sss", ".......kkkk..sss", "...ssjjjkkjjjsss", "..sssjjJjjJjjss", "..sSsjjjjJjjj", "..sssjjjjJjjj", "..sss.jjjJjj", "..ss..jjjJjj", "..ss.wwwwwwww"].concat(LEGS)
  };
  var CAPE = [["c............c", "", "", "c", ".cc", ".cCc", ".cCcc", ".cCcc", "ccCcc", "cCccc", "cCccc", "cCCcc", "ccCcc", "cccCc", "cc.cc"], ["c............c", "", "", "c", "ccCc", "ccCcc", "cCccc", "cCccc", ".cCcc", ".cCcc", "ccCcc", "cCCcc", "ccCCc", "c.cc"]];
  CAPE = CAPE.map(function (c) { return c.map(function (r, i) { return i ? r && (i < 4 ? "." + r : r) : "..c............c"; }); });
  function him(pose, x, up, o) {                             // x: his left edge (17 wide), on the floor less up. o.mask: a gold one over his eyes
    var y = FL - 24 - (up || 0); o = o || {};
    if (!o.flat) put(CAPE[flick(1.6)], MAN, x, y + 9, o.flip); put(man[pose], MAN, x, y, o.flip, o.flat);
    if (o.mask && !o.flat) { R(MAN.M, x + (o.flip ? 4 : 7), y + 5, 6, 1); R(MAN.M, x + (o.flip ? 3 : 6), y + 4, 1, 1); R(MAN.M, x + (o.flip ? 10 : 13), y + 4, 1, 1); }
  }
  var cat = ["..Y.Y.....f", "f.YYY.f..fd", "fffffff..d", "fLLfLLf..ff", "fLLfLLf...d", "fffpffffdff", "fffpffffdff", ".fcccfdfdff", ".fccffdfdff", ".ff.ff.f.ff"].filter(function (r, i) { return i !== 5; });
  var catFire = cat.slice(); catFire[3] = "fllfllf..ff"; catFire[4] = "fllfllf...d";
  function her(x, up, o) { o = o || {}; put(o.fire ? catFire : cat, CAT, x, FL - 9 - (up || 0), o.flip); }           // facing left unless flipped
  function beam(x0, y0, x1, y1) {                            // two squares thick, with light running along it
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), i; for (i = 0; i <= n; i++) R(mod(i - Math.floor(now * 40), 5) < 1 ? "#ffd0cb" : "#ff3b30", lerp(x0, x1, i / n), lerp(y0, y1, i / n), 1, 2);
    R("#ffd0cb", x1 - 1, y1 - 1, 3, 4);
  }

  // ---------- what goes on around them ----------
  function star(x, y, c) { R(c || "#ffd166", x + 1, y, 1, 3); R(c || "#ffd166", x, y + 1, 3, 1); }
  function sparkle(list) { list.forEach(function (s, i) { if (flick(3) === i % 2) star(s[0], s[1]); }); }
  function burst(x, y, k, a, b) { if (k <= 0 || k >= 1) return; for (var i = 0; i < 10; i++) { var g = i / 10 * 6.283 + i % 3 * .2, d = (2 + 9 * ease(k)) * [1, .55, .8][i % 3], s = k < .5 ? 2 : 1; R(i % 2 ? a || "#f8f6ef" : b || "#ffd166", x + Math.cos(g) * d, y + Math.sin(g) * d * .8, s, s); } }
  function hp(x, y, w, f) { R("#10131c", x, y, w, 1); R(f > .6 ? "#76b947" : f > .3 ? "#ffd166" : "#ff3b30", x, y, Math.ceil(w * f), 1); }
  function wall(a, b, c) { R(a, 0, 0, W, BH); for (var y = 3, n = 0; y < FL - 2; y += 5, n++) for (var x = n % 2 ? 5 : -3; x < W; x += 17) if ((x * 7 + n * 5) % 3) { R(b, x, y, 9, 1); R(b, x + 4, y - 2, 1, 2); } R(c, 0, FL, W, 2); R(b, 0, FL, W, 1); }
  var slime = ["..ggg", ".ggggg", "ggggggg", "gkggkgg", "ggggggg", "gGgggGg"], flat = ["", "", "..ggggg", ".gkggkgg", "ggggggggg", "gGggGggGg"];
  var imp = ["h........h", "hh......hh", ".pppppppp", "pppppppppp", "pkyyppkyyp", "pkyyppkyyp", "pppppppppp", "pwwpwwpwwp", "pPPPPPPPPp", "pppppppppp", ".pppppppp", ".ppp..ppp", "pppp..pppp"];
  var bat = [["m.......m", "mm.m.m.mm", "mMmmmmmMm", ".mmwmwmm.", "...mmm..."], ["...m.m...", ".mmmmmmm.", "mMmwmwmMm", "mm.mmm.mm", "m.......m"]];
  var ogre = ["...ooooo...", "..ooooooo..", ".ooooooooo.", ".okyoookyo.", ".ooooooooo.", ".owooooowo.", ".owOOOOOwo.", "..ooooooo..", "ooooooooooo", "ooooooooooo", "ooOoooooOoo", "ooOoooooOoo", "ooObbbbbOoo", "oo.bbbbb.oo", "oo.bDbDb.oo", "...ooooo...", "...oo.oo...", "...oo.oo...", "..ooo.ooo.."];
  function hopper(x, n) { var h = Math.abs(Math.sin(now * 6 + (n || 0))); put(h < .25 ? flat : slime, MON, x - (h < .25 ? 1 : 0), FL - 6 - Math.round(h * 4)); }

  // ---------- 1 · the fight ----------
  function fight(t) {
    wall("#4b4f5c", "#3d414d", "#2b2e37");
    var mx = C - 6, cx = C - 20, hits = [1.5, 3.1, 4.5, 5.3], h = -1, i, fire = null; hits.forEach(function (q, n) { if (t >= q && t < q + .32) h = n; if (t >= q && t < q + .1) shake = 1; });
    // from the left, the cat's: a slime, a bat, two more slimes
    var a = k01(t, 0, 1.3), b = k01(t, 1.9, 3), c = k01(t, 3.7, 4.9);
    if (t < 1.6) { i = lerp(-8, cx - 16, a); if (t < 1.3) hopper(i); else put(slime, MON, i, FL - 6, false, "#fff"); if (t > 1.15) fire = [i + 6, FL - 4]; } burst(cx - 13, FL - 4, k01(t, 1.6, 2), "#76b947");
    if (t > 1.9 && t < 3.3) { i = lerp(-10, cx - 14, b); var by = 6 + Math.round(3 * Math.sin(t * 6)); put(bat[flick(8)], MON, i, by, false, t > 3 ? "#fff" : 0); if (t > 2.9) fire = [i + 8, by + 3]; } burst(cx - 10, 9, k01(t, 3.3, 3.7), "#ff5fa2");
    if (t > 3.7 && t < 5.2) { i = lerp(-18, cx - 21, c); if (t < 4.9) { hopper(i); hopper(i + 9, 1.5); } else { put(slime, MON, i, FL - 6, false, "#fff"); put(slime, MON, i + 9, FL - 6, false, "#fff"); } if (t > 4.8) fire = [i + 2, FL - 4]; } burst(cx - 18, FL - 4, k01(t, 5.2, 5.6), "#76b947"); burst(cx - 8, FL - 4, k01(t, 5.2, 5.6), "#76b947");
    // from the right, the man's: the horned one, a spider on its thread, and an ogre that takes two
    var fx = mx + 21;
    if (t < 1.6) put(imp, MON, lerp(W + 2, fx + 1, ease(t / 1.5)), FL - 13 - flick(7), false, t > 1.5 ? "#fff" : 0); else if (t < 2.2) { i = k01(t, 1.6, 2.2); put(imp, MON, fx + 1 + i * 34, FL - 13 - 18 * i + 14 * i * i, flick(12), "#cbb2ff"); }
    if (t > 2 && t < 3.2) { i = Math.round(lerp(-6, 7, ease(k01(t, 2, 2.9)))); R("#f8f6ef", fx + 5, 0, 1, i + 1); put(["l..lll..l", ".lllllll.", "l.lrlrl.l", ".lllllll.", "l..lll..l"], MON, fx + 1, i); } burst(fx + 5, 9, k01(t, 3.12, 3.6), "#f8f6ef", "#ff3b30");
    if (t > 3.2 && t < 5.4) { i = lerp(W + 2, fx + 1, k01(t, 3.2, 4.4)) + (t > 4.5 ? 5 * Math.sin(k01(t, 4.5, 5.2) * 3.14) : 0); put(ogre, MON, i, FL - 19 - flick(5), false, h > 1 && t % .2 < .1 ? "#fff" : 0); hp(i + 1, 4, 9, t > 4.5 ? .45 : 1); if (t < 4.4 && t % .5 < .1) shake = 1; }
    else if (t >= 5.4 && t < 6.2) { i = k01(t, 5.4, 6.2); put(ogre, MON, fx + 1 + i * 40, FL - 19 - 12 * i + 9 * i * i, flick(9)); }
    her(cx, 0, { fire: !!fire }); if (fire) beam(cx, FL - 6, fire[0], fire[1]);
    him(h >= 0 ? "hit" : t > 5.9 ? "win" : "idle", mx + (h >= 0 ? 3 : 0), h === 1 ? 2 : 0); if (h >= 0) star(mx + 23, FL - 16 + flick(20));
    if (t > 5.9) sparkle([[mx + 20, 3], [cx - 5, 8], [mx + 28, 10], [cx - 14, 14]]);
  }

  // ---------- 2 · the tangle of trains ----------
  var mini = ["..HHHH", ".HHHHH", ".Hsese", "Kkkkkk", "...kkk", ".sjjjjs", ".sjjJjs", ".sjjJjgg", "..wwwwggG", "..rwwr", "..s..s", "..s..s", "..ss.ss"];
  var miniPoint = mini.slice(); miniPoint[5] = ".sjjjjsgg"; miniPoint[6] = ".sjjJj.ggG"; miniPoint[7] = ".sjjJj"; miniPoint[8] = "..wwww"; var miniDown = mini.slice(0, 10).concat(["..ss.ss"]);
  var fly = [["....cccc", ".cccCCc", "cc.cc"], ["...ccccc", "cccCCc", ".c..cc"]], kit = [".....Y.Y", "d...fYYYf", "f...fLfLf", "d...fffpf", "ffdfdfccf", ".fdfdfccf", ".ff.f.f.f"];
  function line(pts, off, col) { for (var k = 1; k < pts.length; k++) V.line(col, off + pts[k - 1][0], pts[k - 1][1], off + pts[k][0], pts[k][1], 1); }
  function trains(t) {
    var s = now * 26, x, i, off; R("#232a4d", 0, 0, W, BH);
    for (i = -1; i < W / 40 + 1; i++) { off = i * 40 - mod(s * .35, 40); R("#1a2040", off + 6, 0, 3, FL); R("#1a2040", off + 24, 0, 2, FL); }
    for (i = -1; i < W / 48 + 1; i++) { off = Math.round(i * 48 - mod(s * .6, 48)); line([[0, 10], [48, 10]], off, "#ff5fa2"); line([[0, 4], [8, 4], [18, 14], [28, 14], [38, 4], [48, 4]], off, "#35b58f"); line([[0, 15], [10, 15], [21, 4], [30, 4], [41, 15], [48, 15]], off, "#ffd166"); }
    x = W * 1.5 - mod(now * 60, W * 2.4); R("#8f5be8", x, 7, 26, 4); for (i = 0; i < 4; i++) R("#ffe6a0", x + 2 + i * 6, 8, 3, 2);                              // another one, going the other way
    // theirs: three cars, the roof on row 17
    R("#12162a", 0, FL, W, 2); for (i = -1; i < W / 8 + 1; i++) R("#747a8a", i * 8 - mod(s, 8), FL + 1, 4, 1); R("#aab6c4", 0, FL, W, 1);
    var nose = C + 34; for (i = 0; i < 4; i++) { off = nose - 28 * (i + 1); if (off > -28) { R("#f4f8fc", off, 16, 26, 1); R("#aab6c4", off, 17, 26, 7); R("#3fa7ff", off, 22, 26, 1); for (x = 0; x < 4; x++) R("#ffe6a0", off + 3 + x * 6, 18, 4, 3); [4, 19].forEach(function (w) { R("#17181d", off + w, 24, 4, 2); R("#f4f8fc", off + w + flick(12), 24, 1, 1); }); R("#17181d", off + 26, 21, 2, 2); } }
    R("#aab6c4", nose - 2, 18, 4, 6); R("#ffd166", nose + 2, 21, 1, 2); for (i = 0; i < 8; i++) if ((i + flick(10)) % 2) R("#4a5a8e", nose + 3 + i, 21 - (i >> 2), 1, 2 + (i >> 1));
    var g1 = W + 6 - (t - 1.2) * 48, g2 = W + 6 - (t - 4.1) * 48, mx = C - 12, near = function (g) { return g > mx - 6 && g < mx + 24; }, duck = near(g1) || near(g2);
    // one of them has got on at the front, and it comes for them
    i = lerp(nose + 4, C + 18, ease(k01(t, 2.2, 3.1))); if (t > 2.2 && t < 3.4) put(imp, MON, i, 3 - flick(7), false, t > 3.1 ? "#fff" : 0); else if (t >= 3.4 && t < 3.9) put(imp, MON, i + (t - 3.4) * 20, 3 - (t - 3.4) * 40, flick(12), "#cbb2ff");
    put(fly[flick(9)], MAN, mx - 6, (duck ? 10 : 8)); put(duck ? miniDown : t > 3 && t < 3.7 || t > 5 ? miniPoint : mini, MAN, mx, duck ? 5 : 3); put(kit, CAT, C + 3, 9 + (duck ? 1 : 0)); if (t > 2.9 && t < 3.4) beam(C + 12, 11, i + 1, 9);
    [g1, g2].forEach(function (g) { R("#17181d", g + 6, 0, 2, 2); for (var q = 0; q < 7; q++) R(q % 2 ? "#ffd166" : "#17181d", g + q * 2, 1, 2, 3); });
  }

  // ---------- 3 · the recipe for a bomb ----------
  var book = ["ddddddddddd", "dbbbbbbbbyd", "dbbbbbbkybd", "dbbbkkkbbbd", "dbbkwkkkbbd", "dbbkkkkkbbd", "dbbkkkkkbbd", "dbbbkkkbbbd", "ddddddddddd"], BK = { d: "#a8713d", b: "#f3dcae", k: "#17181d", y: "#ff3b30", w: "#f4f8fc" }, ball = [".kkk.", "kwkkk", "kkkkk", "kkkkk", ".kkk."];
  function bomb(x, y) { x = Math.round(x); y = Math.round(y); put(ball, BK, x, y); R("#a8713d", x + 2, y - 1, 1, 1); R("#a8713d", x + 3, y - 2, 1, 1); if (flick(9)) star(x + 3, y - 5); else R("#ff3b30", x + 4, y - 3, 1, 1); }
  function boom(x, y, r) { ["#ff6a1a", "#ffd166", "#f8f6ef"].forEach(function (c, i) { var q = Math.round(r * [1, .7, .4][i]); for (var k = -q; k <= q; k++) { var w = Math.round(Math.sqrt(q * q - k * k)) + (mod(k + Math.floor(now * 14), 3) ? 0 : 2); R(c, x - w, y + k, 2 * w + 1, 1); } }); }
  function bombing(t) {
    wall("#4b4f5c", "#3d414d", "#2b2e37");
    var mx = C - 26, hx = Math.min(W - 24, C + 20), go = 2.3, b = k01(t, go, 3.1), land = 3.1, dead = t > land, n;
    if (!dead) { n = Math.min(4, 2 + Math.floor(t)); for (var i = 0; i < n; i++) hopper(lerp(W + i * 9, hx - 9 + i * 9, ease(k01(t, 0, 1.4))), i); if (t > 1.5) hopper2(hx + 1, 12); }
    her(mx - 12, t > 3 && t < 4 ? 0 : 0, { flip: true }); him(t < go + .3 ? "hit" : t > 4.4 ? "win" : "idle", mx + (t > go && t < go + .3 ? 3 : 0));
    if (t < 1.2) put(book, BK, mx + 15, 2 - flick(2) * 0); else if (t < go) bomb(mx + 18, 6 - (t > 1.9 ? 1 : 0)); else if (!dead) bomb(lerp(mx + 19, hx + 6, b), 6 - 7 * Math.sin(b * 3.14) + 13 * b * b);
    if (dead && t < 4) { if (t < 3.7) shake = 2; boom(hx + 6, 17, t < 3.6 ? 15 * ease(k01(t, land, 3.35)) : 15 - 14 * k01(t, 3.6, 4)); for (i = 0; i < 9; i++) { var q = k01(t, land, 4.2), a = 3.4 + i * .36; put(["gg", "gG"], MON, hx + 6 + Math.cos(a) * q * 34, 18 + Math.sin(a) * q * 24 + q * q * 20); } }
    if (t >= 3.8) { R("#2b2e37", hx - 6, FL - 1, 26, 1); R("#2b2e37", hx - 2, FL - 2, 18, 1); for (i = 0; i < 4; i++) { q = mod(t * .5 + i / 4, 1); R("#747a8a", hx + 2 + i * 4 + Math.round(Math.sin(t * 3 + i)), FL - 4 - q * 18, q < .5 ? 3 : 2, q < .5 ? 3 : 2); } }
    if (t > 4.4) sparkle([[mx + 20, 3], [mx - 6, 8], [mx + 27, 11]]);
  }
  function hopper2(x, y) { put(flick(3) ? slime : flat, MON, x + (flick(3) ? 0 : -1), y + (flick(3) ? 1 : 2)); }

  // ---------- 4 · the worlds in bubbles ----------
  function half(r, k) { return Math.abs(k) > r ? -1 : Math.floor(Math.sqrt(r * r + r - k * k)); }
  function orb(x, y, r, fill, from, more) {                  // a bubble: its light, whatever lies in the bottom of it, a thin wall and a glint
    x = Math.round(x); y = Math.round(y); var k, a, b; for (k = -r; k <= r; k++) { a = half(r, k); b = half(r - 1, k); R("#5b7099", x - a, y + k, 2 * a + 1, 1); if (k >= from && b >= 0) R(fill, x - b, y + k, 2 * b + 1, 1); }
    if (more) more(x, y); for (k = -r; k <= r; k++) { a = half(r, k); b = half(r - 1, k); R("#c9f1ff", x - a, y + k, a - b, 1); R("#c9f1ff", x + b + 1, y + k, a - b, 1); }
    if (r > 3) { R("#ffffff", x - r + 3, y - r + 2, 2, 1); R("#ffffff", x - r + 2, y - r + 3, 1, 2); }
  }
  function bubbles(t) {
    R("#46597f", 0, 0, W, BH); var i, b = Math.sin(t * 1.6), pop = 4.7, y;
    [[.08, 5, "#3fa7ff", 1], [.2, 3, "#c9f1ff", 9], [.79, 4, "#ff6a1a", 1], [.92, 6, "#4c8a2a", 1], [.31, 2, "#c9f1ff", 9], [.69, 2, "#c9f1ff", 9]].forEach(function (o, n) { y = mod(24 - now * (2 + n % 3) + n * 13, 46) - 9; orb(W * o[0] + Math.sin(now + n) * 1.5, y, o[1], o[2], o[3], n === 3 ? function (X, Y) { R("#a8713d", X, Y - 2, 1, 4); R("#76b947", X - 2, Y - 4, 5, 3); } : n === 0 ? function (X, Y) { R("#f8f6ef", X - 1, Y - 2, 3, 2); R("#a8713d", X - 2, Y, 5, 1); } : null); });
    if (t < pop) {
      var hit = t > 2.4 && t < 2.9 || t > 3.7 && t < 4.1 || t > 4.45, X = C + Math.round(b * 2), Y = 14 + Math.round(Math.sin(t * 2.3)), walk = Math.round(3 * Math.sin(t * 1.3));
      orb(X, Y, 13, "#d9b56b", 7, function () { R("#b08a45", X - 6, Y + 10, 4, 1); R("#b08a45", X + 3, Y + 9, 4, 1); put(kit, CAT, X - 11, Y); put(fly[flick(3)], MAN, X - 4 + (hit ? 4 : walk), Y - 1); put(hit ? miniPoint : mini, MAN, X + (hit ? 3 : walk), Y - 6); });
      if (hit) { R("#c9f1ff", X + 14, Y - 3, 1, 6); star(X + 15, Y - 2 + flick(14)); if (t > 4.2) for (i = 0; i < 5; i++) R("#ffffff", X + 6 + i, Y - 8 + i * 2 + i % 2, 2, 1); }
    } else {                                                 // the third one goes through, and down they float under the cape
      var q = k01(t, pop, 5.3), f = t - pop; for (i = 0; i < 22; i++) { var a = i / 22 * 6.283, d = 13 + 14 * ease(q); if (q < 1) R(i % 2 ? "#c9f1ff" : "#ffffff", C + Math.cos(a) * d, 14 + Math.sin(a) * d, q < .5 ? 2 : 1, 1); }
      y = -1 + f * 7; i = Math.round(Math.sin(f * 4) * 2); R("#dc3a3f", C - 6 + i, y, 17, 1); R("#dc3a3f", C - 8 + i, y + 1, 21, 2); R("#9f2331", C - 8 + i, y + 3, 3, 1); R("#9f2331", C + 10 + i, y + 3, 3, 1); R("#9f2331", C + 1 + i, y + 3, 3, 1);
      V.line("#f8f6ef", C - 7 + i, y + 4, C + 1 + i, y + 9); V.line("#f8f6ef", C + 11 + i, y + 4, C + 4 + i, y + 9); put(mini, MAN, C - 1 + i, y + 6); put(kit, CAT, C + 6 + i, y + 11);
    }
  }

  // ---------- 5 · the club ----------
  var seat = ["..Y.Y", "f.YYY.f", "fffffff", "fLLfLLf", "fLLfLLf", "fffpfff", ".fffff", ".fcccf", ".fcccf", "ffcccff..d", "dfcccfd..f", "ffffffffff", "ff.f.ff"], sip = seat.slice(); sip[3] = "fffffff"; sip[4] = "fddfddf"; var look = seat.slice(); look[3] = "fllfllf";
  var STEP = [["....Y.Y", "..f.YYY.f", "..fffffff", "f.fLLfLLf.f", "f.fLLfLLf.f", "f.fffpfff.f", "fffffffffff", "...fcccf", "...fcccf...d", "...dcccd..f", "...ffffffff", "...ff.ff", "...ff.ff", "..fff.fff"], ["....Y.Y", "..f.YYY.f", "..fffffff....f", "..fLLfLLf...f", "..fLLfLLf..f", "..fffpfff.f", "..ffffffff", ".f.fcccf", ".f.fcccf...d", "..fdcccd..f", "...ffffffff", "..ff..ff", "..ff..ff", ".fff..fff"], ["", "", "....Y.Y", "..f.YYY.f", "..fffffff", "..fLLfLLf", "..fLLfLLf", "..fffpfff", "fffffffffff", "...fcccf...d", "...fcccf..f", "..fffffffff", ".fff...fff", "fff.....fff"]];
  var gent = mini.slice(0, 7).concat([".sjjJjs", "..wwww"], mini.slice(9)), gentUp = gent.slice(0, 2).concat(["sHsese.s", "skkkkk.s", "s..kkk.s", ".sjjjjs", "..jjJj", "..jjJj"], gent.slice(8)), gentPoint = gent.slice(0, 2).concat([".Hsese...s", "Kkkkkk..s", "...kkk.s", ".sjjjjs", ".sjjJj", "..jjJj"], gent.slice(8)), gentDown = gentUp.slice(0, 10).concat(["..ss.ss"]);
  var NEON = ["#ff5fa2", "#57d3f0", "#ffd166", "#a06cf5", "#76b947"];
  function mirrorball(top) { if (top > 0) R("#aab6c4", C, 0, 1, top); for (var y = 0; y < 7; y++) { var h = [1, 2, 3, 3, 3, 2, 1][y]; for (var x = -h; x <= h; x++) R((x + y + flick(4)) % 2 ? "#aab6c4" : "#f4f8fc", C + x, top + y, 1, 1); } if (flick(5)) star(C - 5, top); else star(C + 4, top + 3); }
  function club(t) {
    var i, x, BT = 21, go = 3.3;
    if (t < go) {
      R("#2a1c3f", 0, 0, W, BH); R("#6f43c4", 4, 2, C - 12, 18); [2, 10].forEach(function (y) { R("#a06cf5", 4, y, C - 12, 1); });
      for (x = 7, i = 0; x < C - 11; x += 4, i++) { var c = i % 4 === 1 ? "#57d3f0" : i % 4 === 3 ? "#ff5fa2" : "#1c1530"; R(c, x, 5, 2, 5); R(c, x, 3, 1, 2); c = i % 5 === 2 ? "#ffd166" : "#1c1530"; R(c, x, 14, 2, 6); R(c, x, 12, 1, 2); }
      var nx = C + 22; put(["ppppppppppp", ".p.......p", "..p.....p", "...p...p", "....p.p", ".....c", ".....c", ".....c", "...ccccc"], { p: flick(1.4, 5) ? "#ff5fa2" : "#b93670", c: "#57d3f0" }, nx, 4); R("#ff3b30", nx + 4, 5, 2, 2);
      put(gent.slice(0, 9), MAN, C - 22, BT - 9); R("#747a8a", 0, BT, W, 1); R("#ff5fa2", 0, BT + 1, W, 1); R("#17181d", 0, BT + 2, W, 6); for (x = 5; x < W; x += 12) { R("#b93670", x, BT + 3, 5, 1); R("#747a8a", x + 2, BT + 4, 1, 3); }
      var s = t > .7 && t < 1.3 || t > 1.7 && t < 2.3, full = t < .9 ? 5 : t < 1.9 ? 3 : 1, gx = C - 10; put(t > 2.5 ? look : s ? sip : seat, CAT, C - 2 - (s ? 1 : 0), BT - 13);
      R("#f4f8fc", gx, BT - 6, 1, 6); R("#f4f8fc", gx + 4, BT - 6, 1, 6); R("#f4f8fc", gx, BT - 1, 5, 1); R("#dc3a3f", gx + 1, BT - 1 - full, 3, full); R("#ffd166", gx + 3, BT - 8, 1, 6); R("#ffd166", gx + 4, BT - 8, s ? 5 : 3, 1); R("#ff3b30", gx - 1, BT - 8, 2, 2);
      if (t > 2.4) { mirrorball(Math.round(lerp(-9, 1, ease(k01(t, 2.4, 3.2))))); }
      return;
    }
    var beat = Math.floor((t - go) / .4), on = (t - go) % .4 < .2; R("#160f26", 0, 0, W, BH);
    [[-.42, "#7a2f63"], [-.16, "#1f5c78"], [.16, "#5a3a9c"], [.42, "#7a2f63"]].forEach(function (b, n) { var to = C + W * (b[0] + .1 * Math.sin(t * 2.4 + n * 1.7)); for (var y = 7; y < 22; y++) { var k = (y - 5) / 17, m = lerp(C, to, k), w = 1 + 5 * k; R(b[1], m - w, y, 2 * w, 1); } });
    R("#241a3a", 0, 22, W, 6); for (var r = 0; r < 2; r++) for (x = 0; x < W / 5; x++) R((x + 2 * r + beat) % 3 ? "#33264f" : NEON[(x + r) % 5], x * 5 + 1, 23 + r * 3, 4, 2);
    [2, W - 12].forEach(function (sx) { var u = on ? 1 : 0; R("#4b4f5c", sx, 9 - u, 10, 14); R("#17181d", sx + 3, 11 - u, 4, 3); R("#aab6c4", sx + 1, 15 - u, 8, 7); R("#17181d", sx + 2, 16 - u, 6, 5); R("#aab6c4", sx + 4 - u, 18 - u - u, 2 + 2 * u, 2 + 2 * u); });
    var mv = [0, 1, 0, 2, 1, 2][beat % 6], p = [gentUp, gentPoint, gentUp, gentPoint, gentDown, gentPoint][beat % 6], mx = C - 24 + (beat % 4 < 2 ? 0 : 4); put(p, MAN, mx, (p === gentDown ? 14 : 12) - (on && p === gentUp ? 2 : 0), beat % 6 === 3);
    put(STEP[mv], CAT, C - 5 + [0, 3, 0, -3][beat % 4], 11 - (on && mv === 0 ? 2 : 0), beat % 4 === 3);
    [[W - 18, 0], [W - 26, .5], [15, .25]].forEach(function (n) { var k = mod(t * .8 + n[1], 1), y = 14 - k * 13, X = n[0] + Math.sin(t * 4 + n[1] * 9) * 1.5; R("#f8f6ef", X, y, 1, 4); R("#f8f6ef", X + 1, y, 1, 1); R("#f8f6ef", X - 1, y + 3, 2, 2); });
    mirrorball(1);
  }

  // ---------- 6 · the ball at the castle: masks, a truce, and then the wall comes in ----------
  var GN = { h: "#f3dcae", s: "#f0c5a0", d: "#ff8fc0", D: "#d85a96", m: "#ffd166", k: "#10131c", a: "#2b2140", w: "#f8f6ef", H: "#c9ccd8" };
  var lady = ["..hhhh", ".hhhhhs", ".hmmmm", ".hssss", "..hss", ".sdds", "s.dd.s", "..dd", ".dddd", ".dddDd", "dddDdd", "dddDddd", "ddDddDdd"], lord = ["..HHHH", ".sHHHH", "..mmmmH", "..ssssH", "...ss", "..aawa", ".aaawas", "s.aawa", "..aaaa", "..aaaa", "..a..a", "..a..a", ".kk.kk"];
  var MT = { g: "#8fd15a", G: "#5a9a34", e: "#ff3b30", m: "#ffd166", a: "#2b2140", w: "#f8f6ef" };
  var mantis = ["G.......G", ".G.....G.", "ee.ggg.ee", "eegggggee", ".mmmmmmm.", "..ggggg..", "...ggg...", "....g....", "....g....", "...awa...", ".ggawagg.", "gg.awa.gg", "gGgawagGg", ".g.awa.g.", "...aaa...", "...aaa...", "...G.G...", "...G.G...", "...G.G...", "..GG.GG.."];
  var angry = ["gg...........gg", ".gg..G...G..gg.", "..gg..G.G..gg..", "G..geegggeeg..G", ".G.geegggeeg.G.", "..Gg.ggggg.gG..", "...gG.ggg.Gg...", "....gg.g.gg....", ".....gawag.....", "......awa......", "......awa......", "......awa......", "......aaa......", "......aaa......", ".....G...G.....", ".....G...G.....", "....G.....G....", "....GG....GG..."];
  var dino = ["......yyy...............", "....yyrryy..............", "...ttttttttttt..........", "..ttttttttttttttt.......", "..tttwwttttttttttttt....", "..tttwktttttttttttttttt.", "..ttttttttttttttttttNttt", "..tttttttttttttttttttttt", "..ttttttttwtwtwtwtwtwtwt", ".tttttttrrrrrrrrrrrrrr..", ".ttttttrrrrwrrwrrwrrw...", ".tttttttwtwtwtwtwtwtw...", "tttttttttttttttttttttt..", "ttttttTTTTTTTTTTTTT.....", "tttttTTTT...............", "tttttTTTT..............."], shut = dino.slice(0, 8).concat(["..tttttttwtttwtttwtttwtt", "..ttttttttwtttwtttwttt..", ".tttttttttttttttttttt...", ".ttttttTTTTTTTTTTTT.....", "tttttTTTT...............", "tttttTTTT...............", "tttttTTTT...............", "tttttTTTT..............."]);
  var DN = { t: "#3f9fb8", T: "#c9ecd9", y: "#ff8fc0", r: "#d8362f", w: "#f8f6ef", k: "#10131c", N: "#1f5c78" };
  function hall(broken) {
    var i, x, n = Math.max(3, Math.round(W / 26)), gap = W / n; R("#1e4a48", 0, 0, W, BH); R("#2a5f5a", 0, 18, W, 1); R("#17393a", 0, 19, W, FL - 19);
    for (i = 0; i < n; i++) { x = Math.round(gap * (i + .5)); if (broken && i === n - 1) continue; R("#ffd166", x - 6, 4, 12, 14); R("#ffd166", x - 4, 2, 8, 2); R("#16264f", x - 5, 5, 10, 12); R("#16264f", x - 3, 3, 6, 2); R("#234a3a", x - 5, 13 - i % 2, 4, 4 + i % 2); R("#234a3a", x, 11 + i % 2, 5, 6 - i % 2); if (i === 1) { R("#f3f6fd", x + 1, 5, 3, 3); } R("#ffd166", x - 1, 3, 1, 14); }
    for (i = 0; i <= n; i++) { x = Math.round(gap * i) - 2; R("#cfe0d2", x, 1, 4, FL - 1); R("#8fb0a4", x + 3, 1, 1, FL - 1); R("#ffd166", x - 1, 0, 6, 2); }
    R("#e9dcc0", 0, FL - 2, W, 4); for (x = 0; x < W / 6; x++) { R("#a58a5c", x * 6 + (x % 2 ? 0 : 3), FL - 2, 3, 2); R("#a58a5c", x * 6 + (x % 2 ? 3 : 0), FL, 3, 2); }
  }
  function lamp(x, y) { R("#ffd166", x, 0, 1, y); R("#ffd166", x - 9, y + 3, 19, 1); R("#ffd166", x - 5, y + 5, 11, 1); R("#ffd166", x - 1, y, 3, 7); [-9, -5, 5, 9].forEach(function (d, i) { R("#f8f6ef", x + d, y + 1, 1, 2); R(flick(7) === i % 2 ? "#ff6a1a" : "#fff1b8", x + d, y, 1, 1); }); }
  function masque(t) {
    var in0 = 3.7, broke = t > in0, i, stomp = [2.4, 2.9, 3.35].some(function (q) { return t > q && t < q + .14; }); hall(broke); if (stomp) shake = 1; if (t > in0 && t < in0 + .5) shake = 2;
    var mx = C - 24, cx = C - 38, dx = W - 24 + Math.round((1 - ease(k01(t, in0, 4.1))) * 26), eat = t > 5.3 && t < 5.9, low = Math.round(6 * ease(k01(t, 6.3, 6.7)));
    if (broke) { R("#0e1835", W - 25, 0, 25, FL - 2); for (i = 0; i < 6; i++) R("#1e4a48", W - 26 + (i % 2 ? 1 : -1) * 1, i * 4, 2 + i % 3, 4); for (i = 0; i < 5; i++) R("#234a3a", W - 20 + i * 4, 17 - i % 3 * 2, 4, 9); }
    var fall = k01(t, 5.95, 6.3), hang = 1 + (t < 4 ? Math.round(Math.sin(t * 2) * .5 + .5) : 0) + (stomp ? 1 : 0), lx = C + 12;
    // couples, round and round, until the third thump
    [[C - 10, 0], [C + 9, 2.1], [C + 27, 4.2]].forEach(function (c, n) {
      if (n === 2 && W < 80) return; var turn = Math.sin(t * 1.9 + c[1]), x = c[0] + Math.round(turn * 5), flip = Math.cos(t * 1.9 + c[1]) < 0, up = flick(3.2) ? 1 : 0, run = Math.max(0, t - 3.8 - n * .08);
      if (run > 0) { x -= run * 62; up = flick(9) * 2; flip = false; if (x < -20) return; }
      var pal = n === 1 ? img2("#7fd6f5", "#4aa8d0") : n === 2 ? img2("#c8a4ff", "#9166d8") : GN; put(lord, GN, x + (flip ? 0 : 6), FL - 14 - up, !flip); put(n === 1 ? lady1 : n === 2 ? lady2 : lady, pal, x + (flip ? 5 : 0), FL - 14 - up, flip); });
    var calm = t < 4, chop = t > 4.6 && t < 4.95;
    // a hunter that kept the truce up to here
    var hx = calm ? C + 2 + Math.round(Math.sin(t * 1.1) * 2) : lerp(C + 6, mx + 18, ease(k01(t, 4, 4.6))); if (t < 5) { if (calm) { put(mantis, MT, W < 80 ? C + 12 : hx + 13, FL - 20); } else put(angry, MT, hx - 2, FL - 18 - (flick(8)), false, chop ? "#fff" : 0); } else if (t < 5.7) { i = k01(t, 5, 5.5); put(angry, MT, lerp(mx + 18, dx - 4, i), FL - 18 - 9 * Math.sin(i * 3.14), flick(10) > 0 && i < 1); }
    if (t > 4.4 && t < 6.35) { put(angry, MT, lerp(-16, lx - 7, ease(k01(t, 5, 5.9))), FL - 18 - (fall ? 0 : flick(8)), true); }                                       // a second one, going behind them for the door, under the light
    if (broke) { R("#3f9fb8", dx + 12, 16 + low, 12, 12); R("#c9ecd9", dx + 10, 19 + low, 3, 9); put(eat || t < 4.9 && flick(3) === 0 || low > 2 ? shut : dino, DN, dx, 5 + low + (eat ? flick(8) : low ? 0 : Math.round(Math.sin(t * 3))), true); burst(W - 22, 12, k01(t, in0, 4.2), "#cfe0d2", "#ffd166"); burst(W - 14, 8, k01(t, in0, 4.4), "#8fb0a4", "#f8f6ef"); }
    if (fall < 1) lamp(lx, Math.round(hang + fall * fall * 16)); if (t > 6.25) { R("#ffd166", lx - 9, FL - 3, 19, 1); R("#ffd166", lx - 5, FL - 2, 11, 1); R("#8fd15a", lx - 7, FL - 1, 4, 1); R("#8fd15a", lx + 4, FL - 1, 4, 1); burst(lx, FL - 6, k01(t, 6.25, 6.8)); if (t < 6.4) shake = 2; }
    var zap = t > 5.75 && t < 6.05, ride = t > 6.9, rx = lerp(cx, dx + 9, ease(k01(t, 6.5, 7))), up = t > 6.5 ? 14 * ease(k01(t, 6.5, 7)) + 8 * Math.sin(k01(t, 6.5, 7) * 3.14) : 0;
    him(chop || t > 4.95 && t < 5.1 ? "hit" : t > 6.8 ? "win" : "idle", mx + (chop ? 3 : 0), 0, { mask: t < 4.1 }); if (chop) star(mx + 24, 9);
    if (ride) her(dx + 9, 14, {}); else { her(rx, up, { flip: t > 4, fire: zap }); if (t < 4) { R("#ffd166", rx + 0, FL - 5, 7, 1); R("#8f5be8", rx + 1, FL - 3, 5, 2); } } if (zap) beam(cx + 10, FL - 6, lx, 2);
    if (t > 7) sparkle([[mx + 20, 4], [dx - 4, 3], [C + 2, 8]]);
  }
  var lady1 = lady.slice(), lady2 = lady.slice(), pals = {};
  function img2(d, D) { return pals[d] || (pals[d] = Object.assign({}, GN, { d: d, D: D })); }

  // ---------- 7 · the bride: cards, a spider in a veil, and an eye it is better not to look into ----------
  var BR = { v: "#f3f6fd", V: "#aab8e6", s: "#9a83c9", e: "#ff3b30", k: "#10131c", b: "#4d2f78", B: "#7a4fb0", r: "#ff5fa2", w: "#f8f6ef" };
  var bride = ["........r.r.r", ".......rrrrrrr", "......vvvvvvvvv", ".....vVkkkkkkkVv", ".....vkkssssskkv", "....vVksesesesVv", "....vVkssesesskVv", "....vVksssssssVVv", "...vV.ksswkwssk.Vv", "...vV..kssssskk.Vv", "...vV....sss....Vv", "..vVV..bbbbbbb..VVv", "..vVV.bbBbbbBbb.VVv", ".vVV.bbBBbbbBBbb.VVv", ".vV..bbbbbrbbbbb..Vv", ".v...bbbbrrrbbbb...v", "......bbbbrbbbb", ".......bbbbbbb"];
  function spider(x, y, t, flat) {
    var i, s; for (i = 0; i < 4; i++) for (s = -1; s < 2; s += 2) { var a = x + 11 + s * 7, k = a + s * (6 + i * 3), g = x + 11 + s * (12 + i * 5) + Math.round(Math.sin(t * 6 + i * 1.7 + s)), top = y + 5 - i * 1 + Math.round(Math.sin(t * 4 + i)); V.line(flat || "#7a4fb0", a, y + 13, k, top, 2); V.line(flat || "#a884dc", k, top, g, Math.max(FL, y + 17), 1); }
    put(bride, BR, x, y, false, flat);
  }
  var boxer = [["r.........r", "rr.o...o.rr", "rr.o...o.rr", ".r.ooooo.r.", ".oooooooooo", "oowkoowkooo", "ooooooooooo", ".ooooooooo", ".o.o...o.o"], ["", "...o...o.....rr", "...o...o....rrr", "...ooooo.ooorr", ".ooooooooo", "oowkoowkooo", "ooooooooooo", ".ooooooooo", "o.o.....o.o"]], BX = { r: "#ffd166", o: "#ff6a5a", w: "#f8f6ef", k: "#10131c" };
  function card(x, y, w, eye) { x = Math.round(x); y = Math.round(y); var h = 9; R("#ffd166", x + ((7 - w) >> 1), y, w, h); if (w > 3) { R(eye ? "#3a2152" : "#1f6fd0", x + ((7 - w) >> 1) + 1, y + 1, w - 2, h - 2); if (w > 5) { if (eye) { R("#f3f6fd", x + 2, y + 3, 3, 3); R("#ff3b30", x + 3, y + (flick(1.5, 4) ? 4 : 3), 1, flick(1.5, 4) ? 1 : 3); } else star(x + 2, y + 3); } } }
  function bigeye(t, k) {                                     // the eye itself, the whole height of the stage: ring in ring, and the rings run inwards
    var RG = ["#3a2152", "#8f5be8", "#ff5fa2", "#ffd166", "#57d3f0"], H = 13 * k, x, y; for (y = 0; y < BH; y++) for (x = 0; x < W; x += 1) { var dx = (x - C) / 1.9, dy = y - 13.5, d = Math.sqrt(dx * dx + dy * dy); var lid = H * (1 - Math.pow((x - C) / (W * .54), 2)); if (Math.abs(dy) > lid) continue; R(d < 3.4 ? (Math.abs(dx) < 1.2 ? "#10131c" : "#ff3b30") : d < 5 ? "#10131c" : RG[mod(Math.floor(d / 2.6 + t * 5), 5)], x, y, 1, 1); }
  }
  function bedlam(t) {
    var i, mx = C - 30, cx = C - 41, open = k01(t, 3.9, 4.3) * (1 - k01(t, 5.7, 5.95)), sx = C + 14, sy = Math.round(lerp(-24, 7, ease(k01(t, .1, 1.1)))) + Math.round(Math.sin(t * 2) * .6);
    if (W < 80) { mx += 5; cx += 7; sx -= 1; }
    R("#1a1740", 0, 0, W, BH); V.disc(Math.max(7, cx + 3), 7, 6, "#aebae6"); V.disc(Math.max(8, cx + 4), 6, 4, "#e4e9fb"); for (i = 0; i < 14; i++) R("#8fa3d9", mod(i * 37 + 5, W), mod(i * 11, 15), 1, 1);
    for (i = 0; i < W / 9; i++) { var h = 3 + (i * 7) % 5; R("#120f2e", i * 9 + (i % 3), FL - h, 5, h); if (i % 3 === 1) R("#120f2e", i * 9 + 1, FL - h - 2, 3, 2); if (i % 3 === 2) R("#120f2e", i * 9 + 4, FL - h - 3, 1, 3); } R("#2c2a5c", 0, FL, W, 2); R("#4a4688", 0, FL, W, 1);
    V.line("#8f8fc4", W - 1, 8, W - 16, 0); V.line("#8f8fc4", W - 1, 14, W - 26, 0); V.line("#8f8fc4", W - 6, 0, W - 5, 11); V.line("#8f8fc4", W - 14, 0, W - 11, 7);
    var gone = k01(t, 6.3, 6.95), hurt = t > 2.6 && t < 3.8 && t % .4 < .12, bx = lerp(mx + 24, sx - 11, k01(t, 2, 2.6));
    if (open < 1) {
      if (gone < 1) { if (t < 1.3) V.line("#f3f6fd", sx + 11, 0, sx + 11, sy); if (gone === 0) { spider(sx + (hurt ? 1 : 0), sy, t, hurt ? "#ffffff" : 0); if (t > 1.2 && t < 6) hp(sx + 4, 2, 14, t < 2.6 ? 1 : t < 5.7 ? 1 - .4 * k01(t, 2.6, 3.8) : .25); } else for (i = 0; i < 26; i++) { var q = clamp(gone * 1.6 - i / 26 * .6, 0, 1); if (q < 1) R(["#f3f6fd", "#8f5be8", "#ff3b30"][i % 3], lerp(sx + (i * 7) % 22, mx + 21, ease(q)), lerp(sy + (i * 5) % 18, 9, ease(q)), q < .6 ? 3 : 2, 2); } }
      if (t > 1.95 && t < 4.2) { put(boxer[t > 2.6 ? flick(5) : 0], BX, bx, FL - 9 - (t < 2.6 ? Math.round(Math.abs(Math.sin(t * 9)) * 3) : 0)); if (hurt) star(sx - 1, FL - 10); } burst(mx + 29, FL - 6, k01(t, 1.8, 2.3), "#ffd166", "#ffffff"); burst(bx + 5, FL - 5, k01(t, 4.2, 4.6), "#ff6a5a", "#ffd166");
      if (t > 4.2 && t < 5.75) burst(bx + 5, FL - 5, .5, "#ff6a5a");
    }
    if (open > 0) bigeye(t, open);
    var zap = t > 5.2 && t < 5.75, throwing = t > 1.1 && t < 1.45, hold = t > 6.1; if (t > 5.65 && t < 5.9) shake = 2;
    her(cx, 0, { flip: true, fire: zap }); him(throwing || hold ? "hit" : "idle", mx + (t > 4.2 && t < 5.2 ? Math.round(Math.sin(t * 7) * 2) : 0)); if (zap) beam(cx + 10, FL - 6, C, 13);
    if (t < 1.1) card(mx + 15, 3 - flick(3), 7); else if (t < 1.8) { i = k01(t, 1.2, 1.8); card(lerp(mx + 20, mx + 26, i), lerp(5, FL - 9, i * i) - 4 * Math.sin(i * 3.14), [7, 5, 1, 5][Math.floor(t * 14) % 4]); }
    if (hold) { card(mx + 20, 5, gone < 1 ? [7, 5, 7, 5][Math.floor(t * 12) % 4] : 7, gone >= 1); burst(mx + 23, 9, k01(t, 6.95, 7.5)); }
    if (t > 7) sparkle([[mx + 30, 3], [cx - 2, 9], [mx + 32, 14]]);
    if (open > .4 && t < 5.75) { var g = V.g, c = wob.getContext("2d"); wob.width = W; wob.height = BH; c.drawImage(V.cv, 0, 0); for (i = 0; i < BH; i++) g.drawImage(wob, 0, i, W, 1, Math.round(Math.sin(i * .5 + t * 9) * 1.6), i, W, 1); }      // and the whole picture swims
  }
  var wob = document.createElement("canvas");

  // ---------- which act, and the street under it ----------
  var ACTS = [[masque, 8.6], [bedlam, 8.6], [fight, 7.2], [trains, 6.2], [bombing, 6], [bubbles, 6.6], [club, 8]], order = [0, 1, 2, 3, 4, 5, 6], at = 0, t0 = 0, L, S = {};
  if (!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) for (var i = 6; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), z = order[i]; order[i] = order[j]; order[j] = z; }
  function gait(n, happy) {
    return E.sprite("wk" + n + happy, function () { var up = n % 2, f = n >> 1; return [0, 3, 18, 21].map(function (x, i) { var a = i % 2 === f; return K.R(x + (up ? 0 : a ? 2 : -1), 13, 2, up ? (a ? 3 : 4) : 4, "o"); }).join("") + K.shell(0, 0) + (happy ? K.eyes(0, 0, "happy") + K.blush(0, 0) : K.gaze(0, 0, 1, -1)) + K.arm(-1, 0, 0, f ? "low" : "out") + K.arm(1, 0, 0, f ? "out" : "low") +
      K.R(-2, -1, 27, 1, "k") + K.R(-3, 0, 3, 6, "k") + K.R(23, 0, 3, 6, "k") + K.R(-3, 1, 1, 4, "t") + K.R(25, 1, 1, 4, "t"); });
  }
  function tile(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(E.Pen(c)); return c; }
  function make(p) {
    W = p.w - 2; C = Math.round(W / 2); V = E.Pen(Object.assign(document.createElement("canvas"), { width: W, height: BH })); p.G = p.h - 4;
    var h = p.G - BH - 1; S.y = BH + 1;
    S.far = tile(150, h, function (q) {                      // houses across the way, a window lit here and there
      [[2, 20, 9], [30, 15, 12], [52, 24, 8], [84, 17, 11], [108, 22, 9], [134, 13, 13]].forEach(function (b, i) { var c = "#142c50", y = h - b[2]; q.R(c, b[0], y, b[1], b[2]); for (var k = 0; k < 4; k++) q.R(c, b[0] + 1 + k * 2, y - 1 - k, Math.max(1, b[1] - 2 - k * 4), 1); q.R(i % 3 === 1 ? "#1d3d69" : "#ffd98a", b[0] + 3, y + 3, 3, 3); q.R(i % 2 ? "#ffd98a" : "#1d3d69", b[0] + b[1] - 6, y + 3, 3, 3); }); });
    S.near = tile(128, h, function (q) {
      function pine(x, a) { q.R("#0c5d52", x + 2, h - a, 2, 3); q.R("#12806c", x + 1, h - a + 3, 4, 3); q.R("#12806c", x, h - a + 6, 6, a - 9); q.R("#0c5d52", x, h - 5, 6, 1); q.R("#5b4632", x + 2, h - 3, 2, 3); }
      function bush(x) { q.R("#0f6d5e", x, h - 3, 7, 3); q.R("#12806c", x + 1, h - 4, 4, 1); } function post(x) { q.R("#8fa3d9", x + 2, h - 17, 1, 17); q.R("#8fa3d9", x, h - 18, 5, 1); q.R("#ffe6a0", x + 1, h - 17, 3, 2); q.glow(x + 2, h - 14, 2, 7, "#6d6a5c", .55); q.R("#8fa3d9", x + 2, h - 15, 1, 15); }
      pine(6, 15); post(28); bush(42); pine(58, 12); pine(66, 17); post(92); bush(78); bush(108); pine(118, 13); });
    S.walk = tile(16, 4, function (q) { q.R("#c6cde0", 0, 0, 16, 1); q.R("#33456f", 0, 1, 16, 3); q.R("#5b6fa8", 2, 2, 6, 1); });
  }
  function next() { at++; t0 = L.T; L.draw(); }
  function strip(p, im, off, y) { for (var x = -mod(Math.round(off), im.width); x < p.w; x += im.width) p.g.drawImage(im, x, y); }
  function frame(p, T, real) {
    now = T; shake = 0; var A = ACTS[order[mod(at, 7)]], t = T - t0; if (real && t > A[1]) { at++; t0 = T; t = 0; A = ACTS[order[mod(at, 7)]]; }
    if (!real) t = A[0] === masque ? 7.6 : A[1] * .8;
    p.g.clearRect(0, 0, p.w, p.h); V.g.globalAlpha = 1; A[0](t);
    var s = shake ? (Math.floor(T * 30) % 2 ? shake : -shake) : 0, cv = Math.min(t / .22, (A[1] - t) / .22);
    if (real && cv < 1) for (var y = 0; y < BH; y++) for (var x = 0; x < W; x += 2) if (((x >> 1) * 7 + y * 5 + ((x >> 1) & y) * 3) % 16 >= cv * 16) V.R("#0b1d38", x, y, 2, 1);      // one act breaks up into squares and the next comes out of them
    // the street, the crab, and the bubble over it
    strip(p, S.far, T * 3, S.y); strip(p, S.near, T * 11, S.y); strip(p, S.walk, T * 11, p.G);
    var n = Math.floor(T * 5), X = Math.round(p.w / 2) - 12, up = n % 2; E.put(p, gait(n % 4, t > A[1] - 1.4 ? 1 : ""), X, p.G - 17 - up);
    [0, 1].forEach(function (i) { var k = mod(T * .7 + i * .5, 1), nx = X - 9 - i * 4 + Math.round(Math.sin(T * 3 + i * 2)), ny = p.G - 9 - Math.round(k * 9); if (k < .85) { p.R("#c6cde0", nx + 2, ny, 1, 4); p.R("#c6cde0", nx, ny + 3, 2, 2); p.R("#c6cde0", nx + 3, ny, 1, 1); } });
    p.R("#f3f6fd", 2, 0, p.w - 4, BH + 2); p.R("#f3f6fd", 1, 1, p.w - 2, BH); p.R("#f3f6fd", 0, 2, p.w, BH - 2); p.g.save(); p.g.beginPath(); p.g.rect(2, 1, W - 2, BH); p.g.rect(1, 2, W, BH - 2); p.g.clip(); p.g.drawImage(V.cv, 1, 1); p.g.drawImage(V.cv, 1 + s, 1 + (s ? Math.floor(T * 17) % 2 : 0)); p.g.restore();
    p.R("#f3f6fd", X + 27, BH + 3, 4, 3); p.R("#f3f6fd", X + 26, BH + 7, 2, 2);                                                                                        // the two puffs down to its head
    for (var i = 0; i < 7; i++) p.R(i === mod(at, 7) ? "#f58a3c" : "#33456f", p.w - 21 + i * 3, BH + 4, 2, 2);                                                   // which of the seven this is
  }
  L = E.Land(host, { cell: function (w) { return Math.max(2, Math.min(6, Math.floor(w * .625 / 57))); }, seed: 5, start: .3, rest: 7.6, make: make, frame: frame });
  host.addEventListener("click", next); host.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); } });
  host.__film = { show: function (n, t) { order = [0, 1, 2, 3, 4, 5, 6]; at = n; L.hold = true; L.T = 40 + t; t0 = 40; L.draw(); } };                                     // for a picture of one moment: act n at t seconds
})();
