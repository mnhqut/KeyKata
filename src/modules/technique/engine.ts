import { pickWeighted, shuffle, type Rng } from '../../core/random';
import type { Choice, Finding, Passage, Technique, TrainerConfig } from './types';

const OPTION_COUNT = 6;
const MAX_NEAR_MISSES = 3;

export interface SpotRound {
  kind: 'spot';
  passage: Passage;
  /** Every technique in the passage plus distractors, near misses from the same groups first. */
  options: Technique[];
  /** Empty when the passage is clean. */
  correctIds: string[];
}

export interface JudgeRound {
  kind: 'judge';
  passage: Passage;
  suspect: Technique;
  answer: Choice;
}

export type Round = SpotRound | JudgeRound;

export interface SpotEvaluation {
  correct: boolean;
  missedIds: string[];
  extraIds: string[];
}

export interface TextSegment {
  text: string;
  finding?: Finding;
  findingIndex?: number;
}

type RoundConfig = Pick<TrainerConfig, 'techniques' | 'multiFindingWeight'>;

export function filterPassages(
  passages: readonly Passage[],
  techniques: readonly Technique[],
  groups: readonly string[],
  settings: readonly string[],
): Passage[] {
  const inGroups = new Set(techniques.filter((t) => groups.includes(t.group)).map((t) => t.id));
  return passages.filter(
    (p) =>
      (settings.length === 0 || settings.includes(p.setting)) &&
      (groups.length === 0 ||
        p.findings.some((f) => inGroups.has(f.technique)) ||
        (p.suspect !== undefined && inGroups.has(p.suspect))),
  );
}

function pickPassage(
  pool: readonly Passage[],
  multiFindingWeight: number,
  rng: Rng,
  weakness: ReadonlyMap<string, number>,
  avoidId: string | null,
): Passage {
  const eligible = pool.length > 1 ? pool.filter((p) => p.id !== avoidId) : pool;
  return pickWeighted(
    eligible,
    (p) => {
      const base = p.findings.length >= 2 ? multiFindingWeight : 1;
      const techniqueMisses = p.findings.reduce((acc, f) => acc + (weakness.get(f.technique) ?? 0), 0);
      return base * (1 + techniqueMisses * 0.8 + (weakness.get(p.id) ?? 0) * 1.5);
    },
    rng,
  );
}

export function generateSpotRound(
  config: RoundConfig,
  pool: readonly Passage[],
  rng: Rng,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId: string | null = null,
): SpotRound {
  const passage = pickPassage(pool, config.multiFindingWeight, rng, weakness, avoidId);
  const correctIds = passage.findings.map((f) => f.technique);
  const present = correctIds.map((id) => findTechnique(config.techniques, id));
  const presentGroups = new Set(present.map((t) => t.group));

  const absent = config.techniques.filter((t) => !correctIds.includes(t.id));
  const nearMisses = shuffle(absent.filter((t) => presentGroups.has(t.group)), rng);
  const others = shuffle(absent.filter((t) => !presentGroups.has(t.group)), rng);
  const need = Math.max(0, OPTION_COUNT - present.length);
  const near = nearMisses.slice(0, Math.min(MAX_NEAR_MISSES, need));
  const options = shuffle([...present, ...near, ...others.slice(0, need - near.length)], rng);

  return { kind: 'spot', passage, options, correctIds };
}

export function generateJudgeRound(
  config: RoundConfig,
  pool: readonly Passage[],
  rng: Rng,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId: string | null = null,
): JudgeRound {
  const passage = pickPassage(pool, config.multiFindingWeight, rng, weakness, avoidId);
  if (!passage.suspect || !passage.answer) throw new Error(`Judge passage ${passage.id} has no suspect or answer`);
  return { kind: 'judge', passage, suspect: findTechnique(config.techniques, passage.suspect), answer: passage.answer };
}

export function findTechnique(techniques: readonly Technique[], id: string): Technique {
  const found = techniques.find((t) => t.id === id);
  if (!found) throw new Error(`Unknown technique ${id}`);
  return found;
}

export function evaluateSpot(round: SpotRound, selectedIds: readonly string[], markedClean: boolean): SpotEvaluation {
  const missedIds = round.correctIds.filter((id) => !selectedIds.includes(id));
  const extraIds = selectedIds.filter((id) => !round.correctIds.includes(id));
  const isClean = round.correctIds.length === 0;
  return { correct: markedClean === isClean && missedIds.length === 0 && extraIds.length === 0, missedIds, extraIds };
}

/** Splits `text` into plain and highlighted segments for the first `visibleCount` findings. */
export function splitBySpans(
  text: string,
  findings: readonly Finding[],
  visibleCount: number = findings.length,
): TextSegment[] {
  const located = findings
    .slice(0, visibleCount)
    .map((finding, findingIndex) => ({ start: text.indexOf(finding.span), finding, findingIndex }))
    .filter((l) => l.start >= 0)
    .sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const { start, finding, findingIndex } of located) {
    if (start < cursor) continue;
    if (start > cursor) segments.push({ text: text.slice(cursor, start) });
    segments.push({ text: finding.span, finding, findingIndex });
    cursor = start + finding.span.length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}
