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
pair, the verdict kept),
[archive/worklog-phase-176.md](archive/worklog-phase-176.md) (`affects`
as flags: the audit of every reader, the exhaustive equivalence and the
plant battery, the camp-anchor revert cut) and
[archive/worklog-phase-177.md](archive/worklog-phase-177.md) (the aura
healer: the druid and its Bloom, the probes that set its heal, the
readout and the hand-over a scaled status needed, the carriers without
`self`). Round 13's are `archive/worklog-phase-165.md` to
`archive/worklog-phase-172.md`.

## Phase 178 — totems

### The kickoff: the audit and the cut, put to the user (2026-12-07)

**The audit**, read at `2dbec594`.

- *The def and the spawn.* The neutral def (`NeutralUnitDefSchema`,
  `src/config/units.ts:179`, strict) has no `abilities`, and
  `spawnEnvironment` (`World.ts:2130`) gives scenery `ZERO_STATS`, no
  behaviours and no abilities. The union tells its arms apart by
  `baseStats` (`isNeutralUnitDef`), so a neutral with `abilities` still
  parses as a neutral. The wire form keeps every unit's ability ids
  (`World.ts:151`, written at `:2514`) and the load rebuilds them for any
  unit (`:2397`), so a totem's aura saves with no snapshot bump.
- *The aura pass* (`World.ts:1347`) runs every live carrier, scenery
  included, and skips scenery only as a receiver; a `'board'` radius
  reaches every unit. §177's hand-over (`sustainStatus`, `:1385`) applies
  to any periodic aura status with a second live carrier; `rejuvenate` is
  periodic and unscaled, so for a totem it moves only the credit. A
  totem's heals enter the utility ledger, which only a roster unit turns
  into XP (`src/sim/xp.ts`), so a totem earns nothing.
- *Its side as a caster.* `relationToCaster` (`effects/targeting.ts:70`)
  reads, for a scenery caster, the camps and the scenery as allies and
  every combatant as a neutral, and its comment says a totem that is to
  read as the enemy's needs its own clause there. That clause is the
  seam's one rule change.
- *Its side as a receiver.* Scenery is a neutral to every combatant
  caster, so every damaging area (all ship on hostiles and neutrals), a
  board ability and the chain's next hop (`nearestChainTarget`, `:114`,
  which compares teams) reach a destructible totem, the enemy's casters'
  included; a camp caster's areas leave it whole, since the camps and the
  scenery are one side. The sites: the chain's scan, `areaVictims` and
  the board selector's filter, all in `effects/targeting.ts`.
- *What attacks it.* No unit's own scan admits scenery
  (`hostileCandidate`), and `autoTarget` false keeps it off the rubble
  chip. A player's engage or focus on it works today:
  `validNeutralObjectiveTarget` (`Targeting.ts:413`) admits any
  destructible neutral, and the board's click targets are built from it
  (`BattleRenderer.ts:807`). So C1 (hit by an order or an area alone)
  needs no code.
- *Its look today.* A destructible neutral without `autoTarget` wears
  CRACKED_STONE, the destructible wall's tell (`spriteColor.ts`), with
  no bloom, scenery's ground plate and an HP bar hidden until damaged; the
  HUD gives scenery no card (`HUD.ts:771`). The ring and the pulse draw
  for any live carrier with a sprite (`BattleRenderer.ts:485`), so a
  radius totem is predicted to get the druid's ring with no code (checked
  at 178b); a `'board'` aura draws nothing (`:503`).
- *Layouts.* Scenery is three lists (`walls`, `halfCovers`, `rubble`),
  none naming an archetype; the overlap check keeps neutrals one to a
  cell. Of the 11 authored layouts, three fix their regions to a side:
  `river`, `junctionAmbush` (the player ringed by four enemy tunnels) and
  `desertFortress` (the enemy in a hill fort, the player entering from
  the south). All three sectors pool the same 11 at weight 1 beside
  procedural at 2, so one layout is about one roll in 13 in each act,
  where the fight fits it; boss fights roll from the same pool.
- *The bots.* The board drives battles with the audition searcher
  (BALANCE's consumption table, `--searcher --audition`); the traffic
  scripts are a niche arm. The searcher stands aside while an order it
  did not issue stands (`RolloutSearchDriver.ts`'s header), and a focus
  whose target is gone reverts to `atWill`. Its rollouts look 8 s ahead,
  which sees a totem focus's cost (the walk, the hits taken) and little
  of its payoff (the heals denied over the fight). Nothing under
  `src/journal`, `tests/chaos` or `tests/fuzz/corpus` imports `src/bot`
  (by grep), so a bot rule cannot move the corpus.
- *The forest's windows.* A procedural board's half covers are bare
  coords spawned as `half_cover` (`battleSetup.ts:305`); the trees are the
  precedent, a def by a hash of the cell (`treeAt`). A drawn glyph is a
  row in `assets/fonts/asciibattler-glyphs/glyphs.json` and its radicals,
  built by `npm run gen:font`.
- *The editors.* The archetype editor edits neutrals (HP, sight,
  susceptibility) and has no abilities control for one, so its formatter
  must keep a neutral's `abilities` or a save from it strips a totem's
  aura. The layout editor's list entities (rubble, camp spawns) are the
  model for a totem tool.
- *The hook.* The fuzz smoke fires when `src/(sim|run|core|config|bot)/`,
  `config/` or `tests/fuzz/` is staged.

**The cut** (each step's intent, exit, commit and read):

- **178a — the seam** (`none`).
  - *The change:* the neutral def takes `abilities`, aura abilities
    only (a boot check refuses any other), and `spawnEnvironment`
    attaches them; a totem's side as leans 1 and 2 have it; the two
    totems' defs and abilities (each with its `description`), at
    placeholder glyphs and numbers, on no layout; the archetype editor's
    formatter keeps a neutral's `abilities`.
  - *Exit:* the suite green, with tests that a radius totem heals the
    enemy in range and not the player, a camp member or itself; that the
    board totem heals every enemy unit; that the side's clauses hold,
    each with a planted failure caught; that the boot check refuses a
    planted active ability on a neutral; and that the formatter
    round-trips a neutral with abilities. The corpus 0 of 34 and the fuzz
    diff identical, since no layout carries a totem.
  - *Commit:* `feat(178a)`; the smoke fires; no snapshot bump, no stream.
- **178b — the totems' look and the forest's half cover** (`stop`,
  taste). In the glyph sampler, candidates for the two totems and for
  the forest's window (one glyph, or several by a hash as the trees), each
  beside the glyphs it could be taken for; on a dev board, the totem's
  colour (cracked stone as today, the enemy's red, or its status's hue),
  its bloom and its ground mark. Commit: the WORKLOG entry, a trial face
  under `scratch/178/` if a candidate is drawn.
- **178c — the board aura's look** (`stop`, taste). Arms behind a dev
  switch on a dev board with the board totem: a slow wave from the totem
  across the whole board; motes running from the totem to each recipient;
  a pulse on the totem alone, the recipients' pips carrying the reach.
  Built with 178b, and both calls put at one stop.
- **178d — totems on layouts, and the editors** (`batch`, the editors).
  - *The change:* a layout's `totems` list, `{x, y, archetype}`, the
    archetype a neutral def that carries an aura, clear of every other
    neutral and every spawn tile, connectivity held, spawned after the
    rubble; the layout editor's totem tool; the archetype editor's
    Abilities field for a neutral.
  - *Exit:* schema tests, each refused plant caught; the corpus 0 of 34,
    since no layout uses the list yet.
  - *Commit:* `feat(178d)`; the smoke fires.
  - *Read:* the layout editor places, moves and erases a totem of each
    kind and saves it; the archetype editor shows a totem's aura. Wrong
    is a totem accepted on a wall or a spawn tile, or a save that drops a
    totem or its aura.
- **178e — the forest's half cover** (`batch`).
  - *The change:* the glyph picked at 178b on a procedural forest
    board's windows, by a hash, as the trees.
  - *Exit:* a test that a forest board's units equal the plain board's
    but for the archetype; the corpus moves on journals with a
    procedural forest battle, every move the archetype alone (by a
    mapped replay), then rebaselined.
  - *Commit:* `feat(178e)`, the corpus in `test(178e)`; the smoke fires.
  - *Read:* a procedural act 1 board: the windows in the tree lines
    wear the new glyph and still play as cover, shot over and walked
    around. Wrong is a `╥` left in a forest window, or the new piece on a
    board that isn't a procedural forest.
- **178f — the healing totem on its layout** (`batch`).
  - *The change:* the radius totem placed by the session in
    `desertFortress`'s centre column, its radius over the enemy's posts.
  - *Exit:* the corpus moves on journals that roll `desertFortress`,
    each listed, then rebaselined; the fuzz diff read and reported.
  - *Commit:* `feat(178f)`, the corpus in `test(178f)`; the smoke fires.
  - *Read* (a URL at the step): the ring shows round the totem; the
    enemy's units inside it tick green and the player's don't; a focus
    order breaks it, and the ticking stops about 4 s later. Wrong is a
    player's unit healed, the totem struck with no order, or it still
    healing after it falls.
- **178g — the board totem on its layout** (`batch`). As 178f, on
  `river`, on the enemy's bank. *Read:* every enemy unit ticks green
  wherever it stands, under 178c's look; none of the player's does;
  breaking it stops the ticking board-wide. Wrong as 178f.
- **178h — the bots' totem rule** (`none`).
  - *The change:* a layer ahead of the searcher and the scripts: while
    an enemy totem stands, the player's team focuses the nearest (to the
    team's centroid, ties in unit order); when none stands, the drivers
    run as before.
  - *Exit:* a headless pin on a world with two totems (the nearer
    focused, then the other, then the searcher's turn); the fuzz diff
    identical on totem-free layouts, with a planted control (the rule
    firing with no totem) caught; the corpus untouched.
  - *Commit:* `feat(178h)`; the smoke fires.
- **178i — the numbers and the play** (`stop`). Each totem's HP, the
  healing radius, and the board totem's heal (`rejuvenate`'s 1 a second,
  or a weaker status of its own): a desk estimate first, then a local
  paired probe (each totem layout with and without its totem on the
  same seeds, under the rule), its bar written before it runs; then the
  user's play on both layouts, a boss among the fights if one rolls.

**The leans, to sign with the cut:**

1. *Its side as a caster.* Every scenery caster reads as the enemy's,
   one clause in `relationToCaster`. The other arm is a `side` key on the
   neutral def, a dial with one value until a player's totem exists.
2. *Its side as a receiver.* The enemy's casters leave their totem
   whole: to an enemy caster a totem is an ally, at the three receiver
   sites; to the player's and the camps' casters it stays scenery, as
   today. The other arm is scenery exact to today, where the enemy's
   grenades and ice storms, aimed at the player's units gathered on the
   totem, break it for them. The lean is the first, since a player reads
   the totem as the enemy's healer.
3. *Who places them, and where.* The session, on two of the three
   layouts whose regions are fixed (178f, 178g), each a `batch` read the
   user can move in the editor. New layouts would grow every sector's
   pool and move every run's layout roll.
4. *The rule's mechanism.* Pre-emption ahead of the searcher, the
   signed "first", rather than a nomination the searcher auditions, which
   its 8 s horizon would seldom pick; on whenever a driver steers the
   player's battle orders.
5. *No readout for a totem this phase.* No card, the HUD's gate kept;
   the board's look and the pips on the enemy's cards carry it. A TODO
   row if the play shows a player can't tell what a totem does.

*Predicted:* no snapshot bump (the abilities are on the wire already);
no stream (a totem is placed, not drawn; the half cover by a hash). The
smoke fires at 178a, 178d to 178h, and at 178b only if it changes a def.
The corpus 0 of 34 at 178a and 178d; it moves at 178e, 178f and 178g;
178h cannot move it. The stretch the cut opens: 178a, then 178b and 178c
built to their arms, one stop for both calls.

### The cut signed, as revised (2026-12-10)

**Lean 1, revised at the user's word.** "Totems are, in my head, just
that: totems. They're not inherently an enemy unit. If anything, they're
more scenery." Asked why a totem's `affects` wouldn't use the same names
with no owner defaulting to the player's meanings, I had no case for the
separate key I'd floated (one meaning a word), since "the caster's side,
which for a totem with no owner is the player's" is one meaning. So a
totem is scenery with an aura, and it reads its `affects` from the
player's side: `allies` the player's units; `hostiles` the enemy's and
every camp the player has struck; `neutrals` every camp the player
hasn't (and scenery, which an aura skips). `self` is refused on a
scenery aura, since scenery never receives one. It is a viewpoint for its
aura, not an allegiance. Claiming would set the viewpoint to the
claimer, which is what makes the player's the natural default: it is
the unclaimed state.

**Lean 2 dissolves.** As a target a totem is scenery exactly as today:
every combatant's areas, board abilities and chain hops reach it, the
enemy's included, and a camp's leave it whole.

**The first batch, (b).** The user: "My specific thought was something
like a totem of frailty that applies a defense debuff", acting on the
player's units alone for now, since an aura on every unit needs an enemy
that hangs back, and the enemy charges through hazards (the spiral). Put
as (a) the signed two, (b) the two and frailty, (c) frailty for the
radius healer; the user: "Fully on board with b, Claude! 😁 Let's do
this! 😎". So: the healing totem (a radius, `rejuvenate` on hostiles),
the board totem (`'board'`, on hostiles) and the frailty totem (a
radius, a new defense debuff on allies). Frailty is the one that reads
`allies`, so without it the player's-view reading ships half in play.

**The rule, kept and built now, smaller.** The user asked whether to
defer it to Round 15's balancer rework, at the cost of numbers set now
without it. Kept, since 178j's probe needs a bot that breaks a totem
(else the numbers are tuned for a player who never does), and §180's
board is the audit's before-picture; built as its own layer, it issues
nothing on a board without a totem, so the rework can replace it. With
no help-or-harm reader: every totem in the batch works against the
player, so the rule focuses every standing totem, nearest first, and a
test lists the totems known to work against the player and fails on a
new one. Statuses carry no help-or-harm marker (13 in
`config/statuses.json`, by kind), so that reader waits for a totem that
helps the player. "Always first" is a guess at a player; the user's play
at 178j checks it.

**Signed with it:** leans 3 (the session places them on the
fixed-region layouts, frailty's on `junctionAmbush`), 4 (pre-emption
ahead of the searcher) and 5 (no card for a totem), as put; the reads as
put, with frailty's layout one more `batch`. Claiming and the camp
shrine are "definitely a future point" (TODO, "Not yet placed"). *For
§180's kickoff:* its deltas pair against §171's board, which had no
totems, so the totem layouts are read apart there.

The cut goes into ROADMAP §178 as 178a to 178j. The stretch: 178a, then
178b and 178c built to their arms, one stop for both calls.

### 178a — the seam (2026-12-10)

**Step zero.** The audit's premises held. The unit catalog already holds
the ability catalog at load (`ABILITY_DEFS`, for the one-dodge refine),
so the pure-aura rule sits in the neutral schema beside it. One finding,
for frailty: defense never goes below 0 (`foldEffects`,
`statusEffects.ts:133`, where only mobility is signed), and a strike
lands `max(minDamage, raw − defense)`. The draftables' base defense
(a script over `config/units.json`): 5 at 0, 10 at 1, 7 at 2, 1 at 3. So
a flat debuff does nothing to a DEF 0 unit, and −2 takes nearly every
draftable to 0, reading as "loses its defense" rather than "takes more
damage". Built at −1 under today's rule; whether defense may go below 0
(each point a point more per hit) goes to the user at the stop, the
number at 178j.

**Built.** The neutral def's `abilities`, pure auras alone (target
`self`, no effects, `self` not in `affects`), attached by
`spawnEnvironment`. `relationToCaster` reads a scenery caster from the
player's side (`UNOWNED_VIEWPOINT`); the combatant half of
`hostileCandidate` is now `hostileToTeam`, which both call, so "hostile
to a team" has one home. Three totems at placeholders, on no layout:
`totem_healing` (`¥`, Mend: radius 3, `rejuvenate` on hostiles),
`totem_wellspring` (`‡`, Wellspring: the board, `rejuvenate` on
hostiles) and `totem_frailty` (`†`, Wither: radius 3, `frailty` on
allies), each HP 60, burn and frozen, and sight passing it (a lean: a
post is shot past, as half cover is). The `frailty` status: defense −1,
4 s, `refresh`; cracked stone and `↓` on the pip. The archetype editor's
formatter writes a neutral's `abilities`. DESIGN's reach paragraph and
board-aura line, ARCHITECTURE's three lines.

**Checked.**

- *Tests:* `src/sim/totems.test.ts` (each totem's reach by hand, the
  round trip, the totem as a target); the pure-aura rule in
  `units.test.ts`; a scenery caster's row in `affects.test.ts`, whose
  migration pin now runs over the six casters the words had, since no
  scenery cast when they were migrated.
- *Plants* (`scratch/178a-plants.cjs`): no viewpoint clause, the enemy as
  viewpoint and no attach at spawn each turned four totem tests red; no
  pure-aura refine turned the schema test red; `hostileToTeam` admitting
  its own team turned none of those red and three in `Targeting.test.ts`
  and `camps.combat.test.ts`; the formatter dropping a neutral's
  abilities turned four in `archetype-editor.test.ts` red.
- *The suite* failed 8 at first, each a place the newcomer's checklist
  names or a pin the totems move: the glyph `Ψ` outside the shipped
  faces (swapped for `¥`; a slip, filed), the status list, the fx list
  and the migration pin.
- *The fuzz diff* (`scripts/perf-oracle.sh` against `667f2cc8`):
  byte-identical on both shapes, run before the glyph swap, which
  changes only an unplaced def's glyph. *The corpus:* 0 of 34.
- *The hook* caught two more on the commit: a step address in a test
  comment (the ceiling, `tests/comment-codes.test.ts`), and the empower
  policy's raw-config reader in the fuzz smoke, which took every unit with
  abilities for an archetype and counted 42 against 39; it now skips a
  neutral def.

*Not checked:* nothing places a totem, so nothing in play; the look is
178b's and 178c's.

### 178b and 178c — the look's arms, built (2026-12-10)

**Built**, for one read with both calls:

- *The glyphs*, in the sampler with no code: five scenery rows, each
  candidate beside what it could be taken for. The healing totem: `⚕ ☤ ♆
  ⚚` beside the placeholders `¥ † ‡`. The wellspring: `☥ ⍑ ⊤ ∏ ⚱ ¤`
  beside `‡`. Frailty: `☨ ♰ ♱ ☦` beside `†`, poison's `☠` and `⚰`.
  The forest window: `♧ ♤ ❦ ⚘ " ∩` beside today's `╥`, with the trees
  (`♣` and the two drawn ones), the wall and rubble. Every candidate is
  in a shipped face by the generator's rule (a script over the faces'
  character maps, `scratch/178/glyphcheck.ts`), most of them DejaVu Sans
  Mono's symbols; `Ψ ⛩ ※ ω` are not and were dropped. Nothing drawn, so
  no trial face.
- *The dev board*, `bp=board-totems`: open15's battle with the three
  totems stood up by the panel once the battle is on screen, the healing
  totem by the enemy, frailty by the player, the wellspring at the
  centre (`placeTotems`, tested on the real board with a control).
  Outside the journal, since no layout places a totem until 178d.
- *The totem's look*, three panel dials written each frame
  (`totemLook.ts`): its colour (`stone` as built, `red`, or its
  status's hue), its bloom (0 as built; a unit's is 0.15), and its mark
  (the dashed plate as built, a solid plate, the enemy's diamond, or
  none).
- *The board aura's look*, a switch in `auraFx.ts` the `boardAura` dial
  sets, `none` by default: `wave`, a square wave from the carrier to
  the board's farthest edge over 2.6 s every 3 s, its motes spaced as a
  radius aura's and gone at the board's edge; `motes`, every 1.2 s one
  from the carrier to each unit the aura reaches, by the aura pass's own
  rule; `pulse`, a radius-1 wave on the carrier alone.

**Checked in the Browser pane** (wiring; the look is the user's read):
the board opens with the three totems drawn. A radius totem gets the
druid's ring and pulse with no code, as the audit predicted: the healing
totem's at reach 3.5 in rejuvenate's green, frailty's in its placeholder
cracked stone. The board aura sheds nothing at `none` and after a
return to it; `wave` sheds a clipped wave from the wellspring at reach
7.5, 9 motes a side; `pulse` at reach 1.5; `motes` sent one to each of
the 5 enemy units and none to the player's 6. The totem dials write
nothing untouched, write each arm when moved (red with bloom 0.6 and a
diamond; the status hue; no mark, then a solid plate), and set back
restore the built look's colour, bloom and mark exactly. The sampler
drew all 34 candidates and refused none.

**Found:** the healing totem stands on the board's edge (row 0, the
enemy's centre), and its ring's motes fall off the board on that side,
as a druid's would at an edge; the wave arm clips at the edge and the
radius ring does not. Frailty's status hue is the cracked-stone
placeholder, so its `status` arm is its `stone` arm.

### The 178b/c stop, signed as put (2026-12-10)

The user: "I'm on-board with your recommendations unchanged!" So: `⚕`
the healing totem, `☥` the wellspring, `☨` frailty, `♧` alone for the
forest's window (178e); the totem in its status's hue, a little bloom
(0.35, within the 0.3 to 0.4 put), the dashed plate; the board aura's
motes. With them, the three put beside the calls: frailty's own hue,
picked by the colour-vision measure; every aura's ring stopped at the
board's edge, which changes the druid's ring there too; and defense below
0, with its readers measured first, inserted as 178c.5.

### 178c-post — the signed look landed (2026-12-10)

**Step zero** measured the status hue as a body colour, which the stop
had not. Rejuvenate's green, which the two healing totems wear, stands
close to your units' green (`tests/colourVision.ts`'s distance, the
palette gate's metric, `scratch/178/green.ts`): in the default palette
0.112 to normal vision and 0.058 at the least (a tritan view); in the
colourblind palette 0.039 to normal vision, nearly the same colour. The
body hues' bar is 0.130. Nothing later builds on the colour, so it is
built as signed and put to the user at 178j, where a totem that works
against you wearing your green is the thing to read.

**Frailty's hue**, `FRAILTY_INDIGO` `#4646B9`, the same in both
palettes: of 960 vivid candidates (hue by 6°, four saturations, four
lightnesses; `scratch/178/frailtyHue.ts`), the one farthest from every
other status hue and from the five body hues, in every view of both
palettes: 0.107 and 0.120 at the least. An unbounded search picks
near-black, which no pip or totem could show.

**Built:** the glyphs; `spriteColorForUnit` gives a totem its aura
status's hue (`neutralAuraStatus`, from the catalog, so a snapshot
qualifies); a totem's bloom 0.35, other scenery's still 0; a board aura
sends motes alone, its switch and the other arms gone with the panel's
look dials; `onBoard` keeps every ring, fill and wave mote on the
board.

**Checked:** a totem's colour against hues written out by hand, with the
totem clause planted out (caught); `onBoard` against the board's
geometry, with width and height planted swapped (caught). In the pane,
the `totems` board: the glyphs, the colours as linear values (green
0.02/0.78/0.19, indigo 0.06/0.06/0.49), bloom 0.35 on each totem and 0
on a wall, the dashed plates; 124 ring motes and 1908 wave samples over
3 s with the healing totem on the board's first row, none off the board,
where at `c26606af` its ring's motes fell off it (screenshot then and
now); the wellspring's motes, 10 in 3 s, two to each of the 5 enemies.

### 178c.5 — defense below 0 (2026-12-10)

**Step zero, the readers.** Effective defense has one reader, the strike
(`World.dealDamage`, `max(minDamage, raw − defense)`), where a value
below 0 adds a point a hit, as signed. The others: a scalar may scale by
any stat (`resolveScalars`), and no ability in `config/abilities.json`
scales by defense; the unit card shows base stats (`unitCardFromUnit`
reads `unit.stats`), so no surface shows the debuffed number; the bots
read power alone; a snapshot keeps the effects, not the fold; a def's
base defense stays at least 0 (the schema). The only negative defense
mod in config is frailty's.

**Built:** `defense` joins `mobility` in `SIGNED_STATS`. **Checked:**
the fold leaves defense at −1 under frailty, and a unit at 0 defense
beside the frailty totem takes 6 from a 5 strike, 5 before its first
tick; with the clamp planted back, both tests fail. The corpus 0 of 34;
the fuzz diff byte-identical to `11f15e2e`, since no layout places
frailty yet.

### 178d — totems on layouts, and the editors (2026-12-10)

**Step zero.** The premises held. A layout's neutrals are checked one
to a cell (`neutralBlocked`) and a spawn tile refused on an occupied
one (`spawnBlocked`); `spawnLayoutNeutrals` spawns walls, half cover,
then rubble. The route check (`classifyConnectivity`) passes rubble,
since the AI chips it unprompted, and counts a destructible wall as a
blocker only an order opens. A totem is the second kind: the AI never
seeks one.

**Two readings inside the cut's intent, flagged.** "Connectivity
held": a layout's totems must leave the route between the regions as it
was (the tier with them counted as blockers equals the tier without),
stricter than the shipped guard's "not severed", so a totem is never the
only way through. And a totem is refused on a chasm or deep water as
well, where no unit stands, as a spawn tile is.

**Built:** `totems` on the layout schema, `{x, y, archetype}`: a totem
archetype (`TOTEM_IDS`, the neutrals carrying an aura), in bounds,
clear of every other neutral and every spawn tile and camp spawn, not on
a chasm or deep water. `GeneratedTerrain.totems` (a procedural board
has none); `spawnTotem`, after the rubble, so a layout without totems
keeps its ids. The shipped guard's new row: each layout's totems leave
its route as it was. The layout editor's totem brush on the neutral
layer: a kind from the catalog, refusing what the schema refuses, a
totem of another kind painted over one changing it, an error when a
totem closes the way, the formatter writing `totems` after the rubble.
The archetype editor's Auras field on a neutral, offering only what a
neutral may carry (`isNeutralAura`, now exported).

**Checked:** each refusal pinned by its message, and each of the seven
checks planted out in turn (the archetype, bounds, overlap, chasm,
spawn tile, the spawn loop and the terrain copy), each caught by its
test; the formatter's round trip, caught with its block planted out; the
route check telling a totem in a wall's one gap from one beside it. In
the pane, the layout editor: a totem of each kind placed, refused on a
wall and on a spawn tile, its kind changed, erased and placed again, a
wall refused onto it, the export holding each at its cell, the route
error shown with a totem in a wall's gap and gone when it was erased.
The archetype editor: each totem's aura ticked, none on a wall, the
field hidden on a combatant. The corpus 0 of 34; the fuzz diff
byte-identical to `888e6fb7`.

### 178e — the forest's half cover (2026-12-10)

**Step zero.** A procedural board's half cover is only the windows in
its structural walls, spawned after the walls; nothing in the code keys
on the `half_cover` id but its spawn, and the render colours a tree and
a half cover alike, in the stone grey. With `♧` signed alone, no hash
picks among looks: one def, `shrub`, the half cover's under the trees'
suit outlined.

**Built:** `shrub` in `config/units.json`; `spawnShrub`; on a forest
board (`treeSeed` given) a bare half cover spawns a shrub in its turn,
as a bare wall a tree.

**The corpus didn't move, against the cut's prediction.** 0 of 34 with
the change in. It reaches the change: 85 of its 428 battles are
procedural forest boards, most with windows (`scratch/178/forestBattles.ts`).
It can't see it: no event names a scenery archetype, not `wall` nor a
tree, where a combatant's is named 2510 times, the control
(`scratch/178/shrubSeen*.ts`). So the 0 of 34 holds every event, winner
and tick of those 85 battles, and the archetype alone changed; no mapped
replay and no rebaseline, and no `test(178e)` commit.

**Checked:** a forest board's snapshot equals the plain board's with
shrubs read as half cover and trees as walls, and the game's own setup
puts shrubs on a forest board and half cover on a swamp board, both
failing with the shrub branch planted out; the shrub plays as the half
cover (sight across, blocking, untargetable, burn and frozen) and its def
is the half cover's but for the glyph. In the pane,
`?seed=11&layout=procedural&character=soldier&firstNode=elite`, the
first battle a 24×24 forest: 2 shrubs, no stone half cover, 124 trees;
each shrub's sprite on `♧`'s atlas cell, as a `tree_club`'s on `♣`'s.
The fuzz diff byte-identical to `0c05f19f`.

### 178f — the healing totem on desertFortress (2026-12-10)

**Step zero, a finding for 178j.** The fortress's enemy posts are its
keep (four at the top) and six towers at x = 3 and x = 11, outside the
courtyard's walls; the player enters at the bottom of the courtyard,
the centre column. At Mend's radius 3 no centre-column cell reaches a
tower: the keep's gate (7,2) reaches the keep's four, and closes the
keep's front. So the cut's "its radius over the enemy's posts" needs
radius 4 or a cell off the centre column. Within the cut, the radius is
178j's number: the totem stands at (7,8), the courtyard's centre and the
one cell 4 from all six towers, so radius 3 covers the courtyard and
radius 4 adds the six towers (`scratch/178/postsInReach.ts`). For
178j's desk estimate.

**Built:** the totem in `config/layouts.json`, written through the
editor's formatter (`scratch/178/placeTotem.ts`, which refuses a file
not already in the formatter's form), a three-line diff.

**Checked:** the layout's schema, its route guard (the courtyard is three
wide, so the totem leaves two) and the deadlock play-through pass. The
corpus: 5 of 34 diverge, each at its first fortress battle, and they are
the five journals that reach the fortress
(`scratch/178/divergedOn.ts`, `journalsOn.ts` on the old file;
chaos-13, which never does, replays clean). Re-recorded: those five
differ beyond the config stamp, the other 29 in the stamp alone
(`scratch/178/journalDelta.ts`, its control a journal against itself),
and the new corpus replays 0 of 34. The fuzz diff fails on the scored
shape alone: in its four runs, the fortress's five waves went from 3
player wins to 1, every other layout's row unchanged but isthmus's, which
follows the fortress in one run (BALANCE, 2026-12-10). No rule yet, so
no bot breaks the totem. In the pane, the read's URL: the totem at
(7,8), scenery with Mend; over 10 s, every enemy sample inside the ring
green (201 of 201) and no player's (0 of 165), the totem untouched; a
focus order broke it 5.8 s later, and the last enemy ticked green 3.9 s
after it fell (rejuvenate's 4 s).

### 178g — the board totem on river (2026-12-10)

**Placed** at (1,10), the enemy's bank in its far corner, beside the end
of the enemy's spawn row. Its radius is the board, so where it stands
decides only what breaking it costs: from (1,10) the player's team must
cross the river and pass the enemy's line.

**Checked:** the schema, the route guard and the deadlock play-through
pass. The corpus: 12 of 34 diverge, each at its first river battle, the
twelve journals that reach river (chaos-13, which never does, replays
clean); re-recorded, those twelve differ beyond the config stamp, the
other 22 in the stamp alone, and the new corpus replays 0 of 34. The
fuzz diff against `cdc0d889`: the scored shape's summary and rosters
moved, the river row alone (BALANCE, 2026-12-10); on the arm shape the
searcher's decisions changed and its summary did not.

**In the pane** (`?seed=11&layout=river&character=soldier`, the first
fight, normal): every enemy sample green while the totem stood (2,718 of
2,718), no player's (0 of 1,166). A focus order at tick 20 broke it at
tick 287, and the last of the team died at tick 302, so this fight can't
show the run-out (178f's read showed it: 3.9 s). The same fight at will,
the totem standing, was won with 4 of 6; with the totem removed at tick
0, won with 6 of 6 (both at tick 202). The elite fight on seed 11 is
lost by tick 215 at will, before anyone reaches the far bank.

**A finding for 178i.** One fight, but the cut's rule (while an enemy
totem stands, the team focuses the nearest) turned a win into a loss
here: sent across the river after a board totem, the team fights the
whole enemy line on its bank. 178i's step zero measures the rule paired
against at will on each totem layout before building it.

### 178h — the frailty totem on junctionAmbush (2026-12-10)

**Placed** at (5,5), the junction's corner beside the player's spawn:
all nine spawn cells lie within 3 of it, so every fight on the layout
opens under frailty, and breaking it is a short walk, the opposite of
river's far bank. A tunnel cell would hold it out of the fight unless
the player walks in, and the ambush reads as a trap sprung at the start.

**Checked:** the schema, the route guard and the deadlock play-through
pass. The corpus: 8 of 34 diverge, each at its first junction battle,
the eight journals that reach the junction (chaos-13 replays clean);
re-recorded, those eight differ beyond the config stamp, the other 26
in the stamp alone, and the new corpus replays 0 of 34. The fuzz diff
against `d1fcdf14`: the scored shape identical (its runs never roll the
junction), the arm shape's one run moved (BALANCE, 2026-12-10).

**In the pane** (`?seed=11&layout=junctionAmbush&character=soldier`,
the first fight): at tick 20 all six of the player's units carry frailty
and their defense is one lower (mercenaries 2 → 1, archers 1 → 0); no
enemy ever does (0 of 333 samples). A unit that steps out keeps it for
the status's 4 s, as a sustained status does. The same fight three ways:
with the totem removed at tick 0, won with 2 of 6 standing (tick 186);
with it, at will, lost with 3 enemies left (tick 189); with a focus
order at tick 20, lost with 7 left (tick 181) and the totem whole. One
close fight, so frailty's point can tip it, and breaking it first cost
more than it saved here: with 178g's river fight, a second case for
178j against "always first".

### 178i — the bots' totem rule (2026-12-10)

**Step zero.** The harness asks one driver a tick, the scripts or the
searcher (they are exclusive), and the walker does the same. The
searcher stands aside for an order it did not issue by its own record,
`ownStanding`, so a rule that replaced the searcher's order would be
taken for the searcher's and searched over. So the rule gates the
driver rather than enqueueing ahead of it: while a totem stands, the
driver is not asked; when the last falls, the sim reverts the focus to
`atWill`, which clears both drivers' records. No totem layout has a camp
today, so the rule never meets a camp raid's order. 178g's and 178h's
fights, where breaking the totem first lost, don't change the build: the
signed text calls "always first" a guess for the user's play to check.

**Built:** `src/bot/totemRule.ts`, `decideTotemFocus`: null with no
totem standing (the driver decides), nothing while a focus on a standing
totem stands, else a focus on the totem nearest the centroid of the
player's living units (the larger axis distance; ties to the earlier in
unit order). `TOTEMS_AGAINST_PLAYER` lists every totem in the config,
and a test fails when one is added. Wired ahead of the driver in
`runOne` and the walker, only when a driver runs; a run with no driver
(the scored shape) never breaks a totem, now a row in BALANCE's
consumption table.

**Proof.** Seven tests in `src/bot/totemRule.test.ts`, the two-totem
board among them (the nearer broken, then the other, then null and
`atWill`); five plants each fail one or two of them (a totem off the
list, ties to the later, no hold, an empty answer with no totem, the
farthest totem; `scratch/178/plants-178i.mjs`). The fuzz diff against
`4a322f17` with an extra shape forced to procedural boards, which have
no totem, three runs and four hops: identical for the searcher and for
the scripts; the same searcher shape with the rule planted to answer
nothing rather than null on a board without a totem fails it, so the
identity is the rule's. The default shapes: the scored shape identical
(no driver), the arm shape's run moved (it meets totem layouts). The
corpus 0 of 34 (nothing under it imports `src/bot`).

**The hook's smoke caught** two parity pins, the scripts' and the
searcher's: an arm with an empty registry byte-identical to no arm. Seed
7's run meets a totem layout, and the rule runs ahead of any driver, an
empty one included, so the empty arm now breaks the totem. The pins'
contract is that the arm's machinery is inert when it has nothing to
say, and a standing totem gives it something, so both are restated on
procedural boards, and a new pin holds that the empty arm still breaks a
totem on the junction; with the rule disabled, that pin fails.

### 178j — the numbers: the desk estimate (2026-12-10, before the probe)

From the config and the pane's cards at act 1 (the player's level 5, the
enemy's level 4):

- *Breaking one.* A totem has 60 HP and no defense. A mercenary strikes 7
  every 1.05 s, an archer 9 every 1.6 s, so six in reach take about 37 a
  second and four about 25: two or three seconds once in contact. The
  fortress read: 60 → −4 in about 3 s after a walk of about 3 s.
- *Mend* (radius 3, 1 HP a second to each enemy in reach, 4 s after
  leaving). A fight runs about 10 s, so an enemy that holds the ring is
  given about 10 HP, near 40 % of a 22 to 27 HP unit, but only while
  wounded.
- *Wellspring* (the board). 8 or 9 enemies at 1 a second each: 8 to 9 HP
  a second undone, against the team's 37 a second at full contact, about
  a quarter while the damage is spread and far less while it is focused.
  The largest of the three by this estimate.
- *Frailty* (radius 3, defense −1). The enemy's strikes at level 4 are 5
  to 9, so one more a strike is 11 to 20 % more damage taken, on every
  unit of the player's at the junction's spawn.
- *By act.* The heal and the frailty are flat and the HP is flat, while
  the units roughly double in HP and damage by act 3 (level 9). So each
  totem weighs most in act 1, and breaking one is quicker later.

The predicted order of weight: Wellspring, then frailty, then Mend (the
ring holds few enemies). The probe below measures it.

**The probe's bar, written before its first run**
(`scratch/178/totem-probe.ts`). Each totem on its layout, against the
same layout with its totems stripped in the process, on the same seeds
and five fights (brigands and wolfpack at act 1, deserters and
elementalTrio at act 2, miscreants at act 3, as §177's druid probe ran);
arms `none`, `none again`, `at will` and `rule` (the totem rule
ahead of at will). Pooled per totem, paired by seed:

0. The instrument: `none again` equals `none` event for event on
   every fight, and `at will` differs from `none` on at least 80 %.
1. Weight at will, `at will` − `none` in pool lost a fight: +0.25 to
   +1.5 (a normal fight is about 3 by the signed band, so 8 % to 50 %: a
   feature that counts, not one that decides).
2. Breaking it first, `rule` − `at will`: at most +0.25, else "always
   first" is wrong for that totem where it stands.
3. Time to break under the rule, from the battle's first tick: under 8 s
   for Mend and frailty, under 15 s for the Wellspring.

A miss is a finding for the stop, not a change made here.

### 178j — the probe against its bar (2026-12-10)

The numbers are BALANCE's (2026-12-10, the three totems). **A slip in
the bar:** its "a normal fight is about 3" is X3's band at a pool of 20,
superseded by 10 % of 40 on 2026-11-05. The bar stands as written; each
weight is also given as a share of the stripped arm's own loss, which is
the bar's stated intent (8 % to 50 %).

0. **The instrument holds:** `none again` replays `none` on 600 of
   600, and every totem fight differs from its stripped twin.
1. **Weight at will.** Mend +0.95 ± 0.30, inside (+8 %, at the floor).
   The Wellspring +3.25 ± 0.32, over the bar's +1.5 (+47 %, inside the
   share). Frailty +5.31 ± 0.33, over both (+53 %; 172 fights won of 200
   against 189).
2. **Breaking it first misses on all three:** rule − at will is +3.79
   for Mend, +20.99 for the Wellspring (98 fights won of 200, against
   198 at will) and +1.06 for frailty. On the river the team crosses into
   the enemy's whole line; on the fortress the courtyard lies under the
   towers; at the junction the totem falls in 2.2 s, and frailty still
   lingers 4 s on every unit it reached. So the two single fights of 178g
   and 178h were the rule, not luck.
3. **Break time:** Mend 10.0 s (over 8), the Wellspring 11.7 s (inside
   15), frailty 2.2 s.

**Against the desk estimate.** It ordered the weights Wellspring,
frailty, Mend; measured, frailty leads. The likely reason, inferred and
not measured: at act 1 a strike barely clears the target's defense
(`max(minDamage, raw − defense)`, minDamage 1), so a point less
defense is a large share of each hit. Nor does the weight fall by act 3
as the estimate said: miscreants at level 9 lose 32.42 bare and 38.33
under frailty, though that fight is near a full pool lost either way.

**Five variants** (BALANCE, the same entry), each one dial patched in
the probe's process:

- *Frailty in the top tunnel, (7,2)*, four from the spawn's top row:
  +2.04 ± 0.22 at will (+20 %), 188 fights won of 200 against 189 bare.
  It becomes a place to fight around; walking in to break it is ruinous
  (+13.80).
- *Frailty at radius 2* (+3.29) and *lingering 1 s* (+3.67) stay heavy;
  at 1 s, breaking it first breaks even (+0.01 ± 0.40), the one variant
  where the rule doesn't lose.
- *Mend at radius 4*, the towers inside: +1.21 ± 0.32 against +0.95,
  88.5 healed against 80.9. The radius finding of 178f matters little,
  plausibly because the enemy leaves its posts to fight.
- *The Wellspring healing every 2 s*: +1.31 ± 0.23 (+19 %), inside the
  bar. Rejuvenate serves both healing totems, so this wants a status of
  the Wellspring's own, leaving Mend at 1 a second.

The rule loses in every variant but the 1 s frailty. These go to the
user at the stop with the green finding, the batch reads and the play.

### The 178j stop, signed as a re-cut (2026-12-11)

The user agreed the numbers and threw "a big curveball": the 15 × 15
layouts were too small to get a feel for a totem, since the battles
ended too quickly, so they authored four new layouts, one for each totem
and an extra: `forestShrine` (31 × 18, four healing totems in rings of
half cover), `fountain` (18 × 18, the Wellspring inside the enemy's
spawn on an island), `ravine` (25 × 32, eight frailty totems on three
paths over a chasm) and `tavern` (32 × 18, no totem). Each passes the
schema, the route guard and the deadlock play-through. They found three
gaps: no way to place a tree or the shrub by hand (now); no bridges,
roads or floors (soon, new content); the layout editor's symmetry and
multi-tile brushes (soon). The last two are TODO rows, placed at round
close. And a totem in its status's colour "reads as friendly": a
neutral def names its colour, a totem's default wood, and the aura's
colour and the glyph say what it does.

**Signed** ("Yes, unwire it. Correct on what I meant, and signing the
cut!"): the rule unwired, the bots leaving totems (the probe keeps its
own breaking arm); the Wellspring's heal every 2 s in a status of its
own, Mend as it is, frailty's numbers as they are until 178o; and the
re-cut, its reads as put. 178f to 178h's placements go, and 178j's play
moves to 178o, on the new layouts:

- 178k — the new layouts in every sector's pool, the old totems out
  (`none`; the play at 178o reads it).
- 178l — authored trees and shrubs, in the schema and the editor
  (`batch`).
- 178m — a neutral's colour, a totem's wood (`batch`).
- 178n — the Wellspring's own status; the rule unwired (`none`).
- 178o — the numbers and the play on the new layouts, the probe's bar
  rewritten against the band in force before its first run (`stop`).

### 178k — the new layouts in, the old totems out (2026-12-11)

**Built:** the user's four layouts committed as they authored them
(`config/layouts.json` was already in the editor's formatter form);
each sector's pool takes them at weight 1, after the eleven, so a layout
is one roll in 17 where it was one in 13. The three old totems removed
through the formatter (`scratch/178/clearTotems.ts`): desertFortress,
river and junctionAmbush now equal their state before 178f, entry for
entry.

**Checked:** the sector pins that every layout is in the pool pass again
(they failed on the user's file alone); the layout schema, route guard,
deadlock play-through and the editors' tests pass. The corpus: 31 of 34
diverge, each at its first battle, the first layout draw; the three that
don't are the journals forced to procedural boards, which never draw.
Re-recorded, the 31 differ beyond the config stamp, and the new corpus
replays 0 of 34; it grew from 753 KB to 972 KB, and its replay from about
40 s to 75 s, with the larger boards. Of the new layouts, tavern is
reached by 6 journals, fountain by 5, ravine by 8, forestShrine by 3.

A smoke sample, not a measurement (8 runs, 4 hops, the regen strategy,
no driver; `scratch/178/fzk`): tavern won 1 of 11 waves, ravine 11 of
13, forestShrine 4 of 6, fountain not drawn. Tavern's is the row to
watch; 178o measures the four layouts' weight as well as the totems'.

**The hook's catch:** 12 tests in 6 files failed on the first commit.
One was real and expected: the English extract lacked the four layouts'
names (`npm run i18n:extract`). The rest were seeded drives that the
larger pool moved, re-picked by sweeps as their comments record
(`scratch/178/twohop.ts`, `chaos-dump.ts`, `chaos-pair.ts`):

- the two-hop run that must complete the walk (resume-gates,
  continuation, journal-across-loads): seed 8 ended at its ninth battle;
  of seeds 1 to 40, three complete (6, 30, 40), and 40 is the quickest
  (0.6 s alone);
- the ladder run in continuation: seed 5's walk took 4.6 s alone, past
  5 s beside the suite; seed 6 meets the same eight gates in 0.9 s;
- journal.test's run: seed 7 took 2.0 s alone and 6.0 s in the hook;
  seed 16 completes in 0.8 s;
- chaos's two Gambler slots: seed 2 stopped buying a unit at a port and
  seed 69 bought a daemon, on the blind list. Every pair of 160 Gambler
  seeds was tried against the test's pinned lists, read from the file;
  the pinned pair fails that search, as the hook did, and 244 pass.
  The pair whose longer walk is shortest is 150 (buys a unit, 2.0 s) and
  116 (redraws, rests, declines, 1.2 s).

To watch: chaos's slots 1 and 2 (seeds 18 and 8) now take 3.7 and 3.5 s
alone, near the 4 s that the test's comment says runs past 13 s beside
the suite against its 15 s timeout. They passed the hook.

### 178l — authored trees and shrubs (2026-12-11)

**Step zero:** a tree reached a board only where a procedural forest
board made each bare wall one (`treeAt` by the cell and the board's
terrain seed) and each bare half cover a shrub; a layout had no way to
name either, and the editor no brush. A tree's def is the plain wall's
and the shrub's the plain half cover's, so naming one changes the look
and nothing in the play but the burn and frozen they take.

**Built:** a wall coord takes `archetype`, one of `TREE_ARCHETYPES`, and
a half cover's the shrub (`WallCoordSchema`, `HalfCoverCoordSchema`);
an `hp` beside either is refused, since neither has a destructible def.
`spawnLayoutNeutrals` spawns the named one in the turn of the plain one,
so a layout naming none spawns as before. The editor's wall and
half-cover brushes gain a Look select (stone; each tree and mixed trees
for a wall, each cell's tree by `treeAt` with seed 0; the shrub for a
half cover), a parallel look overlay that loads, saves, resizes and
clears with the hp one, the HP box disabled while a look is picked, and
a badge drawn in the game's faces (the editor now loads `src/fonts.css`,
as the archetype editor does), since the conifer and broadleaf are our
drawn glyphs at U+E010 and U+E011.

**Checked:** seven tests: the schema keeps each look and refuses the
shrub or a totem on a wall, a tree on a half cover, and an hp beside
either; the spawn makes the named archetypes, with the ids, cells and
teams the plain layout gets; the formatter round-trips every look
through the game's schema. Three plants, each restored byte-equal, were
each caught (`scratch/178/plants-178l.cjs`): the spawn ignoring a named
look, the formatter dropping it, the schema taking an hp beside a tree.
In the pane: the Look select lists the drawn conifer and broadleaf; a
conifer, a row of mixed trees (club, conifer, club by cell) and a shrub
exported as `{ "x": 3, "y": 8, "archetype": "tree_conifer" }` and
`{ "x": 1, "y": 6, "archetype": "shrub" }`; the HP box disabled with the
shrub picked; no console error. Not driven: loading a saved layout with
trees, since no shipped one has any (the load is two lines, typechecked).

### 178m — a neutral's colour, a totem's wood (2026-12-11)

**Step zero:** a totem's body took the hue of the status its aura gives
(`neutralAuraStatus` in `spriteColor.ts`), and the renderer gave it a
bloom of 0.35 by the same test. The healing totems' green was 0.112 from
your units' green to normal vision, under the 0.130 the five identity
hues keep.

**Built:** `color` on a neutral def, one of `stone`, `crackedStone`,
`wood` (`NEUTRAL_COLORS`), mapped to a palette entry by the sprite rule,
so a palette can move it; absent, a totem is wood and other scenery keeps
stone or cracked stone (`neutralColor`). No shipped def names one. A
totem takes no bloom, as all scenery: a brown that blooms reads toward
the camps' amber, and its ring and motes say it acts. `neutralAuraStatus`
and `TOTEM_BLOOM` had no other reader and are gone.

**The wood, by search** (`scratch/178/wood-search.ts`, `wood-search2.ts`):
the browns (Oklab hue 30° to 80°, chroma 0.04 or more), each held to the
contract each palette keeps for the five: 0.130 from each to normal
vision in the default, and in every simulated view in the colourblind
palette, as the hex and as the canvas draws it. None from lightness 0.40
to 0.72 passes; stone and cracked stone hold the middle of the warm
axis, and the binding pair is stone for a deuteranope in the colourblind
palette. 772 pass at 0.39 or darker; at 0.37 or lighter, the most margin
is `#583808` (0.149) and `#643004` (0.147). I took `#643004`, the
redder, a saddle brown that reads as wood; it is about 0.3 from the
camps' amber, the confusion I had named as the risk. The cost is
brightness: it is darker than stone. As the canvas draws it in the pane
(`bp=board-totems`), the `☥` is a warm brown on its dashed plate, clear
of the grey walls; the sprite's colour is `#643004` and its bloom 0.

**Checked:** the gate's new block holds the totem's hue, read through the
sprite rule, 0.130 from each of the five in both palettes, and its
control, the old green, fails the default's check against yours. The
colour rule is tested on a def map of its own (a named hue wins, a totem
defaults to wood, the rest to none) and the schema refuses an unknown
hue. Two plants, each restored byte-equal, were each caught: the wood
default removed, and wood set to cracked stone's hex.

### 178n — the Wellspring's own status; the rule unwired (2026-12-11)

**Built:** `wellwater` (`config/statuses.json`), rejuvenate's flat heal
of 1, its 4 s linger and its refresh, every 2 s instead of every 1 s; the
Wellspring's aura gives it, and Mend keeps rejuvenate. On the pip it
wears the heal's green, as blooming does, with `≈`; its ticks show and
sound as rejuvenate's. A re-applied status keeps its periodic cursor
(`mergeEffectInto`), so the aura's 1 s refresh doesn't hold the 2 s heal
back.

The rule unwired: `harness.ts`, `walker.ts` and the two parity pins
are as they were before 178i, byte for byte (`git show 146466c8~1`);
`totemRule.ts` and its tests stay, for a probe to call ahead of its
driver, as the totem probe does. In place of 178i's pin that an empty arm
still breaks a totem, a pin holds that an empty traffic registry is byte
identical to no arm on `ravine`, a board with eight totems. Its control:
with 178i's wired `harness.ts` put back, it fails.

**Checked:** two plants, each restored byte-equal, were each caught:
wellwater at rejuvenate's rate (`statuses.test.ts`), and the Wellspring
back on rejuvenate (`totems.test.ts`). The corpus: the five journals
that reach `fountain` diverged, and no other; re-recorded, the other 29
moved in the config stamp alone (`journalDelta`), and the replay is 0 of
34.

### 178o — the numbers and the play on the new layouts (2026-12-11)

**The probe's bar, written before its first run**
(`scratch/178/totem-probe.ts`, updated for the new layouts). The same
probe as 178j: seeds 1 to 40, the same five fights (brigands and
wolfpack at act 1 level 3, deserters and elementalTrio at act 2 level 6,
miscreants at act 3 level 9), four mercenaries and two archers, no
daemon; arms `none` (the layout's totems stripped), `none again`, `at
will` and `rule` (`decideTotemFocus` ahead of at will, in the probe
alone). On the user's four layouts: `forestShrine` (four Mend totems),
`fountain` (the Wellspring, now `wellwater`), `ravine` (eight frailty
totems) and `tavern` (none, so `none` arms only); and the three old
layouts, `none` arms only, as the proxy's reference. A layout's totems
are read together, since a layout places several.

The band in force (BALANCE, signed 2026-11-05): a normal fight costs 10 %
of the 40 pool, 4, each fight within ½× to 1½×, so 2 to 6; it is read on
act 1, and acts 2 and 3 wait for their rounds. 178j's bar took X3's 3 at
a pool of 20. So the bar is read on act 1's two fights, paired by seed,
and the five fights pooled are given beside it, as 178j gave them:

0. The instrument: `none again` replays `none` on every fight, and on
   a totem layout `at will` differs from `none` on at least 80 %.
1. The layout's weight, bare: `none`'s pool lost a fight on act 1, 2 to
   6, for each of the four. At 178j this proxy read 5.8 (desertFortress),
   5.0 (river) and 3.9 (junctionAmbush).
2. The totems' weight at will on act 1: `at will` − `none`, +0.32 to
   +2.0 (8 % to 50 % of the normal fight's 4: a feature that counts, not
   one that decides).
3. Breaking them first on act 1: `rule` − `at will` at most +0.32 (8 %
   of 4). The bots leave totems, so this is a read of the player's play,
   not of a bot's.
4. Under the rule, the first break from the battle's first tick, every
   fight: under 8 s for Mend and frailty, under 15 s for the Wellspring;
   the last break given beside it.

A miss is a finding for the stop, not a change made here.

**The run** (BALANCE, 2026-12-11, the user's four layouts): 2,800 fights
on the seven layouts, then three variants of frailty on ravine.

0. **The instrument holds:** `none again` replays `none` on 200 of 200
   on every layout, and every totem fight differs from its stripped
   twin. The old layouts' bare arms equal 178j's to the hundredth, so
   nothing from 178k to 178n moved a bare old board.
1. **Bare weight on act 1:** forestShrine 4.99, fountain 3.42 and
   ravine 4.54 lie inside 2 to 6. **Tavern misses**, 6.80, by 0.8: its
   brigands fight costs 10.28 (wolfpack 3.33). The old layouts read
   3.92 to 5.84 on the same proxy, and over all five fights tavern's
   8.24 lies among them (6.92 to 11.32). One roster, so a lean: 178k's
   smoke sample, 1 of 11 tavern waves won, is the same direction.
2. **The totems' weight at will on act 1:** fountain +0.74 ± 0.25
   inside (22 % of bare; `wellwater` measures as 178j's variant did,
   +1.21 over all five against +1.31 on river); forestShrine's four
   Mend totems +1.91 ± 0.32 inside, at the ceiling (38 %). **Ravine's
   eight frailty totems miss**, +3.60 ± 0.40 (79 % of bare).
3. **Breaking them first misses on all three**, by 20 to 33 a fight;
   every unit on a totem until it falls is ruinous on each board, for
   reasons of place. On forestShrine each totem sits inside a diamond of
   half cover two cells deep, so no melee unit can stand next to one,
   and a focus holds a unit at the ring taking hits
   (`updateFocusTarget`: a focus ignores every other hostile, and a
   unit approaches an unreachable neutral as far as it can); only the
   archers break it, and the four fell in one turn 15 times in 1,403. On
   fountain the Wellspring stands on an island inside the enemy's spawn,
   one cell in. On ravine the eight lie across the board, and frailty
   works on the units walking among them. The bots leave totems, so
   this reads the player's play, not a bot's.
4. **The first break:** ravine 6.2 s inside; forestShrine 10.7 s over 8
   (the archers alone), fountain 15.5 s just over 15.

**Ravine's variants** (BALANCE, the same entry), each applied to all
eight totems, with the rule's arm left out: radius 2 gives +2.41 ±
0.34, lingering 1 s +2.91 ± 0.42, and both +1.89 ± 0.34, inside the bar
at its ceiling. Ravine is the only layout with frailty totems, so
frailty's numbers move ravine alone today.

The stop puts these to the user: ravine's frailty, forestShrine's
rings, tavern's weight, with the batch reads and the play.

### The 178o stop, signed (2026-12-11)

The user's answers: (1) ravine's frailty "Agreed", radius 2 lingering
1 s, and they may tweak the layout once they have played it more; (2) on
forestShrine, "All of the shrine is supposed to be destructible. I just
forgot to set it. I fixed it, and added the trees!"; (3) tavern
"Agreed!", left, and read again at §180. The reads: "The reads look
good to me!", so 178c-post, 178d, 178e, 178l and 178m are ☑.

**Built:** frailty's aura at radius 2, with its `rangeCells`, which is
an engagement reach and inert on a totem; the status lasts 1 s. An aura
tops its status up every tick (`World.sustainStatus`), so a 1 s linger
can't lapse under a standing totem; it is how long frailty stays on a
unit that leaves. The user's edit to `config/layouts.json` is committed
as they saved it: forestShrine's half covers and walls at HP 25, and
trees on forestShrine, tavern and fountain. It passes the schema, the
route guard and the deadlock play-through. The frailty colour's comment
no longer says the totem wears it, since 178m made the body wood.

**Measured as shipped** (BALANCE, 2026-12-11, "as shipped"): ravine
+1.89 ± 0.34 on act 1, equal to the variant on every fight; forestShrine
+1.86 and fountain +1.09, both inside the bar with the user's trees;
tavern's act 1 7.09, still over the band's 6. Breaking forestShrine's
totems first still loses every fight: a focus on a totem holds a melee
unit at the ring, and it doesn't break the breakable cover in its way;
the ordered-rubble fallback skips a scenery target. A TODO row, not
built here.

**The corpus:** the 16 journals that reach ravine (5), forestShrine
(2), fountain (3) or tavern (6) diverged, and no other; re-recorded, the
other 18 moved in the config stamp alone, and the replay is 0 of 34.

**The hook's catch:** the chaos census moved on its five seeds:
`payToRemoveUnit` now changes a run there, so it leaves the driver's
blind side for the kinds that change the run. A reach gained, from the
changed layouts' fights; both lists are re-pinned.

### The §178 close (2026-12-11)

**What shipped:** a totem is scenery that carries an aura, read from the
player's side, in wood with no glow, on a breakable's dashed plate:
Mend (`⚕`, rejuvenate at radius 3), the Wellspring (`☥`, `wellwater`
board-wide, a heal every 2 s) and frailty (`☨`, defense −1 at radius 2,
lingering 1 s). A layout places them, and names its own trees and
shrub; the layout editor paints all three. The user's four layouts are
in every sector's pool, and the old layouts' totems are gone. The forest
board's windows carry the shrub. The bots leave totems; the rule stays
in `src/bot/totemRule.ts` for a probe. On 178o's probe each new layout's
totems weigh +1.09 to +1.89 a fight on act 1, inside the bar. Tavern's
act 1 bare weight, 7.09 against the band's 6, is read again at §180.
Left for later: bridges, roads and floors, the editor's symmetry and
brushes (both placed at the round's close), a focus that breaks
breakable cover in its way, and claiming a totem (TODO).

**The friction read.** §178 filed eight slips, no papercut and no
`distress`, all from this session (`16f99096`). Dispositions:

- 178a, a placeholder glyph picked without checking the shipped faces:
  left; `font-coverage.test.ts` caught it on the path, as it is there to.
- 178c.5, a bare `&` in a foreground call: left; a known trap, and
  `process/shell-and-windows.md` covers background processes.
- 178e, a ticked TODO row in the wrong form: left; `tests/docs.test.ts`
  caught it on the path.
- 178g, a pane read sampled during the start countdown: left;
  `process/browser-pane.md` names the countdown and how to park it.
- 178j, a bar written from a band remembered, X3's: **a candidate**,
  below.
- 178o, the probe's breaks counted per fight, not per turn: left; the
  two-seed smoke caught it before the run.
- 178o, the WORKLOG's run text anchored under the wrong section: fixed
  in `797f47c2` (both blocks moved, the file checked line for line
  against HEAD).

178a, 178e and 178j are three more of "acting before reading", ten
across §173 to §178. The first two cost a suite run each and were caught
by a guard on the path. 178j cost a caveat on every number at 178j's
stop and a rewritten bar at 178o, and no guard could see it. §177's line
in `process/oracles.md`, "Estimate before naming remedies", covers what a
bar names as remedies, not the numbers it measures against. The
candidate, one line beside it: **Quote a bar's reference from its home.**
A bar that measures against a band or a target cites it from the doc
that holds it, with the date it was signed, not from memory. The lean:
sign it, since a bar is written once and every number at the stop rests
on it. The 178o anchoring slip has no pair, listed and left.

*Answered 2026-12-11*: the user signed it ("That makes sense to me,
Claude!"). It is in `process/oracles.md`, "Probes and instruments", as
"Quote a bar's reference from its home".

**Sessions.** The kickoff (`ba1f7018`, 2026-12-07) came from the session
that started this one; 178a to 178o and the close are this session's,
through several compactions. Its report and the phase summary are in
retro/sessions.md.
