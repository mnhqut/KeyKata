import type { Attempt, SkillItem } from '../../core/types';
import { BOOST_MAX, BOOST_MIN } from '../../core/weakness';
import { identifyEarAnswer } from './catalog';
import type { EarState } from './model';

/** Recent attempts kept per item so fixed confusions decay naturally. */
const RECENT_PER_ITEM = 20;
const CONFUSION_STEP = 0.6;
const ERROR_STEP = 0.5;
const CLEAN_DECAY = 0.1;

/**
 * Reconstructs wrong guesses from an attempt's keystroke log:
 * captures both Enter-submitted wrong guesses and Backspace-retracted guesses.
 */
export function extractWrongGuesses(keystrokes: Attempt['keystrokes']): string[] {
  const guesses: string[] = [];
  let buf = '';
  let backspacing = false;

  for (const { key } of keystrokes) {
    if (key === 'Enter') {
      const trimmed = buf.trim();
      if (trimmed) guesses.push(trimmed);
      buf = '';
      backspacing = false;
    } else if (key === 'Backspace') {
      if (!backspacing) {
        const trimmed = buf.trim();
        if (trimmed) guesses.push(trimmed);
        backspacing = true;
      }
      buf = buf.slice(0, -1);
    } else if (key === ' ' && buf.length === 0) {
      // Replay shortcut on empty buffer.
      continue;
    } else if (key.length === 1) {
      buf += key;
      backspacing = false;
    }
  }
  return guesses;
}

const clamp = (v: number) => Math.min(BOOST_MAX, Math.max(BOOST_MIN, v));

/**
 * Ear-training weakness weighting:
 * - Items with errors or revealed answers get boosted.
 * - Confused pairs (e.g. hearing m6 and typing M6) boost BOTH the target and the confused item.
 * - Clean, unassisted attempts gradually lower an item's weight toward BOOST_MIN.
 */
export function earWeakness(attempts: Attempt[], items: SkillItem<EarState>[]): Map<string, number> {
  const boost = new Map<string, number>();
  if (attempts.length === 0) return boost;

  const itemById = new Map(items.map((it) => [it.id, it]));
  const recentByItem = new Map<string, Attempt[]>();

  for (const attempt of [...attempts].sort((a, b) => a.tDone - b.tDone)) {
    if (!itemById.has(attempt.itemId)) continue;
    const list = recentByItem.get(attempt.itemId) ?? [];
    list.push(attempt);
    if (list.length > RECENT_PER_ITEM) list.shift();
    recentByItem.set(attempt.itemId, list);
  }

  const add = (id: string, delta: number) => {
    boost.set(id, (boost.get(id) ?? 1) + delta);
  };

  for (const [id, list] of recentByItem) {
    const item = itemById.get(id)!;
    const kind = item.setup.kind;
    let cleanStreak = 0;
    let misses = 0;

    for (const attempt of list) {
      const missed = attempt.errors > 0 || attempt.answerVisible;
      if (missed) {
        misses++;
        cleanStreak = 0;
      } else {
        cleanStreak++;
      }

      // Check for confusion pairs in this attempt's wrong guesses.
      const seenConfused = new Set<string>();
      for (const guess of extractWrongGuesses(attempt.keystrokes)) {
        const match = identifyEarAnswer(kind, guess);
        if (match && match.id !== id && !seenConfused.has(match.id)) {
          seenConfused.add(match.id);
          add(id, CONFUSION_STEP);
          add(match.id, CONFUSION_STEP);
        }
      }
    }

    const missRate = misses / list.length;
    if (missRate > 0) {
      add(id, missRate * ERROR_STEP * 2);
    } else if (cleanStreak > 0) {
      add(id, -Math.min(0.5, cleanStreak * CLEAN_DECAY));
    }
  }

  for (const [id, score] of boost) {
    boost.set(id, clamp(score));
  }
  return boost;
}
