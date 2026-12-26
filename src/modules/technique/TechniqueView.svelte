<script lang="ts">
  import { syncedDemoSpeed } from '../../ui/workspace/demoSpeed.svelte';
  import ScorePill from '../../ui/workspace/ScorePill.svelte';
  import TagDrawer from '../../ui/workspace/TagDrawer.svelte';
  import '../../ui/workspace/workspace.css';
  import { splitBySpans } from './engine';
  import type { TechniqueState } from './index';
  import type { Trainer } from './trainer.svelte';
  import type { Choice, Technique } from './types';

  let { trainer, state: viewState, demo }: { trainer: Trainer; state: TechniqueState; demo: boolean } = $props();

  $effect(() => trainer.setTopic(viewState.topic));

  const demoSpeed = syncedDemoSpeed();

  const config = $derived(trainer.config);
  const labels = $derived(config.labels);
  const modeLabels = $derived(labels.modes[trainer.mode]);
  const groupsByName = $derived(new Map(config.groups.map((g) => [g.name, g])));
  const settingIcons = $derived(new Map(config.settings.map((s) => [s.name, s.icon])));
  const round = $derived(trainer.round);
  const selectedSet = $derived(new Set(trainer.selectedIds));
  const filterCount = $derived(trainer.groups.length + trainer.settings.length);

  // Single-pass Demo animation (workspace mount only)
  let demoPlaying = $state(false);
  let demoToken = 0;

  let inspectedDef = $state.raw<Technique | null>(null);

  function toggleInspectDef(def: Technique, e: MouseEvent) {
    e.stopPropagation();
    inspectedDef = inspectedDef?.id === def.id ? null : def;
  }

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  async function playDemoOnce() {
    const r = trainer.round;
    if (!r) return;
    const myToken = ++demoToken;
    demoPlaying = true;
    trainer.demoVisibleCount = 0;
    trainer.revealed = false;

    await sleep(Math.round(700 / demoSpeed.current));
    if (myToken !== demoToken) return;

    for (let i = 1; i <= r.passage.findings.length; i++) {
      trainer.demoVisibleCount = i;
      await sleep(Math.round(1300 / demoSpeed.current));
      if (myToken !== demoToken) return;
    }
    trainer.revealed = true;
    demoPlaying = false;
  }

  let lastAnimatedRound = 0;
  $effect(() => {
    if (demo) return;
    const rn = trainer.roundNumber;
    if (rn > 0 && rn !== lastAnimatedRound) {
      lastAnimatedRound = rn;
      demoToken += 1;
      demoPlaying = false;
      if (trainer.playMode === 'demo' && trainer.round) {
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

      const r = trainer.round;

      if (e.key === 'Escape' && inspectedDef) {
        e.preventDefault();
        inspectedDef = null;
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (!r || trainer.revealed) {
          trainer.nextRound();
        } else if (trainer.playMode === 'practice') {
          trainer.submitSpot();
        }
        return;
      }

      if (e.key === ' ' && r && trainer.revealed) {
        e.preventDefault();
        trainer.nextRound();
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && r && trainer.playMode === 'demo') {
        e.preventDefault();
        playDemoOnce();
        return;
      }

      if (!r || trainer.revealed || trainer.playMode === 'demo') return;

      if (r.kind === 'spot') {
        if (e.key === '0') {
          e.preventDefault();
          trainer.toggleClean();
          return;
        }
        if (/^[1-6]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < r.options.length) {
            e.preventDefault();
            trainer.toggleOption(r.options[idx].id);
          }
        }
      } else if (e.key === '1' || e.key === '2') {
        e.preventDefault();
        trainer.submitChoice(e.key === '1' ? 1 : 2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const highlightedSegments = $derived.by(() => {
    if (!round) return [];
    const { findings, text } = round.passage;
    const showCount =
      trainer.playMode === 'demo'
        ? trainer.demoVisibleCount
        : trainer.revealed || (round.kind === 'judge' && config.highlightInJudge)
          ? findings.length
          : 0;
    return splitBySpans(text, findings, showCount);
  });

  const visibleFindings = $derived.by(() => {
    if (!round) return [];
    if (trainer.playMode === 'demo') {
      return round.passage.findings.slice(0, trainer.demoVisibleCount);
    }
    return trainer.revealed && (round.kind === 'spot' || config.findingsInJudge) ? round.passage.findings : [];
  });

  const groupColor = (t: Technique) => groupsByName.get(t.group)?.color;
</script>

{#snippet groupBadge(t: Technique)}
  <span class="group-badge" style:--group-color={groupColor(t)}>
    <span aria-hidden="true">{groupsByName.get(t.group)?.icon} </span>{t.group}{t.code ? ` · ${t.code}` : ''}
  </span>
{/snippet}

{#snippet nameButton(t: Technique)}
  <button
    type="button"
    class="name-def-btn"
    title={`Click to see what ${t.name} means`}
    onclick={(e) => toggleInspectDef(t, e)}
  >
    <strong>{t.name}</strong>
    <span class="mini-q" aria-hidden="true">?</span>
  </button>
{/snippet}

{#snippet nextRoundRow()}
  <div class="action-row">
    <button type="button" class="btn-submit" onclick={() => trainer.nextRound()}>
      Next Round <kbd>Enter</kbd>
    </button>
  </div>
{/snippet}

{#if demo}
  <div class="ws ws-bar">
    <div class="bar-row">
      <div class="bar-title">
        <strong>{modeLabels.title}</strong>
        <span class="bar-sub">{trainer.playMode === 'demo' ? labels.demoHint : modeLabels.hint}</span>
      </div>

      <div class="bar-actions">
        <div class="mode-seg" role="group" aria-label="Mode">
          <button type="button" class:active={trainer.playMode === 'demo'} onclick={() => trainer.setPlayMode('demo')}>
            🎬 Demo
          </button>
          <button
            type="button"
            class:active={trainer.playMode === 'practice'}
            onclick={() => trainer.setPlayMode('practice')}
          >
            🎯 Practice
          </button>
        </div>

        <button class="btn-primary" type="button" onclick={() => trainer.nextRound()}>
          <span class="btn-ico" aria-hidden="true">{round ? '➡️' : '🎲'}</span>{round ? 'Next Round' : 'Generate'}
        </button>

        <button
          class="btn-filter"
          class:active={trainer.showDrawer || filterCount > 0}
          type="button"
          onclick={() => (trainer.showDrawer = !trainer.showDrawer)}
        >
          <span class="btn-ico" aria-hidden="true">🏷️</span>Filters{filterCount > 0 ? `: ${filterCount}` : ''}
          ({trainer.pool.length}/{trainer.basePool.length})
        </button>

        <ScorePill streak={trainer.streak} solved={trainer.solved} attempts={trainer.attempts} />
      </div>
    </div>

    {#if trainer.showDrawer}
      <TagDrawer
        groups={[
          {
            label: labels.groups,
            tags: config.groups,
            selected: trainer.groups,
            toggle: (name) => trainer.toggleGroup(name),
          },
          {
            label: labels.settings,
            tags: config.settings,
            selected: trainer.settings,
            toggle: (name) => trainer.toggleSetting(name),
          },
        ]}
        note={`${trainer.pool.length} matching passage${trainer.pool.length === 1 ? '' : 's'}`}
        onClear={() => trainer.clearFilters()}
      />
    {/if}
  </div>
{:else}
  <div class="ws ws-work">
    {#if !round}
      <div class="empty-state">
        <p class="empty-title">{modeLabels.icon} {modeLabels.title}</p>
        <p class="empty-desc">
          {labels.summary(trainer.basePool.length)}
          Choose <strong>Demo</strong> or <strong>Practice</strong> above, then press <strong>Generate</strong> (or <kbd>Enter</kbd>).
        </p>
      </div>
    {:else}
      {#if trainer.status}
        <div class="banner" class:ok={trainer.status.kind === 'ok'} class:wrong={trainer.status.kind === 'wrong'}>
          {trainer.status.text}
        </div>
      {/if}

      <div class="passage-card">
        <div class="passage-meta">
          <span class="meta-pill">
            <span aria-hidden="true">{settingIcons.get(round.passage.setting)} </span>{round.passage.setting}
          </span>
          {#if round.passage.source !== 'curated'}
            <span class="meta-pill">{labels.source(round.passage.source)}</span>
          {/if}
          {#if trainer.playMode === 'demo'}
            <button type="button" class="btn-mini replay-btn" onclick={playDemoOnce}>
              {demoPlaying ? '↻ Restart' : '↻ Replay'} <kbd>R</kbd>
            </button>
          {/if}
        </div>

        <blockquote class="passage-text">
          {#each highlightedSegments as seg, idx (idx)}
            {#if seg.finding}
              <mark class="span-hl" style:--group-color={groupColor(trainer.technique(seg.finding.technique))}>
                {seg.text}<sup class="span-num">{(seg.findingIndex ?? 0) + 1}</sup>
              </mark>
            {:else}
              {seg.text}
            {/if}
          {/each}
        </blockquote>
      </div>

      {#if round.kind === 'spot' && trainer.playMode === 'practice'}
        <div class="options-grid">
          {#each round.options as opt, i (opt.id)}
            {@const isSelected = selectedSet.has(opt.id)}
            {@const isCorrect = round.correctIds.includes(opt.id)}
            <div
              role="button"
              tabindex={trainer.revealed ? -1 : 0}
              aria-disabled={trainer.revealed}
              class="option-card"
              class:selected={isSelected && !trainer.revealed}
              class:correct={trainer.revealed && isCorrect}
              class:wrong={trainer.revealed && isSelected && !isCorrect}
              class:missed={trainer.revealed && !isSelected && isCorrect}
              class:disabled={trainer.revealed}
              onclick={() => trainer.toggleOption(opt.id)}
              onkeydown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !trainer.revealed) {
                  e.preventDefault();
                  trainer.toggleOption(opt.id);
                }
              }}
            >
              <span class="key-badge">{i + 1}</span>
              <div class="opt-body">
                <span class="option-name">{opt.name}</span>
                {#if trainer.revealed}
                  {@render groupBadge(opt)}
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
            class="option-card clean"
            class:selected={trainer.markedClean && !trainer.revealed}
            class:correct={trainer.revealed && round.correctIds.length === 0}
            class:wrong={trainer.revealed && trainer.markedClean && round.correctIds.length > 0}
            disabled={trainer.revealed}
            onclick={() => trainer.toggleClean()}
          >
            <span class="key-badge">0</span>
            <span>{labels.cleanOption}</span>
          </button>

          {#if !trainer.revealed}
            <button
              type="button"
              class="btn-submit"
              disabled={trainer.selectedIds.length === 0 && !trainer.markedClean}
              onclick={() => trainer.submitSpot()}
            >
              Check Answer <kbd>Enter</kbd>
            </button>
          {:else}
            <button type="button" class="btn-submit" onclick={() => trainer.nextRound()}>
              Next Round <kbd>Enter</kbd>
            </button>
          {/if}
        </div>
      {/if}

      {#if round.kind === 'judge'}
        {@const suspect = round.suspect}
        <div class="judge-prompt">
          <span>{labels.judgeQuestion[0]}</span>
          {@render nameButton(suspect)}
          {@render groupBadge(suspect)}
          <span>{labels.judgeQuestion[1]}</span>
        </div>

        {#if trainer.playMode === 'practice'}
          <div class="judge-choices">
            {#each labels.choices(suspect) as text, i (i)}
              {@const n = (i + 1) as Choice}
              <button
                type="button"
                class="option-card"
                class:correct={trainer.revealed && round.answer === n}
                class:wrong={trainer.revealed && trainer.choice === n && round.answer !== n}
                disabled={trainer.revealed}
                onclick={() => trainer.submitChoice(n)}
              >
                <span class="key-badge">{n}</span>
                <span class="option-name">{text}</span>
              </button>
            {/each}
          </div>
        {/if}

        {#if trainer.revealed && round.passage.verdictReason}
          <div class="judge-explain" class:good={round.answer === labels.goodChoice}>
            <div class="explain-head">
              <strong>{labels.verdictTitle(round.answer, suspect)}</strong>
              {@render groupBadge(suspect)}
            </div>
            <p>{round.passage.verdictReason}</p>
            {#if labels.rewrite && round.passage.rewrite}
              <p class="explain-extra"><strong>{labels.rewrite}:</strong> “{round.passage.rewrite}”</p>
            {/if}
            {#if labels.verdictRule}
              <p class="explain-extra"><em>Rule:</em> {labels.verdictRule(suspect)}</p>
            {/if}
          </div>
        {/if}

        {#if trainer.revealed || trainer.playMode === 'demo'}
          {@render nextRoundRow()}
        {/if}
      {/if}

      {#if inspectedDef}
        <aside class="def-card" style:--group-color={groupColor(inspectedDef)} aria-label={`Definition of ${inspectedDef.name}`}>
          <div class="def-head">
            <strong>{inspectedDef.name}</strong>
            {@render groupBadge(inspectedDef)}
            <button type="button" class="btn-mini def-close" aria-label="Close definition" onclick={() => (inspectedDef = null)}>
              ✕
            </button>
          </div>
          <p>{inspectedDef.shortDef}</p>
          <p class="def-example"><strong>Example:</strong> {inspectedDef.example}</p>
          <p class="def-note"><strong>{labels.note}:</strong> {inspectedDef.note}</p>
        </aside>
      {/if}

      {#if visibleFindings.length > 0}
        <div class="findings-list">
          {#each visibleFindings as f, idx (f.technique)}
            {@const def = trainer.technique(f.technique)}
            <div class="finding-card" style:--group-color={groupColor(def)}>
              <div class="finding-head">
                <span class="finding-num">{idx + 1}</span>
                {@render nameButton(def)}
                {@render groupBadge(def)}
              </div>
              <p class="finding-quote">“{f.span}”</p>
              <p class="finding-line"><strong>{labels.findingLines[0]}:</strong> {f.lines[0]}</p>
              <p class="finding-line"><strong>{labels.findingLines[1]}:</strong> {f.lines[1]}</p>
            </div>
          {/each}
        </div>
      {:else if trainer.revealed && round.kind === 'spot' && round.correctIds.length === 0}
        <div class="judge-explain good">
          <strong>{labels.cleanTitle}</strong>
          <p>{round.passage.cleanReason ?? labels.cleanFallback}</p>
        </div>
      {/if}

      {#if trainer.playMode === 'demo' && round.kind === 'spot' && trainer.revealed}
        {@render nextRoundRow()}
      {/if}
    {/if}
  </div>
{/if}

<style>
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

  .passage-card,
  .judge-explain,
  .def-card,
  .finding-card {
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
    padding: 0.78rem 0.95rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
  }
  .passage-meta,
  .judge-prompt,
  .explain-head,
  .def-head,
  .finding-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }
  .span-num,
  .btn-def,
  .mini-q,
  .finding-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    font-weight: 700;
  }

  .passage-card {
    gap: 0.6rem;
    padding: 1rem 1.15rem;
    border-radius: 9px;
  }
  .meta-pill {
    font-size: 0.74rem;
    padding: 0.14rem 0.52rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--muted);
  }
  .replay-btn,
  .def-close {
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
    background: color-mix(in srgb, var(--group-color, #7dd3fc) 22%, transparent);
    border-bottom: 2px solid var(--group-color, #7dd3fc);
    color: var(--fg);
    padding: 0.05rem 0.15rem;
    border-radius: 3px;
  }
  .span-num {
    font-size: 0.68rem;
    margin-left: 0.18rem;
    padding: 0 0.28rem;
    background: var(--group-color, #7dd3fc);
    color: #0b0d12;
  }

  .options-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.48rem;
  }
  .opt-body {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
    flex: 1;
  }
  .group-badge {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    font-size: 0.7rem;
    font-weight: 650;
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
    color: var(--group-color, var(--accent));
    border: 1px solid color-mix(in srgb, var(--group-color, var(--accent)) 50%, transparent);
    background: color-mix(in srgb, var(--group-color, var(--accent)) 12%, transparent);
  }
  .btn-def {
    width: 1.45rem;
    height: 1.45rem;
    padding: 0;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    font-size: 0.74rem;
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
    width: 1.05rem;
    height: 1.05rem;
    font-size: 0.68rem;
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
  .clean {
    padding: 0.45rem 0.8rem;
    font-size: 0.84rem;
  }

  .judge-prompt {
    font-size: 0.96rem;
    padding: 0.6rem 0.85rem;
    border-radius: 8px;
    background: var(--panel);
    border: 1px solid var(--border);
  }
  .judge-choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: 0.55rem;
  }
  .judge-explain {
    border-left: 3px solid var(--wrong);
  }
  .judge-explain.good {
    border-left-color: var(--ok);
  }
  .judge-explain p {
    margin: 0;
    font-size: 0.87rem;
    line-height: 1.5;
  }
  .judge-explain .explain-extra {
    color: var(--fg-soft);
    font-size: 0.83rem;
  }

  .def-card {
    background: var(--panel-alt);
    border-color: color-mix(in srgb, var(--group-color, var(--accent)) 55%, var(--border));
  }
  .def-card p {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.46;
  }
  .def-card .def-example {
    color: var(--fg-soft);
  }
  .def-card .def-note {
    color: var(--muted);
    font-size: 0.8rem;
  }

  .findings-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .finding-card {
    border-left: 3px solid var(--group-color, var(--accent));
  }
  .finding-num {
    width: 1.35rem;
    height: 1.35rem;
    background: var(--group-color, var(--accent));
    color: #0b0d12;
    font-size: 0.75rem;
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
</style>
