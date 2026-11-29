# ROADMAP — Round 13 (The unit kit), post-§163

The active PLAN (it stays a plan for its whole life). The macro order is
[META-ROADMAP.md](META-ROADMAP.md) (Round 12 Push, pull and blink ✅
CLOSED 2026-11-27); findings + rationale land in [WORKLOG.md](WORKLOG.md);
live status is HANDOFF's 🧭 Cursor. Sub-steps are cut at each phase
kickoff (AGENTS "The planning stack"), never here, and each cut step
declares its read (`none` · `batch` · `stop`; AGENTS "Reads are cut, not
improvised"). Prior round's plan:
[archive/post-156-roadmap.md](archive/post-156-roadmap.md) (Round 12)
with its spec, its per-phase worklogs (`archive/worklog-phase-158.md` to
`-163.md`) and its session reports beside it; before it
[archive/post-147-roadmap.md](archive/post-147-roadmap.md) (Round 11).

**Status: Round 13 under way; the spec and the cut signed 2026-11-28.**
The spec is [round-13-spec.md](round-13-spec.md). The charter, the
decision points, the exit and the scope guards are in META-ROADMAP
§"Round 13 — The unit kit"; its riders are TODO's "Round 13", the resume
mode for `box-drive.sh` due before the round's board.

## Phase 164 — the kickoff ✅ (closed 2026-11-28)

The spec and the phases, signed by the user (WORKLOG §164).

- ☑ **The spec and the phases** — signed 2026-11-28: the spec
  ([round-13-spec.md](round-13-spec.md)) and §165 to §172 below, with
  165a and its read; the seventeen forks put to 165a.

## Phase 165 — the design ✅ (closed 2026-11-28)

Both tranches signed; the design is the spec's tranches 2A and 2B
(WORKLOG 165a, in `archive/worklog-phase-165.md`).

- ☑ **165a — the design** (`stop`) — signed 2026-11-28: the dodge a meter
  of n in d, its carriers the rogue, the ninja and a lesser adventurer;
  lifesteal literal and unbooked; the self arm carried; the `board`
  selector; a global heal on the shaman; `extends` as leaned.

## Phase 166 — `extends`, the checklist and the mercenary's reskins

The merge, both editors' round trip with `knownAbilityIds`'s last reader,
and 163a's recount as a checklist with a test for each place a new
archetype can miss; then the soldier and the conscript. First, since the
merge is inert until a child exists and its guards then catch each later
newcomer's misses. **Risk:** low-medium (two editors' saves).
**Exit:** the merge proven byte-identical with its planted child; both
editors round-tripping a child; a test for every newcomer's place; the
soldier in play, and the conscript too until 166g benched him (WORKLOG
166g). Cut signed 2026-11-28 (WORKLOG §166).

- ☑ **166a — the merge** (`none`): `extends` resolved before the parse,
  its refusals planted; today's catalog deep-equal before and after, a
  planted child. Byte-identical, its control caught (WORKLOG 166a).
- ☑ **166b — the editors** (`batch`, read at 166g): both on the raw
  records, inherited fields marked; a child's own keys written alone;
  `knownAbilityIds` gone. Read at 166g (WORKLOG 166b).
- ☑ **166c — the checklist** (`none`): "A new archetype" in
  ARCHITECTURE; every combatant named in DESIGN, a docs test; the
  redraw-fisher file deleted. Eighteen rows, sixteen planted (WORKLOG 166c).
- ☑ **166d — the glyphs** (`stop`): the soldier's and the conscript's
  candidates in the sampler. Signed: `S` and `d` (WORKLOG 166d).
- ◐ **166e — the soldier** (`batch`): an enemy in act 2's Warband
  Vanguard and the Generalissimo's fight, playing as the mercenary did.
  Event for event over 40 runs; read at 166g, the epaulettes added
  (WORKLOG 166g).
- ☑ **166f — the conscript** (`batch`): weaker, power 0, a draftable
  common. Read at 166g, too strong: renamed the draftee and benched (WORKLOG
  166g, BALANCE 2026-11-29).
- ◐ **166g — the play** (`stop`): both reskins, the appeal, the editor.
  Answered, the soldier's epaulettes unseen (WORKLOG 166g).

## Phase 167 — the dodge

The widened damage return; the dodge's seat and draw, the idle miss path
woken; the whirlwind's flag and its two notes in one commit; then its
carriers. Before lifesteal, which reads the return beside it, and before
the board, since the kit watches wait on it. **Risk:** medium (the path
every strike takes). **Predicted:** World v42 → v43, the dodge's meter
on each unit (signed at 165a); no RNG draw; the corpus moves with the
carriers. **Reads, foreseen:** the seam `none`;
each carrier `batch`; the play a `stop`.

## Phase 168 — lifesteal

The `lifesteal` op and the vampire; `healActor` with the idol and the
packet. **Risk:** medium. **Predicted:** Run v51 → v52 and World v43 →
v44 at `healActor`; no bump for the op. **Reads, foreseen:** the op and
`healActor` `none`; the vampire's glyph a `stop`, his kit `batch`; the
idol's and the packet's names and numbers a `stop`; the play a `stop`.

## Phase 169 — the specials and global reach

The parse refusal of a `self` ability with ops but no move and no summon
(the self arm carried, 165a); the `board` selector and an aura's
board-wide reach; the global heal on the shaman, the heal op taught an
area's victims. Before the kits, so the officer's redesign has every
mechanism the round builds.
**Risk:** medium. **Reads, foreseen:** the seams `none`; the special
`batch`; the play a `stop`.

## Phase 170 — the kits by taste

The ranged weapons' release after 0.3 s, an experiment kept or dropped;
the officer's study re-read on base mobility 3, then his redesign; the
commissar on him, and whether he calls the draftee (preferred at 166g).
Last of the kits, since the commissar extends the officer. **Risk:** low-medium (config, and a local study sized at its
kickoff by `process/measurement.md`). **Reads, foreseen:** the release a
`stop`; the redesign a `stop`; the commissar `batch`; the play a `stop`.

## Phase 171 — the closing board

The resume mode for `box-drive.sh` first (TODO); then the prior table
rebuilt, the rarity protocol's desk read per new draftable, the board
line for line against §162's and paired on its seeds, with the named
watches, the kit watches and the priest's and the gambler's parity.
**Risk:** medium (about a day of box time, sized at its kickoff).
**Exit:** the board read and signed.

## Phase 172 — the close

`0.6.0` and its upload, the round's exit by clause, Round 14's charter
against the code, the process read and the archive.
