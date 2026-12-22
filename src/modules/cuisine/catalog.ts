import { z } from 'zod';
import dishesMod from './dishes.yaml';

export const dishSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  cuisine: z.string().min(1),
  tags: z.array(z.string().min(1)).min(1),
  weight: z.number().int().min(1).max(5),
  ingredients: z.array(z.string().min(1)).min(3),
  impostors: z.array(z.string().min(1)).default([]),
  image: z.string(),
});

export type Dish = z.infer<typeof dishSchema>;

const dishesFileSchema = z.object({
  dishes: z.array(dishSchema).min(5),
});

const parsed = dishesFileSchema.parse(dishesMod.data);

export const DISHES: readonly Dish[] = parsed.dishes;

export const CUISINE_TAGS: readonly string[] = [
  'Italian',
  'Japanese',
  'Vietnamese',
  'Mexican',
  'French',
  'Indian',
  'Thai',
  'Chinese',
  'Mediterranean',
  'American',
  'Korean',
  'Spanish',
  'British',
  'German',
  'Latin American',
  'Southeast Asian',
  'Eastern European',
];

export const STYLE_TAGS: readonly string[] = [
  'Pasta',
  'Noodles',
  'Rice',
  'Soup',
  'Seafood',
  'Street Food',
  'Fast Food',
  'Spicy',
  'Vegetarian',
  'Dessert',
];

/** Global frequency of each ingredient across all 100 dishes (used to order Progressive Reveal clues). */
export const INGREDIENT_FREQ: ReadonlyMap<string, number> = (() => {
  const counts = new Map<string, number>();
  for (const d of DISHES) {
    for (const ing of d.ingredients) {
      counts.set(ing, (counts.get(ing) ?? 0) + 1);
    }
  }
  return counts;
})();

/**
 * Filters dishes by selected tags.
 * - When `selectedTags` is empty, returns all dishes.
 * - When `matchAll` is false (default), returns dishes matching ANY selected tag.
 * - When `matchAll` is true, returns dishes matching ALL selected tags.
 */
export function filterDishes(
  selectedTags: readonly string[],
  matchAll = false,
  source: readonly Dish[] = DISHES,
): Dish[] {
  if (selectedTags.length === 0) return [...source];
  const want = new Set(selectedTags);
  return source.filter((dish) => {
    const has = new Set(dish.tags);
    if (matchAll) {
      for (const t of want) {
        if (!has.has(t)) return false;
      }
      return true;
    }
    for (const t of want) {
      if (has.has(t)) return true;
    }
    return false;
  });
}
