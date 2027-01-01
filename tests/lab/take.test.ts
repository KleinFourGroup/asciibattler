import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { take } from './take';

let root: string;
let here: string;
let there: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lab-take-'));
  [here, there] = [join(root, 'here'), join(root, 'there')];
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const put = (dir: string, kind: string, name: string, lines: readonly unknown[]): void => {
  mkdirSync(join(dir, kind), { recursive: true });
  const text = lines.map((l) => `${typeof l === 'string' ? l : JSON.stringify(l)}\n`).join('');
  writeFileSync(join(dir, kind, name), text);
};
const read = (kind: string, name: string): string => readFileSync(join(here, kind, name), 'utf8');
const fight = (id: string, cost: number, ms: number): object => ({ id, cost, ms });

describe("another machine's kept fights", () => {
  it('are joined to the ones here, each once', () => {
    put(here, 'kept', 'a.jsonl', ['key', fight('1:0', 3, 10), fight('1:1', 4, 10)]);
    put(there, 'kept', 'a.jsonl', ['key', fight('1:1', 4, 99), fight('2:0', 5, 99)]);
    put(there, 'kept', 'b.jsonl', ['other', fight('1:0', 7, 99)]);
    put(there, 'kept-runs', 'c.jsonl', ['runs', ['1:act1', { paid: 3 }]]);
    put(there, 'supply/new', 'supply.json', [{ id: 'x' }]);
    expect(take(there, here)).toEqual({ added: 3, both: 1, supplies: ['new'] });
    expect(
      read('kept', 'a.jsonl')
        .trim()
        .split('\n')
        .slice(1)
        .map((l) => JSON.parse(l)),
    ).toEqual([fight('1:0', 3, 10), fight('1:1', 4, 10), fight('2:0', 5, 99)]);
    expect(take(there, here)).toEqual({ added: 0, both: 4, supplies: [] });
  });

  it('are refused, all of them, where one fight went another way', () => {
    put(here, 'kept', 'b.jsonl', ['key', fight('1:0', 3, 10)]);
    put(there, 'kept', 'a.jsonl', ['key', fight('9:0', 1, 10)]);
    put(there, 'kept', 'b.jsonl', ['key', fight('1:0', 4, 10)]);
    expect(() => take(there, here)).toThrow('b.jsonl, 1:0');
    expect(() => read('kept', 'a.jsonl')).toThrow('ENOENT');
  });

  it('are refused where a run went another way, and under another key', () => {
    put(here, 'kept-runs', 'a.jsonl', ['key', ['1:act1', { paid: 3 }]]);
    put(there, 'kept-runs', 'a.jsonl', ['key', ['1:act1', { paid: 2 }]]);
    expect(() => take(there, here)).toThrow('1:act1');
    put(there, 'kept-runs', 'a.jsonl', ['another key', ['1:act1', { paid: 3 }]]);
    expect(() => take(there, here)).toThrow('answers for something else');
  });

  it("never write over another supply of the same name, nor take from a folder that isn't there", () => {
    put(here, 'supply/now', 'supply.json', [{ id: 'mine' }]);
    put(there, 'supply/now', 'supply.json', [{ id: 'theirs' }]);
    expect(() => take(there, here)).toThrow("another supply is called 'now'");
    expect(() => take(join(root, 'nowhere'), here)).toThrow('nothing at');
  });
});
