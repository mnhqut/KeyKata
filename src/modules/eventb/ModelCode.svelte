<script lang="ts">
  import { toSymbols } from './term';

  let { model }: { model: string } = $props();

  const KEYWORDS = new Set(
    'context machine sees refines extends sets constants axioms variables invariants events event any where when with then end variant theorem'.split(
      ' ',
    ),
  );

  function colour(line: string) {
    const indent = line.length - line.trimStart().length;
    const parts = line
      .trim()
      .split(/(@\S+|▢|\s+)/)
      .filter(Boolean)
      .map((text) => {
        if (text.startsWith('@')) return { text, kind: 'label' };
        if (text === '▢') return { text, kind: 'hole' };
        return { text: toSymbols(text), kind: KEYWORDS.has(text) ? 'keyword' : '' };
      });
    return { indent, parts };
  }

  /** Component by component, the declarations and then each event: blocks that can stand side by side. */
  const components = $derived(
    model.split(/\n\s*\n(?=(?:context|machine)\b)/).map((component) =>
      component
        .replace(/\nend$/, '')
        .split(/\n\s*\n|\n(?=\s*event\b)/)
        .map((block) => block.split('\n').map(colour)),
    ),
  );
</script>

<div class="model">
  {#each components as blocks, i (i)}
    <div class="component">
      {#each blocks as lines, b (b)}
        <pre>{#each lines as line, j (j)}<span class="line" style:--indent="{line.indent}ch"
              >{#each line.parts as part, k (k)}<span class={part.kind}>{part.text}</span>{/each}</span
            >{/each}</pre>
      {/each}
    </div>
  {/each}
</div>

<style>
  .model {
    display: grid;
    gap: 0.9rem;
    text-align: left;
  }
  .component {
    columns: 17rem;
    column-gap: 1rem;
  }
  .component + .component {
    padding-top: 0.9rem;
    border-top: 1px solid color-mix(in srgb, var(--muted) 35%, transparent);
  }
  pre {
    margin: 0 0 0.6rem;
    break-inside: avoid;
    font: 0.88rem/1.4 ui-monospace, monospace;
  }
  .line {
    display: block;
    padding-left: calc(var(--indent) + 2ch);
    text-indent: -2ch;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .keyword {
    color: var(--muted);
  }
  .label {
    color: var(--accent);
  }
  .hole {
    padding: 0 0.3em;
    font-weight: 700;
    color: var(--panel);
    background: var(--accent);
    border-radius: 4px;
  }
  @media (max-width: 480px) {
    pre {
      font-size: 0.8rem;
    }
  }
</style>
