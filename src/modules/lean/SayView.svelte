<script lang="ts">
  import { flush } from './input';
  import { isSaid, isSaidOtherwise, type SayState } from './say';

  let { state: say, demo }: { state: SayState; demo: boolean } = $props();

  const solved = $derived(isSaid(say));
  const typed = $derived(solved ? flush(say.source) : say.source);
  const frame = $derived(say.frame?.split('▢') ?? null);
</script>

{#if demo}
  <p class="english">{say.english}</p>
  <dl>
    {#if say.given}<div><dt>Given</dt><dd>{say.given}</dd></div>{/if}
    {#if say.type}<div><dt>Type</dt><dd>{say.type}</dd></div>{/if}
    {#if frame}<div><dt>Fill</dt><dd>{frame[0]}<span class="hole">▢</span>{frame[1]}</dd></div>{/if}
  </dl>
  {#if say.hint}<p class="hint">{say.hint}</p>{/if}
{:else}
  <pre class="source">{#if frame}<span class="frame">{frame[0]}</span>{/if}{typed}<span class="caret"></span>{#if frame}<span
        class="frame">{frame[1]}</span
      >{/if}</pre>
  {#if !solved && isSaidOtherwise(say)}
    <p class="hint">Means the same in Lean. This exercise practises another way to say it.</p>
  {/if}
{/if}

<style>
  .english {
    margin: 0 0 0.9rem;
    font-size: 1.35rem;
    line-height: 1.4;
    text-align: center;
    text-wrap: balance;
  }
  dl {
    margin: 0 auto;
    width: fit-content;
    max-width: 100%;
    display: grid;
    gap: 0.3rem;
  }
  dl > div {
    display: grid;
    grid-template-columns: 3.5rem 1fr;
    align-items: baseline;
  }
  dt {
    color: var(--muted);
    font-size: 0.85rem;
  }
  dd {
    margin: 0;
    font: 1rem/1.5 ui-monospace, monospace;
    overflow-wrap: anywhere;
  }
  .hole {
    color: var(--accent);
  }
  .hint {
    margin: 0.9rem 0 0;
    text-align: center;
    color: var(--muted);
    font-size: 0.95rem;
  }
  .source {
    margin: 0;
    min-height: 1.6em;
    font: 1.15rem/1.6 ui-monospace, monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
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
