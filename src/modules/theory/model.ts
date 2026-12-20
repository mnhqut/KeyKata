import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import type { Answer } from '../../core/types';
import { midiOfCode, midiPc, parseNote, pitchClass, type Clef } from './music';

export interface TheoryState {
  /** Chord prompt, e.g. "F♯m7"; empty for note reading. */
  symbol: string;
  /** Note reading: the staff the single target note is drawn on. */
  clef: Clef | null;
  /** Spelled tones, e.g. ["F♯", "A", "C♯", "E"] or, on a staff, ["F♯4"]. */
  target: string[];
  /** Correct keys played (MIDI), any octave and order. */
  played: number[];
  /** Last wrong key, shown until a target tone is played. */
  wrong: number | null;
  /** Key of the latest press: the view plays its sound. */
  last: number | null;
}

export const theorySetupSchema = z
  .object({ symbol: z.string().default(''), clef: z.enum(['treble', 'bass', 'alto']).optional() })
  .transform(({ symbol, clef }): TheoryState => ({
    symbol,
    clef: clef ?? null,
    target: [],
    played: [],
    wrong: null,
    last: null,
  }));

export function prepareTheory(state: TheoryState, answer: Answer): TheoryState {
  return answer.kind === 'text' ? { ...state, target: answer.text.split(' ') } : state;
}

/** The piano has no octave beyond C4–E5 nor spelling: a tone counts by pitch class. */
const targetPcs = (names: string[]) => names.map((n) => pitchClass(parseNote(n)));

/** Only piano keys count; the demo's text inputs carry no key code, so they leave the state alone. */
export function applyTheory(state: TheoryState, input: KeyInput): TheoryState {
  const midi = midiOfCode(input.chord.code);
  if (midi === null) return state;
  if (!targetPcs(state.target).includes(midiPc(midi))) return { ...state, wrong: midi, last: midi };
  const played = state.played.includes(midi) ? state.played : [...state.played, midi];
  return { ...state, played, wrong: null, last: midi };
}

export function isComplete(state: TheoryState): boolean {
  const played = new Set(state.played.map(midiPc));
  return state.target.length > 0 && targetPcs(state.target).every((pc) => played.has(pc));
}

export const matchesTheory = (state: TheoryState, target: string) => isComplete({ ...state, target: target.split(' ') });

export const isTheoryError = (input: KeyInput, after: TheoryState) =>
  midiOfCode(input.chord.code) !== null && after.wrong === midiOfCode(input.chord.code);
