import { z } from 'zod';
import type { Scope } from './check.ts';
import { Evaluator, makeSet, TooBig, Undefined, valuesOf, type Names, type Value, type World } from './eval.ts';
import { freeNames, parseFormula, type Term } from './term.ts';
import { toType, typeCheck, type Type } from './types.ts';

const MAX_FOUND = 20_000;

interface Constraint {
  term: Term;
  needs: Set<string>;
  evaluator: Evaluator;
}

const FUNCTIONS = new Set(['PFUN', 'TFUN', 'PINJ', 'TINJ', 'PSUR', 'TSUR', 'TBIJ']);
const PARTIAL = new Set(['PFUN', 'PINJ', 'PSUR']);

/** Finite stand-in for a set: ℕ becomes the numbers of the world, `S ⇸ T` its functions one by one. */
function* members(t: Term, evaluator: Evaluator, names: Names, world: World): Generator<Value> {
  if (FUNCTIONS.has(t.op)) {
    const from = [...members(t.args[0], evaluator, names, world)];
    const to = [...members(t.args[1], evaluator, names, world)];
    const choices = (PARTIAL.has(t.op) ? to.length + 1 : to.length) ** from.length;
    if (choices > MAX_FOUND) throw new TooBig();
    for (let n = 0; n < choices; n++) {
      const pairs: Value[] = [];
      let rest = n;
      for (const x of from) {
        const base = PARTIAL.has(t.op) ? to.length + 1 : to.length;
        const pick = rest % base;
        rest = Math.floor(rest / base);
        if (pick < to.length) pairs.push([x, to[pick]]);
      }
      yield makeSet(pairs);
    }
  } else if (t.op === 'NATURAL' || t.op === 'NATURAL1' || t.op === 'INTEGER') {
    const least = t.op === 'NATURAL' ? 0 : t.op === 'NATURAL1' ? 1 : world.ints[0];
    for (let n = least; n <= world.ints[1]; n++) yield n;
  } else yield* (evaluator.value(t, names) as { s: Value[] }).s;
}

/** Constants of an enumerated set, such as red in partition(COLOUR, {red}, {green}), name its elements. */
export const isElementName = (world: World, name: string) => Object.values(world.carriers).some((items) => items.includes(name));

const defines = ({ term }: Constraint, name: string) =>
  (term.op === 'IN' || term.op === 'EQUAL') && term.args[0].op === 'IDENT' && term.args[0].name === name && !freeNames(term.args[1]).has(name);

/** `n` before `a` when `a : 1..n --> NAT`: the values of a name can then be listed from what is already known. */
function searchOrder(names: string[], constraints: Constraint[]): string[] {
  const order: string[] = [];
  const rest = [...names];
  while (rest.length > 0) {
    const ready = rest.findIndex((name) => constraints.some((c) => defines(c, name) && [...c.needs].every((n) => n === name || order.includes(n))));
    order.push(...rest.splice(Math.max(0, ready), 1));
  }
  return order;
}

/** Every state of the world where all of `given` hold, in the order of `names`. Stops after MAX_FOUND. */
export function findStates(world: World, names: Record<string, string>, given: string[]): Value[][] {
  const types = new Map<string, Type>(
    [...Object.keys(world.carriers).map((c) => [c, `ℙ(${c})`]), ...Object.entries(names)].map(([name, source]) => [
      name,
      toType(parseFormula(source) as Term),
    ]),
  );
  const constraints = given.map((source): Constraint => {
    const term = parseFormula(source);
    if (term instanceof SyntaxError) throw new Error(`${source}: ${term.message}`);
    return { term, needs: new Set([...freeNames(term)].filter((n) => n in names && !isElementName(world, n))), evaluator: new Evaluator(typeCheck(term, types), world) };
  });
  const order = searchOrder(Object.keys(names), constraints);
  const found: Value[][] = [];

  const step = (i: number, env: Map<string, Value>) => {
    if (found.length >= MAX_FOUND) return;
    if (i === order.length) {
      found.push(Object.keys(names).map((n) => env.get(n)!));
      return;
    }
    const name = order[i];
    const known = new Set(order.slice(0, i + 1));
    const due = constraints.filter((c) => (i === 0 && c.needs.size === 0) || (c.needs.has(name) && [...c.needs].every((n) => known.has(n))));
    for (const v of candidates(name, env, due)) {
      env.set(name, v);
      if (due.every((c) => holds(c, env))) step(i + 1, env);
    }
    if (!isElementName(world, name)) env.delete(name);
  };

  const holds = ({ evaluator, term }: Constraint, env: Names) => {
    try {
      return evaluator.holds(term, env);
    } catch (e) {
      if (e instanceof Undefined) return false;
      throw e;
    }
  };

  const candidates = (name: string, env: Names, due: Constraint[]): Value[] => {
    if (isElementName(world, name)) return [name];
    for (const { term, evaluator } of due.filter((c) => defines(c, name))) {
      try {
        if (term.op === 'EQUAL') return [evaluator.value(term.args[1], env)];
        return [...members(term.args[1], evaluator, env, world)];
      } catch (e) {
        if (e instanceof Undefined) return [];
        if (!(e instanceof TooBig)) throw e;
      }
    }
    return valuesOf(types.get(name)!, world);
  };

  const known = Object.entries(world.carriers).flatMap(([c, items]): [string, Value][] => [
    [c, makeSet(items)],
    ...items.map((item): [string, Value] => [item, item]),
  ]);
  step(0, new Map(known));
  return found;
}

const MAX_TRIED = 600;

/** An even sample, always the same for the same input. */
export const thin = <T>(items: T[], most = MAX_TRIED): T[] =>
  items.length <= most ? items : Array.from({ length: most }, (_, i) => items[Math.floor((i * items.length) / most)]);

const worldSchema = {
  carriers: z.record(z.string(), z.array(z.string())),
  ints: z.tuple([z.number(), z.number()]),
  names: z.record(z.string(), z.string()),
};

/** A scope whose states are worked out from what is `given`, when an answer is first tried. */
export const givenScopeSchema = z.object({ ...worldSchema, given: z.array(z.string()) }).transform(({ given, ...world }): Scope => {
  let states: Value[][] | null = null;
  // Not enumerable, so that comparing exercise states as JSON does not work out all of these.
  return Object.defineProperty(world as unknown as Scope, 'states', {
    get: () => (states ??= thin(findStates(world, world.names, given))),
  });
});

/** A scope whose states the pack lists, one line of JSON each. */
export const listedScopeSchema = z
  .object({ ...worldSchema, states: z.array(z.string()) })
  .transform(({ states, ...world }): Scope => ({ ...world, states: states.map((line) => JSON.parse(line) as Value[]) }));
