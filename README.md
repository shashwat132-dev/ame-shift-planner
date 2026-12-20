# AME Shift Planner

A free, open-source rotating-shift planner built for **aircraft maintenance
engineers (AMEs)** and other aviation maintenance staff who work morning /
afternoon / night rotations.

Lay out your shift pattern once and see the next 4–12 weeks at a glance:
how much rest you actually get between shifts, which sequences are risky for
sleep, how many hours you're scheduled each week, and where sleep and gym
sessions realistically fit around your roster.

It is a single static HTML file — no build step, no sign-up, no tracking.
Everything runs locally in your browser, so it also works offline once saved.

## Life around the roster

Beyond the calendar, the planner suggests one realistic anchor per day —
sleep, gym or swim placement, errands, reading and people — placed where
energy actually is for morning, afternoon, night and off days.

## Why

Line and base maintenance rosters rotate in ways that are hard to reason
about in your head: a night shift ending at 07:00 followed by a 06:00
morning start the next day, backward rotations (afternoon → morning) that
fight your body clock, or a run of nights that quietly eats a week of sleep.
Fatigue is a genuine safety factor in maintenance work, and the first step
to managing it is seeing your roster clearly — rest hours, not just shift
names on a calendar. This tool makes that visible, and helps plan the two
things that protect recovery: sleep and exercise.

## Features

- **Build any rotation** — tap Morning / Afternoon / Night / Off to define
  one full cycle (e.g. `M M A A N N Off Off`); it repeats from your chosen
  start date.
- **Custom shift times** — set your own start/end for each shift type,
  including night shifts that cross midnight.
- **4 / 8 / 12-week calendar** — week-by-week view with dates, shift times,
  and today highlighted. Mobile-friendly, light/dark aware. **Download PDF** generates the roster as a
  PDF file directly in the browser (works in in-app browsers where print does nothing).
- **Rest calculation** — exact rest hours before every shift, measured from
  the end of your previous working shift (off days included correctly).
- **Fatigue risk flags**
  - Rest below your chosen minimum (default 12h), with night → early-morning
    "quick returns" called out explicitly.
  - More consecutive night shifts than your chosen limit (default 4).
  - Backward rotations (start time moving earlier day to day).
- **Weekly totals** — scheduled hours, shift count, and night count per week,
  plus averages across the whole window.
- **Sleep & gym windows** — a suggested main-sleep window and training slot
  for every day, based on that day's shift (e.g. no hard training straight
  after a night shift; a pre-night-shift nap reminder on off days).
- **Saved & shareable** — your pattern, shift times and start date are saved
  in your own browser (localStorage, nothing uploaded) and restored on your
  next visit; **Copy share link** makes a link that opens with that exact
  roster loaded, so a colleague on the same rotation can start from yours.

## How to use

1. Open `index.html` in any modern browser (double-click the file, or serve
   the folder with any static host — GitHub Pages works well).
2. Tap the shift buttons to build your rotation cycle, or load the example
   pattern to see how it works.
3. Set the date your pattern starts, adjust shift times if yours differ from
   the defaults (06:00–14:00 / 14:30–21:30 / 21:00–07:00), and generate.

That's it. Nothing is uploaded anywhere; your pattern is kept only in your
browser's local storage, and **Reset saved pattern** clears it.

## Running the tests

The core logic (schedule building, rest hours, risk detection, weekly
totals, sleep/gym windows) is covered by a small Node test suite that
extracts the script directly from `index.html`, so it always tests the code
that actually ships:

```sh
node tests.js
```

## Status

This is a new project, started in December 2026 by an aircraft maintenance
engineer in India who wanted a clearer view of his own rotating roster.
It is early: the core planner works and is tested, but it has not yet been
shaped by feedback from other AMEs. Issues and pull requests are very
welcome — especially from people working different roster patterns
(2-shift systems, 12-hour shifts, continental rotations) and from anyone
with fatigue-management expertise.

## Roadmap

- [x] Save patterns in the browser (localStorage) and share via URL
- [ ] 12-hour shift presets and common roster templates (e.g. 2-2-3, Panama)
- [ ] Export to calendar (.ics) so shifts land in your phone calendar
- [ ] Commute time input, so rest reflects door-to-door reality
- [ ] Cumulative fatigue view across a full rotation cycle
- [ ] Hindi and other language options

## Contributing

Contributions are welcome. The project is deliberately dependency-free:
please keep it that way (plain HTML/CSS/JS, no build step) so it stays easy
to audit, host, and use offline. If you change the core logic in
`index.html`, run `node tests.js` and add a test for your change.

## Disclaimer

This tool is a personal planning aid. It is **not** a substitute for your
organisation's fatigue risk management system, applicable duty-time
limitations (e.g. DGCA CAR / company exposition), or medical advice. If a
roster looks unsafe, raise it through your normal safety reporting channel.

## License

[MIT](LICENSE)
