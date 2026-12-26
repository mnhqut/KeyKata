import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const treesGuides: Record<string, SkillGuideData> = {
  'trees-avl': {
    summary:
      'AVL trees are self-balancing binary search trees that keep every node’s height difference (balance factor = height(left) − height(right)) in {−1, 0, +1}, guaranteeing O(log n) search.',
    steps: [
      'Check balance factors from the bottom up to find the lowest unbalanced node (|bf| = 2).',
      'Identify the imbalance shape: LL (left-left), RR (right-right), LR (left-right), or RL (right-left).',
      'Apply a single rotation for LL (Rotate Right) or RR (Rotate Left).',
      'Apply a double rotation for LR (Left on child, then Right) or RL (Right on child, then Left).',
    ],
    howToUse:
      'Pick Demo or Practice and click Generate. Select a node on the tree and click Rotate Left or Rotate Right to restore balance. Unbalanced nodes are highlighted when needed.',
    tips: [
      'LL → Right rotation · RR → Left rotation',
      'LR → Left on left child, then Right · RL → Right on right child, then Left',
    ],
  },
  'trees-rb': {
    summary:
      'Red-Black trees maintain approximate balance using node colors (Red/Black) so the longest root-to-leaf path is at most twice the shortest, ensuring O(log n) operations with fewer rotations than AVL.',
    steps: [
      'Find a Red-Red violation (a Red node with a Red parent).',
      'Case 1 (Red uncle): recolor parent & uncle Black, and grandparent Red (root always stays Black).',
      'Case 2 (Black uncle, triangle shape): rotate parent to turn it into a straight line.',
      'Case 3 (Black uncle, straight line): rotate grandparent and swap colors of old parent and grandparent.',
    ],
    howToUse:
      'Pick Demo or Practice and click Generate. Click any node on the tree to Recolor, Rotate Left, or Rotate Right until all Red-Black invariants hold, then click Done.',
    tips: [
      'Invariants: Root is Black · No Red parent with Red child · Equal Black-height on every path.',
    ],
  },
};
