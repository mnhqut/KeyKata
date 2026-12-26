import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const earGuides: Record<string, SkillGuideData> = {
  ear: {
    summary: 'Train your ear to recognize musical intervals, chord qualities, scales, and short melodies by sound.',
    steps: [
      'Listen to the audio clip (replay anytime).',
      'Type the interval, chord, or scale name and press Enter.',
    ],
    howToUse: 'Confused pairs (like M3 vs m3) are tracked and drilled more frequently.',
  },
};
