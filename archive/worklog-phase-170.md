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
[archive/worklog-phase-167.md](archive/worklog-phase-167.md) (the dodge),
[archive/worklog-phase-168.md](archive/worklog-phase-168.md) (lifesteal) and
[archive/worklog-phase-169.md](archive/worklog-phase-169.md) (the specials
and global reach).
Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 170 — the kits by taste

The phase's inputs, by pointer: the three pieces in
[ROADMAP.md](ROADMAP.md) §170; the spec's Open list for §170
([round-13-spec.md](round-13-spec.md), "Later, at their phases") and §164's
audit of the officer, the commissar and the release
(`archive/worklog-phase-165.md`); TODO "Round 13", the ranged attacks' release
and the officer, whose study's driver is machine-local
(`scratch/154/officer-study.ts`); the officer who calls draftees, read at a desk
(BALANCE 2026-11-29), and the draftee (`archive/worklog-phase-166.md`);
ARCHITECTURE's "A new archetype" for the commissar; what an aura over the board
does and lacks (`archive/worklog-phase-169.md`, "§169's close").

### Before the kickoff: the plants worktree, outside the repo (2026-12-01)

The user asked about the `cd` pattern of §169's close and had it tested in the
same session, `d4a610a9`, with leave to `cd` back to the root: the app's note
against that is meant for a session started in a worktree.

**What §169's close got wrong.** It says the folder held to the session's end. One
`cd` back to the root ended it, as one had at 124.5i; the session had stayed because it
followed the note. And its cost left out the two results read
off the wrong tree: 86f's benchmark (both legs on the baseline) and 168c's
full-suite pass. `output/wt169` is removed.

**Measured** (Claude Code 2.1.331, auto mode, this machine). A call that ends in a
folder inside the project keeps the session there (the control, `scratch`), unless
the call fails. One that ends in `../asciibattler-wt/plants`
does not: "Shell cwd was reset" after each of the four that did (three in Bash, one
in PowerShell), with no note from the app, and a fifth, which failed, left the
shell at the root too. Calls sent beside one ran on `main` and none was refused. A
worktree there with a `node_modules` junction ran 169f-post's plants (11 of 11, its
control clean), the suite (4285), the typecheck and the corpus (0 of 34, its
control 16 of 34, 169c's count), with no prompt, and was removed at the first
try.

**The scripts** are `scratch/wt/`: `make.sh`, `plant.sh <step>`, `corpus.sh <step>
<control.mjs>` and `remove.sh`, the junction first.

**Not tested:** a permission mode other than auto, the file tools on a path out
there, a fresh session, and where the shell resets to when it was already moved.
A folder inside the project still keeps the session, as the control shows, but
with no note against going back. Where a plants worktree goes is a clause in
`process/oracles.md`, signed 2026-12-01.

### The kickoff's audit, and the cut put to the user (2026-12-01)

Read at `d8874b02`. Nothing under `src` or `config` has changed since 169f-post
(`441f8f81`). The numbers are BALANCE 2026-12-01, "the ranged release, the
officer and the commissar"; the probes, their arms and outputs, `scratch/170/`.

**The instrument** is §169's play loop with an arm made of config, set in the
process before any run: units, abilities, statuses and waves merged over the
parsed records, and a weapon's recovery made 0.3 s (`kits3.ts`). Five fights at
80 seeds, as §167 to §169 read; and the officer study's second grid, ten fights
an act at levels 7, 10 and 12 at 60 seeds. With the rite of the camps' one
shaman (the Frost Coven's) taken out, it replays §169's kickoff cells to the
hundredth; with it in, it and §169's own probe agree cell for cell on today's
tree (the healer −2.44, where §169 read −2.42 before the rite shipped). So the
rite on a camp's shaman moves three of the five fights by a few points, as 169e
meant it to.

**The release.**

- *Where it frees a step.* A step takes 0.50 to 0.85 s (the catapult's about 2).
  Released, the bow frees 1.2 to 1.6 s of its cadence, the halberd 1.1 to 1.3,
  the light ray 0.9 to 1.2, the vial and the molotov 0.6 to 1.1, the chain 0.65
  to 0.9 (`holds.ts`, at levels 1, 7 and 12). The pistol frees 0.10 to 0.25,
  under a step, and the bolt 0 to 0.15, its wind-up being most of its cadence.
- *The catapult's shot would slow.* Its fixed phases nearly fill its cadence,
  and a timeline with no `fill` is not clamped to it (`timeline.ts:53`), so a
  0.3 s recovery holds the catapult 0.1 to 0.2 s past it.
- *TODO's list of eight leaves out the chain lightning,* the stormcaller's,
  which recovers by `fill` as well.
- *It moves no pool:* −0.05 ± 0.14 with the bow released on both sides, −0.06 ±
  0.15 with all nine; each carrier against itself within ±0.07 but the rioter's
  −0.27 ± 0.12 and the stormcaller's −0.26 ± 0.15; six archers −0.90 ± 0.25. An
  archer shoots 5 % more often and steps 10 % more often. The capped turns don't
  move (2 and 2 in about 1,300). So the call is the look in play, not the
  balance.
- *What else reads `fill`:* the ranged yield scores above an attack because a
  recovery that fills its cadence leaves the archer no idle tick
  (`movement.ts:514`). Released, the archer is idle between shots, and the
  mover's swap-through takes an idle blocker at once, so by the code the yield
  is needed less, and its comment stops being the whole reason. PATHING's
  shipped-layout battles field two ranged a side, so its tables would move.
- *A dial's traces:* the config hash reads the raw JSON (`configHash.ts:22`), so
  a page with the release dialed would record its battle traces under the
  shipped hash.

**The officer, on base mobility 3.**

- *What he costs:* +1.79 ± 0.28 a fight against a sixth mercenary on the five
  fights, and +1.50, +1.57 and +1.51 (± 0.22 to 0.28) on the grid's acts 1, 2
  and 3, where the study read +1.87, +1.27 and +1.59 on 120 seeds before §167 to
  §169.
- *His aura is most of his worth, and its defense most of the aura:* off, he
  costs +5.30 ± 0.28; with the +2 mobility alone +3.81 ± 0.26, with the +1
  defense alone +2.56 ± 0.22. The mobility is worth 1.5 without the defense and
  0.8 with it.
- *Power 2 is the gap:* at power 1 he reads −0.03 ± 0.27, as 2026-11-11 found.
  Rarity sets power (1/1/2/3, signed at 153b), so a redesign earns the 2.
- *Where he stands:* he still deals a third of a mercenary's damage (11.3 a turn
  to 36.2) and dies 0.62 times a turn to 0.52. His XP is 55 a battle to his
  hand's 141, since an aura is booked nothing, so in a run he falls behind his
  hand by levels, which no single fight at one level shows.
- *The rares beside him* on the five fights: the reaver −0.40, the vampire
  −0.27, the halberdier −0.34, the corrupter −1.02, the catapult +0.96, the
  cavalier +2.01, the telekinetic +4.13 (each ± 0.15 to 0.29). The officer reads
  worse than every rare here but the cavalier and the telekinetic, which this
  harness reads worst of all.
- *The release leaves his read alone:* each of his arms with all nine released
  reads within one error of the arm by `fill` (the officer +1.66 for +1.79, the
  sidearm −0.43 for −0.50, the rally −0.84 for −0.61, the commissar −0.28 for
  −0.46). So the ROADMAP's order, the release before the study, need not hold.
- *The Generalissimo is an officer* at power 3 in each of his stages
  (`config/encounters.json:724`, `:741`, `:756`), so a change to the officer's
  record is a change to act 2's boss. Each redesign below costs a hand at level
  10 +2.2 to +2.6 on 34.03 (± 0.5 to 0.7), its runs lost 50 % → 64 to 72 %. On
  §162's board his fight cost 13.82 an instance against a boss's target of 20,
  its turns under target (4.31).
- *What pins his kit:* `units.test.ts:296` (his abilities) and `:302` (Inspire's
  two axes), `abilities.test.ts:257` (the cane the pistol's melee twin),
  `promotionDelta.test.ts:87`, and the stat sheet's stand-in for Inspire
  (`tests/tools/stat-sheet.test.ts:322`). A redesign amends what it touches.

**The redesigns,** each the officer as shipped but for the one change (five
fights; the grid's acts 1, 2 and 3):

| arm | five fights | act 1 | act 2 | act 3 | dies a turn, acts 1 / 2 / 3 |
|---|---|---|---|---|---|
| as shipped | +1.79 | +1.50 | +1.57 | +1.51 | 0.66 / 0.75 / 0.72 |
| A, the sidearm | −0.50 | −0.31 | −0.03 | −0.27 | 0.41 / 0.58 / 0.54 |
| B, the rally | −0.61 | −0.80 | −0.22 | −1.01 | 0.53 / 0.67 / 0.64 |
| C, the body | −0.20 | +0.10 | +0.10 | +0.02 | 0.53 / 0.65 / 0.64 |
| D, the aura | −0.27 | −0.72 | −0.26 | −1.16 | 0.60 / 0.71 / 0.68 |
| the reaver, beside them | −0.40 | −0.67 | −0.25 | −1.01 | 0.48 / 0.63 / 0.59 |

Each ± 0.15 to 0.31; BALANCE has the errors, the levers re-read and the arms
around each (a sidearm every 2 s reads −0.14, a rally every 15 s −0.30).

- *A, the sidearm,* fixes what costs him: he holds two to four cells from his
  foe, as a shooter does, so he no longer arrives first and dies the most (0.62
  → 0.29 a turn). How much of his line his aura reaches from there is not read.
  The cane goes. Config alone: a new ability (the shots' `ranged_shot` fx), his
  `ranged` 1, and `retargetOnLosLoss`, as the ranged units have it.
- *B, the rally,* keeps him in the line and gives him a beat: every 12 s, a 0.5
  s shout and every ally on the board gets +2 to strength, ranged and magic for
  5 s. §169's `board` selector with `applyStatus`; a new status (or
  `emboldened`, the daemons' +1 to all three for 5 s: the rally at +1 every 10 s
  reads +0.02), and its cue and look, like the Mending Rite's.
- *C, the body,* CON 26 and DEF 3: a rare's body for the price.
- *D, the aura,* +1 to strength, ranged and magic beside the mobility and the
  defense.

**The commissar.**

- *Speed for mobility, as the spec has it, is a weaker officer:* +2 SPD alone
  reads +3.00 ± 0.25 against the officer's +1.79, since the defense goes with
  the mobility; +2 SPD and +1 DEF +0.86 ± 0.24.
- *The call is what places him.* With +2 SPD and a draftee called every 12 s,
  two alive at his level, he reads −0.46 ± 0.25, a rare's place; every 15 s,
  −0.19; every 8 s, −0.68; with the defense as well, every 15 s, −2.10. The grid
  reads the 12 s arm −1.61, −0.56 and −1.63 (± 0.21 to 0.27), past the reaver at
  acts 1 and 3, so his numbers want the grid at 170e.
- *The line from the raise:* the commissar calls 1.9 draftees a life, each
  living 17.6 s and dealing 15.7; the shaman raises 6.4 ghouls, each living 13.2
  s and dealing 2.1. Few and sturdy against many and frail.
- *No code:* a summon may take its caster's level (`{ base: 0, stat: 'level',
  perPoint: 1 }`, `schema.ts:64`); a call proposes with no foe in sight
  (`propose.ts:320`), so the first draftee comes 0.5 s in; a summon is booked at
  0 (`World.ts:1892`), and 0.75 of a draftee's damage goes to the commissar's XP
  (109 a battle to his hand's 126). New: his aura's status, its hue and symbol,
  his glyph, his card's lines.
- *The status hues are not gated.* The charter puts the commissar's status
  "under the colourblind gate", but the gate holds the five identity hues and
  says the status hues are not gated, a status's guarantee being its symbol and
  its name (`tests/palette-colourblind.test.ts`, its header); 116g's search kept
  them 0.070 apart in each view as a report. Probed with the gate's own
  instrument (`hue.ts`), a twelfth hue has room: 667 of a 24-step colour cube
  clear 0.070 from every status hue in every view of the colourblind palette,
  mostly violets, magentas and greys, and 1,686 in the default. Its control
  reads the shipped palettes' closest pairs as 116g did: 0.070 (burn and poison,
  colourblind) and 0.003 (poison and panic, default).
- *His glyph:* the epauletted `C` is the cavalier's, the plain `C` the
  corrupter's and `c` the catapult's (166d's read).
- *No fight fields him.* Added to the Warband Vanguard's wave (act 2's elite,
  10.92 an instance on §162's board, an elite's target 12), a commissar costs a
  hand at level 10 +4.02 ± 0.82 on 20.31; an officer added instead, −1.69 ±
  0.86.

**The cut.** No batch ran on the box; every probe above was local.

- **170a — the Generalissimo's own record** (`none`), if call 3 takes (b).
  `generalissimo` extends the officer with today's kit and body, an enemy only,
  his own name on his card and the officer's glyph; the three stages field him.
  Exit: his fight event for event before and after on the probe's 120 seeds,
  with a control that moves it (his cane at might 1); the newcomer's places
  (ARCHITECTURE "A new archetype"). Commit: the configs, the locale, the fuzz
  rows, the tests, DESIGN. Predicts: no snapshot, no draw; the corpus unchanged
  but its config hash; the smoke fires.
- **170b — the officer** (`batch`, read at 170c). The redesign signed at call 1,
  on the numbers above; his card's lines, the tests that pin his kit, DESIGN,
  the TODO row. Exit: the shipped officer replays the prototype event for event
  on the five fights. Commit: the configs, the locale, the tests, DESIGN, TODO.
  Predicts: no snapshot; no new stream; the corpus moves where a journal fields
  an officer, and is re-recorded; the smoke fires. Read at 170c:
  `?encounter=brigands&roster=officer:3,mercenary:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`.
  For A, the officer stands at the back of the line, two to four cells from his
  foe, firing, and the green `»` rides the line in front of him; wrong is the
  officer in melee, or the line without the `»`. For B, about every 12 s a shout
  and a pip on every ally.
- **170c — the release's arms, and the stop** (`stop`). A dev dial
  (`?release=six`, set before the boot; the page names it, and its traces are
  not for replay) puts the recovery of the bow, the halberd, the light ray, the
  vial, the molotov and the chain at 0.3 s. Read in play against the shipped
  `fill`: archers and the rest step back from a foe that closes between shots,
  and close on one that steps away; wrong is a shooter that walks away from its
  band or stops shooting. The stop also reads 170b, and puts tranche 2: the
  release kept or dropped, the commissar's numbers, his glyph, his status's
  name, hue and symbol drawn in both palettes, and the Vanguard. Commit:
  `src/dev` and a test of the dial's parse with its plant. Predicts: no sim
  file, so the smoke does not fire.
- **170d — the release, kept or dropped** (`none`). Kept: the recoveries as
  signed, the comments that argue from `fill` (`movement.ts:514` among them),
  DESIGN, a PATHING entry from `npm run pathing`, the corpus re-recorded, TODO's
  row closed; dropped: the row closed. The dial goes either way. Predicts: no
  snapshot; kept, the corpus moves nearly everywhere and the smoke fires.
- **170e — the commissar** (`batch`, read at 170f). `commissar` extends the
  officer: his aura and its status, the call of the draftee, as signed at 170c;
  the status's hue in both palettes and its symbol; his glyph (`npm run
  gen:font`); his lines; a newcomer's places, a draftable's included (a price, a
  PENDING row in the prior and roster tables); the Vanguard's wave if signed;
  DESIGN; his numbers re-read on the grid. Exit: the shipped commissar replays
  the prototype event for event on the five fights. Predicts: no snapshot; no
  new stream; a rare joins the draft, so the recruit offers move and the corpus
  is re-recorded; the smoke fires.
- **170f — the play** (`stop`). The officer, the commissar and his draftees, the
  release as kept; the names and lines; the numbers.

**The stretch the sign opens:** 170a (if taken) and 170b, then 170c's stop.
**The phase's exit:** the release kept or dropped in play; the officer's
redesign and the commissar built and signed; the corpus re-recorded; no bump.
**Predicted over the phase:** World v44 and Run v52 stand; no new stream.

**The calls, tranche 1, with leans.** Tranche 2 is put at 170c.

1. *The officer's redesign* (the table above). A, the sidearm; B, the rally; C,
   the body; D, the aura. A, B and D land beside the reaver; C at a mercenary's.
   Lean: A, since it changes what costs him (where he stands and how often he
   dies) rather than paying for it, keeps Inspire as it is, and is config alone;
   its numbers as read (every 1.5 s, might 1, 2 to 4 cells, ranged 1 growing
   0.06), the name **Sidearm**, "A service pistol, fired from behind the line."
   B is the other strong arm: a beat a player hears, on §169's board, at the
   cost of a status and its look; it leaves him dying a little less often than a
   mercenary.
2. *The release's weapons.* The six that free a step (the bow, the halberd, the
   light ray, the vial, the molotov, the chain), behind the dial against `fill`.
   The pistol and the bolt free less than a step, and the catapult's shot would
   slow, so they keep `fill`. Lean: as written.
3. *The Generalissimo.* (a) He changes with the officer, a named watch at §171
   (his fight 13.82 an instance against a boss's 20, its turns under target);
   (b) his own record by `extends`, the officer as shipped, so act 2's boss
   stays §162's and a later officer change leaves him alone, at the cost of a
   newcomer's places (170a); (c) his levels cut to hold him. Lean: (b), since a
   redesign then reads on the player's unit alone, and the boss can take his own
   toy later (the rally reads well on him: +2.59 ± 0.61).

Leaned and built on unless you say otherwise: the commissar calls the draftee
(the spec's "preferred"; without the call, speed for mobility reads +3.00, worse
than the officer); a summon at the caster's level; the draftee's power left as
it is, a summon being booked at 0 whatever its record says.

**Not read:** a run, a daemon, the bots' draft; the officer's coverage from the
back of his band; the release on the box's board (§171 reads it); a hand other
than the study's.

### The cut signed (2026-12-01)

"I'm actually going to sign those calls here, Claude! 😁 I'm on-board!", in a
later turn of the kickoff's session. So the three calls on their leans: the
officer's redesign is A, the **Sidearm** for the cane (every 1.5 s speed-scaled,
might 1 on `ranged`, two to four cells, his `ranged` 1 growing 0.06, and
`retargetOnLosLoss`), "A service pistol, fired from behind the line."; the
release tried on the six weapons that free a step, behind the dial against
`fill`; the Generalissimo his own record by `extends`, the officer as shipped,
so 170a is in. With them what was leaned: the commissar calls the draftee, at
his own level, and the draftee's power stays as it is. "On-board" is read as
the cut and its reads too, said once in the reply.

The session was past the hand-off trigger when the sign came, so it records the
sign and hands off: the next session starts at 170a, and the hand-off entry
below names its tools.

### The hand-off after the kickoff (2026-12-01)

The session (`b934eb5c`) had the kickoff as its task and stops at the hand-off
trigger, at the kickoff's commit (`ba69a341`), with the cut put to the user and
not signed. Nothing under `src` or `config`; not pushed: `4ee3a015` and
`d8874b02` before it, `ba69a341` and this one.

**Open:** nothing: the cut was signed in a later turn (above) and is in the
ROADMAP. No read is open and nothing is half-built. Next: 170a, then 170b and
170c's stop.

**For the next session, not named elsewhere:**

- *The harness* is `scratch/170/kits3.ts`: an arm is config set in the process
  (`units`, `abilities`, a whole def parsed by `AbilityDefSchema`, `statuses`,
  `wave`, `release`), run by `run3.mjs <arms.json> <tag> <from> <to> [jobs]`,
  one process an arm, which pairs on the encounter and seed against the arm's
  `vs` or the first arm and prints a table. `grid.mjs <tags>` reads the grid as
  the 2026-11-11 study did. `kits.ts` and `kits2.ts` are earlier copies. An arm
  of 400 runs takes about 80 s at 25 processes; an act of the grid about 28 min
  at 16.
- *A new ability stands in on a spare id* in the prototypes; it must be one
  nobody in the fights carries. The kickoff's grid met the bear's `maul`, the
  tiger's `rake` and the vampire's `bite` (the slip filed); each row's `lives`
  says who fought. The merged grid is `out/G1m`, `out/G2` and `out/H3m`.
- *The arms* are `armsR`, `armsO`, `armsT`, `armsE`, `armsG` and `armsFix`
  (`.mjs`), each writing its JSON beside it. `armsT.mjs` rewrites `T.json`
  when imported, so nothing imports it while a run reads that file.
- *The step's oracle, "event for event":* the digest hashes the events'
  payloads (`unit:attacked` carries no ability id, `status:applied` carries the
  status's), so the shipped status must keep the prototype's id (`rallied`,
  `driven`), or the comparison leaves those events out.

### 170a — the Generalissimo's own record (2026-12-01)

**Built.** `generalissimo` in `config/units.json`, after the draftee:
`extends: "officer"`, Generalissimo, out of the draft, and the officer's kit
and body given in his own record (the cane and Inspire, `nearest`, every
stat of both blocks), so only the glyph and the rarity come from the
officer. He leads each of the fight's three stages where the officer did,
at power 3. The places by the checklist: both fuzz records and the five
vectors, the locale line, EXCLUDED, DESIGN (the reskins, and the stat
identity line, which said the officer fights in the Generalissimo's
waves). No new ability, no glyph, no price. `src/config/reskins.test.ts`
pins him: the parsed record the officer's but for name and draft; the raw
record giving every key the officer's gives but the glyph and the rarity,
so a key the officer gains later fails it until the boss gives it too;
three boss entries, each his at power 3, and no officer in the fight.

**The oracle** (`scratch/170a/fights.ts`). 140 runs recorded at `a362cd18`:
the kickoff's probe of his fight (act 2, the mixed hand at level 10, no
daemon), 120 seeds, and 166e's strong hand with the held orders, parks and
discards, 20 seeds. Replayed on the new tree with `archetype:
generalissimo` taken back to `officer` and his name to the officer's: every
event of 862 battles equal (1,834,646 events) and every end snapshot; the
recording matches itself on the old tree. Fielded, by the encounters
themselves: 756 and 106 officers before, as many Generalissimos after,
every other archetype's count the same. The control, the cane at might 1
in the checking process: 134 of 140 differ.

**The corpus.** Two of 34 meet him (10 bodies) and differ unmapped; mapped,
0 of 34 in events and in end hashes (`scratch/170a/corpus-mapped.ts`; the
cane at might 1 diverges the first journal that meets him). Re-recorded:
33 journals move by the config hash alone and the priest's sector run by
its stored end hash too, the end state naming him by id; the baseline
moves in the two that meet him.

### 170b — the officer's Sidearm (2026-12-01)

**Built.** The **Sidearm** in `config/abilities.json`, after the cane: every
1.5 s speed-scaled, two to four cells, might 1 on `ranged`, evadable, the
shots' `ranged_shot` tracer, "A service pistol, fired from behind the
line."; in the registry and the locale. The officer carries it for the
cane, with `ranged` 1 growing 0.06 and `retargetOnLosLoss`. The cane stays
in the catalog as the Generalissimo's, and his record gives
`retargetOnLosLoss: false`, which 170a's pin asked for as soon as the
officer gave the key. The tests that pin the kit: his abilities
(`units.test.ts`), a speed gain's line naming the Sidearm
(`promotionDelta.test.ts`), the floored abilities 16 → 17
(`abilityDetail.test.ts`), the evadable damage ops 28 → 29, and a new pin,
the Sidearm the pistol's slower twin: the same band, on `ranged`, a longer
cadence, no more might (`abilities.test.ts`). The Generalissimo's pin now
says what differs: the cane, no `ranged`, no retarget, the rest the
officer's (`reskins.test.ts`). DESIGN: the officer's line, the
Generalissimo's, and the mobility examples, which still gave the officer
6 (he has been 3 since 2026-11-11). TODO's officer row closed.

**Plants** (`scratch/170b/plants.json`, in the worktree outside the repo):
six caught, the clean tree passing: the Generalissimo without his `false`,
or with the officer's `ranged`; the officer keeping the cane; the Sidearm
as quick as the pistol, on `strength`, or without its floor.

**The oracle.** The kickoff's arm (the Sidearm on a spare id) recorded on
the five fights at 80 seeds at `3733e5b4`, and the shipped officer run on
the new tree (`scratch/170/kits3.ts`, the digest of every attack, move,
death, spawn, status and heal): 400 of 400 runs equal, 1,286 officers and
14,561 of their strikes on each side. The control, the shipped Sidearm at
might 2: 392 of 400 differ. The Generalissimo's fight replayed against
170a's recording on this tree: 862 battles, 0 differing.

**The corpus** is blind to him: no journal fields or offers an officer (a
reader that counts 1,545 mercenaries and 10 cavaliers in its battles counts
0 officers), and the Generalissimo is no longer one, so 0 of 34 differ.
Re-recorded for the config hash; every journal equal but for it, the
baseline unmoved.

**The read** (`batch`, at 170c):
`?encounter=brigands&roster=officer:3,mercenary:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`.
The officer stands at the back of his line, two to four cells from his
foe, firing a tracer, and the green `»` rides the line in front of him;
wrong is the officer in melee, or the line without the `»`.

### 170c — the release's arms, and the stop (2026-12-01)

**Step zero.** Each of the six (the bow, the halberd, the light ray, the vial,
the molotov, the chain) recovers by a single `fill`; the sim resolves a
def's timeline at each proposal (`resolvePhases`), so an edit to the parsed
catalog before the first battle reaches every shot, as the kickoff's
harness found; the Game stamps the config hash on its journal recorder at
construction, after the dev entry's `beforeBoot`, and nothing reads the
hash before; `release` is no run dial.

**Built.** `src/dev/releaseDial.ts`, called from `beforeBoot`: `?release=six`
puts the six's recovery at 0.3 s in the parsed catalog, each def edited in
place, and in the raw file the config hash reads, so the page's battle
traces and run journals carry a hash no shipped tree has and their replay
refuses them; a corner of the page names the dial, or says that a set it
lacks released nothing. The pistol, the bolt and the catapult's shot keep
`fill`. The dev scan's row (its class name and its errors' prefix);
ARCHITECTURE's rows. `releaseDial.test.ts`: the parse, alone and beside run
dials, a name off the object's prototype refused; the edit read back from
the file on disk, through the sim's own timeline at three speeds and the
config hash, in fresh module instances so the shipped catalog stays as it
is; the refusals, which change nothing. Seven plants caught, the clean
tree passing (`scratch/170c/plants.json`): a prototype name read as a set,
the pistol in the set, the raw file left alone, the def swapped rather
than edited, no refusal, a release of 0.5 s, every recovery released.

**In the pane** (wiring only; Chromium, hidden): a plain page has no corner.
The read's fight, seed 1, to the first reward: undialed, the journal
stamped `27bf785e` (the tree's hash), the officer's ten strikes at two and
four cells; with `release=six`, the corner up, the journal stamped
`6ba0c610`, and the run plays otherwise: the player's archers 38 shots with
113 moves between their first and last, where undialed they took 47 with
87; the officer's 21 strikes at two to four cells.

**The reads.** *170b*, the officer:
`?encounter=brigands&roster=officer:3,mercenary:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`.
He stands at the back of the line, two to four cells from his foe, firing,
and the green `»` rides the line in front of him; wrong is the officer in
melee, or the line without the `»`. *The release*: the same with
`release=six&` before `encounter`, the corner naming the dial. The archers
and the rest step back from a foe that closes between shots and close on one
that steps away; wrong is a shooter that walks away from its band or stops
shooting. Over the kickoff's 400 runs a released archer attacks at the
rate it did and steps 10 % more (BALANCE 2026-12-01, "the commissar on the
Sidearm's body").

**The finding the stop carries.** The kickoff read the commissar on the
officer's body as it was, the cane's. By `extends` he now takes the
Sidearm, unless his record names another weapon, and on the Sidearm the call
places him past every rare at any clock read: −1.36 at its gentlest (a
draftee every 30 s, one alive), −0.84 with that draftee four levels below
his own, against the reaver's −0.40. He dies half as often as on the cane
and deals more, and his first draftee comes 0.5 s in, so the clock barely
counts past a fight's 26 s. The numbers, with their known answers, are in
BALANCE.

**The calls, tranche 2, with leans.**

1. *The release, kept or dropped*, on your read in play. Lean: kept, if the
   read finds no shooter leaving its band or going quiet: it is the look it
   was cut for, shooters that give ground between shots as the warlock and
   the ice mage already do, and it moves no number past its error (the five
   fights −0.06 ± 0.15 with all nine released).
2. *The commissar's kit and numbers.* (a) The cane: his record names the
   cane, as the Generalissimo's does, with Drive (+2 SPD to allies within 4)
   and a draftee every 12 s, two alive, at his level: −0.46 ± 0.25 on the
   five fights, the reaver's place; the kickoff's grid read −1.61, −0.56,
   −1.63 at acts 1 to 3, past the reaver at 1 and 3, re-read at 170e. (b)
   The Sidearm, his weapon by `extends`, with a weaker call; no arm read yet
   lands him, so (b) needs another lever (a later first call, a draftee
   record of his own, his body) and another read before 170e. Lean: (a),
   since it is read at a rare's place, and the commissar in the press with
   his conscripts plays apart from the officer behind his line; the cane's
   cost on the officer does not come back, as he dies 0.46 a turn against a
   mercenary's 0.52, his draftees taking the front.
3. *His glyph.* The epauletted `c` (U+E042, drawn at 166d): his initial, by
   the signed rule that a drawn glyph keeps the unit's initial, the
   epaulettes an officer's mark; told from the catapult's `c` by the radical
   alone, as the cavalier's `C` is from the corrupter's, and from the
   cavalier's by its case. The other is the epauletted `K`, his title's other
   spelling, which the rule refuses as it refused the cavalier's `K` at 161a.
   Lean: the `c`. Drawn in the pane with 166d's trial face, beside the
   catapult's, the cavalier's, the corrupter's, the officer's, the
   grenadier's and the draftee's:
   `?bp=board-open15_pose-sampler&glyphFace=/scratch/166d/trial.otf&glyphs=U+E042,c,U+E022,C,U+E021,U+E020,d`.
4. *His status:* the name **Driven**, the stand-in's id; a hue and a symbol.
   Three hues clear 0.070 from every status hue in every simulated view of
   both palettes (the shipped closest pairs read 0.003 and 0.070): orchid
   `#bb6ebb` (worst 0.119 in the default palette, 0.116 in the
   colourblind), violet `#a579f2` (0.119, 0.106), rose `#bb79a5` (0.102,
   0.121). Three symbols JetBrains Mono draws: `↠`, `⇉`, `⇒` (`≫` sits too
   near the inspired `»`). Lean: orchid, one hex in both palettes, the best
   worst case of the three; and `↠`, a doubled head for haste, apart from the
   inspired `»`, which has no shaft, and the emboldened `↑`. Drawn in both
   palettes as the pip draws them, beside the eleven shipped:
   `/scratch/170c/status.html` on the dev server.
5. *The Vanguard.* A commissar added to the Warband Vanguard's wave
   (soldiers, archers, the cavalier, the mage) reads +4.02 ± 0.82 on 20.31
   (act 2 at level 10, the cane's body, a call every 15 s, two alive); §162's
   board put the Vanguard at 10.92 an instance against an elite's 12. Lean:
   add him, so the player meets the commissar before drafting him, and the
   board at §171 reads the fight against its target.

### 170c — signed (2026-12-02)

**Read and signed** ("Alright, Claude, good morning! 😁 I did the reads,
and they look good. Signing your leans for tranche two!"): 170b's officer
and the release read good in play, and the five leans of tranche 2 are
signed. The release is kept, on the six (170d). The commissar takes the
cane in his own record, with Drive (+2 SPD to allies within 4, for 5 s,
refreshed) and a draftee called every 12 s, two alive, at his level; his
glyph the epauletted `c` (166d's row, U+E042); his status **Driven**,
orchid `#bb6ebb` in both palettes, `↠`; and he joins the Warband
Vanguard's wave (170e).

### 170d — the release, kept (2026-12-02)

**Step zero.** Each of the six recovers by a single `fill` and nothing else
in the catalog names them; two source comments argue from `fill` (the
ranged yield's score, `movement.ts` and `MovementBehavior.ts`), and the
yield stays above the attack, since the pistol, the bolt and the
catapult's shot still fill; DESIGN had no paragraph on a shot's recovery.

**Built.** The six's recoveries at 0.3 s in `config/abilities.json`; the
two comments; DESIGN's "A shot's recovery"; TODO's row closed; the dial
gone (its module and test, the dev entry's call, the scan's row,
ARCHITECTURE's rows). The config hash is now `6ba0c610`, the hash the
dialed page stamped at 170c, so what shipped is the config that was read
in play.

**What moved.** PATHING 170d: the fixtures row for row as before; the
shipped-layout battles 4 % shorter, a released archer polling between
shots and mostly holding its band (`wait` 1,532 → 5,781), moving about as
often; the River gate +0.66 / −0.50 against +0.58 / −0.39. The corpus,
34 of 34 journals moved beyond the hash, re-recorded and replaying.
Three seed-picked tests moved with the runs:
the chaos census's first Gambler slot, seed 11, stopped buying a unit at a
port and resting, and seed 2 is the shorter of the two of 80 that do both
and keep both census lists as pinned (1.3 s alone; seed 11 had grown to
2.5 s); the continuation and resume checks' two-hop run, seed 3, stopped
completing, and seed 8 is the smallest of the four of 80 that do; the
resume check's full-length run, seed 1, stopped meeting a port, and seed 9
is the smallest that meets a port and a rest. Each test failed on the
released config before its seed moved. Scripts: `scratch/170d/twohop.ts`,
`chaos-sweep.ts`, `time68.ts`; the tables in `before.txt` and `after.txt`.


### 170e — the commissar (2026-12-02)

**Step zero.** The draftee's record stands (the mercenary's body, less
constitution, strength and defense; `d`); a summon may take its caster's
level, and a summon's damage feeds its caster's XP at the one shared 0.75
(`summonDamageXpShare`); the subset face already carries `↠` (the arrows
block), and the epauletted `c` was 166d's trial row. Three places fail a
newcomer that ARCHITECTURE's checklist did not name: a hand-written ability
the editor's formatter would write otherwise, a new summon's place in the
power table's test, and a new status hue's mirror in the stylesheet and the
palette's name count. Rows for them added.

**Built,** as signed at 170c. `commissar` extends the officer: the cane,
**Drive** (an aura, allies within 4 get **Driven**, +2 speed for 5 s,
refreshed) and the **Call-Up** (a draftee at his own level every 12 s, on
a flat recharge, two alive at most, `summon_raise`'s sound), ranged 0 and
no retarget, as the prototype read him; the epauletted `c` (U+E024, `npm
run gen:font`); Driven's orchid `#BB6EBB` in both palettes
(`DRIVE_ORCHID`, ui.css's token) and `↠`; his lines (Commissar; Drive,
"Nearby allies act faster."; Call-Up, "Calls up draftees at his own level,
two at most."; Driven); a rare's price, the officer's 32; PENDING rows in
the prior and roster tables; the fuzz rows and vectors; one commissar in
the Warband Vanguard's wave at a fixed count of 1, as the kickoff added
him; DESIGN (the reskins, the auras, the symbols).

**The exit.** The prototype, recorded on 170d's tree before he existed
(the officer's record carrying his kit on spare ids, `scratch/170e/armsP.mjs`),
against the shipped commissar on the five fights, 80 seeds each, his id
mapped to the officer's in the digest and the rows: 400 of 400 runs equal,
digests and rows. The control, the prototype calling every 15 s, differs in
360 of 400; the mercenary arm reads the same on both trees, so the draft and
the Vanguard leave the five fights alone. He reads −0.31 ± 0.23 there, the
release in (the kickoff's −0.46 was before it).

**The corpus.** Before the record, 12 of 34 journals differed: 8 in the
events outside battles only, their battles as before, and 4 whose play
moved (chaos-3, chaos-13, chaos-3-hops-3-layout-procedural, player-1);
re-recorded, 0 of 34, the config hash `5715a04d`.

**In the pane** (`dev-preview`, this tree). Seed 1's brigands with the
commissar at level 3 in the hand, driven to the reward: he called 7
draftees, each `summonedBy` his id, and Driven landed 29 times on 9
units. Mid-fight the HUD's cards carry `↠ Driven` with the swatch in
rgb(187, 110, 187), his card the U+E024 glyph (a rare's frame), the
draftee's `d`. The Vanguard's link below, seed 1: the enemy's commissar
at level 12, and two draftees at 12 called by him.

**The grid** (BALANCE 2026-12-02, "the commissar as shipped"): against a
sixth mercenary, −1.72 ± 0.23, −0.61 ± 0.20 and −1.27 ± 0.26 at acts 1, 2
and 3; the reaver beside him −1.17, −0.27 and −0.86, the officer with the
Sidearm −0.82, −0.05 and −0.18. He dies a little less than a mercenary a
turn and deals a fifth of a mercenary's damage himself, and with his
draftees' share earns about his hand's XP, where the officer earns about
half. The kickoff read the same arm at −1.61, −0.56 and −1.63 before
the release.

**The Vanguard:** with him in the wave as shipped, the player's side
loses 24.70 of its pool against 20.88 without him, +3.83 ± 0.82, and its
pool runs out in 8 % of runs against 3 % (the kickoff: +4.15 ± 0.81). An elite's
target on §162's board is 12 an instance; §171's board reads his cost.

**The read at 170f** (`batch`): the commissar in play, at
`?encounter=brigands&roster=commissar:3,mercenary:3,mercenary:3,mercenary:3,archer:3,archer:3&character=soldier`,
and on the enemy's side at
`?act=2&firstNode=elite&encounter=warband-vanguard&roster=mercenary:10,mercenary:10,mercenary:10,ronin:10,archer:10,archer:10&character=soldier`.
What changed: a rare `c` with the epaulettes, in the press with the cane,
an orchid `↠` over the allies within four cells, a draftee `d` half a
second in and one every 12 s after, two alive at most. Wrong looks like:
the glyph a plain `c` or a box; the orchid lost among the other pips;
the draftees piling past two, or arriving at level 1.

### 170f — signed (2026-12-02)

"I think so, Claude! 😁", to "Do the commissar, the Vanguard and the
release read right?" So 170e's read is taken, and with it the officer and
the release as kept, the names and lines, and the numbers. Built on leans
and listed at the stop, not answered, so they stand as built until the user
says otherwise: the commissar's price, the officer's 32; the Call-Up's
sound, the shaman's `summon_raise`; no shot and no retarget, as the
prototype read him; his rows PENDING in the prior and roster tables until
§171 rebuilds them.

### §170's close (2026-12-02)

**The exit by clause.** *The release kept or dropped in play:* kept, read
at 170c and signed 2026-12-02; built at 170d, the config hash the dialed
page's. *The officer's redesign built and signed:* the Sidearm at 170b,
event for event as its prototype over 400 runs (the control 392 of 400),
read good at 170c. *The commissar built and signed:* 170e, event for event
as his prototype over 400 runs (the control 360 of 400), read at 170f.
*The Generalissimo his own record* (170a, call 3's (b)): his fight event for
event over 140 runs (the control 134 of 140). *The corpus re-recorded:* at
170b (for its config hash alone), 170d and 170e, replaying after each.

**The predictions.** No bump, as cut: World v44 and Run v52 stand, and no
stream was added. Each step's: 170a's corpus held with his id mapped
(the two journals that meet him differ by it alone); 170b's moved by its
config hash alone, since no journal fields an officer, where the cut
predicted it would move where one did; 170c staged no file under `src/sim`,
`src/run`, `src/core` or `config`; 170d's moved nearly everywhere (34 of
34); 170e's moved in the events outside battles alone in 8 journals and in
play in 4. What the cut did not predict: 170d moved three seed-picked tests
(WORKLOG 170d), and 170e met three places ARCHITECTURE's checklist did not
name, now rows in it.

**What §170 hands on.**

- *To §171's board:* the commissar, a rare (−1.72, −0.61 and −1.27 against
  a sixth mercenary on the grid), and the Warband Vanguard with him in its
  wave (+3.83 ± 0.82 on 20.88 in single fights; 10.92 an instance on
  §162's board, an elite's target 12): a named watch in TODO. The officer
  with the Sidearm and the release on every ranged unit's kit are read
  there for the first time in runs; the officer's prior row is the cane's,
  so the ARM prices him by it until the table is rebuilt, and the
  commissar's rows are PENDING.
- *To any newcomer:* ARCHITECTURE's checklist now names the ability
  editor's formatter, the summoned list in `units.test.ts`, and a status's
  stylesheet token with the palette's name count.
- *To any batch that stands a kit in on another unit's record:* the record
  it reads is the one the cut leaves, not the one shipped today (filed at
  170c; below).

**The friction read.** Three lines filed in §170: two slips at the kickoff
(`b934eb5c`) and one papercut at 170c (`a063d10d`); no `distress`.

- *An arm that did not run what it claimed* (509, 510; §169's 501): the
  kickoff's stand-in ids met three enemies who carry them, in 6 of 480
  cells, caught by the census of who fought before a number was written
  (about 10 minutes); the commissar put on the officer's old body, which
  the same cut changed, caught at 170c's stop (two batches, about 6
  minutes, and a fifth call); §169's arms that never took effect, caught by
  two identical rows. It recurred and cost something, so it goes to the
  user as a candidate. Lean: no rule. The kickoff's census and §169's
  identical rows caught theirs before anything rested on them, and 510 was
  the cut reading the wrong body, which the stop caught, as stops are
  for. The user agreed, 2026-12-02: "agreed with no rule!" Listed and left.
- *The shell's quoting and the stdin guard* (508, and this session's
  refused heredoc): a resend each, as at §164 and §166 to §169. Listed and
  left.

Dispositions: 508, left (the guard refused it before it ran, as meant);
509, fixed in the harness at the kickoff (`scratch/170/armsFix.mjs`, the
census); 510, left: the re-read is BALANCE 2026-12-01's desk read and the
call was put at 170c.
