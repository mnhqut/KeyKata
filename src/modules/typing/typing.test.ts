import { describe, expect, it } from 'vitest';
import { TextJudge } from '../../core/exercise';
import { inputFromText, parseKeySpec } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import { typing } from '.';
import enYaml from './en.yaml?raw';
import frYaml from './fr.yaml?raw';
import { applyTyping, isTypingError, matchesTyping, type TypingState } from './model';

const start = (target: string): TypingState => ({ target, typed: '', wrong: null });
const type = (state: TypingState, text: string) => [...text].map(inputFromText).reduce(applyTyping, state);

describe('applyTyping (errors block until fixed)', () => {
  it('advances only on the expected character', () => {
    expect(type(start('été'), 'é')).toEqual({ target: 'été', typed: 'é', wrong: null });
    expect(type(start('été'), 'éx')).toEqual({ target: 'été', typed: 'é', wrong: 'x' });
    expect(type(start('été'), 'éxt')).toEqual({ target: 'été', typed: 'ét', wrong: null });
  });

  it('treats an unaccented letter as wrong', () => {
    expect(type(start('été'), 'e').wrong).toBe('e');
  });

  it('ignores Backspace and input past the end', () => {
    const backspace = { chord: parseKeySpec('Backspace')[0], text: null };
    expect(applyTyping(type(start('ab'), 'a'), backspace)).toEqual(type(start('ab'), 'a'));
    expect(type(start('ab'), 'abc')).toEqual({ target: 'ab', typed: 'ab', wrong: null });
  });
});

describe('typing with the judge', () => {
  it('counts each wrong character and finishes on the full text', () => {
    const judge = new TextJudge('ça', matchesTyping, isTypingError);
    let state = start('ça');
    const results = [...'cça'].map((ch, t) => {
      const input = inputFromText(ch);
      state = applyTyping(state, input);
      return judge.press(input, state, t);
    });
    expect(results).toEqual(['progress', 'progress', 'done']);
    expect(judge.errors).toBe(1);
  });
});

describe.each([
  ['en', enYaml],
  ['fr', frYaml],
])('%s pack', (_, yaml) => {
  const pack = loadPack(typing, yaml);

  it('loads about 30 items, each starting with its own target', () => {
    expect(pack.items.length).toBeGreaterThanOrEqual(30);
    for (const item of pack.items) {
      expect(item.setup).toEqual({ target: item.answer.kind === 'text' && item.answer.text, typed: '', wrong: null });
    }
  });
});
