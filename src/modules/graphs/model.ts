import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { GraphTopic } from './engine';

export interface GraphModuleState {
  seed: number;
  topic: GraphTopic;
}

export const graphSetupSchema = z
  .object({
    seed: z.number().int().default(1),
    topic: z.enum(['dijkstra', 'mst']).default('dijkstra'),
  })
  .transform((s): GraphModuleState => s);

export function applyGraph(state: GraphModuleState, _input: KeyInput): GraphModuleState {
  return state;
}

export const matchesGraph = (_state: GraphModuleState, _target: string) => false;
export const isGraphError = (_input: KeyInput, _after: GraphModuleState) => false;
