<script lang="ts">
  import 'katex/dist/katex.min.css';
  import type { LatexState } from './model';
  import { renderPartial } from './render';

  let { state, demo }: { state: LatexState; demo: boolean } = $props();

  const html = $derived(renderPartial(state.source));
</script>

<!-- KaTeX escapes the source it renders; no raw user HTML reaches the page. -->
<div class="formula">{@html html}</div>
{#if !demo}
  <pre class="source">{state.source}<span class="caret"></span></pre>
{/if}

<style>
  .formula {
    min-height: 4.5rem;
    font-size: 1.4rem;
  }
  .source {
    margin: 0.5rem 0 0;
    font: 1rem ui-monospace, monospace;
    color: var(--muted);
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    vertical-align: text-bottom;
    background: var(--accent);
  }
</style>
