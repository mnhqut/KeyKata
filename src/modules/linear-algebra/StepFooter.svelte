<script lang="ts">
  import type { Snippet } from 'svelte';
  import { declareDone, generateProblem, restartProblem, store, toggleHint, undoStep } from './store.svelte';

  let {
    historyLen,
    declareLabel,
    nextLabel,
    hint,
  }: { historyLen: number; declareLabel: string; nextLabel: string; hint: Snippet } = $props();
</script>

<div class="actions">
  <button type="button" onclick={undoStep} disabled={historyLen === 0}>Undo</button>
  <button type="button" onclick={restartProblem} disabled={historyLen === 0}>Restart</button>
  {#if !store.done && store.mode === 'practice'}
    <button type="button" onclick={toggleHint}>
      Hint{store.hintsUsed ? ` (${store.hintsUsed})` : ''}
    </button>
    <button type="button" class="declare-btn" onclick={declareDone}>{declareLabel}</button>
  {:else if store.done}
    <button type="button" class="primary" onclick={generateProblem}>{nextLabel}</button>
  {/if}
</div>

{#if store.mode === 'practice' && store.showHint}
  <p class="hint-box">
    {@render hint()}
  </p>
{/if}

{#if store.statusMsg}
  <p class="status" class:ok={store.statusMsg.kind === 'ok'} class:wrong={store.statusMsg.kind === 'wrong'}>
    {store.statusMsg.text}
  </p>
{/if}
