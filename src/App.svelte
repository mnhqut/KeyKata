<script lang="ts">
  import { onMount } from 'svelte';
  import { KeysJudge, TextJudge, type Judge } from './core/exercise';
  import { buildWeights, mulberry32, pickNext, tier } from './core/generator';
  import { chordFromEvent, chordId, chordLabels, inputFromText, textFromEvent, type KeyInput } from './core/keyspec';
  import {
    cycle,
    EXPORT_REMINDER_EVERY,
    loadSettings,
    saveSettings,
    SESSION_LENGTHS,
    SPEEDS,
  } from './core/settings';
  import { instantiate, itemLabel } from './core/pack';
  import { buildHistory, recordAttempt, revealLevel, summarise, type ItemHistory } from './core/stats';
  import { expandTemplate } from './core/template';
  import { bigramSlowness, weaknessBoost } from './core/weakness';
  import { exportAttempts, importAttempts, moduleAttempts, requestPersistentStorage, saveAttempt } from './core/storage';
  import type { Attempt, SkillItem } from './core/types';
  import { findSkillMeta, loadSkill, SKILL_LIST, type Skill } from './modules';
  import Keycaps from './ui/Keycaps.svelte';
  import SkillNav from './ui/SkillNav.svelte';
  import Summary from './ui/Summary.svelte';

  type S = unknown;
  type Frame = { state: S; progress: number; ms: number };

  const HOLD_START_MS = 1200;
  const HOLD_END_MS = 1400;
  const REVEAL_DELAY_MS = 2000;
  const FEEDBACK_MS = 700;
  const PAUSE_CHORD = 'Ctrl+Alt+KeyP';
  const MENU_CHORD = 'Ctrl+Alt+KeyM';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let settings = $state(loadSettings());
  const activeMeta = $derived(findSkillMeta(settings.module));
  let skill = $state.raw<Skill<S> | null>(null);
  let ready = $state(false);
  let paletteOpen = $state(false);
  let loadSeq = 0;

  // Session
  let sessionId = '';
  let seed = 0;
  let rand = mulberry32(0);
  let weights = new Map<string, number>();
  let history = new Map<string, ItemHistory>();
  let attempts = $state.raw<Attempt[]>([]);
  let newBests = $state<string[]>([]);
  let finished = $state(false);

  // Exercise
  let item = $state.raw<SkillItem<S> | null>(null);
  let judge: Judge<S> | null = null;
  let tShow = 0;
  let tFirstKey: number | null = null;
  let everShown = false;
  let revealTimer: ReturnType<typeof setTimeout> | undefined;

  let frameIndex = $state(0);
  let userState = $state.raw<S | null>(null);
  let answerShown = $state(true);
  let paused = $state(false);
  let autoPaused = false;
  /** Focused hidden textarea: dead keys and input methods (IME) only compose text inside an editable element. */
  let sink: HTMLTextAreaElement;
  let feedback = $state<{ kind: 'ok' | 'wrong'; message: string } | null>(null);

  const frames = $derived(skill && item ? demoFrames(skill, item) : []);
  const frame = $derived(frames[Math.min(frameIndex, frames.length - 1)]);
  const textModule = $derived(skill?.module.answerKind === 'text');
  const inSession = $derived(ready && !finished && (attempts.length > 0 || userState !== null));
  const byId = $derived(new Map(skill ? skill.pack.items.map((i) => [i.id, i]) : []));

  function answerInputs(it: SkillItem<S>): KeyInput[] {
    return it.answer.kind === 'keys'
      ? it.answer.input.map((chord) => ({ chord, text: null }))
      : [...it.answer.text].map(inputFromText);
  }

  /** Demo = the answer replayed through the module's own simulator, holding on the start and end states. */
  function demoFrames(active: Skill<S>, it: SkillItem<S>): Frame[] {
    const step = active.module.demoStepMs / settings.speed;
    const result: Frame[] = [{ state: it.setup, progress: 0, ms: HOLD_START_MS / settings.speed }];
    let state = it.setup;
    answerInputs(it).forEach((input, i) => {
      state = active.module.apply(state, input);
      result.push({ state, progress: i + 1, ms: step });
    });
    result[result.length - 1].ms = HOLD_END_MS / settings.speed;
    return result;
  }

  async function startSession() {
    const seq = ++loadSeq;
    ready = false;
    item = null;
    clearTimeout(revealTimer);
    const loaded = await loadSkill(activeMeta.id);
    if (seq !== loadSeq) return;
    skill = loaded;
    const past = await moduleAttempts(loaded.id);
    if (seq !== loadSeq) return;
    history = buildHistory(past);
    sessionId = crypto.randomUUID();
    seed = Math.floor(Math.random() * 2 ** 32);
    rand = mulberry32(seed);
    weights = buildWeights(loaded.pack.items, {
      alpha: 1,
      templateShare: loaded.pack.templateShare,
      boost: loaded.module.weakness
        ? loaded.module.weakness(past, loaded.pack.items)
        : loaded.module.answerKind === 'text'
          ? weakness(loaded, past)
          : undefined,
    });
    attempts = [];
    newBests = [];
    finished = false;
    paused = false;
    nextExercise();
    ready = true;
  }

  /** Text items with fixed text, for bigram statistics (a template's text lives on each attempt instead). */
  function fixedText(it: SkillItem<S> | undefined): string | null {
    return it && it.template === undefined && it.answer.kind === 'text' ? it.answer.text : null;
  }

  /** Items full of the bigrams this user types slowly come up more often. */
  function weakness(active: Skill<S>, past: Attempt[]): Map<string, number> {
    const lookup = new Map(active.pack.items.map((i) => [i.id, i]));
    const slowness = bigramSlowness(past, (a) => a.text ?? fixedText(lookup.get(a.itemId)));
    const items = active.pack.items.flatMap((it) => {
      const text = fixedText(it);
      return text === null ? [] : [{ id: it.id, text }];
    });
    return weaknessBoost(items, slowness);
  }

  function nextExercise() {
    if (!skill) return;
    const next = byId.get(pickNext(rand, weights, item?.id ?? null))!;
    startExercise(
      next.template === undefined
        ? next
        : instantiate(skill.module, next, expandTemplate(next.template, rand, skill.pack.slots)),
    );
  }

  function startExercise(next: SkillItem<S>) {
    if (!skill) return;
    item = next;
    judge =
      next.answer.kind === 'keys'
        ? new KeysJudge(next.answer.input, next.answer.accept)
        : new TextJudge(next.answer.text, skill.module.matches!, skill.module.isError);
    tShow = Date.now();
    tFirstKey = null;
    frameIndex = 0;
    userState = null;
    feedback = null;

    clearTimeout(revealTimer);
    // Typing shows the expected text in the view itself, so there is nothing to reveal.
    const level = skill.module.answerInView ? 'visible' : revealLevel(history.get(next.id));
    answerShown = level === 'visible';
    everShown = answerShown;
    if (level === 'delayed') revealTimer = setTimeout(() => reveal(true), REVEAL_DELAY_MS);
  }

  function reveal(shown: boolean) {
    answerShown = shown;
    if (shown) everShown = true;
  }

  onMount(() => {
    sink.focus();
    requestPersistentStorage();
    void startSession();
  });

  $effect(() => {
    if (!ready || paused || finished || !frame) return;
    if (reducedMotion && frameIndex >= frames.length - 1) return;
    const timer = setTimeout(() => (frameIndex = (frameIndex + 1) % frames.length), frame.ms);
    return () => clearTimeout(timer);
  });

  // Ctrl+W and other browser-reserved keys cannot be blocked; at least ask before the tab closes.
  $effect(() => {
    if (!inSession) return;
    const guard = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', guard);
    return () => removeEventListener('beforeunload', guard);
  });

  function update(patch: Partial<typeof settings>) {
    settings = { ...settings, ...patch };
    saveSettings(settings);
  }

  function switchSkill(nextId: string) {
    const meta = findSkillMeta(nextId);
    if (meta.id === activeMeta.id && skill) return;
    update({ module: meta.id });
    sink.focus();
    void startSession();
  }

  function togglePause() {
    if (finished) return;
    autoPaused = false;
    paused = !paused;
    // Paused time is not stored: resuming restarts the current attempt.
    if (!paused && item) startExercise(item);
  }

  function onWindowBlur() {
    if (finished || paused) return;
    autoPaused = true;
    paused = true;
  }

  function onWindowFocus() {
    if (autoPaused && paused && !finished) {
      autoPaused = false;
      paused = false;
      if (item) startExercise(item);
    }
    if (!isFormControl(document.activeElement)) sink.focus();
  }

  async function finish(now: number) {
    if (!skill) return;
    const it = item!;
    const j = judge!;
    const preferredLabel = it.answer.kind === 'keys' ? it.answer.input.map((c) => chordLabels(c).join('+')).join(' ') : '';
    feedback = { kind: 'ok', message: j.preferred ? '✓ Correct' : `✓ Accepted — preferred: ${preferredLabel}` };
    const attempt: Attempt = {
      itemId: it.id,
      module: skill.id,
      sessionId,
      seed,
      packVersion: skill.pack.version,
      mode: 'learning',
      answerVisible: everShown,
      preferred: j.preferred,
      tShow,
      tFirstKey: tFirstKey ?? now,
      tDone: now,
      errors: j.errors,
      keystrokes: j.keystrokes,
      ...(it.template !== undefined && it.answer.kind === 'text' && { text: it.answer.text }),
    };
    await saveAttempt(attempt);
    if (recordAttempt(history, attempt) && !newBests.includes(it.id)) newBests = [...newBests, it.id];
    attempts = [...attempts, attempt];

    setTimeout(() => {
      if (settings.sessionLength > 0 && attempts.length >= settings.sessionLength) endSession();
      else nextExercise();
    }, FEEDBACK_MS);
  }

  function endSession() {
    finished = true;
    clearTimeout(revealTimer);
    update({ sessionsSinceExport: settings.sessionsSinceExport + 1 });
  }

  async function exportData() {
    const url = URL.createObjectURL(await exportAttempts());
    const link = Object.assign(document.createElement('a'), { href: url, download: 'keykata-attempts.json' });
    link.click();
    URL.revokeObjectURL(url);
    update({ sessionsSinceExport: 0 });
  }

  async function importData(file: File) {
    const added = await importAttempts(await file.text());
    alert(`Imported ${added} attempts.`);
    if (skill) history = buildHistory(await moduleAttempts(skill.id));
  }

  function onKeydown(e: KeyboardEvent) {
    if (isFormControl(e.target)) return;
    // Allow native Ctrl/Cmd+C when the user has highlighted text on the page.
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'c' && window.getSelection()?.toString()) {
      return;
    }
    const chord = chordFromEvent(e);
    if (!chord) return;
    const id = chordId(chord);
    if (id === MENU_CHORD) {
      e.preventDefault();
      paletteOpen = !paletteOpen;
      return;
    }
    if (paletteOpen) return;
    if (finished) {
      if (id === 'Enter') {
        e.preventDefault();
        void startSession();
      }
      return;
    }
    // Let dead keys and IME composition reach the sink; the composed text arrives via compositionend.
    if (textModule && (e.isComposing || e.key === 'Dead' || e.keyCode === 229)) return;
    e.preventDefault();
    if (id === PAUSE_CHORD) return togglePause();
    if (id === 'Tab') return reveal(!answerShown);

    const input: KeyInput = { chord, text: textModule ? textFromEvent(e) : null };
    if (textModule && input.text === null && id !== 'Backspace' && id !== 'Enter') return;
    handleInput(input);
  }

  function onCompositionEnd(e: CompositionEvent) {
    sink.value = '';
    if (textModule) for (const ch of e.data) handleInput(inputFromText(ch));
  }

  /** Text inserted without composition (some input methods, on-screen keyboards); normal keys never get here. */
  function onSinkInput(e: Event) {
    if (!(e instanceof InputEvent) || e.isComposing || e.inputType !== 'insertText') return;
    sink.value = '';
    if (textModule && e.data) for (const ch of e.data) handleInput(inputFromText(ch));
  }

  function handleInput(input: KeyInput) {
    if (!ready || paused || feedback || finished || !item || !judge || !skill) return;
    const now = Date.now();
    tFirstKey ??= now;
    const before = userState ?? item.setup;
    const after = skill.module.apply(before, input);
    userState = after;
    const result = judge.press(input, after, now);

    if (result === 'done') {
      clearTimeout(revealTimer);
      void finish(now);
    } else if (result === 'wrong') {
      const noEffect = JSON.stringify(after) === JSON.stringify(before);
      feedback = {
        kind: 'wrong',
        message: `✗ You pressed ${chordLabels(input.chord).join('+')}${noEffect ? ' — no effect' : ''}`,
      };
      setTimeout(() => {
        userState = null;
        feedback = null;
      }, FEEDBACK_MS);
    }
  }

  /** Buttons must not keep focus: Space/Enter would click them, and the sink needs focus for dead keys. */
  function blurAfterClick(e: MouseEvent) {
    (e.currentTarget as HTMLElement).blur();
    sink.focus();
  }

  /** Let native form controls rendered inside a module view keep focus and receive typing. */
  function isFormControl(el: EventTarget | null): boolean {
    return el instanceof Element && el !== sink && el.closest('input, select, textarea') !== null;
  }
</script>

<svelte:window
  onkeydown={onKeydown}
  onblur={onWindowBlur}
  onfocus={onWindowFocus}
  onpointerup={(e) => !isFormControl(e.target) && !window.getSelection()?.toString() && sink.focus()}
/>

<textarea
  bind:this={sink}
  class="ime-sink"
  aria-hidden="true"
  tabindex="-1"
  oncompositionend={onCompositionEnd}
  oninput={onSinkInput}
></textarea>

<main>
  <header>
    <div class="header-left">
      <span class="brand">KeyKata</span>
      <SkillNav items={SKILL_LIST} activeId={activeMeta.id} onSelect={switchSkill} bind:paletteOpen />
    </div>
    <div class="controls">
      <button onclick={(e) => (blurAfterClick(e), update({ speed: cycle(SPEEDS, settings.speed) }))}>
        Demo {settings.speed}×
      </button>
      <button
        onclick={(e) => (blurAfterClick(e), update({ sessionLength: cycle(SESSION_LENGTHS, settings.sessionLength) }))}
      >
        {settings.sessionLength === 0 ? 'Endless' : `${settings.sessionLength} items`}
      </button>
      <button onclick={(e) => (blurAfterClick(e), togglePause())} disabled={finished}>
        {paused ? 'Resume' : 'Pause'}
      </button>
    </div>
  </header>

  <div class="breadcrumb" aria-label="Current skill">
    {#each activeMeta.path as seg, i (i)}
      {#if i > 0}<span class="sep">/</span>{/if}
      <span class:leaf={i === activeMeta.path.length - 1}>{seg}</span>
    {/each}
  </div>

  {#if finished}
    <Summary
      summary={summarise(attempts)}
      label={(id, text) => {
        const it = byId.get(id);
        return it ? itemLabel(it, text) : id;
      }}
      {newBests}
      remindExport={settings.sessionsSinceExport >= EXPORT_REMINDER_EVERY}
      onExport={exportData}
      onImport={importData}
    />
  {:else if ready && skill && item && frame}
    <section class="stage" class:paused aria-label="Demo">
      <skill.module.View state={frame.state} demo={true} />
      {#if reducedMotion}
        <button class="replay" onclick={(e) => (blurAfterClick(e), (frameIndex = 0))}>Replay</button>
      {/if}
    </section>

    {#if userState !== null || textModule}
      <section
        class="stage you"
        class:ok={feedback?.kind === 'ok'}
        class:wrong={feedback?.kind === 'wrong'}
        aria-label="Your attempt"
      >
        <skill.module.View state={userState ?? item.setup} demo={false} />
      </section>
    {/if}

    <p class="explain">{item.explain ? `${item.explain} ` : ''}<span class="tier">{tier(item.usefulness)}</span></p>
    <p class="feedback" role="status">{feedback?.message ?? ''}</p>
    {#if !skill.module.answerInView}
      <Keycaps answer={item.answer} progress={frame.progress} shown={answerShown} />
    {/if}

    <footer>
      {#if paused}
        Paused · Ctrl+Alt+P to resume
      {:else}
        {attempts.length + 1}{settings.sessionLength ? ` / ${settings.sessionLength}` : ''} ·
        {skill.module.answerInView ? '' : 'Tab toggles the answer · '}Ctrl+Alt+M skills · Ctrl+Alt+P pauses
      {/if}
    </footer>
  {:else}
    <p class="loading">Loading {activeMeta.path.join(' / ')}…</p>
  {/if}
</main>
