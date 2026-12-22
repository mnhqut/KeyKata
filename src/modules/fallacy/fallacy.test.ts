import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import { filterPassages, GUARD_PASSAGES, PASSAGES, SPOT_PASSAGES } from './catalog';
import { evaluateSpot, generateGuardRound, generateSpotRound, splitTextBySpans } from './engine';
import { fallacy } from './index';
import { fallacyPackData } from './pack';
import { FALLACIES, FALLACY_BY_ID } from './taxonomy';

describe('fallacy catalog', () => {
  it('contains 300 unique passages (210 spot + 90 guard) with valid spans and core fallacy IDs', () => {
    expect(PASSAGES).toHaveLength(300);
    expect(SPOT_PASSAGES).toHaveLength(210);
    expect(GUARD_PASSAGES).toHaveLength(90);
    expect(FALLACIES).toHaveLength(26);

    const ids = new Set(PASSAGES.map((p) => p.id));
    expect(ids.size).toBe(300);

    for (const p of PASSAGES) {
      const seenF = new Set<string>();
      for (const f of p.findings) {
        expect(FALLACY_BY_ID.has(f.fallacy)).toBe(true);
        expect(seenF.has(f.fallacy)).toBe(false);
        seenF.add(f.fallacy);
        expect(p.text.includes(f.span)).toBe(true);
      }
      if (p.mode === 'guard') {
        expect(p.suspectFallacy && FALLACY_BY_ID.has(p.suspectFallacy)).toBe(true);
        expect(typeof p.isFallacy).toBe('boolean');
        expect(p.guardExplanation?.length).toBeGreaterThan(10);
      }
    }

    const validSpot = SPOT_PASSAGES.filter((p) => p.findings.length === 0);
    expect(validSpot.length).toBe(25);

    const guardTrue = GUARD_PASSAGES.filter((p) => p.isFallacy);
    const guardFalse = GUARD_PASSAGES.filter((p) => !p.isFallacy);
    expect(guardTrue.length).toBe(45);
    expect(guardFalse.length).toBe(45);
  });

  it('filters passages by category and domain', () => {
    const attacks = filterPassages(SPOT_PASSAGES, ['Attacks'], []);
    expect(attacks.length).toBeGreaterThan(10);
    const work = filterPassages(SPOT_PASSAGES, [], ['Work']);
    expect(work.length).toBeGreaterThan(10);
  });
});

describe('fallacy engine', () => {
  it('generates valid Spot rounds with 6 unique options and accurate evaluation', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 40; i++) {
      const round = generateSpotRound(SPOT_PASSAGES, rng);
      expect(round.options).toHaveLength(6);
      expect(new Set(round.options.map((o) => o.id)).size).toBe(6);

      const optionIds = new Set(round.options.map((o) => o.id));
      for (const cid of round.correctIds) {
        expect(optionIds.has(cid)).toBe(true);
      }

      if (round.correctIds.length === 0) {
        expect(evaluateSpot(round, new Set(), true).correct).toBe(true);
        expect(evaluateSpot(round, new Set([round.options[0].id]), false).correct).toBe(false);
      } else {
        expect(evaluateSpot(round, new Set(round.correctIds), false).correct).toBe(true);
        expect(evaluateSpot(round, new Set(), true).correct).toBe(false);
      }
    }
  });

  it('generates valid Guard Check rounds', () => {
    const rng = mulberry32(77);
    for (let i = 0; i < 30; i++) {
      const round = generateGuardRound(GUARD_PASSAGES, rng);
      expect(FALLACY_BY_ID.has(round.suspect.id)).toBe(true);
      expect(typeof round.isFallacy).toBe('boolean');
    }
  });

  it('splits passage text cleanly by non-overlapping spans', () => {
    const p = SPOT_PASSAGES.find((x) => x.findings.length >= 2)!;
    const segs = splitTextBySpans(p.text, p.findings);
    expect(segs.map((s) => s.text).join('')).toBe(p.text);
    expect(segs.filter((s) => s.finding).length).toBe(p.findings.length);
  });

  it('loads both fallacy pack topics through loadPackData', () => {
    for (const topic of ['spot', 'guard'] as const) {
      const pack = loadPackData(fallacy, fallacyPackData(topic));
      expect(pack.items).toHaveLength(1);
      expect(pack.items[0].setup.topic).toBe(topic);
    }
  });
});
