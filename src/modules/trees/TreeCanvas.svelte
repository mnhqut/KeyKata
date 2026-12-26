<script lang="ts">
  import { layoutTree, type TreeNode, type TreeTopic } from './engine';

  let {
    root,
    topic,
    insertedKey = null,
    selectedKey = null,
    highlightKey = null,
    interactive = false,
    compact = false,
    onNodeClick,
  }: {
    root: TreeNode;
    topic: TreeTopic;
    insertedKey?: number | null;
    selectedKey?: number | null;
    highlightKey?: number | null;
    interactive?: boolean;
    compact?: boolean;
    onNodeClick?: (key: number) => void;
  } = $props();

  const layout = $derived(layoutTree(root));
</script>

<svg
  viewBox={`0 0 ${layout.width} ${layout.height}`}
  class="tree-svg"
  class:compact
  role="img"
  aria-label={topic === 'avl' ? 'AVL tree' : 'Red-Black tree'}
>
  <!-- Edges -->
  {#each layout.nodes as n (n.key)}
    {#if n.parentX !== null && n.parentY !== null}
      <line x1={n.parentX} y1={n.parentY} x2={n.x} y2={n.y} class="tree-edge" />
    {/if}
  {/each}

  <!-- Nodes -->
  {#each layout.nodes as n (n.key)}
    {@const isSel = selectedKey === n.key}
    {@const isHi = highlightKey === n.key}
    {@const isNew = insertedKey === n.key}
    {@const isUnbal = topic === 'avl' && Math.abs(n.bf) > 1}
    <g
      class="node-group"
      class:clickable={interactive}
      role="button"
      tabindex={interactive ? 0 : -1}
      aria-disabled={!interactive}
      aria-label={`Node ${n.key}`}
      onclick={() => interactive && onNodeClick?.(n.key)}
      onkeydown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onNodeClick?.(n.key);
        }
      }}
    >
      <circle
        cx={n.x}
        cy={n.y}
        r="19"
        class="node-circle"
        class:rb-red={topic === 'rb' && n.color === 'R'}
        class:rb-black={topic === 'rb' && n.color === 'B'}
        class:unbalanced={isUnbal}
        class:selected={isSel}
        class:highlighted={isHi}
      />
      <text x={n.x} y={n.y + 5} text-anchor="middle" class="node-key">{n.key}</text>

      {#if topic === 'avl'}
        <text x={n.x} y={n.y - 23} text-anchor="middle" class="bf-badge" class:bad={isUnbal}>
          {n.bf > 0 ? `+${n.bf}` : n.bf}
        </text>
      {/if}

      {#if isNew}
        <text x={n.x} y={n.y + 31} text-anchor="middle" class="new-badge">new</text>
      {/if}
    </g>
  {/each}
</svg>

<style>
  .tree-svg {
    width: min(100%, 30rem);
    height: auto;
    display: block;
    user-select: none;
  }
  .tree-svg.compact {
    width: min(100%, 19rem);
  }
  .tree-edge {
    stroke: var(--border-strong);
    stroke-width: 2;
  }
  .node-group.clickable {
    cursor: pointer;
  }
  .node-circle {
    fill: var(--panel);
    stroke: var(--muted);
    stroke-width: 2.2;
    transition: stroke 0.18s, fill 0.18s;
  }
  .node-circle.rb-red {
    fill: #b91c1c;
    stroke: #f87171;
  }
  .node-circle.rb-black {
    fill: #111317;
    stroke: #94a3b8;
  }
  .node-circle.unbalanced {
    stroke: var(--wrong);
    stroke-width: 2.8;
  }
  .node-circle.selected {
    stroke: var(--accent);
    stroke-width: 3.2;
  }
  .node-circle.highlighted {
    stroke: var(--warn);
    stroke-width: 3.4;
  }
  .node-group.clickable:hover .node-circle {
    stroke: var(--accent);
  }
  .node-key {
    font: 700 13px ui-monospace, monospace;
    fill: var(--fg);
  }
  .node-circle.rb-red + .node-key,
  .node-circle.rb-black + .node-key {
    fill: #f8fafc;
  }
  .bf-badge {
    font: 600 11px ui-monospace, monospace;
    fill: var(--muted);
  }
  .bf-badge.bad {
    fill: var(--wrong);
    font-weight: 700;
  }
  .new-badge {
    font: 600 10px ui-monospace, monospace;
    fill: var(--accent);
  }
</style>
