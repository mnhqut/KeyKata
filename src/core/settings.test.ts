import { describe, expect, it } from 'vitest';
import { cycle, parseSettings } from './settings';

describe('parseSettings', () => {
  it.each([null, 'not json', '{"speed": 7, "sessionLength": "x"}'])('falls back to defaults for %j', (raw) => {
    expect(parseSettings(raw)).toEqual({
      speed: 1,
      sessionLength: 20,
      module: 'editor-text',
      sessionsSinceExport: 0,
      theme: 'dark',
    });
  });

  it('keeps valid stored values', () => {
    expect(parseSettings('{"speed": 2, "sessionLength": 0, "module": "latex"}')).toMatchObject({
      speed: 2, sessionLength: 0, module: 'latex',
    });
  });
});

it('cycle wraps around', () => {
  expect(cycle([10, 20, 0], 0)).toBe(10);
});
