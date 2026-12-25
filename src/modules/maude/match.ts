import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import { canonical, lacksSpaces, signature } from './term';

export type Matcher = Record<string, string>;

export interface MatchState {
  module: string;
  pattern: string;
  subject: string;
  /** Every way the pattern matches, as Maude lists them. */
  matchers: Matcher[];
  source: string;
  /** Indices into `matchers`, in the order the user typed them. */
  found: number[];
  /** The last wrong count. */
  missed: string | null;
  slip: boolean;
}

export const matchSetupSchema = z
  .object({
    module: z.string(),
    pattern: z.string(),
    subject: z.string(),
    matchers: z.array(z.record(z.string(), z.string())),
  })
  .transform((setup): MatchState => ({ ...setup, source: '', found: [], missed: null, slip: false }));

const isBackspace = (input: KeyInput) => input.text === null && input.chord.code === 'Backspace';

export const isCounted = (state: MatchState): boolean => state.source === String(state.matchers.length);

/** A wrong number clears itself, so the user can type the next one without Backspace. */
export function applyCount(state: MatchState, input: KeyInput): MatchState {
  if (isBackspace(input)) return { ...state, source: state.source.slice(0, -1), slip: false };
  if (input.text === null || !/^\d$/.test(input.text)) return { ...state, slip: false };
  const source = state.source + input.text;
  return String(state.matchers.length).startsWith(source)
    ? { ...state, source, slip: false }
    : { ...state, source: '', missed: source, slip: true };
}

export const isAllFound = (state: MatchState): boolean => state.found.length === state.matchers.length;

/** Reads `X <- a ; Y <- b c`; Maude's own output arrow `-->` also works. */
function parseSubstitution(source: string): Matcher | null {
  const matcher: Matcher = {};
  for (const part of source.split(';')) {
    const [, name, value] = /^\s*(\S+?)\s*(?:<-|-->)\s*(\S.*?)\s*$/.exec(part) ?? [];
    if (!name || name in matcher) return null;
    matcher[name] = value;
  }
  return matcher;
}

const agrees = (typed: Matcher, wanted: Matcher, same: (a: string, b: string) => boolean) =>
  Object.keys(typed).length === Object.keys(wanted).length &&
  Object.entries(wanted).every(([name, value]) => name in typed && same(typed[name], value));

function indexOfTyped(state: MatchState, source: string): number {
  const typed = parseSubstitution(source);
  if (!typed) return -1;
  const sig = signature(state.module);
  return state.matchers.findIndex((m) =>
    agrees(typed, m, (a, b) => {
      const key = canonical(sig, a);
      return key !== null && key === canonical(sig, b);
    }),
  );
}

export function applyMatch(state: MatchState, input: KeyInput): MatchState {
  if (isBackspace(input)) return { ...state, source: state.source.slice(0, -1), slip: true };
  if (input.text === null) return { ...state, slip: false };
  if (/\s/.test(input.text) && (!state.source || state.source.endsWith(' '))) return { ...state, slip: false };
  const source = state.source + (input.text === '\n' ? ' ' : input.text);
  const index = indexOfTyped(state, source);
  return index >= 0 && !state.found.includes(index)
    ? { ...state, source: '', found: [...state.found, index], slip: false }
    : { ...state, source, slip: false };
}

export function matchNote(state: MatchState): string | null {
  const index = indexOfTyped(state, state.source);
  if (index >= 0) return 'Already found.';
  const typed = parseSubstitution(state.source);
  if (!typed) return null;
  const sig = signature(state.module);
  return state.matchers.some((m) => agrees(typed, m, (a, b) => a === b || lacksSpaces(sig, a, b)))
    ? 'Right match, but Maude needs spaces around operators.'
    : null;
}

export const substitution = (matcher: Matcher): string =>
  Object.entries(matcher)
    .map(([name, value]) => `${name} <- ${value}`)
    .join(' ; ');
