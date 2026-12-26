<script lang="ts">
  import type { TechniqueState } from '../technique';
  import TechniqueView from '../technique/TechniqueView.svelte';
  import { fallacyTrainer } from './trainer';

  let { state: viewState, demo }: { state: TechniqueState; demo: boolean } = $props();
</script>

<TechniqueView trainer={fallacyTrainer} state={viewState} {demo} />
