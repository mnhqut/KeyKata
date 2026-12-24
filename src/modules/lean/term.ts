/**
 * Reads the part of Lean's term syntax that the translation pack uses and prints it in one canonical form, so that
 * answers that only differ in style are equal: names of bound variables, `a > b` / `b < a`, `∃ x > 0, P`,
 * `P ∧ Q → R` / `P → Q → R`, `¬ ∃` / `∀ ¬`, `|a - b|` / `|b - a|`, and the order of `=`, `↔`, `∧`, `∨`, `+`, `*` and hypotheses.
 * The canonical form is itself valid Lean: scripts/lean/build-say.mjs has Lean prove it equivalent to each answer.
 * No imports, so that the script can load this file directly.
 */

interface Variable {
  type: string | null;
}

type Term =
  | { k: 'name'; name: string }
  | { k: 'var'; v: Variable }
  | { k: 'app'; f: Term; args: Term[] }
  | { k: 'op'; op: string; args: Term[] }
  | { k: 'neg'; arg: Term }
  | { k: 'typed'; term: Term; type: string }
  /** ∀ vars, hyps → goal. A negation is a goal of False. */
  | { k: 'all'; vars: Variable[]; hyps: Term[]; goal: Term }
  | { k: 'ex'; vars: Variable[]; parts: Term[] }
  | { k: 'ex1'; v: Variable; body: Term }
  | { k: 'fun'; vars: Variable[]; body: Term }
  | { k: 'sum'; v: Variable; over: Term; body: Term }
  | { k: 'setOf'; v: Variable; body: Term }
  | { k: 'set'; items: Term[] };

const TOKEN =
  /(?!ᶜ)[\p{L}_](?:(?!ᶜ)[\p{L}\p{N}_']|\.(?=[\p{L}_]))*|\.[\p{L}_][\p{L}\p{N}_']*|\d+(?:\.\d+)?|''|∃!|<->|->|<=|>=|=>|\/\\|\\\/|\S/gu;

const SYNONYMS: Record<string, string> = {
  '->': '→',
  '<->': '↔',
  '/\\': '∧',
  '\\/': '∨',
  '<=': '≤',
  '>=': '≥',
  '=>': '↦',
  λ: 'fun',
  Nat: 'ℕ',
  Int: 'ℤ',
};

/** [precedence, lowest precedence allowed on the left, on the right], as declared in Lean and Mathlib. */
const BINARY: Record<string, [number, number, number]> = {
  '↔': [20, 21, 21],
  '→': [25, 26, 25],
  '∨': [30, 31, 30],
  '∧': [35, 36, 35],
  '=': [50, 51, 51],
  '≠': [50, 51, 51],
  '<': [50, 51, 51],
  '≤': [50, 51, 51],
  '>': [50, 51, 51],
  '≥': [50, 51, 51],
  '∈': [50, 51, 51],
  '∉': [50, 51, 51],
  '⊆': [50, 51, 51],
  '∣': [50, 51, 51],
  '∪': [65, 65, 66],
  '+': [65, 65, 66],
  '-': [65, 65, 66],
  '∩': [70, 70, 71],
  '*': [70, 70, 71],
  '/': [70, 70, 71],
  '%': [70, 70, 71],
  '^': [75, 76, 75],
  "''": [80, 80, 81],
  '∘': [90, 91, 90],
};
const MAX = 1024;
/** Associative and commutative: arguments are flattened and sorted. */
const SORTED = new Set(['∧', '∨', '+', '*', '∪', '∩']);
const SYMMETRIC = new Set(['=', '↔']);
const SYMMETRIC_FUNCTIONS = new Set(['max', 'min', 'Nat.gcd', 'Nat.Coprime', 'Disjoint']);
const BINDER_RELATIONS = new Set(['<', '≤', '>', '≥', '≠', '∈', '∉', '⊆']);

/** Short names that `open Function Set` makes available. The pack only has primes in ℕ, where both `Prime` agree. */
const FULL_NAMES: Record<string, string> = {
  Prime: 'Nat.Prime',
  Injective: 'Function.Injective',
  Surjective: 'Function.Surjective',
  Bijective: 'Function.Bijective',
  univ: 'Set.univ',
  range: 'Set.range',
  Periodic: 'Function.Periodic',
  Icc: 'Set.Icc',
  Ioo: 'Set.Ioo',
  Ico: 'Set.Ico',
  Ioc: 'Set.Ioc',
  Ici: 'Set.Ici',
  Ioi: 'Set.Ioi',
  Iic: 'Set.Iic',
  Iio: 'Set.Iio',
};
/** `x.Name`, by the namespace of x's type in this pack. */
const METHODS: Record<string, string> = {
  Prime: 'Nat.Prime',
  Coprime: 'Nat.Coprime',
  gcd: 'Nat.gcd',
  factorial: 'Nat.factorial',
  Injective: 'Function.Injective',
  Surjective: 'Function.Surjective',
  Bijective: 'Function.Bijective',
  Nonempty: 'Set.Nonempty',
  Finite: 'Set.Finite',
  Infinite: 'Set.Infinite',
  card: 'Finset.card',
};

const FALSE: Term = { k: 'name', name: 'False' };
const own = <T>(table: Record<string, T>, key: string): T | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);

const conjuncts = (t: Term): Term[] => (t.k === 'op' && t.op === '∧' ? t.args : [t]);

function all(vars: Variable[], hyps: Term[], goal: Term): Term {
  const allVars = [...vars];
  const allHyps: Term[] = [];
  for (const h of hyps) {
    if (h.k === 'ex') {
      allVars.push(...h.vars);
      allHyps.push(...h.parts);
    } else allHyps.push(...conjuncts(h));
  }
  if (goal.k === 'all') return { k: 'all', vars: [...allVars, ...goal.vars], hyps: [...allHyps, ...goal.hyps], goal: goal.goal };
  if (allVars.length === 0 && allHyps.length === 0) return goal;
  return { k: 'all', vars: allVars, hyps: allHyps, goal };
}

function ex(vars: Variable[], parts: Term[]): Term {
  const allVars = [...vars];
  const allParts: Term[] = [];
  for (const p of parts) {
    if (p.k === 'ex') {
      allVars.push(...p.vars);
      allParts.push(...p.parts);
    } else allParts.push(...conjuncts(p));
  }
  if (allVars.length === 0) return allParts.length === 1 ? allParts[0] : { k: 'op', op: '∧', args: allParts };
  return { k: 'ex', vars: allVars, parts: allParts };
}

const not = (t: Term) => all([], [t], FALSE);

function binary(op: string, a: Term, b: Term): Term {
  if (op === '→') return all([], [a], b);
  if (op === '∧') return ex([], [a, b]);
  if (op === '≠') return not(binary('=', a, b));
  if (op === '∉') return not(binary('∈', a, b));
  if (op === '>') return binary('<', b, a);
  if (op === '≥') return binary('≤', b, a);
  if (SORTED.has(op)) return { k: 'op', op, args: [a, b].flatMap((t) => (t.k === 'op' && t.op === op ? t.args : [t])) };
  return { k: 'op', op, args: [a, b] };
}

interface Binder {
  v: Variable;
  bound: Term | null;
}

class Parser {
  private i = 0;
  private scope: { name: string; v: Variable }[] = [];

  private tokens: string[];

  constructor(tokens: string[]) {
    this.tokens = tokens;
  }

  parse(): Term {
    const term = this.term(0);
    if (this.i < this.tokens.length) throw new SyntaxError(`Unexpected ${this.tokens[this.i]}`);
    return term;
  }

  private peek = () => this.tokens[this.i] as string | undefined;

  private accept(token: string): boolean {
    if (this.peek() !== token) return false;
    this.i++;
    return true;
  }

  private expect(token: string) {
    if (!this.accept(token)) throw new SyntaxError(`Expected ${token}, got ${this.peek()}`);
  }

  private term(min: number): Term {
    let [left, level] = this.prefix();
    for (;;) {
      const op = this.peek();
      const rule = op === undefined ? undefined : own(BINARY, op);
      if (!rule || rule[0] < min) return left;
      if (level < rule[1]) throw new SyntaxError(`Ambiguous ${op}`);
      this.i++;
      left = binary(op!, left, this.term(rule[2]));
      level = rule[0];
    }
  }

  /** A term without a leading operand, and its precedence. */
  private prefix(): [Term, number] {
    if (this.accept('¬')) return [not(this.term(40)), MAX];
    if (this.accept('-')) return [{ k: 'neg', arg: this.term(75) }, 75];
    if (this.accept('√')) return [{ k: 'app', f: { k: 'name', name: 'Real.sqrt' }, args: [this.term(100)] }, 100];
    if (this.accept('∀')) return [this.quantifier((bs, body) => all(bs.map((b) => b.v), bounds(bs), body), ','), 0];
    if (this.accept('∃')) return [this.quantifier((bs, body) => ex(bs.map((b) => b.v), [...bounds(bs), body]), ','), 0];
    if (this.accept('∃!'))
      return [this.quantifier((bs, body) => ({ k: 'ex1', v: single(bs).v, body: ex([], [...bounds(bs), body]) }), ','), 0];
    if (this.accept('∑')) return [this.sum(), 67];
    if (this.peek() === 'fun') return [this.lambda(), 0];
    return [this.application(), MAX];
  }

  private lambda(): Term {
    this.expect('fun');
    return this.quantifier((bs, body) => {
      const vars = bs.map((b) => b.v);
      return body.k === 'fun' ? { k: 'fun', vars: [...vars, ...body.vars], body: body.body } : { k: 'fun', vars, body };
    }, '↦');
  }

  private sum(): Term {
    const name = this.name();
    this.expect('∈');
    const over = this.term(51);
    this.expect(',');
    const v: Variable = { type: null };
    return this.within([{ name, v }], () => ({ k: 'sum', v, over, body: this.term(67) }));
  }

  private within<T>(names: { name: string; v: Variable }[], read: () => T): T {
    const depth = this.scope.length;
    this.scope.push(...names);
    const result = read();
    this.scope.length = depth;
    return result;
  }

  private name(): string {
    const token = this.peek();
    if (token === undefined || !/^[\p{L}_][^.]*$/u.test(token) || token === 'fun') throw new SyntaxError('Expected a name');
    this.i++;
    return token;
  }

  private type(): string {
    const start = this.i;
    this.term(0);
    return this.tokens.slice(start, this.i).join(' ');
  }

  /** `x y`, `x : T`, `x > 0`, `(x y : T) (z : U)`, then the separator and the body. */
  private quantifier(build: (binders: Binder[], body: Term) => Term, separator: string): Term {
    const depth = this.scope.length;
    const binders: Binder[] = [];
    const read = (): Binder[] => {
      const group: { name: string; v: Variable }[] = [];
      while (this.peek() !== undefined && /^[\p{L}_]/u.test(this.peek()!)) group.push({ name: this.name(), v: { type: null } });
      if (group.length === 0) throw new SyntaxError('Expected a bound name');
      if (this.accept(':')) {
        const type = this.type();
        for (const g of group) g.v.type = type;
      }
      this.scope.push(...group);
      return group.map((g) => ({ v: g.v, bound: null }));
    };
    if (this.peek() === '(') {
      while (this.accept('(')) {
        binders.push(...read());
        this.expect(')');
      }
    } else {
      binders.push(...read());
      const relation = this.peek();
      if (relation !== undefined && BINDER_RELATIONS.has(relation)) {
        this.i++;
        // The bound cannot mention the names it binds.
        const inner = this.scope.splice(depth);
        const limit = this.term(51);
        this.scope.push(...inner);
        for (const b of binders) b.bound = binary(relation, { k: 'var', v: b.v }, limit);
      }
    }
    this.expect(separator);
    const body = this.term(0);
    this.scope.length = depth;
    return build(binders, body);
  }

  private application(): Term {
    const f = this.atom();
    const args: Term[] = [];
    for (;;) {
      const next = this.peek();
      if (next === 'fun') {
        args.push(this.lambda());
        break;
      }
      if (next === undefined || !(/^[\p{L}\p{N}_]/u.test(next) || next === '(' || next === '{' || next === '∅')) break;
      args.push(this.atom());
    }
    if (args.length === 0) return f;
    return f.k === 'app' ? { k: 'app', f: f.f, args: [...f.args, ...args] } : { k: 'app', f, args };
  }

  private atom(): Term {
    let term = this.simple();
    for (;;) {
      const next = this.peek();
      if (next === 'ᶜ') {
        this.i++;
        term = { k: 'app', f: { k: 'name', name: 'compl' }, args: [term] };
      } else if (next !== undefined && /^\.[\p{L}_]/u.test(next)) {
        this.i++;
        term = method(term, next.slice(1));
      } else return term;
    }
  }

  private simple(): Term {
    const token = this.peek();
    if (token === undefined) throw new SyntaxError('Unexpected end');
    if (this.accept('(')) {
      const term = this.term(0);
      if (this.accept(':')) {
        const type = this.type();
        this.expect(')');
        return { k: 'typed', term, type };
      }
      this.expect(')');
      return term;
    }
    if (this.accept('|')) {
      const term = this.term(0);
      this.expect('|');
      return { k: 'app', f: { k: 'name', name: 'abs' }, args: [term] };
    }
    if (this.accept('{')) return this.braces();
    if (!/^[\p{L}\p{N}_∅]/u.test(token) || token === 'fun') throw new SyntaxError(`Unexpected ${token}`);
    this.i++;
    const [head, ...path] = token.split('.');
    const bound = this.scope.filter((s) => s.name === head).at(-1);
    if (bound) return path.reduce<Term>(method, { k: 'var', v: bound.v });
    if (path.length > 0 && /^\p{Ll}/u.test(head)) return path.reduce<Term>(method, { k: 'name', name: head });
    return { k: 'name', name: own(FULL_NAMES, token) ?? token };
  }

  private braces(): Term {
    const start = this.i;
    const relationOrBar = this.tokens[start + 1];
    if (relationOrBar === '|' || relationOrBar === ':' || relationOrBar === '∈') {
      const name = this.name();
      const v: Variable = { type: null };
      let over: Term | null = null;
      if (this.accept(':')) v.type = this.type();
      else if (this.accept('∈')) over = binary('∈', { k: 'var', v }, this.term(51));
      this.expect('|');
      const body = this.within([{ name, v }], () => this.term(0));
      this.expect('}');
      return { k: 'setOf', v, body: over ? ex([], [over, body]) : body };
    }
    const items = [this.term(0)];
    while (this.accept(',')) items.push(this.term(0));
    this.expect('}');
    return { k: 'set', items };
  }
}

const bounds = (binders: Binder[]) => binders.flatMap((b) => (b.bound ? [b.bound] : []));

function single(binders: Binder[]): Binder {
  if (binders.length !== 1) throw new SyntaxError('∃! binds one name');
  return binders[0];
}

function method(target: Term, name: string): Term {
  return { k: 'app', f: { k: 'name', name: own(METHODS, name) ?? name }, args: [target] };
}

/** One printed term: `key` without binder types, for comparing; `lean` with them; `types` of its binders in order. */
interface Printed {
  key: string;
  lean: string;
  types: (string | null)[];
}

const text = (s: string): Printed => ({ key: s, lean: s, types: [] });
const join = (parts: Printed[], separator = ''): Printed => ({
  key: parts.map((p) => p.key).join(separator),
  lean: parts.map((p) => p.lean).join(separator),
  types: parts.flatMap((p) => p.types),
});
const wrap = (open: string, inner: Printed, close: string) => join([text(open), inner, text(close)]);

function print(term: Term, names: Map<Variable, string>): Printed {
  const show = (t: Term) => print(t, names);
  const sorted = (ts: Term[], scope = names) =>
    ts.map((t) => print(t, scope)).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  /** Names follow nesting depth, so they do not depend on what the user called them. */
  const bind = (vars: Variable[]) => {
    const inner = new Map(names);
    const binders = vars.map((v): Printed => {
      const name = `v${inner.size}`;
      inner.set(v, name);
      return { key: name, lean: v.type === null ? name : `${name} : ${v.type}`, types: [v.type] };
    });
    return { inner, binders };
  };
  switch (term.k) {
    case 'name':
      return text(term.name);
    case 'var':
      return text(names.get(term.v)!);
    case 'app': {
      const f = term.f.k === 'name' ? term.f.name : null;
      const [arg] = term.args;
      if (f === 'abs' && arg.k === 'op' && arg.op === '-') return wrap('(abs (', join(sorted(arg.args), ' - '), '))');
      const args = f !== null && SYMMETRIC_FUNCTIONS.has(f) && term.args.length === 2 ? sorted(term.args) : term.args.map(show);
      return wrap('(', join([show(term.f), ...args], ' '), ')');
    }
    case 'neg':
      return wrap('(-', show(term.arg), ')');
    case 'typed':
      return wrap('(', show(term.term), ` : ${term.type})`);
    case 'op': {
      const args = SORTED.has(term.op) || SYMMETRIC.has(term.op) ? sorted(term.args) : term.args.map(show);
      return wrap('(', join(args, ` ${term.op} `), ')');
    }
    case 'all': {
      const { inner, binders } = bind(term.vars);
      const body = join([...sorted(term.hyps, inner), print(term.goal, inner)], ' → ');
      return wrap('(', join([...binders.map((b) => wrap('∀ ', b, ', ')), body]), ')');
    }
    case 'ex': {
      const { inner, binders } = bind(term.vars);
      return wrap('(', join([...binders.map((b) => wrap('∃ ', b, ', ')), join(sorted(term.parts, inner), ' ∧ ')]), ')');
    }
    case 'ex1': {
      const { inner, binders } = bind([term.v]);
      return wrap('(∃! ', join([binders[0], print(term.body, inner)], ', '), ')');
    }
    case 'fun': {
      const { inner, binders } = bind(term.vars);
      return wrap('(', join([...binders.map((b) => wrap('fun ', b, ' ↦ ')), print(term.body, inner)]), ')');
    }
    case 'sum': {
      const { inner, binders } = bind([term.v]);
      return wrap('(∑ ', join([binders[0], text(' ∈ '), show(term.over), text(', '), print(term.body, inner)]), ')');
    }
    case 'setOf': {
      const { inner, binders } = bind([term.v]);
      return wrap('{', join([binders[0], print(term.body, inner)], ' | '), '}');
    }
    case 'set':
      return wrap('{', join(sorted(term.items), ', '), '}');
  }
}

/** Canonical form of a Lean term, or null if it cannot be read (typing in progress, or syntax outside the subset). */
export function canonical(source: string): Printed | null {
  const tokens = (source.match(TOKEN) ?? []).map((t) => own(SYNONYMS, t) ?? t);
  try {
    return print(new Parser(tokens).parse(), new Map());
  } catch (e) {
    if (e instanceof SyntaxError) return null;
    throw e;
  }
}
