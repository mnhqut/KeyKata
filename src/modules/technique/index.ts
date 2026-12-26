import type { Component } from 'svelte';
import { z } from 'zod';
import type { SkillModule } from '../../core/types';
import type { TrainerConfig } from './types';

/** The topic is the skill id without its prefix: "spot", or the trainer's judge topic. */
export interface TechniqueState {
  topic: string;
}

export function techniqueModule(
  { id, judgeTopic }: Pick<TrainerConfig, 'id' | 'judgeTopic'>,
  title: string,
  View: Component<{ state: TechniqueState; demo: boolean }>,
): SkillModule<TechniqueState> {
  return {
    id,
    title,
    answerKind: 'text',
    setupSchema: z.object({ topic: z.enum(['spot', judgeTopic]).default('spot') }),
    // The workspace handles its own input and records its own attempts.
    apply: (state) => state,
    matches: () => false,
    isError: () => false,
    answerInView: true,
    demoStepMs: 1300,
    View,
  };
}
