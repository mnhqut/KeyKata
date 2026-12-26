<script lang="ts">
  import type { TechniqueState } from '../technique';
  import TechniqueView from '../technique/TechniqueView.svelte';
  import { manipulationTrainer } from './trainer';

  let { state: viewState, demo }: { state: TechniqueState; demo: boolean } = $props();
</script>

<TechniqueView trainer={manipulationTrainer} state={viewState} {demo} />
