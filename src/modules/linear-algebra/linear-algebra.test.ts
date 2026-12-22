import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPack } from '../../core/pack';
import { linearAlgebra } from '.';
import {
  addFrac,
  analyze,
  applyOp,
  canonicalOp,
  divFrac,
  frac,
  goalReached,
  matrixFromInts,
  mulFrac,
  nextStep,
  parseFrac,
  parseOp,
  randomMatrix,
  reduceFully,
  sameOp,
} from './math';
import { linearAlgebraPackYaml } from './pack';
import {
  applyPivot,
  buildTableau,
  extractSolution,
  isOptimal,
  nextSimplexPivot,
  parsePivot,
  randomLP,
  ratioTest,
  solveSimplex,
} from './simplex';

describe('exact fraction arithmetic', () => {
  it('reduces fractions and keeps denominator positive', () => {
    expect(frac(6, -9)).toEqual({ num: -2n, den: 3n });
    expect(frac(0, 5)).toEqual({ num: 0n, den: 1n });
  });

  it('adds, multiplies, divides, and parses fractions/decimals', () => {
    expect(addFrac(frac(1, 3), frac(1, 6))).toEqual(frac(1, 2));
    expect(mulFrac(frac(-2, 3), frac(3, 4))).toEqual(frac(-1, 2));
    expect(divFrac(frac(1, 2), frac(3, 4))).toEqual(frac(2, 3));
    expect(parseFrac('-3/4')).toEqual(frac(-3, 4));
    expect(parseFrac('0.25')).toEqual(frac(1, 4));
    expect(parseFrac('−2')).toEqual(frac(-2, 1));
    expect(parseFrac('1/0')).toBeNull();
  });
});

describe('row-operation parsing and matching', () => {
  it('parses replace, scale, and swap in forgiving notation', () => {
    expect(parseOp('R2 -> R2 - 2R1', 3)).toEqual({ kind: 'replace', i: 1, j: 0, c: frac(-2) });
    expect(parseOp('r2 = r2 + (3/2)*r1', 3)).toEqual({ kind: 'replace', i: 1, j: 0, c: frac(3, 2) });
    expect(parseOp('R2 - R1', 3)).toEqual({ kind: 'replace', i: 1, j: 0, c: frac(-1) });
    expect(parseOp('R2 -> (1/2)R2', 3)).toEqual({ kind: 'scale', i: 1, c: frac(1, 2) });
    expect(parseOp('R1 -> -R1', 3)).toEqual({ kind: 'scale', i: 0, c: frac(-1) });
    expect(parseOp('R1 <-> R3', 3)).toEqual({ kind: 'swap', i: 0, j: 2 });
    expect(parseOp('swap R3 R1', 3)).toEqual({ kind: 'swap', i: 2, j: 0 });
  });

  it('rejects invalid operations', () => {
    expect(parseOp('R1 -> R1 + R1', 3)).toBeNull();
    expect(parseOp('R1 <-> R1', 3)).toBeNull();
    expect(parseOp('R1 -> 0R1', 3)).toBeNull();
    expect(parseOp('R4 -> R4 - R1', 3)).toBeNull();
  });

  it('matches canonical swap regardless of row order', () => {
    const a = parseOp('R1 <-> R3', 3)!;
    const b = parseOp('R3 <-> R1', 3)!;
    expect(sameOp(a, b)).toBe(true);
    expect(canonicalOp(b)).toBe('R1<->R3');
  });
});

describe('Gaussian elimination engine', () => {
  it('recognizes REF and RREF', () => {
    const ref = matrixFromInts([
      [2, 4, 6],
      [0, 3, 9],
      [0, 0, 0],
    ]);
    expect(analyze(ref).form).toBe('REF');
    expect(goalReached(ref, 'REF')).toBe(true);
    expect(goalReached(ref, 'RREF')).toBe(false);

    const rref = matrixFromInts([
      [1, 0, 2],
      [0, 1, -1],
      [0, 0, 0],
    ]);
    expect(analyze(rref).form).toBe('RREF');
    expect(goalReached(rref, 'RREF')).toBe(true);
  });

  it('generates integers strictly in [0, 10] and converges to REF/RREF', () => {
    const rand = mulberry32(123);
    for (let i = 0; i < 20; i++) {
      const m = randomMatrix(3, 4, 'RREF', rand);
      for (const row of m) {
        for (const x of row) {
          expect(x.den).toBe(1n);
          expect(x.num >= 0n && x.num <= 10n).toBe(true);
        }
      }
      expect(goalReached(reduceFully(m, 'REF'), 'REF')).toBe(true);
      expect(goalReached(reduceFully(m, 'RREF'), 'RREF')).toBe(true);
    }
  });

  it('applies valid operations deterministically', () => {
    const m = matrixFromInts([
      [1, 2, 3],
      [2, 5, 7],
    ]);
    const op = parseOp('R2 -> R2 - 2R1', 2)!;
    expect(applyOp(m, op)).toEqual(
      matrixFromInts([
        [1, 2, 3],
        [0, 1, 1],
      ]),
    );
    expect(nextStep(m, 'REF')).toEqual(op);
  });
});

describe('linear algebra module pack', () => {
  it('loads the unified Gaussian workspace pack', () => {
    const pack = loadPack(linearAlgebra, linearAlgebraPackYaml());
    expect(pack.items.length).toBe(1);
    expect(pack.items[0].id).toBe('linalg.workspace');
  });
});

describe('Simplex method (linear programming)', () => {
  it('solves a textbook LP exactly via Dantzig pivoting', () => {
    // max z = 3x1 + 5x2 s.t. x1 <= 4, 2x2 <= 12, 3x1 + 2x2 <= 18
    // Optimum: x1 = 2, x2 = 6, z* = 36
    const t0 = buildTableau(
      [
        [1, 0],
        [0, 2],
        [3, 2],
      ],
      [4, 12, 18],
      [3, 5],
    );
    expect(isOptimal(t0)).toBe(false);
    const p1 = nextSimplexPivot(t0)!;
    expect(p1).toEqual({ enterCol: 1, leaveRow: 1 }); // x2 enters, s2 leaves (ratio 6 vs 9)
    expect(ratioTest(t0, 1)).toEqual([null, frac(6), frac(9)]);

    const solved = solveSimplex(t0);
    expect(isOptimal(solved)).toBe(true);
    const sol = extractSolution(solved);
    expect(sol.z).toEqual(frac(36));
    expect(sol.x).toEqual([frac(2), frac(6)]);
  });

  it('parses forgiving pivot notation', () => {
    const t = buildTableau(
      [
        [2, 1],
        [1, 3],
      ],
      [8, 9],
      [3, 5],
    );
    expect(parsePivot('x2, R2', t)).toEqual({ enterCol: 1, leaveRow: 1 });
    expect(parsePivot('x2 -> s2', t)).toEqual({ enterCol: 1, leaveRow: 1 });
    expect(parsePivot('enter x1 leave s1', t)).toEqual({ enterCol: 0, leaveRow: 0 });
    expect(parsePivot('invalid', t)).toBeNull();
  });

  it('applies a single pivot and updates basis & Z-row', () => {
    const t0 = buildTableau(
      [
        [1, 1],
        [2, 1],
      ],
      [4, 6],
      [3, 2],
    );
    const t1 = applyPivot(t0, { enterCol: 0, leaveRow: 1 });
    expect(t1.basis).toEqual([2, 0]); // s1, x1
    expect(extractSolution(t1).z).toEqual(frac(9));
  });

  it('generates random bounded LPs that converge to an optimal tableau', () => {
    const rand = mulberry32(99);
    for (let k = 0; k < 15; k++) {
      const lp = randomLP(3, 3, rand);
      expect(isOptimal(lp)).toBe(false);
      const solved = solveSimplex(lp);
      expect(isOptimal(solved)).toBe(true);
      expect(extractSolution(solved).z.num > 0n).toBe(true);
    }
  });
});
