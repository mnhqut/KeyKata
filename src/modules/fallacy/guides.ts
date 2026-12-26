import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const fallacyGuides: Record<string, SkillGuideData> = {
  'fallacy-spot': {
    summary:
      'Train real-world critical thinking by spotting logical fallacies (often 2–3 in a single passage) — and recognizing when an argument is actually valid.',
    steps: [
      'Read the short passage carefully (work emails, ads, tweets, debates, news).',
      'Select ALL fallacies committed (1–6), or press 0 if the reasoning is sound.',
      'On reveal, every fallacious clause highlights inline in its category color with the Problem and how to Fix it.',
    ],
    howToUse:
      'Switch between Demo (animated span-by-span breakdown) and Practice (keys 1–6, 0 for valid, Enter to submit). Click the ? button on any fallacy name at any time for a quick definition and example.',
    tips: [
      'Not every passage is fallacious — press 0 when the reasoning is valid.',
      'Click ? next to any fallacy name to inspect its definition and “not a fallacy when” guard.',
    ],
  },
  'fallacy-guard': {
    summary:
      'Many valid arguments superficially resemble fallacies. Guard Check trains the “not a fallacy when” rules so you stop over-flagging sound reasoning.',
    steps: [
      'Read the passage and the suspect fallacy (with its category).',
      'Ask: does the reasoning actually fail, or does the legitimate guard condition hold?',
      'Press 1 (Fallacy) or 2 (Valid — guard holds) to see the exact rule explained.',
    ],
    howToUse:
      'Press 1 or 2 (or click), then Enter/Space for the next round. Click ? next to the fallacy name if you need a quick refresher on its definition.',
    tips: [
      'Example guard: questioning a witness’s conflict of interest is NOT Ad Hominem.',
      'Example guard: citing relevant field consensus is NOT Bandwagon.',
    ],
  },
};
