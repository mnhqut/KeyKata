import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const typingGuides: Record<string, SkillGuideData> = {
  'typing-en': {
    summary: 'Accuracy-first English typing trainer that weights words toward the letter pairs (bigrams) where you are slowest.',
    steps: [
      'Type the shown words continuously; wrong characters block until corrected.',
      'KeyKata tracks your per-bigram speed and serves words that target your bottlenecks.',
    ],
    howToUse: 'Just start typing — no Enter needed between words.',
  },
  'typing-fr': {
    summary: 'French word typing with full dead-key and IME support for accented characters.',
    steps: [
      'Type the French words shown using your native keyboard layout or dead keys.',
      'Errors block until fixed so accuracy builds cleanly.',
    ],
    howToUse: 'Supports dead keys (e.g. ^ + e → ê) and compose keys seamlessly.',
  },
  'typing-fr-accents': {
    summary: 'Focused drill on French accented words (é, è, ê, à, ç, ô, û, ï) to eliminate hesitation on diacritics.',
    steps: [
      'Type each accented word accurately; wrong characters block until fixed.',
    ],
    howToUse: 'Great warm-up before full French typing sessions.',
  },
};
