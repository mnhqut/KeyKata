<script lang="ts">
  import { hypothesisLines, type Goal } from './model';

  let { goal, other, side }: { goal: Goal; other: Goal; side: 'before' | 'after' } = $props();
</script>

<div class="goal {side}">
  {#if goal.tag}<div class="tag">case {goal.tag}</div>{/if}
  {#each hypothesisLines(goal, other) as line, i (i)}
    <div class:changed={line.changed}><span class="name">{line.names}</span> : {line.type}</div>
  {/each}
  <div class="target" class:changed={goal.target !== other.target}>⊢ {goal.target}</div>
</div>

<style>
  .goal {
    font: 1rem/1.55 ui-monospace, monospace;
    text-align: left;
    overflow-wrap: anywhere;
  }
  .goal + :global(.goal) {
    margin-top: 0.6rem;
    padding-top: 0.6rem;
    border-top: 1px dashed var(--border-strong);
  }
  .goal > div {
    padding: 0 0.35rem;
    border-radius: 4px;
  }
  .tag {
    color: var(--muted);
    font-size: 0.85rem;
  }
  .name {
    color: var(--accent);
  }
  .after .changed {
    background: color-mix(in srgb, var(--ok) 20%, transparent);
  }
  .after .target.changed {
    background: color-mix(in srgb, var(--accent) 22%, transparent);
  }
  .before .changed:not(.target) {
    text-decoration: line-through;
    text-decoration-color: var(--muted);
  }
</style>
