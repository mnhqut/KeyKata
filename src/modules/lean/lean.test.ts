import { describe, expect, it } from 'vitest';
import { inputFromText, parseKeySpec } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import { goalMorph } from '.';
import packYaml from './goals.yaml?raw';
import { ABBREVIATIONS, flush, toKeystrokes, typeLean } from './input';
import { applyMorph, hypothesisLines, isOtherRoute, isSolved, parseGoal, type MorphState } from './model';
import { normaliseLean, sameLean } from './normalise';

const type = (text: string) => [...text].reduce(typeLean, '');

describe('Lean input', () => {
  it.each([
    ['P \\to Q', 'P → Q'],
    ['\\<h, k\\> ', '⟨h, k⟩ '],
    ['rw [\\<- h]', 'rw [← h]'],
    ['\\not P \\and Q', '¬ P ∧ Q'],
    ['\\all x, x \\le 3', '∀ x, x ≤ 3'],
    ['\\not\\not P', '¬¬ P'],
    ['P /\\ Q', 'P /\\ Q'],
    ['\\zzz x', '\\zzz x'],
  ])('%s types %s', (keys, text) => {
    expect(type(keys)).toBe(text);
  });

  it('waits while a longer abbreviation is possible', () => {
    expect(type('\\<')).toBe('\\<');
    expect(flush(type('\\<'))).toBe('⟨');
  });

  it.each([...new Set(Object.values(ABBREVIATIONS))])('%s survives a round trip through its keys', (symbol) => {
    for (const text of [symbol, `${symbol}x`, `${symbol}${symbol}`, `${symbol}⟩`, `${symbol}- 1`])
      expect(normaliseLean(type(toKeystrokes(text)))).toEqual(normaliseLean(text));
  });
});

describe('sameLean', () => {
  it.each([
    ['rw[<-h]', 'rw [← h]'],
    ['P /\\ Q -> R', 'P ∧ Q → R'],
    ['fun x => x', 'λ x ↦ x'],
    ['(n : Nat)', '(n:ℕ)'],
    ['rcases h with hP|hQ', 'rcases h with hP | hQ'],
  ])('%s ≡ %s', (a, b) => {
    expect(sameLean(a, b)).toBe(true);
  });

  it.each([
    ['introh', 'intro h'],
    ['exact h1', 'exact h 1'],
    ['rw [h]', 'rw [← h]'],
    ['intro H', 'intro h'],
  ])('%s ≢ %s', (a, b) => {
    expect(sameLean(a, b)).toBe(false);
  });
});

describe('goals', () => {
  const before = parseGoal('P Q : Prop\nh : P ∨ Q\n⊢ Q ∨ P');
  const after = parseGoal('case inl\nP Q : Prop\nhP : P\n⊢ Q ∨ P');

  it('reads what Lean prints', () => {
    expect(after).toEqual({
      tag: 'inl',
      hypotheses: [
        { name: 'P', type: 'Prop' },
        { name: 'Q', type: 'Prop' },
        { name: 'hP', type: 'P' },
      ],
      target: 'Q ∨ P',
    });
  });

  it('marks added and removed hypotheses, splitting a group when only part of it is new', () => {
    expect(hypothesisLines(after, before).filter((l) => l.changed)).toEqual([{ names: 'hP', type: 'P', changed: true }]);
    expect(hypothesisLines(before, after).filter((l) => l.changed)).toEqual([
      { names: 'h', type: 'P ∨ Q', changed: true },
    ]);
    const one = parseGoal('m : Nat\n⊢ True');
    expect(hypothesisLines(parseGoal('m n : Nat\n⊢ True'), one)).toEqual([
      { names: 'm', type: 'Nat', changed: false },
      { names: 'n', type: 'Nat', changed: true },
    ]);
  });
});

describe('Goal Morph pack', () => {
  const pack = loadPack(goalMorph, packYaml);
  const typed = (state: MorphState, text: string) => [...text].map(inputFromText).reduce(applyMorph, state);

  it('Backspace removes a character', () => {
    const [backspace] = parseKeySpec('Backspace');
    const state = applyMorph(typed(pack.items[0].setup, 'ab'), { chord: backspace, text: null });
    expect(state.source).toBe('a');
  });

  it.each(pack.items.map((i) => [i.id, i] as const))('%s: replaying the keys solves it on the last one', (_, item) => {
    if (item.answer.kind !== 'text') throw new Error('text pack');
    const keys = item.answer.text;
    expect(keys).toMatch(/^[\x20-\x7e]+$/);
    expect(isSolved(typed(item.setup, keys))).toBe(true);
    for (let i = 0; i < keys.length; i++) expect(isSolved(typed(item.setup, keys.slice(0, i)))).toBe(false);
    for (const goal of [item.setup.before, ...item.setup.after]) expect(parseGoal(goal).target).not.toBe('');
    for (const other of item.setup.also) {
      const state = typed(item.setup, toKeystrokes(other));
      expect([isOtherRoute(state), isSolved(state)]).toEqual([true, false]);
    }
  });

  it('gives no two items the same goals and hint', () => {
    const shown = pack.items.map((i) => JSON.stringify([i.setup.before, i.setup.after, i.explain]));
    expect(new Set(shown).size).toBe(shown.length);
  });
});
