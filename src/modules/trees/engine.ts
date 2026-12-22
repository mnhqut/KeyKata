// Pure AVL and Red-Black tree balancing engine (insert-induced imbalance drills).

export type TreeTopic = 'avl' | 'rb';
export type TreeColor = 'R' | 'B';
export type TreeSize = 5 | 6 | 7 | 8 | 9;

export const TREE_SIZES: TreeSize[] = [5, 6, 7, 8, 9];

export interface TreeNode {
  key: number;
  color: TreeColor;
  left: TreeNode | null;
  right: TreeNode | null;
}

export type TreeMove =
  | { kind: 'rotL'; key: number }
  | { kind: 'rotR'; key: number }
  | { kind: 'recolor'; key: number }
  | { kind: 'flip'; key: number }; // RB color flip: gp -> R, gp.left -> B, gp.right -> B

export interface TreeProblem {
  root: TreeNode;
  insertedKey: number;
}

// ─── Tree Helpers ────────────────────────────────────────────────────────────

export function height(n: TreeNode | null): number {
  if (!n) return 0;
  return 1 + Math.max(height(n.left), height(n.right));
}

export function balanceFactor(n: TreeNode | null): number {
  if (!n) return 0;
  return height(n.left) - height(n.right);
}

export function findNode(root: TreeNode | null, key: number): TreeNode | null {
  if (!root) return null;
  if (root.key === key) return root;
  return key < root.key ? findNode(root.left, key) : findNode(root.right, key);
}

export function allKeys(root: TreeNode | null): number[] {
  if (!root) return [];
  return [...allKeys(root.left), root.key, ...allKeys(root.right)];
}

/** Standard BST insert (new node is always Red for RB, Black for AVL). */
export function bstInsert(root: TreeNode | null, key: number, color: TreeColor = 'R'): TreeNode {
  if (!root) return { key, color, left: null, right: null };
  if (key < root.key) return { ...root, left: bstInsert(root.left, key, color) };
  if (key > root.key) return { ...root, right: bstInsert(root.right, key, color) };
  return root;
}

function mapNode(root: TreeNode | null, key: number, fn: (n: TreeNode) => TreeNode): TreeNode | null {
  if (!root) return null;
  if (root.key === key) return fn(root);
  if (key < root.key) return { ...root, left: mapNode(root.left, key, fn) };
  return { ...root, right: mapNode(root.right, key, fn) };
}

export function rotateLeft(n: TreeNode): TreeNode {
  if (!n.right) return n;
  const r = n.right;
  return {
    ...r,
    left: { ...n, right: r.left },
  };
}

export function rotateRight(n: TreeNode): TreeNode {
  if (!n.left) return n;
  const l = n.left;
  return {
    ...l,
    right: { ...n, left: l.right },
  };
}

export function moveProblem(root: TreeNode | null, move: TreeMove, topic: TreeTopic): string | null {
  if (!root) return 'Tree is empty.';
  const target = findNode(root, move.key);
  if (!target) return `Node ${move.key} is not in the tree.`;
  if (move.kind === 'rotL' && !target.right) {
    return `Cannot left-rotate ${move.key}: it has no right child.`;
  }
  if (move.kind === 'rotR' && !target.left) {
    return `Cannot right-rotate ${move.key}: it has no left child.`;
  }
  if (topic === 'avl' && (move.kind === 'recolor' || move.kind === 'flip')) {
    return 'Recolor / Flip is only used in Red-Black trees.';
  }
  if (move.kind === 'flip' && (!target.left || !target.right)) {
    return `Cannot color-flip ${move.key}: it needs both a left and right child.`;
  }
  return null;
}

export function applyTreeMove(root: TreeNode, move: TreeMove): TreeNode {
  return (
    mapNode(root, move.key, (n) => {
      if (move.kind === 'rotL') return rotateLeft(n);
      if (move.kind === 'rotR') return rotateRight(n);
      if (move.kind === 'recolor') return { ...n, color: n.color === 'R' ? 'B' : 'R' };
      // flip: grandparent flips to Red, both children flip to Black
      return {
        ...n,
        color: 'R',
        left: n.left ? { ...n.left, color: 'B' } : null,
        right: n.right ? { ...n.right, color: 'B' } : null,
      };
    }) ?? root
  );
}

export function sameTreeMove(a: TreeMove, b: TreeMove): boolean {
  return a.kind === b.kind && a.key === b.key;
}

export function formatTreeMove(m: TreeMove): string {
  if (m.kind === 'rotL') return `rotL(${m.key})`;
  if (m.kind === 'rotR') return `rotR(${m.key})`;
  if (m.kind === 'recolor') return `recolor(${m.key})`;
  return `flip(${m.key})`;
}

/** Forgiving parser: accepts "rotL 30", "rotL(30)", "left 30", "L 30", "rotR 20", "recolor 15", "flip 40". */
export function parseTreeMove(raw: string, root: TreeNode | null, topic: TreeTopic): TreeMove | null {
  const s = raw.trim().toLowerCase();
  if (!s || !root) return null;
  const m = /^(rotl|left|l|rotr|right|r|recolor|color|c|flip|f)[\s(]*(\d+)\)?$/.exec(s);
  if (!m) return null;
  const op = m[1];
  const key = Number(m[2]);
  const kind: TreeMove['kind'] =
    op === 'rotl' || op === 'left' || op === 'l'
      ? 'rotL'
      : op === 'rotr' || op === 'right' || op === 'r'
        ? 'rotR'
        : op === 'flip' || op === 'f'
          ? 'flip'
          : 'recolor';
  const move: TreeMove = { kind, key };
  return moveProblem(root, move, topic) === null ? move : null;
}

// ─── AVL Analysis & Solver ───────────────────────────────────────────────────

export function findLowestUnbalanced(n: TreeNode | null): TreeNode | null {
  if (!n) return null;
  const leftHit = findLowestUnbalanced(n.left);
  if (leftHit) return leftHit;
  const rightHit = findLowestUnbalanced(n.right);
  if (rightHit) return rightHit;
  return Math.abs(balanceFactor(n)) > 1 ? n : null;
}

export function isAvlBalanced(root: TreeNode | null): boolean {
  return findLowestUnbalanced(root) === null;
}

export function nextAvlMove(root: TreeNode | null): TreeMove | null {
  const z = findLowestUnbalanced(root);
  if (!z) return null;
  const bf = balanceFactor(z);
  if (bf > 1 && z.left) {
    // LR case: rotate left child first, then next step does rotR(z)
    if (balanceFactor(z.left) < 0) return { kind: 'rotL', key: z.left.key };
    return { kind: 'rotR', key: z.key };
  }
  if (bf < -1 && z.right) {
    // RL case: rotate right child first, then next step does rotL(z)
    if (balanceFactor(z.right) > 0) return { kind: 'rotR', key: z.right.key };
    return { kind: 'rotL', key: z.key };
  }
  return null;
}

export function solveAvl(root: TreeNode): TreeNode {
  let cur = root;
  for (let i = 0; i < 20; i++) {
    const m = nextAvlMove(cur);
    if (!m) break;
    cur = applyTreeMove(cur, m);
  }
  return cur;
}

// ─── Red-Black Analysis & Solver ─────────────────────────────────────────────

/** Returns black-height if uniform across subtree, or -1 if a black-height mismatch exists. */
export function blackHeight(n: TreeNode | null): number {
  if (!n) return 1;
  const lh = blackHeight(n.left);
  const rh = blackHeight(n.right);
  if (lh === -1 || rh === -1 || lh !== rh) return -1;
  return lh + (n.color === 'B' ? 1 : 0);
}

interface RedRedContext {
  child: TreeNode;
  parent: TreeNode;
  gp: TreeNode | null;
  uncle: TreeNode | null;
  parentIsLeft: boolean;
  childIsLeft: boolean;
}

function findRedRed(
  n: TreeNode | null,
  parent: TreeNode | null = null,
  gp: TreeNode | null = null,
  parentIsLeft = false,
): RedRedContext | null {
  if (!n) return null;
  const leftHit = findRedRed(n.left, n, parent, true);
  if (leftHit) return leftHit;
  const rightHit = findRedRed(n.right, n, parent, false);
  if (rightHit) return rightHit;
  if (n.color === 'R' && parent && parent.color === 'R') {
    const uncle = gp ? (parentIsLeft ? gp.right : gp.left) : null;
    return {
      child: n,
      parent,
      gp,
      uncle,
      parentIsLeft,
      childIsLeft: parent.left?.key === n.key,
    };
  }
  return null;
}

/** Finds a node whose two subtrees have different black-heights (after a rotation awaiting recolor). */
function findBhMismatch(n: TreeNode | null): { node: TreeNode; heavySide: 'left' | 'right' } | null {
  if (!n) return null;
  const lh = blackHeight(n.left);
  const rh = blackHeight(n.right);
  if (lh !== -1 && rh !== -1 && lh !== rh) {
    return { node: n, heavySide: lh > rh ? 'left' : 'right' };
  }
  return findBhMismatch(n.left) ?? findBhMismatch(n.right);
}

export function rbViolations(root: TreeNode | null): string[] {
  if (!root) return [];
  const out: string[] = [];
  if (root.color === 'R') out.push(`Root (${root.key}) must be Black`);
  const rr = findRedRed(root);
  if (rr) out.push(`Red-Red violation: ${rr.parent.key} → ${rr.child.key}`);
  if (blackHeight(root) === -1) out.push('Black-height is not equal on all root-to-leaf paths');
  return out;
}

export function isRbValid(root: TreeNode | null): boolean {
  return rbViolations(root).length === 0;
}

export function nextRbMove(root: TreeNode | null): TreeMove | null {
  if (!root) return null;
  const rr = findRedRed(root);
  if (rr) {
    // Just after a Case 3 rotation, parent (still Red) has mismatched child black-heights -> recolor parent Black.
    if (blackHeight(rr.parent.left) !== blackHeight(rr.parent.right)) {
      return { kind: 'recolor', key: rr.parent.key };
    }
    // If parent is the root (no grandparent), just recolor root to Black.
    if (!rr.gp) return { kind: 'recolor', key: rr.parent.key };
    // Case 1: Red uncle -> color flip on grandparent
    if (rr.uncle && rr.uncle.color === 'R') {
      return { kind: 'flip', key: rr.gp.key };
    }
    // Case 2: Black uncle, triangle -> rotate parent into a line
    if (rr.parentIsLeft && !rr.childIsLeft) return { kind: 'rotL', key: rr.parent.key };
    if (!rr.parentIsLeft && rr.childIsLeft) return { kind: 'rotR', key: rr.parent.key };
    // Case 3: Black uncle, line -> if gp is Black, rotate gp first; after rotation parent is Red with Red child & Black sibling gp
    if (rr.gp.color === 'B') {
      return rr.parentIsLeft ? { kind: 'rotR', key: rr.gp.key } : { kind: 'rotL', key: rr.gp.key };
    }
    // Fallback: recolor parent
    return { kind: 'recolor', key: rr.parent.key };
  }

  // After Case 3 rotation (e.g., p=R promoted above c=R and gp=B):
  // If a Red node was just recolored Black, its old gp child (still Black) has +1 black-height -> recolor that Black child Red!
  const mismatch = findBhMismatch(root);
  if (mismatch) {
    const heavyChild = mismatch.heavySide === 'left' ? mismatch.node.left : mismatch.node.right;
    if (heavyChild && heavyChild.color === 'B') {
      return { kind: 'recolor', key: heavyChild.key };
    }
  }

  // Case 0: Root is Red
  if (root.color === 'R') return { kind: 'recolor', key: root.key };
  return null;
}

export function solveRb(root: TreeNode): TreeNode {
  let cur = root;
  for (let i = 0; i < 30; i++) {
    const m = nextRbMove(cur);
    if (!m) break;
    cur = applyTreeMove(cur, m);
  }
  return cur;
}

// ─── Random Imbalanced Problem Generator ─────────────────────────────────────

export function randomTreeProblem(
  topic: TreeTopic,
  size: TreeSize,
  rand: () => number = Math.random,
): TreeProblem {
  const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

  for (let attempt = 0; attempt < 120; attempt++) {
    const used = new Set<number>();
    const pickKey = () => {
      let k = randInt(5, 95);
      while (used.has(k)) k = randInt(1, 99);
      used.add(k);
      return k;
    };

    // Build a valid balanced tree of (size - 1) nodes first.
    let tree: TreeNode | null = null;
    for (let i = 0; i < size - 1; i++) {
      const k = pickKey();
      tree = bstInsert(tree, k, topic === 'rb' ? 'R' : 'B');
      tree = topic === 'avl' ? solveAvl(tree) : solveRb(tree);
    }

    // Try inserting one new key that triggers a real violation (and solves cleanly).
    for (let tries = 0; tries < 25; tries++) {
      const ins = pickKey();
      const candidate = bstInsert(tree, ins, topic === 'rb' ? 'R' : 'B');
      if (topic === 'avl') {
        if (!isAvlBalanced(candidate) && isAvlBalanced(solveAvl(candidate))) {
          return { root: candidate, insertedKey: ins };
        }
      } else {
        // Prefer interesting RB cases (red-red violation, not just root-is-red)
        if (!isRbValid(candidate) && findRedRed(candidate) !== null && isRbValid(solveRb(candidate))) {
          return { root: candidate, insertedKey: ins };
        }
      }
    }
  }

  // Guaranteed fallback problem
  if (topic === 'avl') {
    let t: TreeNode = { key: 30, color: 'B', left: { key: 20, color: 'B', left: null, right: null }, right: null };
    t = bstInsert(t, 10, 'B');
    return { root: t, insertedKey: 10 };
  }
  const rb: TreeNode = {
    key: 30,
    color: 'B',
    left: { key: 20, color: 'R', left: { key: 10, color: 'R', left: null, right: null }, right: null },
    right: null,
  };
  return { root: rb, insertedKey: 10 };
}

// ─── Layout for SVG Rendering ────────────────────────────────────────────────

export interface PositionedNode {
  key: number;
  color: TreeColor;
  bf: number;
  x: number;
  y: number;
  parentX: number | null;
  parentY: number | null;
}

export function layoutTree(root: TreeNode | null): { nodes: PositionedNode[]; width: number; height: number } {
  if (!root) return { nodes: [], width: 420, height: 220 };
  const keys = allKeys(root);
  const count = keys.length;
  const maxDepth = height(root);
  const width = Math.max(360, count * 56 + 40);
  const svgHeight = Math.max(200, maxDepth * 62 + 44);
  const xStep = (width - 60) / Math.max(1, count - 1);
  const xByKey = new Map<number, number>();
  keys.forEach((k, idx) => {
    xByKey.set(k, count === 1 ? width / 2 : 30 + idx * xStep);
  });

  const nodes: PositionedNode[] = [];
  const walk = (n: TreeNode | null, depth: number, px: number | null, py: number | null) => {
    if (!n) return;
    const x = xByKey.get(n.key)!;
    const y = 38 + depth * 60;
    nodes.push({ key: n.key, color: n.color, bf: balanceFactor(n), x, y, parentX: px, parentY: py });
    walk(n.left, depth + 1, x, y);
    walk(n.right, depth + 1, x, y);
  };
  walk(root, 0, null, null);
  return { nodes, width, height: svgHeight };
}
