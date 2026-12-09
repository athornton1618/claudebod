/* ============================================================================
   The page. It reads window.BOD (data.js, written by tools/build.py) and fills
   the shells in index.html. A section with nothing to show hides itself, so the
   page grows as the log does: one metric, one card; a plan with phases, a plan
   section; a first workout, a workouts section.

   Charts are hand-written SVG: a function from a value to a pixel, a path
   through the points, a few ticks and labels. Each one reads its box's width
   and draws again when that changes, so a phone gets a chart made for a phone.

   House rules worth keeping when you change this file
   - Dates are UTC midnights (dn(), isoOf()). Local midnights break twice a year.
   - Colour comes from CSS classes, never from attributes in the SVG.
   - One colour for one thing: the plan is blue, what was measured is orange.
     Green and red only ever mean good and bad.
   - Nothing scrolls sideways from 320 px up. Look at 390 px before a desktop.
   ============================================================================ */
(function () {
  "use strict";
  var B = window.BOD || { profile: {}, plan: { goal: "", rules: [], metrics: [], phases: [] }, days: [], workouts: [] };
  var P = B.profile, PL = B.plan, DAYS = B.days, WO = B.workouts, M = PL.metrics;

  // ---------- small tools ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function dn(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5; }   // a date as a day number
  function isoOf(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  var MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  function nice(iso, year) { return MON[+iso.slice(5, 7) - 1] + " " + +iso.slice(8, 10) + (year ? ", " + iso.slice(0, 4) : ""); }
  function num(v, m, sign) {
    var d = m ? m.decimals : 0, s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    return (v < 0 ? "−" : sign && v > 0 ? "+" : "") + s;
  }
  function unit(m) { return m.unit ? " " + m.unit : ""; }
  function show(id, on) { var el = $(id); if (el) el.hidden = !on; return on; }
  var now = new Date(), todayN = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5;         // the reader's own date
  var day1 = P.start ? dn(P.start) : DAYS.length ? dn(DAYS[0].d) : todayN;
  function series(key) { return DAYS.filter(function (d) { return key in d.v; }).map(function (d) { return { n: dn(d.d), d: d.d, v: d.v[key] }; }); }
  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  // the mean of the readings in the seven days that end on pts[i]
  function avg7(pts, i) { var a = [], j; for (j = i; j >= 0 && pts[i].n - pts[j].n < 7; j--) a.push(pts[j].v); return mean(a); }
  // is a change in this metric good news? 1 yes, -1 no, 0 neither
  function mood(m, delta) { return !delta || m.better === "none" ? 0 : (delta < 0) === (m.better === "down") ? 1 : -1; }
  function moodCls(k) { return k > 0 ? " is-good" : k < 0 ? " is-bad" : ""; }

  var HEAD = M.filter(function (m) { return m.headline; })[0] || M[0] || null;
  var LINES = HEAD ? PL.phases.filter(function (p) { return p.metric === HEAD.key; }).map(function (p) {
    return { a: dn(p.start), b: dn(p.end), from: p.from, to: p.to, name: p.name };
  }) : [];
  function planAt(n) {            // where the plan says the headline number should be on day n (null outside every phase)
    for (var i = 0; i < LINES.length; i++) {
      var L = LINES[i];
      if (n >= L.a && n <= L.b) return L.b === L.a ? L.to : L.from + (L.to - L.from) * (n - L.a) / (L.b - L.a);
    }
    return null;
  }

  // ---------- charts ----------
  // a figure draws itself at its box's width, and again whenever that width changes
  function figure(box, draw) {
    var w = 0;
    function go() { var nw = Math.floor(box.clientWidth); if (nw && nw !== w) { w = nw; draw(w); } }
    if ("ResizeObserver" in window) new ResizeObserver(go).observe(box);
    go();
  }
  // a value under the finger: marks is [{ x, y, html }] in the SVG's own pixels
  function hover(box, marks) {
    var tip = box.querySelector(".tip"), svg = box.querySelector("svg"), dot = svg.querySelector(".here");
    function at(e) {
      var r = svg.getBoundingClientRect(), x = e.clientX - r.left, best = null, d = 1e9;
      marks.forEach(function (m) { var k = Math.abs(m.x - x); if (k < d) { d = k; best = m; } });
      if (!best) return;
      tip.innerHTML = best.html; tip.hidden = false;
      var tw = tip.offsetWidth, left = Math.max(0, Math.min(r.width - tw, best.x - tw / 2));
      tip.style.left = left + "px"; tip.style.top = Math.max(0, best.y - tip.offsetHeight - 10) + "px";
      if (dot) { dot.setAttribute("cx", best.x); dot.setAttribute("cy", best.y); dot.style.display = "inline"; }
    }
    function off() { tip.hidden = true; if (dot) dot.style.display = "none"; }
    svg.addEventListener("pointermove", at); svg.addEventListener("pointerdown", at); svg.addEventListener("pointerleave", off);
  }
  function ticks(lo, hi, want) {   // round numbers across a range
    var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log(span / want) / Math.LN10)), k = span / want / step;
    step *= k > 5 ? 10 : k > 2 ? 5 : k > 1 ? 2 : 1;
    var out = [], t = Math.ceil(lo / step) * step;
    for (; t <= hi + 1e-9; t += step) out.push(Math.round(t * 1e6) / 1e6);
    return out;
  }
  function dateTicks(x0, x1, room) {   // a few dates along the bottom, never closer than a label is wide
    var want = Math.max(2, Math.floor(room / 64)), span = x1 - x0, step = [1, 2, 7, 14, 28, 56, 91, 182, 365].filter(function (s) { return span / s <= want; })[0] || 365, out = [], t;
    for (t = x0; t <= x1; t += step) out.push(t);
    return out;
  }
  function frame(o) {              // the grid, the numbers up the side and the dates along the bottom
    var s = "";
    o.yt.forEach(function (t) {
      s += '<line class="grid" x1="' + o.l + '" x2="' + (o.w - o.r) + '" y1="' + o.y(t) + '" y2="' + o.y(t) + '"/><text class="tk" x="' + (o.l - 6) + '" y="' + (o.y(t) + 3.5) + '" text-anchor="end">' + (Math.abs(t) >= 10000 ? t / 1000 + "k" : num(t, { decimals: t % 1 ? 1 : 0 })) + "</text>";
    });
    o.xt.forEach(function (t, i) {
      s += '<text class="tk" x="' + o.x(t) + '" y="' + (o.h - 6) + '" text-anchor="' + (i === 0 ? "start" : "middle") + '">' + nice(isoOf(t)) + "</text>";
    });
    return s;
  }
  function path(pts, x, y) { return pts.map(function (p, i) { return (i ? "L" : "M") + x(p.n).toFixed(1) + " " + y(p.v).toFixed(1); }).join(""); }

  // readings as dots, their 7-day average as a line, and the plan (if there is one) as a dashed line
  function lineChart(box, o) {
    var pts = o.pts, m = o.m, lines = o.lines || [];
    figure(box, function (w) {
      var h = o.tall || (w < 520 ? 236 : 310), l = 40, r = 16, t = 22, b = 26;
      var x0 = pts[0].n, x1 = pts[pts.length - 1].n, vals = pts.map(function (p) { return p.v; });
      lines.forEach(function (L) { x0 = Math.min(x0, L.a); x1 = Math.max(x1, L.b); vals.push(L.from, L.to); });
      if (x1 === x0) x1 = x0 + 1;
      var lo = Math.min.apply(0, vals), hi = Math.max.apply(0, vals), pad = (hi - lo || 1) * 0.12; lo -= pad; hi += pad;
      function x(n) { return l + (n - x0) / (x1 - x0) * (w - l - r); }
      function y(v) { return t + (hi - v) / (hi - lo) * (h - t - b); }
      var avg = pts.map(function (p, i) { return { n: p.n, v: avg7(pts, i) }; }), last = pts[pts.length - 1], marks = [];
      var s = frame({ w: w, h: h, l: l, r: r, x: x, y: y, yt: ticks(lo, hi, 4), xt: dateTicks(x0, x1, w - l - r) });
      lines.forEach(function (L) {
        s += '<line class="plan" x1="' + x(L.a) + '" y1="' + y(L.from) + '" x2="' + x(L.b) + '" y2="' + y(L.to) + '"/>' +
          '<circle class="plan-end" cx="' + x(L.b) + '" cy="' + y(L.to) + '" r="3.5"/>' +
          '<text class="lb lb-plan" x="' + (x(L.b) - 7) + '" y="' + (y(L.to) + (L.to < L.from ? 15 : -8)) + '" text-anchor="end">plan ' + num(L.to, m) + "</text>";
      });
      if (todayN > x0 && todayN < x1 && lines.length) s += '<line class="nowline" x1="' + x(todayN) + '" x2="' + x(todayN) + '" y1="' + t + '" y2="' + (h - b) + '"/>';
      if (pts.length > 2) s += '<path class="avg" d="' + path(avg, x, y) + '"/>';
      pts.forEach(function (p, i) {
        s += '<circle class="pt" cx="' + x(p.n).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="2.3"/>';
        var pl = o.plan ? planAt(p.n) : null;
        marks.push({ x: x(p.n), y: y(p.v), html: "<b>" + num(p.v, m) + unit(m) + "</b> " + nice(p.d) + (pts.length > 2 ? "<br>7-day average " + num(avg[i].v, m) : "") + (pl == null ? "" : "<br>plan " + num(pl, m)) });
      });
      // the latest reading says its number; the label stays inside the plot and clear of the point
      var lx = x(last.n), ly = y(last.v), was = avg[Math.max(0, avg.length - 8)].v, right = lx < w - r - 78, below = last.v <= was;
      if (below && ly + 24 > h - b) below = false;
      if (!below && ly - 22 < 4) below = true;
      s += '<circle class="pt now" cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="4.5"/>' +
        '<text class="lb lb-now" x="' + (right ? lx + 8 : lx + 4) + '" y="' + (below ? ly + 21 : ly - 10) + '" text-anchor="' + (right ? "start" : "end") + '">' + num(last.v, m) + unit(m) + "</text>";
      box.innerHTML = '<svg viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(o.label) + '">' + s + '<circle class="here" r="5" style="display:none"/></svg><div class="tip" hidden></div>';
      hover(box, marks);
    });
  }

  // one bar a day for a day's total, with the floor or the cap drawn across
  function barChart(box, o) {
    var pts = o.pts, m = o.m;
    figure(box, function (w) {
      var h = o.tall || 170, l = 40, r = 8, t = 26, b = 24, plot = w - l - r;
      var x1 = pts[pts.length - 1].n, days = Math.min(x1 - pts[0].n + 1, Math.floor(plot / 4)), x0 = x1 - days + 1, bw = Math.max(2, Math.min(18, Math.floor(plot / days) - 1));
      var seen = pts.filter(function (p) { return p.n >= x0; }), hi = Math.max.apply(0, seen.map(function (p) { return p.v; }).concat([m.floor || 0, m.cap || 0])) * 1.1 || 1;
      function x(n) { return l + (n - x0 + 0.5) / days * plot; }
      function y(v) { return t + (hi - v) / hi * (h - t - b); }
      var marks = [], s = frame({ w: w, h: h, l: l, r: r, x: x, y: y, yt: ticks(0, hi, 3), xt: days > 1 ? [x0, x1] : [x0] }).replace(/text-anchor="middle">([^<]*)<\/text>$/, 'text-anchor="end">$1</text>');
      seen.forEach(function (p) {
        var miss = (m.floor != null && p.v < m.floor) || (m.cap != null && p.v > m.cap);
        s += '<rect class="col' + (miss ? " miss" : "") + '" x="' + (x(p.n) - bw / 2).toFixed(1) + '" y="' + y(p.v).toFixed(1) + '" width="' + bw + '" height="' + Math.max(1, h - b - y(p.v)).toFixed(1) + '"/>';
        marks.push({ x: x(p.n), y: y(p.v), html: "<b>" + num(p.v, m) + unit(m) + "</b> " + nice(p.d) });
      });
      [["floor", "at least"], ["cap", "at most"]].forEach(function (k) {
        if (m[k[0]] == null) return;
        var yy = y(m[k[0]]);
        s += '<line class="bound" x1="' + l + '" x2="' + (w - r) + '" y1="' + yy + '" y2="' + yy + '"/><text class="lb lb-bound" x="' + (w - r) + '" y="14" text-anchor="end">- - ' + k[1] + " " + num(m[k[0]], m) + unit(m) + "</text>";
      });
      box.innerHTML = '<svg viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(o.label) + '">' + s + "</svg><div class=\"tip\" hidden></div>";
      hover(box, marks);
    });
  }
  function spark(vals) {           // a small line for a list of loads: where it started, where it is
    var w = 96, h = 26, lo = Math.min.apply(0, vals), hi = Math.max.apply(0, vals), k = hi - lo || 1;
    var pts = vals.map(function (v, i) { return [3 + i / (vals.length - 1) * (w - 6), h - 4 - (v - lo) / k * (h - 8)]; });
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" aria-hidden="true"><path class="avg" d="' +
      pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("") + '"/><circle class="pt now" cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1].toFixed(1) + '" r="3"/></svg>';
  }

  // ---------- the top: the title, the two of you, and today ----------
  function top() {
    document.title = P.title || "My log";
    $("title").textContent = P.title || "Your log starts here";
    $("tag").textContent = P.tagline || (B.setup ? "" : "An empty page, a robot, and a place for your numbers.");
    show("demo", !!B.demo);
    if (window.Pixel) { Pixel.avatar(P.avatar); Pixel.cycle($("duo"), ["duoFive", "duoLift", "duoWalk", "duoMeal"], { shuffle: true }); }

    var last = DAYS[DAYS.length - 1], pts = HEAD ? series(HEAD.key) : [], box = $("todayBody"), pic = "sleep", html;
    if (!last) {
      html = '<div class="sign"><b>Nothing logged yet</b><span>The first number you report goes here.</span></div>';
    } else {
      var n = dn(last.d), gap = todayN - n;
      html = '<div class="cal"><span class="cal-k">Day</span><b class="cal-n">' + (n - day1 + 1) + '</b><span class="cal-d">' + nice(last.d) + "</span></div>";
      if (pts.length) {
        var p = pts[pts.length - 1], d = p.v - pts[0].v;
        pic = HEAD.picture;
        html += '<div class="big"><span class="big-k">' + esc(HEAD.label) + (p.d === last.d ? "" : " · " + nice(p.d)) + '</span><b class="big-n">' + num(p.v, HEAD) + "<i>" + esc(HEAD.unit) + "</i></b></div>" +
          '<dl class="facts">' + (HEAD.kind === "total" ? "<div><dt>Days logged</dt><dd>" + DAYS.length + "</dd></div>" :
            '<div><dt>Since Day 1</dt><dd class="' + moodCls(mood(HEAD, d)).trim() + '">' + num(d, HEAD, true) + unit(HEAD) + "</dd></div>") +
          "<div><dt>7-day average</dt><dd>" + num(avg7(pts, pts.length - 1), HEAD) + unit(HEAD) + "</dd></div></dl>";
      } else {
        pic = "notes";
        html += '<div class="big"><span class="big-k">Days logged</span><b class="big-n">' + DAYS.length + "</b></div>";
      }
      if (gap > 1) html += '<p class="gap">Last entry ' + gap + " days ago</p>";
    }
    box.innerHTML = html + '<span class="today-pic" data-px="' + pic + '" data-max="4"></span>';
  }

  // ---------- the plan ----------
  function plan() {
    if (!show("plan", !!(PL.goal || PL.rules.length || PL.phases.length))) return;
    show("goal", !!PL.goal); $("goalText").textContent = PL.goal;
    show("rules", PL.rules.length > 0);
    $("rulesList").innerHTML = PL.rules.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("");
    show("phases", PL.phases.length > 0);
    $("phases").innerHTML = PL.phases.map(function (p) {
      var a = dn(p.start), b = dn(p.end), len = b - a + 1, done = todayN > b, on = todayN >= a && todayN <= b, m = M.filter(function (k) { return k.key === p.metric; })[0];
      var pct = done ? 100 : on ? Math.round((todayN - a + 1) / len * 100) : 0;
      return '<li class="phase' + (on ? " is-now" : done ? " is-done" : "") + '">' + (on ? '<span class="tab">now</span>' : "") +
        "<h4>" + esc(p.name) + '</h4><p class="when">' + nice(p.start, p.start.slice(0, 4) !== p.end.slice(0, 4)) + " to " + nice(p.end, true) + "</p>" +
        (p.job ? '<p class="job">' + esc(p.job) + "</p>" : "") +
        (m ? '<p class="line"><span>' + esc(m.label) + "</span> <b>" + num(p.from, m) + " → " + num(p.to, m) + unit(m) + "</b></p>" : "") +
        '<div class="meter" role="img" aria-label="' + pct + ' percent of the days gone"><i style="width:' + pct + '%"></i></div>' +
        '<p class="count">' + (done ? "Done" : on ? "Day " + (todayN - a + 1) + " of " + len : "Starts in " + (a - todayN) + " day" + (a - todayN === 1 ? "" : "s")) + "</p></li>";
    }).join("");
  }

  // ---------- how it is going: the headline number against the plan, and the grades ----------
  function progress() {
    var pts = HEAD ? series(HEAD.key) : [], graded = DAYS.filter(function (d) { return d.grade; });
    var chart = pts.length >= 2 && HEAD.kind === "level";
    if (!show("progress", chart || graded.length > 0)) return;
    show("headFig", chart);
    if (chart) {
      $("headTitle").textContent = HEAD.label + (LINES.length ? " against the plan" : ", every reading");
      var first = pts[0], last = pts[pts.length - 1], d = last.v - first.v, span = last.n - first.n, pl = planAt(last.n), facts = [];
      facts.push(["So far", num(d, HEAD, true) + unit(HEAD), "in " + span + " day" + (span === 1 ? "" : "s"), mood(HEAD, d)]);
      if (span >= 14) facts.push(["A week", num(d / span * 7, HEAD, true) + unit(HEAD), "on average", mood(HEAD, d)]);
      if (pl != null) { var off = avg7(pts, pts.length - 1) - pl; facts.push(["Vs the plan", num(Math.abs(off), HEAD) + unit(HEAD), (off < 0 ? "below" : "above") + " the line today", mood(HEAD, off)]); }
      $("headFacts").innerHTML = facts.map(function (f) { return "<div><dt>" + f[0] + '</dt><dd class="' + moodCls(f[3]).trim() + '">' + f[1] + "</dd><dd class=\"sub\">" + f[2] + "</dd></div>"; }).join("");
      lineChart($("headChart"), { pts: pts, m: HEAD, lines: LINES, plan: true, label: HEAD.label + " by day" + (LINES.length ? ", with the plan line" : "") });
    }
    if (show("grades", graded.length > 0)) {
      var tally = {};
      graded.forEach(function (g) { var k = g.grade.charAt(0).toUpperCase(); tally[k] = (tally[k] || 0) + 1; });
      $("gradeGrid").innerHTML = graded.map(function (g) {
        return '<li class="g g-' + esc(g.grade.charAt(0).toUpperCase()) + '" title="' + nice(g.d) + ": " + esc(g.grade) + '">' + esc(g.grade) + "</li>";
      }).join("");
      $("gradeSum").textContent = Object.keys(tally).sort().map(function (k) { return tally[k] + " " + k; }).join(" · ");
    }
  }

  // ---------- the data: a card for every metric that has numbers ----------
  function data() {
    var cards = M.filter(function (m) { return series(m.key).length && !(m === HEAD && m.kind === "level" && series(m.key).length >= 2); });
    if (!show("data", cards.length > 0)) return;
    $("cards").innerHTML = cards.map(function (m) {
      return '<li class="card"><div class="card-h"><span class="card-pic" data-px="' + m.picture + '" data-max="3"></span><div><h4>' + esc(m.label) + '</h4><p class="card-n" id="n-' + m.key + '"></p><p class="card-s" id="s-' + m.key + '"></p></div></div><div class="fig" id="c-' + m.key + '"></div></li>';
    }).join("");
    cards.forEach(function (m) {
      var pts = series(m.key), last = pts[pts.length - 1], bits = [];
      $("n-" + m.key).innerHTML = "<b>" + num(last.v, m) + "</b>" + esc(unit(m)) + ' <span>' + nice(last.d) + "</span>";
      if (pts.length > 1) bits.push("7-day average " + num(avg7(pts, pts.length - 1), m) + unit(m));
      if (m.kind === "total" && (m.floor != null || m.cap != null)) {
        var week = pts.slice(-7), met = week.filter(function (p) { return !(m.floor != null && p.v < m.floor) && !(m.cap != null && p.v > m.cap); }).length;
        bits.push("on target " + met + " of the last " + week.length);
      } else if (m.kind === "level" && pts.length > 1) bits.push(num(last.v - pts[0].v, m, true) + unit(m) + " since " + nice(pts[0].d));
      $("s-" + m.key).textContent = bits.join(" · ");
      if (pts.length < 2) { $("c-" + m.key).hidden = true; return; }
      (m.kind === "total" ? barChart : lineChart)($("c-" + m.key), { pts: pts, m: m, tall: 170, label: m.label + " by day" });
    });
  }

  // ---------- workouts ----------
  function workouts() {
    if (!show("workouts", WO.length > 0)) return;
    var last = WO[WO.length - 1], week = WO.filter(function (w) { return todayN - dn(w.d) < 7; }).length;
    function rows(w) { return w.moves.map(function (m) { return "<li><b>" + esc(m.move) + "</b><span>" + esc([m.load, m.reps].filter(Boolean).join(" · ")) + "</span>" + (m.note ? "<i>" + esc(m.note) + "</i>" : "") + "</li>"; }).join(""); }
    $("lastWo").innerHTML = '<p class="eyebrow">Last session · ' + nice(last.d) + "</p><h4>" + esc(last.name) + '</h4><ul class="moves">' + rows(last) + "</ul>" + (last.note ? '<p class="note">' + esc(last.note) + "</p>" : "") +
      '<p class="count">' + WO.length + " session" + (WO.length === 1 ? "" : "s") + " logged · " + week + " in the last 7 days</p>";
    var by = {};
    WO.forEach(function (w) { w.moves.forEach(function (m) { var v = parseFloat(String(m.load).replace(/,/g, "")); if (!isNaN(v)) (by[m.move] = by[m.move] || []).push({ v: v, load: m.load }); }); });
    var lifts = Object.keys(by).filter(function (k) { return by[k].length > 1; }).sort(function (a, b) { return by[b].length - by[a].length; }).slice(0, 6);
    show("liftsBox", lifts.length > 0);
    $("lifts").innerHTML = lifts.map(function (k) {
      var a = by[k];
      return "<li><b>" + esc(k) + "</b><span>" + esc(a[0].load) + " → " + esc(a[a.length - 1].load) + "</span>" + spark(a.map(function (p) { return p.v; })) + "</li>";
    }).join("");
    $("allWo").innerHTML = WO.slice().reverse().map(function (w) { return '<li><p class="eyebrow">' + nice(w.d, true) + " · " + esc(w.name) + '</p><ul class="moves">' + rows(w) + "</ul></li>"; }).join("");
  }

  // ---------- the log: every day as a row (a card on a phone) ----------
  function log() {
    if (!show("log", DAYS.length > 0)) return;
    var cols = M.filter(function (m) { return series(m.key).length; }), grades = DAYS.some(function (d) { return d.grade; }), notes = DAYS.some(function (d) { return d.note; });
    $("logHead").innerHTML = "<th>Date</th><th>Day</th>" + cols.map(function (m) { return '<th class="r">' + esc(m.label) + "</th>"; }).join("") + (grades ? "<th>Grade</th>" : "") + (notes ? "<th>Note</th>" : "");
    var all = DAYS.slice().reverse(), open = false;
    function draw() {
      $("logBody").innerHTML = (open ? all : all.slice(0, 14)).map(function (d) {
        return '<tr><td data-th="Date">' + nice(d.d, true) + '</td><td data-th="Day">' + (dn(d.d) - day1 + 1) + "</td>" +
          cols.map(function (m) { return '<td class="r" data-th="' + esc(m.label) + '">' + (m.key in d.v ? num(d.v[m.key], m) + esc(unit(m)) : "") + "</td>"; }).join("") +
          (grades ? '<td data-th="Grade">' + esc(d.grade || "") + "</td>" : "") + (notes ? '<td class="note" data-th="Note">' + esc(d.note || "") + "</td>" : "") + "</tr>";
      }).join("");
      var more = $("logMore"); more.hidden = all.length <= 14; more.textContent = open ? "Show the last 14 days" : "Show all " + all.length + " days";
    }
    $("logMore").addEventListener("click", function () { open = !open; draw(); });
    draw();
  }

  top(); show("setup", !B.setup); plan(); progress(); data(); workouts(); log();
  // the bar lists only the sections that are on the page
  document.querySelectorAll(".bar a").forEach(function (a) { var s = $(a.getAttribute("href").slice(1)); a.hidden = !s || s.hidden; });
  $("bar").hidden = !document.querySelector(".bar a:not([hidden])");
  if (window.Pixel) Pixel.auto();
})();
