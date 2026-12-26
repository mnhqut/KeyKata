import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const maudeGuides: Record<string, SkillGuideData> = {
  'maude-count': {
    summary:
      'Maude is a language that computes by rewriting terms. Before it can rewrite, it matches: it finds which parts of a term each variable of a pattern can stand for. Count how many ways that works.',
    steps: [
      'Read the module: it declares the constants, the operators and the variables. The text in [brackets] after an operator says how terms built with it may be regrouped.',
      'assoc: brackets do not matter, so a b c can be split after a or after b. comm: order does not matter. id: e means e is an empty element, so a variable may also stand for nothing.',
      'The command match PATTERN <=? TERM . asks for every way to give the variables values so that the pattern equals the term.',
    ],
    howToUse:
      'Type the number of matches. No Enter needed. A wrong number clears itself and shows the matches, so you can count them and try again. Press Tab to see the answer.',
    tips: ['assoc: regroup', 'comm: reorder', 'id: e: a variable may be empty (e)'],
  },
  'maude-rewrite': {
    summary:
      'Do by hand what Maude does for red (reduce): apply equations to a term, from left to right, until none applies.',
    steps: [
      'An equation eq [name] : LEFT = RIGHT . says that any part of a term that looks like LEFT can be replaced by RIGHT. A variable stands for any term of its sort.',
      'Each step replaces one part of the term using one equation. The result is the term to which no equation applies.',
      'Depending on the exercise, you type every step, only the result, or the label of the equation Maude uses first.',
    ],
    howToUse:
      'No Enter needed: an answer is accepted as soon as it is complete. When you type steps, any valid step is accepted, not only the one Maude would take. Maude needs spaces around operators, and so does this exercise. Press Tab to see the answer.',
  },
  'maude-reach': {
    summary:
      'Play Maude’s search: apply rules to a starting term, one at a time, until you reach the state the command asks for.',
    steps: [
      'A module has two kinds of statements. Equations (eq) simplify a term and should always give the same result. Rules (rl) are choices: different rules can lead to different states.',
      'Each rule has a label in [brackets]. A rule applies when its left side can be found in the current term.',
      'The command search START ARROW GOAL . asks for a way from the start to the goal. =>! wants a final state, =>* any number of steps, =>+ at least one.',
    ],
    howToUse:
      'Type the label of the rule to apply. No Enter needed. Any route to the goal is accepted, and Backspace undoes a step. Press Tab to see one route.',
  },
  'maude-match': {
    summary:
      'Find every way a pattern matches a term in Maude, and write each one as values for the variables.',
    steps: [
      'Read the module to see the operators. assoc lets a term be regrouped, comm lets it be reordered, and id: e lets a variable stand for the empty element e.',
      'The command match PATTERN <=? TERM . asks for every assignment of the variables that makes the pattern equal to the term.',
      'Write one match as X <- a ; Y <- b c.',
    ],
    howToUse:
      'Type one match after another. Each is accepted as soon as it is complete, with no Enter. The order of the matches and of the variables is free. Maude needs spaces around operators, and so does this exercise. Press Tab to see the answer.',
    tips: ['<- gives a variable its value', '; separates variables'],
  },
};
