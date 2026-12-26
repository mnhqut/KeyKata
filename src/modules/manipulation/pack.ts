import { techniquePackData } from '../technique/pack';

const EXPLAIN: Record<'spot' | 'boundary', string> = {
  spot: 'Spot all manipulation tactics in the passage (keys 1–6, 0 for healthy/direct, Enter)',
  boundary: 'Judge whether the passage is Manipulation (1) or a Healthy Boundary / Honest Pushback (2)',
};

export function manipulationPackData(topic: keyof typeof EXPLAIN) {
  return techniquePackData('manipulation', topic, EXPLAIN[topic]);
}
