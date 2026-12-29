/**
 * The runs the harness's own tests play. They ask about its wiring (an arm
 * left off changes nothing, a seed gives one result, an arm turned on is
 * felt), and not about a board, so the board is chosen here and not dealt.
 *
 * With every sector's pool open, the few seeds these tests play again and
 * again land on whatever boards the pool deals them, and one more layout
 * deals them all afresh: four layouts once took these files from 147 s of
 * battle to 404. `tests/integration/layout-deadlock.test.ts` plays every
 * layout, and `occupancyInvariant.test.ts` whole runs over the open pools.
 */

/** Four hops on procedural boards, small and quick. */
export const SHORT = { runConfig: { hopCount: 4, forcedLayoutId: 'procedural' } } as const;

/** Two hops on a large authored board, with chasms, totems and a camp: for
 *  what reads the terrain, the searcher and the traffic scripts. */
export const RAVINE = { runConfig: { hopCount: 2, forcedLayoutId: 'ravine' } } as const;
