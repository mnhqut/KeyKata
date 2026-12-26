import { techniquePackData } from '../technique/pack';

const EXPLAIN: Record<'spot' | 'grade', string> = {
  spot: 'Spot all rhetorical devices in the passage (keys 1–6, 0 for plain prose, Enter)',
  grade: 'Judge whether the rhetorical device is Effective (1) or Overused / Misfire (2)',
};

export function rhetoricPackData(topic: keyof typeof EXPLAIN) {
  return techniquePackData('rhetoric', topic, EXPLAIN[topic]);
}
