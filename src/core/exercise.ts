import { chordId, type KeyInput, type KeySpec } from './keyspec';

export type PressResult = 'progress' | 'done' | 'wrong';

export interface Judge<S> {
  errors: number;
  preferred: boolean;
  keystrokes: { key: string; t: number }[];
  press(input: KeyInput, after: S, t: number): PressResult;
}

/** Shortcuts: prefix-matches typed chords against the answer and its alternatives. */
export class KeysJudge<S> implements Judge<S> {
  private buffer: string[] = [];
  errors = 0;
  preferred = true;
  keystrokes: { key: string; t: number }[] = [];
  private candidates: string[];

  constructor(input: KeySpec, accept: KeySpec[]) {
    this.candidates = [input, ...accept].map((spec) => spec.map(chordId).join(' '));
  }

  press(input: KeyInput, _after: S, t: number): PressResult {
    const id = chordId(input.chord);
    this.keystrokes.push({ key: id, t });
    this.buffer.push(id);
    const typed = this.buffer.join(' ');
    const exact = this.candidates.indexOf(typed);
    if (exact >= 0) {
      this.preferred = exact === 0;
      return 'done';
    }
    if (this.candidates.some((c) => c.startsWith(typed + ' '))) return 'progress';
    this.errors++;
    this.buffer = [];
    return 'wrong';
  }
}

/** Text: free typing until the module accepts the state; every Backspace counts as an error. */
export class TextJudge<S> implements Judge<S> {
  errors = 0;
  preferred = true;
  keystrokes: { key: string; t: number }[] = [];

  constructor(
    private target: string,
    private matches: (state: S, target: string) => boolean,
  ) {}

  press(input: KeyInput, after: S, t: number): PressResult {
    this.keystrokes.push({ key: input.text ?? chordId(input.chord), t });
    if (input.text === null && input.chord.code === 'Backspace') this.errors++;
    return this.matches(after, this.target) ? 'done' : 'progress';
  }
}
