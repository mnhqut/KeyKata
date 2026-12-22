import { z } from 'zod';
import type { CuisineTopic } from './engine';

export interface CuisineModuleState {
  topic: CuisineTopic;
}

export const cuisineSetupSchema: z.ZodType<CuisineModuleState> = z.object({
  topic: z.enum(['match', 'impostor', 'reveal']).default('match'),
});

export function applyCuisine(state: CuisineModuleState, _input: unknown): CuisineModuleState {
  return state;
}

export function matchesCuisine(_state: CuisineModuleState, _target: string): boolean {
  return false;
}

export function isCuisineError(_input: unknown, _after: CuisineModuleState): boolean {
  return false;
}
