import type { SkillModule } from '../../core/types';
import FallacyView from './FallacyView.svelte';
import {
  applyFallacy,
  fallacySetupSchema,
  isFallacyError,
  matchesFallacy,
  type FallacyModuleState,
} from './model';

/** Logical Fallacy trainer: Spot the Fallacies (multi-label + Demo) and Guard Check (Fallacy vs. Valid). */
export const fallacy: SkillModule<FallacyModuleState> = {
  id: 'fallacy',
  title: 'Logical Fallacies',
  answerKind: 'text',
  setupSchema: fallacySetupSchema,
  apply: applyFallacy,
  matches: matchesFallacy,
  isError: isFallacyError,
  answerInView: true,
  demoStepMs: 1300,
  View: FallacyView,
};
