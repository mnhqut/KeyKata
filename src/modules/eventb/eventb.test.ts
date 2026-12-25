import { describe, expect, it } from 'vitest';
import { inputFromText, parseKeySpec, type KeyInput } from '../../core/keyspec';
import { applyBreak, breakNote, breakSetupSchema, isBroken, isStuck, stateAt } from './break';
import { compare, judge, sameFormula, type Rule } from './check';
import { goalNote, goalSetupSchema, isGoal } from './goal';
import { applyPo, isNamed, poNote, poSetupSchema } from './po';
import { findStates } from './states';
import { parseFormula, toAscii, toSymbols, Unfinished } from './term';

const key = (spec: string): KeyInput => ({ chord: parseKeySpec(spec)[0], text: null });
const typed = <S>(apply: (s: S, i: KeyInput) => S, state: S, text: string) => [...text].map(inputFromText).reduce(apply, state);

const LIBRARY = {
  carriers: { A: ['a1', 'a2', 'a3'], B: ['b1', 'b2'] },
  ints: [-6, 12] as [number, number],
  names: { f: 'ℙ(A×B)', g: 'ℙ(A×B)', h: 'ℙ(B×A)', k: 'ℙ(A×ℤ)', X: 'ℙ(ℤ)', s: 'ℙ(A)', t: 'ℙ(A)', a1: 'A', a2: 'A', a3: 'A', b1: 'B', b2: 'B' },
};
const VALUES = [
  'f = {a1|->b1, a2|->b1}',
  'g = {a2|->b2, a3|->b1, a2|->b1}',
  'h = {b1|->a2, b2|->a3}',
  'k = {a1|->4, a2|->0, a3|-> -3}',
  'X = {1, 3, 5, -2}',
  's = {a1, a2}',
  't = {a2, a3}',
];
const library = {
  ...LIBRARY,
  states: [
    [
      { s: [['a1', 'b1'], ['a2', 'b1']] },
      { s: [['a2', 'b1'], ['a2', 'b2'], ['a3', 'b1']] },
      { s: [['b1', 'a2'], ['b2', 'a3']] },
      { s: [['a1', 4], ['a2', 0], ['a3', -3]] },
      { s: [-2, 1, 3, 5] },
      { s: ['a1', 'a2'] },
      { s: ['a2', 'a3'] },
      'a1', 'a2', 'a3', 'b1', 'b2',
    ],
  ] as never,
};
const counter = { carriers: {}, ints: [-1, 4] as [number, number], names: { d: 'ℤ', n: 'ℤ' } };
const parking = { ...counter, states: findStates(counter, counter.names, ['d : NAT1', 'n : NAT', 'n <= d']) };

describe('reading formulas', () => {
  it.each([
    ['x|->y:f', 'x↦y∈f'],
    ['f : S >->> T', 'f ∈ S ⤖ T'],
    ['n<-1 or n>=2', 'n<−1 ∨ n≥2'],
    ['!x.x:S=>x/:T', '∀x·x∈S⇒x∉T'],
    ['1..n', '1..n'],
    ['order := norm', 'order ≔ norm'],
  ])('shows %s as %s and types it back', (ascii, symbols) => {
    expect(toSymbols(ascii)).toBe(symbols);
    expect(sameFormula(toAscii(toSymbols(ascii)), ascii) || ascii.includes(':=')).toBe(true);
  });

  it.each([
    ['a = 1 & b = 2 or c = 3', /∧ and ∨ need parentheses/],
    ['a = 1 => b = 2 => c = 3', /⇒ and ⇒ need parentheses/],
    ['a = 1 & #x.x = 1', /parentheses around ∃/],
    ['a \\/ b /\\ c = d', /∪ and ∩ need parentheses/],
    ['f(x, y) = a', /Pairs are written x ↦ y/],
  ])('refuses %s as Rodin does', (source, why) => {
    const error = parseFormula(source);
    expect(error).toBeInstanceOf(SyntaxError);
    expect(error).not.toBeInstanceOf(Unfinished);
    expect((error as Error).message).toMatch(why);
  });

  it.each(['', 'n <', '(a = 1', 'f(', '!x.', '{x | x > 0'])('waits for the rest of "%s"', (source) => {
    expect(parseFormula(source)).toBeInstanceOf(Unfinished);
  });

  it.each([
    ['n < d', 'd > n', true],
    ['a /= b', 'not (b = a)', true],
    ['!x.x : S => x > 0', '!y.y : S => 0 < y', true],
    ['n = a - 1 + (b + 1)', '(a - 1) + b + 1 = n', true],
    ['n + 1 <= d', 'n < d', false],
    ['a - b = c', 'b - a = c', false],
    ['n = 1 & (a = b or a = c)', '(a = c or b = a) & 1 = n', true],
  ])('%s and %s are the same formula: %s', (a, b, same) => {
    expect(sameFormula(a, b)).toBe(same);
  });
});

/** ProB agrees with each of these values. */
describe('evaluating formulas', () => {
  it.each([
    ['f <+ g', '{a1|->b1, a2|->b1, a2|->b2, a3|->b1}'],
    ['g <+ f', '{a1|->b1, a2|->b1, a3|->b1}'],
    ['s <<| g', '{a3|->b1}'],
    ['g |>> {b1}', '{a2|->b2}'],
    ['(f ; h)', '{a1|->a2, a2|->a2}'],
    ['(h circ f)', '{a1|->a2, a2|->a2}'],
    ['f >< g', '{a2|->(b1|->b1), a2|->(b1|->b2)}'],
    ['g~[{b1}]', '{a2, a3}'],
    ['-7 / 2', '-3'],
    ['X \\ NAT1', '{-2}'],
    ['inter({s, t})', '{a2}'],
    ['UNION x.x : B | h[{x}]', '{a2, a3}'],
    ['{x.x : X & x > 0 | x * x}', '{1, 9, 25}'],
    ['(%x.x : 1..3 | x + 1)(2)', '3'],
    ['card(s +-> B)', '9'],
    ['card(A -->> B)', '6'],
    ['card(B >-> A)', '6'],
    ['card(A <<-> B)', '27'],
    ['k~[1..4]', '{a1}'],
  ])('%s = %s', (a, b) => {
    expect(compare(library, `${a} = ${b}`, 'true').ok).toBe(true);
  });

  it.each([
    'f : A +-> B',
    'not (f : A --> B)',
    'f : s -->> {b1}',
    'g : A <->> B & g /: A +-> B',
    'h : B >-> A & h /: B >->> A',
    'partition(A, s, {a3})',
    'not partition(A, s, t)',
    '!x.x : NAT => x > -1',
    '#x.x : A & x /: dom(f)',
    'X /<: NAT',
    'k : A >-> INT',
  ])('%s holds', (source) => {
    expect(compare(library, source, 'true').ok).toBe(true);
  });

  it('finds every state that meets the conditions', () => {
    expect(parking.states).toHaveLength(14);
    const { names, ...world } = LIBRARY;
    expect(findStates(world, names, VALUES)).toEqual(library.states);
    expect(findStates({ carriers: { C: ['red', 'green'] }, ints: [0, 1] }, { red: 'C', green: 'C' }, [])).toEqual([['red', 'green']]);
  });
});

describe('judging answers', () => {
  it('compares by meaning and says where the answer differs', () => {
    expect(compare(parking, 'n < d', 'n /= d')).toEqual({ ok: true, note: null });
    expect(compare(parking, 'n < d', 'n <= d').note).toBe('True when d = 1, n = 1, but should not be.');
    expect(compare(parking, 'n := n + 1', 'n := 1 + n').ok).toBe(true);
    expect(compare(parking, 'n := n + 1', 'd := n + 1').ok).toBe(false);
    expect(compare(parking, 'n < d', 'n').note).toBe(null);
    expect(compare(parking, 'n < d', 'n <').note).toBe(null);
  });

  it('explains type errors, unknown names and missing meaning', () => {
    expect(compare(parking, 'n < d', 'n : d').note).toBe('After ∈ comes a set, not a number.');
    expect(compare(parking, 'n < d', 'm < d').note).toBe('m is not declared.');
    expect(compare(parking, 'n < d', 'd / n > 1').note).toMatch(/^Has no meaning when/);
  });

  const guard: Rule = { scope: parking, kind: 'guard', allow: [], forbid: [], steps: [] };
  parking.states.forEach(([d, n], i) => (n === d ? guard.forbid.push([i, 'enter/inv2/INV']) : guard.allow.push(i)));

  it('a guard must be neither too weak nor too strong', () => {
    for (const right of ['n < d', 'n + 1 <= d', 'n /= d']) expect(judge(guard, right).ok).toBe(true);
    expect(judge(guard, 'n <= d').note).toBe('Still allows d = 1, n = 1, and there enter/inv2/INV fails.');
    expect(judge(guard, 'n < d - 1').note).toBe('Too strong: it also stops the event when d = 1, n = 0, where nothing goes wrong.');
  });

  it('an invariant must hold at the start, be kept, and exclude the bad states', () => {
    const names = { x: 'ℤ' };
    const scope = { carriers: {}, ints: [0, 5] as [number, number], names, states: [[0], [2], [3], [4], [5]] };
    const rule: Rule = { scope, kind: 'invariant', allow: [0], forbid: [[4, 'inc/inv1/INV']], steps: [[0, 1, 'inc'], [1, 3, 'inc'], [2, 4, 'inc']] };
    expect(judge(rule, 'x mod 2 = 0').ok).toBe(true);
    expect(judge(rule, 'x > 0').note).toBe('Still allows x = 5, and there inc/inv1/INV fails.');
    expect(judge(rule, 'x : 1..4').note).toBe('False at the start: x = 0.');
    expect(judge(rule, 'x < 5').note).toBe('inc breaks it: x = 3 becomes x = 5.');
  });
});

describe('Name the PO', () => {
  const setup = {
    model: '',
    machine: 'M0',
    obligations: ['enter/inv1/INV', 'enter/inv2/INV'],
    goal: 'n+1≤d',
    counter: 'd = 1, n = 1',
    why: 'A full car park still lets a car in.',
  };
  const start = { ...poSetupSchema.parse(setup), failing: 'enter/inv2/INV' };

  it('clears the name of an obligation that holds', () => {
    const wrong = typed(applyPo, start, 'enter/inv1/INV');
    expect([wrong.source, wrong.slip, poNote(wrong)]).toEqual(['', true, 'Rodin proves enter/inv1/INV.']);
    const right = typed(applyPo, wrong, 'enter/inv2/INV');
    expect([isNamed(right), right.slip, poNote(right)]).toEqual([true, false, 'n+1≤d is false when d = 1, n = 1. A full car park still lets a car in.']);
  });

  it('clears an unknown name on Enter', () => {
    const wrong = applyPo(typed(applyPo, start, 'enter/inv3/INV'), key('Enter'));
    expect([wrong.source, poNote(wrong)]).toEqual(['', 'M0 has no obligation called enter/inv3/INV.']);
  });
});

it('Write the goal: an equivalent but simplified goal is not the one Rodin writes', () => {
  const { names, ...world } = counter;
  const setup = goalSetupSchema.parse({
    model: '',
    machine: 'M0',
    obligation: 'enter/inv2/INV',
    scope: { ...world, names, given: ['d : NAT1', 'n : NAT', 'n <= d'] },
  });
  const state = { ...setup, target: 'n + 1 <= d' };
  expect(isGoal({ ...state, source: 'd>=1+n' })).toBe(true);
  expect(isGoal({ ...state, source: 'n < d' })).toBe(false);
  expect(goalNote({ ...state, source: 'n < d' })).toMatch(/not what Rodin writes/);
});

describe('Break it', () => {
  const start = breakSetupSchema.parse({
    model: '',
    graph: { states: ['n = 0', 'n = 1', 'n = 2', 'n = 9'], arcs: ['lend(b1,m2) 1; wait 3', 'lend(b1,m2) 2', '', ''] },
    broken: { '2': 'inv2' },
    why: 'Nobody checks.',
  });

  it('runs an event as soon as its name is complete, spaces in parameters or not', () => {
    const one = typed(applyBreak, start, 'lend(b1, m2)');
    expect([stateAt(one), one.source]).toEqual([1, '']);
    expect(isBroken(typed(applyBreak, one, ' lend(b1,m2)'))).toBe(true);
  });

  it('refuses events that cannot run and undoes steps', () => {
    const stuck = typed(applyBreak, start, 'wait');
    expect([isStuck(stuck), breakNote(stuck)]).toEqual([true, 'No event can run any more. Backspace goes back one step.']);
    expect(breakNote(typed(applyBreak, stuck, 'wait'))).toBe('The guards of wait do not hold here.');
    expect(breakNote(typed(applyBreak, start, 'lend(b2,m2)'))).toBe('The guards of lend(b2,m2) do not hold here.');
    expect(breakNote(typed(applyBreak, start, 'give '))).toBe('No event is called give.');
    expect(stateAt(applyBreak(stuck, key('Backspace')))).toBe(0);
  });
});
