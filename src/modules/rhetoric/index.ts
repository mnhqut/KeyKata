import type { SkillModule } from '../../core/types';
import {
  applyRhetoric,
  isRhetoricError,
  matchesRhetoric,
  rhetoricSetupSchema,
  type RhetoricModuleState,
} from './model';
import RhetoricView from './RhetoricView.svelte';

/** Rhetoric trainer: Spot the Devices (multi-label + Demo) and Effective vs. Misfire. */
export const rhetoric: SkillModule<RhetoricModuleState> = {
  id: 'rhetoric',
  title: 'Rhetoric',
  answerKind: 'text',
  setupSchema: rhetoricSetupSchema,
  apply: applyRhetoric,
  matches: matchesRhetoric,
  isError: isRhetoricError,
  answerInView: true,
  demoStepMs: 1300,
  View: RhetoricView,
};
