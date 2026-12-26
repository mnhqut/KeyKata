<script lang="ts">
  import type { WeightedGraph } from './engine';

  const COMP_COLORS = ['#7dd3fc', '#fbbf24', '#4ade80', '#c084fc', '#fb7185', '#34d399', '#f97316', '#94a3b8'];

  let {
    graph,
    settledNodes = new Set<string>(),
    activeNode = null,
    selectedEdges = new Set<string>(),
    frontierEdges = new Set<string>(),
    highlightEdge = null,
    skippedEdges = new Set<string>(),
    nodeLabels = null,
    components = null,
    interactiveNodes = false,
    interactiveEdges = false,
    onNodeClick,
    onEdgeClick,
  }: {
    graph: WeightedGraph;
    settledNodes?: Set<string>;
    activeNode?: string | null;
    selectedEdges?: Set<string>;
    frontierEdges?: Set<string>;
    highlightEdge?: string | null;
    skippedEdges?: Set<string>;
    nodeLabels?: Record<string, string> | null;
    components?: Record<string, number> | null;
    interactiveNodes?: boolean;
    interactiveEdges?: boolean;
    onNodeClick?: (id: string) => void;
    onEdgeClick?: (id: string) => void;
  } = $props();

  const nodeById = $derived(new Map(graph.nodes.map((n) => [n.id, n])));

  function edgeMid(uId: string, vId: string) {
    const u = nodeById.get(uId)!;
    const v = nodeById.get(vId)!;
    return { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 };
  }
</script>

<svg viewBox="0 0 420 270" class="graph-svg" role="img" aria-label="Weighted graph">
  {#each graph.edges as edge (edge.id)}
    {@const u = nodeById.get(edge.u)!}
    {@const v = nodeById.get(edge.v)!}
    {@const mid = edgeMid(edge.u, edge.v)}
    {@const isSel = selectedEdges.has(edge.id)}
    {@const isFront = frontierEdges.has(edge.id)}
    {@const isHi = highlightEdge === edge.id}
    {@const isSkip = skippedEdges.has(edge.id)}
    <g
      class="edge-group"
      class:clickable={interactiveEdges}
      role="button"
      tabindex={interactiveEdges ? 0 : -1}
      aria-disabled={!interactiveEdges}
      aria-label={`Edge ${edge.id}, weight ${edge.weight}`}
      onclick={() => interactiveEdges && onEdgeClick?.(edge.id)}
      onkeydown={(e) => {
        if (interactiveEdges && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onEdgeClick?.(edge.id);
        }
      }}
    >
      <!-- Wider transparent hit area for easy clicking -->
      {#if interactiveEdges}
        <line x1={u.x} y1={u.y} x2={v.x} y2={v.y} class="hit-line" />
      {/if}
      <line
        x1={u.x}
        y1={u.y}
        x2={v.x}
        y2={v.y}
        class="edge-line"
        class:selected={isSel}
        class:frontier={isFront && !isSel && !isHi}
        class:highlighted={isHi}
        class:skipped={isSkip}
      />
      <rect
        x={mid.x - 12}
        y={mid.y - 9}
        width="24"
        height="18"
        rx="5"
        class="weight-bg"
        class:selected={isSel}
        class:highlighted={isHi}
        class:skipped={isSkip}
      />
      <text
        x={mid.x}
        y={mid.y + 4}
        text-anchor="middle"
        class="weight-text"
        class:selected={isSel}
        class:highlighted={isHi}
        class:skipped={isSkip}
      >
        {edge.weight}
      </text>
    </g>
  {/each}

  {#each graph.nodes as node (node.id)}
    {@const isSettled = settledNodes.has(node.id)}
    {@const isActive = activeNode === node.id}
    {@const compColor = components ? COMP_COLORS[components[node.id] % COMP_COLORS.length] : null}
    <g
      class="node-group"
      class:clickable={interactiveNodes}
      role="button"
      tabindex={interactiveNodes ? 0 : -1}
      aria-disabled={!interactiveNodes}
      aria-label={`Node ${node.id}`}
      onclick={() => interactiveNodes && onNodeClick?.(node.id)}
      onkeydown={(e) => {
        if (interactiveNodes && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onNodeClick?.(node.id);
        }
      }}
    >
      <circle
        cx={node.x}
        cy={node.y}
        r="19"
        class="node-circle"
        class:settled={isSettled}
        class:active={isActive}
        style={compColor && !isActive ? `stroke: ${compColor}` : undefined}
      />
      <text x={node.x} y={node.y + 5} text-anchor="middle" class="node-id" class:settled={isSettled} class:active={isActive}>
        {node.id}
      </text>
      {#if nodeLabels?.[node.id] !== undefined}
        <text x={node.x} y={node.y - 24} text-anchor="middle" class="node-sub" class:active={isActive}>
          {nodeLabels[node.id]}
        </text>
      {/if}
    </g>
  {/each}
</svg>

<style>
  .graph-svg {
    width: min(100%, 29rem);
    height: auto;
    display: block;
    user-select: none;
  }
  .hit-line {
    stroke: transparent;
    stroke-width: 16;
  }
  .edge-group.clickable,
  .node-group.clickable {
    cursor: pointer;
  }
  .edge-line {
    stroke: var(--border-strong);
    stroke-width: 2.2;
    transition: stroke 0.2s, stroke-width 0.2s;
  }
  .edge-line.frontier {
    stroke: #60a5fa;
    stroke-width: 2.6;
    stroke-dasharray: 5 3;
  }
  .edge-line.selected {
    stroke: var(--ok, #4ade80);
    stroke-width: 3.4;
  }
  .edge-line.highlighted {
    stroke: var(--warn);
    stroke-width: 3.8;
  }
  .edge-line.skipped {
    stroke: color-mix(in srgb, var(--wrong) 50%, transparent);
    stroke-dasharray: 3 4;
    stroke-width: 1.6;
  }
  .edge-group.clickable:hover .edge-line:not(.selected) {
    stroke: #93c5fd;
    stroke-width: 3;
  }
  .weight-bg {
    fill: var(--panel);
    stroke: var(--border-strong);
    stroke-width: 1;
  }
  .weight-bg.selected {
    stroke: var(--ok, #4ade80);
  }
  .weight-bg.highlighted {
    stroke: var(--warn);
    fill: color-mix(in srgb, var(--warn) 14%, var(--panel));
  }
  .weight-bg.skipped {
    opacity: 0.45;
  }
  .weight-text {
    font: 600 11px ui-monospace, monospace;
    fill: var(--fg-soft);
  }
  .weight-text.selected {
    fill: var(--ok, #4ade80);
  }
  .weight-text.highlighted {
    fill: var(--warn);
  }
  .weight-text.skipped {
    fill: var(--wrong);
    text-decoration: line-through;
    opacity: 0.6;
  }
  .node-circle {
    fill: var(--panel);
    stroke: var(--border-strong);
    stroke-width: 2.2;
    transition: stroke 0.2s, fill 0.2s;
  }
  .node-circle.settled {
    fill: color-mix(in srgb, var(--ok, #4ade80) 16%, var(--panel));
    stroke: var(--ok, #4ade80);
  }
  .node-circle.active {
    fill: color-mix(in srgb, var(--warn) 22%, var(--panel));
    stroke: var(--warn);
    stroke-width: 3;
  }
  .node-group.clickable:hover .node-circle:not(.settled) {
    stroke: var(--accent);
  }
  .node-id {
    font: 700 13px ui-monospace, monospace;
    fill: var(--fg);
  }
  .node-id.settled {
    fill: var(--ok, #4ade80);
  }
  .node-id.active {
    fill: var(--warn);
  }
  .node-sub {
    font: 600 11px ui-monospace, monospace;
    fill: var(--accent);
  }
  .node-sub.active {
    fill: var(--warn);
  }
</style>
