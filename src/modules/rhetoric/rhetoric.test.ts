import { describe, expect, it } from 'vitest';
import { RHETORIC_PASSAGES } from './catalog';
import { RHETORIC_DEVICES, RHETORIC_FAMILIES } from './taxonomy';

const spot = RHETORIC_PASSAGES.filter((p) => p.mode === 'spot');
const grade = RHETORIC_PASSAGES.filter((p) => p.mode === 'judge');

describe('rhetoric catalog', () => {
  it('defines 30 devices across 7 families and 340 passages that cover every one', () => {
    expect(RHETORIC_DEVICES).toHaveLength(30);
    expect(RHETORIC_FAMILIES).toHaveLength(7);

    expect(RHETORIC_PASSAGES).toHaveLength(340);
    expect(spot).toHaveLength(230);
    expect(grade).toHaveLength(110);
    expect(spot.filter((p) => p.findings.length === 0)).toHaveLength(25);
    expect(grade.filter((p) => p.answer === 1)).toHaveLength(57);
    expect(grade.filter((p) => p.answer === 2)).toHaveLength(53);

    expect(new Set(spot.flatMap((p) => p.findings.map((f) => f.technique))).size).toBe(30);
    expect(new Set(grade.map((p) => p.suspect)).size).toBe(30);
  });
});
