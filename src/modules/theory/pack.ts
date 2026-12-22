import { stringify } from 'yaml';
import { ledgerLines, noteName, parseNote, pitchAt, QUALITIES, ROOTS, spellChord, type Clef } from './music';

const ascii = (name: string) => name.replace('♯', 's').replace('♭', 'b');

export function chordPackData() {
  const items = ROOTS.flatMap((root) =>
    QUALITIES.map((q) => ({
      id: `chord-${ascii(root.name)}-${q.id}`,
      tags: [q.id, ascii(root.name)],
      usefulness: Math.round(q.usefulness * root.factor),
      input: spellChord(parseNote(root.name), q).map(noteName).join(' '),
      explain: `${root.name} ${q.name}`,
      setup: { symbol: root.name + q.symbol },
    })),
  );
  return { version: '1', items };
}

/** Every root × quality, generated so spellings come from one rule; YAML so it goes through loadPack's checks. */
export function chordPackYaml(): string {
  return stringify(chordPackData());
}

const CLEF_USEFULNESS: Record<Clef, number> = { treble: 100, bass: 90, alto: 60 };
/** Two ledger lines below the staff to two above. */
const POSITIONS = Array.from({ length: 17 }, (_, i) => i - 4);
/** E♯, B♯, C♭, F♭ are left out: correct but rare, and they only confuse a reading drill. */
const ACCIDENTALS = [0, 1, -1];
const RARE = /^(E♯|B♯|C♭|F♭)/;

export function notePackData() {
  const items = (Object.keys(CLEF_USEFULNESS) as Clef[]).flatMap((clef) =>
    POSITIONS.flatMap((position) =>
      ACCIDENTALS.map((acc) => ({ name: pitchAt(clef, position, acc), position, acc }))
        .filter(({ name }) => !RARE.test(name))
        .map(({ name, position, acc }) => ({
          id: `note-${clef}-${ascii(name)}`,
          tags: [clef, acc === 0 ? 'natural' : 'accidental', ...(ledgerLines(position) ? ['ledger'] : [])],
          usefulness: Math.round(CLEF_USEFULNESS[clef] * (1 - 0.15 * ledgerLines(position)) * (acc === 0 ? 1 : 0.5)),
          input: name,
          setup: { clef },
        })),
    ),
  );
  return { version: '1', items };
}

/** Treble, bass and alto clef notes; explain stays empty because any text would give the note away. */
export function notePackYaml(): string {
  return stringify(notePackData());
}
