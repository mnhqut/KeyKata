import type { SkillModule } from '../../core/types';
import {
  applyManipulation,
  isManipulationError,
  matchesManipulation,
  manipulationSetupSchema,
  type ManipulationModuleState,
} from './model';
import ManipulationView from './ManipulationView.svelte';

/** Manipulation & Bad-Faith Defense trainer: Spot the Tactics and Manipulation vs. Healthy Boundary. */
export const manipulation: SkillModule<ManipulationModuleState> = {
  id: 'manipulation',
  title: 'Manipulation Defense',
  answerKind: 'text',
  setupSchema: manipulationSetupSchema,
  apply: applyManipulation,
  matches: matchesManipulation,
  isError: isManipulationError,
  answerInView: true,
  demoStepMs: 1300,
  View: ManipulationView,
};
