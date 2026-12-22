import type { GraphTopic } from './engine';

export function graphPackData(topic: GraphTopic) {
  return {
    version: '1',
    items: [
      {
        id: topic === 'dijkstra' ? 'graphs.dijkstra.workspace' : 'graphs.mst.workspace',
        tags: [topic],
        usefulness: 100,
        input: 'done',
        explain:
          topic === 'dijkstra'
            ? 'Pick Demo or Practice, choose node count, then press Generate'
            : 'Pick Prim or Kruskal, Demo or Practice, then press Generate',
        setup: { seed: 1, topic },
      },
    ],
  };
}
