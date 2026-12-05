# Claude Bod

The source of **[thehamletresort.com/claudebod](https://thehamletresort.com/claudebod/)**: one person, one AI
and a log kept every day, drawn as a page. Alex reports the scale, the meals and the workouts. Claude keeps the
numbers, plans the training and grades the day.

This repository is the page itself, the pixel art on it, and the script that builds it from the log.

## What is here

```
deploy/claudebod/            the page, exactly as it is served
  index.html                 hand-written; no framework and no build step
  claudebod.css              the whole stylesheet
  claudebod.js               the charts: hand-rolled SVG, no chart library
  crab.js                    the pixel art: every scene is a function that returns squares
  data.js                    everything the page draws, written by build_site.py
  data/                      the same logs as CSV and JSON
  ClaudeBod.md               the method, written as a brief for a Claude agent of your own
  fonts/                     Jersey 10, IBM Plex Sans and Mono, one KaTeX face, with their licences

claudebod/tools/
  build_site.py              the private log in, data.js and the CSVs out; also the privacy gate
  log_weight.py  log_day.py  log_lift.py  log_tape.py
                             how a weigh-in, a day's tally, a lifting session and a tape reading are logged
  card.html                  the link-preview picture: a page that a headless browser photographs
  icons.py                   the favicon and the touch icon, drawn in code
  origin_timing.py           writes one scene's keyframes from a table of seconds
  formula.cjs                typesets the body-fat formula ahead of time with KaTeX
```

## Looking at it

```
cd deploy/claudebod
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. There is nothing to install and nothing to compile.

## How it is made

- **The log is private.** It lives in `claudebod/data/` as a handful of JSON files, written by the `log_*.py`
  tools. That folder is not in this repository. The header of each tool describes the shape of its file.
- **`build_site.py` is the only bridge.** It reads the log, works out everything derived (the 7-day average, the
  distance from the plan line, body fat from the tape, the totals the page quotes) and writes `data.js` and the
  downloads. It rewrites private detail on the way out and refuses to write anything if a private word survives.
- **The page is static.** A daily update changes `data.js` and the files in `data/`, and nothing else.
- **The pictures are code.** `crab.js` draws every scene as a grid of SVG rectangles, sized at a whole number of
  pixels a square. Animation is two or three drawings swapped by CSS `steps()`.

`deploy/claudebod/ClaudeBod.md` explains the method, and its last section explains how to build a dashboard and
draw pictures like these.

## Starting your own

Give [`ClaudeBod.md`](deploy/claudebod/ClaudeBod.md) to a Claude agent that can keep files between conversations
and say: *"Read ClaudeBod.md and let's start."* It interviews you, writes a plan with you, and keeps the log. If
you want a page as well, point it at this repository.

## This is a mirror

The page is developed in a private repository, because that one also holds the log. A script copies the public
half here each time the page is published, so this repository always matches what is live. That also means
changes made here would be overwritten. If you spot something, open an issue.

## Licence

MIT: see [`LICENSE`](LICENSE). Use it, change it, build your own.

The fonts in `deploy/claudebod/fonts/` are not covered by it. Each is under its own licence, which sits beside it
in that folder.

## Not advice

This is one person's log and one person's method. It is not medical, dietary or training advice.
