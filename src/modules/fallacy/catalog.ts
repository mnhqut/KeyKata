import { z } from 'zod';
import type { Passage } from '../technique/types';
import passagesMod from './passages.yaml';
import { FALLACY_DOMAINS } from './taxonomy';

const findingSchema = z
  .object({
    fallacy: z.string().min(1),
    span: z.string().min(1),
    problem: z.string().min(1),
    fix: z.string().min(1),
  })
  .transform((f): Passage['findings'][number] => ({ technique: f.fallacy, span: f.span, lines: [f.problem, f.fix] }));

const passageSchema = z
  .object({
    id: z.string().min(1),
    mode: z.enum(['spot', 'guard']),
    domain: z.enum(FALLACY_DOMAINS.map((d) => d.name)),
    source: z.string().default('curated'),
    text: z.string().min(10),
    validReason: z.string().optional(),
    suspectFallacy: z.string().optional(),
    isFallacy: z.boolean().optional(),
    guardExplanation: z.string().optional(),
    findings: z.array(findingSchema),
  })
  .transform(
    (p): Passage => ({
      id: p.id,
      mode: p.mode === 'spot' ? 'spot' : 'judge',
      setting: p.domain,
      source: p.source,
      text: p.text,
      findings: p.findings,
      cleanReason: p.validReason,
      suspect: p.suspectFallacy,
      answer: p.isFallacy === undefined ? undefined : p.isFallacy ? 1 : 2,
      verdictReason: p.guardExplanation,
    }),
  );

export const PASSAGES: readonly Passage[] = z
  .object({ passages: z.array(passageSchema).min(10) })
  .parse(passagesMod.data).passages;
