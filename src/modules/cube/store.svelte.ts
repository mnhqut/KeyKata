import { nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  BASIC_CASES,
  buildCaseCube,
  caseMoves,
  F2L_CASES,
  PLL_CASES,
  TRIGGER_CASES,
  type CubeCase,
  type CubeTopic,
  type PllCase,
} from './catalog';
import {
  applyMove,
  formatAlg,
  formatMove,
  isF2lSolved,
  isSolved,
  isSolvedUpToAuf,
  type CubeMove,
  type CubeState,
} from './engine';
import { loadCubeSettings, saveCubeSettings, type CubeMode } from './settings';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadCubeSettings();

export const cubeStore = $state<{
  topic: CubeTopic;
  mode: CubeMode;
  show2d: boolean;
  activeCase: CubeCase | null;
  aufTurn: 0 | 1 | 2 | 3;
  stack: CubeState[];
  moveLog: CubeMove[];
  round: number;
  done: boolean;
  statusMsg: StatusBanner | null;
  showAnswer: boolean;
  showHint: boolean;
  streak: number;
}>({
  topic: 'basics',
  mode: initial.mode,
  show2d: initial.show2d,
  activeCase: null,
  aufTurn: 0,
  stack: [],
  moveLog: [],
  round: 0,
  done: false,
  statusMsg: null,
  showAnswer: false,
  showHint: false,
  streak: 0,
});

function persist() {
  saveCubeSettings({ mode: cubeStore.mode, show2d: cubeStore.show2d });
}

function clearBoard() {
  cubeStore.activeCase = null;
  cubeStore.stack = [];
  cubeStore.moveLog = [];
  cubeStore.done = false;
  cubeStore.statusMsg = null;
  cubeStore.showAnswer = false;
  cubeStore.showHint = false;
}

export function casesForTopic(topic: CubeTopic): CubeCase[] {
  if (topic === 'basics') return BASIC_CASES;
  if (topic === 'triggers') return TRIGGER_CASES;
  if (topic === 'f2l') return F2L_CASES;
  return PLL_CASES;
}

export function setCubeTopic(next: CubeTopic) {
  if (next === cubeStore.topic) return;
  cubeStore.topic = next;
  clearBoard();
}

export function setCubeMode(next: CubeMode) {
  if (next === cubeStore.mode) return;
  cubeStore.mode = next;
  clearBoard();
  persist();
}

export function toggleShow2d() {
  cubeStore.show2d = !cubeStore.show2d;
  persist();
}

export function generateCubeCase(specificId?: string) {
  const pool = casesForTopic(cubeStore.topic);
  const rng = nextRoundRng(`cube-${cubeStore.topic}`);
  let chosen: CubeCase;
  if (specificId) {
    chosen = pool.find((c) => c.id === specificId) ?? pool[0];
  } else {
    const others = pool.length > 1 ? pool.filter((c) => c.id !== cubeStore.activeCase?.id) : pool;
    chosen = others[Math.floor(rng() * others.length)];
  }
  const auf = (cubeStore.topic === 'pll' ? Math.floor(rng() * 4) : 0) as 0 | 1 | 2 | 3;
  cubeStore.round += 1;
  cubeStore.activeCase = chosen;
  cubeStore.aufTurn = auf;
  cubeStore.stack = [buildCaseCube(chosen, auf)];
  cubeStore.moveLog = [];
  cubeStore.done = false;
  cubeStore.statusMsg = null;
  cubeStore.showAnswer = false;
  cubeStore.showHint = false;
}

export function currentCube(): CubeState | null {
  return cubeStore.stack.at(-1) ?? null;
}

export function isGoalReached(cube: CubeState): boolean {
  if (cubeStore.topic === 'f2l') return isF2lSolved(cube);
  if (cubeStore.topic === 'pll') return isSolvedUpToAuf(cube);
  return isSolved(cube);
}

/** Applies a single user move to the live cube. */
export function commitCubeMove(move: CubeMove) {
  const cur = currentCube();
  if (!cur || cubeStore.done) return;
  const next = applyMove(cur, move);
  cubeStore.stack = [...cubeStore.stack, next];
  cubeStore.moveLog = [...cubeStore.moveLog, move];
  cubeStore.statusMsg = null;

  if (cubeStore.mode === 'demo' && cubeStore.topic !== 'pll' && isGoalReached(next)) {
    cubeStore.done = true;
    cubeStore.streak += 1;
    recordChallengeOutcome(`cube-${cubeStore.topic}`, true);
    void recordWorkspaceAttempt({
      module: `cube-${cubeStore.topic}`,
      itemId: cubeStore.activeCase?.id ?? `round-${cubeStore.round}`,
      correct: true,
    });
    cubeStore.statusMsg = {
      kind: 'ok',
      text: `✓ Solved in ${cubeStore.moveLog.length} move${cubeStore.moveLog.length === 1 ? '' : 's'}! (${formatAlg(cubeStore.moveLog)})`,
    };
  }
}

/** Submits a full typed algorithm (e.g. "R U R' U'") one move at a time. */
export function commitCubeAlg(moves: CubeMove[]) {
  for (const m of moves) {
    if (cubeStore.done) break;
    commitCubeMove(m);
  }
}

export function checkCubeSolved() {
  const cur = currentCube();
  if (!cur) return;
  if (isGoalReached(cur)) {
    cubeStore.done = true;
    cubeStore.streak += 1;
    recordChallengeOutcome(`cube-${cubeStore.topic}`, true);
    void recordWorkspaceAttempt({
      module: `cube-${cubeStore.topic}`,
      itemId: cubeStore.activeCase?.id ?? `round-${cubeStore.round}`,
      correct: true,
    });
    cubeStore.statusMsg = {
      kind: 'ok',
      text: `✓ Solved in ${cubeStore.moveLog.length} move${cubeStore.moveLog.length === 1 ? '' : 's'}!`,
    };
  } else {
    cubeStore.statusMsg = {
      kind: 'wrong',
      text:
        cubeStore.topic === 'f2l'
          ? 'Not yet — first two layers (white bottom + bottom 2 rows of all 4 sides) must be solved.'
          : 'Not solved yet — keep going!',
    };
  }
}

/** 2-Sided PLL recognition check (matches case code like "T", "Ua", "Jb"). */
export function submitPllGuess(guessRaw: string): boolean {
  const active = cubeStore.activeCase as PllCase | null;
  if (!active || cubeStore.done) return false;
  const guess = guessRaw.trim().toLowerCase().replace(/-?perm$/i, '');
  if (!guess) return false;
  if (guess === active.code.toLowerCase()) {
    cubeStore.done = true;
    cubeStore.streak += 1;
    recordChallengeOutcome(`cube-${cubeStore.topic}`, true);
    void recordWorkspaceAttempt({
      module: `cube-${cubeStore.topic}`,
      itemId: active.id,
      correct: true,
    });
    cubeStore.statusMsg = {
      kind: 'ok',
      text: `✓ Correct! ${active.name} — ${active.chunks.map((c) => `(${c})`).join(' ')}`,
    };
    return true;
  }
  cubeStore.streak = 0;
  cubeStore.statusMsg = {
    kind: 'wrong',
    text: `✗ Not ${guessRaw.trim().toUpperCase()} — look at the Front & Right blocks/headlights and try again.`,
  };
  return false;
}

export function undoCubeMove() {
  if (cubeStore.stack.length <= 1) return;
  cubeStore.stack = cubeStore.stack.slice(0, -1);
  cubeStore.moveLog = cubeStore.moveLog.slice(0, -1);
  cubeStore.done = false;
  cubeStore.statusMsg = null;
}

export function restartCubeCase() {
  if (cubeStore.stack.length === 0) return;
  cubeStore.stack = [cubeStore.stack[0]];
  cubeStore.moveLog = [];
  cubeStore.done = false;
  cubeStore.statusMsg = null;
}

export function toggleCubeAnswer() {
  cubeStore.showAnswer = !cubeStore.showAnswer;
}

export function toggleCubeHint() {
  cubeStore.showHint = !cubeStore.showHint;
}

export function nextExpectedMoveHint(): string | null {
  if (!cubeStore.activeCase) return null;
  const expected = caseMoves(cubeStore.activeCase);
  const idx = cubeStore.moveLog.length;
  if (idx < expected.length) return formatMove(expected[idx]);
  return null;
}
