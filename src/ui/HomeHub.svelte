<script lang="ts">
  import { onMount } from 'svelte';
  import { moduleSummaries, type ModuleProgressSummary } from '../core/storage';
  import type { SkillEntry } from '../modules';

  let {
    items,
    activeId,
    onSelect,
    onClose,
    onExport,
    onImport,
  }: {
    items: SkillEntry[];
    activeId: string;
    onSelect: (id: string) => void;
    onClose: () => void;
    onExport: () => void;
    onImport: (file: File) => void;
  } = $props();

  let stats = $state<Map<string, ModuleProgressSummary>>(new Map());
  let copiedId = $state<string | null>(null);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  let fileInput: HTMLInputElement;

  const CAT_ICONS: Record<string, string> = {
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
  };

  const groups = $derived.by(() => {
    const map = new Map<string, SkillEntry[]>();
    for (const it of items) {
      const cat = it.path[0] ?? 'Other';
      const arr = map.get(cat) ?? [];
      arr.push(it);
      map.set(cat, arr);
    }
    return [...map.entries()].map(([name, entries]) => ({
      name,
      icon: CAT_ICONS[name] ?? '📘',
      entries,
    }));
  });

  const totalAttempts = $derived([...stats.values()].reduce((acc, s) => acc + s.attempts, 0));

  onMount(async () => {
    stats = await moduleSummaries(items.map((it) => it.id));
  });

  async function copyShareUrl(id: string, e: MouseEvent) {
    e.stopPropagation();
    const url = `${window.location.origin}${window.location.pathname}#skill=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    copiedId = id;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      if (copiedId === id) copiedId = null;
    }, 1200);
  }
</script>

<section class="hub" aria-label="All KeyKata skills">
  <div class="hub-head">
    <div>
      <h2>Welcome to KeyKata</h2>
      <p class="hub-sub">
        Visual, keyboard-first active-recall trainer across {groups.length} categories and {items.length} skills.
        {#if totalAttempts > 0}
          <span class="hub-total">Lifetime: {totalAttempts} completed item{totalAttempts === 1 ? '' : 's'}</span>
        {/if}
      </p>
    </div>

    <div class="hub-actions">
      <button type="button" class="btn-sec" onclick={onExport}>Export JSON</button>
      <button type="button" class="btn-sec" onclick={() => fileInput.click()}>Import JSON</button>
      <input
        bind:this={fileInput}
        type="file"
        accept="application/json"
        hidden
        onchange={(e) => {
          const f = (e.currentTarget as HTMLInputElement).files?.[0];
          if (f) onImport(f);
        }}
      />
      <button type="button" class="btn-close" onclick={onClose}>Back to skill</button>
    </div>
  </div>

  <div class="hub-grid">
    {#each groups as group (group.name)}
      <div class="cat-card">
        <h3><span aria-hidden="true">{group.icon} </span>{group.name}</h3>
        <div class="skill-list">
          {#each group.entries as entry (entry.id)}
            {@const st = stats.get(entry.id)}
            {@const label = entry.path.length > 1 ? entry.path.slice(1).join(' / ') : entry.title}
            <div
              role="button"
              tabindex="0"
              class="skill-row"
              class:active={entry.id === activeId}
              onclick={() => onSelect(entry.id)}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(entry.id);
                }
              }}
            >
              <div class="skill-info">
                <div class="skill-title-row">
                  <strong>{label}</strong>
                  {#if st && st.attempts > 0}
                    <span class="stat-pill" title="Lifetime completed · clean accuracy">
                      {st.attempts} · {Math.round((st.clean / st.attempts) * 100)}%
                    </span>
                  {/if}
                </div>
                {#if entry.guide?.summary}
                  <span class="skill-desc">{entry.guide.summary}</span>
                {/if}
              </div>

              <button
                type="button"
                class="btn-link"
                title="Copy direct link to this skill"
                aria-label={`Copy link to ${entry.title}`}
                onclick={(e) => copyShareUrl(entry.id, e)}
              >
                {copiedId === entry.id ? '✓' : '🔗'}
              </button>
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</section>

<style>
  .hub {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
  }

  .hub-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1rem 1.15rem;
    border-radius: 10px;
    background: var(--panel);
    border: 1px solid var(--border);
  }

  .hub-head h2 {
    margin: 0 0 0.25rem;
    font-size: 1.15rem;
  }

  .hub-sub {
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
  }

  .hub-total {
    margin-left: 0.45rem;
    color: var(--accent);
    font-weight: 600;
  }

  .hub-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }

  .btn-sec {
    font-size: 0.8rem;
    padding: 0.3rem 0.68rem;
    border-color: var(--border-strong);
    background: var(--bg);
    color: var(--fg);
  }

  .btn-close {
    font-size: 0.8rem;
    padding: 0.3rem 0.75rem;
    border: none;
    background: var(--accent);
    color: #0b0d12;
    font-weight: 650;
  }

  .hub-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(17.5rem, 1fr));
    gap: 0.85rem;
  }

  .cat-card {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.9rem 1rem;
    border-radius: 10px;
    background: var(--panel);
    border: 1px solid var(--border);
  }

  .cat-card h3 {
    margin: 0;
    font-size: 0.94rem;
    color: var(--fg);
  }

  .skill-list {
    display: flex;
    flex-direction: column;
    gap: 0.42rem;
  }

  .skill-row {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.52rem 0.65rem;
    border-radius: 7px;
    background: var(--bg);
    border: 1px solid var(--border);
    cursor: pointer;
    transition: border-color 0.12s;
  }

  .skill-row:hover {
    border-color: var(--muted);
  }

  .skill-row.active {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 10%, var(--bg));
  }

  .skill-info {
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
    flex: 1;
    min-width: 0;
  }

  .skill-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
  }

  .stat-pill {
    font-size: 0.7rem;
    padding: 0.06rem 0.4rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--accent);
    font-weight: 600;
  }

  .skill-desc {
    font-size: 0.75rem;
    color: var(--muted);
    line-height: 1.38;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .btn-link {
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    border-radius: 5px;
    padding: 0.14rem 0.36rem;
    font-size: 0.72rem;
    flex-shrink: 0;
  }
  .btn-link:hover {
    color: var(--fg);
    border-color: var(--muted);
  }
</style>
