import { z } from 'zod';
import { chordId, type KeyInput } from '../../core/keyspec';

export interface Snapshot {
  text: string;
  cursor: number;
  /** Selection is anchor..cursor; null when nothing is selected. */
  anchor: number | null;
}

export interface EditorState extends Snapshot {
  clipboard: string;
  undo: Snapshot[];
  redo: Snapshot[];
}

const CURSOR_MARK = '|';
const ANCHOR_MARK = '~';

/** Pack authors mark the cursor with "|" and an optional selection anchor with "~": "rough ~feeling| on". */
export function parseMarked(marked: string): Snapshot {
  const count = (mark: string) => marked.split(mark).length - 1;
  if (count(CURSOR_MARK) !== 1) throw new Error(`"${marked}" needs exactly one "${CURSOR_MARK}" cursor mark`);
  if (count(ANCHOR_MARK) > 1) throw new Error(`"${marked}" has more than one "${ANCHOR_MARK}" anchor mark`);
  const cursorAt = marked.indexOf(CURSOR_MARK);
  const anchorAt = marked.indexOf(ANCHOR_MARK);
  const shift = (at: number, other: number) => (other >= 0 && other < at ? at - 1 : at);
  return {
    text: marked.replace(CURSOR_MARK, '').replace(ANCHOR_MARK, ''),
    cursor: shift(cursorAt, anchorAt),
    anchor: anchorAt < 0 ? null : shift(anchorAt, cursorAt),
  };
}

export const editorSetupSchema = z
  .object({
    text: z.string(),
    clipboard: z.string().default(''),
    undo: z.array(z.string()).default([]),
    redo: z.array(z.string()).default([]),
  })
  .transform((setup, ctx): EditorState => {
    try {
      return {
        ...parseMarked(setup.text),
        clipboard: setup.clipboard,
        undo: setup.undo.map(parseMarked),
        redo: setup.redo.map(parseMarked),
      };
    } catch (e) {
      ctx.addIssue({ code: 'custom', message: (e as Error).message });
      return z.NEVER;
    }
  });

type CharClass = 'space' | 'word' | 'punct';

function charClass(ch: string): CharClass {
  if (/\s/.test(ch)) return 'space';
  if (/[\p{L}\p{N}_]/u.test(ch)) return 'word';
  return 'punct';
}

// VS Code reference behaviour: skip whitespace, then one run of same-class characters.
function wordLeft(text: string, pos: number): number {
  while (pos > 0 && charClass(text[pos - 1]) === 'space') pos--;
  const cls = pos > 0 ? charClass(text[pos - 1]) : 'space';
  while (pos > 0 && charClass(text[pos - 1]) === cls) pos--;
  return pos;
}

function wordRight(text: string, pos: number): number {
  while (pos < text.length && charClass(text[pos]) === 'space') pos++;
  const cls = pos < text.length ? charClass(text[pos]) : 'space';
  while (pos < text.length && charClass(text[pos]) === cls) pos++;
  return pos;
}

const lineStart = (text: string, pos: number) => text.lastIndexOf('\n', pos - 1) + 1;

function lineEnd(text: string, pos: number): number {
  const nl = text.indexOf('\n', pos);
  return nl < 0 ? text.length : nl;
}

const lineIndex = (text: string, pos: number) => text.slice(0, pos).split('\n').length - 1;

function posAt(lines: string[], index: number, column: number): number {
  const before = lines.slice(0, index).reduce((sum, line) => sum + line.length + 1, 0);
  return before + Math.min(column, lines[index].length);
}

function verticalMove(text: string, pos: number, delta: -1 | 1): number {
  const lines = text.split('\n');
  const index = lineIndex(text, pos);
  const target = index + delta;
  if (target < 0) return 0;
  if (target >= lines.length) return text.length;
  return posAt(lines, target, pos - lineStart(text, pos));
}

function selection(s: Snapshot): [number, number] | null {
  if (s.anchor === null || s.anchor === s.cursor) return null;
  return [Math.min(s.anchor, s.cursor), Math.max(s.anchor, s.cursor)];
}

const snapshot = ({ text, cursor, anchor }: Snapshot): Snapshot => ({ text, cursor, anchor });

/** Every text change goes through here so it is undoable. */
function edit(s: EditorState, from: number, to: number, insert: string, cursor = from + insert.length): EditorState {
  return {
    ...s,
    text: s.text.slice(0, from) + insert + s.text.slice(to),
    cursor,
    anchor: null,
    undo: [...s.undo, snapshot(s)],
    redo: [],
  };
}

function replaceLines(s: EditorState, lines: string[], cursor: number): EditorState {
  return edit(s, 0, s.text.length, lines.join('\n'), cursor);
}

/** The current line including its newline, as VS Code copies/cuts it when nothing is selected. */
function lineRange(text: string, pos: number): [number, number] {
  return [lineStart(text, pos), Math.min(text.length, lineEnd(text, pos) + 1)];
}

type Motion = (text: string, pos: number) => number;

const MOTIONS: Record<string, Motion> = {
  Home: lineStart,
  End: lineEnd,
  ArrowLeft: (_, pos) => Math.max(0, pos - 1),
  ArrowRight: (text, pos) => Math.min(text.length, pos + 1),
  ArrowUp: (text, pos) => verticalMove(text, pos, -1),
  ArrowDown: (text, pos) => verticalMove(text, pos, 1),
  'Ctrl+ArrowLeft': wordLeft,
  'Ctrl+ArrowRight': wordRight,
  'Ctrl+Home': () => 0,
  'Ctrl+End': (text) => text.length,
};

function motion(s: EditorState, id: string): EditorState | null {
  const extend = id.includes('Shift+');
  const plain = id.replace('Shift+', '');
  const move = MOTIONS[plain];
  if (!move) return null;
  const sel = selection(s);
  if (!extend && sel && (plain === 'ArrowLeft' || plain === 'ArrowRight')) {
    return { ...s, cursor: plain === 'ArrowLeft' ? sel[0] : sel[1], anchor: null };
  }
  return { ...s, cursor: move(s.text, s.cursor), anchor: extend ? (s.anchor ?? s.cursor) : null };
}

function deleteWith(range: (s: EditorState) => [number, number]) {
  return (s: EditorState) => {
    const [from, to] = selection(s) ?? range(s);
    return from === to ? s : edit(s, from, to, '');
  };
}

function moveLine(s: EditorState, delta: -1 | 1): EditorState {
  const lines = s.text.split('\n');
  const index = lineIndex(s.text, s.cursor);
  const target = index + delta;
  if (target < 0 || target >= lines.length) return s;
  const column = s.cursor - lineStart(s.text, s.cursor);
  [lines[index], lines[target]] = [lines[target], lines[index]];
  return replaceLines(s, lines, posAt(lines, target, column));
}

function copyLine(s: EditorState, down: boolean): EditorState {
  const lines = s.text.split('\n');
  const index = lineIndex(s.text, s.cursor);
  const column = s.cursor - lineStart(s.text, s.cursor);
  lines.splice(index, 0, lines[index]);
  return replaceLines(s, lines, posAt(lines, down ? index + 1 : index, column));
}

function deleteLine(s: EditorState): EditorState {
  const lines = s.text.split('\n');
  const index = lineIndex(s.text, s.cursor);
  const column = s.cursor - lineStart(s.text, s.cursor);
  lines.splice(index, 1);
  if (lines.length === 0) lines.push('');
  return replaceLines(s, lines, posAt(lines, Math.min(index, lines.length - 1), column));
}

function insertLine(s: EditorState, below: boolean): EditorState {
  const lines = s.text.split('\n');
  const index = lineIndex(s.text, s.cursor) + (below ? 1 : 0);
  lines.splice(index, 0, '');
  return replaceLines(s, lines, posAt(lines, index, 0));
}

function copy(s: EditorState): string {
  const [from, to] = selection(s) ?? lineRange(s.text, s.cursor);
  return s.text.slice(from, to);
}

const COMMANDS: Record<string, (s: EditorState) => EditorState> = {
  'Ctrl+KeyA': (s) => ({ ...s, anchor: 0, cursor: s.text.length }),
  'Ctrl+KeyL': (s) => {
    const [from, to] = lineRange(s.text, s.cursor);
    return { ...s, anchor: from, cursor: to };
  },
  Backspace: deleteWith((s) => [Math.max(0, s.cursor - 1), s.cursor]),
  Delete: deleteWith((s) => [s.cursor, Math.min(s.text.length, s.cursor + 1)]),
  'Ctrl+Backspace': deleteWith((s) => [wordLeft(s.text, s.cursor), s.cursor]),
  'Ctrl+Delete': deleteWith((s) => [s.cursor, wordRight(s.text, s.cursor)]),
  'Ctrl+KeyC': (s) => ({ ...s, clipboard: copy(s) }),
  'Ctrl+KeyX': (s) => {
    const [from, to] = selection(s) ?? lineRange(s.text, s.cursor);
    return { ...edit(s, from, to, ''), clipboard: s.text.slice(from, to) };
  },
  'Ctrl+KeyV': (s) => {
    const [from, to] = selection(s) ?? [s.cursor, s.cursor];
    return edit(s, from, to, s.clipboard);
  },
  'Ctrl+KeyZ': (s) => {
    const previous = s.undo.at(-1);
    return previous ? { ...s, ...previous, undo: s.undo.slice(0, -1), redo: [...s.redo, snapshot(s)] } : s;
  },
  'Ctrl+KeyY': (s) => {
    const next = s.redo.at(-1);
    return next ? { ...s, ...next, redo: s.redo.slice(0, -1), undo: [...s.undo, snapshot(s)] } : s;
  },
  'Alt+ArrowUp': (s) => moveLine(s, -1),
  'Alt+ArrowDown': (s) => moveLine(s, 1),
  'Alt+Shift+ArrowUp': (s) => copyLine(s, false),
  'Alt+Shift+ArrowDown': (s) => copyLine(s, true),
  'Ctrl+Shift+KeyK': deleteLine,
  'Ctrl+Enter': (s) => insertLine(s, true),
  'Ctrl+Shift+Enter': (s) => insertLine(s, false),
};
COMMANDS['Ctrl+Shift+KeyZ'] = COMMANDS['Ctrl+KeyY'];

/** Unknown chords leave the state unchanged, so a wrong key visibly does nothing. */
export function applyEditor(state: EditorState, input: KeyInput): EditorState {
  const id = chordId(input.chord);
  return COMMANDS[id]?.(state) ?? motion(state, id) ?? state;
}
