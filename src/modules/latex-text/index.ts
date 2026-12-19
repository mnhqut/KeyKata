import type { SkillModule } from '../../core/types';
import { applyLatex, latexSetupSchema, type LatexState } from '../latex/model';
import DocView from './DocView.svelte';

/** Document markup is plain text: only runs of whitespace are loosened, unlike math where spacing never matters. */
export const sameDocSource = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

export const latexText: SkillModule<LatexState> = {
  id: 'latex-text',
  title: 'LaTeX text',
  answerKind: 'text',
  setupSchema: latexSetupSchema,
  apply: applyLatex,
  matches: (state, target) => sameDocSource(state.source, target),
  demoStepMs: 90,
  View: DocView,
};
