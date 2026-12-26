import { z } from 'zod';
import type { CocktailTopic } from './engine';

export interface CocktailModuleState {
  topic: CocktailTopic;
}

export const cocktailSetupSchema: z.ZodType<CocktailModuleState> = z.object({
  topic: z.enum(['build', 'swap', 'family']),
});
