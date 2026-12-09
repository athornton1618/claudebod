#!/usr/bin/env python3
"""Build the page's data from the log. The only bridge between the two.

    python3 tools/build.py           read profile.json, plan.json and data/, write site/data.js and the downloads
    python3 tools/build.py --demo    the same page with made-up data, to see what a full one looks like
                                     (nothing in data/ is read or changed; run it without --demo to go back)
    python3 tools/build.py --check   every check, nothing written

What it reads
    profile.json         who the page is about and how their figure is drawn
    plan.json            the goal, the ground rules, what is tracked (metrics) and the phases
    data/days.json       { "2027-01-12": { "weight": 198.2, "steps": 9100, "note": "...", "grade": "B" }, ... }
    data/workouts.json   [ { "date": "2027-01-12", "name": "Lift A", "note": "",
                             "moves": [ { "move": "Squat", "load": "135 lb", "reps": "3x5", "note": "" } ] }, ... ]
    data/private.json    { "words": [...], "rules": [[pattern, replacement], ...] }   the privacy gate, see below

What it writes (all generated: never edit these by hand)
    site/data.js             window.BOD = {...}; everything the page draws
    site/data/days.csv       one row a day
    site/data/workouts.csv   one row a movement
    site/data/log.json       the same, as JSON

The privacy gate. Notes are shown on the page nearly word for word. "rules" are regular expressions applied to
every note on the way out, and if any of "words" is still in the output the build refuses to write anything. The
log itself is never changed: it stays the full record.

It stops with a plain message on anything it cannot make sense of (a date that is not a date, a number that is
not a number, a phase that names a metric nobody defined) and warns about what merely looks odd.
"""
import csv, datetime, json, os, random, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENES = ["scale", "walk", "meal", "lift", "sleep", "notes", "wave"]   # the robot-alone pictures in site/pixel.js
RESERVED = {"note", "grade", "date", "day"}
warnings = []


def die(msg):
    sys.exit("build.py: " + msg)


def warn(msg):
    warnings.append(msg)


def load(path, default):
    full = os.path.join(ROOT, path)
    if not os.path.exists(full):
        return default
    try:
        with open(full, encoding="utf-8") as f:
            return json.load(f)
    except ValueError as e:
        die("%s is not valid JSON (%s)" % (path, e))


def day(s, where):
    try:
        return datetime.date.fromisoformat(str(s))
    except ValueError:
        die("%s: %r is not a date (use YYYY-MM-DD)" % (where, s))


def number(v, where):
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        die("%s: %r is not a number" % (where, v))
    return v


def check_plan(plan):
    """Fill in the defaults and stop on anything that does not hold together."""
    metrics, keys = [], set()
    for i, m in enumerate(plan.get("metrics") or []):
        key = str(m.get("key", ""))
        if not re.fullmatch(r"[a-z][a-z0-9_]*", key) or key in RESERVED:
            die("plan.json: metric %d needs a key in lower case (letters, digits, _), and not one of %s" % (i + 1, sorted(RESERVED)))
        if key in keys:
            die("plan.json: two metrics are called %r" % key)
        keys.add(key)
        kind = m.get("kind", "level")
        if kind not in ("level", "total"):
            die('plan.json: metric %r: "kind" is "level" (a reading, like weight) or "total" (a day\'s total, like steps)' % key)
        better = m.get("better", "none")
        if better not in ("down", "up", "none"):
            die('plan.json: metric %r: "better" is "down", "up" or "none"' % key)
        picture = m.get("picture", "notes")
        if picture not in SCENES:
            die("plan.json: metric %r: there is no picture called %r (there are: %s)" % (key, picture, ", ".join(SCENES)))
        out = {"key": key, "label": str(m.get("label") or key.capitalize()), "unit": str(m.get("unit", "")),
               "decimals": int(m.get("decimals", 1 if kind == "level" else 0)), "kind": kind, "better": better, "picture": picture}
        for bound in ("floor", "cap"):
            if m.get(bound) is not None:
                out[bound] = number(m[bound], "plan.json: metric %r: %s" % (key, bound))
        if m.get("headline"):
            out["headline"] = True
        metrics.append(out)
    heads = [m for m in metrics if m.get("headline")]
    if len(heads) > 1:
        die("plan.json: only one metric can be the headline (%s all say they are)" % ", ".join(m["key"] for m in heads))
    if metrics and not heads:
        metrics[0]["headline"] = True

    phases, last_end = [], None
    for i, p in enumerate(plan.get("phases") or []):
        where = "plan.json: phase %d" % (i + 1)
        a, b = day(p.get("start"), where + " start"), day(p.get("end"), where + " end")
        if b < a:
            die(where + " ends before it starts")
        if last_end and a <= last_end:
            warn("phase %d starts before the one before it has ended" % (i + 1))
        last_end = b
        out = {"name": str(p.get("name") or "Phase %d" % (i + 1)), "job": str(p.get("job", "")), "start": a.isoformat(), "end": b.isoformat()}
        if p.get("metric"):
            if p["metric"] not in keys:
                die("%s names a metric nobody defined: %r" % (where, p["metric"]))
            out["metric"] = p["metric"]
            out["from"] = number(p.get("from"), where + " from")
            out["to"] = number(p.get("to"), where + " to")
        phases.append(out)
    return {"goal": str(plan.get("goal", "")), "rules": [str(r) for r in plan.get("rules") or []], "metrics": metrics, "phases": phases}


def check_days(days, plan):
    keys = {m["key"] for m in plan["metrics"]}
    out = []
    for d in sorted(days):
        when, row = day(d, "data/days.json"), days[d]
        if not isinstance(row, dict):
            die("data/days.json: %s should hold { ... }" % d)
        vals = {}
        for k, v in row.items():
            if k in RESERVED:
                continue
            if k not in keys:
                warn("%s has %r, which is not a metric in plan.json (left out)" % (d, k))
                continue
            vals[k] = number(v, "data/days.json: %s %s" % (d, k))
        entry = {"d": when.isoformat(), "v": vals}
        if row.get("note"):
            entry["note"] = str(row["note"])
        if row.get("grade"):
            entry["grade"] = str(row["grade"])
        if when > datetime.date.today() + datetime.timedelta(days=1):
            warn("%s is in the future" % d)
        out.append(entry)
    return out


def check_workouts(workouts):
    out = []
    for i, w in enumerate(workouts):
        when = day(w.get("date"), "data/workouts.json: session %d" % (i + 1))
        moves = [{"move": str(m.get("move", "")), "load": str(m.get("load", "")), "reps": str(m.get("reps", "")), "note": str(m.get("note", ""))}
                 for m in w.get("moves") or []]
        if not moves:
            warn("the session on %s has no movements" % when)
        out.append({"d": when.isoformat(), "name": str(w.get("name") or "Session"), "note": str(w.get("note", "")), "moves": moves})
    return sorted(out, key=lambda w: w["d"])


def gate(bod, private):
    """Rewrite the notes by the rules, then refuse if a private word is anywhere in what would be written."""
    rules = private.get("rules") or []

    def clean(s):
        for pattern, replacement in rules:
            s = re.sub(pattern, replacement, s, flags=re.I)
        return s

    for d in bod["days"]:
        if "note" in d:
            d["note"] = clean(d["note"])
    for w in bod["workouts"]:
        w["note"] = clean(w["note"])
        for m in w["moves"]:
            m["note"] = clean(m["note"])
    text = json.dumps(bod, ensure_ascii=False).lower()
    hit = [w for w in private.get("words") or [] if w.strip() and w.strip().lower() in text]
    if hit:
        die("REFUSED: %d private word(s) would be on the page. Fix the note, or add a rule to data/private.json. Nothing was written." % len(hit))


def demo():
    """Six weeks of a made-up person, ending today, so the page can be seen full before there is a log."""
    rnd, today = random.Random(7), datetime.date.today()
    start = today - datetime.timedelta(days=41)
    profile = {"name": "Sam Sample", "title": "Sam's log", "tagline": "Stairs without the huffing, by summer.", "start": start.isoformat(),
               "avatar": {"hairStyle": "curly", "hair": "#2b2220", "skin": "#c68e68", "top": "#2f9e77", "bottomStyle": "shorts", "beard": "stubble"}}
    plan = {"goal": "I want to take the stairs at work without huffing, and fit the jacket from two years ago.",
            "rules": ["No food is banned", "Three sessions a week, never four", "Sunday is a day off the log"],
            "metrics": [
                {"key": "weight", "label": "Weight", "unit": "lb", "kind": "level", "better": "down", "headline": True, "picture": "scale"},
                {"key": "protein", "label": "Protein", "unit": "g", "kind": "total", "better": "up", "floor": 140, "picture": "meal"},
                {"key": "steps", "label": "Steps", "unit": "", "kind": "total", "better": "up", "floor": 8000, "picture": "walk"},
                {"key": "sleep", "label": "Sleep", "unit": "h", "kind": "total", "decimals": 1, "better": "up", "floor": 7, "picture": "sleep"}],
            "phases": [
                {"name": "The first ten", "job": "Ten pounds off at a pound a week, and the habit of writing it down.",
                 "start": start.isoformat(), "end": (start + datetime.timedelta(days=69)).isoformat(), "metric": "weight", "from": 201, "to": 191},
                {"name": "Hold the line", "job": "Six weeks at the new weight before deciding what is next.",
                 "start": (start + datetime.timedelta(days=70)).isoformat(), "end": (start + datetime.timedelta(days=111)).isoformat()}]}
    days, workouts, w = {}, [], 201.4
    lifts = {"Squat": 95, "Press": 55, "Row": 70, "Deadlift": 135}
    for i in range(42):
        d = start + datetime.timedelta(days=i)
        w += -0.16 + rnd.uniform(-0.7, 0.7) * 0.6
        row = {}
        if d.weekday() != 6:
            protein, steps = int(rnd.gauss(146, 16)), int(rnd.gauss(8900, 2100) / 100) * 100
            row = {"weight": round(w, 1), "protein": protein, "steps": steps, "sleep": round(rnd.gauss(7.1, 0.7), 1)}
            met = (protein >= 140) + (steps >= 8000)
            row["grade"] = "A" if met == 2 else ("B" if met == 1 and min(protein / 140, steps / 8000) > 0.85 else ("C" if met == 1 else "D"))
            if i == 41:
                row = {"weight": round(w, 1)}
            if d.weekday() in (0, 2, 4):
                a = d.weekday() != 2
                names = ["Squat", "Press", "Row"] if a else ["Deadlift", "Press", "Row"]
                for n in names:
                    lifts[n] += 5 if rnd.random() < 0.45 else 0
                workouts.append({"date": d.isoformat(), "name": "Lift A" if a else "Lift B", "note": "",
                                 "moves": [{"move": n, "load": "%d lb" % lifts[n], "reps": "3x5" if n != "Row" else "3x8", "note": ""} for n in names]})
                row["note"] = "%s. %s" % ("Lift A" if a else "Lift B", rnd.choice(["Felt strong.", "Short on sleep, got it done.", "Added weight to the bar.", "Walked home after."]))
            elif rnd.random() < 0.3:
                row["note"] = rnd.choice(["Dinner out, guessed high.", "Long walk at lunch.", "Meal prep for the week.", "Rain. Treadmill."])
            days[d.isoformat()] = row
    return profile, plan, days, workouts


def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", newline="") as f:
        f.write(text)


def main():
    args = set(sys.argv[1:])
    if args - {"--demo", "--check"}:
        sys.exit(__doc__.split("\n\nWhat it reads")[0])
    if "--demo" in args:
        profile, plan, days, workouts = demo()
        private = {}
    else:
        profile, plan = load("profile.json", {}), load("plan.json", {})
        days, workouts = load("data/days.json", {}), load("data/workouts.json", [])
        private = load("data/private.json", {})
    plan = check_plan(plan)
    days, workouts = check_days(days, plan), check_workouts(workouts)

    start = profile.get("start") or (days[0]["d"] if days else "")
    if start:
        day(start, 'profile.json "start"')
        if days and days[0]["d"] < start:
            warn("the log starts on %s, before Day 1 (%s)" % (days[0]["d"], start))
    name = str(profile.get("name", "")).strip()
    bod = {"built": datetime.date.today().isoformat(), "demo": "--demo" in args, "setup": bool(name and plan["metrics"]),
           "profile": {"name": name, "title": str(profile.get("title") or (name + "'s log" if name else "")),
                       "tagline": str(profile.get("tagline", "")), "start": start, "avatar": profile.get("avatar") or {}},
           "plan": plan, "days": days, "workouts": workouts}
    gate(bod, private)

    for w in warnings:
        print("WARNING: " + w)
    if not bod["setup"]:
        print("not set up yet: profile.json needs a name and plan.json needs at least one metric (AGENTS.md, section 3)")
    if "--check" in args:
        print("checks passed, nothing written")
        return

    write("site/data.js", "// Generated by tools/build.py. Do not edit: change the log and build again.\nwindow.BOD = "
          + json.dumps(bod, ensure_ascii=False, separators=(",", ":")) + ";\n")
    keys = [m["key"] for m in plan["metrics"]]
    d1 = datetime.date.fromisoformat(start) if start else None
    rows = [["date", "day"] + keys + ["grade", "note"]]
    for d in days:
        n = (datetime.date.fromisoformat(d["d"]) - d1).days + 1 if d1 else ""
        rows.append([d["d"], n] + [d["v"].get(k, "") for k in keys] + [d.get("grade", ""), d.get("note", "")])
    for path, table in (("site/data/days.csv", rows),
                        ("site/data/workouts.csv", [["date", "session", "movement", "load", "reps", "note"]] +
                         [[w["d"], w["name"], m["move"], m["load"], m["reps"], m["note"]] for w in workouts for m in w["moves"]])):
        full = os.path.join(ROOT, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8", newline="") as f:
            csv.writer(f).writerows(table)
    write("site/data/log.json", json.dumps({k: bod[k] for k in ("built", "plan", "days", "workouts")}, ensure_ascii=False, indent=1) + "\n")

    head = next((m for m in plan["metrics"] if m.get("headline")), None)
    line = "built site/data.js: %d day(s) logged, %d session(s)" % (len(days), len(workouts))
    if days:
        line += ", latest %s" % days[-1]["d"]
        last = next((d for d in reversed(days) if head and head["key"] in d["v"]), None)
        if last:
            line += ", %s %s %s" % (head["label"].lower(), last["v"][head["key"]], head["unit"])
    print(line.strip() + (" (MADE-UP DATA: run without --demo for the real log)" if bod["demo"] else ""))


if __name__ == "__main__":
    main()
