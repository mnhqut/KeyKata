// Exact 3x3 Rubik's Cube cubie-based engine (standard CFOP orientation: U=Yellow, D=White, F=Green, B=Blue, R=Red, L=Orange).

export type Face = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';
export type StickerColor = 'Y' | 'W' | 'G' | 'B' | 'R' | 'O';
export type Coord = -1 | 0 | 1;

export interface Cubie {
  /** Stable visual key (original home coordinates) for smooth DOM identity. */
  id: string;
  x: Coord; // -1=L, 0=M, +1=R
  y: Coord; // -1=D, 0=E, +1=U
  z: Coord; // -1=B, 0=S, +1=F
  stickers: Partial<Record<Face, StickerColor>>;
}

export type CubeState = Cubie[];

export type MoveTurn = 1 | 2 | 3; // 1 = CW 90°, 2 = 180°, 3 = CCW 90° (prime)

export interface CubeMove {
  face: Face;
  turn: MoveTurn;
}

export const COLOR_HEX: Record<StickerColor, string> = {
  Y: '#facc15', // Up (Yellow)
  W: '#f8fafc', // Down (White)
  G: '#22c55e', // Front (Green)
  B: '#3b82f6', // Back (Blue)
  R: '#ef4444', // Right (Red)
  O: '#f97316', // Left (Orange)
};

export const FACE_COLOR: Record<Face, StickerColor> = {
  U: 'Y',
  D: 'W',
  F: 'G',
  B: 'B',
  R: 'R',
  L: 'O',
};

/** Creates a solved 3x3 cube (26 outer cubies). */
export function solvedCube(): CubeState {
  const cubies: CubeState = [];
  for (const x of [-1, 0, 1] as Coord[]) {
    for (const y of [-1, 0, 1] as Coord[]) {
      for (const z of [-1, 0, 1] as Coord[]) {
        if (x === 0 && y === 0 && z === 0) continue;
        const stickers: Partial<Record<Face, StickerColor>> = {};
        if (y === 1) stickers.U = 'Y';
        if (y === -1) stickers.D = 'W';
        if (z === 1) stickers.F = 'G';
        if (z === -1) stickers.B = 'B';
        if (x === 1) stickers.R = 'R';
        if (x === -1) stickers.L = 'O';
        cubies.push({ id: `${x},${y},${z}`, x, y, z, stickers });
      }
    }
  }
  return cubies;
}

function cycleStickers(
  s: Partial<Record<Face, StickerColor>>,
  order: [Face, Face, Face, Face],
): Partial<Record<Face, StickerColor>> {
  // order: a -> b -> c -> d -> a (meaning sticker on `a` moves to `b`)
  const out: Partial<Record<Face, StickerColor>> = { ...s };
  const [a, b, c, d] = order;
  delete out[a];
  delete out[b];
  delete out[c];
  delete out[d];
  if (s[a]) out[b] = s[a];
  if (s[b]) out[c] = s[b];
  if (s[c]) out[d] = s[c];
  if (s[d]) out[a] = s[d];
  return out;
}

/** Single 90° clockwise turn of `face` (looking directly at `face` from outside). */
function applyQuarterTurn(cube: CubeState, face: Face): CubeState {
  return cube.map((c) => {
    const { x, y, z, stickers } = c;
    if (face === 'U' && y === 1) {
      return { ...c, x: (-z || 0) as Coord, z: x, stickers: cycleStickers(stickers, ['F', 'L', 'B', 'R']) };
    }
    if (face === 'D' && y === -1) {
      return { ...c, x: z, z: (-x || 0) as Coord, stickers: cycleStickers(stickers, ['F', 'R', 'B', 'L']) };
    }
    if (face === 'R' && x === 1) {
      return { ...c, y: z, z: (-y || 0) as Coord, stickers: cycleStickers(stickers, ['F', 'U', 'B', 'D']) };
    }
    if (face === 'L' && x === -1) {
      return { ...c, y: (-z || 0) as Coord, z: y, stickers: cycleStickers(stickers, ['F', 'D', 'B', 'U']) };
    }
    if (face === 'F' && z === 1) {
      return { ...c, x: y, y: (-x || 0) as Coord, stickers: cycleStickers(stickers, ['U', 'R', 'D', 'L']) };
    }
    if (face === 'B' && z === -1) {
      return { ...c, x: (-y || 0) as Coord, y: x, stickers: cycleStickers(stickers, ['U', 'L', 'D', 'R']) };
    }
    return c;
  });
}

export function applyMove(cube: CubeState, move: CubeMove): CubeState {
  let out = cube;
  for (let k = 0; k < move.turn; k++) {
    out = applyQuarterTurn(out, move.face);
  }
  return out;
}

export function applyAlg(cube: CubeState, moves: CubeMove[]): CubeState {
  return moves.reduce(applyMove, cube);
}

export function invertMove(m: CubeMove): CubeMove {
  return { face: m.face, turn: ((4 - m.turn) % 4) as MoveTurn };
}

export function invertAlg(moves: CubeMove[]): CubeMove[] {
  return [...moves].reverse().map(invertMove);
}

export function formatMove(m: CubeMove): string {
  return m.turn === 1 ? m.face : m.turn === 2 ? `${m.face}2` : `${m.face}'`;
}

export function formatAlg(moves: CubeMove[]): string {
  return moves.map(formatMove).join(' ');
}

export function parseMove(token: string): CubeMove | null {
  const m = /^([UDFBRL])(['’`2])?$/i.exec(token.trim());
  if (!m) return null;
  const face = m[1].toUpperCase() as Face;
  const suf = m[2];
  const turn: MoveTurn = suf === '2' ? 2 : suf ? 3 : 1;
  return { face, turn };
}

/** Parses a space- or parenthesized-chunked algorithm like "F (R U R' U') F'" into CubeMove[]. */
export function parseAlg(raw: string): CubeMove[] | null {
  const cleaned = raw.replace(/[()[\],]/g, ' ').trim();
  if (!cleaned) return [];
  const tokens = cleaned.split(/\s+/);
  const moves: CubeMove[] = [];
  for (const tok of tokens) {
    const mv = parseMove(tok);
    if (!mv) return null;
    moves.push(mv);
  }
  return moves;
}

/** Whether a cubie belongs to the rotating slice of `face`. */
export function cubieInFace(c: Cubie, face: Face): boolean {
  if (face === 'U') return c.y === 1;
  if (face === 'D') return c.y === -1;
  if (face === 'R') return c.x === 1;
  if (face === 'L') return c.x === -1;
  if (face === 'F') return c.z === 1;
  return c.z === -1;
}

/**
 * CSS 3D rotation transform for animating `move` on a layer pivot.
 * Note: CSS Y points DOWN, X points RIGHT, Z points OUT toward viewer.
 */
export function moveCssTransform(move: CubeMove): string {
  const mult = move.turn === 1 ? 1 : move.turn === 2 ? 2 : -1;
  const deg = 90 * mult;
  switch (move.face) {
    case 'R':
      return `rotateX(${deg}deg)`;
    case 'L':
      return `rotateX(${-deg}deg)`;
    case 'U':
      return `rotateY(${-deg}deg)`;
    case 'D':
      return `rotateY(${deg}deg)`;
    case 'F':
      return `rotateZ(${deg}deg)`;
    case 'B':
      return `rotateZ(${-deg}deg)`;
  }
}

// ─── State Predicates ────────────────────────────────────────────────────────

/** True when every face is uniform (ignoring whole-cube orientation, checks canonical face colors). */
export function isSolved(cube: CubeState): boolean {
  for (const c of cube) {
    for (const [face, color] of Object.entries(c.stickers) as [Face, StickerColor][]) {
      if (color !== FACE_COLOR[face]) return false;
    }
  }
  return true;
}

/** True when the cube is solved up to a single U-layer AUF (0, U, U2, or U'). */
export function isSolvedUpToAuf(cube: CubeState): boolean {
  let cur = cube;
  for (let k = 0; k < 4; k++) {
    if (isSolved(cur)) return true;
    cur = applyQuarterTurn(cur, 'U');
  }
  return false;
}

/** True when all 9 stickers on the U face are Yellow (OLL complete). */
export function isOllSolved(cube: CubeState): boolean {
  return cube.filter((c) => c.y === 1).every((c) => c.stickers.U === 'Y');
}

/** True when D face and the bottom two layers (y <= 0) are completely solved (F2L complete). */
export function isF2lSolved(cube: CubeState): boolean {
  for (const c of cube) {
    if (c.y > 0) continue;
    for (const [face, color] of Object.entries(c.stickers) as [Face, StickerColor][]) {
      if (color !== FACE_COLOR[face]) return false;
    }
  }
  return true;
}

/** Extracts top-down Last Layer stickers (y === 1) for the 2D OLL/PLL SVG diagram. */
export interface TopLayerView {
  /** 3x3 grid [row 0..2 (z=-1..1)][col 0..2 (x=-1..1)] of U stickers. */
  top: StickerColor[][];
  /** Side strips left-to-right / back-to-front for F, R, B, L. */
  front: StickerColor[]; // x = -1, 0, +1 at z=+1
  right: StickerColor[]; // z = +1, 0, -1 at x=+1 (front-to-back)
  back: StickerColor[]; // x = -1, 0, +1 at z=-1
  left: StickerColor[]; // z = -1, 0, +1 at x=-1
}

export function getTopLayer(cube: CubeState): TopLayerView {
  const byCoord = new Map<string, Cubie>();
  for (const c of cube) {
    if (c.y === 1) byCoord.set(`${c.x},${c.z}`, c);
  }
  const top: StickerColor[][] = ([-1, 0, 1] as Coord[]).map((z) =>
    ([-1, 0, 1] as Coord[]).map((x) => byCoord.get(`${x},${z}`)!.stickers.U!),
  );
  const front = ([-1, 0, 1] as Coord[]).map((x) => byCoord.get(`${x},1`)!.stickers.F!);
  const right = ([1, 0, -1] as Coord[]).map((z) => byCoord.get(`1,${z}`)!.stickers.R!);
  const back = ([-1, 0, 1] as Coord[]).map((x) => byCoord.get(`${x},-1`)!.stickers.B!);
  const left = ([-1, 0, 1] as Coord[]).map((z) => byCoord.get(`-1,${z}`)!.stickers.L!);
  return { top, front, right, back, left };
}
