# WORKLOG — Round 15.5 (The fight lab)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 15's phases are
[archive/worklog-phase-183.md](archive/worklog-phase-183.md) (the kickoff,
§182, with the lab's design and its pilot, and §183) to
[archive/worklog-phase-188.md](archive/worklog-phase-188.md) (the close,
with Round 15's exit read and Round 15.5's charter against the code at
188a). This round's phases before this one, §189 to
§193 (the spec and the cut, the lab, its readings and its proof):
[archive/worklog-phase-193.md](archive/worklog-phase-193.md).

## Phase 193.5 — what levels are for

The kickoff's inputs, by pointer: the charter and its decision points, ROADMAP
§193.5; why the phase exists, `archive/worklog-phase-193.md`, "What a level is
worth", with the user's two questions of 2026-12-31 (how often the map's level
rises, and whether the XP curve changes too); BALANCE.md, "Balancing with the
lab" and the run log's "what a level is worth"; `process/planning.md`, "Phase
kickoff".

### The user's answers on §193's close (2027-01-01)

- *The five full runs* are played after this phase, on the setting the user
  picks in it, and no longer on `0.7.0` ("Yes, move the five runs to after
  §193.5!"). A finished run replays on the commit that recorded it, so a save
  bump can't spoil it; what decides it is that §194's player has to play the
  game where levels matter, and that the user tries the setting here anyway.
  ROADMAP §194 and the charter say so.
- *The lab's readings go to the box*: "this lab was a bit too intensive to be
  running on my local PC" (`process/measurement.md`).
- *Stormcallers and shamans* read as average surprised the user: "Maybe they
  just scale really well". The lab reads a unit at the squad's level or one
  over, so it can't say; 193.5c reads each unit well over the squad's level.

### The audit (2027-01-01)

Read at `f76f2f49`, and on the saves of the supply `now`; no fight was fought.

*Where a level comes from today.*

- **Waves:** every level budget is the squad's mean level times a factor times
  the hand (`resolveLevelBudget`), all 46 of them.
- **The duellists follow the best unit.** Six waves have a cap of the squad's
  highest level plus 2 (one of 24). In the two that field one unit, the ronin of
  Ronin and Mages and the adventurer of his fight with guards, the budget is
  several units' worth, so the cap is the level: a squad's best unit sets how
  strong they are. The highest stands 2.8, 4.5 and 5.6 levels over the mean at
  the three bosses, so the map needs a second line, for the highest.
- **Camps:** the hand's mean level plus each member's own delta
  (`squadLevelOf`, in sim). To follow the map the level has to ride the
  encounter, which a save holds.
- **Recruits, the port's units, a reward's units:** the squad's mean, recruits
  with a bonus (`AfterFight.ts`, `Port.ts`).
- **Escalation** multiplies the budget on top, and goes on doing so.
- A wave shares out one total, so a place's level can be a fraction: 5.3
  against five units is 33 levels where 5.0 is 31.

*How fast a squad levels.* A unit banks about the same XP an act (950, 1,060,
840 between an act's first fights and its boss), and the next level costs more each
time, 294 at level 5 and 699 at 11. So the average squad gains 2.7, 2.0 and 1.2
levels by act. On paper, with the XP as it is (`scratch/193/xpcurve.py`):

| next level costs | act 1 | act 2 | act 3 | ends at |
|---|---|---|---|---|
| today, 50 × level^1.1 | 5.0 → 7.7 | 8.2 → 10.2 | 10.6 → 11.8 | 11.8 |
| milder, 150 × level^0.4 | 5.0 → 8.1 | 8.8 → 11.6 | 12.3 → 14.3 | 14.3 |
| flat, 294 | 5.0 → 8.2 | 9.0 → 12.6 | 13.5 → 16.4 | 16.4 |

The rising cost is also a brake: a squad ahead pays more for its next level, so
it is caught up with. Flat takes the brake off.

*What moves a run's level* (BALANCE, 2027-01-01): not much. At act 1's boss a
run with a rest behind it stands 0.2 levels over one without, and one with an
elite 0.6 over. Nine runs in ten are within about 1.3 levels of the average. At
1.28 morale a fight for a level, that is 1.7 either way: enough to feel against
4, 8 and 12, and not enough to run away with a run. These are the plain bot's
runs, which don't try to level.

*How often the map's level should rise*, the user's first question, on paper.
One level for the whole of act 1 would be about 6.4. The average squad meets it
at 5.0, so its first fight costs about 2 more than today's, and its boss, met
at 7.7, about 2 less: an act hardest at its start. Steps of three hops do the
same in small. Rising every hop keeps an average run's fights as they are
signed, and what a run has over the average is what its levels buy.

### The cut, put to the user (2027-01-01)

- **193.5a — the lab on a rented box** (`none`): the box scripts run a lab
  command and bring its fights back under the same names. One reading fought in
  both places must be equal, with a control that fails. Each new box is timed
  first (TODO, "A box's pace").
- **193.5b — the dial** (`none`): enemies at the squad's level, the map's, or
  between, the map's a line over each act's hops, with one for the highest.
  Waves, bosses, duellists and camps. Off as shipped, and then byte-identical.
  Predicted: RunSnapshot v54, for the camps' level; no World bump, no stream;
  the smoke fires.
- **193.5c — the settings read** (`none`): the map's level by hop, by act, and
  halfway between squad and map, on the same fights; what a level, a rest and
  an elite then buy; how the weakest quarter of runs fares; each unit well over
  the squad's level, which is the user's question about stormcallers.
- **193.5d — the XP curve** (`none`): today's and the milder one on the best of
  those, the map's line drawn again for each.
- **193.5e — the page** (`stop`): the settings side by side; the user picks
  what to play.
- **193.5f — the map says it** (`batch`): each place's enemy level on the map,
  with the squad's own beside it. Script: does the number match the fight you
  walk into, and can you still read the map; wrong is either.
- **193.5g — the user plays it** (`stop`): on a clean build, for as many runs as
  it takes to say keep, change or drop. Runs on a setting that is kept count
  towards the five.
- **193.5h — it becomes the game** (`none`): the setting on, the tests' seeds
  and the journal corpus taken again, every reading of §190 and §191 again on
  the box, and the curve held by an average run.

*The box.* About 100 CPU-hours in all, an estimate from the kept fights' clocks:
about half before the page and half for 193.5h's full reading. On `cpx42`s (8
cores, $0.1314 an hour, read today) that is 13 to 25 box-hours, the range being
§180's fast and slow boxes: $2 to $4.

*Calls, with leans.* (1) The map's level rises every hop. (2) The XP curve is
read second and chosen on the page; the lean is the milder one if the map rule
holds with it. (3) Waves, bosses, duellists and camps follow the map; recruits,
the port's units and rewards stay with the squad, so that a lead isn't diluted
by every recruit. If the weakest runs then fall too far behind, recruits come at
the higher of the two. (4) The map shows enemy levels. (5) Box time up to $5
for the phase.

### Signed, and the price asked about (2027-01-01)

"Signing the steps and choices 1-4 as leaned, Claude! Where's that price
estimate coming from, though?" So the cut, its reads and calls 1 to 4 are
signed. Call 5, box time up to $5, waits for the answer, and no box is rented
before it. The estimate, taken apart:

| | CPU-hours on the PC | from |
|---|---|---|
| one full reading's fights: encounters 5.5, units 6.9, items 8.0 | 20 | the kept fights' own clocks |
| its whole runs, for events and bits | about 40 | the dates of the kept files: 6,000 runs in 55 minutes on 11 processes, and 3,000 in 45 |
| three settings' encounters (193.5c) | 17 | the clocks, times three |
| a level's and a unit's worth, whole runs for a rest and an elite, the XP curve's saves and fights (193.5c, d) | about 30 | a guess from the sizes of §191's |

So about 110, where the cut said 100. A `cpx42` has 8 cores, and December's line
fought in both places took 0.83 to 0.90 of the PC's time on a fast box and 1.74
on a slow one (BALANCE, "The slowdown on one machine"): 12 to 24 box-hours, and
at $0.1314 an hour $1.60 to $3.20. The cut had taken a box's core and the PC's
thread as equal without looking. §180 went past its approved hours because two
boxes of two came slow, so here $5, about 38 box-hours, is where it stops and
asks.
*Which server* (asked by the user, who remembered them cheaper). They were: the
first box was a `cx43`, 8 cores at $0.0296 an hour. It is in Hetzner's list
today at that price and in stock in none of its three places, nor are `cx53` and
the ARM types. The user picked `cpx42` in its stead at the end of July, and it
ran the same batches in 5 to 6 minutes against about 18
(`archive/post-60-worklog.md`, 68d). Of the shared x86 types in stock the three
sizes from 8 cores up cost about the same a core. `cpx42` is $0.1114 in Helsinki
against $0.1314 in the two places `box-launch.sh` tries first, so 193.5a asks
for Helsinki: 12 to 24 box-hours are $1.35 to $2.70.

*Call 5 signed* (2027-01-01): "Ah, so actually the cheapness I was remembering
was the Helsinki discount, which might postdate our last box run. The plan is
signed!" So `cpx42`s, Helsinki first, up to $5 for the phase, and there it stops
and asks. The old fallback order had the three places at one price.

### 193.5a, the scripts (2027-01-01)

Args that begin with `lab` run the fight lab in place of the fuzz CLI, in
`box-batch.sh` and in a driver's queue. The box keeps what it has fought for its
next batch. A batch brings home the files it wrote or added to, and the fetch
joins them to the fights kept here (`tests/lab/take.ts`). A kept file is named
by what it answers for, the code included, so a fight that both machines have
must be the same one: the join compares every such pair and takes nothing if one
differs. That is the check that the two machines agree, on every fetch.

`box-launch.sh create` times each new box before it gets work (`npm run lab --
pace`): every process plays the same twelve whole runs at once, so the seconds
compare whatever the number of cores. This PC takes 45 s with eight at once.

*Checked* against the fake box that §171's resume mode was built on
(`scratch/1935/harness/`): its 11 scenarios and three for the lab (two lab lines
beside a fuzz line; a failed lab batch; a join that refuses) pass, and six
broken copies of the scripts each fail on the check meant for them. Eleven at
once had failed first, on old scenarios too, from load alone. The real box, and
one reading fought in both places, come with 193.5b pushed.

### 193.5b, the dial (2027-01-01)

`config/enemy-levels.json`: `followMap`, 0 to 1, is how far enemies follow the
map, and the map's level is a straight line over each act, one for a squad's
mean and one for its highest unit. Both are the average squad's (the supply
`now`, 660 runs of the plain bot): mean 4.7 to 7.7, 8.4 to 10.3 and 10.7 to
11.9 by act, highest 4.9 to 10.7, 11.6 to 14.8 and 15.6 to 17.5. The mean
strays from its line by 0.2 of a level at most, the highest by 0.6, so a level
for every hop would buy nothing over two numbers an act.

At 0 no map level is worked out and nothing is added to the save, so the game
is the one it was. A wave takes the place's level for its budget and its cap,
duellists with it; a camp takes it against the hand, which is what it follows
today. A wave adds up one budget, so a place's level can be a fraction; a camp's
and a cap's are rounded.

*Proof.* With the save's version put back to 53 for the check, 0 of 35 journals
differ; with the dial at 1, 35 of 35 do. At 54 all 35 end hashes move, which the
version alone does, and the corpus's baseline is taken again. Predicted and met:
RunSnapshot v54, no World bump, no stream.

For 193.5c the lab has `settings` (a list of patches side by side: the fights as
they came, the whole squad moved some levels, each unit well over the squad,
whole runs and a rest's XP), `average` (the lines above, from any supply) and a
`supply` played under a setting. Tried on 40 runs, for faults only.

### 193.5a, on a real box (2027-01-01)

The first `cpx42` in Helsinki was ready in 94 seconds and timed 40.6 s on the
pace leg, against the PC's 45 s. Its first batch then refused to join the fights
here: the same 40 runs had made a supply with another id. All 394 saves were the
same once unpacked, with the same charges, and differed in one byte: gzip's
header names the system it ran on, and the id is over the packed bytes. `pack`
now writes that byte as "unknown". The refusal is the check's first failing case
on real data, and the driver held the box as it should. The box was destroyed
and the queue starts again at the commit with the fix, so box A's first hour is
paid twice ($0.11).
