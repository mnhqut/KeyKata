import { describe, expect, it } from 'vitest';
import { mulberry32 } from './generator';
import { expandTemplate, slotWords } from './template';
import type { SkillItem } from './types';

const item = (id: string, text: string, usefulness = 50, template?: string): SkillItem<null> => ({
  id, module: 'm', tags: [], usefulness, explain: '', answer: { kind: 'text', text }, setup: null,
  ...(template && { template }),
});

describe('slotWords', () => {
  it('keeps lowercase single words, most useful first, never templates', () => {
    const pool = slotWords([item('a', 'the', 90), item('b', 'Paris'), item('c', "c'est"), item('d', 'été', 60),
      item('e', '{w}', 99, '{w}'), item('f', 'two words')]);
    expect(pool.words).toEqual(['the', 'été']);
    expect(pool.weights).toEqual([90, 60]);
  });
});

describe('expandTemplate', () => {
  const pool = { words: ['été', 'cat'], weights: [1, 1] };

  it('fills every slot: word, capitalised word, number', () => {
    const text = expandTemplate('{W} {w} {n}?', mulberry32(1), pool);
    expect(text).toMatch(/^(Été|Cat) (été|cat) \d{1,3}\?$/);
  });

  it('is deterministic for a seed', () => {
    const run = (seed: number) => Array.from({ length: 5 }, (_, i) => expandTemplate(`{w}${i}`, mulberry32(seed + i), pool));
    expect(run(7)).toEqual(run(7));
  });
});
