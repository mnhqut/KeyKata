import { z } from 'zod';

export type RhetoricTopic = 'spot' | 'grade';

export interface RhetoricModuleState {
  topic: RhetoricTopic;
}

export const rhetoricSetupSchema: z.ZodType<RhetoricModuleState> = z.object({
  topic: z.enum(['spot', 'grade']).default('spot'),
});

export function applyRhetoric(state: RhetoricModuleState, _input: unknown): RhetoricModuleState {
  return state;
}

export function matchesRhetoric(_state: RhetoricModuleState, _target: string): boolean {
  return false;
}

export function isRhetoricError(_input: unknown, _after: RhetoricModuleState): boolean {
  return false;
}
