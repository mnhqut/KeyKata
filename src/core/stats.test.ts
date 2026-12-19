import { describe, expect, it } from 'vitest';
import { buildHistory, recordAttempt, revealLevel, summarise } from './stats';
import type { Attempt } from './types';

let clock = 0;
const attempt = (itemId: string, ms: number, errors = 0, preferred = true): Attempt => {
  clock += 10_000;
  return {
    itemId, module: 'm', sessionId: 's', seed: 1, packVersion: 'v', mode: 'learning', answerVisible: true,
    preferred, tShow: clock, tFirstKey: clock, tDone: clock + ms, errors, keystrokes: [],
  };
};

describe('reveal ladder', () => {
  it.each([
    [[], 'visible'],
    [[0, 0], 'visible'],
    [[0, 0, 0], 'delayed'],
    [[0, 0, 0, 0, 0, 0], 'hidden'],
    [[0, 0, 0, 0, 0, 1], 'visible'],
    [[0, 0, 0, 0, 0, 1, 0, 0, 0], 'delayed'],
  ])('errors per attempt %j → %s', (errors, level) => {
    const history = buildHistory(errors.map((e) => attempt('x', 1000, e)));
    expect(revealLevel(history.get('x'))).toBe(level);
  });

  it('treats a non-preferred alternative as a slip', () => {
    const history = buildHistory([1, 2, 3].map(() => attempt('x', 1000)));
    recordAttempt(history, attempt('x', 1000, 0, false));
    expect(revealLevel(history.get('x'))).toBe('visible');
  });
});

describe('personal best', () => {
  it('reports a new best only when an earlier time is beaten', () => {
    const history = new Map();
    expect(recordAttempt(history, attempt('x', 2000))).toBe(false);
    expect(recordAttempt(history, attempt('x', 2500))).toBe(false);
    expect(recordAttempt(history, attempt('x', 1500))).toBe(true);
    expect(history.get('x').bestMs).toBe(1500);
  });

  it('compares template attempts per character, since their text varies', () => {
    const history = new Map();
    recordAttempt(history, { ...attempt('t', 2000), text: 'abcd' });
    expect(recordAttempt(history, { ...attempt('t', 3000), text: 'abcdefgh' })).toBe(true);
    expect(history.get('t').bestMs).toBe(375);
  });
});

describe('summarise', () => {
  it('totals the session and lists the slowest items first', () => {
    const s = summarise([attempt('a', 1000), attempt('b', 3000, 1), attempt('c', 2000)], 2);
    expect(s).toMatchObject({ count: 3, totalMs: 6000 });
    expect(s.cleanRate).toBeCloseTo(2 / 3);
    expect(s.slowest.map((a) => a.itemId)).toEqual(['b', 'c']);
  });
});
