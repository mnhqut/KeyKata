import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { Answer } from '../../core/types';

export interface TypingState {
  target: string;
  typed: string;
  /** Last wrong character, shown until the right one is typed (errors block until fixed). */
  wrong: string | null;
}

export const typingSetupSchema = z
  .object({})
  .optional()
  .transform((): TypingState => ({ target: '', typed: '', wrong: null }));

export function prepareTyping(state: TypingState, answer: Answer): TypingState {
  return answer.kind === 'text' ? { ...state, target: answer.text } : state;
}

export function applyTyping(state: TypingState, input: KeyInput): TypingState {
  if (input.text === null || state.typed.length >= state.target.length) return state;
  if (input.text === state.target[state.typed.length]) return { ...state, typed: state.typed + input.text, wrong: null };
  return { ...state, wrong: input.text };
}

export const matchesTyping = (state: TypingState, target: string) => state.typed === target;

export const isTypingError = (input: KeyInput, after: TypingState) => input.text !== null && after.wrong !== null;
