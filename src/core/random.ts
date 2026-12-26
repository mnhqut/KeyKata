export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Picks one item with probability proportional to its score. Uses exactly one draw, so seeded challenges stay reproducible. */
export function pickWeighted<T>(items: readonly T[], score: (item: T) => number, rng: Rng): T {
  const scores = items.map(score);
  let r = rng() * scores.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= scores[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}
