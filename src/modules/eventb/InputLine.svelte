<script lang="ts">
  let { text, done }: { text: string; done: boolean } = $props();
  let line: HTMLElement;

  // A long model pushes this line below the window, and the app swallows the keys that would scroll to it.
  $effect(() => {
    if (text) line.scrollIntoView({ block: 'nearest' });
  });
</script>

<pre bind:this={line} class:done>{text}<span class="caret"></span></pre>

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
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    vertical-align: text-bottom;
    background: var(--accent);
  }
</style>
