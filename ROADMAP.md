# ROADMAP — Round 15 (The split), post-§181

The active PLAN (it stays a plan for its whole life). The macro order is
[META-ROADMAP.md](META-ROADMAP.md) (Round 14 Neutrals ✅ CLOSED
2026-12-23); findings + rationale land in [WORKLOG.md](WORKLOG.md); live
status is HANDOFF's 🧭 Cursor. Sub-steps are cut at each phase kickoff
(AGENTS "The planning stack"), never here, and each cut step declares
its read (`none` · `batch` · `stop`; AGENTS "Reads are cut, not
improvised"). Prior round's plan:
[archive/post-172-roadmap.md](archive/post-172-roadmap.md) (Round 14)
with its spec, its per-phase worklogs (`archive/worklog-phase-174.md` to
`-181.md`) and its session reports beside it; before it
[archive/post-163-roadmap.md](archive/post-163-roadmap.md) (Round 13).

**Status: Round 15 under way; the spec and the cut signed 2026-12-24.**
The spec is [round-15-spec.md](round-15-spec.md). The charter, the
decision points, the exit and the scope guards are in META-ROADMAP
§"Round 15 — The split", amended at the spec's sign; its riders are
TODO's "Round 15". The balance half is Round 15.5, the fight lab.

## Phase 182 — the kickoff ✅ (closed 2026-12-24)

The spec, the audit and the phases, signed by the user
(`archive/worklog-phase-183.md`, §182).

- ☑ **The spec and the phases** — signed 2026-12-24: the split here, the
  fight lab as Round 15.5, and §183 to §188 below with their reads.

## Phase 183 — before the split ✅ (closed 2026-12-24)

Every check the split's proofs stand on is in, each with its failing
control; the rollouts slowed for the content, not the code
(`archive/worklog-phase-183.md`).

- ☑ **183a — scenery beside a camp member** (`none`): a journal where the
  two meet; the plant that makes `sameSide` plain equality, which moves
  0 of 34, must move it.
- ☑ **183b — the event lines nothing runs** (`none`): tests of them on
  today's code, so the trial can't change them unseen.
- ☑ **183c — dated coverage records** (`none`): `oracle reach` shows each
  record's date and leaves out one older than the file asked about; the
  slow smoke test gets a time limit that fits.
- ☑ **183d — the catalogs left as found** (`none`): compared after each
  test file; 179h's fixture is the plant.
- ☑ **183e — the slower rollouts** (`none`): a bisect on the user's PC
  between §171 and §180; a fix here only if no byte changes, else it goes
  to Round 15.5. Found: the boards and camps cost more, the code doesn't.

## Phase 184 — the layout editor ✅ (closed 2026-12-27)

Read by the user, "it looks great", with one finding
(`archive/worklog-phase-185.md`).

- ☑ **184a — symmetry** (`batch`): left-right, top-bottom, both, a half
  turn, and a quarter turn on a square board.
- ☑ **184b — brushes 1 to 5 tiles wide** (`batch`): terrain, walls and
  half cover.
- ☑ **184b-post — the grid fits its space** (`batch`): square cells, as
  large as the bars leave room for, centred. Read 2026-12-27.

## Phase 185 — the trial ✅ (closed 2026-12-27)

Kept, by the user's word (`archive/worklog-phase-185.md`).

- ☑ **185a — the event phase in an object of its own** (`stop`): its five
  fields and one list of what it needs from the run.

## Phase 186 — `Run.ts`

Cut and signed 2026-12-27 (WORKLOG §186, with the audit). Each step is one
commit, proven by the journals, the 24-seed fuzz shape at 11 hops against
the code before it, a plant in each moved method, and `Run.test.ts`
untouched. The public names stay on `Run` as one-line calls. **Risk:**
medium-high (shared state). **Predicted:** no bump, no stream; the smoke
fires on every step. **Exit:** `Run.ts` at 1,800 to 2,000 lines, no new
part over about 600.

- ☑ **186a — types and config checks** (`none`): two files, no state
  (`RunSnapshot.ts`, `runInputs.ts`).
- ☑ **186b — holdings** (`none`): bits, morale, cache, daemons and the
  stats folded from them.
- ☑ **186c — the map** (`none`): node maps, sectors, the boss, the script's
  placements; tests of two script warnings first.
- ☑ **186d — the deck** (`none`): 185a's sketch, six operations.
- ☑ **186e — the roster** (`none`), and the event phase's list over the
  parts it uses.
- ☑ **186f — before a turn** (`none`): grants, redraws, empowers, packets.
- ☑ **186g — the port** (`none`).
- ☑ **186h — after a fight** (`none`): rewards, promotions, recruits, the
  rest.
- ☐ **186i — the finished file** (`stop`): `Run.ts` read top to bottom, the
  sizes before and after, a paired timing of the bots' runs.

## Phase 187 — `World.ts`

The paired bench and its bar first, since every rollout runs through it;
then the snapshot's types, the ledgers, the camps with the press on,
spawning, statuses, damage, claims and forced moves, action seating, and
`tick` in named steps. **Risk:** medium-high (speed, and a battle cloned
for every rollout). **Predicted:** no bump, no stream. **Reads,
foreseen:** each step `none`; the finished file with its bench a `stop`.
**Exit:** near 1,400 lines, no slower.

## Phase 188 — the close

The exit by clause, Round 15.5's charter against the code, the process
read, the archive. No upload. **Reads, foreseen:** a `stop`.
