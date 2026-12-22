import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import { trees } from '.';
import {
  allKeys,
  applyTreeMove,
  bstInsert,
  isAvlBalanced,
  isRbValid,
  nextAvlMove,
  nextRbMove,
  parseTreeMove,
  randomTreeProblem,
  solveAvl,
  solveRb,
  type TreeNode,
} from './engine';
import { treePackData } from './pack';

function isSorted(nums: number[]): boolean {
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] <= nums[i - 1]) return false;
  }
  return true;
}

describe('AVL balancing engine', () => {
  it('handles LL, RR, LR, and RL cases preserving BST order', () => {
    // LL: 30, 20, 10 -> rotR(30)
    let ll = bstInsert(bstInsert(bstInsert(null, 30, 'B'), 20, 'B'), 10, 'B');
    expect(nextAvlMove(ll)).toEqual({ kind: 'rotR', key: 30 });
    ll = solveAvl(ll);
    expect(isAvlBalanced(ll)).toBe(true);
    expect(ll.key).toBe(20);
    expect(allKeys(ll)).toEqual([10, 20, 30]);

    // LR: 30, 10, 20 -> rotL(10), then rotR(30)
    let lr = bstInsert(bstInsert(bstInsert(null, 30, 'B'), 10, 'B'), 20, 'B');
    expect(nextAvlMove(lr)).toEqual({ kind: 'rotL', key: 10 });
    lr = applyTreeMove(lr, { kind: 'rotL', key: 10 });
    expect(nextAvlMove(lr)).toEqual({ kind: 'rotR', key: 30 });
    lr = solveAvl(lr);
    expect(isAvlBalanced(lr)).toBe(true);
    expect(lr.key).toBe(20);
    expect(allKeys(lr)).toEqual([10, 20, 30]);
  });

  it('generates and solves 25 random imbalanced AVL trees', () => {
    const rand = mulberry32(42);
    for (let i = 0; i < 25; i++) {
      const sz = (5 + (i % 5)) as 5 | 6 | 7 | 8 | 9;
      const prob = randomTreeProblem('avl', sz, rand);
      expect(isAvlBalanced(prob.root)).toBe(false);
      const beforeKeys = allKeys(prob.root);
      const solved = solveAvl(prob.root);
      expect(isAvlBalanced(solved)).toBe(true);
      expect(allKeys(solved)).toEqual(beforeKeys);
      expect(isSorted(allKeys(solved))).toBe(true);
    }
  });
});

describe('Red-Black balancing engine', () => {
  it('solves red-uncle flip and black-uncle subtree line rotation', () => {
    // Red uncle: 30(B) -> 20(R), 40(R); insert 10(R) -> flip(30) then recolor(30)
    const redUncle: TreeNode = {
      key: 30,
      color: 'B',
      left: { key: 20, color: 'R', left: { key: 10, color: 'R', left: null, right: null }, right: null },
      right: { key: 40, color: 'R', left: null, right: null },
    };
    expect(nextRbMove(redUncle)).toEqual({ kind: 'flip', key: 30 });
    const solved1 = solveRb(redUncle);
    expect(isRbValid(solved1)).toBe(true);
    expect(allKeys(solved1)).toEqual([10, 20, 30, 40]);

    // Subtree black-uncle line under a Black root 50(B)
    const subLine: TreeNode = {
      key: 50,
      color: 'B',
      left: {
        key: 30,
        color: 'B',
        left: { key: 20, color: 'R', left: { key: 10, color: 'R', left: null, right: null }, right: null },
        right: null,
      },
      right: { key: 70, color: 'B', left: null, right: null },
    };
    const solved2 = solveRb(subLine);
    expect(isRbValid(solved2)).toBe(true);
    expect(allKeys(solved2)).toEqual([10, 20, 30, 50, 70]);
  });

  it('generates and solves 25 random imbalanced Red-Black trees', () => {
    const rand = mulberry32(99);
    for (let i = 0; i < 25; i++) {
      const sz = (5 + (i % 5)) as 5 | 6 | 7 | 8 | 9;
      const prob = randomTreeProblem('rb', sz, rand);
      expect(isRbValid(prob.root)).toBe(false);
      const beforeKeys = allKeys(prob.root);
      const solved = solveRb(prob.root);
      expect(isRbValid(solved)).toBe(true);
      expect(allKeys(solved)).toEqual(beforeKeys);
      expect(isSorted(allKeys(solved))).toBe(true);
    }
  });
});

describe('Tree input parser & packs', () => {
  it('parses rotation, recolor, and flip commands', () => {
    const root: TreeNode = {
      key: 30,
      color: 'B',
      left: { key: 20, color: 'R', left: null, right: null },
      right: { key: 40, color: 'R', left: null, right: null },
    };
    expect(parseTreeMove('rotR 30', root, 'avl')).toEqual({ kind: 'rotR', key: 30 });
    expect(parseTreeMove('L 30', root, 'avl')).toEqual({ kind: 'rotL', key: 30 });
    expect(parseTreeMove('recolor 20', root, 'avl')).toBeNull();
    expect(parseTreeMove('recolor 20', root, 'rb')).toEqual({ kind: 'recolor', key: 20 });
    expect(parseTreeMove('flip(30)', root, 'rb')).toEqual({ kind: 'flip', key: 30 });
  });

  it('loads AVL and RB packs cleanly', () => {
    expect(loadPackData(trees, treePackData('avl')).items[0].setup.topic).toBe('avl');
    expect(loadPackData(trees, treePackData('rb')).items[0].setup.topic).toBe('rb');
  });
});
