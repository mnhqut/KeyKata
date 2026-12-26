import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const cubeGuides: Record<string, SkillGuideData> = {
  'cube-basics': {
    summary:
      'Learn the foundational 3×3 Rubik’s Cube moves and short beginner-method sequences on an interactive 3D cube.',
    steps: [
      'Watch Demo mode to see how each face turn affects the stickers.',
      'Reproduce the sequence using the move buttons or by typing standard notation (e.g. R U R\' U\').',
    ],
    howToUse:
      'Pick Demo or Practice and click Generate. Drag the 3D cube to inspect any angle, click face buttons or type notation, and toggle the 2D top-layer badge anytime.',
    tips: [
      'R/L/U/D/F/B = 90° clockwise looking at that face.',
      'Prime (\') = counter-clockwise · 2 = 180° half-turn.',
    ],
  },
  'cube-triggers': {
    summary:
      'Master the 3- and 4-move “triggers” (Sexy Move, Sledgehammer, Sune, Inverse Sexy) that make up almost every speedcubing algorithm.',
    steps: [
      'Instead of memorizing 12 individual letters, chunk algorithms into 2–3 muscle-memory triggers.',
      'Watch the chunked Demo playback and repeat until each trigger feels like one fluid motion.',
    ],
    howToUse: 'Type the trigger moves or use the on-screen buttons. Toggle Hint/Answer if you forget a chunk.',
    tips: [
      'Sexy Move: (R U R\' U\') · Sledgehammer: (R\' F R F\')',
    ],
  },
  'cube-f2l': {
    summary:
      'Intuitive F2L (First Two Layers) solves a bottom corner and its matching middle-layer edge together as one pair instead of layer by layer.',
    steps: [
      'Locate the target white-corner + middle-edge pair in the top layer.',
      'Pair them up (or separate them if stuck together) without breaking already-solved slots.',
      'Insert the joined pair cleanly into its front-right slot.',
    ],
    howToUse:
      'Use Demo mode to watch the intuitive pairing + insertion, then switch to Practice to solve the F2L pair yourself.',
  },
  'cube-pll': {
    summary:
      '2-Sided PLL Recognition trains you to identify which of the 21 Last-Layer permutations you have by looking only at the Front and Right faces — no cube rotations required.',
    steps: [
      'Scan the Front and Right top-row stickers for headlights (two matching corner stickers) and 2×1 or 3×1 blocks.',
      'Use the pattern of headlights + blocks + opposite colors to name the exact PLL case (e.g. T, Jb, Ua, Y).',
    ],
    howToUse:
      'Click Generate, inspect only the Front & Right sides (or toggle the 2D badge to learn), and type the PLL case code (like T, Ua, Jb) + Enter.',
  },
};
