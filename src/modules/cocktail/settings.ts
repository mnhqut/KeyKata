import { z } from 'zod';

const KEY = 'keykata.cocktail.v1';

const settingsSchema = z.object({
  tags: z.array(z.string()).catch([]),
  matchAll: z.boolean().catch(false),
  buildLevel: z.enum(['family', 'slots', 'name', 'ratio']).catch('family'),
  swapLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]).catch(1),
  chain: z.boolean().catch(false),
  familyKind: z.enum(['mix', 'slot', 'sort', 'list']).catch('mix'),
});

export type CocktailSettings = z.infer<typeof settingsSchema>;

export function loadCocktailSettings(): CocktailSettings {
  try {
    return settingsSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    return settingsSchema.parse({});
  }
}

export function saveCocktailSettings(s: CocktailSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota / private mode
  }
}
