import type { SkillModule } from '../../core/types';
import CubeView from './CubeView.svelte';
import { applyCube, cubeSetupSchema, isCubeError, matchesCube, type CubeModuleState } from './model';

/** Interactive 3D Rubik's Cube trainer: Basic Solve, Chunked Triggers, Intuitive F2L, and 2-Sided PLL. */
export const cube: SkillModule<CubeModuleState> = {
  id: 'cube',
  title: "Rubik's Cube",
  answerKind: 'text',
  setupSchema: cubeSetupSchema,
  apply: applyCube,
  matches: matchesCube,
  isError: isCubeError,
  answerInView: true,
  demoStepMs: 500,
  View: CubeView,
};
