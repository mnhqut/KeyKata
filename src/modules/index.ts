import { loadPack, type Pack } from '../core/pack';
import type { SkillModule } from '../core/types';
import { editorText } from './editor-text';
import editorYaml from './editor-text/pack.yaml?raw';
import { latex } from './latex';
import latexYaml from './latex/pack.yaml?raw';

export interface Skill<S> {
  module: SkillModule<S>;
  pack: Pack<S>;
}

function skill<S>(module: SkillModule<S>, yaml: string): Skill<S> {
  return { module, pack: loadPack(module, yaml) };
}

// Module state types differ; the core only passes each module's own state back to it.
export const SKILLS: Skill<any>[] = [skill(editorText, editorYaml), skill(latex, latexYaml)];
