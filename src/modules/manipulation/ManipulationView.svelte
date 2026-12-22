<script lang="ts">
  import { loadSettings, type Settings } from '../../core/settings';
  import { BOUNDARY_MANIPULATION_PASSAGES, SPOT_MANIPULATION_PASSAGES } from './catalog';
  import { splitManipulationSpans } from './engine';
  import type { ManipulationModuleState } from './model';
  import {
    activeManipulationPool,
    clearManipulationFilters,
    generateManipulationRound,
    manipulationStore,
    setManipulationPlayMode,
    setManipulationTopic,
    submitManipulationBoundaryChoice,
    submitManipulationSpotAnswer,
    toggleManipulationContextFilter,
    toggleManipulationFamilyFilter,
    toggleManipulationFilterDrawer,
    toggleSpotHealthy,
    toggleSpotTactic,
  } from './store.svelte';
  import {
    CONTEXT_ICONS,
    MANIPULATION_CONTEXTS,
    MANIPULATION_FAMILIES,
    MANIPULATION_FAMILY_BY_NAME,
    MANIPULATION_TACTICS,
    TACTIC_BY_ID,
    type ManipulationFamily,
    type ManipulationTacticDef,
  } from './taxonomy';

  let { state: viewState, demo }: { state: ManipulationModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== manipulationStore.topic) {
      setManipulationTopic(viewState.topic);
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

  const baseCount = $derived(
    manipulationStore.topic === 'spot' ? SPOT_MANIPULATION_PASSAGES.length : BOUNDARY_MANIPULATION_PASSAGES.length,
  );
  const pool = $derived(activeManipulationPool());
  const round = $derived(manipulationStore.activeRound);
  const selectedSet = $derived(new Set(manipulationStore.selectedIds));
  const filterCount = $derived(manipulationStore.selectedFamilies.length + manipulationStore.selectedContexts.length);

  // Single-pass Demo animation (workspace mount only)
  let demoPlaying = $state(false);
  let demoToken = 0;

  // Quick 1-click definition card for any tactic name the user clicks `?` on.
  let inspectedDef = $state<ManipulationTacticDef | null>(null);

  function toggleInspectDef(def: ManipulationTacticDef | undefined, e: MouseEvent) {
    e.stopPropagation();
    if (!def) return;
    inspectedDef = inspectedDef?.id === def.id ? null : def;
  }

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  async function playDemoOnce() {
    const r = manipulationStore.activeRound;
    if (!r) return;
    const myToken = ++demoToken;
    demoPlaying = true;
    manipulationStore.demoVisibleCount = 0;
    manipulationStore.revealed = false;

    const totalFindings = r.passage.findings.length;
    await sleep(Math.round(700 / demoSpeed));
    if (myToken !== demoToken) return;

    for (let i = 1; i <= totalFindings; i++) {
      manipulationStore.demoVisibleCount = i;
      await sleep(Math.round(1300 / demoSpeed));
      if (myToken !== demoToken) return;
    }
    manipulationStore.revealed = true;
    demoPlaying = false;
  }

  let lastAnimatedRound = 0;
  $effect(() => {
    if (demo) return;
    const rn = manipulationStore.round;
    if (rn > 0 && rn !== lastAnimatedRound) {
      lastAnimatedRound = rn;
      demoToken += 1;
      demoPlaying = false;
      if (manipulationStore.playMode === 'demo' && manipulationStore.activeRound) {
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
          (target.tagName === 'TEXTAREA' && !target.classList.contains('ime-sink')) ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape' && inspectedDef) {
        e.preventDefault();
        inspectedDef = null;
        return;
      }

      const r = manipulationStore.activeRound;
      if (!r) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          generateManipulationRound();
        }
        return;
      }

      if (manipulationStore.playMode === 'demo') {
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          playDemoOnce();
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          generateManipulationRound();
        }
        return;
      }

      // Practice mode
      if (manipulationStore.revealed) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          generateManipulationRound();
        }
        return;
      }

      if (r.kind === 'spot') {
        if (e.key >= '1' && e.key <= '6') {
          const idx = Number(e.key) - 1;
          const opt = r.options[idx];
          if (opt) {
            e.preventDefault();
            toggleSpotTactic(opt.id);
          }
        } else if (e.key === '0') {
          e.preventDefault();
          toggleSpotHealthy();
        } else if (e.key === 'Enter') {
          if (manipulationStore.selectedIds.length > 0 || manipulationStore.markedHealthy) {
            e.preventDefault();
            submitManipulationSpotAnswer();
          }
        }
      } else if (r.kind === 'boundary') {
        if (e.key === '1') {
          e.preventDefault();
          submitManipulationBoundaryChoice('manipulation');
        } else if (e.key === '2') {
          e.preventDefault();
          submitManipulationBoundaryChoice('healthy');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const highlightedSegments = $derived.by(() => {
    if (!round) return [];
    const vis =
      manipulationStore.playMode === 'demo'
        ? manipulationStore.demoVisibleCount
        : manipulationStore.revealed
          ? round.passage.findings.length
          : 0;
    return splitManipulationSpans(round.passage.text, round.passage.findings, vis);
  });

  const visibleFindings = $derived.by(() => {
    if (!round) return [];
    const vis =
      manipulationStore.playMode === 'demo'
        ? manipulationStore.demoVisibleCount
        : manipulationStore.revealed
          ? round.passage.findings.length
          : 0;
    return round.passage.findings.slice(0, vis);
  });

  function famColor(fam: ManipulationFamily): string {
    return MANIPULATION_FAMILY_BY_NAME.get(fam)?.color ?? '#7dd3fc';
  }

  function famIcon(fam: ManipulationFamily): string {
    return MANIPULATION_FAMILY_BY_NAME.get(fam)?.icon ?? '🛡️';
  }
</script>

{#if demo}
  <!-- Top control bar -->
  <div class="manip-bar">
    <div class="bar-row">
      <div class="bar-title">
        <strong>
          {manipulationStore.topic === 'spot' ? '🔍 Spot the Tactics' : '🧭 Manipulation vs. Healthy Boundary'}
        </strong>
        <span class="bar-sub">
          {manipulationStore.topic === 'spot'
            ? 'Identify all manipulation tactics (1–6), or press 0 for direct, healthy communication.'
            : 'Tell genuine manipulation (1) apart from honest pushback or a healthy boundary (2).'}
        </span>
      </div>

      <div class="bar-actions">
        <div class="mode-seg" role="group" aria-label="Play mode">
          <button
            type="button"
            class:active={manipulationStore.playMode === 'demo'}
            onclick={() => setManipulationPlayMode('demo')}
          >
            Demo
          </button>
          <button
            type="button"
            class:active={manipulationStore.playMode === 'practice'}
            onclick={() => setManipulationPlayMode('practice')}
          >
            Practice
          </button>
        </div>

        <button
          type="button"
          class="btn-filter"
          class:active={manipulationStore.showFilterDrawer || filterCount > 0}
          onclick={toggleManipulationFilterDrawer}
        >
          Filter{filterCount > 0 ? ` (${filterCount})` : ''}
        </button>

        <button type="button" class="btn-primary" onclick={generateManipulationRound}>
          {round ? 'Next Passage' : 'Generate'}
        </button>
      </div>
    </div>

    <div class="bar-meta">
      <span>Pool: <strong>{pool.length}</strong> / {baseCount} passages</span>
      <span>Tactics: <strong>{MANIPULATION_TACTICS.length}</strong> ({MANIPULATION_FAMILIES.length} families)</span>
      {#if manipulationStore.attemptCount > 0}
        <span>
          Score: <strong>{manipulationStore.solvedCount}/{manipulationStore.attemptCount}</strong>
          ({Math.round((manipulationStore.solvedCount / manipulationStore.attemptCount) * 100)}%)
        </span>
        <span>Streak: <strong>{manipulationStore.streak}</strong></span>
      {/if}
    </div>

    {#if manipulationStore.showFilterDrawer}
      <div class="filter-drawer">
        <div class="filter-group">
          <span class="filter-label">Tactic Families</span>
          <div class="chip-row">
            {#each MANIPULATION_FAMILIES as f (f.name)}
              <button
                type="button"
                class="chip"
                class:selected={manipulationStore.selectedFamilies.includes(f.name)}
                style:--chip-color={f.color}
                onclick={() => toggleManipulationFamilyFilter(f.name)}
              >
                <span aria-hidden="true">{f.icon} </span>{f.name}
              </button>
            {/each}
          </div>
        </div>

        <div class="filter-group">
          <span class="filter-label">Contexts</span>
          <div class="chip-row">
            {#each MANIPULATION_CONTEXTS as c (c)}
              <button
                type="button"
                class="chip"
                class:selected={manipulationStore.selectedContexts.includes(c)}
                onclick={() => toggleManipulationContextFilter(c)}
              >
                <span aria-hidden="true">{CONTEXT_ICONS[c]} </span>{c}
              </button>
            {/each}
          </div>
        </div>

        <div class="filter-foot">
          {#if filterCount > 0}
            <button type="button" class="btn-mini" onclick={clearManipulationFilters}>Clear filters</button>
          {/if}
          <span class="pool-note">{pool.length} matching passage{pool.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    {/if}
  </div>
{:else}
  <!-- Interactive workspace -->
  <div class="manip-work">
    {#if !round}
      <div class="empty-state">
        <p class="empty-title">
          {manipulationStore.topic === 'spot' ? '🔍 Spot the Tactics' : '🧭 Manipulation vs. Healthy Boundary'}
        </p>
        <p class="empty-desc">
          {MANIPULATION_TACTICS.length} high-signal tactics across {MANIPULATION_FAMILIES.length} families · {baseCount} passages loaded.
          Choose <strong>Demo</strong> or <strong>Practice</strong> above, then press <strong>Generate</strong> (or <kbd>Enter</kbd>).
        </p>
      </div>
    {:else}
      {#if manipulationStore.statusMsg}
        <div
          class="banner"
          class:ok={manipulationStore.statusMsg.kind === 'ok'}
          class:wrong={manipulationStore.statusMsg.kind === 'wrong'}
        >
          {manipulationStore.statusMsg.text}
        </div>
      {/if}

      <!-- PASSAGE CARD WITH INLINE HIGHLIGHTED SPANS -->
      <div class="passage-card">
        <div class="passage-meta">
          <span class="ctx-pill">
            <span aria-hidden="true">{CONTEXT_ICONS[round.passage.context]} </span>{round.passage.context}
          </span>
          {#if round.passage.source !== 'curated'}
            <span class="source-pill">{round.passage.source}</span>
          {/if}
          {#if manipulationStore.playMode === 'demo'}
            <button type="button" class="btn-mini replay-btn" onclick={playDemoOnce}>
              {demoPlaying ? '↻ Restart' : '↻ Replay'} <kbd>R</kbd>
            </button>
          {/if}
        </div>

        <blockquote class="passage-text">
          {#each highlightedSegments as seg, idx (idx)}
            {#if seg.finding}
              {@const def = TACTIC_BY_ID.get(seg.finding.tactic)}
              {@const color = def ? famColor(def.family) : '#7dd3fc'}
              <mark class="span-hl" style:--hl-color={color}>
                {seg.text}<sup class="span-num">{(seg.findingIndex ?? 0) + 1}</sup>
              </mark>
            {:else}
              {seg.text}
            {/if}
          {/each}
        </blockquote>
      </div>

      <!-- MODE 1: SPOT THE TACTICS -->
      {#if round.kind === 'spot' && manipulationStore.playMode === 'practice'}
        <div class="options-grid">
          {#each round.options as opt, i (opt.id)}
            {@const isSelected = selectedSet.has(opt.id)}
            {@const isCorrect = round.correctIds.includes(opt.id)}
            {@const fColor = famColor(opt.family)}
            <div
              role="button"
              tabindex={manipulationStore.revealed ? -1 : 0}
              aria-disabled={manipulationStore.revealed}
              class="opt-card"
              class:selected={isSelected && !manipulationStore.revealed}
              class:correct={manipulationStore.revealed && isCorrect}
              class:wrong={manipulationStore.revealed && isSelected && !isCorrect}
              class:missed={manipulationStore.revealed && !isSelected && isCorrect}
              class:disabled={manipulationStore.revealed}
              onclick={() => !manipulationStore.revealed && toggleSpotTactic(opt.id)}
              onkeydown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !manipulationStore.revealed) {
                  e.preventDefault();
                  toggleSpotTactic(opt.id);
                }
              }}
            >
              <span class="key-badge">{i + 1}</span>
              <div class="opt-body">
                <span class="opt-name">{opt.name}</span>
                {#if manipulationStore.revealed}
                  <span class="fam-badge" style:--fam-color={fColor}>
                    <span aria-hidden="true">{famIcon(opt.family)} </span>{opt.family} · {opt.code}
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
            class="opt-healthy"
            class:selected={manipulationStore.markedHealthy && !manipulationStore.revealed}
            class:correct={manipulationStore.revealed && round.correctIds.length === 0}
            class:wrong={manipulationStore.revealed && manipulationStore.markedHealthy && round.correctIds.length > 0}
            disabled={manipulationStore.revealed}
            onclick={toggleSpotHealthy}
          >
            <span class="key-badge">0</span>
            <span>Direct / healthy communication (no manipulation)</span>
          </button>

          {#if !manipulationStore.revealed}
            <button
              type="button"
              class="btn-submit"
              disabled={manipulationStore.selectedIds.length === 0 && !manipulationStore.markedHealthy}
              onclick={submitManipulationSpotAnswer}
            >
              Check Answer <kbd>Enter</kbd>
            </button>
          {:else}
            <button type="button" class="btn-submit" onclick={generateManipulationRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          {/if}
        </div>
      {/if}

      <!-- MODE 2: MANIPULATION VS. HEALTHY BOUNDARY -->
      {#if round.kind === 'boundary'}
        {@const fColor = famColor(round.suspect.family)}
        <div class="boundary-prompt">
          <span>Suspect tactic:</span>
          <button
            type="button"
            class="name-def-btn"
            title={`Click to see what ${round.suspect.name} means`}
            onclick={(e) => toggleInspectDef(round.suspect, e)}
          >
            <strong>{round.suspect.name}</strong>
            <span class="mini-q" aria-hidden="true">?</span>
          </button>
          <span class="fam-badge" style:--fam-color={fColor}>
            <span aria-hidden="true">{famIcon(round.suspect.family)} </span>{round.suspect.family} · {round.suspect.code}
          </span>
          <span>— manipulation or healthy?</span>
        </div>

        {#if manipulationStore.playMode === 'practice'}
          <div class="boundary-choices">
            <button
              type="button"
              class="opt-card"
              class:correct={manipulationStore.revealed && round.isManipulation}
              class:wrong={manipulationStore.revealed &&
                manipulationStore.boundaryChoice === 'manipulation' &&
                !round.isManipulation}
              disabled={manipulationStore.revealed}
              onclick={() => submitManipulationBoundaryChoice('manipulation')}
            >
              <span class="key-badge">1</span>
              <span class="opt-name">🚩 Manipulation — bad-faith tactic</span>
            </button>

            <button
              type="button"
              class="opt-card"
              class:correct={manipulationStore.revealed && !round.isManipulation}
              class:wrong={manipulationStore.revealed &&
                manipulationStore.boundaryChoice === 'healthy' &&
                round.isManipulation}
              disabled={manipulationStore.revealed}
              onclick={() => submitManipulationBoundaryChoice('healthy')}
            >
              <span class="key-badge">2</span>
              <span class="opt-name">🧭 Healthy Boundary / Honest Pushback</span>
            </button>
          </div>
        {/if}

        {#if manipulationStore.revealed && round.passage.boundaryExplanation}
          <div class="boundary-explain" class:is-healthy={!round.isManipulation}>
            <div class="explain-head">
              <strong>
                {round.isManipulation ? `🚩 Manipulation — ${round.suspect.name}` : `🧭 Healthy Boundary — NOT ${round.suspect.name}`}
              </strong>
              <span class="fam-badge" style:--fam-color={fColor}>
                <span aria-hidden="true">{famIcon(round.suspect.family)} </span>{round.suspect.family}
              </span>
            </div>
            <p>{round.passage.boundaryExplanation}</p>
            {#if round.passage.healthyAlternative}
              <p class="alt-line"><strong>Healthy alternative:</strong> “{round.passage.healthyAlternative}”</p>
            {/if}
          </div>
        {/if}

        {#if manipulationStore.revealed || manipulationStore.playMode === 'demo'}
          <div class="action-row">
            <button type="button" class="btn-submit" onclick={generateManipulationRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          </div>
        {/if}
      {/if}

      <!-- 1-CLICK TACTIC DEFINITION CARD -->
      {#if inspectedDef}
        {@const dColor = famColor(inspectedDef.family)}
        <aside class="def-card" style:--fam-color={dColor} aria-label={`Definition of ${inspectedDef.name}`}>
          <div class="def-head">
            <strong>{inspectedDef.name}</strong>
            <span class="fam-badge" style:--fam-color={dColor}>
              <span aria-hidden="true">{famIcon(inspectedDef.family)} </span>{inspectedDef.family} · {inspectedDef.code}
            </span>
            <button
              type="button"
              class="btn-mini def-close"
              aria-label="Close definition"
              onclick={() => (inspectedDef = null)}
            >
              ✕
            </button>
          </div>
          <p class="def-meaning">{inspectedDef.shortDef}</p>
          <p class="def-example"><strong>Example:</strong> {inspectedDef.example}</p>
          <p class="def-boundary"><strong>Not manipulation when:</strong> {inspectedDef.boundaryNote}</p>
        </aside>
      {/if}

      <!-- REVEALED FINDINGS BREAKDOWN -->
      {#if visibleFindings.length > 0 && (round.kind === 'spot' || manipulationStore.playMode === 'demo')}
        <div class="findings-list">
          {#each visibleFindings as f, idx (f.tactic)}
            {@const def = TACTIC_BY_ID.get(f.tactic)}
            {@const fam = def?.family ?? 'Reality & Blame Distortion'}
            {@const fColor = famColor(fam)}
            <div class="finding-card" style:--fam-color={fColor}>
              <div class="finding-head">
                <span class="finding-num">{idx + 1}</span>
                <button
                  type="button"
                  class="name-def-btn"
                  title={`Click to see what ${def?.name ?? f.tactic} means`}
                  onclick={(e) => toggleInspectDef(def, e)}
                >
                  <strong>{def?.name ?? f.tactic}</strong>
                  <span class="mini-q" aria-hidden="true">?</span>
                </button>
                <span class="fam-badge" style:--fam-color={fColor}>
                  <span aria-hidden="true">{famIcon(fam)} </span>{fam}{def ? ` · ${def.code}` : ''}
                </span>
              </div>
              <p class="finding-quote">“{f.span}”</p>
              <p class="finding-line"><strong>How it works:</strong> {f.mechanism}</p>
              <p class="finding-line"><strong>Grounded response:</strong> {f.counter}</p>
            </div>
          {/each}
        </div>
      {:else if manipulationStore.revealed && round.kind === 'spot' && round.correctIds.length === 0}
        <div class="boundary-explain is-healthy">
          <strong>🧭 Direct, Healthy Communication — No Manipulation</strong>
          <p>{round.passage.healthyReason ?? 'Clear, respectful communication without bad-faith steering.'}</p>
        </div>
      {/if}

      {#if manipulationStore.playMode === 'demo' && round.kind === 'spot' && manipulationStore.revealed}
        <div class="action-row">
          <button type="button" class="btn-submit" onclick={generateManipulationRound}>
            Next Round <kbd>Enter</kbd>
          </button>
        </div>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .manip-bar {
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
    background: var(--panel-alt);
    color: var(--accent);
    font-weight: 600;
  }

  .btn-filter,
  .btn-mini {
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.34rem 0.68rem;
    font-size: 0.8rem;
    background: var(--panel-alt);
    color: var(--fg);
  }

  .btn-filter.active {
    border-color: var(--accent);
    color: var(--accent);
  }

  .btn-primary,
  .btn-submit {
    border: 1px solid var(--accent);
    border-radius: 6px;
    padding: 0.42rem 0.9rem;
    font-size: 0.85rem;
    font-weight: 600;
    background: color-mix(in srgb, var(--accent) 18%, var(--panel-alt));
    color: var(--fg);
  }

  .btn-submit:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .bar-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    font-size: 0.78rem;
    color: var(--muted);
  }

  .bar-meta strong {
    color: var(--fg);
  }

  .filter-drawer {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel);
  }

  .filter-group {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .filter-label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }

  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .chip {
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 0.22rem 0.62rem;
    font-size: 0.78rem;
    background: var(--bg);
    color: var(--fg-soft);
  }

  .chip.selected {
    border-color: var(--chip-color, var(--accent));
    background: color-mix(in srgb, var(--chip-color, var(--accent)) 18%, var(--panel-alt));
    color: var(--fg);
    font-weight: 600;
  }

  .filter-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.78rem;
    color: var(--muted);
  }

  .manip-work {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    width: 100%;
    max-width: 820px;
    margin: 0 auto;
  }

  .empty-state {
    text-align: center;
    padding: 2rem 1rem;
    border: 1px dashed var(--border);
    border-radius: 10px;
    background: var(--panel);
  }

  .empty-title {
    margin: 0 0 0.4rem;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--fg);
  }

  .empty-desc {
    margin: 0;
    font-size: 0.88rem;
    color: var(--muted);
  }

  .banner {
    padding: 0.6rem 0.85rem;
    border-radius: 8px;
    font-size: 0.88rem;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--fg);
  }

  .banner.ok {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 14%, var(--panel));
  }

  .banner.wrong {
    border-color: var(--err);
    background: color-mix(in srgb, var(--err) 14%, var(--panel));
  }

  .passage-card {
    padding: 1rem 1.15rem;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--panel);
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .passage-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .ctx-pill,
  .source-pill {
    font-size: 0.74rem;
    padding: 0.16rem 0.52rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--panel-alt);
    color: var(--fg-soft);
  }

  .replay-btn {
    margin-left: auto;
  }

  .passage-text {
    margin: 0;
    font-size: 1.02rem;
    line-height: 1.65;
    color: var(--fg);
    user-select: text;
  }

  .span-hl {
    background: color-mix(in srgb, var(--hl-color) 24%, transparent);
    border-bottom: 2px solid var(--hl-color);
    color: inherit;
    border-radius: 3px;
    padding: 0.04rem 0.14rem;
  }

  .span-num {
    font-size: 0.68rem;
    font-weight: 700;
    margin-left: 0.15rem;
    color: var(--hl-color);
  }

  .options-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(235px, 1fr));
    gap: 0.55rem;
  }

  .opt-card {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.6rem 0.7rem;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel);
    color: var(--fg);
    text-align: left;
    cursor: pointer;
    user-select: text;
    transition: border-color 0.12s, background 0.12s;
  }

  .opt-card:hover:not(.disabled):not(:disabled) {
    border-color: var(--border-strong);
    background: var(--panel-alt);
  }

  .opt-card.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--panel));
  }

  .opt-card.correct {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 15%, var(--panel));
  }

  .opt-card.wrong {
    border-color: var(--err);
    background: color-mix(in srgb, var(--err) 15%, var(--panel));
  }

  .opt-card.missed {
    border-style: dashed;
    border-color: var(--ok);
  }

  .opt-card.disabled {
    cursor: default;
  }

  .key-badge {
    flex: 0 0 auto;
    width: 1.45rem;
    height: 1.45rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 5px;
    border: 1px solid var(--border-strong);
    background: var(--bg);
    font-size: 0.78rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--fg-soft);
  }

  .opt-body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
  }

  .opt-name {
    font-size: 0.88rem;
    font-weight: 500;
    color: var(--fg);
  }

  .fam-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    width: fit-content;
    font-size: 0.7rem;
    padding: 0.08rem 0.42rem;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--fam-color) 55%, transparent);
    background: color-mix(in srgb, var(--fam-color) 14%, var(--bg));
    color: var(--fg);
  }

  .btn-def {
    flex: 0 0 auto;
    width: 1.55rem;
    height: 1.55rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }

  .btn-def:hover,
  .btn-def.active {
    border-color: var(--accent);
    color: var(--accent);
  }

  .spot-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
  }

  .opt-healthy {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.48rem 0.78rem;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel);
    color: var(--fg);
    font-size: 0.84rem;
  }

  .opt-healthy.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--panel));
  }

  .opt-healthy.correct {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 15%, var(--panel));
  }

  .opt-healthy.wrong {
    border-color: var(--err);
    background: color-mix(in srgb, var(--err) 15%, var(--panel));
  }

  .boundary-prompt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    font-size: 0.9rem;
    color: var(--fg-soft);
  }

  .name-def-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.18rem 0.5rem;
    background: var(--panel-alt);
    color: var(--fg);
    font-size: 0.88rem;
  }

  .name-def-btn:hover {
    border-color: var(--accent);
  }

  .mini-q {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.05rem;
    height: 1.05rem;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--accent);
  }

  .boundary-choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 0.6rem;
  }

  .boundary-explain {
    padding: 0.85rem 1rem;
    border-radius: 9px;
    border: 1px solid var(--err);
    background: color-mix(in srgb, var(--err) 10%, var(--panel));
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    font-size: 0.88rem;
    color: var(--fg);
  }

  .boundary-explain.is-healthy {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 10%, var(--panel));
  }

  .boundary-explain p {
    margin: 0;
    line-height: 1.5;
  }

  .explain-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .alt-line {
    padding-top: 0.3rem;
    border-top: 1px dashed var(--border);
    color: var(--fg-soft);
  }

  .def-card {
    padding: 0.85rem 1rem;
    border-radius: 9px;
    border: 1px solid var(--fam-color, var(--accent));
    background: color-mix(in srgb, var(--fam-color, var(--accent)) 10%, var(--panel));
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 0.86rem;
    color: var(--fg);
  }

  .def-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .def-close {
    margin-left: auto;
    padding: 0.14rem 0.45rem;
  }

  .def-card p {
    margin: 0;
    line-height: 1.48;
  }

  .def-example {
    color: var(--fg-soft);
  }

  .def-boundary {
    color: var(--muted);
  }

  .findings-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .finding-card {
    padding: 0.8rem 0.95rem;
    border-radius: 9px;
    border: 1px solid var(--border);
    border-left: 3px solid var(--fam-color, var(--accent));
    background: var(--panel);
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: 0.86rem;
    color: var(--fg);
  }

  .finding-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .finding-num {
    width: 1.35rem;
    height: 1.35rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--fam-color, var(--accent)) 22%, var(--bg));
    color: var(--fg);
    font-size: 0.75rem;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .finding-quote {
    margin: 0;
    font-style: italic;
    color: var(--fg-soft);
  }

  .finding-line {
    margin: 0;
    line-height: 1.45;
  }

  .action-row {
    display: flex;
    justify-content: flex-end;
  }

  kbd {
    font-size: 0.72rem;
    padding: 0.08rem 0.32rem;
    border: 1px solid var(--border-strong);
    border-radius: 4px;
    background: var(--bg);
    color: var(--fg-soft);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
</style>
