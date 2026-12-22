import type { SkillModule } from '../../core/types';
import LinearAlgebraView from './LinearAlgebraView.svelte';
import {
  applyLinearAlgebra,
  isLinearAlgebraError,
  linearAlgebraSetupSchema,
  matchesLinearAlgebra,
  type LinearAlgebraState,
} from './model';

/** Gaussian elimination trainer with unified Demo & Practice modes. */
export const linearAlgebra: SkillModule<LinearAlgebraState> = {
  id: 'linear-algebra',
  title: 'Linear Algebra',
  answerKind: 'text',
  setupSchema: linearAlgebraSetupSchema,
  apply: applyLinearAlgebra,
  matches: matchesLinearAlgebra,
  isError: isLinearAlgebraError,
  answerInView: true,
  demoStepMs: 500,
  View: LinearAlgebraView,
};
