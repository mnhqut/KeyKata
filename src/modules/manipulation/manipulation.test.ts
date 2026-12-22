import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import {
  BOUNDARY_MANIPULATION_PASSAGES,
  filterManipulationPassages,
  MANIPULATION_PASSAGES,
  SPOT_MANIPULATION_PASSAGES,
} from './catalog';
import {
  evaluateManipulationSpot,
  generateManipulationBoundaryRound,
  generateManipulationSpotRound,
  splitManipulationSpans,
} from './engine';
import { manipulation } from './index';
import { manipulationPackData } from './pack';
import { MANIPULATION_FAMILIES, MANIPULATION_TACTICS, TACTIC_BY_ID } from './taxonomy';

describe('manipulation catalog', () => {
  it('defines 24 unique core tactics across 4 families and 300 valid curated passages', () => {
    expect(MANIPULATION_TACTICS).toHaveLength(24);
    expect(MANIPULATION_FAMILIES).toHaveLength(4);
    expect(TACTIC_BY_ID.size).toBe(24);

    expect(MANIPULATION_PASSAGES).toHaveLength(300);
    expect(SPOT_MANIPULATION_PASSAGES).toHaveLength(210);
    expect(BOUNDARY_MANIPULATION_PASSAGES).toHaveLength(90);
    expect(SPOT_MANIPULATION_PASSAGES.filter((p) => p.findings.length === 0)).toHaveLength(25);
    expect(BOUNDARY_MANIPULATION_PASSAGES.filter((p) => p.isManipulation === true)).toHaveLength(45);
    expect(BOUNDARY_MANIPULATION_PASSAGES.filter((p) => p.isManipulation === false)).toHaveLength(45);

    const ids = new Set(MANIPULATION_PASSAGES.map((p) => p.id));
    expect(ids.size).toBe(300);

    const spotCovered = new Set<string>();
    const boundaryCovered = new Set<string>();

    for (const p of MANIPULATION_PASSAGES) {
      const seen = new Set<string>();
      for (const f of p.findings) {
        expect(TACTIC_BY_ID.has(f.tactic)).toBe(true);
        expect(seen.has(f.tactic)).toBe(false);
        seen.add(f.tactic);
        expect(p.text.includes(f.span)).toBe(true);
        if (p.mode === 'spot') spotCovered.add(f.tactic);
      }
      const segs = splitManipulationSpans(p.text, p.findings);
      expect(segs.map((s) => s.text).join('')).toBe(p.text);
      expect(segs.filter((s) => s.finding).length).toBe(p.findings.length);

      if (p.mode === 'boundary') {
        expect(p.suspectTactic && TACTIC_BY_ID.has(p.suspectTactic)).toBe(true);
        if (p.suspectTactic) boundaryCovered.add(p.suspectTactic);
        expect(typeof p.isManipulation).toBe('boolean');
        expect(p.boundaryExplanation?.length).toBeGreaterThan(10);
      }
    }

    expect(spotCovered.size).toBe(24);
    expect(boundaryCovered.size).toBe(24);
  });

  it('filters passages by family and context', () => {
    const distort = filterManipulationPassages(SPOT_MANIPULATION_PASSAGES, ['Reality & Blame Distortion'], []);
    expect(distort.length).toBeGreaterThan(0);
    const work = filterManipulationPassages(SPOT_MANIPULATION_PASSAGES, [], ['Work']);
    expect(work.length).toBeGreaterThan(0);
  });
});

describe('manipulation engine', () => {
  it('generates valid Spot rounds with 6 unique options and accurate evaluation', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 30; i++) {
      const round = generateManipulationSpotRound(SPOT_MANIPULATION_PASSAGES, rng);
      expect(round.options).toHaveLength(6);
      expect(new Set(round.options.map((o) => o.id)).size).toBe(6);

      const optionIds = new Set(round.options.map((o) => o.id));
      for (const cid of round.correctIds) {
        expect(optionIds.has(cid)).toBe(true);
      }

      if (round.correctIds.length === 0) {
        expect(evaluateManipulationSpot(round, new Set(), true).correct).toBe(true);
        expect(evaluateManipulationSpot(round, new Set([round.options[0].id]), false).correct).toBe(false);
      } else {
        expect(evaluateManipulationSpot(round, new Set(round.correctIds), false).correct).toBe(true);
        expect(evaluateManipulationSpot(round, new Set(), true).correct).toBe(false);
      }
    }
  });

  it('generates valid Manipulation vs. Healthy Boundary rounds', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 20; i++) {
      const round = generateManipulationBoundaryRound(BOUNDARY_MANIPULATION_PASSAGES, rng);
      expect(TACTIC_BY_ID.has(round.suspect.id)).toBe(true);
      expect(typeof round.isManipulation).toBe('boolean');
    }
  });

  it('loads both manipulation pack topics through loadPackData', () => {
    for (const topic of ['spot', 'boundary'] as const) {
      const pack = loadPackData(manipulation, manipulationPackData(topic));
      expect(pack.items).toHaveLength(1);
      expect(pack.items[0].setup.topic).toBe(topic);
    }
  });
});
