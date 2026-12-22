export interface ChallengeConfig {
  skill: string;
  seed: number;
  /** Number of rounds in the challenge (typically 5, 10, or 20). */
  n: number;
  /** Optional filter tags (e.g. Cuisine tags or Fallacy categories). */
  tags?: string[];
  /** Optional mode override (e.g. 'practice'). */
  mode?: 'practice' | 'demo';
}

export type ChallengeOutcome = 'ok' | 'wrong';

/** Parses `#skill=...&seed=...&n=...` (or `?skill=...&seed=...`) into a ChallengeConfig, or null if not a challenge URL. */
export function parseChallengeUrl(hash: string, search = ''): ChallengeConfig | null {
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const rawSearch = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(rawHash.includes('=') ? rawHash : rawSearch);

  const skill = params.get('skill');
  const seedRaw = params.get('seed');
  if (!skill || !seedRaw) return null;

  const seed = Number.parseInt(seedRaw, 10);
  if (!Number.isFinite(seed) || seed < 0) return null;

  const nRaw = Number.parseInt(params.get('n') ?? '10', 10);
  const n = Number.isFinite(nRaw) ? Math.min(50, Math.max(1, nRaw)) : 10;

  const tagsRaw = params.get('tags');
  const tags = tagsRaw
    ? tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : undefined;

  const modeRaw = params.get('mode');
  const mode = modeRaw === 'demo' || modeRaw === 'practice' ? modeRaw : undefined;

  return {
    skill,
    seed,
    n,
    ...(tags && tags.length > 0 ? { tags } : {}),
    ...(mode ? { mode } : {}),
  };
}

/** Builds a clean `#skill=...&seed=...&n=...` hash fragment for a Classroom Challenge. */
export function buildChallengeHash(cfg: ChallengeConfig): string {
  const params = new URLSearchParams();
  params.set('skill', cfg.skill);
  params.set('seed', String(cfg.seed));
  params.set('n', String(cfg.n));
  if (cfg.tags && cfg.tags.length > 0) params.set('tags', cfg.tags.join(','));
  if (cfg.mode) params.set('mode', cfg.mode);
  return `#${params.toString()}`;
}

/** Generates a friendly 5-digit challenge seed (10000..99999). */
export function randomChallengeSeed(): number {
  return 10000 + Math.floor(Math.random() * 90000);
}

/** Formats a Wordle-style copyable challenge result summary. */
export function formatChallengeResult(params: {
  skillTitle: string;
  seed: number;
  results: readonly ChallengeOutcome[];
  durationMs: number;
}): string {
  const correct = params.results.filter((r) => r === 'ok').length;
  const total = params.results.length;
  const secs = (Math.max(0, params.durationMs) / 1000).toFixed(1);
  const grid = params.results.map((r) => (r === 'ok' ? '🟩' : '🟥')).join('');
  return `KeyKata 🏆 ${params.skillTitle} #${params.seed} · ${correct}/${total} · ${secs}s\n${grid}`;
}
