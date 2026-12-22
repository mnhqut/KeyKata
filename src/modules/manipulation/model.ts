import { z } from 'zod';

export type ManipulationTopic = 'spot' | 'boundary';

export interface ManipulationModuleState {
  topic: ManipulationTopic;
}

export const manipulationSetupSchema: z.ZodType<ManipulationModuleState> = z.object({
  topic: z.enum(['spot', 'boundary']).default('spot'),
});

export function applyManipulation(state: ManipulationModuleState, _input: unknown): ManipulationModuleState {
  return state;
}

export function matchesManipulation(_state: ManipulationModuleState, _target: string): boolean {
  return false;
}

export function isManipulationError(_input: unknown, _after: ManipulationModuleState): boolean {
  return false;
}
