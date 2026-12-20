const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

/** Spelled note: letter index (C = 0) plus accidental in semitones (♯ = +1, ♭ = -1). */
export interface Note {
  letter: number;
  acc: number;
}

const mod12 = (n: number) => ((n % 12) + 12) % 12;

export const pitchClass = (n: Note) => mod12(LETTER_PC[n.letter] + n.acc);

export const noteName = (n: Note) => LETTERS[n.letter] + (n.acc > 0 ? '♯'.repeat(n.acc) : '♭'.repeat(-n.acc));

/** "F♯" or "F♯4" (scientific pitch: C4 = middle C). */
export function parsePitch(name: string): { note: Note; octave: number | null } {
  const m = /^([A-G])(♯*|♭*)(\d)?$/.exec(name);
  if (!m) throw new Error(`Bad note name "${name}"`);
  const note = { letter: LETTERS.indexOf(m[1]), acc: m[2].length * (m[2].startsWith('♭') ? -1 : 1) };
  return { note, octave: m[3] === undefined ? null : Number(m[3]) };
}

export const parseNote = (name: string) => parsePitch(name).note;

export const stripOctave = (name: string) => name.replace(/\d$/, '');

export type Clef = 'treble' | 'bass' | 'alto';

/** Diatonic index (octave × 7 + letter) of each clef's bottom line: E4, G2, F3. */
export const CLEF_BOTTOM: Record<Clef, number> = { treble: 30, bass: 18, alto: 24 };

// Staff position = steps above the bottom line: 0 = bottom line, 1 = first space, 8 = top line.

export function pitchAt(clef: Clef, position: number, acc: number): string {
  const index = CLEF_BOTTOM[clef] + position;
  return noteName({ letter: index % 7, acc }) + Math.floor(index / 7);
}

export function staffPosition(clef: Clef, name: string): number {
  const { note, octave } = parsePitch(name);
  if (octave === null) throw new Error(`Note "${name}" needs an octave to sit on a staff`);
  return octave * 7 + note.letter - CLEF_BOTTOM[clef];
}

/** Ledger lines a note needs: below the bottom line (position ≤ -2) or above the top line (≥ 10). */
export const ledgerLines = (position: number) =>
  position < 0 ? Math.floor(-position / 2) : position > 8 ? Math.floor((position - 8) / 2) : 0;

/** Generic name for a pitch with no spelling context (a wrong key). */
export const PC_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/** Interval as semitones + letter steps: the letter steps make the spelling correct (F♯m7 has C♯, not D♭). */
type Interval = [semis: number, steps: number];
const P1: Interval = [0, 0];
const M2: Interval = [2, 1];
const m3: Interval = [3, 2];
const M3: Interval = [4, 2];
const P4: Interval = [5, 3];
const d5: Interval = [6, 4];
const P5: Interval = [7, 4];
const A5: Interval = [8, 4];
const d7: Interval = [9, 6];
const m7: Interval = [10, 6];
const M7: Interval = [11, 6];

export function transpose(root: Note, [semis, steps]: Interval): Note {
  const letter = (root.letter + steps) % 7;
  const diff = mod12(pitchClass(root) + semis - LETTER_PC[letter]);
  return { letter, acc: diff > 6 ? diff - 12 : diff };
}

export interface Quality {
  /** Item id part: ASCII. */
  id: string;
  symbol: string;
  name: string;
  intervals: Interval[];
  usefulness: number;
}

export const QUALITIES: Quality[] = [
  { id: 'maj', symbol: '', name: 'major', intervals: [P1, M3, P5], usefulness: 100 },
  { id: 'min', symbol: 'm', name: 'minor', intervals: [P1, m3, P5], usefulness: 95 },
  { id: '7', symbol: '7', name: 'dominant 7th', intervals: [P1, M3, P5, m7], usefulness: 85 },
  { id: 'm7', symbol: 'm7', name: 'minor 7th', intervals: [P1, m3, P5, m7], usefulness: 80 },
  { id: 'maj7', symbol: 'maj7', name: 'major 7th', intervals: [P1, M3, P5, M7], usefulness: 70 },
  { id: 'sus4', symbol: 'sus4', name: 'suspended 4th', intervals: [P1, P4, P5], usefulness: 55 },
  { id: 'dim', symbol: 'dim', name: 'diminished', intervals: [P1, m3, d5], usefulness: 50 },
  { id: 'sus2', symbol: 'sus2', name: 'suspended 2nd', intervals: [P1, M2, P5], usefulness: 45 },
  { id: 'm7b5', symbol: 'm7♭5', name: 'half-diminished 7th', intervals: [P1, m3, d5, m7], usefulness: 45 },
  { id: 'aug', symbol: 'aug', name: 'augmented', intervals: [P1, M3, A5], usefulness: 35 },
  { id: 'dim7', symbol: 'dim7', name: 'diminished 7th', intervals: [P1, m3, d5, d7], usefulness: 35 },
];

/** The 12 roots as usually spelled, with how common their keys are. */
export const ROOTS: { name: string; factor: number }[] = [
  ['C', 1], ['D♭', 0.75], ['D', 1], ['E♭', 0.9], ['E', 0.9], ['F', 1],
  ['F♯', 0.75], ['G', 1], ['A♭', 0.75], ['A', 1], ['B♭', 0.9], ['B', 0.75],
].map(([name, factor]) => ({ name: name as string, factor: factor as number }));

export const spellChord = (root: Note, quality: Quality) => quality.intervals.map((i) => transpose(root, i));

/** QWERTY piano by physical key (KeyboardEvent.code), C4–E5: works on any layout. */
export const PIANO_KEYS: { code: string; midi: number }[] = [
  'KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY',
  'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon',
].map((code, i) => ({ code, midi: 60 + i }));

const MIDI_BY_CODE = new Map(PIANO_KEYS.map((k) => [k.code, k.midi]));

export const midiOfCode = (code: string) => MIDI_BY_CODE.get(code) ?? null;

export const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(mod12(midi));

export const midiPc = (midi: number) => mod12(midi);
