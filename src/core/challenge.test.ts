import { describe, expect, it } from 'vitest';
import { buildChallengeHash, formatChallengeResult, parseChallengeUrl } from './challenge';

describe('classroom challenge URL codec', () => {
  it('round-trips challenge config through hash URLs', () => {
    const hash = buildChallengeHash({
      skill: 'fallacy-spot',
      seed: 48291,
      n: 10,
      tags: ['Attacks', 'Cause'],
      mode: 'practice',
    });
    expect(hash).toBe('#skill=fallacy-spot&seed=48291&n=10&tags=Attacks%2CCause&mode=practice');

    const parsed = parseChallengeUrl(hash);
    expect(parsed).toEqual({
      skill: 'fallacy-spot',
      seed: 48291,
      n: 10,
      tags: ['Attacks', 'Cause'],
      mode: 'practice',
    });
  });

  it('returns null when seed is absent or invalid', () => {
    expect(parseChallengeUrl('#skill=latex')).toBeNull();
    expect(parseChallengeUrl('#skill=latex&seed=abc')).toBeNull();
    expect(parseChallengeUrl('')).toBeNull();
  });

  it('formats a Wordle-style copyable scorecard', () => {
    const text = formatChallengeResult({
      skillTitle: 'Spot the Fallacies',
      seed: 48291,
      results: ['ok', 'ok', 'wrong', 'ok'],
      durationMs: 24500,
    });
    expect(text).toBe('KeyKata 🏆 Spot the Fallacies #48291 · 3/4 · 24.5s\n🟩🟩🟥🟩');
  });
});
