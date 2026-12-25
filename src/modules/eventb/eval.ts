import type { Term } from './term.ts';
import { resolve, type Type, type Typed } from './types.ts';

/** Number, boolean, element name, pair as [a, b], or set as { s: elements in order, each once }. Also the form stored in packs. */
export type Value = number | boolean | string | [Value, Value] | { s: Value[] };

/** The small world formulas are evaluated in: a few elements per carrier set, and integers from `ints[0]` to `ints[1]`. */
export interface World {
  carriers: Record<string, string[]>;
  ints: [number, number];
}

/** The formula has no meaning here: division by 0, a function applied outside its domain, min(∅). */
export class Undefined extends Error {}
/** The world is too small to tell, for example `S = ℕ`. */
export class TooBig extends Error {}

const LIMIT = 5000;

export const key = (v: Value): string => JSON.stringify(v);

export function makeSet(values: Iterable<Value>): { s: Value[] } {
  const byKey = new Map<string, Value>();
  for (const v of values) byKey.set(key(v), v);
  return { s: [...byKey].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, v]) => v) };
}

export function showValue(v: Value): string {
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') return String(v).replace('-', '−');
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return `${showValue(v[0])} ↦ ${Array.isArray(v[1]) ? `(${showValue(v[1])})` : showValue(v[1])}`;
  if (v.s.length === 0) return '∅';
  const items = v.s.every((x) => typeof x === 'number') ? [...(v.s as number[])].sort((a, b) => a - b) : v.s;
  return `{${items.map(showValue).join(', ')}}`;
}

const elements = (v: Value): Value[] => (v as { s: Value[] }).s;
const pairs = (v: Value) => elements(v) as [Value, Value][];

function subsets(items: Value[]): Value[] {
  if (2 ** items.length > LIMIT) throw new TooBig();
  return Array.from({ length: 2 ** items.length }, (_, mask) => makeSet(items.filter((_, i) => (mask >> i) & 1)));
}

/** Every value of a type in this world. */
export function valuesOf(type: Type, world: World): Value[] {
  const t = resolve(type);
  if (t.k === 'int') return Array.from({ length: world.ints[1] - world.ints[0] + 1 }, (_, i) => world.ints[0] + i);
  if (t.k === 'bool') return [false, true];
  if (t.k === 'given') return world.carriers[t.name];
  if (t.k === 'set') return subsets(valuesOf(t.of, world));
  if (t.k === 'unknown') throw new TooBig();
  const right = valuesOf(t.b, world);
  const all = valuesOf(t.a, world).flatMap((a) => right.map((b): Value => [a, b]));
  if (all.length > LIMIT) throw new TooBig();
  return all;
}

const ARROWS: Record<string, { fn?: true; total?: true; onto?: true; into?: true }> = {
  REL: {},
  TREL: { total: true },
  SREL: { onto: true },
  STREL: { total: true, onto: true },
  PFUN: { fn: true },
  TFUN: { fn: true, total: true },
  PINJ: { fn: true, into: true },
  TINJ: { fn: true, total: true, into: true },
  PSUR: { fn: true, onto: true },
  TSUR: { fn: true, total: true, onto: true },
  TBIJ: { fn: true, total: true, onto: true, into: true },
};

const allDifferent = (values: Value[]) => new Set(values.map(key)).size === values.length;

const conjuncts = (t: Term): Term[] => (t.op === 'LAND' ? t.args : [t]);

export type Names = ReadonlyMap<string, Value>;

/** Evaluates one type-checked formula. */
export class Evaluator {
  private binders: Typed['binders'];
  private world: World;

  constructor(typed: Typed, world: World) {
    this.binders = typed.binders;
    this.world = world;
  }

  holds(t: Term, names: Names): boolean {
    const [a, b] = t.args;
    switch (t.op) {
      case 'LAND':
        return t.args.every((p) => this.holds(p, names));
      case 'LOR':
        return t.args.some((p) => this.holds(p, names));
      case 'LIMP':
        return !this.holds(a, names) || this.holds(b, names);
      case 'LEQV':
        return this.holds(a, names) === this.holds(b, names);
      case 'NOT':
        return !this.holds(a, names);
      case 'BTRUE':
        return true;
      case 'BFALSE':
        return false;
      case 'FORALL':
        return this.each(t, a.op === 'LIMP' ? a.args[0] : null, names, (inner) => (this.holds(a, inner) ? undefined : false)) ?? true;
      case 'EXISTS':
        return this.each(t, a, names, (inner) => (this.holds(a, inner) ? true : undefined)) ?? false;
      case 'EQUAL':
        return key(this.value(a, names)) === key(this.value(b, names));
      case 'NOTEQUAL':
        return key(this.value(a, names)) !== key(this.value(b, names));
      case 'LT':
        return this.value(a, names) < this.value(b, names);
      case 'LE':
        return this.value(a, names) <= this.value(b, names);
      case 'GT':
        return this.value(a, names) > this.value(b, names);
      case 'GE':
        return this.value(a, names) >= this.value(b, names);
      case 'IN':
        return this.contains(b, this.value(a, names), names);
      case 'NOTIN':
        return !this.contains(b, this.value(a, names), names);
      case 'SUBSETEQ':
        return this.within(a, b, names);
      case 'NOTSUBSETEQ':
        return !this.within(a, b, names);
      case 'SUBSET':
        return this.within(a, b, names) && !this.within(b, a, names);
      case 'NOTSUBSET':
        return !(this.within(a, b, names) && !this.within(b, a, names));
      case 'KFINITE':
        this.value(a, names);
        return true;
      case 'KPARTITION': {
        const [whole, ...parts] = t.args.map((p) => this.value(p, names));
        const all = parts.flatMap(elements);
        return allDifferent(all) && key(makeSet(all)) === key(whole);
      }
      default:
        throw new Error(`Not a predicate: ${t.op}`);
    }
  }

  private within = (a: Term, b: Term, names: Names) => elements(this.value(a, names)).every((x) => this.contains(b, x, names));

  /** Calls `visit` with each binding of the variables of `t` until it returns something. `condition`: what a binding must meet to matter. */
  private each<T>(t: Term, condition: Term | null, names: Names, visit: (inner: Names) => T | undefined): T | undefined {
    const types = this.binders.get(t)!;
    const parts = condition ? conjuncts(condition) : [];
    const step = (i: number, inner: Names): T | undefined => {
      if (i === types.length) return visit(inner);
      for (const v of this.domain(t.vars![i], types[i], t.vars!.slice(i), parts, inner)) {
        const found = step(i + 1, new Map(inner).set(t.vars![i], v));
        if (found !== undefined) return found;
      }
    };
    return step(0, names);
  }

  /** The values a bound variable can take: those of `S` if the condition says `x ∈ S`, else all of its type. */
  private domain(name: string, type: Type, open: string[], parts: Term[], names: Names): Value[] {
    for (const p of parts) {
      if (p.op !== 'IN' || p.args[0].op !== 'IDENT' || p.args[0].name !== name || mentions(p.args[1], open)) continue;
      try {
        return elements(this.value(p.args[1], names));
      } catch (e) {
        if (!(e instanceof TooBig)) throw e;
      }
    }
    return valuesOf(type, this.world);
  }

  /** Is `v` in the set `t`? Also answers for sets that are too large to list, such as ℕ ⇸ S. */
  private contains(t: Term, v: Value, names: Names): boolean {
    const [a, b] = t.args;
    switch (t.op) {
      case 'INTEGER':
        return true;
      case 'NATURAL':
        return (v as number) >= 0;
      case 'NATURAL1':
        return (v as number) >= 1;
      case 'POW':
        return elements(v).every((x) => this.contains(a, x, names));
      case 'POW1':
        return elements(v).length > 0 && elements(v).every((x) => this.contains(a, x, names));
      case 'BUNION':
        return t.args.some((s) => this.contains(s, v, names));
      case 'BINTER':
        return t.args.every((s) => this.contains(s, v, names));
      case 'SETMINUS':
        return this.contains(a, v, names) && !this.contains(b, v, names);
      case 'CPROD':
        return this.contains(a, (v as Value[])[0], names) && this.contains(b, (v as Value[])[1], names);
      case 'KID_GEN':
        return key((v as Value[])[0]) === key((v as Value[])[1]);
    }
    const arrow = Object.hasOwn(ARROWS, t.op) ? ARROWS[t.op] : undefined;
    if (!arrow) return elements(this.value(t, names)).some((x) => key(x) === key(v));
    const from = pairs(v).map((p) => p[0]);
    const to = pairs(v).map((p) => p[1]);
    return (
      from.every((x) => this.contains(a, x, names)) &&
      to.every((y) => this.contains(b, y, names)) &&
      (!arrow.fn || allDifferent(from)) &&
      (!arrow.into || allDifferent(to)) &&
      (!arrow.total || key(makeSet(from)) === key(this.value(a, names))) &&
      (!arrow.onto || key(makeSet(to)) === key(this.value(b, names)))
    );
  }

  value(t: Term, names: Names): Value {
    const { op } = t;
    const number = (i: number) => this.value(t.args[i], names) as number;
    const set = (i: number) => elements(this.value(t.args[i], names));
    const rel = (i: number) => pairs(this.value(t.args[i], names));
    const has = (i: number) => {
      const inside = new Set(set(i).map(key));
      return (v: Value) => inside.has(key(v));
    };
    switch (op) {
      case 'IDENT': {
        const v = names.get(t.name!);
        if (v === undefined) throw new Error(`No value for ${t.name}`);
        return v;
      }
      case 'INTLIT':
        return Number(t.name);
      case 'TRUE':
        return true;
      case 'FALSE':
        return false;
      case 'BOOL':
        return makeSet([false, true]);
      case 'EMPTYSET':
        return { s: [] };
      case 'KBOOL':
        return this.holds(t.args[0], names);
      case 'PLUS':
        return t.args.reduce((sum, _, i) => sum + number(i), 0);
      case 'MUL':
        return t.args.reduce((product, _, i) => product * number(i), 1);
      case 'MINUS':
        return number(0) - number(1);
      case 'UNMINUS':
        return 0 - number(0);
      case 'DIV':
        if (number(1) === 0) throw new Undefined('division by 0');
        return Math.trunc(number(0) / number(1)) + 0;
      case 'MOD':
        if (number(0) < 0 || number(1) <= 0) throw new Undefined('mod needs a ≥ 0 and b > 0');
        return number(0) % number(1);
      case 'EXPN':
        if (number(0) < 0 || number(1) < 0) throw new Undefined('^ needs numbers ≥ 0');
        return number(0) ** number(1);
      case 'UPTO': {
        const [from, to] = [number(0), number(1)];
        if (to - from > LIMIT) throw new TooBig();
        return makeSet(Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i));
      }
      case 'MAPSTO':
        return [this.value(t.args[0], names), this.value(t.args[1], names)];
      case 'SETEXT':
        return makeSet(t.args.map((a) => this.value(a, names)));
      case 'CSET': {
        const found: Value[] = [];
        this.each(t, t.args[0], names, (inner) => {
          if (this.holds(t.args[0], inner)) found.push(this.value(t.args[1], inner));
          return undefined;
        });
        return makeSet(found);
      }
      case 'QUNION':
      case 'QINTER': {
        const found: Value[] = [];
        this.each(t, t.args[0], names, (inner) => {
          if (this.holds(t.args[0], inner)) found.push(this.value(t.args[1], inner));
          return undefined;
        });
        return op === 'QUNION' ? makeSet(found.flatMap(elements)) : intersection(found);
      }
      case 'KUNION':
        return makeSet(set(0).flatMap(elements));
      case 'KINTER':
        return intersection(set(0));
      case 'BUNION':
        return makeSet(t.args.flatMap((_, i) => set(i)));
      case 'BINTER': {
        const listed = t.args.findIndex((a) => !['NATURAL', 'NATURAL1', 'INTEGER'].includes(a.op));
        if (listed < 0) throw new TooBig();
        return makeSet(set(listed).filter((v) => t.args.every((a) => this.contains(a, v, names))));
      }
      case 'SETMINUS':
        return makeSet(set(0).filter((v) => !this.contains(t.args[1], v, names)));
      case 'CPROD': {
        const right = set(1);
        return makeSet(set(0).flatMap((a) => right.map((b): Value => [a, b])));
      }
      case 'POW':
        return makeSet(subsets(set(0)));
      case 'POW1':
        return makeSet(subsets(set(0)).filter((v) => elements(v).length > 0));
      case 'KCARD':
        return set(0).length;
      case 'KMIN':
      case 'KMAX': {
        const values = set(0) as number[];
        if (values.length === 0) throw new Undefined(`${op === 'KMIN' ? 'min' : 'max'}(∅)`);
        return Math[op === 'KMIN' ? 'min' : 'max'](...values);
      }
      case 'KDOM':
        return makeSet(rel(0).map((p) => p[0]));
      case 'KRAN':
        return makeSet(rel(0).map((p) => p[1]));
      case 'CONVERSE':
        return makeSet(rel(0).map(([a, b]): Value => [b, a]));
      case 'DOMRES': {
        if (t.args[1].op === 'KID_GEN') return makeSet(set(0).map((x): Value => [x, x]));
        return makeSet(rel(1).filter((p) => this.contains(t.args[0], p[0], names)));
      }
      case 'DOMSUB':
        return makeSet(rel(1).filter((p) => !this.contains(t.args[0], p[0], names)));
      case 'RANRES':
        return makeSet(rel(0).filter((p) => this.contains(t.args[1], p[1], names)));
      case 'RANSUB':
        return makeSet(rel(0).filter((p) => !this.contains(t.args[1], p[1], names)));
      case 'OVR':
        return t.args.map((_, i) => this.value(t.args[i], names)).reduce(override);
      case 'FCOMP':
        return t.args.map((a) => this.value(a, names)).reduce(compose);
      case 'BCOMP':
        return t.args.map((a) => this.value(a, names)).reduceRight(compose);
      case 'DPROD':
        return makeSet(rel(0).flatMap(([x, y]) => rel(1).flatMap(([u, z]): Value[] => (key(x) === key(u) ? [[x, [y, z]]] : []))));
      case 'PPROD':
        return makeSet(rel(0).flatMap(([x, y]) => rel(1).map(([u, v]): Value => [[x, u], [y, v]])));
      case 'FUNIMAGE': {
        const x = this.value(t.args[1], names);
        const fn = t.args[0].op;
        if (fn === 'KID_GEN') return x;
        if (fn === 'KPRJ1_GEN') return (x as Value[])[0];
        if (fn === 'KPRJ2_GEN') return (x as Value[])[1];
        const found = rel(0).filter((p) => key(p[0]) === key(x));
        if (found.length !== 1)
          throw new Undefined(`${found.length === 0 ? 'no value' : 'several values'} for ${showValue(x)}`);
        return found[0][1];
      }
      case 'RELIMAGE': {
        const inside = has(1);
        return makeSet(rel(0).flatMap((p) => (inside(p[0]) ? [p[1]] : [])));
      }
    }
    if (op in ARROWS) {
      const all = subsets(set(0).flatMap((a) => set(1).map((b): Value => [a, b])));
      return makeSet(all.filter((v) => this.contains(t, v, names)));
    }
    throw new TooBig();
  }

  /** The values an action can give each variable. */
  outcomes(t: Term, names: Names): Record<string, Value[]> {
    if (t.op === 'BECOMES_EQUAL_TO') return Object.fromEntries(t.vars!.map((v, i) => [v, [this.value(t.args[i], names)]]));
    if (t.op === 'BECOMES_MEMBER_OF' && t.vars!.length === 1) return { [t.vars![0]]: elements(this.value(t.args[0], names)) };
    throw new TooBig();
  }
}

function mentions(t: Term, names: string[]): boolean {
  return t.op === 'IDENT' ? names.includes(t.name!) : t.args.some((a) => mentions(a, names));
}

function intersection(sets: Value[]): Value {
  if (sets.length === 0) throw new Undefined('inter(∅)');
  return sets.reduce((a, b) => {
    const inside = new Set(elements(b).map(key));
    return makeSet(elements(a).filter((v) => inside.has(key(v))));
  });
}

function override(f: Value, g: Value): Value {
  const replaced = new Set(pairs(g).map((p) => key(p[0])));
  return makeSet([...pairs(f).filter((p) => !replaced.has(key(p[0]))), ...pairs(g)]);
}

function compose(f: Value, g: Value): Value {
  return makeSet(pairs(f).flatMap(([x, y]) => pairs(g).flatMap(([u, z]): Value[] => (key(y) === key(u) ? [[x, z]] : []))));
}
