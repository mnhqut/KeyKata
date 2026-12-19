import { describe, expect, it } from 'vitest';
import { typing } from '../modules/typing';
import { instantiate, itemLabel, loadPack } from './pack';

const yaml = (items: string) => `version: "1"\ntemplateShare: 0.2\nitems:\n${items}`;

describe('loadPack', () => {
  it('defaults explain to empty and keeps templates unprepared until drawn', () => {
    const pack = loadPack(typing, yaml(`  - { id: a, usefulness: 50, input: 'cat' }\n  - { id: t, usefulness: 50, template: '{W}.', explain: Capital }`));
    const [word, tpl] = pack.items;
    expect(word.explain).toBe('');
    expect(word.setup).toEqual({ target: 'cat', typed: '', wrong: null });
    expect(tpl.template).toBe('{W}.');
    expect(pack.templateShare).toBe(0.2);
    expect(pack.slots.words).toEqual(['cat']);

    const drawn = instantiate(typing, tpl, 'Cat.');
    expect(drawn.answer).toEqual({ kind: 'text', text: 'Cat.' });
    expect(drawn.setup).toEqual({ target: 'Cat.', typed: '', wrong: null });
  });

  it.each([
    ['neither', `  - { id: a, usefulness: 50 }`],
    ['both', `  - { id: a, usefulness: 50, input: 'x', template: '{w}' }`],
  ])('rejects an item with %s of input and template', (_, items) => {
    expect(() => loadPack(typing, yaml(items))).toThrow(/exactly one/);
  });
});

describe('itemLabel', () => {
  const pack = loadPack(typing, yaml(`  - { id: a, usefulness: 50, input: 'cat' }\n  - { id: b, usefulness: 50, input: 'été', explain: summer }`));

  it('uses the drawn text, else the explanation, else the input', () => {
    expect(itemLabel(pack.items[0], 'Cat.')).toBe('Cat.');
    expect(itemLabel(pack.items[1])).toBe('summer');
    expect(itemLabel(pack.items[0])).toBe('cat');
  });
});
