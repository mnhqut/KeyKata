import { techniqueModule } from '../technique';
import { manipulationTrainer } from './trainer';
import ManipulationView from './ManipulationView.svelte';

/** Manipulation & Bad-Faith Defense trainer: Spot the Tactics and Manipulation vs. Healthy Boundary. */
export const manipulation = techniqueModule(manipulationTrainer.config, 'Manipulation Defense', ManipulationView);
