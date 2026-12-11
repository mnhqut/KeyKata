import type { SkillModule } from '../../core/types';
import { applyTyping, isTypingError, matchesTyping, prepareTyping, typingSetupSchema, type TypingState } from './model';
import TypingView from './TypingView.svelte';

export const typing: SkillModule<TypingState> = {
  id: 'typing',
  title: 'Typing',
  answerKind: 'text',
  setupSchema: typingSetupSchema,
  prepare: prepareTyping,
  apply: applyTyping,
  matches: matchesTyping,
  isError: isTypingError,
  answerInView: true,
  demoStepMs: 110,
  View: TypingView,
};
