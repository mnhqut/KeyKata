import { stringify } from 'yaml';

export function linearAlgebraPackYaml(): string {
  return stringify({
    version: '1',
    items: [
      {
        id: 'linalg.workspace',
        tags: ['gaussian'],
        usefulness: 100,
        input: 'done',
        explain: 'Pick Demo or Practice, choose size & goal, then press Generate',
        setup: { seed: 1 },
      },
    ],
  });
}
