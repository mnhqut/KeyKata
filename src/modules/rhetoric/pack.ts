import type { RhetoricTopic } from './model';

const EXPLAIN: Record<RhetoricTopic, string> = {
  spot: 'Spot all rhetorical devices in the passage (keys 1–6, 0 for plain prose, Enter)',
  grade: 'Judge whether the rhetorical device is Effective (1) or Overused / Misfire (2)',
};

export function rhetoricPackData(topic: RhetoricTopic) {
  return {
    version: '1',
    items: [
      {
        id: `rhetoric.${topic}.workspace`,
        tags: ['rhetoric', topic],
        usefulness: 100,
        input: 'done',
        explain: EXPLAIN[topic],
        setup: { topic },
      },
    ],
  };
}
