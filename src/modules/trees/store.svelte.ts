import { recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  applyTreeMove,
  formatTreeMove,
  isAvlBalanced,
  isRbValid,
  moveProblem,
  nextAvlMove,
  nextRbMove,
  randomTreeProblem,
  rbViolations,
  sameTreeMove,
  type TreeMove,
  type TreeNode,
  type TreeSize,
  type TreeTopic,
} from './engine';
import { loadTreeSettings, saveTreeSettings, type TreeMode } from './settings';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadTreeSettings();

export const treeStore = $state<{
  topic: TreeTopic;
  mode: TreeMode;
  size: TreeSize;
  insertedKey: number | null;
  stack: TreeNode[];
  round: number;
  done: boolean;
  statusMsg: StatusBanner | null;
  showAnswer: boolean;
  showHint: boolean;
  hintsUsed: number;
}>({
  topic: 'avl',
  mode: initial.mode,
  size: initial.size,
  insertedKey: null,
  stack: [],
  round: 0,
  done: false,
  statusMsg: null,
  showAnswer: false,
  showHint: false,
  hintsUsed: 0,
});

function persist() {
  saveTreeSettings({ mode: treeStore.mode, size: treeStore.size });
}

function clearBoard() {
  treeStore.insertedKey = null;
  treeStore.stack = [];
  treeStore.done = false;
  treeStore.statusMsg = null;
  treeStore.showAnswer = false;
  treeStore.showHint = false;
  treeStore.hintsUsed = 0;
}

export function setTreeTopic(next: TreeTopic) {
  if (next === treeStore.topic) return;
  treeStore.topic = next;
  clearBoard();
}

export function setTreeMode(next: TreeMode) {
  if (next === treeStore.mode) return;
  treeStore.mode = next;
  clearBoard();
  persist();
}

export function setTreeSize(next: TreeSize) {
  treeStore.size = next;
  clearBoard();
  persist();
}

export function generateTree() {
  const prob = randomTreeProblem(treeStore.topic, treeStore.size);
  treeStore.round += 1;
  treeStore.insertedKey = prob.insertedKey;
  treeStore.stack = [prob.root];
  treeStore.done = false;
  treeStore.statusMsg = null;
  treeStore.showAnswer = false;
  treeStore.showHint = false;
  treeStore.hintsUsed = 0;
}

export function currentTree(): TreeNode | null {
  return treeStore.stack.at(-1) ?? null;
}

export function nextExpectedMove(root: TreeNode | null): TreeMove | null {
  if (!root) return null;
  return treeStore.topic === 'avl' ? nextAvlMove(root) : nextRbMove(root);
}

export function isTreeSolved(root: TreeNode | null): boolean {
  if (!root) return false;
  return treeStore.topic === 'avl' ? isAvlBalanced(root) : isRbValid(root);
}

export function submitTreeMove(move: TreeMove): boolean {
  const cur = currentTree();
  if (!cur || treeStore.done) return false;
  const err = moveProblem(cur, move, treeStore.topic);
  if (err) {
    treeStore.statusMsg = { kind: 'wrong', text: `✗ ${err}` };
    return false;
  }

  if (treeStore.mode === 'demo') {
    const expected = nextExpectedMove(cur);
    if (!expected) return false;
    if (!sameTreeMove(move, expected)) {
      treeStore.statusMsg = {
        kind: 'wrong',
        text: `✗ You chose ${formatTreeMove(move)} — watch the animation and try again.`,
      };
      return false;
    }
    const next = applyTreeMove(cur, move);
    treeStore.stack = [...treeStore.stack, next];
    treeStore.showAnswer = false;
    treeStore.showHint = false;
    if (isTreeSolved(next)) {
      treeStore.done = true;
      recordChallengeOutcome(`trees-${treeStore.topic}`, treeStore.hintsUsed === 0);
      void recordWorkspaceAttempt({
        module: `trees-${treeStore.topic}`,
        itemId: `${treeStore.topic}-${treeStore.round}`,
        correct: true,
        errors: treeStore.hintsUsed,
      });
      treeStore.statusMsg = {
        kind: 'ok',
        text: `✓ ${treeStore.topic === 'avl' ? 'AVL' : 'Red-Black'} tree is balanced in ${treeStore.stack.length - 1} step${treeStore.stack.length - 1 === 1 ? '' : 's'}!`,
      };
    } else {
      treeStore.statusMsg = { kind: 'ok', text: `✓ ${formatTreeMove(move)} — next step!` };
    }
    return true;
  }

  const next = applyTreeMove(cur, move);
  treeStore.stack = [...treeStore.stack, next];
  treeStore.statusMsg = null;
  treeStore.showHint = false;
  return true;
}

export function undoTreeStep() {
  if (treeStore.stack.length <= 1) return;
  treeStore.stack = treeStore.stack.slice(0, -1);
  treeStore.done = false;
  treeStore.statusMsg = null;
  treeStore.showAnswer = false;
}

export function restartTree() {
  if (treeStore.stack.length === 0) return;
  treeStore.stack = [treeStore.stack[0]];
  treeStore.done = false;
  treeStore.statusMsg = null;
  treeStore.showAnswer = false;
  treeStore.showHint = false;
}

export function declareTreeBalanced() {
  const cur = currentTree();
  if (!cur) return;
  if (isTreeSolved(cur)) {
    treeStore.done = true;
    recordChallengeOutcome(`trees-${treeStore.topic}`, treeStore.hintsUsed === 0);
    void recordWorkspaceAttempt({
      module: `trees-${treeStore.topic}`,
      itemId: `${treeStore.topic}-${treeStore.round}`,
      correct: true,
      errors: treeStore.hintsUsed,
    });
    const steps = treeStore.stack.length - 1;
    treeStore.statusMsg = {
      kind: 'ok',
      text: `✓ Valid ${treeStore.topic === 'avl' ? 'AVL' : 'Red-Black'} tree after ${steps} step${steps === 1 ? '' : 's'}${treeStore.hintsUsed ? ` (${treeStore.hintsUsed} hint${treeStore.hintsUsed === 1 ? '' : 's'})` : ''}!`,
    };
    return;
  }
  const detail =
    treeStore.topic === 'avl'
      ? 'Not balanced yet — at least one node still has |bf| > 1.'
      : `Not valid yet — ${rbViolations(cur)[0] ?? 'check Red-Black invariants'}.`;
  treeStore.statusMsg = { kind: 'wrong', text: detail };
}

export function toggleTreeAnswer() {
  treeStore.showAnswer = !treeStore.showAnswer;
}

export function toggleTreeHint() {
  if (!treeStore.showHint) treeStore.hintsUsed += 1;
  treeStore.showHint = !treeStore.showHint;
}
