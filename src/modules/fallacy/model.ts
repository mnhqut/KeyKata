import { z } from 'zod';

export type FallacyTopic = 'spot' | 'guard';

export interface FallacyModuleState {
  topic: FallacyTopic;
}

export const fallacySetupSchema: z.ZodType<FallacyModuleState> = z.object({
  topic: z.enum(['spot', 'guard']).default('spot'),
});

export function applyFallacy(state: FallacyModuleState, _input: unknown): FallacyModuleState {
  return state;
}

export function matchesFallacy(_state: FallacyModuleState, _target: string): boolean {
  return false;
}

export function isFallacyError(_input: unknown, _after: FallacyModuleState): boolean {
  return false;
}
