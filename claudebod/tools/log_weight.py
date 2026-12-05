#!/usr/bin/env python3
"""Add or correct one morning weigh-in in data/act.json (the block's readings the tracker bakes in).

    python3 tools/log_weight.py 2026-10-01 209.2

Morning, post-bathroom, pre-food readings only (evening numbers are never logged). This file is the copy of the
weigh-ins that the page is built from.
"""
import datetime, json, pathlib, sys

f = pathlib.Path(__file__).resolve().parent.parent / "data" / "act.json"
date, w = sys.argv[1], round(float(sys.argv[2]), 1)
datetime.date.fromisoformat(date)
rows = {d: v for d, v in json.loads(f.read_text())}
old = rows.get(date)
rows[date] = w
f.write_text(json.dumps([[d, float(rows[d])] for d in sorted(rows)], separators=(",", ":")) + "\n")
print(("updated %s %s -> %s" % (date, old, w)) if old is not None else ("added %s %s" % (date, w)), "·", len(rows), "readings")
