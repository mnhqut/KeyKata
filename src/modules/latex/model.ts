import { z } from 'zod';
import type { KeyInput } from '../../core/keyspec';
import { sameLatex } from './normalise';

export interface LatexState {
  source: string;
}

export const latexSetupSchema = z
  .object({ source: z.string().default('') })
  .default({ source: '' })
  .transform((setup): LatexState => setup);

export function applyLatex(state: LatexState, input: KeyInput): LatexState {
  if (input.text !== null) return { source: state.source + input.text };
  if (input.chord.code === 'Backspace' && input.chord.mods.length === 0) return { source: state.source.slice(0, -1) };
  return state;
}

export const matchesLatex = (state: LatexState, target: string) => sameLatex(state.source, target);
