<script lang="ts">
  import DemoPanel from './DemoPanel.svelte';
  import { demoClock, type QuickStart } from './demoClock.svelte';
  import type { SimplexDraft } from './model';
  import {
    applyPivot,
    formatPivot,
    nextSimplexPivot,
    parsePivot,
    pivotProblem,
    ratioTest,
    type SimplexPivot,
  } from './simplex';
  import StepFooter from './StepFooter.svelte';
  import { store, submitPivot } from './store.svelte';
  import TableauGrid from './TableauGrid.svelte';

  let { draft = $bindable(), quickStart }: { draft: SimplexDraft; quickStart: QuickStart } = $props();

  const curTableau = $derived(store.simplexHistory.at(-1)?.tableau ?? store.simplexStart);
  const simVarCols = $derived(curTableau ? curTableau.vars + curTableau.constraints : 0);

  $effect(() => {
    if (!curTableau) return;
    if (draft.enterCol >= simVarCols) draft.enterCol = 0;
    if (draft.leaveRow >= curTableau.constraints) draft.leaveRow = 0;
  });

  const simDemoPivot = $derived(
    store.mode === 'demo' && curTableau && !store.done ? nextSimplexPivot(curTableau) : null,
  );
  const simDemoAfter = $derived(curTableau && simDemoPivot ? applyPivot(curTableau, simDemoPivot) : null);
  const simDemoRatios = $derived(curTableau && simDemoPivot ? ratioTest(curTableau, simDemoPivot.enterCol) : null);

  const activeDemoKey = $derived(
    simDemoPivot
      ? `s:${store.round}:${store.simplexHistory.length}:${simDemoPivot.enterCol}:${simDemoPivot.leaveRow}`
      : '',
  );
  // 0=enter col, 1=ratio test & pivot cell, 2=pivoted tableau
  const clock = demoClock(
    () => activeDemoKey,
    () => 2,
    () => quickStart,
  );
  const beat = $derived(clock.beat);

  // ─── Simplex drafted pivot ─────────────────────────────────────────────────
  const draftPivot = $derived.by((): SimplexPivot | null => {
    if (!curTableau) return null;
    if (draft.inputMode === 'type') return parsePivot(draft.typed, curTableau);
    const p: SimplexPivot = { enterCol: draft.enterCol, leaveRow: draft.leaveRow };
    return pivotProblem(curTableau, p) === null ? p : null;
  });

  const draftPivotError = $derived.by((): string | null => {
    if (!curTableau) return null;
    if (draft.inputMode === 'type') {
      if (!draft.typed.trim()) return null;
      return draftPivot ? null : 'Could not parse — try e.g. x1, R2 or x1 -> s2.';
    }
    return pivotProblem(curTableau, { enterCol: draft.enterCol, leaveRow: draft.leaveRow });
  });

  const simPreviewRatios = $derived(
    store.mode === 'practice' && curTableau
      ? ratioTest(curTableau, draftPivot ? draftPivot.enterCol : draft.enterCol)
      : null,
  );
  const simPreviewTableau = $derived(
    store.mode === 'practice' && curTableau && draftPivot ? applyPivot(curTableau, draftPivot) : null,
  );
  const simplexHintPivot = $derived(
    store.mode === 'practice' && curTableau ? nextSimplexPivot(curTableau) : null,
  );

  function applyDraft() {
    if (!draftPivot || store.done) return;
    const ok = submitPivot(draftPivot);
    if (ok && draft.inputMode === 'type') draft.typed = '';
  }

  function stopBubble(e: Event) {
    e.stopPropagation();
  }
</script>

{#if curTableau}
  <div class="wb workspace la">
    <div class="lp-summary">
      <span class="lp-obj">{curTableau.problem.objective}</span>
      <span class="lp-st">s.t. {curTableau.problem.constraints.join(', ')}, x ≥ 0</span>
    </div>

    {#if store.mode === 'demo' && simDemoPivot && simDemoAfter && !store.done}
      <DemoPanel
        badge={`Pivot ${store.simplexHistory.length + 1}`}
        answer={formatPivot(curTableau, simDemoPivot)}
        onReplay={clock.replay}
      >
        {#snippet pills()}
          <span class="phase-pill" class:active={beat === 0}>1. Enter col</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat === 1}>2. Ratio test</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat >= 2}>3. Pivoted</span>
        {/snippet}

        {#if beat < 2}
          <TableauGrid
            tableau={curTableau}
            enterCol={simDemoPivot.enterCol}
            leaveRow={beat >= 1 ? simDemoPivot.leaveRow : -1}
            ratios={beat >= 1 ? simDemoRatios : null}
          />
        {:else}
          <div class="current-block">
            <span class="block-label">Before</span>
            <TableauGrid
              tableau={curTableau}
              enterCol={simDemoPivot.enterCol}
              leaveRow={simDemoPivot.leaveRow}
              compact={true}
            />
          </div>
          <span class="tilde">→</span>
          <div class="current-block">
            <span class="block-label">After pivot</span>
            <TableauGrid tableau={simDemoAfter} />
          </div>
        {/if}

        {#snippet caption()}
          {#if beat === 0}
            Pick the most negative entry in the Z-row as the entering column.
          {:else if beat === 1}
            Compute RHS / column for positive entries — smallest ratio picks the leaving row (circled pivot).
          {:else}
            Pivot applied! Enter the entering variable and leaving row below.
          {/if}
        {/snippet}
      </DemoPanel>
    {:else}
      <div class="current-row">
        <div class="current-block">
          <span class="block-label">
            Round {store.round} ·
            {store.simplexHistory.length === 0
              ? 'Initial tableau'
              : `Tableau after pivot ${store.simplexHistory.length}`}
          </span>
          <TableauGrid
            tableau={curTableau}
            enterCol={!store.done ? (draftPivot ? draftPivot.enterCol : draft.enterCol) : -1}
            leaveRow={!store.done && draftPivot ? draftPivot.leaveRow : -1}
            ratios={!store.done ? simPreviewRatios : null}
          />
        </div>

        {#if simPreviewTableau && draftPivot && !store.done}
          <span class="tilde">→</span>
          <div class="current-block preview">
            <span class="block-label">Preview: {formatPivot(curTableau, draftPivot)}</span>
            <TableauGrid tableau={simPreviewTableau} compact={true} />
          </div>
        {/if}
      </div>
    {/if}

    {#if !store.done}
      <div class="controls-card">
        <div class="mode-tabs">
          <button
            type="button"
            class:active={draft.inputMode === 'buttons'}
            onclick={() => (draft.inputMode = 'buttons')}
          >
            Select pivot
          </button>
          <button
            type="button"
            class:active={draft.inputMode === 'type'}
            onclick={() => (draft.inputMode = 'type')}
          >
            Type pivot
          </button>
        </div>

        {#if draft.inputMode === 'type'}
          <div class="type-row">
            <input
              type="text"
              class="op-input"
              bind:value={draft.typed}
              placeholder="e.g. x1, R2  or  x1 -> s2"
              onkeydown={(e) => {
                stopBubble(e);
                if (e.key === 'Enter' && draftPivot) {
                  e.preventDefault();
                  applyDraft();
                }
              }}
            />
            <button type="button" class="primary" disabled={!draftPivot} onclick={applyDraft}>
              {store.mode === 'demo' ? 'Check' : 'Pivot'}
            </button>
          </div>
        {:else}
          <div class="builder-row">
            <span>Enter</span>
            <select bind:value={draft.enterCol} onkeydown={stopBubble} aria-label="Entering variable">
              {#each curTableau.colNames.slice(0, simVarCols) as name, c (c)}
                <option value={c}>{name}</option>
              {/each}
            </select>
            <span>, leave</span>
            <select bind:value={draft.leaveRow} onkeydown={stopBubble} aria-label="Leaving row">
              {#each curTableau.basis as bCol, r (r)}
                <option value={r}>{curTableau.colNames[bCol]} (R{r + 1})</option>
              {/each}
            </select>
            <button type="button" class="primary" disabled={!draftPivot} onclick={applyDraft}>
              {store.mode === 'demo' ? 'Check' : 'Pivot'}
            </button>
          </div>
        {/if}

        {#if draftPivotError}
          <p class="err">{draftPivotError}</p>
        {/if}
      </div>
    {/if}

    <StepFooter historyLen={store.simplexHistory.length} declareLabel="It's Optimal" nextLabel="Next LP">
      {#snippet hint()}
        {#if simplexHintPivot}
          Suggested next pivot: <code>{formatPivot(curTableau, simplexHintPivot)}</code>
        {:else}
          It is already optimal — press <strong>It's Optimal</strong>!
        {/if}
      {/snippet}
    </StepFooter>
  </div>
{/if}

<style>
  .lp-summary {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: center;
    gap: 0.65rem;
    padding: 0.45rem 0.75rem;
    border-radius: 6px;
    background: color-mix(in srgb, var(--bg) 75%, transparent);
    border: 1px solid var(--border);
    font: 0.88rem ui-monospace, monospace;
  }
  .lp-obj {
    color: var(--accent);
    font-weight: 600;
  }
  .lp-st {
    color: var(--muted);
  }
</style>
