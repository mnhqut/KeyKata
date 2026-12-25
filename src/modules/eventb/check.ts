import { Evaluator, key, makeSet, showValue, TooBig, Undefined, type Names, type Value, type World } from './eval.ts';
import { canonical, isAction, isPredicate, parseFormula, Unfinished, type Term } from './term.ts';
import { toType, typeCheck, TypeMismatch, type Type, type Typed } from './types.ts';

/** The states an answer is tried on: every formula is judged by what it means there, not by how it is written. */
export interface Scope extends World {
  /** Declared names and their types, such as ℙ(BOOKS × MEMBERS). */
  names: Record<string, string>;
  /** One value per name, in the order of `names`. */
  readonly states: Value[][];
}

/** `ok`: accepted. `note`: what to tell the learner, null while there is nothing useful to say. */
export interface Verdict {
  ok: boolean;
  note: string | null;
}

export type Kind = 'condition' | 'value' | 'action';

interface Compiled {
  term: Term;
  typed: Typed;
  kind: Kind;
  /** Meaning in state i, as text to compare. null where it has none. */
  at(i: number): string | null;
}

const quiet = (note: string | null = null): Verdict => ({ ok: false, note });
const accepted: Verdict = { ok: true, note: null };

const readType = (source: string): Type => {
  const term = parseFormula(source);
  if (term instanceof SyntaxError) throw term;
  return toType(term);
};

const setType = (name: string): Type => ({ k: 'set', of: { k: 'given', name } });

export const typesOf = (scope: Scope): Map<string, Type> =>
  new Map([
    ...Object.keys(scope.carriers).map((name) => [name, setType(name)] as const),
    ...Object.entries(scope.names).map(([name, type]) => [name, readType(type)] as const),
  ]);

const environments = new WeakMap<Scope, { types: Map<string, Type>; states: Names[] }>();

function environment(scope: Scope) {
  let env = environments.get(scope);
  if (!env) {
    const carriers = Object.entries(scope.carriers).map(([name, items]) => [name, makeSet(items)] as const);
    const names = Object.keys(scope.names);
    env = {
      types: typesOf(scope),
      states: scope.states.map((state) => new Map<string, Value>([...carriers, ...names.map((n, i) => [n, state[i]] as const)])),
    };
    environments.set(scope, env);
  }
  return env;
}

export const kindOf = (t: Term): Kind => (isAction(t) ? 'action' : isPredicate(t) ? 'condition' : 'value');

/** Reads a formula against the declared names. */
export function compile(scope: Scope, source: string): Compiled | SyntaxError | TypeMismatch {
  const term = parseFormula(source);
  if (term instanceof SyntaxError) return term;
  const { types, states } = environment(scope);
  try {
    const typed = typeCheck(term, types);
    const evaluator = new Evaluator(typed, scope);
    const kind = kindOf(term);
    const at = (i: number) => {
      try {
        if (kind === 'condition') return String(evaluator.holds(term, states[i]));
        if (kind === 'value') return key(evaluator.value(term, states[i]));
        const outcomes = evaluator.outcomes(term, states[i]);
        return JSON.stringify(Object.keys(outcomes).sort().map((v) => [v, makeSet(outcomes[v])]));
      } catch (e) {
        if (e instanceof Undefined || e instanceof TooBig) return null;
        throw e;
      }
    };
    return { term, typed, kind, at };
  } catch (e) {
    if (e instanceof TypeMismatch) return e;
    throw e;
  }
}

/** `n = 3, d = 3`: a state as text. */
export function showState(scope: Scope, i: number): string {
  return Object.keys(scope.names)
    .flatMap((name, n) => (scope.states[i][n] === name ? [] : [`${name} = ${showValue(scope.states[i][n])}`]))
    .join(', ');
}

const problem = (e: SyntaxError | TypeMismatch): Verdict => quiet(e instanceof Unfinished ? null : `${e.message}.`);

const isCompiled = (c: ReturnType<typeof compile>): c is Compiled => !(c instanceof Error);

/** Remembers the last answer per exercise: the judge and the view ask about the same text. */
function once(cache: WeakMap<object, [string, Verdict]>, exercise: object, source: string, work: () => Verdict): Verdict {
  const last = cache.get(exercise);
  if (last?.[0] === source) return last[1];
  const verdict = work();
  cache.set(exercise, [source, verdict]);
  return verdict;
}

const compared = new WeakMap<object, [string, Verdict]>();
const judged = new WeakMap<object, [string, Verdict]>();

/** Does `source` mean the same as `target` in every state? */
export const compare = (scope: Scope, target: string, source: string): Verdict =>
  once(compared, scope, `${target}\n${source}`, () => compareNow(scope, target, source));

export const judge = (rule: Rule, source: string): Verdict => once(judged, rule, source, () => judgeNow(rule, source));

function compareNow(scope: Scope, target: string, source: string): Verdict {
  const wanted = compile(scope, target);
  if (!isCompiled(wanted)) throw wanted;
  const typed = compile(scope, source);
  if (!isCompiled(typed)) return problem(typed);
  if (typed.kind !== wanted.kind) return quiet();
  const differs = scope.states.findIndex((_, i) => typed.at(i) !== wanted.at(i));
  if (differs < 0) return accepted;
  const where = showState(scope, differs);
  if (typed.at(differs) === null) return quiet(`Has no meaning when ${where}.`);
  if (wanted.kind === 'condition') return quiet(`${typed.at(differs) === 'true' ? 'True' : 'False'} when ${where}, but should not be.`);
  return quiet(`Wrong result when ${where}.`);
}

/** Are the two the same formula up to style: bound names, `a < b` / `b > a`, the order of ∧? */
export function sameFormula(a: string, b: string): boolean {
  const [x, y] = [parseFormula(a), parseFormula(b)];
  return !(x instanceof SyntaxError) && !(y instanceof SyntaxError) && canonical(x) === canonical(y);
}

/** What the condition in a hole of a machine has to do. Numbers are indices into the states of the scope. */
export interface Rule {
  scope: Scope;
  /** A guard is tried on the states where its event could run, an invariant on all states of the machine. */
  kind: 'guard' | 'invariant';
  /** States it must allow. */
  allow: number[];
  /** States it must exclude, and the proof obligation that fails there. */
  forbid: [number, string][];
  /** For an invariant: steps from one state to another by an event. If it holds before, it must hold after. */
  steps: [number, number, string][];
}

function judgeNow({ scope, kind, allow, forbid, steps }: Rule, source: string): Verdict {
  const typed = compile(scope, source);
  if (!isCompiled(typed)) return problem(typed);
  if (typed.kind !== 'condition') return quiet();
  const undefinedAt = [...allow, ...forbid.map((f) => f[0])].find((i) => typed.at(i) === null);
  if (undefinedAt !== undefined) return quiet(`Has no meaning when ${showState(scope, undefinedAt)}.`);
  const bad = forbid.find(([i]) => typed.at(i) === 'true');
  if (bad) return quiet(`Still allows ${showState(scope, bad[0])}, and there ${bad[1]} fails.`);
  const lost = allow.find((i) => typed.at(i) === 'false');
  if (lost !== undefined)
    return quiet(
      kind === 'guard'
        ? `Too strong: it also stops the event when ${showState(scope, lost)}, where nothing goes wrong.`
        : `False at the start: ${showState(scope, lost)}.`,
    );
  const broken = steps.find(([from, to]) => typed.at(from) === 'true' && typed.at(to) !== 'true');
  if (broken) return quiet(`${broken[2]} breaks it: ${showState(scope, broken[0])} becomes ${showState(scope, broken[1])}.`);
  return accepted;
}
