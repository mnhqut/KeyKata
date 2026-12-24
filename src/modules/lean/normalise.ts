import { flush } from './input';

const TOKEN = /[\p{L}_][\p{L}\p{N}_'!?✝]*|\d+|\?_|<->|<;>|->|<-|<=|>=|=>|:=|\/\\|\\\/|\S/gu;

/** ASCII and Unicode spellings that Lean reads the same way. */
const SYNONYMS: Record<string, string> = {
  '->': '→',
  '<-': '←',
  '<->': '↔',
  '/\\': '∧',
  '\\/': '∨',
  '<=': '≤',
  '>=': '≥',
  Nat: 'ℕ',
  Int: 'ℤ',
  λ: 'fun',
  '↦': '=>',
};

/** Tokens of a Lean text, whitespace dropped and spellings unified, so `rw[<-h]` = `rw [← h]`. */
export function normaliseLean(source: string): string[] {
  return (flush(source).match(TOKEN) ?? []).map((t) => (Object.hasOwn(SYNONYMS, t) ? SYNONYMS[t] : t));
}

export function sameLean(a: string, b: string): boolean {
  const x = normaliseLean(a);
  const y = normaliseLean(b);
  return x.length === y.length && x.every((t, i) => t === y[i]);
}
