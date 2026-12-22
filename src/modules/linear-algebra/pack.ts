import { stringify } from 'yaml';
import type { LinAlgTopic } from './settings';

export function linearAlgebraPackData(topic: LinAlgTopic = 'gaussian') {
  return {
    version: '1',
    items: [
      {
        id: topic === 'simplex' ? 'linalg.simplex.workspace' : 'linalg.workspace',
        tags: [topic],
        usefulness: 100,
        input: 'done',
        explain: 'Pick Demo or Practice, choose size, then press Generate',
        setup: { seed: 1, topic },
      },
    ],
  };
}

export function linearAlgebraPackYaml(topic: LinAlgTopic = 'gaussian'): string {
  return stringify(linearAlgebraPackData(topic));
}
