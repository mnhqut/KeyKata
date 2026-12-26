import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const leanGuides: Record<string, SkillGuideData> = {
  'lean-goals': {
    summary: 'Learn Lean 4 tactics by watching what they do to a goal, then typing the one that makes the same change.',
    steps: [
      'Compare the goal before and after in the top box; new hypotheses and changed goals are highlighted.',
      'Read the hint, then type the tactic that turns one goal into the other.',
      'Symbols are typed as in the Lean VS Code extension (\\to becomes →); ASCII spellings (->, <-, /\\, \\/) also work.',
    ],
    howToUse:
      'No Enter needed: the answer is accepted as soon as it is complete, and spaces do not matter. Press Tab to see the keys to press.',
    tips: ['\\to →', '\\< ⟨', '\\> ⟩', '\\<- ←', '\\and ∧', '\\or ∨', '\\not ¬'],
  },
  'lean-say': {
    summary: 'Translate short English sentences into Lean 4 statements, from "n is even" to the definition of a limit.',
    steps: [
      'Read the sentence and what is given: those names are already declared.',
      'Type the statement in Lean. If a theorem with a hole ▢ is shown, type only what goes in the hole.',
      'Style does not matter: your own names for bound variables, a > b or b < a, and the order of =, ∧, ∨, + and * are all accepted.',
    ],
    howToUse:
      'No Enter needed. If you see "Means the same", your statement is right, but the exercise practises other words. Press Tab to see the keys to press.',
    tips: ['\\all ∀', '\\ex ∃', '\\to →', '\\and ∧', '\\iff ↔', '\\in ∈', '\\| ∣ (divides)', '\\le ≤', '\\ne ≠', '\\N ℕ, \\R ℝ'],
  },
};
