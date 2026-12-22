import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';

export interface LinearAlgebraState {
  seed: number;
}

export const linearAlgebraSetupSchema = z
  .object({
    seed: z.number().int().default(1),
  })
  .transform((s): LinearAlgebraState => s);

export function applyLinearAlgebra(state: LinearAlgebraState, _input: KeyInput): LinearAlgebraState {
  return state;
}

export const matchesLinearAlgebra = (_state: LinearAlgebraState, _target: string) => false;
export const isLinearAlgebraError = (_input: KeyInput, _after: LinearAlgebraState) => false;
