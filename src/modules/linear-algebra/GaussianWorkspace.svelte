<script lang="ts">
  import DemoPanel from './DemoPanel.svelte';
  import { demoClock, type QuickStart } from './demoClock.svelte';
  import {
    analyze,
    applyOp,
    formatFrac,
    formatOp,
    nextStep,
    opProblem,
    parseFrac,
    parseOp,
    unsimplifiedCell,
    type Frac,
    type RowOp,
  } from './math';
  import MatrixGrid from './MatrixGrid.svelte';
  import type { GaussianDraft } from './model';
  import StepFooter from './StepFooter.svelte';
  import { store, submitOp } from './store.svelte';

  let { draft = $bindable(), quickStart }: { draft: GaussianDraft; quickStart: QuickStart } = $props();

  const current = $derived(store.history.at(-1)?.matrix ?? store.start);
  const currentAnalysis = $derived(current ? analyze(current) : null);
  const rowCount = $derived(current ? current.length : store.size[0]);
  const cols = $derived(current?.[0]?.length ?? store.size[1]);

  const demoOp = $derived(store.mode === 'demo' && current && !store.done ? nextStep(current, store.goal) : null);
  const demoAfter = $derived(current && demoOp ? applyOp(current, demoOp) : null);

  const activeDemoKey = $derived(
    demoOp ? `g:${store.round}:${store.history.length}:${formatOp(demoOp, false)}` : '',
  );
  // 0=before, 1..cols=col-by-col (swap: 1=swap), last=after
  const lastBeat = $derived(demoOp?.kind === 'swap' ? 2 : cols + 1);
  const clock = demoClock(
    () => activeDemoKey,
    () => lastBeat,
    () => quickStart,
  );
  const beat = $derived(clock.beat);
  const phase = $derived(beat === 0 ? 'before' : beat >= lastBeat ? 'after' : 'step');

  // Gaussian demo display derivations
  const demoDisplayMatrix = $derived(phase === 'after' && demoAfter ? demoAfter : current);
  const demoFormulas = $derived.by((): string[][] | null => {
    if (!current || !demoOp || !demoAfter) return null;
    if (phase === 'before' || phase === 'after') return null;
    const op = demoOp;
    if (op.kind === 'swap') {
      return current.map((row, r) =>
        row.map((val) => {
          const text = formatFrac(val);
          if (r === op.i) return `↓ ${text}`;
          if (r === op.j) return `↑ ${text}`;
          return text;
        }),
      );
    }
    const activeCol = beat - 1;
    return current.map((row, r) =>
      row.map((val, c) => {
        if (r !== op.i) return formatFrac(val);
        if (c < activeCol) return formatFrac(demoAfter[r][c]);
        if (c === activeCol) return unsimplifiedCell(current, op, r, c);
        return formatFrac(val);
      }),
    );
  });

  const demoTargetRow = $derived(
    !demoOp ? -1 : phase === 'after' ? (demoOp.kind === 'swap' ? demoOp.j : demoOp.i) : demoOp.i,
  );
  const demoSourceRow = $derived(
    !demoOp || demoOp.kind === 'scale'
      ? -1
      : phase === 'after'
        ? demoOp.kind === 'swap'
          ? demoOp.i
          : -1
        : demoOp.j,
  );

  // ─── Gaussian drafted op ───────────────────────────────────────────────────
  /** The drafted scale or replace operation with coefficient c. */
  function scaledOp(c: Frac): RowOp {
    return draft.opKind === 'scale'
      ? { kind: 'scale', i: draft.rowI, c }
      : { kind: 'replace', i: draft.rowI, j: draft.rowJ, c };
  }

  const draftOp = $derived.by((): RowOp | null => {
    if (!current) return null;
    if (draft.inputMode === 'type') return parseOp(draft.typedOp, rowCount);
    if (draft.opKind === 'swap') {
      const op: RowOp = { kind: 'swap', i: draft.rowI, j: draft.rowJ };
      return opProblem(op, rowCount) === null ? op : null;
    }
    const c = parseFrac(draft.coefText);
    if (!c) return null;
    const op = scaledOp(c);
    return opProblem(op, rowCount) === null ? op : null;
  });

  const draftError = $derived.by((): string | null => {
    if (!current) return null;
    if (draft.inputMode === 'type') {
      if (!draft.typedOp.trim()) return null;
      return draftOp ? null : 'Could not parse — try R2 -> R2 - 2R1, R2 -> (1/2)R2, or R1 <-> R3.';
    }
    if (draft.opKind !== 'swap' && !parseFrac(draft.coefText)) return 'Enter a number or fraction (e.g. -2, 1/3).';
    if (draft.opKind === 'swap') return opProblem({ kind: 'swap', i: draft.rowI, j: draft.rowJ }, rowCount);
    return opProblem(scaledOp(parseFrac(draft.coefText)!), rowCount);
  });

  const previewMatrix = $derived(
    store.mode === 'practice' && current && draftOp ? applyOp(current, draftOp) : null,
  );
  const previewFormulas = $derived(
    store.mode === 'practice' && current && draftOp && draftOp.kind !== 'swap'
      ? current.map((row, r) => row.map((_, c) => unsimplifiedCell(current, draftOp, r, c)))
      : null,
  );
  const gaussianHintOp = $derived(
    store.mode === 'practice' && current ? nextStep(current, store.goal) : null,
  );

  function applyDraft() {
    if (!draftOp || store.done) return;
    const ok = submitOp(draftOp);
    if (ok && draft.inputMode === 'type') draft.typedOp = '';
  }

  function useTemplate(kind: 'replace' | 'scale' | 'swap') {
    draft.opKind = kind;
    draft.inputMode = 'buttons';
    if (kind !== 'scale' && draft.rowI === draft.rowJ && rowCount > 1) {
      draft.rowI = draft.rowJ === 0 ? 1 : 0;
    }
  }

  function stopBubble(e: Event) {
    e.stopPropagation();
  }
</script>

{#if current && currentAnalysis}
  <div class="wb workspace la">
    {#if store.history.length > 0 && store.start}
      <div class="history">
        <div class="hist-step">
          <MatrixGrid matrix={store.start} compact={true} />
          <span class="hist-op">Start</span>
        </div>
        {#each store.history.slice(0, -1) as step, idx (idx)}
          <span class="hist-tilde">∼</span>
          <div class="hist-step">
            <MatrixGrid matrix={step.matrix} compact={true} />
            <span class="hist-op">{formatOp(step.op)}</span>
          </div>
        {/each}
      </div>
    {/if}

    {#if store.mode === 'demo' && demoOp && demoDisplayMatrix && !store.done}
      <DemoPanel
        badge={`Step ${store.history.length + 1} · ${demoOp.kind.toUpperCase()}`}
        answer={formatOp(demoOp)}
        onReplay={clock.replay}
      >
        {#snippet pills()}
          <span class="phase-pill" class:active={phase === 'before'}>Before</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={phase === 'step'}>
            {demoOp.kind === 'swap' ? 'Swap' : `Col ${Math.min(beat, cols)}/${cols}`}
          </span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={phase === 'after'}>After</span>
        {/snippet}

        <div class="current-block">
          <span class="block-label">Before</span>
          <MatrixGrid
            matrix={current}
            labels={true}
            leading={currentAnalysis.leading}
            targetRow={phase === 'after' ? -1 : demoOp.i}
            sourceRow={phase === 'after' || demoOp.kind === 'scale' ? -1 : demoOp.j}
            compact={true}
          />
        </div>
        <span class="tilde">∼</span>
        <div class="current-block">
          <span class="block-label">{phase === 'after' ? 'After' : 'Transforming…'}</span>
          <MatrixGrid
            matrix={demoDisplayMatrix}
            labels={true}
            leading={analyze(demoDisplayMatrix).leading}
            targetRow={demoTargetRow}
            sourceRow={demoSourceRow}
            formulas={demoFormulas}
          />
        </div>

        {#snippet caption()}
          {#if phase === 'before'}
            Watch how the next step changes the matrix, then enter that operation below.
          {:else if phase === 'step'}
            {#if demoOp.kind === 'swap'}
              Exchanging R{demoOp.i + 1} ↔ R{demoOp.j + 1}…
            {:else if demoAfter}
              Updating R{demoOp.i + 1}, col {beat}:
              <code>{unsimplifiedCell(current, demoOp, demoOp.i, beat - 1)}</code> →
              <code>{formatFrac(demoAfter[demoOp.i][beat - 1])}</code>
            {/if}
          {:else}
            Result after the step. Enter the operation performed below!
          {/if}
        {/snippet}
      </DemoPanel>
    {:else}
      <div class="current-row">
        <div class="current-block">
          <span class="block-label">
            Round {store.round} ·
            {store.history.length === 0
              ? 'Starting matrix'
              : `Current (after ${formatOp(store.history.at(-1)!.op)})`}
          </span>
          <MatrixGrid
            matrix={current}
            labels={true}
            leading={currentAnalysis.leading}
            targetRow={draftOp && !store.done ? draftOp.i : -1}
            sourceRow={draftOp && !store.done && draftOp.kind !== 'scale' ? draftOp.j : -1}
          />
        </div>

        {#if previewMatrix && draftOp && !store.done}
          <span class="tilde">→</span>
          <div class="current-block preview">
            <span class="block-label">Preview: {formatOp(draftOp)}</span>
            <MatrixGrid
              matrix={previewMatrix}
              labels={true}
              targetRow={draftOp.i}
              sourceRow={draftOp.kind === 'swap' ? draftOp.j : -1}
              formulas={previewFormulas}
              compact={true}
            />
            {#if draftOp.kind !== 'swap'}
              <span class="computed-row">
                New R{draftOp.i + 1} = [ {previewMatrix[draftOp.i].map((x) => formatFrac(x)).join('  ')} ]
              </span>
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    {#if !store.done}
      <div class="controls-card">
        <div class="mode-tabs">
          <button
            type="button"
            class:active={draft.opKind === 'replace' && draft.inputMode === 'buttons'}
            onclick={() => useTemplate('replace')}
          >
            Replace
          </button>
          <button
            type="button"
            class:active={draft.opKind === 'scale' && draft.inputMode === 'buttons'}
            onclick={() => useTemplate('scale')}
          >
            Scale
          </button>
          <button
            type="button"
            class:active={draft.opKind === 'swap' && draft.inputMode === 'buttons'}
            onclick={() => useTemplate('swap')}
          >
            Swap
          </button>
          <button type="button" class:active={draft.inputMode === 'type'} onclick={() => (draft.inputMode = 'type')}>
            Type op
          </button>
        </div>

        {#if draft.inputMode === 'type'}
          <div class="type-row">
            <input
              type="text"
              class="op-input"
              bind:value={draft.typedOp}
              placeholder="e.g. R2 -> R2 - 2R1, R2 -> (1/2)R2, R1 <-> R3"
              onkeydown={(e) => {
                stopBubble(e);
                if (e.key === 'Enter' && draftOp) {
                  e.preventDefault();
                  applyDraft();
                }
              }}
            />
            <button type="button" class="primary" disabled={!draftOp} onclick={applyDraft}>
              {store.mode === 'demo' ? 'Check' : 'Apply'}
            </button>
          </div>
        {:else}
          <div class="builder-row">
            {#if draft.opKind === 'replace'}
              <select bind:value={draft.rowI} onkeydown={stopBubble} aria-label="Target row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
              <span>→ R{draft.rowI + 1} +</span>
              <input
                type="text"
                class="coef-input"
                bind:value={draft.coefText}
                aria-label="Multiplier"
                onkeydown={(e) => {
                  stopBubble(e);
                  if (e.key === 'Enter' && draftOp) {
                    e.preventDefault();
                    applyDraft();
                  }
                }}
              />
              <span>·</span>
              <select bind:value={draft.rowJ} onkeydown={stopBubble} aria-label="Source row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
            {:else if draft.opKind === 'scale'}
              <select bind:value={draft.rowI} onkeydown={stopBubble} aria-label="Target row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
              <span>→</span>
              <input
                type="text"
                class="coef-input"
                bind:value={draft.coefText}
                aria-label="Scale factor"
                onkeydown={(e) => {
                  stopBubble(e);
                  if (e.key === 'Enter' && draftOp) {
                    e.preventDefault();
                    applyDraft();
                  }
                }}
              />
              <span>· R{draft.rowI + 1}</span>
            {:else}
              <select bind:value={draft.rowI} onkeydown={stopBubble} aria-label="First row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
              <span>↔</span>
              <select bind:value={draft.rowJ} onkeydown={stopBubble} aria-label="Second row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
            {/if}
            <button type="button" class="primary" disabled={!draftOp} onclick={applyDraft}>
              {store.mode === 'demo' ? 'Check' : 'Apply'}
            </button>
          </div>
        {/if}

        {#if draftError}
          <p class="err">{draftError}</p>
        {/if}
      </div>
    {/if}

    <StepFooter historyLen={store.history.length} declareLabel={`It's in ${store.goal}`} nextLabel="Next matrix">
      {#snippet hint()}
        {#if gaussianHintOp}
          Suggested next step: <code>{formatOp(gaussianHintOp)}</code>
        {:else}
          It is already in {store.goal} — press <strong>It's in {store.goal}</strong>!
        {/if}
      {/snippet}
    </StepFooter>
  </div>
{/if}

<style>
  .history {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding-bottom: 0.65rem;
    border-bottom: 1px solid var(--border);
  }
  .hist-step {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
  }
  .hist-op {
    font: 0.7rem ui-monospace, monospace;
    color: var(--muted);
  }
  .hist-tilde {
    color: var(--muted);
    font: 1.1rem ui-monospace, monospace;
  }
  .computed-row {
    font: 0.82rem ui-monospace, monospace;
    color: var(--accent);
  }
  .coef-input {
    width: 4.5rem;
    text-align: center;
  }
</style>
