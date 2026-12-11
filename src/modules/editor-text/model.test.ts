import { describe, expect, it } from 'vitest';
import { loadPack } from '../../core/pack';
import { parseKeySpec } from '../../core/keyspec';
import { editorText } from '.';
import { applyEditor, editorSetupSchema, type EditorState } from './model';
import packYaml from './pack.yaml?raw';

const run = (state: EditorState, keys: string) =>
  parseKeySpec(keys).reduce((s, chord) => applyEditor(s, { chord, text: null }), state);

const setup = (text: string, extra: object = {}) => editorSetupSchema.parse({ text, ...extra });

/** Renders state back to the authoring notation, so expectations read like the pack. */
function marked(s: EditorState): string {
  const marks = [[s.cursor, '|']];
  if (s.anchor !== null && s.anchor !== s.cursor) marks.push([s.anchor, '~']);
  let text = s.text;
  for (const [pos, mark] of marks.sort((a, b) => (b[0] as number) - (a[0] as number))) {
    text = text.slice(0, pos as number) + mark + text.slice(pos as number);
  }
  return text;
}

describe('editor-text commands', () => {
  it.each([
    ['on tongue |and lips.', 'Ctrl+Left', 'on |tongue and lips.'],
    ['on |tongue and lips.', 'Ctrl+Right', 'on tongue| and lips.'],
    ['lips|. Next', 'Ctrl+Right', 'lips.| Next'],
    ['a\nb|c\nd', 'Home', 'a\n|bc\nd'],
    ['a\nb|c\nd', 'End', 'a\nbc|\nd'],
    ['a\nb|c', 'Ctrl+Home', '|a\nbc'],
    ['a|\nbc', 'Ctrl+End', 'a\nbc|'],
    ['abcd\nab|', 'Up', 'ab|cd\nab'],
    ['abc|d\nab', 'Down', 'abcd\nab|'],
    ['|abc', 'Left', '|abc'],
    ['ab|c', 'Ctrl+Q', 'ab|c'],
    ['ab|cd', 'Shift+End', 'ab~cd|'],
    ['ab ~cd| ef', 'Ctrl+Shift+Right', 'ab ~cd ef|'],
    ['ab ~cd| ef', 'Left', 'ab |cd ef'],
    ['ab ~cd| ef', 'Right', 'ab cd| ef'],
    ['a\nb|c\nd', 'Ctrl+L', 'a\n~bc\n|d'],
    ['ab|c', 'Ctrl+A', '~abc|'],
    ['abc|', 'Backspace', 'ab|'],
    ['|abc', 'Delete', '|bc'],
    ['ab ~cd| ef', 'Backspace', 'ab | ef'],
    ['one two|', 'Ctrl+Backspace', 'one |'],
    ['|one two', 'Ctrl+Delete', '| two'],
    ['drop |keep', 'Shift+Home Backspace', '|keep'],
    ['a\nb|c\nd', 'Alt+Up', 'b|c\na\nd'],
    ['a\nb|c\nd', 'Alt+Down', 'a\nd\nb|c'],
    ['a|b\nc', 'Shift+Alt+Down', 'ab\na|b\nc'],
    ['a\nb|c\nd', 'Ctrl+Shift+K', 'a\nd|'],
    ['a|b\nc', 'Ctrl+Enter', 'ab\n|\nc'],
    ['a\nb|c', 'Ctrl+Shift+Enter', 'a\n|\nbc'],
  ])('%j + %s → %j', (start, keys, expected) => {
    expect(marked(run(setup(start), keys))).toBe(expected);
  });

  it('copies the selection without changing the text', () => {
    const after = run(setup('a ~bc| d'), 'Ctrl+C');
    expect(after).toMatchObject({ clipboard: 'bc', text: 'a bc d' });
  });

  it('cuts the whole line when nothing is selected', () => {
    const after = run(setup('a\nb|c\nd'), 'Ctrl+X');
    expect(after).toMatchObject({ text: 'a\nd', clipboard: 'bc\n' });
  });

  it('pastes over the selection', () => {
    expect(marked(run(setup('a ~xx| d', { clipboard: 'bc' }), 'Ctrl+V'))).toBe('a bc| d');
  });

  it('undoes and redoes any edit, including preset history', () => {
    expect(marked(run(setup('fox|', { undo: ['brown fox|'] }), 'Ctrl+Z'))).toBe('brown fox|');
    expect(marked(run(setup('one two|'), 'Ctrl+Backspace Ctrl+Z'))).toBe('one two|');
    expect(marked(run(setup('one two|'), 'Ctrl+Backspace Ctrl+Z Ctrl+Y'))).toBe('one |');
    expect(marked(run(setup('one two|'), 'Ctrl+Backspace Ctrl+Z Ctrl+Shift+Z'))).toBe('one |');
  });

  it.each(['no cursor', 'two | cursors |', 'a ~b ~c|'])('rejects setup %j', (text) => {
    expect(() => setup(text)).toThrow(/mark/);
  });
});

describe('editor-text pack', () => {
  const pack = loadPack(editorText, packYaml);

  it('loads about 30 items', () => {
    expect(pack.items.length).toBeGreaterThanOrEqual(30);
  });

  it.each(pack.items.map((item) => [item.id, item] as const))('%s: the answer visibly changes the setup', (_, item) => {
    if (item.answer.kind !== 'keys') throw new Error('editor items are keys');
    const after = item.answer.input.reduce((s, chord) => applyEditor(s, { chord, text: null }), item.setup);
    const visible = (s: EditorState) => [s.text, s.cursor, s.anchor, s.clipboard];
    expect(visible(after)).not.toEqual(visible(item.setup));
  });
});
