/**
 * Reads Event-B formulas, in ASCII or Unicode, with the grammar of Rodin: operators that Rodin refuses to mix without
 * parentheses are refused here too. Node names are those of Rodin's own syntax tree.
 * No imports, so that scripts/eventb can load this file directly.
 */

export interface Term {
  op: string;
  args: Term[];
  /** Identifier or number. */
  name?: string;
  /** Bound variables, or the variables an action assigns. */
  vars?: string[];
}

/** ASCII spelling, Unicode symbol. Longest spelling first where one starts another. */
const SPELLINGS: [string, string][] = [
  ['<<->>', '\ue102'],
  ['<<->', '\ue100'],
  ['<->>', '\ue101'],
  ['>->>', '⤖'],
  ['-->>', '↠'],
  ['+->>', '⤀'],
  ['/<<:', '⊄'],
  ['<->', '↔'],
  ['>->', '↣'],
  ['>+>', '⤔'],
  ['-->', '→'],
  ['+->', '⇸'],
  ['|->', '↦'],
  ['<=>', '⇔'],
  ['<<|', '⩤'],
  ['|>>', '⩥'],
  ['/<:', '⊈'],
  ['<<:', '⊂'],
  ['<+', '\ue103'],
  ['<|', '◁'],
  ['|>', '▷'],
  ['<:', '⊆'],
  ['<=', '≤'],
  ['>=', '≥'],
  ['=>', '⇒'],
  ['/=', '≠'],
  ['/:', '∉'],
  ['/\\', '∩'],
  ['\\/', '∪'],
  ['><', '⊗'],
  ['||', '∥'],
  ['**', '×'],
  ['..', '‥'],
  [':=', '≔'],
  ['::', ':∈'],
  [':|', ':∣'],
  ['{}', '∅'],
  [':', '∈'],
  ['&', '∧'],
  ['!', '∀'],
  ['#', '∃'],
  ['%', 'λ'],
  ['.', '·'],
  ['|', '∣'],
  ['\\', '∖'],
  ['*', '∗'],
  ['/', '÷'],
  ['-', '−'],
  ['~', '∼'],
];
const WORDS: [string, string][] = [
  ['or', '∨'],
  ['not', '¬'],
  ['circ', '∘'],
  ['NAT', 'ℕ'],
  ['NAT1', 'ℕ1'],
  ['INT', 'ℤ'],
  ['POW', 'ℙ'],
  ['POW1', 'ℙ1'],
  ['UNION', '⋃'],
  ['INTER', '⋂'],
  ['true', '⊤'],
  ['false', '⊥'],
];
const TO_UNICODE = new Map([...SPELLINGS, ...WORDS, ['..', '‥'] as [string, string]]);
const TO_ASCII = new Map([...TO_UNICODE].map(([ascii, symbol]) => [symbol, ascii]));
/** Rodin draws these four with its own font, and `..` as two dots. */
const SHOWN = new Map([
  ['\ue100', '<<->'],
  ['\ue101', '<->>'],
  ['\ue102', '<<->>'],
  ['\ue103', '<+'],
  ['‥', '..'],
]);

const escape = (s: string) => s.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
const WORD = String.raw`(?!λ)[\p{L}_][\p{L}\p{N}_]*'?`;
const TOKEN = new RegExp(
  [String.raw`[ℕℙ]1`, '[ℕℙℤ]', WORD, String.raw`\d+`, ':∈', ':∣', ...SPELLINGS.map(([ascii]) => escape(ascii)), String.raw`\S`].join('|'),
  'gu',
);

/** Tokens of a formula, all spelled in Unicode. */
export function tokenise(source: string): string[] {
  return (source.match(TOKEN) ?? []).map((t) => TO_UNICODE.get(t) ?? t);
}

/** The formula with its operators as symbols, spaces kept: what an Event-B editor shows for what was typed. */
export function toSymbols(source: string): string {
  return source.replace(TOKEN, (t) => {
    const symbol = TO_UNICODE.get(t) ?? t;
    return SHOWN.get(symbol) ?? symbol;
  });
}

const WORD_CHAR = /[\p{L}\p{N}_]/u;

/** The keys to press for a formula, spaces kept. */
export function toAscii(source: string): string {
  let out = '';
  for (const part of source.split(/(\s+)/)) {
    let last = '';
    for (const token of /\s/.test(part) ? [part] : tokenise(part)) {
      const ascii = TO_ASCII.get(token) ?? token;
      const joined = WORD_CHAR.test(last.at(-1) ?? '') && WORD_CHAR.test(ascii[0]);
      const merges = last !== '' && !joined && tokenise(last + ascii).length !== 2;
      out += (joined || merges ? ' ' : '') + ascii;
      last = ascii;
    }
  }
  return out;
}

const LOGIC: Record<string, string> = { '∧': 'LAND', '∨': 'LOR', '⇒': 'LIMP', '⇔': 'LEQV' };
const RELATIONS: Record<string, string> = {
  '=': 'EQUAL',
  '≠': 'NOTEQUAL',
  '<': 'LT',
  '≤': 'LE',
  '>': 'GT',
  '≥': 'GE',
  '∈': 'IN',
  '∉': 'NOTIN',
  '⊆': 'SUBSETEQ',
  '⊈': 'NOTSUBSETEQ',
  '⊂': 'SUBSET',
  '⊄': 'NOTSUBSET',
};
const ARROWS: Record<string, string> = {
  '↔': 'REL',
  '\ue100': 'TREL',
  '\ue101': 'SREL',
  '\ue102': 'STREL',
  '⇸': 'PFUN',
  '→': 'TFUN',
  '⤔': 'PINJ',
  '↣': 'TINJ',
  '⤀': 'PSUR',
  '↠': 'TSUR',
  '⤖': 'TBIJ',
};
const SET_OPERATORS: Record<string, string> = {
  '∪': 'BUNION',
  '∩': 'BINTER',
  '∖': 'SETMINUS',
  '×': 'CPROD',
  '◁': 'DOMRES',
  '⩤': 'DOMSUB',
  '▷': 'RANRES',
  '⩥': 'RANSUB',
  '\ue103': 'OVR',
  '∘': 'BCOMP',
  ';': 'FCOMP',
  '∥': 'PPROD',
  '⊗': 'DPROD',
};
/** Which set operator may follow which one without parentheses. */
const FOLLOWS: Record<string, string> = {
  '∪': '∪',
  '∩': '∩∖▷⩥',
  '×': '×',
  '◁': '∩∖▷⩥;⊗',
  '⩤': '∩∖▷⩥;⊗',
  '\ue103': '\ue103',
  '∘': '∘',
  ';': ';▷⩥',
};
const SUMS: Record<string, string> = { '+': 'PLUS', '−': 'MINUS' };
const PRODUCTS: Record<string, string> = { '∗': 'MUL', '÷': 'DIV', mod: 'MOD' };
const FUNCTIONS: Record<string, string> = {
  dom: 'KDOM',
  ran: 'KRAN',
  card: 'KCARD',
  min: 'KMIN',
  max: 'KMAX',
  union: 'KUNION',
  inter: 'KINTER',
  ℙ: 'POW',
  ℙ1: 'POW1',
};
const CONSTANTS: Record<string, string> = {
  ℕ: 'NATURAL',
  ℕ1: 'NATURAL1',
  ℤ: 'INTEGER',
  BOOL: 'BOOL',
  TRUE: 'TRUE',
  FALSE: 'FALSE',
  '∅': 'EMPTYSET',
  id: 'KID_GEN',
  prj1: 'KPRJ1_GEN',
  prj2: 'KPRJ2_GEN',
};
const RESERVED = new Set([...Object.keys(FUNCTIONS), ...Object.keys(CONSTANTS), 'mod', 'bool', 'finite', 'partition', 'λ']);
const FLAT = new Set(['LAND', 'LOR', 'BUNION', 'BINTER', 'PLUS', 'MUL', 'OVR', 'BCOMP', 'FCOMP']);
const PREDICATES = new Set([
  ...Object.values(LOGIC),
  ...Object.values(RELATIONS),
  'NOT',
  'FORALL',
  'EXISTS',
  'KFINITE',
  'KPARTITION',
  'BTRUE',
  'BFALSE',
]);

export const isPredicate = (t: Term) => PREDICATES.has(t.op);
export const isAction = (t: Term) => t.op.startsWith('BECOMES');

const own = <T>(table: Record<string, T>, key: string | undefined): T | undefined =>
  key !== undefined && Object.hasOwn(table, key) ? table[key] : undefined;
const isName = (t: string | undefined): t is string => t !== undefined && /^[\p{L}_]/u.test(t) && !RESERVED.has(t) && !/^[ℕℙℤ∨¬]/u.test(t);
const shown = (t: string | undefined) => (t === undefined ? 'the end' : (SHOWN.get(t) ?? t));
export const ident = (name: string): Term => ({ op: 'IDENT', args: [], name });

function node(op: string, ...args: Term[]): Term {
  if (!FLAT.has(op)) return { op, args };
  return { op, args: args[0].op === op ? [...args[0].args, ...args.slice(1)] : args };
}

/** Names used in a term, without those it binds. */
export function freeNames(t: Term, bound: ReadonlySet<string> = new Set()): Set<string> {
  if (t.op === 'IDENT') return new Set(bound.has(t.name!) ? [] : [t.name!]);
  const inner = t.vars && !isAction(t) ? new Set([...bound, ...t.vars]) : bound;
  return new Set(t.args.flatMap((a) => [...freeNames(a, inner)]));
}

/** `x ↦ y` as the variables it binds. */
function patternNames(t: Term): string[] {
  if (t.op === 'IDENT') return [t.name!];
  if (t.op === 'MAPSTO') return t.args.flatMap(patternNames);
  throw new SyntaxError('λ binds names');
}

class Parser {
  private i = 0;
  private tokens: string[];

  constructor(tokens: string[]) {
    this.tokens = tokens;
  }

  formula(): Term {
    const result = this.isAssignment() ? this.assignment() : this.predicateOrExpression();
    if (this.i < this.tokens.length) throw new SyntaxError(`Unexpected ${shown(this.peek())}`);
    return result;
  }

  atEnd = () => this.i >= this.tokens.length;

  private peek = () => this.tokens[this.i] as string | undefined;

  private accept(token: string): boolean {
    if (this.peek() !== token) return false;
    this.i++;
    return true;
  }

  private expect(token: string) {
    if (!this.accept(token)) throw new SyntaxError(`Expected ${shown(token)}, not ${shown(this.peek())}`);
  }

  private isAssignment = () => this.tokens.some((t) => t === '≔' || t === ':∈' || t === ':∣');

  private assignment(): Term {
    const first = this.name();
    if (this.accept('(')) {
      const at = this.expression();
      this.expect(')');
      this.expect('≔');
      const pair = node('SETEXT', node('MAPSTO', at, this.expression()));
      return { op: 'BECOMES_EQUAL_TO', vars: [first], args: [node('OVR', ident(first), pair)] };
    }
    const vars = [first];
    while (this.accept(',')) vars.push(this.name());
    if (this.accept(':∣')) return { op: 'BECOMES_SUCH_THAT', vars, args: [this.predicate()] };
    if (this.accept(':∈')) return { op: 'BECOMES_MEMBER_OF', vars, args: [this.expression()] };
    this.expect('≔');
    const args = [this.expression()];
    while (this.accept(',')) args.push(this.expression());
    if (args.length !== vars.length) throw new SyntaxError('Each variable needs one value');
    return { op: 'BECOMES_EQUAL_TO', vars, args };
  }

  private predicateOrExpression(): Term {
    const start = this.i;
    try {
      const term = this.predicate();
      if (this.i === this.tokens.length) return term;
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
      const after = this.i;
      this.i = start;
      try {
        const term = this.expression();
        if (this.i === this.tokens.length) return term;
      } catch (inner) {
        if (!(inner instanceof SyntaxError)) throw inner;
      }
      this.i = after;
      throw e;
    }
    return node('BTRUE');
  }

  private predicate(): Term {
    const quantified = this.quantified();
    if (quantified) return quantified;
    let left = this.literal();
    let previous: string | undefined;
    for (;;) {
      const symbol = this.peek();
      const op = own(LOGIC, symbol);
      if (!op) return left;
      const joins = symbol === '∧' || symbol === '∨';
      const previousJoins = previous === '∧' || previous === '∨';
      if (previous && (joins === previousJoins ? !joins || symbol !== previous : joins))
        throw new SyntaxError(`${previous} and ${symbol} need parentheses`);
      this.i++;
      previous = symbol;
      if (joins) left = node(op, left, this.literal());
      else return this.implication(op, symbol!, left);
    }
  }

  /** What follows ⇒ or ⇔: only a chain of ∧ or of ∨. */
  private implication(op: string, symbol: string, left: Term): Term {
    let right = this.literal();
    const join = this.peek();
    if (join === '∧' || join === '∨') while (this.accept(join)) right = node(LOGIC[join], right, this.literal());
    const next = this.peek();
    if (own(LOGIC, next)) throw new SyntaxError(`${join === '∧' || join === '∨' ? (next === '∧' || next === '∨' ? join : symbol) : symbol} and ${next} need parentheses`);
    return node(op, left, right);
  }

  private quantified(): Term | null {
    const op = this.peek() === '∀' ? 'FORALL' : this.peek() === '∃' ? 'EXISTS' : null;
    if (!op) return null;
    this.i++;
    const vars = this.names();
    this.expect('·');
    return { op, vars, args: [this.predicate()] };
  }

  private names(): string[] {
    const vars = [this.boundName()];
    while (this.accept(',')) vars.push(this.boundName());
    return vars;
  }

  private boundName(): string {
    const name = this.name();
    this.annotation();
    return name;
  }

  /** `⦂ T`: Rodin writes the type out where it could not infer it. The types play no part here. */
  private annotation() {
    if (this.accept('⦂')) this.setExpression();
  }

  private name(): string {
    const token = this.peek();
    if (!isName(token)) throw new SyntaxError(`Expected a name, not ${shown(token)}`);
    this.i++;
    return token;
  }

  private literal(): Term {
    if (this.accept('¬')) return node('NOT', this.literal());
    if (this.accept('⊤')) return node('BTRUE');
    if (this.accept('⊥')) return node('BFALSE');
    if (this.peek() === '∀' || this.peek() === '∃') throw new SyntaxError(`Put parentheses around ${this.peek()}`);
    if (this.accept('finite')) return node('KFINITE', ...this.list(1));
    if (this.accept('partition')) return node('KPARTITION', ...this.list());
    if (this.peek() === '(') {
      const start = this.i;
      this.i++;
      try {
        const inner = this.predicate();
        this.expect(')');
        const next = this.peek();
        if (next === undefined || own(LOGIC, next) || ')∣}'.includes(next)) return inner;
      } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
        const furthest = this.i;
        this.i = start;
        try {
          return this.relation();
        } catch (inner) {
          if (!(inner instanceof SyntaxError) || this.i > furthest) throw inner;
          this.i = furthest;
          throw e;
        }
      }
      this.i = start;
    }
    return this.relation();
  }

  private list(length?: number): Term[] {
    this.expect('(');
    const args = [this.expression()];
    while (this.accept(',')) args.push(this.expression());
    this.expect(')');
    if (length !== undefined && args.length !== length) throw new SyntaxError('Too many arguments: pairs are written x ↦ y');
    return args;
  }

  private relation(): Term {
    const left = this.expression();
    const symbol = this.peek();
    const op = own(RELATIONS, symbol);
    if (!op) throw new SyntaxError(symbol === undefined ? 'Not a predicate yet' : `Unexpected ${shown(symbol)}`);
    this.i++;
    return node(op, left, this.expression());
  }

  private expression(): Term {
    let left = this.arrow();
    while (this.accept('↦')) left = node('MAPSTO', left, this.arrow());
    this.annotation();
    return left;
  }

  private arrow(): Term {
    const left = this.setExpression();
    const op = own(ARROWS, this.peek());
    if (!op) return left;
    this.i++;
    const right = this.setExpression();
    if (own(ARROWS, this.peek())) throw new SyntaxError('Two arrows need parentheses');
    return node(op, left, right);
  }

  private setExpression(): Term {
    let left = this.interval();
    let previous: string | undefined;
    for (;;) {
      const symbol = this.peek();
      const op = own(SET_OPERATORS, symbol);
      if (!op) return left;
      if (previous && !FOLLOWS[previous]?.includes(symbol!))
        throw new SyntaxError(`${shown(previous)} and ${shown(symbol)} need parentheses`);
      this.i++;
      left = node(op, left, this.interval());
      previous = symbol;
    }
  }

  private interval(): Term {
    const left = this.sum();
    return this.accept('‥') ? node('UPTO', left, this.sum()) : left;
  }

  private sum(): Term {
    let left = this.accept('−') ? this.negative() : this.product();
    for (;;) {
      const op = own(SUMS, this.peek());
      if (!op) return left;
      this.i++;
      left = node(op, left, this.accept('−') ? this.negative() : this.product());
    }
  }

  private negative = () => node('UNMINUS', this.product());

  private product(): Term {
    let left = this.power();
    for (;;) {
      const op = own(PRODUCTS, this.peek());
      if (!op) return left;
      this.i++;
      left = node(op, left, this.accept('−') ? node('UNMINUS', this.power()) : this.power());
    }
  }

  private power(): Term {
    const left = this.postfix();
    if (!this.accept('^')) return left;
    const right = this.postfix();
    if (this.peek() === '^') throw new SyntaxError('Two ^ need parentheses');
    return node('EXPN', left, right);
  }

  private postfix(): Term {
    let term = this.primary();
    for (;;) {
      if (this.accept('∼')) term = node('CONVERSE', term);
      else if (this.accept('(')) {
        term = node('FUNIMAGE', term, this.expression());
        if (this.peek() === ',') throw new SyntaxError('Pairs are written x ↦ y');
        this.expect(')');
      } else if (this.accept('[')) {
        term = node('RELIMAGE', term, this.expression());
        this.expect(']');
      } else return term;
    }
  }

  private primary(): Term {
    const token = this.peek();
    if (token === undefined) throw new SyntaxError('Unfinished');
    if (/^\d/.test(token)) {
      this.i++;
      return { op: 'INTLIT', args: [], name: token };
    }
    if (this.accept('(')) {
      const inner = this.expression();
      this.expect(')');
      return inner;
    }
    if (this.accept('{')) return this.braces();
    if (this.accept('λ')) return this.lambda();
    if (this.accept('⋃')) return this.quantifiedSet('QUNION');
    if (this.accept('⋂')) return this.quantifiedSet('QINTER');
    if (this.accept('bool')) {
      this.expect('(');
      const inner = this.predicate();
      this.expect(')');
      return node('KBOOL', inner);
    }
    const constant = own(CONSTANTS, token);
    if (constant) {
      this.i++;
      return node(constant);
    }
    const fn = own(FUNCTIONS, token);
    if (fn) {
      this.i++;
      return node(fn, ...this.list(1));
    }
    return ident(this.boundName());
  }

  private lambda(): Term {
    const pattern = this.expression();
    const vars = patternNames(pattern);
    this.expect('·');
    const condition = this.predicate();
    this.expect('∣');
    return { op: 'CSET', vars, args: [condition, node('MAPSTO', pattern, this.expression())] };
  }

  private quantifiedSet(op: string): Term {
    const start = this.i;
    try {
      const vars = this.names();
      if (this.accept('·')) {
        const condition = this.predicate();
        this.expect('∣');
        return { op, vars, args: [condition, this.expression()] };
      }
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
    }
    this.i = start;
    const body = this.expression();
    this.expect('∣');
    return { op, vars: [...freeNames(body)], args: [this.predicate(), body] };
  }

  private braces(): Term {
    if (this.accept('}')) return node('EMPTYSET');
    const start = this.i;
    if (isName(this.peek()) && [',', '·', '⦂'].includes(this.tokens[this.i + 1])) {
      try {
        const vars = this.names();
        if (this.accept('·')) {
          const condition = this.predicate();
          this.expect('∣');
          const body = this.expression();
          this.expect('}');
          return { op: 'CSET', vars, args: [condition, body] };
        }
      } catch (e) {
        if (!(e instanceof SyntaxError) || this.tokens[this.i - 1] === '·') throw e;
      }
      this.i = start;
    }
    const items = [this.expression()];
    if (this.accept('∣')) {
      const condition = this.predicate();
      this.expect('}');
      return { op: 'CSET', vars: [...freeNames(items[0])], args: [condition, items[0]] };
    }
    while (this.accept(',')) items.push(this.expression());
    this.expect('}');
    return { op: 'SETEXT', args: items };
  }
}

/** Thrown when the text only needs more typing. */
export class Unfinished extends SyntaxError {}

/** The formula, or why it cannot be read. */
export function parseFormula(source: string): Term | SyntaxError {
  const parser = new Parser(tokenise(source));
  try {
    return parser.formula();
  } catch (e) {
    if (e instanceof SyntaxError) return parser.atEnd() ? new Unfinished(e.message) : e;
    throw e;
  }
}

/** Order does not matter: arguments are sorted. */
const SORTED = new Set(['LAND', 'LOR', 'BUNION', 'BINTER', 'PLUS', 'MUL', 'EQUAL', 'LEQV', 'SETEXT']);
const FLIPPED: Record<string, string> = { GT: 'LT', GE: 'LE' };
const NEGATED: Record<string, string> = { NOTEQUAL: 'EQUAL', NOTIN: 'IN', NOTSUBSETEQ: 'SUBSETEQ', NOTSUBSET: 'SUBSET' };

/** One text for all spellings of a formula: bound names, `a > b` / `b < a`, `a ≠ b` / `¬ a = b` and the order of ∧ ∨ = ⇔ ∪ ∩ + ∗ do not count. */
export function canonical(t: Term, names: ReadonlyMap<string, string> = new Map()): string {
  const { op, args } = t;
  if (op === 'IDENT') return names.get(t.name!) ?? t.name!;
  if (op === 'INTLIT') return String(Number(t.name));
  const negated = own(NEGATED, op);
  if (negated) return `NOT(${canonical({ op: negated, args }, names)})`;
  const flipped = own(FLIPPED, op);
  if (flipped) return canonical({ op: flipped, args: [args[1], args[0]] }, names);
  if (isAction(t)) return `${op}(${t.vars!.map((v, i) => `${v}:${args[i] ? canonical(args[i], names) : ''}`).join(',')})`;
  const inner = t.vars ? new Map([...names, ...t.vars.map((v, i) => [v, `$${names.size + i}`] as const)]) : names;
  const flat = FLAT.has(op) ? args.flatMap((a): Term[] => (a.op === op ? a.args : [a])) : args;
  if (flat.length > args.length) return canonical({ op, args: flat }, names);
  const parts = args.map((a) => canonical(a, inner));
  if (SORTED.has(op)) parts.sort();
  return `${op}${t.vars ? t.vars.length : ''}(${parts.join(',')})`;
}
