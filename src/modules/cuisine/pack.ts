import type { CuisineTopic } from './engine';

const EXPLAIN: Record<CuisineTopic, string> = {
  match: 'Pick ALL dishes containing every listed ingredient (keys 1–5, Enter)',
  impostor: 'Spot the 1–2 impostor ingredients that do not belong (keys 1–6, Enter)',
  reveal: 'Identify the dish as ingredients are revealed (keys 1–5)',
};

export function cuisinePackData(topic: CuisineTopic) {
  return {
    version: '1',
    items: [
      {
        id: `cuisine.${topic}.workspace`,
        tags: ['cuisine', topic],
        usefulness: 100,
        input: 'done',
        explain: EXPLAIN[topic],
        setup: { topic },
      },
    ],
  };
}
