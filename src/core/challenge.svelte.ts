import { mulberry32 } from './generator';
import type { ChallengeConfig, ChallengeOutcome } from './challenge';

export const challengeStore = $state<{
  config: ChallengeConfig | null;
  roundIndex: number;
  results: ChallengeOutcome[];
  startedAt: number | null;
  finishedAt: number | null;
}>({
  config: null,
  roundIndex: 0,
  results: [],
  startedAt: null,
  finishedAt: null,
});

export function isChallengeActiveFor(skillId: string): boolean {
  return challengeStore.config !== null && challengeStore.config.skill === skillId;
}

export function isChallengeFinished(): boolean {
  return challengeStore.config !== null && challengeStore.results.length >= challengeStore.config.n;
}

export function startChallenge(cfg: ChallengeConfig): void {
  challengeStore.config = { ...cfg };
  challengeStore.roundIndex = 0;
  challengeStore.results = [];
  challengeStore.startedAt = null;
  challengeStore.finishedAt = null;
}

export function restartChallenge(): void {
  if (!challengeStore.config) return;
  startChallenge(challengeStore.config);
}

export function exitChallenge(): void {
  challengeStore.config = null;
  challengeStore.roundIndex = 0;
  challengeStore.results = [];
  challengeStore.startedAt = null;
  challengeStore.finishedAt = null;
}

/**
 * Returns a deterministic RNG for the next round if a challenge is active for `skillId`,
 * otherwise falls back to `Math.random`.
 */
export function nextRoundRng(skillId: string): () => number {
  const cfg = challengeStore.config;
  if (!cfg || cfg.skill !== skillId) return Math.random;
  if (challengeStore.startedAt === null) {
    challengeStore.startedAt = Date.now();
  }
  const idx = challengeStore.roundIndex;
  challengeStore.roundIndex = idx + 1;
  return mulberry32((cfg.seed + idx * 7919) >>> 0);
}

/** Records one round outcome if a challenge is active for `skillId`. */
export function recordChallengeOutcome(skillId: string, correct: boolean): void {
  const cfg = challengeStore.config;
  if (!cfg || cfg.skill !== skillId) return;
  if (challengeStore.results.length >= cfg.n) return;
  if (challengeStore.startedAt === null) {
    challengeStore.startedAt = Date.now();
  }
  challengeStore.results = [...challengeStore.results, correct ? 'ok' : 'wrong'];
  if (challengeStore.results.length >= cfg.n) {
    challengeStore.finishedAt = Date.now();
  }
}
