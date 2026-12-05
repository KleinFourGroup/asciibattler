# WORKLOG — Round 14 (Neutrals)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 14's phases before this one:
[archive/worklog-phase-174.md](archive/worklog-phase-174.md) (the
kickoff, §173, and the design, §174, with every fork's arms and the
user's signs). Round 13's are `archive/worklog-phase-165.md` to
`archive/worklog-phase-172.md`.

## Phase 175 — the split, a trial

The kickoff's inputs, by pointer: the ROADMAP's §175; the spec's A
(round-14-spec.md) with 174a's signs (`archive/worklog-phase-174.md`,
tranche A); the five sites Round 13 added for the split,
`archive/worklog-phase-172.md`, 172a; `process/planning.md` "Phase
kickoff"; `process/oracles.md` for the byte-identity proof.

### The kickoff: the audit and the cut, put to the user (2026-12-04)

**The audit.** 174a's step zero read the split's surfaces at `cc546816`;
nothing under `src`, `tools`, `config`, `tests` or `scripts` changed
since (`git diff --stat cc546816..HEAD`, empty), so it stands, with one
addition: `'neutral'` is on 48 lines in 19 `.ts` files of `src` and
`tools`, tests excluded, as 174a counted, and on two more lines outside
TypeScript, `tools/camp-editor/index.html` and its README, which the
split touches too. Two premises for the proof, read now:

- *The end hash* is the `snapshotHash` of the Run as a replay leaves it
  (`replayDigest.ts`), so it holds a team string only if the Run's save
  does; 174a found none, and 175a reads it again.
- *The mapped replay.* The corpus CLI takes no mapping: `digestReplay`
  takes a `map` (`EventMapping`, `mapValues`), and a replay under one is
  a script, as `scratch/160.5/digest-without-boss.ts` was. `corpus.ts`
  names the procedure for a rename of what events carry: replay under a
  mapping back to the old names first, then `--rebaseline`.

**The cut** (each step's intent, exit, commit and read):

- **175a — the before-picture** (`none`). Every site by its question
  (scenery; a camp member, and which camp; any neutral; one unit's team
  against another's), with Round 13's five readers and the camp
  editor's, file and line in `scratch/175a/`, the counts here with
  their derivation; `npm run oracle -- reach` on each of the seven; the
  Run's save read for a team string; the cold-read probe on today's
  tree, two runs, 174a's question. Docs only; no smoke.
- **175b — the mapped replay and its control** (`none`). A script in
  `scratch/175b/` that replays the 34 journals under the declared
  mapping (`'camp'` and `'scenery'` back to `'neutral'`) and holds them
  against the baseline: 34 of 34 equal on today's tree, where the
  mapping changes nothing, and a planted edit at one of the seven sites
  must make it differ. No commit beyond its WORKLOG line.
- **175c — the split** (`none`). `Team` as `ObjectiveTeam | 'camp' |
  'scenery'`, set at spawn; every site the type checker lists, through
  `isCombatant`, `sameSide` and what else the code wants; the two
  predicates deleted; `hostileTo` as `ObjectiveTeam`; the render, UI,
  audio, dev and tools readers; WorldSnapshot v44 → v45; ARCHITECTURE,
  DESIGN and GOTCHAS honest in the same commit. Proven by the suite, the
  mapped replay (34 of 34, end hashes equal) and the fuzz diff
  (`scripts/perf-oracle.sh` against the pre-split ref, byte-identical),
  each with a planted failing control at a split site; then the corpus
  `--rebaseline`d in a commit of its own. The smoke fires.
- **175d — the after-picture and the verdict** (`stop`). The sites after
  beside the before; clause 3 and clause 4 by count and by reading; the
  cold-read probe on the new tree, two runs; a seven that a run reaches
  listed as a finding for after the trial. The decision that goes back:
  kept, or reverted (a revert of 175c and its rebaseline), the user's
  under the signed bar; a failure of 1, 3 or 4 reverts whatever the read.

*Predicted:* WorldSnapshot v44 → v45 at 175c (`team`'s values), which
no player save holds; no Run bump (175a checks); no stream; the smoke at
175c only; the corpus's digests move with the new words and nothing
else (the mapped replay shows it before the rebaseline). The cold-read
probe is four Explore runs at about 45 to 52 thousand tokens each (its
pilot's figure). The stretch from the sign runs to 175d's stop.

### The cut signed (2026-12-04)

"Signed! 😁": 175a to 175d with their reads, as above; the ROADMAP holds
them. The stretch runs to 175d's stop.

### 175a — the before-picture (2026-12-04)

**The sites.** `scratch/175a/sites.mjs` lists every line of `src` and
`tools`, tests and comments excluded, holding the `'neutral'` literal,
either predicate, a `campId` null-test, a team compared with a team, or
`affectsMatch(`: 102 lines at `4917e0a1` (`raw-before.tsv`). Each was
tagged by hand with the question it asks (`tags-before.json`, the table
in `sites-before.md`; a line with two tags counts under each): scenery?
25; a camp member? 10; which camp? 4; any neutral? 23; one unit's team
against another's 23; a team against a side given by its type 2; a team
value written 5; a type's member 2; a predicate's head 2; the objective
target's kind (not a team) 8; a tool's text 1; an import 1.

**Reach** (`npm run oracle -- reach-record corpus fuzz-diff`, then
`reach --at=` on each of Round 13's seven team-comparison sites and the
others that compare teams): the corpus reaches every one but the
flee swap's partner test (`MovementBehavior.ts:263`, in
`fleeSwapProposal`, which neither proof calls); the fuzz diff misses that
one too, and the chain-victim scan (`effects/targeting.ts:109`,
`nearestChainTarget`, 128 calls under the corpus, 0 under the fuzz).

**The Run's save** holds no team: nothing under `src/run`, `src/journal`
or `src/store` imports `Team` or `WorldSnapshot`, so the end hash (the
Run's `snapshotHash`) cannot see the words, and there is no Run bump.

**The cold-read probe, before** (`scratch/175a/cold-read.md`: the
prompt, the key fixed before the runs, the readouts). Two Explore runs on
`4917e0a1`, 44,776 and 46,329 tokens, 3 and 4 tool uses: both right on
all three parts, both from `Unit.ts` and grep lines; both named
`Targeting.ts:626` for part 3, and run B named three readers besides.

### 175b — the mapped replay and its controls (2026-12-04)

`scratch/175b/mapped-replay.ts` replays the 34 journals as the corpus's
`replayReach` does, with a `map` that sends a `team` of `'camp'` or
`'scenery'` to `'neutral'` before the digest, and holds each against the
stored baseline (`reachDifferences`: digests, events, commands, end
hash); a replay that throws counts as a difference. On `4917e0a1`: 34 of
34 equal, 0 values mapped.

**The controls, and a finding.** Thirteen naive plants
(`scratch/175b/plants.json`), one at each team-comparison site, each the
mistake a split could make there: treating scenery and a camp member as
different sides where `'neutral'` held them as one. Each, alone, left
the mapped replay at 34 of 34 (`plants-result.txt`); all thirteen at
once left it at 34 of 34 and the fuzz diff byte-identical
(`plants-all.txt`). A positive control at the same yield site, the test
inverted, made 16 of 34 differ (this session's output; not kept in a
file), so the replay sees the site; what it never sees is a scenery
piece and a camp member compared by side. Neither proof can tell
whether 175c keeps scenery and camp members on one side: that rests on
`sameSide`'s definition and its unit test, and 175d reports it. 175c's
controls are planted where the proofs do see: a camp member's spawn and
its legality as a target.

### 175c — the split (2026-12-04)

The change is the commit's. The proofs, on the split tree before it:

- **The suite**, 4291 in 302 files (4290 before: the predicate pair's
  describe became `isCombatant`'s and `sameSide`'s, one test more);
  typecheck clean.
- **The mapped replay**, 34 of 34 equal to the baseline, end hashes
  among what it compares, 107 team values mapped. Unmapped, 21 of 34
  equal: the words move, in the 13 journals whose payloads name a camp
  member's or scenery's team.
- **The fuzz diff** (`scripts/perf-oracle.sh 4917e0a1`), byte-identical
  on both shapes.
- **The planted controls** (`scratch/175c/plant.py`, each applied to the
  live tree and restored byte for byte, `plants.txt`): a camp member
  spawned as `'scenery'` (the camp spawn in `World.ts`), which the
  mapping cannot hide since both words map to `'neutral'`: the mapped
  replay 18 of 34, the fuzz diff 3 of its 5 compared files differing
  (`plant-camp-as-scenery-fuzz.log`). Camp members dropped from
  `isCombatTargetable`: the mapped replay 28 of 34. `sameSide` as
  `a === b`, scenery and camp members on two sides: both proofs miss it
  (34 of 34, byte-identical), as 175b found; `sameSide`'s unit test in
  `camps.test.ts` fails on it (1 of 14).

**One test said more than its payload.** The rename test in
`journal-replay-options.test.ts` picked seed 14 as a journal "naming the
neutral team"; seed 14's payloads hold `'neutral'` only as an order's
target kind (`kind: 'neutral'`, on `command:applied` and
`objective:set`, two of each; `scratch/175c/seed14-words.ts`). The test
stands on that and its comment now says so.

### 175d — the after-picture, and the verdict put (2026-12-04)

**The sites** (`scratch/175d/`: 175a's lister with the split's words
added, run on both trees and tagged; `sites-after.md`), a line with two
tags counting under each. On `4917e0a1` the lister finds 175a's 102
lines and a behaviour key, `CampWanderBehavior.kind = 'camp'`.

| question | before | after |
|---|---|---|
| scenery? | 25 | 25 |
| a camp member? | 10 | 8 |
| which camp? | 4 | 4 |
| any neutral (after: a combatant?) | 23 | 23 |
| one unit's team against another's | 23 | 24 |
| a team against a side given by its type | 2 | 2 |
| a team value written | 5 | 5 |
| a type's member | 2 | 1 |
| a predicate's or helper's head | 2 | 2 |
| the objective target's kind (not a team) | 8 | 8 |
| lines | 103 | 99 |

The counts barely move; how the questions are answered does. Before,
all 35 scenery and camp-member lines went through `campId`: 14 read it,
21 called a predicate that reads it. After, all 33 test the team word.
`campId` is read only for which camp (4 lines; `World.ts:724` tests it
non-null to mark that camp hostile, which needs the id).

**The bar, clause by clause.**

1. Met. The mapped replay 34 of 34 with end hashes, the fuzz diff
   byte-identical, each with a planted control at a split site that it
   caught (175c). Its limit is the blind pair: neither proof sees
   scenery and a camp member compared by side, so `sameSide`'s second
   clause is held by its unit test alone.
2. Lines, free to grow: src and tools without tests +234 −231 in 35
   files; tests +228 −211 in 40.
3. Met, by reading the diff: no parameter whose job is to tell the
   halves apart. The team is where the difference lives; `campById` and
   `campHostileTo` take a null id (which camp, not which half);
   chokeHold's inert bit went into its team code; the test helpers take
   the team word.
4. Met. The two predicates are deleted, and the rule "a neutral with a
   `campId` is a camp member" is in no reader (35 answers through
   `campId` before, none after). What a reader needs in its place is one
   function: `sameSide`, that camp and scenery are one side, which the
   shared `'neutral'` gave for free; it is named, documented and
   unit-tested.
5. The sites are above; the verdict is the user's.

**The cold-read probe** (beside the bar; `scratch/175a/cold-read.md`):
all four runs right on all three parts. Before, 44,776 and 46,329
tokens, 3 and 4 tool uses; after, 47,356 and 45,223, 7 and 3. The probe
does not tell the trees apart: the predicates' names served a cold
reader before as the team's words do after.

**Findings for after the trial.**

- The blind pair (175b): no proof sees a team comparison between
  scenery and a camp member. A journal or fuzz shape with the two side
  by side at a yield, swap, heal or chain would.
- Of Round 13's seven sites, the flee swap's partner test
  (`MovementBehavior.ts:263`) is reached by no proof, and the chain
  victim's scan (`effects/targeting.ts:109`) by the corpus only.

**The verdict, put to the user:** kept, or reverted (a revert of
`90e4fa01` and `f697ba01`). The session's lean: kept, as 1, 3 and 4
hold and the cold-read is level.

### The verdict: kept (2026-12-04)

"It looks good to me! 😁", to 175d's question, kept or reverted, taken
as kept, the session's lean: the split stays (`90e4fa01`, `f697ba01`).

### §175's close (2026-12-04)

**Outcome.** The four teams, proven byte-identical under the declared
mapping, kept. *To §176:* `affectsMatch` compares two teams through
`sameSide`, and `self` makes it compare the unit with the caster. The
blind pair holds for the migration's proof too: a `neutrals` mistake
between scenery and a camp member moves neither oracle, so §176's
controls go where the oracles see, and a unit test holds the pair (TODO,
"A proof that sees scenery beside a camp member").

**The friction read.** Three lines filed in §175:

- slip, 175c: the rename test's value changed on its comment's word
  before the payload was read (cost: a suite run and a script);
- slip, 175c: a plant's verdict line taken from the last line of mixed
  output, which was git's note on stderr (cost: a fuzz-diff re-run);
- papercut, 175d: `oracle reach` tables stale records undated and sums
  them (cost: a re-query). Disposition: a TODO line, Round 14,
  "`oracle reach` reads stale records undated".

The first slip is the third of the loose shape §174's close named,
acting before reading: §173, a control planted before reading the
guard's model; §174, a WORKLOG line committed before its grep; §175, a
test changed on its comment's word. It recurred and cost something,
about a suite run and three calls across three phases, so it goes to the
user as a candidate. The session's lean is no new rule: step zero and
"claim only what a tool result shows" already say it, all three are one
session's, and a guard on the path would have to know which text is a
claim. The second slip and the papercut have no pair. No `distress`.
The user, on the candidate: "Agreed; no need for a rule. It's already
covered." No rule.

**Sessions.** One session (`08ed7d00`) ran §175 whole, after §173 and
§174, through two compactions; its report is in retro/sessions.md.
