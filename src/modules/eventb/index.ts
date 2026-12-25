import type { SkillModule } from '../../core/types';
import { applyBreak, breakSetupSchema, isBroken, type BreakState } from './break';
import BreakView from './BreakView.svelte';
import { fixSetupSchema, isFixed, type FixState } from './fix';
import FixView from './FixView.svelte';
import { goalSetupSchema, isGoal, prepareGoal, type GoalState } from './goal';
import GoalView from './GoalView.svelte';
import { applyTyping } from './input';
import { applyPo, isNamed, poSetupSchema, preparePo, type PoState } from './po';
import PoView from './PoView.svelte';
import { isSaid, prepareSay, saySetupSchema, type SayState } from './say';
import SayView from './SayView.svelte';

/** Name the PO: which proof obligation of a broken machine fails. */
export const nameThePo: SkillModule<PoState> = {
  id: 'eventb-po',
  title: 'Name the PO',
  answerKind: 'text',
  setupSchema: poSetupSchema,
  prepare: preparePo,
  apply: applyPo,
  matches: isNamed,
  isError: (_, after) => after.slip,
  demoStepMs: 150,
  View: PoView,
};

/** Write the goal: what a proof obligation asks to prove. */
export const writeTheGoal: SkillModule<GoalState> = {
  id: 'eventb-goal',
  title: 'Write the goal',
  answerKind: 'text',
  setupSchema: goalSetupSchema,
  prepare: prepareGoal,
  apply: applyTyping,
  matches: isGoal,
  demoStepMs: 150,
  View: GoalView,
};

/** Break it: run events until an invariant is false. */
export const breakIt: SkillModule<BreakState> = {
  id: 'eventb-break',
  title: 'Break it',
  answerKind: 'text',
  setupSchema: breakSetupSchema,
  apply: applyBreak,
  matches: isBroken,
  isError: (_, after) => after.slip,
  demoStepMs: 150,
  View: BreakView,
};

/** Fix the model: the guard or invariant that makes every obligation hold. */
export const fixTheModel: SkillModule<FixState> = {
  id: 'eventb-fix',
  title: 'Fix the model',
  answerKind: 'text',
  setupSchema: fixSetupSchema,
  apply: applyTyping,
  matches: isFixed,
  demoStepMs: 150,
  View: FixView,
};

/** Say it in Event-B: translate an English sentence into a condition, a value or an action. */
export const sayInEventB: SkillModule<SayState> = {
  id: 'eventb-say',
  title: 'Say it in Event-B',
  answerKind: 'text',
  setupSchema: saySetupSchema,
  prepare: prepareSay,
  apply: applyTyping,
  matches: isSaid,
  demoStepMs: 150,
  View: SayView,
};

/** Glue it: the invariant that ties a refinement to the machine it refines. */
export const glueIt: SkillModule<FixState> = { ...fixTheModel, id: 'eventb-glue', title: 'Glue it' };
