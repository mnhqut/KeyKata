import type { Attempt } from './types';

export interface ItemHistory {
  /** Consecutive clean attempts, most recent last. */
  cleanStreak: number;
  /** Best attemptCost: whole milliseconds, or per character for template items. */
  bestMs: number | null;
}

export type RevealLevel = 'visible' | 'delayed' | 'hidden';

/** Clean attempts needed to move one step down the reveal ladder. */
export const CLEAN_PER_LEVEL = 3;

export const attemptMs = (a: Attempt) => a.tDone - a.tShow;
/** Comparable cost: template attempts vary in length, so they are compared per character. */
export const attemptCost = (a: Attempt) => (a.text === undefined ? attemptMs(a) : attemptMs(a) / [...a.text].length);
export const isClean = (a: Attempt) => a.errors === 0 && a.preferred;

/** Folds one attempt into the history; returns true when it set a new personal best. */
export function recordAttempt(history: Map<string, ItemHistory>, a: Attempt): boolean {
  const h = history.get(a.itemId) ?? { cleanStreak: 0, bestMs: null };
  const ms = attemptCost(a);
  const newBest = h.bestMs !== null && ms < h.bestMs;
  history.set(a.itemId, {
    cleanStreak: isClean(a) ? h.cleanStreak + 1 : 0,
    bestMs: h.bestMs === null ? ms : Math.min(h.bestMs, ms),
  });
  return newBest;
}

export function buildHistory(attempts: Attempt[]): Map<string, ItemHistory> {
  const history = new Map<string, ItemHistory>();
  for (const a of [...attempts].sort((x, y) => x.tDone - y.tDone)) recordAttempt(history, a);
  return history;
}

/** Progressive reveal: visible → shown after a delay → hidden, as clean attempts accumulate; any slip resets it. */
export function revealLevel(h: ItemHistory | undefined): RevealLevel {
  const level = Math.floor((h?.cleanStreak ?? 0) / CLEAN_PER_LEVEL);
  return level === 0 ? 'visible' : level === 1 ? 'delayed' : 'hidden';
}

export interface SessionSummary {
  count: number;
  totalMs: number;
  cleanRate: number;
  slowest: Attempt[];
}

export function summarise(attempts: Attempt[], slowestN = 3): SessionSummary {
  return {
    count: attempts.length,
    totalMs: attempts.reduce((s, a) => s + attemptMs(a), 0),
    cleanRate: attempts.length ? attempts.filter(isClean).length / attempts.length : 0,
    slowest: [...attempts].sort((a, b) => attemptMs(b) - attemptMs(a)).slice(0, slowestN),
  };
}
