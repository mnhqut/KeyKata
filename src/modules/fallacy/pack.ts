import { techniquePackData } from '../technique/pack';

const EXPLAIN: Record<'spot' | 'guard', string> = {
  spot: 'Spot all logical fallacies in the passage (keys 1–6, 0 for valid, Enter)',
  guard: 'Decide if the passage commits the named fallacy or if the guard holds (keys 1–2)',
};

export function fallacyPackData(topic: keyof typeof EXPLAIN) {
  return techniquePackData('fallacy', topic, EXPLAIN[topic]);
}
