<script lang="ts">
  import { loadSettings, type Settings } from '../../core/settings';
  import { GRADE_RHETORIC_PASSAGES, SPOT_RHETORIC_PASSAGES } from './catalog';
  import { splitRhetoricSpans } from './engine';
  import type { RhetoricModuleState } from './model';
  import {
    activeRhetoricPool,
    clearRhetoricFilters,
    generateRhetoricRound,
    rhetoricStore,
    setRhetoricPlayMode,
    setRhetoricTopic,
    submitRhetoricGradeChoice,
    submitRhetoricSpotAnswer,
    toggleFamilyFilter,
    toggleGenreFilter,
    toggleRhetoricFilterDrawer,
    toggleSpotDevice,
    toggleSpotPlain,
  } from './store.svelte';
  import {
    DEVICE_BY_ID,
    FAMILY_BY_NAME,
    GENRE_ICONS,
    RHETORIC_DEVICES,
    RHETORIC_FAMILIES,
    RHETORIC_GENRES,
    type RhetoricDeviceDef,
    type RhetoricFamily,
  } from './taxonomy';

  let { state: viewState, demo }: { state: RhetoricModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic && viewState.topic !== rhetoricStore.topic) {
      setRhetoricTopic(viewState.topic);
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
    rhetoricStore.topic === 'spot' ? SPOT_RHETORIC_PASSAGES.length : GRADE_RHETORIC_PASSAGES.length,
  );
  const pool = $derived(activeRhetoricPool());
  const round = $derived(rhetoricStore.activeRound);
  const selectedSet = $derived(new Set(rhetoricStore.selectedIds));
  const filterCount = $derived(rhetoricStore.selectedFamilies.length + rhetoricStore.selectedGenres.length);

  // Single-pass Demo animation (workspace mount only)
  let demoPlaying = $state(false);
  let demoToken = 0;

  // Quick 1-click definition card for any device name the user clicks `?` on.
  let inspectedDef = $state<RhetoricDeviceDef | null>(null);

  function toggleInspectDef(def: RhetoricDeviceDef | undefined, e: MouseEvent) {
    e.stopPropagation();
    if (!def) return;
    inspectedDef = inspectedDef?.id === def.id ? null : def;
  }

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  async function playDemoOnce() {
    const r = rhetoricStore.activeRound;
    if (!r) return;
    const myToken = ++demoToken;
    demoPlaying = true;
    rhetoricStore.demoVisibleCount = 0;
    rhetoricStore.revealed = false;

    const totalFindings = r.passage.findings.length;
    await sleep(Math.round(700 / demoSpeed));
    if (myToken !== demoToken) return;

    for (let i = 1; i <= totalFindings; i++) {
      rhetoricStore.demoVisibleCount = i;
      await sleep(Math.round(1300 / demoSpeed));
      if (myToken !== demoToken) return;
    }
    rhetoricStore.revealed = true;
    demoPlaying = false;
  }

  let lastAnimatedRound = 0;
  $effect(() => {
    if (demo) return;
    const rn = rhetoricStore.round;
    if (rn > 0 && rn !== lastAnimatedRound) {
      lastAnimatedRound = rn;
      demoToken += 1;
      demoPlaying = false;
      if (rhetoricStore.playMode === 'demo' && rhetoricStore.activeRound) {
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

      const r = rhetoricStore.activeRound;

      if (e.key === 'Escape' && inspectedDef) {
        e.preventDefault();
        inspectedDef = null;
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (!r || rhetoricStore.revealed) {
          generateRhetoricRound();
        } else if (rhetoricStore.playMode === 'practice' && r.kind === 'spot') {
          if (rhetoricStore.selectedIds.length > 0 || rhetoricStore.markedPlain) {
            submitRhetoricSpotAnswer();
          }
        }
        return;
      }

      if (e.key === ' ' && r && rhetoricStore.revealed) {
        e.preventDefault();
        generateRhetoricRound();
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && r && rhetoricStore.playMode === 'demo') {
        e.preventDefault();
        playDemoOnce();
        return;
      }

      if (!r || rhetoricStore.revealed || rhetoricStore.playMode === 'demo') return;

      if (r.kind === 'spot') {
        if (e.key === '0') {
          e.preventDefault();
          toggleSpotPlain();
          return;
        }
        if (/^[1-6]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < r.options.length) {
            e.preventDefault();
            toggleSpotDevice(r.options[idx].id);
          }
        }
      } else if (r.kind === 'grade') {
        if (e.key === '1') {
          e.preventDefault();
          submitRhetoricGradeChoice('effective');
        } else if (e.key === '2') {
          e.preventDefault();
          submitRhetoricGradeChoice('misfire');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function famColor(fam: RhetoricFamily): string {
    return FAMILY_BY_NAME.get(fam)?.color ?? '#7dd3fc';
  }

  function famIcon(fam: RhetoricFamily): string {
    return FAMILY_BY_NAME.get(fam)?.icon ?? '🎭';
  }

  const highlightedSegments = $derived.by(() => {
    if (!round) return [];
    const showCount =
      rhetoricStore.playMode === 'demo'
        ? rhetoricStore.demoVisibleCount
        : rhetoricStore.revealed || round.kind === 'grade'
          ? round.passage.findings.length
          : 0;
    return splitRhetoricSpans(round.passage.text, round.passage.findings, showCount);
  });

  const visibleFindings = $derived.by(() => {
    if (!round) return [];
    if (rhetoricStore.playMode === 'demo') {
      return round.passage.findings.slice(0, rhetoricStore.demoVisibleCount);
    }
    return rhetoricStore.revealed ? round.passage.findings : [];
  });
</script>

{#if demo}
  <!-- Top control bar -->
  <div class="rhet-bar">
    <div class="bar-row">
      <div class="bar-title">
        <strong>{rhetoricStore.topic === 'spot' ? 'Spot the Devices' : 'Effective vs. Misfire'}</strong>
        <span class="bar-sub">
          {#if rhetoricStore.playMode === 'demo'}
            Demo mode — watch rhetorical spans highlight step-by-step with family, job, and why it works.
          {:else if rhetoricStore.topic === 'spot'}
            Pick ALL rhetorical devices present (keys 1–6), or press 0 for plain prose, then Enter.
          {:else}
            Judge whether the highlighted device is Effective (1) or Overused / Misfire (2).
          {/if}
        </span>
      </div>

      <div class="bar-actions">
        <div class="mode-seg" role="group" aria-label="Mode">
          <button
            type="button"
            class:active={rhetoricStore.playMode === 'demo'}
            onclick={() => setRhetoricPlayMode('demo')}
          >
            🎬 Demo
          </button>
          <button
            type="button"
            class:active={rhetoricStore.playMode === 'practice'}
            onclick={() => setRhetoricPlayMode('practice')}
          >
            🎯 Practice
          </button>
        </div>

        <button class="btn-primary" type="button" onclick={generateRhetoricRound}>
          <span class="btn-ico" aria-hidden="true">{round ? '➡️' : '🎲'}</span>{round ? 'Next Round' : 'Generate'}
        </button>

        <button
          class="btn-filter"
          class:active={rhetoricStore.showFilterDrawer || filterCount > 0}
          type="button"
          onclick={toggleRhetoricFilterDrawer}
        >
          <span class="btn-ico" aria-hidden="true">🏷️</span>Filters{filterCount > 0 ? `: ${filterCount}` : ''}
          ({pool.length}/{baseCount})
        </button>

        {#if rhetoricStore.attemptCount > 0}
          <span class="score-pill" title="Streak · Solved / Attempts">
            🔥 {rhetoricStore.streak} · {rhetoricStore.solvedCount}/{rhetoricStore.attemptCount}
          </span>
        {/if}
      </div>
    </div>

    {#if rhetoricStore.showFilterDrawer}
      <div class="filter-drawer">
        <div class="filter-group">
          <span class="filter-label">Families</span>
          <div class="chips">
            {#each RHETORIC_FAMILIES as fam (fam.name)}
              <button
                type="button"
                class="chip"
                class:selected={rhetoricStore.selectedFamilies.includes(fam.name)}
                style:--fam-color={fam.color}
                onclick={() => toggleFamilyFilter(fam.name)}
              >
                <span aria-hidden="true">{fam.icon} </span>{fam.name}
              </button>
            {/each}
          </div>
        </div>

        <div class="filter-group">
          <span class="filter-label">Genres</span>
          <div class="chips">
            {#each RHETORIC_GENRES as g (g)}
              <button
                type="button"
                class="chip"
                class:selected={rhetoricStore.selectedGenres.includes(g)}
                onclick={() => toggleGenreFilter(g)}
              >
                <span aria-hidden="true">{GENRE_ICONS[g]} </span>{g}
              </button>
            {/each}
          </div>
        </div>

        <div class="filter-foot">
          {#if filterCount > 0}
            <button type="button" class="btn-mini" onclick={clearRhetoricFilters}>Clear filters</button>
          {/if}
          <span class="pool-note">{pool.length} matching passage{pool.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    {/if}
  </div>
{:else}
  <!-- Interactive workspace -->
  <div class="rhet-work">
    {#if !round}
      <div class="empty-state">
        <p class="empty-title">
          {rhetoricStore.topic === 'spot' ? '🔍 Spot the Devices' : '⚖️ Effective vs. Misfire'}
        </p>
        <p class="empty-desc">
          {RHETORIC_DEVICES.length} core rhetorical devices across {RHETORIC_FAMILIES.length} families · {baseCount} passages loaded.
          Choose <strong>Demo</strong> or <strong>Practice</strong> above, then press <strong>Generate</strong> (or <kbd>Enter</kbd>).
        </p>
      </div>
    {:else}
      {#if rhetoricStore.statusMsg}
        <div class="banner" class:ok={rhetoricStore.statusMsg.kind === 'ok'} class:wrong={rhetoricStore.statusMsg.kind === 'wrong'}>
          {rhetoricStore.statusMsg.text}
        </div>
      {/if}

      <!-- PASSAGE CARD WITH INLINE HIGHLIGHTED SPANS -->
      <div class="passage-card">
        <div class="passage-meta">
          <span class="genre-pill">
            <span aria-hidden="true">{GENRE_ICONS[round.passage.genre]} </span>{round.passage.genre}
          </span>
          {#if round.passage.source !== 'curated'}
            <span class="source-pill">{round.passage.source}</span>
          {/if}
          {#if rhetoricStore.playMode === 'demo'}
            <button type="button" class="btn-mini replay-btn" onclick={playDemoOnce}>
              {demoPlaying ? '↻ Restart' : '↻ Replay'} <kbd>R</kbd>
            </button>
          {/if}
        </div>

        <blockquote class="passage-text">
          {#each highlightedSegments as seg, idx (idx)}
            {#if seg.finding}
              {@const def = DEVICE_BY_ID.get(seg.finding.device)}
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

      <!-- MODE 1: SPOT THE DEVICES -->
      {#if round.kind === 'spot' && rhetoricStore.playMode === 'practice'}
        <div class="options-grid">
          {#each round.options as opt, i (opt.id)}
            {@const isSelected = selectedSet.has(opt.id)}
            {@const isCorrect = round.correctIds.includes(opt.id)}
            {@const fColor = famColor(opt.family)}
            <div
              role="button"
              tabindex={rhetoricStore.revealed ? -1 : 0}
              aria-disabled={rhetoricStore.revealed}
              class="opt-card"
              class:selected={isSelected && !rhetoricStore.revealed}
              class:correct={rhetoricStore.revealed && isCorrect}
              class:wrong={rhetoricStore.revealed && isSelected && !isCorrect}
              class:missed={rhetoricStore.revealed && !isSelected && isCorrect}
              class:disabled={rhetoricStore.revealed}
              onclick={() => !rhetoricStore.revealed && toggleSpotDevice(opt.id)}
              onkeydown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !rhetoricStore.revealed) {
                  e.preventDefault();
                  toggleSpotDevice(opt.id);
                }
              }}
            >
              <span class="key-badge">{i + 1}</span>
              <div class="opt-body">
                <span class="opt-name">{opt.name}</span>
                {#if rhetoricStore.revealed}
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
            class="opt-plain"
            class:selected={rhetoricStore.markedPlain && !rhetoricStore.revealed}
            class:correct={rhetoricStore.revealed && round.correctIds.length === 0}
            class:wrong={rhetoricStore.revealed && rhetoricStore.markedPlain && round.correctIds.length > 0}
            disabled={rhetoricStore.revealed}
            onclick={toggleSpotPlain}
          >
            <span class="key-badge">0</span>
            <span>Plain expository prose (no device)</span>
          </button>

          {#if !rhetoricStore.revealed}
            <button
              type="button"
              class="btn-submit"
              disabled={rhetoricStore.selectedIds.length === 0 && !rhetoricStore.markedPlain}
              onclick={submitRhetoricSpotAnswer}
            >
              Check Answer <kbd>Enter</kbd>
            </button>
          {:else}
            <button type="button" class="btn-submit" onclick={generateRhetoricRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          {/if}
        </div>
      {/if}

      <!-- MODE 2: EFFECTIVE VS. MISFIRE -->
      {#if round.kind === 'grade'}
        {@const fColor = famColor(round.target.family)}
        <div class="grade-prompt">
          <span>How well does this</span>
          <button
            type="button"
            class="name-def-btn"
            title={`Click to see what ${round.target.name} means`}
            onclick={(e) => toggleInspectDef(round.target, e)}
          >
            <strong>{round.target.name}</strong>
            <span class="mini-q" aria-hidden="true">?</span>
          </button>
          <span class="fam-badge" style:--fam-color={fColor}>
            <span aria-hidden="true">{famIcon(round.target.family)} </span>{round.target.family} · {round.target.code}
          </span>
          <span>work here?</span>
        </div>

        {#if rhetoricStore.playMode === 'practice'}
          <div class="grade-choices">
            <button
              type="button"
              class="opt-card"
              class:correct={rhetoricStore.revealed && round.grade === 'effective'}
              class:wrong={rhetoricStore.revealed && rhetoricStore.gradeChoice === 'effective' && round.grade !== 'effective'}
              disabled={rhetoricStore.revealed}
              onclick={() => submitRhetoricGradeChoice('effective')}
            >
              <span class="key-badge">1</span>
              <span class="opt-name">✨ Effective — earns its place</span>
            </button>

            <button
              type="button"
              class="opt-card"
              class:correct={rhetoricStore.revealed && round.grade === 'misfire'}
              class:wrong={rhetoricStore.revealed && rhetoricStore.gradeChoice === 'misfire' && round.grade !== 'misfire'}
              disabled={rhetoricStore.revealed}
              onclick={() => submitRhetoricGradeChoice('misfire')}
            >
              <span class="key-badge">2</span>
              <span class="opt-name">⚠️ Overused / Misfire — weakens the piece</span>
            </button>
          </div>
        {/if}

        {#if rhetoricStore.revealed && round.passage.gradeExplanation}
          <div class="grade-explain" class:is-eff={round.grade === 'effective'}>
            <div class="explain-head">
              <strong>{round.grade === 'effective' ? '✨ Effective' : '⚠️ Overused / Misfire'} — {round.target.name}</strong>
              <span class="fam-badge" style:--fam-color={fColor}>
                <span aria-hidden="true">{famIcon(round.target.family)} </span>{round.target.family}
              </span>
            </div>
            <p>{round.passage.gradeExplanation}</p>
            {#if round.passage.sharpen}
              <p class="sharpen-line"><strong>Sharpen:</strong> “{round.passage.sharpen}”</p>
            {/if}
          </div>
        {/if}

        {#if rhetoricStore.revealed || rhetoricStore.playMode === 'demo'}
          <div class="action-row">
            <button type="button" class="btn-submit" onclick={generateRhetoricRound}>
              Next Round <kbd>Enter</kbd>
            </button>
          </div>
        {/if}
      {/if}

      <!-- 1-CLICK DEVICE DEFINITION CARD -->
      {#if inspectedDef}
        {@const dColor = famColor(inspectedDef.family)}
        <aside class="def-card" style:--fam-color={dColor} aria-label={`Definition of ${inspectedDef.name}`}>
          <div class="def-head">
            <strong>{inspectedDef.name}</strong>
            <span class="fam-badge" style:--fam-color={dColor}>
              <span aria-hidden="true">{famIcon(inspectedDef.family)} </span>{inspectedDef.family} · {inspectedDef.code}
            </span>
            <button type="button" class="btn-mini def-close" aria-label="Close definition" onclick={() => (inspectedDef = null)}>
              ✕
            </button>
          </div>
          <p class="def-meaning">{inspectedDef.shortDef}</p>
          <p class="def-example"><strong>Example:</strong> {inspectedDef.example}</p>
          <p class="def-misfire"><strong>Watch out:</strong> {inspectedDef.misfireNote}</p>
        </aside>
      {/if}

      <!-- REVEALED FINDINGS BREAKDOWN -->
      {#if visibleFindings.length > 0 && (round.kind === 'spot' || rhetoricStore.playMode === 'demo')}
        <div class="findings-list">
          {#each visibleFindings as f, idx (f.device)}
            {@const def = DEVICE_BY_ID.get(f.device)}
            {@const fam = def?.family ?? 'Rhythm & Emphasis'}
            {@const fColor = famColor(fam)}
            <div class="finding-card" style:--fam-color={fColor}>
              <div class="finding-head">
                <span class="finding-num">{idx + 1}</span>
                <button
                  type="button"
                  class="name-def-btn"
                  title={`Click to see what ${def?.name ?? f.device} means`}
                  onclick={(e) => toggleInspectDef(def, e)}
                >
                  <strong>{def?.name ?? f.device}</strong>
                  <span class="mini-q" aria-hidden="true">?</span>
                </button>
                <span class="fam-badge" style:--fam-color={fColor}>
                  <span aria-hidden="true">{famIcon(fam)} </span>{fam}{def ? ` · ${def.code}` : ''}
                </span>
              </div>
              <p class="finding-quote">“{f.span}”</p>
              <p class="finding-line"><strong>Job:</strong> {f.job}</p>
              <p class="finding-line"><strong>Why:</strong> {f.why}</p>
            </div>
          {/each}
        </div>
      {:else if rhetoricStore.revealed && round.kind === 'spot' && round.correctIds.length === 0}
        <div class="grade-explain is-eff">
          <strong>📄 Plain Expository Prose — No Rhetorical Device</strong>
          <p>{round.passage.plainReason ?? 'Clear, straightforward exposition without deliberate rhetorical figures.'}</p>
        </div>
      {/if}

      {#if rhetoricStore.playMode === 'demo' && round.kind === 'spot' && rhetoricStore.revealed}
        <div class="action-row">
          <button type="button" class="btn-submit" onclick={generateRhetoricRound}>
            Next Round <kbd>Enter</kbd>
          </button>
        </div>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .rhet-bar {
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
    min-width: 4.8rem;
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
    background: color-mix(in srgb, var(--fam-color, var(--accent)) 18%, var(--panel));
    border-color: var(--fam-color, var(--accent));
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

  .rhet-work {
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
    border-color: var(--ok);
    color: var(--ok);
    background: color-mix(in srgb, var(--ok) 10%, var(--panel));
  }
  .banner.wrong {
    border-color: var(--wrong);
    color: var(--wrong);
    background: color-mix(in srgb, var(--wrong) 10%, var(--panel));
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

  .genre-pill,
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
    background: color-mix(in srgb, var(--hl-color, #7dd3fc) 22%, transparent);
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
  .opt-card:hover:not(:disabled):not(.disabled) {
    border-color: var(--muted);
  }
  .opt-card.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--bg));
  }
  .opt-card.correct {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 12%, var(--bg));
  }
  .opt-card.missed {
    border-color: #f1c40f;
    background: color-mix(in srgb, #f1c40f 12%, var(--bg));
  }
  .opt-card.wrong {
    border-color: var(--wrong);
    background: color-mix(in srgb, var(--wrong) 12%, var(--bg));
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

  .opt-name {
    font-size: 0.88rem;
    font-weight: 600;
  }

  .fam-badge {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    font-size: 0.7rem;
    font-weight: 650;
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
    color: var(--fam-color, var(--accent));
    border: 1px solid color-mix(in srgb, var(--fam-color, var(--accent)) 50%, transparent);
    background: color-mix(in srgb, var(--fam-color, var(--accent)) 12%, transparent);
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
  .opt-plain.selected .key-badge {
    background: var(--accent);
    border-color: var(--accent);
    color: #0b0d12;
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

  .spot-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
  }

  .opt-plain {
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
  .opt-plain.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, var(--bg));
  }
  .opt-plain.correct {
    border-color: var(--ok);
    background: color-mix(in srgb, var(--ok) 12%, var(--bg));
  }
  .opt-plain.wrong {
    border-color: var(--wrong);
    background: color-mix(in srgb, var(--wrong) 12%, var(--bg));
  }

  .grade-prompt {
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

  .grade-choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: 0.55rem;
  }

  .grade-explain {
    padding: 0.8rem 0.95rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-left: 3px solid var(--wrong);
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .grade-explain.is-eff {
    border-left-color: var(--ok);
  }
  .grade-explain p {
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
  .sharpen-line {
    color: var(--fg-soft);
    font-size: 0.83rem !important;
  }

  .def-card {
    padding: 0.78rem 0.95rem;
    border-radius: 8px;
    background: var(--panel-alt);
    border: 1px solid color-mix(in srgb, var(--fam-color, var(--accent)) 55%, var(--border));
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
  .def-misfire {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.46;
  }
  .def-example {
    color: var(--fg-soft);
  }
  .def-misfire {
    color: var(--muted);
    font-size: 0.8rem;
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
    border-left: 3px solid var(--fam-color, var(--accent));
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
    background: var(--fam-color, var(--accent));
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
