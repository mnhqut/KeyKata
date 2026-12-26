import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const theoryGuides: Record<string, SkillGuideData> = {
  chords: {
    summary: 'Learn to spell and play musical chords on a QWERTY piano keyboard with live audio feedback.',
    steps: [
      'See the chord name and notes in the top demo.',
      'Play every tone of the chord on the QWERTY piano keys below.',
    ],
    howToUse: 'Keys A–L (and W/E/T/Y/U for sharps) act as a piano. Press Tab to reveal the notes.',
  },
  notes: {
    summary: 'Sight-reading trainer: read notes on the musical staff and play them on the QWERTY piano.',
    steps: [
      'Identify the pitch shown on the treble/bass staff.',
      'Press the corresponding piano key on your keyboard.',
    ],
    howToUse: 'Press Tab to reveal the note name.',
  },
};
