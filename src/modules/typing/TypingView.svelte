<script lang="ts">
  import type { TypingState } from './model';

  let { state }: { state: TypingState; demo: boolean } = $props();

  const next = $derived(state.target[state.typed.length] ?? '');
</script>

<p class="words">
  <span class="typed">{state.typed}</span><span class="next" class:wrong={state.wrong !== null}
    >{next === ' ' && state.wrong !== null ? '␣' : next}</span
  ><span class="rest">{state.target.slice(state.typed.length + 1)}</span>
</p>
{#if state.wrong !== null}
  <p class="typo">✗ typed <code>{state.wrong === ' ' ? '␣' : state.wrong}</code></p>
{/if}

<style>
  .words {
    margin: 0;
    font: 1.8rem/1.5 ui-monospace, monospace;
    white-space: pre-wrap;
  }
  .typed {
    color: var(--accent);
  }
  .next {
    border-bottom: 2px solid var(--accent);
  }
  .next.wrong {
    background: color-mix(in srgb, var(--wrong) 40%, transparent);
    border-color: var(--wrong);
  }
  .rest {
    color: var(--muted);
  }
  .typo {
    margin: 0.5rem 0 0;
    color: var(--wrong);
    font-size: 0.9rem;
  }
</style>
