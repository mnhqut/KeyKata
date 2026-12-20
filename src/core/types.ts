import type { Component } from 'svelte';
import type { z } from 'zod';
import type { KeyInput, KeySpec } from './keyspec';

export type Answer =
  | { kind: 'keys'; input: KeySpec; accept: KeySpec[] }
  | { kind: 'text'; text: string };

export interface SkillItem<S> {
  id: string;
  module: string;
  tags: string[];
  usefulness: number;
  answer: Answer;
  setup: S;
  /** Empty when the input speaks for itself (a common word): views then show nothing and labels use the input. */
  explain: string;
  /** Template items: answer text is drawn from slots when shown (see template.ts); `answer` holds the template. */
  template?: string;
}

/** Everything skill-specific lives behind this interface; the core loop never branches on module id. */
export interface SkillModule<S> {
  id: string;
  title: string;
  /** keys: answer is a KeySpec (shortcuts). text: answer is source text typed character by character. */
  answerKind: Answer['kind'];
  setupSchema: z.ZodType<S, unknown>;
  /** Pure: the same function drives the demo replay and the user's input. */
  apply(state: S, input: KeyInput): S;
  /** Builds the starting state from the pack's setup and the answer, for modules whose state needs the target. */
  prepare?(setup: S, answer: Answer): S;
  /** Text modules: is the typed state an accepted answer for `target`? */
  matches?(state: S, target: string): boolean;
  /** Text modules: does this input count as an error? Default: Backspace (a correction). */
  isError?(input: KeyInput, after: S): boolean;
  /** The view itself shows the expected input (typing), so there is no separate answer reference to reveal. */
  answerInView?: boolean;
  /** Milliseconds per demo step at 1× speed. */
  demoStepMs: number;
  /** Optional module-specific weakness weighting from past attempts (overrides default bigram slowness). */
  weakness?(attempts: Attempt[], items: SkillItem<S>[]): Map<string, number>;
  View: Component<{ state: S; demo: boolean }>;
}

export interface Attempt {
  id?: number;
  itemId: string;
  module: string;
  sessionId: string;
  seed: number;
  packVersion: string;
  mode: 'learning';
  answerVisible: boolean;
  preferred: boolean;
  tShow: number;
  tFirstKey: number;
  tDone: number;
  errors: number;
  keystrokes: { key: string; t: number }[];
  /** Concrete text of a template item; its timing is compared per character because the text varies. */
  text?: string;
}
