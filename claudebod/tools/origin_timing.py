#!/usr/bin/env python3
"""Re-time the potato scene ("origin", in How it started).

Every piece of that scene is shown between two moments of one loop, and CSS wants those
moments as percentages of the loop. This writes them from the tables of seconds below,
into deploy/claudebod/claudebod.css, between the comment that starts "potato in, fitness
model out" and the ".sc-origin .cb-sag" rule. Change a table, run it, look at the page.

    python3 claudebod/tools/origin_timing.py

The drawings themselves are in deploy/claudebod/crab.js (scene "origin": acts .og-a1 up,
the battle's pieces .bt-*). An act added there needs a row in ACTS here, and the reverse.
"""
import os

CSS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "deploy", "claudebod", "claudebod.css")
START = "/* potato in, fitness model out:"
END = ".sc-origin .cb-sag {"

# (what it is, seconds on screen, tempo of its two drawings or None for the scene's own)
ACTS = [
    ("the flex, in the tee", 3.0, None),
    ("a hand on the collar", 0.9, None),
    ("the tee torn off", 0.9, None),
    ("the six-pack", 3.8, None),
    ("pull-ups", 4.8, "1.2s"),
    ("the potato pressed overhead", 4.8, "1.3s"),
    ("the battle", 14.6, ".6s"),
]
WIDE_EYES_FROM = 3        # the potato's eyes go wide when this act starts (the tee tears) ...
WIDE_EYES_UNTIL = 5       # ... and calm down when this one does (pull-ups); wide again from the press on
PRESS = 6                 # the potato leaves the floor for this act
SCRAPS = (4, 1.6, 6)      # the torn tee: dropped when this act starts, this many seconds to fall, gone when that act starts

# the battle, in seconds from its first frame: piece -> the windows it is on for
B_END = ACTS[-1][1]
PIECES = {
    "tA": [(0, 3.3)], "tC": [(3.3, 6.5)], "tF": [(6.5, 8.2)], "tG": [(8.2, B_END)], "tI": [(10.2, B_END)],
    "b1": [(1.8, 2.1)], "b2": [(2.1, 2.4)], "b3": [(2.4, 2.7)], "b4": [(2.7, 3.0)], "b5": [(3.0, 3.3)],
    "foeBox": [(3.3, B_END)], "hp4": [(3.3, 10.6)], "hp3": [(10.6, 11.1)], "hp2": [(11.1, 11.6)], "hp1": [(11.6, 12.1)],
    "meT": [(0, 5.0)],
    "q1": [(5.0, 5.3)], "q2": [(5.3, 5.6)], "q3": [(5.6, 5.9)], "q4": [(5.9, 6.2)], "q5": [(6.2, 6.5)],
    "meBox": [(6.5, B_END)],
    "c1": [(8.6, 8.9)], "c2": [(8.9, 9.2)], "c3": [(9.2, 9.5)], "bang": [(9.5, 9.8)],
}
ON, OFF = "opacity: 1; transform: translate(0, 0);", "opacity: 0; transform: translate(0, 0);"
# pieces that also move: piece -> [(second, declarations)]
MOVING = {
    "foeT": [(0, ON), (3.0, "opacity: 1; transform: translate(10px, 0);"), (3.3, "opacity: 0; transform: translate(10px, 0);")],
    "meT2": [(5.0, ON), (6.2, "opacity: 1; transform: translate(-8px, 0);"), (6.5, "opacity: 0; transform: translate(-8px, 0);")],
    "junk": [(3.3, ON), (9.6, OFF), (9.8, ON), (10.0, OFF), (10.2, ON), (10.4, OFF), (10.6, ON),
             (12.8, "opacity: 1; transform: translate(0, 3px);"), (13.1, "opacity: 1; transform: translate(0, 6px);"),
             (13.4, "opacity: 0; transform: translate(0, 6px);")],
    "prep": [(6.5, ON), (13.4, "opacity: 1; transform: translate(0, -1px);"), (13.7, ON),
             (14.0, "opacity: 1; transform: translate(0, -1px);"), (14.3, ON)],
}

starts = [0.0]
for _, secs, _ in ACTS:
    starts.append(round(starts[-1] + secs, 3))
T = starts[-1]
B0 = starts[-2]


def at(n):
    """the second act n starts (acts count from 1)"""
    return starts[n - 1]


def pc(t):
    return ("%g" % round(t / T * 100, 3)) + "%"


def keyframes(name, events, first):
    out, last = ["0% { " + first + " }"], first
    for t, d in events:
        if t <= 0:
            out[0] = "0% { " + d + " }"
        elif t < T:
            out.append(pc(t) + " { " + d + " }")
        last = d
    out.append("100% { " + last + " }")
    return "@keyframes " + name + " { " + " ".join(out) + " }"


def windows(name, wins, t0=0.0):
    ev = []
    for on, off in wins:
        ev += [(t0 + on, "opacity: 1;"), (t0 + off, "opacity: 0;")]
    return keyframes(name, ev, "opacity: 0;")


n = len(ACTS)
L = ["/* potato in, fitness model out: %d acts on one %g-second loop (--og-T). With animation off, act one (the flex) is the\n"
     "   picture. Every figure below is a moment in that loop as a percentage of it, so nothing here is edited by hand:\n"
     "   change the tables of seconds in claudebod/tools/origin_timing.py and run it. */" % (n, T),
     ".sc-origin { --cb-t: 1.4s; --og-T: %gs; }" % T,
     ".sc-origin .og-act, .sc-origin .og-pe1, .sc-origin .og-scrap { opacity: 0; }",
     ".sc-origin .og-a1 { opacity: 1; }"]
for i, (what, _, tempo) in enumerate(ACTS, 1):
    L.append("/* %d: %s */" % (i, what))
    L.append(".sc-origin .og-a%d { animation: og-a%d var(--og-T) steps(1, end) infinite;%s }" % (i, i, " --cb-t: %s;" % tempo if tempo else ""))
    L.append(windows("og-a%d" % i, [(at(i), at(i + 1))]))
L.append("/* the potato's eyes: calm, then wide */")
L.append(".sc-origin .og-pe0 { animation: og-pe0 var(--og-T) steps(1, end) infinite; } .sc-origin .og-pe1 { animation: og-pe1 var(--og-T) steps(1, end) infinite; }")
L.append(windows("og-pe0", [(0, at(WIDE_EYES_FROM)), (at(WIDE_EYES_UNTIL), at(PRESS))]))
L.append(windows("og-pe1", [(at(WIDE_EYES_FROM), at(WIDE_EYES_UNTIL)), (at(PRESS), T)]))
L.append("/* the potato leaves the floor when he is the barbell */")
L.append(".sc-origin .og-spud { animation: og-spud var(--og-T) steps(1, end) infinite; }")
L.append(keyframes("og-spud", [(at(PRESS), "opacity: 0;"), (at(PRESS + 1), "opacity: 1;")], "opacity: 1;"))
drop, fall, gone = at(SCRAPS[0]), SCRAPS[1], at(SCRAPS[2])
L.append("/* the two halves of the tee: dropped when the flex starts, on the floor through the pull-ups, gone after them */")
L.append(".sc-origin .og-scrap { animation: og-scrap var(--og-T) steps(1, end) infinite; }")
L.append("@keyframes og-scrap { 0% { opacity: 0; transform: translateY(0); } " + pc(drop) +
         " { opacity: 1; transform: translateY(0); animation-timing-function: steps(6, end); }\n  " + pc(drop + fall) +
         " { opacity: 1; transform: translateY(25px); } " + pc(gone) + ", 100% { opacity: 0; transform: translateY(25px); } }")
L.append("/* the battle. Its pieces (.bt) are each on between two moments; the screen itself is on for the whole act.\n"
         "   In seconds from the act's first frame: the potato throws at 1.8 and the junk food is out at 3.3; Alex throws at 5.0\n"
         "   and the meal prep is out at 6.5; \"Alex used Claude Bod\" at 8.2, the crab lands at 9.5, \"it is very effective\" at\n"
         "   10.2, the bar drains to 12.1 and the junk food sinks at 12.8. */")
L.append(".crab .bt-bg { fill: #c9eab4; } .crab .bt-bg2 { fill: #bbe0a4; } .crab .bt-g1 { fill: #7fcf68; } .crab .bt-g2 { fill: #57a747; }")
L.append(".crab .bt-k { fill: #27324b; } .crab .bt-w { fill: #fbf7e8; } .crab .bt-tr { fill: #56617a; } .crab .bt-fl { fill: #ffffff; }")
L.append(".crab .bt-hp { fill: #2fc558; } .crab .bt-hp2 { fill: #f0bd24; } .crab .bt-hp3 { fill: #e0483c; }")
L.append(".crab .bt-txt { font-family: var(--display); fill: #1d2536; }")
L.append(".sc-origin .bt { opacity: 0; }")
names = []
for name, wins in PIECES.items():
    L.append(windows("bt-" + name, wins, B0))
    names.append(name)
for name, ev in MOVING.items():
    L.append(keyframes("bt-" + name, [(B0 + t, d) for t, d in ev], OFF))
    names.append(name)
L.append(".sc-origin .bt { animation: bt-%s var(--og-T) steps(1, end) infinite; }" % names[0])
L.append(" ".join(".sc-origin .bt-%s { animation-name: bt-%s; }" % (x, x) for x in names))

with open(CSS, encoding="utf-8") as f:
    s = f.read()
assert s.count(START) == 1 and s.count(END) == 1, "the markers moved: " + START + " ... " + END
a, b = s.index(START), s.index(END)
assert a < b
with open(CSS, "w", encoding="utf-8") as f:
    f.write(s[:a] + "\n".join(L) + "\n" + s[b:])
print("origin: %d acts, %g s loop, the battle starts at %g s" % (n, T, B0))
