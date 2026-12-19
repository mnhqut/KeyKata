import type { SkillItem } from './types';

/** Lowercase single words of a pack, weighted by usefulness: the fill for {w} and {W}. */
export interface SlotWords {
  words: string[];
  weights: number[];
}

export const SLOT_POOL_SIZE = 300;

export function slotWords(items: SkillItem<unknown>[]): SlotWords {
  const words = items
    .filter((i) => !i.template && i.answer.kind === 'text' && /^[\p{Ll}]+$/u.test(i.answer.text))
    .sort((a, b) => b.usefulness - a.usefulness)
    .slice(0, SLOT_POOL_SIZE);
  return {
    words: words.map((i) => (i.answer.kind === 'text' ? i.answer.text : '')),
    weights: words.map((i) => Math.max(i.usefulness, 1)),
  };
}

function pickWord(rand: () => number, pool: SlotWords): string {
  let r = rand() * pool.weights.reduce((s, w) => s + w, 0);
  for (let i = 0; i < pool.words.length; i++) {
    r -= pool.weights[i];
    if (r < 0) return pool.words[i];
  }
  return pool.words.at(-1)!;
}

/** {w} word, {W} capitalised word, {n} number. Deterministic for a given rand. */
export function expandTemplate(template: string, rand: () => number, pool: SlotWords): string {
  return template.replace(/\{([wWn])\}/g, (_, slot: string) => {
    if (slot === 'n') return String(Math.floor(rand() * 1000));
    const word = pickWord(rand, pool);
    return slot === 'W' ? word[0].toLocaleUpperCase() + word.slice(1) : word;
  });
}
