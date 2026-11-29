# WORKLOG — Round 13 (The unit kit)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 13's phases so far:
[archive/worklog-phase-165.md](archive/worklog-phase-165.md) (the
kickoff, §164, and the design, §165). Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 166 — `extends`, the checklist and the mercenary's reskins

The phase's inputs, by pointer: the design signed at 165a, the spec's
tranche 2B ([round-13-spec.md](round-13-spec.md)), fork 16 (`extends`)
and fork 17 (the soldier and the conscript); 163a's recount of the
places a new archetype is registered (`archive/worklog-phase-163.md`);
§164's audit of `extends`'s surfaces (`archive/worklog-phase-165.md`);
TODO's Round 13 rows for `knownAbilityIds` and the redraw-fisher file.

### The kickoff's audit, and the cut put to the user (2026-11-28)

Read at `32cd6509`; nothing under `src`, `config`, `tools` or `tests`
has changed since §164's read.

- *The merge's one site* is `UnitDefsSchema.parse(unitsJson)`
  (`src/config/units.ts:237`); the combatant schema is not strict, so an
  `extends` key is dropped unread today. The raw readers: the config hash
  (`src/config/configHash.ts`, the file as it is, which is right), and
  `tests/fuzz/empowerPolicy.test.ts:151-155`, which skips a record with
  no `abilities`.
- *The editors:* the archetype editor's working set is a clone of the
  parsed catalog (`tools/archetype-editor/editor.ts:104`), its list of
  abilities `knownAbilityIds()` (`:82`, the function's one reader,
  `src/sim/abilities/registry.ts:125`); the blacklist editor toggles the
  parsed catalog (`tools/blacklist-editor/draftable.ts`). Both emit
  through `formatArchetypesJson` (`tools/archetype-editor/format.ts`),
  and each has a round-trip test against the committed file
  (`tests/tools/archetype-editor.test.ts`,
  `tests/tools/blacklist-editor.test.ts`).
- *The checklist, each place and what fails when a newcomer misses it.*
  163a's ten that every newcomer touched: the unit's record; a draftable's
  price (`assertPriceRefs` at boot, `src/config/prices.ts:92-96`); both
  per-archetype records in `config/fuzz-strategies.json` and the
  fixtures' vectors (`tests/strategy-fixtures.test.ts`, exhaustive over
  the archetypes, gotcha #124); a new glyph (`tests/font-coverage.test.ts`);
  the unit's and its new abilities' locale lines (`tests/i18n-en-extract.test.ts`,
  no MISSING address); a new ability's registry id (the coverage check at
  load, `registry.ts:97-115`); a draftable's prior-table row or PENDING
  (`tests/prior-table-coverage.test.ts`); DESIGN's roster line (nothing).
  The two conditional: a new ability's fx (`src/render/fxRegistry.test.ts`,
  every ability authors fx or is listed) and the sweep report's inactive
  list, a pinned string in catalog order (`tests/fuzz/sweepReport.test.ts:52`).
  The three none met: `Recruitment.test`'s EXCLUDED (its count against
  the draftable pool, `src/run/Recruitment.test.ts:62-67`, so a new
  enemy-only unit fails it); `REQUIRED_UNIT_IDS`, for an id game code
  names by literal, none of this round's; the redraw-fisher file, deleted
  here. So of fourteen places, twelve fail a newcomer that misses them
  today, `REQUIRED_UNIT_IDS` is a rule for code and not a newcomer's
  place, and DESIGN's roster is the one that needs a test.
- *DESIGN's roster,* probed (`scratch/166/names-in-design.mjs`, with a
  planted name it must report): of 33 combatants, the luminant, the
  stormcaller and the prodigy are never named in DESIGN.md. A test that
  every combatant is named there fails on those three until each has its
  line.
- *The redraw-fisher file* is imported by the config hash
  (`configHash.ts:36`), so deleting it moves every journal's config hash
  and nothing else: the corpus re-recorded, hashes only.
- *The power table:* `src/config/units.test.ts:356-362` pins every
  combatant's power to its rarity (1/1/2/3) and refuses a power of 0, so
  the conscript's power 0 (signed at 165a) amends both pins with a named
  exception.
- *The soldier's fights:* act 2 is `the-start` (`config/sector-map.json`).
  Its mercenaries fight in the Artillery Company and the Adventurer with
  Guards, which act 3 also draws, and in the Warband Vanguard and the
  Generalissimo's fight, act 2's alone (`config/sectors.json`,
  `config/encounters.json`, read by a script). The soldier is the
  mercenary's record under another name, so a fight with soldiers for
  mercenaries should play move for move as before: the step's oracle.
- *Glyphs:* the soldiery wear the epaulettes (160a: the officer, the
  grenadier, the cavalier); `S` is free, `s` is the shaman's, `m` the
  mage's, `c` the catapult's and `C` the corrupter's. The atlas has 128
  cells and uses under 50.
- *The conscript's price:* the mercenary's base is 25, a common's
  multiplier 1 (`config/prices.json`).

**The cut.**

- **166a — the merge** (`none`). `extends` resolved before the parse: a
  child's stat blocks merged stat by stat over its parent's, every other
  key replaced, its own `name` required; refused at parse for an unknown
  parent, a parent that is itself a child, and a neutral on either side,
  each with its planted case; the merge exported for the editors and the
  tests; `empowerPolicy.test` reading the merged catalog. Its proof: the
  parsed catalog deep-equal before and after on today's file, which holds
  no child, and a planted child that must equal its parent but where it
  says otherwise. Commit: `src/config/units.ts`, its test, the fuzz
  test. Predicts: no snapshot, no RNG stream; the smoke fires
  (`src/config` staged) and replays unchanged; the corpus unchanged, the
  config untouched.
- **166b — the editors** (`batch`). The archetype editor works on the
  raw records and previews the merged one: an inherited field shown in
  its parent's value and marked as inherited, an edit written as the
  child's own key, a clear returning it to the parent; the blacklist
  editor's toggle written on the raw record; the formatter writing a
  child's `extends` and its own keys alone; `knownAbilityIds` deleted,
  the editor's list read off the catalog (U6). Both round-trip tests gain
  a planted child. Commit: `tools/`, the registry, the two tests.
  Predicts: no snapshot; the smoke fires (`src/sim` staged) and replays
  unchanged. Read at 166g's stop, once the soldier exists: open the
  archetype editor on the soldier, see the mercenary's fields marked
  inherited, change one and save; wrong is a file diff with more than
  that key.
- **166c — the checklist** (`none`). ARCHITECTURE's "Where to add
  things" gains "A new archetype": the fourteen places above, each with
  the test that fails when it is missed; a docs test that every
  combatant is named in DESIGN.md, with a planted control, and lines for
  the luminant, the stormcaller and the prodigy from their configs; the
  redraw-fisher file and its import deleted, TODO's row closed. Commit:
  ARCHITECTURE, DESIGN, the test, the config hash, the file. Predicts: no
  snapshot; the smoke fires (`config/` staged); the corpus's config
  hashes move and nothing else, re-recorded by hand.
- **166d — the glyphs** (`stop`). The soldier's and the conscript's
  candidates in the sampler beside the glyphs they could be taken for,
  the epaulettes among them (`S`, and `M` with the epaulettes, a
  mercenary in uniform, for the soldier; for the conscript, letters and
  epaulettes the step draws). Commit: the WORKLOG entry; a trial face
  under `scratch/166d/`. Predicts: docs only.
- **166e — the soldier** (`batch`). `extends: "mercenary"`, `Soldier`,
  the glyph signed at 166d, not draftable; in place of the mercenary in
  the Warband Vanguard and the Generalissimo's fight; his locale line;
  EXCLUDED's count. Its check: the Warband Vanguard fought with soldiers
  plays move for move as with mercenaries, every event equal but the
  archetype's id, with a plant (one stat overridden on the soldier must
  diverge). Commit: `config/units.json`, `config/encounters.json`, the
  locale, the tests. Predicts: no snapshot, no RNG stream; the smoke
  fires; the corpus's config hashes move, and its act-2 outcomes stay
  equal but for the id. Read: `?firstNode=elite` or the forced Warband
  Vanguard (its URL at the step): red `Soldier`s where mercenaries
  marched; wrong is a soldier that fights differently or a card that
  says Mercenary.
- **166f — the conscript** (`batch`). `extends: "mercenary"`,
  `Conscript`, a weaker body than the mercenary's (the numbers proposed
  at the step), power 0, a draftable common at the mercenary's price or
  under it (proposed at the step); the power table's two pins given the
  exception; his price, PENDING prior row, fuzz records at 0, locale
  line. Commit: the configs, the tests, the locale. Predicts: no
  snapshot (a new id moves no shape); no RNG stream, but the common pool
  grows, so the recruit offers move and the corpus moves. Read: a
  roster string with conscripts (at the step): his card says power 0,
  his fall costs the pool nothing; wrong is a fall that charges it.
- **166g — the play** (`stop`). Both reskins in play, the conscript's
  appeal read, 166b's editor read; a finding lands as a `-post`.

**The counts this phase re-records:** the checklist's fourteen places
(derived above: 163a's ten, the two conditional and two of the three
none met, the redraw-fisher file deleted). §166's exit: the merge proven
byte-identical with its planted child; both editors round-tripping a
child; the checklist with a test for every newcomer's place; the soldier
and the conscript in play.

### The cut signed (2026-11-28)

**Signed** (the user: "Signing the cut and its reads! 😁"): 166a to 166g
with their reads. The cut is in the ROADMAP; the stretch runs 166a, 166b
and 166c, then 166d's glyph stop.

### 166a — the merge (2026-11-28)

`resolveExtends` runs on the raw catalog before the parse, as fork 16
signed. One addition inside that intent: a child may give only keys the
combatant schema knows, since the schema is not strict and a misspelt
key (`basestats`) would otherwise be dropped unread; a child is what
differs, so an unknown key is a typo.

**The proof.** The parsed catalog written out whole by
`scratch/166a/dump-catalog.ts` at `d468f8c5` with the tree clean
(`before.json`, 43 records), and again with the merge in place
(`after.json`): byte-identical (`cmp`). The control, planted in the
merge's pass-through and put back from a copy taken just before it (no
dev server was listening on 5173 to 5175): every record carrying a
`rarity` passed through as `common`. Its dump differed on 16 lines, the
`rarity` of the 16 combatants that are not common, and the dump after
the restore was byte-identical again. In the suite,
`src/config/extends.test.ts` pins the merge on literal records: stat
blocks merged by stat, every other key replaced (the kit not appended),
a record without `extends` passed through as the same object in the
input's key order, the parent untouched and sharing nothing; and six
refusals, each a planted bad input (an unknown parent, a chained parent,
a neutral parent, no name of its own, an unknown key, an `extends` that
is not an id). `tests/fuzz/empowerPolicy.test.ts` reads a child's kit
from its parent in the raw file, not through the merge, so it stays
independent of the code it checks; no child exists yet, so that change
is inert until the soldier.

**Checks:** the two units test files 71 of 71, the empower test 16 of 16
(the fuzz config), typecheck clean; the hook's run is the commit's.
The hook at `faa88c8d`: 4111 tests in 292 files, 588 in the smoke's 60,
the jobs parity 1 of 1.

### 166b — the editors (2026-11-28)

Built as the cut has it. `tools/archetype-editor/working.ts` holds the
working set both editors share: a child as the file holds it, its own
keys alone, every other record parsed as before; the merged view, one
child at a time, so a child that cannot resolve mid-edit is reported and
the rest still show; `toChild`, which keeps only what differs from a
parent; `canParent`. The formatter writes a child as its parent, its
name, the keys it gives in the combatant arm's order, and the stats it
gives. The archetype editor reads the merged view and writes through
`setField` and `setStat`, marks a child's inherited blocks muted and its
own with a reset (↺), and gains "Reskin of", a select that makes a unit
a child of another, keeping only what differs, or makes a child whole;
a unit others extend cannot become a child, one level only. The
blacklist editor's rows and pools read the merged view, and a child's
toggle is its own key only while it differs from its parent's.
`knownAbilityIds` is deleted, the editor's ability list read off the
catalog, in `config/abilities.json`'s order (U6).

**Checks.** `tests/tools/archetype-editor.test.ts`: the verbatim and
round-trip pins moved onto the working set; a planted child written as
its own keys and read back whole; the control, the merged view
formatted as a save did before, writes it whole and differs; `toChild`
over every combatant made a child of the mercenary, each resolving back
to itself; a child that cannot resolve reported while the rest show.
`tests/tools/blacklist-editor.test.ts`: the pins on the working set and
its view, and a planted child's toggle writing its own key and dropping
it on the undo, the file as before. 15 of 15; typecheck clean. In the
Browser pane (`dev-preview`, 5191), the archetype editor loaded with 43
tabs, 24 resets (seven fields, nine base stats, eight growth rates) and
no console error. Made a child of the mercenary, the bandit's block in
the export held its glyph, its club, its draft flag, its strength and six
growth rates, ten blocks marked its own and fourteen muted. A reset on
its strength returned it to 3, the mercenary's, and dropped its stat
block; the mercenary's select was disabled while the bandit extended it;
made whole, the bandit's record was written out in full. Revert restored
the export, and nothing was saved: `config/units.json` unchanged. The
blacklist editor loaded with 33 rows, 13 excluded, valid. The read is
the user's, at 166g, on the soldier.

### The hand-off after 166b (2026-11-28)

The session (`40b44d9b`) ends at the hand-off trigger, at `0020af47`.

**Done:** Round 13's kickoff (§164), the spec and eight phases signed;
the design (§165) signed in two tranches and closed, pushed at
`32cd6509`; §166's cut signed; 166a, the merge, byte-identical with its
control; 166b, the editors, built. Commits after the push, not pushed:
`d468f8c5`, `faa88c8d`, `0020af47` and this one.

**Open:** 166b's read, the user's at 166g, on the soldier (◐). No call
waits on the user and no step is half-built. Next: 166c, then 166d's
glyph stop.

**For 166c and after, not named elsewhere:**

- `scratch/166/names-in-design.mjs` lists the combatants DESIGN.md never
  names (the luminant, the stormcaller, the prodigy) with a planted
  control; 166c's docs test re-derives the same from the files.
- Deleting `config/redraw-level-fisher.json` needs its import and its
  row taken out of `src/config/configHash.ts` (lines 41 and 75, and its name in the header at 11, at
  `0020af47`), and moves every journal's config hash and nothing else:
  the corpus re-recorded by hand (`npm run corpus`), hashes only.
- `scratch/166a/dump-catalog.ts` writes the parsed catalog whole
  (`npx tsx scratch/166a/dump-catalog.ts <out.json>`); `before.json`
  beside it is the catalog at `d468f8c5`. 166e's soldier changes it on
  purpose.
- 166f's power 0 meets two pins in `src/config/units.test.ts:356-362`
  (power by rarity, and no power of 0).
- `scratch/165a/` holds the self-heal probe and its vitest config
  (`npx vitest run --config scratch/165a/vitest.probe.config.ts
  --silent=false`), named in TODO's self-arm row.

### 166c — the checklist (2026-11-28)

**Step zero.** The cut's list came from reading, so it was planted:
`scratch/166c/plant-newcomer.mjs` joins a made-up unit everywhere but one
place in a detached worktree and lists what fails on `npm test` and the
smoke. Three kinds, each joined everywhere and run whole, are the
controls, 0 failures in each: a draftable with a new ability and the same
body out of the draft (4117 tests at `b72e0700`), and a child of the
mercenary (4119, with the two new docs tests and the Sword's wielders
joined); 588 on the smoke each time. Sixteen of the table's eighteen rows
were then left out one at a time, on the checklist's own test files: each
failed the test its row names, and DESIGN's line at `b72e0700` failed
nothing, the gap the step closes. The record's own row and
`REQUIRED_UNIT_IDS` were read, not planted. It found four things the cut
did not have:

- *Four more rows.* The cut's fourteen became eighteen: the roster table's
  coverage apart from the prior table's, an ability's `description`
  (151e's test), the count of abilities with a minimum range
  (`src/ui/abilityDetail.test.ts`), and the Sword's wielders
  (`tests/tools/stat-sheet.test.ts`), which both reskins meet, since a
  child of the mercenary carries his Sword.
- *The docs test as the cut had it would have passed the soldier.*
  DESIGN already says "Soldier", for the starting character, so a search
  of the whole file finds the name. The test reads "Battle mechanics"
  alone, where the units are described; of this round's four names
  (soldier, conscript, commissar, vampire) none stands there today. The
  mercenary was named only in the glyph list, so he gained his name there
  with the three lines the cut lists. It is a floor: a name used in
  passing satisfies it.
- *A raw reader the two audits missed.* `tests/tools/stat-sheet.test.ts`
  keeps a raw record with `baseStats`, so a child without one is skipped
  and a child with a stat or two of its own (the conscript) stops the file
  loading (`u.abilities` undefined, shown by the planted child). It reads a
  child whole from the raw file now, its own commit; the control, that
  merge without the child's own stats, fails three of its tests on the
  planted child.
- *Two units on one glyph fail nothing* (the whole suite and the smoke,
  a planted draftable on the mercenary's `M`). The archetype editor names
  a shared glyph; no test does. Listed at the stop, not built: a new guard
  is the user's call. No two combatants share one today.

**Built.** ARCHITECTURE's "A new archetype", under "Where to add things",
a table of the eighteen; the docs test with its planted control; DESIGN's
paragraph on the stormcaller, the luminant and the prodigy from their
configs; `src/config/units.ts`'s header, which said a newcomer is data
only, points at the table; `config/redraw-level-fisher.json` deleted with
its import and its row, and the fuzz CLI's example of it.

**Checks.** The docs test against HEAD's DESIGN names the mercenary, the
luminant, the stormcaller and the prodigy, and passes on the new one. The
fisher file refused before its deletion, as TODO's row says (`--redraw=` on
it throws in `parseRedrawPolicy`). The corpus: 0 of 34 differ before and
after the deletion; re-recorded, the 34 journals differ from HEAD's by the
config hash alone (`54319cd5` to `167cd88a`,
`scratch/166c/corpus-hash-only.mjs`, its control a moved `ms`, caught) and
the baseline not at all. Typecheck clean.

### 166d — the glyphs, put (2026-11-28)

Two pages of the sampler, each unit's candidates first and then the
shipped glyphs they could be taken for:
`?bp=board-open15_pose-sampler&glyphFace=/scratch/166d/trial.otf&glyphs=S,U+E040,U+E041,U+E045,M,s,U+E021`
(the soldier) and
`?bp=board-open15_pose-sampler&glyphFace=/scratch/166d/trial.otf&glyphs=d,p,t,i,U+E042,U+E046,b,P,f,c,U+E022`
(the conscript). `scratch/166d/build.ts` composes `trial.otf` with the
production builder from the shipped table and radicals plus seven trial
rows (U+E040 to U+E046). Both pages drew in the pane, every candidate; the
board-size read is the user's.

Two signed rules bear on it: a drawn glyph's letter is its unit's initial
(§144, kept at 161a), and the epaulettes are for officers and elite
troops, the line infantry and hired swords plain (160a).

**The soldier:** `S` (the lean), his initial, free, told from the
shaman's `s` by its case as `M` is from `m`, and plain as the line
infantry are; the epauletted `S` (U+E041), clear at every size but an
elite's mark on a line soldier; the epauletted `M` (U+E040), the
mercenary in uniform, which is not his initial, and whose letter is too
wide for the radical: in the pane, at 18 and 30 px, the epaulettes run
into it.

**The conscript:** his initial is the catapult's `c` and the corrupter's
`C`, so plain means another letter, as the reaver's `V`, the
stormcaller's `z`, the rioter's `f` and the telekinetic's `k` are.
`d` (the lean), for draftee, the mirror of the banshee's `b`, an enemy
only; `p`, for private, the prodigy's `P` in the other case and the puma's
eared `p` without its ears; `t`, from the name, in shape nearest the
rioter's `f`, a common the player drafts; `i`, for infantry, a stick of a
man, the thinnest mark on the board, beside the ice mage's `I`. The epauletted
`c` (U+E042) keeps the initial but says elite of the opposite, and is
told from the cavalier's only by its size.

**A radical for the line,** drawn in case the user wants the initial kept
(the cut's "epaulettes the step draws" read widely): the enlisted man's
stripe, a chevron point down at each corner (U+E045 on `S`, U+E046 on
`c`), which in the pane reads apart from the ears and the epaulettes at 120 px
and blurs at 18. The epaulette without its fringe (U+E043, U+E044) was drawn
too and left off the pages: it reads as a pair of accents, as 160a's
sloping board did.

### 166d — signed (2026-11-28)

**Signed** ("Agreed on all three leans, Claude! 😁"): the plain `S` for
the soldier, `d` for the conscript, and no test that refuses two units on
one glyph.

### 166e — the soldier (2026-11-28)

**Built.** `soldier` in `config/units.json`, after the cavalier: `extends:
"mercenary"`, Soldier, `S`, out of the draft. He stands where the
mercenary stood in the Warband Vanguard's wave and in the Generalissimo's
first and last stages, and the Vanguard's line reads "seasoned soldiers"
in place of "seasoned mercenaries", since its mercenaries are gone (the
line is the user's prose; flagged at the stop). The places by the
checklist: both fuzz records and the five vectors, the locale lines,
EXCLUDED, the Sword's wielders, DESIGN. The docs test failed until DESIGN
named him, its first newcomer. `src/config/reskins.test.ts` pins him: the
parsed record equal to the mercenary's but for name, glyph and draft flag,
and the two fights' entries read from the raw file, a fight that keeps its
mercenaries the control.

**The oracle** (`scratch/166e/fights.ts`). Forty runs recorded at
`5d340018` with mercenaries, twenty of the forced Warband Vanguard and
twenty of the forced Generalissimo, held orders among them, and replayed
on the new tree with `archetype: soldier` taken back to `mercenary` and
`glyph: S` to `M`: every event of the 275 battles equal (658,266 events)
and every end snapshot. On the old tree the recording matches itself. What
was fielded, by the encounters themselves: 294 and 272 mercenaries before,
294 and 272 soldiers after, every other archetype's count the same. The
plant, a soldier of strength 4 in a worktree: 40 of 40 differ. A first run
of the check reported 39 differing; it compared the end snapshots without
the mapping, and every differing line of the events was the id alone.

**The corpus.** Two of 34 field soldiers (40 bodies) and differ unmapped;
mapped, 0 of 34 in events and in end snapshots
(`scratch/166e/corpus-mapped.ts`; the planted strength diverges it).
Re-recorded: the config hash in each, and in those two the end's hash and
the baseline's digests, nothing else.

**In the pane:** the forced Vanguard fields red `S`s on the board and the
cards, and a card's tooltip says Soldier.

**Read** (`batch`, at 166g):
`?seed=1&character=soldier&act=2&hops=2&firstNode=elite&encounter=warband-vanguard&roster=mercenary:6,mercenary:6,ronin:6,archer:6,archer:6,healer:6`.
Red `S`s where mercenaries marched; wrong is a soldier that fights
differently or a card that says Mercenary.

### 166f — the conscript (2026-11-28)

**Step zero.** 165a read every reader of power and each takes a 0; a
search of `src` finds no division by it. The premise neither the spec nor
165a tested is what power 0 does to a run, so it was measured before the
numbers were picked (BALANCE 2026-11-28, "the conscript at power 0"):
**power 0 carries him and his body barely does.** Ten conscripts in act 2
reach the boss in 16 to 19 of 20 runs whatever their stats, where ten
mercenaries reach it in 2; a skirmish in which all six fall costs no
morale and takes five off the enemy's (seen in the pane). Drafted into the
Soldier's company, eight at strength 2 beat eight mercenaries by about 1.7
hops and eight at a ghoul's body draw level. The reach is the rule's, not
the bot's: casualties are the only charge a decisive turn makes, so a hand
that weighs nothing cannot lose one. It is within the signed call (power
0, his fall costing the pool nothing) and changes how the number should be
read, so it goes to 166g with the arms.

**Built on a lean:** constitution 18, strength 2, defense 1 (the
mercenary's 22, 3, 2), power 0, the kit and growth inherited, common,
price 20 (the mercenary's 25). "A bit weaker" is the user's word, and the
literal reading is strength 2 alone, which wins 13 to 14 % of 5 v 5s
against mercenaries; the lean is under it (1 to 6 %), since power 0 is
worth so much.

**Joined** by the checklist: the fuzz records and five vectors, the
locale, his price, PENDING in the prior and roster tables, the Sword's
wielders, DESIGN. The power table's two pins name him as their one
exception, checked to be one his rarity would weigh otherwise; a World
test books a fallen conscript at 0 as a body, not a summon;
`src/config/reskins.test.ts` pins him (the parent's kit and growth, no
stat above the parent's, only what differs given, at or under the
mercenary's price).

**The corpus.** Predicted to move by the recruit offers: 24 of 34 differ,
and with him out of the draft 0 of 34, so the 24 are the draft's.
Re-recorded: 21 of 21 command kinds still change a run, its test 40 of 40.

**In the pane:** his card reads POW 0 and level 4 cards of 5 to 7 damage;
the pre-turn screen reads "at risk this turn: up to 3 morale" for three
conscripts and three others, and "up to 0" for a hand of six; six fallen
conscripts are drawn "d d d d d d 0" on the last-turn strip with morale at
40 / 40.

**Read** (`batch`, at 166g):
`?seed=3&character=soldier&act=2&hops=3&encounter=brigands&roster=conscript:4,conscript:4,conscript:4,mercenary:4,archer:4,healer:4`.
His card says power 0 and his fall costs the pool nothing; wrong is a fall
that charges it.

### The hand-off after 166f (2026-11-28)

The session (`ac0ddeb0`) ends at the hand-off trigger, at `f11d525c`.

**Done:** 166c, the checklist, 166d, the glyphs (signed: `S`, `d`), 166e,
the soldier, and 166f, the conscript. Commits since the push at
`32cd6509`, none pushed: `fad55e82`, `d468f8c5`, `faa88c8d`, `0020af47`,
`23c747a6`, `b72e0700`, `164dd143`, `94479fc3`, `fd1b4070`,
`5d340018`, `b9b51179`, `f11d525c` and this one.

**Open, all at 166g's stop, put to the user and unanswered:**

- *166b, the editors* (◐): the archetype editor on the soldier, its
  inherited fields marked, one changed and saved, the file's diff holding
  that key alone. Opened in the pane: the soldier is "reskin of mercenary",
  inherited fields muted, and the export holds his four keys and the
  conscript's. Nothing was saved, so the save's diff is unread.
- *166e, the soldier* (◐) and *166f, the conscript* (◐): the two URLs are
  in their entries.
- *The conscript's numbers,* built on a lean (CON 18, STR 2, DEF 1, power
  0, price 20). The finding under it, that power 0 outweighs any body, is
  BALANCE 2026-11-28 and 166f's entry, and the user reads it at the stop:
  the arms are the lean, strength 2 alone, a body near a ghoul's, power 1,
  a rarer tier, or a rule that charges a lost turn. A change to the numbers
  moves `config/units.json` and `config/prices.json`, the two tests and
  DESIGN's clause follow the file, and the corpus is re-recorded again
  (`npm run corpus -- --record`).
- *The Vanguard's line,* "seasoned soldiers" for "seasoned mercenaries",
  the user's prose edited, flagged in 166e's entry.

**For 166g and after:** `scratch/166c/plant-newcomer.mjs` plants a newcomer
in a worktree and leaves one place out (its header); it needs a worktree at
the commit under test with a `node_modules` junction. `scratch/166e/` holds
the soldier's oracle, its recorded runs (`before/`) and `corpus-mapped.ts`;
`scratch/166f/` the conscript's duel and the three act-2 arm scripts, with
their outputs. The commissar, due in §170, has no glyph yet: the epauletted
`C` is the cavalier's.

### 166g — the stop put again, and the reads answered (2026-11-29)

**Put** by a new session with two checks made that morning in the pane.
*The editor's save:* STR set to 4 on the soldier, the save's request caught
before it wrote: the body differed from the file by the soldier's
`baseStats: { strength: 4 }` and the comma before it, and the reset returned
the export to the file. *The conscript's fall:* his URL's first turn lost the
whole hand, three conscripts booked at 0, and morale went 40 to 37 for the
other three.

**Answered.** *The editor (166b):* "Editor looks good!". *The soldier
(166e):* "I think we do need to add the epaulettes. They're the radical for
professional military, not just elites, and it feels a bit dissonant
without." *The conscript (166f):* not accepted, below. The Vanguard's line
was not named.

**The epaulettes** (166e-post). U+E023 `S.epaulettes`, the drawing put at
166d as the trial's U+E041, in the shipped table; the soldier wears it.
The radical's rule changes from officers and elite troops (160a) to the
professional military, so DESIGN and the face's README say so; the
halberdier, whom the user kept plain at 160a, the mercenary and the conscript
stay plain. The face rebuilt: 12 drawn glyphs, all 46 live atlas glyphs in a
shipped face; the reskin, glyph-face, font-coverage and units tests 118 of
118. The corpus re-recorded: 34 journals move by the config hash alone
(`scratch/166c/corpus-hash-only.mjs`, its control caught), the baseline not
at all. As at 160a the corpus cannot see a glyph (a replay with the glyph
mapped to a wrong one reads the same), so a search carries the claim:
`src/sim` and `src/run` only copy `.glyph` and `glyphForArchetype` into a
unit, a save or the promotion screen's payload. In the pane the forced Vanguard
fields two red epauletted `S`s, on the board and on their cards.

**The conscript, not accepted** (2026-11-29). The user on power 0: "I like
it in theory, but this feels way broken on a common unit... You can just keep
throwing waves at the enemy and as long as you kill two or three enemies, it's
worthwhile, since you don't take any damage either. It feels like this would
need to be at least a tier rarer, maybe two... But that clashes with the
conscript premise. There should be a lot of them. Which also runs into the
point you raised about it only showing up 1/12... Human wave should be a
valid tactic, but... That's kinda hard to do when the default hand size is
six. I'm a bit at a loss here and would like your thoughts." And: "do we want
to just rename it to 'draftee,' so the glyph matches?"

**Measured before answering** (BALANCE 2026-11-29). Morale is bodies under
the casualty rule, so a wave that charges for each body loses and one that
charges for none can't lose; what works is a free body limited by something
else. The designs, put to the user with the session's pick the first:

- *(1) Called, not drafted:* the commissar (§170, rare) calls conscripts, so
  a call is a summon, booked at 0 today; he leaves the draft, his power 0 and
  the power table's exception go. No existing fight fields a commissar.
- *(2) Drafted and spent:* power 0, a fallen one sits out the encounter. Ten
  of him then read near ten mercenaries. A third card pile, its screen, a
  Run bump. Doesn't make more of him.
- *(3) A squad card:* power 1, one card fields him and a summoned body or
  two. Reads weak or degenerate by the refill alone.
- *(4) On top of the hand:* power 1, drawing one draws another card. Reads
  worse than not drafting him.
- *(5) Rarer as built:* the stack stays as strong, and the premise goes.

Probes kept: `scratch/166g/prototype.mjs` (a worktree only) and the three
`arms` scripts with their outputs.

**Signed** (2026-11-29). Of the summons: "I definitely like this idea, at
least directionally! The other idea I had was to make the draftee a swarm
unit, but we obviously haven't built that yet. Either way, it sits out for
now. But I think I like a summons more." Of the rename and the Vanguard's
line: "signed!". So the conscript is the Draftee, id and all, and benched;
how he comes back is §170's, in the spec's Open list, a swarm the other arm
(META-ROADMAP, Round 19).

**Built** (166f-post). `draftee` in `config/units.json`, `draftable: false`
and no power of his own, so the mercenary's: a summon is booked at 0 whatever
its record says, and the power table's one exception goes with it. Put back
to 166e's text, since 166f alone had changed them: the power pins, the World
test, both PENDING tables, the price. The fuzz records and the five vectors
renamed; EXCLUDED, the Sword's wielders, the locale line, his pin and DESIGN
follow. He stands in no fight and no draft, so no player meets him.

**The corpus, the oracle.** Predicted: 166e's corpus back, since the draft was
166f's one effect. Re-recorded, the 34 journals are `b9b51179`'s but for the
config hash and the baseline is its byte for byte
(`scratch/166g/corpus-vs.mjs b9b51179`); the control, the same comparison
with 166f's, differs in 24 baseline rows.

**The epaulettes signed** (2026-11-29): put as "Do the soldier's epaulettes
look right, so §166 can close?", answered "Yes, close §166".

### §166's close (2026-11-29)

**The exit by clause.** *The merge proven byte-identical with its planted
child:* 166a. *Both editors round-tripping a child:* 166b's tests, read by the
user at 166g ("Editor looks good!"). *A test for every newcomer's place:*
166c's eighteen rows, sixteen planted, the other two (the record's own and
`REQUIRED_UNIT_IDS`) read, each a check at load. *The soldier and the
conscript in play:* the soldier in two act-2 fights; the conscript built,
read too strong at 166g, and benched as the draftee by the user's call.

**What §166 hands on.**

- *To §167:* nothing of the design's; `extends` and "A new archetype"
  (ARCHITECTURE) for any carrier or newcomer.
- *To §170:* the draftee, whom the commissar calls (preferred, not decided;
  the spec's Open list), his numbers and his line from the shaman's raise;
  the desk read under it (BALANCE 2026-11-29), where an officer who calls
  bodies reads well over the shipped one, whose copies read worse the more
  there are; the commissar's glyph, since the epauletted `C` is the
  cavalier's. The prototype is `scratch/166g/prototype.mjs`, for a worktree
  only, with its three arm scripts.
- *To Round 19:* the draftee as a swarm, if §170 does not seat him.
- *A lead:* two units on one glyph fail nothing (166c); no guard, the user's
  call at 166d.

**The friction read.** Five lines filed in §166, all slips, none a
`papercut` or a `distress`, so nothing to dispose of or quote.

- *The backslash trap,* met by all three sessions (once at the kickoff; six
  times in 166c and 166f; once at 166g), after 163a, 163d and 164. The mod
  refuses it before it runs and each refusal cost writing the text again
  through a file, so it cost calls and nothing wrong ran. A third form, an
  escaped quote inside `node -e '...'`, is not refused; it ended the command
  unrun. Listed and left: the guard holds, and the route (a file by the Write
  tool) is written down.
- *A chain whose failure skipped the step the next command rested on*
  (166c, an unstage): about 100 s of hook. Once; left.
- *A reader run on a batch before a known answer* (166f, stdout for
  stderr): one arm. AGENTS has the rule; left.
- *Not filed, seen at 166g:* a note in BALANCE said a prototype's second body
  "hardly fired" where only its numbers had been read; corrected in the next
  commit (`35e19d4d`).

**Sessions.** Three: `40b44d9b` (the kickoff to 166b), `ac0ddeb0` (166c to
166f), `6bd6d7ff` (166g and this close); their reports are in
`retro/sessions.md`.
