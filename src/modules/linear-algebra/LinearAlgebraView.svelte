<script lang="ts">
  import '../../ui/workspace/workbench.css';
  import './workspace.css';
  import type { QuickStart } from './demoClock.svelte';
  import GaussianWorkspace from './GaussianWorkspace.svelte';
  import { MATRIX_SIZES } from './math';
  import type { GaussianDraft, LinearAlgebraState, SimplexDraft } from './model';
  import { SIMPLEX_SIZES } from './simplex';
  import SimplexWorkspace from './SimplexWorkspace.svelte';
  import { generateProblem, setGoal, setMode, setSimplexSize, setSize, setTopic, store } from './store.svelte';

  let { state: viewState, demo }: { state: LinearAlgebraState; demo: boolean } = $props();

  // Sync active topic from the selected nav skill (Linear Algebra / Gaussian vs Simplex).
  $effect(() => {
    if (viewState.topic && viewState.topic !== store.topic) {
      setTopic(viewState.topic);
    }
  });

  // The drafts live here, not in the workspaces, so they survive the board being cleared.
  let gaussianDraft = $state<GaussianDraft>({
    opKind: 'replace',
    rowI: 1,
    rowJ: 0,
    coefText: '-1',
    typedOp: '',
    inputMode: 'buttons',
  });
  let simplexDraft = $state<SimplexDraft>({ enterCol: 0, leaveRow: 0, typed: '', inputMode: 'buttons' });
  const quickStart: QuickStart = { pending: false };

  // Not in the Gaussian workspace: rows are also clamped when the size changes while there is no board.
  $effect(() => {
    const rowCount = store.start?.length ?? store.size[0];
    const maxRow = Math.max(0, rowCount - 1);
    if (gaussianDraft.rowI > maxRow) gaussianDraft.rowI = maxRow;
    if (gaussianDraft.rowJ > maxRow) gaussianDraft.rowJ = 0;
    if (gaussianDraft.opKind !== 'scale' && gaussianDraft.rowI === gaussianDraft.rowJ && rowCount > 1) {
      gaussianDraft.rowI = gaussianDraft.rowJ === 0 ? 1 : 0;
    }
  });

  const hasBoard = $derived(store.topic === 'gaussian' ? !!store.start : !!store.simplexStart);
</script>

{#if demo}
  <div class="wb header-bar">
    <div class="control-group">
      <span class="label">Mode</span>
      <button type="button" class:active={store.mode === 'demo'} onclick={() => setMode('demo')}>
        Demo
      </button>
      <button type="button" class:active={store.mode === 'practice'} onclick={() => setMode('practice')}>
        Practice
      </button>
    </div>

    {#if store.topic === 'gaussian'}
      <div class="control-group">
        <span class="label">Size</span>
        {#each MATRIX_SIZES as sz (`${sz[0]}x${sz[1]}`)}
          <button
            type="button"
            class:active={store.size[0] === sz[0] && store.size[1] === sz[1]}
            onclick={() => setSize(sz)}
          >
            {sz[0]}×{sz[1]}
          </button>
        {/each}
      </div>

      <div class="control-group">
        <span class="label">Goal</span>
        <button type="button" class:active={store.goal === 'REF'} onclick={() => setGoal('REF')}>
          REF
        </button>
        <button type="button" class:active={store.goal === 'RREF'} onclick={() => setGoal('RREF')}>
          RREF
        </button>
      </div>
    {:else}
      <div class="control-group">
        <span class="label">Size</span>
        {#each SIMPLEX_SIZES as sz (`${sz[0]}v${sz[1]}c`)}
          <button
            type="button"
            class:active={store.simplexSize[0] === sz[0] && store.simplexSize[1] === sz[1]}
            onclick={() => setSimplexSize(sz)}
          >
            {sz[0]}v×{sz[1]}c
          </button>
        {/each}
      </div>
    {/if}

    <div class="control-group">
      <button type="button" class="generate-btn" onclick={generateProblem}>
        {hasBoard ? (store.topic === 'gaussian' ? 'New matrix' : 'New LP') : 'Generate'}
      </button>
    </div>
  </div>
{:else if !hasBoard}
  <div class="wb empty-state">
    <p>
      <strong>{store.topic === 'gaussian' ? 'Gaussian elimination' : 'Simplex method (LP)'}</strong> ·
      <strong>{store.mode === 'demo' ? 'Demo mode' : 'Practice mode'}</strong> ·
      {#if store.topic === 'gaussian'}
        <strong>{store.size[0]}×{store.size[1]}</strong> · <strong>{store.goal}</strong>
      {:else}
        <strong>{store.simplexSize[0]} vars × {store.simplexSize[1]} constraints</strong>
      {/if}
    </p>
    <p class="sub">
      {#if store.topic === 'gaussian'}
        {#if store.mode === 'demo'}
          Watch the animated next row operation and enter which operation was performed.
        {:else}
          Choose each row operation yourself (the computer computes the rows) and press
          <strong>It's in {store.goal}</strong> when finished.
        {/if}
      {:else if store.mode === 'demo'}
        Watch the animated Simplex pivot (entering column → ratio test → pivoted tableau) and enter the pivot.
      {:else}
        Pick the entering variable and leaving row yourself (the computer pivots the tableau) and press
        <strong>It's Optimal</strong> when finished.
      {/if}
    </p>
    <p class="sub">Press <strong>Generate</strong> above to start.</p>
  </div>
{:else if store.topic === 'gaussian'}
  <GaussianWorkspace bind:draft={gaussianDraft} {quickStart} />
{:else}
  <SimplexWorkspace bind:draft={simplexDraft} {quickStart} />
{/if}

<style>
  .generate-btn:hover {
    filter: brightness(1.08);
  }
</style>
