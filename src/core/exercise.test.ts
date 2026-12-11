import { describe, expect, it } from 'vitest';
import { KeysJudge, TextJudge } from './exercise';
import { inputFromText, parseKeySpec, type KeyInput } from './keyspec';

const key = (s: string): KeyInput => ({ chord: parseKeySpec(s)[0], text: null });
const [ctrlK, ctrlS, end, ctrlE] = ['Ctrl+K', 'Ctrl+S', 'End', 'Ctrl+E'].map(key);

describe('KeysJudge', () => {
  it('completes a chord sequence step by step', () => {
    const judge = new KeysJudge(parseKeySpec('Ctrl+K Ctrl+S'), []);
    expect(judge.press(ctrlK, null, 1)).toBe('progress');
    expect(judge.press(ctrlS, null, 2)).toBe('done');
    expect(judge).toMatchObject({ preferred: true, errors: 0 });
  });

  it('counts a wrong key and restarts the sequence', () => {
    const judge = new KeysJudge(parseKeySpec('Ctrl+K Ctrl+S'), []);
    judge.press(ctrlK, null, 1);
    expect(judge.press(end, null, 2)).toBe('wrong');
    expect(judge.press(ctrlK, null, 3)).toBe('progress');
    expect(judge.press(ctrlS, null, 4)).toBe('done');
    expect(judge.errors).toBe(1);
  });

  it('accepts an alternative but flags it as not preferred', () => {
    const judge = new KeysJudge(parseKeySpec('End'), [parseKeySpec('Ctrl+E')]);
    expect(judge.press(ctrlE, null, 1)).toBe('done');
    expect(judge.preferred).toBe(false);
  });
});

describe('TextJudge', () => {
  it('finishes when the module accepts the state and counts Backspace as an error', () => {
    const judge = new TextJudge<string>('ab', (state, target) => state === target);
    expect(judge.press(inputFromText('a'), 'a', 1)).toBe('progress');
    expect(judge.press(inputFromText('x'), 'ax', 2)).toBe('progress');
    expect(judge.press(key('Backspace'), 'a', 3)).toBe('progress');
    expect(judge.press(inputFromText('b'), 'ab', 4)).toBe('done');
    expect(judge.errors).toBe(1);
    expect(judge.keystrokes.map((k) => k.key)).toEqual(['a', 'x', 'Backspace', 'b']);
  });
});
