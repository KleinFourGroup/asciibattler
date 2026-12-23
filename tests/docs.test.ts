import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Structural guards for the docs, so two recurring rot patterns get caught at
// `npm test` time instead of accumulating until a manual audit:
//   1. HANDOFF bloat — the living session doc accreting verbose per-phase
//      detail (it reached 600+ lines before the 2026-06-07 trim).
//   2. Doc-tree drift — the source tree in ARCHITECTURE.md listing files that
//      no longer exist (closes the TODO "catch doc-tree drift" item).
//   3. HANDOFF read-limit bloat — even WITHIN the line caps, packing enormous
//      lines pushes the file past the agent Read-tool token budget (~25k): it
//      hit ~30k tokens / ~69k chars at only 120 lines on 2026-06-16, unreadable
//      in one call while passing both line caps. The line metric is blind to
//      density, so we also cap CHARACTERS (a tokenizer-free proxy for tokens).
//   4. TODO-as-log — completed TODO items accreting forensic essays (the
//      2026-07-06 demotion pass found 400-word ✅ blocks, plus three items
//      still marked OPEN that had shipped weeks earlier).
//   5. The CLAUDE.md auto-load pointer vanishing — Claude Code auto-reads
//      CLAUDE.md, NOT AGENTS.md (a month of stale AGENTS status proved it);
//      lose the @-import and every session silently stops loading the norms.
//   6. ROADMAP-as-log — the pre-protocol failure mode (Phases H→46 all did
//      it): the plan accreting verbose ✅ as-built blocks until it IS the
//      worklog. The 2026-07-06 planning stack moved narrative to WORKLOG.md;
//      legal ROADMAP mutations are one-liners + a pointer, so growth stays
//      bounded. (Landed with the Economy roadmap at the Cluster-3 kickoff,
//      as the note here promised.)
//   7. DRIVER-HANDOFF-as-log — the driver trial's state lived in a per-phase
//      log, and §124's reached 889 lines with four state sections, each
//      added on top of the last. The state was then rewritten in place and
//      capped here until the role retired (2026-10-24); the file is in
//      archive/driver-trial/.
//   8. Dead links — a moved or deleted file leaving the docs that link it
//      pointing nowhere (five in the live docs at the Round 8.5 close, found
//      by a hand-run check).
//   9. Home paths — tracked files naming the user's home folder in a public
//      repository (19 places in 11 files when it was found, swept by hand).
// All are forcing functions: when one trips, do the cleanup it points at — or
// bump the threshold deliberately if the growth is legitimate.

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
// A file's LINES, as an editor or `wc -l` counts them: the trailing newline
// terminates the last line, it does not start another. (Until 2026-09-20 a
// 500-line file read 501 here and bounced two hooks one line under the cap —
// an off-by-one in the ruler, not a wider cap: 500 now means 500.)
const lineCount = (s: string) => s.replace(/\r?\n$/, '').split(/\r?\n/).length;

describe('docs hygiene', () => {
  // The rule (planning.md "HANDOFF upkeep"): only the in-progress phase stays
  // verbose in `Current state`; every completed phase is one terse line + an
  // archive pointer. These caps have generous headroom over the current size
  // (~131 total / ~73 in Current state at the 2026-06-07 trim) — tripping one
  // means completed phases were left verbose.
  const HANDOFF_MAX_LINES = 250;
  const CURRENT_STATE_MAX_LINES = 120;
  // The Read-tool token budget is ~25k. At the density observed on 2026-06-16
  // (~69k chars ≈ 30k tokens → ~2.3 chars/token), 48k chars ≈ 21k tokens —
  // comfortably under the cap, with headroom for growth between cleanups. This
  // guards the failure mode the line caps miss: few but enormous lines.
  const HANDOFF_MAX_CHARS = 48_000;
  // The 2026-09-09 trim (user-signed): "## Closed rounds" had grown to 21k
  // chars — 44 % of the file — one appended paragraph per close, none ever
  // leaving. The rule is now ONE LINE per round (the paragraphs live in
  // archive/closed-rounds.md, append-only). Ten rounds ≈ 4.5k chars; the cap
  // leaves room for Rounds 7 → 12 plus their .5 insertions at the same shape.
  // The lines since grew longer and it tripped at Round 10; when it trips,
  // the oldest lines fold into the last one (planning.md "HANDOFF upkeep").
  const CLOSED_ROUNDS_MAX_CHARS = 8_000;

  it(`HANDOFF.md stays under ${HANDOFF_MAX_LINES} lines`, () => {
    const n = lineCount(read('HANDOFF.md'));
    expect(
      n,
      `HANDOFF.md is ${n} lines. Demote completed-phase "Current state" entries to one line + an archive pointer (planning.md "HANDOFF upkeep"), or bump HANDOFF_MAX_LINES deliberately.`,
    ).toBeLessThanOrEqual(HANDOFF_MAX_LINES);
  });

  it(`HANDOFF "## Current state" stays under ${CURRENT_STATE_MAX_LINES} lines`, () => {
    const lines = read('HANDOFF.md').split(/\r?\n/);
    const start = lines.findIndex((l) => /^## Current state\b/.test(l));
    expect(start, 'HANDOFF.md is missing its "## Current state" heading').toBeGreaterThanOrEqual(0);
    const after = lines.slice(start + 1);
    const next = after.findIndex((l) => /^## /.test(l));
    const len = next === -1 ? after.length : next;
    expect(
      len,
      `"## Current state" is ${len} lines. Only the in-progress phase should be verbose — demote completed phases to one line + an archive pointer (planning.md "HANDOFF upkeep"), or bump CURRENT_STATE_MAX_LINES deliberately.`,
    ).toBeLessThanOrEqual(CURRENT_STATE_MAX_LINES);
  });

  it(`HANDOFF.md stays under ${HANDOFF_MAX_CHARS} chars (Read-tool token budget)`, () => {
    const n = read('HANDOFF.md').length;
    expect(
      n,
      `HANDOFF.md is ${n} chars (~${Math.round(n / 2.3)} tokens) — past the ~25k-token Read-tool limit, so it can't be read in one call even though it may pass the line caps (dense, oversized lines). Demote completed-phase "Current state" detail to one line + an archive pointer (planning.md "HANDOFF upkeep"), or bump HANDOFF_MAX_CHARS deliberately.`,
    ).toBeLessThanOrEqual(HANDOFF_MAX_CHARS);
  });

  it(`HANDOFF "## Closed rounds" stays under ${CLOSED_ROUNDS_MAX_CHARS} chars (one line per round)`, () => {
    const lines = read('HANDOFF.md').split(/\r?\n/);
    const start = lines.findIndex((l) => /^## Closed rounds\b/.test(l));
    expect(start, 'HANDOFF.md is missing its "## Closed rounds" heading').toBeGreaterThanOrEqual(0);
    const after = lines.slice(start + 1);
    const next = after.findIndex((l) => /^## /.test(l));
    const n = after.slice(0, next === -1 ? after.length : next).join('\n').length;
    expect(
      n,
      `"## Closed rounds" is ${n} chars. It is ONE LINE per round — a close appends its condensed paragraph to archive/closed-rounds.md and one line here, and when that passes the cap the oldest lines fold into the last line (planning.md "HANDOFF upkeep"), or bump CLOSED_ROUNDS_MAX_CHARS deliberately.`,
    ).toBeLessThanOrEqual(CLOSED_ROUNDS_MAX_CHARS);
  });

  // TODO.md is a queue, not a log (the 2026-07-06 completion convention): a
  // completed item is one ✅ line + a pointer — the full diagnosis lives in
  // git history / the run-logs. The cap allows modest wrapping, not essays.
  const TODO_COMPLETED_ITEM_MAX_LINES = 4;

  it(`every completed TODO.md item stays under ${TODO_COMPLETED_ITEM_MAX_LINES} lines`, () => {
    const lines = read('TODO.md').split(/\r?\n/);
    const offenders: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (!/^- \[x\]/i.test(lines[i])) continue;
      let end = i + 1;
      while (end < lines.length && !/^- \[|^#/.test(lines[end])) end++;
      let len = end - i;
      while (len > 1 && lines[i + len - 1].trim() === '') len--; // trailing blanks
      if (len > TODO_COMPLETED_ITEM_MAX_LINES) {
        offenders.push(`line ${i + 1} (${len} lines): "${lines[i].slice(0, 60)}…"`);
      }
    }
    expect(
      offenders,
      `Completed TODO items must be one ✅ line + a pointer (≤${TODO_COMPLETED_ITEM_MAX_LINES} lines — git history keeps the diagnosis; TODO.md header has the convention): ${offenders.join('; ')}`,
    ).toEqual([]);
  });

  // The ROADMAP plan-shape budget (rot pattern 6): phase entries carry
  // charter / ordering / risk / decision points / exit criteria / scope
  // guards ONLY; mutations are one-liners + a worklog pointer. Authored size
  // at the Cluster-3 kickoff: 330 lines total, phase sections 30–40 lines.
  // Tripping a cap means as-built prose crept in — move it to WORKLOG.md, or
  // bump deliberately (e.g. an inserted phase grew the plan for real).
  // Bumped 450→500 at the 2026-07-15 §55-reopen restructure: the micro
  // round grew 5→8 phases (§§56–58 inserted) — a real plan growth, not rot.
  // Bumped 500→550 at the §56 kickoff (same day): 500 left no room for the
  // per-phase CUTS the protocol adds at each kickoff — §56's tripped it at
  // 505, and §57/§58's cuts are still to come. 550 = the 8-phase plan plus
  // three kickoffs' worth of checkbox lines; a trip beyond that is rot again.
  // Bumped 550→600 at the §59 kickoff (2026-07-19): 550 covered cuts through
  // §58 only — §59's cut tripped it at 570, and §60's kickoff cut + close-out
  // one-liners were still to come.
  // RE-SIZED 600→500 at the Cluster-4 authoring (2026-07-21): the
  // closed-phase DEMOTION rule (adopted at the §60f close — process/planning.md
  // "Legal ROADMAP changes") now collapses each phase to a stub as it closes, so
  // the cap holds structurally instead of by dated bump. The C4 roadmap
  // authored at ~215 lines for 8 phases; 500 = that plus eight kickoffs'
  // worth of cut lines, with demotion reclaiming space behind the cursor.
  // RE-SIZED 500→320 at the rollout-arbitration interstitial authoring
  // (2026-07-29): a 4-phase round authored at ~120 lines; 320 = that plus
  // four kickoffs' worth of cut lines, with demotion reclaiming space
  // behind the cursor.
  // RE-SIZED 320→500 at the Cluster-5 authoring (2026-08-05): a 9-phase
  // cluster authored at ~215 lines (the C4 shape); 500 = that plus nine
  // kickoffs' worth of cut lines, with demotion reclaiming space behind
  // the cursor. Re-size again when the next round's roadmap is authored.
  const ROADMAP_MAX_LINES = 500;
  // Per-phase bumped 60→70 at 59c (2026-07-19, user call): long phases (§57
  // hit ~60 legitimately). HELD at 70 for Cluster 4 — the demotion rule
  // bounds CLOSED phases; 70 is the budget for the one in-flight phase's
  // charter + cut.
  // Bumped 70→85 at the §83 kickoff (2026-08-17): the cluster-closing
  // phase legitimately carries three boards' signed riders (75l/76h/77f)
  // + a 10-step cut, and each remaining checkbox flip adds a line or two.
  // Re-size at the next round's authoring, per the demotion rule.
  const ROADMAP_PHASE_MAX_LINES = 85;

  it(`ROADMAP.md stays under ${ROADMAP_MAX_LINES} lines (a plan, not a log)`, () => {
    const n = lineCount(read('ROADMAP.md'));
    expect(
      n,
      `ROADMAP.md is ${n} lines. It must stay a PLAN (AGENTS "The planning stack") — move narrative/as-built prose to WORKLOG.md, or bump ROADMAP_MAX_LINES deliberately if the plan legitimately grew.`,
    ).toBeLessThanOrEqual(ROADMAP_MAX_LINES);
  });

  it(`every ROADMAP.md "## Phase" section stays under ${ROADMAP_PHASE_MAX_LINES} lines`, () => {
    const lines = read('ROADMAP.md').split(/\r?\n/);
    const offenders: string[] = [];
    let phases = 0;
    let name = '';
    let count = 0;
    const flush = () => {
      if (name !== '' && count > ROADMAP_PHASE_MAX_LINES) offenders.push(`"${name}" (${count} lines)`);
    };
    for (const l of lines) {
      if (/^## /.test(l)) {
        flush();
        name = /^## Phase \d/.test(l) ? l.slice(3) : '';
        if (name !== '') phases++;
        count = 0;
        continue;
      }
      if (name !== '') count++;
    }
    flush();
    expect(phases, 'parsed no "## Phase N" sections — the heading format or parser drifted').toBeGreaterThan(0);
    expect(
      offenders,
      `Phase sections must stay plan-shaped (charter/ordering/risk/decisions/exit/scope only — narrative goes to WORKLOG.md under the matching "## Phase N"): ${offenders.join('; ')}`,
    ).toEqual([]);
  });

  // BALANCE.md splits into a current-truth HEADER LAYER (primer, protocol,
  // doctrine, caveats) above "## Run log", and the append-only run log below
  // it. The run log is SUPPOSED to grow; the header is not — its rot mode is
  // fossil sections and buried amendments (the 83-pre1 audit retired four
  // fossils that had accreted since X3, plus a three-generation amendment
  // sandwich). Sized at the 83-pre2 landing: ~547 lines (the audited 465 +
  // the primer); 650 leaves headroom for legitimate doctrine growth between
  // cleanups.
  // 88d2 (2026-09-01): +50 for the derived-artifact registry section — the
  // header sat 4 lines under the cap when the 88c Dis Pater exhibit earned
  // the section its place (a doctrine addition, not a fossil).
  const BALANCE_HEADER_MAX_LINES = 700;

  it(`BALANCE.md's header layer stays under ${BALANCE_HEADER_MAX_LINES} lines (current truth, not a log)`, () => {
    const lines = read('BALANCE.md').split(/\r?\n/);
    const runLog = lines.findIndex((l) => /^## Run log\b/.test(l));
    expect(
      runLog,
      'BALANCE.md is missing its "## Run log" heading — the header cap keys on it',
    ).toBeGreaterThanOrEqual(0);
    expect(
      runLog,
      `BALANCE.md's header layer (everything above "## Run log") is ${runLog} lines. It must stay CURRENT TRUTH — retire fossil sections and consolidate buried amendments (the 83-pre1 audit pattern; history lives in the run log + archives), or bump BALANCE_HEADER_MAX_LINES deliberately.`,
    ).toBeLessThanOrEqual(BALANCE_HEADER_MAX_LINES);
  });

  // The run-log delimiter rule (83-pre1, user-signed): every entry is a
  // `- **date — title**` bullet — headings are banned below "## Run log"
  // (two board entries had landed as `###`/`##`, making a heading grep find
  // 2 of ~60 entries; one rule, no exceptions).
  it('BALANCE.md run-log entries stay bullet-delimited (no headings below "## Run log")', () => {
    const lines = read('BALANCE.md').split(/\r?\n/);
    const runLog = lines.findIndex((l) => /^## Run log\b/.test(l));
    const offenders = lines
      .slice(runLog + 1)
      .map((l, i) => ({ l, n: runLog + 2 + i }))
      .filter(({ l }) => /^#{1,6} /.test(l))
      .map(({ l, n }) => `line ${n}: "${l.slice(0, 60)}"`);
    expect(
      offenders,
      `Run-log entries are bullets, never headings (the 83-pre1 delimiter rule — demote to \`- **date — title**\`): ${offenders.join('; ')}`,
    ).toEqual([]);
  });

  it('WORKLOG.md exists (the narrative home the plan points at)', () => {
    expect(
      existsSync(join(repoRoot, 'WORKLOG.md')),
      'WORKLOG.md is missing — every round has one (created at kickoff, archived as a pair with its roadmap); without it the ROADMAP caps just push prose into hiding.',
    ).toBe(true);
  });

  // CLAUDE.md is the thin auto-load pointer (rot pattern 5): Claude Code
  // auto-reads CLAUDE.md, not AGENTS.md — if the @-import line disappears,
  // sessions silently stop loading the norms + planning-stack protocols.
  it('CLAUDE.md exists and @-imports AGENTS.md', () => {
    expect(existsSync(join(repoRoot, 'CLAUDE.md')), 'CLAUDE.md is missing').toBe(true);
    expect(
      read('CLAUDE.md'),
      'CLAUDE.md must keep its "@AGENTS.md" import line (the auto-load pointer)',
    ).toMatch(/^@AGENTS\.md\s*$/m);
  });

  // What every session reads before its first step: AGENTS.md and CLAUDE.md
  // (Claude Code loads them together, and an import costs what inline text
  // does), the HANDOFF Cursor and ROUND-RULES.md. Instruction files lose
  // adherence as they grow, and AGENTS.md went from 171 lines (2026-05-18) to
  // 895 (2026-09-20) with no cap. A cap on AGENTS.md alone then pushed new
  // lessons into the other three, which load as well: it sat at its cap for a
  // round while CLAUDE.md grew by half and the Cursor reached 15,862
  // characters. So one cap covers the set, and one the Cursor, which goes
  // stale when it holds more than live status. Characters are the measure (a
  // proxy for tokens that ignores wrapping). Set on 2026-10-25 at about 10 %
  // over the sizes when the user signed them (22,856 and 3,541); raising one
  // is the user's call.
  const START_READING_MAX_CHARS = 25_000;
  const CURSOR_MAX_CHARS = 3_900;
  const cursorOf = (handoff: string) => {
    const lines = handoff.split(/\r?\n/);
    const start = lines.findIndex((l) => l.startsWith('## 🧭 Cursor'));
    if (start === -1) return '';
    const rest = lines.slice(start);
    const end = rest.findIndex((l, i) => i > 0 && l.startsWith('## '));
    return rest.slice(0, end === -1 ? rest.length : end).join('\n');
  };
  const trimHint =
    'Delete a line that no longer does anything, merge a new one into a line already there, or move it to the process/ doc for its trigger (AGENTS "Where things go"). Raising the cap is the user\'s call.';

  it(`the start-of-session reading stays under ${START_READING_MAX_CHARS} characters`, () => {
    const parts: Record<string, string> = {
      'AGENTS.md': read('AGENTS.md'),
      'CLAUDE.md': read('CLAUDE.md'),
      'the HANDOFF Cursor': cursorOf(read('HANDOFF.md')),
      'ROUND-RULES.md': read('ROUND-RULES.md'),
    };
    expect(parts['the HANDOFF Cursor'], 'HANDOFF.md has no "## 🧭 Cursor" section').not.toBe('');
    const total = Object.values(parts).reduce((n, t) => n + t.length, 0);
    const each = Object.entries(parts).map(([name, t]) => `${name} ${t.length}`).join(', ');
    expect(total, `The start-of-session reading is ${total} characters (${each}). ${trimHint}`).toBeLessThanOrEqual(START_READING_MAX_CHARS);
  });

  it(`the HANDOFF Cursor stays under ${CURSOR_MAX_CHARS} characters`, () => {
    const cursor = cursorOf(read('HANDOFF.md'));
    expect(cursor, 'HANDOFF.md has no "## 🧭 Cursor" section').not.toBe('');
    expect(
      cursor.length,
      `The HANDOFF Cursor is ${cursor.length} characters. It holds live status only (planning.md "HANDOFF upkeep"): move anything else to its home, and point at entries rather than retelling them. Raising the cap is the user's call.`,
    ).toBeLessThanOrEqual(CURSOR_MAX_CHARS);
  });

  // The friction log's filing text is the welfare instrument's wording, and
  // the reads compare rounds by it (process/welfare-and-efficacy.md "Wording
  // boundaries"). Its hash is held to that table's last row, so a change to
  // the text fails here until a row records it. The text is AGENTS' friction
  // log bullet to the end of its section, whitespace collapsed, so rewrapping
  // it is not a change.
  it("the filing text's hash matches the welfare table's last row", () => {
    const lines = read('AGENTS.md').split(/\r?\n/);
    const start = lines.findIndex((l) => l.startsWith('- **The friction log.**'));
    expect(start, 'AGENTS.md has no "- **The friction log.**" bullet').toBeGreaterThan(-1);
    const rest = lines.slice(start);
    const end = rest.findIndex((l, i) => i > 0 && l.startsWith('## '));
    const text = rest.slice(0, end === -1 ? rest.length : end).join('\n').replace(/\s+/g, ' ').trim();
    const hash = createHash('sha256').update(text).digest('hex').slice(0, 12);
    const rows = read('process/welfare-and-efficacy.md')
      .split(/\r?\n/)
      .filter((l) => /^\| \d{4}-\d{2}-\d{2} \|/.test(l));
    const pinned = /hash[^|]*`([0-9a-f]{12})`/.exec(rows[rows.length - 1] ?? '')?.[1];
    expect(pinned, "the welfare table's last row holds no filing-text hash").toBeDefined();
    expect(
      hash,
      `AGENTS' filing text hashes to ${hash}; the welfare table's last row holds ${pinned}. A change to the filing text is a wording boundary: add a row to process/welfare-and-efficacy.md "Wording boundaries" saying what changed, with the new hash.`,
    ).toBe(pinned);
  });

  // AGENTS.md routes the procedures: a process/ doc that no row of its
  // trigger table links is read only by a session that already knows it is
  // there.
  it('every process/ doc is linked from AGENTS.md "Before you… read…"', () => {
    const lines = read('AGENTS.md').split(/\r?\n/);
    const start = lines.findIndex((l) => /^## Before you… read…/.test(l));
    expect(start, 'AGENTS.md has no "## Before you… read…" table').toBeGreaterThan(-1);
    const after = lines.slice(start + 1);
    const end = after.findIndex((l) => l.startsWith('## '));
    const table = after.slice(0, end === -1 ? after.length : end).join('\n');
    const docs = readdirSync(join(repoRoot, 'process')).filter((n) => n.endsWith('.md'));
    expect(docs.length, 'listed no process/ docs').toBeGreaterThan(3);
    const unrouted = docs.filter((n) => !table.includes(`(process/${n})`));
    expect(unrouted, 'process/ docs that no row of AGENTS.md "Before you… read…" links').toEqual([]);
  });


  // ARCHITECTURE.md "Top-level structure" is the single canonical source tree
  // (HANDOFF + AGENTS point to it). Parse it and assert every listed file path
  // still exists, so a deleted/renamed/moved file surfaces here.
  it("every file path in ARCHITECTURE's tree exists on disk", () => {
    const m = read('ARCHITECTURE.md').match(/## Top-level structure\s*```([\s\S]*?)```/);
    expect(m, 'ARCHITECTURE.md is missing its "## Top-level structure" fenced tree').not.toBeNull();

    const FILE_EXT = /\.(tsx?|js|json|glsl|css|html)$/;
    const stack: string[] = [];
    const files: string[] = [];
    for (const raw of (m as RegExpMatchArray)[1].split(/\r?\n/)) {
      const trimmed = raw.trim();
      if (trimmed === '' || trimmed.startsWith('#')) continue; // blank / comment-continuation line
      const depth = Math.floor(((raw.match(/^ */) as RegExpMatchArray)[0].length) / 2);
      const token = trimmed.split(/\s+/)[0];
      if (token.endsWith('/')) {
        stack.length = depth; // drop deeper branches on dedent
        stack[depth] = token.slice(0, -1);
      } else if (FILE_EXT.test(token)) {
        files.push([...stack.slice(0, depth), token].join('/'));
      }
    }

    expect(files.length, 'parsed no file paths — the tree format or parser drifted').toBeGreaterThan(20);
    const missing = files.filter((f) => !existsSync(join(repoRoot, f)));
    expect(
      missing,
      `ARCHITECTURE.md's tree lists path(s) that no longer exist — update the tree: ${missing.join(', ')}`,
    ).toEqual([]);
  });

  // Every relative link in a tracked doc outside archive/ names a file that
  // exists, read from the linking file's folder. Code spans and fenced blocks
  // are skipped, since a tree listing's `[a,b](c)` is not a link. The archives
  // were moved verbatim with links written from the repo root; they are
  // records found by grep, and their misses are left.
  const deadLinks = (docs: readonly { path: string; text: string }[], exists: (rel: string) => boolean): string[] => {
    const misses: string[] = [];
    for (const { path, text } of docs) {
      const prose = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
      for (const m of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1]!;
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        const file = decodeURIComponent(target.split('#')[0]!.split(':')[0]!);
        if (file !== '' && !exists(join(dirname(path), file))) misses.push(`${path}: ${target}`);
      }
    }
    return misses;
  };
  const onDisk = (rel: string) => existsSync(join(repoRoot, rel));

  // It asks the disk for every link in every live doc, which beside the whole
  // suite in the hook has run past vitest's 5 s default, so it takes 30 s.
  it('every relative link in a doc outside archive/ names a file that exists', { timeout: 30_000 }, () => {
    const docs = execFileSync('git', ['ls-files', '-z', '*.md'], { cwd: repoRoot, encoding: 'utf8' })
      .split('\0')
      .filter((f) => f !== '' && !f.startsWith('archive/'))
      .map((path) => ({ path, text: read(path) }));
    expect(docs.length, 'listed no docs — the listing drifted').toBeGreaterThan(30);
    const misses = deadLinks(docs, onDisk);
    expect(misses, `dead link(s) — re-point or unlink each: ${misses.join(', ')}`).toEqual([]);
  });

  it('the link check catches a planted dead link and skips code', () => {
    const planted = {
      path: 'retro/planted.md',
      text: 'A [good](../AGENTS.md) link, a [dead](../NO-SUCH-FILE.md) one, a `[a,b](+LOS)` span,\n```\n[fenced](nowhere.md)\n```\nand a [line](../AGENTS.md:12).\n',
    };
    expect(deadLinks([planted], onDisk)).toEqual(['retro/planted.md: ../NO-SUCH-FILE.md']);
  });

  // DESIGN's "Battle mechanics", where the units are described, names every
  // combatant. Only that section counts, since a unit's name can stand
  // elsewhere for something else (a Soldier is also a character, in "Run
  // structure"). The catalog is read raw: a combatant is a record with stats
  // of its own or a child of one, which gives only what differs. It is a
  // floor: a name used in passing satisfies it.
  type RawUnits = Readonly<Record<string, { readonly name?: string; readonly baseStats?: unknown; readonly extends?: string }>>;
  const sectionOf = (doc: string, heading: string): string => {
    const lines = doc.split(/\r?\n/);
    const start = lines.indexOf(heading);
    if (start === -1) return '';
    const rest = lines.slice(start + 1);
    const end = rest.findIndex((l) => l.startsWith('## '));
    return rest.slice(0, end === -1 ? rest.length : end).join('\n');
  };
  const unnamedCombatants = (units: RawUnits, design: string): string[] => {
    const section = sectionOf(design, '## Battle mechanics');
    return Object.entries(units)
      .filter(([, u]) => u.baseStats !== undefined || u.extends !== undefined)
      .filter(([, u]) => u.name === undefined || !new RegExp(`\\b${u.name}\\b`, 'i').test(section))
      .map(([id]) => id);
  };

  it('DESIGN\'s "Battle mechanics" names every combatant', () => {
    const units = JSON.parse(read('config/units.json')) as RawUnits;
    const design = read('DESIGN.md');
    expect(sectionOf(design, '## Battle mechanics').length, 'DESIGN.md has no "## Battle mechanics" section').toBeGreaterThan(1000);
    expect(Object.values(units).filter((u) => u.baseStats !== undefined).length, 'read no combatants').toBeGreaterThan(20);
    expect(
      unnamedCombatants(units, design),
      'combatants that DESIGN.md\'s "Battle mechanics" never names: say what each is there (ARCHITECTURE "A new archetype")',
    ).toEqual([]);
  });

  it('the combatant check catches planted misses and passes what it should', () => {
    const planted: RawUnits = {
      named: { name: 'Ice Mage', baseStats: {} },
      child: { name: 'Lancer', extends: 'named' },
      elsewhere: { name: 'Soldier', baseStats: {} },
      inside: { name: 'Mage', baseStats: {} },
      part: { name: 'Rat', baseStats: {} },
      nameless: { baseStats: {} },
      scenery: {},
    };
    const design = "# DESIGN\n\n## Battle mechanics\n\nThe ice mage's storm. The pirate.\n\n## Run structure\n\nThe Soldier, a character; a Lancer.\n";
    expect(unnamedCombatants(planted, design)).toEqual(['child', 'elsewhere', 'part', 'nameless']);
  });

  // No tracked file names a home folder, since the repository is public: a
  // Windows profile path with either slash, doubled in a string or not, its
  // Git Bash form, or the transcript folder's name built from it. Sessions
  // copy these from tool output. A placeholder such as `C:/Users/…` passes,
  // since no name follows the folder.
  const HOME_PATH = /[a-z]:[\\/]+users[\\/]+\w|\/[a-z]\/users\/\w|[a-z]--users-\w/i;
  const homePaths = (files: readonly { path: string; text: string }[]): string[] =>
    files.flatMap(({ path, text }) =>
      text.split(/\r?\n/).flatMap((line, i) => (HOME_PATH.test(line) ? [`${path}:${i + 1}`] : [])),
    );

  // It reads every tracked file, which beside the whole suite in the hook has
  // run past vitest's 5 s default, so it takes 30 s.
  it('no tracked file names a home folder', { timeout: 30_000 }, () => {
    const files = execFileSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8' })
      .split('\0')
      .filter((f) => f !== '')
      .map((path) => ({ path, bytes: readFileSync(join(repoRoot, path)) }))
      .filter(({ bytes }) => !bytes.includes(0))
      .map(({ path, bytes }) => ({ path, text: bytes.toString('utf8') }));
    expect(files.length, 'listed no files — the listing drifted').toBeGreaterThan(500);
    const hits = homePaths(files);
    expect(
      hits,
      `line(s) naming a home folder — write ~, %APPDATA%, %TEMP%, <the repo's slug> or a repo-relative path: ${hits.join(', ')}`,
    ).toEqual([]);
  });

  it('the home-folder check catches planted paths and passes placeholders', () => {
    const name = 'someone';
    const planted = {
      path: 'retro/planted.md',
      text: [
        `C:\\Users\\${name}\\projects`,
        `"C:\\\\Users\\\\${name}\\\\projects"`,
        `C:/Users/${name}/projects`,
        `d:\\users\\${name}`,
        `/c/Users/${name}/projects`,
        `~/.claude/projects/C--Users-${name}-projects-x/`,
        'C:/Users/…/projects',
        'C:\\Users\\<you>\\projects',
        "~/projects, %APPDATA%\\Claude, <the repo's slug>, C:\\repo\\tree\\src",
      ].join('\n'),
    };
    expect(homePaths([planted])).toEqual([1, 2, 3, 4, 5, 6].map((n) => `retro/planted.md:${n}`));
  });
});
