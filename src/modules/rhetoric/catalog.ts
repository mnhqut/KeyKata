import { z } from 'zod';
import passagesMod from './passages.yaml';
import { DEVICE_BY_ID, type RhetoricFamily, type RhetoricGenre } from './taxonomy';

export const rhetoricFindingSchema = z.object({
  device: z.string().min(1),
  span: z.string().min(1),
  job: z.string().min(1),
  why: z.string().min(1),
});

export type RhetoricFinding = z.infer<typeof rhetoricFindingSchema>;

export const rhetoricPassageSchema = z.object({
  id: z.string().min(1),
  mode: z.enum(['spot', 'grade']),
  genre: z.enum(['Speech', 'Op-Ed', 'Essay', 'Work', 'Talk', 'Editorial']),
  source: z.string().default('curated'),
  text: z.string().min(10),
  plainReason: z.string().optional(),
  targetDevice: z.string().optional(),
  grade: z.enum(['effective', 'misfire']).optional(),
  gradeExplanation: z.string().optional(),
  sharpen: z.string().optional(),
  findings: z.array(rhetoricFindingSchema),
});

export type RhetoricPassage = z.infer<typeof rhetoricPassageSchema>;

const passagesFileSchema = z.object({
  passages: z.array(rhetoricPassageSchema).min(2),
});

const parsed = passagesFileSchema.parse(passagesMod.data);

export const RHETORIC_PASSAGES: readonly RhetoricPassage[] = parsed.passages;
export const SPOT_RHETORIC_PASSAGES: readonly RhetoricPassage[] = RHETORIC_PASSAGES.filter((p) => p.mode === 'spot');
export const GRADE_RHETORIC_PASSAGES: readonly RhetoricPassage[] = RHETORIC_PASSAGES.filter((p) => p.mode === 'grade');

export function passageFamilies(p: RhetoricPassage): RhetoricFamily[] {
  const fams = new Set<RhetoricFamily>();
  for (const f of p.findings) {
    const def = DEVICE_BY_ID.get(f.device);
    if (def) fams.add(def.family);
  }
  if (p.targetDevice) {
    const def = DEVICE_BY_ID.get(p.targetDevice);
    if (def) fams.add(def.family);
  }
  return [...fams];
}

export function filterRhetoricPassages(
  source: readonly RhetoricPassage[],
  selectedFamilies: readonly string[],
  selectedGenres: readonly string[],
): RhetoricPassage[] {
  const famSet = new Set(selectedFamilies);
  const genreSet = new Set(selectedGenres);
  return source.filter((p) => {
    if (genreSet.size > 0 && !genreSet.has(p.genre)) return false;
    if (famSet.size > 0) {
      const fams = passageFamilies(p);
      if (fams.length === 0) return false;
      if (!fams.some((f) => famSet.has(f))) return false;
    }
    return true;
  });
}

export type { RhetoricFamily, RhetoricGenre };
