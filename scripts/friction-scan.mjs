#!/usr/bin/env node
// The transcript friction scan — AGENTS "Session self-report + the friction
// log" (the efficacy half's tighter proxy; promoted from a scratch probe at
// the Round 7 close, 2026-09-20). Reads the harness's retained session
// transcripts (`~/.claude/projects/<repo-slug>/*.jsonl`) and prints, per
// main-chain session: the user's turns · tool calls · FLAGGED tool errors
// (split: denied / other, with the top erroring tools) · the harness's
// "the user hasn't heard from you" nudges · output tokens ·
// the wall span. COUNTS ONLY — no conversation text is printed or stored;
// the one string it echoes is the HARNESS'S OWN reminder wording (below).
//
//   npm run friction-scan                        # every session
//   npm run friction-scan -- --since=2026-09-09  # records on/after a date
//   npm run friction-scan -- --exclude=6f87e4d0  # skip a session (yourself)
//   npm run friction-scan -- --csv
//   npm run friction-scan -- --compactions       # one CSV line per compaction
//   npm run friction-scan -- --dir=<path>        # another transcript dir
//
// ⚠ HOW TO READ IT (each line is a lesson from the first run):
//  · `err` IS A FLOOR. It counts tool results the harness flagged
//    `is_error`. The friction the papercut log describes is mostly reads
//    that SUCCEEDED and lied (a zero-stylesheet probe, a parked transition,
//    a colourised count through grep) — invisible here by construction.
//  · `--since` filters RECORDS by their own timestamp, not files by mtime
//    (mtimes were bulk-touched once) and not sessions by their first record
//    (the Round 7 kickoff session began the day before, inside the previous
//    round's close — a session-level filter dropped it).
//  · Output tokens are summed ONCE PER MESSAGE ID. Usage repeats on every
//    streamed record of a message; a naive sum read 2–8× high.
//  · A nudge is an attachment of type `silent_turn_reminder` — never a
//    text match, which also counts every tool result that QUOTES the phrase
//    (a read of retro/sessions.md, for one).
//  · THE NUDGE-TEXT TALLY records which wording each session received. It
//    was the check on a reworded reminder (2026-09-20:
//    `CLAUDE_CODE_SILENT_TURN_REMINDER_TEXT` in the gitignored
//    `.claude/settings.local.json`, an UNDOCUMENTED variable found by a
//    string search of claude.exe 2.1.275). No session under the desktop app
//    ever received the reword, and the trial was retired 2026-09-26, so the
//    tally is now a record: a harness change to the default wording shows
//    up in it.
//  · `compact` counts the harness's compactions: `compact_boundary` system
//    records on the main chain. A tool result quoting one is a user record
//    and a subagent's is a sidechain, so neither counts. Each boundary is
//    followed in the file by an `isCompactSummary` record, a second
//    surface: the COMPACT line warns at a boundary without one or one
//    without a boundary. The pair is read in file order, since a summary's
//    timestamp can fall hours before its boundary's (18113fad's, 16 h), so
//    `--since` could split it. `--compactions` prints
//    one line per compaction: its trigger, the context it was taken at
//    (`preTokens`), its depth (assistant records since the user's last
//    turn), the user's turns before it in the session, and the minutes to
//    the next commit touching WORKLOG.md (`git log` in the working
//    directory, any session's commit; `?` when git can't say). Checked at
//    172e against the four Round 13 transcripts known to hold one
//    (dafa596e 3, a063d10d 2, d4a610a9 1, 13abe3f2 1);
//    tests/friction-scan.test.ts plants the decoys it must reject. Read at
//    a round's close against the friction lines and reports (TODO).
//  · `span_h` is first→last record: an UPPER BOUND on work time, same
//    disclaimer as phase-stats. Subagent sidechains are excluded throughout.
//  · Self-check before trusting a new column: the session count should
//    equal the session ids the round's Claude entries in retro/sessions.md
//    name (one session may write several entries), and `human`
//    should equal a transcript's enqueue count.
//  · THE PANE COLUMNS (§112e, for the probe kit's criteria, META-ROADMAP
//    §Round 8): `pane` counts Browser pane calls (`mcp__Claude_Browser__*`),
//    `kit` those whose input calls the kit (`__probe.ready(` … `drive(`),
//    and `runner` shell commands that run the probe runner (`npm run probe`,
//    `probe-cli.mjs`, `--probe=kit`). The kit match is a CALL, not the name:
//    sessions before the kit built ad-hoc `window.__probe` objects, and a
//    substring match read 4, 5 and 1 "kit uses" in 16656245, 883e1b7a and
//    cd47b62d. Checked at 112e on every retained transcript: kit and runner
//    0 before ab584af9 (the session that built the kit, 50 and 3), and
//    40f4ba9e's pane 25 equal to its tool-name tally. A pane session that
//    skips the kit reads pane > 0 with kit 0.
//  · `peak` is the largest context a response was answered over: a
//    message's input, cache-creation and cache-read tokens together, the
//    figure the context meter reads. No doc records readings from Round 9,
//    so this column is where a session's size comes from. Checked at 132h3
//    against session 96d1ff74's own meter readings (see the WORKLOG entry).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const csv = args.includes('--csv');
const compactOnly = args.includes('--compactions');
const since = opt('since') ?? '';
const exclude = opt('exclude') ?? '';
const slug = process.cwd().replace(/[^A-Za-z0-9]/g, '-');
const dir = opt('dir') ?? path.join(os.homedir(), '.claude', 'projects', slug);

if (!fs.existsSync(dir)) {
  console.error(`friction-scan: no transcript directory at ${dir} (pass --dir=<path>).`);
  process.exit(1);
}

const textOf = (content) => {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((c) => (typeof c === 'string' ? c : (c.text ?? ''))).join('\n');
};
const DENIED_RE = /denied|doesn't want to proceed|permission|rejected/i;
const PANE_RE = /^mcp__Claude_Browser__/;
const KIT_RE = /__probe\.(ready|go|check|running|frame|pixels|hide|drive)\(/;
const RUNNER_RE = /npm run (-s )?probe\b|probe-cli\.mjs|--probe=kit/;
const SHELLS = new Set(['Bash', 'PowerShell']);

const rows = [];
const compactions = [];
const nudgeTexts = new Map(); // wording → { n, last }
let unparsable = 0;
for (const file of fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl'))) {
  if (exclude && file.startsWith(exclude)) continue;
  const row = { id: file.slice(0, 8), first: null, last: null, human: 0, tools: 0, errs: 0, denied: 0, nudges: 0, pane: 0, kit: 0, runner: 0, compact: 0, summaries: 0, orphans: 0, errTools: {} };
  const toolName = new Map();
  const tokens = new Map();
  const contexts = new Map();
  let sinceHuman = 0; // assistant records since the user's last turn
  let pending = null; // the last boundary not yet followed by its summary
  for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
    if (line === '') continue;
    let rec;
    try {
      rec = JSON.parse(line);
    } catch {
      unparsable++;
      continue;
    }
    if (rec.isSidechain) continue;
    // A boundary's summary follows it in the file, though its timestamp can
    // fall hours before the boundary's, so the pair is read in file order and
    // ahead of `--since`, which judges the boundary alone.
    const inRange = !rec.timestamp || rec.timestamp.slice(0, 10) >= since;
    if (rec.type === 'system' && rec.subtype === 'compact_boundary') pending = inRange ? 'counted' : 'skipped';
    if (rec.isCompactSummary) {
      if (pending === 'counted') row.summaries++;
      else if (pending === null && inRange) row.orphans++;
      pending = null;
    }
    if (rec.timestamp) {
      if (rec.timestamp.slice(0, 10) < since) continue;
      row.first ??= rec.timestamp;
      row.last = rec.timestamp;
    }
    if (rec.type === 'assistant') {
      sinceHuman++;
      const usage = rec.message?.usage;
      tokens.set(rec.message?.id, usage?.output_tokens ?? 0);
      contexts.set(rec.message?.id, (usage?.input_tokens ?? 0) + (usage?.cache_creation_input_tokens ?? 0) + (usage?.cache_read_input_tokens ?? 0));
      for (const c of rec.message?.content ?? []) {
        if (c.type !== 'tool_use') continue;
        row.tools++;
        toolName.set(c.id, c.name);
        if (PANE_RE.test(c.name)) {
          row.pane++;
          if (KIT_RE.test(JSON.stringify(c.input ?? {}))) row.kit++;
        }
        if (SHELLS.has(c.name) && RUNNER_RE.test(String(c.input?.command ?? ''))) row.runner++;
      }
    } else if (rec.type === 'user') {
      const content = rec.message?.content;
      const results = Array.isArray(content) ? content.filter((c) => c.type === 'tool_result') : [];
      if (results.length === 0 && rec.origin?.kind === 'human') {
        row.human++;
        sinceHuman = 0;
      }
      for (const result of results) {
        if (!result.is_error) continue;
        if (DENIED_RE.test(textOf(result.content))) {
          row.denied++;
          continue;
        }
        row.errs++;
        const name = (toolName.get(result.tool_use_id) ?? '?').replace(/^mcp__.*__/, '');
        row.errTools[name] = (row.errTools[name] ?? 0) + 1;
      }
    } else if (rec.type === 'system' && rec.subtype === 'compact_boundary') {
      row.compact++;
      const meta = rec.compactMetadata ?? {};
      compactions.push({ id: row.id, at: rec.timestamp ?? '', trigger: meta.trigger ?? '?', pre: meta.preTokens ?? '?', depth: sinceHuman, humanBefore: row.human });
    } else if (rec.type === 'attachment') {
      if (rec.attachment?.type !== 'silent_turn_reminder') continue;
      row.nudges++;
      const wording = String(rec.attachment.text ?? '(no text field)').replace(/\s+/g, ' ').trim();
      const seen = nudgeTexts.get(wording) ?? { n: 0, last: '' };
      seen.n++;
      if ((rec.timestamp ?? '') > seen.last) seen.last = rec.timestamp ?? '';
      nudgeTexts.set(wording, seen);
    }
  }
  if (row.first === null) continue;
  row.outTok = [...tokens.values()].reduce((a, b) => a + b, 0);
  row.peak = Math.max(0, ...contexts.values());
  row.hours = (new Date(row.last) - new Date(row.first)) / 36e5;
  rows.push(row);
}
rows.sort((a, b) => a.first.localeCompare(b.first));

// The minutes from each compaction to the next commit touching WORKLOG.md.
let worklogCommits = null;
try {
  worklogCommits = execFileSync('git', ['log', '--format=%cI', '--', 'WORKLOG.md'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n')
    .filter(Boolean)
    .map((t) => new Date(t).getTime())
    .sort((a, b) => a - b);
} catch {
  worklogCommits = null;
}
for (const c of compactions) {
  const at = new Date(c.at).getTime();
  const next = worklogCommits?.find((t) => t > at);
  c.nextWorklogMin = next === undefined || Number.isNaN(at) ? '?' : Math.round((next - at) / 60000);
}
compactions.sort((a, b) => a.at.localeCompare(b.at));

if (compactOnly) {
  console.log('session,at,trigger,pre_tokens,depth,human_before,next_worklog_min');
  for (const c of compactions) console.log([c.id, c.at, c.trigger, c.pre, c.depth, c.humanBefore, c.nextWorklogMin].join(','));
  process.exit(0);
}

const COLS = ['human', 'tools', 'errs', 'denied', 'nudges', 'pane', 'kit', 'runner', 'outTok', 'peak', 'compact'];
const topErrors = (row) =>
  Object.entries(row.errTools)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, n]) => `${name}:${n}`)
    .join(' ');

if (csv) {
  console.log(['session', 'start', 'span_h', ...COLS, 'top_error_tools'].join(','));
  for (const r of rows) console.log([r.id, r.first, r.hours.toFixed(1), ...COLS.map((k) => r[k]), topErrors(r)].join(','));
} else {
  console.log(`# transcript friction scan — ${rows.length} sessions${since ? ` with records since ${since}` : ''} (${dir})`);
  console.log('# err is a FLOOR (flagged results only) · span_h is an UPPER BOUND on work time — see the script header');
  console.log(['session ', 'start           ', 'span_h', ...COLS.map((c) => c.padStart(8)), ' top error tools'].join('  '));
  for (const r of rows) {
    console.log([r.id, r.first.slice(0, 16), r.hours.toFixed(1).padStart(6), ...COLS.map((k) => String(r[k]).padStart(8)), ' ' + topErrors(r)].join('  '));
  }
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const rate = sum('tools') > 0 ? ((100 * sum('errs')) / sum('tools')).toFixed(1) : '0.0';
  console.log(`# nudge wordings seen (${nudgeTexts.size}) — newest last:`);
  for (const [wording, seen] of [...nudgeTexts].sort((a, b) => a[1].last.localeCompare(b[1].last))) {
    console.log(`#   ${String(seen.n).padStart(4)}×  last ${seen.last.slice(0, 10)}  "${wording.slice(0, 110)}${wording.length > 110 ? '…' : ''}"`);
  }
  console.log(
    `TOTAL  human ${sum('human')} · tools ${sum('tools')} · err ${sum('errs')} (${rate}% of calls) · denied ${sum('denied')} · nudges ${sum('nudges')} · outTok ${sum('outTok')} · unparsable lines ${unparsable}`,
  );
  const paneSessions = rows.filter((r) => r.pane > 0);
  console.log(
    `PANE   sessions using the pane ${paneSessions.length} · of those calling the kit ${paneSessions.filter((r) => r.kit > 0).length} · ` +
      `sessions using the runner ${rows.filter((r) => r.runner > 0).length}`,
  );
  const paired = sum('summaries');
  const orphans = sum('orphans');
  console.log(
    `COMPACT ${compactions.length} in ${rows.filter((r) => r.compact > 0).length} sessions · followed by a summary ${paired}` +
      (paired === compactions.length && orphans === 0
        ? ''
        : ` · WARN: ${compactions.length - paired} without a summary, ${orphans} summaries without a boundary; a record shape has changed`) +
      ' · each one: --compactions',
  );
}
