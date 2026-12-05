#!/usr/bin/env python3
"""Add or replace one lifting session in data/lifts.json — the exercise log the Claude Bod page archives.

    python3 tools/log_lift.py 2026-12-04 "Lift B" \\
        "chest 80 3x12" "row 130 3x10" "pull-up BW 4/4/3 neutral grip" "triceps 85 3x12" \\
        --note "Moved from Wednesday."
    python3 tools/log_lift.py 2026-12-04 --show
    python3 tools/log_lift.py 2026-12-04 --delete

Each movement is one argument:  <movement> <load> [<sets x reps>] [free-text note]
  movement  a name or alias from MOVES below (chest, row, pulldown, shoulder, preacher, triceps, goblet, leg ext,
            leg curl, back ext, glute, incline, lunge, lateral, knee raise, pull-up, negatives, abdominal, plank, leg press)
  load      machine setting in lb (92.5) · dumbbells per hand with an s (40s) · BW · BW+10
  reps      3x10 · 10/10/8 · 2x45s · "1 set" — optional
  note      anything after that — optional
To be exact, use pipes instead:  "Chest press|92.5|1x10|then 2 sets at 70"

A session on a date that already has one REPLACES it (re-run with the full list to correct a session).
One line per session, sorted by date — the same shape as days.json.
"""
import argparse, datetime, json, pathlib, re, sys

F = pathlib.Path(__file__).resolve().parent.parent / "data" / "lifts.json"
MOVES = {  # canonical name: aliases (lower case)
    "Leg press": ["leg press"], "Goblet squat": ["goblet", "goblet squat"], "Leg extension": ["leg ext", "leg extension"],
    "Seated leg curl": ["leg curl", "seated leg curl"], "Back extension": ["back ext", "back extension"],
    "Lat pulldown": ["pulldown", "lat pulldown"], "Row": ["row", "seated row"], "Plank": ["plank", "planks"],
    "Chest press": ["chest", "chest press"], "Shoulder press": ["shoulder", "shoulder press"],
    "Preacher curl": ["preacher", "preacher curl"], "Triceps extension": ["triceps", "tricep", "triceps extension"],
    "Glute": ["glute"], "Incline DB press": ["incline", "incline db press", "incline press"],
    "Walking lunge": ["lunge", "walking lunge"], "Lateral raise": ["lateral", "lateral raise"],
    "Knee raise": ["knee raise", "supported knee raise"], "Pull-up": ["pull-up", "pull-ups", "pullup", "pullups"],
    "Pull-up negatives": ["negatives", "pull-up negatives"], "Abdominal": ["abdominal", "ab machine"],
}
ALIAS = {a: name for name, al in MOVES.items() for a in al + [name.lower()]}
LOAD = re.compile(r"^(BW(\+\d+(\.\d+)?)?|\d+(\.\d+)?s?)$", re.I)
REPS = re.compile(r"^(\d+x\d+s?|\d+(/\d+)+|\d+)$", re.I)


def parse(arg):
    if "|" in arg:
        parts = [p.strip() for p in arg.split("|")]
        parts += [""] * (4 - len(parts))
        name = ALIAS.get(parts[0].lower(), parts[0])
        return [name, parts[1], parts[2], parts[3]]
    words = arg.split()
    for k in range(min(3, len(words)), 0, -1):          # longest alias first
        cand = " ".join(words[:k]).lower()
        if cand in ALIAS:
            rest = words[k:]
            break
    else:
        sys.exit("unknown movement in %r — use a name from MOVES, or the pipe form \"Name|load|reps|note\"" % arg)
    load = reps = ""
    if rest and LOAD.match(rest[0]):
        load = rest.pop(0)
        load = load.upper() if load.upper().startswith("BW") else load
    if rest and REPS.match(rest[0]):
        reps = rest.pop(0)
    if not load:
        sys.exit("no load in %r — give lb, 40s, BW or BW+10" % arg)
    return [ALIAS[cand], load, reps, " ".join(rest)]


def load_all():
    return json.loads(F.read_text()) if F.exists() else []


def save(rows):
    rows.sort(key=lambda r: r["date"])
    F.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n]\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("date")
    ap.add_argument("session", nargs="?", help='"Lift A", "Lift B", "Lift C" (or any label)')
    ap.add_argument("moves", nargs="*")
    ap.add_argument("--note", default="")
    ap.add_argument("--show", action="store_true")
    ap.add_argument("--delete", action="store_true")
    a = ap.parse_args()
    datetime.date.fromisoformat(a.date)
    rows = load_all()
    cur = next((r for r in rows if r["date"] == a.date), None)
    if a.show:
        print(json.dumps(cur, ensure_ascii=False, indent=1) if cur else "no session on " + a.date)
        return
    if a.delete:
        if cur:
            rows.remove(cur); save(rows); print("removed", a.date)
        else:
            print("no session on", a.date)
        return
    if not a.session or not a.moves:
        sys.exit("give a session name and at least one movement (see --help)")
    new = {"date": a.date, "session": a.session, "moves": [parse(m) for m in a.moves], "note": a.note}
    if cur:
        rows[rows.index(cur)] = new
    else:
        rows.append(new)
    save(rows)
    print("replaced" if cur else "added", a.date, a.session, "·", len(new["moves"]), "movements ·", len(rows), "sessions")
    for m in new["moves"]:
        print("   %-18s %-7s %-9s %s" % tuple(m))


if __name__ == "__main__":
    main()
