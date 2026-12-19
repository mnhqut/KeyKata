import { describe, expect, it } from 'vitest';
import { buildWeights, mulberry32, pick, pickNext } from './generator';

const items = [
  { id: 'a', usefulness: 100 },
  { id: 'b', usefulness: 50 },
  { id: 'c', usefulness: 10 },
];

const sequence = (seed: number, alpha: number, n = 50) => {
  const rand = mulberry32(seed);
  const weights = buildWeights(items, { alpha });
  return Array.from({ length: n }, () => pick(rand, weights));
};

describe('generator', () => {
  it('replays the same sequence for the same seed', () => {
    expect(sequence(42, 1)).toEqual(sequence(42, 1));
    expect(sequence(42, 1)).not.toEqual(sequence(43, 1));
  });

  it('favours useful items more as alpha grows', () => {
    const share = (alpha: number) => sequence(7, alpha, 2000).filter((id) => id === 'a').length;
    expect(share(3)).toBeGreaterThan(share(1));
    expect(share(1)).toBeGreaterThan(share(0));
  });

  it('restricts the pool to the top N items', () => {
    const weights = buildWeights(items, { alpha: 1, topN: 2 });
    expect([...weights.keys()]).toEqual(['a', 'b']);
  });

  it('never repeats the previous item back-to-back', () => {
    const rand = mulberry32(1);
    const weights = buildWeights(items, { alpha: 3 });
    let previous: string | null = null;
    for (let i = 0; i < 200; i++) {
      const id = pickNext(rand, weights, previous);
      expect(id).not.toBe(previous);
      previous = id;
    }
  });
});

describe('buildWeights options', () => {
  it('multiplies by the boost, missing ids counting as 1', () => {
    const weights = buildWeights(items, { alpha: 1, boost: new Map([['b', 3]]) });
    expect([...weights.values()]).toEqual([100, 150, 10]);
  });

  it('gives template items their share of the total, whatever their number', () => {
    const many = [...items, { id: 't1', usefulness: 60, template: '{w}' }, { id: 't2', usefulness: 20, template: '{w}' }];
    const weights = buildWeights(many, { alpha: 1, templateShare: 0.25 });
    const total = [...weights.values()].reduce((s, w) => s + w, 0);
    expect((weights.get('t1')! + weights.get('t2')!) / total).toBeCloseTo(0.25);
    expect(weights.get('t1')! / weights.get('t2')!).toBeCloseTo(3);
  });
});
