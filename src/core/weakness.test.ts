import { describe, expect, it } from 'vitest';
import type { Attempt } from './types';
import { BOOST_MAX, bigramSlowness, bigramTimes, weaknessBoost } from './weakness';

const keys = (pairs: [string, number][]) => pairs.map(([key, t]) => ({ key, t }));

describe('bigramTimes', () => {
  it('times each correct character from the previous one, slips included', () => {
    expect(bigramTimes('abc', keys([['a', 0], ['b', 100], ['x', 150], ['c', 400]]))).toEqual([
      ['ab', 100],
      ['bc', 300],
    ]);
  });

  it('handles characters beyond one UTF-16 unit and ignores keys after the end', () => {
    expect(bigramTimes('œu', keys([['œ', 0], ['u', 50], ['u', 60]]))).toEqual([['œu', 50]]);
  });
});

const attempt = (text: string, gaps: number[], t0 = 0): Attempt => {
  let t = t0;
  return {
    itemId: text, module: 'm', sessionId: 's', seed: 1, packVersion: 'v', mode: 'learning', answerVisible: true,
    preferred: true, tShow: t0, tFirstKey: t0, tDone: t0 + 1, errors: 0,
    keystrokes: [...text].map((key, i) => ({ key, t: (t += i ? gaps[i - 1] : 0) })),
  };
};

describe('bigramSlowness and weaknessBoost', () => {
  const past = [0, 1, 2].flatMap((n) => [attempt('ab', [100], n), attempt('cd', [100], n), attempt('ef', [400], n)]);
  const slowness = bigramSlowness(past, (a) => a.itemId);

  it('scores bigrams against the median one, needing a few samples', () => {
    expect(slowness.get('ab')).toBe(1);
    expect(slowness.get('ef')).toBe(4);
    expect(bigramSlowness(past.slice(0, 3), (a) => a.itemId).size).toBe(0);
  });

  it('boosts items made of slow bigrams, clamped; unknown bigrams count as typical', () => {
    const boost = weaknessBoost(
      [
        { id: 'slow', text: 'ef' },
        { id: 'typical', text: 'ab' },
        { id: 'new', text: 'zz' },
        { id: 'single', text: 'a' },
      ],
      slowness,
    );
    expect(boost.get('slow')).toBe(BOOST_MAX);
    expect(boost.get('typical')).toBe(1);
    expect(boost.get('new')).toBe(1);
    expect(boost.has('single')).toBe(false);
  });

  it('boosts nothing without history', () => {
    expect(weaknessBoost([{ id: 'x', text: 'ab' }], new Map()).size).toBe(0);
  });
});
