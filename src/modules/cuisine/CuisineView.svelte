<script lang="ts">
  import { syncedDemoSpeed } from '../../ui/workspace/demoSpeed.svelte';
  import ScorePill from '../../ui/workspace/ScorePill.svelte';
  import TagDrawer from '../../ui/workspace/TagDrawer.svelte';
  import '../../ui/workspace/workspace.css';
  import { CUISINE_TAGS, DISHES, STYLE_TAGS, type Dish } from './catalog';
  import type { CuisineModuleState } from './model';
  import {
    activeDishPool,
    advanceRevealClue,
    clearCuisineTags,
    cuisineStore,
    generateCuisineRound,
    setCuisineTopic,
    submitCuisineAnswer,
    toggleCuisineTag,
    toggleMatchAllTags,
    toggleOptionKey,
    toggleTagDrawer,
  } from './store.svelte';

  let { state: viewState, demo }: { state: CuisineModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== cuisineStore.topic) {
      setCuisineTopic(viewState.topic);
    }
  });

  const demoSpeed = syncedDemoSpeed();

  const pool = $derived(activeDishPool());
  const round = $derived(cuisineStore.activeRound);
  const selectedSet = $derived(new Set(cuisineStore.selectedKeys));

  // Track broken image URLs so offline/blocked loads fall back cleanly.
  let brokenImages = $state<Record<string, boolean>>({});

  // Copy-to-clipboard feedback (tracks which dish key was just copied).
  let copiedKey = $state<string | null>(null);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  async function copyDishName(name: string, key: string, e: MouseEvent) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = name;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copiedKey = key;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      if (copiedKey === key) copiedKey = null;
    }, 1200);
  }

  /** Clicking a candidate card toggles it unless the user just dragged to select text. */
  function handleDishCardClick(dishId: string) {
    if (cuisineStore.revealed) return;
    if (window.getSelection()?.toString()) return;
    toggleOptionKey(dishId);
  }

  const TAG_ICONS: Record<string, string> = {
    Italian: '🇮🇹',
    Japanese: '🇯🇵',
    Vietnamese: '🇻🇳',
    Mexican: '🇲🇽',
    French: '🇫🇷',
    Indian: '🇮🇳',
    Thai: '🇹🇭',
    Chinese: '🇨🇳',
    Mediterranean: '🫒',
    American: '🇺🇸',
    Korean: '🇰🇷',
    Spanish: '🇪🇸',
    British: '🇬🇧',
    German: '🇩🇪',
    'Latin American': '🌎',
    'Southeast Asian': '🥢',
    'Eastern European': '🥟',
    Pasta: '🍝',
    Noodles: '🍜',
    Rice: '🍚',
    Soup: '🍲',
    Seafood: '🦐',
    'Street Food': '🍢',
    'Fast Food': '🍔',
    Spicy: '🌶️',
    Vegetarian: '🥗',
    Dessert: '🍰',
  };

  function tagIcon(tag: string): string {
    return TAG_ICONS[tag] ?? '';
  }

  function tagGroup(label: string, tags: readonly string[]) {
    return {
      label,
      tags: tags.map((name) => ({ name, icon: tagIcon(name) })),
      selected: cuisineStore.selectedTags,
      toggle: toggleCuisineTag,
    };
  }

  // Single-pass Progressive Reveal timer (only in workspace mount `demo === false`).
  let revealPlaying = $state(false);
  let revealToken = 0;

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  async function playRevealOnce() {
    const r = cuisineStore.activeRound;
    if (!r || r.kind !== 'reveal' || cuisineStore.revealed) return;
    const myToken = ++revealToken;
    revealPlaying = true;
    cuisineStore.revealClueCount = 1;
    for (let i = 2; i <= r.clues.length; i++) {
      await sleep(Math.round(1400 / demoSpeed.current));
      if (myToken !== revealToken || cuisineStore.revealed) {
        revealPlaying = false;
        return;
      }
      if (cuisineStore.revealClueCount < i) {
        cuisineStore.revealClueCount = i;
      }
    }
    revealPlaying = false;
  }

  // Auto-start single-pass clue progression when a new Reveal round is generated.
  let lastAnimatedRound = 0;
  $effect(() => {
    if (demo) return;
    const rn = cuisineStore.round;
    const r = cuisineStore.activeRound;
    if (rn > 0 && rn !== lastAnimatedRound) {
      lastAnimatedRound = rn;
      revealToken += 1;
      revealPlaying = false;
      if (r?.kind === 'reveal') {
        playRevealOnce();
      }
    }
  });

  // Keyboard-first controls (workspace mount only).
  $effect(() => {
    if (demo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          (target.tagName === 'TEXTAREA' && !target.classList.contains('ime-sink')))
      ) {
        return;
      }

      const r = cuisineStore.activeRound;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (!r || cuisineStore.revealed) {
          generateCuisineRound();
        } else if (r.kind !== 'reveal') {
          submitCuisineAnswer();
        }
        return;
      }

      if (e.key === ' ') {
        if (!r) return;
        e.preventDefault();
        if (cuisineStore.revealed) {
          generateCuisineRound();
        } else if (r.kind === 'reveal') {
          advanceRevealClue();
        }
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && r?.kind === 'reveal' && !cuisineStore.revealed) {
        e.preventDefault();
        playRevealOnce();
        return;
      }

      if (r && !cuisineStore.revealed && /^[1-6]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (r.kind === 'match' && idx < r.candidates.length) {
          e.preventDefault();
          toggleOptionKey(r.candidates[idx].id);
        } else if (r.kind === 'impostor' && idx < r.options.length) {
          e.preventDefault();
          toggleOptionKey(r.options[idx]);
        } else if (r.kind === 'reveal' && idx < r.candidates.length) {
          e.preventDefault();
          toggleOptionKey(r.candidates[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function revealDishes(): Dish[] {
    if (!round || !cuisineStore.revealed) return [];
    if (round.kind === 'match') {
      const correctSet = new Set(round.correctIds);
      return round.candidates.filter((d) => correctSet.has(d.id));
    }
    return [round.dish];
  }

  function topicTitle(): string {
    if (cuisineStore.topic === 'match') return 'Find the Dishes';
    if (cuisineStore.topic === 'impostor') return 'Spot the Impostor';
    return 'Progressive Reveal';
  }

  function topicSubtitle(): string {
    if (cuisineStore.topic === 'match') {
      return 'Pick ALL dishes containing every listed ingredient (keys 1–5, Enter to submit).';
    }
    if (cuisineStore.topic === 'impostor') {
      return 'Flag the 1–2 impostor ingredients that do NOT belong in this dish (keys 1–6, Enter).';
    }
    return 'Clues drop from generic → signature. Press 1–5 as early as you recognize the dish!';
  }
</script>

{#if demo}
  <!-- Top control bar (mounted in App.svelte's demo stage) -->
  <div class="ws ws-bar">
    <div class="bar-row">
      <div class="bar-title">
        <strong>{topicTitle()}</strong>
        <span class="bar-sub">{topicSubtitle()}</span>
      </div>

      <div class="bar-actions">
        <button class="btn-primary" type="button" onclick={generateCuisineRound}>
          <span class="btn-ico" aria-hidden="true">{round ? '➡️' : '🎲'}</span>{round ? 'Next Round' : 'Generate'}
        </button>

        <button
          class="btn-filter"
          class:active={cuisineStore.showTagDrawer || cuisineStore.selectedTags.length > 0}
          type="button"
          onclick={toggleTagDrawer}
        >
          <span class="btn-ico" aria-hidden="true">🏷️</span>Tags: {cuisineStore.selectedTags.length === 0 ? 'All' : cuisineStore.selectedTags.length}
          ({pool.length}/{DISHES.length})
        </button>

        <ScorePill streak={cuisineStore.streak} solved={cuisineStore.solvedCount} attempts={cuisineStore.attemptCount} />
      </div>
    </div>

    {#if cuisineStore.showTagDrawer}
      <TagDrawer
        groups={[tagGroup('Cuisines', CUISINE_TAGS), tagGroup('Styles', STYLE_TAGS)]}
        note={`${pool.length} matching dish${pool.length === 1 ? '' : 'es'}`}
        onClear={clearCuisineTags}
      >
        {#snippet options()}
          <button type="button" class="btn-mini" onclick={toggleMatchAllTags}>
            Match: {cuisineStore.matchAllTags ? 'ALL tags (AND)' : 'ANY tag (OR)'}
          </button>
        {/snippet}
      </TagDrawer>
    {/if}
  </div>
{:else}
  <!-- Interactive workspace (mounted in App.svelte's user stage) -->
  <div class="ws ws-work">
    {#if !round}
      <div class="empty-state">
        <p class="empty-title">{topicTitle()}</p>
        <p class="empty-desc">
          {DISHES.length} iconic world dishes across {CUISINE_TAGS.length} cuisines.
          Filter by cuisine or style tags above, then press <strong>Generate</strong> (or <kbd>Enter</kbd>) to start.
        </p>
      </div>
    {:else}
      {#if cuisineStore.statusMsg}
        <div class="banner" class:ok={cuisineStore.statusMsg.kind === 'ok'} class:wrong={cuisineStore.statusMsg.kind === 'wrong'}>
          {cuisineStore.statusMsg.text}
        </div>
      {/if}

      <!-- MODE 1: FIND THE DISHES -->
      {#if round.kind === 'match'}
        <div class="prompt-card">
          <span class="prompt-label">Which dish(es) contain ALL of these ingredients?</span>
          <div class="ingredient-pills">
            {#each round.promptIngredients as ing (ing)}
              <span class="ing-pill">{ing}</span>
            {/each}
          </div>
        </div>

        <div class="candidate-grid">
          {#each round.candidates as dish, i (dish.id)}
            {@const isSelected = selectedSet.has(dish.id)}
            {@const isCorrect = round.correctIds.includes(dish.id)}
            {@const dishSet = new Set(dish.ingredients)}
            {@const copyId = `match-${dish.id}`}
            <div
              role="button"
              tabindex={cuisineStore.revealed ? -1 : 0}
              aria-disabled={cuisineStore.revealed}
              class="option-card"
              class:selected={isSelected && !cuisineStore.revealed}
              class:correct={cuisineStore.revealed && isCorrect}
              class:wrong={cuisineStore.revealed && isSelected && !isCorrect}
              class:missed={cuisineStore.revealed && !isSelected && isCorrect}
              class:disabled={cuisineStore.revealed}
              onclick={() => handleDishCardClick(dish.id)}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleDishCardClick(dish.id);
                }
              }}
            >
              <span class="key-badge">{i + 1}</span>
              <div class="option-body">
                <div class="option-head">
                  <span class="option-name selectable">{dish.name}</span>
                  <div class="option-meta">
                    <span class="option-cuisine">{#if tagIcon(dish.cuisine)}<span aria-hidden="true">{tagIcon(dish.cuisine)} </span>{/if}{dish.cuisine}</span>
                    <button
                      type="button"
                      class="btn-copy"
                      class:copied={copiedKey === copyId}
                      title="Copy dish name"
                      aria-label={`Copy ${dish.name}`}
                      onclick={(e) => copyDishName(dish.name, copyId, e)}
                    >
                      {copiedKey === copyId ? '✓' : '📋'}
                    </button>
                  </div>
                </div>
                {#if cuisineStore.revealed}
                  <div class="diff-pills">
                    {#each round.promptIngredients as ing (ing)}
                      {#if dishSet.has(ing)}
                        <span class="diff-hit">✓ {ing}</span>
                      {:else}
                        <span class="diff-miss">✗ {ing}</span>
                      {/if}
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
          {/each}
        </div>

        <div class="action-row">
          {#if !cuisineStore.revealed}
            <button
              type="button"
              class="btn-submit"
              disabled={cuisineStore.selectedKeys.length === 0}
              onclick={submitCuisineAnswer}
            >
              Check Answer <kbd>Enter</kbd>
            </button>
          {:else}
            <button type="button" class="btn-submit" onclick={generateCuisineRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          {/if}
        </div>
      {/if}

      <!-- MODE 2: SPOT THE IMPOSTOR -->
      {#if round.kind === 'impostor'}
        <div class="prompt-card">
          <span class="prompt-label">Flag the {round.impostors.length} impostor ingredient{round.impostors.length === 1 ? '' : 's'} that do NOT belong in:</span>
          <div class="dish-headline">
            <span class="dish-title selectable">{round.dish.name}</span>
            <button
              type="button"
              class="btn-copy"
              class:copied={copiedKey === `imp-${round.dish.id}`}
              title="Copy dish name"
              aria-label={`Copy ${round.dish.name}`}
              onclick={(e) => copyDishName(round.dish.name, `imp-${round.dish.id}`, e)}
            >
              {copiedKey === `imp-${round.dish.id}` ? '✓ Copied' : '📋 Copy'}
            </button>
            <div class="dish-tags">
              {#each round.dish.tags as t (t)}
                <span class="mini-tag">{#if tagIcon(t)}<span aria-hidden="true">{tagIcon(t)} </span>{/if}{t}</span>
              {/each}
            </div>
          </div>
        </div>

        <div class="ingredient-grid">
          {#each round.options as ing, i (ing)}
            {@const isSelected = selectedSet.has(ing)}
            {@const isImpostor = round.impostors.includes(ing)}
            <button
              type="button"
              class="option-card compact"
              class:selected={isSelected && !cuisineStore.revealed}
              class:correct={cuisineStore.revealed && isImpostor}
              class:wrong={cuisineStore.revealed && isSelected && !isImpostor}
              class:missed={cuisineStore.revealed && !isSelected && isImpostor}
              disabled={cuisineStore.revealed}
              onclick={() => toggleOptionKey(ing)}
            >
              <span class="key-badge">{i + 1}</span>
              <span class="option-name">{ing}</span>
              {#if cuisineStore.revealed}
                <span class="verdict-tag" class:imp={isImpostor}>
                  {isImpostor ? 'Impostor' : 'Authentic'}
                </span>
              {/if}
            </button>
          {/each}
        </div>

        <div class="action-row">
          {#if !cuisineStore.revealed}
            <button
              type="button"
              class="btn-submit"
              disabled={cuisineStore.selectedKeys.length === 0}
              onclick={submitCuisineAnswer}
            >
              Check Answer <kbd>Enter</kbd>
            </button>
          {:else}
            <button type="button" class="btn-submit" onclick={generateCuisineRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          {/if}
        </div>
      {/if}

      <!-- MODE 3: PROGRESSIVE REVEAL -->
      {#if round.kind === 'reveal'}
        <div class="prompt-card">
          <div class="reveal-head">
            <span class="prompt-label">
              Clues ({cuisineStore.revealClueCount} / {round.clues.length}) — generic → signature
            </span>
            {#if !cuisineStore.revealed}
              <div class="reveal-controls">
                <button
                  type="button"
                  class="btn-mini"
                  disabled={cuisineStore.revealClueCount >= round.clues.length}
                  onclick={advanceRevealClue}
                >
                  + Next Clue <kbd>Space</kbd>
                </button>
                <button type="button" class="btn-mini" onclick={playRevealOnce}>
                  {revealPlaying ? '↻ Restart' : '↻ Replay'}
                </button>
              </div>
            {/if}
          </div>

          <div class="ingredient-pills">
            {#each round.clues.slice(0, cuisineStore.revealClueCount) as clue, idx (clue)}
              <span class="ing-pill" class:latest={idx === cuisineStore.revealClueCount - 1 && !cuisineStore.revealed}>
                {clue}
              </span>
            {/each}
            {#if !cuisineStore.revealed}
              {#each round.clues.slice(cuisineStore.revealClueCount) as _hidden, j (j)}
                <span class="ing-pill hidden-clue">?</span>
              {/each}
            {/if}
          </div>
        </div>

        <div class="candidate-grid">
          {#each round.candidates as dish, i (dish.id)}
            {@const isSelected = selectedSet.has(dish.id)}
            {@const isTarget = dish.id === round.dish.id}
            {@const copyId = `rev-${dish.id}`}
            <div
              role="button"
              tabindex={cuisineStore.revealed ? -1 : 0}
              aria-disabled={cuisineStore.revealed}
              class="option-card"
              class:correct={cuisineStore.revealed && isTarget}
              class:wrong={cuisineStore.revealed && isSelected && !isTarget}
              class:disabled={cuisineStore.revealed}
              onclick={() => handleDishCardClick(dish.id)}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleDishCardClick(dish.id);
                }
              }}
            >
              <span class="key-badge">{i + 1}</span>
              <div class="option-body">
                <div class="option-head">
                  <span class="option-name selectable">{dish.name}</span>
                  <div class="option-meta">
                    <span class="option-cuisine">{#if tagIcon(dish.cuisine)}<span aria-hidden="true">{tagIcon(dish.cuisine)} </span>{/if}{dish.cuisine}</span>
                    <button
                      type="button"
                      class="btn-copy"
                      class:copied={copiedKey === copyId}
                      title="Copy dish name"
                      aria-label={`Copy ${dish.name}`}
                      onclick={(e) => copyDishName(dish.name, copyId, e)}
                    >
                      {copiedKey === copyId ? '✓' : '📋'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          {/each}
        </div>

        {#if cuisineStore.revealed}
          <div class="action-row">
            <button type="button" class="btn-submit" onclick={generateCuisineRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          </div>
        {/if}
      {/if}

      <!-- PHOTO REVEAL GALLERY -->
      {#if cuisineStore.revealed}
        <div class="reveal-gallery">
          {#each revealDishes() as dish (dish.id)}
            <figure class="photo-card">
              {#if dish.image && !brokenImages[dish.id]}
                <img
                  src={dish.image}
                  alt={dish.name}
                  loading="lazy"
                  referrerpolicy="no-referrer"
                  onerror={() => {
                    brokenImages = { ...brokenImages, [dish.id]: true };
                  }}
                />
              {:else}
                <div class="photo-fallback">🍽️ {dish.name}</div>
              {/if}
              <figcaption>
                <div class="cap-head">
                  <strong class="selectable">{dish.name}</strong>
                  <div class="option-meta">
                    <span class="cap-cuisine">{#if tagIcon(dish.cuisine)}<span aria-hidden="true">{tagIcon(dish.cuisine)} </span>{/if}{dish.cuisine}</span>
                    <button
                      type="button"
                      class="btn-copy"
                      class:copied={copiedKey === `gal-${dish.id}`}
                      title="Copy dish name"
                      aria-label={`Copy ${dish.name}`}
                      onclick={(e) => copyDishName(dish.name, `gal-${dish.id}`, e)}
                    >
                      {copiedKey === `gal-${dish.id}` ? '✓' : '📋'}
                    </button>
                  </div>
                </div>
                <div class="cap-ings selectable">{dish.ingredients.join(' · ')}</div>
              </figcaption>
            </figure>
          {/each}
        </div>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .reveal-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .reveal-controls {
    display: flex;
    gap: 0.4rem;
  }

  .ing-pill.latest {
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 45%, transparent);
  }

  .ing-pill.hidden-clue {
    background: var(--panel);
    border-color: var(--border);
    color: var(--muted);
    min-width: 2.2rem;
    text-align: center;
  }

  .dish-headline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
  }

  .dish-title {
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--fg);
  }

  .dish-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }

  .mini-tag {
    font-size: 0.72rem;
    padding: 0.14rem 0.5rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--muted);
  }

  .candidate-grid {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .ingredient-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    gap: 0.48rem;
  }

  .selectable {
    user-select: text;
    -webkit-user-select: text;
    cursor: text;
  }

  .option-meta {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    flex-shrink: 0;
  }

  .btn-copy {
    background: var(--panel);
    color: var(--muted);
    border: 1px solid var(--border);
    border-radius: 5px;
    padding: 0.12rem 0.38rem;
    font-size: 0.74rem;
    line-height: 1.2;
    cursor: pointer;
    transition: border-color 0.12s, color 0.12s;
  }

  .btn-copy:hover {
    color: var(--fg);
    border-color: var(--muted);
  }

  .btn-copy.copied {
    color: #2ecc71;
    border-color: #2ecc71;
  }

  .option-card.compact .option-name {
    text-transform: capitalize;
  }

  .option-body {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    flex: 1;
    min-width: 0;
  }

  .option-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .option-cuisine {
    font-size: 0.76rem;
    color: var(--muted);
    flex-shrink: 0;
  }

  .diff-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }

  .diff-hit {
    font-size: 0.74rem;
    color: #2ecc71;
    padding: 0.08rem 0.42rem;
    border-radius: 4px;
    background: color-mix(in srgb, #2ecc71 12%, transparent);
  }

  .diff-miss {
    font-size: 0.74rem;
    color: #ff7675;
    text-decoration: line-through;
    padding: 0.08rem 0.42rem;
    border-radius: 4px;
    background: color-mix(in srgb, #e74c3c 12%, transparent);
  }

  .verdict-tag {
    margin-left: auto;
    font-size: 0.72rem;
    font-weight: 650;
    padding: 0.12rem 0.45rem;
    border-radius: 4px;
    color: #2ecc71;
    background: color-mix(in srgb, #2ecc71 12%, transparent);
  }

  .verdict-tag.imp {
    color: #ff7675;
    background: color-mix(in srgb, #e74c3c 14%, transparent);
  }

  .cap-cuisine {
    font-size: 0.74rem;
    color: var(--muted);
  }

  .cap-ings {
    font-size: 0.77rem;
    color: var(--muted);
    line-height: 1.4;
    text-transform: capitalize;
  }
</style>
