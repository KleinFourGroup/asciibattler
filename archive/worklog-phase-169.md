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
the checklist and the mercenary's reskins),
[archive/worklog-phase-167.md](archive/worklog-phase-167.md) (the dodge) and
[archive/worklog-phase-168.md](archive/worklog-phase-168.md) (lifesteal).
Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 169 — the specials and global reach

The phase's inputs, by pointer: the design signed at 165a, the spec's
tranche 2B ([round-13-spec.md](round-13-spec.md)), its self arm, global reach
and global special, with 165a's record and §164's audit
(`archive/worklog-phase-165.md`); the self arm's probe and where it is carried
(TODO, "Not yet placed"); what a heal and a steal show
(`archive/worklog-phase-168.md`, "§168's close"); the spec's Open list for §169
(the global special's numbers).

### The kickoff's audit, and the cut put to the user (2026-12-01)

Read at `eee2d9c1`. Under `src` and `config` §166 to §168 have changed
since 165a's read; the surfaces below were read again. The numbers are BALANCE 2026-12-01, "what a global heal
does"; the prototype, its arms and outputs, `scratch/169/`.

**What holds of the signed design.**

- *The self arm stays carried.* 165a's probe re-run today reads as it did. The
  seven shipped `self` abilities pass the refusal: the dash, the blink and the
  pounce move, Raise Dead summons, Inspire and the two dodges have no ops.
- *No bump, no draw.* A heal's amount is already what an action captures, the
  selector is read off the def as it fires, and a waiting chain hop holds no
  selector; a heal rolls nothing. So World v44 and Run v52 stand through the
  phase, by the code.
- *The aura's reach is one compare* in a pass that already measures every pair
  (`World.ts:1351`).
- *The shaman's reach stays 6:* nothing engages for him, so his range is the
  largest `rangeCells` of his kit (`archetypes.ts:62`), and the bots class him
  as artillery by it.

**What the audit found.**

- *The refusal as signed leaves the heal on the wrong side.* A `self` leap that
  also heals passes it, and the probe's fourth row is that ability: the leap
  moved its caster and the heal of 30 took the foe 40 → 70. A heal on
  `enemyInRange` mends the foe too, by the code (`interpreter.ts:261` heals the
  action's target). So beside the signed refusal, a heal needs a selector that
  reaches its caster's side: `lowestHpAlly`, or an area or board that affects
  `allies` or `all`.
- *"When it has a victim" fires on every cooldown for a heal,* since the caster
  is one of its own victims (`propose.ts:414`), so it would chant at full
  health from the first tick. A heal's victim is a hurt body, as the healer's is
  (`Targeting.ts:720`).
- *A camp's `allies` holds the rubble.* Teams alone are compared
  (`targeting.ts:60`), and scenery with HP can be hit (`:78`), so the Frost
  Coven's shaman would mend rubble. A heal skips scenery, as a steal does. He
  would also mend another camp, as signed (fork 14); the one layout that draws
  the Coven has one camp site, and no act's theme is the tundra's.
- *What a board selector must refuse:* a summon's `at` is any selector
  (`schema.ts:308`) and a board has no cell; a chain needs a primary and a move
  a landing; a `rangeCells` or a floor other than 0 means nothing on it and the
  range above would read it.
- *A cast mends two bodies,* not a board: at might 6 and 12 s, 44 % of casts
  mend one, 24 % two, 28 % more (nine at most) and 4 % none, their one hurt
  body having died in the wind-up. Damage falls on a few bodies at a time, so
  the reach is seldom what matters, and 83 % of the heal is over the cap. The
  cooldown is the lever more than the amount.
- *A gate costs nothing up to a quarter.* Wanting two hurt bodies, three, or a
  quarter of the heal's whole worth reads −1.61, −1.58 and −1.70 against −1.77
  without, each ± 0.4, at a half to three quarters of the casts; wanting half of
  it reads −0.34.
- *The shaman pays his place.* +0.70 ± 0.41 as shipped against a sixth
  mercenary, −2.14 ± 0.39 with it, beside the stormcaller's −2.12 ± 0.49 and
  the healer's −2.42 ± 0.43; his XP goes from half his hand's (70 to 136) to a
  little over it (159 to 142), since a heal is booked; and the turns that run
  to the cap go from 17 to 9.
- *The enemy's shaman is the larger change.* The Dark Magic Posse 9.20 → 12.74
  a fight (+3.54 ± 0.62), the Plague Spreaders, three shamans in their last
  stage, 18.04 → 19.42 (+1.38 ± 0.69). On §162's board they cost 6.94 and
  10.22 an instance (the Posse's before its vampire), in an elite's band of 6
  to 18 with its target at 12 (act 3 is not yet read against it). Levels ×0.85 hold each (+0.13 ± 0.69 and −0.23 ±
  0.57).
- *The sound.* Each healed body plays the heal's tick (`eventSounds.ts:80`), so
  a cast plays up to nine at once on a key with four elements
  (`AudioPlayer.ts:233`).
- *A board aura has no edge to draw:* the ring and the wave run at the radius
  (`BattleRenderer.ts:504`). No unit carries one before Round 14's totems, so
  nobody can read its look this round.
- *Displays and tools.* The card would read "reach 0" and no area tag; the
  attack editor's selector list, form, preview and formatter name each selector
  by hand, and its aura form a whole radius; the stat sheet reads a heal as one
  body's. `explosionPlacement` gives a board no cell, so it draws no burst.
- *A comment out of place:* `proposeCasterAnchoredBlast`'s sits over
  `burstIsFor`'s (`propose.ts:393`); fixed in 169b.
- *The prior table's shaman* is the one without the heal until §171 rebuilds
  it, so the ARM prices him at −47 till then.

**The cut.** No batch runs; the probes above were local.

- **169a — the refusals** (`none`). At parse: a `self` ability with ops must
  carry a move or a summon (as signed); a heal's selector must reach its
  caster's side (above). Exit: a test for each with its plant, every shipped
  def still parsing. Commit: the schema, its tests, the TODO row. Predicts: no
  snapshot, no draw; the smoke fires.
- **169b — the `board` selector** (`none`). `{ kind: 'board', affects }`: every
  combat-targetable unit `affects` admits, in `world.units` order, no cells;
  damage (one crit roll, no ring), a status and a push from the caster; a
  confused caster's is `all`; proposed when it has a victim, as a burst on its
  caster is; no cell or unit surfaced; its reach null; the refusals above. With
  it the card ("whole board"), the attack editor, the archetype editor's line.
  Exit: a test per rule with its plant; the corpus unchanged, with a control
  that moves it (the wail made a board's, in a worktree). Commit:
  `src/sim/effects`, `archetypes.ts`, `src/ui`, `tools`, their tests, DESIGN,
  ARCHITECTURE. Predicts: no snapshot, no draw by a shipped ability; the smoke
  fires and replays unchanged.
- **169c — a heal on an area** (`none`). On an `aoe` or a board the heal op
  mends each victim but scenery by the amount captured at cast (a ring's share
  rounded), clamped, each booked; `unit:healed` for each, the full ones at 0
  (gotcha #80), marked as an area's for 169f. An ability whose ops are heals
  proposes only with a hurt body among them. Exit and commit as 169b's, the
  control the healer's Heal made an area's. Predicts: as 169b.
- **169d — the aura's reach** (`none`). `radius` takes `'board'`; the pass, the
  card, the editor; no ring and no wave, with a landing note for Round 14.
  Exit: a test per rule with its plant, the corpus unchanged. Commit:
  `src/sim`, `src/render`, `src/ui`, `tools`, their tests, the docs. Predicts:
  as 169b.
- **169e — the shaman's heal** (`batch`). The ability on his kit, its line and
  locale, its `fx` reason, DESIGN. Exit: the shipped shaman replays the
  prototype event for event on the study's fights, his own and the enemy's.
  Commit: the configs, the locale, the registry, the tests, DESIGN, TODO's
  watches. Predicts: no snapshot; no stream; the corpus moves where a journal
  fields or meets a shaman (two of the 34 recruit one in their commands) and is re-recorded; the
  smoke fires. Read at 169f:
  `?encounter=brigands&roster=shaman:3,mercenary:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`:
  from the first wound, about every 12 s, a short chant, then a "+N" on every
  hurt ally wherever it stands, the ghouls among them; wrong is a "+N" on a foe
  or on scenery, or a chant with nobody hurt.
- **169f — the look, and the play** (`stop`). Both arms of each behind a dev
  dial: the cast's sound, one cue of its own with the mended bodies silent, or
  each body's tick; the cast's look, a cyan ring running out from the shaman
  over the board (off under reduced motion), or the numbers and the twinkles
  alone. Leans: the one cue, the ring. With it the Posse's play
  (`?act=3&firstNode=elite&encounter=darkMagicPosse&roster=mercenary:10,mercenary:10,reaver:10,archer:10,archer:10,healer:10&character=soldier`),
  the name, the line and the numbers. The losing arms go in a `-post`. Commit:
  `src/render`, the audio, the config's `fx`, the locale. Predicts: no
  snapshot; the smoke fires and replays unchanged.

**The calls, with leans.**

1. *The numbers.* Might 6 and his magic (about 9 to 10 at level 3), every 12 s
   flat, a 0.5 s wind-up and the specials' 0.3 s recovery, before a raise when
   both are ready. Arms: might 4 every 10 s (−2.18 ± 0.42), more often and
   smaller; might 4 every 12 s (−1.77 ± 0.40), the same at less.
2. *When it fires.* (a) As soon as one ally is hurt, by your call at §133 to drop
   the gate; (b) two hurt at least, a number on the selector: −1.99 ± 0.42 for
   −2.14 ± 0.39, 1.8 casts a life for 2.5, 6 % of them on one body for 44 %.
   Lean: (a), since one body mended is suboptimal and not broken; (b) reads
   more like a global heal and costs a field.
3. *The name and the line.* **Mending Rite**, "Mends every ally on the board,
   itself included." Arms: "Spirit Rain", "Mass Mend".
4. *The enemy's.* (a) Both elites left to rise, toward their target, and named
   beside the watches for §171; (b) held, levels ×0.85 in the Posse's waves and
   the Spreaders' last stage. Lean: (a).
5. *Two places the cut differs from 165a:* the refusal widened to a heal's
   selector, and "has a victim" read as a hurt body, scenery left out. Lean: as
   written.
6. *The aura's reach* is as signed, and has no carrier until Round 14. Arms: (a)
   built now, headless, its look left to the totems; (b) carried to Round 14
   with them, as the self arm was. Lean: (a): it is a compare, and §170's officer
   could take it.

Smaller, built on their leans unless the user says otherwise: a confused
shaman mends both sides; a camp's shaman mends every camp on the board; the
stat sheet lists the heal as one body's; a heal that reaches a full body emits
its 0.

**The stretch the sign opens:** 169a to 169e, then 169f's stop. **The phase's
exit:** the refusals, the selector, the area heal and the aura's reach pinned
and planted; the corpus unchanged through 169d; the shaman's heal in play; its
look and numbers signed. **Predicted over the phase:** no bump. **To §171:** the
Posse and the Spreaders beside the watches; the shaman's row with the prior
table.

**Not read:** a run, a daemon, the Frost Coven's fight; the Posse and the
Spreaders at one roster and level each.

### The hand-off after the kickoff (2026-12-01)

The session (`13abe3f2`) had the kickoff as its task and stops at `31ff14d8`,
with the cut put to the user and not signed. Nothing under `src` or `config`;
not pushed: `31ff14d8` and this one.

**Open:** the cut, its reads and its six calls, with the smaller ones. No read
is open and nothing is half-built. Next: the sign, the cut into the ROADMAP,
then 169a to 169e and 169f's stop.

**For the next session, not named elsewhere:**

- *The prototype* is `scratch/169/gheal2.ts` (`gheal.ts` is the first build,
  whose `start` arms never took effect). It stands the heal in on the bear's
  `maul` id, as an ally burst on its caster with no cells, patched over
  `EffectAbility.prototype.propose` and `EffectAction.prototype.fireOpsAt`: so
  169e's "event for event" is up to the ability's id. It heals in `world.units`
  order and emits a 0 for a full body. An arm of 200 runs takes about 90 s
  with seven processes at once.
- *Adding arms:* `arms*.mjs` beside it write the JSON; `table.mjs` and
  `tables.mjs` print the outputs.
- *The read URLs:* the Posse's was booted at 168e; the shaman's was not, and
  no heal exists yet. Boot both before 169f.

### The cut signed (2026-12-01)

"Signing the cut and those leans, Claude! 😁" So the cut, its reads, the six
calls and the smaller ones as leaned: might 6 and his magic every 12 s, cast
when an ally is hurt; the **Mending Rite** (`mending_rite`), "Mends every ally
on the board, itself included."; the Posse and the Spreaders left to rise, for
§171's watches; the refusal widened to a heal's selector; a hurt body as a
heal's victim, scenery left out; the aura's reach built now, headless. The
session goes on in the same conversation, so the hand-off above was not used.

### 169a — the refusals (2026-12-01)

Built as the cut has it: a `self` def with ops and neither a move nor a
summon, and a heal on a selector that does not reach its caster's side, both
refused at parse. The self arm's TODO row says so.

**Checks.** Two tests in `schema.test.ts`, 12 plants, 12 caught, the clean tree
last and passing (`scratch/169a/`, in a worktree). Every shipped def parses,
the catalog being parsed at load. Typecheck and eslint on `src/sim/effects`
clean. No behaviour changes, so the corpus was not run.

### 169b — the `board` selector (2026-12-01)

Built as the cut has it. The area's and the board's victims come of one
function (`areaVictims`, `interpreter.ts`), where damage and a status each
built the area's, with the confused caster's `all` in one place; the blast on
its caster and the board propose through one (`proposeBurst`). A summon's
anchor is a type of its own, so a board there fails the typecheck as well as
the parse. `proposeCasterAnchoredBlast`'s comment is back over it.

**Checks.** `board.test.ts`, 14 tests, with one for the card and one for the
attack editor's formatter; 23 plants, 22 caught as first run; the twenty-third
(the wrong side's victims, proposing) was missed because the test left foes on
the board, rewritten and caught; the clean tree last and passing. The corpus,
in the worktree: 0 of 34 journals differ; with the whirlwind made a board's, 13
of 34. Typecheck and eslint on the touched `src` clean.

**Not covered:** the attack editor's form (the selector's option and its
Affects field) and the archetype editor's line typecheck and were not opened.

### The hand-off after 169b (2026-12-01)

The session (`13abe3f2`) ends at the hand-off trigger, at `431b8cda`. The cut
was signed in it ("The cut signed"), and 169a and 169b are built, committed and
ticked: `2e0aea9c` and `431b8cda`. Not pushed: those and the kickoff's docs
commits.

**Open:** nothing waits on the user and nothing is half-built. Next: 169c, then
169d, 169e and 169f's stop.

**For the next session, not named elsewhere:**

- *169c's seams.* `executeHeal` takes `areaVictims` (`interpreter.ts`), which
  damage and a status share since 169b; scenery is `isInertNeutral`. The hurt
  gate goes in `proposeBurst` (`propose.ts`), the one proposer a blast on its
  caster and a board share. The prototype heals in `world.units` order and
  emits a 0 for a full body, so 169e's replay needs both.
- *169d's readers:* a number in the types finds all but two, the card's
  `reach ${def.aura.radius}` (`abilityDetail.ts`) and the attack editor's
  preview (`r${d.aura.radius}`), which are template strings.
- *The harness.* `scratch/169a/plant.sh <step>` copies the tree's uncommitted
  work into the worktree `output/wt169` and runs `scratch/<step>/plants.json`
  there (`plants.mjs` beside each writes it); `scratch/169b/corpus.sh <step>
  <control.mjs>` then runs the corpus as built and under the control. The
  worktree was removed at the end: make it again (`git worktree add --detach
  output/wt169 HEAD`, the `node_modules` junction by PowerShell). A multi-file
  patch is a spec for `scratch/169a/patch.mjs`, written with the Write tool.
- *The prototype,* for 169e: the entry above ("The hand-off after the kickoff").

### 169c — a heal on an area (2026-12-01)

Built as the cut has it. One body's heal is one function (`mend`), which the
single target shares, so an area's and the healer's clamp, book and emit alike.
`unit:healed` carries `area` for 169f. The gate reads the caster's own side: a
hurt foe that an `all` heal would mend is no reason to cast it, and an area
aimed at a foe that only heals is gated too, on the blast where it would land.

**Checks.** `areaHeal.test.ts`, 16 tests; 23 plants, 23 caught, the clean tree
last and passing. The corpus, in the worktree: 0 of 34 journals differ; with
the healer's Heal made an area's, 16 of 34. Typecheck and eslint on the touched
`src` clean.

### 169d — the aura's reach (2026-12-01)

Built as the cut has it: an aura's `radius` is a whole number of cells or
`'board'`. The renderer draws no ring and no wave for it, and the note for the
totems' look is in META-ROADMAP, Round 14's totems. In the attack editor a
"Whole board" box stands in for the radius.

**Checks.** Two tests in `aura.test.ts`, one for the card, one row in the attack
editor's formatter test; 11 plants, 11 caught, the clean trees last and passing.
Two assertions of mine could not fail and were taken out: a body at 0 HP, which
the tick reaps before the aura pass, and a dead carrier. The corpus, in the
worktree: 0 of 34 journals differ; with the officer's Inspire over the board, 2
of 34. The renderer has no headless test; with its skip taken out the typecheck
fails (`BattleRenderer.ts`, a string added to a number).

**Not covered:** the attack editor's form typechecks and was not opened.

### 169e — the shaman's heal (2026-12-01)

Built as signed: the Mending Rite (`mending_rite`), might 6 and his magic every
12 s flat, a 0.5 s wind-up and a 0.3 s recovery, before a raise. His reach stays
6. The archetype editor's formatter writes the kit with no space after its
comma, and the file holds it so.

**The exit.** `scratch/169e/replay.ts`: the shipped shaman, unpatched, against
the prototype (the bear's `maul` id in the rite's place, its own op never fired,
since a heal on an area mends now), every battle event folded with the
ability's id and the `area` mark mapped away. The enemy's: 0 of 240 runs differ
(the Posse and the Spreaders, seeds 1 to 120). His: **10 of 200 differ,** all in
the Miscreants, whose warlock confuses him: by the signed smaller call a
confused shaman's rite mends both sides, and the prototype knew nothing of
confusion. With that rule given to the prototype, read off the status's key, 0
of 200 (15 casts were confused). The prototype reads the kickoff's 7.41 pool
lost; the shipped rite reads 7.57 (BALANCE 2026-12-01). Its controls: the
prototype at might 7 parts on 48 of 50 and, the enemy's, 13 of 20; with no gate,
25 of 25. A prototype that mends rubble reads the same 10 of 200 as one that
does not, so these runs never reach a camp's shaman beside hurt rubble; the
scenery rule rests on `areaHeal.test.ts`.

**Checks.** `mendingRite.test.ts`, 8 tests; 9 plants, 9 caught, the clean trees
last and passing. The corpus: 3 of 34 journals differ as built (chaos-1, -5 and
-16 of their tables, two of which name a shaman), 0 of 34 with the rite out of
his kit, so the 3 are the rite's. Re-recorded, and 0 of 34 after.

**Not verified:** the read is 169f's. Nothing was seen in the pane yet.

### 169f — the look's arms (2026-12-01)

Both arms of each behind a board-panel dial, the defaults the cut's leans:
`mendSound` (`cue`, one sound a cast with the mended bodies silent; `ticks`, the
heal's tick a body) and `mendLook` (`ring`, 64 cyan motes out over the board at
one speed, 0.8 s to the far corner, off under reduced motion; `plain`). The cue
(`mend.wav`) is generated: a soft open fifth, then three rising bells. The cast
carries an `fx` key now, so its reason in the list without one is out again. The
ring's mote was 0.42 and read faint in the pane; it is 0.6.

**Checks.** `healRing.test.ts`, 6 tests; 11 plants, 11 caught, the clean trees
last and passing. In the pane (Chromium, hidden, driven by hand): the shaman's
read URL at seed 3, two casts 12 s apart, one `mend` a cast and no tick, every
heal on his own side, all the ring's motes at one radius, 176 of 1024 sprites
at its height; the Posse's URL at seed 2 under the other arms, no ring, no cue,
one tick a mended body, no foe and no scenery mended. The attack editor's board
selector and its "Whole board" aura box were opened and work; nothing saved.

**Not verified:** how either arm sounds or feels in motion, Firefox, and reduced
motion by eye (the strip is pinned headless).

### The stop at 169f (2026-12-01)

Put to the user, with 169e's read in the same play. The session (`d4a610a9`)
built 169c to 169f at `35a3fbed`, `4fecad31`, `4f65b4b2` and `fb4dd90b`; not
pushed. If the stop is put again by a fresh session, the choices are:

1. *The sound:* `mendSound-cue` (the default and the lean) or `mendSound-ticks`.
2. *The look:* `mendLook-ring` (the default and the lean) or `mendLook-plain`.
3. *The name and the line:* the Mending Rite, "Mends every ally on the board,
   itself included."
4. *The numbers:* might 6 and his magic every 12 s.
5. *A confused shaman,* found at 169e and not read at the kickoff: his rite
   mends both sides, as the smaller call has it. Over his 200 runs it happened
   in 15 casts and cost the pool 0.15 a fight (7.41 → 7.57; −2.14 → −1.98). Arms:
   (a) as signed; (b) a heal reads the def's own side whatever the confusion.
   Lean: (a), since a confused caster's blast takes both sides already.

**The plays.** A dial is set in the URL by adding `&bp=mendSound-ticks`,
`&bp=mendLook-plain`, or both as `&bp=mendSound-ticks_mendLook-plain`; or live in
the board panel (its `mend sound` and `mend look` rows).

- *His:* `?encounter=brigands&roster=shaman:3,mercenary:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`.
  From the first wound, about every 12 s, a short chant, then a "+N" on every
  hurt ally wherever it stands, the ghouls among them. Wrong: a "+N" on a foe or
  on scenery, or a chant with nobody hurt.
- *The enemy's, in the Posse:* `?act=3&firstNode=elite&encounter=darkMagicPosse&roster=mercenary:10,mercenary:10,reaver:10,archer:10,archer:10,healer:10&character=soldier`.

**For the next session.** The losing arms go in a `-post`: `MendArms` and its
reader in BattleRenderer, the two dials, and the loser's parts (the cue's `mend`
key and wav, or the ring's `ring` channel and `healRing.ts`); the registry's
`audibleHeal` goes back to every heal if the ticks win. `f9db77dd` is 168e's. The
plants worktree `output/wt169` still stands, with its `node_modules` junction,
because the session's shell was in it: unlink the junction first.

### 169f-post (2026-12-01)

**Signed 2026-12-01,** every lean: one cue a cast, the cyan ring, "Mending Rite"
and its line, might 6 and his magic every 12 s, and a confused shaman mending
both sides, as built. 169e's read, put in the same play, is taken with it.

The losing arms are out: `MendArms`, the two dials and the per-body tick. What
the board panel's files held before 169f they hold again.

**A gap of 169f's, closed.** With the arms gone, one plant passed the whole
suite (4284 tests): the fx key without its sound. The bodies of an area's heal
are silent because their cast sounds, so a board heal could have shipped mute.
`fxRegistry.test.ts` now holds that every ability healing over an area or the
board has a sound in its `fx`. Two sentences 169f made false are corrected too:
DESIGN's list of what reduced motion strips, and the renderer's.

**Checks.** 11 plants, 11 caught, the clean trees last and passing; the two
that missed on the first run were the cue's (no test) and the ring's (caught by
a test I had not named). No file under `src/sim`, `src/run`, `src/core` or
`config` is touched, so the corpus was not run. In the pane (Chromium),
the shaman's URL at seed 3 over three battles: 5 casts, 5 cues, 5 rings, no tick,
44 heals on his own side and none off it; with the old dials still in the URL,
the same one cue and one ring a cast.

### §169's close (2026-12-01)

**The exit by clause.** *The refusals, the selector, the area heal and the
aura's reach pinned and planted:* 169a, 12 plants of 12; 169b, 23 of 23, one
test rewritten since it could not fail; 169c, 23 of 23; 169d, 11 of 11, two
assertions taken out since they could not. *The corpus unchanged through 169d:*
0 of 34 at 169b, 169c and 169d, the controls 13, 16 and 2 of 34. *The shaman's
heal in play:* 169e, 9 plants of 9, the enemy's event for event (0 of 240) and
his in 190 of 200, the ten the confused casts the prototype had no rule for (0
of 200 with it). *Its look and numbers signed:* 169f and 169f-post, 11 plants of
11 at each.

**The predictions.** No bump, as cut: World v44, Run v52. One did not hold: 169e's
exit, event for event, for the reason above. It costs the pool 0.15 a fight, so the
shaman reads −1.98 and not the −2.14 the cut was signed on; signed at 169f as it is.

**What §169 hands on.**

- *To §170:* an aura may reach the whole board (`radius: 'board'`), which the
  officer's redesign could take. It draws no ring and no wave, so its look would
  be built with it (the landing note is META-ROADMAP's, Round 14's totems).
- *To §171:* the Posse, the Spreaders and the shaman (TODO, "The Mending Rite").
  His prior row is the one without the rite until the table is rebuilt.
- *To any heal over an area:* its bodies are silent, so its `fx` needs a sound
  (`fxRegistry.test.ts` fails without one).
- *To the next session:* the plants worktree `output/wt169` still stands, since
  this session's shell sat in it to the end. Unlink its junction
  (`cmd /c rmdir output\wt169\node_modules`) before `git worktree remove`.

**The friction read.** Seven lines filed in §169: five slips, one papercut and one
`distress`, quoted to the user in full at this close.

- *A `cd` that moved the session* (504), put to the user in a line. A Bash call
  that ends in another folder makes the app name it the session's primary
  directory, with a note not to `cd` back to the root. Ten lines in the log: 121g,
  three at 122o, before §123, 124j, its driver's, 124.5i, 168a and 169c; §168's
  close found only its own, by a search back to 2026-11-13. The user ruled a hook
  for it out on 2026-10-18 (`archive/post-118-worklog.md`, after 124j's read),
  when each was read as harmless, and a note in seven briefs had stopped none. Since
  then it has cost more: at 168a the folder held to the turn's end and here to the
  session's, two calls were refused, both sessions left a worktree they could not
  remove, and the app's note against the task's is this phase's `distress` as it
  was 122o's. Lean: left, as ruled. A command typed by hand is where it happens,
  beside a script that keeps its own `cd`.
- *A test that could not fail, or nothing testing at all:* 169b's one, 169d's two,
  and 169f's cue, which passed the whole suite when planted out (§168 had one).
  Each was found by a plant before anything rested on it, at a minute or two.
  The plants are the instrument; listed and left.
- *The shell's quoting,* in both sessions (a patch spec sent as a heredoc, refused
  once in each), after §164 and §166 to §168. A resend each. Listed and left.
- *A line written before its result,* in both reports, caught on a re-read or
  reported as the difference it was. Nothing wrong landed. AGENTS "Evidence" has
  the rule. Listed and left.
- *Arms that never took effect* (501): once, caught by two identical rows.
  oracles.md has the line. Left.
- *`git commit -am` failed the hook* (the papercut, 502): a TODO line ("Not yet
  placed"), its cause not traced.

**Sessions.** Two: `13abe3f2` (the kickoff to 169b) and `d4a610a9` (169c to 169f's
stop, then 169f-post and this close in a later turn); their reports are in
`retro/sessions.md`.
