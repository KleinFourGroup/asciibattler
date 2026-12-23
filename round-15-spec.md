# Round 15 Spec — The split

**Status: PROPOSED 2026-12-23**, for the user's read. The intent is the
user's, verbatim where it is theirs, from Round 8.5's stop on `Run.ts`
(123n), Round 14's kickoff (§173) and the turns since; what was signed
before the kickoff is listed with its date. The Open section is what the
round still has to settle, with the session's leans marked as leans. The
charter is [META-ROADMAP.md](META-ROADMAP.md) §"Round 15 — The split";
the record is [WORKLOG.md](WORKLOG.md) §182; the plan is
[ROADMAP.md](ROADMAP.md).

## Intent (the user's words)

**The split** (2026-10-17, closing B-15 for Round 8.5):

> Run.ts (and World.ts) are still both huge files that are probably too
> large for a human to walk through in a reasonable amount of time... But
> splitting things up is not going to be fully clean, either... My lean is
> that this should be fixed at some point, but it's rather out of scope for
> now.

and "Let's make a to-do to balkanize those files eventually." So the
reader is a person, the measure is a walk through the file in a
reasonable time, and a split that isn't fully clean was expected.

**The balance system** (2026-12-04, at Round 14's kickoff). What raised
it was camps, whose cost in the user's play was not what the proposed
measure read:

> in most cases in my experience, the cost of camps as things stand (not
> necessarily how I want it) is primarily from diverting your attention
> away from the enemy rather than from taking any damage from the camp.
> [...] The camps being hostile from the start doesn't really capture
> that...
>
> Honestly, Claude, I wonder if we're due for a broader overhaul of the
> balancing system.

Then: "Round 15 is just engine work, so it seems like a good place to
audit / overhaul the balance structure." And since, twice, as the size
the user has in mind: "Next round is going to be a big overhaul to the
balancer, right?" (2026-12-10), "round 15 includes the major balancer
overhaul, right?" (2026-12-17). What the overhauled system should do is
not on record in the user's words. That is the largest gap in this spec
(Open, B1).

**The layout editor** (2026-12-11): "rather clunky", wanting "support for
rotational or reflective symmetry, or having multi-tile brushes", and "it
shouldn't wait too long".

**The units' lines** (151f) are the user's to write, and land when they
do.

## Signed before the kickoff

- The charter as amended at 181a (2026-12-23), with its order (§173,
  2026-12-04): the balance audit, which only reads; the split, with
  today's fuzz harness as its oracle; the rework, after the split's proof
  lands. The bots drive `Run.ts` and the split's proof runs through the
  harness, so neither may move during the split.
- No behaviour change in the split, and no balance number moved by the
  rework, which is tooling and doctrine only. A retune it suggests waits
  for a round with an upload. This round has none.
- The audit covers Rounds 9 to 14: which content changes came from a
  board read and which from the user's play, and what each board cost,
  with §180's board as its before picture.
- A rework larger than a phase or two becomes Round 15.5.
- A split may move a phase's state, and its share of the save, into a
  second object.
- TODO's Round 15, 17 rows. Three small checks go before the split; the
  outcome column in `fights.csv` and the report guard go before the
  audit; the seed rescan script goes before the rework; the `hcloud`
  guard goes before the round's first box; a box's pace is revisited
  after the rework.

## The code under the round

Read at `3a1f410f`. No file under `src`, `config`, `tools` or `scripts`
has changed since 181a's read. WORKLOG §182 has the instruments and their
controls.

- **`Run.ts`, 4,317 lines, 2,449 of them with code.** The class is 3,533:
  61 fields and 124 methods, getters and the constructor. Before it are
  555 lines of imports, types and the snapshot's interface; after it are
  229 that check and resolve the config.
- **The charter's two first candidates come to 9 % of it.** The event
  phase is 319 lines and the deck 76.
  - The event phase is the most separable group. Five fields are its own,
    not the charter's six: `forcedEventId` went into the run's script at
    142c. It uses 13 private members that belong to the rest of the run.
  - The deck owns no field. Each of its four is written from outside it
    too: the hand by four other groups, each pile by two.
- **What halving `Run.ts` would take.** The types and the config checks
  (about 620 lines) can move without touching private state. With every
  group moved but the fight's loop (an encounter's start, its turns and
  its end), the constructor, the dispatch and the save, about 2,100 lines
  are left, before the calls that would join the parts. This is
  arithmetic on today's line counts, not a trial.
- **The state is shared.** 23 of `Run`'s 61 fields are written by two or
  more groups, `phase` by seven. The count can't see a write through a
  local alias, so it is a floor.
- **`World.ts`, 2,675 lines, 1,510 with code, had never been counted.** It
  looks easier to divide than `Run.ts`: 2 of its 32 fields are written by
  more than one group. Spawning, camps, movement claims and action seating
  each hold state of their own. `tick` alone is 252 lines. The behaviours
  and abilities call `World` directly, so its public methods are the sim's
  interface.
- **The save.** `Run.toJSON` writes one flat object, and the journals hash
  its text, so the order of its keys is part of the proof. A second object
  can write its keys in the same places, so a split need not move the
  shape.
- **The proof is weaker on `Run.ts`.** The corpus and the fuzz diff
  together run 90 % of `src/sim`'s lines and 73 % of `src/run`'s
  (TESTING, "The oracle map", measured 2026-10-12, so older than Rounds 9
  to 14).
- **The balance system today.** 34,291 lines of TypeScript in
  `tests/fuzz` and `src/bot`, tests included; BALANCE.md at 8,764 lines;
  a board of 17 rows. §171's cohorts took 18.7 box hours (the prior bank,
  the board, the derive). §180's took about 40.7, with a second full
  board, and three of the five boxes whose speed was read were slow.
- **The user's own play is recorded, and balance doesn't read it.** The
  game exports a run's journal. BALANCE.md's two mentions of a journal
  are both the corpus used as a proof.

## Open

### Tranche 1 (this kickoff): the spec

**A. The split**

1. *How far it goes.* The arms:
   - (a) the charter's two candidates, which leave `Run.ts` at about
     3,900 lines;
   - (b) both files, each divided until a person can walk through any one
     part, with every part holding one subject and the state that is its
     own.

   Lean: **(b)**, since (a) doesn't meet the intent. The guide, not a
   bar: `Run.ts` near 2,000 lines, `World.ts` near 1,300, no new part
   over about 600.
2. *A trial first.* Lean: the event phase alone, then the user reads it
   before and after, and it is kept or reverted. The rest goes on only if
   it is kept. `World.ts` follows `Run.ts`, because Rounds 16 to 18 build
   on `Run.ts`.
3. *The save.* Lean: its shape doesn't move, so there is no Run bump and
   the proof needs no declared mapping.
4. *Speed.* Lean: a split of `World.ts` must be no slower, read as a
   paired bench. Every rollout the bots make runs through `World.tick`, and a
   rollout slowdown is already open in TODO.
5. *`Run.test.ts`*, 6,982 lines, is longer than the file it tests. Lean:
   left whole this round. It is part of the split's proof, so it
   shouldn't move with the code it checks.

**B. The balance system**

1. *What it is for.* The user's to say; the one complaint on record is
   camps. The session's draft, to be argued with. It should:
   - catch a change that moved something nobody meant to move;
   - answer a question about one change cheaply, before it ships;
   - say where the game plays differently for a person than for the bots.

   The same-seed pairs and the quick headless probes serve the first two.
   I know of nothing that serves the third today.
2. *What the audit reads.* Lean: the two signed questions and a third:
   which questions came up in play that the system could not answer
   (camps, totems and pressing on are three). It reads the record and the
   boards on disk, and rents no box.
3. *Its size.* The user's words say "big" and "major", and the charter
   caps the rework at a phase or two. Lean: keep the cap. If the audit
   calls for a big overhaul, Round 15 closes after the split and the
   overhaul is Round 15.5, with a spec of its own.
4. *What stays signed until then.* Lean: the sheet, its bands and the
   board's protocols stand until the rework's own sign retires one by
   name.

### Tranche 2, after this spec's sign: the phases and their reads

Where each of TODO's 17 rows goes is settled there. Two leans to argue
with now:

- *The census's leads and §123's* are taken only where the split already
  opens the file, as the charter says. Most of the census's are config
  loaders, which it doesn't.
- *The fire channel, the telekinetic and the cavalier* are retunes, so
  nothing ships for them here. The rework says how each should be read,
  and the change waits for a round with an upload.

## Not in this round

A change in play, a balance number, an upload, a new unit or mechanic, a
new UI.
