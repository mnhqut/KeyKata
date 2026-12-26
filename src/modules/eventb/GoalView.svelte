<script lang="ts">
  import { goalNote, isGoal, type GoalState } from './goal';
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';
  import { toSymbols } from './term';

  let { state: goal, demo }: { state: GoalState; demo: boolean } = $props();
</script>

{#if demo}
  <Prompt model={goal.model}>
    <p><code>{goal.obligation}</code></p>
    <p>What does Rodin have to prove here?</p>
  </Prompt>
{:else}
  <InputLine text={toSymbols(goal.source)} done={isGoal(goal)} />
  <Note text={goalNote(goal)} />
{/if}
