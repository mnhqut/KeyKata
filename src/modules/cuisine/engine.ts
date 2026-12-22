import { DISHES, INGREDIENT_FREQ, type Dish } from './catalog';

export type CuisineTopic = 'match' | 'impostor' | 'reveal';

export type Rng = () => number;

export interface MatchRound {
  kind: 'match';
  promptIngredients: string[];
  candidates: Dish[];
  /** IDs of candidates that contain ALL promptIngredients. */
  correctIds: string[];
}

export interface ImpostorRound {
  kind: 'impostor';
  dish: Dish;
  options: string[];
  /** Ingredients in `options` that do NOT belong in `dish`. */
  impostors: string[];
}

export interface RevealRound {
  kind: 'reveal';
  dish: Dish;
  /** Ingredients ordered from most generic -> most signature. */
  clues: string[];
  candidates: Dish[];
}

export type CuisineRound = MatchRound | ImpostorRound | RevealRound;

export interface MatchEvaluation {
  correct: boolean;
  missedIds: string[];
  extraIds: string[];
}

export interface ImpostorEvaluation {
  correct: boolean;
  missed: string[];
  falseAlarms: string[];
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickWeightedDish(
  pool: readonly Dish[],
  rng: Rng,
  weakness: ReadonlyMap<string, number>,
  avoidId?: string | null,
): Dish {
  const eligible = pool.length > 1 && avoidId ? pool.filter((d) => d.id !== avoidId) : pool;
  const weights = eligible.map((d) => {
    const misses = weakness.get(d.id) ?? 0;
    return Math.pow(d.weight, 1.3) * (1 + misses * 1.5);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < eligible.length; i++) {
    r -= weights[i];
    if (r <= 0) return eligible[i];
  }
  return eligible[eligible.length - 1];
}

export function dishHasAll(dish: Dish, ingredients: readonly string[]): boolean {
  const set = new Set(dish.ingredients);
  return ingredients.every((ing) => set.has(ing));
}

function sharedCount(a: readonly string[], b: readonly string[]): number {
  const set = new Set(a);
  let n = 0;
  for (const x of b) if (set.has(x)) n++;
  return n;
}

/**
 * Picks near-miss distractors: dishes that do NOT match all prompt ingredients,
 * preferring dishes that share some prompt ingredients or share the seed's cuisine.
 */
function pickDistractors(
  pool: readonly Dish[],
  excludeIds: ReadonlySet<string>,
  referenceIngredients: readonly string[],
  referenceCuisine: string,
  count: number,
  rng: Rng,
): Dish[] {
  const available = pool.filter((d) => !excludeIds.has(d.id));
  const scored = available.map((d) => {
    const overlap = sharedCount(d.ingredients, referenceIngredients);
    const sameCuisine = d.cuisine === referenceCuisine ? 1.5 : 0;
    const jitter = rng() * 1.25;
    return { dish: d, score: overlap * 2.2 + sameCuisine + jitter };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map((s) => s.dish);
}

/**
 * Mode 1: Find the Dishes (set intersection).
 * Lists 2–3 ingredients; user selects ALL candidate dishes (out of 5) containing every listed ingredient.
 */
export function generateMatchRound(
  pool: readonly Dish[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidSeedId?: string | null,
): MatchRound {
  const effectivePool = pool.length >= 5 ? pool : DISHES;
  const seed = pickWeightedDish(effectivePool, rng, weakness, avoidSeedId);

  // Try candidate ingredient subsets of size 2 or 3 from `seed` and pick one with 1..3 matches.
  const ings = seed.ingredients;
  interface SubsetCandidate {
    prompt: string[];
    matches: Dish[];
    score: number;
  }
  const subsets: SubsetCandidate[] = [];

  for (let i = 0; i < ings.length; i++) {
    for (let j = i + 1; j < ings.length; j++) {
      const pair = [ings[i], ings[j]];
      const matches = effectivePool.filter((d) => dishHasAll(d, pair));
      if (matches.length >= 1 && matches.length <= 4) {
        // Favor 2–3 matches slightly so multi-select shines, while still allowing crisp 1-match rounds.
        const multiBonus = matches.length === 2 ? 2.4 : matches.length === 3 ? 2.0 : matches.length === 1 ? 1.4 : 0.8;
        subsets.push({ prompt: pair, matches, score: multiBonus + rng() * 1.5 });
      }
      for (let k = j + 1; k < ings.length; k++) {
        const triple = [ings[i], ings[j], ings[k]];
        const m3 = effectivePool.filter((d) => dishHasAll(d, triple));
        if (m3.length >= 1 && m3.length <= 3) {
          const multiBonus = m3.length === 2 ? 2.2 : m3.length === 1 ? 1.7 : 1.5;
          subsets.push({ prompt: triple, matches: m3, score: multiBonus + rng() * 1.5 });
        }
      }
    }
  }

  let promptIngredients: string[];
  let allMatches: Dish[];
  if (subsets.length > 0) {
    subsets.sort((a, b) => b.score - a.score);
    const picked = subsets[0];
    promptIngredients = picked.prompt;
    allMatches = picked.matches;
  } else {
    promptIngredients = ings.slice(0, Math.min(3, ings.length));
    allMatches = effectivePool.filter((d) => dishHasAll(d, promptIngredients));
  }

  // Cap correct answers in the 5-card lineup at 3 (always include seed).
  const otherMatches = shuffle(
    allMatches.filter((d) => d.id !== seed.id),
    rng,
  );
  const chosenCorrect = [seed, ...otherMatches.slice(0, 2)];
  const excludeIds = new Set(allMatches.map((d) => d.id));
  const distractors = pickDistractors(
    effectivePool,
    excludeIds,
    promptIngredients,
    seed.cuisine,
    5 - chosenCorrect.length,
    rng,
  );

  // Fallback if filtered pool had almost all dishes matching
  if (chosenCorrect.length + distractors.length < 5) {
    const extraExclude = new Set([...excludeIds, ...distractors.map((d) => d.id)]);
    const globalExtra = pickDistractors(
      DISHES,
      extraExclude,
      promptIngredients,
      seed.cuisine,
      5 - chosenCorrect.length - distractors.length,
      rng,
    );
    distractors.push(...globalExtra);
  }

  const candidates = shuffle([...chosenCorrect, ...distractors], rng);
  const correctIds = candidates.filter((d) => dishHasAll(d, promptIngredients)).map((d) => d.id);

  return {
    kind: 'match',
    promptIngredients,
    candidates,
    correctIds,
  };
}

export function evaluateMatch(round: MatchRound, selectedIds: ReadonlySet<string>): MatchEvaluation {
  const correctSet = new Set(round.correctIds);
  const missedIds = round.correctIds.filter((id) => !selectedIds.has(id));
  const extraIds = [...selectedIds].filter((id) => !correctSet.has(id));
  return {
    correct: missedIds.length === 0 && extraIds.length === 0,
    missedIds,
    extraIds,
  };
}

/**
 * Mode 2: Spot the Impostor.
 * Shows 1 dish and 6 candidate ingredients where 1–2 do NOT belong in the dish.
 */
export function generateImpostorRound(
  pool: readonly Dish[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidSeedId?: string | null,
): ImpostorRound {
  const effectivePool = pool.length >= 1 ? pool : DISHES;
  const dish = pickWeightedDish(effectivePool, rng, weakness, avoidSeedId);
  const realSet = new Set(dish.ingredients);

  // Prefer curated misconception impostors, supplemented by same-cuisine ingredients if needed.
  const curated = shuffle(
    dish.impostors.filter((ing) => !realSet.has(ing)),
    rng,
  );
  const cuisineExtras = shuffle(
    [
      ...new Set(
        DISHES.filter((d) => d.cuisine === dish.cuisine && d.id !== dish.id)
          .flatMap((d) => d.ingredients)
          .filter((ing) => !realSet.has(ing) && !curated.includes(ing)),
      ),
    ],
    rng,
  );
  const impostorPool = [...curated, ...cuisineExtras];

  const desiredImpostors = dish.ingredients.length >= 5 && rng() < 0.55 ? 2 : 1;
  const impostors = impostorPool.slice(0, Math.min(desiredImpostors, impostorPool.length));
  const realCount = Math.min(6 - impostors.length, dish.ingredients.length);
  const pickedReal = shuffle(dish.ingredients, rng).slice(0, realCount);
  const options = shuffle([...pickedReal, ...impostors], rng);

  return {
    kind: 'impostor',
    dish,
    options,
    impostors,
  };
}

export function evaluateImpostor(
  round: ImpostorRound,
  selectedIngredients: ReadonlySet<string>,
): ImpostorEvaluation {
  const impSet = new Set(round.impostors);
  const missed = round.impostors.filter((ing) => !selectedIngredients.has(ing));
  const falseAlarms = [...selectedIngredients].filter((ing) => !impSet.has(ing));
  return {
    correct: missed.length === 0 && falseAlarms.length === 0,
    missed,
    falseAlarms,
  };
}

/**
 * Mode 3: Progressive Reveal.
 * Ingredients appear one by one from most generic -> most signature; user picks the dish (1–5) as early as possible.
 */
export function generateRevealRound(
  pool: readonly Dish[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidSeedId?: string | null,
): RevealRound {
  const effectivePool = pool.length >= 5 ? pool : DISHES;
  const dish = pickWeightedDish(effectivePool, rng, weakness, avoidSeedId);

  // Order clues from highest global frequency (generic) to lowest (signature).
  const clues = [...dish.ingredients].sort((a, b) => {
    const fa = INGREDIENT_FREQ.get(a) ?? 1;
    const fb = INGREDIENT_FREQ.get(b) ?? 1;
    return fb - fa;
  });

  const exclude = new Set([dish.id]);
  const distractors = pickDistractors(effectivePool, exclude, dish.ingredients, dish.cuisine, 4, rng);
  if (distractors.length < 4) {
    const ex2 = new Set([dish.id, ...distractors.map((d) => d.id)]);
    distractors.push(...pickDistractors(DISHES, ex2, dish.ingredients, dish.cuisine, 4 - distractors.length, rng));
  }

  return {
    kind: 'reveal',
    dish,
    clues,
    candidates: shuffle([dish, ...distractors], rng),
  };
}
