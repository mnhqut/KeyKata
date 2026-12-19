import { describe, expect, it } from 'vitest';
import { TextJudge } from '../../core/exercise';
import { inputFromText, parseKeySpec } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import { typing } from '.';
import { mulberry32 } from '../../core/generator';
import { expandTemplate } from '../../core/template';
import enYaml from './en.yaml?raw';
import frAccentsYaml from './fr-accents.yaml?raw';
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
  ['en', enYaml, 2000],
  ['fr', frYaml, 2000],
  ['fr-accents', frAccentsYaml, 200],
])('%s pack', (_, yaml, size) => {
  const pack = loadPack(typing, yaml);
  const words = pack.items.filter((i) => i.template === undefined);

  it('loads its words, each starting with its own target', () => {
    expect(words.length).toBeGreaterThanOrEqual(size);
    for (const item of words) {
      expect(item.setup).toEqual({ target: item.answer.kind === 'text' && item.answer.text, typed: '', wrong: null });
    }
  });

  it('expands every template into plain text', () => {
    const rand = mulberry32(1);
    for (const item of pack.items.filter((i) => i.template !== undefined)) {
      expect(expandTemplate(item.template!, rand, pack.slots)).not.toMatch(/[{}]/);
    }
  });
});

describe('fr-accents balance', () => {
  const pack = loadPack(typing, frAccentsYaml);
  const groups = new Map<string, number[]>();
  for (const item of pack.items) {
    const group = item.tags.at(-1)!;
    groups.set(group, [...(groups.get(group) ?? []), item.usefulness]);
  }

  it('covers every accented character and capital', () => {
    expect([...groups.keys()].sort()).toEqual([...'àâæçèéêëîïôöùûüÿœÀÇÈÉÊŒ'].filter((c) => c !== 'ö').sort());
  });

  it('gives each group the same usefulness ladder, so no character dominates', () => {
    for (const ladder of groups.values()) expect(ladder).toEqual(ladder.map((_, i) => 100 - 5 * i));
  });
});
