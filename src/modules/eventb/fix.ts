import { z } from 'zod';
import { judge, type Rule, type Verdict } from './check.ts';
import { listedScopeSchema } from './states.ts';

/** Shared by Fix the model and Glue it: a machine with a hole ▢ for one guard or invariant. */
export interface FixState {
  model: string;
  /** Obligations that Rodin cannot prove while the hole is empty. */
  failing: string[];
  rule: Rule;
  /** Why the condition is needed, for when it is found. */
  why: string;
  source: string;
}

const ruleSchema = z
  .object({
    kind: z.enum(['guard', 'invariant']),
    scope: listedScopeSchema,
    allow: z.string(),
    forbid: z.array(z.string()),
    steps: z.array(z.string()),
  })
  .transform(
    ({ allow, forbid, steps, ...rule }): Rule => ({
      ...rule,
      allow: allow.split(' ').map(Number),
      forbid: forbid.map((line) => {
        const [at, name] = line.split(' ');
        return [Number(at), name];
      }),
      steps: steps.map((line) => {
        const [from, to, event] = line.split(' ');
        return [Number(from), Number(to), event];
      }),
    }),
  );

export const fixSetupSchema = z
  .object({ model: z.string(), failing: z.array(z.string()), rule: ruleSchema, why: z.string() })
  .transform((setup): FixState => ({ ...setup, source: '' }));

export const fixVerdict = (state: FixState): Verdict => judge(state.rule, state.source);

export function fixNote(state: FixState): string | null {
  const { ok, note } = fixVerdict(state);
  return ok ? state.why : note;
}

export const isFixed = (state: FixState): boolean => fixVerdict(state).ok;
