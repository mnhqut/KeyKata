<script lang="ts">
  let { module }: { module: string } = $props();

  const KEYWORDS = new Set(
    'fmod mod is endfm endm sort sorts subsort subsorts op ops var vars eq ceq rl crl if pr protecting'.split(' '),
  );
  const STATEMENTS = new Set(['eq', 'ceq', 'rl', 'crl']);

  function colour(line: string) {
    let previous = '';
    return line.split(/(\[[^\]]*\]|\s+)/).map((text) => {
      let kind = '';
      if (text.startsWith('[')) {
        if (STATEMENTS.has(previous)) kind = 'label';
        else if (/\b(assoc|comm|owise)\b|\bid:/.test(text)) kind = 'attribute';
      } else if (KEYWORDS.has(text)) kind = 'keyword';
      if (text.trim()) previous = text;
      return { text, kind };
    });
  }

  const lines = $derived(module.split('\n').map(colour));
</script>

<pre>{#each lines as line, i (i)}<span class="line"
      >{#each line as part, j (j)}<span class={part.kind}>{part.text}</span>{/each}</span
    >{/each}</pre>

<style>
  pre {
    margin: 0 auto;
    width: fit-content;
    max-width: 100%;
    font: 0.95rem/1.55 ui-monospace, monospace;
    text-align: left;
  }
  .line {
    display: block;
    min-height: 1.55em;
    padding: 0 0.35rem 0 calc(0.35rem + 4ch);
    text-indent: -4ch;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    border-radius: 4px;
  }
  .keyword {
    color: var(--muted);
  }
  .label {
    color: var(--accent);
  }
  @media (max-width: 480px) {
    pre {
      font-size: 0.82rem;
    }
  }
  .attribute {
    font-weight: 700;
    background: color-mix(in srgb, var(--accent) 22%, transparent);
    border-radius: 4px;
  }
</style>
