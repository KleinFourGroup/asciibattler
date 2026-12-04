// The transcript friction scan's compaction column (scripts/friction-scan.mjs):
// a planted transcript with two compactions, and the decoys the reader must
// reject — a tool result quoting the record, a subagent's compaction, a
// system record of another kind. The expectations are written from the
// planted records, not from the script.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'friction-scan-'));
const odd = mkdtempSync(join(tmpdir(), 'friction-scan-odd-'));
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
  rmSync(odd, { recursive: true, force: true });
});

let clock = Date.parse('2026-11-01T10:00:00Z');
const at = () => new Date((clock += 60_000)).toISOString();
let msg = 0;
const human = (text: string) => ({ type: 'user', timestamp: at(), origin: { kind: 'human' }, message: { content: text } });
const assistant = () => ({ type: 'assistant', timestamp: at(), message: { id: `m${++msg}`, usage: { output_tokens: 10, input_tokens: 5 }, content: [{ type: 'text', text: 'ok' }] } });
const boundary = (trigger: string, preTokens: number, extra: object = {}) => ({ type: 'system', subtype: 'compact_boundary', timestamp: at(), compactMetadata: { trigger, preTokens }, ...extra });
const summary = () => ({ type: 'user', timestamp: at(), isCompactSummary: true, message: { content: 'This session is being continued from a previous conversation.' } });

const planted = [
  human('first'),
  assistant(), assistant(), assistant(),
  boundary('auto', 400_000), // depth 3, one human turn before it
  summary(),
  assistant(), assistant(),
  human('second'),
  assistant(),
  boundary('manual', 150_000), // depth 1, two human turns before it
  summary(),
  // the decoys
  { type: 'user', timestamp: at(), message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: '{"type":"system","subtype":"compact_boundary"}' }] } },
  { ...boundary('auto', 99_000), isSidechain: true },
  { type: 'system', subtype: 'api_error', timestamp: at() },
  assistant(),
];
writeFileSync(join(dir, 'aaaa0001-planted.jsonl'), planted.map((r) => JSON.stringify(r)).join('\n') + '\n');
writeFileSync(join(dir, 'bbbb0002-none.jsonl'), [human('hi'), assistant()].map((r) => JSON.stringify(r)).join('\n') + '\n');

// A boundary whose summary is timestamped the day before it (as a real one
// was, by 16 h), read with --since at the boundary's day; and, in its own
// session, a summary with no boundary before it: a changed record shape.
const day1 = (s: object) => ({ ...s, timestamp: '2026-11-27T20:00:00.000Z' });
const day2 = (s: object) => ({ ...s, timestamp: '2026-11-28T13:00:00.000Z' });
writeFileSync(
  join(odd, 'cccc0003-split.jsonl'),
  [day2(human('x')), day2(assistant()), day2(boundary('auto', 300_000)), day1(summary()), day2(assistant())].map((r) => JSON.stringify(r)).join('\n') + '\n',
);
writeFileSync(join(odd, 'dddd0004-orphan.jsonl'), [day2(human('y')), day2(summary()), day2(assistant())].map((r) => JSON.stringify(r)).join('\n') + '\n');

const scan = (...flags: string[]) => {
  const r = spawnSync('node', ['scripts/friction-scan.mjs', `--dir=${dir}`, ...flags], { encoding: 'utf8' });
  expect(r.status, r.stderr).toBe(0);
  return r.stdout.trim().split('\n');
};
const compactLine = (d: string, ...flags: string[]) =>
  spawnSync('node', ['scripts/friction-scan.mjs', `--dir=${d}`, ...flags], { encoding: 'utf8' }).stdout.split('\n').find((l) => l.startsWith('COMPACT'));

// Each case spawns the script (node, and a `git log`) one to three times:
// well under a second alone, past the default 5 s once beside the whole
// suite, as build-id's spawning test found.
describe('friction-scan: the compaction column', { timeout: 30_000 }, () => {
  it('lists each compaction with its trigger, tokens, depth and the turns before it', () => {
    const [head, ...lines] = scan('--compactions');
    expect(head).toBe('session,at,trigger,pre_tokens,depth,human_before,next_worklog_min');
    const rows = lines.map((l) => l.split(','));
    expect(rows.map((r) => [r[0], r[2], r[3], r[4], r[5]])).toEqual([
      ['aaaa0001', 'auto', '400000', '3', '1'],
      ['aaaa0001', 'manual', '150000', '1', '2'],
    ]);
    for (const r of rows) expect(r[6]).toMatch(/^(\d+|\?)$/);
  });

  it('counts them per session, and the summaries agree', () => {
    const out = scan('--csv');
    const cols = (out[0] ?? '').split(',');
    const compact = (id: string) => out.find((l) => l.startsWith(id))?.split(',')[cols.indexOf('compact')];
    expect(compact('aaaa0001')).toBe('2');
    expect(compact('bbbb0002')).toBe('0');
    expect(compactLine(dir)).toBe('COMPACT 2 in 1 sessions · followed by a summary 2 · each one: --compactions');
  });

  it('pairs a summary with its boundary in file order, so --since cannot split them', () => {
    expect(compactLine(odd, '--since=2026-11-28')).toMatch(/^COMPACT 1 in 1 sessions · followed by a summary 1 · WARN: 0 without a summary, 1 summaries without a boundary;/);
    // without the orphan's session, the split pair alone reads clean
    expect(compactLine(odd, '--since=2026-11-28', '--exclude=dddd0004')).toBe('COMPACT 1 in 1 sessions · followed by a summary 1 · each one: --compactions');
  });
});
