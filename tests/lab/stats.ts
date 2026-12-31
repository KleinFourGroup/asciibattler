/** A mean with its standard error, and the paired difference of two sides
 *  fought from the same doors. */

import type { Fight } from './fight';

export interface Mean {
  readonly n: number;
  readonly mean: number;
  /** The standard deviation of one value, and the standard error. */
  readonly sd: number;
  readonly se: number;
}

export function meanOf(values: readonly number[]): Mean {
  const n = values.length;
  const mean = values.reduce((sum, v) => sum + v, 0) / n;
  const sd = n > 1 ? Math.sqrt(values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (n - 1)) : NaN;
  return { n, mean, sd, se: sd / Math.sqrt(n) };
}

/** The mean of values that come in groups, whose standard error allows for a
 *  group's values going together: the fights of one run share its deck. */
export function groupedMean(
  values: readonly { readonly group: number; readonly value: number }[],
): Mean {
  const { n, mean, sd } = meanOf(values.map((v) => v.value));
  const sums = new Map<number, number>();
  for (const { group, value } of values) sums.set(group, (sums.get(group) ?? 0) + value - mean);
  const g = sums.size;
  const spread = [...sums.values()].reduce((total, s) => total + s * s, 0);
  return { n, mean, sd, se: g > 1 ? Math.sqrt((spread * g) / (g - 1)) / n : NaN };
}

/** `changed − base` over the doors both sides fought. */
export function pairedDifference(
  base: ReadonlyMap<string, Fight>,
  changed: ReadonlyMap<string, Fight>,
): Mean {
  const both = [...base.keys()].filter((id) => changed.has(id));
  return meanOf(both.map((id) => changed.get(id)!.cost - base.get(id)!.cost));
}

export const plusMinus = ({ mean, se }: Mean, digits = 2): string =>
  `${mean.toFixed(digits)} ± ${se.toFixed(digits)}`;
