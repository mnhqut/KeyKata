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
  explain: string;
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
  /** Text modules: is the typed state an accepted answer for `target`? */
  matches?(state: S, target: string): boolean;
  /** Milliseconds per demo step at 1× speed. */
  demoStepMs: number;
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
}
