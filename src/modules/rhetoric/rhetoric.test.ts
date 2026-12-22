import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import {
  filterRhetoricPassages,
  GRADE_RHETORIC_PASSAGES,
  RHETORIC_PASSAGES,
  SPOT_RHETORIC_PASSAGES,
} from './catalog';
import {
  evaluateRhetoricSpot,
  generateRhetoricGradeRound,
  generateRhetoricSpotRound,
  splitRhetoricSpans,
} from './engine';
import { rhetoric } from './index';
import { rhetoricPackData } from './pack';
import { DEVICE_BY_ID, RHETORIC_DEVICES, RHETORIC_FAMILIES } from './taxonomy';

describe('rhetoric catalog', () => {
  it('defines 30 unique core devices across 7 families and 340 valid curated passages', () => {
    expect(RHETORIC_DEVICES).toHaveLength(30);
    expect(RHETORIC_FAMILIES).toHaveLength(7);
    expect(DEVICE_BY_ID.size).toBe(30);

    expect(RHETORIC_PASSAGES).toHaveLength(340);
    expect(SPOT_RHETORIC_PASSAGES).toHaveLength(230);
    expect(GRADE_RHETORIC_PASSAGES).toHaveLength(110);
    expect(SPOT_RHETORIC_PASSAGES.filter((p) => p.findings.length === 0)).toHaveLength(25);
    expect(GRADE_RHETORIC_PASSAGES.filter((p) => p.grade === 'effective')).toHaveLength(57);
    expect(GRADE_RHETORIC_PASSAGES.filter((p) => p.grade === 'misfire')).toHaveLength(53);

    const ids = new Set(RHETORIC_PASSAGES.map((p) => p.id));
    expect(ids.size).toBe(340);

    const spotCovered = new Set<string>();
    const gradeCovered = new Set<string>();

    for (const p of RHETORIC_PASSAGES) {
      const seen = new Set<string>();
      for (const f of p.findings) {
        expect(DEVICE_BY_ID.has(f.device)).toBe(true);
        expect(seen.has(f.device)).toBe(false);
        seen.add(f.device);
        expect(p.text.includes(f.span)).toBe(true);
        if (p.mode === 'spot') spotCovered.add(f.device);
      }
      const segs = splitRhetoricSpans(p.text, p.findings);
      expect(segs.map((s) => s.text).join('')).toBe(p.text);
      expect(segs.filter((s) => s.finding).length).toBe(p.findings.length);

      if (p.mode === 'grade') {
        expect(p.targetDevice && DEVICE_BY_ID.has(p.targetDevice)).toBe(true);
        if (p.targetDevice) gradeCovered.add(p.targetDevice);
        expect(p.grade === 'effective' || p.grade === 'misfire').toBe(true);
        expect(p.gradeExplanation?.length).toBeGreaterThan(10);
      }
    }

    expect(spotCovered.size).toBe(30);
    expect(gradeCovered.size).toBe(30);
  });

  it('filters passages by family and genre', () => {
    const emph = filterRhetoricPassages(SPOT_RHETORIC_PASSAGES, ['Rhythm & Emphasis'], []);
    expect(emph.length).toBeGreaterThan(0);
    const speeches = filterRhetoricPassages(SPOT_RHETORIC_PASSAGES, [], ['Speech']);
    expect(speeches.length).toBeGreaterThan(0);
  });
});

describe('rhetoric engine', () => {
  it('generates valid Spot rounds with 6 unique options and accurate evaluation', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 30; i++) {
      const round = generateRhetoricSpotRound(SPOT_RHETORIC_PASSAGES, rng);
      expect(round.options).toHaveLength(6);
      expect(new Set(round.options.map((o) => o.id)).size).toBe(6);

      const optionIds = new Set(round.options.map((o) => o.id));
      for (const cid of round.correctIds) {
        expect(optionIds.has(cid)).toBe(true);
      }

      if (round.correctIds.length === 0) {
        expect(evaluateRhetoricSpot(round, new Set(), true).correct).toBe(true);
        expect(evaluateRhetoricSpot(round, new Set([round.options[0].id]), false).correct).toBe(false);
      } else {
        expect(evaluateRhetoricSpot(round, new Set(round.correctIds), false).correct).toBe(true);
        expect(evaluateRhetoricSpot(round, new Set(), true).correct).toBe(false);
      }
    }
  });

  it('generates valid Effective vs. Misfire rounds', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 20; i++) {
      const round = generateRhetoricGradeRound(GRADE_RHETORIC_PASSAGES, rng);
      expect(DEVICE_BY_ID.has(round.target.id)).toBe(true);
      expect(round.grade === 'effective' || round.grade === 'misfire').toBe(true);
    }
  });

  it('splits passage text cleanly by non-overlapping spans', () => {
    const p = SPOT_RHETORIC_PASSAGES.find((x) => x.findings.length >= 2)!;
    const segs = splitRhetoricSpans(p.text, p.findings);
    expect(segs.map((s) => s.text).join('')).toBe(p.text);
    expect(segs.filter((s) => s.finding).length).toBe(p.findings.length);
  });

  it('loads both rhetoric pack topics through loadPackData', () => {
    for (const topic of ['spot', 'grade'] as const) {
      const pack = loadPackData(rhetoric, rhetoricPackData(topic));
      expect(pack.items).toHaveLength(1);
      expect(pack.items[0].setup.topic).toBe(topic);
    }
  });
});
