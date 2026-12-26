import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const eventbGuides: Record<string, SkillGuideData> = {
  'eventb-po': {
    summary:
      'Event-B is a method for modelling a system as variables, invariants (what must always be true) and events (how the variables may change), and proving that the events respect the invariants.',
    steps: [
      'A proof obligation is one statement that Rodin, the Event-B tool, asks you to prove about a model. If one is false, the model is wrong.',
      'Its name reads event/label/KIND: enter/inv2/INV asks whether the event enter keeps the invariant inv2.',
      'INV: the event keeps the invariant. GRD: the concrete guard implies the abstract one. SIM: the concrete action does what the abstract one does.',
      'WD: the formula has a meaning. FIS: the action can always pick a value. THM: the theorem follows from what comes before it.',
    ],
    howToUse:
      'One obligation of the machine fails: type its name. No Enter needed. The name of an obligation that holds clears itself, so you can type the next one; Enter clears any other name. Press Tab to see the answer.',
  },
  'eventb-goal': {
    summary: 'For a proof obligation, write the statement that has to be proved: its goal.',
    steps: [
      'A proof obligation is one statement to prove about a model. Its name reads event/label/KIND.',
      'INV: the event keeps the invariant, so the goal is the invariant with every variable replaced by its new value.',
      'GRD: the goal is the abstract guard. SIM: the goal says the concrete action does what the abstract one does. WD: the goal says a formula has a meaning. FIS: the goal says the action can pick a value. THM: the goal is the theorem.',
    ],
    howToUse:
      'Type the goal as Rodin writes it: replace the variables by their new values and do not simplify, so n + 1 <= d is not n < d. The order around = + and & does not matter. It is accepted as soon as it is complete. Press Tab to see the answer.',
    tips: ['<= ≤', '>= ≥', '/= ≠', ': ∈', '<: ⊆', '& ∧', 'or ∨', '=> ⇒', 'not ¬', '! ∀', '# ∃', '|-> ↦', '\\/ ∪', '/\\ ∩'],
  },
  'eventb-break': {
    summary:
      'Find a run of the machine that ends in a state where an invariant is false: a counterexample to the claim that the invariant always holds.',
    steps: [
      'A machine has variables, invariants that should always be true, and events that change the variables.',
      'INITIALISATION gives the first values. An event can run when all its guards (after where) are true, and then its actions (after then) change the variables.',
      'An event with parameters (after any) can run with any values that satisfy its guards.',
    ],
    howToUse:
      'Type the name of an event to run it, with no Enter. Type the parameters of an event like lend(b1,m2). Backspace on an empty line undoes a step. Any run that breaks an invariant is accepted. Press Tab to see one.',
  },
  'eventb-fix': {
    summary: 'A guard or an invariant is missing from a model: write it so that every proof obligation holds.',
    steps: [
      'A guard says when an event may run. An invariant says what is always true.',
      'The list under the model names the obligations Rodin cannot prove while ▢ is empty. A name reads event/label/KIND.',
      'INV: the event keeps the invariant. GRD: the concrete guard implies the abstract one. SIM, WD, FIS and THM: the action agrees with the abstract one, the formula has a meaning, the action can pick a value, the theorem follows.',
    ],
    howToUse:
      'Type the condition that goes in ▢. Any guard that means the same is accepted; it must be neither too weak nor too strong. The note says which state shows what is wrong. Press Tab to see one answer.',
    tips: ['<= ≤', '>= ≥', '/= ≠', ': ∈', '<: ⊆', '& ∧', 'or ∨', '=> ⇒', 'not ¬', 'mix & with or only with parentheses'],
  },
  'eventb-say': {
    summary: 'Translate an English sentence into Event-B: a condition, a value or an action.',
    steps: [
      'Sets and relations are the vocabulary: x : S says x is in S, and r : S <-> T says r is a set of pairs from S to T.',
      'r[s] is what the elements of s are related to, r~ is the inverse, dom(r) and ran(r) are the two sides.',
      'An action changes a variable: x := e gives it the value of e.',
    ],
    howToUse:
      'Type the formula in ASCII; it is shown with symbols. Any formula with the same meaning is accepted, as soon as it is complete: it is tried on many small examples. Press Tab to see one answer.',
    tips: [
      ': ∈',
      '<: ⊆',
      '|-> ↦',
      '<-> relation',
      '+-> partial function',
      '--> total function',
      '<| domain restriction',
      '<<| domain subtraction',
      '<+ override',
      '\\/ ∪',
      '/\\ ∩',
      '\\ set difference',
      '! ∀',
      '# ∃',
      '& and or need parentheses when mixed',
    ],
  },
  'eventb-glue': {
    summary:
      'A refinement is a more detailed machine for the same system: write the invariant that ties its variables to those of the machine it refines.',
    steps: [
      'The first machine is abstract. The second refines it and may replace its variables with others.',
      'The glue invariant says how the old variables follow from the new ones. Without it, Rodin cannot prove that the new events do what the old ones did.',
      'An obligation name reads event/label/KIND: INV keeps an invariant, GRD says the concrete guard implies the abstract one, SIM says the concrete action does what the abstract one does.',
    ],
    howToUse:
      'Type the invariant that goes in ▢. Any invariant is accepted that holds at the start, is kept by every event and lets every obligation hold. The note says which state shows what is wrong. Press Tab to see one answer.',
    tips: ['<= ≤', '>= ≥', ': ∈', '<: ⊆', '& ∧', 'or ∨', '=> ⇒', 'mix & with or only with parentheses'],
  },
};
