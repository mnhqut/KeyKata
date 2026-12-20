import { describe, expect, it } from 'vitest';
import { TextJudge } from '../../core/exercise';
import { inputFromText, type KeyInput } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import type { Attempt } from '../../core/types';
import { ear } from '.';
import { CHORDS, EAR_ENTRIES, INTERVALS, MELODIES, SCALES, matchesEarAnswer } from './catalog';
import { applyEar, isEarError, matchesEar, type EarState } from './model';
import { earPackYaml } from './pack';
import { earWeakness, extractWrongGuesses } from './weakness';

const key = (code: string): KeyInput => ({ chord: { mods: [], code }, text: null });
const start = (kind: EarState['kind'], target: string): EarState => ({
  kind,
  steps: [[0], [7]],
  stepSec: 0.4,
  target,
  typed: '',
  wrong: null,
  replays: 0,
});
const typeText = (state: EarState, text: string) => [...text].map(inputFromText).reduce(applyEar, state);

describe('matchesEarAnswer', () => {
  it('distinguishes minor vs major intervals by case while accepting aliases', () => {
    expect(matchesEarAnswer('interval', 'm6', 'm6')).toBe(true);
    expect(matchesEarAnswer('interval', 'M6', 'm6')).toBe(false);
    expect(matchesEarAnswer('interval', 'min6', 'm6')).toBe(true);
    expect(matchesEarAnswer('interval', 'p5', 'P5')).toBe(true);
    expect(matchesEarAnswer('interval', 'd5', 'TT')).toBe(true);
    expect(matchesEarAnswer('interval', 'octave', 'P8')).toBe(true);
  });

  it('normalises chord qualities and preserves M7 vs m7', () => {
    expect(matchesEarAnswer('chord', 'major', 'maj')).toBe(true);
    expect(matchesEarAnswer('chord', 'MAJ', 'maj')).toBe(true);
    expect(matchesEarAnswer('chord', 'M7', 'maj7')).toBe(true);
    expect(matchesEarAnswer('chord', 'M7', 'm7')).toBe(false);
    expect(matchesEarAnswer('chord', 'dom7', '7')).toBe(true);
    expect(matchesEarAnswer('chord', 'half-dim', 'm7b5')).toBe(true);
  });

  it('normalises scale names and aliases case-insensitively', () => {
    expect(matchesEarAnswer('scale', 'Dorian', 'dorian')).toBe(true);
    expect(matchesEarAnswer('scale', 'ionian', 'major')).toBe(true);
    expect(matchesEarAnswer('scale', 'harm min', 'harmonic minor')).toBe(true);
  });

  it('accepts melodies with or without spaces or dashes', () => {
    expect(matchesEarAnswer('melody', '1 3 5', '1 3 5')).toBe(true);
    expect(matchesEarAnswer('melody', '135', '1 3 5')).toBe(true);
    expect(matchesEarAnswer('melody', '1-3-5', '1 3 5')).toBe(true);
    expect(matchesEarAnswer('melody', '153', '1 3 5')).toBe(false);
  });
});

describe('applyEar & TextJudge', () => {
  it('replays on Space when input is empty, but types space mid-answer', () => {
    const empty = start('scale', 'harmonic minor');
    const replayed = applyEar(empty, inputFromText(' '));
    expect(replayed.typed).toBe('');
    expect(replayed.replays).toBe(1);

    const typed = typeText(replayed, 'harmonic minor');
    expect(typed.typed).toBe('harmonic minor');
    expect(matchesEar(typed, 'harmonic minor')).toBe(true);
  });

  it('marks wrong Enter submission, clears input, and counts the error', () => {
    const judge = new TextJudge('m6', matchesEar, isEarError);
    let state = start('interval', 'm6');
    const inputs: KeyInput[] = [inputFromText('M'), inputFromText('6'), key('Enter'), inputFromText('m'), inputFromText('6')];
    const results = inputs.map((inp, t) => {
      state = applyEar(state, inp);
      return judge.press(inp, state, t * 100);
    });
    expect(results).toEqual(['progress', 'progress', 'progress', 'progress', 'done']);
    expect(judge.errors).toBe(1);
  });
});

describe('ear pack', () => {
  const pack = loadPack(ear, earPackYaml());

  it('contains intervals, chords, scales, and melodies without leaking answers in explain', () => {
    expect(pack.items).toHaveLength(EAR_ENTRIES.length);
    expect(pack.items.filter((i) => i.tags.includes('interval'))).toHaveLength(INTERVALS.length);
    expect(pack.items.filter((i) => i.tags.includes('chord'))).toHaveLength(CHORDS.length);
    expect(pack.items.filter((i) => i.tags.includes('scale'))).toHaveLength(SCALES.length);
    expect(pack.items.filter((i) => i.tags.includes('melody'))).toHaveLength(MELODIES.length);

    for (const item of pack.items) {
      const answer = item.answer.kind === 'text' ? item.answer.text : '';
      expect(item.explain.toLowerCase()).not.toContain(answer.toLowerCase());
    }
  });
});

describe('earWeakness', () => {
  const pack = loadPack(ear, earPackYaml());

  const makeAttempt = (itemId: string, keys: string[], errors: number, tDone: number): Attempt => ({
    itemId,
    module: 'ear',
    sessionId: 's1',
    seed: 1,
    packVersion: pack.version,
    mode: 'learning',
    answerVisible: false,
    preferred: true,
    tShow: tDone - 2000,
    tFirstKey: tDone - 1000,
    tDone,
    errors,
    keystrokes: keys.map((k, i) => ({ key: k, t: tDone - 1000 + i * 100 })),
  });

  it('extracts wrong guesses from both Enter submissions and Backspace corrections', () => {
    expect(
      extractWrongGuesses(
        ['M', '6', 'Enter', 'm', '6'].map((k, i) => ({ key: k, t: i })),
      ),
    ).toEqual(['M6']);

    expect(
      extractWrongGuesses(
        ['M', '6', 'Backspace', 'Backspace', 'm', '6'].map((k, i) => ({ key: k, t: i })),
      ),
    ).toEqual(['M6']);
  });

  it('boosts both items in a confused pair (e.g. confusing m6 with M6)', () => {
    const attempts = [
      makeAttempt('ear-interval-m6', ['M', '6', 'Enter', 'm', '6'], 1, 1000),
      makeAttempt('ear-interval-P5', ['P', '5'], 0, 2000),
      makeAttempt('ear-interval-P5', ['P', '5'], 0, 3000),
    ];
    const boost = earWeakness(attempts, pack.items);
    expect(boost.get('ear-interval-m6')!).toBeGreaterThan(1.5);
    expect(boost.get('ear-interval-M6')!).toBeGreaterThan(1.5);
    expect(boost.get('ear-interval-P5')!).toBeLessThan(1);
  });
});
