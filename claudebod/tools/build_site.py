#!/usr/bin/env python3
"""Build the public Claude Bod page's data from claudebod/data/.

    python3 claudebod/tools/build_site.py          (run from anywhere)

Reads   claudebod/data/   act.json  days.json  lifts.json  tape.json  bf-weekly.json  milestones.json
                          p1.json  p2.json  history-mfp.json  history-happyscale.json
                          history-clinic.json  history-trend.json  redact.json
Writes  deploy/claudebod/data.js                   window.CLAUDEBOD = {...}  — everything the page draws
        deploy/claudebod/data/weight-log.csv       the logs, for download
        deploy/claudebod/data/food-log.csv
        deploy/claudebod/data/exercise-log.csv
        deploy/claudebod/data/history.csv          every reading before Day 1, with its source (2011 on)
        deploy/claudebod/data/claudebod-data.json  the same logs as one JSON file

The page itself (deploy/claudebod/index.html, claudebod.css, claudebod.js, crab.js) is hand-written and is not
touched here: a daily update only ever changes the files above.

WHAT IS PUBLIC. deploy/ is served to the internet; claudebod/ is not. Only what this script writes leaves the
private folder, so this file is the privacy boundary:
  - the coaching docs, plan/ and history/ CSVs are never read here. From history-clinic.json only the date and
    the weight are published (Alex asked on Dec 4 2026 for the chart to go back to 2011 again);
  - the rules in data/redact.json rewrite private detail in day notes before they are published, and the build
    FAILS if any word in that file's "words" list survives into the output. The file is private, like the rest
    of data/, so this script holds none of the words itself and can be read by anyone.
Add to both lists there rather than editing a note in days.json — days.json stays the full private record.
  - TRAVEL. While a trip is still going on, nothing published says so: a public log should not double as a
    notice that nobody is in. That is all the rule does. It never removes what is already history, and it never
    takes a day's food log off the page (the first version blanked the whole note of a day away and kept it
    blank for three days after, which emptied a day that had already been published; that was wrong).
    A day counts as away when days.json says so ("away": true, set by tools/log_day.py --away yes) or, without
    the flag, when anything logged for that date (the day's note, a lift's label and notes, a tape note) matches
    TRAVEL below. The trip still going on is the run of away days at the very end of the log: it is history as
    soon as one day at home has been logged after it. A day in that run is published the day it is logged, with
    all its numbers and its note, less the sentences that mention travel (calm() below), under the day type the
    rest of the note gives; a lift or a tape measurement on it loses the same sentences and nothing else, and so
    does one dated after the last tallied day while a trip is on. On the last day of the log a note, lift note,
    tape note or milestone that mentions travel is treated the same way whatever the flag says, and so is a
    milestone dated in the future. Once a day at home follows, everything is published as it was written.
    What this cannot do: tell a trip that is over from one that is planned (a note must never announce travel
    ahead), or read a place name (keep anything that places him in the sentence that says he is away).
"""
import csv, datetime as dt, io, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent          # claudebod/
DATA = ROOT / "data"
OUT = ROOT.parent / "deploy" / "claudebod"

START = dt.date(2026, 9, 14)       # Day 1
P2_START = dt.date(2027, 1, 2)     # first day of data/p2.json
P1_CLOSE = dt.date(2026, 12, 31)   # Phase 1's last day (Alex, Dec 17). data/p1.json runs one day past it, to the Jan 1
                                   # weigh-in: that morning is Phase 1's final number, judged against p1[-1] (goal1)
P2_OPEN = dt.date(2027, 1, 1)      # Phase 2's first day, the day the page counts down to
P2_REPLAN = dt.date(2026, 12, 18)  # the re-planning session that drew data/p2.json. The page draws the drop from
                                   # the Phase 1 line's end to p2[0] dotted, at New Year (Alex, Dec 18)
HEIGHT_IN = 70
PEAK = ["2025-11-01", 227.0]

warnings = []


def warn(msg):
    warnings.append(msg)


def load(name):
    return json.loads((DATA / name).read_text())


def load_redact():
    """The private half of the privacy boundary: data/redact.json, which is never published.
         {"rules": [["a pattern (a regular expression)", "what the public reads instead"], ...],
          "words": ["a word that must never reach the public files", ...]}
    A missing file stops the build: it must never run with the rules silently switched off."""
    f = DATA / "redact.json"
    if not f.exists():
        sys.exit('refusing to build: %s is missing. It holds the redaction rules; an empty one is {"rules": [], "words": []}' % f)
    r = json.loads(f.read_text())
    return [(pat, rep) for pat, rep in r["rules"]], [w.lower() for w in r["words"]]


REDACT, PRIVATE_WORDS = load_redact()   # (pattern, public replacement) applied to day notes, in order · words that stop the build

# ---- travel (see WHAT IS PUBLIC above). Generic words only: place names cannot be listed, which is why the flag exists.
TRAVEL = re.compile(r"\broad[- ]?(?:day|trip)s?\b|\bon the road\b|\btravel(?:l?ing|l?ed|s)?\b|\btrips?\b|\bflights?\b|\bflew\b|\bflying\b"
                    r"|\bairports?\b|\bhotels?\b|\bmotels?\b|\bairbnb\b|\bvacation\b|\bout of town\b|\baway from home\b|\blayover\b", re.I)
HOME_DAYS = 1            # a trip is history as soon as one day at home has been logged after it
SUB_GRADES = re.compile(r"deficit [A-F][+−-]?(?: vs break-even)?, protein (?:[A-F][+−-]?|n/a)")   # the grade detail a held-back day may keep


def calm(text):
    """A note without the sentences that mention travel: what a day of a trip still going on says in public.
    Everything else in it stays, the food first of all."""
    parts = re.split(r"(?<=[.!?])\s+", (text or "").strip())
    return " ".join(x for x in parts if x and not TRAVEL.search(x))


def trip_hold(days, lifts, tape):
    """Which dates belong to a trip still going on. Returns (held, edge, quiet): those dates (the run of away days
    at the end of the log), the first of the last HOME_DAYS days of the log, and quiet(date, *texts): must free
    text with this date go through calm() for now?"""
    said = {}                                 # date → every free text logged for it
    for r in days:
        said.setdefault(r["date"], []).extend([r.get("note") or "", r.get("say") or ""])
    for s in lifts:
        said.setdefault(s["date"], []).extend([s.get("session") or "", s.get("note") or ""] + [str(x) for mv in s["moves"] for x in mv])
    for t in tape:
        said.setdefault(t["date"], []).append(t.get("note") or "")
    flag = {r["date"]: bool(r["away"]) for r in days if r.get("away") is not None}

    def away(date):                           # the coaching chat's flag decides when it is there; otherwise the words do
        return flag[date] if date in flag else bool(TRAVEL.search(" ".join(said.get(date, []))))

    held, home = set(), 0
    for r in reversed(days):                  # back from the end of the log, until HOME_DAYS day(s) at home
        if away(r["date"]):
            held.add(r["date"])
            home = 0
        else:
            home += 1
            if home >= HOME_DAYS:
                break
    last = days[-1]["date"]
    edge = iso(dt.date.fromisoformat(last) - dt.timedelta(days=HOME_DAYS - 1))

    def quiet(date, *texts):
        return (date in held or (bool(held) and date > last)
                or (date >= edge and any(TRAVEL.search(t or "") for t in texts)))
    return held, edge, quiet


def neutral_session(label):
    """A session's label, unless it could say where he is (anything but "Lift A", "Lift B", ...)."""
    return label if re.fullmatch(r"Lift [A-Z]", label or "") else "Lift"


def iso(d):
    return d.isoformat()


def navy_bf(waist, neck):
    import math
    return round(86.010 * math.log10(waist - neck) - 70.041 * math.log10(HEIGHT_IN) + 36.76, 1)


# ---------------------------------------------------------------- day notes → fields
def parse_grade(note):
    m = re.match(r"Grade ([A-F][+−-]?)\s*\(([^)]*)\)\s*·\s*", note)
    if m:
        return m.group(1).replace("-", "−"), m.group(2), note[m.end():]
    m = re.match(r"Grade ([A-F][+−-]?)\s*·\s*", note)
    if m:
        return m.group(1).replace("-", "−"), "", note[m.end():]
    m = re.match(r"Not graded \(([^)]*)\)\s*·\s*", note)
    if m:
        return None, "not graded", note[m.end():]
    return None, "", note


def parse_steps(note):
    m = re.search(r"(\d{1,2},\d{3})\s*steps", note)
    if m:
        return int(m.group(1).replace(",", ""))
    m = re.search(r"(\d+(?:\.\d)?)k\s*steps", note)
    if m:
        return int(round(float(m.group(1)) * 1000))
    m = re.search(r"\b(\d{3,5})\s*steps", note)
    if m:
        return int(m.group(1))
    return None


def parse_kj(note):
    m = re.search(r"(\d{2,3})\s*kJ", note)
    return int(m.group(1)) if m else None


def day_kind(note, session, kj, steps):
    low = note.lower()
    if session:
        return session
    if "medical" in low:
        return "Medical"
    if kj or re.search(r"peloton \d+ \+ walk", low):
        return "Ride + walk"
    if "sick" in low:
        return "Rest (sick)"
    if re.match(r"(halloween|thanksgiving|christmas|new year)", low):
        return "Holiday"
    if "road day" in low or low.startswith("travel"):
        return "Road day"
    if "open day" in low or "open night" in low:
        return "Open day"
    if "walk" in low or (steps or 0) >= 8000:
        return "Walk"
    return "Rest"


def public_note(note):
    for pat, rep in REDACT:
        note = re.sub(pat, rep, note)
    return note


# ---------------------------------------------------------------- build
def build():
    act = sorted((d, float(w)) for d, w in load("act.json"))
    days = sorted(load("days.json"), key=lambda r: r["date"])
    lifts = sorted(load("lifts.json"), key=lambda r: r["date"])
    tape = sorted(load("tape.json"), key=lambda r: r["date"])
    bf = load("bf-weekly.json")
    miles = sorted((r for r in load("milestones.json") if not r.get("minor")), key=lambda r: r["date"])   # "minor": kept on file, not on the page
    p1, p2 = load("p1.json"), load("p2.json")
    mfp = [(d, float(w)) for d, w in load("history-mfp.json")]
    hs = [(r[0], float(r[1])) for r in load("history-happyscale.json")]

    for d, _ in act:
        dt.date.fromisoformat(d)
    if len({d for d, _ in act}) != len(act):
        sys.exit("act.json has a duplicate date")
    if len({r["date"] for r in days}) != len(days):
        sys.exit("days.json has a duplicate date")

    # ---- which days, and which notes, wait until a trip is history (see WHAT IS PUBLIC above)
    held, edge, quiet = trip_hold(days, lifts, tape)
    withheld = {"days": [], "lifts": 0, "tape": 0, "milestones": 0}
    n_miles = len(miles)
    # milestones are the page's own words, not that day's log: only one that mentions travel waits (a future date is past the edge too)
    miles = [m for m in miles if not ((m["date"] in held or m["date"] >= edge) and TRAVEL.search(m.get("title", "") + " " + m.get("text", "")))]
    withheld["milestones"] = n_miles - len(miles)

    def line(date):  # the plan line for a date, or None
        i = (date - START).days
        if 0 <= i < len(p1):
            return p1[i]
        j = (date - P2_START).days
        if 0 <= j < len(p2):
            return p2[j]
        return None

    # ---- weight log
    weights = []
    w_by = dict(act)
    for d, w in act:
        date = dt.date.fromisoformat(d)
        win = [w_by[iso(date - dt.timedelta(days=k))] for k in range(7) if iso(date - dt.timedelta(days=k)) in w_by]
        avg7 = round(sum(win) / len(win), 2) if len(win) >= 4 else None
        ln = line(date)
        weights.append({"date": d, "n": (date - START).days + 1, "lb": w, "line": ln,
                        "vs": round(w - ln, 1) if ln is not None else None, "avg7": avg7})

    # ---- food log (+ what each day's note says about movement)
    sess_by = {}
    for s in lifts:
        dt.date.fromisoformat(s["date"])
        if s["date"] in sess_by:
            sys.exit("lifts.json has two sessions on %s — merge them" % s["date"])
        sess_by[s["date"]] = s
    food = []
    full_note = {}                            # every day's public note, held-back days included: the counts the story quotes use these
    for r in days:
        date = dt.date.fromisoformat(r["date"])
        note = r.get("note") or ""
        grade, sub, text = parse_grade(note)
        hold = quiet(r["date"], note, r.get("say"))
        shown = calm(text) if hold else text  # a day of a trip still going on: the note less its travel sentences
        if hold:
            if shown != text or TRAVEL.search(r.get("say") or ""):
                withheld["days"].append(r["date"])
            if sub and sub != "not graded" and not SUB_GRADES.fullmatch(sub):
                sub = ""                      # the grade's detail is free text: such a day keeps only the usual two sub-grades
        full_note[r["date"]] = public_note(text)
        if r.get("grade"):
            grade = r["grade"]
        steps = r.get("steps") if r.get("steps") is not None else parse_steps(note)
        kj = r.get("kj") if r.get("kj") is not None else parse_kj(note)
        session = sess_by.get(r["date"], {}).get("session")
        if session and hold and TRAVEL.search(session):
            session = neutral_session(session)
        if re.search(r"Lift [ABC]\b(?! (skipped|moved to))", note) and not session and not re.search(r"Lift [ABC] (skipped|moved to)", note):
            warn("%s: the note describes a lift but lifts.json has no session — add it with tools/log_lift.py" % r["date"])
        food.append({
            "date": r["date"], "n": (date - START).days + 1,
            "intake": r["intake"], "protein": r.get("protein"), "burn": r.get("burn"), "base": r.get("base"),
            "deficit": r.get("deficit"), "plan": r.get("plan"),
            "grade": grade, "sub": sub, "steps": steps, "kj": kj,
            "kind": day_kind(shown, session, kj, steps),
            "assumed": bool(r.get("assumed")), "note": public_note(shown),
        })
        if r.get("say") and not (hold and TRAVEL.search(r["say"])):   # the coach's sentence for the Today card (optional, tools/log_day.py --say)
            food[-1]["say"] = public_note(r["say"])
    for s in lifts:
        if s["date"] not in {r["date"] for r in days} and s["date"] <= days[-1]["date"]:
            warn("%s: lifts.json has a session on a day with no tally in days.json" % s["date"])

    # ---- exercise log
    def load_lb(x):  # "92.5" → 92.5 · "40s" → 40 · "BW+10" → 10 · "BW" → 0
        x = x.strip()
        m = re.match(r"^(\d+(?:\.\d+)?)s?$", x)
        if m:
            return float(m.group(1))
        m = re.match(r"^BW\s*\+\s*(\d+(?:\.\d+)?)$", x)
        if m:
            return float(m.group(1))
        if x == "BW":
            return 0.0
        return None
    ex = []
    for s in lifts:
        date = dt.date.fromisoformat(s["date"])
        moves, cut = [], 0
        for mv in s["moves"]:
            name, ld, reps, mnote = (list(mv) + ["", "", ""])[:4]
            if mnote and quiet(s["date"], mnote) and calm(mnote) != mnote:
                mnote, cut = calm(mnote), cut + 1
            if quiet(s["date"], name, ld):    # a held session's movements lose any travel word ("Hotel DB press")
                name, ld = [re.sub(r"\s{2,}", " ", TRAVEL.sub("", x)).strip() for x in (name, ld)]
                name = name or "Exercise"
            moves.append({"m": name, "load": ld, "lb": load_lb(ld), "reps": reps, "note": mnote})
        snote, label = s.get("note", ""), s["session"]
        if snote and quiet(s["date"], snote) and calm(snote) != snote:
            snote, cut = calm(snote), cut + 1
        if TRAVEL.search(label) and quiet(s["date"], label):   # only a label that says so, and only while the trip is on
            label = neutral_session(label)
        withheld["lifts"] += 1 if cut else 0
        ex.append({"date": s["date"], "n": (date - START).days + 1, "session": label, "moves": moves, "note": snote})

    # ---- tape
    tp = []
    for t in tape:
        w = w_by.get(t["date"])
        tnote = t.get("note", "")
        if tnote and quiet(t["date"], tnote) and calm(tnote) != tnote:
            tnote, withheld["tape"] = calm(tnote), withheld["tape"] + 1
        tp.append({"date": t["date"], "waist": t["waist"], "neck": t["neck"], "bf": navy_bf(t["waist"], t["neck"]), "lb": w, "note": tnote})

    # ---- the home-scale readings (MyFitnessPal + Happy Scale). The gap statistics are counted on these only.
    hist = {}
    for d, w in mfp + hs:
        hist.setdefault(d, w)
    hist_rows = sorted(hist.items())
    # ---- further back: clinic weights from 2011 (date and weight only; afternoon and clothed, so they read a
    #      little over a morning weigh-in), and the monthly-median trend through every source. A home reading on
    #      the same date wins. third value of a trend knot: 1 = the span after it is interpolated across a gap.
    src = {d: "MyFitnessPal" for d, _ in mfp}
    src.update({r[0]: "Happy Scale" for r in load("history-happyscale.json")})
    clinic = [[d, round(float(w), 1)] for d, w in load("history-clinic.json") if d not in hist and d < iso(START)]
    trend = [[k[0], round(float(k[1]), 1), int(k[2])] for k in load("history-trend.json")]
    past_rows = sorted([[d, w, src[d]] for d, w in hist_rows if d < iso(START)] + [[d, w, "Clinic"] for d, w in clinic])
    allr = hist_rows + [(d, w) for d, w in act if d not in hist]
    allr.sort()
    gaps = []
    for (d0, w0), (d1, w1) in zip(allr, allr[1:]):
        n = (dt.date.fromisoformat(d1) - dt.date.fromisoformat(d0)).days
        if n >= 60:
            gaps.append({"from": d0, "to": d1, "days": n, "lb0": w0, "lb1": w1, "delta": round(w1 - w0, 1)})
    latest = weights[-1]

    # ---- body fat day by day, past the last row of the coaching table. The line is the ledger's: fat at that row
    #      minus the logged deficits since, a pound for every 3,500 kcal, over the seven-day average weight. A tape
    #      taken since does not move the line onto itself (until 2026-12-08 it did, and one reading half an inch
    #      off bent the line and its margin by 1.7 points in three days). One tape is good to about TAPE_SD points,
    #      and the ledger's rate to about LEDGER_SD of itself, so every tape since the table gets a vote on the
    #      rate, weighted by how far the ledger had moved by then: least squares, with the ledger's own rate as the
    #      prior. The line stays smooth, starts where the table ends, and the tapes stand round it as readings.
    TAPE_SD, LEDGER_SD = 1.7, 0.15
    avg_by = {w["date"]: (w["avg7"] if w["avg7"] is not None else w["lb"]) for w in weights}
    def_by = {r["date"]: (r["deficit"] or 0) for r in food}
    bf_daily, bf_rate = [], None
    if bf["actual"]:
        row = bf["actual"][-1]
        gone, burned, day = {}, 0.0, dt.date.fromisoformat(row[0])
        while iso(day) <= latest["date"]:                      # pounds of fat the ledger says had gone by each morning
            gone[iso(day)] = burned / 3500
            burned += def_by.get(iso(day), 0)
            day += dt.timedelta(days=1)
        num = den = 1 / LEDGER_SD ** 2
        for t in tp:
            if t["date"] > row[0] and t["date"] in avg_by and t["date"] in gone:
                w = avg_by[t["date"]]
                sd, x, y = TAPE_SD / 100 * w, gone[t["date"]], row[2] - t["bf"] / 100 * w
                num += x * y / sd ** 2
                den += x * x / sd ** 2
        bf_rate = num / den
        for k in sorted(gone):
            if k > row[0] and k in avg_by:
                fat = row[2] - bf_rate * gone[k]
                bf_daily.append([k, round(avg_by[k], 1), round(fat, 1), round(fat / avg_by[k] * 100, 1)])

    prior = [(d, w) for d, w in allr if d < latest["date"] and w <= latest["lb"] and d < iso(START)]
    lowest_since = prior[-1][0] if prior else None

    # ---- summary numbers the story quotes
    tallied = [r for r in food]
    reported = [r for r in food if not r["assumed"]]
    prot = [r["protein"] for r in reported if r["protein"] is not None]
    stepd = [r["steps"] for r in food if r["steps"] is not None]
    block = [w for w in weights if w["n"] >= 1]
    logged_dates = {w["date"] for w in block}
    span = (dt.date.fromisoformat(latest["date"]) - START).days + 1
    missed = [iso(START + dt.timedelta(days=k)) for k in range(span) if iso(START + dt.timedelta(days=k)) not in logged_dates]
    kitkat = sum(1 for r in reported if re.search(r"kit kat", full_note[r["date"]], re.I))
    fairlife = 0.0
    for r in reported:
        for m in re.finditer(r"(?:(\d+(?:\.\d)?)\s+)?Fairlife", full_note[r["date"]]):
            fairlife += float(m.group(1)) if m.group(1) else 1.0
    pizza = sum(1 for r in reported if re.search(r"pizza", full_note[r["date"]], re.I))
    grades = {}
    for r in food:
        if r["grade"]:
            grades[r["grade"][0]] = grades.get(r["grade"][0], 0) + 1
    pulls = [(s["date"], mv) for s in ex for mv in s["moves"] if mv["m"] == "Pull-up"]
    stats = {
        "day": latest["n"], "latest": latest["lb"], "latestDate": latest["date"],
        "lost": round(216.0 - latest["lb"], 1), "fromPeak": round(PEAK[1] - latest["lb"], 1),
        "low": min(w["lb"] for w in block), "logged": len(block), "span": span, "missed": missed,
        "lowestSince": lowest_since,
        "tallied": len(tallied), "reported": len(reported),
        "deficit": sum(r["deficit"] or 0 for r in tallied), "planned": sum(r["plan"] or 0 for r in tallied),
        "avgIntake": round(sum(r["intake"] for r in reported) / len(reported)),
        "avgProtein": round(sum(prot) / len(prot)), "proteinDays": sum(1 for p in prot if p >= 165), "proteinN": len(prot),
        "avgSteps": round(sum(stepd) / len(stepd)), "stepDays": len(stepd), "totalSteps": sum(stepd), "maxSteps": max(stepd),
        "sessions": len(ex), "kitkatDays": kitkat, "fairlife": round(fairlife), "pizzaDays": pizza, "grades": grades,
        "gaps": len(gaps), "gapsHeavier": sum(1 for g in gaps if g["delta"] > 0), "gapsSum": round(sum(g["delta"] for g in gaps), 1),
        "historyN": sum(1 for d, _ in hist_rows if d < iso(START)), "pullups": len(pulls),
    }

    blob = {
        "built": None,   # stamped below; kept from the last build when nothing else changed, so a rebuild is a no-op
        "meta": {"start": iso(START), "p1End": iso(START + dt.timedelta(days=len(p1) - 1)), "p2Start": iso(P2_START),
                 "p2Low": iso(P2_START + dt.timedelta(days=p2.index(min(p2)))), "end": iso(P2_START + dt.timedelta(days=len(p2) - 1)),
                 "startLb": 216.0, "goal1": p1[-1], "goal2": min(p2), "goal3": p2[-1], "heightIn": HEIGHT_IN, "peak": PEAK,
                 "reanchor": 64, "p1Close": iso(P1_CLOSE), "p2Open": iso(P2_OPEN), "p2Replan": iso(P2_REPLAN)},
        "plan": {"p1": p1, "p2": p2},
        "weights": weights, "days": food, "lifts": ex, "tape": tp, "bf": bf, "milestones": miles,
        "history": [[d, w] for d, w in hist_rows], "gaps": gaps, "stats": stats,
        "past": {"clinic": clinic, "trend": trend}, "bfDaily": bf_daily,
    }
    head = "/* generated by claudebod/tools/build_site.py — do not edit by hand */\nwindow.CLAUDEBOD="
    def render(stamp):
        blob["built"] = stamp
        return json.dumps(blob, ensure_ascii=False, separators=(",", ":"))
    old = (OUT / "data.js").read_text() if (OUT / "data.js").exists() else ""
    was = re.search(r'"built":"([^"]+)"', old)
    text = render(was.group(1)) if was else ""
    unchanged = bool(was) and head + text + ";\n" == old
    if not unchanged:
        text = render(dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    low = text.lower()
    leaked = [w for w in PRIVATE_WORDS if w in low]
    if leaked:
        sys.exit("refusing to publish: private word(s) %s reached the public data — add a REDACT rule" % leaked)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "data").mkdir(exist_ok=True)
    (OUT / "data.js").write_text(head + text + ";\n")

    def write_csv(name, header, rows):
        buf = io.StringIO()
        w = csv.writer(buf, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)
        (OUT / "data" / name).write_text(buf.getvalue())

    write_csv("weight-log.csv", ["date", "day", "weight_lb", "plan_line_lb", "vs_line_lb", "avg_7day_lb"],
              [[w["date"], w["n"], w["lb"], w["line"], w["vs"], w["avg7"]] for w in weights])
    write_csv("food-log.csv", ["date", "day", "intake_kcal", "protein_g", "activity_burn_kcal", "maintenance_kcal", "deficit_kcal",
                               "planned_deficit_kcal", "grade", "steps", "day_type", "assumed", "note"],
              [[r["date"], r["n"], r["intake"], r["protein"], r["burn"], r["base"], r["deficit"], r["plan"], r["grade"] or "",
                r["steps"] if r["steps"] is not None else "", r["kind"], "yes" if r["assumed"] else "", r["note"]] for r in food])
    write_csv("exercise-log.csv", ["date", "day", "session", "movement", "load", "sets_x_reps", "note"],
              [[s["date"], s["n"], s["session"], mv["m"], mv["load"], mv["reps"], mv["note"]] for s in ex for mv in s["moves"]])
    write_csv("history.csv", ["date", "weight_lb", "source"], past_rows)
    (OUT / "data" / "claudebod-data.json").write_text(json.dumps(
        {"built": blob["built"], "weight_log": weights, "food_log": food, "exercise_log": ex, "tape": tp,
         "history": [{"date": d, "lb": w, "source": sname} for d, w, sname in past_rows]}, ensure_ascii=False, indent=1) + "\n")

    print("%s deploy/claudebod/data.js (%d KB) · %d weigh-ins through %s · %d days tallied through %s · %d lift sessions"
          % ("unchanged" if unchanged else "built", len(text) // 1024, len(weights), latest["date"], len(food), food[-1]["date"], len(ex)))
    print("latest %.1f lb · day %d · %.1f down · %d of %d mornings logged%s"
          % (latest["lb"], latest["n"], stats["lost"], stats["logged"], span, (" · MISSED " + ", ".join(missed)) if missed else ""))
    if withheld["days"] or withheld["lifts"] or withheld["tape"] or withheld["milestones"]:
        print("a trip still going on: travel sentences left out of %d day(s)%s, %d lift note(s), %d tape note(s), %d milestone(s) waiting; all of it is published once a day at home is logged"
              % (len(withheld["days"]), (" (" + ", ".join(withheld["days"]) + ")") if withheld["days"] else "",
                 withheld["lifts"], withheld["tape"], withheld["milestones"]))
    for w in warnings:
        print("WARNING:", w)
    return blob


if __name__ == "__main__":
    b = build()
    if "--stats" in sys.argv:
        print(json.dumps(b["stats"], indent=1))
        print(json.dumps(b["gaps"], indent=1))
