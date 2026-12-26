import { z } from 'zod';
import type { Passage } from '../technique/types';
import passagesMod from './passages.yaml';
import { RHETORIC_GENRES } from './taxonomy';

const findingSchema = z
  .object({
    device: z.string().min(1),
    span: z.string().min(1),
    job: z.string().min(1),
    why: z.string().min(1),
  })
  .transform((f): Passage['findings'][number] => ({ technique: f.device, span: f.span, lines: [f.job, f.why] }));

const passageSchema = z
  .object({
    id: z.string().min(1),
    mode: z.enum(['spot', 'grade']),
    genre: z.enum(RHETORIC_GENRES.map((g) => g.name)),
    source: z.string().default('curated'),
    text: z.string().min(10),
    plainReason: z.string().optional(),
    targetDevice: z.string().optional(),
    grade: z.enum(['effective', 'misfire']).optional(),
    gradeExplanation: z.string().optional(),
    sharpen: z.string().optional(),
    findings: z.array(findingSchema),
  })
  .transform(
    (p): Passage => ({
      id: p.id,
      mode: p.mode === 'spot' ? 'spot' : 'judge',
      setting: p.genre,
      source: p.source,
      text: p.text,
      findings: p.findings,
      cleanReason: p.plainReason,
      suspect: p.targetDevice,
      answer: p.grade === undefined ? undefined : p.grade === 'effective' ? 1 : 2,
      verdictReason: p.gradeExplanation,
      rewrite: p.sharpen,
    }),
  );

export const RHETORIC_PASSAGES: readonly Passage[] = z
  .object({ passages: z.array(passageSchema).min(2) })
  .parse(passagesMod.data).passages;
