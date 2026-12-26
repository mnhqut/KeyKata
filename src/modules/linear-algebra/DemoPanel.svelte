<script lang="ts">
  import type { Snippet } from 'svelte';
  import { store, toggleAnswer } from './store.svelte';

  let {
    badge,
    answer,
    onReplay,
    pills,
    caption,
    children,
  }: {
    badge: string;
    answer: string;
    onReplay: (e: MouseEvent) => void;
    pills: Snippet;
    caption: Snippet;
    children: Snippet;
  } = $props();
</script>

<div class="demo-panel">
  <div class="meta">
    <span class="badge">{badge}</span>
    {@render pills()}
    <button class="replay-btn" type="button" onclick={onReplay}>↻ Replay</button>
    <button class="replay-btn" type="button" onclick={toggleAnswer}>
      {store.showAnswer ? 'Hide answer' : 'Show answer'}
    </button>
  </div>

  <div class="current-row">
    {@render children()}
  </div>

  <p class="caption">
    {@render caption()}
  </p>

  <div class="answer-bar" class:blurred={!store.showAnswer}>
    <code>{answer}</code>
  </div>
</div>

<style>
  .demo-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.85rem;
  }
  .caption {
    min-height: 1.3em;
  }
</style>
