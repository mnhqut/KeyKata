import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import { isBackspace } from './input';

export interface Arc {
  label: string;
  to: number;
}

export interface BreakState {
  model: string;
  /** Values of the variables in each state. State 0 is where INITIALISATION leads. */
  states: string[];
  /** Events that can run in each state, with their parameters: `enter`, `lend(b1,m2)`. */
  arcs: Arc[][];
  /** States that break an invariant, and the labels of the invariants. */
  broken: Record<string, string>;
  /** What is wrong with the model, for when it is broken. */
  why: string;
  source: string;
  path: Arc[];
  /** An event that was typed but cannot run here, or does not exist. */
  refused: { label: string; known: boolean } | null;
  slip: boolean;
}

/** Packs write the steps out of a state as `enter 1; lend(b1,m2) 2`. */
const readArcs = (line: string): Arc[] =>
  line === ''
    ? []
    : line.split('; ').map((step) => {
        const [label, to] = step.split(' ');
        return { label, to: Number(to) };
      });

export const breakSetupSchema = z
  .object({
    model: z.string(),
    graph: z.object({ states: z.array(z.string()), arcs: z.array(z.string()) }),
    broken: z.record(z.string(), z.string()),
    why: z.string(),
  })
  .transform(
    ({ graph, ...setup }): BreakState => ({
      ...setup,
      states: graph.states,
      arcs: graph.arcs.map(readArcs),
      source: '',
      path: [],
      refused: null,
      slip: false,
    }),
  );

export const stateAt = (state: BreakState): number => state.path.at(-1)?.to ?? 0;

/** Labels of the invariants that are false now, or null. */
export const brokenNow = (state: BreakState): string | null => state.broken[stateAt(state)] ?? null;

export const isBroken = (state: BreakState): boolean => brokenNow(state) !== null;

export const isStuck = (state: BreakState): boolean => !isBroken(state) && state.arcs[stateAt(state)].length === 0;

const eventName = (label: string) => label.split('(')[0];

export function applyBreak(state: BreakState, input: KeyInput): BreakState {
  if (isBackspace(input))
    return state.source
      ? { ...state, source: state.source.slice(0, -1), refused: null, slip: true }
      : { ...state, path: state.path.slice(0, -1), refused: null, slip: state.path.length > 0 };

  const isSpace = input.text === null ? input.chord.code === 'Enter' : /\s/.test(input.text);
  const open = state.source.includes('(') && !state.source.includes(')');
  if (isSpace && open) return { ...state, slip: false };
  const source = isSpace ? state.source : state.source + (input.text ?? '');
  if (!source) return { ...state, slip: false };
  const labels = new Set(state.arcs.flat().map((a) => a.label));
  if (!isSpace && !source.endsWith(')') && !labels.has(source)) return { ...state, source, refused: null, slip: false };
  const arc = state.arcs[stateAt(state)].find((a) => a.label === source);
  if (arc) return { ...state, source: '', path: [...state.path, arc], refused: null, slip: false };
  const known = [...labels].some((l) => eventName(l) === eventName(source));
  return { ...state, source: '', refused: { label: source, known }, slip: true };
}

export function breakNote(state: BreakState): string | null {
  if (isBroken(state)) return state.why;
  if (state.refused)
    return state.refused.known ? `The guards of ${state.refused.label} do not hold here.` : `No event is called ${state.refused.label}.`;
  return isStuck(state) ? 'No event can run any more. Backspace goes back one step.' : null;
}
