import { describe, expect, it } from 'vitest';
import { inputFromText } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import type { SkillModule } from '../../core/types';
import { breakIt, fixTheModel, glueIt, nameThePo, sayInEventB, writeTheGoal } from '.';
import breakYaml from './break.yaml?raw';
import fixYaml from './fix.yaml?raw';
import glueYaml from './glue.yaml?raw';
import goalYaml from './goal.yaml?raw';
import poYaml from './po.yaml?raw';
import sayYaml from './say.yaml?raw';

function packTests<S>(module: SkillModule<S>, yaml: string, question: (setup: S) => unknown = (setup) => setup) {
  describe(`${module.title} pack`, () => {
    const pack = loadPack(module, yaml);

    it.each(pack.items.map((i) => [i.id, i] as const))('%s: typing the answer solves it on the last key', (_, item) => {
      if (item.answer.kind !== 'text') throw new Error('text pack');
      const target = item.answer.text;
      expect(target).toMatch(/^[\x20-\x7e\n]+$/);
      let state = item.setup;
      const solvedAt: number[] = [];
      [...target].forEach((ch, i) => {
        const input = inputFromText(ch);
        state = module.apply(state, input);
        expect(module.isError?.(input, state) ?? false).toBe(false);
        if (module.matches!(state, target)) solvedAt.push(i);
      });
      expect(solvedAt).toEqual([target.length - 1]);
    });

    it('shows no two items with the same question', () => {
      const shown = pack.items.map((i) => JSON.stringify(question(i.setup)));
      expect(new Set(shown).size).toBe(shown.length);
    });
  });
}

packTests(nameThePo, poYaml, ({ model, machine }) => [model, machine]);
packTests(writeTheGoal, goalYaml, ({ model, obligation }) => [model, obligation]);
packTests(breakIt, breakYaml, ({ model }) => model);
packTests(fixTheModel, fixYaml, ({ model }) => model);
packTests(sayInEventB, sayYaml, ({ english, given }) => [english, given]);
packTests(glueIt, glueYaml, ({ model }) => model);
