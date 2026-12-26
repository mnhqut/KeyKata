import { z } from 'zod';
import cocktailsMod from './cocktails.yaml';
import swapsMod from './swaps.yaml';

const ROLES = ['spirit', 'wine', 'bitter', 'liqueur', 'citrus', 'juice', 'sweetener', 'bitters', 'mixer', 'rich', 'accent'] as const;
export type Role = (typeof ROLES)[number];

const ingredientSchema = z.object({
  name: z.string().min(1),
  role: z.enum(ROLES),
  /** Interchangeable choices the recipe itself allows ("bourbon or rye"); includes `name`. */
  accept: z.array(z.string().min(1)).min(2).optional(),
  optional: z.boolean().optional(),
  ml: z.number().positive().optional(),
  parts: z.number().positive().optional(),
  amount: z.string().min(1).optional(),
});
export type Ingredient = z.infer<typeof ingredientSchema>;

const drinkSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string().min(1)).default([]),
  family: z.string().min(1),
  tags: z.array(z.string().min(1)).min(1),
  weight: z.number().int().min(1).max(5),
  source: z.enum(['iba', 'wiki']),
  /** Whole-number proportions such as "5:2:2", in the order of `ratioOf`. */
  ratio: z.string().optional(),
  ratioOf: z.array(z.string()).optional(),
  ingredients: z.array(ingredientSchema).min(2),
  image: z.string().optional(),
  imagePage: z.string().optional(),
  imageCredit: z.string().optional(),
});
export type Drink = z.infer<typeof drinkSchema>;

const linkSchema = z.object({
  from: z.string(),
  to: z.string(),
  remove: z.array(z.string()),
  add: z.array(z.string()),
});

export const DRINKS: readonly Drink[] = z.object({ cocktails: z.array(drinkSchema).min(1) }).parse(cocktailsMod.data).cocktails;

const BY_ID = new Map(DRINKS.map((d) => [d.id, d]));

export function drinkById(id: string): Drink {
  const d = BY_ID.get(id);
  if (!d) throw new Error(`Unknown cocktail: ${id}`);
  return d;
}

/** Difficulty of a link: 1 = one swap, 2 = one ingredient added or dropped, 3 = two swaps. */
export type LinkLevel = 1 | 2 | 3;

export interface Link {
  from: Drink;
  to: Drink;
  remove: string[];
  add: string[];
  level: LinkLevel;
}

const swapsFile = z
  .object({ swap1: z.array(linkSchema), add1: z.array(linkSchema), swap2: z.array(linkSchema) })
  .parse(swapsMod.data);

/** Every link in both directions. */
export const LINKS: readonly Link[] = (
  [
    [swapsFile.swap1, 1],
    [swapsFile.add1, 2],
    [swapsFile.swap2, 3],
  ] as const
).flatMap(([rows, level]) =>
  rows.flatMap((r) => {
    const from = drinkById(r.from);
    const to = drinkById(r.to);
    return [
      { from, to, remove: r.remove, add: r.add, level },
      { from: to, to: from, remove: r.add, add: r.remove, level },
    ];
  }),
);

export interface Family {
  name: string;
  template: string;
}

export const FAMILIES: readonly Family[] = [
  { name: 'Old Fashioned', template: 'spirit + sugar + bitters' },
  { name: 'Martini & Manhattan', template: 'spirit + vermouth or similar wine (+ bitters or a little liqueur)' },
  { name: 'Negroni', template: 'spirit + red bitter + vermouth' },
  { name: 'Sour', template: 'spirit + citrus + sweetener (+ egg white or herb)' },
  { name: 'Daisy', template: 'spirit + citrus + liqueur' },
  { name: 'Collins & Fizz', template: 'spirit + citrus + sweetener + bubbles' },
  { name: 'Highball', template: 'spirit + long mixer (+ citrus)' },
  { name: 'Spritz & Sparkling', template: 'wine or beer + liqueur, juice or mixer' },
  { name: 'Duo', template: 'spirit + liqueur' },
  { name: 'Creamy & Coffee', template: 'spirit or liqueur + cream, egg or coffee' },
  { name: 'Tropical', template: 'rum (usually) + tropical fruit or spice + citrus + sweetener' },
  { name: 'Juicy', template: 'spirit + fruit juice (+ liqueur)' },
  { name: 'Savoury', template: 'spirit or beer + tomato or citrus + seasoning' },
];

export const BASE_TAGS: readonly string[] = ['Gin', 'Vodka', 'Whiskey', 'Rum & Cachaça', 'Brandy', 'Tequila & Mezcal'];
export const STYLE_TAGS: readonly string[] = ['IBA', '3 Ingredients or Fewer', 'Equal Parts', 'Sparkling', 'Egg', 'Zero Proof'];

export function ingredientNames(i: Ingredient): string[] {
  return i.accept ?? [i.name];
}

export const INGREDIENTS: readonly string[] = [...new Set(DRINKS.flatMap((d) => d.ingredients.flatMap(ingredientNames)))].sort();

/** What people type or read on the bottle → the name used in the recipes. */
export const INGREDIENT_ALIASES: Readonly<Record<string, string>> = {
  'simple syrup': 'sugar',
  'sugar syrup': 'sugar',
  gomme: 'sugar',
  cointreau: 'triple sec',
  'orange liqueur': 'triple sec',
  kahlua: 'coffee liqueur',
  baileys: 'irish cream',
  'red vermouth': 'sweet vermouth',
  'rosso vermouth': 'sweet vermouth',
  'fernet-branca': 'fernet',
  'aromatic bitters': 'angostura bitters',
  'cherry heering': 'cherry liqueur',
  chambord: 'raspberry liqueur',
  'st-germain': 'elderflower liqueur',
  coke: 'cola',
  'club soda': 'soda water',
  'sparkling water': 'soda water',
  tabasco: 'hot sauce',
  goslings: 'dark rum',
  'rye whiskey': 'rye',
  'bourbon whiskey': 'bourbon',
  'scotch whisky': 'scotch',
  'almond syrup': 'orgeat',
  'agave nectar': 'agave syrup',
  honey: 'honey syrup',
  'cream of coconut': 'coconut cream',
  oj: 'orange juice',
  'blackberry liqueur': 'crème de mûre',
  'blackcurrant liqueur': 'crème de cassis',
  'violet liqueur': 'crème de violette',
  dom: 'benedictine',
};

/** Same filter semantics as the cuisine module: ANY selected tag, or ALL of them. */
export function filterDrinks(selectedTags: readonly string[], matchAll = false): Drink[] {
  if (selectedTags.length === 0) return [...DRINKS];
  return DRINKS.filter((d) =>
    matchAll ? selectedTags.every((t) => d.tags.includes(t)) : selectedTags.some((t) => d.tags.includes(t)),
  );
}
