import type { SkillNavItem } from '../core/nav';
import { loadPackData, type Pack } from '../core/pack';
import type { SkillModule } from '../core/types';
import type { SkillGuideData } from '../ui/SkillGuide.svelte';
import { SKILL_GUIDES } from './guides';

/** One loaded practice track: a module with one validated content pack. */
export interface Skill<S> {
  id: string;
  title: string;
  path: string[];
  module: SkillModule<S>;
  pack: Pack<S>;
}

/** Lightweight skill descriptor in the navigation tree; module and pack load lazily on first select. */
export interface SkillEntry extends SkillNavItem {
  guide?: SkillGuideData;
  load: () => Promise<Skill<any>>;
}

function lazyYamlSkill<S>(
  id: string,
  title: string,
  path: string[],
  loadModule: () => Promise<SkillModule<S>>,
  loadPackFile: () => Promise<{ default: { hash: string; data: unknown } }>,
): SkillEntry {
  return {
    id,
    title,
    path,
    guide: SKILL_GUIDES[id],
    async load() {
      const [module, packMod] = await Promise.all([loadModule(), loadPackFile()]);
      return { id, title, path, module, pack: loadPackData(module, packMod.default.data, packMod.default.hash) };
    },
  };
}

function lazyDataSkill<S>(
  id: string,
  title: string,
  path: string[],
  loadModule: () => Promise<SkillModule<S>>,
  loadData: () => Promise<unknown>,
): SkillEntry {
  return {
    id,
    title,
    path,
    guide: SKILL_GUIDES[id],
    async load() {
      const [module, raw] = await Promise.all([loadModule(), loadData()]);
      return { id, title, path, module, pack: loadPackData(module, raw) };
    },
  };
}

// Existing skill IDs are kept unchanged so IndexedDB attempt history and settings stay intact.
export const SKILL_LIST: SkillEntry[] = [
  lazyYamlSkill(
    'editor-text',
    'Text editing',
    ['Editor'],
    () => import('./editor-text').then((m) => m.editorText),
    () => import('./editor-text/pack.yaml'),
  ),
  // 'latex' keeps its id so formula history from before the split still counts.
  lazyYamlSkill(
    'latex',
    'LaTeX formulas',
    ['LaTeX', 'Formulas'],
    () => import('./latex').then((m) => m.latex),
    () => import('./latex/pack.yaml'),
  ),
  lazyYamlSkill(
    'latex-symbols',
    'LaTeX symbols',
    ['LaTeX', 'Symbols'],
    () => import('./latex').then((m) => m.latex),
    () => import('./latex/symbols.yaml'),
  ),
  lazyYamlSkill(
    'latex-text',
    'LaTeX text',
    ['LaTeX', 'Text'],
    () => import('./latex-text').then((m) => m.latexText),
    () => import('./latex-text/pack.yaml'),
  ),
  lazyYamlSkill(
    'lean-goals',
    'Lean Goal Morph',
    ['Lean', 'Goal Morph'],
    () => import('./lean').then((m) => m.goalMorph),
    () => import('./lean/goals.yaml'),
  ),
  lazyYamlSkill(
    'lean-say',
    'Say it in Lean',
    ['Lean', 'Say it in Lean'],
    () => import('./lean').then((m) => m.sayInLean),
    () => import('./lean/say.yaml'),
  ),
  lazyYamlSkill(
    'maude-count',
    'Maude: Count the matches',
    ['Maude', 'Count the matches'],
    () => import('./maude').then((m) => m.countTheMatches),
    () => import('./maude/count.yaml'),
  ),
  lazyYamlSkill(
    'maude-rewrite',
    'Maude: Be the rewriter',
    ['Maude', 'Be the rewriter'],
    () => import('./maude').then((m) => m.beTheRewriter),
    () => import('./maude/rewrite.yaml'),
  ),
  lazyYamlSkill(
    'maude-reach',
    'Maude: Reach the state',
    ['Maude', 'Reach the state'],
    () => import('./maude').then((m) => m.reachTheState),
    () => import('./maude/reach.yaml'),
  ),
  lazyYamlSkill(
    'maude-match',
    'Maude: Find the matches',
    ['Maude', 'Find the matches'],
    () => import('./maude').then((m) => m.findTheMatches),
    () => import('./maude/match.yaml'),
  ),
  lazyYamlSkill(
    'eventb-po',
    'Event-B: Name the PO',
    ['Event-B', 'Name the PO'],
    () => import('./eventb').then((m) => m.nameThePo),
    () => import('./eventb/po.yaml'),
  ),
  lazyYamlSkill(
    'eventb-goal',
    'Event-B: Write the goal',
    ['Event-B', 'Write the goal'],
    () => import('./eventb').then((m) => m.writeTheGoal),
    () => import('./eventb/goal.yaml'),
  ),
  lazyYamlSkill(
    'eventb-break',
    'Event-B: Break it',
    ['Event-B', 'Break it'],
    () => import('./eventb').then((m) => m.breakIt),
    () => import('./eventb/break.yaml'),
  ),
  lazyYamlSkill(
    'eventb-fix',
    'Event-B: Fix the model',
    ['Event-B', 'Fix the model'],
    () => import('./eventb').then((m) => m.fixTheModel),
    () => import('./eventb/fix.yaml'),
  ),
  lazyYamlSkill(
    'eventb-say',
    'Say it in Event-B',
    ['Event-B', 'Say it in Event-B'],
    () => import('./eventb').then((m) => m.sayInEventB),
    () => import('./eventb/say.yaml'),
  ),
  lazyYamlSkill(
    'eventb-glue',
    'Event-B: Glue it',
    ['Event-B', 'Glue it'],
    () => import('./eventb').then((m) => m.glueIt),
    () => import('./eventb/glue.yaml'),
  ),
  lazyYamlSkill(
    'typing-en',
    'Typing EN',
    ['Typing', 'English'],
    () => import('./typing').then((m) => m.typing),
    () => import('./typing/en.yaml'),
  ),
  lazyYamlSkill(
    'typing-fr',
    'Typing FR',
    ['Typing', 'French', 'Words'],
    () => import('./typing').then((m) => m.typing),
    () => import('./typing/fr.yaml'),
  ),
  lazyYamlSkill(
    'typing-fr-accents',
    'FR accents',
    ['Typing', 'French', 'Accents'],
    () => import('./typing').then((m) => m.typing),
    () => import('./typing/fr-accents.yaml'),
  ),
  lazyDataSkill(
    'chords',
    'Chords',
    ['Music', 'Chords'],
    () => import('./theory').then((m) => m.theory),
    () => import('./theory/pack').then((m) => m.chordPackData()),
  ),
  lazyDataSkill(
    'notes',
    'Note reading',
    ['Music', 'Notes'],
    () => import('./theory').then((m) => m.theory),
    () => import('./theory/pack').then((m) => m.notePackData()),
  ),
  lazyDataSkill(
    'ear',
    'Ear training',
    ['Music', 'Ear'],
    () => import('./ear').then((m) => m.ear),
    () => import('./ear/pack').then((m) => m.earPackData()),
  ),
  lazyDataSkill(
    'linear-algebra',
    'Gaussian elimination',
    ['Linear Algebra', 'Gaussian'],
    () => import('./linear-algebra').then((m) => m.linearAlgebra),
    () => import('./linear-algebra/pack').then((m) => m.linearAlgebraPackData('gaussian')),
  ),
  lazyDataSkill(
    'linear-algebra-simplex',
    'Simplex method',
    ['Linear Algebra', 'Simplex'],
    () => import('./linear-algebra').then((m) => m.linearAlgebra),
    () => import('./linear-algebra/pack').then((m) => m.linearAlgebraPackData('simplex')),
  ),
  lazyDataSkill(
    'graphs-dijkstra',
    'Dijkstra shortest path',
    ['Algorithms', 'Graphs', 'Dijkstra'],
    () => import('./graphs').then((m) => m.graphs),
    () => import('./graphs/pack').then((m) => m.graphPackData('dijkstra')),
  ),
  lazyDataSkill(
    'graphs-mst',
    'MST (Prim / Kruskal)',
    ['Algorithms', 'Graphs', 'MST (Prim / Kruskal)'],
    () => import('./graphs').then((m) => m.graphs),
    () => import('./graphs/pack').then((m) => m.graphPackData('mst')),
  ),
  lazyDataSkill(
    'trees-avl',
    'AVL Tree',
    ['Algorithms', 'Trees', 'AVL'],
    () => import('./trees').then((m) => m.trees),
    () => import('./trees/pack').then((m) => m.treePackData('avl')),
  ),
  lazyDataSkill(
    'trees-rb',
    'Red-Black Tree',
    ['Algorithms', 'Trees', 'Red-Black'],
    () => import('./trees').then((m) => m.trees),
    () => import('./trees/pack').then((m) => m.treePackData('rb')),
  ),
  lazyDataSkill(
    'cube-basics',
    'Basic Solve',
    ['Rubik', 'Basic Solve'],
    () => import('./cube').then((m) => m.cube),
    () => import('./cube/pack').then((m) => m.cubePackData('basics')),
  ),
  lazyDataSkill(
    'cube-triggers',
    'Chunked Triggers',
    ['Rubik', 'Chunked Triggers'],
    () => import('./cube').then((m) => m.cube),
    () => import('./cube/pack').then((m) => m.cubePackData('triggers')),
  ),
  lazyDataSkill(
    'cube-f2l',
    'Intuitive F2L',
    ['Rubik', 'Intuitive F2L'],
    () => import('./cube').then((m) => m.cube),
    () => import('./cube/pack').then((m) => m.cubePackData('f2l')),
  ),
  lazyDataSkill(
    'cube-pll',
    '2-Sided PLL',
    ['Rubik', '2-Sided PLL'],
    () => import('./cube').then((m) => m.cube),
    () => import('./cube/pack').then((m) => m.cubePackData('pll')),
  ),
  lazyDataSkill(
    'cuisine-match',
    'Find the Dishes',
    ['Cuisine', 'Find the Dishes'],
    () => import('./cuisine').then((m) => m.cuisine),
    () => import('./cuisine/pack').then((m) => m.cuisinePackData('match')),
  ),
  lazyDataSkill(
    'cuisine-impostor',
    'Spot the Impostor',
    ['Cuisine', 'Spot the Impostor'],
    () => import('./cuisine').then((m) => m.cuisine),
    () => import('./cuisine/pack').then((m) => m.cuisinePackData('impostor')),
  ),
  lazyDataSkill(
    'cuisine-reveal',
    'Progressive Reveal',
    ['Cuisine', 'Progressive Reveal'],
    () => import('./cuisine').then((m) => m.cuisine),
    () => import('./cuisine/pack').then((m) => m.cuisinePackData('reveal')),
  ),
  lazyDataSkill(
    'cocktail-build',
    'Build the Drink',
    ['Cocktails', 'Build the Drink'],
    () => import('./cocktail').then((m) => m.cocktail),
    () => import('./cocktail/pack').then((m) => m.cocktailPackData('build')),
  ),
  lazyDataSkill(
    'cocktail-swap',
    'One Swap Away',
    ['Cocktails', 'One Swap Away'],
    () => import('./cocktail').then((m) => m.cocktail),
    () => import('./cocktail/pack').then((m) => m.cocktailPackData('swap')),
  ),
  lazyDataSkill(
    'cocktail-family',
    'Family Template',
    ['Cocktails', 'Family Template'],
    () => import('./cocktail').then((m) => m.cocktail),
    () => import('./cocktail/pack').then((m) => m.cocktailPackData('family')),
  ),
  lazyDataSkill(
    'fallacy-spot',
    'Spot the Fallacies',
    ['Fallacies', 'Spot the Fallacies'],
    () => import('./fallacy').then((m) => m.fallacy),
    () => import('./fallacy/pack').then((m) => m.fallacyPackData('spot')),
  ),
  lazyDataSkill(
    'fallacy-guard',
    'Guard Check',
    ['Fallacies', 'Guard Check'],
    () => import('./fallacy').then((m) => m.fallacy),
    () => import('./fallacy/pack').then((m) => m.fallacyPackData('guard')),
  ),
  lazyDataSkill(
    'rhetoric-spot',
    'Spot the Devices',
    ['Rhetoric', 'Spot the Devices'],
    () => import('./rhetoric').then((m) => m.rhetoric),
    () => import('./rhetoric/pack').then((m) => m.rhetoricPackData('spot')),
  ),
  lazyDataSkill(
    'rhetoric-grade',
    'Effective vs. Misfire',
    ['Rhetoric', 'Effective vs. Misfire'],
    () => import('./rhetoric').then((m) => m.rhetoric),
    () => import('./rhetoric/pack').then((m) => m.rhetoricPackData('grade')),
  ),
  lazyDataSkill(
    'manipulation-spot',
    'Spot the Tactics',
    ['Manipulation', 'Spot the Tactics'],
    () => import('./manipulation').then((m) => m.manipulation),
    () => import('./manipulation/pack').then((m) => m.manipulationPackData('spot')),
  ),
  lazyDataSkill(
    'manipulation-boundary',
    'Manipulation vs. Boundary',
    ['Manipulation', 'Manipulation vs. Boundary'],
    () => import('./manipulation').then((m) => m.manipulation),
    () => import('./manipulation/pack').then((m) => m.manipulationPackData('boundary')),
  ),
];

const cache = new Map<string, Promise<Skill<any>>>();

export function findSkillMeta(id: string): SkillEntry {
  return SKILL_LIST.find((s) => s.id === id) ?? SKILL_LIST[0];
}

export function loadSkill(id: string): Promise<Skill<any>> {
  const entry = findSkillMeta(id);
  let pending = cache.get(entry.id);
  if (!pending) {
    pending = entry.load();
    cache.set(entry.id, pending);
  }
  return pending;
}
