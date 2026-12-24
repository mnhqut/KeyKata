<script lang="ts">
  import { fade } from 'svelte/transition';
  import GoalCard from './GoalCard.svelte';
  import { flush } from './input';
  import { isOtherRoute, isSolved, parseGoal, type MorphState } from './model';

  let { state: morph, demo }: { state: MorphState; demo: boolean } = $props();

  const before = $derived(parseGoal(morph.before));
  const after = $derived(morph.after.map(parseGoal));
  const solved = $derived(isSolved(morph));
  const fadeMs = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250;
</script>

{#snippet result()}
  {#each after as goal, i (i)}
    <GoalCard {goal} other={before} side="after" />
  {:else}
    <p class="closed">No goals</p>
  {/each}
{/snippet}

{#if demo}
  <div class="morph" class:solved>
    <section aria-label="Before">
      <h3>Before</h3>
      <GoalCard goal={before} other={after[0] ?? before} side="before" />
    </section>
    <span class="arrow" aria-hidden="true">→</span>
    <section class="result" aria-label="After">
      <h3>After</h3>
      {@render result()}
    </section>
  </div>
{:else}
  <pre class="source">{solved ? flush(morph.source) : morph.source}<span class="caret"></span></pre>
  {#key solved}
    <div class="live" in:fade={{ duration: fadeMs }}>
      {#if solved}
        {@render result()}
      {:else}
        <GoalCard goal={before} other={before} side="before" />
      {/if}
    </div>
  {/key}
  {#if !solved && isOtherRoute(morph)}
    <p class="note">Works in Lean too. This exercise wants the tactic from the hint.</p>
  {/if}
{/if}

<style>
  .morph {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 1rem;
    align-items: center;
  }
  .morph section {
    align-self: stretch;
    padding: 0.6rem 0.8rem;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    transition: border-color 0.25s;
  }
  .solved .result {
    border-color: var(--ok);
  }
  h3 {
    margin: 0 0 0.4rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
    text-align: left;
  }
  .arrow {
    font-size: 1.5rem;
    color: var(--muted);
  }
  .solved .arrow {
    color: var(--ok);
  }
  .closed {
    margin: 0;
    padding: 0 0.35rem;
    color: var(--ok);
    text-align: left;
  }
  .source {
    margin: 0 0 0.75rem;
    font: 1.15rem ui-monospace, monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    vertical-align: text-bottom;
    background: var(--accent);
  }
  .note {
    margin: 0.75rem 0 0;
    color: var(--muted);
    font-size: 0.9rem;
  }
  @media (max-width: 640px) {
    .morph {
      grid-template-columns: 1fr;
    }
    .arrow {
      transform: rotate(90deg);
      justify-self: center;
    }
  }
</style>
