import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { TreeTopic } from './engine';

export interface TreeModuleState {
  seed: number;
  topic: TreeTopic;
}

export const treeSetupSchema = z
  .object({
    seed: z.number().int().default(1),
    topic: z.enum(['avl', 'rb']).default('avl'),
  })
  .transform((s): TreeModuleState => s);

export function applyTree(state: TreeModuleState, _input: KeyInput): TreeModuleState {
  return state;
}

export const matchesTree = (_state: TreeModuleState, _target: string) => false;
export const isTreeError = (_input: KeyInput, _after: TreeModuleState) => false;
