import type { CubeTopic } from './catalog';

export function cubePackData(topic: CubeTopic) {
  return {
    version: '1',
    items: [
      {
        id: `cube.${topic}.workspace`,
        tags: ['cube', topic],
        usefulness: 100,
        input: 'done',
        explain: 'Pick Demo or Practice and press Generate to start',
        setup: { seed: 1, topic },
      },
    ],
  };
}
