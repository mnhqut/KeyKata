<script lang="ts">
  import InputLine from '../../ui/InputLine.svelte';
  import Note from './Note.svelte';
  import { sayVerdict, wantedKind, type SayState } from './say';
  import { toSymbols } from './term';

  let { state: say, demo }: { state: SayState; demo: boolean } = $props();

  const ASK = {
    condition: 'Write a condition: it is true or false',
    value: 'Write a value: a number, a set or a relation',
    action: 'Write an action, with := or ::',
  };
  const kind = $derived(wantedKind(say));
</script>

{#if demo}
  <p class="english">{say.english}</p>
  <dl>
    <dt>Given</dt>
    {#each say.given as line (line)}
      <dd>{toSymbols(line)}</dd>
    {/each}
  </dl>
  {#if kind}<p class="ask">{ASK[kind]}</p>{/if}
{:else}
  {@const verdict = sayVerdict(say)}
  <InputLine text={toSymbols(say.source)} done={verdict.ok} />
  <Note text={verdict.note} />
{/if}

<style>
  .english {
    margin: 0 0 0.9rem;
    font-size: 1.35rem;
    line-height: 1.4;
    text-align: center;
    text-wrap: balance;
  }
  .ask {
    margin: 0.9rem 0 0;
    text-align: center;
    color: var(--muted);
    font-size: 0.95rem;
  }
  dl {
    margin: 0 auto;
    width: fit-content;
    max-width: 100%;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.3rem 0.9rem;
    align-items: baseline;
  }
  dt {
    color: var(--muted);
    font-size: 0.85rem;
  }
  dd {
    grid-column: 2;
    margin: 0;
    font: 1rem/1.5 ui-monospace, monospace;
    overflow-wrap: anywhere;
  }
</style>
