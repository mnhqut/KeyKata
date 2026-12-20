import type { SkillModule } from '../../core/types';
import {
  applyTheory,
  isTheoryError,
  matchesTheory,
  prepareTheory,
  theorySetupSchema,
  type TheoryState,
} from './model';
import PianoView from './PianoView.svelte';

/** Chords and note reading. Text answer = the spelling (revealed by Tab, highlighted by the demo); input = piano keys. */
export const theory: SkillModule<TheoryState> = {
  id: 'theory',
  title: 'Music theory',
  answerKind: 'text',
  setupSchema: theorySetupSchema,
  prepare: prepareTheory,
  apply: applyTheory,
  matches: matchesTheory,
  isError: isTheoryError,
  demoStepMs: 150,
  View: PianoView,
};
