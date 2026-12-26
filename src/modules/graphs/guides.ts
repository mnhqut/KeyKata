import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const graphsGuides: Record<string, SkillGuideData> = {
  'graphs-dijkstra': {
    summary:
      'Dijkstra’s algorithm finds the shortest path from a start node to every other node in a weighted graph with non-negative edge weights.',
    steps: [
      'Start with distance 0 at the source node and ∞ at all other nodes.',
      'Pick the unvisited node with the smallest tentative distance and settle (finalize) it.',
      'Relax its outgoing edges: if dist(u) + weight(u,v) < dist(v), update dist(v).',
      'Repeat until all reachable nodes are settled.',
    ],
    howToUse:
      'Choose Demo or Practice and click Generate. In Practice mode, click the next unvisited node with the smallest distance to settle it (distances update automatically), then click Done when finished.',
    tips: [
      'Always settle the unvisited node with the MINIMUM current distance.',
      'Settled nodes turn green; the active frontier shows tentative distances.',
    ],
  },
  'graphs-mst': {
    summary:
      'Minimum Spanning Tree (MST) connects all vertices of an undirected weighted graph with the smallest possible total edge weight and zero cycles. Compare Prim’s and Kruskal’s greedy strategies side by side.',
    steps: [
      'Prim’s: grow one connected tree from the start node by repeatedly adding the cheapest edge crossing from visited → unvisited.',
      'Kruskal’s: sort all edges globally from lightest to heaviest, and add each edge if it does not form a cycle.',
      'Stop once you have chosen V − 1 edges (all V vertices connected).',
    ],
    howToUse:
      'Toggle Prim or Kruskal, pick Demo or Practice, and click Generate. Click edges directly on the graph to add them to your MST; invalid or cycle-forming choices are explained immediately.',
    tips: [
      'Prim = cheapest edge touching the current tree.',
      'Kruskal = cheapest remaining edge anywhere that connects two separate components.',
    ],
  },
};
