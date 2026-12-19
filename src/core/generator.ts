/** Deterministic PRNG: same seed → same exercise sequence (session replay). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Weighted {
  id: string;
  usefulness: number;
  template?: string;
}

export interface PoolOptions {
  /** Higher α concentrates sampling on the most useful items. */
  alpha: number;
  /** Only the N most useful items are eligible. */
  topN?: number;
  /** Per-item multiplier (weakness); missing ids count as 1. */
  boost?: Map<string, number>;
  /** Template items together get this share of the total weight, split by their own weights. */
  templateShare?: number;
}

/** Weights = usefulness^α × boost over the top-N pool. The spaced-repetition multiplier plugs in here later. */
export function buildWeights<T extends Weighted>(
  items: T[],
  { alpha, topN, boost, templateShare }: PoolOptions,
): Map<string, number> {
  const pool = [...items].sort((a, b) => b.usefulness - a.usefulness || a.id.localeCompare(b.id)).slice(0, topN ?? items.length);
  const weights = new Map(pool.map((item) => [item.id, Math.max(item.usefulness, 1) ** alpha * (boost?.get(item.id) ?? 1)]));
  if (templateShare === undefined) return weights;
  const isTemplate = new Set(pool.filter((i) => i.template !== undefined).map((i) => i.id));
  let templates = 0;
  let rest = 0;
  for (const [id, w] of weights) isTemplate.has(id) ? (templates += w) : (rest += w);
  if (templates === 0 || rest === 0) return weights;
  const scale = (templateShare / (1 - templateShare)) * (rest / templates);
  for (const id of isTemplate) weights.set(id, weights.get(id)! * scale);
  return weights;
}

export function pick(rand: () => number, weights: Map<string, number>): string {
  const total = [...weights.values()].reduce((s, w) => s + w, 0);
  let r = rand() * total;
  for (const [id, w] of weights) {
    r -= w;
    if (r < 0) return id;
  }
  return [...weights.keys()].at(-1)!;
}

/** Re-rolls instead of repeating the previous item; deterministic for a given seed. */
export function pickNext(rand: () => number, weights: Map<string, number>, previous: string | null): string {
  if (weights.size < 2) return pick(rand, weights);
  let id = pick(rand, weights);
  while (id === previous) id = pick(rand, weights);
  return id;
}

export function tier(usefulness: number): 'S' | 'A' | 'B' | 'C' | 'D' {
  if (usefulness >= 90) return 'S';
  if (usefulness >= 75) return 'A';
  if (usefulness >= 50) return 'B';
  if (usefulness >= 25) return 'C';
  return 'D';
}
