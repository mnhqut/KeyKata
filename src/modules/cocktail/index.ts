import type { SkillModule } from '../../core/types';
import CocktailView from './CocktailView.svelte';
import { cocktailSetupSchema, type CocktailModuleState } from './model';

/** Cocktail recipes from memory: Build the Drink, One Swap Away and Family Template. */
export const cocktail: SkillModule<CocktailModuleState> = {
  id: 'cocktail',
  title: 'Cocktails',
  answerKind: 'text',
  setupSchema: cocktailSetupSchema,
  // The view is a self-contained workspace: it takes its own input, so the shared text loop has nothing to judge.
  apply: (state) => state,
  matches: () => false,
  isError: () => false,
  answerInView: true,
  demoStepMs: 1400,
  View: CocktailView,
};
