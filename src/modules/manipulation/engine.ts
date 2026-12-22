import type { ManipulationFinding, ManipulationPassage } from './catalog';
import { MANIPULATION_TACTICS, TACTIC_BY_ID, type ManipulationTacticDef } from './taxonomy';

export type Rng = () => number;

export interface ManipulationSpotRound {
  kind: 'spot';
  passage: ManipulationPassage;
  /** 6 candidate tactics (all tactics in `passage.findings` + same-family near-miss distractors). */
  options: ManipulationTacticDef[];
  correctIds: string[];
}

export interface ManipulationBoundaryRound {
  kind: 'boundary';
  passage: ManipulationPassage;
  suspect: ManipulationTacticDef;
  isManipulation: boolean;
}

export type ManipulationRound = ManipulationSpotRound | ManipulationBoundaryRound;

export interface ManipulationSpotEvaluation {
  correct: boolean;
  missedIds: string[];
  extraIds: string[];
}

export interface ManipulationTextSegment {
  text: string;
  finding?: ManipulationFinding;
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
  pool: readonly ManipulationPassage[],
  rng: Rng,
  weakness: ReadonlyMap<string, number>,
  avoidId?: string | null,
): ManipulationPassage {
  const eligible = pool.length > 1 && avoidId ? pool.filter((p) => p.id !== avoidId) : pool;
  const weights = eligible.map((p) => {
    const base = p.findings.length >= 2 ? 1.3 : 1.0;
    const missBoost = p.findings.reduce((acc, f) => acc + (weakness.get(f.tactic) ?? 0), 0);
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

export function generateManipulationSpotRound(
  pool: readonly ManipulationPassage[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId?: string | null,
): ManipulationSpotRound {
  const passage = pickWeightedPassage(pool, rng, weakness, avoidId);
  const correctIds = passage.findings.map((f) => f.tactic);
  const correctSet = new Set(correctIds);
  const presentDefs = correctIds
    .map((id) => TACTIC_BY_ID.get(id))
    .filter((d): d is ManipulationTacticDef => d !== undefined);
  const presentFams = new Set(presentDefs.map((d) => d.family));

  const remaining = MANIPULATION_TACTICS.filter((d) => !correctSet.has(d.id));
  const sameFam = shuffle(
    remaining.filter((d) => presentFams.has(d.family)),
    rng,
  );
  const otherFam = shuffle(
    remaining.filter((d) => !presentFams.has(d.family)),
    rng,
  );

  const need = Math.max(0, 6 - presentDefs.length);
  const fromSame = sameFam.slice(0, Math.min(3, need));
  const fromOther = otherFam.slice(0, need - fromSame.length);
  const options = shuffle([...presentDefs, ...fromSame, ...fromOther], rng);

  return {
    kind: 'spot',
    passage,
    options,
    correctIds,
  };
}

export function evaluateManipulationSpot(
  round: ManipulationSpotRound,
  selectedIds: ReadonlySet<string>,
  markedHealthy: boolean,
): ManipulationSpotEvaluation {
  if (round.correctIds.length === 0) {
    return {
      correct: markedHealthy && selectedIds.size === 0,
      missedIds: [],
      extraIds: [...selectedIds],
    };
  }
  const correctSet = new Set(round.correctIds);
  const missedIds = round.correctIds.filter((id) => !selectedIds.has(id));
  const extraIds = [...selectedIds].filter((id) => !correctSet.has(id));
  return {
    correct: !markedHealthy && missedIds.length === 0 && extraIds.length === 0,
    missedIds,
    extraIds,
  };
}

export function generateManipulationBoundaryRound(
  pool: readonly ManipulationPassage[],
  rng: Rng = Math.random,
  weakness: ReadonlyMap<string, number> = new Map(),
  avoidId?: string | null,
): ManipulationBoundaryRound {
  const passage = pickWeightedPassage(pool, rng, weakness, avoidId);
  const suspectId = passage.suspectTactic ?? passage.findings[0]?.tactic ?? MANIPULATION_TACTICS[0].id;
  const suspect = TACTIC_BY_ID.get(suspectId) ?? MANIPULATION_TACTICS[0];
  return {
    kind: 'boundary',
    passage,
    suspect,
    isManipulation: passage.isManipulation ?? passage.findings.length > 0,
  };
}

export function splitManipulationSpans(
  text: string,
  findings: readonly ManipulationFinding[],
  visibleCount: number = findings.length,
): ManipulationTextSegment[] {
  const active = findings.slice(0, visibleCount);
  const located: Array<{ start: number; end: number; finding: ManipulationFinding; findingIndex: number }> = [];

  for (let i = 0; i < active.length; i++) {
    const f = active[i];
    const start = text.indexOf(f.span);
    if (start >= 0) {
      located.push({ start, end: start + f.span.length, finding: f, findingIndex: i });
    }
  }
  located.sort((a, b) => a.start - b.start);

  const segments: ManipulationTextSegment[] = [];
  let cursor = 0;
  for (const loc of located) {
    if (loc.start < cursor) continue;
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
