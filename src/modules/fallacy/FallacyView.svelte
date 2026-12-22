<script lang="ts">
  import { loadSettings, type Settings } from '../../core/settings';
  import { GUARD_PASSAGES, SPOT_PASSAGES } from './catalog';
  import { splitTextBySpans } from './engine';
  import type { FallacyModuleState } from './model';
  import {
    activePassagePool,
    clearFallacyFilters,
    fallacyStore,
    generateFallacyRound,
    setFallacyPlayMode,
    setFallacyTopic,
    submitGuardChoice,
    submitSpotAnswer,
    toggleCategoryFilter,
    toggleDomainFilter,
    toggleFilterDrawer,
    toggleSpotFallacy,
    toggleSpotValid,
  } from './store.svelte';
  import {
    CATEGORY_BY_NAME,
    DOMAIN_ICONS,
    FALLACY_BY_ID,
    FALLACY_CATEGORIES,
    FALLACY_DOMAINS,
    type FallacyCategory,
    type FallacyDef,
  } from './taxonomy';

  let { state: viewState, demo }: { state: FallacyModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== fallacyStore.topic) {
      setFallacyTopic(viewState.topic);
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

  const baseCount = $derived(fallacyStore.topic === 'spot' ? SPOT_PASSAGES.length : GUARD_PASSAGES.length);
  const pool = $derived(activePassagePool());
  const round = $derived(fallacyStore.activeRound);
  const selectedSet = $derived(new Set(fallacyStore.selectedIds));
  const filterCount = $derived(fallacyStore.selectedCategories.length + fallacyStore.selectedDomains.length);

  // Single-pass Demo animation (workspace mount only)
  let demoPlaying = $state(false);
  let demoToken = 0;

  // Quick 1-click definition card for any fallacy name the user clicks `?` on.
  let inspectedDef = $state<FallacyDef | null>(null);

  function toggleInspectDef(def: FallacyDef | undefined, e: MouseEvent) {
    e.stopPropagation();
    if (!def) return;
    inspectedDef = inspectedDef?.id === def.id ? null : def;
  }

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  async function playDemoOnce() {
    const r = fallacyStore.activeRound;
    if (!r) return;
    const myToken = ++demoToken;
    demoPlaying = true;
    fallacyStore.demoVisibleCount = 0;
    fallacyStore.revealed = false;

    const totalFindings = r.passage.findings.length;
    await sleep(Math.round(700 / demoSpeed));
    if (myToken !== demoToken) return;

    for (let i = 1; i <= totalFindings; i++) {
      fallacyStore.demoVisibleCount = i;
      await sleep(Math.round(1300 / demoSpeed));
      if (myToken !== demoToken) return;
    }
    fallacyStore.revealed = true;
    demoPlaying = false;
  }

  let lastAnimatedRound = 0;
  $effect(() => {
    if (demo) return;
    const rn = fallacyStore.round;
    if (rn > 0 && rn !== lastAnimatedRound) {
      lastAnimatedRound = rn;
      demoToken += 1;
      demoPlaying = false;
      if (fallacyStore.playMode === 'demo' && fallacyStore.activeRound) {
        playDemoOnce();
      }
    }
  });

  // Keyboard-first controls (workspace mount only)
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

      const r = fallacyStore.activeRound;

      if (e.key === 'Escape' && inspectedDef) {
        e.preventDefault();
        inspectedDef = null;
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (!r || fallacyStore.revealed) {
          generateFallacyRound();
        } else if (fallacyStore.playMode === 'practice' && r.kind === 'spot') {
          if (fallacyStore.selectedIds.length > 0 || fallacyStore.markedValid) {
            submitSpotAnswer();
          }
        }
        return;
      }

      if (e.key === ' ' && r && fallacyStore.revealed) {
        e.preventDefault();
        generateFallacyRound();
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && r && fallacyStore.playMode === 'demo') {
        e.preventDefault();
        playDemoOnce();
        return;
      }

      if (!r || fallacyStore.revealed || fallacyStore.playMode === 'demo') return;

      if (r.kind === 'spot') {
        if (e.key === '0') {
          e.preventDefault();
          toggleSpotValid();
          return;
        }
        if (/^[1-6]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < r.options.length) {
            e.preventDefault();
            toggleSpotFallacy(r.options[idx].id);
          }
        }
      } else if (r.kind === 'guard') {
        if (e.key === '1') {
          e.preventDefault();
          submitGuardChoice('fallacy');
        } else if (e.key === '2') {
          e.preventDefault();
          submitGuardChoice('valid');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function catColor(cat: FallacyCategory): string {
    return CATEGORY_BY_NAME.get(cat)?.color ?? '#7dd3fc';
  }

  function catIcon(cat: FallacyCategory): string {
    return CATEGORY_BY_NAME.get(cat)?.icon ?? '⚖️';
  }

  const highlightedSegments = $derived.by(() => {
    if (!round) return [];
    const showCount =
      fallacyStore.playMode === 'demo'
        ? fallacyStore.demoVisibleCount
        : fallacyStore.revealed
          ? round.passage.findings.length
          : 0;
    return splitTextBySpans(round.passage.text, round.passage.findings, showCount);
  });

  const visibleFindings = $derived.by(() => {
    if (!round) return [];
    if (fallacyStore.playMode === 'demo') {
      return round.passage.findings.slice(0, fallacyStore.demoVisibleCount);
    }
    return fallacyStore.revealed ? round.passage.findings : [];
  });
</script>

{#if demo}
  <!-- Top control bar -->
  <div class="fallacy-bar">
    <div class="bar-row">
      <div class="bar-title">
        <strong>{fallacyStore.topic === 'spot' ? 'Spot the Fallacies' : 'Guard Check: Fallacy or Valid?'}</strong>
        <span class="bar-sub">
          {#if fallacyStore.playMode === 'demo'}
            Demo mode — watch fallacious spans highlight step-by-step with category, problem, and fix.
          {:else if fallacyStore.topic === 'spot'}
            Pick ALL fallacies present (keys 1–6), or press 0 if the reasoning is valid, then Enter.
          {:else}
            Decide whether the passage commits the named fallacy (1) or if the guard holds (2).
          {/if}
        </span>
      </div>

      <div class="bar-actions">
        <div class="mode-seg" role="group" aria-label="Mode">
          <button
            type="button"
            class:active={fallacyStore.playMode === 'demo'}
            onclick={() => setFallacyPlayMode('demo')}
          >
            🎬 Demo
          </button>
          <button
            type="button"
            class:active={fallacyStore.playMode === 'practice'}
            onclick={() => setFallacyPlayMode('practice')}
          >
            🎯 Practice
          </button>
        </div>

        <button class="btn-primary" type="button" onclick={generateFallacyRound}>
          <span class="btn-ico" aria-hidden="true">{round ? '➡️' : '🎲'}</span>{round ? 'Next Round' : 'Generate'}
        </button>

        <button
          class="btn-filter"
          class:active={fallacyStore.showFilterDrawer || filterCount > 0}
          type="button"
          onclick={toggleFilterDrawer}
        >
          <span class="btn-ico" aria-hidden="true">🏷️</span>Filters{filterCount > 0 ? `: ${filterCount}` : ''}
          ({pool.length}/{baseCount})
        </button>

        {#if fallacyStore.attemptCount > 0}
          <span class="score-pill" title="Streak · Solved / Attempts">
            🔥 {fallacyStore.streak} · {fallacyStore.solvedCount}/{fallacyStore.attemptCount}
          </span>
        {/if}
      </div>
    </div>

    {#if fallacyStore.showFilterDrawer}
      <div class="filter-drawer">
        <div class="filter-group">
          <span class="filter-label">Categories</span>
          <div class="chips">
            {#each FALLACY_CATEGORIES as cat (cat.name)}
              <button
                type="button"
                class="chip"
                class:selected={fallacyStore.selectedCategories.includes(cat.name)}
                style:--cat-color={cat.color}
                onclick={() => toggleCategoryFilter(cat.name)}
              >
                <span aria-hidden="true">{cat.icon} </span>{cat.name}
              </button>
            {/each}
          </div>
        </div>

        <div class="filter-group">
          <span class="filter-label">Domains</span>
          <div class="chips">
            {#each FALLACY_DOMAINS as dom (dom)}
              <button
                type="button"
                class="chip"
                class:selected={fallacyStore.selectedDomains.includes(dom)}
                onclick={() => toggleDomainFilter(dom)}
              >
                <span aria-hidden="true">{DOMAIN_ICONS[dom]} </span>{dom}
              </button>
            {/each}
          </div>
        </div>

        <div class="filter-foot">
          {#if filterCount > 0}
            <button type="button" class="btn-mini" onclick={clearFallacyFilters}>Clear filters</button>
          {/if}
          <span class="pool-note">{pool.length} matching passage{pool.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    {/if}
  </div>
{:else}
  <!-- Interactive workspace -->
  <div class="fallacy-work">
    {#if !round}
      <div class="empty-state">
        <p class="empty-title">
          {fallacyStore.topic === 'spot' ? '🔎 Spot the Fallacies' : '🛡️ Guard Check: Fallacy or Valid?'}
        </p>
        <p class="empty-desc">
          26 core fallacies across 8 categories · {baseCount} curated passages (with multi-fallacy arguments & valid controls).
          Choose <strong>Demo</strong> or <strong>Practice</strong> above, then press <strong>Generate</strong> (or <kbd>Enter</kbd>).
        </p>
      </div>
    {:else}
      {#if fallacyStore.statusMsg}
        <div class="banner" class:ok={fallacyStore.statusMsg.kind === 'ok'} class:wrong={fallacyStore.statusMsg.kind === 'wrong'}>
          {fallacyStore.statusMsg.text}
        </div>
      {/if}

      <!-- PASSAGE CARD WITH INLINE HIGHLIGHTED SPANS -->
      <div class="passage-card">
        <div class="passage-meta">
          <span class="domain-pill">
            <span aria-hidden="true">{DOMAIN_ICONS[round.passage.domain]} </span>{round.passage.domain}
          </span>
          {#if round.passage.source !== 'curated'}
            <span class="source-pill">Adapted from {round.passage.source}</span>
          {/if}
          {#if fallacyStore.playMode === 'demo'}
            <button type="button" class="btn-mini replay-btn" onclick={playDemoOnce}>
              {demoPlaying ? '↻ Restart' : '↻ Replay'} <kbd>R</kbd>
            </button>
          {/if}
        </div>

        <blockquote class="passage-text">
          {#each highlightedSegments as seg, idx (idx)}
            {#if seg.finding}
              {@const def = FALLACY_BY_ID.get(seg.finding.fallacy)}
              {@const color = def ? catColor(def.category) : '#7dd3fc'}
              <mark class="span-hl" style:--hl-color={color}>
                {seg.text}<sup class="span-num">{(seg.findingIndex ?? 0) + 1}</sup>
              </mark>
            {:else}
              {seg.text}
            {/if}
          {/each}
        </blockquote>
      </div>

      <!-- MODE 1: SPOT THE FALLACIES -->
      {#if round.kind === 'spot' && fallacyStore.playMode === 'practice'}
        <div class="options-grid">
          {#each round.options as opt, i (opt.id)}
            {@const isSelected = selectedSet.has(opt.id)}
            {@const isCorrect = round.correctIds.includes(opt.id)}
            {@const cColor = catColor(opt.category)}
            <div
              role="button"
              tabindex={fallacyStore.revealed ? -1 : 0}
              aria-disabled={fallacyStore.revealed}
              class="opt-card"
              class:selected={isSelected && !fallacyStore.revealed}
              class:correct={fallacyStore.revealed && isCorrect}
              class:wrong={fallacyStore.revealed && isSelected && !isCorrect}
              class:missed={fallacyStore.revealed && !isSelected && isCorrect}
              class:disabled={fallacyStore.revealed}
              onclick={() => !fallacyStore.revealed && toggleSpotFallacy(opt.id)}
              onkeydown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !fallacyStore.revealed) {
                  e.preventDefault();
                  toggleSpotFallacy(opt.id);
                }
              }}
            >
              <span class="key-badge">{i + 1}</span>
              <div class="opt-body">
                <span class="opt-name">{opt.name}</span>
                {#if fallacyStore.revealed}
                  <span class="cat-badge" style:--cat-color={cColor}>
                    <span aria-hidden="true">{catIcon(opt.category)} </span>{opt.category}
                  </span>
                {/if}
              </div>
              <button
                type="button"
                class="btn-def"
                class:active={inspectedDef?.id === opt.id}
                title={`What is ${opt.name}?`}
                aria-label={`Define ${opt.name}`}
                onclick={(e) => toggleInspectDef(opt, e)}
              >
                ?
              </button>
            </div>
          {/each}
        </div>

        <div class="spot-footer">
          <button
            type="button"
            class="opt-valid"
            class:selected={fallacyStore.markedValid && !fallacyStore.revealed}
            class:correct={fallacyStore.revealed && round.correctIds.length === 0}
            class:wrong={fallacyStore.revealed && fallacyStore.markedValid && round.correctIds.length > 0}
            disabled={fallacyStore.revealed}
            onclick={toggleSpotValid}
          >
            <span class="key-badge">0</span>
            <span>No fallacy — valid reasoning</span>
          </button>

          {#if !fallacyStore.revealed}
            <button
              type="button"
              class="btn-submit"
              disabled={fallacyStore.selectedIds.length === 0 && !fallacyStore.markedValid}
              onclick={submitSpotAnswer}
            >
              Check Answer <kbd>Enter</kbd>
            </button>
          {:else}
            <button type="button" class="btn-submit" onclick={generateFallacyRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          {/if}
        </div>
      {/if}

      <!-- MODE 2: GUARD CHECK -->
      {#if round.kind === 'guard'}
        {@const cColor = catColor(round.suspect.category)}
        <div class="guard-prompt">
          <span>Does this passage commit</span>
          <button
            type="button"
            class="name-def-btn"
            title={`Click to see what ${round.suspect.name} means`}
            onclick={(e) => toggleInspectDef(round.suspect, e)}
          >
            <strong>{round.suspect.name}</strong>
            <span class="mini-q" aria-hidden="true">?</span>
          </button>
          <span class="cat-badge" style:--cat-color={cColor}>
            <span aria-hidden="true">{catIcon(round.suspect.category)} </span>{round.suspect.category}
          </span>
          <span>?</span>
        </div>

        {#if fallacyStore.playMode === 'practice'}
          <div class="guard-choices">
            <button
              type="button"
              class="opt-card guard-btn"
              class:correct={fallacyStore.revealed && round.isFallacy}
              class:wrong={fallacyStore.revealed && fallacyStore.guardChoice === 'fallacy' && !round.isFallacy}
              disabled={fallacyStore.revealed}
              onclick={() => submitGuardChoice('fallacy')}
            >
              <span class="key-badge">1</span>
              <span class="opt-name">⚠️ Yes — commits {round.suspect.name}</span>
            </button>

            <button
              type="button"
              class="opt-card guard-btn"
              class:correct={fallacyStore.revealed && !round.isFallacy}
              class:wrong={fallacyStore.revealed && fallacyStore.guardChoice === 'valid' && round.isFallacy}
              disabled={fallacyStore.revealed}
              onclick={() => submitGuardChoice('valid')}
            >
              <span class="key-badge">2</span>
              <span class="opt-name">🛡️ No — valid reasoning (guard holds)</span>
            </button>
          </div>
        {/if}

        {#if fallacyStore.revealed && round.passage.guardExplanation}
          <div class="guard-explain" class:is-valid={!round.isFallacy}>
            <div class="explain-head">
              <strong>{round.isFallacy ? `⚠️ Fallacy: ${round.suspect.name}` : `🛡️ Guard holds (not ${round.suspect.name})`}</strong>
              <span class="cat-badge" style:--cat-color={cColor}>
                <span aria-hidden="true">{catIcon(round.suspect.category)} </span>{round.suspect.category}
              </span>
            </div>
            <p>{round.passage.guardExplanation}</p>
            <p class="guard-rule"><em>Rule:</em> {round.suspect.guard}</p>
          </div>
        {/if}

        {#if fallacyStore.revealed || fallacyStore.playMode === 'demo'}
          <div class="action-row">
            <button type="button" class="btn-submit" onclick={generateFallacyRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          </div>
        {/if}
      {/if}

      <!-- 1-CLICK FALLACY DEFINITION CARD -->
      {#if inspectedDef}
        {@const dColor = catColor(inspectedDef.category)}
        <aside class="def-card" style:--cat-color={dColor} aria-label={`Definition of ${inspectedDef.name}`}>
          <div class="def-head">
            <strong>{inspectedDef.name}</strong>
            <span class="cat-badge" style:--cat-color={dColor}>
              <span aria-hidden="true">{catIcon(inspectedDef.category)} </span>{inspectedDef.category}
            </span>
            <button type="button" class="btn-mini def-close" aria-label="Close definition" onclick={() => (inspectedDef = null)}>
              ✕
            </button>
          </div>
          <p class="def-meaning">{inspectedDef.shortDef}</p>
          <p class="def-example"><strong>Example:</strong> {inspectedDef.example}</p>
          <p class="def-guard"><strong>Guard:</strong> {inspectedDef.guard}</p>
        </aside>
      {/if}

      <!-- REVEALED FINDINGS BREAKDOWN (Demo & Spot Reveal) -->
      {#if visibleFindings.length > 0}
        <div class="findings-list">
          {#each visibleFindings as f, idx (f.fallacy)}
            {@const def = FALLACY_BY_ID.get(f.fallacy)}
            {@const cat = def?.category ?? 'Attacks'}
            {@const cColor = catColor(cat)}
            <div class="finding-card" style:--cat-color={cColor}>
              <div class="finding-head">
                <span class="finding-num">{idx + 1}</span>
                <button
                  type="button"
                  class="name-def-btn"
                  title={`Click to see what ${def?.name ?? f.fallacy} means`}
                  onclick={(e) => toggleInspectDef(def, e)}
                >
                  <strong>{def?.name ?? f.fallacy}</strong>
                  <span class="mini-q" aria-hidden="true">?</span>
                </button>
                <span class="cat-badge" style:--cat-color={cColor}>
                  <span aria-hidden="true">{catIcon(cat)} </span>{cat}
                </span>
              </div>
              <p class="finding-quote">“{f.span}”</p>
              <p class="finding-line"><strong>Problem:</strong> {f.problem}</p>
              <p class="finding-line"><strong>Fix:</strong> {f.fix}</p>
            </div>
          {/each}
        </div>
      {:else if fallacyStore.revealed && round.kind === 'spot' && round.correctIds.length === 0}
        <div class="guard-explain is-valid">
          <strong>🛡️ Valid Reasoning — No Fallacy</strong>
          <p>{round.passage.validReason ?? 'This passage supports its claim without committing a logical fallacy.'}</p>
        </div>
      {/if}

      {#if fallacyStore.playMode === 'demo' && round.kind === 'spot' && fallacyStore.revealed}
        <div class="action-row">
          <button type="button" class="btn-submit" onclick={generateFallacyRound}>
            Next Round <kbd>Enter</kbd>
          </button>
        </div>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .fallacy-bar {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    width: 100%;
  }

  .bar-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .bar-title {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .bar-title strong {
    font-size: 0.98rem;
    color: var(--fg);
  }

  .bar-sub {
    font-size: 0.8rem;
    color: var(--muted);
  }

  .bar-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .mode-seg {
    display: inline-flex;
    border: 1px solid var(--border);
    border-radius: 6px;
    overflow: hidden;
    background: var(--bg);
  }

  .mode-seg button {
    border: none;
    border-radius: 0;
    padding: 0.34rem 0.68rem;
    font-size: 0.8rem;
    color: var(--muted);
    background: transparent;
  }

  .mode-seg button.active {
    background: color-mix(in srgb, var(--accent) 18%, var(--bg));
    color: var(--fg);
    font-weight: 650;
  }

  .btn-primary {
    background: var(--accent);
    color: #0b0d12;
    border: none;
    border-radius: 6px;
    padding: 0.4rem 0.88rem;
    font-weight: 650;
    font-size: 0.84rem;
    cursor: pointer;
  }

  .btn-filter {
    background: var(--panel);
    color: var(--fg);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.36rem 0.72rem;
    font-size: 0.8rem;
    cursor: pointer;
  }
  .btn-filter.active {
    border-color: var(--accent);
    color: var(--accent);
  }

  .btn-ico {
    margin-right: 0.28rem;
  }

  .score-pill {
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.26rem 0.58rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
  }

  .filter-drawer {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.7rem 0.8rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .filter-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .filter-label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    min-width: 5.2rem;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.32rem;
    flex: 1;
  }

  .chip {
    background: var(--panel);
    color: var(--muted);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 0.2rem 0.6rem;
    font-size: 0.76rem;
    cursor: pointer;
  }
  .chip.selected {
    background: color-mix(in srgb, var(--cat-color, var(--accent)) 18%, var(--panel));
    border-color: var(--cat-color, var(--accent));
    color: var(--fg);
    font-weight: 600;
  }

  .filter-foot {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-top: 0.25rem;
    border-top: 1px solid var(--border);
  }

  .pool-note {
    margin-left: auto;
    font-size: 0.76rem;
    color: var(--muted);
  }

  .btn-mini {
    background: var(--panel);
    color: var(--fg);
    border: 1px solid var(--border);
    border-radius: 5px;
    padding: 0.2rem 0.55rem;
    font-size: 0.75rem;
    cursor: pointer;
  }

  .fallacy-work {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    width: 100%;
  }

  .empty-state {
    text-align: center;
    padding: 1.8rem 1rem;
    color: var(--muted);
  }
  .empty-title {
    font-size: 1.08rem;
    font-weight: 650;
    color: var(--fg);
    margin: 0 0 0.4rem;
  }
  .empty-desc {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.5;
  }

  .banner {
    padding: 0.55rem 0.85rem;
    border-radius: 7px;
    font-size: 0.86rem;
    font-weight: 600;
    background: var(--panel);
    border: 1px solid var(--border);
  }
  .banner.ok {
    border-color: #2ecc71;
    color: #2ecc71;
    background: color-mix(in srgb, #2ecc71 10%, var(--panel));
  }
  .banner.wrong {
    border-color: #e74c3c;
    color: #ff7675;
    background: color-mix(in srgb, #e74c3c 10%, var(--panel));
  }

  .passage-card {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding: 1rem 1.15rem;
    border-radius: 9px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .passage-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .domain-pill,
  .source-pill {
    font-size: 0.74rem;
    padding: 0.14rem 0.52rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--muted);
  }

  .replay-btn {
    margin-left: auto;
  }

  .passage-text {
    margin: 0;
    font-size: 1.04rem;
    line-height: 1.62;
    color: var(--fg);
    user-select: text;
    -webkit-user-select: text;
  }

  .span-hl {
    background: color-mix(in srgb, var(--hl-color, #7dd3fc) 24%, transparent);
    border-bottom: 2px solid var(--hl-color, #7dd3fc);
    color: var(--fg);
    padding: 0.05rem 0.15rem;
    border-radius: 3px;
  }

  .span-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.68rem;
    font-weight: 700;
    margin-left: 0.18rem;
    padding: 0 0.28rem;
    border-radius: 999px;
    background: var(--hl-color, #7dd3fc);
    color: #0b0d12;
  }

  .options-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.48rem;
  }

  .opt-card {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    text-align: left;
    padding: 0.58rem 0.75rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--fg);
    cursor: pointer;
    transition: border-color 0.12s, background 0.12s;
  }
  .opt-card:hover:not(:disabled) {
    border-color: var(--muted);
  }
  .opt-card.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--bg));
  }
  .opt-card.correct {
    border-color: #2ecc71;
    background: color-mix(in srgb, #2ecc71 12%, var(--bg));
  }
  .opt-card.missed {
    border-color: #f1c40f;
    background: color-mix(in srgb, #f1c40f 12%, var(--bg));
  }
  .opt-card.wrong {
    border-color: #e74c3c;
    background: color-mix(in srgb, #e74c3c 12%, var(--bg));
  }
  .opt-card:disabled,
  .opt-card.disabled {
    cursor: default;
  }

  .opt-body {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
    flex: 1;
  }

  .btn-def {
    width: 1.45rem;
    height: 1.45rem;
    padding: 0;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    font-size: 0.74rem;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    cursor: pointer;
  }
  .btn-def:hover,
  .btn-def.active {
    border-color: var(--accent);
    color: var(--accent);
  }

  .name-def-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    border: none;
    background: transparent;
    padding: 0.08rem 0.25rem;
    border-radius: 5px;
    color: var(--fg);
    cursor: pointer;
    text-decoration: underline dotted color-mix(in srgb, var(--accent) 65%, transparent);
    text-underline-offset: 3px;
  }
  .name-def-btn:hover {
    background: color-mix(in srgb, var(--accent) 12%, transparent);
  }
  .mini-q {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.05rem;
    height: 1.05rem;
    border-radius: 999px;
    font-size: 0.68rem;
    font-weight: 700;
    border: 1px solid var(--border);
    color: var(--muted);
  }

  .def-card {
    padding: 0.78rem 0.95rem;
    border-radius: 8px;
    background: var(--panel-alt);
    border: 1px solid color-mix(in srgb, var(--cat-color, var(--accent)) 55%, var(--border));
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
  }
  .def-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }
  .def-close {
    margin-left: auto;
  }
  .def-meaning,
  .def-example,
  .def-guard {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.46;
  }
  .def-example {
    color: #cdd3df;
  }
  .def-guard {
    color: var(--muted);
    font-size: 0.8rem;
  }

  .opt-name {
    font-size: 0.88rem;
    font-weight: 600;
  }

  .cat-badge {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    font-size: 0.7rem;
    font-weight: 650;
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
    color: var(--cat-color, var(--accent));
    border: 1px solid color-mix(in srgb, var(--cat-color, var(--accent)) 50%, transparent);
    background: color-mix(in srgb, var(--cat-color, var(--accent)) 12%, transparent);
  }

  .key-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 5px;
    background: var(--panel);
    border: 1px solid var(--border);
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--muted);
    flex-shrink: 0;
  }

  .opt-card.selected .key-badge,
  .opt-valid.selected .key-badge {
    background: var(--accent);
    border-color: var(--accent);
    color: #0b0d12;
  }

  .spot-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
  }

  .opt-valid {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.45rem 0.8rem;
    border-radius: 7px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--fg);
    font-size: 0.84rem;
    cursor: pointer;
  }
  .opt-valid.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--bg));
  }
  .opt-valid.correct {
    border-color: #2ecc71;
    background: color-mix(in srgb, #2ecc71 12%, var(--bg));
  }
  .opt-valid.wrong {
    border-color: #e74c3c;
    background: color-mix(in srgb, #e74c3c 12%, var(--bg));
  }

  .guard-prompt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.96rem;
    padding: 0.6rem 0.85rem;
    border-radius: 8px;
    background: var(--panel);
    border: 1px solid var(--border);
  }

  .guard-choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: 0.55rem;
  }

  .guard-explain {
    padding: 0.8rem 0.95rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-left: 3px solid #f87171;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .guard-explain.is-valid {
    border-left-color: #2ecc71;
  }
  .guard-explain p {
    margin: 0;
    font-size: 0.87rem;
    line-height: 1.5;
  }
  .explain-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .guard-rule {
    color: var(--muted);
    font-size: 0.82rem !important;
  }

  .findings-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .finding-card {
    padding: 0.78rem 0.95rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-left: 3px solid var(--cat-color, var(--accent));
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
  }

  .finding-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .finding-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.35rem;
    height: 1.35rem;
    border-radius: 999px;
    background: var(--cat-color, var(--accent));
    color: #0b0d12;
    font-size: 0.75rem;
    font-weight: 700;
  }

  .finding-quote {
    margin: 0;
    font-style: italic;
    color: var(--muted);
    font-size: 0.85rem;
  }

  .finding-line {
    margin: 0;
    font-size: 0.86rem;
    line-height: 1.48;
  }

  .action-row {
    display: flex;
    justify-content: flex-end;
  }

  .btn-submit {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    background: var(--accent);
    color: #0b0d12;
    border: none;
    border-radius: 6px;
    padding: 0.46rem 1rem;
    font-size: 0.86rem;
    font-weight: 650;
    cursor: pointer;
  }
  .btn-submit:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .btn-submit kbd {
    font-size: 0.72rem;
    padding: 0.08rem 0.32rem;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.16);
  }

  kbd {
    font-family: inherit;
    font-size: 0.74rem;
    padding: 0.08rem 0.34rem;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--panel);
  }
</style>
