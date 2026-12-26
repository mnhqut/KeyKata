import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { LinAlgTopic } from './settings';

export interface LinearAlgebraState {
  seed: number;
  topic: LinAlgTopic;
}

export const linearAlgebraSetupSchema = z
  .object({
    seed: z.number().int().default(1),
    topic: z.enum(['gaussian', 'simplex']).default('gaussian'),
  })
  .transform((s): LinearAlgebraState => s);

export function applyLinearAlgebra(state: LinearAlgebraState, _input: KeyInput): LinearAlgebraState {
  return state;
}

export const matchesLinearAlgebra = (_state: LinearAlgebraState, _target: string) => false;
export const isLinearAlgebraError = (_input: KeyInput, _after: LinearAlgebraState) => false;

export interface GaussianDraft {
  opKind: 'replace' | 'scale' | 'swap';
  rowI: number;
  rowJ: number;
  coefText: string;
  typedOp: string;
  inputMode: 'buttons' | 'type';
}

export interface SimplexDraft {
  enterCol: number;
  leaveRow: number;
  typed: string;
  inputMode: 'buttons' | 'type';
}
