<script lang="ts">
  export interface SkillGuideData {
    /** 1–2 sentence plain-English explanation of what this skill/algorithm is for. */
    summary: string;
    /** 3–5 concise steps explaining how the concept/algorithm works. */
    steps: string[];
    /** How it appears and is controlled in KeyKata (Demo, Practice, keys, colors). */
    howToUse: string;
    /** Optional compact cheat-sheet bullets (notation, rules, shortcuts). */
    tips?: string[];
  }

  let { title, guide }: { title: string; guide: SkillGuideData } = $props();
  let open = $state(false);

  // Auto-close when switching to another skill.
  $effect(() => {
    void title;
    open = false;
  });

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      open = false;
    }
  }
</script>

<svelte:window onkeydown={onKeydown} />

<div class="guide-wrap">
  <button
    type="button"
    class="guide-trigger"
    class:open
    aria-expanded={open}
    onclick={(e) => {
      (e.currentTarget as HTMLElement).blur();
      open = !open;
    }}
  >
    <span aria-hidden="true">{open ? '✕' : 'ⓘ'}</span>
    {open ? 'Hide guide' : 'How it works'}
  </button>
</div>

{#if open}
  <aside class="guide-panel" aria-label={`Guide for ${title}`}>
    <div class="guide-head">
      <strong>{title}</strong>
      <button type="button" class="guide-close" aria-label="Close guide" onclick={() => (open = false)}>✕</button>
    </div>

    <p class="guide-summary">{guide.summary}</p>

    <div class="guide-cols">
      <div class="guide-block">
        <h4>How it works</h4>
        <ol>
          {#each guide.steps as step, i (i)}
            <li>{step}</li>
          {/each}
        </ol>
      </div>

      <div class="guide-block">
        <h4>In KeyKata</h4>
        <p class="guide-howto">{guide.howToUse}</p>

        {#if guide.tips && guide.tips.length > 0}
          <h4 class="tips-head">Quick reference</h4>
          <ul class="guide-tips">
            {#each guide.tips as tip, i (i)}
              <li>{tip}</li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
  </aside>
{/if}

<style>
  .guide-wrap {
    display: inline-flex;
    align-items: center;
  }

  .guide-trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.78rem;
    padding: 0.22rem 0.62rem;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--panel);
    color: var(--muted);
    cursor: pointer;
    transition: border-color 0.12s, color 0.12s;
  }

  .guide-trigger:hover,
  .guide-trigger.open {
    border-color: var(--accent);
    color: var(--accent);
  }

  .guide-panel {
    grid-column: 1 / -1;
    width: 100%;
    box-sizing: border-box;
    padding: 0.95rem 1.15rem;
    border-radius: 10px;
    background: var(--panel-alt);
    border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--border));
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    margin-top: 0.45rem;
  }

  .guide-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .guide-head strong {
    font-size: 0.95rem;
    color: var(--fg);
  }

  .guide-close {
    border: 1px solid var(--border-strong);
    border-radius: 5px;
    padding: 0.12rem 0.45rem;
    font-size: 0.75rem;
    color: var(--muted);
    background: transparent;
  }
  .guide-close:hover {
    color: var(--fg);
    border-color: var(--muted);
  }

  .guide-summary {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--fg);
  }

  .guide-cols {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
    gap: 0.9rem 1.3rem;
  }

  .guide-block h4 {
    margin: 0 0 0.35rem;
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent);
  }

  .tips-head {
    margin-top: 0.65rem !important;
  }

  .guide-block ol,
  .guide-tips {
    margin: 0;
    padding-left: 1.15rem;
    display: flex;
    flex-direction: column;
    gap: 0.28rem;
    font-size: 0.83rem;
    line-height: 1.45;
    color: var(--fg-soft);
  }

  .guide-howto {
    margin: 0;
    font-size: 0.83rem;
    line-height: 1.48;
    color: var(--fg-soft);
  }
</style>
