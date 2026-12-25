import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { Answer } from '../../core/types';
import { graphSchema, type Arc, type Graph } from './graph';
import { canonical, lacksSpaces, signature } from './term';

export interface RewriteState {
  module: string;
  term: string;
  /** steps: type each term down to the result. result: type only the result. rule: name the first equation used. */
  kind: 'steps' | 'result' | 'rule';
  /** Only for `steps`: every order of rewriting, not just Maude's. */
  graph: Graph | null;
  answer: string;
  source: string;
  path: Arc[];
}

export const rewriteSetupSchema = z
  .object({
    module: z.string(),
    term: z.string(),
    kind: z.enum(['steps', 'result', 'rule']),
    graph: graphSchema.nullable().default(null),
  })
  .refine((s) => (s.kind === 'steps') === (s.graph !== null), 'steps needs a graph, other kinds have none')
  .transform((setup): RewriteState => ({ ...setup, answer: '', source: '', path: [] }));

export const prepareRewrite = (setup: RewriteState, answer: Answer): RewriteState =>
  answer.kind === 'text' ? { ...setup, answer: answer.text } : setup;

const rewriteAt = (state: RewriteState): number => state.path.at(-1)?.to ?? 0;

export function isRewritten(state: RewriteState): boolean {
  if (state.graph) return state.graph.arcs[rewriteAt(state)].length === 0;
  if (state.kind === 'rule') return state.source.replace(/[[\]\s]/g, '') === state.answer;
  const sig = signature(state.module);
  return canonical(sig, state.source) === canonical(sig, state.answer);
}

export function applyRewrite(state: RewriteState, input: KeyInput): RewriteState {
  if (input.text === null)
    return input.chord.code === 'Backspace' ? { ...state, source: state.source.slice(0, -1) } : state;
  if (/\s/.test(input.text) && (!state.source || state.source.endsWith(' '))) return state;
  const source = state.source + (input.text === '\n' ? ' ' : input.text);
  if (state.graph) {
    const { graph } = state;
    const sig = signature(state.module);
    const typed = canonical(sig, source);
    const arc = typed && graph.arcs[rewriteAt(state)].find((a) => canonical(sig, graph.states[a.to]) === typed);
    if (arc) return { ...state, source: '', path: [...state.path, arc] };
  }
  return { ...state, source };
}

/** What to tell the user about a typed term that is not accepted yet. */
export function rewriteNote(state: RewriteState): string | null {
  if (!state.source || isRewritten(state)) return null;
  const { graph, source } = state;
  if (state.kind === 'rule') {
    const label = source.replace(/[[\]\s]/g, '');
    return state.module.includes(`eq [${label}] :`) ? `[${label}] is not the first equation used.` : null;
  }
  const sig = signature(state.module);
  const targets = graph ? graph.arcs[rewriteAt(state)].map((a) => graph.states[a.to]) : [state.answer];
  if (targets.some((t) => lacksSpaces(sig, source, t))) return 'Right term, but Maude needs spaces around operators.';
  if (!graph) return null;
  const typed = canonical(sig, source);
  if (typed === null) return null;
  if (typed === canonical(sig, graph.states[rewriteAt(state)])) return null;
  return graph.states.some((s) => canonical(sig, s) === typed) ? 'Not one step away from the last term.' : null;
}
