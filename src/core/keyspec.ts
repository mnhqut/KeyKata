export type Mod = 'Ctrl' | 'Alt' | 'Shift' | 'Meta';
const MOD_ORDER: Mod[] = ['Ctrl', 'Alt', 'Shift', 'Meta'];

/** `code` is a KeyboardEvent.code (physical key), so shortcuts work on any layout. */
export interface Chord {
  mods: Mod[];
  code: string;
}
export type KeySpec = Chord[];

const ALIASES: Record<string, string> = {
  Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown',
  Esc: 'Escape', Del: 'Delete', Space: 'Space',
};

function tokenToCode(token: string): string {
  if (ALIASES[token]) return ALIASES[token];
  if (/^[A-Za-z]$/.test(token)) return `Key${token.toUpperCase()}`;
  if (/^[0-9]$/.test(token)) return `Digit${token}`;
  return token;
}

function codeToLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[code]!;
  return code;
}

/** Parses "Ctrl+Shift+P" or a sequence "Ctrl+K Ctrl+S". */
export function parseKeySpec(text: string): KeySpec {
  return text.trim().split(/\s+/).map((part) => {
    const tokens = part.split('+');
    const code = tokenToCode(tokens.pop()!);
    const mods = tokens.map((t) => {
      if (!MOD_ORDER.includes(t as Mod)) throw new Error(`Unknown modifier "${t}" in "${text}"`);
      return t as Mod;
    });
    return { mods: MOD_ORDER.filter((m) => mods.includes(m)), code };
  });
}

export function chordLabels(chord: Chord): string[] {
  return [...chord.mods, codeToLabel(chord.code)];
}

export function chordId(chord: Chord): string {
  return [...chord.mods, chord.code].join('+');
}

export function sameChord(a: Chord, b: Chord): boolean {
  return chordId(a) === chordId(b);
}

const MODIFIER_CODES = /^(Control|Alt|Shift|Meta|OS|AltGraph)(Left|Right)?$/;

type KeyEventLike = Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'> & {
  getModifierState?(key: string): boolean;
};

// On Windows, AltGr (used on AZERTY for \ { } [ ] @ #) reports ctrlKey + altKey.
const isAltGraph = (e: KeyEventLike) => e.getModifierState?.('AltGraph') ?? false;

/** Returns null for a lone modifier press, which is never a complete chord. */
export function chordFromEvent(e: KeyEventLike): Chord | null {
  if (MODIFIER_CODES.test(e.code)) return null;
  const altGraph = isAltGraph(e);
  const mods: Mod[] = [];
  if (e.ctrlKey && !altGraph) mods.push('Ctrl');
  if (e.altKey && !altGraph) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  if (e.metaKey) mods.push('Meta');
  return { mods, code: e.code };
}

/** The printed character, for text modules; null for shortcuts and non-printing keys. */
export function textFromEvent(e: KeyEventLike): string | null {
  if (e.key.length !== 1) return null;
  if ((e.ctrlKey || e.altKey || e.metaKey) && !isAltGraph(e)) return null;
  return e.key;
}

export interface KeyInput {
  chord: Chord;
  text: string | null;
}

export function inputFromText(text: string): KeyInput {
  return { chord: { mods: [], code: '' }, text };
}
