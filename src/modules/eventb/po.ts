import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { Answer } from '../../core/types';
import { isBackspace } from './input';

export interface PoState {
  model: string;
  /** The machine whose obligation fails. */
  machine: string;
  /** Names of all obligations of that machine. */
  obligations: string[];
  /** The obligation that fails, what it asks to prove, and a state where that is false. */
  failing: string;
  goal: string;
  counter: string;
  /** Why it fails, for when it is found. */
  why: string;
  source: string;
  /** The last wrong name. */
  missed: string | null;
  slip: boolean;
}

export const poSetupSchema = z
  .object({ model: z.string(), machine: z.string(), obligations: z.array(z.string()), goal: z.string(), counter: z.string(), why: z.string() })
  .transform((setup): PoState => ({ ...setup, failing: '', source: '', missed: null, slip: false }));

export const preparePo = (setup: PoState, answer: Answer): PoState => ({
  ...setup,
  failing: answer.kind === 'text' ? answer.text : '',
});

export const isNamed = (state: PoState): boolean => state.source === state.failing;

/** The name of an obligation that holds clears itself, so the learner can type the next one. Enter gives up on any other name. */
export function applyPo(state: PoState, input: KeyInput): PoState {
  if (isBackspace(input)) return { ...state, source: state.source.slice(0, -1), slip: state.source !== '' };
  const ends = input.text === null ? input.chord.code === 'Enter' : /\s/.test(input.text);
  const source = ends ? state.source : state.source + (input.text ?? '');
  if (source === '') return { ...state, slip: false };
  if (source !== state.failing && (ends || state.obligations.includes(source)))
    return { ...state, source: '', missed: source, slip: true };
  return { ...state, source, slip: false };
}

export function poNote(state: PoState): string | null {
  if (isNamed(state)) return `${state.goal} is false${state.counter && ` when ${state.counter}`}. ${state.why}`;
  if (state.missed === null) return null;
  return state.obligations.includes(state.missed)
    ? `Rodin proves ${state.missed}.`
    : `${state.machine} has no obligation called ${state.missed}.`;
}
