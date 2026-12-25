import { z } from 'zod';
import type { Answer } from '../../core/types';
import { compare, kindOf, type Kind, type Scope, type Verdict } from './check.ts';
import { givenScopeSchema } from './states.ts';
import { parseFormula } from './term.ts';

export interface SayState {
  english: string;
  /** What is declared, one line each. */
  given: string[];
  scope: Scope;
  target: string;
  source: string;
}

export const saySetupSchema = z
  .object({ english: z.string(), given: z.array(z.string()), scope: givenScopeSchema })
  .transform((setup): SayState => ({ ...setup, target: '', source: '' }));

export const prepareSay = (setup: SayState, answer: Answer): SayState => ({
  ...setup,
  target: answer.kind === 'text' ? answer.text : '',
});

/** What sort of formula is asked for. */
export function wantedKind(state: SayState): Kind | null {
  const term = parseFormula(state.target);
  return term instanceof SyntaxError ? null : kindOf(term);
}

export const sayVerdict = (state: SayState): Verdict => compare(state.scope, state.target, state.source);

export const isSaid = (state: SayState): boolean => sayVerdict(state).ok;
