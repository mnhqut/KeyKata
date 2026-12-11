import { describe, expect, it } from 'vitest';
import { chordFromEvent, chordId, parseKeySpec, textFromEvent } from './keyspec';

describe('parseKeySpec', () => {
  it.each([
    ['End', ['End']],
    ['Ctrl+Left', ['Ctrl+ArrowLeft']],
    ['Shift+Ctrl+p', ['Ctrl+Shift+KeyP']],
    ['Ctrl+K Ctrl+S', ['Ctrl+KeyK', 'Ctrl+KeyS']],
    ['g g', ['KeyG', 'KeyG']],
  ])('%s', (text, ids) => {
    expect(parseKeySpec(text).map(chordId)).toEqual(ids);
  });

  it('rejects unknown modifiers', () => {
    expect(() => parseKeySpec('Hyper+A')).toThrow(/Hyper/);
  });
});

const noMods = { key: '', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false };
const altGr = { ...noMods, ctrlKey: true, altKey: true, getModifierState: (k: string) => k === 'AltGraph' };

describe('chordFromEvent', () => {
  it('uses the physical key code, so layouts do not matter', () => {
    const e = { ...noMods, code: 'KeyZ', ctrlKey: true }; // AZERTY: the key labelled W
    expect(chordId(chordFromEvent(e)!)).toBe('Ctrl+KeyZ');
  });

  it('ignores a lone modifier press', () => {
    expect(chordFromEvent({ ...noMods, code: 'ControlLeft', ctrlKey: true })).toBeNull();
  });
});

describe('AltGr (Windows reports it as Ctrl+Alt)', () => {
  it('is not read as Ctrl+Alt, so AltGr+P never triggers the pause chord', () => {
    expect(chordId(chordFromEvent({ ...altGr, code: 'KeyP', key: 'p' })!)).toBe('KeyP');
  });

  it('still yields the typed character, e.g. a backslash on AZERTY', () => {
    expect(textFromEvent({ ...altGr, code: 'Digit8', key: '\\' })).toBe('\\');
  });
});

describe('textFromEvent', () => {
  it.each([
    [{ ...noMods, key: '{', shiftKey: true }, '{'],
    [{ ...noMods, key: 'é' }, 'é'],
    [{ ...noMods, key: 'c', ctrlKey: true }, null],
    [{ ...noMods, key: 'Backspace' }, null],
  ])('%j → %j', (e, expected) => {
    expect(textFromEvent({ code: '', ...e })).toBe(expected);
  });
});
