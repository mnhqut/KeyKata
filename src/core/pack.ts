import { parse } from 'yaml';
import { z } from 'zod';
import { parseKeySpec } from './keyspec';
import { slotWords, type SlotWords } from './template';
import type { Answer, SkillItem, SkillModule } from './types';

const ItemSchema = z.object({
  id: z.string(),
  tags: z.array(z.string()).default([]),
  usefulness: z.number().min(0).max(100),
  input: z.string().optional(),
  template: z.string().optional(),
  accept: z.array(z.string()).default([]),
  setup: z.unknown().optional(),
  explain: z.string().default(''),
});

const PackSchema = z.object({
  version: z.string(),
  /** Share of picks that go to template items, whatever their number (otherwise 12 templates drown in 2000 words). */
  templateShare: z.number().min(0).lt(1).optional(),
  items: z.array(ItemSchema),
});

export interface Pack<S> {
  version: string;
  templateShare?: number;
  items: SkillItem<S>[];
  slots: SlotWords;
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

/** Builds a validated Pack from pre-parsed data (e.g. build-time compiled YAML or generated objects). */
export function loadPackData<S>(module: SkillModule<S>, rawData: unknown, hash?: string): Pack<S> {
  const raw = PackSchema.parse(rawData);
  const ids = new Set<string>();
  const items = raw.items.map((item): SkillItem<S> => {
    if (ids.has(item.id)) throw new Error(`Duplicate item id "${item.id}" in ${module.id} pack`);
    ids.add(item.id);
    if ((item.input === undefined) === (item.template === undefined))
      throw new Error(`Item "${item.id}" needs exactly one of input and template`);
    if (item.template !== undefined && module.answerKind !== 'text')
      throw new Error(`Template item "${item.id}" in a keys module`);
    const text = item.input ?? item.template!;
    const answer: Answer =
      module.answerKind === 'keys'
        ? { kind: 'keys', input: parseKeySpec(text), accept: item.accept.map(parseKeySpec) }
        : { kind: 'text', text };
    const setup = module.setupSchema.parse(item.setup);
    return {
      id: item.id,
      module: module.id,
      tags: item.tags,
      usefulness: item.usefulness,
      explain: item.explain,
      answer,
      // A template's setup is prepared once its text is drawn (instantiate).
      setup: item.template === undefined ? prepare(module, setup, answer) : setup,
      ...(item.template !== undefined && { template: item.template }),
    };
  });
  const versionHash = hash ?? hashText(JSON.stringify(rawData));
  return {
    version: `${raw.version}-${versionHash}`,
    templateShare: raw.templateShare,
    items,
    slots: slotWords(items),
  };
}

export function loadPack<S>(module: SkillModule<S>, yamlText: string): Pack<S> {
  return loadPackData(module, parse(yamlText), hashText(yamlText));
}

/** A template item with its text drawn: a plain item the judge and views handle like any other. */
export function instantiate<S>(module: SkillModule<S>, item: SkillItem<S>, text: string): SkillItem<S> {
  const answer: Answer = { kind: 'text', text };
  return { ...item, answer, setup: prepare(module, item.setup, answer) };
}

/** What to call an item in lists: its explanation, else its input. */
export function itemLabel(item: SkillItem<unknown>, text?: string): string {
  if (text !== undefined) return text;
  if (item.explain) return item.explain;
  return item.answer.kind === 'text' ? item.answer.text : item.id;
}
