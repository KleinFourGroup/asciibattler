// The map on its own, with a stand-in for the run: what its tests through
// `Run` (Run.test.ts, scriptedRun.test.ts) leave open. The byte proofs (the
// journals) hold most of it too, but name no rule when they break.
import { describe, expect, it } from 'vitest';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { deriveRng, RNG } from '../core/RNG';
import terrainJson from '../../config/terrain.json';
import { PRE_ROOT_NODE_ID } from './NodeMap';
import { FORCE_PROCEDURAL, type RunConfig } from './RunConfig';
import { RunMap, type RunMapHost } from './RunMap';
import { resolveRunInputs } from './runInputs';

function mapOf(seed: number, config: RunConfig = {}): { map: RunMap; run: RunMapHost } {
  const holdings = { playerHealth: 10, setPlayerHealth: () => {} };
  const run: RunMapHost = {
    bus: new EventBus<GameEvents>(),
    phase: 'map',
    streamRng: (key, sectorIndex) => deriveRng(seed, key, sectorIndex),
    holdings,
  };
  return { map: new RunMap(run, resolveRunInputs(config), { config }), run };
}

const nextOf = (map: RunMap): number[] =>
  map.nodeMap.edges.filter((e) => e.from === map.currentNodeId).map((e) => e.to);

describe('RunMap', () => {
  it('lets the run move along an edge, and to nothing else', () => {
    let refusedOnNextHop = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const { map } = mapOf(seed);
      expect(map.nodeMap.nodes.filter((n) => map.isFrontier(n.id)).map((n) => n.id)).toEqual([
        map.nodeMap.rootId,
      ]);
      map.moveTo(map.nodeMap.rootId);
      while (!map.atTerminal) {
        const open = map.nodeMap.nodes.filter((n) => map.isFrontier(n.id)).map((n) => n.id);
        expect(open.sort()).toEqual([...new Set(nextOf(map))].sort());
        refusedOnNextHop += map.nodeMap.hops[map.currentHop + 1]!.length - open.length;
        map.moveTo(open[0]!);
      }
    }
    // The control: some next hops do hold a node the run cannot reach.
    expect(refusedOnNextHop).toBeGreaterThan(0);
  });

  it('marks each node left, never the start, and drops the trail with the sector', () => {
    const { map, run } = mapOf(3);
    const root = map.nodeMap.rootId;
    map.moveTo(root);
    expect([...map.visitedNodes]).toEqual([]);
    map.moveTo(nextOf(map)[0]!);
    expect([...map.visitedNodes]).toEqual([root]);
    map.advanceSector();
    expect([...map.visitedNodes]).toEqual([]);
    expect(map.currentNodeId).toBe(PRE_ROOT_NODE_ID);
    expect(run.phase).toBe('sectorCleared');
  });

  it('leaves the sector-cleared gate once, and does nothing outside it', () => {
    const { map, run } = mapOf(3);
    map.advanceSector();
    run.phase = 'port';
    map.handleDismissSectorCleared();
    expect(run.phase).toBe('port');
    expect(map.clearedSector).not.toBeNull();
    run.phase = 'sectorCleared';
    map.handleDismissSectorCleared();
    expect(run.phase).toBe('map');
    expect(map.clearedSector).toBeNull();
  });

  it('shapes a later sector by the scatter dials too', () => {
    const portsInSecond = (config: RunConfig): number => {
      let ports = 0;
      for (let seed = 1; seed <= 10; seed++) {
        const { map } = mapOf(seed, config);
        map.advanceSector();
        ports += map.nodeMap.nodes.filter((n) => n.kind === 'port').length;
      }
      return ports;
    };
    expect(portsInSecond({ portChance: 0 })).toBe(0);
    expect(portsInSecond({})).toBeGreaterThan(0);
  });

  it('warns of an entry with no node to land on in its own act alone, as it is entered', () => {
    const { map, run } = mapOf(3, {
      portChance: 0,
      script: [{ act: 2, hop: 'all', port: [{ kind: 'daemon', id: 'moneta' }] }],
    });
    const heard: string[] = [];
    run.bus.on('script:warning', (e) => heard.push(e.text));
    expect(map.scriptWarnings).toEqual([]);
    map.advanceSector();
    expect(heard).toEqual([expect.stringMatching(/^script: act 2: .*port= finds no port node$/)]);
    expect(map.scriptWarnings).toEqual(heard);
  });

  it('draws a procedural side over the whole range of the config', () => {
    const { map } = mapOf(1, { forcedLayoutId: FORCE_PROCEDURAL });
    const sides = new Set<number>();
    for (let seed = 1; seed <= 400; seed++) {
      const board = map.buildEncounterMap(null, 0, new RNG(seed));
      expect(board.gridW).toBe(board.gridH);
      sides.add(board.gridW);
    }
    expect(Math.min(...sides)).toBe(terrainJson.proceduralMinSize);
    expect(Math.max(...sides)).toBe(terrainJson.proceduralMaxSize);
  });
});
