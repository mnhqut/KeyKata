<script lang="ts">
  import { chordLabels } from '../core/keyspec';
  import type { Answer } from '../core/types';

  let { answer, progress, shown }: { answer: Answer; progress: number; shown: boolean } = $props();
</script>

<div class="answer" class:hidden={!shown} aria-hidden={!shown}>
  {#if answer.kind === 'keys'}
    {#each answer.input as chord, i (i)}
      {#if i > 0}<span class="then">then</span>{/if}
      <span class="chord" class:pressed={i < progress}>
        {#each chordLabels(chord) as label, j (j)}
          {#if j > 0}<span class="plus">+</span>{/if}
          <kbd>{label}</kbd>
        {/each}
      </span>
    {/each}
  {:else}
    <code class="source"
      ><span class="pressed">{answer.text.slice(0, progress)}</span>{answer.text.slice(progress)}</code
    >
  {/if}
</div>
{#if !shown}<p class="hint">Tab reveals the answer</p>{/if}

<style>
  .answer {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    justify-content: center;
    min-height: 3rem;
  }
  .hidden {
    filter: blur(10px);
    user-select: none;
  }
  .chord {
    display: inline-flex;
    gap: 0.35rem;
    align-items: center;
  }
  kbd {
    font: 600 1rem ui-monospace, monospace;
    padding: 0.35rem 0.7rem;
    border: 1px solid var(--muted);
    border-bottom-width: 3px;
    border-radius: 6px;
  }
  .pressed kbd {
    border-color: var(--accent);
    color: var(--accent);
  }
  .source {
    font: 1.15rem ui-monospace, monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    min-width: 0;
  }
  .source .pressed {
    color: var(--accent);
  }
  .plus,
  .then,
  .hint {
    color: var(--muted);
  }
  .hint {
    margin: 0;
    text-align: center;
    font-size: 0.8rem;
  }
</style>
