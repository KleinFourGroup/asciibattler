# WORKLOG — Round 13 (The unit kit)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 13's phases so far:
[archive/worklog-phase-165.md](archive/worklog-phase-165.md) (the
kickoff, §164, and the design, §165),
[archive/worklog-phase-166.md](archive/worklog-phase-166.md) (`extends`,
the checklist and the mercenary's reskins) and
[archive/worklog-phase-167.md](archive/worklog-phase-167.md) (the dodge).
Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 168 — lifesteal

The phase's inputs, by pointer: the design signed at 165a, the spec's
tranche 2A ([round-13-spec.md](round-13-spec.md)), its `lifesteal` op and
`healActor`, with 165a's record and §164's audit of the damage path
(`archive/worklog-phase-165.md`); the HP `World.applyDamage` returns since
167a and the landing note in its comment (`archive/worklog-phase-167.md`,
167a and "§167's close"); ARCHITECTURE's "A new archetype" for the vampire;
the spec's Open list for §168 (his glyph, kit, rarity and act; the idol's
and the packet's names and numbers).

### The kickoff's audit, and the cut put to the user (2026-11-30)

Read at `013c27af`. Under `src` and `config` only §167 has changed since
165a's read, and it built the return this phase reads. The numbers are
BALANCE 2026-11-30, "what a lifesteal does"; the probes, `scratch/168/`.

**What holds of the signed design.**

- *The return.* `World.applyDamage` returns the HP a blow removed, at most
  what its target had, and null for a dodge (`src/sim/World.ts:800`), and
  its three callers are still the damage op's branches
  (`src/sim/effects/interpreter.ts:178`, `:198`, `:212`). The prototype
  checked the number against the target's HP on every blow of 78 arms.
- *No bump for the op.* The fraction is read off the def as it fires, as a
  push's cells are (`propose.ts:507`), so nothing new is captured at cast
  and no action's data changes.
- *Run v52 and World v44 at `healActor`.* Its effect is in the Run's pinned
  shape (`tests/run-snapshot-shape.txt:76`), and a change there fails
  `npm test` until the version moves (`src/run/Run.ts:296-305`). So a run
  saved by `0.4.0` or `0.5.0` is refused by `0.6.0`, as §164 predicted.
- *`healActor`'s places,* 165a's list and no other: the daemons' op union,
  domain table, refinement and normalizer (`src/config/daemons.ts`), the
  compile that throws on an unknown op (`src/run/daemon.ts:246`), the
  packet's rule and its normalizer (`src/config/packets.ts`), the sim's
  effect and its `execute` (`src/sim/battleRules.ts`), and the packet
  editor's form, its line and its formatter. No daemon editor exists.
- *The bots* use a packet by its context and an idol by its prior row
  (`tests/fuzz/rollout/arbitratedStrategy.ts:544`, `scored.ts:391`), so
  neither needs a new policy; both price an unmeasured item at 0.

**What the audit found.**

- *`dealHit` carries the wrong number.* Its `damage` is the number on the
  hitsplat, overkill included (`World.ts:831`), and the signed steal is the
  HP removed, so the trigger's context gains the HP beside it.
- *A chain's first hit is on a scratch of its own* (`fireChainHopOps`,
  `interpreter.ts:542`). 165a's worked example had a chain steal from its
  first target; as the code stands a `lifesteal` beside a chain would read
  0. No unit wants it, so the parse refuses a `lifesteal` with no `damage`
  op before it on its phase, the chain with it.
- *A heal on a unit at 0 HP.* A confused caster's blast can take its own
  last HP, and the op would then heal a body that is about to be reaped, so
  both steals skip a striker at 0. The battle rules already do.
- *A blow on scenery* fires `dealHit` as any other (Laverna earns on rubble
  today), and the XP ledger leaves it out (`World.ts:668`): 0.05 % of a
  melee hand's blows, 2.4 % of a hand with a rioter.
- *A steal lives a turn,* as the dodge's meter does: each turn builds its
  units afresh at full HP. 20 to 69 % of what the study's arms steal is lost
  to a striker already at full.
- *Rounding is a cliff at small fractions.* Blows remove 5.5 on average, so
  at 0.1 a blow of 4 (a level-1 mercenary's on a defense of 2) heals nothing
  and one of 5 heals 1, and 35 % of blows heal nothing. At 0.15 a blow of 4
  heals 1 and 11 % heal nothing.
- *The team's steal is stronger than it reads.* A quarter of every blow,
  over a fight, is worth a Venom (−3.05 against −2.87); 0.15 is worth an
  empower idol with its grant well spent (−2.21 against Mars's −2.60,
  Minerva's −2.21, Diana's −2.27); 0.1 is half that (−1.21); Fortuna is
  −0.21.
- *The steal's look is a healer's today.* `unit:healed` floats the cyan
  "+N", a cyan twinkle and the heal's tick, so an idol would ring that tick
  0.7 times a second of battle over a hand of six at 0.15, and nothing on the
  board would say where the HP came from.
- *Displays and tools.* The card has no branch for the op, nor the archetype
  editor's line; the attack editor's op list, form, preview and formatter
  each name every op by hand; the stat sheet reads each side of a duel alone, so it can list
  a steal and not count one. The fuzz telemetry's heal column counts every
  `unit:healed` by its healer, so it would count steals.
- *Comments a steal makes false:* about a dozen lines, by a search over src,
  tools, the fuzz and four docs (`fxRegistry.ts:14` "only an ability's heal
  emits", `events.ts:260`, `telemetry.ts:45`, `daemon.ts:237`, HITSPLATS).
  The sweep list for 168a and 168b.
- *Catalog pins that move on purpose:* the daemons' thirteen and the
  battle-hook idols (`src/run/daemon.test.ts:411`, `:423`), the Run's
  version (five lines of `Run.test.ts`), the World's (two).

**The vampire, read in the study.** Against a mercenary in the sixth place,
at a rare's power 2: a thin, quick body that takes back all of what its bite
removes is at −0.23, beside the reaver (−0.17), and the hand loses fewer
bodies with him than with any shipped melee unit read (7.99 a fight; the
reaver 8.14, the halberdier 8.26, the ronin 8.34); on the reaver's body a
half is −1.14 and all is −1.95. At power 1 the thin one is at −1.42, between
the ronin (−1.26) and the grenadier (−1.54). A thin body loses less of its
steal to the cap, so more of its bites show a number.

**The cut.** No batch runs; the probes above were local.

- **168a — the `lifesteal` op** (`none`). `{ kind: 'lifesteal', fraction }`,
  above 0 and at most 1. The damage op's three branches add each blow's
  return to the boundary's scratch, scenery's and a dodge's nothing; the op
  heals its caster by `round(fraction × sum)`, capped at max HP, nothing for
  a caster at 0, `unit:healed` only above 0, nothing booked. Refused at
  parse with no `damage` op before it on its phase. With it: the card's
  rider ("+drain 100%"), the attack editor, the archetype editor's line, the
  stat sheet's riders, the landing note out, the sweep list's half. Exit: a
  test per rule with its plant, and the corpus unchanged with a control that
  moves it (a steal planted on the sword, in a worktree). Commit:
  `src/sim/effects`, `src/ui`, `tools`, their tests, DESIGN, ARCHITECTURE.
  Predicts: no snapshot, no draw; the smoke fires and replays unchanged.
- **168b — `healActor`** (`none`). `{ op: 'healActor', fraction }` on
  `dealHit` alone, refused on `kill`: heals the striker by
  `round(fraction × the HP the blow removed)`, by the same rules; the
  trigger's context gains `removed`; the packet editor; the other half of
  the sweep. Exit: a test per rule with its plant (the round trip of a World
  and a Run holding one among them), and the corpus unchanged with the Run's
  version put back to 51 in a worktree, then re-recorded for the version
  alone. Commit: `src/sim`, `src/config`, `src/run`, `tools/packet-editor`,
  the shape pin, the corpus, the docs. Predicts: **Run v51 → v52, World v43 →
  v44**; no draw; the smoke fires.
- **168c — the vampire** (`batch`). His record, the Bite, his glyph, his
  price, PENDING in the prior and the roster tables, and the Posse's first
  wave (below). Exit: the shipped vampire replays the prototype event for
  event on the study's fights. Commit: the configs, the face if it is drawn,
  the locales, the tests, DESIGN. Predicts: no snapshot; no stream, but the
  rare pool grows, so the recruit offers and the corpus move and are
  re-recorded, and the chaos census may move; the smoke fires. Read at 168e:
  `?encounter=brigands&roster=vampire:3,vampire:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`:
  a "+N" on a hurt vampire with each bite that lands, as large as the hit's
  number or as what it was missing; wrong is one on a vampire at full HP.
- **168d — the idol and the packet** (`batch`). Their rows in the catalogs,
  the prices and the reward tables, PENDING in the prior table, the locales.
  Exit: each replays the prototype's team arm event for event. Commit: the
  configs, the locales, the tests, DESIGN. Predicts: no snapshot; the port's
  stock and the reward rolls draw from larger pools, so the corpus moves and
  is re-recorded; the smoke fires. Read at 168e:
  `?encounter=brigands&daemon=bellona&character=soldier`: a "+1" over your
  units as their blows land, and none over an enemy's; wrong is a hurt unit
  whose blow of 5 heals nothing.
- **168e — the look, and the play** (`stop`). Both arms of each built behind
  a dev dial, on the vampire and the idol in play: the number, cyan as every
  heal or red; the motes, the heal's cyan twinkle or a few red motes drawn
  from the struck foe to the striker (off under reduced motion); the sound,
  the heal's tick, a soft sip of its own, or none; and the idol's number, on
  every blow or not at all, the bar moving alone. Leans: cyan, the red motes,
  the heal's tick, every blow. The names, the lines and the numbers read in
  the same play, with 168c's and 168d's reads. The losing arms and the dials
  go in a `-post`. Commit: `src/render`, the audio, the locale. Predicts: no
  snapshot, no smoke.

**The calls, with leans.** The names and the numbers are put here, so this
sign is the stop the roadmap foresaw for them; their read in play is 168e's.

1. *The vampire.* A rare: CON 18, STR 4, LCK 4, DEF 1, SPD 8, MOB 5, growths
   .80 / .28 / .40 / .05 / .35 / .26, base price 30; the **Bite**, might 2,
   crit 5 %, 1.5 s, evadable, one cell, steals all it removes, "Drinks back
   all the health it takes." Arms: the same at uncommon, power 1 (−1.42); the
   reaver's body stealing a half, rare (−1.14), sturdier and steadier.
2. *His act.* Act 3, beside the warlock and the shaman in the Dark Magic
   Posse's first wave, one of him, level weight 1/2 (about level 12 to a
   roster's 10), power 3, the Posse's pool 18 → 21 to hold its turns: in the
   study 6.02 → 8.23, turns 2.90 → 2.88. Arms: drafted only, no enemy; level
   weight 1 and the pool 21, a level-20 vampire (12.75, turns 3.43).
3. *The idol.* **Cup of Bellona**, Rome's war goddess, whose priests gave
   their own blood; 0.15; 40 bits; weight 1 in the daemons' table: "Your
   units heal by 15% of the health their blows take." Arms: 0.1, half as
   strong and blank on early blows; a name off Rome now, "the Leech Jar"
   (Round 17's row holds that move).
4. *The packet.* **Leech**; a quarter, for the encounter; 15 bits, Venom's
   price; weight 1 beside Venom in the elites' packets: "Leech every wound:
   this encounter, your units' hits heal them by a quarter of the health they
   take." Arm: "Siphon".
5. *The glyph.* Plain `v` (the lean), the reaver's `V` in the other case, as
   the catapult's `c` is the corrupter's `C`. Drawn and read in the pane
   beside the glyphs they could be taken for: `v` with bat wings (U+E040) and
   with a high collar (U+E042), which at 18 and 30 px read as the beasts'
   ears.

Smaller, built on their leans unless the user says otherwise: scenery gives
nothing to either steal, and a confused blow on the striker's own side gives
what any blow does; an area heals its striker once a victim under the idol
(165a) and once a sweep under the op; the stat sheet lists a steal and does
not count it; the telemetry's heal column counts steals; the field's name.

**The stretch the sign opens:** 168a to 168d, then 168e's stop. **The phase's
exit:** both steals' rules pinned and planted; the corpus unchanged through
168b but for the version; the vampire, the idol and the packet in play; the
look and the numbers signed. **Predicted over the phase:** Run v52 and World
v44, both at 168b. **To §171:** the Posse and the vampire named beside the
watches, the idol's and the packet's rows with the prior table.

### The hand-off after the kickoff (2026-11-30)

The session (`0ea69a9e`) ends at the hand-off trigger, at `58261110`, with
the cut put to the user and not signed.

**Done:** §168's audit, the desk read (BALANCE 2026-11-30, "what a lifesteal
does") and the cut. Nothing under `src` or `config`. Not pushed: `58261110`
and this one.

**Open:** the cut, its reads and its five calls, with the smaller ones, wait
on the user. No read is open and nothing is half-built. Next: the sign, the
cut into the ROADMAP, then 168a to 168d and 168e's stop.

**For the next session, not named elsewhere:**

- *The glyphs.* `scratch/168/glyphs/` holds the trial face (`build.ts`,
  `trial.otf`) and a sheet at four sizes; the user's page is
  `?bp=board-open15_pose-sampler&glyphFace=/scratch/168/glyphs/trial.otf&glyphs=v,U+E040,U+E042,V,U+E041;b,g,U+E020;U+E001,r,W`.
  Both booted in the pane. If a drawn one is picked, its radical is in
  `radicals/` there.
- *The probe at 168c and 168d.* `scratch/168/steal3.ts` stands the vampire in
  on the reaver's slot (the cavalier's, for the enemy's) with the bear's
  `maul` as the bite, whose other fields the bite then has to match
  (`commit-at-cast`, priority 10, an impact at 0 and a fill recovery), and
  patches `EffectAction.fireOpsAt` and `World.applyDamage`; so "event for
  event" against the shipped vampire is up to the archetype's and the
  ability's ids. Its arms are the JSON files beside it, `table.mjs` prints an
  output, and an arm of 200 runs takes about four minutes with eight at once.
  It has no control on the enemy's patch.
- *Adding arms:* write the JSON from a file and not from `node -e` (filed).
- *The read URLs* in the cut were not booted: no vampire or idol exists yet.
  Boot each before 168e, as 167e's stop had to. The packet has no dial of its
  own: a port by `script=` with `bits=`, or the dev handle.
- *The plants:* `scratch/167a/plant.ts` with a `plants.json` a step, and
  `scratch/167a/corpus.sh`, both in a worktree.

### The cut signed (2026-11-30)

Put again whole, with the smaller leans and the chain's refusal named as the
one place the cut differs from 165a's worked example. "Signing everything
with one tweak to 3: let's go with leech jar for the name! 😁" So the cut, its
reads and the five calls as leaned, with the idol the **Leech Jar** (its id
`leech-jar`) at 0.15, 40 bits, weight 1; the packet stays **Leech**. 168d's
read URL takes `daemon=leech-jar`.

The kickoff's code facts the cut rests on were spot-checked again before it
was put (the return and its callers, `dealHit`'s number, the chain's scratch,
`v` free, the Posse's wave, the prices and the tables); the study was not
re-run.

### 168a — the `lifesteal` op (2026-11-30)

Built as the cut has it. One addition inside its intent: `unit:healed` takes
an optional `stolenFrom`, the units the blows struck, so 168e's motes have a
foe to leave and the look can tell a steal from a heal; nothing reads it yet.
The heal itself is `World.stealHp`, which 168b's rule calls too, so the two
steals share their rounding, cap and silence at 0. The landing note is out.

**Checks.** `src/sim/lifesteal.test.ts`, 19 tests, with one each for the card,
the attack editor's formatter and the stat sheet's riders; 36 plants, 36
caught, the clean tree last and passing (`scratch/168a/plants.json`, run in a
worktree). The corpus, in the same worktree: 0 of 34 journals differ; with a
full steal on the sword, 34 of 34, each parting on a battle's ticks. Typecheck
and eslint on the touched folders clean.

**Not covered:** the editors' forms (the attack editor's fraction field and
preview line, the archetype editor's line) have no test; they typecheck and
were not opened.

### 168b — `healActor` (2026-11-30)

Built as the cut has it: on `dealHit` alone, by `World.stealHp`, the trigger's
context gaining `removed`; Run v52 and World v44. One addition inside its
intent: the check that runs when a World installs its rules
(`assertBattleRules`, renamed from `assertBattleRuleStatusRefs`) refuses a
`healActor` on `kill` too, so a rule built in memory meets the line the
schemas hold. Moving a packet's rule from `dealHit` to `kill` in the packet
editor turns its `healActor` into a `gainBits`, as its other `dealHit`-only
fields are pruned there.

**Checks.** Fourteen tests in `battleRules.test.ts`, one for the trigger's two
numbers, and one each for the hook's and the packet's parse, the normalizers,
the compile, the packet editor's round trip and a Run saved holding one; 32
plants, 31 caught as first run, the thirty-second rewritten (it changed no
outcome: a chance of 0 is refused either way) and caught. The corpus, in a
worktree: with the Run's version put back to 51 and the World's to 43, 0 of 34
journals differ; with both as built, 34 of 34, every one by its end hash
alone. Re-based for that (34 lines of the baseline, no journal), then 0 of 34.

**Not covered:** the packet editor's form for it (the select, the fraction
field, the summary line) has no test and was not opened.

### 168c — the vampire (2026-11-30)

Built as signed: a rare, `v`, the thin quick body, the Bite (id `bite`), base
price 30, and one of him in the Posse's first wave at level weight 1/2 and
power 3, the Posse's pool 18 to 21. His record, the Bite, the fuzz records, the
five vectors, the locales, the price, PENDING in the prior and the roster
tables, and DESIGN by ARCHITECTURE's checklist. The glyph is a letter the face
already ships, so nothing was drawn. Two tests found him by themselves, both
censuses: the dodge's, of weapons with a rider on their evadable hit, where the
Bite joins as the sixth, and which now checks a steal as the striker's HP; and
the raw file's, of evadable damage ops, at 28.

**The exit.** `scratch/168c/replay.ts`: the shipped vampire, unpatched, against
the study's prototype (the reaver's slot with the maul as the bite, and the
steal patched over `EffectAction` and `World`), every battle event folded with
the two names mapped onto one another: 0 of 200 runs differ over the study's
five fights (seeds 1 to 40), and 0 of 60 for the enemy's in the Posse (seeds 1
to 60), at the kickoff's numbers (9.32 pool lost beside the mercenary's 9.55;
the Posse 8.23 in 2.88 turns). Its control, the prototype at a fraction of 0.9,
parts on 23 of 50 and 9 of 10. Steals fired in 195 and 58 of those runs.

**The corpus.** 13 of 34 journals differ as built, 0 with him out of the draft
(the Posse's change left in), so the 13 are the draft's. No journal meets the
Posse. Re-recorded, and 0 of 34 after.

**Not verified:** the read is 168e's. He was not seen in the pane; its URL is
booted there.

### 168d — the Leech Jar and Leech (2026-11-30)

Built as signed, the idol under the user's name: the **Leech Jar**
(`leech-jar`), 0.15 on every blow, 40 bits, weight 1 in the daemons' table; the
packet **Leech** (`leech`), a quarter for the encounter, 15 bits, weight 1
beside Venom in the elites' packets. PENDING in the prior table. Both lines are
on the cut's words; the player's eye reads them at 168e. The idol and the
packet share a word, which the user chose with both names in front of them.

**The exit.** `scratch/168d/team.ts`: the shipped idol (a dial) and the shipped
packet (fired before the first turn) against the study's team arm patched over
`World.applyDamage`, on the study's five fights and seeds 1 to 40: 0 of 200 runs
differ, each, at the kickoff's numbers (9.55 with neither, 7.34 and 6.50: −2.21
and −3.05). Controls a tenth off: 50 of 50 runs differ, each. A patched heal
fires in `dealHit`'s place, so the order within a blow is the shipped one's too.

**The corpus.** 10 of 34 journals differ as built; 1 with the reward tables as
they were (a port's stock); 0 with the four config files as they were.
Re-recorded, and 0 of 34 after.

**Not verified:** the read is 168e's; neither was seen in the pane, and the
packet's line and price were not read in a port.

### 168e — the arms, built for the stop (2026-11-30)

`src/render/stealLooks.ts` holds the arms and the drawn motes' path; the board
panel's `stealNumber`, `stealMotes`, `stealSound` and `stealRule` dials switch
them (a `?bp=stealNumber-red_stealMotes-twinkle` bookmark sets them at boot),
a dev seam that goes when the look is signed. The defaults are the cut's leans:
the cyan number, red motes from the foe to the striker, the heal's tick, the
idol's steal on every blow. The sip is a generated `drink.wav`.

**A deviation from the cut's prediction.** The cut had 168e touch `src/render`,
the audio and the locale and fire no smoke. Telling the idol's steal from the
Bite's, for the "every blow or none" arm, needed the event to say so, so
`unit:healed` carries `byRule` for a battle rule's steal, set in
`World.stealHp`; no snapshot, no draw, and the corpus is 0 of 34, but the hook
runs the smoke. A steal's cue is now BattleRenderer's, with its look, where the
sound registry played every heal's tick; the registry's `audibleHeal` leaves
steals out, so the tick arm plays it there.

**Checks.** `stealLooks.test.ts` (the arms, the motes' fan and flight), the event's
`byRule` pinned in `battleRules.test.ts`, the registry in
`eventSounds.test.ts`; 10 plants, 10 caught. In the pane, by the page's own
bus: the vampire's URL boots, his card reads "+drain 100%", and a steal shows
"+4" with three red motes whose removal takes red out of the canvas crop (106
against 113); the idol's URL boots with Leech Jar owned, 9 steals, all the
player's, "+1" each, none over an enemy; `bits=300&script=1:port=vampire/leech/leech-jar`
docks a port with the three at 73, 15 and 40; the red and the sip arm: 20
steals, 20 red numbers, 20 sips; `stealRule-none`: 6 Bite steals shown and 8 rule
steals silent. **Not seen:** whether the motes read at play size and speed, on
the red enemies, what the sip and the tick sound like (nothing was heard), and
Firefox. The first count of the sip read 16 for 8 steals and I could not
reproduce it; the recount read one for one.

### The hand-off after 168e (2026-11-30)

The session (`5022992f`) ends at the hand-off trigger, at 168e's stop. The cut
was signed in this session ("The cut signed"), and 168a to 168e are built and
committed: `e5b4c62b`, `b57bde1a`, `811cd2b9`, `b4d65e9b` and `8bafe008`, with
the sign's docs commit `5f189979` before them and this one after. Not pushed:
all of those, and the kickoff's two.

**Open:** 168e's stop, with 168c's and 168d's reads in the same play. Nothing
is half-built. The stop, as put:

- *The reads' URLs,* booted here on a dev server: the vampire,
  `?encounter=brigands&roster=vampire:3,vampire:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`;
  the idol, `?encounter=brigands&daemon=leech-jar&character=soldier`; the packet,
  the idol and the vampire in one port (73, 15 and 40 bits, buy with 300),
  `?bits=300&script=1:port=vampire/leech/leech-jar&character=soldier`.
- *The arms,* set by the board panel's dials or a bookmark, one or several:
  `&bp=stealNumber-red_stealMotes-twinkle_stealSound-sip_stealRule-none`.
- *Their leans:* cyan, red motes, the heal's tick, the idol on every blow.
- The names, the lines and the numbers are read in the same play.

**On the sign,** the `-post`: the losing arms and the `steal…` dials out
(`src/dev/boardPanel/state.ts`, `index.ts`, `stealLooks.ts`), the red
number's `steal` kind and its CSS if the cyan is signed, the sip's
`drink` (`AudioPlayer.ts`, `scripts/gen-sfx.mjs`, the WAV) if it is not, and
`stealRule` if the idol's number stays; then DESIGN's "On the board a steal is"
sentence and the ARCHITECTURE line, and 168c, 168d and 168e ticked. The -post
touches `src/audio` and the locale as well as `src/render`. After it, §168's
close (planning.md "Phase close").

**For the next session, not named elsewhere:**

- *The worktree* `output/wt168` (detached at `b4d65e9b`, with a `node_modules`
  junction and an uncommitted copy of this step) is this session's. Unlink the
  junction first (`cmd /c rmdir`), then `git worktree remove`. It could not be
  removed here: the session's shell was in it, since a `cd` there moved the
  whole session (filed).
- *The scripts:* `scratch/168a/patch.mjs` (a multi-file patch that checks every
  anchor first, its paths against this repo's root), `scratch/168c/replay.ts`
  and `scratch/168d/team.ts` (the shipped unit, idol and packet against the
  prototype), `scratch/168e/` (plants and the docs). The plants run from
  `scratch/168a/plant.ts` with `PLANT_ROOT` at a worktree.
- *In the pane,* a hidden pane's real frames run between two calls, so a battle
  can be over at the next; do a whole check in one call after a `go`, and wait
  4 to 5 seconds after a `go` before `ready()`.
- *At §171:* the Posse and the vampire named beside the watches, and the prior
  table's rows for the vampire, the Leech Jar and Leech (PENDING).

### 168e's stop, put again (2026-12-01)

No sign was recorded, so the stop is put again at `792ed832`, whole. The plant
worktree is gone: its 14 uncommitted files were each the same as the tree's, its
junction unlinked first.

**Two links added to the reads,** both booted: the packet bought and fired in a
fight (`?bits=300&script=1:port=vampire/leech/leech-jar;2:encounter=brigands&character=soldier`),
where the earlier link ended at the port, and the enemy's vampire in the Posse
(`?act=3&firstNode=elite&encounter=darkMagicPosse&roster=mercenary:10,mercenary:10,reaver:10,archer:10,archer:10,healer:10&character=soldier`).

**Counted in the pane,** an encounter each, by the page's own bus, the DOM and
the audio's calls. The vampire's link: 40 steals, 40 "+N", 40 foes drawn from,
40 ticks, none at 0. The idol's: 66 steals, all the player's and the rule's, 61
of them "+1", among 444 other numbers. The packet's: 66, all the player's, "+1"
39 and "+2" 26. Every losing arm at once, the idol on two vampires' roster: 27
steals by the Bite, 27 red numbers, 27 sips, no drawn mote, and the rule's 33
silent. The Posse: 11 steals, all the enemy vampire's, among 182 "+N" with the
heal's tick, the rest the healer's and the shaman's. Nothing was heard, and the
look at play speed was not seen.

**For the user's read, beyond the leans.** Under reduced motion the drawn motes
are off, so with the cyan number and the tick a steal is told from a heal only
by having no twinkle. Leech's "a quarter of the health they take" can read as
the damage your units take; the Leech Jar's "the health their blows take" can't.
Found for the `-post`: `onSteal` was put between `onUnitMissed` and its doc
comment (`BattleRenderer.ts`).

### 168e signed, but for Leech's line (2026-12-01)

"Signing all the leans except for the line, Claude! 😁 Surely "damage they deal"
is clearer, no?" So the look is signed as leaned (the cyan number, the drawn red
motes, the heal's tick, the idol's and the packet's on every blow), with 168c's
and 168d's reads, the names and the numbers. The packet's line is open on one
point: "the damage they deal" is clearer, and takes in a poison's tick, which is
its source's damage (`dealDamage` books it) and fires no `dealHit`, so it heals
nothing; Venom is the other packet in Leech's table. Put back as "the damage
their hits deal", with the Leech Jar's line to match. The `-post` waits on it.

### 168e-post — the signed look, and the two lines (2026-12-01)

"Signing both of them! 😁": Leech, "Leech every wound: this encounter, your units
heal by a quarter of the damage their hits deal."; the Leech Jar, "Your units
heal by 15% of the damage their hits deal." The Bite's line stays as signed,
"Drinks back all the health it takes."

The losing arms and the dials are out (`f9db77dd`). With the idol's steal shown on
every blow nothing read the event's `byRule`, so it goes, and with the tick
signed the cue is the sound registry's again. So the `-post` touched `src/sim`
and ran the smoke, where the cut had 168e in `src/render`, the audio and the
locale.

**Checks.** Against `b4d65e9b` (168d), `src/sim`, `src/core`, `src/audio`,
`src/dev` and the config differ in one file, the registry's test, which now holds
that a steal sounds; 168e's version of that test held the opposite on the same
event, so it is the control. The corpus: 0 of 34, and again with the two lines in (its controls, 168a's and
168d's). In the pane, by the page's bus, the DOM, the particles and the audio's
calls: the losing arms' old bookmark is ignored, 61 steals with 61 cyan "+N", 61
ticks, 183 red motes and no twinkle; the Posse, 10 steals with 30 red motes and
11 heals with the cyan twinkle; under reduced motion 7 steals with no mote and 46
heals that still twinkle.

### §168's close (2026-12-01)

**The exit by clause.** *Both steals' rules pinned and planted:* 168a, 36 plants
of 36; 168b, 32 of 32, one of them rewritten since it changed no outcome. *The
corpus unchanged through 168b but for the version:* 0 of 34 at 168a, its control
34 of 34; at 168b 0 of 34 with both versions put back and 34 of 34 as built, by
the end hash alone. *The vampire, the idol and the packet in play:* 168c and
168d, each the prototype event for event (0 of 260 runs, 0 of 400), and each
driven in the pane at 168e's stop. *The look and the numbers signed:* 168e, with
the two lines at 168e-post.

**The predictions.** Run v51 → v52 and World v43 → v44, both at 168b, as cut. One
did not hold: 168e was to fire no smoke, and did, since its event field was set
in `src/sim`, and the `-post` with it, taking the field out.

**What §168 hands on.**

- *To §169:* a `unit:healed` with no `stolenFrom` twinkles and ticks and one with
  it draws red motes, so as it stands a board-wide heal would twinkle and tick on
  every unit it heals at once.
- *To §171:* the Posse, the vampire, the Leech Jar and Leech (TODO, "The steals"),
  the last three PENDING in the prior table until it is rebuilt.
- *To §172:* `0.6.0` refuses a run saved by `0.4.0` or `0.5.0` (Run v52).
- *To any line about a steal:* "the damage their hits deal", since a poison's
  tick is its source's damage and no hit.

**The friction read.** Four lines filed in §168, all slips: no papercut and no
`distress`.

- *A line written before its result,* in all three sessions, after §166's three
  and §167's three. The kickoff's four and this session's one (a time limit it
  had not read, in a friction line) were caught on a re-read before their
  commits. The build session told the user that a doubled count was its own
  audio wrapper, unchecked, and took a suite run in another checkout as the
  commit's; the first was corrected in 168e's entry and the hook caught the
  second. Nothing wrong landed. AGENTS "Evidence" has the rule. Listed and left.
- *The shell's quoting,* in all three sessions (a newline inside a `node -e`
  string; a plants file lost to a refused heredoc; a backslash run refused at
  this close), after §164, §166 and §167. A resend each. Listed and left.
- *A worktree's folder,* twice in the build session: a `cd` into one moved the
  whole session there, and `vitest --root` from another checkout read that
  checkout's config and passed (498, 499). Neither is in the friction log
  before, by a search back to 2026-11-13. Left.
- *The kit's `drive` takes an unknown `until`* (500): once, a reload. Left.

**Sessions.** Three: `0ea69a9e` (the kickoff), `5022992f` (the sign to 168e's
stop), `f1672c4b` (the stop put again, 168e-post and this close); their reports
are in `retro/sessions.md`.
