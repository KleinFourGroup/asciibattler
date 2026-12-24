# WORKLOG — Round 15 (The split)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. This round's phases before
this one: [archive/worklog-phase-183.md](archive/worklog-phase-183.md) (the
Opus 5.6 review, the kickoff, §182, with the fight lab's measurements and
the signs, and §183, before the split: the scenery journal, the event
tests, the dated coverage records, the catalog check, why the rollouts got
slower). Round 14's are `archive/worklog-phase-174.md` to
`archive/worklog-phase-181.md`.

## Phase 184 — the layout editor

Built while §183's last step waited on its measurements; nothing in it
touches the game.

### 184a — symmetry (2026-12-24, unread)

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

### 184b — brushes 1 to 5 tiles wide (2026-12-24, unread)

A square brush for terrain, walls and half cover, greyed out for the tools
that place one thing at a time. An even width reaches one further right and
up, the way a rubble block grows. Symmetry repeats the whole brush.

Checked the same way: 11 kinds, 5 widths, every symmetry, a drag in the
middle and a click in each corner, painted then erased, 3,300 strokes. With
the expected cells shifted by one, all 1,650 painted strokes are reported,
so the check can fail. One drag by the pane's own pointer, a brush of 3
under a quarter turn, painted four unbroken strokes.
