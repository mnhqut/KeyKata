import { expect, it } from 'vitest';
import { SKILL_LIST } from './index';
import { SKILL_GUIDES } from './guides';

it('has exactly one guide per skill', () => {
  expect(Object.keys(SKILL_GUIDES).sort()).toEqual(SKILL_LIST.map((s) => s.id).sort());
});
