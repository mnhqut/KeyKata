import type { FallacyFinding, FallacyPassage } from './catalog';
import { FALLACIES, FALLACY_BY_ID, type FallacyDef } from './taxonomy';

export type Rng = () => number;

export interface SpotRound {
  kind: 'spot';
  passage: FallacyPassage;
  /** 6 candidate fallacy choices (includes all actual fallacies in `passage.findings` + near-miss distractors). */
  options: FallacyDef[];
  /** Fallacy IDs actually committed in this passage (empty if valid). */
  correctIds: string[];
}

export interface GuardRound {
  kind: 'guard';
  passage: FallacyPassage;
  suspect: FallacyDef;
  isFallacy: boolean;
}

export type FallacyRound = SpotRound | GuardRound;

export interface SpotEvaluation {
  correct: boolean;
  missedIds: string[];
  extraIds: string[];
}

export interface TextSegment {
  text: string;
  finding?: FallacyFinding;
  findingIndex?: number;
}

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickWeightedPassage(
  pool: readonly FallacyPassage[],
  rng: Rng,
  weakness: ReadonlyMap<string, number>,
  avoidId?: string | null,
): FallacyPassage {
  const eligible = pool.length > 1 && avoidId ? pool.filter((p) => p.id !== avoidId) : pool;
  const weights = eligible.map((p) => {
    const base = p.findings.length >= 2 ? 1.35 : 1.0;
    const missBoost = p.findings.reduce((acc, f) => acc + (weakness.get(f.fallacy) ?? 0), 0);
    const idMiss = weakness.get(p.id) ?? 0;
    return base * (1 + missBoost * 0.8 + idMiss * 1.5);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < eligible.length; i++) {
    r -= weights[i];
    if (r <= 0) return eligible[i];
  }
  return eligible[eligible.length - 1];
}

/**
 * Generates a Spot the Fallacies round with 6 candidate fallacy options
 * (preferring same-category near-miss distractors so choices are genuinely educational).
 */
export function generateSpotRound(
  pool: readonly FallacyPassage[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId?: string | null,
): SpotRound {
  const passage = pickWeightedPassage(pool, rng, weakness, avoidId);
  const correctIds = passage.findings.map((f) => f.fallacy);
  const correctSet = new Set(correctIds);
  const presentDefs = correctIds
    .map((id) => FALLACY_BY_ID.get(id))
    .filter((d): d is FallacyDef => d !== undefined);
  const presentCats = new Set(presentDefs.map((d) => d.category));

  const remaining = FALLACIES.filter((f) => !correctSet.has(f.id));
  const sameCat = shuffle(
    remaining.filter((f) => presentCats.has(f.category)),
    rng,
  );
  const otherCat = shuffle(
    remaining.filter((f) => !presentCats.has(f.category)),
    rng,
  );

  const need = Math.max(0, 6 - presentDefs.length);
  // Mix up to 3 same-category near-misses with cross-category distractors
  const fromSame = sameCat.slice(0, Math.min(3, need));
  const fromOther = otherCat.slice(0, need - fromSame.length);
  const options = shuffle([...presentDefs, ...fromSame, ...fromOther], rng);

  return {
    kind: 'spot',
    passage,
    options,
    correctIds,
  };
}

export function evaluateSpot(
  round: SpotRound,
  selectedIds: ReadonlySet<string>,
  markedValid: boolean,
): SpotEvaluation {
  if (round.correctIds.length === 0) {
    // Passage is valid: user must mark valid (0) with no fallacies selected
    return {
      correct: markedValid && selectedIds.size === 0,
      missedIds: [],
      extraIds: [...selectedIds],
    };
  }
  const correctSet = new Set(round.correctIds);
  const missedIds = round.correctIds.filter((id) => !selectedIds.has(id));
  const extraIds = [...selectedIds].filter((id) => !correctSet.has(id));
  return {
    correct: !markedValid && missedIds.length === 0 && extraIds.length === 0,
    missedIds,
    extraIds,
  };
}

export function generateGuardRound(
  pool: readonly FallacyPassage[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId?: string | null,
): GuardRound {
  const passage = pickWeightedPassage(pool, rng, weakness, avoidId);
  const suspectId = passage.suspectFallacy ?? passage.findings[0]?.fallacy ?? FALLACIES[0].id;
  const suspect = FALLACY_BY_ID.get(suspectId) ?? FALLACIES[0];
  return {
    kind: 'guard',
    passage,
    suspect,
    isFallacy: Boolean(passage.isFallacy),
  };
}

/**
 * Splits `text` into ordered plain/highlighted segments for the first `visibleCount` findings.
 * Pure, deterministic, and XSS-safe (no raw HTML injection).
 */
export function splitTextBySpans(
  text: string,
  findings: readonly FallacyFinding[],
  visibleCount: number = findings.length,
): TextSegment[] {
  const active = findings.slice(0, visibleCount);
  const located: Array<{ start: number; end: number; finding: FallacyFinding; findingIndex: number }> = [];

  for (let i = 0; i < active.length; i++) {
    const f = active[i];
    const start = text.indexOf(f.span);
    if (start >= 0) {
      located.push({ start, end: start + f.span.length, finding: f, findingIndex: i });
    }
  }
  located.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const loc of located) {
    if (loc.start < cursor) continue; // skip overlap defensively
    if (loc.start > cursor) {
      segments.push({ text: text.slice(cursor, loc.start) });
    }
    segments.push({
      text: text.slice(loc.start, loc.end),
      finding: loc.finding,
      findingIndex: loc.findingIndex,
    });
    cursor = loc.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }
  return segments;
}
