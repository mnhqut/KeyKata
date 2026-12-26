import { z } from 'zod';
import type { Passage } from '../technique/types';
import passagesMod from './passages.yaml';
import { MANIPULATION_CONTEXTS } from './taxonomy';

const findingSchema = z
  .object({
    tactic: z.string().min(1),
    span: z.string().min(1),
    mechanism: z.string().min(1),
    counter: z.string().min(1),
  })
  .transform((f): Passage['findings'][number] => ({
    technique: f.tactic,
    span: f.span,
    lines: [f.mechanism, f.counter],
  }));

const passageSchema = z
  .object({
    id: z.string().min(1),
    mode: z.enum(['spot', 'boundary']),
    context: z.enum(MANIPULATION_CONTEXTS.map((c) => c.name)),
    source: z.string().default('curated'),
    text: z.string().min(10),
    healthyReason: z.string().optional(),
    suspectTactic: z.string().optional(),
    isManipulation: z.boolean().optional(),
    boundaryExplanation: z.string().optional(),
    healthyAlternative: z.string().optional(),
    findings: z.array(findingSchema),
  })
  .transform(
    (p): Passage => ({
      id: p.id,
      mode: p.mode === 'spot' ? 'spot' : 'judge',
      setting: p.context,
      source: p.source,
      text: p.text,
      findings: p.findings,
      cleanReason: p.healthyReason,
      suspect: p.suspectTactic,
      answer: p.isManipulation === undefined ? undefined : p.isManipulation ? 1 : 2,
      verdictReason: p.boundaryExplanation,
      rewrite: p.healthyAlternative,
    }),
  );

export const MANIPULATION_PASSAGES: readonly Passage[] = z
  .object({ passages: z.array(passageSchema).min(2) })
  .parse(passagesMod.data).passages;
