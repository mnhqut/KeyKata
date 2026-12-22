import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import { graphs } from '.';
import {
  applyDijkstra,
  applyKruskal,
  applyPrim,
  initDijkstra,
  initKruskal,
  initPrim,
  isDijkstraDone,
  isKruskalDone,
  isPrimDone,
  kruskalMoveProblem,
  mstTotalWeight,
  nextDijkstraNode,
  nextKruskalMove,
  nextPrimEdge,
  parseEdgeInput,
  parseKruskalInput,
  parseNodeInput,
  primEdgeProblem,
  randomGraph,
  type WeightedGraph,
} from './engine';
import { graphPackData } from './pack';

const SAMPLE: WeightedGraph = {
  nodes: [
    { id: 'A', x: 0, y: 0 },
    { id: 'B', x: 1, y: 0 },
    { id: 'C', x: 1, y: 1 },
    { id: 'D', x: 0, y: 1 },
  ],
  edges: [
    { id: 'A-B', u: 'A', v: 'B', weight: 1 },
    { id: 'A-C', u: 'A', v: 'C', weight: 5 },
    { id: 'B-C', u: 'B', v: 'C', weight: 2 },
    { id: 'B-D', u: 'B', v: 'D', weight: 6 },
    { id: 'C-D', u: 'C', v: 'D', weight: 1 },
  ],
};

describe('Dijkstra engine', () => {
  it('computes exact shortest paths and settles nodes in non-decreasing distance order', () => {
    let s = initDijkstra(SAMPLE, 'A');
    const order: string[] = [];
    while (!isDijkstraDone(SAMPLE, s)) {
      const next = nextDijkstraNode(SAMPLE, s)!;
      order.push(next);
      s = applyDijkstra(SAMPLE, s, next);
    }
    expect(order).toEqual(['A', 'B', 'C', 'D']);
    expect(s.dist).toEqual({ A: 0, B: 1, C: 3, D: 4 });
    expect(s.prev).toEqual({ A: null, B: 'A', C: 'B', D: 'C' });
  });
});

describe('Prim and Kruskal engines', () => {
  it('find identical optimal MST weight on the sample graph', () => {
    let p = initPrim('A');
    while (!isPrimDone(SAMPLE, p)) {
      p = applyPrim(SAMPLE, p, nextPrimEdge(SAMPLE, p)!.id);
    }
    let k = initKruskal(SAMPLE);
    while (!isKruskalDone(SAMPLE, k)) {
      k = applyKruskal(SAMPLE, k, nextKruskalMove(SAMPLE, k)!);
    }
    expect(mstTotalWeight(SAMPLE, p.mstEdges)).toBe(4);
    expect(mstTotalWeight(SAMPLE, k.mstEdges)).toBe(4);
  });

  it('rejects cycles and non-frontier edges', () => {
    const p0 = initPrim('A');
    expect(primEdgeProblem(SAMPLE, p0, 'C-D')).toContain('does not touch');

    let k = initKruskal(SAMPLE);
    k = applyKruskal(SAMPLE, k, { edgeId: 'A-B', action: 'add' });
    k = applyKruskal(SAMPLE, k, { edgeId: 'B-C', action: 'add' });
    expect(kruskalMoveProblem(SAMPLE, k, { edgeId: 'A-C', action: 'add' })).toContain('cycle');
    expect(kruskalMoveProblem(SAMPLE, k, { edgeId: 'A-C', action: 'skip' })).toBeNull();
  });

  it('agrees across random connected graphs of sizes 5..8', () => {
    const rand = mulberry32(77);
    for (const sz of [5, 6, 7, 8] as const) {
      const g = randomGraph(sz, rand);
      let p = initPrim('A');
      while (!isPrimDone(g, p)) {
        p = applyPrim(g, p, nextPrimEdge(g, p)!.id);
      }
      let k = initKruskal(g);
      while (!isKruskalDone(g, k)) {
        k = applyKruskal(g, k, nextKruskalMove(g, k)!);
      }
      expect(p.mstEdges.length).toBe(sz - 1);
      expect(k.mstEdges.length).toBe(sz - 1);
      expect(mstTotalWeight(g, p.mstEdges)).toBe(mstTotalWeight(g, k.mstEdges));
    }
  });
});

describe('Graph input parsers & pack loading', () => {
  it('parses nodes, edges, and Kruskal moves forgivingly', () => {
    expect(parseNodeInput('c', SAMPLE)).toBe('C');
    expect(parseNodeInput('Z', SAMPLE)).toBeNull();
    expect(parseEdgeInput('c-b', SAMPLE)).toBe('B-C');
    expect(parseEdgeInput('ac', SAMPLE)).toBe('A-C');
    expect(parseKruskalInput('add a-b', SAMPLE)).toEqual({ edgeId: 'A-B', action: 'add' });
    expect(parseKruskalInput('skip c-a', SAMPLE)).toEqual({ edgeId: 'A-C', action: 'skip' });
    expect(parseKruskalInput('b-d', SAMPLE)).toEqual({ edgeId: 'B-D', action: 'add' });
  });

  it('loads Dijkstra and MST packs cleanly', () => {
    const dPack = loadPackData(graphs, graphPackData('dijkstra'));
    const mPack = loadPackData(graphs, graphPackData('mst'));
    expect(dPack.items[0].setup.topic).toBe('dijkstra');
    expect(mPack.items[0].setup.topic).toBe('mst');
  });
});
