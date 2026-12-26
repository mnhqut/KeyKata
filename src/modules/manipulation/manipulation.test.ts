import { describe, expect, it } from 'vitest';
import { MANIPULATION_PASSAGES } from './catalog';
import { MANIPULATION_TACTICS, MANIPULATION_FAMILIES } from './taxonomy';

const spot = MANIPULATION_PASSAGES.filter((p) => p.mode === 'spot');
const boundary = MANIPULATION_PASSAGES.filter((p) => p.mode === 'judge');

describe('manipulation catalog', () => {
  it('defines 24 tactics across 4 families and 300 passages that cover every one', () => {
    expect(MANIPULATION_TACTICS).toHaveLength(24);
    expect(MANIPULATION_FAMILIES).toHaveLength(4);

    expect(MANIPULATION_PASSAGES).toHaveLength(300);
    expect(spot).toHaveLength(210);
    expect(boundary).toHaveLength(90);
    expect(spot.filter((p) => p.findings.length === 0)).toHaveLength(25);
    expect(boundary.filter((p) => p.answer === 1)).toHaveLength(45);
    expect(boundary.filter((p) => p.answer === 2)).toHaveLength(45);

    expect(new Set(spot.flatMap((p) => p.findings.map((f) => f.technique))).size).toBe(24);
    expect(new Set(boundary.map((p) => p.suspect)).size).toBe(24);
  });
});
