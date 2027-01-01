# Round 15.5 Spec — The fight lab

**Status: SIGNED 2026-12-30**, calls 2 to 6 as leaned and call 1 on the
curve below ("Signing the gentle curve"). The design was signed
on 2026-12-24 as Round 15's spec, Open, B
([archive/round-15-spec.md](archive/round-15-spec.md)); this document is
what the round builds from it. The intent is the user's, verbatim where it
is theirs. The Open section holds the round's calls: each lean in it is
what was signed. The charter is
[META-ROADMAP.md](META-ROADMAP.md) §"Round 15.5 — The fight lab"; the
measurements are in
[archive/worklog-phase-193.md](archive/worklog-phase-193.md), §189; the plan is
[ROADMAP.md](ROADMAP.md).

## Intent (the user's words)

What it is for (2026-12-23):

> The original idea was that I could almost completely automate balance:
> you run it, find out which encounters look too hard or easy, what events
> and items look to OP or underwhelming, test a bunch of hypotheses with
> subsequent runs, and ultimately bring me a list of possible changes to
> sign off on.
>
> That would take days now.  Possibly over a week depending on how many
> possibilities you wanted to test.

And how free the design is: "Parity with the current scheme is not a
requirement." The proposal that followed, one fight against one squad as
the unit of measurement, "is roughly what I was thinking" (2026-12-24).

On a better player for the final whole runs, a phase of its own once the
lab works (2026-12-24): "experimenting on the run-level strategy too",
"we might also investigate non-portfolio/lookahead mechanisms", and "we
can refine the scope and details after the battle lab is operational."

## Signed before the kickoff

- **The design** (Round 15's spec, B1 to B8): cheap whole runs supply the
  squads; every candidate change replays the same fights with and without
  it; the best changes go on to fights not used to find them, then to
  whole runs; the output is a list, signed row by row.
- **The proof**: changes planted by a session that doesn't tell the one
  running the lab, and the cases the user has called from play.
- **The first fix** (185a's stop): a panicking camp member no longer
  trades places with a wall, before anything is measured.
- **The report** (188a): beside every number, which fights it counts, by
  which bot, how many were paired, and what differed besides the change.
- **What it can't say**: whether a fight is fun, or what a camp costs in
  attention.
- **Until the lab retires them by name**, the signed sheet, its bands and
  the board's protocols stand. (Retired 2027-01-01, 193d.)

## The code under the round

Read at `66786178`; the scripts are in `scratch/189/`, off git.

- **A fight can be opened from a run's own save.** The pilot rebuilt each
  fight from a list of units and items. A save already holds the whole run
  at the door of a fight, and 667 of 667 fights reopened that way cost
  exactly what they cost in the run. The control, the same fights on fresh
  dice, changed 156 of 168.
- **So the two missing dials aren't needed.** The charter asks for a
  starting morale and a way to carry on past a defeat. Morale is one number
  in the save. And 440 of the plain bot's runs, 3.3 minutes on the PC, gave
  4,329 saved fights, 718 of them in act 3, though it won only 97. Nothing
  in the game's code has to change for either, so the charter's line on them
  went at the sign.
- **The same dice make the lab about three times cheaper.** Fought twice on
  the same dice, a change of levels is read to within half a morale by
  about 125 pairs of fights, against about 350 on fresh dice. A fight takes
  0.28 s, so ten versions of every encounter are about half an hour on the
  PC. No box is needed for that part.
- **Any encounter can be fought from another fight's save** of the same act
  and kind. Three tried that way cost 22.8, 7.5 and 4.4 morale, against
  23.2, 6.4 and 4.9 in the runs.
- **One trap.** A save keeps each unit's stats, so raising a unit's stats in
  the game's data changed 0 of 40 reopened fights. The lab has to rebuild
  the deck from each unit's type and level, on both sides of a comparison,
  or it would call every such change harmless.
- **One gap.** 996 of the 4,329 fights start from an event. Their save has
  to be taken as the fight opens, not on the map.
- **What "too hard" means is signed for act 1 alone.** The cost bands
  (BALANCE, "Per-kind target bands", 2026-11-05) are 4 morale for a normal
  fight, 12 for an elite and 20 for a boss, each fight within half to one
  and a half times that. Acts 2 and 3 were left to their rounds.
- **What "too strong" means is signed for no unit and no item.** The
  nearest rule says a unit that lowers a run's result when taken free is a
  question about its kit.

## Open

### Tranche 1: the spec's calls

**1. Too hard or too easy, act by act.** Signed 2026-12-30. The first lean,
act 1's bands in every act, was turned down: "we want the acts to get
harder, at least a little." So **act 2 costs a tenth more than act 1, and
act 3 a fifth more**, in two parts.

- *Each act's average*, which is what makes an act hard: normal, elite and
  boss at 1 : 2 : 3, then × 1.1 and × 1.2. "Now" is what the lab read at
  190f, as a run pays it:

  | morale a fight | act 1, now → aim | act 2, now → aim | act 3, now → aim |
  |---|---|---|---|
  | normal | 3.5 → 4 | 4.5 → 4.4 | 3.7 → 4.8 |
  | elite | 10.5 → 8 | 11.7 → 8.8 | 8.2 → 9.6 |
  | boss | 12.7 → 12 | 13.9 → 13.2 | 10.8 → 14.4 |

- *Each fight's band*, which flags the odd one out: half to one and a half
  times its aim.

  | | act 1 | act 2 | act 3 |
  |---|---|---|---|
  | normal | 2 to 6 | 2.2 to 6.6 | 2.4 to 7.2 |
  | elite | 4 to 12 | 4.4 to 13.2 | 4.8 to 14.4 |
  | boss | 6 to 18 | 6.6 to 19.8 | 7.2 to 21.6 |

*The shape by kind was amended the same day*, at the user's question: the
curve first took act 1's averages as they stood, 3.5, 11.3 and 12.3, which
made elites "extra bosses" (`archive/worklog-phase-193.md`, §190). An act costs in total what it
did under that curve. On paper it moves the hardest act from the second to
the third and keeps the whole run as hard as it is now (73 % and 32 % of
runs won, from 71 % and 29 %). "If the overall win rates look too soft
there, we'll scale it up": §195's whole runs are where that is read, and
the whole curve goes up together. Rounds 21 and 22, which rebuild acts 2
and 3, sign their aims again.

**2. Too strong or too weak, for a unit.** Its worth is the morale one
copy saves a fight. The arms: (a) every unit alike, whatever its rarity;
(b) worth rises with rarity; (c) no rule, the lab only ranks them. Lean:
**(b)**, in two parts: the middle of each rarity is above the one below,
and a unit is flagged when it stands far from its own rarity's middle. How
far is "far" waited for the first full reading, since the pilot's squads
were random. **Signed 2026-12-31 (191e): surely more than 0.35 morale a
fight from its rarity's middle.** In the pilot the nine rares averaged −0.27, under the
commons' −0.04 and the uncommons' +0.19, and three of them were the
bottom three (the cavalier, the catapult and the telekinetic).

**3. Too strong or too weak, for an item or an event.** The same worth,
against its price where it has one: a daemon or packet is flagged when it
is worth much more or much less than others at its price, and an event when
one of its choices is right for nearly every run. Lean: **as written**, with
the same stop for the numbers. **Signed 2026-12-31 (191e):** a daemon or a
packet when what it saves for its price is surely over twice, or under
half, the middle of its kind; an event when one way is best on nine saves
in ten and leaves at least 2 morale more than the next that differs. What pays in bits or units is read on whole
runs, since no single fight shows it.

**4. The cases the lab must agree with.** Four old settings the user called
from play, each put back into today's game, and the lab has to call it the
same way. None has been run, so the list isn't chosen by what passes.

| the old setting | the user's call | the lab must |
|---|---|---|
| Mars at +4 strength, +4 range, +8 magic | "feels too strong" (2026-10-26) | flag it as too strong for its price |
| Cats with a third more cats at higher levels | harder than the boss (2026-11-02, paraphrased) | read it above act 1's bosses |
| Rats' Nest with its first rats, more of them and far lower in level | hardly did damage (2026-11-02, paraphrased) | flag it as too easy |
| Infernal Column with a quarter more units, at higher levels, from the act's first hop | the user's run died there; "way too hard" is the session's wording (2026-07-26) | flag it as too hard, and harder than today's |

And one about bits, which the user called without wanting it changed: Dis
Pater, "either I get Dis Pater, and I can afford literally anything, or I
don't" (2026-10-10, on Escalation 3, where bits are scarcer). The whole-run
part has to read it there as worth far more than its price of 40. Old calls
are known to the session that builds the lab, so the lean adds a fresh set:
**the user writes down five to ten calls on `0.7.0`** (the hardest and
easiest fights, the units and items always or never taken), and shows
them only after the lab's first full reading.

**5. Where the first signed list lands.** The arms: (a) in this round, as
its last phase, with an upload; (b) in a later round. Lean: **(a)**. The
user playing the changes is the only test of whether the lab improves the
game, and the list goes stale once Round 16 changes the turn.

**6. The old system's retirement.** Lean: the old board isn't run again,
and nothing of it is deleted until the lab has passed its proof. Then one
stop names each part (the two weight vectors, the prior table, the board
and its sheet) with what replaces it.

### Tranche 2: the phases and their reads

§190 to §195, signed 2026-12-30 ([ROADMAP.md](ROADMAP.md)). The research phase for a stronger player is among them, with
its terms left to its own kickoff, as signed.

## Not in this round

A new unit, item, event or encounter; a change to how a turn plays (Round
16); a balance change the user hasn't signed as a row of the list; a
judgement of fun.
