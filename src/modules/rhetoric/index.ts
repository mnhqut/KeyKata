import { techniqueModule } from '../technique';
import { rhetoricTrainer } from './trainer';
import RhetoricView from './RhetoricView.svelte';

/** Rhetoric trainer: Spot the Devices (multi-label + Demo) and Effective vs. Misfire. */
export const rhetoric = techniqueModule(rhetoricTrainer.config, 'Rhetoric', RhetoricView);
