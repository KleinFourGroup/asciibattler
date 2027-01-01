/**
 * Join another machine's kept fights and runs to this one's: `npm run lab --
 * take --from=<its output/lab>`. A kept file's name and first line say what
 * it answers for, the code included, so the same name on two machines holds
 * the same fights. Where both have one, the two must agree on everything but
 * the time it took, and nothing is taken where they don't.
 */

import {
  appendFileSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
} from 'node:fs';
import { join } from 'node:path';

export interface Taking {
  /** Rows that were new here, rows both had, and supplies that were new. */
  readonly added: number;
  readonly both: number;
  readonly supplies: readonly string[];
}

const LAB = join('output', 'lab');

/** A row's name, and the row without the time it took: a kept fight, or a
 *  kept run as `[name, row]`. */
function nameAndRow(line: string): [name: string, row: string] {
  const row = JSON.parse(line) as { id: string; ms?: number } | [string, unknown];
  if (Array.isArray(row)) return [row[0], line];
  return [row.id, JSON.stringify({ ...row, ms: 0 })];
}

const linesOf = (file: string): string[] => readFileSync(file, 'utf8').split('\n').filter(Boolean);
const filesIn = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).sort() : []);

export function take(from: string, into: string = LAB): Taking {
  if (!existsSync(from)) throw new Error(`nothing at ${from}`);
  const doing: (() => void)[] = [];
  const supplies: string[] = [];
  let [added, both] = [0, 0];

  for (const name of filesIn(join(from, 'supply'))) {
    const [theirs, mine] = [join(from, 'supply', name), join(into, 'supply', name)];
    const idOf = (dir: string): string =>
      (JSON.parse(readFileSync(join(dir, 'supply.json'), 'utf8')) as { id: string }).id;
    if (!existsSync(mine)) {
      supplies.push(name);
      doing.push(() => cpSync(theirs, mine, { recursive: true }));
    } else if (idOf(theirs) !== idOf(mine))
      throw new Error(
        `another supply is called '${name}' here: ${idOf(mine)}, not ${idOf(theirs)}`,
      );
  }

  for (const kind of ['kept', 'kept-runs']) {
    for (const name of filesIn(join(from, kind))) {
      const [theirs, mine] = [join(from, kind, name), join(into, kind, name)];
      const [head, ...rows] = linesOf(theirs);
      if (!existsSync(mine)) {
        added += rows.length;
        doing.push(() => {
          mkdirSync(join(into, kind), { recursive: true });
          copyFileSync(theirs, mine);
        });
        continue;
      }
      const [myHead, ...myRows] = linesOf(mine);
      if (head !== myHead) throw new Error(`${kind}/${name} answers for something else here`);
      const have = new Map(myRows.map(nameAndRow));
      const fresh: string[] = [];
      for (const line of rows) {
        const [id, row] = nameAndRow(line);
        const held = have.get(id);
        if (held === undefined) fresh.push(line);
        else if (held === row) both++;
        else throw new Error(`${kind}/${name}, ${id}: here ${held}, there ${row}`);
      }
      added += fresh.length;
      if (fresh.length > 0) doing.push(() => appendFileSync(mine, `${fresh.join('\n')}\n`));
    }
  }
  // Everything is compared before anything is written.
  for (const act of doing) act();
  return { added, both, supplies };
}

export const takenText = ({ added, both, supplies }: Taking): string =>
  `${added} kept fights and runs are new here; ${both} are in both places and agree` +
  (supplies.length > 0 ? `; new supplies: ${supplies.join(', ')}` : '');
