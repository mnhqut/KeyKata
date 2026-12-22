import type { SkillModule } from '../../core/types';
import CuisineView from './CuisineView.svelte';
import {
  applyCuisine,
  cuisineSetupSchema,
  isCuisineError,
  matchesCuisine,
  type CuisineModuleState,
} from './model';

/** World Cuisine & Ingredients trainer: Find the Dishes, Spot the Impostor, and Progressive Reveal. */
export const cuisine: SkillModule<CuisineModuleState> = {
  id: 'cuisine',
  title: 'World Cuisine',
  answerKind: 'text',
  setupSchema: cuisineSetupSchema,
  apply: applyCuisine,
  matches: matchesCuisine,
  isError: isCuisineError,
  answerInView: true,
  demoStepMs: 1400,
  View: CuisineView,
};
