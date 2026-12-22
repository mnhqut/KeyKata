import { stringify } from 'yaml';
import { EAR_ENTRIES, KIND_LABEL } from './catalog';

export function earPackData() {
  const items = EAR_ENTRIES.map((entry) => ({
    id: entry.id,
    tags: [entry.kind],
    usefulness: entry.usefulness,
    input: entry.answer,
    // Only reveal the category, never the answer itself.
    explain: KIND_LABEL[entry.kind],
    setup: { kind: entry.kind, steps: entry.steps, stepSec: entry.stepSec },
  }));
  return { version: '1', items };
}

/** Generates the ear training pack (intervals, chord qualities, scales, short melodies) as YAML for loadPack. */
export function earPackYaml(): string {
  return stringify(earPackData());
}
