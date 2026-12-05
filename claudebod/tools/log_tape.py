#!/usr/bin/env python3
"""Add or correct one tape measurement in data/tape.json (navel waist and neck, inches).

    python3 tools/log_tape.py 2026-12-07 --waist 39 --neck 16.5 --note "Rotation-A Monday"

Body fat is the US Navy formula at 5'10" and is computed when the page is built, not stored.
"""
import argparse, datetime, json, math, pathlib

F = pathlib.Path(__file__).resolve().parent.parent / "data" / "tape.json"
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("date"); ap.add_argument("--waist", type=float, required=True); ap.add_argument("--neck", type=float, required=True)
ap.add_argument("--note", default="")
a = ap.parse_args()
datetime.date.fromisoformat(a.date)
rows = {r["date"]: r for r in json.loads(F.read_text())}
rows[a.date] = {"date": a.date, "waist": a.waist, "neck": a.neck, "note": a.note}
F.write_text("[\n" + ",\n".join(json.dumps(rows[d], ensure_ascii=False, separators=(",", ":")) for d in sorted(rows)) + "\n]\n")
bf = 86.010 * math.log10(a.waist - a.neck) - 70.041 * math.log10(70) + 36.76
print("tape %s: waist %.1f, neck %.1f → Navy %.1f%% · %d measurements" % (a.date, a.waist, a.neck, bf, len(rows)))
