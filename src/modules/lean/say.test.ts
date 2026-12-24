import { describe, expect, it } from 'vitest';
import { inputFromText } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import { sayInLean } from '.';
import { toKeystrokes } from './input';
import { applySay, isSaid, isSaidOtherwise, saySetupSchema, type SayState } from './say';
import packYaml from './say.yaml?raw';
import { canonical } from './term';

const key = (source: string) => canonical(source)?.key ?? null;

describe('canonical', () => {
  it.each([
    ['∃ k, n = 2 * k', '∃ m, m * 2 = n'],
    ['x > 0', '0 < x'],
    ['∀ ε > 0, x < ε', '∀ e, 0 < e → x < e'],
    ['∃ x ∈ s, x < 0', '∃ x, x < 0 ∧ x ∈ s'],
    ['P ∧ Q → R', 'Q → P → R'],
    ['¬∃ n, P n', '∀ m, ¬P m'],
    ['(∃ n, P n) → Q', '∀ n, P n → Q'],
    ['x ∉ s', '¬x ∈ s'],
    ['a ≠ b', '¬b = a'],
    ['|x - y| < ε', '|y - x| < ε'],
    ['(a + b) + c', 'c + (b + a)'],
    ['p.Prime', 'Nat.Prime p'],
    ['Function.Injective f', 'Injective f'],
    ['Nat.gcd m n = 1', 'n.gcd m = 1'],
    ['P /\\ Q <-> Q', 'P ∧ Q ↔ Q'],
    ['fun x y => x', 'fun a ↦ fun b ↦ a'],
    ['{x ∈ s | 1 < x}', '{y | y ∈ s ∧ y > 1}'],
  ])('%s ≡ %s', (a, b) => {
    expect(key(a)).not.toBeNull();
    expect(key(a)).toBe(key(b));
  });

  it.each([
    ['∀ x, ∃ y, x < y', '∃ y, ∀ x, x < y'],
    ['∃ x, P x ∧ Q x', '∃ x, P x → Q x'],
    ['P → Q', 'Q → P'],
    ['a - b', 'b - a'],
    ['x < y', 'x ≤ y'],
    ['¬(P ∧ Q)', '¬P ∧ Q'],
    ['(P → Q) → R', 'P → Q → R'],
    ['-x ^ 2', '(-x) ^ 2'],
    ['a / b * c', 'a / (b * c)'],
    ['∀ n, P n ∨ Q n', '(∀ n, P n) ∨ ∀ n, Q n'],
  ])('%s ≢ %s', (a, b) => {
    expect(key(a)).not.toBeNull();
    expect(key(a)).not.toBe(key(b));
  });

  it.each(['', '∀ x,', '0 < x < 1', 'P ∧', '(x + 1', '|x', '∃ , P'])('%j cannot be read', (source) => {
    expect(canonical(source)).toBeNull();
  });
});

describe('Say it in Lean', () => {
  const pack = loadPack(sayInLean, packYaml);
  const typed = (state: SayState, text: string) => [...text].map(inputFromText).reduce(applySay, state);
  const item = (id: string) => pack.items.find((i) => i.id === id)!.setup;

  it('accepts an optional type on a bound variable only when it is right', () => {
    const twice = item('say.exists.twice');
    expect(isSaid(typed(twice, '\\ex k : \\N, n = 2 * k'))).toBe(true);
    expect(isSaid(typed(twice, '\\ex k : Nat, n = 2 * k'))).toBe(true);
    expect(isSaid(typed(twice, '\\ex k : \\R, n = 2 * k'))).toBe(false);
  });

  it('asks for the type when Lean would otherwise guess another one', () => {
    const squares = item('say.forall.squares');
    expect(isSaid(typed(squares, '\\all x : \\R, 0 \\le x ^ 2'))).toBe(true);
    expect(isSaid(typed(squares, '\\all x, 0 \\le x ^ 2'))).toBe(false);
  });

  it('tells the asked wording from another with the same meaning', () => {
    const even = saySetupSchema.parse({ english: '', answers: [{ lean: 'Even n' }], also: [{ lean: '2 ∣ n' }] });
    const other = typed(even, '2 \\| n');
    expect([isSaid(other), isSaidOtherwise(other)]).toEqual([false, true]);
  });

  it.each(pack.items.map((i) => [i.id, i] as const))('%s: the keys solve it on the last one', (_, { answer, setup }) => {
    if (answer.kind !== 'text') throw new Error('text pack');
    expect(answer.text).toMatch(/^[\x20-\x7e]+$/);
    expect(isSaid(typed(setup, answer.text))).toBe(true);
    for (let i = 0; i < answer.text.length; i++) expect(isSaid(typed(setup, answer.text.slice(0, i)))).toBe(false);
    for (const { lean } of setup.answers) expect(isSaid(typed(setup, toKeystrokes(lean)))).toBe(true);
    for (const { lean } of setup.also) {
      const state = typed(setup, toKeystrokes(lean));
      expect([isSaidOtherwise(state), isSaid(state)]).toEqual([true, false]);
    }
  });

  it('gives no two items the same sentence and context', () => {
    const shown = pack.items.map(({ setup: s }) => JSON.stringify([s.english, s.given, s.type, s.frame]));
    expect(shown.filter((s, i) => shown.indexOf(s) !== i)).toEqual([]);
  });
});
