import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import { graphSchema, type Arc, type Graph } from './graph';

export interface ReachState {
  module: string;
  start: string;
  /** The search arrow: `=>!` wants a state no rule can change, `=>*` any state. */
  arrow: string;
  goal: string;
  graph: Graph;
  goals: number[];
  source: string;
  path: Arc[];
  /** A label that was typed but could not be used here. */
  refused: { label: string; known: boolean } | null;
  /** The last key was a mistake or undid something. */
  slip: boolean;
}

export const reachSetupSchema = z
  .object({
    module: z.string(),
    start: z.string(),
    arrow: z.enum(['=>*', '=>+', '=>!']),
    goal: z.string(),
    graph: graphSchema,
    goals: z.array(z.number()).min(1),
  })
  .transform((setup): ReachState => ({ ...setup, source: '', path: [], refused: null, slip: false }));

export const reachAt = (state: ReachState): number => state.path.at(-1)?.to ?? 0;

export const isReached = (state: ReachState): boolean => state.goals.includes(reachAt(state));

/** No rule applies, and this is not a goal: only undoing helps. */
export const isStuck = (state: ReachState): boolean =>
  !isReached(state) && state.graph.arcs[reachAt(state)].length === 0;

export const ruleLabels = (module: string): string[] => [
  ...new Set([...module.matchAll(/\bc?rl \[([^\]]+)\]/g)].map((m) => m[1])),
];

export function applyReach(state: ReachState, input: KeyInput): ReachState {
  if (input.text === null && input.chord.code === 'Backspace')
    return state.source
      ? { ...state, source: state.source.slice(0, -1), refused: null, slip: true }
      : { ...state, path: state.path.slice(0, -1), refused: null, slip: state.path.length > 0 };

  const ends = input.text === null ? input.chord.code === 'Enter' : /\s/.test(input.text);
  const source = ends ? state.source : state.source + (input.text ?? '');
  if (!source) return { ...state, slip: false };
  const known = ruleLabels(state.module).includes(source);
  if (!known && !ends) return { ...state, source, refused: null, slip: false };
  const arc = state.graph.arcs[reachAt(state)].find((a) => a.label === source);
  return arc
    ? { ...state, source: '', path: [...state.path, arc], refused: null, slip: false }
    : { ...state, source: '', refused: { label: source, known }, slip: true };
}
