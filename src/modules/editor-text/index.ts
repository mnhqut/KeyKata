import type { SkillModule } from '../../core/types';
import EditorView from './EditorView.svelte';
import { applyEditor, editorSetupSchema, type EditorState } from './model';

export const editorText: SkillModule<EditorState> = {
  id: 'editor-text',
  title: 'Text editing',
  answerKind: 'keys',
  setupSchema: editorSetupSchema,
  apply: applyEditor,
  demoStepMs: 700,
  View: EditorView,
};
