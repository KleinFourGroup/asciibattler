# WORKLOG — Round 15.5 (The fight lab)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 15's phases are
[archive/worklog-phase-183.md](worklog-phase-183.md) (the kickoff,
§182, with the lab's design and its pilot, and §183) to
[archive/worklog-phase-188.md](worklog-phase-188.md) (the close,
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

### The curve signed (2026-12-30)

"Signing the gentle curve, Claude!", to the one question of the message: act
2 a tenth harder than act 1, act 3 a fifth. The spec is signed whole. The
charter's two missing dials went with it, since saves cover both
(META-ROADMAP), and the question of where the first list lands left its
decision points.

### The audit finished (2026-12-30)

Read at `914ef056`, no file under `src` or `config` changed since the
spec's reads. The scripts are in `scratch/189/`; 11 processes at most.

**What the lab needs from the code.** Three options on the harness's
`runOne`: start from a save, hand one out as a node is picked, and name the
first node. Nothing in `src`. The rest is new files beside the harness.

**A changed number.** `patch-hook.mjs` patches a config file as Node loads
it, so everything the game derives from it at load is right, in a process
that plays one version. Known answer: the healer's magic, 4 as shipped,
reads 99 in the catalog and in a rolled unit once patched to 99. The
fuzz's own `--set` reaches four files' plain numbers and no unit, encounter
or item.

**An item or a unit added to a save** (`worth.ts`, 264 saves spread over the
runs, a deep pool, the same dice, the plain bot):

| added | morale saved a fight (± 1 SE) | SD of a pair | pairs for ± 0.2 |
|---|---|---|---|
| Minerva | 2.23 ± 0.29 | 4.4 | 480 |
| Leech Jar | 1.74 ± 0.34 | 5.2 | 670 |
| Diana | 1.10 ± 0.25 | 3.9 | 390 |
| Janus | 0.38 ± 0.33 | 4.9 | 600 |
| a healer | 0.01 ± 0.35 | 5.8 | 830 |
| a shaman | −0.36 ± 0.43 | 7.0 | 1,230 |
| a mercenary | −0.48 ± 0.37 | 6.1 | 930 |
| a catapult | −1.19 ± 0.40 | 6.5 | 1,050 |

- *A unit's worth needs a baseline.* None of the four, at the deck's median
  level, reads as a gain, likely because each copy more is a draw fewer of
  the rest. So a
  unit is read against the average draftable in its place, as the pilot
  did, with "against drafting nothing" beside it. Four units only.
- *The price of a full reading:* 23 draftables at 1,000 pairs and 14
  daemons and 9 packets at 600 are about 37,000 fights, near 25 minutes on
  11 processes at the 0.43 s a fight read beside the searching bot (an
  estimate).

**Fights that open from an event** (330 of 330). The node made a plain
battle and its encounter forced costs −0.22 ± 0.26 against the run over all
of them, but +1.94 ± 0.93 on Rats' Nest (36), so an event's effect before
the fight can matter. Their save is taken as the fight opens.

**The searching bot from saves** (66 fights, the shipped script set):
repeats itself 17 of 17, saves 3.32 ± 0.87 a fight over the plain bot (2.54
± 0.31 in December, on other decks), 4.1 s a fight. So the level of all 30
act and encounter pairs at 125 saves is about 4 CPU hours, 25 minutes on 11
processes. I first ran it on the five default scripts, which read 0.30 ±
0.20, and logged the slip.

**What pays in bits** (`bits.ts`, 77 seeds of whole plain runs). Moneta from
the start wins 18 against 12, 100 more bits 16. A pair's SD in wins is 0.31
and 0.46, so ± 2.5 points takes 150 to 340 seeds, 2 to 4 minutes an item.
**The plain bot leaves 155 bits unspent** and buys 4 times a run, so it
reads anything that pays in bits too low until it spends them.

**The old instruments.** The board and its sheet, the prior table, the
roster table and five stored weight files are read by the fuzz's own files
and, outside them, by four tests, the stat-sheet tool, `perf-oracle.sh` and
six docs. The look-ahead bot reads the prior table (`rollout/evaluator.ts`), so the table can only go once
something replaces it there.

**TODO's Round 15.5 rows**, each with a place in the cut below: the camp
member 190b; the seed rescan 190a; the telekinetic and the cavalier 191a;
the fire channel 191b; `fights.csv`'s outcome and `--report`'s guard 193d,
closed if the board goes; the `hcloud` guard and a box's pace §194, before
its first box. No box before then.

**Not measured:** the bot against the user, which waits for their backup
file; the packets; an event's choices.

### The cut, put to the user (2026-12-30)

§190 to §193 in steps, since each is known; §194 and §195 as charters, cut
at their own kickoffs. Predicted for all of it: no save bump and no new RNG
stream; the smoke fires on 190b and 190c.

- **§190 — the bench.** *190a* (`none`): one script that rescans the tests'
  hand-picked seeds, since 190b and every signed list move them. *190b*
  (`none`): a panicking camp member no longer trades places with a wall,
  its failing test first; only runs with one move; the corpus row of 183a
  is taken again. *190c* (`none`): the harness's three options, the fuzz
  diff identical with its failing control. *190d* (`none`): the supply, one
  command that plays plain runs and keeps their saves, an event's fight
  saved as it opens. *190e* (`none`): a fight with one side changed: the
  patched file, the deck rebuilt from types and levels on both sides, a
  pool too deep to run out, the unchanged side fought once and kept. Its
  checks: the runs repeat, and a unit's changed stat shows, the trap being
  the failing control. *190f* (`stop`): the first page, every encounter
  against the signed curve, with the searching bot for the level and beside
  each number which fights, which bot, how many paired and what differed.
  Every later page takes its form. Its risk: act 1 read from saves has to
  come out near the signed 3.5, 11.3 and 12.3, or the difference goes to
  the user there.
- **§191 — what everything is worth.** *191a* (`none`): units, by act.
  *191b* (`none`): the daemons and packets that act in a fight. *191c*
  (`none`): the bot drafts and buys by those numbers in place of the weight
  files, and spends its bits, held against both files on the same seeds.
  *191d* (`none`): events, each choice forced from the same save, and what
  pays in bits, on whole runs with that bot. *191e* (`stop`): the first full
  reading; the user sets how far from its rarity or price is too far, and
  when an event's choice is one-sided.
- **§192 — changes.** *192a* (`none`): for each flag, a ladder of doses on
  each of its numbers, on the same fights. *192b* (`none`): the best
  together on fights held back, then on whole runs before and after. *192c*
  (`batch`): a practice list on Ronin vs Mages, no row of it to sign.
  Script: does each row say what changes, what that does, what else it
  moves and how sure it is; wrong is a row you couldn't sign without asking
  me something.
- **§193 — the proof.** *193a* (`none`): the five cases from play, with what
  counts as agreeing committed before any is run. *193b* (`none`): another
  session changes numbers in a copy of the game and seals what it did; the
  lab's flags and ways back are committed before the seal is opened. *193c*
  (`stop`): both, beside the user's own calls, shown then; does the lab
  pass, and which parts of the old system go, by name. *193d* (`none`): the
  retirement as signed. If the lab fails, nothing is retired and the round
  goes back to what failed.
- **§194 — the player of the final runs.** The research phase, on the terms
  of Round 15's spec, B7. Its kickoff sets its scope, its clock and its
  aim, for which the user's own finished runs are replayed at their tag.
- **§195 — the first list.** A full reading, the list signed row by row,
  whole runs before and after, the win-rate bands signed again, an upload,
  the round's close.

Two leans put with it. *Who plants the blind changes:* a separate session,
not the user, whose calls are a test of their own. *When the user's calls
are shown:* at 193c, not at 191e, so nothing between can lean on them.

### The cut signed (2026-12-30)

Signed in three turns. "Signing everything conditionally", with two
questions; "signing the change to 1"; then "So that plan works, Claude! 😁
Signed!". What the questions changed:

- *The box launcher* sets the `asciibattler` context itself, whichever is
  active, in place of a refusal, and moves from §194 to 190a.
- *The user's own runs.* They asked whether the new bot would play old
  versions, and said most of their play has been testing. It won't, and I
  had passed over that. Read at the tags: `0.7.0`'s `src` and `config` are
  those of Round 14's last commit, and `config` is unchanged since, so the
  bot can fight a `0.7.0` run's fights on that code; `0.6.0` differs in 12
  config files and both save formats. The game also keeps no run that was
  quit or restarted (`Game.ts`), so most testing isn't in the file. So old
  history is dropped for about five full runs played normally on `0.7.0`
  before §194, losses counted. 5 × 17 fights at an SD of 7 a pair is ± 0.8
  morale a fight (an estimate: the SD is between two bots, not a bot and a
  person).
- Both leans signed: another session plants the blind changes, and the
  user's calls are shown at 193c.

## Phase 190 — the bench

### 190a — two scripts (2026-12-30)

- *The launcher.* `box-launch.sh`, the one script that calls `hcloud`, sets
  the `asciibattler` context itself. This PC's active context was another
  project's when I looked. Control: a stub `hcloud` on the path sees the name
  from the new script and nothing from the old; a context the machine lacks
  fails before anything is created.
- *The seeds.* The 16 hand-picked seeds and what each must do are in
  `tests/seeds/`; `npm run reseed` replays them, tries more seeds for the
  ones that no longer serve, and writes the shortest by ticks, which are the
  same on every machine. The five chaos seeds are chosen together. The six
  test files read them there, so 45 lines of old picks went out of
  `chaos.test.ts`.
- *Proof.* Five bad seeds planted: the tests failed in three places, the
  script named four of the five as broken (the fifth served after all), and
  replaced them. Every slot picked again from 60 seeds: the six files pass,
  and the runs they play total 65,000 ticks, from 107,000 (18 s for the six files, from 54). A repair took 100 s
  for four slots, the full pick 5 min 20 s.

### 190b — the camp member and the wall (2026-12-30)

A boxed-in panicking camp member no longer takes scenery for the ally it
swaps back with; it stays put, and still swaps with another camp member
(`fleeSwapProposal`, one check, its failing test first).

- *Only those runs move.* 124 runs on the old code and the new: 80 of the
  chaos driver's with banshees on the roster over five layouts, 44 of the
  plain bot's. Ten differ, and they are the ten where the old code swapped a
  unit with scenery, 3 to 39 times each. No plain run is among them, so
  July to December's boards stand. The six test files' 16 seeds all hold.
- *The corpus.* 1 of 35 journals differs, 183a's. It is recorded again on the
  fixed code, and with the fix taken out it differs from battle 2 on. Its
  check counted the swaps, so it is gone. No shipped content now shows
  whether a camp member and scenery stand on one side (`sameSide`);
  `camps.test.ts` holds the rule.

### 190c — a run opened from a save (2026-12-30)

Three options on `runOne`: `start` (a save's text), `firstMove` (the node or
the event option to send first) and `onMove` (called as each move is about
to be sent, to take the save; it may stop the run there).

- *A move, where the cut said a node.* An event's fight opens on an event's
  option, so a save taken as the option is about to be sent opens that fight
  as it was: the same step serves both.
- *Proof.* 70 runs on two arms (greedy and random over a short walk; the
  plain bot at full length), byte for byte the tree before in every table but
  the wall-clock one. Control: one extra draw at the fourth move, and every
  one of those tables differs.
- *The test* (`harnessStart.test.ts`) opens each move of a run again: every
  fight repeats turn for turn, an event's included, and one save played on
  reaches the run's own end.

### 190d — the supply (2026-12-30)

`npm run lab -- supply` plays whole runs with the plain bot and keeps, for
every fight, the save as the move that opened it was about to be sent, and
that move. The lab is `tests/lab/`, its files go under `output/lab/`.

- *The first one:* seeds 1 to 660, 287 s on 11 processes, 135 won, 382 and
  175 of them reached acts 2 and 3; 6,448 fights.
- *It repeats* (`npm run lab -- check`): 72 of 72 fights opened as saved
  charge what they charged in the run, turn by turn, 15 of them an event's.
  Control, on other dice: 6 of 72.
- *An act's own encounters are met unevenly*, the Infernal Column 13 times
  from a node in act 3. So a fight can take another's door, of its act and
  kind: 25 encounters read from up to 60 of their own doors and 60 borrowed
  differ by no more than chance (chi-squared 27.2 on 24). A boss is drawn as
  its act opens, so a boss borrows none.

### 190e — a fight with one side changed (2026-12-30)

A process plays one version of the game: its config files are patched as
Node loads them, so everything derived from them follows. Both sides of a
comparison rebuild the deck from types and levels, on dice of the save's
own, and get 960 more morale and as much more of its maximum, given as the
fight opens and not in the save, since an event's option can ask how much
morale the run has.

- *A changed stat shows.* The druid, which nothing but a deck fields, given
  20 more constitution: 17 of 60 fights with one in the deck move. Control,
  the saved stats kept: 0 of 60.
- *Rebuilding* moves a fight's cost by 0.00 ± 0.83 on average. A measured
  fight repeats in another process, 60 of 60 with the plain bot and 20 of 20
  with the searching one.
- *Every fight is kept*, by supply, patch, options and a digest of the code
  and data it was fought on, so the unchanged side is fought once and a
  longer reading adds to a shorter one. A change to a comment under `src`
  starts again.
- *Refused rather than read as "no effect"*: a patch whose path leads
  nowhere, one to a file no fight loads, and a pool that wasn't made deep.

### 190f — the first page (2026-12-30)

`npm run lab -- levels` fights every encounter from up to 125 doors of its
act with each bot and writes `output/lab/pages/levels.html`: each act's
average fight against the signed curve, every encounter on its band, and at
the foot which fights, which bot, how many paired and what differed. 6,050
fights, about 35 minutes on 11 processes, and 7 seconds once they are kept.
The numbers are in BALANCE (2026-12-30).

- *Act 1 read from saves is where it was signed.* 3.5 ± 0.1, 10.5 ± 0.4 and
  12.7 ± 0.4 against 3.5, 11.3 and 12.3. Over all acts, the 32 encounters
  that December's two arbitrated walks also have differ by no more than
  chance (chi-squared 29.4), −0.01 ± 0.13 on average, though the lab's decks
  are the plain bot's.
- *Two ways to count.* The signed numbers stop where a run's morale ran out;
  the lab's fights go on. The averages are held against the curve the first
  way. An encounter is judged by the whole fight, which doesn't depend on
  the morale it is entered with; the other way changes none of the 37
  verdicts.
- *A flag needs two standard errors* past the band, and 20 fights. Fewer
  says "too few to tell", nearer says "on the line".
- *The user's own calls come first.* The page folds the encounters away and
  asks for the calls above the fold. They aren't quite blind: the signed
  spec's call 1 already names six fights and how the old walks read them.

**Signed** (2026-12-30): "My calls are written; the form works, Claude!"

### The shape by kind, asked by the user (2026-12-30)

With 190f's sign the user asked why elites are "extra bosses", when they
remembered normal, elite and boss nearer 1 : 2 : 3. They remembered right.

- *2026-06-21 (X3):* 3 / 6 / 10 of a pool of 20, set with them: 1 : 2 : 3.3.
- *2026-11-05 (§148):* 4 / 12 / 20 of 40, 1 : 3 : 5, on the session's lean
  ("C sounds good to me, Claude! Signing your lean!"). It kept each kind
  where act 1 had it; the arm that kept X3's ratios was 5 / 10 / 16.5.
- *Today's curve:* 3.5 / 11.3 / 12.3, act 1's averages as they stand. By
  December's walks bosses had come down from about 19 to 12 and elites only
  from about 13 to 11. The question I put was about the rise from act to
  act; the shape was in the spec's table, and my message didn't point at it.

*Proposed:* **4 / 8 / 12 in act 1, × 1.1 and × 1.2 as signed**, so 4.4 / 8.8 /
13.2 and 4.8 / 9.6 / 14.4, each fight still within half to one and a half
times. On the paper replay of §189 (`scratch/190/shape.py`), deploy vector /
regen vector:

| act 1's shape | act 1 cleared | act 2 | act 3 | the whole run |
|---|---|---|---|---|
| today | 96 / 79 % | 80 / 49 | 92 / 76 | 71 / 29 |
| the signed curve | 96 / 79 | 91 / 71 | 81 / 59 | 71 / 33 |
| 4 / 8 / 12 | 99 / 84 | 91 / 70 | 81 / 54 | 73 / 32 |
| 3.5 / 7 / 10.5 | 100 / 95 | 98 / 82 | 87 / 74 | 85 / 58 |
| 4 / 9 / 14 | 98 / 75 | 83 / 56 | 79 / 43 | 65 / 18 |

- *Why those numbers:* an act costs what the signed curve had it cost (act 1
  30.6 against 30.8 for the one vector, 39.4 against 39.6 for the other).
  The elites' relief pays for normal fights half a morale dearer.
- *What it moves on 190f's page:* the Cats read too hard and the Brigand
  Champions on the line; the Bandit Queen, the Vermin Lords and the Dark
  Magic Posse come into their bands.
- *Not in the test:* the routes. An elite pays a sure daemon, and at 8 a
  detour is a better deal than at 11, so more runs would take it.

**Signed** (2026-12-30): "Signing 4/8/12, and if the overall win rates look
too soft there, we'll scale it up." Of the first sign: "I signed something I
didn't fully understand 😂 I take this as more proof of the necessity of the
balancing overhaul!" The win rates are read on §195's whole runs, and the
whole curve scales together (`RISE` and `ACT_ONE` in `tests/lab/curve.ts`).
190f's kept fights read against it: 5 of 37 verdicts move, those named above.

## Phase 191 — what everything is worth

### 191a — units (2026-12-30)

`npm run lab -- units`. A fight from the lab can now be fought with one
thing changed in what the run holds: a unit more or fewer, a daemon owned or
not, a packet more and fired. Every draftable unit was added in turn to the
same 1,200 decks, 400 an act, at the level a recruit arrives at on average,
and read against the deck without it and against one more card drawn at
random from the draft. The table is in BALANCE, 2026-12-30.

- **Three rares are the worst cards in the draft**, over the average
  draftable: the telekinetic −1.67 ± 0.09 morale a fight, the cavalier
  −0.74 ± 0.09, the catapult −0.70 ± 0.08. They were the pilot's bottom
  three and, two of them, the old prior table's three times running.
- **Rarity doesn't show in worth.** The middle of each tier: commons −0.11,
  uncommons +0.23, rares −0.18, legendaries +0.03. A fall costs the pool the
  unit's power, 1 for a common and an uncommon, 2 for a rare and 3 for a
  legendary, so a rarer unit has to do more to break even. How much of the
  gap that is hasn't been measured.
- **The best is a common**, the healer: +0.49 ± 0.07.
- **One more card is worth about nothing**: the average draftable over
  drafting nothing reads +0.08 ± 0.15 over the three acts. What a draft gives
  is the choice among its cards.
- **A unit's level is worth nothing.** Every wave's level budget is the
  roster's mean level times a factor (`resolveLevelBudget`), so one unit's
  higher level raises every enemy. A halberdier, a mage and a mercenary nine
  levels up save −0.30 ± 0.13 more than at a recruit's level (100 decks an
  act). A recruit's level bonus is a gift that takes itself back.
- **The plain bot is enough for this.** The searching one, on 150 of the same
  decks, orders the 23 units the same way (correlation 0.91; what is left
  over is noise, chi-squared 14.8 on 22), at a tenth of the speed.
- *Copies:* each one the deck already holds takes 0.05 ± 0.03 off a unit's
  worth, so no rule about copies is built.

The checks that go with it: the Leech Jar owned makes a fight 2.50 ± 0.48
cheaper, and its control, a daemon that pays in bits, moves 0 of 60. A test
caught a hole in the packet's own guard: a packet the game had refused
counted as fired when the bot fired another after it.

### 191b — items (2026-12-30)

`npm run lab -- items`. Eight daemons do something in a fight; each was
owned and not owned in the same 1,200 fights. Eight packets do; each was
fired once, as the fight opens, on the best unit for it. The rest pay in
bits, change what is on offer or heal, and are 191d's. BALANCE, 2026-12-30.

- **Mars is worth about twice any other daemon**: +2.75 ± 0.21 morale a
  fight, +4.30 in act 1 and +8.80 ± 0.88 against a boss, at the same price
  (40) as the Leech Jar's +1.43, Diana's +1.05 and Janus's +0.64.
- **Hecate is worth nothing** (−0.05 ± 0.12) at 40 bits, and costs a run
  morale in act 1 (−0.72 ± 0.26). That is a bug's doing (below): with it
  out of the way Hecate reads +0.67 ± 0.08.
- **Two packets do four times what the others do.** The Leech and Venom
  packets save 4 to 5 morale in an elite's or a boss's fight, for 15 bits.
  No other saves more than 1.7.
- **A packet belongs to an elite or a boss.** In a normal fight every one of
  them saves a quarter to a half as much.
- **The searching bot orders the items alike and gives most of them less.**
  On the same 60 fights as they came and 180 of the packets', it loses 8.9
  morale where the plain bot loses 13.2, and the Leech packet saves it
  1.76 ± 0.34 against 3.26, Venom 1.56 against 2.63, the Leech Jar 1.50
  against 2.63. So the size of an item's worth goes with how much morale the
  player is losing, and what compares is its share of that.
- *The two redraw daemons and the two packets that touch the hand* are read
  with the plain bot's simple redraw rule, so theirs are the least a player
  gets from them.

**Two idols on one unit overwrite each other.** Mars, Diana and Hecate share
one buff key, `honed`, and a buff that meets its own key keeps the newer
one's stats and adds up the count (`mergeEffectInto`). Mars and then Hecate
on one unit gives +8 magic and no strength, where the card should show +4 of
each. §151's audit read the badge as showing both; it doesn't. The bot walks
into it whenever no card in hand uses magic, since it then puts Hecate on the
best card, which is Mars's. Fought again with a key for each idol, which only
the lab's copy of the data has, Hecate is worth +0.67 ± 0.08 (act 1: +0.67
where it was −0.72) and Diana +1.16 ± 0.10 where she was +1.05. The game isn't
changed: it is a row for the first list, or a fix the user asks for sooner
(TODO).

### 191c — the bot chooses by it (2026-12-30)

`tests/lab/valued.ts`, by the numbers `npm run lab -- worths` writes to
`worths.json`. It drafts the card that saves the most morale over the fights
still to come and passes on one that costs; at a port it buys the most morale
for its bits, as long as something there is worth having; it keeps a packet
for an elite or a boss, and fires it in a normal fight only for want of room.
Paths, events, redraws and empowers stay the plain bot's, and it gives no
orders.

On 440 seeds that neither the numbers nor the tuning had seen (3001 to 3440):

| | Runs won | Act 1 cleared | Act 2 | Act 3 | Bits left | Bought | Drafted |
|---|---|---|---|---|---|---|---|
| The new one | **41.6 % ± 2.3** | 78 % | 63 % | 84 % | 96 | 9.0 | 9.8 |
| The plain bot (92c2's weights) | 20.5 % ± 1.9 | 60 % | 46 % | 75 % | 129 | 4.8 | 7.2 |
| 59-regen's weights | 1.6 % ± 0.6 | 32 % | 14 % | 35 % | 148 | 0.3 | 4.8 |

It wins 113 seeds the plain bot loses and loses 20 the plain bot wins (sign
test, p < 0.001). So it is the lab's bot between fights from here on, and the
units' and items' numbers have passed a test they could have failed: they were
measured one fight at a time and they win whole runs.

- *The two dials stay at nothing.* A bar a card must clear to be drafted, and
  one a bit must buy, were tried at two values each on 330 other seeds: 43.0
  to 46.4 % against 44.2 % with neither, which is all inside the noise (± 2.7).
- *It still ends with 96 bits.* The likely reason, not checked, is that they
  come in after the run's last port.
- *It wins about twice as often with the same play in a fight.* What a player
  chooses between fights is worth as much as that, before any order is given.

### 191d — events and bits (2026-12-30)

`npm run lab -- payoffs` and `events`: the rest of a run, played again from a
save with one thing changed, on runs of the new bot (seeds 1 to 440, 211 of
them won, 4,334 saves).

**What is counted** is the morale the rest of the run pays, in a pool too deep
to run out, not whether it was won. Tried on 80 runs before anything was read:
50 bits stand 3.6 standard errors clear by morale paid and 1.1 by runs won;
Mars 7.5 and 5.8.

**Bits are worth something in act 1 and nothing after it.** 50 more in hand
save a run 9.6 ± 1.9 morale from the start of act 1, 1.5 ± 1.2 from act 2 and
−0.8 ± 0.6 from act 3. The bot enters act 2 with 66 bits it hasn't spent and
act 3 with 87 (medians), so more of them buy little. That is this bot's
shopping: it buys nothing it has no number for.

**What pays in bits or in offers**, from the start of act 1: Dis Pater +12.4
± 1.8, the Patrician's Seal +5.1 ± 1.8, Portunus +4.2 ± 1.4, Moneta +4.1 ± 1.7,
the Cornucopia +2.8 ± 1.9, Laverna +2.1 ± 1.2. Mars, read the same way, is
+32.6 ± 2.6 and the Leech Jar +18.9 ± 1.9: three quarters of what their single
fights add up to, and daemons read in fights are scaled by that (`runScale`)
wherever the two kinds meet.

**Events, twice.** Each of the 45 ways through the 17 events is played from
the same saves up to the next step on the map, and what the run then holds is
priced by the other readings; and the rest of the run is played out to check
that. Across all of them the runs give 1.02 ± 0.10 of what the prices say.

- *One pair disagrees for sure*: rescuing the Hostage Trio prices as even
  (+0.3 ± 0.3) and costs 8.2 ± 1.9 more by the runs. 2.9 of that is its own
  fight. For the rest, the save after the rescue was played on with its parts
  undone one at a time: without its new units −1.3 ± 1.9, with the old levels
  −1.8 ± 1.9, and the rescued deck in the run that turned away −0.1 ± 1.5. No
  part of it carries the cost, so a good share of it looks like chance, and
  the page marks the event as unsettled.
- *Levels again, for whole decks.* A deck one level up pays a run 1.2 ± 1.6
  more than the same deck, three levels up 0.5 ± 1.6 more; in single fights,
  eight levels up costs 0.92 ± 0.26 more a fight. Experience cancels itself.
  A first try read −7.6 ± 1.8 and was wrong: it raised the level number and not
  the stats.
- *The Talented Farmhand's prodigy is a trap.* 25 bits for a unit that costs a
  run 6.8 ± 0.5 morale, 7.1 ± 2.1 by the runs: strength 2 at level 1, and 3
  morale each time he falls. Ten levels above the deck he breaks even.

### 191e — the first full reading (2026-12-30, signed 2026-12-31)

`npm run lab -- worth` writes `output/lab/pages/worth.html`: units against
their rarity's middle, items against their price, events by what each way
leaves. The user signed all three numbers as leaned ("I agree with these
lines"); each, and what it flags:

- *A unit* is flagged when it stands surely more than 0.35 morale a fight from
  its rarity's middle: the telekinetic (−1.50), the cavalier (−0.57), the
  catapult (−0.52), the healer (+0.60).
- *A daemon or a packet* is flagged when what it saves for its price is surely
  over twice, or under half, the middle of its kind: Mars (4.3 times), Minerva
  (2.5), Hecate (0, the bug above); Patch (4.9) and Venom (2.6). The Leech Jar
  (2.3), Laverna (0.3), Leech (2.2) and Cull (0.3) are on the line.
- *An event* is one-sided when one way is best on nine saves in ten and leaves
  at least 2 morale more than the next that differs: the Talented Farmhand
  (6.7), the Silent Mage (3.6), the Orange Mob (3.4), the act's first event
  (2.8) and the Pitcher Plant (2.7).

The rule signed for rarities, each middle above the one below, fails for rares
(−0.18, under the commons' −0.11) and legendaries (+0.03, under the uncommons'
+0.23), whatever the bar.

### What a level is worth (2026-12-31, after the stop)

At the stop the user called levels not mattering "very concerning, and
indicative of us needing a deeper mechanical change", and asked whether
looking into it fits this round. Read before answering
(`scratch/191/levelworth.ts`, `levelspread.ts`; BALANCE, 2026-12-31):

- **A level is worth something; the enemies take it back.** The whole deck a
  level up, against the wave the deck as saved would have met, saves 1.28 ±
  0.17 morale a fight, and three levels up 2.98 ± 0.22, about what Mars does.
  With the wave following the deck, as in the game, the same three levels read
  −0.34 ± 0.21 (191d).
- **All 46 waves follow the roster's mean level**, so nothing that gives levels
  helps: a fight's XP, a rest's, a recruit's bonus level.
- **It was chosen, and noticed.** The budget was tied to the average level as
  "the clean curve we want" (`archive/post-f-roadmap.md`), and on 2026-06-10 a
  level-10 roster read the same as a level-5 one, "a treadmill, the matchup is
  RELATIVE" (`archive/balance-h7c-O-log.md`).
- **Runs lie close together in level**: at one place on the map the plain
  bot's decks spread by a standard deviation of about 0.65, nine in ten within
  about a level of the average. That bot doesn't try to level.

**Signed** (2026-12-31), as a phase between §193 and §194: "Okay, that's
roughly what I was thinking too." The lean it was signed on: enemies follow
the map, each place at the level an average run has there today, behind a
dial from the squad to the map. The user's questions for the phase: "how
frequently in the map enemy level budget updates (per act?  Per hop?  Every n
hops?), and if we need to change the XP curve to  get more evenly spaced
levels". Why there: before the proof it would blur the user's calls and full
runs, which are about `0.7.0`; after §194 the player and the first list would
rest on a rule about to change. §192 goes on, since its list isn't signed.

## Phase 192 — changes

### 192a — doses (2026-12-31)

`npm run lab -- flags` lists what §191's readings put past the signed bars, 20
things, the ones signed at 191e and 190f. `ladders` reads the numbers of each
off the game's own files, tries a few doses of every one on the same fights,
and names one **way back** by rule (`wayBack`): an encounter's dose nearest its
aim, and for the rest the smallest change that reads surely inside the bar, a
price only where nothing else gets there. The rule is there so that §193's
blind test has no eye in it; it isn't a proposal. BALANCE, 2026-12-31, has
every rung.

- **Enemies' levels do the work in the fights that are too easy.** Highwaymen
  and the Deserters barely notice twice the morale or four more bodies; they
  reach their aim at twice and 1.6 times today's levels, and the Wolfpack at a
  third more. §193.5 changes where those levels come from.
- **No number fixes the Plague Victims.** Twice the morale, a third more bodies
  or twice the levels leave act 3's easiest fight between 0.5 and 0.7 morale by
  the plain bot, for an aim of 4.8. It is ghouls and healers, and the ghoul is
  the thing to change.
- **Nor the Silent Mage.** "Try to recruit him" can't recruit him: four times
  in five it costs 2 morale and otherwise nothing, while sitting down with him
  gives morale or a level 10 mage. The least one-sided dose still leaves 2.7
  between them. It wants other outcomes.
- **The rares are held down by what a fall costs.** A rare's fall costs 2
  morale and a common's 1. At 1, the telekinetic gains 0.73 a fight, the
  cavalier 0.72 and the catapult 0.37, which puts the last two inside the bar
  by itself. 191a had left open how much of the rares' gap that is.
- **The telekinetic needs more than one number.** Only a Repulse three cells
  wide gets near its rarity (+0.06 ± 0.15); every other dose leaves it at least
  0.7 under.
- **Mars has to lose three quarters of its strength or cost twice as much**:
  +2 for +4 still saves 2.6 ± 0.3 times what its kind does for the price, +1
  saves 1.6 ± 0.2, and a price of 86 for 40 puts it on the bar.
- **The Talented Farmhand's prodigy** is a trap for the same reason:
  each fall costs 3 morale. At 1 the event is no longer one-sided for sure
  (0.7 ± 0.4 between its ways). His price hardly matters: 6 bits for 25 still
  leaves 6.3.
- **Hecate's zero is the bug in TODO** (two idols overwrite each other), and
  her numbers are not the way to mend it, though four empowers a turn for one
  would lift her to the middle.
- **The rest have an easy dose:** the healer's cooldown at 3 seconds for 2,
  Minerva at +1 defense for +2, Patch healing 2 for 6, Venom at 40 bits for
  15, the Orange Mob's meal healing 8 for 4, the first event's bits at 38 for
  25 and the Pitcher Plant's at 23 for 15.

*Built on the way.* One reader for all four kinds under any change
(`reads.ts`), which the ladders and the list share. A change that something
else uses too, a spell two units cast say, is read against decks without the
unit under the same change, or its effect on everyone else would count as the
unit's own. Four mistakes caught before they reached a number here: a dose
the game refuses (a level cap under zero) killed the run with no word of why,
so a test now puts every dose of everything through the game's own checks; two
changed prices on one list undid each other; a dose of the prodigy's sword read
as today's; and what an event asks was read at each price on the runs that
could pay it, so a lower price looked worse. Both prices are now read on the
runs that could pay either.

### 192b — the check (2026-12-31)

`npm run lab -- list` on every way back 192a's rule named, 19 changes, on 440
runs' fights that no reading and no ladder had used (seeds 661 to 1100), each
change alone and then all of them together; and 440 whole runs before and after
(seeds 5001 to 5440). BALANCE, 2026-12-31, has the rows.

- **A dose found on one set of fights holds on another.** Alone, 18 of the 19
  read inside their band on the new fights, 14 of them surely. The nineteenth
  is the Silent Mage, whose ladder never got there.
- **Together, 15 of 19.** The catapult and Hecate land just outside, too near
  to tell. The Beginning is surely out again, at 3.3 for a band up to 2, and
  the list did that to itself: "A few packets" holds a Patch, which another
  row cuts from 6 healing to 2. Rows that share a thing have to be chosen
  together, and only the column for the whole list shows it.
- **A unit's change reaches the waves that field it.** Six of the other 25
  encounters surely moved. The Dark Magic Posse, the only one with a
  telekinetic, went from 8.3 morale to 13.1, and the Vermin Lords, with four
  slower healers a wave, got easier by 2.2. The Warband Vanguard, the
  Generalissimo and the Witch Hunt rose by 3.2, 2.4 and 3.0; they field
  cavaliers, catapults and prodigies, whose falls the list makes cheaper, and a
  cheaper fall for yours is a longer fight against theirs. That is the likely
  cause and not a tested one: the changes weren't fought one by one here, and
  the Artillery Company, with three catapults a wave, didn't move.
- **All 19 together make the game harder:** the bot wins 30.5 % of its runs
  for 43.6 %, and a run pays 15.9 ± 1.5 morale more. The things past the bars
  were kinder to the player than not. So the first real list needs its whole
  runs read before a row of it is signed.

### 192c — a practice list (2026-12-31)

The page is `output/lab/pages/practice.html`, off git, with one row: 5 mages a
wave for 8 and 8 enemy morale for 13. It reads 4.3 ± 0.5 morale a fight for
14.6 ± 1.1, on an aim of 4.4, and the bot's whole runs go from 43.6 % won to
51.4 %. Beside it stand three changes that could take its place, one of them a
weaker mage everywhere, which leaves the fight at 10.5 and moves five other
encounters. Read against its own script before handing it over: one thing
wrong, a "surely moved" that rounded to +0.1 ± 0.1, so what other encounters
move by now has two decimals. **Its read is open (◐).**

## Phase 193 — the proof

### What counts as passing (2026-12-31, written before anything was run)

**193a, the five cases from play** (`tests/lab/cases.ts`, `npm run lab --
cases`). Each old setting was read from the commit it was played at and is put
into today's game; the bar for each is in that file, and none of them has been
fought. Today's setting is read beside it by the same reading.

| the old setting | from | the lab agrees when |
|---|---|---|
| Mars at +4 strength, +4 range, +8 magic, price 40 | until `9bf51cd8` | it saves surely over 2 times what its kind does for the price |
| Cats: 1.4 of the hand's levels and 1.75 of its bodies (now 1.05 and 1.3125) | `22c8b7c4` | the searching bot's cost is surely over the mean of act 1's bosses |
| Rats' Nest: 1.65 and 2, no cap (now 9 and 1.4, capped) | `22c8b7c4` | it costs surely under act 1's normal band |
| Infernal Column: 1.25 and 1.5, a full weight of reavers (now 1, 1.2, a half) | `5d251319` | in act 3, on fights from every hop, it costs surely over the band, and surely more than today's on the same fights |
| Dis Pater on Escalation 3 | 2026-10-10 | from act 1's start it saves a run at least twice what its price of 40 in bits does, and surely more |

"Surely" is two standard errors throughout. Three things settled here because
the spec left them open:

- *The Column keeps today's 17 morale.* The 10 it had was counted under the
  rule before §91, where a side paid for the enemies left standing.
- *Escalation 3* is played as the game's own difficulty multipliers, which is
  what a level comes to (`withEscalation`; a test holds them equal). Every
  run is played again under it from its first hop.
- *"Far more than its price"* is held against 40 bits in the same runs. Without
  Escalation the numbers of 191d make it about 1.6 times, so the case can fail.

The first case is weak evidence by itself, since today's Mars, which gives the
strength alone, is flagged already.

**193b, the blind changes.** Another session makes five to nine changes in a
copy of the game and seals them: each to one encounter of acts 1 to 3, one
draftable unit or its ability, or one daemon or packet that acts in a fight, by
one or two of its numbers, at least one of each kind, most of them ones a
player would notice (half again as much, a third less, or more) and one or two
subtle (a tenth to a fifth). It reports the copy's path and the seal's SHA-256
and nothing else, not even how many. The lab makes its own supply on the copy,
from the same seeds as today's reading, and reads every encounter, unit, daemon
and packet there by the same bars. In order, each committed before the next is
begun:

1. the flags in the copy, and everything whose reading has moved;
2. the way back for each flag that today's game doesn't have, the dose its
   ladder comes down to by rule (`wayBack`), with no eye on which number looks
   odd;
3. the seal is opened.

What counts, with "moved" meaning that a thing's reading is more than three
standard errors from today's (`npm run lab -- moved`: an encounter's cost, a
unit over the average draftable, and what an item saves for ten bits of its
price, so that a changed thing doesn't move the others of its kind):

- *Found:* a changed thing's reading has moved, the way the change goes. At
  least two in three of the changes the planter meant to be noticed are found.
  The subtle ones are reported and not counted. Whether a found thing is also
  flagged is reported beside it: a change can leave a thing inside its band,
  and then no flag is the right answer.
- *False alarms:* of the things that were not changed and that no change
  reaches (a wave that fields a changed unit is reached), at most one in
  twenty has moved.
- *Ways back:* of the changed things that are flagged, at least two in three
  have a way back that puts them inside their band and goes the way that
  undoes the change. It needn't turn the number the planter turned: too many
  bodies can be answered with fewer levels.

Beside it, as the comparison's own control, the game with nothing changed on
the 440 runs held back for 192b: what "moves" there is how often it cries wolf.

### 193a — the cases from play (2026-12-31)

Run once, after the bars were committed (`ab8b30bf`). **Four of five agree; Dis
Pater misses his bar.** BALANCE, 2026-12-31, has the readings.

- *Mars, Cats, Rats' Nest and the Column* each read the way the user called
  them, by a wide margin. Mars says least, since today's reads the same (4.3
  times its price's worth against the old one's 4.4). The Rats' Nest says most:
  0.13 ± 0.03 morale a fight with its first rats, 4.32 ± 0.35 today.
- *Dis Pater on Escalation 3* is worth surely more than his price, by 8.8 ± 1.6
  morale a run, and more there than without Escalation, as the user felt. But
  that is 1.8 times what 40 bits save, and the bar said 2. The bar isn't moved,
  and he isn't run again on more seeds to see which side he falls on: whether
  1.8 is "far more than its price" goes to the user at 193c.
- *What the miss may say.* Under Escalation 3 the 40 bits themselves save 10.9
  ± 1.5 morale a run, against 6.7 ± 1.2 without it, so a fixed multiple of them
  is a harder bar there. And the bot has no plan for a rich run: the user's
  words were about being able to afford anything. Neither was tested.

### 193b — blind changes (2026-12-31)

*The seal.* The other session's changes are in a copy of the game at
`319d09aa`, outside the repo, and written down in one sealed file whose SHA-256
is `e5f26efba8f369ba3b08281312cfd52c88c41b2085ad26eb7e1cdcd157b3cae2`. It
reported that and the copy's path, and nothing else.

*The control.* The unchanged game on the 440 runs held back for 192b, against
today's reading: **none of 72 things moved**; the furthest, the reaver, is 2.3
standard errors off. Five flags that sit on their line came or went (the
Wolfpack, the healer and Minerva lost theirs, Leech and the discard packet got
one), so a new flag alone says little, and "moved" is the measure that counts.

*First, what the lab finds in the copy*, committed before any way back is
worked out. Its own supply, seeds 1 to 660, against today's reading; BALANCE,
2026-12-31, has all 72. **Eight things moved** by more than 3 standard errors:

| | today | in the copy | standard errors |
|---|---|---|---|
| Poachers, act 1 | 4.91 ± 0.22 | 7.95 ± 0.32 | +7.9 |
| Venom | 3.54 ± 0.16 | 2.17 ± 0.10 | −7.2 |
| Miscreants, act 3 | 6.11 ± 0.46 | 12.67 ± 0.86 | +6.7 |
| Reaver | −0.18 ± 0.07 | 0.43 ± 0.09 | +5.5 |
| Healer | 0.49 ± 0.07 | −0.02 ± 0.10 | −4.2 |
| Ronin | 0.30 ± 0.07 | 0.69 ± 0.08 | +3.6 |
| Brigand Champions, act 2 | 13.74 ± 0.79 | 17.74 ± 0.89 | +3.4 |
| Leech Jar | 4.39 ± 0.32 | 5.85 ± 0.33 | +3.2 |

*Flagged there and not today, seven:* Poachers, the Brigand Champions and the
Miscreants, too hard; the reaver, 0.53 ± 0.09 over the rare middle; the Leech
Jar, 2.7 ± 0.2 times its price's worth; the reroute packet, 0.2 ± 0.1; and
Leech, 2.6 ± 0.1. The last two are flags whose reading hasn't moved. *Flagged
today and not there, three:* the healer, the cavalier and Venom.

*Then, the way back of each new flag*, by rule and committed before the seal is
opened; every rung is in BALANCE, 2026-12-31. The readings are the copy's.

| | in the copy | the way back | after it | band |
|---|---|---|---|---|
| Poachers, act 1 | 7.95 ± 0.32 | the bandit and archer wave's bodies 9 → 5, their levels held | 3.88 ± 0.23 | 2 to 6 |
| Brigand Champions, act 2 | 17.74 ± 0.89 | the enemy's morale 29 → 12 | 9.22 ± 0.55 | 4.4 to 13.2 |
| Miscreants, act 3 | 12.67 ± 0.86 | a wave's levels against the squad's 1.13 → 0.62 | 5.02 ± 0.40 | 2.4 to 7.2 |
| Reaver | 0.53 ± 0.09 | constitution 36 → 27 | 0.10 ± 0.10 | −0.35 to 0.35 |
| Leech Jar | 2.63 ± 0.15 | its fraction 0.18 → 0.09 | 1.31 ± 0.12 | 0.5 to 2 |
| Reroute | 0.24 ± 0.11 | its price 9 → 2 | 1.06 ± 0.48 | 0.5 to 2 |
| Leech | 2.59 ± 0.13 | its rule's fraction 0.25 → 0.125 | 1.46 ± 0.11 | 0.5 to 2 |

Six are surely inside their band; the reroute packet's is inside it and not
surely.

*A gap in what counts, closed here before the seal is opened.* Twelve more
things are flagged in the copy and are flagged today as well, so by the order
above they have no way back from the copy: the Wolfpack, Cats, the Highwaymen,
the Deserters, the Ronin and Mages, the Plague Victims, the catapult, the
telekinetic, Mars, Hecate, Minerva and Patch. None of them has moved. If one
turns out to have been changed, its ladder is climbed after the opening by the
same code, unedited, and it counts like the rest.

*Then the seal.* Opened after `5033ca10`; its SHA-256 is the one recorded at
the top. Eight changes, two of them meant to be subtle. **The lab passes all
three bars.**

| the change | from → to | meant | the reading's move | flagged in the copy | the way back |
|---|---|---|---|---|---|
| Poachers' morale | 20 → 32 | noticed | +7.9 | too hard | fewer bodies, in the band |
| Venom's price | 15 → 24 | noticed | −7.2 | no; today's flag gone | |
| Miscreants' levels | 1 → 1.5 | noticed | +6.7 | too hard | the same number, down |
| Reaver's constitution | 24 → 36 | noticed | +5.5 | too strong | the same number, down |
| Healer's cooldown, seconds | 2 → 3 | noticed | −4.2 | no; today's flag gone | |
| Ronin's strength | 4 → 7 | noticed | +3.6 | no, by a hair | |
| Leech Jar's fraction | 0.15 → 0.18 | subtle | +3.2 | too strong | the same number, down |
| Highwaymen's levels | 1.78 → 1.5 | subtle | −0.1 | too easy, as today | the same number, up |

- *Found:* **6 of the 6** meant to be noticed, each the way it was changed. Of
  the subtle two, the Leech Jar was found and the Highwaymen weren't: they
  cost 0.8 morale before the change, which leaves little to lose.
- *False alarms:* **none of the 55** things that no change reaches; the
  furthest, Elemental Trio, is 2.6 standard errors off. Of the nine waves that
  field a changed unit one moved, the Brigand Champions, who field ronin.
- *Ways back:* **5 of the 5** changed things that are flagged come surely
  inside their band and go the way that undoes the change. The Highwaymen's is
  the one ladder climbed after the opening (levels against the squad's
  0.75 → 1.5: 0.82 ± 0.10 to 3.54 ± 0.33, band 2.2 to 6.6).

*What the flags alone would have said.* Of the six, three are flagged. The
healer and Venom are flagged today, and the blind change happened to cure
both; for the healer it is the very dose 192a's ladder had come down to on the
unchanged game. The ronin is 0.49 ± 0.08 over the uncommon middle, and "surely"
asks 0.51. Three of the seven new flags aren't on a changed thing: the Brigand
Champions, reached; and Reroute and Leech, which sit on their line and hadn't
moved, as five did in the control. So a flag near its line is weak evidence by
itself, and a reading beside the last one is what shows a change.

*What this doesn't cover.* Every change was to one thing's numbers in a fight.
None was to an event, to bits, to a daemon that pays over a run, or to a whole
act at once, and the smallest that was found is a fifth.

*What weakens it*, from the planter's own report after the opening:

- **Venom is no evidence.** Only its price was changed, and the reading divides
  by the price: 3.54 × 15 / 24 is 2.21, and the lab read 2.17. Without it the
  lab found 5 of 5, and the bar is passed either way.
- *The planter knew the lab.* It had read what "moved" means, these bars and
  the lab's worths before choosing. A random draw gave five of the things with
  their sizes and directions. It added three from a second draw, passing over
  one, and set those three's sizes and directions and every exact value itself.
- *The seal's fingerprint* was first committed in `20d37e93`, about a minute
  before the lab's findings, not when the seal was made.

### 193c — the verdict, put to the user (2026-12-31)

*The proof.* Blind changes: all three bars passed (193b). The cases from play:
four of five, Dis Pater missing (193a). The lean: the lab passes.

*What counts for the user's own calls*, written before they are shown. A call
is contradicted when the lab surely reads the other way: a fight called among
the hardest is in the easier half of its act and kind, or the reverse; a unit
or an item always taken reads surely under its rarity's or its kind's middle,
or one never taken surely over it. If more than one in three of the calls the
lab can read are contradicted, nothing is retired and it goes back to the
user. The two readings of a call differ in one way that isn't an error: the
lab says what a thing saves, and a player also takes things for fun.

*What goes*, each with what does its work now:

| part | was for | now |
|---|---|---|
| the board: `tests/fuzz/board/board.ts` and `cli.ts`, `npm run balance:board` | hundreds of whole runs held against a sheet | the lab's readings, and the whole runs before and after a list |
| `signed-sheet.json` | the win rates and bands | the curve and the three bars; win rates are signed again at §195, as planned |
| the prior table, its builder, `npm run prior:table`, `prior-table-v4` and `-v5` | what a unit or an item is worth, 31 to 40 CPU-hours a rebuild | the lab's worths |
| the roster table, its builder, `npm run roster:table`, the fuzz tool's sampled rosters | squads to start a fight with | the saves of the lab's own runs |
| the weight files `85g5-finalist-56.json` and `60-fire-ablated-vector.json` | the board's ceiling and one of its rows | nothing; only the board names them |
| BALANCE.md's protocols for all of these, the rarity protocol included | how to run them | a short section on the lab; the old text goes to `archive/balance-header.md` |

*What stays:* the fuzz harness, the searching bot, the lookahead between
fights and the weight search (both for §194 to use or drop; the lookahead runs
without the prior table), the weight files `92c2-winner` (the lab's plain bot
chooses by it) and `59-regen` (a yardstick for the lab's chooser), the smoke,
the corpus, and the box scripts.

*Three things the old sheet holds that the lab doesn't read.*

- **The user's turns a fight** (normal 2.5 to 3.25, elite 4 to 5, boss 5 to
  6.5) are kept: they move to BALANCE beside the morale bands, and 193d puts a
  column for them on the lab's page of encounters.
- **The three characters.** Every save the lab uses is the Soldier's (all
  10,810 of them), and the old board read all three. The rule that characters
  are within five points of each other stays signed, and §195's whole runs are
  played as all three.
- **What a run banks and fires.** Dropped: a watch on the old bots.

**Signed** (2027-01-01): "2-4, signed. 5, absolutely; I love it! 1,
directionally yes, but since we're going off of my hazy recollections, I don't
think we can quite be precise enough for 1/3." So the lab passes, Dis Pater
stands as a miss that doesn't block it, the parts above go, the turn targets
and the characters' rule stay, and the one-in-three bar is dropped, not met.
192c's page is signed with it.

*The user's calls*, from memory: the page of them was lost in a crash, and they
have seen the lab's numbers since, so they are weaker than calls written blind.
The readings are today's game's, at
`319d09aa`.

| the call | the lab |
|---|---|
| hardest, and the good kind: knockback on a map with an abyss or deep water | **not on average**, below |
| hard, the bad kind: a swarm of mages, as in Ronin and Mages | agrees: act 2's dearest normal fight, 12.9 ± 0.9 against a band of 2.2 to 6.6 |
| the same, one phase of the Bandit Queen | can't say: it reads her whole fight, 10.9 ± 0.4, in her band |
| most elites a bit hard, skipped as not worth it | in part: act 1's cost 10.5 against an aim of 8, act 2's are at theirs, act 3's under it. What they pay for it hasn't been read |
| easiest: a weak melee swarm, the Plague Victims | agrees: 0.3 ± 0.1, the cheapest fight in the game |
| always: healers, gunslingers | agrees: 1st and 6th of 23 units |
| always: stormcallers, shamans; halberdiers mostly | no better than average: 12th, 11th and 15th |
| never: archers and mercenaries, cut from the deck | agrees: both under the average unit, the mercenary the last of the commons |
| best: Patch | agrees: 5.8 times its price's worth, the most of any item |
| Dis Pater, Moneta, the Patrician's Seal | agrees on Dis Pater in act 1 and on the Seal, the best payer after it; Moneta can't be told from the bits she costs |
| worst: the other packets, forgotten | differs on two: Venom and Leech are the best-priced packets after Patch |
| never: Portunus, whose legendaries cost too much | fits: a legendary is no better than an average unit here, though he pays his 20 bits back in act 1 |

*Knockback near an abyss.* The fights were split by map for this, the searching
bot's 5,253 that weren't an event's (`scratch/193/maps.ts`; BALANCE,
2027-01-01). Six maps have an abyss or deep water. There the five encounters
with a unit that pushes cost 0.2 ± 0.2 less than on the other maps, and the
rest 0.4 ± 0.1 less. The Artillery Company, with its grenadiers, is the one
that leans the user's way: 1.0 ± 0.4 dearer, in acts 2 and 3 alike. It was
picked out of seven after looking, so it is a lead and no more. The lab counts
morale, and the call was about fright; the user likes it as it is, so nothing
follows.

*Left for §195's list:* what an elite pays for what it costs; whether the two
packets worth most are ones a player forgets to fire; legendaries.

### 193d — the retirement (2027-01-01)

Deleted as signed, in `4d5b151d`, with the commands that ran each part; the
turn targets went to `tests/lab/curve.ts` first, in `0abec540`. The board's
protocols are in `archive/balance-header.md` word for word, and BALANCE.md
opens on the lab.

*What is kept of them in the code:* the lookahead's scoring can still add a
unit's or an item's worth to a future it weighs. Nothing sets it now. It stays
because §194 may feed it the lab's worths; if that phase doesn't, it goes.

*What stays plays the same runs.* `scripts/perf-oracle.sh` against `6caccc4c`
with a third shape (`--roster`, `--jobs=4`, `--per-encounter`): nine files of
nine equal (the commit's message says eight). Its control, against the parent of the last balance change,
fails on `arm/decisions.csv`. Typecheck, lint, 4,655 tests in 335 files,
`fuzz:smoke` 503 in 55 and `fuzz:jobs-parity` 1; the smoke lost seven files,
the deleted parts' own tests. By accident a second check: 657 of the lab's kept
fights fought again on the new tree, all equal to the kept ones in everything
but their wall clock.

*Turns a fight, read against the targets* (the searching bot, won fights, the
average over an act's encounters of a kind; `npm run lab -- levels`):

| | normal (2.5 to 3.25) | elite (4 to 5) | boss (5 to 6.5) |
|---|---|---|---|
| act 1 | 3.0 | 4.4 | 5.4 |
| act 2 | 3.0 | 4.0 | 5.0 |
| act 3 | 2.7 | **3.2** | 5.1 |

Act 3's elites are short, both of them alike (the Dark Magic Posse 3.1, the
Plague Spreaders 3.2), and they cost less than their aim too, 8.2 against 9.6.
On §195's list.

*A gap the deletion opens.* The prior table's test failed when a new unit or
item had no row. Nothing does that for `tests/lab/worths.json`: the lab's own
bot counts a missing one as worth nothing. A guard is the user's call (TODO,
Round 15.5); it is due before Round 16's first new unit or item.

### The close of §190 to §193 (2027-01-01)

One stretch, closed together: §190 to §192 had their stops signed as they came
and no close of their own.

**The exit.** The lab finds what was changed blind and proposes the way back,
five things of five beside one that is arithmetic; it agrees with four of the
five cases called from play. Of the user's own calls, one isn't borne out on
average.

**The friction read.** Ten lines filed since Round 15's close, eight slips and
two papercuts; no `distress`.

- *A reader or an arm that measured something else than its name*, three times
  in this stretch: the sheet's turns read as morale (§189), the searching bot
  run with the wrong scripts (§189), a deck "a level up" whose stats hadn't
  moved (§191). Two were caught by a number already on record that they
  contradicted, and two cost a rerun of two or three minutes. AGENTS has the
  rule ("Self-check a new reader or instrument against a known answer"). Listed
  and left.
- *A reason or a description written before looking*, twice: why a cheaper
  prodigy looked worse (§192), and what the lab's plain bot does (193d, in
  BALANCE for one commit). The rule is there as well; neither outlived the
  hour.
- *An absence read from a run that leaves those files out* (193d): known, no
  cost.
- *The lab refights without saying why* (193d): left, a minute's cost, and the
  page is right either way.
- *Papercut, a step that another session does can't be started from an
  unattended turn* (193b): it waited for the user's click. A line in
  `process/session-end.md`.
- *Papercut, a hook that died with exit 127 and no word* (193b): Windows was out
  of memory. A line in `process/shell-and-windows.md`.
