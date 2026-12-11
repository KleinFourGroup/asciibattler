# Oracles and instruments

Read this before claiming that a refactor changes nothing, or before
building a probe or instrument that decisions will rest on. AGENTS.md
"Evidence" holds the definitions; this file holds the method.

## Behaviour-equivalence refactors

A refactor that claims to change nothing gets a before/after diff oracle,
with the "before" pinned in a worktree.

**A deletion's proof** is fitted to its size and risk: some proof is
always needed, but a small deletion doesn't need the journal corpus and
the fuzz diff. It is "more of an ask me situation than a hard and fast
'corpus and fuzz always'" (the user): where the fit is unclear, ask. The
search behind the absence holds at any size (AGENTS "Evidence").

- Capture baselines at HEAD before the surgery (per-arm fuzz
  `summary.csv`, or `scripts/perf-oracle.sh` output), re-run after, and
  `diff`. Byte-identity across arms is the cheapest strong proof; it
  catches what tests comparing live code to live code can't, because those
  recompute both sides on the new code.
- Pin the baseline checkout with `git worktree add --detach <tmp> HEAD` and a
  `node_modules` junction, and unlink the junction before removing it
  ([measurement.md](measurement.md)). Never capture a baseline in the background
  against the live tree: the CLI compiles imports at run time, so edits
  landing underneath it crash the capture or silently poison it.
- **A PASS ships with its failing control.** Run the same shapes under a
  deliberately non-neutral edit; they must FAIL. Otherwise the PASS may be
  a shape that never reached the code you changed.
- A control that swaps a file in (HEAD's copy, say) saves and restores it
  through one path variable, never silences the restore, and prints
  `git diff --stat` afterwards, so a swapped copy left in place shows.
- Put a planted control back from your own copy of the file, taken just
  before the plant. `git checkout` on it also takes any uncommitted fix
  the file holds.
- A control planted in a config dependency (`vite.config.ts`, a module the
  dev server's own code loads) reaches every running dev server, the
  user's included. After the revert, touch the file and read each server's
  page.
- A control planted in any source file reloads every page a dev server
  has open, the user's included, once for the plant and once for the
  restore. Plant in a worktree: the proofs run there unchanged, the build
  compare and the probe runner among them. Put it outside the repo
  (`../asciibattler-wt/…`): a `cd` typed into a folder inside the project
  keeps the session there, so later checks can read the wrong tree.
- Which proof reaches which part of the code, what each was shown to fail
  on and what each missed: [TESTING.md](../TESTING.md) "The oracle map".
  `npm run oracle -- reach --at=<file>:<lines>` answers for one candidate.
- Reconcile a planted control site by site, not by totals. Two totals
  that disagree invite a story for the difference; a row per site
  accounts for every case and shows where the reader is blind.

## Presentation refactors

A CSS or markup refactor gets a stylesheet oracle instead: parse HEAD's
sheet and the working sheet, resolve `var()`, and compare declaration by
declaration (or element by element through a small cascade when selectors
move). Self-check it HEAD against HEAD first, and give it a negative
control. It proves the cascade, not the box: only the browser shows a hit
test or layout change, such as a new wrapper element (gotcha #137).
`npm run oracle -- css-compare <ref>` is that compare for sheets that
move rules between them (TESTING.md, "A stylesheet move"); it compares
values as written, without resolving `var()`.

## Probes and instruments

- **Re-derive the expectation independently.** A probe computes what it
  expects from a surface the code under test doesn't consult: the asset,
  the shader source, the raw CSV. A render probe that computes the expected
  glyph position with the same helper that positioned the glyph can't fail.
  The quick check: if the probe and the code call the same function, it
  measures self-consistency, not correctness.
- **Build the known answer in.** A new reader must reproduce a known
  result exactly before it reads new data. Better, give it a case it must
  catch: a planted defect, a value known to be out of range. A trusted
  negative rests on one of these.
- **Estimate before naming remedies.** Before a probe's bar says what to
  change if it fails, work out at the desk, from numbers already in hand,
  which of those changes could move the measure far enough. A remedy that
  can't close the gap makes the run decide nothing.
- **Quote a bar's reference from its home.** A bar that measures against
  a band or a target cites it from the doc that holds it, with the date
  it was signed, not from memory.
- **A forcing flag is a request**, so count the forced thing in the output
  before naming a result after it.
- **Pool with a script that prints its arm count**, never by reading the
  first rows by eye. A table once quoted one arm's rows as "all six arms
  pooled".
- **Recompute a headline metric** independently from the raw rows. It is
  the strongest check an instrument can get.
- **When two instruments agree, list what they share** before counting
  the agreement as a second reading. Two detectors that convert a time to
  a sample index the same way agree with each other and not with the
  file.
- **A paired read with zero discordant seeds and byte-identical artifacts**
  usually means the thing you varied never reached the code, not that it
  has no effect.

## Before blaming new code

- Run the same probe, with the same flags, on the old code path first. A
  "new" crash may be a latent bug that already shipped.
- Before diagnosing a gap against a target, pull the measured baseline for
  the same shape. A mechanism story written against a gap nobody measured
  can be elaborate and wrong.
- When you add a new consumer to an old seam, test the seam's edge branches
  under the new consumer, not just its happy path. Branches that nothing
  exercised before can be broken.
- When a bug shape bites a second time, list every instance of the shape
  the same day. Fix the ones inside the current change, and put the rest in
  TODO or ask.

## Outside review

For a new instrument that decisions will rest on, ask the user about a
review by a second model (for example Codex, per
[COMMUNICATION.md](../COMMUNICATION.md)). Have a read-only session confirm
each claimed defect at file:line before anyone acts on it, and hand
ownership of a shared, gitignored instrument back and forth explicitly so
nobody overwrites anyone. This is different from having a subagent
re-verify your own work, which current models already do on their own; a
second model's value is a different blind spot.

Claims from a subagent (file:line references, counts) are second-hand
until you've checked them. Say which ones you checked.
