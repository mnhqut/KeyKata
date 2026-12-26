<script lang="ts">
  /** `before` and `after` are fixed text around the hole that the learner fills. */
  let {
    text,
    done = false,
    before = '',
    after = '',
  }: { text: string; done?: boolean; before?: string; after?: string } = $props();
  let line: HTMLElement;

  // Long content can push this line below the window, and the app swallows the keys that would scroll to it.
  $effect(() => {
    if (text) line.scrollIntoView({ block: 'nearest' });
  });
</script>

<pre bind:this={line} class:done><span class="frame">{before}</span>{text}<span class="caret"></span><span class="frame">{after}</span></pre>

<style>
  pre {
    margin: 0;
    scroll-margin-bottom: 6rem;
    min-height: 1.6em;
    font: 1.15rem/1.6 ui-monospace, monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .done {
    color: var(--ok);
  }
  .frame {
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
