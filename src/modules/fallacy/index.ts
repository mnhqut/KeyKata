import { techniqueModule } from '../technique';
import { fallacyTrainer } from './trainer';
import FallacyView from './FallacyView.svelte';

/** Logical Fallacy trainer: Spot the Fallacies (multi-label + Demo) and Guard Check (Fallacy vs. Valid). */
export const fallacy = techniqueModule(fallacyTrainer.config, 'Logical Fallacies', FallacyView);
