import type { SkillModule } from '../../core/types';
import LatexView from './LatexView.svelte';
import { applyLatex, latexSetupSchema, matchesLatex, type LatexState } from './model';

export const latex: SkillModule<LatexState> = {
  id: 'latex',
  title: 'LaTeX',
  answerKind: 'text',
  setupSchema: latexSetupSchema,
  apply: applyLatex,
  matches: matchesLatex,
  demoStepMs: 150,
  View: LatexView,
};
