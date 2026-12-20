import type { SkillModule } from '../../core/types';
import EarView from './EarView.svelte';
import { applyEar, earSetupSchema, isEarError, matchesEar, prepareEar, type EarState } from './model';
import { earWeakness } from './weakness';

/** Ear training: hear an interval, chord quality, scale, or short melody and type the answer. */
export const ear: SkillModule<EarState> = {
  id: 'ear',
  title: 'Ear training',
  answerKind: 'text',
  setupSchema: earSetupSchema,
  prepare: prepareEar,
  apply: applyEar,
  matches: matchesEar,
  isError: isEarError,
  weakness: earWeakness,
  demoStepMs: 120,
  View: EarView,
};
