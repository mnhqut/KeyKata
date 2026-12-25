import { isAction, isPredicate, type Term } from './term.ts';

/** `of`: what a set holds; `a`, `b`: the sides of a pair; `is`: what an unknown type turned out to be. */
export type Type =
  | { k: 'int' }
  | { k: 'bool' }
  | { k: 'given'; name: string }
  | { k: 'set'; of: Type }
  | { k: 'pair'; a: Type; b: Type }
  | { k: 'unknown'; is: Type | null };

export class TypeMismatch extends Error {}

const INT: Type = { k: 'int' };
const BOOL: Type = { k: 'bool' };
const set = (of: Type): Type => ({ k: 'set', of });
const pair = (a: Type, b: Type): Type => ({ k: 'pair', a, b });
const unknown = (): Type => ({ k: 'unknown', is: null });
const relation = (a: Type, b: Type) => set(pair(a, b));

export function resolve(t: Type): Type {
  while (t.k === 'unknown' && t.is) t = t.is;
  return t;
}

export function showType(type: Type): string {
  const t = resolve(type);
  if (t.k === 'int') return 'a number';
  if (t.k === 'bool') return 'TRUE or FALSE';
  if (t.k === 'given') return `an element of ${t.name}`;
  if (t.k === 'pair') return 'a pair';
  if (t.k === 'unknown') return 'a value';
  return resolve(t.of).k === 'pair' ? 'a relation' : 'a set';
}

function occurs(v: Type, t: Type): boolean {
  t = resolve(t);
  return t === v || (t.k === 'set' && occurs(v, t.of)) || (t.k === 'pair' && (occurs(v, t.a) || occurs(v, t.b)));
}

function unify(left: Type, right: Type): boolean {
  const a = resolve(left);
  const b = resolve(right);
  if (a === b) return true;
  if (a.k === 'unknown') return !occurs(a, b) && ((a.is = b), true);
  if (b.k === 'unknown') return unify(b, a);
  if (a.k === 'set' && b.k === 'set') return unify(a.of, b.of);
  if (a.k === 'pair' && b.k === 'pair') return unify(a.a, b.a) && unify(a.b, b.b);
  return a.k === b.k && (a.k !== 'given' || a.name === (b as { name: string }).name);
}

/** Reads a type written as an expression, such as ℙ(BOOKS × MEMBERS). */
export function toType(t: Term): Type {
  if (t.op === 'INTEGER') return INT;
  if (t.op === 'BOOL') return BOOL;
  if (t.op === 'IDENT') return { k: 'given', name: t.name! };
  if (t.op === 'POW') return set(toType(t.args[0]));
  if (t.op === 'CPROD') return pair(toType(t.args[0]), toType(t.args[1]));
  throw new Error(`Not a type: ${t.op}`);
}

export interface Typed {
  /** null for a predicate or an action. */
  type: Type | null;
  /** Types of the variables that each quantifier or set comprehension binds. */
  binders: Map<Term, Type[]>;
}

/** Infers types as Rodin does. Throws TypeMismatch with a sentence for the learner. */
export function typeCheck(term: Term, names: ReadonlyMap<string, Type>): Typed {
  const binders = new Map<Term, Type[]>();

  function want(t: Term, expected: Type, scope: ReadonlyMap<string, Type>, role: string) {
    const actual = expression(t, scope);
    if (!unify(actual, expected)) throw new TypeMismatch(`${role} must be ${showType(expected)}, not ${showType(actual)}`);
  }

  function bind(t: Term, scope: ReadonlyMap<string, Type>): ReadonlyMap<string, Type> {
    const types = t.vars!.map(unknown);
    binders.set(t, types);
    return new Map([...scope, ...t.vars!.map((v, i) => [v, types[i]] as const)]);
  }

  function predicate(t: Term, scope: ReadonlyMap<string, Type>): void {
    const [a, b] = t.args;
    switch (t.op) {
      case 'LAND':
      case 'LOR':
      case 'LIMP':
      case 'LEQV':
      case 'NOT':
        return t.args.forEach((p) => predicate(p, scope));
      case 'BTRUE':
      case 'BFALSE':
        return;
      case 'FORALL':
      case 'EXISTS':
        return predicate(a, bind(t, scope));
      case 'EQUAL':
      case 'NOTEQUAL': {
        const left = expression(a, scope);
        const right = expression(b, scope);
        if (!unify(left, right)) throw new TypeMismatch(`One side of = is ${showType(left)}, the other ${showType(right)}`);
        return;
      }
      case 'LT':
      case 'LE':
      case 'GT':
      case 'GE':
        want(a, INT, scope, 'The left side');
        return want(b, INT, scope, 'The right side');
      case 'IN':
      case 'NOTIN': {
        const element = expression(a, scope);
        const holder = expression(b, scope);
        const of = unknown();
        if (!unify(holder, set(of))) throw new TypeMismatch(`After ∈ comes a set, not ${showType(holder)}`);
        if (!unify(element, of)) throw new TypeMismatch(`The set holds ${showType(of)}, not ${showType(element)}`);
        return;
      }
      case 'KFINITE':
        return want(a, set(unknown()), scope, 'finite(…)');
      default: {
        const type = set(unknown());
        return t.args.forEach((arg) => want(arg, type, scope, 'Each side'));
      }
    }
  }

  function expression(t: Term, scope: ReadonlyMap<string, Type>): Type {
    const [a, b] = t.args;
    const numbers = () => {
      t.args.forEach((arg) => want(arg, INT, scope, 'Each side'));
      return INT;
    };
    switch (t.op) {
      case 'IDENT': {
        const type = scope.get(t.name!);
        if (!type) throw new TypeMismatch(`${t.name} is not declared`);
        return type;
      }
      case 'INTLIT':
        return INT;
      case 'TRUE':
      case 'FALSE':
        return BOOL;
      case 'BOOL':
        return set(BOOL);
      case 'INTEGER':
      case 'NATURAL':
      case 'NATURAL1':
        return set(INT);
      case 'EMPTYSET':
        return set(unknown());
      case 'KID_GEN': {
        const x = unknown();
        return relation(x, x);
      }
      case 'KPRJ1_GEN':
      case 'KPRJ2_GEN': {
        const [x, y] = [unknown(), unknown()];
        return relation(pair(x, y), t.op === 'KPRJ1_GEN' ? x : y);
      }
      case 'KBOOL':
        predicate(a, scope);
        return BOOL;
      case 'PLUS':
      case 'MINUS':
      case 'UNMINUS':
      case 'MUL':
      case 'DIV':
      case 'MOD':
      case 'EXPN':
        return numbers();
      case 'UPTO':
        numbers();
        return set(INT);
      case 'MAPSTO':
        return pair(expression(a, scope), expression(b, scope));
      case 'SETEXT': {
        const of = unknown();
        t.args.forEach((arg) => want(arg, of, scope, 'Each element'));
        return set(of);
      }
      case 'CSET': {
        const inner = bind(t, scope);
        predicate(a, inner);
        return set(expression(b, inner));
      }
      case 'QUNION':
      case 'QINTER': {
        const inner = bind(t, scope);
        predicate(a, inner);
        const type = set(unknown());
        want(b, type, inner, 'The body');
        return type;
      }
      case 'BUNION':
      case 'BINTER':
      case 'SETMINUS':
      case 'OVR': {
        const type = t.op === 'OVR' ? relation(unknown(), unknown()) : set(unknown());
        t.args.forEach((arg) => want(arg, type, scope, 'Each side'));
        return type;
      }
      case 'POW':
      case 'POW1': {
        const type = set(unknown());
        want(a, type, scope, 'ℙ(…)');
        return set(type);
      }
      case 'KUNION':
      case 'KINTER': {
        const type = set(unknown());
        want(a, set(type), scope, 'Its argument');
        return type;
      }
      case 'KCARD':
        want(a, set(unknown()), scope, 'card(…)');
        return INT;
      case 'KMIN':
      case 'KMAX':
        want(a, set(INT), scope, 'Its argument');
        return INT;
      case 'KDOM':
      case 'KRAN':
      case 'CONVERSE': {
        const [x, y] = [unknown(), unknown()];
        want(a, relation(x, y), scope, t.op === 'KDOM' ? 'dom(…)' : t.op === 'KRAN' ? 'ran(…)' : 'What ∼ inverts');
        return t.op === 'KDOM' ? set(x) : t.op === 'KRAN' ? set(y) : relation(y, x);
      }
      case 'CPROD':
      case 'REL':
      case 'TREL':
      case 'SREL':
      case 'STREL':
      case 'PFUN':
      case 'TFUN':
      case 'PINJ':
      case 'TINJ':
      case 'PSUR':
      case 'TSUR':
      case 'TBIJ': {
        const [x, y] = [unknown(), unknown()];
        want(a, set(x), scope, 'The left side');
        want(b, set(y), scope, 'The right side');
        return t.op === 'CPROD' ? relation(x, y) : set(relation(x, y));
      }
      case 'DOMRES':
      case 'DOMSUB': {
        const [x, y] = [unknown(), unknown()];
        want(a, set(x), scope, 'The left side');
        want(b, relation(x, y), scope, 'The right side');
        return relation(x, y);
      }
      case 'RANRES':
      case 'RANSUB': {
        const [x, y] = [unknown(), unknown()];
        want(a, relation(x, y), scope, 'The left side');
        want(b, set(y), scope, 'The right side');
        return relation(x, y);
      }
      case 'FCOMP':
      case 'BCOMP': {
        const parts = t.op === 'FCOMP' ? t.args : [...t.args].reverse();
        const first = unknown();
        let at = first;
        for (const part of parts) {
          const next = unknown();
          want(part, relation(at, next), scope, 'Each side');
          at = next;
        }
        return relation(first, at);
      }
      case 'DPROD': {
        const [x, y, z] = [unknown(), unknown(), unknown()];
        want(a, relation(x, y), scope, 'The left side');
        want(b, relation(x, z), scope, 'The right side');
        return relation(x, pair(y, z));
      }
      case 'PPROD': {
        const [x, y, u, v] = [unknown(), unknown(), unknown(), unknown()];
        want(a, relation(x, y), scope, 'The left side');
        want(b, relation(u, v), scope, 'The right side');
        return relation(pair(x, u), pair(y, v));
      }
      case 'FUNIMAGE':
      case 'RELIMAGE': {
        const [x, y] = [unknown(), unknown()];
        const isCall = t.op === 'FUNIMAGE';
        want(a, relation(x, y), scope, isCall ? 'What is applied' : 'What stands before [ ]');
        want(b, isCall ? x : set(x), scope, 'The argument');
        return isCall ? y : set(y);
      }
      default:
        throw new TypeMismatch('A condition cannot be used as a value');
    }
  }

  if (isAction(term)) {
    const types = term.vars!.map((v) => {
      const type = names.get(v);
      if (!type) throw new TypeMismatch(`${v} is not declared`);
      return type;
    });
    if (term.op === 'BECOMES_SUCH_THAT')
      predicate(term.args[0], new Map([...names, ...term.vars!.map((v, i) => [`${v}'`, types[i]] as const)]));
    else
      term.args.forEach((arg, i) =>
        want(arg, term.op === 'BECOMES_MEMBER_OF' ? set(types.reduce(pair)) : types[i], names, 'The new value'),
      );
    return { type: null, binders };
  }
  if (!isPredicate(term)) return { type: expression(term, names), binders };
  predicate(term, names);
  return { type: null, binders };
}
