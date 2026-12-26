import type { SkillGuideData } from '../ui/SkillGuide.svelte';
import { cocktailGuides } from './cocktail/guides';
import { cubeGuides } from './cube/guides';
import { cuisineGuides } from './cuisine/guides';
import { earGuides } from './ear/guides';
import { editorTextGuides } from './editor-text/guides';
import { eventbGuides } from './eventb/guides';
import { fallacyGuides } from './fallacy/guides';
import { graphsGuides } from './graphs/guides';
import { latexGuides } from './latex/guides';
import { latexTextGuides } from './latex-text/guides';
import { leanGuides } from './lean/guides';
import { linearAlgebraGuides } from './linear-algebra/guides';
import { manipulationGuides } from './manipulation/guides';
import { maudeGuides } from './maude/guides';
import { rhetoricGuides } from './rhetoric/guides';
import { theoryGuides } from './theory/guides';
import { treesGuides } from './trees/guides';
import { typingGuides } from './typing/guides';

/**
 * The "How it works" guide of each skill, by skill id. Loaded with the app, so it must import only the guides files:
 * importing a module's index here would pull that whole module into the first page load.
 */
export const SKILL_GUIDES: Readonly<Record<string, SkillGuideData>> = {
  ...editorTextGuides,
  ...latexGuides,
  ...latexTextGuides,
  ...leanGuides,
  ...maudeGuides,
  ...eventbGuides,
  ...typingGuides,
  ...theoryGuides,
  ...earGuides,
  ...linearAlgebraGuides,
  ...graphsGuides,
  ...treesGuides,
  ...cubeGuides,
  ...cuisineGuides,
  ...cocktailGuides,
  ...fallacyGuides,
  ...rhetoricGuides,
  ...manipulationGuides,
};
