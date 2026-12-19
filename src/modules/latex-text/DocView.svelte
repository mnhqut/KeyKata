<script lang="ts">
  import 'katex/dist/katex.min.css';
  import type { LatexState } from '../latex/model';
  import { render } from './render';

  let { state, demo }: { state: LatexState; demo: boolean } = $props();

  const html = $derived(render(state.source));
</script>

<!-- render() escapes all text; only its own tags and KaTeX output reach the page. -->
<div class="doc">{@html html}</div>
{#if !demo}
  <pre class="source">{state.source}<span class="caret"></span></pre>
{/if}

<style>
  .doc {
    min-height: 4.5rem;
    font: 1.05rem/1.5 Georgia, 'Times New Roman', serif;
  }
  .doc :global(h2),
  .doc :global(h3),
  .doc :global(h4),
  .doc :global(h5) {
    margin: 0.2rem 0;
  }
  .doc :global(.doc-title),
  .doc :global(.doc-author),
  .doc :global(.center) {
    text-align: center;
  }
  .doc :global(.chip) {
    font: 0.85rem ui-monospace, monospace;
    color: var(--accent);
  }
  .doc :global(.unknown) {
    font-family: ui-monospace, monospace;
    color: var(--muted);
  }
  .doc :global(.sc) {
    font-variant: small-caps;
  }
  .doc :global(a) {
    color: var(--accent);
    text-decoration: underline;
  }
  .doc :global(table) {
    border-collapse: collapse;
  }
  .doc :global(td) {
    border: 1px solid var(--muted);
    padding: 0.1rem 0.5rem;
  }
  .doc :global(td.c) {
    text-align: center;
  }
  .doc :global(td.r) {
    text-align: right;
  }
  .doc :global(blockquote) {
    margin: 0.2rem 1.5rem;
    font-style: italic;
  }
  .doc :global(figure) {
    margin: 0;
    text-align: center;
  }
  .source {
    margin: 0.5rem 0 0;
    font: 1rem ui-monospace, monospace;
    color: var(--muted);
    white-space: pre-wrap;
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    vertical-align: text-bottom;
    background: var(--accent);
  }
</style>
