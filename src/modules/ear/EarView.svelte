<script lang="ts">
  import { untrack } from 'svelte';
  import { playEarPrompt, replayLastEarPrompt, stopEarAudio } from './audio';
  import { KIND_HINT, KIND_LABEL } from './catalog';
  import type { EarState } from './model';

  let { state: ear, demo }: { state: EarState; demo: boolean } = $props();

  let activeStep = $state(-1);
  let lastReplays = 0;

  const promptKey = $derived(`${ear.kind}:${ear.target}`);

  // Play once automatically whenever a new exercise starts, with a fresh root pitch (C4–G4) to train relative pitch.
  $effect(() => {
    if (!demo) return;
    void promptKey;
    const steps = untrack(() => ear.steps);
    const stepSec = untrack(() => ear.stepSec);
    const rootMidi = 60 + Math.floor(Math.random() * 8);
    const cancel = playEarPrompt(steps, stepSec, rootMidi, (idx) => (activeStep = idx));
    return () => {
      cancel();
      stopEarAudio();
    };
  });

  // Space pressed on an empty input increments ear.replays to replay the same transposed prompt.
  $effect(() => {
    if (demo) return;
    if (ear.replays === 0) {
      lastReplays = 0;
      return;
    }
    if (ear.replays > lastReplays) {
      lastReplays = ear.replays;
      replayLastEarPrompt();
    }
  });

  function replay(e: MouseEvent) {
    (e.currentTarget as HTMLElement).blur();
    replayLastEarPrompt((idx) => (activeStep = idx));
  }
</script>

{#if demo}
  <div class="prompt">
    <span class="badge">{KIND_LABEL[ear.kind]}</span>
    <div class="pulses" aria-hidden="true">
      {#each ear.steps as _, i (i)}
        <span class="dot" class:active={activeStep === i}></span>
      {/each}
    </div>
    <button class="replay-btn" type="button" onclick={replay}>Replay (Space)</button>
    <p class="hint">{KIND_HINT[ear.kind]}</p>
  </div>
{:else}
  <div class="entry">
    <pre class="typed">{ear.typed}<span class="caret"></span>{#if !ear.typed}<span class="placeholder">Type answer… (Enter to check · Space to replay)</span>{/if}</pre>
    {#if ear.wrong !== null}
      <p class="typo">✗ {ear.wrong} — try again</p>
    {/if}
  </div>
{/if}

<style>
  .prompt {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.9rem;
    text-align: center;
  }
  .badge {
    font-size: 0.85rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--accent);
    font-weight: 600;
  }
  .pulses {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    min-height: 1.2rem;
  }
  .dot {
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
    background: #2a2e36;
    transition:
      background 0.12s,
      transform 0.12s;
  }
  .dot.active {
    background: var(--accent);
    transform: scale(1.35);
  }
  .replay-btn {
    font-size: 0.9rem;
  }
  .hint {
    margin: 0;
    color: var(--muted);
    font-size: 0.82rem;
    max-width: 38rem;
  }
  .entry {
    min-height: 2.5rem;
  }
  .typed {
    margin: 0;
    font: 1.3rem ui-monospace, monospace;
    min-height: 1.6em;
  }
  .placeholder {
    color: var(--muted);
    font-size: 0.95rem;
    margin-left: 0.4rem;
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    vertical-align: text-bottom;
    background: var(--accent);
  }
  .typo {
    margin: 0.5rem 0 0;
    color: var(--wrong);
    font-size: 0.9rem;
  }
</style>
