# Round 14 Spec — Neutrals

**Status: SIGNED 2026-12-04** ("Signing this cut for Round 14"), after
the user's read of the proposal (`archive/worklog-phase-174.md` §173), with C1, C2 and B3
settled and E1's measure changed at the user's word. The intent is the
user's, verbatim where it is theirs, from the census (Round 8.5, B-02),
the re-cut (§133), the forest's stop (145e) and this kickoff; what was
signed before the kickoff is listed with its date. The Open section is
what the round still has to settle, with the session's leans marked as
leans. The charter is [META-ROADMAP.md](META-ROADMAP.md) §"Round 14 —
Neutrals", amended at this sign (C1, C2, E1); the record is WORKLOG
§173; the plan is [ROADMAP.md](ROADMAP.md).

## Intent (the user's words)

**The neutral split** (2026-10-14, B-02's pre-registration, in
`archive/post-118-worklog.md` §120, "the eighth tranche"): the user is
inclined to run the split whatever the line count shows, and may sign it
as preferable even if it adds lines, "on the grounds that it might be
more readable (in the fuzzy, hard to define sense)", and asked for the
session's opinion now and along the way.

**Totems** (2026-10-26, the re-cut's third batch, `archive/post-118-worklog.md`
§133, 133c): "A totem with a healing aura", and "one with a global healing aura
keyed only to hostiles, which would lead to a fight where you have to
focus down the totems first". Then, at 133c:

> I'd honestly been imagining them as scenery units with an ability,
> since I'd been imagining them as something placed in the layout editor.
> Making them neutrals that don't move makes more sense, though we
> wouldn't want them counting as camps. I think this all ties into the
> neutral split.

So the split designs four kinds of unit, not three: the player's, the
enemy's, camp members, and scenery, inert or carrying an ability.

**Camp-aware `affects` and the aura healer** (2026-10-25, the re-cut's
first batch, 133c):
"a general toggle system to say if an aura affects allies, neutrals, and
hostiles", for "a second healer unit that works via aura, that affects
both allies and neutrals (until / unless you attack the camp, since it
then goes hostile). It's a way to make it harder for enemies to engage
camps." And of global reach (2026-10-26), composing with the flags: "the
same option for auras too."

**An area that leaves out its caster** (2026-10-25, the first batch): "I was
also thinking of reworking some units like banshees to work via
self-centered AoE, so we might need a way to specify AoE that ignores its
caster." The banshee's Wail is caster-anchored since Round 12.

**The forest's half cover** (2026-11-01, at 145e's stop): "eventually
think up a slightly more thematic replacement for the half cover".

**At the kickoff** (2026-12-04, the user's read of this draft): of the
intent above, "that's all what I was imagining! 👍"; of where totems
stand, "I was purely imagining totems as part of a layout. There are no
'totem fights,' per se."; and of who attacks them, that the round's
totems are the enemy's, for the player to focus: "Yes, purely
player-focused."

The camp level fork (from §72, deferred then to a board with data), the
camp-anchor revert (§122), the derive ceiling (171f) and the compactions'
read (172d) are the sessions' findings, each signed into the charter or
TODO with its date. The units' lines are the user's to write (151f, asked
2026-11-02).

## Signed before the kickoff

- The charter, scope, decision points, exit and release (133d tranche
  2a, 2026-10-26), standing as written at Round 13's close (172a, signed
  2026-12-03: "Signed! 😁"), what Round 13 added for it recorded there.
  The charter already settles three of a totem's properties: immobile,
  destructible, and not counted toward a battle's end.
- How the re-cut's rounds run (133d tranche 1): each round ends in an
  upload with something a player can meet; each seam ships with a
  headless test, its planted failure and a consumer in play; a round that
  changes combat closes with a board read as paired same-seed deltas
  against the round before, here §171's (the board at v11).
- B-02's pre-registration (2026-10-14, above), with the bar the session
  proposed then for when the trial is decided: the same behaviour by the
  corpus with the declared mapping; D2's third clause kept and its second
  set aside; one helper allowed; the sites shown before and after for the
  user's read; the cold-read probe as a second opinion, not a gate. The
  bar itself is this round's call (Open, A2).
- TODO's Round 14 rows, each with its signature: the forest's half cover
  (145e), the camp-anchor revert (§122), the derive ceiling with the
  closing board (placed at 172d), the units' lines (151f, carried at
  172d), and at the close, the compactions' read (172d).
- What Round 13 hands on: an aura's `radius` takes `'board'`, built and
  undrawn, with no shipped user; a camp's shaman mends every camp on the
  board, built so at §169, "Round 14 refining it" (spec tranche 2B);
  every new ability ships a `description`; a new draftable needs a
  prior-table row or a PENDING acknowledgment; snipers slow and heavy,
  for any ranged unit the round adds (§152).

## The code under the round

Read at `26f3a2d0`. Nothing under `src`, `config`, `tools` or `locales`
has changed since 172a's read at `0c667e4c`, so its counts stand with
their files (`archive/worklog-phase-172.md`, 172a). This kickoff read the
surfaces under them; `archive/worklog-phase-174.md` §173 holds the files and lines. In short:

- **The team.** `Team` is `'player' | 'enemy' | 'neutral'`. A neutral
  with a `campId` is a camp member and one without is scenery, asked
  through `isInertNeutral` or a `campId` test; `isActiveNeutral` is read
  by its test alone. 172a's drift counts at HEAD: a team tested against
  `'neutral'` on 29 lines, a `campId` against null on 18, the predicates
  called 21 times, one unit's team against another's on 15 lines,
  `affectsMatch` called 3 times. By area, a team or `campId` read is on
  134 lines in 17 files of `src/sim`, 46 in 3 of `src/run`, 17 in 4 of
  `src/render`, 9 in 4 of `src/ui`, 3 in 1 of `src/audio` and 20 in 4 of
  `src/bot` (matched, not read one by one). `team` is on every unit's
  wire form, so a new value is a World bump, as the charter says.
- **`affects` today.** `'enemies'` is every team but the caster's,
  neutrals included; `'allies'` the caster's own; `'all'` everyone. So a
  camp caster's allies are every neutral on the board, every camp and the
  scenery, which is how a camp's shaman mends every camp. Which units can
  be hit at all is `isCombatTargetable`'s call: a combatant, a camp
  member, or scenery with `hp` (rubble, a destructible wall), so an
  `'enemies'` blast breaks rubble. The heal and the steal skip scenery by
  op (172a). The word is read in 8 `src/sim` files and in the attack
  editor; no `src/run` file reads it, and a unit's abilities are saved by
  id. Shipped: nine areas on `'enemies'`, the Mending Rite on `'allies'`,
  and two auras (Inspire, Drive) on `'allies'`.
- **Hostility.** A camp holds the set of teams it fights; a team joins
  when one of its units damages a member, a neutral's blow marks nothing,
  and camp against camp is out. A camp hostile to one team is still
  passive to the other.
- **What a unit fights on its own.** A unit's own target scan
  (`hostileCandidate`) never admits scenery. An order (engage or focus)
  admits a destructible neutral, and rubble with `autoTarget` is chipped
  only when no hostile is reachable. So a totem built as scenery is hit by
  an order or an area alone. The enemy's only order in a fight is the
  setup-time camp pull (`enemyPullChance` 0.25), so it would never strike
  a player-side totem on purpose.
- **The battle's end** counts the player's and the enemy's units and
  nothing else; a decisive end waits while the winner has an uncleared
  hostile camp.
- **Scenery's body.** `spawnEnvironment` gives a neutral def's unit the
  neutral team, zero stats, no behaviours and no abilities, and the
  neutral def has no `abilities` key. The aura pass reads every living
  carrier's abilities and skips scenery only as a receiver, so an aura
  totem needs the def to carry abilities and the spawn to attach them,
  and nothing more; an active ability (a heal on a cooldown) needs
  behaviours, which scenery has never had.
- **Layouts.** Scenery is three fixed lists (`walls`, `halfCovers`,
  `rubble`), a coordinate with an optional `hp` or `size`, no archetype
  and no side. A spawn region serves `player`, `enemy` or `both`, so a
  side written on a layout names a place only where its regions are
  fixed. An encounter can name its layouts (`layouts`, a fit-filter
  intersected with the sector's pool); no shipped encounter does. A
  layout in a sector's pool can be rolled by any fight that fits it.
- **The aura's status.** A sustained status keeps its tick cadence
  (`sustainStatus`). `rejuvenate` heals 1 a second for 4 s, unscaled.
  The renderer draws no ring and no pulse for a `'board'` aura
  (`BattleRenderer.ts:503`).
- **An area and its caster.** `'enemies'` already leaves the caster
  out; `'allies'` and `'all'` take it in, and an ally aura covers its own
  carrier. No shipped caster-anchored area uses either (the Wail, Repulse
  and the whirlwind are `'enemies'`).
- **Camps.** Eight camps, each member's level fixed at 1 or 2, with no
  act or Escalation input. The four authored layouts with camp sites are
  in all three sectors' pools; a procedural board draws its camps by
  theme, and each sector has its own (act 1's forest draws the beasts),
  so procedural camps already differ by act and authored ones do not. The
  camp probe's columns (`campsSpawned`, `campKillsPlayer`,
  `campKillsEnemy`) are in the fuzz summary.

## Open

The calls, with the session's leans; `archive/worklog-phase-174.md` §173 holds the reasons. The
design calls (A to E) are put at the design phase in tranches, as Round
13's were; they are here so the spec can be argued with now.

**Signed at 174a (2026-12-04)**, each as leaned below except: A1's
helpers as the code wants them, not one; B1 a list of four names,
`hostiles`, `neutrals`, `allies` and `self`, each `'allies'` and `'all'`
given `self`; B5 built as that name, which Inspire and Drive drop at
§177 with their carriers' base stats raised by the aura's amount; B6
cut; D2 the aura heals itself; on a `both` layout a totem's place is the
layout's. The arms and reasons: `archive/worklog-phase-174.md` §174.

### Tranche 1 (this kickoff), signed 2026-12-04

1. **This spec**, hardened: the intent as the user means it, and
   anything missing, wrong or out of scope. Tranche 2, the phases and
   their order, follows this spec's sign. At the sign, the charter's
   totem bullet ("its side set where it is placed"), its release line
   ("totem fights") and its camp bullet's read are amended to C1, C2
   and E1.

### Tranche 2 (this kickoff), signed 2026-12-04

"Signing it all, Claude! 😁": §174 to §181 as eight phases, in the order
and with the reads `archive/worklog-phase-174.md` §173 gives; the balance audit placed in Round
15, after the split's proof (TODO, Round 15); and, of the call named
with them, the bots' totem rule: a scripted rule that focuses the
enemy's totems first, so the closing board reads a totem layout as a
player meets it (C5).

### A. The split, a trial

1. *Its shape.* Lean: `Team` takes four values, `'player' | 'enemy' |
   'camp' | 'scenery'`, with `campId` kept to say which camp; both
   predicates go. The other arm keeps `'neutral'` and adds a `kind`. The
   four values let each site ask its question in one comparison, and the
   charter's save line already reads the split this way.
2. *The bar, written before.* Lean: the one proposed at B-02 (Signed
   before, above): byte-identical by the journal corpus and the fuzz
   under the declared mapping (`'neutral'` with a `campId` to `'camp'`,
   without one to `'scenery'`), with a failing control; no parameter that
   only tells the halves apart (D2's third); lines free to grow (D2's
   second set aside, the user's pre-registration); the predicates' removal
   as the thing a reader no longer has to know (D2's fourth); one helper
   for the sites where a camp and the scenery stand together today; every
   site shown before and after for the user's read; the cold-read probe
   beside it, not gating.
3. *Behaviour stays out of the trial.* Lean: where a camp member treats
   scenery as its own side today (seven sites at 122f), the trial keeps
   it through the helper, and the `affects` work changes it on purpose,
   with its own tests. So a reverted split takes no behaviour with it.
4. *If the split is reverted,* a totem is a neutral with no `campId`
   whose aura reads it as the enemy's; nothing in its design (C) needs
   the split.

### B. `affects` as flags

1. *The shape.* Lean: three flags, allies, neutrals and hostiles, in
   place of the three words, every shipped ability migrated in the same
   commit and the words dropped (`'enemies'` is hostiles and neutrals,
   `'allies'` allies, `'all'` all three), the attack editor with them.
   Since no save holds an `affects`, the migration needs no save mapping
   (predicted; checked at the cut, which reads the status's saved form).
2. *Who is who, for a combatant caster.* Lean: allies its own team;
   hostiles the other team and each camp hostile to the caster's team;
   neutrals each camp that isn't. Destructible scenery is admitted by
   neutrals, so a grenade still breaks rubble; the heal and the aura skip
   scenery as they do today.
3. *For a camp caster.* **Signed by the user (2026-12-04): "signing the
   new camp recommendation"**, revised at the user's question (WORKLOG
   §173): the camps are one side to each other, as the code has them
   today: allies every camp member on the board; hostiles the teams its
   camp fights; neutrals the teams it doesn't. Camps never fight each
   other, so this is the reading the sim already acts on, and with it
   the old words map onto the flags exactly, so the flags change nothing
   in play until an ability uses a new pair (the aura healer's). The arm
   first leaned, each camp its own side, would narrow the Frost Coven's
   Mending Rite to its own camp and turn a camp's hex, ice storm or Wail
   onto a second camp on the same board.
4. *For a totem:* as for a combatant caster, with the enemy's team as
   its own.
5. *An area that leaves out its caster* (N3). Lean: built with a
   consumer, as an opt-out on the area or aura. Its natural consumer this
   round is the aura healer (does its aura heal itself?); the banshee's
   rework is the other.
6. *The camp-anchor revert* (C21): kept or cut, read beside the flags; a
   lean comes with that read.

### C. Totems

1. *What attacks one.* **Settled by the user (2026-12-04):** the round's
   totems are the enemy's, hit by an order or an area alone, as the walls
   are, so focusing them down is the player's choice.
2. *Where it stands.* **Settled by the user (2026-12-04):** a totem is
   part of a layout, placed in the layout editor, and any fight that
   rolls the layout meets it; there are no totem fights and no
   fit-filter. Left for the design phase: a layout whose spawn regions
   serve `both` sides can seat the enemy at either end, so a radius
   totem stands by the enemy on some fights and by the player on others.
   The arms: that is fine (the totem is the layout's, like a wall), or a
   totem layout fixes its regions.
3. *Its ability.* Lean: an aura only (the healing totem's `rejuvenate` in
   a radius; the global one at `'board'`), the neutral def taking
   abilities and the spawn attaching them. An active ability on scenery
   needs behaviours and a proposer that reads a scenery caster.
4. *Its look:* the glyph, and the board aura's look, which nothing draws
   today. Taste stops.
5. *The bots.* **Signed with the phases (2026-12-04):** a scripted rule
   that orders the player's units onto the enemy's totems first, built
   with the totems (§178), since no bot orders anything at scenery today.

### D. The aura healer

1. *The unit.* Lean: a player draftable (rarity by the protocol, a
   prior-table row), carrying an aura that sustains `rejuvenate` on allies
   and neutrals. Under B2, a camp the enemy has struck but the player has
   not is still neutral to the player's healer, which is the user's
   "harder for enemies to engage camps". Its name, glyph, numbers and
   act, by taste and the board.
2. *Whether its aura heals itself* (B5).

### E. Camps by level

1. *The read first.* **Signed by the user (2026-12-04)**, after the
   user's reply that a camp's cost today is mostly the attention it pulls
   from the enemy ("While your units are engaged, the enemy has several
   seconds to effectively flank and deal damage"), not the damage it
   deals: how long a camp ties a squad up, by act. A squad typical of
   each act's roster, alone against each camp, timed to the clear, with
   its HP lost beside it; act 1 the reference, the bar written at the
   phase's cut. The user's playtest, with a dev dial for the level, is
   the second instrument. Forced hostility (`campsStartHostile`) is set
   aside, since it measures camps that fight a team all battle, not a
   raid the player chooses. If neither instrument shows a deficit, no
   mechanism, and the release line "camps by level" goes back to the
   user.
2. *If a deficit shows.* Lean: a level offset per sector, added to each
   camp member's level at spawn: one number an act, no new draw. The
   charter's arms: per-act variants (camp pairs and per-sector camp
   lists), or a camp-side level budget on the wave resolver's vocabulary
   (the lean recorded at §72), which draws on the camps' stream.
3. *Amended at the user's word (2026-12-12), after 179c's read.* "The
   original idea was that they were a risk reward tradeoff, fight more
   enemies, fight the main encounter weakened, and in exchange get more
   loot. They were also supposed to be an incentive to explore more of the
   map. But this indicates instead that... They're really more of a DPS
   check." Signed: a camp pays once a fight and stays dead; press on, a
   choice each turn once the enemy has fallen; sizes and prizes to match,
   which replaces the rule that camps pay bits and packets alone. Pressing
   on can end a run; the bots withdraw (ROADMAP §179).

### Later, at their phases

- *The forest's half cover:* its glyph, a taste stop; it needs no rule
  and moves no stream, so it can land early.
- *The closing board:* the derive ceiling's like-with-like run named as a
  step (TODO); paired same-seed deltas against §171's board.
- *The release,* `0.7.0`: totems on layouts, the aura healer, camps as
  a wager (E3). *The save:* a World bump and a Run bump (179d, 179f).
- *The units' lines* (151f), when the user writes them.
- *At the close:* the compactions' read (TODO, "At the round's close").
