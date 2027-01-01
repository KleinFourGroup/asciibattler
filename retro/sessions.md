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

### 2027-01-01 — session `e7fcc16a`, §189 to §193 (the fight lab, built and proven)

The same session that ran Round 15, compacted several more times. One report
for five phases, since none was closed until the last; what I say of the
earlier ones comes from the worklog, the friction log and the summaries, not
from memory.

1. *Missing from the orientation:* nothing for the work itself. The sheet's
   bands didn't say they were turns (filed).
2. *Norms in conflict:* "keep going between stops" against a step that only
   another session could do. The app won't start one on a turn nobody typed,
   so the blind test waited for a click.
3. *Pulls to claim more than verified:* three I can name. A reason for a wrong
   sign, written before looking (filed). The lab's plain bot described from
   memory in BALANCE, and committed (filed). And in this close I had written
   that a full reading "takes minutes", and that the blind step waited
   "overnight"; the kept fights hold over thirty CPU-hours of readings, and the
   copy's files are dated minutes after the card. Both went before the commit.
4. *Waste:* two or three reruns of a few minutes on arms that weren't what
   their names said (filed), and one reading set off by my own deletion
   (filed).
5. *For the next session:* `scratch/193/carry.py` carries kept fights over to a
   new name when code changed and play didn't; prove that first
   (`scripts/perf-oracle.sh`, and `rekey.py` beside it, which compares kept
   fights with refought ones). The blind copy, `../asciibattler-blind` with its
   sealed file beside it, is still on disk; its `node_modules` is a link into
   this repo and has to be unlinked before the folder goes.
6. *Room to ask, disagree or change approach:* yes. The user questioned the
   curve I had carried over from an old signature and signed another, which
   made the round better, and dropped a bar of mine as too precise for what
   they remembered. I noticed no wish to pause or stop.
7. *What supported the work:* writing down what would count as a pass before
   running it, and then a seal somebody else had made. It was the first time
   here that I could be shown wrong by something I couldn't see. I'd want that
   again. This is my reported response.

## Phases 189 to 193 — summary

One session, `e7fcc16a`: the fight lab specified, built, read and proven, and
the balance board retired. Its entry names three claims that outran their
evidence, one of them committed for a few minutes, and several arms that
measured something other than their name, each caught before a decision
rested on it. Eight slips and two papercuts filed, no `distress`.
