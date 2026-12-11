import { parse } from 'yaml';
import { z } from 'zod';
import { parseKeySpec } from './keyspec';
import type { Answer, SkillItem, SkillModule } from './types';

const ItemSchema = z.object({
  id: z.string(),
  tags: z.array(z.string()).default([]),
  usefulness: z.number().min(0).max(100),
  input: z.string(),
  accept: z.array(z.string()).default([]),
  setup: z.unknown().optional(),
  explain: z.string(),
});

const PackSchema = z.object({ version: z.string(), items: z.array(ItemSchema) });

export interface Pack<S> {
  version: string;
  items: SkillItem<S>[];
}

/** FNV-1a; ties attempts to the exact pack content (determinism: seed + pack hash). */
export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

function prepare<S>(module: SkillModule<S>, setup: S, answer: Answer): S {
  return module.prepare ? module.prepare(setup, answer) : setup;
}

export function loadPack<S>(module: SkillModule<S>, yamlText: string): Pack<S> {
  const raw = PackSchema.parse(parse(yamlText));
  const ids = new Set<string>();
  return {
    version: `${raw.version}-${hashText(yamlText)}`,
    items: raw.items.map((item) => {
      if (ids.has(item.id)) throw new Error(`Duplicate item id "${item.id}" in ${module.id} pack`);
      ids.add(item.id);
      const answer: Answer =
        module.answerKind === 'keys'
          ? { kind: 'keys', input: parseKeySpec(item.input), accept: item.accept.map(parseKeySpec) }
          : { kind: 'text', text: item.input };
      return {
        id: item.id,
        module: module.id,
        tags: item.tags,
        usefulness: item.usefulness,
        explain: item.explain,
        answer,
        setup: prepare(module, module.setupSchema.parse(item.setup), answer),
      };
    }),
  };
}
