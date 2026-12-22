import type { FallacyTopic } from './model';

const EXPLAIN: Record<FallacyTopic, string> = {
  spot: 'Spot all logical fallacies in the passage (keys 1–6, 0 for valid, Enter)',
  guard: 'Decide if the passage commits the named fallacy or if the guard holds (keys 1–2)',
};

export function fallacyPackData(topic: FallacyTopic) {
  return {
    version: '1',
    items: [
      {
        id: `fallacy.${topic}.workspace`,
        tags: ['fallacy', topic],
        usefulness: 100,
        input: 'done',
        explain: EXPLAIN[topic],
        setup: { topic },
      },
    ],
  };
}
