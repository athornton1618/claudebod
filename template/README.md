# Your own Claude Bod

A starting point for a page like [Claude Bod](https://thehamletresort.com/claudebod/): you report, an AI agent
keeps the log, and the page draws it, with you and the robot on it in pixel art.

It is empty on purpose. What you track, what your plan is and what you look like are yours to decide.

## Start

1. Copy this folder somewhere of your own.
2. Open it with an AI agent that can read and write files (Claude Code, Cowork, or any other).
3. Say: **"Read AGENTS.md and let's start."**

The agent asks what you are after and what you can report, writes a plan with you, draws you beside the robot,
and from then on logs what you tell it and keeps the page current.

## Look before you start

```sh
python3 tools/build.py --demo                  # a full page of made-up data
python3 -m http.server 8000 --directory site   # then open http://localhost:8000/
python3 tools/build.py                         # back to your own, empty page
```

Python 3 and a browser are all it needs.

## What is here

```
AGENTS.md       the guide your agent follows: what to ask, how to set up the plan, how to log, how to grow the page
profile.json    your name and how you are drawn
plan.json       your goal, your ground rules, what you track, your phases
data/           your log. Private. Back it up.
tools/          log.py writes a day into the log; build.py turns the log into the page
site/           the page itself; avatar.html is where you pick what you look like
```

## Yours, and private

Nothing leaves this folder unless you put it somewhere. The page asks search engines to stay away until you say
otherwise.

This is a way of keeping a log. It is not medical, dietary or training advice.

MIT licence, like the rest of the repository. The pixel font, Jersey 10, is under the SIL Open Font License
(`site/fonts/OFL-jersey-10.txt`).
