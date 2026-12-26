<script lang="ts">
  import { fixNote, isFixed, type FixState } from './fix';
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import Prompt from './Prompt.svelte';
  import { toSymbols } from './term';

  let { state: fix, demo }: { state: FixState; demo: boolean } = $props();

  const ASK = {
    guard: 'Type the guard that goes in ▢',
    invariant: 'Type the invariant that goes in ▢',
  };
</script>

{#if demo}
  <Prompt model={fix.model}>
    <p>Without ▢, Rodin cannot prove:</p>
    <ul>
      {#each fix.failing as name (name)}
        <li><code>{name}</code></li>
      {/each}
    </ul>
    <p>{ASK[fix.rule.kind]}</p>
  </Prompt>
{:else}
  <InputLine text={toSymbols(fix.source)} done={isFixed(fix)} />
  <Note text={fixNote(fix)} />
{/if}

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.2rem 1.5rem;
    margin: 0.3rem 0;
    padding: 0;
    list-style: none;
  }
</style>
