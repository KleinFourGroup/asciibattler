/**
 * The game's catalogs as text, so a test file can be held to leaving them as
 * it found them. The test files of one worker share every module
 * (`isolate: false`, vite.config.ts), so a file that edits a catalog and
 * doesn't put it back changes what the next file reads, and only when the
 * file order puts the two together.
 *
 * A catalog here is any object or array a `src/config` module exports, by
 * reference, since that is what a test can reach to edit: the loaders'
 * results and the dial tables. Left out: the schemas, and the prose tables
 * (`*_PROSE`), which are half a megabyte of source rows that only the i18n
 * scripts read. A value a module keeps private is out of reach here as it is
 * to a test.
 */

type Module = Readonly<Record<string, unknown>>;

const isSchema = (value: object): boolean => '_zod' in value || '_def' in value;

const asText = (value: object): string =>
  JSON.stringify(value instanceof Map || value instanceof Set ? [...value] : value) ?? '';

/** `<module> <export>` → its value as text, for every catalog in `modules`. */
export function catalogTexts(modules: Readonly<Record<string, Module>>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [path, module] of Object.entries(modules)) {
    for (const [name, value] of Object.entries(module)) {
      if (typeof value !== 'object' || value === null) continue;
      if (name.endsWith('_PROSE') || isSchema(value)) continue;
      out.set(`${path.replace(/^.*\//, '')} ${name}`, asText(value));
    }
  }
  return out;
}

/** The catalogs whose text differs, each with the first place it does. */
export function changedCatalogs(before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>): string[] {
  return [...before].flatMap(([name, was]) => {
    const now = after.get(name) ?? '';
    if (now === was) return [];
    let at = 0;
    while (at < was.length && was[at] === now[at]) at++;
    const near = (text: string): string => text.slice(Math.max(0, at - 40), at + 40);
    return [`${name}: …${near(was)}… became …${near(now)}…`];
  });
}
