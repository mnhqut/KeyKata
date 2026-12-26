import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const editorTextGuides: Record<string, SkillGuideData> = {
  'editor-text': {
    summary:
      'Build muscle memory for universal text-editor shortcuts (cursor navigation, word selection, line editing, clipboard, and undo/redo).',
    steps: [
      'Watch the looping demo at the top to see how the cursor or text changes.',
      'Reproduce the exact same transformation in the lower editor using keyboard shortcuts.',
      'Press Tab any time to reveal or hide the expected key combination.',
    ],
    howToUse:
      'Pure keyboard — no mouse needed. Mistakes flash briefly and tell you what your key did so you can adjust immediately.',
  },
};
