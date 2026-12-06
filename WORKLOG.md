# WORKLOG — Round 14 (Neutrals)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 14's phases before this one:
[archive/worklog-phase-174.md](archive/worklog-phase-174.md) (the
kickoff, §173, and the design, §174, with every fork's arms and the
user's signs),
[archive/worklog-phase-175.md](archive/worklog-phase-175.md) (the split,
a trial: the sites before and after, the mapped replay and its blind
pair, the verdict kept) and
[archive/worklog-phase-176.md](archive/worklog-phase-176.md) (`affects`
as flags: the audit of every reader, the exhaustive equivalence and the
plant battery, the camp-anchor revert cut). Round 13's are
`archive/worklog-phase-165.md` to `archive/worklog-phase-172.md`.

## Phase 177 — the aura healer

### The kickoff: the audit and the cut, put to the user (2026-12-05)

**The audit**, read at `0027e99d`.

- *The carriers.* Inspire (`inspired`: mobility +2, defense +1, 5 s,
  `refresh`) is carried by the officer (`sidearm`, `inspire`; MOB 3,
  DEF 1, SPD 6; rare, draftable) and the generalissimo (`cane`,
  `inspire`; its own full `baseStats`, MOB 3, DEF 1; not draftable).
  Drive (`driven`: speed +2) is carried by the commissar (`cane`,
  `drive`, `call_up`), which extends the officer and changes only
  `ranged`, so it inherits MOB 3, DEF 1 and SPD 6. Both auras are radius
  4 on `["allies", "self"]`, and no other unit carries an aura. The
  enemy fields one carrier a fight (the commissar in the Warband
  Vanguard, the generalissimo in its own), so two Inspire carriers meet
  only in a player's roster with two officers.
- *Raising the base* (174a's ii): the officer and the generalissimo MOB 5
  and DEF 2; the commissar SPD 8. Since the commissar extends the
  officer, it must now give MOB 3 and DEF 1 itself to keep them.
- *Who reads base stats.* The level-up math adds to the base: a rolled
  level-up adds 1 per success with draws that don't read the values, and
  a scaled one adds `round(growth × n)`. So a carrier is +2 and +1 (or
  +2 speed) at every level, rolled or scaled, and no draw moves. The
  battle's power sums read `power` alone (`Run.ts:2528`), unchanged. No
  bot reads mobility, defense or speed (`src/bot`, by grep). In
  `src/sim` and `src/run` a unit's base `stats` are read only by the fold,
  the snapshot (`World.ts:2373`) and power; everything else reads
  effective stats. The card shows base stats, which is the point.
- *The fold* is `(base + Σ add) × Π mul`, rounded (`foldEffects`), so an
  `add` in the fold and the same amount in the base give the same number,
  whatever `mul` stands beside them. Nothing removes `inspired` or
  `driven` (the one removal is a terrain's `statusRemovedOnEnter`), and
  the aura pass checks no stun, silence or confusion on its carrier.
- *What is not exact for a lone carrier*, two things:
  1. The aura pass runs after the units act (`World.ts:1117`), so today a
     carrier fights its first tick without its own bonus; after the
     change it has it from the first tick.
  2. The carrier's own `status:applied` goes, and with it the flash and
     the status pip its own aura gave it.

  So the corpus moves on any journal where a carrier fights, not only
  where two meet. 174a's "a lone carrier fights as today" holds from its
  second tick. That doesn't change what the signed design intends, so
  it is a finding, built and reported.
- *DESIGN's aura paragraph* says "Scope guards held: no aura stacking
  policy". Two officers in range will stack in effect, one bonus in the
  base and one from the aura, so that sentence changes with 177a.

- *The healer* (`healer`): `heal_ally` alone, support movement,
  panic-immune, CON 16, MAG 4, MOB 2, DEF 0, power 1, common, price 32.
- *An aura-only unit's movement.* Support movement holds while a wounded
  ally is within `derived.attackRange`, and otherwise steps toward the
  nearest wounded one. An aura is a `self` target, which
  `engagementReach` reads as no reach, so a unit with no engaging ability
  falls back on the largest `rangeCells` among its abilities
  (`rangeForArchetype`: "a support unit needs some distance to hold").
  Inspire's `rangeCells` is 0, and an aura healer with 0 would walk into
  its wounded allies' melee. The schema refuses a pure aura on any
  selector but `self`, since that would inflate `attackRange`, and sets
  no bound on a `self` ability's `rangeCells`.
- *Who the aura reaches*, `["allies", "neutrals", "self"]` under §176's
  relation: for a player's carrier, the player's units, itself, and every
  camp member whose camp does not fight the player; the aura pass skips
  scenery. A camp the enemy has struck and the player hasn't is still
  neutral to it. `rejuvenate` heals 1 a second for 4 s, `refresh`,
  unscaled; sustained by an aura, a unit in range heals 1 a second while
  it stays and for 4 s after. Two aura healers don't stack, since a
  sustain only tops up.
- *The draft.* An offer is a rarity-weighted draw a slot over the
  character's pools (`Recruitment.ts`), and nothing in it reads the act.
  So the spec's "its act" has no mechanism: a draftable is offered from
  act 1 at its rarity's weight (common 6, uncommon 3, rare 2,
  legendary 1).
- *The newcomer's checklist* (166c's, re-read at the step): the record;
  the price; both records in `config/fuzz-strategies.json` and the
  fixtures' vectors; the glyph's font coverage; the unit's and the
  ability's locale lines; the ability's registry id; a PENDING row in the
  prior table and in the roster table; DESIGN's roster line; the
  ability's fx or its listing; the sweep report's inactive list; the
  power table's pin of power to rarity.
- *Glyphs.* A drawn glyph's letter is its unit's initial (§144). Taken
  as plain letters: A B C G H I L M P R V W a b c d f g h k m n r s v z.
  Drawn on a letter (`assets/fonts/asciibattler-glyphs/glyphs.json`): `O`
  and `S` with the epaulettes among others, and `r`, `w`, `f`, `p`, `t`
  and `b` with the ears, the beasts. So the name picks the glyph: free
  initials include D, E, F, T, e, l and o, and p, t and w beside an
  eared beast.

**The cut** (each step's intent, exit, commit and read):

- **177a — Inspire and Drive without `self`** (`batch`).
  - *The change:* both auras on `["allies"]`; the officer and the
    generalissimo MOB 5 and DEF 2; the commissar SPD 8, with MOB 3 and
    DEF 1 given; DESIGN's aura paragraph (the stacking and the carriers'
    numbers) and anything else a grep of the changed numbers finds.
  - *Exit:*
    - the suite green, with a test that a lone carrier's effective
      stats from its second tick on equal today's (the expected numbers
      written from today's base plus the status, by hand), and a test
      that two officers in range read MOB 7 and DEF 3, the signed
      consequence;
    - the config dump differs only on the two auras' `affects` and the
      raised stats;
    - every journal the corpus shows moving holds a battle where a
      carrier fights (a replay script lists them; a moved journal
      without one is a finding), then the corpus rebaselined;
    - the fuzz diff read and reported, not a gate.
  - *Commit:* `feat(177a)`, the configs, the tests, DESIGN; the corpus
    rebaselined in its own `test(177a)` commit. The smoke fires. No
    snapshot bump.
  - *Read* (at 177b's stop): a recruit offer or a roster with an officer
    and a commissar; the officer's card reads MOB 5 DEF 2, the
    commissar's SPD 8 with MOB 3 DEF 1; in a fight the officer shows no
    Inspired pip of its own, and the units near it do. Wrong is a card
    with the old numbers, the commissar at MOB 5, or a carrier still
    pipped by its own aura.
- **177b — the aura healer's name and glyph** (`stop`, taste). The
  candidates in the glyph sampler beside the glyphs they could be taken
  for, each name with its initial. Commit: the WORKLOG entry (and a
  trial face under `scratch/177/` if a candidate is drawn). Docs only.
- **177c — the aura healer** (`batch`, the kit).
  - *The change:* the record, by the healer's body (support movement,
    panic-immune), its stats proposed at the step; its aura, a `self`
    ability carrying `rejuvenate` on `["allies", "neutrals", "self"]`
    at a radius proposed at the step; draftable at a rarity and price
    proposed at the step; the checklist's places; DESIGN.
  - *Exit:*
    - the suite green, with a test that the aura heals an ally, a
      member of a neutral camp and the carrier, and not an enemy, a
      member of a camp that fights the carrier's team, or scenery; and a
      test that the unit holds at its radius beside a wounded ally
      rather than stepping into melee (its failing control, the aura at
      `rangeCells` 0);
    - the checklist's tests green, each place filled;
    - the corpus moves, since the draft pools grow, and is rebaselined;
      the fuzz diff moves and is reported.
  - *Commit:* `feat(177c)`, and the corpus in `test(177c)`. No snapshot
    bump, no RNG stream.
  - *Read* (at 177d): a roster string with the aura healer on a camp
    layout (the URL at the step). Its ring is drawn; the allies and
    itself tick green inside it, and a camp's members do while the
    player hasn't struck their camp. Wrong is an enemy healed, a camp
    the player struck still healed, or the healer walking into melee.
- **177d — the numbers and the play** (`stop`). The radius, the stats,
  the rarity and the price, put with a local probe: a squad with the
  healer, with the aura healer and with neither, against a wave typical
  of each act, its bar written before it runs. The user's play, with the
  aura healer and with two officers. The rarity's protocol read is §180's
  desk read, since desk-first needs a prior-table row and the board
  measures it; until then its row is PENDING.

**The leans, to sign with the cut:**

1. *177a's proof.* Not byte-identical (the first tick and the pip, as
   above), so its proof is that every moved journal holds a fighting
   carrier, with the lone-carrier test holding the numbers. The other
   arm, a patched build of today's code that applies the aura before the
   units act, would make the lone carrier exact and leave only the
   stacking to move the corpus, at the cost of a second build; the lean
   is the replay check, since the first tick's difference is a bonus
   arriving one tick sooner.
2. *The aura healer's movement.* The aura's `rangeCells` written as its
   radius, so the existing fallback reads it: no code, and the
   schema's guard for a pure aura stands. The other arm teaches
   `rangeForArchetype` to read an aura's radius for a unit with no
   engaging ability, a code change no shipped unit reaches.
3. *The name and glyph* (put at 177b): the druid, `D`, a healer of
   beasts as much as men, which is what mending neutrals means on a
   board whose camps are beasts.
4. *Its numbers* (proposed at 177c, signed at 177d): the healer's body
   (CON 16, MOB 2, DEF 0, power 1), radius 3 (Inspire's is 4), uncommon,
   at the healer's price, 32.
5. *No character shuns it* (no blacklist), and its fuzz-strategy
   records at 0, as the healer's.

*Predicted:* no snapshot bump and no stream in any step; the corpus
moves at 177a (journals with a carrier) and at 177c (the draft), each
rebaselined; the fuzz diff moves at 177c and, if a shape fields a
carrier, at 177a.

### The cut signed, and §176's reads (2026-12-05)

The user: "One issue with a's read: the list overruns the column. b is
good. Fully signing 177!" So the cut, 177a to 177d with their reads, and
the five leans are signed: 177a's proof by the moved journals, the aura's
`rangeCells` as its radius, the druid `D` to be put at 177b, the healer's
body at radius 3, uncommon, 32, proposed at 177c, and no blacklist with
fuzz records at 0. 176b's read is good. 176a's read found the Affects
checkboxes running past their column (the user's screenshot, the aura's
fields); the fix lands as a `176a-post2` and is read again at 177b's stop.

### 176a-post2 — the Affects row's overrun (2026-12-05)

The four checkboxes sat in one cell of their `field-grid` (two columns of
280 px at a 1280 px window) as an `inline-flex` that doesn't wrap, so
the row's 364 px ran 84 px past the grid on Inspire's aura and the
grenade's area. The row now takes its grid's whole row and wraps
(`.affects`: `grid-column: 1 / -1; flex-wrap: wrap`, `editor.css`). In
the Browser pane, at 1280 px the boxes end at 427 px inside a grid
ending at 637 on Inspire, the grenade and the Mending Rite, one line
each; at 400 px they wrap to two lines and end at 334 inside 369. The
measurement before the change is the failing control. Chromium only;
the user reads it again at 177b's stop.

### 177a — Inspire and Drive without `self` (2026-12-05)

The change is the commit's (`6969e4f8`): both auras on `["allies"]`; the officer and
the generalissimo MOB 5 and DEF 2; the commissar SPD 8, giving MOB 3 and
DEF 1 in his own record; DESIGN's aura paragraph, its §176 line and the
commissar's sentence. Step zero found what the audit did: no test pins
the commissar's stats, and the generalissimo's reskin test (his body
equal to the officer's but `ranged`) holds with both raised.

**The proofs**, on the tree before the commit, against `b4b86327`:

- *The suite*, 4303 in 304 files, and typecheck. `carriers.test.ts` is
  new, three tests: both auras on allies alone; a lone carrier, each of
  the three at levels 1 and 5, without its own status and at its base;
  two officers in range each at a lone officer's numbers plus the other's
  Inspire. Their expectations come from the config. *The control:* in a
  worktree at `b4b86327`, all three fail. The step-code guard refused a
  "§177" in the new comments first; reworded.
- *The lone carrier, old against new* (`scratch/177/lone.ts`, run in both
  trees): each carrier at scaled levels 1 to 8 and rolled at level 4 on
  five seeds, 39 cases. After each of three ticks the effective stats are
  equal in all 39; before the first tick they differ in all 39, the new
  numbers being the old ones after it. That is the first-tick finding,
  measured. A planted mismatch in one case was reported as that case.
- *The config dump*: 28 differences, the two auras' `self` and the raised
  stats in each export; the commissar's merged mobility and defense are
  not among them, so the raise doesn't reach him.
- *The corpus*: 10 of 34 moved. `scratch/177/events.ts` dumped every event
  of the ten, and of one that didn't move (player-7), in both trees, and
  found each one's first difference:
  - 7 at a recruit offer that names a carrier, its stats now the raised
    ones (player-1, player-3, player-5, player-3-gambler, chaos-3,
    chaos-3-procedural, chaos-4-gambler);
  - 3 at a move in a battle that fields a carrier, a step taking 33 ticks
    in place of 42, or 10 in place of 13 (player-1-sectorHops-2,
    player-2-sectorHops-2-priest, chaos-1-sectorHops-2);
  - player-7 identical, 23,731 events.

  So every move starts at a carrier, though most start at an offer, not
  a fight: the exit's "a battle where a carrier fights" was too narrow,
  since a carrier's stats show wherever its template does. My first dump
  cut each payload at 300 characters and called chaos-4 identical; with
  each payload hashed whole, its first difference is an offer naming a
  carrier past the cut.
- *The corpus re-recorded* (`npm run corpus -- --record`, as the corpus's
  own doc says for a change meant to alter behaviour, and as Round 13 did),
  then 0 of 34 differing. Read as JSON with the config stamp set aside,
  the 24 journals that hadn't moved are unchanged; 4 of the 10 moved kept
  their commands (their events moved, not their inputs) and 6 took new
  ones, since the old ones no longer fit the run.
- *The fuzz diff* (`scripts/perf-oracle.sh` against `b4b86327`):
  byte-identical on both shapes (`scratch/177/fuzz-177a.log`). Whether
  either shape meets a carrier was not checked.

**The read**, at 177b's stop: a roster with an officer and a commissar,
for example `?roster=officer,commissar,mercenary,archer` on a fight. The
officer's card reads MOB 5 DEF 2 and the commissar's SPD 8 with MOB 3
DEF 1. In the fight the officer shows no Inspired pip of its own and the
units near it do; likewise the commissar and Driven. Wrong is a card with
the old numbers, the commissar at MOB 5, or a carrier pipped by its own
aura. Not watched in play by me.

### 177b — the aura healer's name and glyph, put (2026-12-05)

One page of the sampler, each candidate first in its row and then the
shipped glyphs it could be taken for:
`?bp=board-open15_pose-sampler&glyphs=D,U+E021,B,P;E,F,L;e,a,c;w,U+E001,W;p,U+E003,P`.
Every candidate is a plain letter the shipped faces carry, so no trial
face was built. The page drew all fifteen glyphs, on the board and in its
rows, with nothing refused (the Browser pane, at 1280 × 720); the read
at board size is the user's.

The rule that bears on it: a drawn glyph's letter is its unit's initial
(§144). The name picks the letter, so each candidate is a name:

- **The druid, `D`** (the lean): a healer of beasts as much as people,
  which fits mending neutrals: three of the eight camps are beasts (the
  wolves', the rats' and the puma's), the rest bandits, the dead and
  mages. Free in both cases as a plain letter. Its look-alikes:
  the officers' epauletted `O`, which is rounder and carries its marks,
  and the bandit's `B` and the prodigy's `P`, both open on one side where
  `D` is closed.
- **The elder, `E`**, or **the friar, `F`**: an elder for a village's
  keeper, a friar for a hedge-priest. `E` and `F` are each other's
  nearest look-alike and the luminant's `L` is near both, so only one
  could ship.
- **The elder, `e`**: the same name in the lower case, beside the
  archer's `a` and the catapult's `c`, which share its round body.
- **The warden, `w`**: a keeper of the wood, beside the wolf's eared `w`
  and the warlock's `W`. Told from the wolf by its ears alone.
- **The pilgrim, `p`**: a wanderer who mends, beside the puma's eared `p`
  and the prodigy's `P`. Told from the puma by its ears alone.

### 177b — the druid, and the reads (2026-12-06)

The user: "The read was good, and I am on-board with the druid!" So
176a-post2's Affects row and 177a's cards and pips read good, and the
aura healer is the druid. Its glyph waits on the user's question, put
with this entry: "we're starting to have a lot of magical units. Do you
think a 'magic' radical might be warranted?" `D` stays plain unless the
answer brings a mark.

My answer: not yet. The radicals so far tell apart glyphs that would
otherwise share a letter or a shape (the officers' `O`s, the beasts'
lower-case letters), and the druid's `D` is free as a plain letter
(177b's sampler, above). A radical on casters would be a
pass over all of them at once, since one on some and not others reads
as a broken rule, and it wants a sampler trial before it. So the druid
ships a plain `D`, and a TODO line holds two triggers: a new caster
whose initial collides, or play that shows casters hard to pick out
(TODO, Round 24, "The feel sweep"). The user: "Plain D with a TODO line
sounds good to me!" 177b is signed: the druid, `D`.
