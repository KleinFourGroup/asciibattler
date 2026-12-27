# WORKLOG — Round 15 (The split)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. This round's phases before
this one: [archive/worklog-phase-183.md](worklog-phase-183.md) (the
Opus 5.6 review, the kickoff, §182, with the fight lab's measurements and
the signs, and §183, before the split: the scenery journal, the event
tests, the dated coverage records, the catalog check, why the rollouts got
slower). Round 14's are `archive/worklog-phase-174.md` to
`archive/worklog-phase-181.md`.

## Phase 184 — the layout editor

Built while §183's last step waited on its measurements; nothing in it
touches the game.

### 184a — symmetry (2026-12-24, read 2026-12-27)

A Symmetry picker beside the layers: left-right, top-bottom, both, a half
turn, and a quarter turn that a board which isn't square greys out. It
repeats painting and erasing on every layer, rubble blocks included.
`tools/layout-editor/stroke.ts` works out the cells, apart from the page, so
it is tested.

- **A mirrored spawn tile** goes to the region nearest it, which is the
  other side's, except where the active region lies across the mirror line
  and is its own mirror (the bottom band under left-right, on most shipped
  layouts). Going always to "the other region" would have pulled that
  layout's top band down. Checked on every shipped layout whose regions
  mirror each other: each tile goes back to the region it is in.
- **A fast drag** left gaps, since the browser reports a few points of it.
  A stroke now fills the cells between.
- **Rubble** that would overlap its own image isn't placed.
- The README said three layers, four terrain kinds, a cap of 8 spawn tiles
  (it is 10) and that rubble grows down from the cell clicked (it grows up).

Checked in the Browser pane by mouse events: 13 kinds of tile, every
symmetry, a square board and one that isn't, painting and then erasing from
an image, 286 strokes against cells worked out in the check. Not judged: how
it feels to use, and Firefox.

### 184b — brushes 1 to 5 tiles wide (2026-12-24, read 2026-12-27)

A square brush for terrain, walls and half cover, greyed out for the tools
that place one thing at a time. An even width reaches one further right and
up, the way a rubble block grows. Symmetry repeats the whole brush.

Checked the same way: 11 kinds, 5 widths, every symmetry, a drag in the
middle and a click in each corner, painted then erased, 3,300 strokes. With
the expected cells shifted by one, all 1,650 painted strokes are reported,
so the check can fail. One drag by the pane's own pointer, a brush of 3
under a quarter turn, painted four unbroken strokes.

### The user's read of 184a and 184b, and 184b-post (2026-12-27)

"It looks great, but I have one bug to report": the grid ran off the bottom
of the window. They asked for the cause and not the number to be fixed: the
grid fits itself to the space the bars leave, cells square, centred in it.

- **The cause:** `editor.ts` guessed the height of everything above the grid
  as 220 px, and 184a's Stroke row made it more. 35 px over at 1920 × 1080.
- **The fix:** the page is one window tall, the bars take their own height,
  and the stylesheet fits the largest whole-pixel square cell into what is
  left (`.stage`, in container units). No code measures the page, so a new
  row can't bring this back. The resize listener, which rebuilt the grid, is
  gone. Glyphs scale with their cell.
- **On a lean, for the user's eye:** the legend is the last card in the side
  pane, which scrolls by itself, because under the grid it cost 110 px of
  height (cells of 25 px in place of 29). The tool rows share one place, the
  tallest setting its height, so the grid keeps its size when the layer or
  its tool changes; it used to shift by up to 54 px. In a window under 1400
  wide or 900 high the help texts are hidden.

Checked with the free space read from the neighbouring boxes and not from
the editor's sizing: 13 window sizes from 800 × 1200 to 3440 × 1300, five
boards, every layer and neutral tool, 30 reads a size, 0 wrong and no change
of size in Chromium; five of the sizes in Firefox 162, headless, the same.
Five planted faults are each caught, and so was the old page (66 wrong). The
184a stroke check again: 286 strokes, 0 wrong.

## Phase 185 — the trial

### 185a — the event phase in an object of its own (2026-12-24, kept 2026-12-27)

`src/run/EventPhase.ts`, 485 lines, holds the phase's five fields and its
thirteen methods. The first thing in it is `EventHost`, the list of what it
needs from the run, 25 entries: where the run stands (4), what the player
has (8), what an outcome does to it (10), the bus, the phase and its random
stream. `Run` answers the list in one place (`Run.eventHost`) and keeps
every public name as a one-line call.

**Before and after.** `Run.ts` 4,317 lines to 4,000: 403 went, and 86 stand
in their place, most of them the answers to the list and the calls. The two files
together are 168 lines longer than the one was. The class's bodies are the
old methods word for word but for `this.` turned into `this.run.` where they
reach the run, one call to start a fight in the two places that did it by
hand, one entry for what the run's script says of events, and one lookup of
an event by id where there were six (123n's lead).

**Choices made on a lean.** The list is an object `Run` builds, not `Run`
itself, since most of what is on it is private and making it public is the
widened access the charter rules out. The save's checks of the event's ids
moved with it, called where they stood, so a bad save fails on the same
error first. `isIndex`, the bad-index rule, went to `Command.ts`, whose
header states that rule, because both files use it.

**The proof.** Journals: 0 of 35 differ, and 4 of 35 under a plant (event
nodes never becoming fights). `Run.test.ts` untouched and passing in `npm
test`. No bump, no new stream. The fuzz diff against `a7b87281` passes on
both its shapes, which says little here: the same plant leaves its 4-hop
shape unchanged, so I ran two that reach events, old code against new, 24
seeds at 11 hops and 12 more with events at every chance. Every summary,
roster and fight file is the same, and the plant changes the first.

**The plants:** 57, 25 in the file, at least one a method, and 32 in the list's
answers and the calls around it (`scratch/183/plants-ev.mjs`). Eight weren't
caught at first by the run's three test files (a stream for each choice, the
one-draw rule, the health change's reason, the bits fold, the hop, the
save's two fields, a load whose page is gone). Those gaps were there before
the move. Seven tests close them, committed ahead of it and passing on the
old code, and all 57 are caught.

**One test had to move with it.** `tests/integration/resume-gates.test.ts`
reads the config's inputs off the run by their private names, and two of
them, the event catalog and the root's dial stamp, now sit on the event
phase. The full suite caught it, after my own runs of the three event files
had passed. The test looks in both places now, and still fails when a load
forgets the config. So keeping the public names doesn't keep every test
still. For §186, the other tests that read `Run`'s private fields:
`Run.test.ts` (`deploymentCounts`, `difficultyMultipliers`),
`runRollout.test.ts` (`difficultyMultipliers`) and `runSlot.test.ts`
(`singleSectorRun`). Moving the first with the roster would change a line of
`Run.test.ts`.

### The deck's shape, on paper

The kickoff called the deck the harder case, since its fields are written
from four methods outside it. Read again with the trial in hand, it needs
less than the event phase and asks more of the code around it.

- **It holds** the hand, the draw pile, the discard pile and the shuffle
  counter.
- **It needs two things of the run:** the bus, for its cues, and its random
  stream. The draw amount and the roster's size are handed to it.
- **It does six things**, in place of the writes: `start(size)`, build and
  shuffle at an encounter's start; `deal(count)`, discard the hand and deal
  the next; `swap(positions)`, a redraw; `drawOne()`, a Surge;
  `discard(position)`, a Cull; `forget(slot)`, when a unit leaves the
  roster, whose numbers the piles hold.
- **What stays on `Run`:** whether a redraw or a packet is allowed, what it
  costs, and telling the screen, since those read the grants, the cache and
  the wave.

So the event phase was a move, and the deck would be a small rewrite of
about fifteen lines in four methods, with names for what those lines do.
The proofs are the same.

### Kept (2026-12-27)

The user: "I'm definitely in favor of the split staying!" and, of the
panicking camp member, "great catch on that bug!" Its fix goes to the start
of Round 15.5, before the lab measures anything, as put to them at the stop
(TODO).

### The close of §184 and §185 (2026-12-27)

§184's exit: both steps read by the user, with one finding, fixed as
184b-post and waiting for their eye. §185's exit: the user's word, kept.
Predicted and met: no `config/` change and no smoke in §184; no bump, no
stream and the smoke in §185.

**The friction read.** Two filed. One slip (185: two of my own scripts, and
a test file I had not looked for) and one papercut (184: the dev server
kept serving a check script as it first read it), fixed by a line in
`process/browser-pane.md`. No `distress`. With 183e's table made from a
crashed batch, that is three times in three phases that a reader of mine ran
on something other than what I thought: a crashed batch, a filter that had
stopped matching, a stale script. Each was caught before a claim rested on
it and cost one to four minutes, so it is named and left.
