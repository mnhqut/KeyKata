import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { CubeTopic } from './catalog';

export interface CubeModuleState {
  seed: number;
  topic: CubeTopic;
}

export const cubeSetupSchema = z
  .object({
    seed: z.number().int().default(1),
    topic: z.enum(['basics', 'triggers', 'f2l', 'pll']).default('basics'),
  })
  .transform((s): CubeModuleState => s);

export function applyCube(state: CubeModuleState, _input: KeyInput): CubeModuleState {
  return state;
}

export const matchesCube = (_state: CubeModuleState, _target: string) => false;
export const isCubeError = (_input: KeyInput, _after: CubeModuleState) => false;
