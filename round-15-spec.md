# Round 15 Spec — The split

**Status: SIGNED**, the split's part (Open, A) 2026-12-23, the balance
system's (B) 2026-12-24. The intent is the
user's, verbatim where it is theirs, from Round 8.5's stop on `Run.ts`
(123n), Round 14's kickoff (§173) and the turns since; what was signed
before the kickoff is listed with its date. The Open section is what the
round still has to settle, with the session's leans marked as leans. The
charter is [META-ROADMAP.md](META-ROADMAP.md) §"Round 15 — The split";
the record is [archive/worklog-phase-183.md](archive/worklog-phase-183.md) §182; the plan is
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
overhaul, right?" (2026-12-17). What it is for, asked at this kickoff
(2026-12-23):

> The original idea was that I could almost completely automate balance:
> you run it, find out which encounters look too hard or easy, what events
> and items look to OP or underwhelming, test a bunch of hypotheses with
> subsequent runs, and ultimately bring me a list of possible changes to
> sign off on.
>
> That would take days now.  Possibly over a week depending on how many
> possibilities you wanted to test.
>
> So what I guess I want is for you to take a step back, forget the system
> we have, and propose a balancing scheme (or alternatively a few
> candidates) that would enable this.  Parity with the current scheme is
> not a requirement.  The way that units are scored, for example, is a
> relic of back when I had no idea what I was doing.  I suspect that you
> could come up with something better.  Ditto the bot for actual combat:
> it's a refinement of my actual play, which you could probably improve on.

On its size: "Maybe you think we only need small changes, and you only
need a phase", or "a much larger scheme", "round 15.5", or several schemes
compared over two weeks, "(within reason, of course 😂)".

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
has changed since 181a's read. The worklog's §182 has the instruments and their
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

**A. The split: signed 2026-12-23**, on the lean of every item ("I agree
with your leans for everything in A").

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

**B. The balance system: signed 2026-12-24**, on the lean of every item
("I like this; we can slot it all in after the battle lab [...] otherwise,
signing it!"), with item 7 widened and its numbers left open. It is
Round 15.5. The measurements behind it are in the worklog's §182, from "The
balance system, from scratch" on.

1. *What it is for.* The user's: run it; it finds the encounters too hard
   or easy and the items and events too strong or weak; it tests many
   changes; it brings a list to sign.
2. *The arms.*
   - (a) **Trim the board.** Drop the eight rows that play the future out
     before each choice, 83 of 95 CPU-hours. A question still costs whole
     runs, so a long list of them still takes days.
   - (b) **The fight lab.** The unit of measurement is one encounter
     against one squad, not one run. Every candidate change replays the
     same fights with and without it.
   - (c) **A trained player.** A network that learns the game by playing
     it. Retrained whenever content changes, and it can't say why a unit
     is weak.

   Lean: **(b)**.
3. *The lab's parts.*
   - Cheap whole runs, about 3 s each, say what squads and items a player
     has at each hop, and measure what never shows in a fight (bits,
     offers, ports, events). They are today's runs with no lookahead and
     no searching of orders. What changes is the choosing: drafts, buys
     and daemons by the lab's measured worth in place of the weight
     vectors, and events both by a rule and with each option forced. They
     also need a way to carry on past a defeat, since few of the plain
     bot's walks reach act 3.
   - A squad is the run's whole deck with its levels, its items and its
     morale, taken from every stage of a run (level 5 to about 12), and a
     result is given by stage, never as one number for the game.
   - The lab fights every encounter with those squads, against the signed
     bands, and measures what a copy of each unit and each item is worth.
     The measured worth replaces the two weight vectors and the prior
     table, and drives the bots' drafting.
   - For each flag, a ladder of doses on each of the encounter's or the
     unit's numbers, each on the same fights. The best go on together to
     fights not used to find them, then to whole runs before and after.
   - The output is the list: the change, what it does, what else it moves,
     how sure, for the user to sign row by row.
   - The combat bot: the plain one ranks; a stronger one sets the scale
     and is rebuilt in the lab, where two bots can be compared on the same
     fights. The user's exported runs say whether it plays like a person.
4. *How it is proved.* Changes planted by a session that doesn't tell the
   one running the lab, which must find them and propose the way back; and
   the cases the user has already called from play. This replaces the
   signed audit's two questions with a list of such cases.
5. *What it can't do.* Say whether a fight is fun, or that camps cost
   attention. Its numbers need no new anchor (corrected 2026-12-24):
   given a run's deck, items and morale, and the searching bot, the lab
   costs 0.97 times what the run did (the worklog's §182).
6. *Its size.* Lean: Round 15.5, five or six phases, after the split, and
   the next item's phase. The lab is new files beside the harness, so the
   split's proof stands.
7. *The player for the final runs* (the user's, 2026-12-24: "a research
   "phase" where you try to hillclimb looking for better techniques"). A
   phase of its own once the lab works. The user, at the sign: it
   includes "experimenting on the run-level strategy too"; "we might also
   investigate non-portfolio/lookahead mechanisms"; 500 seeds "was just
   an arbitrary number I picked", and "we can refine the scope and details
   after the battle lab is operational". So the terms below are where that
   phase's kickoff starts, not bars:
   - It climbs on the choices between fights as well as on the orders.
   - It climbs under a time limit, about 5 minutes a run on one process, so
     500 runs fit in a night on the PC.
   - It is judged on fights and seeds it never climbed on, and stops at a
     set time with the best it has.
   - The aim is a strong person's play, not the strongest play possible,
     set from the user's exported runs. A weaker bot is kept beside it, so
     a change is read at two levels of skill.
   - Then it is frozen, and the win-rate bands are signed again once,
     since a better player raises the rate with the game unchanged.
8. *What stays signed until then.* Lean: the sheet, its bands and the
   board's protocols, until the new system's own sign retires each by
   name.

### Tranche 2: the phases and their reads

**SIGNED 2026-12-24**, §183 to §188 in [ROADMAP.md](ROADMAP.md), both leans
below with it.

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
