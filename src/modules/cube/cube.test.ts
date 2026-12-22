import { describe, expect, it } from 'vitest';
import { loadPackData } from '../../core/pack';
import { cube } from '.';
import { BASIC_CASES, buildCaseCube, caseMoves, F2L_CASES, PLL_CASES, TRIGGER_CASES } from './catalog';
import {
  applyAlg,
  applyMove,
  getTopLayer,
  invertMove,
  isF2lSolved,
  isOllSolved,
  isSolved,
  isSolvedUpToAuf,
  parseAlg,
  solvedCube,
  type Face,
} from './engine';
import { cubePackData } from './pack';

describe('3x3 Rubik’s Cube group laws', () => {
  it('every face turn has order 4 and cancels with its inverse', () => {
    const start = solvedCube();
    for (const face of ['U', 'D', 'R', 'L', 'F', 'B'] as Face[]) {
      let c = start;
      for (let k = 0; k < 4; k++) c = applyMove(c, { face, turn: 1 });
      expect(isSolved(c)).toBe(true);

      const m = { face, turn: 1 as const };
      expect(isSolved(applyMove(applyMove(start, m), invertMove(m)))).toBe(true);
    }
  });

  it('Sexy Move (R U R’ U’) has exact order 6', () => {
    const sexy = parseAlg("R U R' U'")!;
    let c = solvedCube();
    for (let k = 1; k <= 6; k++) {
      c = applyAlg(c, sexy);
      expect(isSolved(c)).toBe(k === 6);
    }
  });

  it('extracts a valid 2D top-layer view', () => {
    const layer = getTopLayer(solvedCube());
    expect(layer.top).toEqual([
      ['Y', 'Y', 'Y'],
      ['Y', 'Y', 'Y'],
      ['Y', 'Y', 'Y'],
    ]);
    expect(layer.front).toEqual(['G', 'G', 'G']);
    expect(layer.right).toEqual(['R', 'R', 'R']);
  });
});

describe('Cube catalog cases', () => {
  it('every Basic, Trigger, and F2L case starts unsolved and solves cleanly', () => {
    for (const c of [...BASIC_CASES, ...TRIGGER_CASES]) {
      const start = buildCaseCube(c);
      expect(isSolved(start)).toBe(false);
      expect(isSolved(applyAlg(start, caseMoves(c)))).toBe(true);
    }
    for (const c of F2L_CASES) {
      const start = buildCaseCube(c);
      expect(isF2lSolved(start)).toBe(false);
      expect(isF2lSolved(applyAlg(start, caseMoves(c)))).toBe(true);
    }
  });

  it('every PLL case preserves OLL (all yellow top) and solves up to AUF', () => {
    for (const p of PLL_CASES) {
      const start = buildCaseCube(p, 0);
      expect(isOllSolved(start)).toBe(true);
      expect(isSolved(start)).toBe(false);
      expect(isSolvedUpToAuf(applyAlg(start, caseMoves(p)))).toBe(true);
    }
  });

  it('loads all 4 cube packs cleanly', () => {
    for (const topic of ['basics', 'triggers', 'f2l', 'pll'] as const) {
      expect(loadPackData(cube, cubePackData(topic)).items[0].setup.topic).toBe(topic);
    }
  });
});
