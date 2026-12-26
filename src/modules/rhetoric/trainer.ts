import { Trainer } from '../technique/trainer.svelte';
import { RHETORIC_PASSAGES } from './catalog';
import { RHETORIC_DEVICES, RHETORIC_FAMILIES, RHETORIC_GENRES } from './taxonomy';

export const rhetoricTrainer = new Trainer({
  id: 'rhetoric',
  judgeTopic: 'grade',
  filterKeys: ['families', 'genres'],
  techniques: RHETORIC_DEVICES,
  groups: RHETORIC_FAMILIES,
  settings: RHETORIC_GENRES,
  passages: RHETORIC_PASSAGES,
  multiFindingWeight: 1.3,
  highlightInJudge: true,
  labels: {
    modes: {
      spot: {
        icon: '🔍',
        title: 'Spot the Devices',
        hint: 'Pick ALL rhetorical devices present (keys 1–6), or press 0 for plain prose, then Enter.',
      },
      judge: {
        icon: '⚖️',
        title: 'Effective vs. Misfire',
        hint: 'Judge whether the highlighted device is Effective (1) or Overused / Misfire (2).',
      },
    },
    demoHint: 'Demo mode — watch rhetorical spans highlight step-by-step with family, job, and why it works.',
    groups: 'Families',
    settings: 'Genres',
    summary: (passageCount) =>
      `${RHETORIC_DEVICES.length} core rhetorical devices across ${RHETORIC_FAMILIES.length} families · ${passageCount} passages loaded.`,
    source: (source) => source,
    cleanOption: 'Plain expository prose (no device)',
    cleanTitle: '📄 Plain Expository Prose — No Rhetorical Device',
    cleanFallback: 'Clear, straightforward exposition without deliberate rhetorical figures.',
    findingLines: ['Job', 'Why'],
    note: 'Watch out',
    rewrite: 'Sharpen',
    judgeQuestion: ['How well does this', 'work here?'],
    choices: () => ['✨ Effective — earns its place', '⚠️ Overused / Misfire — weakens the piece'],
    goodChoice: 1,
    verdictTitle: (answer, t) => `${answer === 1 ? '✨ Effective' : '⚠️ Overused / Misfire'} — ${t.name}`,
    spotExact: (count) => `✓ Exact match! Caught all ${count} rhetorical device${count === 1 ? '' : 's'}.`,
    spotClean: '✓ Correct — plain expository prose with no deliberate rhetorical devices.',
    spotOverFlagged: '✗ Over-flagged — this passage is plain expository prose with no rhetorical device.',
    judged: (answer, correct, t) => {
      if (correct) {
        return answer === 1
          ? `✓ Correct — this ${t.name} (${t.group}) is Effective!`
          : `✓ Correct — this ${t.name} (${t.group}) is Overused / Misfire.`;
      }
      return answer === 1
        ? `✗ Actually Effective — this ${t.name} does its job well.`
        : `✗ Actually a Misfire — see why this ${t.name} weakens the passage.`;
    },
  },
});
