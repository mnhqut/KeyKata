<script lang="ts">
  import type { TechniqueState } from '../technique';
  import TechniqueView from '../technique/TechniqueView.svelte';
  import { rhetoricTrainer } from './trainer';

  let { state: viewState, demo }: { state: TechniqueState; demo: boolean } = $props();
</script>

<TechniqueView trainer={rhetoricTrainer} state={viewState} {demo} />
