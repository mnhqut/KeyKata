import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { Answer } from '../../core/types';
import { flush, typeLean } from './input';
import { sameLean } from './normalise';

export interface MorphState {
  source: string;
  before: string;
  /** Remaining goals after the tactic; empty when it closes the goal. */
  after: string[];
  /** Other spellings of the asked tactic. */
  accept: string[];
  /** Tactics that reach the same goals but are not what the hint asks for. */
  also: string[];
  /** The answer as Lean text; the pack stores it as keys to press. */
  answer: string;
}

export const morphSetupSchema = z
  .object({
    before: z.string(),
    after: z.array(z.string()),
    accept: z.array(z.string()).default([]),
    also: z.array(z.string()).default([]),
  })
  .transform((setup): MorphState => ({ source: '', ...setup, answer: '' }));

export const prepareMorph = (setup: MorphState, answer: Answer): MorphState =>
  answer.kind === 'text' ? { ...setup, answer: flush([...answer.text].reduce(typeLean, '')) } : setup;

export function applyMorph(state: MorphState, input: KeyInput): MorphState {
  if (input.text !== null) return { ...state, source: typeLean(state.source, input.text) };
  if (input.chord.code === 'Backspace' && input.chord.mods.length === 0)
    return { ...state, source: state.source.slice(0, -1) };
  return state;
}

export const isSolved = (state: MorphState) => [state.answer, ...state.accept].some((a) => sameLean(state.source, a));

export const isOtherRoute = (state: MorphState) => state.also.some((a) => sameLean(state.source, a));

export interface Goal {
  /** Goal name Lean gives when a tactic makes several (`case left`). */
  tag: string | null;
  hypotheses: { name: string; type: string }[];
  target: string;
}

/** Reads a goal as Lean prints it, with grouped names (`P Q : Prop`) split so that goals can be compared. */
export function parseGoal(text: string): Goal {
  const goal: Goal = { tag: null, hypotheses: [], target: '' };
  for (const line of text.split('\n')) {
    const colon = line.indexOf(' : ');
    if (line.startsWith('⊢ ')) goal.target = line.slice(2);
    else if (line.startsWith('case ')) goal.tag = line.slice(5);
    else if (colon > 0 && !line.startsWith(' '))
      for (const name of line.slice(0, colon).split(' ')) goal.hypotheses.push({ name, type: line.slice(colon + 3) });
    else throw new Error(`Unexpected line in Lean goal: ${JSON.stringify(line)}`);
  }
  return goal;
}

export interface GoalLine {
  names: string;
  type: string;
  changed: boolean;
}

/** Hypotheses for display, regrouped by type; `changed` marks those that `other` does not have. */
export function hypothesisLines(goal: Goal, other: Goal): GoalLine[] {
  const lines: GoalLine[] = [];
  for (const h of goal.hypotheses) {
    const changed = !other.hypotheses.some((o) => o.name === h.name && o.type === h.type);
    const last = lines.at(-1);
    if (last && last.type === h.type && last.changed === changed) last.names += ` ${h.name}`;
    else lines.push({ names: h.name, type: h.type, changed });
  }
  return lines;
}
