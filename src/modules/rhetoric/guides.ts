import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const rhetoricGuides: Record<string, SkillGuideData> = {
  'rhetoric-spot': {
    summary:
      'Recognize 30 high-signal rhetorical devices (Anaphora, Tricolon, Antithesis, Chiasmus, Concession + Rebuttal, Reframing, Prolepsis, Callback, and more) in speeches, essays, and work memos.',
    steps: [
      'Read the passage and look for deliberate craft doing a job (rhythm, contrast, framing, ethos, or closure).',
      'Select ALL rhetorical devices present (keys 1–6), or press 0 if it is plain expository prose.',
      'On reveal, each span highlights inline in its family color with its Job and Why it works.',
    ],
    howToUse:
      'Toggle Demo (step-by-step span highlights, R to replay) or Practice (1–6, 0 for plain prose, Enter to check). Click ? next to any device name for an instant definition, example, and misfire warning.',
    tips: [
      'Ordinary sentences are not devices — press 0 when the prose is purely expository.',
      'Use 🏆 Challenge in the header to run a seeded classroom round.',
      'Attribution: Cicero’s Philippics (Public Domain, Project Gutenberg #11080), UK Parliament Hansard (Open Parliament Licence v3.0), classic public-domain speeches, and original curated passages.',
    ],
  },
  'rhetoric-grade': {
    summary:
      'Rhetoric earns its place only when it serves the argument. Train your ear to distinguish an Effective device from an Overused or Misfiring one.',
    steps: [
      'Read the passage with the highlighted rhetorical device and its family badge.',
      'Ask: does the device clarify, prove, or move the reader — or is it padded, mixed, or easily refuted?',
      'Press 1 (Effective) or 2 (Overused / Misfire) to see the critique and a sharpened rewrite when it fails.',
    ],
    howToUse: 'Press 1 or 2 (or click), then Enter/Space for the next round. Click ? next to the device name anytime.',
    tips: [
      'Padded tricolon (“fast, quick, and rapid”) = Misfire.',
      'Rhetorical question with an easy opposing answer = Misfire.',
      'Attribution: original curated passages informed by /rhetoric-detector and contemporary essay craft.',
    ],
  },
};
