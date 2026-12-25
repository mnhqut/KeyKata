import { z } from 'zod';
import type { Answer } from '../../core/types';
import { compare, sameFormula, type Scope } from './check.ts';
import { givenScopeSchema } from './states.ts';

export interface GoalState {
  model: string;
  machine: string;
  /** Name of the obligation whose goal is asked. */
  obligation: string;
  scope: Scope;
  target: string;
  source: string;
}

export const goalSetupSchema = z
  .object({ model: z.string(), machine: z.string(), obligation: z.string(), scope: givenScopeSchema })
  .transform((setup): GoalState => ({ ...setup, target: '', source: '' }));

export const prepareGoal = (setup: GoalState, answer: Answer): GoalState => ({
  ...setup,
  target: answer.kind === 'text' ? answer.text : '',
});

/** The goal has to be written as Rodin generates it: `n + 1 <= d`, not the equivalent `n < d`. */
export const isGoal = (state: GoalState): boolean => sameFormula(state.source, state.target);

export function goalNote(state: GoalState): string | null {
  if (isGoal(state)) return null;
  const { ok, note } = compare(state.scope, state.target, state.source);
  if (ok) return 'True in the same states, but not what Rodin writes: replace the variables and leave the rest as it is.';
  return note;
}
