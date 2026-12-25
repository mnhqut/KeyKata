<script lang="ts">
  import type { Arc } from './graph';

  let { start, states, path, done }: { start: string; states: string[]; path: Arc[]; done: boolean } = $props();

  const SHOWN = 5;
  const hidden = $derived(path.length > SHOWN + 1 ? path.length - SHOWN : 0);
</script>

<ol>
  <li class:final={done && path.length === 0}><span class="arrow"></span><span>{start}</span></li>
  {#if hidden}
    <li class="skipped"><span class="arrow">⋮</span><span>{hidden} earlier steps</span></li>
  {/if}
  {#each path.slice(hidden) as arc, i (hidden + i)}
    <li class:final={done && hidden + i === path.length - 1}>
      <span class="arrow">→</span><span>{states[arc.to]}</span><span class="label">[{arc.label}]</span>
    </li>
  {/each}
</ol>

<style>
  ol + :global(pre) {
    padding-left: calc(2ch + 0.5rem);
  }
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
  .final span:nth-child(2) {
    color: var(--ok);
  }
  @media (max-width: 480px) {
    ol {
      font-size: 0.95rem;
    }
    .label {
      font-size: 0.8rem;
    }
  }
</style>
