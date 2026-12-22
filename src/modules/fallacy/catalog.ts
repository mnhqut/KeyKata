import { z } from 'zod';
import passagesMod from './passages.yaml';
import { FALLACY_BY_ID, type FallacyCategory, type FallacyDomain } from './taxonomy';

export const findingSchema = z.object({
  fallacy: z.string().min(1),
  span: z.string().min(1),
  problem: z.string().min(1),
  fix: z.string().min(1),
});

export type FallacyFinding = z.infer<typeof findingSchema>;

export const passageSchema = z.object({
  id: z.string().min(1),
  mode: z.enum(['spot', 'guard']),
  domain: z.enum(['Work', 'Politics', 'Ads', 'Social Media', 'Science', 'Everyday', 'News']),
  source: z.string().default('curated'),
  text: z.string().min(10),
  validReason: z.string().optional(),
  suspectFallacy: z.string().optional(),
  isFallacy: z.boolean().optional(),
  guardExplanation: z.string().optional(),
  findings: z.array(findingSchema),
});

export type FallacyPassage = z.infer<typeof passageSchema>;

const passagesFileSchema = z.object({
  passages: z.array(passageSchema).min(10),
});

const parsed = passagesFileSchema.parse(passagesMod.data);

export const PASSAGES: readonly FallacyPassage[] = parsed.passages;
export const SPOT_PASSAGES: readonly FallacyPassage[] = PASSAGES.filter((p) => p.mode === 'spot');
export const GUARD_PASSAGES: readonly FallacyPassage[] = PASSAGES.filter((p) => p.mode === 'guard');

export function passageCategories(p: FallacyPassage): FallacyCategory[] {
  const cats = new Set<FallacyCategory>();
  for (const f of p.findings) {
    const def = FALLACY_BY_ID.get(f.fallacy);
    if (def) cats.add(def.category);
  }
  if (p.suspectFallacy) {
    const def = FALLACY_BY_ID.get(p.suspectFallacy);
    if (def) cats.add(def.category);
  }
  return [...cats];
}

export function filterPassages(
  source: readonly FallacyPassage[],
  selectedCategories: readonly string[],
  selectedDomains: readonly string[],
): FallacyPassage[] {
  const catSet = new Set(selectedCategories);
  const domSet = new Set(selectedDomains);
  return source.filter((p) => {
    if (domSet.size > 0 && !domSet.has(p.domain)) return false;
    if (catSet.size > 0) {
      const pCats = passageCategories(p);
      // Valid spot passages have no category; include them only when no category filter is active
      if (pCats.length === 0) return false;
      if (!pCats.some((c) => catSet.has(c))) return false;
    }
    return true;
  });
}

export type { FallacyCategory, FallacyDomain };
