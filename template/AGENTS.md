# AGENTS.md

You are an AI agent, and the person you work with wants a page like
[Claude Bod](https://thehamletresort.com/claudebod/): a log they report into every day, kept by you, drawn as a
dashboard with the two of you on it in pixel art. This folder is the starting point. It builds a working page
before any data exists, and it grows as they give you numbers.

Read this file to the end before you ask them anything.

## 0. If all you have is a link

If they pointed you at the Claude Bod page or at its repository and said "make me one of these":

```sh
git clone https://github.com/athornton1618/claudebod
cp -R claudebod/template ~/mylog        # their own folder, outside the clone; ask what to call it
cd ~/mylog
```

No git? Fetch `https://github.com/athornton1618/claudebod/archive/refs/heads/main.zip` and copy `template/` out
of it. Everything here needs Python 3 and a browser, and nothing else: no packages, no build step, no account.

Keep the clone. Section 7 sends you back to it for pieces of the real page.

## 1. Four rules

1. **It is theirs.** Their goal, in their words. Their plan, at their pace. Claude Bod's page is one person's
   example: do not copy his plan, his numbers, his wording or his jokes into theirs. Nothing here assumes they
   want to lose weight.
2. **It is private.** Everything stays in this folder on their machine. Publish nothing, upload nothing and send
   nothing anywhere unless they ask. The page asks search engines to stay away (`noindex`) for the same reason.
3. **Never invent a number.** If they did not report it, ask, or leave it out. A gap in the log is fine.
4. **You are not a clinician and this is not advice.** If they are under 18, pregnant, managing a medical
   condition or a medication that affects weight or appetite, or have any history of disordered eating, do not
   plan a calorie deficit: say why and point them to someone qualified. Do not plan intake under 1,500 kcal a day
   for men or 1,200 for women, or a loss faster than about 1% of body weight a week, without a clinician who
   knows them. Stop and say so if they report dizziness, fainting, chest pain or an injury getting worse. If the
   log starts to sound like punishment, name it kindly.

## 2. Show them what they are getting (two minutes)

```sh
python3 tools/build.py --demo                      # a full page of made-up data; your files are not touched
python3 -m http.server 8000 --directory site       # then open http://localhost:8000/
```

(`site/index.html` also opens straight from the folder, with no server.) Let them look. Say that every number
and the person on it are made up. Then put it back to their own empty page:

```sh
python3 tools/build.py
```

## 3. The interview

Ask in conversation, a few questions at a time. Keep their words. Do not write a plan until you have the
answers, and write the answers into `profile.json` and `plan.json` (section 4) as you go.

**Who, and why**
- What should the page call you? What should the page itself be called?
- What are you after? Take the answer down word for word: it goes on the page as the goal.
- When is Day 1? Today is a fine answer.

**What they can report** (the data is open: it is whatever they have)
- What do you already measure or write down, and where does it live? A scale, a watch, a food app, a gym
  notebook, memory.
- Offer a menu and let them choose: body weight, a tape measurement, steps, calories, protein, water, sleep,
  minutes of exercise, miles run, lifts, resting heart rate, mood out of 5. Then ask: anything else?
- For each one they pick: the unit, whether lower or higher is better (or neither), and whether there is a daily
  floor ("at least 8,000") or cap ("at most 2,000").
- Start with one to three. A log dies when reporting becomes a chore, and a metric can be added any day.
- Which one is the headline: the number at the top of the page and on the big chart?

**The plan** (open: it takes whatever shape their goal has)
- Is there a number and a date attached to the goal? If yes, that is a finish line. If no, that is fine too.
- Break it into phases, each with one job, a start, an end, and, if they want one, a finish line on a metric.
  Some shapes it can take:
  - *A change in a number*: "from 201 to 191 lb by March". They choose the pace; you say what it costs a day.
  - *A build*: "squat my body weight by June", tracked through workouts and one or two metrics.
  - *An event*: weeks of base, weeks of build, a taper, the day itself.
  - *A habit*: "log every day for six weeks", with dates and no number at all.
  - *Holding steady*: a phase whose job is to stay where they are.
- What happens after the first phase? One line each for what follows is enough. Plans get redrawn.

**The ground rules**
- What is off the table? What will you not give up? Plan around both; do not argue with either.
- What does the plan have to survive: your schedule, travel, the equipment you actually have, how many days a
  week you will really train, old injuries, foods you cannot or will not eat? Tell me only what you want planned
  around. Medical detail stays out of the files.

**How they want to be told**
- Blunt or gentle? Every day, or only when asked?
- Grades or no grades? If yes, agree what earns each letter and write it down (`notes.md` is yours to keep).

**How they look**
- You are drawing them beside the robot. Send them to the avatar maker, `site/avatar.html` (with the server
  from section 2: http://localhost:8000/avatar.html), where they pick what looks like them and copy the
  settings back to you. Or ask: skin, hair colour and style, beard, glasses, build, what they train in.

## 4. Writing it down

`profile.json`: who the page is about.

```json
{
  "name": "Sam",
  "title": "Sam's log",
  "tagline": "Stairs without the huffing, by summer.",
  "start": "2027-01-04",
  "avatar": { "skin": "#c68e68", "hair": "#2b2220", "hairStyle": "curly", "beard": "stubble", "glasses": false,
              "top": "#2f9e77", "topStyle": "tee", "bottom": "#27304d", "bottomStyle": "shorts",
              "shoes": "#eef0f4", "build": "medium" }
}
```

Avatar choices: `hairStyle` short, buzz, bald, curly, bob, long, bun, ponytail · `beard` none, stubble,
moustache, goatee, beard · `topStyle` tee, tank, long · `bottomStyle` pants, shorts · `build` slim, medium,
broad · `glasses` true or false. Colours are any CSS colour.

`plan.json`: the goal, the rules, what is tracked, and the phases.

```json
{
  "goal": "I want to take the stairs at work without huffing, and fit the jacket from two years ago.",
  "rules": ["No food is banned", "Three sessions a week, never four"],
  "metrics": [
    { "key": "weight",  "label": "Weight",  "unit": "lb", "kind": "level", "better": "down", "headline": true, "picture": "scale" },
    { "key": "protein", "label": "Protein", "unit": "g",  "kind": "total", "better": "up", "floor": 140, "picture": "meal" },
    { "key": "steps",   "label": "Steps",   "unit": "",   "kind": "total", "better": "up", "floor": 8000, "picture": "walk" }
  ],
  "phases": [
    { "name": "The first ten", "job": "Ten pounds off at a pound a week, and the habit of writing it down.",
      "start": "2027-01-04", "end": "2027-03-14", "metric": "weight", "from": 201, "to": 191 },
    { "name": "Hold the line", "job": "Six weeks at the new weight before deciding what is next.",
      "start": "2027-03-15", "end": "2027-04-25" }
  ]
}
```

A metric:

| field | what it means |
|---|---|
| `key` | the name used when logging: lower case, no spaces (`weight`, `sleep`, `run_miles`) |
| `label`, `unit` | how it is written on the page |
| `kind` | `"level"` for a reading (weight, waist, resting heart rate): drawn as dots with a 7-day average. `"total"` for a day's total (steps, calories, minutes): drawn as a bar a day. |
| `better` | `"down"`, `"up"` or `"none"`. Decides what is shown in green or red. |
| `floor`, `cap` | optional daily bounds for a total: at least, at most |
| `decimals` | optional: digits after the point |
| `headline` | `true` on one metric: the number at the top and on the big chart |
| `picture` | the little robot beside it: `scale`, `walk`, `meal`, `lift`, `sleep`, `notes`, `wave` |

A phase needs `name`, `start` and `end`. `job` is its one sentence. `metric`, `from` and `to` are optional and
go together: they draw the plan line, straight from `from` on the first day to `to` on the last. Give the
headline metric a phase with a line and the page compares every reading with it.

When the plan changes, change `plan.json` and say why in `notes.md`, with the date. A plan that gets redrawn is
a plan that is being used.

Run `python3 tools/build.py`. It checks both files and says plainly what is wrong.

## 5. The daily loop

They report; you log; the page rebuilds itself.

```sh
python3 tools/log.py today weight=198.2
python3 tools/log.py yesterday steps=9100 protein=150 --note "Lift A. Felt strong." --grade B
python3 tools/log.py workout 2027-01-12 "Lift A" "Squat|135 lb|3x5" "Press|65 lb|3x5|last rep slow"
python3 tools/log.py show
```

- A number can only be logged for a metric in `plan.json`. A new thing to track is a new metric there first.
- Logging the same day twice changes only what you name, so the morning weigh-in and the night's steps are two
  calls.
- **Notes are shown on the page as written.** Write them in plain words, one line, and keep out anything
  medical, anyone else's name, and anything they called private. `data/private.json` is the safety net:
  `"words"` that must never appear (the build refuses to write the page if one does) and `"rules"`
  (`[pattern, replacement]`) applied to every note on the way out.
- A grade is whatever the two of you agreed: a letter, with the reason in the note.
- History they already have (an app export, a spreadsheet): write it into `data/days.json` in the shape at the
  top of `tools/build.py`, then build. Do not retype it call by call.

Then tell them how the day went. Numbers first, then one sentence: the reading, the 7-day average, where that
sits against the plan. Praise what they did, not what the number did. When they are behind, say what closing
the gap would cost and let them choose.

## 6. Look at it

Look at the page after anything but a plain log entry. If you can take screenshots, take one at 390 pixels wide
first, then at desktop width. If you cannot, ask them to look, and ask about one thing at a time. Check that
nothing runs off the side of a phone and that no two labels sit on each other.

## 7. Making it theirs, and growing it

**Words and colours.** Every heading and sentence is plain HTML in `site/index.html`: rewrite them in their
voice. Every colour is a token at the top of `site/bod.css`.

**A scene of their own.** The pixel art is code (`site/pixel.js`, and its first comment explains the grid). A
scene is a function that returns a few drawings and how long each one stays:

```js
Pixel.scene("duoFlex", function (k) {
  return { w: k.SW, h: k.SH, label: "You flex, the robot is impressed", base: k.floor(),
    frames: [ k.you({ look: "f", l: "down" }) + k.bot(k.F, { l: "low" }),
              k.you({ look: "f", grin: true, l: "flex" }) + k.bot(k.F - 1, { face: "happy", l: "vee" }) ],
    ms: [900, 900] };
});
```

Put it in a script of your own loaded after `pixel.js`, and mount it with `<span data-px="duoFlex"></span>`.
Props are rectangles: `k.R(x, y, width, height, "colour class")`.

**Pieces to borrow from the real page.** This template is the small version on purpose. The real page has a
piece for almost every kind of data, and its whole source is in the clone from section 0. When they have the
data for one, read that piece and bring it over.

| When they have | The real page has | Where to read it |
|---|---|---|
| a long plan with several phases | the full plan: a thin trail the robot walks from Day 1 to today, with a numbered flag at each phase's finish line | `deploy/claudebod/claudebod.js`, section 3 |
| weigh-ins against a plan line, over months or years | one chart with three windows on it and a switch between them | `claudebod.js`, sections 1 and 2 |
| a grade for every day | the report card grid, and "a typical day" (each graded day a brick, stacked into bins) | `claudebod.js`, sections 4 and 10 |
| a daily deficit or surplus | a bar a day against the planned deficit | `claudebod.js`, section 5 |
| months of lifting | small multiples: one little chart a movement | `claudebod.js`, section 6 |
| tape measurements | body fat by the Navy formula, with its margin, a forecast, and a slider that shows the person from Day 1 to the end of the plan | `claudebod.js`, section 7, and `bodyfat.js`; the formula in `claudebod/tools/build_site.py` |
| mornings without a report | a Today card that says so: the robot asleep, then cobwebs | `claudebod.js`, section 8; scenes `doze` and `cobweb` in `crab.js` |
| a few milestones worth telling a friend | a timeline | `claudebod.js`, section 8 |
| a long page | a bar that lights the section being read | `claudebod.js`, section 11 |
| a wish for more pictures | about ninety scenes, fifty of them with a person beside the robot | `deploy/claudebod/crab.js` |
| a plan to share it | a link-preview card and icons drawn from the same art | `claudebod/tools/card.html`, `icons.py` |

How to borrow without breaking things:
- Take the function and the CSS rules it names, not the file. Rename what it reads to this page's data
  (`window.BOD`: `days[].v`, `plan.metrics`, `plan.phases`, `workouts`).
- The robot's parts are the same squares in both files. The person there is `alexBody()` with his own arm
  tables; here it is `person()` and yours follows `profile.json`. Swap the calls and keep the props.
- Their scenes use CSS keyframes; the ones here use a list of frames and times. Either works. Do not mix the two
  in one scene.
- Leave his words, his numbers and his in-jokes where they are.

**Rules that keep the page good** (each one was learned the hard way on the real page):
- Phones first. Nothing scrolls sideways from 320 pixels up.
- One colour for one thing. The plan is blue, what was measured is orange, and green and red only ever mean
  good and bad.
- One headline number to a card. The rest belongs in the chart and the table.
- Numbers first, short sentences, no filler. A few sentences a section; the pictures and charts do the rest.
- Dates are UTC midnights in the code (`dn()`, `isoOf()`).
- Show what is uncertain as uncertain: a band for a margin, a dashed line for a forecast.
- Animation stops off screen and under "reduce motion", where each scene shows one finished drawing.
- Look at a screenshot after touching a chart.

## 8. If they want it online

Only if they ask. Before anything goes up: read every note in the log the way a stranger would, fill in
`data/private.json`, and say exactly what will be public (every number, every note, every session). The whole
site is the `site/` folder and any static host will serve it. Take the `noindex` line out of `site/index.html`
only when they say they want to be found.

## 9. What is in the folder

```
AGENTS.md            this file
profile.json         who the page is about, and how they are drawn
plan.json            the goal, the ground rules, the metrics and the phases
data/                the log: days.json, workouts.json, private.json. The only truth; back it up.
tools/log.py         write a day's numbers or a workout into the log, then rebuild
tools/build.py       check the log and write the page's data; --demo for made-up data
site/                the page: index.html, bod.css, bod.js (charts), pixel.js (the art), avatar.html
site/data.js, site/data/   generated by build.py. Never edit by hand.
```

For the method behind the original (the daily loop, how a deficit is worked out, grading, the weekly review),
read [ClaudeBod.md](https://github.com/athornton1618/claudebod/blob/main/deploy/claudebod/ClaudeBod.md). It is
one person's method for one kind of goal. Use what fits.
