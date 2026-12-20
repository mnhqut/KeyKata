import { describe, expect, it } from 'vitest';
import { TextJudge } from '../../core/exercise';
import { inputFromText, type KeyInput } from '../../core/keyspec';
import { loadPack } from '../../core/pack';
import { theory } from '.';
import { applyTheory, isTheoryError, matchesTheory, type TheoryState } from './model';
import { ledgerLines, noteName, parseNote, pitchAt, QUALITIES, spellChord, staffPosition } from './music';
import { chordPackYaml, notePackYaml } from './pack';

const quality = (id: string) => QUALITIES.find((q) => q.id === id)!;
const key = (code: string): KeyInput => ({ chord: { mods: [], code }, text: 'x' });
const start = (target: string): TheoryState => ({ symbol: '', clef: null, target: target.split(' '), played: [], wrong: null, last: null });
const press = (state: TheoryState, codes: string[]) => codes.map(key).reduce(applyTheory, state);

describe('spellChord', () => {
  it.each([
    ['C', 'maj', 'C E G'],
    ['F♯', 'm7', 'F♯ A C♯ E'],
    ['B♭', '7', 'B♭ D F A♭'],
    ['C', 'dim7', 'C E♭ G♭ B♭♭'],
    ['F♯', 'aug', 'F♯ A♯ C♯♯'],
    ['D', 'm7b5', 'D F A♭ C'],
    ['F', 'sus4', 'F B♭ C'],
    ['B', 'maj7', 'B D♯ F♯ A♯'],
  ])('%s %s = %s', (root, q, notes) => {
    expect(spellChord(parseNote(root), quality(q)).map(noteName).join(' ')).toBe(notes);
  });
});

describe('applyTheory', () => {
  it('accepts chord tones in any order and octave', () => {
    // E major: E5 (Semicolon), G♯4 (KeyY), B4 (KeyJ)
    const state = press(start('E G♯ B'), ['Semicolon', 'KeyY', 'KeyJ']);
    expect(state.played).toEqual([76, 68, 71]);
    expect(matchesTheory(state, 'E G♯ B')).toBe(true);
  });

  it('matches enharmonic keys: the piano has no spelling', () => {
    expect(matchesTheory(press(start('C E♭ G♭ B♭♭'), ['KeyA', 'KeyE', 'KeyT', 'KeyH']), 'C E♭ G♭ B♭♭')).toBe(true);
  });

  it('marks a wrong key until a chord tone is played', () => {
    const wrong = press(start('C E G'), ['KeyS']);
    expect(wrong).toMatchObject({ played: [], wrong: 62, last: 62 });
    expect(press(wrong, ['KeyA'])).toMatchObject({ played: [60], wrong: null });
  });

  it('ignores keys off the piano and the demo text inputs', () => {
    const state = start('C E G');
    expect(applyTheory(state, key('KeyZ'))).toBe(state);
    expect(applyTheory(state, inputFromText('C'))).toBe(state);
  });
});

describe('chords with the judge', () => {
  it('counts wrong keys and finishes when every tone is played', () => {
    const judge = new TextJudge('C E G', matchesTheory, isTheoryError);
    let state = start('C E G');
    const results = ['KeyA', 'KeyS', 'KeyA', 'KeyD', 'KeyG'].map((code, t) => {
      state = applyTheory(state, key(code));
      return judge.press(key(code), state, t);
    });
    expect(results).toEqual(['progress', 'progress', 'progress', 'progress', 'done']);
    expect(judge.errors).toBe(1);
  });
});

describe('chord pack', () => {
  const pack = loadPack(theory, chordPackYaml());

  it('has every root × quality, prepared with its spelling', () => {
    expect(pack.items).toHaveLength(12 * QUALITIES.length);
    const fsm7 = pack.items.find((i) => i.id === 'chord-Fs-m7')!;
    expect(fsm7).toMatchObject({ explain: 'F♯ minor 7th', answer: { kind: 'text', text: 'F♯ A C♯ E' } });
    expect(fsm7.setup).toMatchObject({ symbol: 'F♯m7', target: ['F♯', 'A', 'C♯', 'E'] });
  });

  it('ranks C major above rare chords', () => {
    const use = (id: string) => pack.items.find((i) => i.id === id)!.usefulness;
    expect(use('chord-C-maj')).toBe(100);
    expect(use('chord-Ab-dim7')).toBeLessThan(use('chord-G-7'));
  });
});

describe('staff positions', () => {
  it.each([
    ['treble', 0, 'E4'],
    ['treble', -2, 'C4'],
    ['treble', 12, 'C6'],
    ['bass', 0, 'G2'],
    ['bass', 10, 'C4'],
    ['alto', 4, 'C4'],
    ['alto', -4, 'B2'],
  ] as const)('%s position %i = %s', (clef, position, name) => {
    expect(pitchAt(clef, position, 0)).toBe(name);
    expect(staffPosition(clef, name)).toBe(position);
  });

  it.each([[0, 0], [8, 0], [-1, 0], [-2, 1], [-4, 2], [9, 0], [10, 1], [12, 2]])('position %i needs %i ledger lines', (p, n) => {
    expect(ledgerLines(p)).toBe(n);
  });
});

describe('note reading', () => {
  it('accepts the note in any octave, by pitch class', () => {
    expect(matchesTheory(press(start('F♯5'), ['KeyT']), 'F♯5')).toBe(true);
    expect(matchesTheory(press(start('G♭3'), ['KeyT']), 'G♭3')).toBe(true);
  });

  const pack = loadPack(theory, notePackYaml());

  it('covers three clefs, two ledger lines each way, without E♯ B♯ C♭ F♭', () => {
    const names = pack.items.map((i) => (i.answer.kind === 'text' ? i.answer.text : ''));
    expect(names.some((n) => /^(E♯|B♯|C♭|F♭)/.test(n))).toBe(false);
    for (const clef of ['treble', 'bass', 'alto']) {
      expect(pack.items.filter((i) => i.tags.includes(clef) && i.tags.includes('natural'))).toHaveLength(17);
    }
    expect(pack.items.find((i) => i.id === 'note-alto-C4')!.setup).toMatchObject({ clef: 'alto', target: ['C4'] });
  });

  it('ranks staff naturals above ledger notes and accidentals', () => {
    const use = (id: string) => pack.items.find((i) => i.id === id)!.usefulness;
    expect(use('note-treble-G4')).toBe(100);
    expect(use('note-treble-A3')).toBeLessThan(use('note-treble-C4'));
    expect(use('note-treble-Fs4')).toBeLessThan(use('note-treble-F4'));
  });
});
