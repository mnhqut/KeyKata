// Exact rational arithmetic (BigInt) and Gaussian elimination engine.
// Random matrices use integer entries from 0 to 10 inclusive.

export interface Frac {
  /** Numerator (always reduced, denominator > 0). */
  num: bigint;
  /** Denominator (always positive). */
  den: bigint;
}

export type Matrix = Frac[][];
export type Goal = 'REF' | 'RREF';

export type RowOp =
  | { kind: 'replace'; i: number; j: number; c: Frac } // Ri -> Ri + c Rj
  | { kind: 'scale'; i: number; c: Frac } // Ri -> c Ri
  | { kind: 'swap'; i: number; j: number }; // Ri <-> Rj

export type MatrixSize = [number, number];

export const MATRIX_SIZES: MatrixSize[] = [
  [2, 3],
  [3, 3],
  [3, 4],
  [4, 4],
  [4, 5],
];

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function frac(num: bigint | number, den: bigint | number = 1n): Frac {
  let n = typeof num === 'bigint' ? num : BigInt(num);
  let d = typeof den === 'bigint' ? den : BigInt(den);
  if (d === 0n) throw new Error('Division by zero in fraction');
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  if (n === 0n) return { num: 0n, den: 1n };
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

export const ZERO: Frac = { num: 0n, den: 1n };
export const ONE: Frac = { num: 1n, den: 1n };
export const NEG_ONE: Frac = { num: -1n, den: 1n };

export const isZero = (a: Frac) => a.num === 0n;
export const isOne = (a: Frac) => a.num === 1n && a.den === 1n;
export const isNeg = (a: Frac) => a.num < 0n;
export const isUnit = (a: Frac) => a.den === 1n && (a.num === 1n || a.num === -1n);
export const eqFrac = (a: Frac, b: Frac) => a.num === b.num && a.den === b.den;

export const negFrac = (a: Frac): Frac => ({ num: -a.num, den: a.den });
export const addFrac = (a: Frac, b: Frac): Frac => frac(a.num * b.den + b.num * a.den, a.den * b.den);
export const mulFrac = (a: Frac, b: Frac): Frac => frac(a.num * b.num, a.den * b.den);
export const divFrac = (a: Frac, b: Frac): Frac => frac(a.num * b.den, a.den * b.num);

/** Formats a fraction using plain ASCII minus or Unicode minus depending on `pretty`. */
export function formatFrac(a: Frac, pretty = true): string {
  const minus = pretty ? '−' : '-';
  const sign = a.num < 0n ? minus : '';
  const abs = a.num < 0n ? -a.num : a.num;
  if (a.den === 1n) return `${sign}${abs}`;
  return `${sign}${abs}/${a.den}`;
}

/** Parses an integer, fraction ("-3/4", "1/2"), or decimal ("0.5", "-2.25") into a Frac. */
export function parseFrac(raw: string): Frac | null {
  const s = raw
    .trim()
    .replace(/\u2212/g, '-')
    .replace(/^\((.*)\)$/, '$1')
    .trim();
  if (!s) return null;
  if (/^[+-]?\d+\/[+-]?\d+$/.test(s)) {
    const [n, d] = s.split('/');
    const den = BigInt(d);
    if (den === 0n) return null;
    return frac(BigInt(n), den);
  }
  if (/^[+-]?\d+$/.test(s)) {
    return frac(BigInt(s), 1n);
  }
  if (/^[+-]?(\d+\.\d*|\.\d+)$/.test(s)) {
    const sign = s.startsWith('-') ? -1n : 1n;
    const unsigned = s.replace(/^[+-]/, '');
    const [intPart, fracPart] = unsigned.split('.');
    const den = 10n ** BigInt(fracPart.length);
    const num = BigInt((intPart || '0') + fracPart) * sign;
    return frac(num, den);
  }
  return null;
}

export function cloneMatrix(m: Matrix): Matrix {
  return m.map((row) => row.map((x) => ({ num: x.num, den: x.den })));
}

export function matrixFromInts(rows: number[][]): Matrix {
  return rows.map((row) => row.map((v) => frac(v)));
}

export function matrixToInts(m: Matrix): number[][] {
  return m.map((row) => row.map((x) => Number(x.num) / Number(x.den)));
}

/** Serializes a matrix compactly (e.g. "1,2/3,0;4,5,6"). */
export function encodeMatrix(m: Matrix): string {
  return m.map((row) => row.map((x) => formatFrac(x, false)).join(',')).join(';');
}

export function decodeMatrix(text: string): Matrix | null {
  if (!text) return null;
  const rows = text.split(';').map((r) => r.split(',').map(parseFrac));
  if (rows.length === 0 || rows[0].length === 0) return null;
  if (rows.some((r) => r.length !== rows[0].length || r.some((x) => x === null))) return null;
  return rows as Matrix;
}

export function applyOp(m: Matrix, op: RowOp): Matrix {
  const out = cloneMatrix(m);
  if (op.kind === 'replace') {
    out[op.i] = m[op.i].map((x, k) => addFrac(x, mulFrac(op.c, m[op.j][k])));
  } else if (op.kind === 'scale') {
    out[op.i] = m[op.i].map((x) => mulFrac(op.c, x));
  } else {
    [out[op.i], out[op.j]] = [out[op.j], out[op.i]];
  }
  return out;
}

export function opProblem(op: RowOp, rows: number): string | null {
  const ok = (r: number) => Number.isInteger(r) && r >= 0 && r < rows;
  if (!ok(op.i) || (op.kind !== 'scale' && !ok(op.j))) return `Row index must be between 1 and ${rows}.`;
  if (op.kind === 'swap' && op.i === op.j) return 'Choose two different rows to swap.';
  if (op.kind === 'replace' && op.i === op.j) {
    return 'Add a multiple of a different row (use Scale to multiply a row by a constant).';
  }
  if (op.kind === 'scale' && isZero(op.c)) return 'Cannot multiply a row by 0.';
  if (op.kind === 'replace' && isZero(op.c)) return 'Adding 0 times a row does nothing.';
  return null;
}

function coefText(c: Frac, pretty: boolean): string {
  if (isOne(c)) return '';
  if (eqFrac(c, NEG_ONE)) return pretty ? '−' : '-';
  const t = formatFrac(c, pretty);
  return t.includes('/') ? `(${t})` : t;
}

/** Human-readable operation string, e.g. "R2 -> R2 - 2R1" (ASCII) or "R2 → R2 − 2R1" (pretty). */
export function formatOp(op: RowOp, pretty = true): string {
  const arrow = pretty ? '→' : '->';
  const swap = pretty ? '↔' : '<->';
  const minus = pretty ? '−' : '-';
  if (op.kind === 'swap') {
    const a = Math.min(op.i, op.j) + 1;
    const b = Math.max(op.i, op.j) + 1;
    return `R${a} ${swap} R${b}`;
  }
  if (op.kind === 'scale') {
    return `R${op.i + 1} ${arrow} ${coefText(op.c, pretty)}R${op.i + 1}`;
  }
  const neg = isNeg(op.c);
  const mag = neg ? negFrac(op.c) : op.c;
  const coef = coefText(mag, pretty);
  const sep = coef === '' ? ' ' : ' ';
  return `R${op.i + 1} ${arrow} R${op.i + 1} ${neg ? minus : '+'}${sep}${coef}R${op.j + 1}`;
}

/** Canonical compact ASCII form for judging typed answers, e.g. "R2->R2-2R1", "R2->(1/2)R2", "R1<->R3". */
export function canonicalOp(op: RowOp): string {
  if (op.kind === 'swap') {
    const a = Math.min(op.i, op.j) + 1;
    const b = Math.max(op.i, op.j) + 1;
    return `R${a}<->R${b}`;
  }
  if (op.kind === 'scale') {
    return `R${op.i + 1}->${coefText(op.c, false)}R${op.i + 1}`;
  }
  const neg = isNeg(op.c);
  const mag = neg ? negFrac(op.c) : op.c;
  return `R${op.i + 1}->R${op.i + 1}${neg ? '-' : '+'}${coefText(mag, false)}R${op.j + 1}`;
}

export function sameOp(a: RowOp, b: RowOp): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'swap' && b.kind === 'swap') {
    return (a.i === b.i && a.j === b.j) || (a.i === b.j && a.j === b.i);
  }
  if (a.kind === 'scale' && b.kind === 'scale') {
    return a.i === b.i && eqFrac(a.c, b.c);
  }
  if (a.kind === 'replace' && b.kind === 'replace') {
    return a.i === b.i && a.j === b.j && eqFrac(a.c, b.c);
  }
  return false;
}

/**
 * Forgiving row-operation parser. Accepts forms like:
 *   R2 -> R2 - 2R1,  r2 = r2 - 2*r1,  R2 - (3/2)R1,  R2 -> R2 + R1
 *   R2 -> (1/2)R2,   R2 -> -R2,       3R2,           R2 -> 3*R2
 *   R1 <-> R3,       R1 <> R3,        swap R1 R3,    R1 swap R3
 */
export function parseOp(raw: string, rows: number): RowOp | null {
  const s = raw
    .trim()
    .replace(/\u2192|=>|⇒/g, '->')
    .replace(/\u2194|<=>|⇔|<>/g, '<->')
    .replace(/\u2212/g, '-')
    .replace(/\s+/g, '');
  if (!s) return null;

  // Swap: R1<->R3 or swapR1R3 or R1swapR3
  let m = /^R(\d+)<->R(\d+)$/i.exec(s);
  if (!m) m = /^swapR(\d+)[,;]?R(\d+)$/i.exec(s);
  if (!m) m = /^R(\d+)swapR(\d+)$/i.exec(s);
  if (m) {
    const op: RowOp = { kind: 'swap', i: Number(m[1]) - 1, j: Number(m[2]) - 1 };
    return opProblem(op, rows) === null ? op : null;
  }

  // Extract RHS if an assignment arrow/equals is present.
  let lhsRow: number | null = null;
  let rhs = s;
  const assign = /^R(\d+)(?:->|=)(.+)$/i.exec(s);
  if (assign) {
    lhsRow = Number(assign[1]) - 1;
    rhs = assign[2];
  }

  // Replace: Ri +/- c*Rj   (also handles shorthand like "R2 - 2R1" without "R2 ->")
  const rep = /^R(\d+)([+-])(\([^)]+\)|\d+(?:\/\d+|\.\d+)?)?\*?R(\d+)$/i.exec(rhs);
  if (rep) {
    const i = Number(rep[1]) - 1;
    if (lhsRow !== null && lhsRow !== i) return null;
    const sign = rep[2] === '-' ? -1n : 1n;
    const coef = rep[3] ? parseFrac(rep[3]) : ONE;
    if (!coef) return null;
    const op: RowOp = { kind: 'replace', i, j: Number(rep[4]) - 1, c: mulFrac(frac(sign), coef) };
    return opProblem(op, rows) === null ? op : null;
  }

  // Scale: c*Ri (requires either explicit arrow matching Ri, or non-empty multiplier)
  const sc = /^(\([^)]+\)|[+-]?\d+(?:\/\d+|\.\d+)?|[+-])?\*?R(\d+)$/i.exec(rhs);
  if (sc) {
    const i = Number(sc[2]) - 1;
    if (lhsRow !== null && lhsRow !== i) return null;
    const cStr = sc[1] ?? '';
    if (!cStr) return null;
    const c = cStr === '-' ? NEG_ONE : cStr === '+' ? ONE : parseFrac(cStr);
    if (!c) return null;
    const op: RowOp = { kind: 'scale', i, c };
    return opProblem(op, rows) === null ? op : null;
  }

  return null;
}

/** Human-readable unsimplified entry expression for the animation preview. */
export function unsimplifiedCell(m: Matrix, op: RowOp, row: number, col: number): string {
  if (op.kind === 'swap' || row !== op.i) return formatFrac(m[row][col]);
  const a = formatFrac(m[row][col]);
  if (op.kind === 'scale') {
    if (isOne(op.c)) return a;
    return `${coefText(op.c, true)}(${a})`;
  }
  const b = formatFrac(m[op.j][col]);
  const neg = isNeg(op.c);
  const mag = neg ? negFrac(op.c) : op.c;
  const coef = coefText(mag, true);
  return `${a} ${neg ? '−' : '+'} ${coef}(${b})`;
}

export interface Analysis {
  /** Column index of each row's leading (first nonzero) entry, or null for zero rows. */
  leading: (number | null)[];
  /** Current echelon form. */
  form: 'neither' | 'REF' | 'RREF';
  /** Per-condition pass/fail flags (indices 0..2 are REF conditions; 3..4 are RREF conditions). */
  checks: { label: string; ok: boolean }[];
}

export function analyze(m: Matrix): Analysis {
  const rows = m.length;
  const leading: (number | null)[] = m.map((row) => {
    const idx = row.findIndex((x) => !isZero(x));
    return idx === -1 ? null : idx;
  });

  // 1. All zero rows are at the bottom.
  let seenZero = false;
  let zeroRowsBottom = true;
  for (const l of leading) {
    if (l === null) seenZero = true;
    else if (seenZero) zeroRowsBottom = false;
  }

  // 2. Leading entries move strictly to the right down the rows (staircase).
  let staircase = true;
  let prev = -1;
  for (const l of leading) {
    if (l === null) continue;
    if (l <= prev) staircase = false;
    prev = l;
  }

  // 3. Entries below each leading entry are 0 (implied by staircase + zero rows bottom, checked explicitly).
  let belowZero = true;
  leading.forEach((c, r) => {
    if (c === null) return;
    for (let k = r + 1; k < rows; k++) {
      if (!isZero(m[k][c])) belowZero = false;
    }
  });

  // 4. Each leading entry is 1.
  const leadingOnes = leading.every((c, r) => c === null || isOne(m[r][c]));

  // 5. Entries above each leading entry are 0.
  let aboveZero = true;
  leading.forEach((c, r) => {
    if (c === null) return;
    for (let k = 0; k < r; k++) {
      if (!isZero(m[k][c])) aboveZero = false;
    }
  });

  const isRef = zeroRowsBottom && staircase && belowZero;
  const isRref = isRef && leadingOnes && aboveZero;
  return {
    leading,
    form: isRref ? 'RREF' : isRef ? 'REF' : 'neither',
    checks: [
      { label: 'Zero rows are at the bottom', ok: zeroRowsBottom },
      { label: 'Leading entries step strictly right', ok: staircase },
      { label: 'Entries below leading entries are 0', ok: belowZero },
      { label: 'Each leading entry is 1', ok: leadingOnes },
      { label: 'Entries above leading entries are 0', ok: aboveZero },
    ],
  };
}

export function goalReached(m: Matrix, goal: Goal): boolean {
  const { form } = analyze(m);
  return form === 'RREF' || (goal === 'REF' && form === 'REF');
}

/**
 * Next row operation of the standard Gaussian elimination algorithm, or null if `goal` is reached.
 * Forward phase: swap a nonzero (preferring ±1) entry into pivot position, clear below.
 * Backward phase (RREF only): from bottom pivot up, scale leading entry to 1 and clear above.
 */
export function nextStep(m: Matrix, goal: Goal): RowOp | null {
  const rows = m.length;
  const cols = m[0].length;
  const pivots: [number, number][] = [];
  let r = 0;

  for (let c = 0; c < cols && r < rows; c++) {
    const candidates: number[] = [];
    for (let k = r; k < rows; k++) {
      if (!isZero(m[k][c])) candidates.push(k);
    }
    if (candidates.length === 0) continue;

    if (isZero(m[r][c])) {
      const p = candidates.find((k) => isUnit(m[k][c])) ?? candidates[0];
      return { kind: 'swap', i: r, j: p };
    }
    const unit = candidates.find((k) => isUnit(m[k][c]));
    if (!isUnit(m[r][c]) && unit !== undefined && unit !== r) {
      return { kind: 'swap', i: r, j: unit };
    }
    const below = candidates.find((k) => k !== r);
    if (below !== undefined) {
      return { kind: 'replace', i: below, j: r, c: negFrac(divFrac(m[below][c], m[r][c])) };
    }
    pivots.push([r, c]);
    r++;
  }

  if (goal === 'REF') return null;

  for (const [i, c] of [...pivots].reverse()) {
    if (!isOne(m[i][c])) {
      return { kind: 'scale', i, c: divFrac(ONE, m[i][c]) };
    }
    for (let k = 0; k < i; k++) {
      if (!isZero(m[k][c])) {
        return { kind: 'replace', i: k, j: i, c: negFrac(m[k][c]) };
      }
    }
  }
  return null;
}

export function reduceFully(m: Matrix, goal: Goal): Matrix {
  let out = cloneMatrix(m);
  for (let step = 0; step < 300; step++) {
    const op = nextStep(out, goal);
    if (!op) break;
    out = applyOp(out, op);
  }
  return out;
}

/** Generates a random matrix where every entry is an integer in [0, 10] inclusive, not already in `goal`. */
export function randomMatrix(rows: number, cols: number, goal: Goal = 'RREF', rand: () => number = Math.random): Matrix {
  for (let attempt = 0; attempt < 100; attempt++) {
    const m: Matrix = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => frac(Math.floor(rand() * 11))),
    );
    if (!goalReached(m, goal) && m.some((row) => row.some((x) => !isZero(x)))) {
      return m;
    }
  }
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => frac(Math.floor(rand() * 11))),
  );
}
