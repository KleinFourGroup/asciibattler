/**
 * One change to the game's data: a file of `config/`, a path in it, the new
 * value. The path is a list of keys, where a string key into a list names
 * the entry with that `id`:
 * `['encounters.json', ['brigands', 'healthPool'], 22]`.
 */

export type Patch = readonly [file: string, path: ReadonlyArray<string | number>, value: unknown];

const step = (at: unknown, key: string | number): unknown =>
  Array.isArray(at) && typeof key === 'string'
    ? at.find((entry: { id?: unknown }) => entry.id === key)
    : (at as Record<string | number, unknown> | null | undefined)?.[key];

/** Make the change in `json`, the file's parsed text. A path that leads
 *  nowhere throws, so a misspelt change can't read as "no effect". */
export function applyPatch(json: unknown, [file, path, value]: Patch): void {
  const last = path.at(-1)!;
  const parent = path.slice(0, -1).reduce(step, json);
  // A whole entry of a list is changed at its place in the list.
  const key =
    Array.isArray(parent) && typeof last === 'string'
      ? parent.findIndex((entry: { id?: unknown }) => entry.id === last)
      : last;
  if (parent === null || typeof parent !== 'object' || !(key in parent)) {
    throw new Error(`lab patch: ${file} has nothing at ${path.join('.')}`);
  }
  (parent as Record<string | number, unknown>)[key] = value;
}
