import type { KeyInput } from '../../core/keyspec';

export const isBackspace = (input: KeyInput) => input.text === null && input.chord.code === 'Backspace';

/** Free typing: characters are added, Backspace removes the last one. */
export function applyTyping<S extends { source: string }>(state: S, input: KeyInput): S {
  if (input.text !== null) return { ...state, source: state.source + input.text };
  return isBackspace(input) ? { ...state, source: state.source.slice(0, -1) } : state;
}
