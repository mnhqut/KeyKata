import { describe, expect, it } from 'vitest';
import { inputFromText, parseKeySpec, type KeyInput } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import type { SkillModule } from '../../core/types';
import { beTheRewriter, countTheMatches, findTheMatches, reachTheState } from '.';
import countYaml from './count.yaml?raw';
import matchYaml from './match.yaml?raw';
import { applyMatch, matchNote, matchSetupSchema } from './match';
import { applyReach, isReached, isStuck, reachAt, reachSetupSchema } from './reach';
import reachYaml from './reach.yaml?raw';
import { applyRewrite, isRewritten, rewriteNote, rewriteSetupSchema } from './rewrite';
import rewriteYaml from './rewrite.yaml?raw';
import { canonical, lacksSpaces, signature } from './term';

const backspace: KeyInput = { chord: parseKeySpec('Backspace')[0], text: null };
const enter: KeyInput = { chord: parseKeySpec('Enter')[0], text: null };
const typed = <S>(apply: (s: S, i: KeyInput) => S, state: S, text: string) =>
  [...text].map(inputFromText).reduce(apply, state);

const PEANO = `fmod PEANO is
  sort N .
  op 0 : -> N .
  op s_ : N -> N .
  op _+_ : N N -> N [prec 33] .
  op _*_ : N N -> N [prec 31] .
  op max : N N -> N .
endfm`;
const words = (attributes: string) => `fmod W is
  sort L .
  ops a b c nil : -> L .
  op __ : L L -> L ${attributes} .
endfm`;

describe('Maude terms', () => {
  it.each([
    [PEANO, 's 0 + s 0', '(s 0) + (s 0)', true],
    [PEANO, 's 0 + s 0', 's (0 + s 0)', false],
    [PEANO, 's s 0 + 0 * 0', '((s (s 0)) + (0 * 0))', true],
    [PEANO, 's(0)+ 0', 's 0 + 0', true],
    [PEANO, 's 0+ 0', 's 0 + 0', false],
    [PEANO, 's(0) + 0', 's 0 + 0', true],
    [PEANO, 'max(s 0,0 + 0)', 'max((s 0), (0 + 0))', true],
    [PEANO, '0 + s 0', 's 0 + 0', false],
    [words('[assoc]'), 'a (b c)', '(a b) c', true],
    [words('[assoc]'), 'a b', 'b a', false],
    [words('[assoc comm]'), 'a (b c)', 'c b a', true],
    [words('[comm]'), '(a b) c', 'c (b a)', true],
    [words('[comm]'), '(a b) c', 'a (b c)', false],
    [words('[assoc comm id: nil]'), 'a nil b', 'b a', true],
    [words('[assoc id: nil]'), 'nil nil', 'nil', true],
  ])('%#: %s\n%s | %s same: %s', (module, a, b, equal) => {
    const sig = signature(module as string);
    expect(canonical(sig, a as string) === canonical(sig, b as string)).toBe(equal);
  });

  it.each(['', '0 +', '0 0', 's', '(0', 'x', '0 + 0 + 0'])('has no single reading of "%s"', (text) => {
    expect(canonical(signature(PEANO), text)).toBe(null);
  });

  it('tells missing spaces from a wrong term', () => {
    const sig = signature(PEANO);
    expect(lacksSpaces(sig, 's(0+s 0)', 's (0 + s 0)')).toBe(true);
    expect(lacksSpaces(sig, 's(0 + s 0)', 's (0 + s 0)')).toBe(false);
    expect(lacksSpaces(sig, '0+0', '0 + s 0')).toBe(false);
  });
});

describe('Reach the state', () => {
  const start = reachSetupSchema.parse({
    module: 'mod M is\n  rl [buy] : x => y .\n  rl [wait] : x => z .\nendm',
    start: 'x',
    arrow: '=>!',
    goal: 'y',
    graph: { states: ['x', 'y', 'z'], arcs: ['buy 1, wait 2', '', ''] },
    goals: [1],
  });

  it('takes a rule as soon as its label is complete, and undoes it with Backspace', () => {
    const dead = typed(applyReach, start, 'wait');
    expect([reachAt(dead), isStuck(dead), isReached(dead)]).toEqual([2, true, false]);
    const back = applyReach(dead, backspace);
    expect([reachAt(back), back.slip]).toEqual([0, true]);
    expect(isReached(typed(applyReach, back, ' buy'))).toBe(true);
  });

  it('refuses rules that do not apply and names that do not exist', () => {
    const dead = typed(applyReach, start, 'wait');
    expect(typed(applyReach, dead, 'buy')).toMatchObject({ source: '', slip: true, refused: { label: 'buy', known: true } });
    expect(applyReach(typed(applyReach, start, 'by'), enter)).toMatchObject({
      source: '',
      slip: true,
      refused: { label: 'by', known: false },
    });
    expect(applyReach(start, backspace).slip).toBe(false);
  });
});

describe('Be the rewriter', () => {
  const setup = {
    module: PEANO.replace('endfm', '  eq [z] : 0 + X = X .\n  eq [zz] : 0 * X = 0 .\nendfm'),
    term: '(0 + 0) + (0 * 0)',
    kind: 'steps',
    graph: {
      states: ['(0 + 0) + 0 * 0', '0 + 0 * 0', '(0 + 0) + 0', '0 + 0', '0 * 0', '0'],
      arcs: ['z 1, zz 2', 'zz 3, z 4', 'z 3', 'z 5', 'zz 5', ''],
    },
  };
  const start = rewriteSetupSchema.parse(setup);

  it('accepts any order of steps, down to the last term', () => {
    const one = typed(applyRewrite, start, '(0 + 0) + 0');
    expect(one).toMatchObject({ source: '', path: [{ label: 'zz', to: 2 }] });
    const all = typed(applyRewrite, one, '0 + 0\n0');
    expect([all.path.length, isRewritten(all)]).toEqual([3, true]);
  });

  it('explains missing spaces and skipped steps', () => {
    expect(rewriteNote(typed(applyRewrite, start, '(0 + 0) +0'))).toMatch(/spaces/);
    expect(rewriteNote(typed(applyRewrite, start, '0'))).toMatch(/one step/);
    expect(rewriteNote(typed(applyRewrite, start, '(0 + 0'))).toBe(null);
  });

  it('names a wrong equation', () => {
    const rule = { ...rewriteSetupSchema.parse({ ...setup, kind: 'rule', graph: null }), answer: 'zz' };
    expect(rewriteNote(typed(applyRewrite, rule, 'z'))).toBe('[z] is not the first equation used.');
    expect(isRewritten(typed(applyRewrite, rule, '[zz]'))).toBe(true);
  });
});

describe('Matches', () => {
  const start = matchSetupSchema.parse({
    module: words('[assoc comm]'),
    pattern: 'X Y',
    subject: 'a b c',
    matchers: [
      { X: 'a', Y: 'b c' },
      { X: 'b c', Y: 'a' },
    ],
  });

  it('finds matches in any order, spelling and variable order, each once', () => {
    const one = typed(applyMatch, start, 'Y --> a ; X<-c b');
    expect(one).toMatchObject({ source: '', found: [1] });
    expect(matchNote(typed(applyMatch, one, 'X <- b c ; Y <- a'))).toBe('Already found.');
    expect(typed(applyMatch, one, 'X <- a ; Y <- b c').found).toEqual([1, 0]);
  });

  it('a wrong count clears itself and is one mistake', () => {
    const wrong = typed(countTheMatches.apply, start, '3');
    expect(wrong).toMatchObject({ source: '', missed: '3', slip: true });
    const right = typed(countTheMatches.apply, wrong, '2');
    expect([countTheMatches.matches!(right, '2'), right.slip]).toEqual([true, false]);
  });
});

function packTests<S>(module: SkillModule<S>, yaml: string) {
  describe(`${module.title} pack`, () => {
    const pack = loadPack(module, yaml);

    it.each(pack.items.map((i) => [i.id, i] as const))('%s: typing the answer solves it on the last key', (_, item) => {
      if (item.answer.kind !== 'text') throw new Error('text pack');
      const target = item.answer.text;
      expect(target).toMatch(/^[\x20-\x7e\n]+$/);
      expect(item.explain).not.toBe('');
      let state = item.setup;
      const solvedAt: number[] = [];
      [...target].forEach((ch, i) => {
        const input = inputFromText(ch);
        state = module.apply(state, input);
        expect(module.isError?.(input, state) ?? false).toBe(false);
        if (module.matches!(state, target)) solvedAt.push(i);
      });
      expect(solvedAt).toEqual([target.length - 1]);
    });

    it('shows no two items with the same question', () => {
      const shown = pack.items.map((i) => JSON.stringify(i.setup));
      expect(new Set(shown).size).toBe(shown.length);
    });
  });
}

packTests(reachTheState, reachYaml);
packTests(beTheRewriter, rewriteYaml);
packTests(countTheMatches, countYaml);
packTests(findTheMatches, matchYaml);

it('Be the rewriter: no accepted next term is the beginning of another one', () => {
  const clashes = loadPack(beTheRewriter, rewriteYaml).items.flatMap(({ id, setup }) =>
    (setup.graph?.arcs ?? []).flatMap((arcs) => {
      const terms = [...new Set(arcs.map((a) => setup.graph!.states[a.to]))];
      return terms.filter((a) => terms.some((b) => a !== b && `${b} `.startsWith(`${a} `))).map((a) => `${id}: ${a}`);
    }),
  );
  expect(clashes).toEqual([]);
});
