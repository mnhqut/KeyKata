import { loadPack, type Pack } from '../core/pack';
import type { SkillModule } from '../core/types';
import { ear } from './ear';
import { earPackYaml } from './ear/pack';
import { editorText } from './editor-text';
import editorYaml from './editor-text/pack.yaml?raw';
import { latex } from './latex';
import latexYaml from './latex/pack.yaml?raw';
import latexSymbolsYaml from './latex/symbols.yaml?raw';
import { latexText } from './latex-text';
import latexTextYaml from './latex-text/pack.yaml?raw';
import { linearAlgebra } from './linear-algebra';
import { linearAlgebraPackYaml } from './linear-algebra/pack';
import { theory } from './theory';
import { chordPackYaml, notePackYaml } from './theory/pack';
import { typing } from './typing';
import typingEnYaml from './typing/en.yaml?raw';
import typingFrAccentsYaml from './typing/fr-accents.yaml?raw';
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
  // 'latex' keeps its id so formula history from before the split still counts.
  skill('latex', 'LaTeX formulas', latex, latexYaml),
  skill('latex-symbols', 'LaTeX symbols', latex, latexSymbolsYaml),
  skill('latex-text', 'LaTeX text', latexText, latexTextYaml),
  skill('typing-en', 'Typing EN', typing, typingEnYaml),
  skill('typing-fr', 'Typing FR', typing, typingFrYaml),
  skill('typing-fr-accents', 'FR accents', typing, typingFrAccentsYaml),
  skill('chords', 'Chords', theory, chordPackYaml()),
  skill('notes', 'Note reading', theory, notePackYaml()),
  skill('ear', 'Ear training', ear, earPackYaml()),
  skill('linear-algebra', 'Linear Algebra', linearAlgebra, linearAlgebraPackYaml()),
];
