<script lang="ts">
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import { isNamed, poNote, type PoState } from './po';
  import Prompt from './Prompt.svelte';
  import { toSymbols } from './term';

  let { state: po, demo }: { state: PoState; demo: boolean } = $props();
</script>

{#if demo}
  <Prompt model={po.model}>
    <p>One proof obligation of {po.machine} fails. Which one?</p>
    <p><code>event/label/KIND</code></p>
  </Prompt>
{:else}
  <InputLine text={po.source} done={isNamed(po)} />
  <Note text={poNote({ ...po, goal: toSymbols(po.goal), counter: toSymbols(po.counter) })} />
{/if}
