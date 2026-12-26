import {
  DRINKS,
  FAMILIES,
  INGREDIENTS,
  INGREDIENT_ALIASES,
  ingredientNames,
  LINKS,
  type Drink,
  type Family,
  type Ingredient,
  type Link,
  type LinkLevel,
} from './catalog';

export type CocktailTopic = 'build' | 'swap' | 'family';
export type Rng = () => number;

/** How much the Build prompt gives away. `ratio` asks for the proportions after the ingredients. */
export type BuildLevel = 'family' | 'slots' | 'name' | 'ratio';
export type FamilyKind = 'slot' | 'sort' | 'list';

export interface BuildRound {
  kind: 'build';
  drink: Drink;
  level: BuildLevel;
}
/** From a drink and a change, name the result. */
export interface NameRound {
  kind: 'name';
  link: Link;
}
/** From two drinks, say what goes out and what comes in. */
export interface ChangeRound {
  kind: 'change';
  link: Link;
}
export interface SlotRound {
  kind: 'slot';
  drink: Drink;
  hidden: Ingredient;
}
export interface SortRound {
  kind: 'sort';
  drink: Drink;
  options: Family[];
}
export interface ListRound {
  kind: 'list';
  family: Family;
  /** How many members to name. */
  goal: number;
}
export type CocktailRound = BuildRound | NameRound | ChangeRound | SlotRound | SortRound | ListRound;

export const LIST_SECONDS = 60;

export function required(d: Drink): Ingredient[] {
  return d.ingredients.filter((i) => !i.optional);
}

/** Muddled fruit and its juice are the same ingredient to someone recalling a recipe. */
function sameForm(name: string): string {
  if (name === 'lime') return 'lime juice';
  if (name === 'lemon') return 'lemon juice';
  return name;
}

function isExact(i: Ingredient, given: string): boolean {
  return ingredientNames(i).some((n) => sameForm(n) === sameForm(given));
}

/** Bottles a bar would treat as stand-ins: accepted, but the feedback names the real one. */
const NEAR_GROUPS: readonly (readonly string[])[] = [
  INGREDIENTS.filter((n) => / rum$/.test(n)),
  ['bourbon', 'rye', 'tennessee whiskey'],
  ['scotch', 'islay scotch'],
  ['cognac', 'brandy'],
  ['vodka', 'citron vodka', 'vanilla vodka'],
  ['champagne', 'prosecco', 'sparkling wine'],
  ['triple sec', 'orange curaçao', 'grand marnier'],
  ['white crème de cacao', 'dark crème de cacao'],
  ['white crème de menthe', 'green crème de menthe'],
  ['dry sherry', 'cream sherry', 'amontillado sherry', 'palo cortado sherry'],
  ['sugar', 'demerara syrup', 'vanilla sugar'],
  ['ginger beer', 'ginger ale'],
  ['absinthe', 'pernod'],
  ['calvados', 'applejack'],
];

function isNear(i: Ingredient, given: string): boolean {
  return ingredientNames(i).some((n) => NEAR_GROUPS.some((g) => g.includes(n) && g.includes(given)));
}

export interface IngredientHit {
  ingredient: Ingredient;
  given: string;
  /** Accepted as a stand-in, not the exact bottle. */
  near: boolean;
}

export interface BuildEvaluation {
  correct: boolean;
  hits: IngredientHit[];
  missed: Ingredient[];
  extra: string[];
  /** The drink the answer actually describes, when it is another one. */
  otherDrink: Drink | null;
}

function matchIngredients(d: Drink, given: readonly string[]) {
  const open = [...d.ingredients];
  let left = [...given];
  const hits: IngredientHit[] = [];
  // Exact matches first, so a stand-in never takes the place of the real ingredient.
  for (const near of [false, true]) {
    left = left.filter((g) => {
      const at = open.findIndex((i) => (near ? isNear(i, g) : isExact(i, g)));
      if (at < 0) return true;
      hits.push({ ingredient: open[at], given: g, near });
      open.splice(at, 1);
      return false;
    });
  }
  return { hits, missed: open.filter((i) => !i.optional), extra: left };
}

/** Drinks made of exactly these ingredients (optional ones may be left out). */
export function drinksMadeOf(given: readonly string[]): Drink[] {
  return DRINKS.filter((d) => {
    const m = matchIngredients(d, given);
    return m.missed.length === 0 && m.extra.length === 0 && m.hits.every((h) => !h.near);
  });
}

export function evaluateBuild(drink: Drink, given: readonly string[]): BuildEvaluation {
  const { hits, missed, extra } = matchIngredients(drink, given);
  const correct = missed.length === 0 && extra.length === 0;
  const others = drinksMadeOf(given);
  // An exact recipe of another drink wins over a stand-in match of this one: Sidecar with gin is a White Lady.
  const otherDrink = others.length > 0 && !others.includes(drink) ? others[0] : null;
  return { correct: correct && !otherDrink, hits, missed, extra, otherDrink };
}

function parseRatio(text: string): number[] | null {
  const parts = text.trim().split(/[\s:,/-]+/).map(Number);
  return parts.length > 0 && parts.every((n) => Number.isFinite(n) && n > 0) ? parts : null;
}

/** Any scale is fine: 50:20:20 is 5:2:2. */
export function evaluateRatio(drink: Drink, text: string): boolean {
  const want = parseRatio(drink.ratio ?? '');
  const got = parseRatio(text);
  if (!want || !got || want.length !== got.length) return false;
  return want.every((w, i) => Math.abs(got[i] * want[0] - w * got[0]) < 1e-6 * w * got[0]);
}

function sameRecipe(a: Drink, b: Drink): boolean {
  if (a === b) return true;
  const ra = required(a);
  const open = [...required(b)];
  if (ra.length !== open.length) return false;
  return ra.every((i) => {
    const at = open.findIndex((j) => ingredientNames(i).some((n) => isExact(j, n)));
    if (at >= 0) open.splice(at, 1);
    return at >= 0;
  });
}

/** Twins such as John Collins and Gin Fizz have the same ingredients, so either name is right. */
export function evaluateName(round: NameRound, drinkId: string): boolean {
  const d = DRINKS.find((x) => x.id === drinkId);
  return d !== undefined && d !== round.link.from && sameRecipe(d, round.link.to);
}

function coversExactly(names: readonly string[], drink: Drink, given: readonly string[]): boolean {
  const open = names.map((n) => drink.ingredients.find((i) => i.name === n)!);
  if (open.length !== given.length) return false;
  return given.every((g) => {
    const at = open.findIndex((i) => isExact(i, g));
    if (at >= 0) open.splice(at, 1);
    return at >= 0;
  });
}

/** `given` holds the outgoing ingredients first, then the incoming ones. */
export function evaluateChange(round: ChangeRound, given: readonly string[]): boolean {
  const { from, to, remove, add } = round.link;
  return coversExactly(remove, from, given.slice(0, remove.length)) && coversExactly(add, to, given.slice(remove.length));
}

/** Any ingredient that completes a real drink of the family is right, not only the one that was hidden. */
export function evaluateSlot(round: SlotRound, given: string): { correct: boolean; made: Drink | null } {
  if (isExact(round.hidden, given)) return { correct: true, made: round.drink };
  const shown = required(round.drink)
    .filter((i) => i !== round.hidden)
    .map((i) => i.name);
  const made = drinksMadeOf([...shown, given]).find((d) => d.family === round.drink.family);
  if (made) return { correct: true, made };
  return { correct: isNear(round.hidden, given), made: isNear(round.hidden, given) ? round.drink : null };
}

export function familyMembers(family: string): Drink[] {
  return DRINKS.filter((d) => d.family === family).sort((a, b) => b.weight - a.weight);
}

// ─── Picking ────────────────────────────────────────────────────────────────

/** Same curve as the cuisine module: a weight-5 item is about 8× as likely as a weight-1 item, and misses raise it further. */
export function pickScore(weight: number, misses: number): number {
  return Math.pow(weight, 1.3) * (1 + misses * 1.5);
}

function pickWeighted<T>(items: readonly T[], score: (item: T) => number, rng: Rng): T {
  const scores = items.map(score);
  let r = rng() * scores.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= scores[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickDrink(pool: readonly Drink[], rng: Rng, weakness: ReadonlyMap<string, number>, avoidId?: string | null): Drink {
  const eligible = pool.length > 1 ? pool.filter((d) => d.id !== avoidId) : pool;
  return pickWeighted(eligible, (d) => pickScore(d.weight, weakness.get(d.id) ?? 0), rng);
}

export function generateBuildRound(
  pool: readonly Drink[],
  level: BuildLevel,
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId?: string | null,
): BuildRound {
  return { kind: 'build', drink: pickDrink(pool, rng, weakness, avoidId), level };
}

/** Links whose result is in `pool`, up to the chosen difficulty. */
export function linksFor(pool: readonly Drink[], maxLevel: LinkLevel): Link[] {
  const ids = new Set(pool.map((d) => d.id));
  return LINKS.filter((l) => l.level <= maxLevel && ids.has(l.to.id));
}

/**
 * `chainFrom` continues from the previous drink when it has another link.
 * `avoidIds` are recent drinks, so a chain does not bounce back and forth.
 */
export function generateSwapRound(
  links: readonly Link[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidIds: readonly string[] = [],
  chainFrom: string | null = null,
): NameRound | ChangeRound {
  const fresh = links.filter((l) => !avoidIds.includes(l.to.id));
  const chained = chainFrom ? fresh.filter((l) => l.from.id === chainFrom) : [];
  const pool = chained.length > 0 ? chained : fresh.length > 0 ? fresh : links;
  // Both ends count, so well-known pairs lead and an obscure drink rarely drags in a famous one.
  const link = pickWeighted(
    pool,
    (l) => pickScore(Math.sqrt(l.from.weight * l.to.weight), weakness.get(l.to.id) ?? 0),
    rng,
  );
  return { kind: rng() < 0.6 ? 'name' : 'change', link };
}

function generateSlotRound(drink: Drink, rng: Rng): SlotRound {
  const slots = required(drink);
  return { kind: 'slot', drink, hidden: slots[Math.floor(rng() * slots.length)] };
}

function generateSortRound(drink: Drink, rng: Rng): SortRound {
  const right = FAMILIES.find((f) => f.name === drink.family)!;
  const others = shuffle(
    FAMILIES.filter((f) => f !== right),
    rng,
  ).slice(0, 4);
  return { kind: 'sort', drink, options: shuffle([right, ...others], rng) };
}

export function generateFamilyRound(
  pool: readonly Drink[],
  kinds: readonly FamilyKind[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId?: string | null,
): SlotRound | SortRound | ListRound {
  const share: Record<FamilyKind, number> = { slot: 5, sort: 3, list: 1 };
  const kind = pickWeighted(kinds, (k) => share[k], rng);
  const drink = pickDrink(pool, rng, weakness, avoidId);
  if (kind === 'slot') return generateSlotRound(drink, rng);
  if (kind === 'sort') return generateSortRound(drink, rng);
  const family = FAMILIES.find((f) => f.name === drink.family)!;
  return { kind: 'list', family, goal: familyMembers(family.name).length >= 8 ? 5 : 3 };
}

// ─── Autocomplete ───────────────────────────────────────────────────────────

export interface Suggestion {
  /** Ingredient name or drink id. */
  value: string;
  label: string;
  /** The alias that matched, when the label alone would not explain the hit. */
  via?: string;
}

export function fold(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

interface Entry extends Suggestion {
  key: string;
}

const INGREDIENT_ENTRIES: Entry[] = [
  ...INGREDIENTS.map((n) => ({ value: n, label: n, key: fold(n) })),
  ...Object.entries(INGREDIENT_ALIASES).map(([alias, n]) => ({ value: n, label: n, via: alias, key: fold(alias) })),
];

const DRINK_ENTRIES: Entry[] = DRINKS.flatMap((d) => [
  { value: d.id, label: d.name, key: fold(d.name) },
  ...d.aliases.map((a) => ({ value: d.id, label: d.name, via: a, key: fold(a) })),
]);

/** Nothing before two letters, so the list cannot be browsed for the answer. */
export function suggest(what: 'ingredient' | 'drink', query: string, limit = 6): Suggestion[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const rank = (key: string) => (key === q ? 0 : key.startsWith(q) ? 1 : ` ${key}`.includes(` ${q}`) ? 2 : -1);
  const seen = new Set<string>();
  return (what === 'ingredient' ? INGREDIENT_ENTRIES : DRINK_ENTRIES)
    .map((e) => ({ e, r: rank(e.key) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.e.key.length - b.e.key.length)
    .filter((x) => !seen.has(x.e.value) && seen.add(x.e.value))
    .slice(0, limit)
    .map(({ e }) => (e.via ? { value: e.value, label: e.label, via: e.via } : { value: e.value, label: e.label }));
}
