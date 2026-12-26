<script module lang="ts">
  export interface TagGroup {
    label: string;
    tags: readonly { name: string; icon?: string; color?: string }[];
    selected: readonly string[];
    toggle: (name: string) => void;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    groups,
    note,
    onClear,
    options,
  }: {
    groups: readonly TagGroup[];
    /** For example "12 matching dishes". */
    note: string;
    onClear: () => void;
    /** Extra footer buttons, shown before "Clear filters". */
    options?: Snippet;
  } = $props();

  const anySelected = $derived(groups.some((g) => g.selected.length > 0));
</script>

<div class="drawer">
  {#each groups as group (group.label)}
    <div class="group">
      <span class="label">{group.label}</span>
      <div class="chips">
        {#each group.tags as tag (tag.name)}
          <button
            type="button"
            class="chip"
            class:selected={group.selected.includes(tag.name)}
            aria-pressed={group.selected.includes(tag.name)}
            style:--tone={tag.color}
            onclick={() => group.toggle(tag.name)}
          >
            {#if tag.icon}<span class="icon" aria-hidden="true">{tag.icon}</span>{/if}{tag.name}
          </button>
        {/each}
      </div>
    </div>
  {/each}
  <div class="foot">
    {@render options?.()}
    {#if anySelected}
      <button type="button" class="btn-mini" onclick={onClear}>Clear filters</button>
    {/if}
    <span class="note">{note}</span>
  </div>
</div>

<style>
  .drawer {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.7rem 0.8rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }
  .label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    min-width: 4.8rem;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.32rem;
    flex: 1;
  }
  .chip {
    --tone: var(--accent);
    background: var(--panel);
    color: var(--muted);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 0.2rem 0.62rem;
    font-size: 0.76rem;
    cursor: pointer;
  }
  .chip:hover {
    color: var(--fg);
    border-color: var(--muted);
  }
  .chip.selected {
    background: color-mix(in srgb, var(--tone) 18%, var(--panel));
    border-color: var(--tone);
    color: var(--fg);
    font-weight: 600;
  }
  .icon {
    margin-right: 0.3rem;
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding-top: 0.25rem;
    border-top: 1px solid var(--border);
  }
  .note {
    margin-left: auto;
    font-size: 0.76rem;
    color: var(--muted);
  }
</style>
