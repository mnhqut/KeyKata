<script lang="ts">
  import { loadSettings, type Settings } from '../../core/settings';
  import {
    applyDijkstra,
    applyKruskal,
    applyPrim,
    dijkstraTreeEdgeIds,
    edgeId,
    GRAPH_SIZES,
    kruskalFormsCycle,
    mstTotalWeight,
    nextDijkstraNode,
    nextKruskalMove,
    nextPrimEdge,
    parseEdgeInput,
    parseKruskalInput,
    parseNodeInput,
    primFrontierEdges,
    sortedKruskalEdges,
  } from './engine';
  import GraphCanvas from './GraphCanvas.svelte';
  import type { GraphModuleState } from './model';
  import {
    declareGraphDone,
    generateGraph,
    graphStore,
    restartGraph,
    setGraphMode,
    setGraphSize,
    setGraphTopic,
    setMstAlgorithm,
    submitDijkstraNode,
    submitKruskalMove,
    submitPrimEdge,
    toggleGraphAnswer,
    toggleGraphHint,
    undoGraphStep,
  } from './store.svelte';

  let { state: viewState, demo }: { state: GraphModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== graphStore.topic) {
      setGraphTopic(viewState.topic);
    }
  });

  // Live sync with KeyKata's top-bar Demo speed button (0.5×, 1×, 2×).
  let demoSpeed = $state(loadSettings().speed);
  $effect(() => {
    const onSettings = (e: Event) => {
      const detail = (e as CustomEvent<Settings>).detail;
      if (detail?.speed) demoSpeed = detail.speed;
    };
    window.addEventListener('keykata:settings', onSettings);
    return () => window.removeEventListener('keykata:settings', onSettings);
  });

  const graph = $derived(graphStore.graph);
  const curDijk = $derived(graphStore.dijkstraStack.at(-1) ?? null);
  const curPrim = $derived(graphStore.primStack.at(-1) ?? null);
  const curKrusk = $derived(graphStore.kruskalStack.at(-1) ?? null);

  let typed = $state('');
  let kruskalAction = $state<'add' | 'skip'>('add');

  // Next expected step for Demo mode & Practice Hint
  const nextDijk = $derived(
    graphStore.topic === 'dijkstra' && graph && curDijk && !graphStore.done
      ? nextDijkstraNode(graph, curDijk)
      : null,
  );
  const nextPrim = $derived(
    graphStore.topic === 'mst' && graphStore.mstAlgo === 'prim' && graph && curPrim && !graphStore.done
      ? nextPrimEdge(graph, curPrim)
      : null,
  );
  const nextKrusk = $derived(
    graphStore.topic === 'mst' && graphStore.mstAlgo === 'kruskal' && graph && curKrusk && !graphStore.done
      ? nextKruskalMove(graph, curKrusk)
      : null,
  );

  const demoDijkAfter = $derived(graph && curDijk && nextDijk ? applyDijkstra(graph, curDijk, nextDijk) : null);
  const demoPrimAfter = $derived(graph && curPrim && nextPrim ? applyPrim(graph, curPrim, nextPrim.id) : null);
  const demoKruskAfter = $derived(graph && curKrusk && nextKrusk ? applyKruskal(graph, curKrusk, nextKrusk) : null);

  // Single-pass Demo animation clock (beat 0 -> 1 -> 2, stops on 2; Replay restarts)
  const demoKey = $derived.by(() => {
    if (graphStore.mode !== 'demo' || graphStore.done || !graph) return '';
    if (graphStore.topic === 'dijkstra' && nextDijk) {
      return `d:${graphStore.round}:${graphStore.dijkstraStack.length}:${nextDijk}`;
    }
    if (graphStore.topic === 'mst' && graphStore.mstAlgo === 'prim' && nextPrim) {
      return `p:${graphStore.round}:${graphStore.primStack.length}:${nextPrim.id}`;
    }
    if (graphStore.topic === 'mst' && graphStore.mstAlgo === 'kruskal' && nextKrusk) {
      return `k:${graphStore.round}:${graphStore.kruskalStack.length}:${nextKrusk.edgeId}:${nextKrusk.action}`;
    }
    return '';
  });

  let beat = $state(0);
  let replayTick = $state(0);
  let quickStart = false;

  $effect(() => {
    if (demo || graphStore.mode !== 'demo' || !demoKey) return;
    void demoKey;
    void replayTick;
    beat = 0;
  });

  $effect(() => {
    if (demo || graphStore.mode !== 'demo' || !demoKey) return;
    if (beat >= 2) return;
    const isQuick = beat === 0 && quickStart;
    if (isQuick) quickStart = false;
    const baseMs = isQuick ? 250 : beat === 0 ? 1500 : 1350;
    const timer = setTimeout(() => {
      beat = beat + 1;
    }, Math.round(baseMs / demoSpeed));
    return () => clearTimeout(timer);
  });

  function replayDemo(e: MouseEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).blur();
    quickStart = true;
    replayTick++;
  }

  // Visual state passed to GraphCanvas
  const isDemoAnim = $derived(graphStore.mode === 'demo' && !graphStore.done && !!demoKey);

  const canvasProps = $derived.by(() => {
    if (!graph) {
      return {
        settledNodes: new Set<string>(),
        activeNode: null as string | null,
        selectedEdges: new Set<string>(),
        frontierEdges: new Set<string>(),
        highlightEdge: null as string | null,
        skippedEdges: new Set<string>(),
        nodeLabels: null as Record<string, string> | null,
        components: null as Record<string, number> | null,
      };
    }

    if (graphStore.topic === 'dijkstra' && curDijk) {
      const shown = isDemoAnim && beat >= 2 && demoDijkAfter ? demoDijkAfter : curDijk;
      const nodeLabels: Record<string, string> = {};
      for (const n of graph.nodes) {
        const d = shown.dist[n.id];
        nodeLabels[n.id] = d === null ? '∞' : `${d}`;
      }
      const relaxedEdges = new Set(
        isDemoAnim && beat >= 2 && demoDijkAfter
          ? demoDijkAfter.lastRelaxed.map((r) => edgeId(r.from, r.to))
          : [],
      );
      return {
        settledNodes: new Set(shown.settled),
        activeNode: isDemoAnim && beat >= 1 ? nextDijk : null,
        selectedEdges: dijkstraTreeEdgeIds(shown),
        frontierEdges: relaxedEdges,
        highlightEdge: null,
        skippedEdges: new Set<string>(),
        nodeLabels,
        components: null,
      };
    }

    if (graphStore.mstAlgo === 'prim' && curPrim) {
      const shown = isDemoAnim && beat >= 2 && demoPrimAfter ? demoPrimAfter : curPrim;
      const frontier = new Set(primFrontierEdges(graph, curPrim).map((e) => e.id));
      return {
        settledNodes: new Set(shown.visited),
        activeNode: null,
        selectedEdges: new Set(shown.mstEdges),
        frontierEdges: isDemoAnim && beat >= 2 ? new Set<string>() : frontier,
        highlightEdge: isDemoAnim && beat === 1 && nextPrim ? nextPrim.id : null,
        skippedEdges: new Set<string>(),
        nodeLabels: null,
        components: null,
      };
    }

    if (curKrusk) {
      const shown = isDemoAnim && beat >= 2 && demoKruskAfter ? demoKruskAfter : curKrusk;
      return {
        settledNodes: new Set<string>(),
        activeNode: null,
        selectedEdges: new Set(shown.mstEdges),
        frontierEdges: new Set<string>(),
        highlightEdge: isDemoAnim && beat < 2 && nextKrusk ? nextKrusk.edgeId : null,
        skippedEdges: new Set(shown.skippedEdges),
        nodeLabels: null,
        components: shown.components,
      };
    }

    return {
      settledNodes: new Set<string>(),
      activeNode: null,
      selectedEdges: new Set<string>(),
      frontierEdges: new Set<string>(),
      highlightEdge: null,
      skippedEdges: new Set<string>(),
      nodeLabels: null,
      components: null,
    };
  });

  function handleTypedSubmit() {
    if (!graph || graphStore.done) return;
    const raw = typed.trim();
    if (!raw) return;
    if (graphStore.topic === 'dijkstra') {
      const node = parseNodeInput(raw, graph);
      if (!node) {
        graphStore.statusMsg = { kind: 'wrong', text: `Could not parse node "${raw}" (use A–${graph.nodes.at(-1)!.id}).` };
        return;
      }
      if (submitDijkstraNode(node)) typed = '';
      return;
    }
    if (graphStore.mstAlgo === 'prim') {
      const id = parseEdgeInput(raw, graph);
      if (!id) {
        graphStore.statusMsg = { kind: 'wrong', text: `Could not parse edge "${raw}" (try e.g. A-C or AC).` };
        return;
      }
      if (submitPrimEdge(id)) typed = '';
      return;
    }
    const move = parseKruskalInput(raw, graph);
    if (!move) {
      graphStore.statusMsg = {
        kind: 'wrong',
        text: `Could not parse "${raw}" (try e.g. add A-C, skip B-D, or A-C).`,
      };
      return;
    }
    if (submitKruskalMove(move)) typed = '';
  }

  function onCanvasNodeClick(id: string) {
    if (graphStore.done) return;
    if (graphStore.topic === 'dijkstra') submitDijkstraNode(id);
  }

  function onCanvasEdgeClick(id: string) {
    if (graphStore.done) return;
    if (graphStore.topic === 'mst' && graphStore.mstAlgo === 'prim') {
      submitPrimEdge(id);
    } else if (graphStore.topic === 'mst' && graphStore.mstAlgo === 'kruskal') {
      submitKruskalMove({ edgeId: id, action: kruskalAction });
    }
  }

  function stopBubble(e: Event) {
    e.stopPropagation();
  }

  const stepCount = $derived(
    graphStore.topic === 'dijkstra'
      ? Math.max(0, graphStore.dijkstraStack.length - 1)
      : graphStore.mstAlgo === 'prim'
        ? Math.max(0, graphStore.primStack.length - 1)
        : Math.max(0, graphStore.kruskalStack.length - 1),
  );

  const kruskalList = $derived(graph ? sortedKruskalEdges(graph) : []);

  const answerText = $derived.by(() => {
    if (graphStore.topic === 'dijkstra' && nextDijk && curDijk) {
      return `Settle ${nextDijk} (d = ${curDijk.dist[nextDijk]})`;
    }
    if (graphStore.topic === 'mst' && graphStore.mstAlgo === 'prim' && nextPrim) {
      return `Add ${nextPrim.id} (w = ${nextPrim.weight})`;
    }
    if (graphStore.topic === 'mst' && graphStore.mstAlgo === 'kruskal' && nextKrusk && graph) {
      const e = graph.edges.find((x) => x.id === nextKrusk.edgeId);
      return `${nextKrusk.action === 'add' ? 'Add' : 'Skip (cycle)'} ${nextKrusk.edgeId}${e ? ` (w = ${e.weight})` : ''}`;
    }
    return '';
  });
</script>

{#if demo}
  <div class="header-bar">
    {#if graphStore.topic === 'mst'}
      <div class="control-group">
        <span class="label">Algorithm</span>
        <button type="button" class:active={graphStore.mstAlgo === 'prim'} onclick={() => setMstAlgorithm('prim')}>
          Prim
        </button>
        <button
          type="button"
          class:active={graphStore.mstAlgo === 'kruskal'}
          onclick={() => setMstAlgorithm('kruskal')}
        >
          Kruskal
        </button>
      </div>
    {/if}

    <div class="control-group">
      <span class="label">Mode</span>
      <button type="button" class:active={graphStore.mode === 'demo'} onclick={() => setGraphMode('demo')}>
        Demo
      </button>
      <button type="button" class:active={graphStore.mode === 'practice'} onclick={() => setGraphMode('practice')}>
        Practice
      </button>
    </div>

    <div class="control-group">
      <span class="label">Nodes</span>
      {#each GRAPH_SIZES as sz (sz)}
        <button type="button" class:active={graphStore.size === sz} onclick={() => setGraphSize(sz)}>
          {sz}
        </button>
      {/each}
    </div>

    <div class="control-group">
      <button type="button" class="generate-btn" onclick={generateGraph}>
        {graph ? 'New graph' : 'Generate'}
      </button>
    </div>
  </div>
{:else if !graph}
  <div class="empty-state">
    <p>
      <strong>
        {graphStore.topic === 'dijkstra'
          ? 'Dijkstra shortest path (from A)'
          : graphStore.mstAlgo === 'prim'
            ? 'Prim MST (from A)'
            : 'Kruskal MST (edge-based)'}
      </strong>
      · <strong>{graphStore.mode === 'demo' ? 'Demo mode' : 'Practice mode'}</strong>
      · <strong>{graphStore.size} nodes</strong>
    </p>
    <p class="sub">
      {#if graphStore.topic === 'dijkstra'}
        Pick the next unsettled node with minimum tentative distance — the computer relaxes all outgoing edges.
      {:else if graphStore.mstAlgo === 'prim'}
        Pick the lightest edge crossing from the visited tree to an unvisited node.
      {:else}
        Process edges from lightest to heaviest: add safe edges and skip edges that form a cycle.
      {/if}
    </p>
    <p class="sub">Press <strong>Generate</strong> above to start.</p>
  </div>
{:else}
  <div class="workspace">
    {#if isDemoAnim}
      <div class="meta">
        <span class="badge">Step {stepCount + 1}</span>
        {#if graphStore.topic === 'dijkstra'}
          <span class="phase-pill" class:active={beat === 0}>1. Frontier</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat === 1}>2. Min node</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat >= 2}>3. Relax</span>
        {:else if graphStore.mstAlgo === 'prim'}
          <span class="phase-pill" class:active={beat === 0}>1. Crossing edges</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat === 1}>2. Min edge</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat >= 2}>3. Grow tree</span>
        {:else}
          <span class="phase-pill" class:active={beat === 0}>1. Lightest edge</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat === 1}>2. Cycle check</span>
          <span class="arrow-sep">→</span>
          <span class="phase-pill" class:active={beat >= 2}>3. Update</span>
        {/if}
        <button class="replay-btn" type="button" onclick={replayDemo}>↻ Replay</button>
        <button class="replay-btn" type="button" onclick={toggleGraphAnswer}>
          {graphStore.showAnswer ? 'Hide answer' : 'Show answer'}
        </button>
      </div>
    {/if}

    <div class="board">
      <div class="canvas-col">
        <GraphCanvas
          {graph}
          settledNodes={canvasProps.settledNodes}
          activeNode={canvasProps.activeNode}
          selectedEdges={canvasProps.selectedEdges}
          frontierEdges={canvasProps.frontierEdges}
          highlightEdge={canvasProps.highlightEdge}
          skippedEdges={canvasProps.skippedEdges}
          nodeLabels={canvasProps.nodeLabels}
          components={canvasProps.components}
          interactiveNodes={graphStore.topic === 'dijkstra' && !graphStore.done}
          interactiveEdges={graphStore.topic === 'mst' && !graphStore.done}
          onNodeClick={onCanvasNodeClick}
          onEdgeClick={onCanvasEdgeClick}
        />
      </div>

      <div class="side-col">
        {#if graphStore.topic === 'dijkstra' && curDijk}
          {@const shownDijk = isDemoAnim && beat >= 2 && demoDijkAfter ? demoDijkAfter : curDijk}
          <table class="info-table">
            <thead>
              <tr><th>Node</th><th>dist</th><th>prev</th><th>Status</th></tr>
            </thead>
            <tbody>
              {#each graph.nodes as n (n.id)}
                {@const settled = shownDijk.settled.includes(n.id)}
                <tr class:settled class:active={isDemoAnim && beat >= 1 && nextDijk === n.id}>
                  <td>{n.id}</td>
                  <td>{shownDijk.dist[n.id] === null ? '∞' : shownDijk.dist[n.id]}</td>
                  <td>{shownDijk.prev[n.id] ?? '—'}</td>
                  <td>{settled ? '✓' : 'open'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {:else if graphStore.mstAlgo === 'prim' && curPrim}
          {@const shownPrim = isDemoAnim && beat >= 2 && demoPrimAfter ? demoPrimAfter : curPrim}
          <div class="stat-card">
            <div class="stat-line">
              <span>MST edges:</span>
              <strong>{shownPrim.mstEdges.length} / {graph.nodes.length - 1}</strong>
            </div>
            <div class="stat-line">
              <span>Total weight:</span>
              <strong>{mstTotalWeight(graph, shownPrim.mstEdges)}</strong>
            </div>
            <div class="stat-line">
              <span>Visited:</span>
              <code>{shownPrim.visited.join(', ')}</code>
            </div>
            <div class="edge-chips">
              {#each primFrontierEdges(graph, curPrim) as e (e.id)}
                <button
                  type="button"
                  class="edge-chip"
                  disabled={graphStore.done}
                  onclick={() => submitPrimEdge(e.id)}
                >
                  {e.id} ({e.weight})
                </button>
              {/each}
            </div>
          </div>
        {:else if curKrusk}
          {@const shownKrusk = isDemoAnim && beat >= 2 && demoKruskAfter ? demoKruskAfter : curKrusk}
          <div class="stat-card">
            <div class="stat-line">
              <span>MST edges:</span>
              <strong>{shownKrusk.mstEdges.length} / {graph.nodes.length - 1}</strong>
            </div>
            <div class="stat-line">
              <span>Total weight:</span>
              <strong>{mstTotalWeight(graph, shownKrusk.mstEdges)}</strong>
            </div>
            <div class="sorted-edges">
              {#each kruskalList as e (e.id)}
                {@const inMst = shownKrusk.mstEdges.includes(e.id)}
                {@const skipped = shownKrusk.skippedEdges.includes(e.id)}
                <span class="k-edge" class:in-mst={inMst} class:skipped class:focus={isDemoAnim && nextKrusk?.edgeId === e.id}>
                  {e.id} ({e.weight})
                </span>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </div>

    {#if isDemoAnim}
      <p class="caption">
        {#if graphStore.topic === 'dijkstra'}
          {#if beat === 0}
            Compare tentative distances of all open nodes.
          {:else if beat === 1}
            Minimum open node is selected to settle.
          {:else}
            Outgoing edges relaxed! Click the node on the graph or type it below.
          {/if}
        {:else if graphStore.mstAlgo === 'prim'}
          {#if beat === 0}
            Dashed blue edges cross from visited nodes to unvisited nodes.
          {:else if beat === 1}
            Lightest crossing edge is highlighted in amber.
          {:else}
            Edge added to MST! Click the edge or type it below.
          {/if}
        {:else if nextKrusk && curKrusk}
          {#if beat === 0}
            Inspect the lightest unprocessed edge.
          {:else if beat === 1}
            {kruskalFormsCycle(graph, curKrusk, nextKrusk.edgeId)
              ? 'Endpoints share the same component color → forms a cycle (skip).'
              : 'Endpoints are in different components → safe to add!'}
          {:else}
            Enter the Kruskal decision below (or click the edge with Add/Skip selected).
          {/if}
        {/if}
      </p>
      <div class="answer-bar" class:blurred={!graphStore.showAnswer}>
        <code>{answerText}</code>
      </div>
    {/if}

    {#if !graphStore.done}
      <div class="controls-card">
        {#if graphStore.topic === 'mst' && graphStore.mstAlgo === 'kruskal'}
          <div class="mode-tabs">
            <span class="label">Click edge to:</span>
            <button type="button" class:active={kruskalAction === 'add'} onclick={() => (kruskalAction = 'add')}>
              Add to MST
            </button>
            <button type="button" class:active={kruskalAction === 'skip'} onclick={() => (kruskalAction = 'skip')}>
              Skip (cycle)
            </button>
          </div>
        {/if}
        <div class="type-row">
          <input
            type="text"
            class="op-input"
            bind:value={typed}
            placeholder={graphStore.topic === 'dijkstra'
              ? 'Click a node on the graph, or type e.g. C and press Enter'
              : graphStore.mstAlgo === 'prim'
                ? 'Click a frontier edge, or type e.g. A-C and press Enter'
                : 'Click an edge, or type e.g. add A-C / skip B-D and press Enter'}
            onkeydown={(e) => {
              stopBubble(e);
              if (e.key === 'Enter') {
                e.preventDefault();
                handleTypedSubmit();
              }
            }}
          />
          <button type="button" class="primary" disabled={!typed.trim()} onclick={handleTypedSubmit}>
            {graphStore.mode === 'demo' ? 'Check' : 'Apply'}
          </button>
        </div>
      </div>
    {/if}

    <div class="actions">
      <button type="button" onclick={undoGraphStep} disabled={stepCount === 0}>Undo</button>
      <button type="button" onclick={restartGraph} disabled={stepCount === 0}>Restart</button>
      {#if !graphStore.done && graphStore.mode === 'practice'}
        <button type="button" onclick={toggleGraphHint}>
          Hint{graphStore.hintsUsed ? ` (${graphStore.hintsUsed})` : ''}
        </button>
        <button type="button" class="declare-btn" onclick={declareGraphDone}>
          {graphStore.topic === 'dijkstra' ? 'All paths finalized' : 'MST Complete'}
        </button>
      {:else if graphStore.done}
        <button type="button" class="primary" onclick={generateGraph}>Next graph</button>
      {/if}
    </div>

    {#if graphStore.mode === 'practice' && graphStore.showHint}
      <p class="hint-box">
        {#if answerText}
          Suggested next move: <code>{answerText}</code>
        {:else}
          Done! Press <strong>{graphStore.topic === 'dijkstra' ? 'All paths finalized' : 'MST Complete'}</strong>.
        {/if}
      </p>
    {/if}

    {#if graphStore.statusMsg}
      <p
        class="status"
        class:ok={graphStore.statusMsg.kind === 'ok'}
        class:wrong={graphStore.statusMsg.kind === 'wrong'}
      >
        {graphStore.statusMsg.text}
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
  .label {
    color: var(--muted);
    font-size: 0.78rem;
    margin-right: 0.1rem;
  }
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.65rem;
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
    gap: 0.95rem;
    width: 100%;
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
  .board {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 1.2rem;
  }
  .canvas-col {
    flex: 1 1 22rem;
    display: flex;
    justify-content: center;
  }
  .side-col {
    flex: 0 1 16rem;
    min-width: 13.5rem;
  }
  .info-table {
    width: 100%;
    border-collapse: collapse;
    font: 0.84rem ui-monospace, monospace;
    background: #101216;
    border: 1px solid #2e3340;
    border-radius: 6px;
    overflow: hidden;
  }
  .info-table th,
  .info-table td {
    padding: 0.3rem 0.5rem;
    text-align: center;
    border-bottom: 1px solid #222630;
  }
  .info-table th {
    color: var(--muted);
    font-weight: 600;
  }
  .info-table tr.settled td {
    color: var(--ok, #4ade80);
  }
  .info-table tr.active td {
    background: color-mix(in srgb, #fbbf24 16%, transparent);
    color: #fbbf24;
    font-weight: 700;
  }
  .stat-card {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.7rem;
    border: 1px solid #2e3340;
    border-radius: 8px;
    background: #101216;
    font-size: 0.84rem;
  }
  .stat-line {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    color: var(--muted);
  }
  .stat-line strong,
  .stat-line code {
    color: var(--fg);
    font-family: ui-monospace, monospace;
  }
  .edge-chips,
  .sorted-edges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.32rem;
    margin-top: 0.25rem;
  }
  .edge-chip {
    font: 0.76rem ui-monospace, monospace;
    padding: 0.18rem 0.45rem;
    border-color: #3b4254;
  }
  .edge-chip:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
  .k-edge {
    font: 0.75rem ui-monospace, monospace;
    padding: 0.15rem 0.4rem;
    border-radius: 4px;
    border: 1px solid #2e3340;
    color: var(--muted);
  }
  .k-edge.in-mst {
    border-color: var(--ok, #4ade80);
    color: var(--ok, #4ade80);
  }
  .k-edge.skipped {
    text-decoration: line-through;
    color: var(--wrong);
    opacity: 0.6;
  }
  .k-edge.focus {
    border-color: #fbbf24;
    color: #fbbf24;
    font-weight: 700;
  }
  .caption {
    margin: 0;
    color: var(--muted);
    font-size: 0.84rem;
    text-align: center;
  }
  .answer-bar {
    align-self: center;
    font: 0.95rem ui-monospace, monospace;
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
  .controls-card {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.75rem;
    border: 1px solid #2a2e36;
    border-radius: 8px;
    background: color-mix(in srgb, #14171c 75%, transparent);
  }
  .mode-tabs {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
  }
  .mode-tabs button {
    font-size: 0.8rem;
    padding: 0.22rem 0.6rem;
  }
  .mode-tabs button.active {
    border-color: var(--accent);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, transparent);
  }
  .type-row {
    display: flex;
    gap: 0.45rem;
    flex-wrap: wrap;
  }
  .op-input {
    flex: 1;
    min-width: 14rem;
    font: 0.92rem ui-monospace, monospace;
    background: #101216;
    color: inherit;
    border: 1px solid #383d48;
    border-radius: 5px;
    padding: 0.3rem 0.5rem;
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
