export type EarKind = 'interval' | 'chord' | 'scale' | 'melody';

export interface EarEntry {
  id: string;
  kind: EarKind;
  /** Canonical typed answer shown on Tab reveal. */
  answer: string;
  /** Alternative accepted spellings. */
  aliases: string[];
  /** Human-readable name (not shown before solving so it never gives away the answer). */
  name: string;
  /** Semitone offsets per audio step relative to root; each inner array sounds simultaneously. */
  steps: number[][];
  /** Seconds between consecutive steps. */
  stepSec: number;
  usefulness: number;
}

const interval = (
  answer: string,
  semis: number,
  name: string,
  usefulness: number,
  aliases: string[] = [],
): EarEntry => ({
  id: `ear-interval-${answer}`,
  kind: 'interval',
  answer,
  aliases,
  name,
  steps: [[0], [semis]],
  stepSec: 0.48,
  usefulness,
});

const chord = (
  answer: string,
  semis: number[],
  name: string,
  usefulness: number,
  aliases: string[] = [],
): EarEntry => ({
  id: `ear-chord-${answer}`,
  kind: 'chord',
  answer,
  aliases,
  name,
  // Quick upward arpeggio followed by the full block chord so both voices and colour are clear.
  steps: [...semis.map((s) => [s]), semis],
  stepSec: 0.16,
  usefulness,
});

const scale = (
  answer: string,
  semis: number[],
  name: string,
  usefulness: number,
  aliases: string[] = [],
): EarEntry => ({
  id: `ear-scale-${answer.replace(/\s+/g, '-')}`,
  kind: 'scale',
  answer,
  aliases,
  name,
  steps: semis.map((s) => [s]),
  stepSec: 0.24,
  usefulness,
});

const melody = (answer: string, semis: number[], usefulness: number): EarEntry => ({
  id: `ear-melody-${answer.replace(/\s+/g, '')}`,
  kind: 'melody',
  answer,
  aliases: [],
  name: `Scale degrees ${answer}`,
  steps: semis.map((s) => [s]),
  stepSec: 0.34,
  usefulness,
});

export const INTERVALS: EarEntry[] = [
  interval('m2', 1, 'Minor 2nd', 85, ['min2', 'b2']),
  interval('M2', 2, 'Major 2nd', 95, ['maj2', '2']),
  interval('m3', 3, 'Minor 3rd', 100, ['min3', 'b3']),
  interval('M3', 4, 'Major 3rd', 100, ['maj3', '3']),
  interval('P4', 5, 'Perfect 4th', 95, ['p4', '4']),
  interval('TT', 6, 'Tritone', 75, ['tt', 'tritone', 'd5', 'A4', 'a4', 'dim5', 'aug4', '#4', 'b5']),
  interval('P5', 7, 'Perfect 5th', 100, ['p5', '5']),
  interval('m6', 8, 'Minor 6th', 85, ['min6', 'b6']),
  interval('M6', 9, 'Major 6th', 85, ['maj6', '6']),
  interval('m7', 10, 'Minor 7th', 80, ['min7', 'b7']),
  interval('M7', 11, 'Major 7th', 75, ['maj7', '7']),
  interval('P8', 12, 'Octave', 95, ['p8', '8', 'oct', 'octave']),
];

export const CHORDS: EarEntry[] = [
  chord('maj', [0, 4, 7], 'Major triad', 100, ['major']),
  chord('min', [0, 3, 7], 'Minor triad', 100, ['minor']),
  chord('dim', [0, 3, 6], 'Diminished triad', 75, ['diminished']),
  chord('aug', [0, 4, 8], 'Augmented triad', 65, ['augmented']),
  chord('sus4', [0, 5, 7], 'Suspended 4th', 70),
  chord('sus2', [0, 2, 7], 'Suspended 2nd', 65),
  chord('7', [0, 4, 7, 10], 'Dominant 7th', 90, ['dom7', 'dominant 7th']),
  chord('maj7', [0, 4, 7, 11], 'Major 7th', 85, ['M7', 'major 7th']),
  chord('m7', [0, 3, 7, 10], 'Minor 7th', 85, ['min7', 'minor 7th']),
  chord('m7b5', [0, 3, 6, 10], 'Half-diminished 7th', 55, ['m7♭5', 'halfdim', 'half-dim', 'ø7']),
  chord('dim7', [0, 3, 6, 9], 'Diminished 7th', 55, ['o7']),
];

export const SCALES: EarEntry[] = [
  scale('major', [0, 2, 4, 5, 7, 9, 11, 12], 'Major (Ionian)', 95, ['ionian']),
  scale('minor', [0, 2, 3, 5, 7, 8, 10, 12], 'Natural minor (Aeolian)', 95, ['natural minor', 'aeolian']),
  scale('harmonic minor', [0, 2, 3, 5, 7, 8, 11, 12], 'Harmonic minor', 70, ['harm minor', 'harm min', 'hmin']),
  scale('melodic minor', [0, 2, 3, 5, 7, 9, 11, 12], 'Melodic minor', 60, ['mel minor', 'mel min', 'mmin']),
  scale('dorian', [0, 2, 3, 5, 7, 9, 10, 12], 'Dorian mode', 75, ['dor']),
  scale('phrygian', [0, 1, 3, 5, 7, 8, 10, 12], 'Phrygian mode', 60, ['phr']),
  scale('lydian', [0, 2, 4, 6, 7, 9, 11, 12], 'Lydian mode', 65, ['lyd']),
  scale('mixolydian', [0, 2, 4, 5, 7, 9, 10, 12], 'Mixolydian mode', 75, ['mixo', 'mix']),
  scale('locrian', [0, 1, 3, 5, 6, 8, 10, 12], 'Locrian mode', 45, ['loc']),
  scale('pentatonic', [0, 2, 4, 7, 9, 12], 'Major pentatonic', 80, ['major pentatonic', 'maj pent', 'pent']),
  scale('minor pentatonic', [0, 3, 5, 7, 10, 12], 'Minor pentatonic', 80, ['min pent', 'min pentatonic']),
  scale('blues', [0, 3, 5, 6, 7, 10, 12], 'Blues scale', 75, ['blues scale']),
];

export const MELODIES: EarEntry[] = [
  melody('1 2 3', [0, 2, 4], 85),
  melody('1 3 5', [0, 4, 7], 90),
  melody('1 5 3', [0, 7, 4], 75),
  melody('1 3 2 1', [0, 4, 2, 0], 80),
  melody('1 2 3 5', [0, 2, 4, 7], 80),
  melody('1 4 5 1', [0, 5, 7, 12], 75),
  melody('1 3 4 5', [0, 4, 5, 7], 75),
  melody('1 5 6 5', [0, 7, 9, 7], 75),
  melody('1 2 3 4 5', [0, 2, 4, 5, 7], 80),
  melody('1 3 5 6 5', [0, 4, 7, 9, 7], 65),
  melody('1 5 4 3 2 1', [0, 7, 5, 4, 2, 0], 60),
  melody('1 2 3 5 4 3', [0, 2, 4, 7, 5, 4], 60),
];

export const EAR_ENTRIES: EarEntry[] = [...INTERVALS, ...CHORDS, ...SCALES, ...MELODIES];

export const KIND_LABEL: Record<EarKind, string> = {
  interval: 'Interval',
  chord: 'Chord quality',
  scale: 'Scale',
  melody: 'Melody (scale degrees)',
};

export const KIND_HINT: Record<EarKind, string> = {
  interval: 'm2, M2, m3, M3, P4, TT, P5, m6, M6, m7, M7, P8',
  chord: 'maj, min, dim, aug, sus2, sus4, 7, maj7, m7, m7b5, dim7',
  scale: 'major, minor, dorian, phrygian, lydian, mixolydian, locrian, harmonic minor, melodic minor, pentatonic, blues',
  melody: 'Scale degrees from 1 (e.g. 1 3 5 or 135)',
};

function normalise(kind: EarKind, raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (kind === 'melody') return trimmed.replace(/[\s-]+/g, '');
  if (kind === 'scale') return trimmed.toLowerCase();
  if (kind === 'chord') {
    // Preserve M7 vs m7, otherwise case-insensitive.
    if (trimmed === 'M7') return 'M7';
    return trimmed.toLowerCase();
  }
  // Intervals: preserve case so m6 (minor 6th) never matches M6 (major 6th).
  return trimmed;
}

const LOOKUP: Record<EarKind, Map<string, EarEntry>> = {
  interval: new Map(),
  chord: new Map(),
  scale: new Map(),
  melody: new Map(),
};

for (const entry of EAR_ENTRIES) {
  const map = LOOKUP[entry.kind];
  for (const form of [entry.answer, ...entry.aliases]) {
    map.set(normalise(entry.kind, form), entry);
  }
}

/** Resolves a typed string to a known entry in the same category, or null if not recognised. */
export function identifyEarAnswer(kind: EarKind, typed: string): EarEntry | null {
  const key = normalise(kind, typed);
  return key ? (LOOKUP[kind].get(key) ?? null) : null;
}

/** True when `typed` names the same musical concept as `target` within `kind`. */
export function matchesEarAnswer(kind: EarKind, typed: string, target: string): boolean {
  const expected = identifyEarAnswer(kind, target);
  const actual = identifyEarAnswer(kind, typed);
  if (expected && actual) return expected.id === actual.id;
  return normalise(kind, typed) === normalise(kind, target);
}
