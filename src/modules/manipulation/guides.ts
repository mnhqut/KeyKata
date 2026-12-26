import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const manipulationGuides: Record<string, SkillGuideData> = {
  'manipulation-spot': {
    summary:
      'Recognize 24 high-signal manipulation & bad-faith tactics across 4 families (Reality & Blame Distortion, Emotional Leverage, Pressure & Social Engineering, Conversation Control & Evasion) — plus direct, healthy communication.',
    steps: [
      'Read the short message, dialogue, or pitch carefully.',
      'Select ALL manipulation tactics used (keys 1–6), or press 0 if the communication is direct and healthy.',
      'On reveal, each manipulative span highlights in its family color with How it works and a Grounded response.',
    ],
    howToUse:
      'Toggle Demo (animated span-by-span breakdown, R to replay) or Practice (1–6, 0 for healthy, Enter to check). Click ? next to any tactic name for an instant definition, example, and “not manipulation when” boundary note.',
    tips: [
      'Not every firm or uncomfortable message is manipulation — press 0 when the communication is direct and respectful.',
      'Filter by Context (Personal, Work, Scam, Sales, Politics, Online) or Family to drill specific situations.',
      'Attribution: Les Liaisons Dangereuses (Public Domain, PG #69891), US FTC Consumer Advice (Public Domain), UK Parliament Hansard (OPL v3.0), and original dialogues informed by MentalManip (ACL).',
    ],
  },
  'manipulation-boundary': {
    summary:
      'Avoid over-pathologizing ordinary conflict. Train the line between genuine manipulation (gaslighting, stonewalling, guilt-tripping, tone policing) and healthy boundaries or honest pushback.',
    steps: [
      'Read the passage and the suspect tactic (with its family badge).',
      'Ask: is the speaker steering emotions or reality in bad faith, or setting an honest, respectful boundary?',
      'Press 1 (Manipulation) or 2 (Healthy Boundary / Honest Pushback) to see the explanation and a healthy alternative when manipulative.',
    ],
    howToUse: 'Press 1 or 2 (or click), then Enter/Space for the next round. Click ? next to any tactic name anytime.',
    tips: [
      'Taking a time-boxed break (“I need 30 minutes, then let’s talk”) is a healthy boundary, NOT stonewalling.',
      'Sharing genuine disappointment while respecting your “no” is honesty, NOT guilt-tripping.',
      'Attribution: original modern vignettes and US FTC Consumer Advice (Public Domain) patterns.',
    ],
  },
};
