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

## Phase 186 — `Run.ts` ✅ (closed 2026-12-28)

`Run.ts` is 1,701 lines, with eleven files beside it, read and signed by
the user; no result moved (`archive/worklog-phase-186.md`).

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
- ☑ **186i — the finished file** (`stop`): `Run.ts` read top to bottom, the
  sizes before and after, a paired timing of the bots' runs. Read
  2026-12-28.

## Phase 187 — `World.ts` ✅ (closed 2026-12-29)

`World.ts` is 1,019 lines, with eleven files in `src/sim/world/`, read and
signed by the user; no result moved, and the search bot's rollouts are about
14 % faster (`archive/worklog-phase-187.md`).

- ☑ **187a — the distance field in numbers** (`none`): `blockedAlly.ts`.
- ☑ **187b — the save's types, and the tick in named steps** (`none`).
- ☑ **187c — the ledger and the objectives** (`none`).
- ☑ **187d — the claims and the actions** (`none`).
- ☑ **187e — spawning** (`none`).
- ☑ **187f — the camps and pressing on** (`none`).
- ☑ **187g — strikes and statuses** (`none`).
- ☑ **187h — forced moves** (`none`).
- ☑ **187i — the finished file** (`stop`): `World.ts` read top to bottom,
  the sizes, the bench over 16 processes. Read 2026-12-29.

## Phase 188 — the close

The exit by clause, Round 15.5's charter against the code, the process
read, the archive. No upload, and no playtest of the round, since nothing
in play changed. The cut was signed 2026-12-29 ([WORKLOG.md](WORKLOG.md)
§188).

- ☑ **188a — the round read** (`stop`, signed 2026-12-29): the exit by clause, Round 15.5's
  charter with the audit's findings, the keep test, the friction lines by
  trap, TODO's open rows placed.
- ☑ **188b — the list built as signed** (`none`).
- ☐ **188c — the archive and the close** (`stop`): the round's documents
  archived, fresh ones opened at §189, pushed.
