<script lang="ts">
  import type { Snippet } from 'svelte';
  import ModuleCode from './ModuleCode.svelte';

  let { module, command, children }: { module: string; command: string; children: Snippet } = $props();
</script>

<ModuleCode {module} />
<p class="command">{command}</p>
<p class="ask">{@render children()}</p>

<style>
  .command {
    margin: 1rem 0 0.4rem;
    font: 1.25rem/1.5 ui-monospace, monospace;
    text-align: center;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .ask {
    margin: 0;
    text-align: center;
    color: var(--muted);
    font-size: 0.95rem;
    text-wrap: balance;
  }
</style>
