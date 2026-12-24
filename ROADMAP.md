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

The spec, the audit and the phases, signed by the user (WORKLOG §182).

- ☑ **The spec and the phases** — signed 2026-12-24: the split here, the
  fight lab as Round 15.5, and §183 to §188 below with their reads.

## Phase 183 — before the split

What the split's proofs stand on, and why the rollouts slowed, before a
line of `Run.ts` moves. **Risk:** low. **Predicted:** no bump, no stream;
the 34 journals unmoved; the smoke fires on 183a, 183b and 183e.
**Exit:** the `sameSide` plant caught by a journal, each new check with
its failing control, the slowdown's cause named.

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

## Phase 184 — the layout editor

A dev tool, apart from the split, so it can't confuse the split's proofs;
before Round 16 draws bridges with it. **Risk:** low. **Predicted:** no
`config/` change, no smoke. **Exit:** both read by the user.

- ☐ **184a — symmetry** (`batch`): left-right, top-bottom, both, a half
  turn, and a quarter turn on a square board. *Look:* paint and erase each
  kind of tile with each. *Wrong:* a mirrored tile that doesn't follow, or
  a spawn tile that stays on its own side.
- ☐ **184b — brushes 1 to 5 tiles wide** (`batch`): terrain, walls and
  half cover. *Look:* a stroke at each width, with symmetry on and off, up
  to the board's edge. *Wrong:* a stroke with gaps, or off the board.

## Phase 185 — the trial

The event phase alone, moved before anything else, so the user judges the
shape on one part and can revert one commit. **Risk:** medium.
**Decision point:** kept or reverted. **Predicted:** no bump, no stream;
the smoke fires. **Exit:** the user's word on it.

- ☐ **185a — the event phase in an object of its own** (`stop`): its five
  fields and one list of what it needs from the run. Proof: the journals,
  the fuzz diff, the suite with `Run.test.ts` untouched, a plant in each
  moved method. The deck's shape comes to the same stop on paper.

## Phase 186 — `Run.ts`

Only if the trial is kept. The types and the config checks, which hold no
state; the deck and the roster; packets, grants, bits and health; the
port, rest, rewards and the map; the save's halves. The public names stay
on `Run` as one-line calls. **Risk:** medium-high (shared state).
**Predicted:** no bump, no stream. **Reads, foreseen:** each step `none`;
the finished file a `stop`. **Exit:** near 2,200 lines, no new part over
about 600.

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
