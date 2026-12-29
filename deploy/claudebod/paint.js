/* The page's small parts: the two faces of the deal, and how headings and panels arrive. The scenery is in scenery.js. */
(function () {
  "use strict";
  var CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ---------- two faces for the two halves of the deal ----------
  var FACES = { alex: [["#7d5535", "#f0c5a0", "#10142b", "#4b8fd6", "#d9a27c", "#664228", "#b0604a"], ["......hhhhhhhhhh......", "....hhhhhhhhhhhhhh....", "...hhhhhhhhhhhhhhhh...", "...hhhhhhhhhhhhhhhh...", "...hhhhhhhhhhsshhhh...", "...hhhhhsssssssshhh...", "...hhsssssssssssshh...", "...hssssssssssssssh...", "...hssbbbssssbbbssh...", "....ssssssssssssss....", "...dssskksssskksssd...", "...dssskksssskksssd...", "....sssssssdssssss....", "....ssssssddssssss....", "....ssssssssssssss....", "....ssssmssssmssss....", ".....ssssmmmmssss.....", ".....ssssssssssss.....", "......ssssssssss......", "........dddddd........", "...tttttddddddttttt...", ".tttttttttddttttttttt."]],
    crab: [["#ef8532", "#0b132b"], ["...........", "o.........o", "o.........o", "ooooooooooo", "ooooooooooo", "ookkoookkoo", "ookkoookkoo", "ooooooooooo", "ooooooooooo", ".o.o...o.o.", ".o.o...o.o."]] };
  [].forEach.call(document.querySelectorAll(".face"), function (n) {
    var k = n.getAttribute("data-face"), F = FACES[k], key = k === "alex" ? { h: 0, s: 1, k: 2, t: 3, d: 4, b: 5, m: 6 } : { o: 0, k: 1 }, h = "";
    F[1].forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] !== ".") h += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + F[0][key[r[x]]] + '"/>'; });
    n.innerHTML = '<svg viewBox="0 0 ' + F[1][0].length + " " + F[1].length + '" shape-rendering="crispEdges">' + h + "</svg>";
  });
  // ---------- headings and panels come up as the reader reaches them ----------
  var wait = [].slice.call(document.querySelectorAll(".sec-t, .fig, .soon-card, .card, .take-card, .half, .tablebox"));
  if (!CALM) { wait.forEach(function (n) { n.classList.add("rise"); }); function come() { wait = wait.filter(function (n) { var r = n.getBoundingClientRect(); if (r.top > innerHeight * .92) return true; n.classList.add("up"); return false; }); } addEventListener("scroll", come, { passive: true }); addEventListener("load", come); come(); }
})();
