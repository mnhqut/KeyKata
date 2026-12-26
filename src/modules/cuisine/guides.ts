import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const cuisineGuides: Record<string, SkillGuideData> = {
  'cuisine-match': {
    summary:
      'Learn the ingredient structure of 500 iconic dishes across 17 world cuisines through set-intersection recall.',
    steps: [
      'Read the 2–3 prompt ingredients shown at the top.',
      'Select ALL candidate dishes (1–3 of the 5) that contain every listed ingredient.',
      'Submit to see the dish photos and a green/red ingredient breakdown for every near-miss.',
    ],
    howToUse:
      'Press keys 1–5 to toggle dishes, Enter to submit, and Enter/Space for the next round. Use the Tags button to filter by any cuisines or styles (e.g. Italian + Pasta). Click 📋 on any dish to copy its name.',
  },
  'cuisine-impostor': {
    summary:
      'Sharpen culinary accuracy by spotting the 1–2 “impostor” ingredients that do NOT belong in a classic dish (like cream in Carbonara or coconut milk in Pad Thai).',
    steps: [
      'Read the target dish name and its cuisine tags.',
      'Flag the 1–2 ingredients out of 6 that do not belong in the traditional recipe.',
      'Submit to see the dish photo and its authentic ingredient list.',
    ],
    howToUse: 'Press keys 1–6 to toggle impostors, Enter to check, and Enter/Space for the next round.',
  },
  'cuisine-reveal': {
    summary:
      'Identify a world dish as its ingredients are revealed one by one, ordered from most common (generic) to most distinctive (signature).',
    steps: [
      'Watch clues drop in at the Demo speed (or press Space to reveal the next clue early).',
      'As soon as you recognize the dish, press 1–5 to lock in your answer.',
    ],
    howToUse: 'Press 1–5 to guess immediately, Space for the next clue, and R to replay the reveal.',
  },
};
