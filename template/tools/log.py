#!/usr/bin/env python3
"""Write the day's numbers into the log, then rebuild the page.

    python3 tools/log.py 2027-01-12 weight=198.2 steps=9100 protein=150 --note "Lift A. Felt strong." --grade B
    python3 tools/log.py today weight=198.2
    python3 tools/log.py yesterday steps=9100 --note "Long walk at lunch."

    python3 tools/log.py workout 2027-01-12 "Lift A" "Squat|135 lb|3x5" "Press|65 lb|3x5|last rep slow" --note "..."
            one argument per movement: movement|load|reps|note (the last two may be left off).
            A session with the same date and name replaces the one that was there.

    python3 tools/log.py show [DATE]             what is stored for a day (the last one logged, if no date)
    python3 tools/log.py remove DATE [key ...]   forget a day, or only some of its numbers
    python3 tools/log.py remove-workout DATE ["name"]

A number can only be logged for a metric that plan.json defines: add the metric there first. Logging the same day
again changes only what you name, so a weigh-in in the morning and the steps at night are two calls.
`--note ""` clears a note. Add --no-build to skip the rebuild.

Dates are YYYY-MM-DD, or the words today and yesterday.
"""
import datetime, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAYS, WORKOUTS, PLAN = "data/days.json", "data/workouts.json", "plan.json"


def die(msg):
    sys.exit("log.py: " + msg)


def read(path, default):
    full = os.path.join(ROOT, path)
    if not os.path.exists(full):
        return default
    try:
        with open(full, encoding="utf-8") as f:
            return json.load(f)
    except ValueError as e:
        die("%s is not valid JSON (%s)" % (path, e))


def save(path, data):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    tmp = full + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=isinstance(data, dict))
        f.write("\n")
    os.replace(tmp, full)


def date(word):
    today = datetime.date.today()
    if word == "today":
        return today.isoformat()
    if word == "yesterday":
        return (today - datetime.timedelta(days=1)).isoformat()
    try:
        return datetime.date.fromisoformat(word).isoformat()
    except ValueError:
        die("%r is not a date (use YYYY-MM-DD, today or yesterday)" % word)


def options(args, names):
    """Pull --name value pairs out of args; returns (the rest, {name: value})."""
    rest, got, i = [], {}, 0
    while i < len(args):
        a = args[i]
        if a == "--no-build":
            got["no-build"] = True
        elif a.startswith("--") and a[2:] in names:
            if i + 1 >= len(args):
                die("%s needs a value" % a)
            got[a[2:]] = args[i + 1]
            i += 1
        elif a.startswith("--"):
            die("unknown option %s" % a)
        else:
            rest.append(a)
        i += 1
    return rest, got


def build(skip):
    if not skip:
        subprocess.call([sys.executable, os.path.join(ROOT, "tools", "build.py")])


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        sys.exit(__doc__)
    cmd = args[0]

    if cmd == "show":
        days = read(DAYS, {})
        if not days:
            print("nothing logged yet")
            return
        d = date(args[1]) if len(args) > 1 else max(days)
        print(d, json.dumps(days.get(d, {}), ensure_ascii=False))
        for w in read(WORKOUTS, []):
            if w.get("date") == d:
                print(d, json.dumps(w, ensure_ascii=False))
        return

    if cmd == "workout":
        rest, got = options(args[1:], {"note"})
        if len(rest) < 3:
            die('a session needs a date, a name and at least one movement: workout 2027-01-12 "Lift A" "Squat|135 lb|3x5"')
        d, name, moves = date(rest[0]), rest[1], []
        for m in rest[2:]:
            parts = [p.strip() for p in m.split("|")] + ["", "", ""]
            if not parts[0]:
                die("%r has no movement name" % m)
            moves.append({"move": parts[0], "load": parts[1], "reps": parts[2], "note": parts[3]})
        workouts = [w for w in read(WORKOUTS, []) if not (w.get("date") == d and w.get("name") == name)]
        workouts.append({"date": d, "name": name, "note": got.get("note", ""), "moves": moves})
        workouts.sort(key=lambda w: (w.get("date", ""), w.get("name", "")))
        save(WORKOUTS, workouts)
        print("logged %s on %s: %d movement(s)" % (name, d, len(moves)))
        return build(got.get("no-build"))

    if cmd == "remove-workout":
        if len(args) < 2:
            die("remove-workout needs a date")
        d, name = date(args[1]), (args[2] if len(args) > 2 else None)
        before = read(WORKOUTS, [])
        after = [w for w in before if not (w.get("date") == d and (name is None or w.get("name") == name))]
        save(WORKOUTS, after)
        print("removed %d session(s) on %s" % (len(before) - len(after), d))
        return build(False)

    if cmd == "remove":
        if len(args) < 2:
            die("remove needs a date")
        d, days = date(args[1]), read(DAYS, {})
        if d not in days:
            die("nothing is logged for %s" % d)
        if len(args) > 2:
            for k in args[2:]:
                days[d].pop(k, None)
            if not days[d]:
                del days[d]
        else:
            del days[d]
        save(DAYS, days)
        print("removed", d, " ".join(args[2:]))
        return build(False)

    # a day's numbers
    rest, got = options(args, {"note", "grade"})
    d = date(rest[0])
    metrics = {m.get("key"): m for m in read(PLAN, {}).get("metrics") or []}
    days = read(DAYS, {})
    row = days.get(d, {})
    for pair in rest[1:]:
        if "=" not in pair:
            die("%r should look like weight=198.2" % pair)
        k, v = pair.split("=", 1)
        if k not in metrics:
            die("%r is not a metric in plan.json (there %s: %s). Add it there first." %
                (k, "is" if len(metrics) == 1 else "are", ", ".join(metrics) or "none yet"))
        try:
            num = float(v.replace(",", ""))
        except ValueError:
            die("%s=%r is not a number" % (k, v))
        row[k] = int(num) if num == int(num) and "." not in v else num
    for k in ("note", "grade"):
        if k in got:
            if got[k]:
                row[k] = got[k]
            else:
                row.pop(k, None)
    if not row:
        die("nothing to log: give at least one number, a --note or a --grade")
    days[d] = row
    save(DAYS, days)
    print("logged", d, json.dumps(row, ensure_ascii=False))
    build(got.get("no-build"))


if __name__ == "__main__":
    main()
