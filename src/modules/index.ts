import { loadPack, type Pack } from '../core/pack';
import type { SkillModule } from '../core/types';
import { editorText } from './editor-text';
import editorYaml from './editor-text/pack.yaml?raw';
import { latex } from './latex';
import latexYaml from './latex/pack.yaml?raw';
import { typing } from './typing';
import typingEnYaml from './typing/en.yaml?raw';
import typingFrYaml from './typing/fr.yaml?raw';

/** One selectable practice track: a module with one content pack. A module can back several skills (typing EN/FR). */
export interface Skill<S> {
  id: string;
  title: string;
  module: SkillModule<S>;
  pack: Pack<S>;
}

function skill<S>(id: string, title: string, module: SkillModule<S>, yaml: string): Skill<S> {
  return { id, title, module, pack: loadPack(module, yaml) };
}

// Module state types differ; the core only passes each module's own state back to it.
export const SKILLS: Skill<any>[] = [
  skill('editor-text', 'Text editing', editorText, editorYaml),
  skill('latex', 'LaTeX', latex, latexYaml),
  skill('typing-en', 'Typing EN', typing, typingEnYaml),
  skill('typing-fr', 'Typing FR', typing, typingFrYaml),
];
