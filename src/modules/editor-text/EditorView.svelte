<script lang="ts">
  import type { EditorState } from './model';

  let { state }: { state: EditorState; demo: boolean } = $props();

  const from = $derived(Math.min(state.cursor, state.anchor ?? state.cursor));
  const to = $derived(Math.max(state.cursor, state.anchor ?? state.cursor));
  const caretFirst = $derived(state.cursor === from);
</script>

<pre class="editor">{state.text.slice(0, from)}{#if caretFirst}<span class="caret"></span>{/if}<mark>{state.text.slice(from, to)}</mark>{#if !caretFirst}<span class="caret"></span>{/if}{state.text.slice(to)}</pre>
{#if state.clipboard}
  <p class="clipboard">clipboard <code>{state.clipboard.replaceAll('\n', '⏎')}</code></p>
{/if}

<style>
  .editor {
    font: 1.15rem/1.6 ui-monospace, monospace;
    white-space: pre-wrap;
    margin: 0;
  }
  mark {
    background: color-mix(in srgb, var(--accent) 30%, transparent);
    color: inherit;
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.2em;
    margin: 0 -1px;
    vertical-align: text-bottom;
    background: var(--accent);
  }
  .clipboard {
    margin: 0.75rem 0 0;
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>
