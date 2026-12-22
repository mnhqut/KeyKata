import { recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  applyOp,
  formatFrac,
  formatOp,
  goalReached,
  nextStep,
  randomMatrix,
  sameOp,
  type Goal,
  type Matrix,
  type MatrixSize,
  type RowOp,
} from './math';
import { loadLinAlgSettings, saveLinAlgSettings, type LinAlgMode, type LinAlgTopic } from './settings';
import {
  applyPivot,
  extractSolution,
  formatPivot,
  isOptimal,
  nextSimplexPivot,
  randomLP,
  samePivot,
  type SimplexPivot,
  type SimplexSize,
  type SimplexTableau,
} from './simplex';

export interface HistoryStep {
  op: RowOp;
  matrix: Matrix;
}

export interface SimplexHistoryStep {
  pivot: SimplexPivot;
  tableau: SimplexTableau;
}

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadLinAlgSettings();

/** Shared reactive store so header (demo={true}) and workspace (demo={false}) stay in sync. */
export const store = $state<{
  topic: LinAlgTopic;
  mode: LinAlgMode;
  size: MatrixSize;
  goal: Goal;
  simplexSize: SimplexSize;
  // Gaussian state
  start: Matrix | null;
  history: HistoryStep[];
  // Simplex state
  simplexStart: SimplexTableau | null;
  simplexHistory: SimplexHistoryStep[];
  // Shared session UI state
  round: number;
  done: boolean;
  statusMsg: StatusBanner | null;
  showAnswer: boolean;
  showHint: boolean;
  hintsUsed: number;
}>({
  topic: initial.topic,
  mode: initial.mode,
  size: initial.size,
  goal: initial.goal,
  simplexSize: initial.simplexSize,
  start: null,
  history: [],
  simplexStart: null,
  simplexHistory: [],
  round: 0,
  done: false,
  statusMsg: null,
  showAnswer: false,
  showHint: false,
  hintsUsed: 0,
});

function persist() {
  saveLinAlgSettings({
    topic: store.topic,
    mode: store.mode,
    size: store.size,
    goal: store.goal,
    simplexSize: store.simplexSize,
  });
}

function clearBoard() {
  store.start = null;
  store.history = [];
  store.simplexStart = null;
  store.simplexHistory = [];
  store.done = false;
  store.statusMsg = null;
  store.showAnswer = false;
  store.showHint = false;
  store.hintsUsed = 0;
}

export function setTopic(next: LinAlgTopic) {
  if (next === store.topic) return;
  store.topic = next;
  clearBoard();
  persist();
}

export function setMode(next: LinAlgMode) {
  if (next === store.mode) return;
  store.mode = next;
  clearBoard();
  persist();
}

export function setSize(next: MatrixSize) {
  store.size = next;
  clearBoard();
  persist();
}

export function setSimplexSize(next: SimplexSize) {
  store.simplexSize = next;
  clearBoard();
  persist();
}

export function setGoal(next: Goal) {
  if (next === store.goal) return;
  store.goal = next;
  clearBoard();
  persist();
}

export function generateProblem() {
  store.round += 1;
  store.done = false;
  store.statusMsg = null;
  store.showAnswer = false;
  store.showHint = false;
  store.hintsUsed = 0;
  if (store.topic === 'gaussian') {
    store.start = randomMatrix(store.size[0], store.size[1], store.goal);
    store.history = [];
    store.simplexStart = null;
    store.simplexHistory = [];
  } else {
    store.simplexStart = randomLP(store.simplexSize[0], store.simplexSize[1]);
    store.simplexHistory = [];
    store.start = null;
    store.history = [];
  }
}

export function currentMatrix(): Matrix | null {
  if (!store.start) return null;
  return store.history.at(-1)?.matrix ?? store.start;
}

export function currentTableau(): SimplexTableau | null {
  if (!store.simplexStart) return null;
  return store.simplexHistory.at(-1)?.tableau ?? store.simplexStart;
}

/** Applies a Gaussian row operation in Demo or Practice mode. */
export function submitOp(op: RowOp): boolean {
  const cur = currentMatrix();
  if (!cur || store.done) return false;

  if (store.mode === 'demo') {
    const expected = nextStep(cur, store.goal);
    if (!expected) return false;
    if (!sameOp(op, expected)) {
      store.statusMsg = {
        kind: 'wrong',
        text: `✗ You entered ${formatOp(op)} — watch the animation and try again.`,
      };
      return false;
    }
    const next = applyOp(cur, op);
    store.history = [...store.history, { op, matrix: next }];
    store.showAnswer = false;
    store.showHint = false;
    if (goalReached(next, store.goal)) {
      store.done = true;
      store.statusMsg = {
        kind: 'ok',
        text: `✓ Matrix reached ${store.goal} in ${store.history.length} step${store.history.length === 1 ? '' : 's'}!`,
      };
    } else {
      store.statusMsg = {
        kind: 'ok',
        text: `✓ ${formatOp(op)} — moving to the next step.`,
      };
    }
    return true;
  }

  const next = applyOp(cur, op);
  store.history = [...store.history, { op, matrix: next }];
  store.statusMsg = null;
  store.showHint = false;
  return true;
}

function formatSolutionSummary(t: SimplexTableau): string {
  const { x, z } = extractSolution(t);
  const xs = x.map((v, i) => `x${i + 1} = ${formatFrac(v)}`).join(', ');
  return `z* = ${formatFrac(z)} (${xs})`;
}

/** Applies a Simplex pivot in Demo or Practice mode. */
export function submitPivot(pivot: SimplexPivot): boolean {
  const cur = currentTableau();
  if (!cur || store.done) return false;

  if (store.mode === 'demo') {
    const expected = nextSimplexPivot(cur);
    if (!expected) return false;
    if (!samePivot(pivot, expected)) {
      store.statusMsg = {
        kind: 'wrong',
        text: `✗ You chose ${formatPivot(cur, pivot)} — watch the animation and try again.`,
      };
      return false;
    }
    const next = applyPivot(cur, pivot);
    store.simplexHistory = [...store.simplexHistory, { pivot, tableau: next }];
    store.showAnswer = false;
    store.showHint = false;
    if (isOptimal(next)) {
      store.done = true;
      store.statusMsg = {
        kind: 'ok',
        text: `✓ Optimal in ${store.simplexHistory.length} pivot${store.simplexHistory.length === 1 ? '' : 's'}! ${formatSolutionSummary(next)}`,
      };
    } else {
      store.statusMsg = {
        kind: 'ok',
        text: `✓ ${formatPivot(cur, pivot)} — moving to the next pivot.`,
      };
    }
    return true;
  }

  // Practice mode: computer computes the pivoted tableau; user decides when it's optimal.
  const next = applyPivot(cur, pivot);
  store.simplexHistory = [...store.simplexHistory, { pivot, tableau: next }];
  store.statusMsg = null;
  store.showHint = false;
  return true;
}

export function undoStep() {
  if (store.topic === 'gaussian') {
    if (store.history.length === 0) return;
    store.history = store.history.slice(0, -1);
  } else {
    if (store.simplexHistory.length === 0) return;
    store.simplexHistory = store.simplexHistory.slice(0, -1);
  }
  store.done = false;
  store.statusMsg = null;
  store.showAnswer = false;
}

export function restartProblem() {
  if (store.topic === 'gaussian') {
    store.history = [];
  } else {
    store.simplexHistory = [];
  }
  store.done = false;
  store.statusMsg = null;
  store.showAnswer = false;
  store.showHint = false;
}

export function declareDone() {
  if (store.topic === 'gaussian') {
    const cur = currentMatrix();
    if (!cur) return;
    if (goalReached(cur, store.goal)) {
      store.done = true;
      recordChallengeOutcome('linear-algebra', store.hintsUsed === 0);
      void recordWorkspaceAttempt({
        module: 'linear-algebra',
        itemId: `gaussian-${store.goal}-${store.round}`,
        correct: true,
        errors: store.hintsUsed,
      });
      const steps = store.history.length;
      const hints = store.hintsUsed;
      store.statusMsg = {
        kind: 'ok',
        text: `✓ Correct! In ${store.goal} after ${steps} step${steps === 1 ? '' : 's'}${hints ? ` (${hints} hint${hints === 1 ? '' : 's'})` : ''}.`,
      };
    } else {
      store.statusMsg = {
        kind: 'wrong',
        text: `Not yet in ${store.goal} — keep reducing!`,
      };
    }
    return;
  }

  const cur = currentTableau();
  if (!cur) return;
  if (isOptimal(cur)) {
    store.done = true;
    recordChallengeOutcome('linear-algebra-simplex', store.hintsUsed === 0);
    void recordWorkspaceAttempt({
      module: 'linear-algebra-simplex',
      itemId: `simplex-${store.round}`,
      correct: true,
      errors: store.hintsUsed,
    });
    const steps = store.simplexHistory.length;
    const hints = store.hintsUsed;
    store.statusMsg = {
      kind: 'ok',
      text: `✓ Optimal after ${steps} pivot${steps === 1 ? '' : 's'}${hints ? ` (${hints} hint${hints === 1 ? '' : 's'})` : ''}! ${formatSolutionSummary(cur)}`,
    };
  } else {
    store.statusMsg = {
      kind: 'wrong',
      text: 'Not yet optimal — there is still a negative entry in the Z row!',
    };
  }
}

export function toggleAnswer() {
  store.showAnswer = !store.showAnswer;
}

export function toggleHint() {
  if (!store.showHint) store.hintsUsed += 1;
  store.showHint = !store.showHint;
}
