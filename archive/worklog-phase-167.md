# WORKLOG — Round 13 (The unit kit)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 13's phases so far:
[archive/worklog-phase-165.md](archive/worklog-phase-165.md) (the
kickoff, §164, and the design, §165) and
[archive/worklog-phase-166.md](archive/worklog-phase-166.md) (`extends`,
the checklist and the mercenary's reskins). Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 167 — the dodge

The phase's inputs, by pointer: the design signed at 165a, the spec's
tranche 2A ([round-13-spec.md](round-13-spec.md)), forks 1 to 5 and 7 (the
return, the meter, the whirlwind, the carriers), with 165a's record and
§164's audit of the damage path (`archive/worklog-phase-165.md`); TODO's
Round 13 row for the whirlwind's `evadable`; the spec's Open list for §167
(each carrier's number, the dodge's look).

### The kickoff's audit, and the cut put to the user (2026-11-30)

Read at `64d23385`. Since §164's read (`a95f12e2`) only the units catalog,
its tests, the config hash and the ability registry's dead export have
changed under `src`, so the damage path stands as read there. The numbers
are BALANCE 2026-11-30, "what a dodge's share does"; the probes,
`scratch/167/`.

**What holds of the signed design.**

- *One path.* `World.applyDamage` has three callers, the damage op's three
  branches (`src/sim/effects/interpreter.ts`), and each knows its op, so
  `evadable` reaches it through its options. Counted in play: every strike
  the probe saw was a `unit:attacked`, and the only ones outside an
  action's boundary were the chain's later hops, not evadable.
- *27 evadable and 8 not,* recounted (`riders.mjs`), the chain's inner op
  among the 8. Where an evadable hit has a rider, the rider fires after it
  on the same phase (the cleaver, the light ray, the rake, the Snag, the
  charge), so a dodge drops the bleed, the blind, the pull and the
  knockback; the Gambit's and the Harry's spring back is a move on a phase
  of its own and still happens. A leap or a charge that falls short misses
  before `applyDamage`, so it moves no meter and shows no word.
- *The whirlwind's flag is already true,* so nothing flips: its two notes
  are landing notes of the dodge itself and go with it, in 167a's commit.
- *No Run bump:* the meter is on the battle's unit, which no save holds.
  The corpus pins events and the Run's hash, so it replays unchanged until
  a carrier's config lands.
- *A rollout's clone* is the World's snapshot read back
  (`src/bot/rollout.ts`), so a saved meter is carried into it.

**What the audit found.**

- *A meter lives one turn.* Each turn builds its units afresh
  (`battleWorld`), so "empty at each fight's start", with the meter on the
  unit, is empty at each turn's start, and a turn's leftover is lost. A
  rogue meets 4.7 evadable strikes a turn, an enemy rogue 2.8, so a small
  share seldom shows: at 1 in 6 a rogue dodges in 29 % of its lives.
- *The Miscreants are the cost.* In the prototype, 1
  in 3 on the player's rogue takes 0.86 off a fight's 10.68; on the
  Miscreants' rogues and ninjas it takes the fight from 19.13 to 28.10 and
  wins from 36 of 40 to 27. They read over their band already.
- *The rogue is the one behind.* TODO's kit watches quote the prior table
  v9; on v10 (BALANCE 2026-11-27) the rogue is −40.2 ± 8, the ninja +3.6 ±
  12, the rioter −2.4 ± 9, and the adventurer −1.4 ± 13, up from −28.4
  with the Snag. No share short of 1 in 2 brings the rogue level with a
  mercenary in the prototype.
- *The meter doesn't lock onto a rhythm.* Round 9's worry about a timer (two
  fixed cadences in phase shut a slow attacker out) has a meter's form, a
  fixed rotation of attackers. In the prototype an attacker who struck a
  carrier three times or more in a life had every strike dodged less often
  than independent draws would have it, at both shares read.
- *The dodge has no sound.* Three places say the miss has one
  (`src/core/events.ts`, DESIGN's combat section, META-ROADMAP's Round 13)
  and 165a repeated it: `fxChannel` in `src/audio/eventSounds.ts` means the
  swing's own cue, which plays on a hit too, and `SOUND_SOURCES` has no key
  for a miss. Today a dodge would be the word "Miss" over the dodger, in
  the swing's sound, and nothing on the dodger's body.
- *A passive's dummy cooldown shows.* The schema wants a cooldown and a
  timeline of an op-less ability, and three readers print them: the card's
  cadence column, the promotion's lines (probed, `inspire-delta.ts`: an
  officer's says "Inspire: cadence 0.70s → 0.55s" today, which means
  nothing) and the archetype editor's preview. The card's detail has no
  branch for a dodge and would read "dash 0" (`src/ui/abilityDetail.ts`).
- *Two tools would be blind:* the attack editor's formatter drops a key it
  doesn't know, caught by its round-trip test once a dodge ships; the stat
  sheet's duel lands every strike on a dodger.
- *The comments and docs* that a dodge makes false: 33 lines found by
  `landing-notes.mjs` (`git grep` over src, tools, tests and four docs), a
  few of them no claim about a dodge; `src/ui/HITSPLATS.md` is one. The
  sweep list for 167a. The pins that change on purpose: no strike emits
  `unit:missed` (`src/sim/World.test.ts`, `src/sim/triggers.test.ts`), the
  World's version (`snapshot-roundtrip.test.ts`, `spawn-overflow.test.ts`)
  and the adventurer's kit (`src/sim/snag.test.ts`).
- *No camp fields a carrier,* so a dodged strike that leaves a camp passive
  doesn't arise.

**The cut.** No batch runs; the probes above were local.

- **167a — the seam** (`none`). A `dodge` block on an ability (`dodges` n
  in `strikes` d, whole, 1 ≤ n < d), refused at parse unless the ability
  has no ops and no aura and targets `self`, and refused on a unit that
  already has one; the proposer skips it as it skips an op-less aura;
  `Unit` gains the meter, saved. `applyDamage` takes `evadable`, returns
  the HP the strike removed (at most what its target had) or null for a
  dodged one, and the op's three branches record the null as they record
  the false today. A dodged strike: the crit already drawn, the meter
  moved, `unit:missed`, then `dealMiss` and `evade`, and nothing else. Both
  whirlwind notes and every line of the sweep rewritten; TODO's row closed.
  Exit: a test per rule with its plant (the literal sequence of dodged
  strikes at 1 in 3, 2 in 5 and 1 in 4; an unevadable strike, a fall and a
  tick moving no meter; each of the five riders dropped; no battle rule on
  a dodge; no draw; overkill returning the HP there was; a snapshot and a
  rollout clone taken mid-meter; the 27 and the 8 pinned from the raw
  config), and the journal corpus replayed unchanged, with a control that
  moves it (a dodge planted on the mercenary in a worktree). Commit:
  `src/sim`, `src/core/events.ts`, their tests, DESIGN, ARCHITECTURE,
  HITSPLATS, TODO. Predicts: World v42 → v43, no Run bump, no draw and no
  stream; the smoke fires and replays unchanged.
- **167b — what shows an ability** (`batch`). The card reads "dodges 1 in
  3" with its cadence column blank, as Inspire's becomes, and Inspire's
  line leaves the officer's promotion; the archetype editor's preview says
  what a passive does; the attack editor writes and edits the block, its
  round trip pinned; the stat sheet's duel drops the strikes the meter
  drops. Commit: `src/ui`, `tools`, the tests. Predicts: no snapshot; no
  smoke (no sim path staged). Read at 167e: an officer's card has no
  seconds beside Inspire and its weapon keeps its own; wrong is a weapon
  without seconds.
- **167c — the rogue and the ninja** (`batch`). `dodge`, "Dodge", "Slips
  blades and shots; blasts and bolts always land.", 1 in 3, on both, and
  the Miscreants' count cut from ×1.5 to the factor that holds their cost
  in the study (×1.34 read 20.95 against today's 19.13); registry, locale,
  the fx list, DESIGN's lines. Commit: the configs, the tests, DESIGN.
  Predicts: no snapshot; the smoke fires and its seeded fights with a rogue
  may move; the corpus moves and is re-recorded. Read at 167e:
  `?encounter=brigands&roster=rogue:3,rogue:3,ninja:3,ninja:3,mercenary:3,archer:3`:
  a word over a rogue's third strike of a turn, and over every third after;
  wrong is a word on a blast, or a hit's number beside it.
- **167d — the adventurer** (`batch`). `sidestep`, "Sidestep", "Slips the
  odd blade or shot; blasts and bolts always land.", 1 in 5. Commit and
  predictions as 167c's, with the kit's pin in `snag.test.ts`. Read at
  167e: `?act=2&encounter=adventurer-with-guards&roster=adventurer:6,adventurer:6,mercenary:6,mercenary:6,archer:6,archer:6`:
  yours on every fifth strike of a turn, and theirs in the last wave when
  he lasts that long; wrong is one that dodges the first strike.
- **167e — the look, and the play** (`stop`). Both arms of each built
  behind a dev dial (named at the step), on the carriers in play: the word,
  "Miss" as it is or "Dodge"; a sound of its own, a short whoosh
  (`scripts/gen-sfx.mjs`), or none; the body, a quick sidestep and back
  (off under reduced motion) or still; the meter on the board, none or a
  thin bar. Leans: "Dodge", the whoosh, the sidestep, no meter. The shares,
  the names and the lines read in the same play. The losing arms and the
  dial go in a `-post`. Commit: `src/render`, the audio, the locale.
  Predicts: no snapshot, no smoke.

**The calls, with leans.** Two change what a reader of the signed design
may have pictured: (1) the meter empties each turn; (2) the numbers, 1 in 3
for the rogue and the ninja with the Miscreants' count cut, 1 in 5 for the
adventurer. Arms of (1): carried from turn to turn on the player's roster
slots (Run state, the enemy's never carried), or started half full (1 in 3
dodging the second, fifth and eighth). Arms of (2): 1 in 4 and the
Miscreants left alone (22.90 against 19.13 in the study, the rogue's gain
about halved); 1 in 3 and the Miscreants left alone (28.10). Smaller, built
on their leans unless the user says otherwise: (3) the names and the lines;
(4) Inspire's cadence off the officer's card and promotions; (5) a held
dodger (stunned, frozen, panicked) still dodges, as "each evadable strike"
has it, on at most 1.5 % of strikes; (6) the `dealt` sum on the boundary's
scratch lands with its reader, §168's op, the return landing here; (7) the
block's field names.

**The stretch the sign opens:** 167a to 167d, then 167e's stop. **The
phase's exit:** the meter's rules pinned and planted; the corpus unchanged
through 167b; the three carriers in play with the Miscreants held; the look
and the numbers signed. **Predicted over the phase:** World v43 and nothing
else. **To §171:** the Miscreants, the Guarded Adventurer and the Bandit
King named beside the kit watches; the watches read against v10's rows.

### The cut signed (2026-11-30)

**Signed** (the user: "Signing the cut and its reads.  I agree with with
your leans as well! 😁"): 167a to 167e with their reads, and every call on
its lean: the meter empties each turn; 1 in 3 for the rogue and the ninja
with the Miscreants' count cut to hold their cost, 1 in 5 for the
adventurer; the names and lines; Inspire's cadence off the card and the
promotions; a held dodger still dodges; the `dealt` sum with §168's op;
`dodges` and `strikes`. The cut is in the ROADMAP; the stretch runs 167a
to 167d, then 167e's stop.

### 167a — the seam (2026-11-30)

Built as the cut has it. One addition inside its intent: an ability with
no ops never proposes whatever it carries (`isPassive`, `schema.ts`),
where the skip asked for an aura, so the rule has one form and 167b's
displays read it too. The sweep list is at 1 hit, which is no claim about
a dodge (`landing-notes.mjs`); `applyDamage`'s comment carries lifesteal's
landing note (the HP summed on the boundary's scratch, §168).

**Checks.** `src/sim/dodge.test.ts`, 32 tests, passed on its first run, so
each rule was planted out (`scratch/167a/plants.json`, run in a worktree):
39 of 39 caught, the clean tree last and passing. The five riders are read
off the raw config and driven by real ticks (the cleaver, the light ray,
the rake, the Snag, the charge); the meter in a kit, its save and a rollout
clone through a catalog dash stood in as a dodge. The corpus, in the same
worktree: 0 of 34 journals differ; with a dodge of 1 in 3 on every
mercenary, 34 of 34. Typecheck and eslint on the touched folders clean;
`src/sim` and `src/config` with both snapshot files, 1713 of 1713.

### The hand-off after 167a (2026-11-30)

The session (`e3ba0a57`) ends at the hand-off trigger, at `4dbefa41`.

**Done:** §167's kickoff, the cut signed with every lean, and 167a, the
seam, its hook green. Not pushed: `57a27018`, `4cf7ffd8`, `4dbefa41` and
this one.

**Open:** nothing is half-built, no read is open and no call waits on the
user. Next: 167b, then 167c, 167d and 167e's stop, as signed.

**For 167b and after, not named elsewhere:**

- *167b's places,* read at the kickoff: the card's cadence column
  (`abilityRow` in `src/ui/UnitCard.ts`) and its detail
  (`src/ui/abilityDetail.ts`, a dodge's branch before the `self` one, or
  it reads "dash 0"); the promotion's cadence part
  (`src/ui/promotionDelta.ts`); the archetype editor's
  `abilityOutputLine`; the attack editor's `formatAbilitiesJson`
  (`tools/attack-editor/format.ts`, beside `aura`) and its form; the stat
  sheet's duel and `expectedStrike` (`tools/stat-sheet/`), where only an
  evadable strike meets the meter. `isPassive` (`schema.ts`) is the one
  question all of them ask.
- *The probe at 167c.* `scratch/167/share.ts` patches `applyDamage`, so on
  a tree where a carrier ships its dodge the patch would dodge twice: use
  it at the commit before, or run its 0/1 arm with the shipped dodge for
  the Miscreants' factor (`COUNT=<factor>`, its 0/1 arm at the shipped
  ×1.5 is the 19.13 to hold). It returns null for a dodge now; at
  `4dbefa41` it reads the Miscreants as before (19.13 and 28.10). The
  factor is not a monotone lever (BALANCE 2026-11-30), so read the factors
  around ×1.34 and not one alone.
- *The checks' harness:* `scratch/167a/plant.ts` runs a JSON of plants on
  the tree `PLANT_ROOT` names (a worktree under `output/`, its junction
  unlinked before it is removed), and `scratch/167a/corpus.sh` the corpus
  with its control there.
- *A new ability's rows* are ARCHITECTURE's "A new archetype", the "With a
  new ability" ones: the registry, `description`, `fx` or its reason
  (`src/render/fxRegistry.test.ts`), the locale.

### 167b — what shows an ability (2026-11-30)

Step zero: the five places are as the kickoff read them, and nothing else
in `src` or `tools` outside the sim prints a cooldown or a timeline but the
attack editor's preview and the stat sheet's weapon table (strikes and
heals only). Built as the cut has it, with one addition inside its intent:
the attack editor's preview said a passive's cadence and timeline too, and
says neither now, since `isPassive`'s own rule is that they are shown
nowhere.

- The cadence is one function (`abilityCadence`, `src/ui/abilityDetail.ts`)
  that the card prints and the promotion diffs. On the card it is a line
  under the detail, so a passive's blank takes no height (read in the pane:
  Inspire's row 50 px, the Cane's 64).
- The share reads through the locale (`card.ability.dodges`).
- The duel counts the target's meter, empty at its start, on an evadable
  weapon alone; a dodged strike does no damage and puts no rider on, and
  still counts as a strike made in the damage a second.

**Checks.** Eight new tests, worked from the raw config, passed on their
first run; 21 of 21 plants caught in a worktree (`scratch/167b/plants.json`),
the four clean files passing after. In the pane at `363a43f4` and dirty: the
officer's card (the Cane 0.50s, Inspire "aura inspired · reach 4" and no
seconds; the Sword, the Gambit and the Dash keep theirs), both editors (a
dodge toggled, edited to 2 in 5, refused beside an aura, on a weapon and at
5 in 5, and reverted to the byte). No read of a dodge on a card: no unit has
one until 167c.

### 167c — the rogue and the ninja (2026-11-30)

Step zero, the factor. The cut's ×1.34 was a 40-seed read at level 9. Read
again at three levels, and on the hands §162's board fielded where the
Miscreants are met (about level 12), the count is a lever with a floor:
eight bodies (×1.34 at a hand of six) is the cheapest count at 1 in 3 in
every read, tied with seven at level 9, and it holds their cost to +1.4 of
13.5 in the board's hands and +1.5 of 18.4 at the study's level 9 (BALANCE
2026-11-30, "the Miscreants' count under the dodge"). Built at ×1.34, as
signed. **For the user at 167e:** the count alone does not hold it
quite, and not at levels 7 and 11 of the study's rosters (+4.4 and +6.5 over
the undodged fight); the level budget ×0.95 with it reads +0.18 ± 0.47 in
the board's hands. The cut's lever is the count, so the budget is not moved.

Built as the cut has it: `dodge` on both kits, the registry's
`DODGE_ABILITY_IDS`, the locale, the list of abilities with no `fx`. The
player's copies gain by it too: in the 68 of those hands that hold one, the
enemy's dodging alone loses 14.59 a fight and with the player's 13.10.

**Checks.** The shipped dodge is the prototype's, event for event, on the
172 hands where no carrier is the player's. The carriers' test (the kits
pinned from the raw files; nine strikes of a blade, of an arrow and of a bolt
at each) with nine plants caught. Three pins moved: the stand-ins in
`dodge.test.ts` (the shipped dodge does now what the dash stood in for);
the ninja's kit of two; and the chaos census, not foreseen, where on its
seeds a `buyPortUnit` changes a run now and a `buyPortPacket` doesn't (the
runs moved with the carriers; which fight did it was not looked for). The
corpus: 19
of 34 moved, re-recorded, 0 of 34 after. In the pane at `08976fb4` and
dirty: the rogue's card (Gambit, Dash, "Dodge: dodges 1 in 3" and no
seconds), and one turn's log at four carriers, hit, hit, miss and on, with
"Miss" drawn.

### 167d — the adventurer (2026-11-30)

Built as the cut has it: `sidestep`, 1 in 5, on the adventurer. The same
block as the rogue's, so nothing but the kit and the share is new.

**Checks.** The carriers' test reads the three shares from the raw files and
ten strikes at each (a blade's and an arrow's dodged at the fifth and the
tenth, a bolt's never); five plants caught. `snag.test.ts`'s kit pin moved,
as the cut foresaw. The corpus: 2 of 34 moved, re-recorded, 0 of 34 after. In
the pane, act 2's Guarded Adventurer on a full turn and more, per battle: the
fifth strike at an adventurer is the miss (the archer's, a ronin's, a
mercenary's, whoever makes it) and no earlier one is; his card reads
"Sidestep: dodges 1 in 5", with no seconds.

### 167e — the look and the sound, built for the stop (2026-11-30)

`src/render/dodgeLooks.ts` holds the arms and the sidestep's pose, and
BattleRenderer places it off `unit:missed`. Four dials on the board panel
(Ctrl+Alt+P, live; or in the URL), a dev seam that goes when the look is
signed, as 161h's `move` did. The defaults are the cut's leans.

- **The word** (`dodgeWord`): `dodge`, "Dodge" (the lean), or `miss`, "Miss"
  as it was; the same italic white splat.
- **The sound** (`dodgeSound`): `1`, a whoosh over the swing's cue, or `0`,
  the swing alone. A fifth of a second of air, opening bright and closing
  dark, lighter than the dash's, at 0.55; generated, the other sixteen
  regenerated byte-identical.
- **The body** (`dodgeBody`): `1`, the dodger steps a third of a tile aside,
  across the line the strike came along, and back, in 0.26 s; `0`, still.
  None under reduced motion. It lies over a slide or a shove rather than
  replacing it (`SpriteAnimator.startSidestep`), since a carrier is as often
  moving or swinging as standing when it dodges (5 of 9 in the pane's fight).
- **The meter** (`dodgeMeter`): `0`, none (the lean), or `1`, a thin white bar
  between the action bar and the HP bar of every carrier, either side's,
  filling by thirds or fifths and empty at the dodge.

**Checks.** `dodgeLooks.test.ts` pins the pose, the direction, what the
sidestep leaves under a slide, a shove, a second one, a move and a cancel,
and the dials' defaults; thirteen tests passed on the first run, eleven
plants caught. In the pane (Chromium, so wiring, not feel), act 1 with four
carriers: the default arms, 9 dodges, 9 "Dodge", 9 whooshes, 9 sidesteps, the
farthest 0.34 tile; every dial turned the other way, 3 dodges, 3 "Miss", no
whoosh, no sidestep, and 864 reads of the four carriers' bars (0, a third or
two thirds) with none off and none on any other unit; reduced motion, 5
dodges and no sidestep. The whoosh was not heard, by me or anyone: the pane
has no ears, and the Miscreants' cluster of them least of all.

### 167e's stop, put to the user (2026-11-30)

Built from 167b on, unread; the URLs on the dev server:

- *The card* (167b): `?encounter=brigands&roster=officer:3,rogue:3,mercenary:3`.
  The officer's Inspire has no seconds and the Cane keeps its own; the
  rogue's Dodge reads "dodges 1 in 3". Wrong: a weapon without seconds.
- *The rogue and the ninja* (167c):
  `?encounter=brigands&roster=rogue:3,rogue:3,ninja:3,ninja:3,mercenary:3,archer:3`.
  A word over a rogue's third strike of a turn and every third after. Wrong:
  a word on a blast, or a hit's number beside it.
- *The adventurer* (167d):
  `?act=2&encounter=adventurer-with-guards&roster=adventurer:6,adventurer:6,mercenary:6,mercenary:6,archer:6,archer:6`.
  Yours on every fifth strike of a turn, and theirs in the last wave when he
  lasts. Wrong: one that dodges the first strike.
- *The arms:* add `&bp=dodgeWord-miss` and its like, joined by `_`
  (`bp=dodgeWord-miss_dodgeSound-0_dodgeBody-0_dodgeMeter-1`); `hide-1` starts
  the panel folded.

**To decide,** each with its lean: the word ("Dodge"); the sound (the
whoosh); the body (the sidestep); the meter (none); the shares (1 in 3 and
1 in 5), the names and the lines, as read in play; and the Miscreants: ×1.34
alone, or with the level budget ×0.95 (167c: +1.37 ± 0.53 on 13.49 alone,
+0.18 ± 0.47 with it). Lean: ×1.34 alone, the board at §171 reading it, since
the read is single fights with no daemon. The losing arms and the dials go in
a `-post`.

### The hand-off after 167e (2026-11-30)

The session (`03420f7a`) ends past the hand-off trigger, at `7713ec32`,
at 167e's stop.

**Done:** 167b to 167d, and 167e's arms built. Its brief said "run 167b to
167d and stop at 167e"; I took 167e's stop as the read of its arms
(planning.md, "From there the session runs to the next stop") and built them.
Not pushed: the eight commits from `57a27018` to `7713ec32`, and this one.

**Open:** 167b, 167c, 167d and 167e are ◐, all read at 167e's stop. The calls
that wait on the user are in "167e's stop, put to the user" above, the
Miscreants' ×1.34 or with the level budget ×0.95 among them.

**For the next session:**

- *The `-post`:* the losing arms, the four `dodge…` dials
  (`src/dev/boardPanel/state.ts`, `index.ts`), `setDodgeArms` and whatever of
  `dodgeLooks.ts` they leave; the meter's bar in `UnitOverlayLayer.ts` and
  `ui.css`; the clause "which of these stay" in DESIGN's "The dodge"; the words in
  `src/ui/HITSPLATS.md` and `hitsplat.miss` in the locale if "Dodge" wins.
- *If the Miscreants' budget is moved:* `config/encounters.json`, the
  Miscreants' `levelBudget` factor, the count staying at 1.34;
  the read is `scratch/167c/holds-shipped.ts 1.34:0.95:0/1 out.json` (its
  config check names the factors it expects) against
  `scratch/167c/arms/1.5_1_0-1.json`, the undodged arm; `table.mjs` prints the
  rows. The hands are `scratch/167c/hands.json`.
- *The phase exit:* the watches read against v10's rows and the Miscreants,
  the Guarded Adventurer and the Bandit King named to §171 (the cut's "To
  §171"), TODO's kit-watch lines quoting v9; the Round's kit watches' rows in
  BALANCE 2026-11-27.
- *The tools:* `scratch/167a/plant.ts` with a `plants.json` per step
  (`scratch/167b` to `167e`), run in a worktree; the last one is removed.

### 167e's stop, put again (2026-11-30)

Put again by the session `640e3414`, which booted each URL first
(`scratch/167e-stop/stop-urls.js`, the hidden runner, the build at
`0d6cb348`, two to four turns each, the driver's picks). Every dodge in 224
strikes at a carrier (167c's URL and 167d's as listed, and the Miscreants'
below) is the one the rule names, counted from the attackers' names with the
mage's and the grenadier's as the unevadable ones (`rule.mjs`; its control,
nobody unevadable, is off on 22 of the Miscreants' 131); no console error.
Two of the read scripts could not show what they ask for, and are replaced:

- *167c's wrong, "a word on a blast",* could not come up: Brigands fields
  bandits and archers. Read it on the Miscreants, which also has the cluster
  of whooshes and had no URL (one to five dodges a turn, six turns):
  `?act=3&encounter=miscreants&roster=mage:12,grenadier:12,mercenary:12,archer:12,rogue:12,ninja:12`.
- *167d's fifth strike* did not come up in seven turns on two seeds for the
  player's adventurers as listed, who met four at most. With two healers it
  came up in three of six turns on two seeds, and at seed 8 the boss dodged
  his fifth in the third turn:
  `?act=2&encounter=adventurer-with-guards&roster=adventurer:6,adventurer:6,healer:6,healer:6,archer:6,archer:6&seed=8`.

The URLs open on the character select unless `character=soldier` is added.
For the line as read: of the 27 evadable, the magic ones are the Jinx, the
Icicle and the Light Ray; the Bolt, the Chain and the blasts are not.

### 167e signed, with the reads of 167b to 167d (2026-11-30)

**Signed** (the user, after the four fights: "Wow, Claude.  I have very
little to add here 🤣 That feels really good.  I think I agree with all of
your leans! 😁"): the word "Dodge", the whoosh, the sidestep, no meter on
the board; 1 in 3 for the rogue and the ninja and 1 in 5 for the adventurer,
with the names and the lines as built; the Miscreants at ×1.34 and their
level budget as it was, §171's board to read it. 167b, 167c and 167d read
in the same play, no finding on any.

### 167e-post — the losing arms and the dials out (2026-11-30)

The four `dodge…` dials, `dodgeArms`, the meter's bar and `hitsplat.miss`
are gone; `dodgeLooks.ts` keeps the sidestep's pose and direction.

**Checks.** The board panel's two files, `UnitOverlayLayer.ts` and `ui.css`
are byte-identical to `c9d38185`, before 167e. The wiring, on a build of the
tree in the hidden runner (`scratch/167e-post/wiring.js`, three turns of the
Miscreants): 8 dodges, 8 "Dodge", 8 whooshes played, 8 sidesteps and no meter
element; the same on a bookmark with the old dials in it; under reduced
motion the same with no sidestep. Its control, a build with the word, the cue
and the motion test each broken: each is off, "Dodge" 0 and the whoosh 0 of
8, and the sidestep 0 of 8, or 8 of 0 under reduced motion.

### §167's close (2026-11-30)

**The exit by clause.** *The meter's rules pinned and planted:* 167a, 39
plants of 39 caught. *The corpus unchanged through 167b:* 0 of 34 at 167a,
its control 34 of 34; 167b touched no sim path. *The three carriers in play
with the Miscreants held:* 167c and 167d; the Miscreants to +1.37 ± 0.53 on
13.49 by the count alone (+0.95 ± 0.53 with the player's carriers dodging
too), which the user signed as held with §171 to read it. *The look and the
numbers signed:* 167e.

**The predictions.** World v42 → v43 and nothing else, as cut. The cut did not
foresee the chaos census moving at 167c.

**What §167 hands on.**

- *To §168:* `World.applyDamage` returns the HP a strike removed, or null for
  a dodged one; the sum on the boundary's scratch is §168's to build with its
  reader, the landing note in `applyDamage`'s comment. A dodged strike's null
  adds nothing to it.
- *To §171:* the fights whose enemies dodge (TODO, "The enemies that dodge"),
  and the kit watches against v10's rows, which TODO's row quotes now. The
  adventurer, the rogue and the ninja are measured there with their dodge for
  the first time.
- *To any step with a word on the board:* the hitsplat's kind and its CSS
  class are still `miss`, after `unit:missed`; the word alone is "Dodge".

**The friction read.** Seven lines filed in §167: four slips, two papercuts
and one `distress`, quoted to the user in full at this close.

- *A figure or a line written before its result,* in all three sessions (ten
  table cells by eye at the kickoff; quartiles and a foreseen pin at 167c;
  a count pooled over two rosters and a clause about an earlier session at
  the stop put again). §166's summary names the same pull in each of its
  three. Every one was caught by a recompute or a re-read before its commit,
  so it cost minutes and nothing wrong landed. AGENTS "Evidence" has the rule
  ("a line written before its result is marked as a prediction"). Listed and
  left.
- *The shell's quoting,* in all three sessions, after 163a, 163d, 164 and
  §166: calls refused by the heredoc, backslash and stdin guards in the first
  two, and in the third a script broken by a Markdown backtick inside its own
  template literal. The guards hold and each cost a resend. Listed and left.
- *The empty stylesheet from the dev-preview server* (papercut, 167e): left,
  seen once, `__probe.ready()` named the file and a restart fixed it.
- *The read scripts that could not show their read* (papercut, 167e): the two
  scripts replaced at `686dd4db`. Once; left.

**Sessions.** Three: `e3ba0a57` (the kickoff to 167a), `03420f7a` (167b to
167e), `640e3414` (the stop put again, 167e-post and this close); their
reports are in `retro/sessions.md`.
