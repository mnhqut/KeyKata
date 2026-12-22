import type { SkillModule } from '../../core/types';
import GraphsView from './GraphsView.svelte';
import { applyGraph, graphSetupSchema, isGraphError, matchesGraph, type GraphModuleState } from './model';

/** Weighted graph algorithms trainer: Dijkstra shortest path & MST (Prim / Kruskal). */
export const graphs: SkillModule<GraphModuleState> = {
  id: 'graphs',
  title: 'Graphs',
  answerKind: 'text',
  setupSchema: graphSetupSchema,
  apply: applyGraph,
  matches: matchesGraph,
  isError: isGraphError,
  answerInView: true,
  demoStepMs: 500,
  View: GraphsView,
};
