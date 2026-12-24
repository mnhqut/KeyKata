import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import { flush, typeLean } from './input';
import { canonical } from './term';

const answerSchema = z.object({
  lean: z.string(),
  /** Types of the bound variables in canonical order, as Lean infers them. */
  types: z.array(z.string()).default([]),
  /** Lean cannot infer the types here: the learner must write those that `lean` writes. */
  typed: z.boolean().default(false),
});
type SayAnswer = z.infer<typeof answerSchema>;

export interface SayState {
  source: string;
  english: string;
  /** What is already declared, as Lean binders. */
  given: string;
  /** Type of the answer when it is not a statement. */
  type: string | null;
  hint: string | null;
  /** Theorem with a hole ▢ that the answer fills. */
  frame: string | null;
  answers: SayAnswer[];
  /** Same meaning, but not the vocabulary the item practises. */
  also: SayAnswer[];
}

export const saySetupSchema = z
  .object({
    english: z.string(),
    given: z.string().default(''),
    type: z.string().nullable().default(null),
    hint: z.string().nullable().default(null),
    frame: z.string().nullable().default(null),
    answers: z.array(answerSchema).min(1),
    also: z.array(answerSchema).default([]),
  })
  .transform((setup): SayState => ({ source: '', ...setup }));

export function applySay(state: SayState, input: KeyInput): SayState {
  if (input.text !== null) return { ...state, source: typeLean(state.source, input.text) };
  if (input.chord.code === 'Backspace' && input.chord.mods.length === 0)
    return { ...state, source: state.source.slice(0, -1) };
  return state;
}

/** Same statement up to style (see term.ts), with no wrong or missing type on a bound variable. */
function says(source: string, answer: SayAnswer): boolean {
  const typed = canonical(flush(source));
  const target = canonical(answer.lean);
  if (!typed || !target || typed.key !== target.key) return false;
  return typed.types.every((type, i) =>
    type === null ? !answer.typed || target.types[i] === null : type === answer.types[i],
  );
}

export const isSaid = (state: SayState) => state.answers.some((a) => says(state.source, a));

export const isSaidOtherwise = (state: SayState) => state.also.some((a) => says(state.source, a));
