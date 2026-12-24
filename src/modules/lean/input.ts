/** Subset of the Lean VS Code extension's abbreviations: https://github.com/leanprover/vscode-lean4 (Apache-2.0). */
export const ABBREVIATIONS: Record<string, string> = {
  '->': '→', to: '→', r: '→', imp: '→', rightarrow: '→',
  '<-': '←', l: '←', leftarrow: '←', gets: '←',
  iff: '↔', lr: '↔', '<->': '↔', leftrightarrow: '↔',
  and: '∧', an: '∧', wedge: '∧',
  or: '∨', v: '∨', vee: '∨',
  not: '¬', neg: '¬', '!': '¬', lnot: '¬',
  all: '∀', forall: '∀',
  ex: '∃', exists: '∃',
  '<': '⟨', langle: '⟨',
  '>': '⟩', rangle: '⟩',
  le: '≤', leq: '≤', '<=': '≤',
  ge: '≥', geq: '≥', '>=': '≥',
  ne: '≠', neq: '≠',
  in: '∈', mem: '∈',
  notin: '∉', nin: '∉',
  sub: '⊆', ss: '⊆', subseteq: '⊆',
  un: '∪', union: '∪', cup: '∪',
  i: '∩', inter: '∩', cap: '∩',
  x: '×', times: '×',
  '|': '∣', dvd: '∣', mid: '∣',
  '.': '·', cdot: '·',
  o: '∘', circ: '∘', comp: '∘',
  N: 'ℕ', nat: 'ℕ', Nat: 'ℕ',
  Z: 'ℤ', int: 'ℤ', Int: 'ℤ',
  Q: 'ℚ', rat: 'ℚ', Rat: 'ℚ',
  R: 'ℝ', real: 'ℝ', Real: 'ℝ',
  a: 'α', alpha: 'α',
  b: 'β', beta: 'β',
  e: 'ε', epsilon: 'ε',
  de: 'δ', delta: 'δ',
  fun: 'λ', lam: 'λ', lambda: 'λ',
  mapsto: '↦',
  '1': '₁', '2': '₂',
  empty: '∅', emptyset: '∅',
  sum: '∑',
  sqrt: '√',
  '^c': 'ᶜ', compl: 'ᶜ',
};

const KEYS = Object.keys(ABBREVIATIONS);
const PENDING = /\\([^\s\\]*)$/;

const canExtend = (abbreviation: string) => KEYS.some((k) => k !== abbreviation && k.startsWith(abbreviation));

/** Replaces an abbreviation left at the end of the text (`⟨h\>` → `⟨h⟩`). */
export function flush(source: string): string {
  const pending = PENDING.exec(source);
  if (!pending || !Object.hasOwn(ABBREVIATIONS, pending[1])) return source;
  return source.slice(0, pending.index) + ABBREVIATIONS[pending[1]];
}

/** One typed character, as the Lean editor handles it: `\to` becomes → once no longer abbreviation can follow. */
export function typeLean(source: string, char: string): string {
  const pending = PENDING.exec(source);
  if (!pending) return source + char;
  const typed = pending[1] + char;
  if (KEYS.some((k) => k.startsWith(typed))) return canExtend(typed) ? source + char : flush(source + char);
  const flushed = flush(source);
  return flushed === source ? source + char : typeLean(flushed, char);
}

const SPELLINGS: Record<string, string[]> = {};
for (const [abbreviation, symbol] of Object.entries(ABBREVIATIONS)) (SPELLINGS[symbol] ??= []).push(abbreviation);

/** Keys to press for a Lean text: `⟨h, k⟩` → `\<h, k\>`. A space is added only if the next character extends every spelling. */
export function toKeystrokes(text: string): string {
  const chars = [...text];
  return chars
    .map((char, i) => {
      const spellings = SPELLINGS[char];
      if (!spellings) return char;
      const next = chars[i + 1];
      const free = spellings.find((s) => next === undefined || SPELLINGS[next] || !KEYS.some((k) => k.startsWith(s + next)));
      return free === undefined ? `\\${spellings[0]} ` : `\\${free}`;
    })
    .join('');
}
