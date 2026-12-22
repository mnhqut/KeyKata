import { z } from 'zod';
import passagesMod from './passages.yaml';
import { TACTIC_BY_ID, type ManipulationContext, type ManipulationFamily } from './taxonomy';

export const manipulationFindingSchema = z.object({
  tactic: z.string().min(1),
  span: z.string().min(1),
  mechanism: z.string().min(1),
  counter: z.string().min(1),
});

export type ManipulationFinding = z.infer<typeof manipulationFindingSchema>;

export const manipulationPassageSchema = z.object({
  id: z.string().min(1),
  mode: z.enum(['spot', 'boundary']),
  context: z.enum(['Personal', 'Work', 'Scam', 'Sales', 'Politics', 'Online']),
  source: z.string().default('curated'),
  text: z.string().min(10),
  healthyReason: z.string().optional(),
  suspectTactic: z.string().optional(),
  isManipulation: z.boolean().optional(),
  boundaryExplanation: z.string().optional(),
  healthyAlternative: z.string().optional(),
  findings: z.array(manipulationFindingSchema),
});

export type ManipulationPassage = z.infer<typeof manipulationPassageSchema>;

const passagesFileSchema = z.object({
  passages: z.array(manipulationPassageSchema).min(2),
});

const parsed = passagesFileSchema.parse(passagesMod.data);

export const MANIPULATION_PASSAGES: readonly ManipulationPassage[] = parsed.passages;
export const SPOT_MANIPULATION_PASSAGES: readonly ManipulationPassage[] = MANIPULATION_PASSAGES.filter(
  (p) => p.mode === 'spot',
);
export const BOUNDARY_MANIPULATION_PASSAGES: readonly ManipulationPassage[] = MANIPULATION_PASSAGES.filter(
  (p) => p.mode === 'boundary',
);

export function passageManipulationFamilies(p: ManipulationPassage): ManipulationFamily[] {
  const fams = new Set<ManipulationFamily>();
  for (const f of p.findings) {
    const def = TACTIC_BY_ID.get(f.tactic);
    if (def) fams.add(def.family);
  }
  if (p.suspectTactic) {
    const def = TACTIC_BY_ID.get(p.suspectTactic);
    if (def) fams.add(def.family);
  }
  return [...fams];
}

export function filterManipulationPassages(
  source: readonly ManipulationPassage[],
  selectedFamilies: readonly string[],
  selectedContexts: readonly string[],
): ManipulationPassage[] {
  const famSet = new Set(selectedFamilies);
  const ctxSet = new Set(selectedContexts);
  return source.filter((p) => {
    if (ctxSet.size > 0 && !ctxSet.has(p.context)) return false;
    if (famSet.size > 0) {
      const fams = passageManipulationFamilies(p);
      if (fams.length === 0) return false;
      if (!fams.some((f) => famSet.has(f))) return false;
    }
    return true;
  });
}

export type { ManipulationContext, ManipulationFamily };
