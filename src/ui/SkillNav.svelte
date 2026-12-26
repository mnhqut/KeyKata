<script lang="ts">
  import { buildSkillTree, findSkillPath, type SkillNavItem, type SkillTreeNode } from '../core/nav';

  let {
    items,
    activeId,
    onSelect,
    paletteOpen = $bindable(false),
  }: {
    items: SkillNavItem[];
    activeId: string;
    onSelect: (id: string) => void;
    paletteOpen?: boolean;
  } = $props();

  const tree = $derived(buildSkillTree(items));
  const activePath = $derived(findSkillPath(items, activeId));
  const activeRoot = $derived(activePath[0] ?? '');

  let openGroup = $state<string | null>(null);
  let query = $state('');
  let highlight = $state(0);
  let filterInput = $state<HTMLInputElement | null>(null);

  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.path.join(' / ').toLowerCase().includes(q) ||
        it.id.toLowerCase().includes(q),
    );
  });

  $effect(() => {
    void query;
    highlight = 0;
  });

  $effect(() => {
    if (paletteOpen) {
      openGroup = null;
      query = '';
      highlight = 0;
      queueMicrotask(() => filterInput?.focus());
    }
  });

  function pick(id: string, e?: MouseEvent) {
    (e?.currentTarget as HTMLElement | undefined)?.blur();
    openGroup = null;
    paletteOpen = false;
    onSelect(id);
  }

  function toggleGroup(label: string, e: MouseEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).blur();
    openGroup = openGroup === label ? null : label;
  }

  function onWindowPointerDown(e: PointerEvent) {
    if (openGroup && !(e.target instanceof Element && e.target.closest('.skill-nav'))) {
      openGroup = null;
    }
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && (openGroup || paletteOpen)) {
      e.preventDefault();
      openGroup = null;
      paletteOpen = false;
    }
  }

  function onFilterKeydown(e: KeyboardEvent) {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      paletteOpen = false;
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) highlight = (highlight + 1) % filtered.length;
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) highlight = (highlight - 1 + filtered.length) % filtered.length;
      return;
    }
    if (e.key === 'Enter' && filtered[highlight]) {
      e.preventDefault();
      pick(filtered[highlight].id);
    }
  }

  function groupContainsActive(node: SkillTreeNode): boolean {
    if (node.kind === 'skill') return node.item.id === activeId;
    return node.children.some(groupContainsActive);
  }

  const NAV_ICONS: Record<string, string> = {
    Editor: '⌨️',
    LaTeX: '∑',
    Lean: '⊢',
    Maude: '⇒',
    'Event-B': '∀',
    Typing: '✍️',
    Music: '🎵',
    'Linear Algebra': '🧮',
    Algorithms: '🌳',
    Rubik: '🧊',
    Cuisine: '🍽️',
    Cocktails: '🍸',
    Fallacies: '⚖️',
    Rhetoric: '🎭',
    Manipulation: '🛡️',
    Formulas: '𝑓',
    Symbols: 'Ω',
    Text: '📝',
    English: '🇬🇧',
    French: '🇫🇷',
    Chords: '🎹',
    Notes: '🎼',
    Ear: '🎧',
    Gaussian: '🔢',
    Simplex: '📈',
    Graphs: '🕸️',
    Trees: '🌲',
    'Basic Solve': '🧩',
    'Chunked Triggers': '⚡',
    'Intuitive F2L': '🧱',
    '2-Sided PLL': '👀',
    'Find the Dishes': '🔍',
    'Spot the Impostor': '🕵️',
    'Progressive Reveal': '💡',
    'Build the Drink': '🧉',
    'One Swap Away': '🔄',
    'Family Template': '🧬',
    'Spot the Fallacies': '🔎',
    'Guard Check': '🛡️',
    'Spot the Devices': '🔍',
    'Effective vs. Misfire': '✨',
    'Spot the Tactics': '🔍',
    'Manipulation vs. Boundary': '🧭',
  };

  function iconFor(label: string): string {
    return NAV_ICONS[label] ?? '';
  }
</script>

<svelte:window onpointerdown={onWindowPointerDown} onkeydown={onWindowKeydown} />

<nav class="skill-nav" aria-label="Skills">
  {#each tree as node (node.label)}
    {#if node.kind === 'skill'}
      <button
        type="button"
        class="cat-btn"
        class:active={node.item.id === activeId}
        onclick={(e) => pick(node.item.id, e)}
      >
        {#if iconFor(node.label)}<span class="nav-ico" aria-hidden="true">{iconFor(node.label)}</span>{/if}{node.label}
      </button>
    {:else}
      <div class="cat-wrap">
        <button
          type="button"
          class="cat-btn"
          class:active={activeRoot === node.label || groupContainsActive(node)}
          class:open={openGroup === node.label}
          aria-expanded={openGroup === node.label}
          aria-haspopup="menu"
          onclick={(e) => toggleGroup(node.label, e)}
        >
          {#if iconFor(node.label)}<span class="nav-ico" aria-hidden="true">{iconFor(node.label)}</span>{/if}{node.label}<span class="chev" aria-hidden="true">▾</span>
        </button>

        {#if openGroup === node.label}
          <div class="dropdown" role="menu">
            {#each node.children as child (child.label)}
              {#if child.kind === 'skill'}
                <button
                  type="button"
                  role="menuitem"
                  class="menu-item"
                  class:active={child.item.id === activeId}
                  onclick={(e) => pick(child.item.id, e)}
                >
                  {#if iconFor(child.label)}<span class="nav-ico" aria-hidden="true">{iconFor(child.label)}</span>{/if}{child.label}
                </button>
              {:else}
                <div class="sub-group">
                  <span class="sub-label">{#if iconFor(child.label)}<span class="nav-ico" aria-hidden="true">{iconFor(child.label)}</span>{/if}{child.label}</span>
                  <div class="sub-items">
                    {#each child.children as leaf (leaf.label)}
                      {#if leaf.kind === 'skill'}
                        <button
                          type="button"
                          role="menuitem"
                          class="menu-item sub-item"
                          class:active={leaf.item.id === activeId}
                          onclick={(e) => pick(leaf.item.id, e)}
                        >
                          {#if iconFor(leaf.label)}<span class="nav-ico" aria-hidden="true">{iconFor(leaf.label)}</span>{/if}{leaf.label}
                        </button>
                      {/if}
                    {/each}
                  </div>
                </div>
              {/if}
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  {/each}

  <button
    type="button"
    class="palette-trigger"
    title="Switch skill (Ctrl+Alt+M)"
    aria-label="Search skills (Ctrl+Alt+M)"
    onclick={(e) => {
      e.stopPropagation();
      (e.currentTarget as HTMLElement).blur();
      paletteOpen = !paletteOpen;
    }}
  >
    ⌘
  </button>
</nav>

{#if paletteOpen}
  <div
    class="palette-backdrop"
    role="presentation"
    onpointerdown={(e) => {
      if (e.target === e.currentTarget) paletteOpen = false;
    }}
  >
    <div
      class="palette"
      role="dialog"
      tabindex="-1"
      aria-label="Switch skill"
    >
      <input
        bind:this={filterInput}
        type="text"
        class="palette-input"
        bind:value={query}
        placeholder="Jump to skill… (e.g. french accents, simplex, latex)"
        onkeydown={onFilterKeydown}
      />
      <div class="palette-list" role="listbox">
        {#each filtered as it, idx (it.id)}
          <button
            type="button"
            role="option"
            aria-selected={idx === highlight}
            class="palette-item"
            class:selected={idx === highlight}
            class:active={it.id === activeId}
            onmouseenter={() => (highlight = idx)}
            onclick={(e) => pick(it.id, e)}
          >
            <span class="p-path">{it.path.join(' / ')}</span>
            {#if it.id === activeId}<span class="p-cur">current</span>{/if}
          </button>
        {:else}
          <p class="palette-empty">No matching skills</p>
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  .skill-nav {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-wrap: wrap;
  }
  .cat-wrap {
    position: relative;
  }
  .cat-btn {
    font-size: 0.85rem;
    padding: 0.28rem 0.65rem;
    border-color: var(--border-strong);
    background: var(--panel);
    color: var(--fg);
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
  }
  .nav-ico {
    font-size: 0.92em;
    line-height: 1;
    margin-right: 0.28rem;
  }
  .cat-btn .nav-ico {
    margin-right: 0;
  }
  .cat-btn:hover,
  .cat-btn.open {
    border-color: #6b7280;
  }
  .cat-btn.active {
    border-color: var(--accent);
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 13%, transparent);
  }
  .chev {
    font-size: 0.7rem;
    opacity: 0.75;
  }
  .dropdown {
    position: absolute;
    top: calc(100% + 0.35rem);
    left: 0;
    z-index: 40;
    min-width: 11.5rem;
    padding: 0.35rem;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    background: var(--panel);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28);
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .menu-item {
    width: 100%;
    text-align: left;
    font-size: 0.85rem;
    padding: 0.35rem 0.6rem;
    border: 1px solid transparent;
    border-radius: 6px;
    background: none;
    color: var(--fg);
  }
  .menu-item:hover {
    background: var(--panel-alt);
  }
  .menu-item.active {
    color: var(--accent);
    border-color: color-mix(in srgb, var(--accent) 45%, transparent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
  }
  .sub-group {
    padding: 0.25rem 0.2rem 0.15rem;
    border-top: 1px solid var(--border);
    margin-top: 0.15rem;
  }
  .sub-label {
    display: block;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
    padding: 0.1rem 0.45rem 0.2rem;
  }
  .sub-items {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }
  .sub-item {
    padding-left: 0.9rem;
  }
  .palette-trigger {
    font-size: 0.82rem;
    padding: 0.28rem 0.5rem;
    border-color: var(--border-strong);
    color: var(--muted);
  }
  .palette-trigger:hover {
    color: var(--fg);
    border-color: var(--muted);
  }
  .palette-backdrop {
    position: fixed;
    inset: 0;
    z-index: 100;
    background: rgba(8, 10, 14, 0.55);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 12vh;
  }
  .palette {
    width: min(28rem, calc(100vw - 2rem));
    background: var(--panel);
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.35);
    overflow: hidden;
  }
  .palette-input {
    width: 100%;
    box-sizing: border-box;
    padding: 0.75rem 0.9rem;
    border: none;
    border-bottom: 1px solid #2a303d;
    background: transparent;
    color: var(--fg);
    font: 0.95rem system-ui, sans-serif;
    outline: none;
  }
  .palette-list {
    max-height: 20rem;
    overflow-y: auto;
    padding: 0.35rem;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }
  .palette-item {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.48rem 0.65rem;
    border: 1px solid transparent;
    border-radius: 6px;
    background: none;
    color: var(--fg);
    font-size: 0.88rem;
    text-align: left;
  }
  .palette-item.selected {
    background: var(--panel-alt);
  }
  .palette-item.active .p-path {
    color: var(--accent);
  }
  .p-cur {
    font-size: 0.72rem;
    color: var(--muted);
  }
  .palette-empty {
    margin: 0;
    padding: 0.8rem;
    text-align: center;
    color: var(--muted);
    font-size: 0.85rem;
  }
</style>
