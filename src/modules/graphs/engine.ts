// Pure weighted undirected graph generator and step-by-step engines for Dijkstra, Prim, and Kruskal.

export type GraphTopic = 'dijkstra' | 'mst';
export type MstAlgorithm = 'prim' | 'kruskal';
export type GraphSize = 5 | 6 | 7 | 8;

export const GRAPH_SIZES: GraphSize[] = [5, 6, 7, 8];

export interface GraphNode {
  id: string; // 'A', 'B', ...
  x: number; // SVG coords in 0..420 x 0..270
  y: number;
}

export interface GraphEdge {
  id: string; // canonical 'A-B' (u < v)
  u: string;
  v: string;
  weight: number;
}

export interface WeightedGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function edgeId(a: string, b: string): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function otherEnd(edge: GraphEdge, node: string): string {
  return edge.u === node ? edge.v : edge.u;
}

/** Generates a connected undirected weighted graph (weights 1..15) with clean circular node layout. */
export function randomGraph(nodeCount: GraphSize, rand: () => number = Math.random): WeightedGraph {
  const cx = 210;
  const cy = 135;
  const rx = 152;
  const ry = 98;
  const nodes: GraphNode[] = Array.from({ length: nodeCount }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / nodeCount;
    return {
      id: String.fromCharCode(65 + i),
      x: Math.round(cx + rx * Math.cos(angle)),
      y: Math.round(cy + ry * Math.sin(angle)),
    };
  });

  const edgeMap = new Map<string, GraphEdge>();
  const addEdge = (u: string, v: string, w?: number) => {
    if (u === v) return;
    const id = edgeId(u, v);
    if (edgeMap.has(id)) return;
    const [a, b] = u < v ? [u, v] : [v, u];
    const weight = w ?? 1 + Math.floor(rand() * 15);
    edgeMap.set(id, { id, u: a, v: b, weight });
  };

  // Start with a random spanning tree so the graph is guaranteed connected.
  const order = nodes.map((n) => n.id);
  for (let i = 1; i < order.length; i++) {
    const parentIdx = Math.floor(rand() * i);
    addEdge(order[parentIdx], order[i]);
  }

  // Add extra chords (preferring perimeter and non-cluttered chords) to create interesting choices & cycles.
  for (let i = 0; i < nodeCount; i++) {
    addEdge(nodes[i].id, nodes[(i + 1) % nodeCount].id);
  }
  const targetEdges = Math.min(Math.floor(nodeCount * 1.85), (nodeCount * (nodeCount - 1)) / 2);
  let guard = 0;
  while (edgeMap.size < targetEdges && guard < 100) {
    guard++;
    const i = Math.floor(rand() * nodeCount);
    const j = Math.floor(rand() * nodeCount);
    if (i !== j) addEdge(nodes[i].id, nodes[j].id);
  }

  const edges = [...edgeMap.values()].sort((a, b) => a.id.localeCompare(b.id));
  return { nodes, edges };
}

// ─── Dijkstra (Single-Source Shortest Path from 'A') ─────────────────────────

export interface Relaxation {
  from: string;
  to: string;
  oldDist: number | null;
  newDist: number;
}

export interface DijkstraState {
  source: string;
  settled: string[];
  dist: Record<string, number | null>;
  prev: Record<string, string | null>;
  lastRelaxed: Relaxation[];
}

export function initDijkstra(graph: WeightedGraph, source = 'A'): DijkstraState {
  const dist: Record<string, number | null> = {};
  const prev: Record<string, string | null> = {};
  for (const n of graph.nodes) {
    dist[n.id] = n.id === source ? 0 : null;
    prev[n.id] = null;
  }
  return { source, settled: [], dist, prev, lastRelaxed: [] };
}

export function isDijkstraDone(graph: WeightedGraph, state: DijkstraState): boolean {
  return graph.nodes.every((n) => state.settled.includes(n.id) || state.dist[n.id] === null);
}

/** Next node to settle: unsettled node with smallest finite tentative distance (tie-break alphabetically). */
export function nextDijkstraNode(graph: WeightedGraph, state: DijkstraState): string | null {
  let best: string | null = null;
  let bestDist = Infinity;
  for (const n of graph.nodes) {
    if (state.settled.includes(n.id)) continue;
    const d = state.dist[n.id];
    if (d !== null && (d < bestDist || (d === bestDist && best !== null && n.id < best))) {
      best = n.id;
      bestDist = d;
    }
  }
  return best;
}

export function dijkstraNodeProblem(graph: WeightedGraph, state: DijkstraState, nodeId: string): string | null {
  const id = nodeId.toUpperCase();
  if (!graph.nodes.some((n) => n.id === id)) return `Unknown node "${nodeId}".`;
  if (state.settled.includes(id)) return `Node ${id} is already settled.`;
  if (state.dist[id] === null) return `Node ${id} is currently unreachable (distance ∞).`;
  return null;
}

export function applyDijkstra(graph: WeightedGraph, state: DijkstraState, nodeId: string): DijkstraState {
  const id = nodeId.toUpperCase();
  const baseDist = state.dist[id];
  if (baseDist === null) return state;

  const dist = { ...state.dist };
  const prev = { ...state.prev };
  const settled = [...state.settled, id];
  const lastRelaxed: Relaxation[] = [];

  for (const e of graph.edges) {
    if (e.u !== id && e.v !== id) continue;
    const nb = otherEnd(e, id);
    if (settled.includes(nb)) continue;
    const cand = baseDist + e.weight;
    const oldDist = dist[nb];
    if (oldDist === null || cand < oldDist) {
      dist[nb] = cand;
      prev[nb] = id;
      lastRelaxed.push({ from: id, to: nb, oldDist, newDist: cand });
    }
  }

  return { source: state.source, settled, dist, prev, lastRelaxed };
}

/** Edges currently forming the shortest-path tree (from `prev`). */
export function dijkstraTreeEdgeIds(state: DijkstraState): Set<string> {
  const out = new Set<string>();
  for (const [node, parent] of Object.entries(state.prev)) {
    if (parent) out.add(edgeId(parent, node));
  }
  return out;
}

// ─── Prim (Vertex-Based Minimum Spanning Tree) ───────────────────────────────

export interface PrimState {
  visited: string[];
  mstEdges: string[];
}

export function initPrim(start = 'A'): PrimState {
  return { visited: [start], mstEdges: [] };
}

export function primFrontierEdges(graph: WeightedGraph, state: PrimState): GraphEdge[] {
  const vis = new Set(state.visited);
  return graph.edges.filter((e) => vis.has(e.u) !== vis.has(e.v));
}

export function isPrimDone(graph: WeightedGraph, state: PrimState): boolean {
  return state.mstEdges.length === graph.nodes.length - 1;
}

export function nextPrimEdge(graph: WeightedGraph, state: PrimState): GraphEdge | null {
  const frontier = primFrontierEdges(graph, state);
  if (frontier.length === 0) return null;
  return frontier.reduce((best, cur) =>
    cur.weight < best.weight || (cur.weight === best.weight && cur.id < best.id) ? cur : best,
  );
}

export function primEdgeProblem(graph: WeightedGraph, state: PrimState, id: string): string | null {
  const e = graph.edges.find((x) => x.id === id);
  if (!e) return `Edge "${id}" does not exist in this graph.`;
  if (state.mstEdges.includes(id)) return `Edge ${id} is already in the MST.`;
  const vis = new Set(state.visited);
  if (vis.has(e.u) && vis.has(e.v)) return `Edge ${id} connects two already-visited nodes (forms a cycle).`;
  if (!vis.has(e.u) && !vis.has(e.v)) return `Edge ${id} does not touch the current Prim tree yet.`;
  return null;
}

export function applyPrim(graph: WeightedGraph, state: PrimState, id: string): PrimState {
  const e = graph.edges.find((x) => x.id === id);
  if (!e) return state;
  const vis = new Set(state.visited);
  const nextNode = vis.has(e.u) ? e.v : e.u;
  return {
    visited: [...state.visited, nextNode],
    mstEdges: [...state.mstEdges, e.id],
  };
}

// ─── Kruskal (Edge-Based Minimum Spanning Tree) ──────────────────────────────

export interface KruskalMove {
  edgeId: string;
  action: 'add' | 'skip';
}

export interface KruskalState {
  mstEdges: string[];
  skippedEdges: string[];
  /** Union-Find component ID per node (0..N-1) for color coding and cycle checks. */
  components: Record<string, number>;
}

export function initKruskal(graph: WeightedGraph): KruskalState {
  const components: Record<string, number> = {};
  graph.nodes.forEach((n, idx) => {
    components[n.id] = idx;
  });
  return { mstEdges: [], skippedEdges: [], components };
}

export function sortedKruskalEdges(graph: WeightedGraph): GraphEdge[] {
  return [...graph.edges].sort((a, b) => a.weight - b.weight || a.id.localeCompare(b.id));
}

export function isKruskalDone(graph: WeightedGraph, state: KruskalState): boolean {
  return state.mstEdges.length === graph.nodes.length - 1;
}

export function kruskalFormsCycle(graph: WeightedGraph, state: KruskalState, id: string): boolean {
  const e = graph.edges.find((x) => x.id === id);
  if (!e) return false;
  return state.components[e.u] === state.components[e.v];
}

export function nextKruskalMove(graph: WeightedGraph, state: KruskalState): KruskalMove | null {
  if (isKruskalDone(graph, state)) return null;
  const seen = new Set([...state.mstEdges, ...state.skippedEdges]);
  const next = sortedKruskalEdges(graph).find((e) => !seen.has(e.id));
  if (!next) return null;
  return {
    edgeId: next.id,
    action: kruskalFormsCycle(graph, state, next.id) ? 'skip' : 'add',
  };
}

export function kruskalMoveProblem(graph: WeightedGraph, state: KruskalState, move: KruskalMove): string | null {
  const e = graph.edges.find((x) => x.id === move.edgeId);
  if (!e) return `Edge "${move.edgeId}" does not exist in this graph.`;
  if (state.mstEdges.includes(move.edgeId)) return `Edge ${move.edgeId} is already in the MST.`;
  if (state.skippedEdges.includes(move.edgeId)) return `Edge ${move.edgeId} was already skipped.`;
  const cycle = kruskalFormsCycle(graph, state, move.edgeId);
  if (move.action === 'add' && cycle) {
    return `Cannot add ${move.edgeId} — both endpoints are in the same component (forms a cycle).`;
  }
  return null;
}

export function applyKruskal(graph: WeightedGraph, state: KruskalState, move: KruskalMove): KruskalState {
  const e = graph.edges.find((x) => x.id === move.edgeId);
  if (!e) return state;
  if (move.action === 'skip') {
    return {
      ...state,
      skippedEdges: [...state.skippedEdges, e.id],
    };
  }
  const cU = state.components[e.u];
  const cV = state.components[e.v];
  const keep = Math.min(cU, cV);
  const drop = Math.max(cU, cV);
  const components: Record<string, number> = {};
  for (const [node, comp] of Object.entries(state.components)) {
    components[node] = comp === drop ? keep : comp;
  }
  return {
    mstEdges: [...state.mstEdges, e.id],
    skippedEdges: state.skippedEdges,
    components,
  };
}

export function mstTotalWeight(graph: WeightedGraph, edgeIds: string[]): number {
  const set = new Set(edgeIds);
  return graph.edges.filter((e) => set.has(e.id)).reduce((sum, e) => sum + e.weight, 0);
}

// ─── Forgiving text parsers ──────────────────────────────────────────────────

/** Parses a node name like "C" or "c" for Dijkstra. */
export function parseNodeInput(raw: string, graph: WeightedGraph): string | null {
  const m = /^[a-h]$/i.exec(raw.trim());
  if (!m) return null;
  const id = m[0].toUpperCase();
  return graph.nodes.some((n) => n.id === id) ? id : null;
}

/** Parses an edge like "A-C", "AC", "c a", "A--C" into canonical edgeId. */
export function parseEdgeInput(raw: string, graph: WeightedGraph): string | null {
  const m = /^([a-h])[\s\-–—→<>,]*([a-h])$/i.exec(raw.trim());
  if (!m) return null;
  const id = edgeId(m[1].toUpperCase(), m[2].toUpperCase());
  return graph.edges.some((e) => e.id === id) ? id : null;
}

/** Parses a Kruskal move like "add A-C", "skip B-D", "A-C", "s B-D". */
export function parseKruskalInput(raw: string, graph: WeightedGraph): KruskalMove | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  let action: 'add' | 'skip' = 'add';
  let rest = s;
  if (/^(skip|reject|cycle|s)\s+/.test(s)) {
    action = 'skip';
    rest = s.replace(/^(skip|reject|cycle|s)\s+/, '');
  } else if (/^(add|take|accept|a)\s+/.test(s)) {
    action = 'add';
    rest = s.replace(/^(add|take|accept|a)\s+/, '');
  }
  const id = parseEdgeInput(rest, graph);
  return id ? { edgeId: id, action } : null;
}
