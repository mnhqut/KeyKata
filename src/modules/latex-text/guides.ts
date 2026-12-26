import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const latexTextGuides: Record<string, SkillGuideData> = {
  'latex-text': {
    summary: 'Drill LaTeX document markup — headings, lists, emphasis, citations, and environments.',
    steps: [
      'Look at the formatted HTML preview in the top stage.',
      'Type the matching LaTeX document command in the lower stage.',
    ],
    howToUse: 'Press Tab to toggle the source hint.',
  },
};
