<script lang="ts">
  import { encode } from 'uqr';
  import { buildChallengeHash, randomChallengeSeed, type ChallengeConfig } from '../core/challenge';

  let {
    open = $bindable(false),
    skillId,
    skillTitle,
    onStart,
  }: {
    open?: boolean;
    skillId: string;
    skillTitle: string;
    onStart: (cfg: ChallengeConfig) => void;
  } = $props();

  const ROUND_OPTIONS = [5, 10, 20] as const;

  let seed = $state(randomChallengeSeed());
  let rounds = $state<number>(10);
  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  // Fresh seed whenever modal opens
  $effect(() => {
    if (open) {
      seed = randomChallengeSeed();
      copied = false;
    }
  });

  const cfg = $derived<ChallengeConfig>({
    skill: skillId,
    seed,
    n: rounds,
    mode: 'practice',
  });

  const shareUrl = $derived.by(() => {
    if (typeof window === 'undefined') return buildChallengeHash(cfg);
    return `${window.location.origin}${window.location.pathname}${buildChallengeHash(cfg)}`;
  });

  const qrMatrix = $derived(encode(shareUrl).data);

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore
    }
    copied = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = false), 1500);
  }

  function startNow() {
    open = false;
    onStart(cfg);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      open = false;
    }
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
  <div
    class="modal-backdrop"
    role="presentation"
    onpointerdown={(e) => {
      if (e.target === e.currentTarget) open = false;
    }}
  >
    <div class="modal" role="dialog" aria-modal="true" aria-label="Classroom Challenge">
      <div class="modal-head">
        <div>
          <h3>🏆 Classroom Challenge</h3>
          <p class="modal-sub">
            Everyone who opens this link gets the <strong>exact same {rounds} problems</strong> in the same order for
            <strong>{skillTitle}</strong>.
          </p>
        </div>
        <button type="button" class="btn-x" aria-label="Close" onclick={() => (open = false)}>✕</button>
      </div>

      <div class="modal-body">
        <div class="qr-box" title="Scan to join this exact challenge">
          <svg
            viewBox={`0 0 ${qrMatrix.length + 2} ${qrMatrix.length + 2}`}
            width="184"
            height="184"
            role="img"
            aria-label="QR code for classroom challenge link"
          >
            <rect width="100%" height="100%" fill="#ffffff" />
            {#each qrMatrix as row, y (y)}
              {#each row as cell, x (x)}
                {#if cell}
                  <rect x={x + 1} y={y + 1} width="1" height="1" fill="#111317" />
                {/if}
              {/each}
            {/each}
          </svg>
          <span class="qr-caption">Scan from projector · Seed #{seed}</span>
        </div>

        <div class="cfg-col">
          <div class="field">
            <span class="field-label">Rounds</span>
            <div class="seg">
              {#each ROUND_OPTIONS as opt (opt)}
                <button type="button" class:active={rounds === opt} onclick={() => (rounds = opt)}>
                  {opt} rounds
                </button>
              {/each}
            </div>
          </div>

          <div class="field">
            <span class="field-label">Seed</span>
            <div class="seed-row">
              <input
                type="number"
                min="1"
                max="999999"
                bind:value={seed}
                aria-label="Challenge seed"
              />
              <button type="button" class="btn-sec" onclick={() => (seed = randomChallengeSeed())}>
                🎲 New seed
              </button>
            </div>
          </div>

          <div class="field">
            <span class="field-label">Shareable link</span>
            <div class="url-row">
              <input type="text" readonly value={shareUrl} aria-label="Challenge link" />
              <button type="button" class="btn-sec" onclick={copyUrl}>
                {copied ? '✓ Copied!' : '📋 Copy'}
              </button>
            </div>
          </div>

          <div class="modal-foot">
            <button type="button" class="btn-primary" onclick={startNow}>▶ Start Challenge Here</button>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 110;
    background: rgba(8, 10, 14, 0.62);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .modal {
    width: min(38rem, 100%);
    background: var(--panel);
    border: 1px solid var(--border-strong);
    border-radius: 12px;
    padding: 1.15rem 1.25rem;
    box-shadow: 0 20px 54px rgba(0, 0, 0, 0.4);
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .modal-head h3 {
    margin: 0 0 0.25rem;
    font-size: 1.05rem;
  }

  .modal-sub {
    margin: 0;
    font-size: 0.82rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .btn-x {
    border-color: var(--border-strong);
    padding: 0.15rem 0.48rem;
    font-size: 0.8rem;
    color: var(--muted);
  }

  .modal-body {
    display: flex;
    flex-wrap: wrap;
    gap: 1.1rem;
    align-items: flex-start;
  }

  .qr-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.45rem;
    padding: 0.7rem;
    border-radius: 10px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
  }

  .qr-box svg {
    border-radius: 6px;
    display: block;
  }

  .qr-caption {
    font-size: 0.74rem;
    color: var(--muted);
    font-weight: 600;
  }

  .cfg-col {
    flex: 1;
    min-width: 15rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .field-label {
    font-size: 0.73rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
  }

  .seg {
    display: inline-flex;
    gap: 0.35rem;
  }

  .seg button {
    font-size: 0.8rem;
    padding: 0.28rem 0.62rem;
    border-color: var(--border-strong);
    background: var(--bg);
    color: var(--fg);
  }

  .seg button.active {
    border-color: var(--accent);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--bg));
    font-weight: 600;
  }

  .seed-row,
  .url-row {
    display: flex;
    gap: 0.4rem;
  }

  .seed-row input,
  .url-row input {
    flex: 1;
    min-width: 0;
    font: inherit;
    font-size: 0.82rem;
    padding: 0.32rem 0.55rem;
    border-radius: 6px;
    border: 1px solid var(--border-strong);
    background: var(--bg);
    color: var(--fg);
  }

  .btn-sec {
    font-size: 0.8rem;
    padding: 0.3rem 0.65rem;
    border-color: var(--border-strong);
    background: var(--bg);
    color: var(--fg);
    white-space: nowrap;
  }

  .modal-foot {
    display: flex;
    justify-content: flex-end;
    padding-top: 0.2rem;
  }

  .btn-primary {
    background: var(--accent);
    color: #0b0d12;
    border: none;
    border-radius: 6px;
    padding: 0.45rem 1rem;
    font-size: 0.86rem;
    font-weight: 650;
  }
</style>
