# WORKLOG — Round 15 (The split)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. This round's phases before this one:
[archive/worklog-phase-183.md](archive/worklog-phase-183.md) (the Opus 5.6
review, the kickoff, §182, and §183, before the split) and
[archive/worklog-phase-185.md](archive/worklog-phase-185.md) (§184, the
layout editor, and §185, the trial, with the deck's shape on paper).

## Phase 186 — `Run.ts`

### The kickoff: the audit (2026-12-27)

Read at `c921b02d`, `Run.ts` at 4,000 lines. The scripts are in
`scratch/186/`: `map.mjs` (each member's lines, the fields it reads and
writes and what it calls, from the syntax tree), `parts.mjs` (a grouping's
sizes and what each part would need), `outside.mjs` (every use of a member
outside the file, by the type checker) and `cover.mjs` (which lines the
proofs run). A write through a local alias is not seen, so write counts are
floors.

**The parts, and what each needs from outside itself.** Lines are what
would move, fields and comments included, before each part's list and its
half of the save.

| part | lines | names it needs | from |
|---|---|---|---|
| types and config checks | 667 | none, no state | |
| holdings: bits, morale, cache, daemons, the stats folded from them | 273 | 2 | the run |
| the map: node maps, sectors, the boss, the script's placements | 403 | 5 | the run, holdings |
| the deck | 89 | 3 | the run, holdings |
| the roster | 201 | 8 | the run, the map, the deck |
| before a turn: grants, redraws, empowers, packets | 334 | 18 | the run, holdings, the deck, the roster |
| the port | 193 | 22 | the run, holdings, the map, the roster |
| after a fight: rewards, promotions, recruits, the rest | 196 | 21 | the run, holdings, the roster, the map |

- *The order follows from it.* The first four need almost nothing, and the
  last three need mostly the first four. The event phase went first with
  nothing to stand on, so its list spells out 13 names of the holdings,
  three of the roster and four of the map one by one.
- *So a list can name a part and what is used of it*, checked by the
  compiler (`Pick<Holdings, 'bits' | 'spendBits'>`; tried on a small copy,
  it refuses a name the list leaves out and a write to one it gives as
  read-only). The event phase's 25
  entries become 8, the lists stay exact, and `Run`'s side of each is a
  line and not a line a name.
- *What stays on `Run`:* the constructor, the commands' switch, the
  encounter loop from its start through its turns to its end, the fallen
  ledger, and the save, whose key order the journals' hashes hold. 1,615
  lines as they stand. The 24 fields and 17 methods that others call keep a
  one-line form there; with those and the lists, less the parts' halves of
  the load, I expect 1,800 to 2,000. The roadmap foresaw near 2,200.

**What the proofs run** (the records of 2026-12-24, over the same text):
of 431 statement lines that would move, 380 are run by the journals or the
fuzz diff, 88 %, against 68 % for the events; 45 by the tests alone; 6 by
nothing, four of them throws on a broken catalog or phase and two of them
warnings a script gives (`stampScript`). The two get tests ahead of the
map's step. Of the 45, 14 are in the packets' handler, for kinds of packet
no recorded run uses.

**Who else touches them.** Tests write three of the fields (`cache`,
`playerHealth`, `currentNodeId`), so those three keep a setter. No test in
`Run.test.ts` needs a change: its two private reads are of
`deploymentCounts`, which keeps its public name, and
`difficultyMultipliers`, which stays on `Run`. `resume-gates.test.ts` and
`runSlot.test.ts` read map fields by private names and change a line each.
One probe (`text-scale.js`) and one recipe (`browser-pane.md`) name private
methods that move.

### The cut (2026-12-27, signed the same day)

Each step is one commit, and each is proven the way the trial was: the 35
journals, the fuzz shape of 24 seeds at 11 hops against the code before it,
a plant in each moved method, `Run.test.ts` untouched. No bump, no stream;
the smoke fires on every step.

- **186a — types and config checks** (`none`): the save's and the port's
  types to one file, the config's checks to another. No state.
- **186b — holdings** (`none`).
- **186c — the map** (`none`), with tests of the two script warnings first.
- **186d — the deck** (`none`): the six operations of 185a's sketch.
- **186e — the roster** (`none`), and the event phase's list shortened over
  the holdings, the map and the roster.
- **186f — before a turn** (`none`).
- **186g — the port** (`none`).
- **186h — after a fight** (`none`).
- **186i — the finished file** (`stop`): `Run.ts` read top to bottom and
  its comments put right, the sizes before and after, and a paired timing
  of the bots' runs on the code before §185 and after.

**Leans put with it.** (1) A list names a part and what is used of it.
(2) The deck is the small rewrite 185a sketched. (3) The rest sits with
what follows a fight, since both hand out experience and promotions.
(4) The names: `Holdings`, `RunMap`, `Deck`, `Roster`, `PreTurn`, `Port`,
`AfterFight`.

**Signed:** "Signing that plan and the calls as leaned!" The same message
reads the editor's grid: "Oh that's looking so much better, Claude!"

### 186a — types and config checks (2026-12-27)

`RunSnapshot.ts` (374 lines) holds the save's shape and the shared types,
`runInputs.ts` (258) the checks on a `RunConfig`. `Run.ts` names the types
its importers use again, so none of the 43 changed; `saveShape.ts` reads
the save's type from its new file, and the fingerprint is the one pinned.

Proofs: the moved text is word for word the old one bar the comment above
`encounterKindOf`; 0 of 35 journals differ (35 of 35 under a plant); the
two fuzz shapes give the same six files. Of 17 plants, 12 were caught as
the tests stood and four more after two tests of refusals nobody checked
(an unknown layout or event dial, a starting act of 0, an entry for an act
before the starting one). The last changes nothing: `withoutFirstNode`
keeps the first-node dial from the map generator, which would stamp the
root as the script does afterwards (4,800 maps, 0 differ). It stays, since
the step moves code and removes none.

### 186b — holdings (2026-12-27)

`Holdings.ts` holds the bits, the pool, the cache, the daemons, the forced
draw dial and the stats folded from them. Its list asks two things of the
run: the bus and the `bits` multiplier. It is constructed from plain values,
which `savedHoldings` makes from a save with the old id checks, so a new
run and a load go through one constructor and share the floor at 0.

One difference, in a save that is broken twice: the daemon and packet ids
are now checked together, before the character's and the boss's, so a save
with two unknown ids can name the other one in its error. Such a save was
refused before and still is.

Proofs: 0 of 35 journals differ (4 of 35 under a plant in `gainBits`); the two
fuzz shapes give the same six files. 42 of 43 plants are caught, one of
them by a new test asked of `Holdings` alone (`addBits` reports the change
after the floor; no caller overdraws, so no run can show it). The one left
changes nothing: `effectiveRarityWeights` without its shortcut gives equal
weights.

### 186c — the map (2026-12-27)

`RunMap.ts` (624 lines, the largest part) holds the sector and its node
map, the node the run is on, the trail, the boss and the script. Its list:
the bus, the phase, three streams by name (`sector`, `nodemap`, `boss`; the
compiler refuses a fourth), and the pool's two names off `Holdings`. The
two script warnings nothing ran were tested first, on the code before the
move.

Five small operations were made where `Run` had reached into fields:
`moveTo` (entering a node), `atTerminal`, `inLastSector`, `portScript` and
`eventScript`. The dials they read are private to the part now. The methods
stand in four groups, by what they are for, with their text unchanged.

Proofs: 0 of 35 journals differ (35 of 35 under a plant in `moveTo`); the
two fuzz shapes give the same six files; 56 of 56 plants are caught, eight
of them by `RunMap.test.ts`, which builds the map with a stand-in for the
run. Two of the eight were real gaps, held by no byte proof either: a move
to a node of the next hop that no edge reaches, and `dismissSectorCleared`
outside its gate. As at 186b, a save with two bad ids can name the other
one: the cleared sector is checked with the boss now.

### 186d — the deck (2026-12-27)

`Deck.ts` (148 lines) is the small rewrite signed with the cut: the hand,
the two piles and the shuffle counter, six operations (`start`, `deal`,
`swap`, `drawOne`, `discard`, `forget`), and one private place each for the
draw, the discard and the shuffle. It asks the run for the bus and the
`deck` stream. Whether a redraw or a packet is allowed, its cost and the
screen's repaint stay with their callers.

Proofs: 0 of 35 journals differ (1 of 35 with `swap` left in the order the
cards were chosen); the two fuzz shapes give the same six files. 32 of 34
plants are caught, five by `Deck.test.ts`. One left changes nothing (a draw
from an empty deck, tried again). The other is a gap in the packets' code:
the one test of a Surge that reaches the hand's cap uses the default roster
of ten, and ten is the cap, so its deck runs out at the same card and the
cap itself goes unread. 186f moves that code and tests it.

Found here and fixed: 186b left the Electron probe `text-scale.js` calling
`run.handleDiscardPacket`, which had moved. It sends the `discardPacket`
command now; that line was run against a `Run` one packet over (7 to 6),
the probe itself was not. The other names the probes read off a run are
public on `Run`.

### 186e — the roster, and the event phase's list (2026-12-27)

`Roster.ts` (256 lines) holds the units and the three lists beside them. It
asks the run for the phase, the `levelup` stream and the deck's `forget`.
`addPendingEffect` is new, for a write `Run` made into the list itself.

`Uses.ts` is the signed call (1) as one type: a part's list names another
part and the members it uses, none to be written. The compiler refused all
five misuses planted: a field written, an array changed in place, a slot
written, a name not on the list, a method replaced. `RunMap`'s list uses it
too.

The event phase's list went from 25 entries to 8: the bus, the phase, its
stream, `startFight`, the character, and the map, the holdings and the
roster by name.

Proofs: 0 of 35 journals differ; the two fuzz shapes give the same six
files. 45 of 46 plants are caught by tests and the last by the journals (34
of 35 differ with the node out of the `levelup` stream's key). Three needed
`Roster.test.ts`: the two copies a load makes, and the level a config gives
a starting unit, which no test read.

### 186f — before a turn (2026-12-27)

`PreTurn.ts` (410 lines) holds the grants and which one is up, the pass,
and the packets with the rules they inject. It asks the run for the bus,
the phase, the risk preview, and members of the holdings, the deck and the
roster. The executor of instant ops (`gainBits`, `healPool`) went to
`Holdings`, which is all it changes, so no list needs an entry for it. A
packet's spend goes through the cache's one removal now
(`handleDiscardPacket`), where it had its own copy of the two lines.

Proofs: 0 of 35 journals differ (3 of 35 with a redraw's use left
uncounted); the two fuzz shapes give the same six files. The plants found
this code the least tested so far: 35 of 51 were caught by the tests as
they stood. `PreTurn.test.ts` (8 tests) catches 13 more, among them an
empower or a pass sent outside the gate, a packet aimed at no roster slot,
and the hand's cap on a Surge. The three left change nothing a run can
reach: two checks made twice, and the store of a rule that lasts the run,
which no shipped packet injects.

### 186g — the port (2026-12-27)

`Port.ts` (320 lines) holds the docked port's stock, the roll and the
script's stock that make it, and the trade. `enterPort` is new, for the
half of `handleEnterNode` that docked. Its list names two streams, the
phase, the bus, the character, and members of the map, the holdings and
the roster.

Proofs: 0 of 35 journals differ; the two fuzz shapes give the same six
files. 47 of 48 plants are caught: 36 by the tests as they stood, 10 by
`Port.test.ts` (8 tests: a packet or a daemon bought twice, a daemon bought
one bit short, a swap naming no packet, the removal service away from the
dock), and one by the journals (1 of 35, a sample drawn unevenly). The one
left changes nothing: the floor of 1 under a unit's price, which no shipped
price comes near.

### 186h — after a fight (2026-12-27)

`AfterFight.ts` (437 lines) holds the spoils of a turn, the gate chain, the
promotions, the recruits and the rest. `rollSpoils` and `offerRecruits` are
new, for what `handleTurnEnded` and `advancePastBattle` did in place.
`handleTurnEnded` passes it three facts: the bits tally, the camp kills,
and a won encounter's rewards. `continueAfterTurn` reads the turn's result
itself, where its two callers passed it.

One order moved: a load checks an event's reward refs with the offers,
before the event's own ids rather than after, so a save broken in both ways
names the other fault first.

Proofs: 0 of 35 journals differ (8 of 35 with an owned daemon left in the
roll); the two fuzz shapes give the same six files. All 68 plants are
caught: 54 by the tests as they stood, 14 by `AfterFight.test.ts` (9 tests:
a load's copies and its refusal of an unknown table, whose rule earned the
bits, an owned daemon, an event's rewards in place of the encounter's, and
the commands that arrive out of phase).
