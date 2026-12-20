import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { Answer } from '../../core/types';
import { matchesEarAnswer, type EarKind } from './catalog';

export interface EarState {
  kind: EarKind;
  /** Semitone offsets per step relative to the root note. */
  steps: number[][];
  /** Seconds between consecutive steps. */
  stepSec: number;
  /** Canonical answer string (used to validate Enter submissions without revealing it). */
  target: string;
  /** User's current typed buffer. */
  typed: string;
  /** Last wrong submission (shown until the user types or replays). */
  wrong: string | null;
  /** Incremented when Space is pressed on an empty input to trigger audio replay. */
  replays: number;
}

export const earSetupSchema = z
  .object({
    kind: z.enum(['interval', 'chord', 'scale', 'melody']),
    steps: z.array(z.array(z.number())),
    stepSec: z.number().positive(),
  })
  .transform(({ kind, steps, stepSec }): EarState => ({
    kind,
    steps,
    stepSec,
    target: '',
    typed: '',
    wrong: null,
    replays: 0,
  }));

export function prepareEar(state: EarState, answer: Answer): EarState {
  return answer.kind === 'text' ? { ...state, target: answer.text } : state;
}

export function applyEar(state: EarState, input: KeyInput): EarState {
  // Space on an empty buffer replays the audio prompt instead of inserting a leading space.
  if (input.text === ' ' && state.typed.length === 0) {
    return { ...state, replays: state.replays + 1, wrong: null };
  }
  if (input.text !== null) {
    return { ...state, typed: state.typed + input.text, wrong: null };
  }
  if (input.chord.code === 'Backspace' && input.chord.mods.length === 0) {
    return { ...state, typed: state.typed.slice(0, -1), wrong: null };
  }
  if (input.chord.code === 'Enter' && input.chord.mods.length === 0) {
    const guess = state.typed.trim();
    if (!guess || matchesEarAnswer(state.kind, guess, state.target)) return state;
    return { ...state, typed: '', wrong: guess };
  }
  return state;
}

export const matchesEar = (state: EarState, target: string) => matchesEarAnswer(state.kind, state.typed, target);

export const isEarError = (input: KeyInput, after: EarState) =>
  (input.text === null && input.chord.code === 'Backspace') ||
  (input.text === null && input.chord.code === 'Enter' && after.wrong !== null);
