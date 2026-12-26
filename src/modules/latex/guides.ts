import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const latexGuides: Record<string, SkillGuideData> = {
  latex: {
    summary: 'Practice typing common mathematical LaTeX formulas until fractions, sums, integrals, and Greek letters are automatic.',
    steps: [
      'Read the rendered formula in the top box.',
      'Type the LaTeX source directly; your live KaTeX preview updates as you type.',
      'Equivalent synonyms (like \\to and \\rightarrow) are accepted automatically.',
    ],
    howToUse: 'Press Tab to peek at the LaTeX source. Adjust Demo speed in the top bar if you want a slower walkthrough.',
  },
  'latex-symbols': {
    summary: 'Rapid-fire recall for individual LaTeX math symbols (Greek letters, arrows, set theory, logic, and relations).',
    steps: [
      'Identify the symbol shown in the top stage.',
      'Type its backslash command (e.g. \\alpha, \\subseteq, \\forall).',
      'Missed symbols automatically reappear more often.',
    ],
    howToUse: 'Press Tab to toggle the answer key if you get stuck.',
  },
};
