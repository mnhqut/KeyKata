import type { SkillModule } from '../../core/types';
import MatchView from './MatchView.svelte';
import CountView from './CountView.svelte';
import ReachView from './ReachView.svelte';
import RewriteView from './RewriteView.svelte';
import { applyCount, applyMatch, isAllFound, isCounted, matchSetupSchema, type MatchState } from './match';
import { applyReach, isReached, reachSetupSchema, type ReachState } from './reach';
import { applyRewrite, isRewritten, prepareRewrite, rewriteSetupSchema, type RewriteState } from './rewrite';

/** Reach the state: type rule labels until the term is a state the search asks for. */
export const reachTheState: SkillModule<ReachState> = {
  id: 'maude-reach',
  title: 'Reach the state',
  answerKind: 'text',
  setupSchema: reachSetupSchema,
  apply: applyReach,
  matches: isReached,
  isError: (_, after) => after.slip,
  demoStepMs: 150,
  View: ReachView,
};

/** Count the matches: how many ways a pattern matches a term under assoc, comm and id. */
export const countTheMatches: SkillModule<MatchState> = {
  id: 'maude-count',
  title: 'Count the matches',
  answerKind: 'text',
  setupSchema: matchSetupSchema,
  apply: applyCount,
  matches: isCounted,
  isError: (_, after) => after.slip,
  demoStepMs: 600,
  View: CountView,
};

/** Find the matches: type every substitution that makes the pattern equal to the term. */
export const findTheMatches: SkillModule<MatchState> = {
  id: 'maude-match',
  title: 'Find the matches',
  answerKind: 'text',
  setupSchema: matchSetupSchema,
  apply: applyMatch,
  matches: isAllFound,
  isError: (_, after) => after.slip,
  demoStepMs: 150,
  View: MatchView,
};

/** Be the rewriter: do by hand what `reduce` does. */
export const beTheRewriter: SkillModule<RewriteState> = {
  id: 'maude-rewrite',
  title: 'Be the rewriter',
  answerKind: 'text',
  setupSchema: rewriteSetupSchema,
  prepare: prepareRewrite,
  apply: applyRewrite,
  matches: isRewritten,
  demoStepMs: 150,
  View: RewriteView,
};
