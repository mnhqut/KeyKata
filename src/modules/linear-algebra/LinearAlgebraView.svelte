<script lang="ts">
  import { loadSettings, type Settings } from '../../core/settings';
  import {
    analyze,
    applyOp,
    formatFrac,
    formatOp,
    MATRIX_SIZES,
    nextStep,
    opProblem,
    parseFrac,
    parseOp,
    unsimplifiedCell,
    type RowOp,
  } from './math';
  import MatrixGrid from './MatrixGrid.svelte';
  import type { LinearAlgebraState } from './model';
  import {
    applyPivot,
    formatPivot,
    nextSimplexPivot,
    parsePivot,
    pivotProblem,
    ratioTest,
    SIMPLEX_SIZES,
    type SimplexPivot,
  } from './simplex';
  import {
    declareDone,
    generateProblem,
    restartProblem,
    setGoal,
    setMode,
    setSimplexSize,
    setSize,
    setTopic,
    store,
    submitOp,
    submitPivot,
    toggleAnswer,
    toggleHint,
    undoStep,
  } from './store.svelte';
  import TableauGrid from './TableauGrid.svelte';

  let { demo }: { state: LinearAlgebraState; demo: boolean } = $props();

  // Shared Demo speed (synced in real time with KeyKata's top-bar Demo speed button).
  let demoSpeed = $state(loadSettings().speed);
  $effect(() => {
    const onSettings = (e: Event) => {
      const detail = (e as CustomEvent<Settings>).detail;
      if (detail?.speed) demoSpeed = detail.speed;
    };
    window.addEventListener('keykata:settings', onSettings);
    return () => window.removeEventListener('keykata:settings', onSettings);
  });

  // ─── Gaussian state & builder ──────────────────────────────────────────────
  let opKind = $state<'replace' | 'scale' | 'swap'>('replace');
  let rowI = $state(1);
  let rowJ = $state(0);
  let coefText = $state('-1');
  let typedOp = $state('');
  let inputMode = $state<'buttons' | 'type'>('buttons');

  const current = $derived(store.history.at(-1)?.matrix ?? store.start);
  const currentAnalysis = $derived(current ? analyze(current) : null);
  const rowCount = $derived(current ? current.length : store.size[0]);
  const cols = $derived(current?.[0]?.length ?? store.size[1]);

  $effect(() => {
    const maxRow = Math.max(0, rowCount - 1);
    if (rowI > maxRow) rowI = maxRow;
    if (rowJ > maxRow) rowJ = 0;
    if (opKind !== 'scale' && rowI === rowJ && rowCount > 1) {
      rowI = rowJ === 0 ? 1 : 0;
    }
  });

  const demoOp = $derived(
    store.topic === 'gaussian' && store.mode === 'demo' && current && !store.done
      ? nextStep(current, store.goal)
      : null,
  );
  const demoAfter = $derived(current && demoOp ? applyOp(current, demoOp) : null);

  // ─── Simplex state & builder ───────────────────────────────────────────────
  let simEnterCol = $state(0);
  let simLeaveRow = $state(0);
  let simTyped = $state('');
  let simInputMode = $state<'buttons' | 'type'>('buttons');

  const curTableau = $derived(store.simplexHistory.at(-1)?.tableau ?? store.simplexStart);
  const simVarCols = $derived(curTableau ? curTableau.vars + curTableau.constraints : 0);

  $effect(() => {
    if (!curTableau) return;
    if (simEnterCol >= simVarCols) simEnterCol = 0;
    if (simLeaveRow >= curTableau.constraints) simLeaveRow = 0;
  });

  const simDemoPivot = $derived(
    store.topic === 'simplex' && store.mode === 'demo' && curTableau && !store.done
      ? nextSimplexPivot(curTableau)
      : null,
  );
  const simDemoAfter = $derived(curTableau && simDemoPivot ? applyPivot(curTableau, simDemoPivot) : null);
  const simDemoRatios = $derived(curTableau && simDemoPivot ? ratioTest(curTableau, simDemoPivot.enterCol) : null);

  // ─── Unified single-pass Demo animation clock ──────────────────────────────
  const activeDemoKey = $derived.by(() => {
    if (store.mode !== 'demo' || store.done) return '';
    if (store.topic === 'gaussian' && demoOp && current) {
      return `g:${store.round}:${store.history.length}:${formatOp(demoOp, false)}`;
    }
    if (store.topic === 'simplex' && simDemoPivot && curTableau) {
      return `s:${store.round}:${store.simplexHistory.length}:${simDemoPivot.enterCol}:${simDemoPivot.leaveRow}`;
    }
    return '';
  });

  let beat = $state(0);
  let replayTick = $state(0);
  let quickStart = false;

  // Gaussian: 0=before, 1..cols=col-by-col (swap: 1=swap), last=after
  // Simplex:  0=enter col, 1=ratio test & pivot cell, 2=pivoted tableau
  const lastBeat = $derived(
    store.topic === 'simplex' ? 2 : demoOp?.kind === 'swap' ? 2 : cols + 1,
  );
  const phase = $derived(beat === 0 ? 'before' : beat >= lastBeat ? 'after' : 'step');

  $effect(() => {
    if (demo || store.mode !== 'demo' || !activeDemoKey) return;
    void activeDemoKey;
    void replayTick;
    beat = 0;
  });

  $effect(() => {
    if (demo || store.mode !== 'demo' || !activeDemoKey) return;
    if (beat >= lastBeat) return;
    const isQuick = beat === 0 && quickStart;
    if (isQuick) quickStart = false;
    const baseMs = isQuick ? 250 : beat === 0 ? 1500 : 1300;
    const delay = Math.round(baseMs / demoSpeed);
    const timer = setTimeout(() => {
      beat = beat + 1;
    }, delay);
    return () => clearTimeout(timer);
  });

  function replayDemo(e: MouseEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).blur();
    quickStart = true;
    replayTick++;
  }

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
  const draftOp = $derived.by((): RowOp | null => {
    if (!current) return null;
    if (inputMode === 'type') return parseOp(typedOp, rowCount);
    if (opKind === 'swap') {
      const op: RowOp = { kind: 'swap', i: rowI, j: rowJ };
      return opProblem(op, rowCount) === null ? op : null;
    }
    const c = parseFrac(coefText);
    if (!c) return null;
    const op: RowOp =
      opKind === 'scale' ? { kind: 'scale', i: rowI, c } : { kind: 'replace', i: rowI, j: rowJ, c };
    return opProblem(op, rowCount) === null ? op : null;
  });

  const draftError = $derived.by((): string | null => {
    if (!current) return null;
    if (inputMode === 'type') {
      if (!typedOp.trim()) return null;
      return draftOp ? null : 'Could not parse — try R2 -> R2 - 2R1, R2 -> (1/2)R2, or R1 <-> R3.';
    }
    if (opKind !== 'swap' && !parseFrac(coefText)) return 'Enter a number or fraction (e.g. -2, 1/3).';
    if (opKind === 'swap') return opProblem({ kind: 'swap', i: rowI, j: rowJ }, rowCount);
    const c = parseFrac(coefText)!;
    return opProblem(
      opKind === 'scale' ? { kind: 'scale', i: rowI, c } : { kind: 'replace', i: rowI, j: rowJ, c },
      rowCount,
    );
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
    store.topic === 'gaussian' && store.mode === 'practice' && current ? nextStep(current, store.goal) : null,
  );

  // ─── Simplex drafted pivot ─────────────────────────────────────────────────
  const draftPivot = $derived.by((): SimplexPivot | null => {
    if (!curTableau) return null;
    if (simInputMode === 'type') return parsePivot(simTyped, curTableau);
    const p: SimplexPivot = { enterCol: simEnterCol, leaveRow: simLeaveRow };
    return pivotProblem(curTableau, p) === null ? p : null;
  });

  const draftPivotError = $derived.by((): string | null => {
    if (!curTableau) return null;
    if (simInputMode === 'type') {
      if (!simTyped.trim()) return null;
      return draftPivot ? null : 'Could not parse — try e.g. x1, R2 or x1 -> s2.';
    }
    return pivotProblem(curTableau, { enterCol: simEnterCol, leaveRow: simLeaveRow });
  });

  const simPreviewRatios = $derived(
    store.mode === 'practice' && curTableau
      ? ratioTest(curTableau, draftPivot ? draftPivot.enterCol : simEnterCol)
      : null,
  );
  const simPreviewTableau = $derived(
    store.mode === 'practice' && curTableau && draftPivot ? applyPivot(curTableau, draftPivot) : null,
  );
  const simplexHintPivot = $derived(
    store.topic === 'simplex' && store.mode === 'practice' && curTableau ? nextSimplexPivot(curTableau) : null,
  );

  function applyDraftGaussian() {
    if (!draftOp || store.done) return;
    const ok = submitOp(draftOp);
    if (ok && inputMode === 'type') typedOp = '';
  }

  function applyDraftSimplex() {
    if (!draftPivot || store.done) return;
    const ok = submitPivot(draftPivot);
    if (ok && simInputMode === 'type') simTyped = '';
  }

  function useTemplate(kind: 'replace' | 'scale' | 'swap') {
    opKind = kind;
    inputMode = 'buttons';
    if (kind !== 'scale' && rowI === rowJ && rowCount > 1) {
      rowI = rowJ === 0 ? 1 : 0;
    }
  }

  function stopBubble(e: Event) {
    e.stopPropagation();
  }

  const hasBoard = $derived(store.topic === 'gaussian' ? !!store.start : !!store.simplexStart);
  const historyLen = $derived(
    store.topic === 'gaussian' ? store.history.length : store.simplexHistory.length,
  );
</script>

{#if demo}
  <div class="header-bar">
    <div class="control-group">
      <span class="label">Topic</span>
      <button type="button" class:active={store.topic === 'gaussian'} onclick={() => setTopic('gaussian')}>
        Gaussian
      </button>
      <button type="button" class:active={store.topic === 'simplex'} onclick={() => setTopic('simplex')}>
        Simplex
      </button>
    </div>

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
  <div class="empty-state">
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
{:else if store.topic === 'gaussian' && current && currentAnalysis}
  <!-- ══════════════ GAUSSIAN ELIMINATION WORKSPACE ══════════════ -->
  <div class="workspace">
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
      <div class="demo-panel">
        <div class="meta">
          <span class="badge">Step {store.history.length + 1} · {demoOp.kind.toUpperCase()}</span>
          <span class="phase-pill" class:active={phase === 'before'}>Before</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={phase === 'step'}>
            {demoOp.kind === 'swap' ? 'Swap' : `Col ${Math.min(beat, cols)}/${cols}`}
          </span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={phase === 'after'}>After</span>
          <button class="replay-btn" type="button" onclick={replayDemo}>↻ Replay</button>
          <button class="replay-btn" type="button" onclick={toggleAnswer}>
            {store.showAnswer ? 'Hide answer' : 'Show answer'}
          </button>
        </div>

        <div class="current-row">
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
        </div>

        <p class="caption">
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
        </p>

        <div class="answer-bar" class:blurred={!store.showAnswer}>
          <code>{formatOp(demoOp)}</code>
        </div>
      </div>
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
            class:active={opKind === 'replace' && inputMode === 'buttons'}
            onclick={() => useTemplate('replace')}
          >
            Replace
          </button>
          <button
            type="button"
            class:active={opKind === 'scale' && inputMode === 'buttons'}
            onclick={() => useTemplate('scale')}
          >
            Scale
          </button>
          <button
            type="button"
            class:active={opKind === 'swap' && inputMode === 'buttons'}
            onclick={() => useTemplate('swap')}
          >
            Swap
          </button>
          <button type="button" class:active={inputMode === 'type'} onclick={() => (inputMode = 'type')}>
            Type op
          </button>
        </div>

        {#if inputMode === 'type'}
          <div class="type-row">
            <input
              type="text"
              class="op-input"
              bind:value={typedOp}
              placeholder="e.g. R2 -> R2 - 2R1, R2 -> (1/2)R2, R1 <-> R3"
              onkeydown={(e) => {
                stopBubble(e);
                if (e.key === 'Enter' && draftOp) {
                  e.preventDefault();
                  applyDraftGaussian();
                }
              }}
            />
            <button type="button" class="primary" disabled={!draftOp} onclick={applyDraftGaussian}>
              {store.mode === 'demo' ? 'Check' : 'Apply'}
            </button>
          </div>
        {:else}
          <div class="builder-row">
            {#if opKind === 'replace'}
              <select bind:value={rowI} onkeydown={stopBubble} aria-label="Target row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
              <span>→ R{rowI + 1} +</span>
              <input
                type="text"
                class="coef-input"
                bind:value={coefText}
                aria-label="Multiplier"
                onkeydown={(e) => {
                  stopBubble(e);
                  if (e.key === 'Enter' && draftOp) {
                    e.preventDefault();
                    applyDraftGaussian();
                  }
                }}
              />
              <span>·</span>
              <select bind:value={rowJ} onkeydown={stopBubble} aria-label="Source row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
            {:else if opKind === 'scale'}
              <select bind:value={rowI} onkeydown={stopBubble} aria-label="Target row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
              <span>→</span>
              <input
                type="text"
                class="coef-input"
                bind:value={coefText}
                aria-label="Scale factor"
                onkeydown={(e) => {
                  stopBubble(e);
                  if (e.key === 'Enter' && draftOp) {
                    e.preventDefault();
                    applyDraftGaussian();
                  }
                }}
              />
              <span>· R{rowI + 1}</span>
            {:else}
              <select bind:value={rowI} onkeydown={stopBubble} aria-label="First row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
              <span>↔</span>
              <select bind:value={rowJ} onkeydown={stopBubble} aria-label="Second row">
                {#each current as _, r (r)}<option value={r}>R{r + 1}</option>{/each}
              </select>
            {/if}
            <button type="button" class="primary" disabled={!draftOp} onclick={applyDraftGaussian}>
              {store.mode === 'demo' ? 'Check' : 'Apply'}
            </button>
          </div>
        {/if}

        {#if draftError}
          <p class="err">{draftError}</p>
        {/if}
      </div>
    {/if}

    <div class="actions">
      <button type="button" onclick={undoStep} disabled={historyLen === 0}>Undo</button>
      <button type="button" onclick={restartProblem} disabled={historyLen === 0}>Restart</button>
      {#if !store.done && store.mode === 'practice'}
        <button type="button" onclick={toggleHint}>
          Hint{store.hintsUsed ? ` (${store.hintsUsed})` : ''}
        </button>
        <button type="button" class="declare-btn" onclick={declareDone}>
          It's in {store.goal}
        </button>
      {:else if store.done}
        <button type="button" class="primary" onclick={generateProblem}>Next matrix</button>
      {/if}
    </div>

    {#if store.mode === 'practice' && store.showHint && gaussianHintOp}
      <p class="hint-box">Suggested next step: <code>{formatOp(gaussianHintOp)}</code></p>
    {:else if store.mode === 'practice' && store.showHint && !gaussianHintOp}
      <p class="hint-box">
        It is already in {store.goal} — press <strong>It's in {store.goal}</strong>!
      </p>
    {/if}

    {#if store.statusMsg}
      <p
        class="status"
        class:ok={store.statusMsg.kind === 'ok'}
        class:wrong={store.statusMsg.kind === 'wrong'}
      >
        {store.statusMsg.text}
      </p>
    {/if}
  </div>
{:else if store.topic === 'simplex' && curTableau}
  <!-- ══════════════ SIMPLEX METHOD (LP) WORKSPACE ══════════════ -->
  <div class="workspace">
    <div class="lp-summary">
      <span class="lp-obj">{curTableau.problem.objective}</span>
      <span class="lp-st">s.t. {curTableau.problem.constraints.join(', ')}, x ≥ 0</span>
    </div>

    {#if store.mode === 'demo' && simDemoPivot && simDemoAfter && !store.done}
      <div class="demo-panel">
        <div class="meta">
          <span class="badge">Pivot {store.simplexHistory.length + 1}</span>
          <span class="phase-pill" class:active={beat === 0}>1. Enter col</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat === 1}>2. Ratio test</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat >= 2}>3. Pivoted</span>
          <button class="replay-btn" type="button" onclick={replayDemo}>↻ Replay</button>
          <button class="replay-btn" type="button" onclick={toggleAnswer}>
            {store.showAnswer ? 'Hide answer' : 'Show answer'}
          </button>
        </div>

        <div class="current-row">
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
        </div>

        <p class="caption">
          {#if beat === 0}
            Pick the most negative entry in the Z-row as the entering column.
          {:else if beat === 1}
            Compute RHS / column for positive entries — smallest ratio picks the leaving row (circled pivot).
          {:else}
            Pivot applied! Enter the entering variable and leaving row below.
          {/if}
        </p>

        <div class="answer-bar" class:blurred={!store.showAnswer}>
          <code>{formatPivot(curTableau, simDemoPivot)}</code>
        </div>
      </div>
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
            enterCol={!store.done ? (draftPivot ? draftPivot.enterCol : simEnterCol) : -1}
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
            class:active={simInputMode === 'buttons'}
            onclick={() => (simInputMode = 'buttons')}
          >
            Select pivot
          </button>
          <button
            type="button"
            class:active={simInputMode === 'type'}
            onclick={() => (simInputMode = 'type')}
          >
            Type pivot
          </button>
        </div>

        {#if simInputMode === 'type'}
          <div class="type-row">
            <input
              type="text"
              class="op-input"
              bind:value={simTyped}
              placeholder="e.g. x1, R2  or  x1 -> s2"
              onkeydown={(e) => {
                stopBubble(e);
                if (e.key === 'Enter' && draftPivot) {
                  e.preventDefault();
                  applyDraftSimplex();
                }
              }}
            />
            <button type="button" class="primary" disabled={!draftPivot} onclick={applyDraftSimplex}>
              {store.mode === 'demo' ? 'Check' : 'Pivot'}
            </button>
          </div>
        {:else}
          <div class="builder-row">
            <span>Enter</span>
            <select bind:value={simEnterCol} onkeydown={stopBubble} aria-label="Entering variable">
              {#each curTableau.colNames.slice(0, simVarCols) as name, c (c)}
                <option value={c}>{name}</option>
              {/each}
            </select>
            <span>, leave</span>
            <select bind:value={simLeaveRow} onkeydown={stopBubble} aria-label="Leaving row">
              {#each curTableau.basis as bCol, r (r)}
                <option value={r}>{curTableau.colNames[bCol]} (R{r + 1})</option>
              {/each}
            </select>
            <button type="button" class="primary" disabled={!draftPivot} onclick={applyDraftSimplex}>
              {store.mode === 'demo' ? 'Check' : 'Pivot'}
            </button>
          </div>
        {/if}

        {#if draftPivotError}
          <p class="err">{draftPivotError}</p>
        {/if}
      </div>
    {/if}

    <div class="actions">
      <button type="button" onclick={undoStep} disabled={historyLen === 0}>Undo</button>
      <button type="button" onclick={restartProblem} disabled={historyLen === 0}>Restart</button>
      {#if !store.done && store.mode === 'practice'}
        <button type="button" onclick={toggleHint}>
          Hint{store.hintsUsed ? ` (${store.hintsUsed})` : ''}
        </button>
        <button type="button" class="declare-btn" onclick={declareDone}>It's Optimal</button>
      {:else if store.done}
        <button type="button" class="primary" onclick={generateProblem}>Next LP</button>
      {/if}
    </div>

    {#if store.mode === 'practice' && store.showHint && simplexHintPivot}
      <p class="hint-box">Suggested next pivot: <code>{formatPivot(curTableau, simplexHintPivot)}</code></p>
    {:else if store.mode === 'practice' && store.showHint && !simplexHintPivot}
      <p class="hint-box">It is already optimal — press <strong>It's Optimal</strong>!</p>
    {/if}

    {#if store.statusMsg}
      <p
        class="status"
        class:ok={store.statusMsg.kind === 'ok'}
        class:wrong={store.statusMsg.kind === 'wrong'}
      >
        {store.statusMsg.text}
      </p>
    {/if}
  </div>
{/if}

<style>
  .header-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
    width: 100%;
  }
  .control-group {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-wrap: wrap;
  }
  .control-group button {
    font-size: 0.82rem;
    padding: 0.24rem 0.58rem;
    color: var(--fg);
    border-color: #4b5563;
    background: #181c24;
  }
  .control-group button:hover {
    border-color: #9ca3af;
  }
  .control-group button.active {
    border-color: var(--accent);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    font-weight: 600;
  }
  .generate-btn {
    border-color: var(--accent);
    color: #0b111a;
    background: var(--accent);
    font-weight: 700;
    padding: 0.3rem 0.9rem;
  }
  .generate-btn:hover {
    filter: brightness(1.08);
  }
  .label {
    color: var(--muted);
    font-size: 0.78rem;
    margin-right: 0.1rem;
  }
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.7rem;
    padding: 1rem 0;
    text-align: center;
    color: var(--muted);
  }
  .empty-state p {
    margin: 0;
  }
  .empty-state strong {
    color: var(--fg);
  }
  .empty-state .sub {
    font-size: 0.88rem;
    max-width: 34rem;
  }
  .workspace {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
  }
  .lp-summary {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: center;
    gap: 0.65rem;
    padding: 0.45rem 0.75rem;
    border-radius: 6px;
    background: color-mix(in srgb, #14171c 75%, transparent);
    border: 1px solid #262a33;
    font: 0.88rem ui-monospace, monospace;
  }
  .lp-obj {
    color: var(--accent);
    font-weight: 600;
  }
  .lp-st {
    color: var(--muted);
  }
  .history {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding-bottom: 0.65rem;
    border-bottom: 1px solid #262a33;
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
  .demo-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.85rem;
  }
  .meta {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.45rem;
    font-size: 0.8rem;
  }
  .badge {
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: 600;
    color: var(--accent);
    margin-right: 0.2rem;
  }
  .phase-pill {
    padding: 0.12rem 0.45rem;
    border-radius: 999px;
    color: var(--muted);
    border: 1px solid transparent;
    font-variant-numeric: tabular-nums;
  }
  .phase-pill.active {
    color: var(--accent);
    border-color: color-mix(in srgb, var(--accent) 55%, transparent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
  }
  .arrow-sep {
    color: var(--muted);
  }
  .replay-btn {
    font-size: 0.78rem;
    padding: 0.16rem 0.55rem;
  }
  .caption {
    margin: 0;
    color: var(--muted);
    font-size: 0.84rem;
    text-align: center;
    min-height: 1.3em;
  }
  .caption code {
    color: var(--accent);
    font-family: ui-monospace, monospace;
  }
  .answer-bar {
    font: 1rem ui-monospace, monospace;
    color: var(--accent);
    padding: 0.2rem 0.7rem;
    border-radius: 6px;
    background: color-mix(in srgb, var(--accent) 10%, transparent);
    transition: filter 0.15s ease;
  }
  .answer-bar.blurred {
    filter: blur(8px);
    user-select: none;
  }
  .current-row {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 1rem;
  }
  .current-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
  }
  .block-label {
    font-size: 0.78rem;
    color: var(--muted);
  }
  .computed-row {
    font: 0.82rem ui-monospace, monospace;
    color: var(--accent);
  }
  .tilde {
    font: 1.4rem ui-monospace, monospace;
    color: var(--muted);
  }
  .controls-card {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding: 0.75rem;
    border: 1px solid #2a2e36;
    border-radius: 8px;
    background: color-mix(in srgb, #14171c 75%, transparent);
  }
  .mode-tabs {
    display: flex;
    gap: 0.35rem;
    flex-wrap: wrap;
  }
  .mode-tabs button {
    font-size: 0.8rem;
    padding: 0.25rem 0.6rem;
  }
  .mode-tabs button.active {
    border-color: var(--accent);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, transparent);
  }
  .builder-row,
  .type-row {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    flex-wrap: wrap;
    font: 0.95rem ui-monospace, monospace;
  }
  select,
  .coef-input,
  .op-input {
    font: 0.92rem ui-monospace, monospace;
    background: #101216;
    color: inherit;
    border: 1px solid #383d48;
    border-radius: 5px;
    padding: 0.3rem 0.45rem;
  }
  .coef-input {
    width: 4.5rem;
    text-align: center;
  }
  .op-input {
    flex: 1;
    min-width: 14rem;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    justify-content: center;
  }
  button.primary {
    border-color: var(--accent);
    color: var(--accent);
    font-weight: 600;
  }
  button.declare-btn {
    margin-left: auto;
    border-color: #fbbf24;
    color: #fbbf24;
    font-weight: 600;
  }
  .err {
    margin: 0;
    color: var(--wrong);
    font-size: 0.82rem;
  }
  .hint-box {
    margin: 0;
    text-align: center;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .status {
    margin: 0;
    text-align: center;
    font-size: 0.92rem;
    font-weight: 600;
  }
  .status.ok {
    color: var(--accent);
  }
  .status.wrong {
    color: var(--wrong);
  }
</style>
