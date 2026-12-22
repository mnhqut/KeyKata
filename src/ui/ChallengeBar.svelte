<script lang="ts">
  import { formatChallengeResult } from '../core/challenge';
  import { challengeStore, isChallengeFinished } from '../core/challenge.svelte';

  let {
    skillTitle,
    onRestart,
    onExit,
    onShare,
  }: {
    skillTitle: string;
    onRestart: () => void;
    onExit: () => void;
    onShare: () => void;
  } = $props();

  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  const cfg = $derived(challengeStore.config);
  const done = $derived(isChallengeFinished());
  const correctCount = $derived(challengeStore.results.filter((r) => r === 'ok').length);
  const durationMs = $derived(
    challengeStore.startedAt !== null
      ? (challengeStore.finishedAt ?? Date.now()) - challengeStore.startedAt
      : 0,
  );

  const shareText = $derived(
    cfg
      ? formatChallengeResult({
          skillTitle,
          seed: cfg.seed,
          results: challengeStore.results,
          durationMs,
        })
      : '',
  );

  async function copyResult() {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // ignore
    }
    copied = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = false), 1500);
  }
</script>

{#if cfg}
  <div class="chal-wrap" class:done>
    <div class="chal-row">
      <div class="chal-left">
        <span class="chal-badge">🏆 Challenge #{cfg.seed}</span>
        <span class="chal-progress">
          {challengeStore.results.length} / {cfg.n}
          {#if done}
            · <strong>{correctCount}/{cfg.n}</strong> · {(durationMs / 1000).toFixed(1)}s
          {/if}
        </span>
        <span class="chal-dots" aria-label="Round outcomes">
          {#each Array.from({ length: cfg.n }) as _, i (i)}
            {@const res = challengeStore.results[i]}
            <span class="dot" class:ok={res === 'ok'} class:wrong={res === 'wrong'}></span>
          {/each}
        </span>
      </div>

      <div class="chal-actions">
        {#if done}
          <button type="button" class="btn-accent" onclick={copyResult}>
            {copied ? '✓ Copied Result!' : '📋 Copy Result'}
          </button>
          <button type="button" class="btn-mini" onclick={onRestart}>↻ Play Again</button>
        {:else}
          <button type="button" class="btn-mini" onclick={onShare}>🔗 Share</button>
        {/if}
        <button type="button" class="btn-mini" onclick={onExit}>Exit</button>
      </div>
    </div>

    {#if done}
      <pre class="score-preview">{shareText}</pre>
    {/if}
  </div>
{/if}

<style>
  .chal-wrap {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.65rem 0.9rem;
    border-radius: 9px;
    background: var(--panel);
    border: 1px solid color-mix(in srgb, var(--accent) 50%, var(--border));
  }

  .chal-wrap.done {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 7%, var(--panel));
  }

  .chal-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .chal-left {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.55rem;
  }

  .chal-badge {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--accent);
  }

  .chal-progress {
    font-size: 0.82rem;
    color: var(--fg);
  }

  .chal-dots {
    display: inline-flex;
    gap: 0.24rem;
    align-items: center;
  }

  .dot {
    width: 0.62rem;
    height: 0.62rem;
    border-radius: 2px;
    background: var(--border-strong);
  }

  .dot.ok {
    background: var(--ok);
  }

  .dot.wrong {
    background: var(--wrong);
  }

  .chal-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .btn-mini {
    font-size: 0.76rem;
    padding: 0.2rem 0.55rem;
    border-color: var(--border-strong);
    background: var(--bg);
    color: var(--fg);
  }

  .btn-accent {
    font-size: 0.78rem;
    padding: 0.24rem 0.68rem;
    border: none;
    background: var(--accent);
    color: #0b0d12;
    font-weight: 650;
  }

  .score-preview {
    margin: 0;
    padding: 0.55rem 0.75rem;
    border-radius: 6px;
    background: var(--bg);
    border: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.8rem;
    line-height: 1.5;
    user-select: text;
    -webkit-user-select: text;
    white-space: pre-wrap;
  }
</style>
