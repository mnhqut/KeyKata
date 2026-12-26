<script lang="ts">
  import {
    applyTreeMove,
    findLowestUnbalanced,
    formatTreeMove,
    parseTreeMove,
    TREE_SIZES,
    type TreeMove,
  } from './engine';
  import type { TreeModuleState } from './model';
  import {
    declareTreeBalanced,
    generateTree,
    nextExpectedMove,
    restartTree,
    setTreeMode,
    setTreeSize,
    setTreeTopic,
    submitTreeMove,
    toggleTreeAnswer,
    toggleTreeHint,
    treeStore,
    undoTreeStep,
  } from './store.svelte';
  import TreeCanvas from './TreeCanvas.svelte';
  import { syncedDemoSpeed } from '../../ui/workspace/demoSpeed.svelte';
  import '../../ui/workspace/workbench.css';

  let { state: viewState, demo }: { state: TreeModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== treeStore.topic) {
      setTreeTopic(viewState.topic);
    }
  });

  const demoSpeed = syncedDemoSpeed();

  const curTree = $derived(treeStore.stack.at(-1) ?? null);
  const stepCount = $derived(Math.max(0, treeStore.stack.length - 1));
  const expectedMove = $derived(curTree && !treeStore.done ? nextExpectedMove(curTree) : null);
  const demoAfter = $derived(curTree && expectedMove ? applyTreeMove(curTree, expectedMove) : null);

  let selectedKey = $state<number | null>(null);
  let typed = $state('');

  // Reset selected node when tree changes
  $effect(() => {
    void curTree;
    selectedKey = null;
  });

  // Single-pass Demo animation clock (beat 0 -> 1 -> 2, stops on 2)
  const demoKey = $derived(
    treeStore.mode === 'demo' && !treeStore.done && curTree && expectedMove
      ? `${treeStore.topic}:${treeStore.round}:${stepCount}:${formatTreeMove(expectedMove)}`
      : '',
  );

  let beat = $state(0);
  let replayTick = $state(0);
  let quickStart = false;

  $effect(() => {
    if (demo || treeStore.mode !== 'demo' || !demoKey) return;
    void demoKey;
    void replayTick;
    beat = 0;
  });

  $effect(() => {
    if (demo || treeStore.mode !== 'demo' || !demoKey) return;
    if (beat >= 2) return;
    const isQuick = beat === 0 && quickStart;
    if (isQuick) quickStart = false;
    const baseMs = isQuick ? 250 : beat === 0 ? 1500 : 1350;
    const timer = setTimeout(() => {
      beat = beat + 1;
    }, Math.round(baseMs / demoSpeed.current));
    return () => clearTimeout(timer);
  });

  function replayDemo(e: MouseEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).blur();
    quickStart = true;
    replayTick++;
  }

  const isDemoAnim = $derived(treeStore.mode === 'demo' && !treeStore.done && !!demoKey);

  function applyButtonMove(kind: TreeMove['kind']) {
    if (selectedKey === null) return;
    submitTreeMove({ kind, key: selectedKey });
  }

  function handleTypedSubmit() {
    if (!curTree || treeStore.done) return;
    const raw = typed.trim();
    if (!raw) return;
    const move = parseTreeMove(raw, curTree, treeStore.topic);
    if (!move) {
      treeStore.statusMsg = {
        kind: 'wrong',
        text:
          treeStore.topic === 'avl'
            ? `Could not parse "${raw}" — try e.g. rotL 30 or rotR 20.`
            : `Could not parse "${raw}" — try e.g. rotL 30, rotR 20, recolor 15, or flip 40.`,
      };
      return;
    }
    if (submitTreeMove(move)) typed = '';
  }

  function stopBubble(e: Event) {
    e.stopPropagation();
  }
</script>

{#if demo}
  <div class="wb header-bar">
    <div class="control-group">
      <span class="label">Mode</span>
      <button type="button" class:active={treeStore.mode === 'demo'} onclick={() => setTreeMode('demo')}>
        Demo
      </button>
      <button type="button" class:active={treeStore.mode === 'practice'} onclick={() => setTreeMode('practice')}>
        Practice
      </button>
    </div>

    <div class="control-group">
      <span class="label">Nodes</span>
      {#each TREE_SIZES as sz (sz)}
        <button type="button" class:active={treeStore.size === sz} onclick={() => setTreeSize(sz)}>
          {sz}
        </button>
      {/each}
    </div>

    <div class="control-group">
      <button type="button" class="generate-btn" onclick={generateTree}>
        {curTree ? 'New tree' : 'Generate'}
      </button>
    </div>
  </div>
{:else if !curTree}
  <div class="wb empty-state">
    <p>
      <strong>{treeStore.topic === 'avl' ? 'AVL Tree Balancing' : 'Red-Black Tree Balancing'}</strong>
      · <strong>{treeStore.mode === 'demo' ? 'Demo mode' : 'Practice mode'}</strong>
      · <strong>{treeStore.size} nodes</strong>
    </p>
    <p class="sub">
      {#if treeStore.topic === 'avl'}
        A new key was just inserted, causing an imbalance (|bf| &gt; 1). Apply left/right rotations until balanced.
      {:else}
        A new Red key was just inserted, violating Red-Black invariants. Apply rotations, recolors, or color flips until valid.
      {/if}
    </p>
    <p class="sub">Press <strong>Generate</strong> above to start.</p>
  </div>
{:else}
  <div class="wb workspace">
    {#if isDemoAnim && expectedMove && demoAfter}
      <div class="meta">
        <span class="badge">Step {stepCount + 1}</span>
        <span class="phase-pill" class:active={beat === 0}>1. Violation</span>
        <span class="arrow-sep">→</span>
        <span class="phase-pill" class:active={beat === 1}>2. Target node</span>
        <span class="arrow-sep">→</span>
        <span class="phase-pill" class:active={beat >= 2}>3. Result</span>
        <button class="replay-btn" type="button" onclick={replayDemo}>↻ Replay</button>
        <button class="replay-btn" type="button" onclick={toggleTreeAnswer}>
          {treeStore.showAnswer ? 'Hide answer' : 'Show answer'}
        </button>
      </div>

      <div class="tree-stage">
        {#if beat < 2}
          <TreeCanvas
            root={curTree}
            topic={treeStore.topic}
            insertedKey={treeStore.insertedKey}
            {selectedKey}
            highlightKey={beat === 1 ? expectedMove.key : treeStore.topic === 'avl' ? (findLowestUnbalanced(curTree)?.key ?? null) : null}
            interactive={true}
            onNodeClick={(k) => (selectedKey = k)}
          />
        {:else}
          <div class="compare-row">
            <div class="tree-col">
              <span class="col-label">Before</span>
              <TreeCanvas
                root={curTree}
                topic={treeStore.topic}
                insertedKey={treeStore.insertedKey}
                {selectedKey}
                highlightKey={expectedMove.key}
                interactive={true}
                compact={true}
                onNodeClick={(k) => (selectedKey = k)}
              />
            </div>
            <span class="tilde">→</span>
            <div class="tree-col">
              <span class="col-label">After</span>
              <TreeCanvas
                root={demoAfter}
                topic={treeStore.topic}
                insertedKey={treeStore.insertedKey}
                compact={true}
              />
            </div>
          </div>
        {/if}
      </div>

      <p class="caption">
        {#if beat === 0}
          Spot the violation caused by inserting <code>{treeStore.insertedKey}</code>.
        {:else if beat === 1}
          Target node <code>{expectedMove.key}</code> is highlighted in amber.
        {:else}
          Click the node &amp; action below, or type the move (e.g. <code>{treeStore.topic === 'avl' ? 'rotR 30' : 'flip 30'}</code>).
        {/if}
      </p>

      <div class="answer-bar" class:blurred={!treeStore.showAnswer}>
        <code>{formatTreeMove(expectedMove)}</code>
      </div>
    {:else}
      <div class="tree-stage">
        <TreeCanvas
          root={curTree}
          topic={treeStore.topic}
          insertedKey={treeStore.insertedKey}
          {selectedKey}
          interactive={!treeStore.done}
          onNodeClick={(k) => (selectedKey = k)}
        />
      </div>
    {/if}

    {#if !treeStore.done}
      <div class="controls-card">
        <div class="action-buttons">
          <span class="sel-tag">
            {selectedKey !== null ? `Selected: ${selectedKey}` : 'Click a node in the tree'}
          </span>
          <button type="button" disabled={selectedKey === null} onclick={() => applyButtonMove('rotL')}>
            Left Rotate
          </button>
          <button type="button" disabled={selectedKey === null} onclick={() => applyButtonMove('rotR')}>
            Right Rotate
          </button>
          {#if treeStore.topic === 'rb'}
            <button type="button" disabled={selectedKey === null} onclick={() => applyButtonMove('recolor')}>
              Recolor
            </button>
            <button
              type="button"
              disabled={selectedKey === null}
              title="Grandparent → Red, both children → Black"
              onclick={() => applyButtonMove('flip')}
            >
              Color Flip
            </button>
          {/if}
        </div>

        <div class="type-row">
          <input
            type="text"
            class="op-input"
            bind:value={typed}
            placeholder={treeStore.topic === 'avl'
              ? 'Or type move: rotL 30, rotR 20 (Enter)'
              : 'Or type move: rotL 30, rotR 20, recolor 15, flip 40 (Enter)'}
            onkeydown={(e) => {
              stopBubble(e);
              if (e.key === 'Enter') {
                e.preventDefault();
                handleTypedSubmit();
              }
            }}
          />
          <button type="button" class="primary" disabled={!typed.trim()} onclick={handleTypedSubmit}>
            {treeStore.mode === 'demo' ? 'Check' : 'Apply'}
          </button>
        </div>
      </div>
    {/if}

    <div class="actions">
      <button type="button" onclick={undoTreeStep} disabled={stepCount === 0}>Undo</button>
      <button type="button" onclick={restartTree} disabled={stepCount === 0}>Restart</button>
      {#if !treeStore.done && treeStore.mode === 'practice'}
        <button type="button" onclick={toggleTreeHint}>
          Hint{treeStore.hintsUsed ? ` (${treeStore.hintsUsed})` : ''}
        </button>
        <button type="button" class="declare-btn" onclick={declareTreeBalanced}>
          {treeStore.topic === 'avl' ? 'Tree is Balanced' : 'RB Tree is Valid'}
        </button>
      {:else if treeStore.done}
        <button type="button" class="primary" onclick={generateTree}>Next tree</button>
      {/if}
    </div>

    {#if treeStore.mode === 'practice' && treeStore.showHint}
      <p class="hint-box">
        {#if expectedMove}
          Suggested next move: <code>{formatTreeMove(expectedMove)}</code>
        {:else}
          Valid! Press <strong>{treeStore.topic === 'avl' ? 'Tree is Balanced' : 'RB Tree is Valid'}</strong>.
        {/if}
      </p>
    {/if}

    {#if treeStore.statusMsg}
      <p
        class="status"
        class:ok={treeStore.statusMsg.kind === 'ok'}
        class:wrong={treeStore.statusMsg.kind === 'wrong'}
      >
        {treeStore.statusMsg.text}
      </p>
    {/if}
  </div>
{/if}

<style>
  .tree-stage {
    display: flex;
    justify-content: center;
    width: 100%;
  }
  .compare-row {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.9rem;
    width: 100%;
  }
  .tree-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
  }
  .col-label {
    font-size: 0.78rem;
    color: var(--muted);
  }
  .action-buttons {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
  }
  .sel-tag {
    font: 0.82rem ui-monospace, monospace;
    color: var(--accent);
    margin-right: 0.25rem;
  }
  .action-buttons button {
    font-size: 0.82rem;
    padding: 0.25rem 0.65rem;
  }
</style>
