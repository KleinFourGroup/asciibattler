# WORKLOG — Round 15.5 (The fight lab)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 15's phases are
[archive/worklog-phase-183.md](archive/worklog-phase-183.md) (the kickoff,
§182, with the lab's design and its pilot, and §183) to
[archive/worklog-phase-188.md](archive/worklog-phase-188.md) (the close,
with Round 15's exit read and Round 15.5's charter against the code at
188a).

## Phase 189 — the kickoff

The kickoff's inputs, by pointer: the charter, META-ROADMAP §"Round 15.5 —
The fight lab", signed as amended at 188a; the signed design,
`archive/round-15-spec.md`, Open, B; its measurements,
`archive/worklog-phase-183.md` §182, from "The balance system, from scratch"
on; what the split left of the pilot, `archive/worklog-phase-188.md`, "The
kickoff's audit" (its scripts are in `scratch/182/`, off git); TODO's Round
15.5 rows, the panicking camp member's first; `process/planning.md` "Phase
kickoff" and "The artifacts" (the spec first).

### The spec proposed, and its premises at HEAD (2026-12-29)

Read at `66786178`, on the PC, 11 processes at most, the plain bot of
§182's walks (the 92c2 vector, no orders, no lookahead). The scripts are in
`scratch/189/`; `mk.mjs` makes the lab's harness, a copy of
`tests/fuzz/harness.ts` that can start from a save, hands a save out at
each map node, and takes a named first node.

**Fights from saves** (`doors.ts`, `lab.ts`).

- *The supply.* Seeds 1 to 440, 196 s on 11 processes (3.4 CPU s a run), 97
  won, 4,329 saves at a fight's door, about 24 kB each before the results:
  2,206 in act 1, 1,405 in act 2, 718 in act 3, from 440, 251 and 121 runs.
  Every act 3 encounter in the pools has 20 or more. So carrying on past a
  defeat isn't needed, and the fights that remain are the ones a living run
  meets.
- *The repeat.* Every fifth save not on an event node: 667 of 667 give the
  run's charges, turn by turn. Control, the same on fresh dice: 12 of 168.
- *The events.* 996 of the 4,329 fights open from an event node, where the
  bot's own draw picks the choice, so a save on the map doesn't repeat
  them. The lab's has to be taken as the fight opens.
- *The noise*, on a deep pool (1,000), five saves for each of 30 act and
  encounter pairs, 150 in all: a fight's cost has an SD of 5.8 inside an
  encounter. The same save on fresh dice differs by an SD of 9.4; on the
  same dice with the enemies' levels at × 0.9 and × 0.8, by 5.6 and 5.6
  (saved 1.18 and 2.46). So ± 0.5 at one SE takes about 125 pairs on the
  same dice and 350 on fresh. 0.28 s a fight: 30 pairs × 10 doses × 125
  saves × 2 is 5.8 CPU hours, about 32 minutes on 11 processes, less if
  the unchanged side is fought once.
- *Another encounter from a save* of its act and kind, 60 fights each:
  Cats 22.8 ± 1.3 (23.2 ± 0.8 in the runs), the act 2 Artillery Company 7.5
  ± 0.7 (6.4 ± 0.3), the Plague Doctors 4.4 ± 0.5 (4.9 ± 0.5). The runs'
  pools can run out, which caps their costs.
- *The trap* (`stats.ts`). A save holds each unit's rolled stats. On 40
  saves with an officer or a druid, which no wave or camp fields, +20
  constitution in the catalog changed 0 fights; the same +20 written into
  the saved deck changed 27. `rollUnit` draws eight numbers a level
  whatever the growth rates, so a deck rebuilt from types and levels on one
  seed stays paired.

**The bands** (`bands.py`, 180i's two arbitrated walk rows, 240 runs). The
sheet's `pacingBands` are turns a won fight, not morale; this session first
read them as morale. The cost bands are BALANCE's (4, 12 and 20, half to
one and a half times), read against act 1 only since §148. Against them in
every act: 25 of 32 act and encounter pairs with eight fights or more are
in or near, two are high and five low (the spec's table, and the Bandit
Queen at 9.5 ± 0.5). By act, 1 to 3: normal 3.5, 4.6, 3.7; elite 11.3,
12.0, 9.0; boss 12.3, 13.1, 9.5.

**The cases from play.** A read-only agent swept the docs for the user's own
calls; it found 21 and 10 "about right", and could not read the largest
worklogs end to end, so a case may be missing. The spec has four whose
old numbers can be put back today, and Dis Pater, whose numbers haven't
moved. I read each one's passage in its file: `archive/post-118-worklog.md` (Mars), `archive/worklog-phase-145.md`
(Cats and the rats), `archive/post-60-worklog.md` (Infernal Column),
`archive/post-109-worklog.md` (Dis Pater). The settings before the change are
in `9bf51cd8`, `0b9a326c`, `937a9519` and `36bb95fa`. Left out: calls that
rest on rules since replaced (the July bosses, before the casualty rule),
and calls about a status lock more than strength (§154). No call was found
on an event, or on a packet other than the miner, which became Dis Pater.
None of the five has been run in the lab.

**Not measured:** the searching bot from saves; an item's or an event's
worth from saves; and the bot against the user, which waits for their backup
file.

### Calls 2 to 6 signed, and a curve for the acts (2026-12-30)

The user: "2-6 are signed as leaned! As for 1... Actually, we want the acts
to get harder, at least a little. What do you think would be a reasonable
difficulty curve?"

Measured on 180i's two arbitrated walk rows, 120 runs each
(`scratch/189/curve.py`): every act a run entered is replayed on paper, its
fights' costs scaled by act and kind, the healing between fights kept. A run
spared the death it met goes on with another run's tail from the same act
and row. The deploy vector first, the regen vector second:

| each fight's cost | act 1 cleared | act 2 | act 3 | the whole run |
|---|---|---|---|---|
| today (the control) | 96 / 79 % | 80 / 49 | 92 / 76 | 71 / 29 |
| act 1's average in every act | 96 / 79 | 97 / 78 | 90 / 72 | 84 / 45 |
| × 1.1, × 1.2 | 96 / 79 | 91 / 71 | 81 / 59 | 71 / 33 |
| × 1.15, × 1.3 | 96 / 79 | 85 / 58 | 76 / 48 | 62 / 22 |
| × 1.25, × 1.5 | 96 / 79 | 79 / 42 | 69 / 28 | 52 / 9 |
| every fight at the bands' middles, 4, 12, 20 | 87 / 62 | 76 / 40 | 77 / 50 | 50 / 12 |

- *The control.* The runs themselves won 84 and 35 of 120, 70 % and 29 %,
  and entered acts 2 and 3 at the shares above.
- *Today has no curve.* Act 2 is the hardest for both, and act 3 costs less
  than act 2 in all three kinds. Act 2's excess is in its normal fights, and
  Ronin vs Mages carries it: without it they average 3.2.
- *The limits.* The whole-run figure multiplies the acts, as if the decks
  that reach act 3 stayed the same, though an easier act 2 would send weaker
  ones. The bots' choices don't answer the change either. The lab's whole
  runs, before and after, are the test.
- *The lean,* × 1.1 and × 1.2, is the rise that leaves the whole run where
  it is. Escalation is where the game gets harder as a whole.
