<script lang="ts">
  import { caseMoves, PLL_CASES, type PllCase } from './catalog';
  import Cube3D from './Cube3D.svelte';
  import {
    applyMove,
    formatAlg,
    formatMove,
    parseAlg,
    type CubeMove,
    type CubeState,
    type Face,
  } from './engine';
  import type { CubeModuleState } from './model';
  import {
    casesForTopic,
    checkCubeSolved,
    commitCubeMove,
    cubeStore,
    generateCubeCase,
    nextExpectedMoveHint,
    restartCubeCase,
    setCubeMode,
    setCubeTopic,
    submitPllGuess,
    toggleCubeAnswer,
    toggleCubeHint,
    toggleShow2d,
    undoCubeMove,
  } from './store.svelte';
  import TopLayerSvg from './TopLayerSvg.svelte';
  import { syncedDemoSpeed } from '../../ui/workspace/demoSpeed.svelte';
  import '../../ui/workspace/workbench.css';

  let { state: viewState, demo }: { state: CubeModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== cubeStore.topic) {
      setCubeTopic(viewState.topic);
    }
  });

  const demoSpeed = syncedDemoSpeed();

  const userCube = $derived(cubeStore.stack.at(-1) ?? null);
  const activeCase = $derived(cubeStore.activeCase);
  const topicCases = $derived(casesForTopic(cubeStore.topic));

  // ─── Smooth 3D face-turn animation queue (for both Demo playback & user moves) ─
  let animCube = $state.raw<CubeState | null>(null);
  let turningMove = $state<CubeMove | null>(null);
  let turnActive = $state(false);
  let demoPlaying = $state(false);
  let demoMoveIdx = $state(-1);
  let animToken = 0;

  let typedAlg = $state('');
  let pllGuess = $state('');
  let selectedCaseId = $state('');

  const turnDurationMs = $derived(Math.round(320 / demoSpeed.current));

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  /** Animates a single move on the 3D cube, then commits it to the user's cube state. */
  async function animateUserMove(move: CubeMove) {
    if (!userCube || cubeStore.done || demoPlaying || turningMove) return;
    const myToken = ++animToken;
    const base = userCube;
    animCube = base;
    turningMove = move;
    turnActive = false;
    await sleep(18);
    if (myToken !== animToken) return;
    turnActive = true;
    await sleep(turnDurationMs + 20);
    if (myToken !== animToken) return;
    turningMove = null;
    turnActive = false;
    animCube = null;
    commitCubeMove(move);
  }

  /** Animates a sequence of user-typed moves smoothly one by one. */
  async function animateUserAlg(moves: CubeMove[]) {
    if (!userCube || cubeStore.done || demoPlaying || turningMove) return;
    for (const mv of moves) {
      if (cubeStore.done) break;
      await animateUserMove(mv);
    }
  }

  /** Plays the active case's solution once on the 3D cube (single-pass, replayable). */
  async function playDemoOnce() {
    if (!activeCase || !cubeStore.stack[0]) return;
    const myToken = ++animToken;
    const moves = caseMoves(activeCase);
    let cur = cubeStore.stack[0];
    demoPlaying = true;
    animCube = cur;
    demoMoveIdx = -1;
    turningMove = null;
    turnActive = false;

    await sleep(Math.round(450 / demoSpeed.current));
    if (myToken !== animToken) return;

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      demoMoveIdx = i;
      turningMove = mv;
      turnActive = false;
      await sleep(20);
      if (myToken !== animToken) return;
      turnActive = true;
      await sleep(Math.round(380 / demoSpeed.current));
      if (myToken !== animToken) return;
      cur = applyMove(cur, mv);
      animCube = cur;
      turningMove = null;
      turnActive = false;
      await sleep(Math.round(240 / demoSpeed.current));
      if (myToken !== animToken) return;
    }

    // Hold briefly on solved result, then return control to user's cube state.
    await sleep(Math.round(900 / demoSpeed.current));
    if (myToken !== animToken) return;
    demoPlaying = false;
    demoMoveIdx = -1;
    animCube = null;
  }

  // Auto-play demo once when a new case is generated in Demo mode (except 2-Sided PLL where user can click Play).
  $effect(() => {
    if (demo || !activeCase || cubeStore.mode !== 'demo') return;
    void cubeStore.round;
    if (cubeStore.topic !== 'pll') {
      void playDemoOnce();
    }
    return () => {
      animToken++;
      demoPlaying = false;
      turningMove = null;
      turnActive = false;
      animCube = null;
    };
  });

  // Map move index -> chunk index for highlighting the active trigger chunk during Demo playback.
  const chunkRanges = $derived.by(() => {
    if (!activeCase) return [] as { text: string; start: number; end: number }[];
    let cursor = 0;
    return activeCase.chunks.map((text) => {
      const len = (parseAlg(text) ?? []).length;
      const range = { text, start: cursor, end: cursor + len - 1 };
      cursor += len;
      return range;
    });
  });

  const shownCube = $derived(animCube ?? userCube);

  const MOVE_BUTTONS: { label: string; move: CubeMove }[] = (
    ['R', 'U', 'F', 'L', 'D', 'B'] as Face[]
  ).flatMap((face) => [
    { label: face, move: { face, turn: 1 } },
    { label: `${face}'`, move: { face, turn: 3 } },
    { label: `${face}2`, move: { face, turn: 2 } },
  ]);

  function submitTypedAlg() {
    const parsed = parseAlg(typedAlg);
    if (!parsed || parsed.length === 0) {
      cubeStore.statusMsg = {
        kind: 'wrong',
        text: `Could not parse "${typedAlg}" — use WCA notation like R U R' U' or F2.`,
      };
      return;
    }
    typedAlg = '';
    void animateUserAlg(parsed);
  }

  function submitPllTyped() {
    if (submitPllGuess(pllGuess)) pllGuess = '';
  }

  function stopBubble(e: Event) {
    e.stopPropagation();
  }

  const topicTitle = $derived(
    cubeStore.topic === 'basics'
      ? 'Basic Solve'
      : cubeStore.topic === 'triggers'
        ? 'Chunked Triggers'
        : cubeStore.topic === 'f2l'
          ? 'Intuitive F2L Pair Insertion'
          : '2-Sided PLL Recognition',
  );
</script>

{#if demo}
  <div class="wb header-bar">
    <div class="control-group">
      <span class="label">Mode</span>
      <button type="button" class:active={cubeStore.mode === 'demo'} onclick={() => setCubeMode('demo')}>
        Demo
      </button>
      <button type="button" class:active={cubeStore.mode === 'practice'} onclick={() => setCubeMode('practice')}>
        Practice
      </button>
    </div>

    <div class="control-group">
      <span class="label">Case</span>
      <select
        class="case-select"
        bind:value={selectedCaseId}
        onkeydown={stopBubble}
        aria-label="Choose cube case"
      >
        <option value="">Random</option>
        {#each topicCases as c (c.id)}
          <option value={c.id}>{c.name}</option>
        {/each}
      </select>
      <button type="button" class:active={cubeStore.show2d} onclick={toggleShow2d} title="Toggle 2D top-down Last Layer badge">
        2D LL
      </button>
    </div>

    <div class="control-group">
      <button
        type="button"
        class="generate-btn"
        onclick={() => generateCubeCase(selectedCaseId || undefined)}
      >
        {activeCase ? 'New case' : 'Generate'}
      </button>
    </div>
  </div>
{:else if !activeCase || !shownCube}
  <div class="wb empty-state">
    <p>
      <strong>{topicTitle}</strong> ·
      <strong>{cubeStore.mode === 'demo' ? 'Demo mode' : 'Practice mode'}</strong>
    </p>
    <p class="sub">
      {#if cubeStore.topic === 'basics'}
        Practice short 2–6 move beginner solves on a live 3D cube (Yellow on Top, White on Bottom, Green Front).
      {:else if cubeStore.topic === 'triggers'}
        Watch speedcubing algorithms animated trigger-by-trigger (e.g. <code>(R U R' U')</code>) and reproduce them.
      {:else if cubeStore.topic === 'f2l'}
        Insert the Front-Right (White-Green-Red) F2L pair cleanly while preserving the cross and other slots.
      {:else}
        Recognize the PLL case from <strong>only Front + Right + Top</strong> at a random AUF angle — no peeking at the back!
      {/if}
    </p>
    <p class="sub">Press <strong>Generate</strong> above to start.</p>
  </div>
{:else}
  <div class="wb workspace">
    <!-- Case title + Demo controls -->
    <div class="meta">
      {#if cubeStore.topic !== 'pll' || cubeStore.mode === 'demo' || cubeStore.done}
        <span class="badge">{activeCase.name}</span>
      {:else}
        <span class="badge">Identify the PLL (2-Sided)</span>
      {/if}
      {#if cubeStore.streak > 1}
        <span class="streak">🔥 {cubeStore.streak}</span>
      {/if}
      {#if cubeStore.mode === 'demo'}
        <button class="replay-btn" type="button" disabled={demoPlaying} onclick={() => void playDemoOnce()}>
          {demoPlaying ? 'Playing…' : '↻ Replay'}
        </button>
        <button class="replay-btn" type="button" onclick={toggleCubeAnswer}>
          {cubeStore.showAnswer ? 'Hide alg' : 'Show alg'}
        </button>
      {/if}
    </div>

    <!-- 3D Cube + Optional 2D Top-Down Last-Layer SVG -->
    <div class="visual-row">
      <div class="cube-col">
        <Cube3D
          cube={shownCube}
          {turningMove}
          {turnActive}
          {turnDurationMs}
          lockCamera={cubeStore.topic === 'pll' && !cubeStore.done}
        />
      </div>
      {#if cubeStore.show2d}
        <div class="ll-col">
          <span class="ll-label">{cubeStore.topic === 'pll' ? '2-Sided LL' : 'Top Layer (U)'}</span>
          <TopLayerSvg cube={shownCube} twoSided={cubeStore.topic === 'pll'} />
        </div>
      {/if}
    </div>

    <!-- Chunked Trigger Display (Demo mode or after solving) -->
    {#if cubeStore.mode === 'demo' || cubeStore.done}
      <div class="chunks-bar" class:blurred={cubeStore.mode === 'demo' && !cubeStore.showAnswer && !cubeStore.done}>
        {#each chunkRanges as ch, idx (idx)}
          <span
            class="chunk-pill"
            class:active={demoPlaying && demoMoveIdx >= ch.start && demoMoveIdx <= ch.end}
          >
            ({ch.text})
          </span>
        {/each}
      </div>
      <p class="cue">{activeCase.cue}</p>
    {/if}

    <!-- Controls: 2-Sided PLL recognition vs Live Move Execution -->
    {#if cubeStore.topic === 'pll' && !cubeStore.done}
      <div class="controls-card">
        <div class="pll-grid">
          {#each PLL_CASES as p (p.id)}
            <button type="button" class="pll-btn" onclick={() => submitPllGuess(p.code)}>
              {p.code}
            </button>
          {/each}
        </div>
        <div class="type-row">
          <input
            type="text"
            class="op-input"
            bind:value={pllGuess}
            placeholder="Or type PLL name (e.g. T, Ua, Jb, H, Y) + Enter"
            onkeydown={(e) => {
              stopBubble(e);
              if (e.key === 'Enter') {
                e.preventDefault();
                submitPllTyped();
              }
            }}
          />
          <button type="button" class="primary" disabled={!pllGuess.trim()} onclick={submitPllTyped}>
            Check
          </button>
        </div>
      </div>
    {:else if !cubeStore.done}
      <div class="controls-card">
        <div class="move-pad">
          {#each MOVE_BUTTONS as b (b.label)}
            <button
              type="button"
              class="move-btn"
              disabled={demoPlaying || !!turningMove}
              onclick={() => void animateUserMove(b.move)}
            >
              {b.label}
            </button>
          {/each}
        </div>
        <div class="type-row">
          <input
            type="text"
            class="op-input"
            bind:value={typedAlg}
            placeholder="Type moves (e.g. R U R' U') and press Enter"
            onkeydown={(e) => {
              stopBubble(e);
              if (e.key === 'Enter') {
                e.preventDefault();
                submitTypedAlg();
              }
            }}
          />
          <button
            type="button"
            class="primary"
            disabled={!typedAlg.trim() || demoPlaying || !!turningMove}
            onclick={submitTypedAlg}
          >
            Run
          </button>
        </div>
        {#if cubeStore.moveLog.length > 0}
          <p class="log">Your moves ({cubeStore.moveLog.length}): <code>{formatAlg(cubeStore.moveLog)}</code></p>
        {/if}
      </div>
    {/if}

    <!-- Bottom Action Bar -->
    <div class="actions">
      {#if cubeStore.topic !== 'pll'}
        <button type="button" onclick={undoCubeMove} disabled={cubeStore.moveLog.length === 0 || demoPlaying}>
          Undo
        </button>
        <button type="button" onclick={restartCubeCase} disabled={cubeStore.moveLog.length === 0 || demoPlaying}>
          Restart
        </button>
      {/if}
      {#if !cubeStore.done && cubeStore.mode === 'practice'}
        <button type="button" onclick={toggleCubeHint}>Hint</button>
        {#if cubeStore.topic !== 'pll'}
          <button type="button" class="declare-btn" onclick={checkCubeSolved}>
            {cubeStore.topic === 'f2l' ? 'F2L Inserted' : 'Cube Solved'}
          </button>
        {/if}
      {:else if cubeStore.done}
        <button type="button" class="primary" onclick={() => generateCubeCase(selectedCaseId || undefined)}>
          Next case
        </button>
      {/if}
    </div>

    {#if cubeStore.mode === 'practice' && cubeStore.showHint}
      <p class="hint-box">
        {#if cubeStore.topic === 'pll'}
          Cue: {(activeCase as PllCase).cue}
        {:else}
          Next move: <code>{nextExpectedMoveHint() ?? 'Check solved!'}</code> · {activeCase.cue}
        {/if}
      </p>
    {/if}

    {#if cubeStore.statusMsg}
      <p
        class="status"
        class:ok={cubeStore.statusMsg.kind === 'ok'}
        class:wrong={cubeStore.statusMsg.kind === 'wrong'}
      >
        {cubeStore.statusMsg.text}
      </p>
    {/if}
  </div>
{/if}

<style>
  .case-select {
    font: 0.82rem system-ui, sans-serif;
    background: var(--panel);
    color: var(--fg);
    border: 1px solid var(--border-strong);
    border-radius: 5px;
    padding: 0.24rem 0.45rem;
    max-width: 13rem;
  }
  .workspace {
    align-items: center;
  }
  .badge {
    text-transform: none;
    letter-spacing: normal;
    font-weight: 700;
    margin-right: 0;
  }
  .streak {
    font-size: 0.82rem;
    color: var(--warn);
    font-weight: 600;
  }
  .visual-row {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 1.5rem;
  }
  .cube-col,
  .ll-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
  }
  .ll-label {
    font-size: 0.75rem;
    color: var(--muted);
  }
  .chunks-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.45rem;
    transition: filter 0.15s ease;
  }
  .chunks-bar.blurred {
    filter: blur(8px);
    user-select: none;
  }
  .chunk-pill {
    font: 0.95rem ui-monospace, monospace;
    padding: 0.22rem 0.6rem;
    border-radius: 6px;
    border: 1px solid var(--border-strong);
    background: var(--panel-alt);
    color: var(--fg);
    transition: border-color 0.15s, background 0.15s, color 0.15s;
  }
  .chunk-pill.active {
    border-color: var(--warn);
    color: var(--warn);
    background: color-mix(in srgb, var(--warn) 16%, transparent);
    font-weight: 700;
  }
  .cue {
    margin: 0;
    color: var(--muted);
    font-size: 0.84rem;
    text-align: center;
    max-width: 36rem;
  }
  .controls-card {
    width: 100%;
    box-sizing: border-box;
  }
  .move-pad {
    display: grid;
    grid-template-columns: repeat(9, minmax(0, 1fr));
    gap: 0.32rem;
  }
  @media (max-width: 600px) {
    .move-pad {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }
  .move-btn {
    font: 600 0.84rem ui-monospace, monospace;
    padding: 0.32rem 0.2rem;
    border-color: var(--border-strong);
    background: var(--panel);
  }
  .move-btn:hover:not(:disabled) {
    border-color: var(--accent);
    color: var(--accent);
  }
  .pll-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.45rem;
  }
  .pll-btn {
    min-width: 3.4rem;
    font: 700 0.9rem ui-monospace, monospace;
    padding: 0.35rem 0.7rem;
    border-color: var(--border-strong);
    background: var(--panel);
  }
  .pll-btn:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
  .log {
    margin: 0;
    font-size: 0.8rem;
    color: var(--muted);
  }
  .log code {
    color: var(--accent);
    font-family: ui-monospace, monospace;
  }
  .actions {
    width: 100%;
  }
</style>
