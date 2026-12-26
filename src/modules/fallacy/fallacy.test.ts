import { describe, expect, it } from 'vitest';
import { filterPassages } from '../technique/engine';
import { PASSAGES } from './catalog';
import { FALLACIES } from './taxonomy';

const spot = PASSAGES.filter((p) => p.mode === 'spot');
const guard = PASSAGES.filter((p) => p.mode === 'judge');

describe('fallacy catalog', () => {
  it('contains 300 passages (210 spot + 90 guard) and 26 fallacies', () => {
    expect(PASSAGES).toHaveLength(300);
    expect(spot).toHaveLength(210);
    expect(guard).toHaveLength(90);
    expect(FALLACIES).toHaveLength(26);
    expect(spot.filter((p) => p.findings.length === 0)).toHaveLength(25);
    expect(guard.filter((p) => p.answer === 1)).toHaveLength(45);
    expect(guard.filter((p) => p.answer === 2)).toHaveLength(45);
  });

  it('has enough passages per category and domain filter', () => {
    expect(filterPassages(spot, FALLACIES, ['Attacks'], []).length).toBeGreaterThan(10);
    expect(filterPassages(spot, FALLACIES, [], ['Work']).length).toBeGreaterThan(10);
  });
});
