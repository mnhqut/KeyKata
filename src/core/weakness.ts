import type { Attempt } from './types';

/** Recent samples kept per bigram: old habits should stop counting once fixed. */
export const RECENT_SAMPLES = 20;
/** Fewer samples than this and a bigram counts as average (no evidence either way). */
export const MIN_SAMPLES = 3;
export const BOOST_MIN = 0.5;
export const BOOST_MAX = 3;

/**
 * Time from the previous correct character to each next correct one, keyed by the bigram it completes.
 * Wrong keys in between are not skipped from the clock: a slip makes that bigram slow, which is the point.
 */
export function bigramTimes(target: string, keystrokes: Attempt['keystrokes']): [string, number][] {
  const chars = [...target];
  const out: [string, number][] = [];
  let pos = 0;
  let last: number | null = null;
  for (const { key, t } of keystrokes) {
    if (pos >= chars.length) break;
    if (key !== chars[pos]) continue;
    if (pos > 0 && last !== null) out.push([chars[pos - 1] + chars[pos], t - last]);
    last = t;
    pos++;
  }
  return out;
}

function bigrams(text: string): string[] {
  const chars = [...text];
  return chars.slice(1).map((c, i) => chars[i] + c);
}

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Bigram → mean time over its recent samples, divided by the median bigram's (1 = typical, 2 = twice as slow). */
export function bigramSlowness(attempts: Attempt[], textOf: (a: Attempt) => string | null): Map<string, number> {
  const samples = new Map<string, number[]>();
  for (const a of [...attempts].sort((x, y) => x.tDone - y.tDone)) {
    const text = textOf(a);
    if (text === null) continue;
    for (const [bigram, ms] of bigramTimes(text, a.keystrokes)) {
      const list = samples.get(bigram) ?? [];
      list.push(ms);
      if (list.length > RECENT_SAMPLES) list.shift();
      samples.set(bigram, list);
    }
  }
  const means = new Map([...samples].filter(([, xs]) => xs.length >= MIN_SAMPLES).map(([b, xs]) => [b, mean(xs)]));
  if (means.size === 0) return new Map();
  const typical = median([...means.values()]);
  return new Map([...means].map(([b, m]) => [b, m / typical]));
}

/** Item → weight multiplier: mean slowness of its bigrams, squared so a slow item stands out, clamped. */
export function weaknessBoost(items: { id: string; text: string }[], slowness: Map<string, number>): Map<string, number> {
  const boost = new Map<string, number>();
  if (slowness.size === 0) return boost;
  for (const { id, text } of items) {
    const scores = bigrams(text).map((b) => slowness.get(b) ?? 1);
    if (scores.length === 0) continue;
    boost.set(id, Math.min(BOOST_MAX, Math.max(BOOST_MIN, mean(scores) ** 2)));
  }
  return boost;
}
