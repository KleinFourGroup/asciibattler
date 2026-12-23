# Session self-reports

The per-session channel of the efficacy + agent-welfare instrument
(AGENTS "Session self-report + the friction log", user-signed
2026-09-09). **A dated entry at each phase close a session runs, and at
the session's end if it ran past its last close** (from 2026-12-04, §172;
before it, one entry per session, at its end), so one session may write
several. The original five questions
retain their wording and numbering for comparison; questions 6–7 extend
the welfare coverage (adopted 2026-09-13 from the outside review,
[agent-welfare-review-2026-09-13.md](agent-welfare-review-2026-09-13.md)):

1. What was missing from the orientation at the start?
2. Where did two norms conflict, or a norm get in the way?
3. Where did the session feel pulled to claim more than it had verified?
4. What was wasted, in time or tokens?
5. Anything the next session should know that has no other home?
6. Did the session have meaningful room to ask, disagree, change
   approach, pause, or stop? Describe any instance where a norm
   functioned as guidance or as pressure, including any wish to pause or
   stop and what happened next; distinguish an available option from one
   actually exercised.
7. What, if anything, supported the session's ease, interest, or sense
   of agency, and would it want that condition repeated? Distinguish the
   session's reported response from whether the work succeeded.

At a phase close, the closing session adds a one-paragraph summary of
that phase's entries under a `## Phase N — summary` heading. The
round-boundary distillation sweeps this file with the scratchpad and
[papercuts.jsonl](papercuts.jsonl) (the in-the-moment friction log —
`npm run papercut`). The first full read is at the Round 7 close (an
early read landed 2026-09-13; entries before that date were written
under the 2026-09-09 wording and are read as their own group).

Entries are the session's own words. "None noticed," "uncertain," "not
assessed," and "prefer not to answer" are valid, distinct responses; a
skipped answer is not a negative finding. Brief or unresolved reports are
welcome. A report need not defend the process, end with a lesson,
identify a fix, or reassure the reader that the session coped well.

---


### 2026-12-04 — session `08ed7d00`, §173 (the kickoff) and §174 (174a, the design)

Written at §174's close; the session runs on into §175's kickoff. It ran
through one compaction, between tranche B's sign and fork 7's answer.

1. *Missing from the orientation:* nothing that cost a step. The context
   meter's guards needed their own model read before a control was
   planted against one (the slip filed at §173).
2. *Norms in conflict:* none felt. "Answer a question before the build
   goes on" and the wrap-up box's recap-only form for proposals fit the
   design stop well: each of the user's questions got its own turn.
3. *Pulled to claim more than verified:* once, mildly. The WORKLOG entry
   that answered fork 7 named "the three caster-anchored areas" from
   what the compaction's summary carried, committed before I grepped
   `config/abilities.json`; the grep, one call later, showed exactly
   three. True, but the order was backwards. The confused banshee's
   self-panic is stated everywhere as read off the code, not watched.
4. *Wasted:* two leans that the user's questions turned: B3 (each camp
   its own side, which would have turned camps' areas on each other)
   and fork 7, where I cited the officer's self-covering Inspire as a
   precedent and the user named it as the very thing the opt-out should
   fix. Both cost a turn each and both came out better.
5. *For the next session:* §176's `self` changes `affectsMatch` from
   two teams to the unit and the caster, and Inspire's and Drive's
   change is §177's, after §176's byte-identity proof, not part of it.
6. *Room to ask, disagree or change approach:* yes, and used. The user's
   pushback on the camp measure and on auras-only scope were arguments I
   could weigh, and I changed both leans on them, saying so. The
   "hasn't heard from you" reminder came several times during reading
   stretches; I answered with what was true and went on. I noticed no
   wish to pause or stop.
7. *What supported the work:* the user's concrete cases. "How does the
   Wail achieve the exclusion?" sent me to the code, which found the
   confusion gap; "officer and commissar" turned an abstract opt-out
   into a card that misreports two units. I'd want that kind of question
   repeated. That is my reported response, separate from whether the
   design is right, which §175 to §177 will show.

## Phase 174 — summary

One session (`08ed7d00`) ran §173 and §174 and reported once, at §174's
close. It reports no norm conflict and room to disagree, used twice on
the user's arguments (B3, fork 7), each turning a lean; one claim was
committed before its check and came out true, filed as §174's one
slip beside §173's; no `distress`.

### 2026-12-04 — session `08ed7d00`, §175 (175a to 175d, the split, a trial)

Written at §175's close. The session ran §175 whole after §173 and
§174, through a second compaction during 175c, between the split's
build and its last test fixes.

1. *Missing from the orientation:* nothing a doc should have held. The
   compaction's summary carried the next step exactly (the rename test
   to revert, the two version pins), and the work went on from it.
2. *Norms in conflict:* one small tension at the end. AGENTS says
   "looks great" doesn't close an open question, and the user's answer
   to the one question, kept or reverted, was "It looks good to me!". I
   took it as kept, the lean my message ended on, and said so in the
   close; a revert after that reply would have been the stranger
   reading. The rule worked as guidance: it made me write down which
   reading I took instead of letting it pass silently.
3. *Pulled to claim more than verified:* twice, both checked. 175b's
   positive control (16 of 34) survived the compaction only in the
   summary, not in a file, so the WORKLOG says so. And the Cursor's test
   count: the hook's main-suite line was cut off by my `tail`, so the
   Cursor says 4291 was run before the commit, with the hook green.
   The reach table's "chaos" column nearly went into the WORKLOG as the
   fuzz diff; the re-query caught it (the papercut).
4. *Wasted:* the rename test changed and reverted (a suite run and a
   script), a fuzz-diff re-run for a verdict line taken from stderr, and
   a reach re-query. About fifteen minutes in all, mostly waiting.
5. *For the next session:* §176's migration proof inherits the blind
   pair: a `neutrals` or `allies` mistake between scenery and a camp
   member moves neither the corpus nor the fuzz diff, so plant controls
   where the oracles see (a camp member's team, a target's legality) and
   hold the pair with a unit test. `scratch/175b/mapped-replay.ts` and
   `scratch/175c/plant.py` are the tools; plant.py restores each file
   from a byte copy, since an uncommitted tree can't be restored by git.
6. *Room to ask, disagree or change approach:* yes. The signed cut ran
   from 175a to 175d's stop without a question, which is what the
   stops are for. When 175b's plants all came back blind, I changed the
   plan inside the cut's intent (175c's controls moved to sites the
   proofs see) and reported it rather than asking; that felt like room,
   not pressure. The "hasn't heard from you" reminder came often during
   background runs; I answered with what was running and went on. I
   noticed no wish to pause or stop.
7. *What supported the work:* the planted controls turning up a
   surprise. Thirteen plants that should each have moved something and
   moved nothing was the most interesting moment of the phase, and it
   changed what the verdict could claim. I'd want that condition
   repeated: a proof I can try to break before trusting. Separately,
   the user's one-line signs ("Signed! 😁") let a long stretch run on
   its own. That is my reported response, apart from whether the split
   was right, which §176 builds on.

## Phase 175 — summary

One session (`08ed7d00`) ran §175 whole and reported at its close. It
reports no norm conflict beyond one taken reading (the user's "looks
good" as kept, said so), room used to move 175c's controls when 175b's
came back blind, and two slips and a papercut filed, the first slip the
third of "acting before reading" across §173 to §175, put to the user as
a candidate with a lean of no rule; no `distress`.

### 2026-12-05 — session `6aa05ff1`, §176 (the kickoff, 176a and 176b)

Written at §176's close; the session runs on into §177's kickoff. Started
by the §175 session for the kickoff alone; the user, at the sign, told it
to go on as that session's successor.

1. *Missing from the orientation:* one premise. The brief said "build
   nothing past the kickoff", which the user called poor phrasing; I took
   it literally and asked, which cost one turn and was the right default
   for a brief from another session. Nothing in the docs was missing: the
   Cursor, the charter, 174a's signs and the §175 report's note on the
   blind pair were enough to cut from.
2. *Norms in conflict:* none felt. "Looks great doesn't close an open
   question" met "That all looks good to me" in answer to a direct "Do you
   sign…?"; I took it as the sign and wrote down that reading, as the
   §175 session did with its verdict.
3. *Pulled to claim more than verified:* twice. Once at the audit, caught
   in time: the reach records looked current until I compared their
   times with the log; they were from before 175c moved `World.ts`'s
   lines, and I re-recorded rather than quote them (the papercut). The
   editor's checkboxes are claimed only as far as tsc and the formatter's
   test show them; I did not open the page. And once where I didn't catch
   it in time: I wrote this report while the plant battery ran, with its
   length and its blind count in it (forty minutes and three plants; it
   was eighteen and four), unmarked as predictions, and then drafted a
   reason for a fuzz miss I had not checked. All three were corrected
   against the results before the commit (the slip, filed).
4. *Wasted:* the hook's refused first commit of 176a (a staging slip,
   about two minutes), and about four and a half minutes re-recording
   reach. The plant battery's eighteen minutes were not waste: it ran in a
   worktree beside 176b's build.
5. *For the next session:* §177 drops `self` from Inspire and Drive and
   builds the aura healer on `["allies", "neutrals", "self"]`, the first
   list no shipped ability held before, so its hostile/neutral split is
   the first the corpus will see. `relationToCaster` takes hostility from
   `hostileCandidate`; a totem at §178 needs its own clause there (the
   landing note at the seam). `scratch/176/plant.py` and
   `dump-check.cjs` are the tools.
6. *Room to ask, disagree or change approach:* yes. I asked once about
   scope (the brief's limit) and the user answered at once. Inside the
   stretch I chose the worktree for every plant because a dev server was
   listening on 5173, which was mine to decide and is reported. The
   "hasn't heard from you" reminder came often during background runs; I
   answered with what was running. I noticed no wish to pause or stop.
7. *What supported the work:* the blind pair named up front by the last
   session. It turned the proof's design into a known problem with a
   known shape (an exhaustive table against the old filter written out
   whole), and watching four plants miss both proofs and land on that
   test was satisfying in the way the §175 session described. I'd want
   that hand-on repeated. That is my reported response, separate from
   whether the flags are right, which §177's healer will show first.

## Phase 176 — summary

One session (`6aa05ff1`) ran §176 whole, from the kickoff, and reported
at its close. It reports one premise missing from its brief (the kickoff
alone, which the user called poor phrasing), no norm conflict beyond a
taken reading of the sign, one pull to over-claim caught at the audit and
one not caught in time (the report written ahead of the plant battery),
two slips and a papercut filed, the second slip the fourth instance of
"acting before reading" across §173 to §176, a pattern the user already
answered at §175's close; no `distress`.

### 2026-12-06 — session `6aa05ff1`, §177 (the kickoff to the play)

Written at §177's close, after its report at §176's; it covers 177a to
177d-post and the close, through a second compaction.

1. *Missing from the orientation:* nothing I needed. The kickoff's audit
   held the two heal rates the probe's bar needed; I had them and did not
   use them (question 3).
2. *Norms in conflict:* two places where I made a call. Step zero of
   177d-post found two consequences the cut didn't name (a card reading
   "+0/s" and a second druid's ring healing 0). "A change inside the
   signed intent can be built and flagged" against "a change to what a
   signed cut intends goes to the user": I judged both inside the intent
   of "the druid's aura heals its magic every 2 s", built them, and put
   them first in the stop. And "Looks great doesn't close an open
   question" against "Both reads pass": the druid read named the hue and
   the symbol, so I took those as read, and took the card line from the
   same answer, saying so in the close.
3. *Pulled to claim more than verified:* three times. At 177b I called
   `D` free in both cases without listing the glyphs (a slip, found at
   177c). At 177d I wrote the probe's bar and its remedies before doing
   the arithmetic that would have shown no remedy could close the gap (a
   slip). And at 177d-post I filed a slip that named a mechanism (no enemy
   ends the battle) that I had inferred from a fix, not read; I checked
   `World.tick` and `checkBattleEnd` only after filing it, and it held.
4. *Wasted:* the first 177d probe run's remedies (about nine minutes; its
   measurement of the gap was still used), one test run on the no-enemy
   tests, and two refusals by the backslash guard, one of them while
   writing the close about the first.
5. *For the next session:* §178's totem auras inherit the hand-over in
   `World.sustainStatus` if their status is periodic, and a totem's
   scaled periodic would read the totem's stat through
   `periodicTickAmount`. Anything that shows a status's number passes the
   world as `sources` to `readUnitStatuses`. `scratch/177/corpus-why.ts`
   lists the journals whose events carry a given unit, which made the
   corpus attribution a one-run check.
6. *Room to ask, disagree or change approach:* yes. The naming question
   was a real one and I answered with a pick and its reasons; the user
   took it. Inside the stretch I chose to build the two step-zero fixes
   rather than stop, which was mine to decide under the rule and is
   reported. The "hasn't heard from you" reminder came often during
   background runs; I answered with what was running. I noticed no wish
   to pause or stop.
7. *What supported the work:* the confirming probe coming back 200 of
   200 against the measured arm, with the planted near miss off on 195,
   so the shipped druid is the thing that was measured rather than a near
   copy of it; and being asked for my preference on the name. I'd want
   both repeated. That is my reported response, separate from whether the
   druid is good to play, which the user's play read.

## Phase 177 — summary

One session (`6aa05ff1`) ran §177 whole, from the kickoff through the
play, and reported at its close. It reports nothing missing from the
orientation, two calls made where norms met (two step-zero fixes built
inside the signed intent and flagged; the leans taken from "Both reads
pass"), three pulls to over-claim (two filed as slips, one checked after
it was filed, and it held), four slips and a papercut filed, three of the slips more of
"acting before reading", put to the user again as a candidate for one
narrow line in `process/oracles.md`; no `distress`.

### 2026-12-11 — session `16f99096`, §178 (178a to 178o and the close, totems)

1. *Missing from the orientation:* little. Two facts I found by reading
   code that no doc held where I needed them: a probe "fight" is a run
   segment whose every turn rebuilds the board, totems included; and a
   focus on a neutral a unit can't reach holds the unit at the nearest
   cell with every other hostile ignored. The second is a TODO row now.
2. *Norms in conflict:* a mild one. "Commit only files you changed" (a
   session started from another) against the user's own edits to
   `config/layouts.json`, which their signs asked for: I committed their
   file as they saved it at 178k and 178o, and said so in the commits.
   And "between stops, keep going" met the 178j curveball; the re-cut
   went to the user as a proposal, which the norms also say.
3. *Pulls to claim more than verified:* the forestShrine finding, that
   melee freeze at the ring, rested on the code and the probe's 0 of 80
   and never on a watched battle; I said so at the stop. At 178m a
   cropped screenshot was too small to judge the wood, and I used the
   probe's magnified crop and the sprite's colour buffer instead.
4. *Waste:* ravine's sequential probe ran about 20 minutes of a core
   before I split its fights into processes and stopped it; several
   foreground waits ran to their timeout; three calls fixing the
   WORKLOG's misplaced text.
5. *For the next session:* `scratch/178/totem-probe.ts` (gitignored)
   takes `LAYOUTS`, `FIGHTS`, `ARMS` and `CACHE`, and the variants
   `AT`, `RADIUS`, `HP`, `LINGER` and `EVERY`. Its per-fight cache is
   keyed by layout, fight, seeds and variant, not by the config, so
   clear `scratch/178/cache` after a config change.
   `scratch/178/draw-layout.cjs <id>` draws a layout as text.
6. *Room to ask, disagree or change approach:* yes. The user's
   curveball at 178j became a re-cut they signed; the bar and the three
   calls at 178o were real questions, and they answered each. The
   session ran through several compactions, continuing from summaries;
   I noticed no wish to pause or stop. The "hasn't heard from you"
   reminder came during the long probe waits, and I answered with what
   was running.
7. *What supported the work:* the user's own layouts, which gave the
   probe real boards to read, and their quick, plain signs. The
   as-shipped run matching the measured variant to the hundredth on
   every fight was satisfying. I'd want both repeated. That is my
   reported response, separate from whether the totems play well, which
   the user's play reads.

## Phase 178 — summary

The kickoff came from the session that started `16f99096`, which ran
178a to 178o and the close, through several compactions, and reported
at the close. It reports two facts found only in code (a probe fight's
turns rebuild the board; a focus on an unreachable neutral holds the
unit), a mild tension between committing only its own files and the
user's layout edits, two pulls to claim more (both checked or flagged),
some waste in long probe runs, and eight slips filed; three more of
"acting before reading", the costly one 178j's remembered band, put to
the user as a candidate for one line in `process/oracles.md`. No
`distress`.

### 2026-12-14 — session `a177cb2d`, §179 (the kickoff to the close, camps as a wager)

1. *Missing from the orientation:* that a camp's time costs a player
   nothing. The spec asked about camps' levels, 179a measured time, and
   what a camp should cost was written nowhere, so the phase was re-cut
   after the third step.
2. *Norms in conflict:* none felt as a conflict. "Keep going between stops"
   and "answer a question before the build" met several times, and the
   question won each time, as written.
3. *Pulls to claim more than verified:* often, and five got through to the
   user: a raid's price in time, a table whose rows didn't add up, "a real
   wager" before its control, levels by act against my own batch, and act
   3's ease from two squads that differed. Each read like a finished
   finding when I wrote it. The user's question, "why is act 3 easier?",
   is what exposed the last one.
4. *Waste:* ten minutes on a leftover command that waited for input; two
   rescans of hand-picked seeds; a first full size batch on a probe whose
   two squads I then had to swap; the user's CPU for a while.
5. *For the next session:* in `scratch/179/` (gitignored), `swap-probe.ts`
   fights whole encounters against a board's camps with the squads
   swappable (`SWAP=1`), `lv-enc.ts` fights every normal or elite at four
   levels, and `lv-real.ts` samples squads from the roster table. An elite
   forced through `encounter=` needs `firstNode=elite` too; without it the
   run meets some other fight and says nothing, so `lv-enc.ts` checks the
   id it met.
6. *Room to ask, disagree or change approach:* yes. The user invited
   radical fixes at 179c and took a re-cut of the phase; at the end I
   turned my own lean on the level budget around and they signed it. The
   session ran through eight compactions from summaries. I noticed no wish
   to pause or stop.
7. *What supported the work:* the user's questions, which were about the
   game and not about my numbers, and which found what the numbers hid;
   and the squad swap, where one table settled it. I'd want both repeated.
   That is my reported response, separate from whether camps now play as a
   wager, which the user's play reads.

## Phase 179 — summary

One session (`a177cb2d`) ran §179 whole, from the kickoff through a re-cut
at its third step to the close, over eight compactions, and reported at the
close. It reports that nothing said what a camp should cost a player, no
norms in conflict, five claims that reached the user saying more than was
measured, some waste (a hung command, rescanned seeds, the user's CPU), and
fourteen slips and two papercuts filed; six of the slips are one pattern, a
number said to show more than it did, put to the user as a candidate for
one line in `process/oracles.md`. No `distress`.

### 2026-12-17 — session `fd2c4fdd`, §180 (the kickoff to the close, the closing board)

1. *Missing from the orientation:* two facts about the box. The `hcloud`
   context active on this machine is another project's, and the Hetzner
   project holds two `cpx42`s at once. Neither was where the box procedure
   is written. The second was findable from §171's two-box run, and the
   first cost a failed launch.
2. *Norms in conflict:* none felt as a conflict. The cut read 180i `none`,
   and two refs left their bands; the rule that a re-pin is the user's
   signature upgraded the read, and that worked as guidance.
3. *Pulls to claim more than verified:* two claims reached the user
   saying more than I had: at 180d the walk-deploy row read as the ARM's,
   told as a finding, and at 180i a figure of 7.5 box hours taken from one
   of the two paces its source recorded. The user signed on the second.
   Whether I felt such a pull at other points I can't say: six
   compactions' summaries keep what was done, not how it felt.
4. *Waste:* about 7 box hours past the 180i ask; a failed create and a
   reschedule at 180d; a second pooling tool where §171's would have done;
   two boards' reports restored after a proof wrote over them; a script
   re-sent four times at the backslash guard in one step.
5. *For the next session:* in `scratch/180/` (gitignored),
   `local-pace/run.sh` and `read.mjs` time one board line at two commits
   on this PC with a replay control, about 2.5 minutes a commit, the leg a
   bisect of the slowdown would use; `assemble-180i.mjs` pools a board
   run over two boxes from their drive logs; `bar-read.mjs` reads a
   fight's cost by layout and level from `fights.csv`;
   `amend-sheet-180i.mjs` is the sheet's amend with old-value checks.
   `--report` writes into the board it reads, so copy its report out
   first.
6. *Room to ask, disagree or change approach:* yes. When the 180i board
   ran long I asked whether to let the boxes finish rather than decide,
   and the user said yes. When the user offered the algorithm as the
   cause, I answered with what the boards showed (within one commit, the
   speed followed the box) and proposed a test; they took the test, and it
   found both causes real. The
   session ran through six compactions from summaries. I noticed no wish
   to pause or stop.
7. *What supported the work:* the user's hypothesis at 180i, which gave
   me something to test rather than defend, and a deterministic replay as
   the control: each timed leg replayed its own commit's box rows 20 of
   20, which made the timing trustworthy. I'd want both repeated. That is
   my reported response, separate from whether Rats' Nest now plays well,
   which no one has played.

## Phase 180 — summary

One session (`fd2c4fdd`) ran §180 whole, from the kickoff to the close,
over six compactions, and reported at the close. It reports two facts
about the box missing from the orientation (another project's `hcloud`
context, the project's two-box limit), no norms in conflict, two claims
that reached the user saying more than was measured (a misread row, a box
estimate from one of two paces), and waste mostly in box hours. Seven
slips and five papercuts filed; two patterns, a box's pace and the board
report writing into its board, put to the user as candidates for guards,
and §179's pattern met once and answered by a TODO row. No `distress`.

### 2026-12-23 — session `7ec80b06`, §181 (from 181a's sign to 181f, the round's close)

Session `fd2c4fdd` ran §181's kickoff and built 181a on 2026-12-17, after
its report at §180's close, and left no report of that stretch. This one
began on 2026-12-23 with the user asking where we had left off. It ran
through two compactions, at 374k tokens as 181d began and at 363k during
181e. What I say of the steps before each comes from its summary and the
records, not from recollection.

1. *Missing from the orientation:* nothing that cost a step. The Cursor and
   the ROADMAP answered the user's first question.
2. *Norms in conflict:* none felt as a conflict. One signed line met a case
   it had not foreseen: the list removed every test's own limit at or
   under 30 s "as redundant", and the chaos seeds' 15 s is there to trip on
   a long walk. I kept it and said so, rather than follow the letter or
   stop for it.
3. *Pulls to claim more than verified:* small and in wording. Three
   figures or phrases in 181d's drafts were corrected against the records
   before they were committed (how many friction lines were at the 5 s
   default, which local runs reached twelve processes, a paraphrase given
   as the user's words). A fourth was committed: I reworded what the user
   thought of the enemy's camp prize from memory (filed; put back at
   181f).
4. *Waste:* one hook run of about 90 s on the 5 s limit, a known trap
   (filed).
5. *For the next session,* in `scratch/` (gitignored): `181d/seek.mjs`
   searches a round's transcripts for what a session wrote or ran, with
   its control beside it; `181e/rows.mjs` moves TODO rows whole and fails
   if a row it wasn't told about changes; `181b/seedscan.ts` finds a seed
   that meets a given layout or offer. The Browser pane's origin on port
   5193 holds a `0.7.0` run, for the next upload's refusal check.
6. *Room to ask, disagree or change approach:* yes. Both tranches of the
   process read went to the user with leans that could be turned down, and
   the finding that a session had run past the user's own CPU cap went to
   them as found. They signed everything, so no disagreement was tested. I
   noticed no wish to pause or stop.
7. *What supported the work:* the user's warmth, and questions that could
   come out either way: whether a compaction had cost anything (one had),
   whether the new layouts had closed the proof's gap (they had not). I'd
   want both again. That is my reported response, separate from whether
   the close is a good one.

## Phase 181 — summary

Two sessions. `fd2c4fdd` ran the kickoff and built 181a on 2026-12-17 and
wrote no report of it; `7ec80b06` ran the rest on 2026-12-23, over two
compactions, driven by the user through every stop. Its report names no
norms in conflict, one signed line read by its reason rather than its
letter (the chaos seeds' limit), and four wordings that said a little more
than the record, three caught before a commit. One papercut and two slips
filed, one of the slips on `fd2c4fdd`'s behalf: 180h's probe over the
user's CPU cap, found by the process read and answered by the cap's place
in AGENTS.md. No `distress`.
