# ROADMAP — Round 15.5 (The fight lab), post-§188

The active PLAN (it stays a plan for its whole life). The macro order is
[META-ROADMAP.md](META-ROADMAP.md) (Round 15 The split ✅ CLOSED
2026-12-29); findings + rationale land in [WORKLOG.md](WORKLOG.md); live
status is HANDOFF's 🧭 Cursor. Sub-steps are cut at each phase kickoff
(AGENTS "The planning stack"), never here, and each cut step declares
its read (`none` · `batch` · `stop`; AGENTS "Reads are cut, not
improvised"). Prior round's plan:
[archive/post-181-roadmap.md](archive/post-181-roadmap.md) (Round 15)
with its spec, its per-phase worklogs (`archive/worklog-phase-183.md` to
`-188.md`) and its session reports beside it; before it
[archive/post-172-roadmap.md](archive/post-172-roadmap.md) (Round 14).

**Status: Round 15.5 cut and signed 2026-12-30, §189 to §193 done.** The
spec is [round-15.5-spec.md](round-15.5-spec.md). The charter, the decision
points and the exit are in META-ROADMAP §"Round 15.5 — The fight lab"; its
riders are TODO's "Round 15.5".

## Phase 189 — the kickoff ✅ (closed 2026-12-30)

The spec, the audit and the phases, signed by the user
(`archive/worklog-phase-193.md`, §189).

- ☑ **The spec and the phases** — signed 2026-12-30: act 2 a tenth harder
  than act 1 and act 3 a fifth, the other five calls as leaned, and §190 to
  §195 below with their reads; §193.5 added 2026-12-31.

## Phase 190 — the bench ✅ (closed 2027-01-01)

One fight from one save, repeated exactly with any of the game's numbers
changed on one side, and every encounter read against the signed curve
(`archive/worklog-phase-193.md`).

- ☑ **190a — two scripts** (`none`): the box launcher always uses the
  `asciibattler` context; one command rescans the tests' hand-picked seeds.
- ☑ **190b — the camp member and the wall** (`none`): a panicking camp
  member no longer trades places with scenery, its failing test first; only
  runs with one move, and the corpus row of 183a is taken again.
- ☑ **190c — a run opened from a save** (`none`): three options on the
  harness, the fuzz diff identical with its failing control.
- ☑ **190d — the supply** (`none`): one command that plays plain runs and
  keeps their saves, an event's fight saved as it opens.
- ☑ **190e — a fight with one side changed** (`none`): the config file
  patched as it loads, the deck rebuilt from types and levels on both sides,
  a deep pool, the unchanged side kept. The failing control: a unit's
  changed stat that an unrebuilt deck hides.
- ☑ **190f — the first page** (`stop`): every encounter against the curve,
  the searching bot for the level, and beside each number which fights,
  which bot, how many paired and what differed. If act 1 read from saves
  isn't near 3.5, 11.3 and 12.3, the difference goes to the user here.

## Phase 191 — what everything is worth ✅ (closed 2027-01-01)

Units, items, events and bits in morale, a bot that chooses by them, and
the bars past which a thing is flagged.

- ☑ **191a — units** (`none`): by act, against the average draftable in the
  same place and against drafting nothing.
- ☑ **191b — items** (`none`): the daemons and packets that act in a fight.
- ☑ **191c — the bot chooses by it** (`none`): it drafts and buys by those
  numbers in place of the weight files, and spends its bits; held against
  both files on the same seeds.
- ☑ **191d — events and bits** (`none`): each choice forced from the same
  save, and what pays in bits, on whole runs with that bot.
- ☑ **191e — the first full reading** (`stop`): the user sets how far from
  its rarity or its price is too far, and when an event is one-sided.

## Phase 192 — changes ✅ (closed 2027-01-01)

Ladders of doses for what is flagged, read again on fights held back, and
a practice list.

- ☑ **192a — doses** (`none`): for each flag, a ladder on each of its
  numbers, on the same fights.
- ☑ **192b — the check** (`none`): the best together on fights held back,
  then on whole runs before and after.
- ☑ **192c — a practice list** (`batch`): Ronin vs Mages, no row of it to
  sign. Script: does each row say what changes, what that does, what else
  it moves and how sure it is; wrong is a row that can't be signed without
  asking.

## Phase 193 — the proof ✅ (closed 2027-01-01)

The lab passes, signed: blind changes found 5 of 5, four of the five cases
from play, Dis Pater a miss that doesn't block it. The balance board, its
sheet and its two tables are gone.

- ☑ **193a — the cases from play** (`none`): the spec's five, with what
  counts as agreeing committed before any is run.
- ☑ **193b — blind changes** (`none`): another session changes numbers in a
  copy of the game and seals what it did; the lab's flags and ways back are
  committed before the seal is opened.
- ☑ **193c — the verdict** (`stop`): both, beside the user's own calls,
  shown then; whether the lab passes, and which parts of the old system go,
  by name.
- ☑ **193d — the retirement** (`none`): as signed at 193c.

## Phase 193.5 — what levels are for

Inserted and signed 2026-12-31 (the user: levels not mattering is "very
concerning, and indicative of us needing a deeper mechanical change";
WORKLOG "What a level is worth"). Every wave follows the squad's mean level,
so a level buys nothing. The phase makes levels matter: where enemies get
their level becomes a dial from the squad to the map, the lab reads a few
settings of it, and the user plays the best before choosing.

After the proof, which rests on `0.7.0` as it plays now; before the final
runs' player and the first list, which both rest on what is chosen here.
**Risk:** medium-high: it moves every fight, and it can make a run that is
ahead pull further ahead. **Decision points:**

- ✅ DECIDED 2027-01-01: the map's level rises every hop, and the map shows
  it beside the squad's own.
- ✅ DECIDED 2027-01-01: waves, bosses, duellists and camps follow the map;
  recruits, the port's units and rewards stay with the squad.
- The setting and the XP curve: on 193.5e's page.

**Not in it:** abilities or choices bought with levels (Round 18's
channels). **Exit:** a setting the user has played and signed, every reading
of §190 and §191 taken again under it, and the signed curve still met by an
average run.

Cut and signed 2027-01-01 (WORKLOG §193.5):

- ☐ **193.5a — the lab on a rented box** (`none`): one reading equal in both
  places, with a control that fails; each new box timed first.
- ☐ **193.5b — the dial** (`none`): enemies at the squad's level, the map's or
  between; off as shipped and byte-identical. RunSnapshot v54 predicted.
- ☐ **193.5c — the settings read** (`none`): by hop, by act and halfway, on the
  same fights; what a level, a rest and an elite then buy; the weakest quarter
  of runs; each unit well over the squad's level.
- ☐ **193.5d — the XP curve** (`none`): today's and a milder one.
- ☐ **193.5e — the page** (`stop`): the user picks what to play.
- ☐ **193.5f — the map says it** (`batch`). Script: does the number match the
  fight you walk into, and can you still read the map; wrong is either.
- ☐ **193.5g — the user plays it** (`stop`): on a clean build; keep, change or
  drop. Runs on a kept setting count towards §194's five.
- ☐ **193.5h — it becomes the game** (`none`): seeds and the corpus taken
  again, every reading again, the curve held by an average run.

## Phase 194 — the player of the final runs

The research phase, on the terms of `archive/round-15-spec.md`, B7. Cut at
its kickoff, which sets its scope, its clock and its aim; the aim is read
off about five full runs the user plays after §193.5, on the level setting
they pick there (signed 2027-01-01; on `0.7.0` before), replayed and fought
by the bot on that version's code. Before its first box: a box's pace.

## Phase 195 — the first list

A full reading, the list signed row by row, whole runs before and after
(played as all three characters, since the lab's saves are all the
Soldier's: signed 2027-01-01), the win-rate bands signed again, an upload,
the round's close. What §193 left for the list is in TODO's Round 15.5. Cut
at its kickoff.
