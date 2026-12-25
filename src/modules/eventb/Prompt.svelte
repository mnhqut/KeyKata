<script lang="ts">
  import type { Snippet } from 'svelte';
  import ModelCode from './ModelCode.svelte';

  let { model, children }: { model: string; children: Snippet } = $props();
  let top: HTMLElement;

  // The next exercise must not start scrolled to where the previous answer was typed.
  $effect(() => {
    void model;
    if (top.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  });
</script>

<div bind:this={top}><ModelCode {model} /></div>
<div class="ask">{@render children()}</div>

<style>
  .ask {
    margin-top: 1rem;
    text-align: center;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  .ask :global(p) {
    margin: 0.3rem 0 0;
  }
</style>
