// Exact rational Simplex Method engine (canonical maximization LP: max c^T x s.t. Ax <= b, x >= 0, b > 0).
import {
  addFrac,
  divFrac,
  formatFrac,
  frac,
  isNeg,
  isZero,
  mulFrac,
  negFrac,
  ONE,
  ZERO,
  type Frac,
} from './math';

/** [numVars, numConstraints] */
export type SimplexSize = [number, number];

export const SIMPLEX_SIZES: SimplexSize[] = [
  [2, 2],
  [2, 3],
  [3, 2],
  [3, 3],
];

export interface SimplexTableau {
  vars: number;
  constraints: number;
  /** Column names: x1..xn, s1..sm, RHS */
  colNames: string[];
  /** Column index of the basic variable in each constraint row (length = constraints). */
  basis: number[];
  /** (constraints + 1) x (vars + constraints + 1). Last row is the Z-row; last column is RHS. */
  rows: Frac[][];
  /** Readable original objective & constraints for display. */
  problem: {
    objective: string;
    constraints: string[];
  };
}

export interface SimplexPivot {
  enterCol: number;
  leaveRow: number;
}

function cmpFrac(a: Frac, b: Frac): number {
  const diff = a.num * b.den - b.num * a.den;
  return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}

const isPos = (a: Frac) => a.num > 0n;

function formatLinearCombo(coeffs: number[]): string {
  const parts: string[] = [];
  coeffs.forEach((c, idx) => {
    if (c === 0) return;
    const term = `${c === 1 ? '' : c}x${idx + 1}`;
    parts.push(parts.length === 0 ? term : `+ ${term}`);
  });
  return parts.length > 0 ? parts.join(' ') : '0';
}

/** Builds the initial Simplex tableau from integer A, b (> 0), c. */
export function buildTableau(A: number[][], b: number[], c: number[]): SimplexTableau {
  const m = A.length;
  const n = c.length;
  const colNames: string[] = [
    ...Array.from({ length: n }, (_, j) => `x${j + 1}`),
    ...Array.from({ length: m }, (_, i) => `s${i + 1}`),
    'RHS',
  ];
  const basis = Array.from({ length: m }, (_, i) => n + i);
  const rows: Frac[][] = [];

  for (let i = 0; i < m; i++) {
    const row: Frac[] = [];
    for (let j = 0; j < n; j++) row.push(frac(A[i][j]));
    for (let k = 0; k < m; k++) row.push(k === i ? ONE : ZERO);
    row.push(frac(b[i]));
    rows.push(row);
  }

  // Z-row: [-c1, ..., -cn, 0, ..., 0 | 0]
  const zRow: Frac[] = [
    ...c.map((v) => frac(-v)),
    ...Array.from({ length: m }, () => ZERO),
    ZERO,
  ];
  rows.push(zRow);

  return {
    vars: n,
    constraints: m,
    colNames,
    basis,
    rows,
    problem: {
      objective: `max z = ${formatLinearCombo(c)}`,
      constraints: A.map((row, i) => `${formatLinearCombo(row)} ≤ ${b[i]}`),
    },
  };
}

/** True when every non-RHS entry in the Z-row is >= 0. */
export function isOptimal(t: SimplexTableau): boolean {
  const zRow = t.rows[t.constraints];
  for (let c = 0; c < t.vars + t.constraints; c++) {
    if (isNeg(zRow[c])) return false;
  }
  return true;
}

/** Ratio RHS_i / a_{i,enterCol} for each constraint row with a_{i,enterCol} > 0, else null. */
export function ratioTest(t: SimplexTableau, enterCol: number): (Frac | null)[] {
  const rhsCol = t.vars + t.constraints;
  const out: (Frac | null)[] = [];
  for (let r = 0; r < t.constraints; r++) {
    const a = t.rows[r][enterCol];
    out.push(isPos(a) ? divFrac(t.rows[r][rhsCol], a) : null);
  }
  return out;
}

/** Standard Dantzig rule: most negative Z-row entry, then minimum ratio test (tie-break smallest index). */
export function nextSimplexPivot(t: SimplexTableau): SimplexPivot | null {
  if (isOptimal(t)) return null;
  const zRow = t.rows[t.constraints];
  let enterCol = -1;
  let bestZ: Frac = ZERO;
  for (let c = 0; c < t.vars + t.constraints; c++) {
    if (isNeg(zRow[c]) && (enterCol === -1 || cmpFrac(zRow[c], bestZ) < 0)) {
      enterCol = c;
      bestZ = zRow[c];
    }
  }
  if (enterCol === -1) return null;

  const ratios = ratioTest(t, enterCol);
  let leaveRow = -1;
  let bestRatio: Frac | null = null;
  for (let r = 0; r < ratios.length; r++) {
    const ratio = ratios[r];
    if (ratio === null) continue;
    if (bestRatio === null || cmpFrac(ratio, bestRatio) < 0) {
      leaveRow = r;
      bestRatio = ratio;
    }
  }
  if (leaveRow === -1) return null;
  return { enterCol, leaveRow };
}

/** Validation message for a candidate pivot, or null if valid. */
export function pivotProblem(t: SimplexTableau, p: SimplexPivot): string | null {
  const varCols = t.vars + t.constraints;
  if (!Number.isInteger(p.enterCol) || p.enterCol < 0 || p.enterCol >= varCols) {
    return 'Choose a valid entering variable column.';
  }
  if (!Number.isInteger(p.leaveRow) || p.leaveRow < 0 || p.leaveRow >= t.constraints) {
    return 'Choose a valid leaving constraint row.';
  }
  const pivotVal = t.rows[p.leaveRow][p.enterCol];
  if (!isPos(pivotVal)) {
    return `Pivot entry (${t.colNames[p.enterCol]}, R${p.leaveRow + 1}) must be > 0 (currently ${formatFrac(pivotVal)}).`;
  }
  return null;
}

/** Pure exact rational Simplex pivot update. */
export function applyPivot(t: SimplexTableau, p: SimplexPivot): SimplexTableau {
  const pivotVal = t.rows[p.leaveRow][p.enterCol];
  const pivotRow = t.rows[p.leaveRow].map((x) => divFrac(x, pivotVal));
  const nextRows = t.rows.map((row, r) => {
    if (r === p.leaveRow) return pivotRow;
    const factor = row[p.enterCol];
    if (isZero(factor)) return row.map((x) => ({ num: x.num, den: x.den }));
    const negFactor = negFrac(factor);
    return row.map((x, c) => addFrac(x, mulFrac(negFactor, pivotRow[c])));
  });
  const nextBasis = [...t.basis];
  nextBasis[p.leaveRow] = p.enterCol;
  return {
    ...t,
    basis: nextBasis,
    rows: nextRows,
  };
}

export function samePivot(a: SimplexPivot, b: SimplexPivot): boolean {
  return a.enterCol === b.enterCol && a.leaveRow === b.leaveRow;
}

export function formatPivot(t: SimplexTableau, p: SimplexPivot): string {
  const enter = t.colNames[p.enterCol];
  const leaveVar = t.colNames[t.basis[p.leaveRow]];
  return `enter ${enter}, leave ${leaveVar} (R${p.leaveRow + 1})`;
}

/**
 * Forgiving parser for a Simplex pivot, accepting forms like:
 *   "x1, R2", "x1 R2", "x1 -> s2", "enter x1 leave s2", "pivot x1 R2", "x1/R2"
 */
export function parsePivot(raw: string, t: SimplexTableau): SimplexPivot | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  // Match variable token (x1..xn or s1..sm) and row/leaving-var token (r1..rm or s1..sm or x1..xn).
  const tokens = s.match(/[xsr]\d+/g);
  if (!tokens || tokens.length < 2) return null;

  const enterTok = tokens[0];
  const leaveTok = tokens[1];
  const enterCol = t.colNames.findIndex((name) => name.toLowerCase() === enterTok);
  if (enterCol < 0 || enterCol >= t.vars + t.constraints) return null;

  let leaveRow = -1;
  if (leaveTok.startsWith('r')) {
    leaveRow = Number(leaveTok.slice(1)) - 1;
  } else {
    const colIdx = t.colNames.findIndex((name) => name.toLowerCase() === leaveTok);
    if (colIdx >= 0) leaveRow = t.basis.indexOf(colIdx);
  }
  if (leaveRow < 0 || leaveRow >= t.constraints) return null;

  const p: SimplexPivot = { enterCol, leaveRow };
  return pivotProblem(t, p) === null ? p : null;
}

/** Extracts decision variable values x1..xn and objective value z from a tableau. */
export function extractSolution(t: SimplexTableau): { x: Frac[]; z: Frac } {
  const rhsCol = t.vars + t.constraints;
  const x = Array.from({ length: t.vars }, () => ZERO);
  t.basis.forEach((colIdx, r) => {
    if (colIdx < t.vars) x[colIdx] = t.rows[r][rhsCol];
  });
  return { x, z: t.rows[t.constraints][rhsCol] };
}

/** Solves a tableau completely via Dantzig's rule (with iteration cap). */
export function solveSimplex(t: SimplexTableau): SimplexTableau {
  let cur = t;
  for (let iter = 0; iter < 50; iter++) {
    const p = nextSimplexPivot(cur);
    if (!p) break;
    cur = applyPivot(cur, p);
  }
  return cur;
}

/**
 * Generates a bounded, feasible maximization LP with small integer entries:
 *   c_j in [1..10], b_i in [1..10], A_ij in [0..10] (every row & col has at least one entry >= 1).
 */
export function randomLP(vars: number, constraints: number, rand: () => number = Math.random): SimplexTableau {
  const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

  for (let attempt = 0; attempt < 50; attempt++) {
    const c = Array.from({ length: vars }, () => randInt(1, 10));
    const b = Array.from({ length: constraints }, () => randInt(1, 10));
    const A = Array.from({ length: constraints }, () =>
      Array.from({ length: vars }, () => randInt(0, 10)),
    );
    // Guarantee every column and row has at least one positive coefficient so the LP is bounded.
    for (let j = 0; j < vars; j++) {
      if (A.every((row) => row[j] === 0)) A[randInt(0, constraints - 1)][j] = randInt(1, 5);
    }
    for (let i = 0; i < constraints; i++) {
      if (A[i].every((v) => v === 0)) A[i][randInt(0, vars - 1)] = randInt(1, 5);
    }
    const tab = buildTableau(A, b, c);
    // Confirm it converges cleanly to an optimal tableau in a reasonable number of pivots.
    const solved = solveSimplex(tab);
    if (isOptimal(solved)) return tab;
  }

  // Fallback guaranteed bounded LP.
  return buildTableau(
    Array.from({ length: constraints }, (_, i) =>
      Array.from({ length: vars }, (_, j) => (i === j ? 2 : 1)),
    ),
    Array.from({ length: constraints }, () => 6),
    Array.from({ length: vars }, (_, j) => j + 2),
  );
}
