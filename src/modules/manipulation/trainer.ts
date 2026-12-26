import { Trainer } from '../technique/trainer.svelte';
import { MANIPULATION_PASSAGES } from './catalog';
import { MANIPULATION_CONTEXTS, MANIPULATION_FAMILIES, MANIPULATION_TACTICS } from './taxonomy';

export const manipulationTrainer = new Trainer({
  id: 'manipulation',
  judgeTopic: 'boundary',
  filterKeys: ['families', 'contexts'],
  techniques: MANIPULATION_TACTICS,
  groups: MANIPULATION_FAMILIES,
  settings: MANIPULATION_CONTEXTS,
  passages: MANIPULATION_PASSAGES,
  multiFindingWeight: 1.3,
  labels: {
    modes: {
      spot: {
        icon: '🔍',
        title: 'Spot the Tactics',
        hint: 'Identify all manipulation tactics (1–6), or press 0 for direct, healthy communication.',
      },
      judge: {
        icon: '🧭',
        title: 'Manipulation vs. Healthy Boundary',
        hint: 'Tell genuine manipulation (1) apart from honest pushback or a healthy boundary (2).',
      },
    },
    demoHint:
      'Demo mode — watch manipulative spans highlight step-by-step with family, mechanism, and grounded response.',
    groups: 'Tactic Families',
    settings: 'Contexts',
    summary: (passageCount) =>
      `${MANIPULATION_TACTICS.length} high-signal tactics across ${MANIPULATION_FAMILIES.length} families · ${passageCount} passages loaded.`,
    source: (source) => source,
    cleanOption: 'Direct / healthy communication (no manipulation)',
    cleanTitle: '🧭 Direct, Healthy Communication — No Manipulation',
    cleanFallback: 'Clear, respectful communication without bad-faith steering.',
    findingLines: ['How it works', 'Grounded response'],
    note: 'Not manipulation when',
    rewrite: 'Healthy alternative',
    judgeQuestion: ['Suspect tactic:', '— manipulation or healthy?'],
    choices: () => ['🚩 Manipulation — bad-faith tactic', '🧭 Healthy Boundary / Honest Pushback'],
    goodChoice: 2,
    verdictTitle: (answer, t) => (answer === 1 ? `🚩 Manipulation — ${t.name}` : `🧭 Healthy Boundary — NOT ${t.name}`),
    spotExact: (count) => `✓ Exact match! Caught all ${count} manipulation tactic${count === 1 ? '' : 's'}.`,
    spotClean: '✓ Correct — direct, healthy communication with no manipulation tactics.',
    spotOverFlagged: '✗ Over-flagged — this passage is direct, healthy communication.',
    judged: (answer, correct, t) => {
      if (correct) {
        return answer === 1
          ? `✓ Correct — this is ${t.name} (${t.group}).`
          : `✓ Correct — healthy boundary / honest pushback (NOT ${t.name}).`;
      }
      return answer === 1
        ? `✗ Actually Manipulation — this is ${t.name}.`
        : `✗ Actually Healthy — this is honest pushback or a healthy boundary, not ${t.name}.`;
    },
  },
});
