import type { TreeTopic } from './engine';

export function treePackData(topic: TreeTopic) {
  return {
    version: '1',
    items: [
      {
        id: topic === 'avl' ? 'trees.avl.workspace' : 'trees.rb.workspace',
        tags: [topic],
        usefulness: 100,
        input: 'done',
        explain:
          topic === 'avl'
            ? 'Pick Demo or Practice, choose node count, then press Generate'
            : 'Pick Demo or Practice, choose node count, then press Generate',
        setup: { seed: 1, topic },
      },
    ],
  };
}
