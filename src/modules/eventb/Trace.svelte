<script lang="ts">
  import type { Arc } from './break';
  import { toSymbols } from './term';

  let { states, path, broken }: { states: string[]; path: Arc[]; broken: string | null } = $props();

  const SHOWN = 5;
  const hidden = $derived(path.length > SHOWN + 1 ? path.length - SHOWN : 0);
  const verdict = $derived(broken && `${broken} ${broken.includes(',') ? 'are' : 'is'} false`);
</script>

<ol>
  <li class:broken={broken && path.length === 0}><span class="arrow"></span><span class="state">{toSymbols(states[0])}</span></li>
  {#if hidden}
    <li class="skipped"><span class="arrow">⋮</span><span>{hidden} earlier steps</span></li>
  {/if}
  {#each path.slice(hidden) as arc, i (hidden + i)}
    <li class:broken={broken && hidden + i === path.length - 1}>
      <span class="arrow">→</span><span class="state">{toSymbols(states[arc.to])}</span><span class="label">[{arc.label}]</span>
    </li>
  {/each}
</ol>
{#if verdict}<p>{verdict}</p>{/if}

<style>
  ol {
    margin: 0 0 0.4rem;
    padding: 0;
    list-style: none;
    font: 1.05rem/1.5 ui-monospace, monospace;
  }
  li {
    display: grid;
    grid-template-columns: 2ch 1fr auto;
    gap: 0 0.5rem;
    align-items: baseline;
    overflow-wrap: anywhere;
  }
  .arrow,
  .label,
  .skipped {
    color: var(--muted);
  }
  .label {
    font-size: 0.9rem;
  }
  .broken .state,
  p {
    color: var(--wrong);
    font-weight: 700;
  }
  p {
    margin: 0 0 0.4rem calc(2ch + 0.5rem);
  }
  @media (max-width: 480px) {
    ol {
      font-size: 0.9rem;
    }
    .label {
      font-size: 0.8rem;
    }
  }
</style>
