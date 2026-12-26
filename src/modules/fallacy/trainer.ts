import { Trainer } from '../technique/trainer.svelte';
import { PASSAGES } from './catalog';
import { FALLACIES, FALLACY_CATEGORIES, FALLACY_DOMAINS } from './taxonomy';

export const fallacyTrainer = new Trainer({
  id: 'fallacy',
  judgeTopic: 'guard',
  filterKeys: ['categories', 'domains'],
  techniques: FALLACIES,
  groups: FALLACY_CATEGORIES,
  settings: FALLACY_DOMAINS,
  passages: PASSAGES,
  multiFindingWeight: 1.35,
  findingsInJudge: true,
  labels: {
    modes: {
      spot: {
        icon: '🔎',
        title: 'Spot the Fallacies',
        hint: 'Pick ALL fallacies present (keys 1–6), or press 0 if the reasoning is valid, then Enter.',
      },
      judge: {
        icon: '🛡️',
        title: 'Guard Check: Fallacy or Valid?',
        hint: 'Decide whether the passage commits the named fallacy (1) or if the guard holds (2).',
      },
    },
    demoHint: 'Demo mode — watch fallacious spans highlight step-by-step with category, problem, and fix.',
    groups: 'Categories',
    settings: 'Domains',
    summary: (passageCount) =>
      `${FALLACIES.length} core fallacies across ${FALLACY_CATEGORIES.length} categories · ${passageCount} curated passages (with multi-fallacy arguments & valid controls).`,
    source: (source) => `Adapted from ${source}`,
    cleanOption: 'No fallacy — valid reasoning',
    cleanTitle: '🛡️ Valid Reasoning — No Fallacy',
    cleanFallback: 'This passage supports its claim without committing a logical fallacy.',
    findingLines: ['Problem', 'Fix'],
    note: 'Guard',
    judgeQuestion: ['Does this passage commit', '?'],
    choices: (t) => [`⚠️ Yes — commits ${t.name}`, '🛡️ No — valid reasoning (guard holds)'],
    goodChoice: 2,
    verdictTitle: (answer, t) => (answer === 1 ? `⚠️ Fallacy: ${t.name}` : `🛡️ Guard holds (not ${t.name})`),
    verdictRule: (t) => t.note,
    spotExact: (count) => `✓ Exact match! Caught all ${count} fallac${count === 1 ? 'y' : 'ies'}.`,
    spotClean: '✓ Correct — no fallacy! This passage uses sound reasoning.',
    spotOverFlagged: '✗ False alarm — this passage actually commits no fallacy (valid reasoning).',
    judged: (answer, correct, t) => {
      if (correct) {
        return answer === 1
          ? `✓ Correct — this genuinely commits ${t.name} (${t.group}).`
          : `✓ Correct — valid reasoning! The “not a fallacy when” guard for ${t.name} holds.`;
      }
      return answer === 1
        ? `✗ This actually commits ${t.name} (${t.group}).`
        : `✗ Over-flagged! This is valid reasoning — the guard for ${t.name} holds.`;
    },
  },
});
