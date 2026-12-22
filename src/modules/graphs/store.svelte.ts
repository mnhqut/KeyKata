import { recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  applyDijkstra,
  applyKruskal,
  applyPrim,
  dijkstraNodeProblem,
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
  primEdgeProblem,
  randomGraph,
  type DijkstraState,
  type GraphSize,
  type GraphTopic,
  type KruskalMove,
  type KruskalState,
  type MstAlgorithm,
  type PrimState,
  type WeightedGraph,
} from './engine';
import { loadGraphSettings, saveGraphSettings, type GraphMode } from './settings';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadGraphSettings();

export const graphStore = $state<{
  topic: GraphTopic;
  mode: GraphMode;
  mstAlgo: MstAlgorithm;
  size: GraphSize;
  graph: WeightedGraph | null;
  // Per-algorithm state stacks (index 0 = initial state; top = current)
  dijkstraStack: DijkstraState[];
  primStack: PrimState[];
  kruskalStack: KruskalState[];
  round: number;
  done: boolean;
  statusMsg: StatusBanner | null;
  showAnswer: boolean;
  showHint: boolean;
  hintsUsed: number;
}>({
  topic: 'dijkstra',
  mode: initial.mode,
  mstAlgo: initial.mstAlgo,
  size: initial.size,
  graph: null,
  dijkstraStack: [],
  primStack: [],
  kruskalStack: [],
  round: 0,
  done: false,
  statusMsg: null,
  showAnswer: false,
  showHint: false,
  hintsUsed: 0,
});

function persist() {
  saveGraphSettings({
    mode: graphStore.mode,
    mstAlgo: graphStore.mstAlgo,
    size: graphStore.size,
  });
}

function clearBoard() {
  graphStore.graph = null;
  graphStore.dijkstraStack = [];
  graphStore.primStack = [];
  graphStore.kruskalStack = [];
  graphStore.done = false;
  graphStore.statusMsg = null;
  graphStore.showAnswer = false;
  graphStore.showHint = false;
  graphStore.hintsUsed = 0;
}

export function setGraphTopic(next: GraphTopic) {
  if (next === graphStore.topic) return;
  graphStore.topic = next;
  clearBoard();
}

export function setGraphMode(next: GraphMode) {
  if (next === graphStore.mode) return;
  graphStore.mode = next;
  clearBoard();
  persist();
}

export function setMstAlgorithm(next: MstAlgorithm) {
  if (next === graphStore.mstAlgo) return;
  graphStore.mstAlgo = next;
  clearBoard();
  persist();
}

export function setGraphSize(next: GraphSize) {
  graphStore.size = next;
  clearBoard();
  persist();
}

export function generateGraph() {
  const g = randomGraph(graphStore.size);
  graphStore.round += 1;
  graphStore.graph = g;
  graphStore.dijkstraStack = [initDijkstra(g, 'A')];
  graphStore.primStack = [initPrim('A')];
  graphStore.kruskalStack = [initKruskal(g)];
  graphStore.done = false;
  graphStore.statusMsg = null;
  graphStore.showAnswer = false;
  graphStore.showHint = false;
  graphStore.hintsUsed = 0;
}

export function currentDijkstra(): DijkstraState | null {
  return graphStore.dijkstraStack.at(-1) ?? null;
}

export function currentPrim(): PrimState | null {
  return graphStore.primStack.at(-1) ?? null;
}

export function currentKruskal(): KruskalState | null {
  return graphStore.kruskalStack.at(-1) ?? null;
}

function optimalMstWeight(g: WeightedGraph): number {
  let s = initPrim('A');
  while (!isPrimDone(g, s)) {
    const e = nextPrimEdge(g, s);
    if (!e) break;
    s = applyPrim(g, s, e.id);
  }
  return mstTotalWeight(g, s.mstEdges);
}

function optimalDijkstraDist(g: WeightedGraph): Record<string, number | null> {
  let s = initDijkstra(g, 'A');
  while (!isDijkstraDone(g, s)) {
    const n = nextDijkstraNode(g, s);
    if (!n) break;
    s = applyDijkstra(g, s, n);
  }
  return s.dist;
}

export function submitDijkstraNode(nodeId: string): boolean {
  const g = graphStore.graph;
  const cur = currentDijkstra();
  if (!g || !cur || graphStore.done) return false;
  const id = nodeId.toUpperCase();
  const err = dijkstraNodeProblem(g, cur, id);
  if (err) {
    graphStore.statusMsg = { kind: 'wrong', text: `✗ ${err}` };
    return false;
  }

  if (graphStore.mode === 'demo') {
    const expected = nextDijkstraNode(g, cur);
    if (!expected) return false;
    const expDist = cur.dist[expected];
    const pickedDist = cur.dist[id];
    if (id !== expected && pickedDist !== expDist) {
      graphStore.statusMsg = {
        kind: 'wrong',
        text: `✗ Node ${id} has distance ${pickedDist}, not the minimum (${expected}: ${expDist}).`,
      };
      return false;
    }
    const next = applyDijkstra(g, cur, id);
    graphStore.dijkstraStack = [...graphStore.dijkstraStack, next];
    graphStore.showAnswer = false;
    graphStore.showHint = false;
    if (isDijkstraDone(g, next)) {
      graphStore.done = true;
      graphStore.statusMsg = { kind: 'ok', text: `✓ All shortest paths from A finalized!` };
    } else {
      graphStore.statusMsg = { kind: 'ok', text: `✓ Settled ${id} (d = ${cur.dist[id]}).` };
    }
    return true;
  }

  const next = applyDijkstra(g, cur, id);
  graphStore.dijkstraStack = [...graphStore.dijkstraStack, next];
  graphStore.statusMsg = null;
  graphStore.showHint = false;
  return true;
}

export function submitPrimEdge(edgeId: string): boolean {
  const g = graphStore.graph;
  const cur = currentPrim();
  if (!g || !cur || graphStore.done) return false;
  const err = primEdgeProblem(g, cur, edgeId);
  if (err) {
    graphStore.statusMsg = { kind: 'wrong', text: `✗ ${err}` };
    return false;
  }

  if (graphStore.mode === 'demo') {
    const expected = nextPrimEdge(g, cur);
    const picked = g.edges.find((e) => e.id === edgeId);
    if (!expected || !picked) return false;
    if (picked.weight !== expected.weight) {
      graphStore.statusMsg = {
        kind: 'wrong',
        text: `✗ Edge ${edgeId} (w=${picked.weight}) is not the lightest frontier edge (${expected.id}, w=${expected.weight}).`,
      };
      return false;
    }
    const next = applyPrim(g, cur, edgeId);
    graphStore.primStack = [...graphStore.primStack, next];
    graphStore.showAnswer = false;
    graphStore.showHint = false;
    if (isPrimDone(g, next)) {
      graphStore.done = true;
      graphStore.statusMsg = {
        kind: 'ok',
        text: `✓ Prim MST complete! Total weight = ${mstTotalWeight(g, next.mstEdges)}.`,
      };
    } else {
      graphStore.statusMsg = { kind: 'ok', text: `✓ Added ${edgeId} (w=${picked.weight}).` };
    }
    return true;
  }

  const next = applyPrim(g, cur, edgeId);
  graphStore.primStack = [...graphStore.primStack, next];
  graphStore.statusMsg = null;
  graphStore.showHint = false;
  return true;
}

export function submitKruskalMove(move: KruskalMove): boolean {
  const g = graphStore.graph;
  const cur = currentKruskal();
  if (!g || !cur || graphStore.done) return false;
  const err = kruskalMoveProblem(g, cur, move);
  if (err) {
    graphStore.statusMsg = { kind: 'wrong', text: `✗ ${err}` };
    return false;
  }

  if (graphStore.mode === 'demo') {
    const expected = nextKruskalMove(g, cur);
    if (!expected) return false;
    const expEdge = g.edges.find((e) => e.id === expected.edgeId)!;
    const pickedEdge = g.edges.find((e) => e.id === move.edgeId)!;
    if (pickedEdge.weight !== expEdge.weight || move.action !== expected.action) {
      graphStore.statusMsg = {
        kind: 'wrong',
        text: `✗ Expected ${expected.action} ${expected.edgeId} (w=${expEdge.weight}) — watch the demo and try again.`,
      };
      return false;
    }
    const next = applyKruskal(g, cur, move);
    graphStore.kruskalStack = [...graphStore.kruskalStack, next];
    graphStore.showAnswer = false;
    graphStore.showHint = false;
    if (isKruskalDone(g, next)) {
      graphStore.done = true;
      graphStore.statusMsg = {
        kind: 'ok',
        text: `✓ Kruskal MST complete! Total weight = ${mstTotalWeight(g, next.mstEdges)}.`,
      };
    } else {
      graphStore.statusMsg = {
        kind: 'ok',
        text: `✓ ${move.action === 'add' ? 'Added' : 'Skipped (cycle)'} ${move.edgeId}.`,
      };
    }
    return true;
  }

  const next = applyKruskal(g, cur, move);
  graphStore.kruskalStack = [...graphStore.kruskalStack, next];
  graphStore.statusMsg = null;
  graphStore.showHint = false;
  return true;
}

export function undoGraphStep() {
  if (graphStore.topic === 'dijkstra') {
    if (graphStore.dijkstraStack.length <= 1) return;
    graphStore.dijkstraStack = graphStore.dijkstraStack.slice(0, -1);
  } else if (graphStore.mstAlgo === 'prim') {
    if (graphStore.primStack.length <= 1) return;
    graphStore.primStack = graphStore.primStack.slice(0, -1);
  } else {
    if (graphStore.kruskalStack.length <= 1) return;
    graphStore.kruskalStack = graphStore.kruskalStack.slice(0, -1);
  }
  graphStore.done = false;
  graphStore.statusMsg = null;
  graphStore.showAnswer = false;
}

export function restartGraph() {
  if (!graphStore.graph) return;
  if (graphStore.topic === 'dijkstra') {
    graphStore.dijkstraStack = [initDijkstra(graphStore.graph, 'A')];
  } else if (graphStore.mstAlgo === 'prim') {
    graphStore.primStack = [initPrim('A')];
  } else {
    graphStore.kruskalStack = [initKruskal(graphStore.graph)];
  }
  graphStore.done = false;
  graphStore.statusMsg = null;
  graphStore.showAnswer = false;
  graphStore.showHint = false;
}

export function declareGraphDone() {
  const g = graphStore.graph;
  if (!g) return;

  if (graphStore.topic === 'dijkstra') {
    const cur = currentDijkstra()!;
    if (!isDijkstraDone(g, cur)) {
      graphStore.statusMsg = { kind: 'wrong', text: 'Not yet done — unsettled reachable nodes remain!' };
      return;
    }
    const opt = optimalDijkstraDist(g);
    const exact = g.nodes.every((n) => cur.dist[n.id] === opt[n.id]);
    if (!exact) {
      graphStore.statusMsg = {
        kind: 'wrong',
        text: 'All nodes settled, but a node was settled out of minimum-distance order so distances are suboptimal. Undo or Restart!',
      };
      return;
    }
    graphStore.done = true;
    recordChallengeOutcome('graphs-dijkstra', graphStore.hintsUsed === 0);
    void recordWorkspaceAttempt({
      module: 'graphs-dijkstra',
      itemId: `dijkstra-${graphStore.round}`,
      correct: true,
      errors: graphStore.hintsUsed,
    });
    graphStore.statusMsg = {
      kind: 'ok',
      text: `✓ Correct! All shortest paths from A match optimal distances${graphStore.hintsUsed ? ` (${graphStore.hintsUsed} hints)` : ''}.`,
    };
    return;
  }

  const edges = graphStore.mstAlgo === 'prim' ? currentPrim()!.mstEdges : currentKruskal()!.mstEdges;
  if (edges.length < g.nodes.length - 1) {
    graphStore.statusMsg = {
      kind: 'wrong',
      text: `Not yet complete — need ${g.nodes.length - 1} edges in the MST (currently ${edges.length}).`,
    };
    return;
  }
  const actual = mstTotalWeight(g, edges);
  const opt = optimalMstWeight(g);
  if (actual > opt) {
    graphStore.statusMsg = {
      kind: 'wrong',
      text: `Spanning tree has weight ${actual}, but the minimum is ${opt}. Undo and pick lighter edges!`,
    };
    return;
  }
  graphStore.done = true;
  recordChallengeOutcome('graphs-mst', graphStore.hintsUsed === 0);
  void recordWorkspaceAttempt({
    module: 'graphs-mst',
    itemId: `${graphStore.mstAlgo}-${graphStore.round}`,
    correct: true,
    errors: graphStore.hintsUsed,
  });
  graphStore.statusMsg = {
    kind: 'ok',
    text: `✓ Optimal MST! Total weight = ${actual}${graphStore.hintsUsed ? ` (${graphStore.hintsUsed} hints)` : ''}.`,
  };
}

export function toggleGraphAnswer() {
  graphStore.showAnswer = !graphStore.showAnswer;
}

export function toggleGraphHint() {
  if (!graphStore.showHint) graphStore.hintsUsed += 1;
  graphStore.showHint = !graphStore.showHint;
}
