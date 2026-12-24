import type { SkillModule } from '../../core/types';
import GoalMorphView from './GoalMorphView.svelte';
import { applyMorph, isSolved, morphSetupSchema, prepareMorph, type MorphState } from './model';
import { applySay, isSaid, saySetupSchema, type SayState } from './say';
import SayView from './SayView.svelte';

/** Goal Morph: see a Lean goal before and after, type the tactic that turns one into the other. */
export const goalMorph: SkillModule<MorphState> = {
  id: 'lean-goals',
  title: 'Goal Morph',
  answerKind: 'text',
  setupSchema: morphSetupSchema,
  prepare: prepareMorph,
  apply: applyMorph,
  matches: isSolved,
  demoStepMs: 150,
  View: GoalMorphView,
};

/** Say it in Lean: translate an English sentence into a Lean statement. */
export const sayInLean: SkillModule<SayState> = {
  id: 'lean-say',
  title: 'Say it in Lean',
  answerKind: 'text',
  setupSchema: saySetupSchema,
  apply: applySay,
  matches: isSaid,
  demoStepMs: 150,
  View: SayView,
};
