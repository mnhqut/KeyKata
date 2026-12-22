import type { ManipulationTopic } from './model';

const EXPLAIN: Record<ManipulationTopic, string> = {
  spot: 'Spot all manipulation tactics in the passage (keys 1–6, 0 for healthy/direct, Enter)',
  boundary: 'Judge whether the passage is Manipulation (1) or a Healthy Boundary / Honest Pushback (2)',
};

export function manipulationPackData(topic: ManipulationTopic) {
  return {
    version: '1',
    items: [
      {
        id: `manipulation.${topic}.workspace`,
        tags: ['manipulation', topic],
        usefulness: 100,
        input: 'done',
        explain: EXPLAIN[topic],
        setup: { topic },
      },
    ],
  };
}
