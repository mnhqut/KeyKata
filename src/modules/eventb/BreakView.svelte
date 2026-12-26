<script lang="ts">
  import { breakNote, brokenNow, isBroken, type BreakState } from './break';
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';
  import { toSymbols } from './term';
  import Trace from './Trace.svelte';

  let { state: run, demo }: { state: BreakState; demo: boolean } = $props();
</script>

{#if demo}
  <Prompt model={run.model}>
    <p>Run events until an invariant is false.</p>
  </Prompt>
{:else}
  <Trace states={run.states} path={run.path} broken={brokenNow(run)} />
  {#if !isBroken(run)}
    <InputLine text={toSymbols(run.source)} done={false} />
  {/if}
  <Note text={breakNote(run)} />
{/if}
