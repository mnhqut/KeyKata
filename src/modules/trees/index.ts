import type { SkillModule } from '../../core/types';
import { applyTree, isTreeError, matchesTree, treeSetupSchema, type TreeModuleState } from './model';
import TreesView from './TreesView.svelte';

/** Self-balancing BST trainer: AVL & Red-Black tree rotations and recoloring. */
export const trees: SkillModule<TreeModuleState> = {
  id: 'trees',
  title: 'Trees',
  answerKind: 'text',
  setupSchema: treeSetupSchema,
  apply: applyTree,
  matches: matchesTree,
  isError: isTreeError,
  answerInView: true,
  demoStepMs: 500,
  View: TreesView,
};
