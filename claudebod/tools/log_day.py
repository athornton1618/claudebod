#!/usr/bin/env python3
"""Add or correct one day's calorie tally in data/days.json — the per-day record the tracker's "Deficit by day" card reads.

    python3 tools/log_day.py 2026-10-04 --intake 1810 --protein 170 --burn 520 --note "Long walk; batch cook"
    python3 tools/log_day.py 2026-10-04 --deficit 1010              # correct one field; the others stay
    python3 tools/log_day.py 2026-10-04 --show                      # print the day

One object per day, one line each, sorted by date:
    {"date":"2026-10-02","intake":2480,"protein":218,"burn":275,"base":2300,"deficit":95,"plan":605,"note":"…"}

  intake   calories eaten, the day's FINAL tally (every drink, every sauce — count ~150 of sauce per dinner, §5)
  protein  grams, or null if not tallied
  burn     calories of activity credited for the day: lifts, rides at their kJ-real value, walks, uncredited steps
           (can be negative on a day under the ~5k step baseline)
  base     maintenance (Mifflin ×1.2, rounded to 10) at that day's weigh-in — computed from data/act.json if omitted
  deficit  base − intake + burn; computed if omitted (give it explicitly when the log settled on a rounder number)
  plan     the deficit the calendar planned for the day, or null — the page falls back to its own model's figure
  note     one line: what shaped the day (session, the off-plan items, steps, anything assumed). The build PARSES this
           line (grade, steps, kJ, lifts, Kit Kats, shakes, pizza), so it stays a log line in the usual format.
  say      optional: one or two plain sentences about the day, written for a stranger. The public page shows this as
           "the coach's note" in place of the log line. Same privacy rules as the note. --say "" clears it.
  assumed  optional, true only — no food report that day; the calendar's meals stand in, burn adjusted to what is known
           (steps, skipped sessions, rides at kJ-real). Added Oct 5 at Alex's request so the card can draw these days
           (distinctly) instead of a tick at zero. --assumed sets it; --reported clears it when a real tally replaces it.
  away     optional: true if he spent the day away from home, false if he was home. Without it the build reads the
           words logged for the day ("Road day", "travel", "hotel", ...). While a trip may still be going on, the
           public page shows such days with their numbers but no note and a neutral day type; they appear as written
           once three days at home have been logged after the trip (tools/build_site.py, "TRAVEL"). Set it on every
           day of a trip, the day he leaves and the day he gets back included, in the same call that first logs the
           day: --away yes. --away no marks a day at home; --away auto removes the field. And never write about a
           trip that has not happened yet in a note: notes are published.

The deficit is the coaching session's number, not the page's: the page only draws what is here, next to the plan.
"""
import argparse, datetime, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DAYS = ROOT / "data" / "days.json"
ACT = ROOT / "data" / "act.json"
FIELDS = ["date", "intake", "protein", "burn", "base", "deficit", "plan", "note"]


def maintenance(lb, date):  # Mifflin-St Jeor × 1.2 (sedentary), rounded to 10, at his age on that date (30 from Sep 20 2026)
    d = datetime.date.fromisoformat(date)
    age = d.year - 1996 - ((d.month, d.day) < (9, 20))
    return round((10 * (lb / 2.20462) + 6.25 * 177.8 - 5 * age + 5) * 1.2 / 10) * 10


def load():
    return [dict(r) for r in json.loads(DAYS.read_text())] if DAYS.exists() else []


def save(rows):
    rows.sort(key=lambda r: r["date"])
    def row(r):
        o = {k: r.get(k) for k in FIELDS}
        if r.get("assumed"): o["assumed"] = True   # optional: the calendar plan stands in for an unreported day (Alex's call, Oct 5)
        if r.get("say"): o["say"] = r["say"]       # optional: the readable sentence the page shows as the coach's note
        if isinstance(r.get("away"), bool): o["away"] = r["away"]   # optional: a day away from home (Alex's privacy call, Dec 6)
        return o
    lines = [json.dumps(row(r), ensure_ascii=False, separators=(",", ":")) for r in rows]
    DAYS.write_text("[\n" + ",\n".join(lines) + "\n]\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("date")
    for k in ("intake", "protein", "burn", "base", "deficit", "plan"):
        ap.add_argument("--" + k, type=int)
    ap.add_argument("--note")
    ap.add_argument("--say", help="one or two plain sentences for the public page; the note stays the log line")
    ap.add_argument("--show", action="store_true")
    ap.add_argument("--assumed", action="store_true", help="mark the day as the calendar plan standing in for an unreported day")
    ap.add_argument("--reported", action="store_true", help="clear the assumed flag (a real tally replaced it)")
    ap.add_argument("--away", choices=["yes", "no", "auto"], help="the day was spent away from home (yes), at home (no), or decide from the note (auto)")
    ap.add_argument("--delete", action="store_true")
    a = ap.parse_args()
    datetime.date.fromisoformat(a.date)
    rows = load()
    cur = next((r for r in rows if r["date"] == a.date), None)
    if a.show:
        print(json.dumps(cur, ensure_ascii=False) if cur else "no tally for " + a.date); return
    if a.delete:
        if cur: rows.remove(cur); save(rows); print("removed", a.date)
        else: print("no tally for", a.date)
        return
    new = dict(cur) if cur else {"date": a.date, "intake": None, "protein": None, "burn": 0, "base": None, "deficit": None, "plan": None, "note": ""}
    for k in ("intake", "protein", "burn", "base", "deficit", "plan", "note"):
        v = getattr(a, k)
        if v is not None: new[k] = v
    if a.say is not None:
        if a.say.strip(): new["say"] = a.say.strip()
        else: new.pop("say", None)
    if a.assumed: new["assumed"] = True
    if a.reported: new.pop("assumed", None)
    if a.away == "yes": new["away"] = True
    elif a.away == "no": new["away"] = False
    elif a.away == "auto": new.pop("away", None)
    if new["intake"] is None:
        sys.exit("--intake is required for a new day")
    if new["base"] is None:
        act = {d: w for d, w in json.loads(ACT.read_text())}
        w = act.get(a.date)
        if w is None:
            sys.exit("no weigh-in for %s in data/act.json — pass --base" % a.date)
        new["base"] = maintenance(w, a.date)
    if a.deficit is None and (cur is None or a.intake is not None or a.burn is not None or a.base is not None):
        new["deficit"] = new["base"] - new["intake"] + (new["burn"] or 0)
    if cur: rows[rows.index(cur)] = new
    else: rows.append(new)
    save(rows)
    print(("updated" if cur else "added"), json.dumps(new, ensure_ascii=False), "·", len(rows), "days")


if __name__ == "__main__":
    main()
