/**
 * What one part of the run uses of another (`Holdings.ts` and its like), for
 * a part's list of needs: the names given and no others, each to be read or
 * called and none written, an array among them not even in place. The
 * compiler holds all of it, so a list says the whole of what a part reaches.
 */
export type Uses<Part, Names extends keyof Part> = {
  readonly [Name in Names]: Part[Name] extends (infer Item)[] ? readonly Item[] : Part[Name];
};
