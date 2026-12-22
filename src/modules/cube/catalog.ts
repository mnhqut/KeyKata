import { applyAlg, invertAlg, parseAlg, solvedCube, type CubeMove, type CubeState } from './engine';

export type CubeTopic = 'basics' | 'triggers' | 'f2l' | 'pll';

export interface CubeCase {
  id: string;
  name: string;
  /** Algorithm split into memorable chunks, e.g. ["R U R' U'", "F'"]. */
  chunks: string[];
  /** Concise visual recognition cue or hint. */
  cue: string;
  /** Optional extra setup moves applied BEFORE the inverse of `chunks` (e.g., AUF). */
  setupPrefix?: string;
}

export function caseMoves(c: CubeCase): CubeMove[] {
  return parseAlg(c.chunks.join(' ')) ?? [];
}

/** Builds the starting cube state where executing `c.chunks` solves the target state. */
export function buildCaseCube(c: CubeCase, aufTurn: 0 | 1 | 2 | 3 = 0): CubeState {
  let cube = solvedCube();
  if (c.setupPrefix) {
    cube = applyAlg(cube, parseAlg(c.setupPrefix) ?? []);
  }
  cube = applyAlg(cube, invertAlg(caseMoves(c)));
  if (aufTurn !== 0) {
    cube = applyAlg(cube, [{ face: 'U', turn: aufTurn }]);
  }
  return cube;
}

/** Short 2–4 move beginner solves for building face-turn intuition & basic solving. */
export const BASIC_CASES: CubeCase[] = [
  {
    id: 'basic-2move-ru',
    name: '2-Move Undo (R U)',
    chunks: ["U' R'"],
    cue: 'Undo the last two turns in reverse order.',
  },
  {
    id: 'basic-right-insert',
    name: 'Right Corner Insert',
    chunks: ["R U R'"],
    cue: 'Lift the Right face, insert the white-green-red corner with U, close Right.',
  },
  {
    id: 'basic-top-insert',
    name: 'Top-to-Slot Insert',
    chunks: ["U R U' R'"],
    cue: 'Align over the Front-Right slot, lift R, tuck in with U\', close R.',
  },
  {
    id: 'basic-front-insert',
    name: 'Front Face Insert',
    chunks: ["F' U' F"],
    cue: 'Open Front counter-clockwise, slide edge in with U\', close Front.',
  },
  {
    id: 'basic-sexy',
    name: 'Beginner Corner Twist (Sexy Move)',
    chunks: ["R U R' U'"],
    cue: 'The core 4-move beginner trigger: Right up, Top left, Right down, Top right.',
  },
  {
    id: 'basic-left-sexy',
    name: 'Left-Hand 4-Move Trigger',
    chunks: ["L' U' L U"],
    cue: 'Mirror of the right trigger on the Left face.',
  },
  {
    id: 'basic-edge-right',
    name: 'Middle-Layer Edge (Right)',
    chunks: ["U R U' R'", "U' F' U F"],
    cue: 'Move edge away, take corner out on Right, then re-insert from Front.',
  },
  {
    id: 'basic-yellow-cross',
    name: 'Yellow Cross (Line → Cross)',
    chunks: ['F', "R U R' U'", "F'"],
    cue: 'Hold the yellow bar horizontal: F, Sexy Move, F\'.',
  },
];

/** Classic CFOP triggers & 2-Look OLL/PLL algorithms chunked into memorable blocks. */
export const TRIGGER_CASES: CubeCase[] = [
  {
    id: 'trig-sexy',
    name: 'Sexy Move',
    chunks: ["R U R' U'"],
    cue: 'Most common 4-move speedcubing trigger.',
  },
  {
    id: 'trig-sledge',
    name: 'Sledgehammer',
    chunks: ["R' F R F'"],
    cue: 'Orients top edges & inserts pairs smoothly.',
  },
  {
    id: 'trig-sune',
    name: 'Sune (OLL 27)',
    chunks: ["R U R' U", "R U2 R'"],
    cue: 'Fish pattern with yellow sticker facing front-right.',
  },
  {
    id: 'trig-antisune',
    name: 'Anti-Sune (OLL 26)',
    chunks: ["R U2 R' U'", "R U' R'"],
    cue: 'Inverse of Sune — fish pointing front-right.',
  },
  {
    id: 'trig-fruruf',
    name: 'Line OLL (OLL 45)',
    chunks: ['F', "R U R' U'", "F'"],
    cue: 'Yellow bar on top: F + Sexy Move + F\'.',
  },
  {
    id: 'trig-headlights',
    name: 'Headlights OLL (OLL 23)',
    chunks: ["R2 D'", "R U2 R'", 'D', "R U2 R"],
    cue: 'All edges oriented, two yellow corners facing front.',
  },
  {
    id: 'trig-tperm',
    name: 'T-Perm (PLL)',
    chunks: ["R U R' U'", "R' F R2 U'", "R' U' R U", "R' F'"],
    cue: 'Headlights on Left + adjacent corner/edge swap on Right.',
  },
  {
    id: 'trig-jbperm',
    name: 'Jb-Perm (PLL)',
    chunks: ["R U R' F'", "R U R' U'", "R' F R2 U'", "R' U'"],
    cue: 'Solid 3-bar on Left + headlights on Front-Right.',
  },
];

/** Intuitive F2L Front-Right (Green-Red) pair insertion drills. */
export const F2L_CASES: CubeCase[] = [
  {
    id: 'f2l-1',
    name: 'F2L 1 · Ready Pair (Front Insert)',
    chunks: ["U R U' R'"],
    cue: 'Pair is already connected on top — align and drop straight into FR slot.',
  },
  {
    id: 'f2l-2',
    name: 'F2L 2 · Ready Pair (Right Insert)',
    chunks: ["R U R'"],
    cue: 'White sticker faces Right — simple 3-move R U R\' insert.',
  },
  {
    id: 'f2l-3',
    name: 'F2L 3 · Split Opposite Colors',
    chunks: ["U' R U' R'", "U2 R U' R'"],
    cue: 'Hide corner, bring edge alongside to pair, then insert.',
  },
  {
    id: 'f2l-4',
    name: 'F2L 4 · White Facing Up',
    chunks: ["R U2 R'", "U' R U R'"],
    cue: 'Bring edge to match, pair with R U2 R\', then basic insert.',
  },
  {
    id: 'f2l-5',
    name: 'F2L 5 · Connected Wrong Way',
    chunks: ["R U' R'", "U2 F' U' F"],
    cue: 'Split the mis-paired pieces first, then insert into Front.',
  },
  {
    id: 'f2l-6',
    name: 'F2L 6 · Corner Stuck in Slot',
    chunks: ["R U R' U'", "R U R'"],
    cue: 'Pop the corner out with Sexy Move while pairing, then drop back in.',
  },
  {
    id: 'f2l-7',
    name: 'F2L 7 · Edge Stuck Flipped',
    chunks: ["R U' R' U", "F' U2 F", "U' F' U F"],
    cue: 'Extract the flipped edge from FR slot, pair on top, and re-insert.',
  },
];

/** 2-Sided PLL Recognition cases (recognized from Top + Front + Right faces only). */
export interface PllCase extends CubeCase {
  /** Short canonical name accepted as answer (e.g. "T", "Ua", "Jb"). */
  code: string;
  /** Group for quick selection buttons. */
  group: 'Edges' | 'Adjacent' | 'Diagonal';
}

export const PLL_CASES: PllCase[] = [
  {
    id: 'pll-ua',
    code: 'Ua',
    name: 'Ua-Perm',
    group: 'Edges',
    chunks: ["R U' R U", 'R U', "R U' R' U'", 'R2'],
    cue: 'All corners solved; 3-edge cycle CCW (one solid solved bar).',
  },
  {
    id: 'pll-ub',
    code: 'Ub',
    name: 'Ub-Perm',
    group: 'Edges',
    chunks: ['R2 U', "R U R' U'", "R' U'", "R' U R'"],
    cue: 'All corners solved; 3-edge cycle CW (one solid solved bar).',
  },
  {
    id: 'pll-h',
    code: 'H',
    name: 'H-Perm',
    group: 'Edges',
    chunks: ['R2 U2 R', 'U2 R2 U2', 'R2 U2 R', 'U2 R2'],
    cue: 'Opposite edge colors on every face (checkerboard on Front & Right).',
  },
  {
    id: 'pll-t',
    code: 'T',
    name: 'T-Perm',
    group: 'Adjacent',
    chunks: ["R U R' U'", "R' F R2 U'", "R' U' R U", "R' F'"],
    cue: 'Two 2-blocks flanking an opposite edge sticker; headlights on Left.',
  },
  {
    id: 'pll-jb',
    code: 'Jb',
    name: 'Jb-Perm',
    group: 'Adjacent',
    chunks: ["R U R' F'", "R U R' U'", "R' F R2 U'", "R' U'"],
    cue: 'Solid 3-bar on Left; 2-block on Front-Right.',
  },
  {
    id: 'pll-aa',
    code: 'Aa',
    name: 'Aa-Perm',
    group: 'Adjacent',
    chunks: ["R' F R'", 'B2', "R F' R'", 'B2', 'R2'],
    cue: '2×2 block (solved corner + 2 adjacent edges) + headlights.',
  },
  {
    id: 'pll-f',
    code: 'F',
    name: 'F-Perm',
    group: 'Adjacent',
    chunks: ["R' U' F'", "R U R' U'", "R' F R2 U'", "R' U' R U", "R' U R"],
    cue: 'One solid 3-bar, no other 2-blocks on adjacent faces.',
  },
  {
    id: 'pll-y',
    code: 'Y',
    name: 'Y-Perm',
    group: 'Diagonal',
    chunks: ['F', "R U' R' U'", "R U R' F'", "R U R' U'", "R' F R F'"],
    cue: 'Diagonal corner swap: two 2-blocks touching the Front-Left corner, no headlights.',
  },
];
