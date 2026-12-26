<script lang="ts">
  import { tick } from 'svelte';
  import { BASE_TAGS, DRINKS, drinkById, FAMILIES, STYLE_TAGS, type Drink, type Ingredient } from './catalog';
  import { familyMembers, required, type CocktailTopic } from './engine';
  import type { CocktailModuleState } from './model';
  import type { CocktailSettings } from './settings';
  import {
    activeDrinkPool,
    addAnswer,
    answerMode,
    checkDeadline,
    cocktailStore,
    currentSuggestions,
    generateCocktailRound,
    pickFamily,
    removeAnswer,
    revealedDrinks,
    setCocktailTopic,
    showAnswer,
    submitCocktailAnswer,
    submitRatio,
    toggleCocktailTag,
    updateCocktailSettings,
  } from './store.svelte';

  let { state: viewState, demo }: { state: CocktailModuleState; demo: boolean } = $props();

  $effect(() => {
    if (viewState.topic !== cocktailStore.topic) setCocktailTopic(viewState.topic);
  });

  const TOPICS: Record<CocktailTopic, { title: string; subtitle: string }> = {
    build: { title: 'Build the Drink', subtitle: 'Name every ingredient of the drink from memory.' },
    swap: { title: 'One Swap Away', subtitle: 'Get from one drink to another by changing what differs.' },
    family: { title: 'Family Template', subtitle: 'Learn the shared skeleton behind the drinks.' },
  };
  const BUILD_LEVELS: [CocktailSettings['buildLevel'], string][] = [
    ['family', 'Family + slots'],
    ['slots', 'Slots only'],
    ['name', 'Name only'],
    ['ratio', 'Name + ratio'],
  ];
  const SWAP_LEVELS: [CocktailSettings['swapLevel'], string][] = [
    [1, 'One swap'],
    [2, '+ add or drop'],
    [3, '+ two swaps'],
  ];
  const FAMILY_KINDS: [CocktailSettings['familyKind'], string][] = [
    ['mix', 'Mix'],
    ['slot', 'Fill the slot'],
    ['sort', 'Sort'],
    ['list', 'Name them'],
  ];
  const TAG_GROUPS: [string, readonly string[]][] = [
    ['Families', FAMILIES.map((f) => f.name)],
    ['Base', BASE_TAGS],
    ['Style', STYLE_TAGS],
  ];
  const PLACEHOLDERS = {
    ingredient: 'Type an ingredient…',
    drink: 'Type a drink name…',
    ratio: 'Type the ratio, e.g. 2:1:1',
  };

  const topic = $derived(TOPICS[cocktailStore.topic]);
  const settings = $derived(cocktailStore.settings);
  const pool = $derived(activeDrinkPool());
  const round = $derived(cocktailStore.activeRound);
  const mode = $derived(answerMode());

  let input = $state<HTMLInputElement>();
  let query = $state('');
  let highlighted = $state(0);
  let unknown = $state(false);
  let secondsLeft = $state(0);
  let brokenImages = $state<Record<string, boolean>>({});

  const suggestions = $derived(currentSuggestions(query));

  function familyTemplate(name: string): string {
    return FAMILIES.find((f) => f.name === name)?.template ?? '';
  }

  function ingredientLabel(i: Ingredient): string {
    return (i.accept ?? [i.name]).join(' or ');
  }

  function amountLabel(i: Ingredient): string {
    if (i.ml !== undefined) return `${i.ml} ml`;
    if (i.parts !== undefined) return `${i.parts} ${i.parts === 1 ? 'part' : 'parts'}`;
    return i.amount ?? '';
  }

  function clearQuery() {
    query = '';
    highlighted = 0;
    unknown = false;
  }

  /** App moves focus to its hidden textarea on every pointerup, so clicks have to hand it back. */
  function refocus() {
    void tick().then(() => input?.focus());
  }

  function choose(value: string) {
    addAnswer(value);
    clearQuery();
    refocus();
  }

  function onInputKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const suggestion = suggestions[highlighted];
    if (e.key === 'Enter') {
      if (!e.repeat) {
        if (mode === 'ratio') {
          submitRatio(query);
          clearQuery();
        } else if (suggestion) choose(suggestion.value);
        else if (query.trim()) unknown = true;
        else submitCocktailAnswer();
      }
    } else if ((e.key === 'Tab' && !e.shiftKey) || e.key === ',') {
      if (mode === 'ratio' || (e.key === 'Tab' && !query)) return;
      if (suggestion) choose(suggestion.value);
      else unknown = query.trim() !== '';
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const n = suggestions.length;
      if (n === 0) return;
      highlighted = (highlighted + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
    } else if (e.key === 'Backspace' && !query) {
      removeAnswer(cocktailStore.answers.length - 1);
    } else if (e.key === 'Escape') {
      clearQuery();
    } else {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  $effect(() => {
    if (demo) return;
    // Both are dependencies: a new round or a new stage needs an empty, focused box.
    void cocktailStore.round;
    void mode;
    clearQuery();
    refocus();
  });

  $effect(() => {
    const deadline = cocktailStore.deadline;
    if (demo || deadline === null) return;
    const update = () => {
      secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    };
    update();
    const timer = setInterval(() => {
      update();
      checkDeadline();
    }, 250);
    return () => clearInterval(timer);
  });

  // Keyboard-first controls (workspace mount only).
  $effect(() => {
    if (demo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          (target.tagName === 'TEXTAREA' && !target.classList.contains('ime-sink')))
      ) {
        return;
      }

      const r = cocktailStore.activeRound;
      const idle = !r || cocktailStore.revealed;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (idle) generateCocktailRound();
        else if (r.kind !== 'list' && cocktailStore.answers.length > 0) submitCocktailAnswer();
      } else if (e.key === ' ' && r && cocktailStore.revealed) {
        e.preventDefault();
        generateCocktailRound();
      } else if (r?.kind === 'sort' && !cocktailStore.revealed && /^[1-5]$/.test(e.key)) {
        const family = r.options[Number(e.key) - 1];
        if (family) {
          e.preventDefault();
          pickFamily(family.name);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
</script>

{#snippet segments<K extends 'buildLevel' | 'swapLevel' | 'familyKind'>(label: string, key: K, options: [CocktailSettings[K], string][])}
  <div class="segments" role="group" aria-label={label}>
    {#each options as [v, text] (v)}
      <button type="button" class="btn-mini" aria-pressed={settings[key] === v} onclick={() => updateCocktailSettings({ [key]: v })}>{text}</button>
    {/each}
  </div>
{/snippet}

{#snippet slot(text: string | undefined, index: number)}
  {#if text === undefined}
    <span class="slot-empty">?</span>
  {:else if cocktailStore.revealed || cocktailStore.stage === 'ratio' || round?.kind === 'list'}
    <span class="ing-pill">{text}</span>
  {:else}
    <button
      type="button"
      class="ing-pill removable"
      aria-label={`Remove ${text}`}
      onclick={() => {
        removeAnswer(index);
        refocus();
      }}
    >
      {text} <span aria-hidden="true">×</span>
    </button>
  {/if}
{/snippet}

{#snippet photo(d: Drink)}
  <figure class="photo-card">
    {#if d.image && !brokenImages[d.id]}
      <img
        src={d.image}
        alt={d.name}
        loading="lazy"
        referrerpolicy="no-referrer"
        onerror={() => {
          brokenImages = { ...brokenImages, [d.id]: true };
        }}
      />
    {:else}
      <div class="photo-fallback">🍸 {d.name}</div>
    {/if}
    <figcaption>
      <div class="cap-head">
        <strong>{d.name}</strong>
        <span class="muted">{d.family}</span>
      </div>
      {#if d.ratio}
        <span class="muted">Ratio {d.ratio}</span>
      {/if}
      <ul class="recipe">
        {#each d.ingredients as i (i.name)}
          <li>
            <span>{ingredientLabel(i)}{#if i.optional}<span class="muted"> (optional)</span>{/if}</span>
            <span class="muted">{amountLabel(i)}</span>
          </li>
        {/each}
      </ul>
      {#if d.image && !brokenImages[d.id]}
        <a class="credit" href={d.imagePage} target="_blank" rel="noopener noreferrer">{d.imageCredit ?? 'Photo source'}</a>
      {/if}
    </figcaption>
  </figure>
{/snippet}

{#if demo}
  <div class="cocktail-bar">
    <div class="bar-row">
      <div class="bar-title">
        <strong>{topic.title}</strong>
        <span class="bar-sub">{topic.subtitle}</span>
      </div>

      <div class="bar-actions">
        <button class="btn-primary" type="button" onclick={generateCocktailRound}>
          <span class="btn-ico" aria-hidden="true">{round ? '➡️' : '🎲'}</span>{round ? 'Next Round' : 'Generate'}
        </button>
        <button
          class="btn-tag-toggle"
          class:active={cocktailStore.showTagDrawer || settings.tags.length > 0}
          type="button"
          aria-expanded={cocktailStore.showTagDrawer}
          onclick={() => (cocktailStore.showTagDrawer = !cocktailStore.showTagDrawer)}
        >
          <span class="btn-ico" aria-hidden="true">🏷️</span>Tags: {settings.tags.length === 0 ? 'All' : settings.tags.length}
          ({pool.length}/{DRINKS.length})
        </button>
        {#if cocktailStore.attemptCount > 0}
          <span class="score-pill" title="Streak · Solved / Attempts">
            🔥 {cocktailStore.streak} · {cocktailStore.solvedCount}/{cocktailStore.attemptCount}
          </span>
        {/if}
      </div>
    </div>

    <div class="bar-actions">
      {#if cocktailStore.topic === 'build'}
        {@render segments('Level', 'buildLevel', BUILD_LEVELS)}
      {:else if cocktailStore.topic === 'swap'}
        {@render segments('Level', 'swapLevel', SWAP_LEVELS)}
        <button
          type="button"
          class="btn-mini"
          aria-pressed={settings.chain}
          title="The next question starts from the last drink"
          onclick={() => updateCocktailSettings({ chain: !settings.chain })}
        >
          Chain
        </button>
      {:else}
        {@render segments('Question kind', 'familyKind', FAMILY_KINDS)}
      {/if}
    </div>

    {#if cocktailStore.showTagDrawer}
      <div class="tag-drawer">
        {#each TAG_GROUPS as [label, tags] (label)}
          <div class="tag-group">
            <span class="tag-group-label">{label}</span>
            <div class="tag-chips">
              {#each tags as tag (tag)}
                <button
                  type="button"
                  class="tag-chip"
                  class:selected={settings.tags.includes(tag)}
                  aria-pressed={settings.tags.includes(tag)}
                  onclick={() => toggleCocktailTag(tag)}
                >
                  {tag}
                </button>
              {/each}
            </div>
          </div>
        {/each}
        <div class="tag-drawer-foot">
          <button type="button" class="btn-mini" onclick={() => updateCocktailSettings({ matchAll: !settings.matchAll })}>
            Match: {settings.matchAll ? 'ALL tags (AND)' : 'ANY tag (OR)'}
          </button>
          {#if settings.tags.length > 0}
            <button type="button" class="btn-mini" onclick={() => updateCocktailSettings({ tags: [] })}>Clear filters</button>
          {/if}
          <span class="pool-note">{pool.length} matching drink{pool.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    {/if}
  </div>
{:else}
  <div class="cocktail-work">
    {#if !round}
      <div class="empty-state">
        <p class="empty-title">{topic.title}</p>
        <p class="empty-desc">
          {DRINKS.length} cocktails across {FAMILIES.length} families. Filter with the tags above, then press
          <strong>Generate</strong> (or <kbd>Enter</kbd>) to start.
        </p>
      </div>
    {:else}
      <div aria-live="polite">
        {#if cocktailStore.statusMsg}
          <div class="banner" class:ok={cocktailStore.statusMsg.kind === 'ok'} class:wrong={cocktailStore.statusMsg.kind === 'wrong'}>
            {cocktailStore.statusMsg.text}
          </div>
        {/if}
      </div>

      <div class="prompt-card">
        {#if round.kind === 'build'}
          <span class="drink-title">{round.drink.name}</span>
          {#if round.level === 'family'}
            <span class="muted">{round.drink.family}: {familyTemplate(round.drink.family)}</span>
          {/if}
          <div class="ingredient-pills">
            {#each cocktailStore.answers as answer, i (i)}
              {@render slot(answer, i)}
            {/each}
            {#if !cocktailStore.revealed && (round.level === 'family' || round.level === 'slots')}
              {#each { length: Math.max(0, required(round.drink).length - cocktailStore.answers.length) }, i (i)}
                {@render slot(undefined, i)}
              {/each}
            {/if}
          </div>
          {#if cocktailStore.stage === 'ratio' && !cocktailStore.revealed}
            <span class="prompt-label">What is the ratio of {round.drink.ratioOf?.join(' : ')}?</span>
          {/if}
        {:else if round.kind === 'name'}
          <span class="prompt-label">From</span>
          <span class="drink-title">{round.link.from.name}</span>
          <div class="ingredient-pills">
            {#each round.link.remove as name (name)}
              <del class="ing-pill outgoing">{round.link.add.length === 0 ? `without ${name}` : name}</del>
            {/each}
            {#if round.link.remove.length > 0 && round.link.add.length > 0}
              <span aria-hidden="true">→</span>
            {/if}
            {#each round.link.add as name (name)}
              <ins class="ing-pill incoming">{round.link.remove.length === 0 ? `+ ${name}` : name}</ins>
            {/each}
          </div>
          <span class="drink-title">= {cocktailStore.revealed ? round.link.to.name : '?'}</span>
          {#if cocktailStore.hintShown}
            <span class="muted">
              {round.link.from.name}: {round.link.from.ingredients.map(ingredientLabel).join(', ')}
            </span>
          {:else if !cocktailStore.revealed}
            <button
              type="button"
              class="btn-mini hint"
              onclick={() => {
                cocktailStore.hintShown = true;
                refocus();
              }}
            >
              Hint
            </button>
          {/if}
        {:else if round.kind === 'change'}
          <span class="drink-title">{round.link.from.name} → {round.link.to.name}</span>
          <span class="prompt-label">What changes?</span>
          <div class="ingredient-pills">
            {#each [...round.link.remove.map(() => 'Out'), ...round.link.add.map(() => 'In')] as label, i (i)}
              {@const current = !cocktailStore.revealed && i === cocktailStore.answers.length}
              <span class="change-slot" class:current aria-current={current ? 'step' : undefined}>
                <span class="prompt-label">{current ? `▶ ${label}` : label}</span>
                {@render slot(cocktailStore.answers[i], i)}
              </span>
            {/each}
          </div>
        {:else if round.kind === 'slot'}
          <span class="drink-title">{round.drink.family}</span>
          <span class="muted">{familyTemplate(round.drink.family)}</span>
          <div class="ingredient-pills">
            {#each required(round.drink) as ingredient (ingredient.name)}
              {#if ingredient.name !== round.hidden.name}
                <span class="ing-pill">{ingredientLabel(ingredient)}</span>
              {:else}
                {@render slot(cocktailStore.answers[0], 0)}
              {/if}
            {/each}
          </div>
        {:else if round.kind === 'sort'}
          <span class="prompt-label">Which family is this? (keys 1–5)</span>
          <div class="ingredient-pills">
            {#each round.drink.ingredients as ingredient (ingredient.name)}
              <span class="ing-pill">{ingredientLabel(ingredient)}</span>
            {/each}
          </div>
        {:else}
          <span class="drink-title">Name {round.goal} {round.family.name} drinks</span>
          <span class="muted">{round.family.template}</span>
          {#if cocktailStore.deadline !== null}
            <span class="countdown">{secondsLeft} s left</span>
          {/if}
          <div class="ingredient-pills">
            {#each cocktailStore.answers as id, i (id)}
              {@render slot(drinkById(id).name, i)}
            {/each}
          </div>
        {/if}
      </div>

      {#if round.kind === 'sort'}
        <div class="candidate-grid">
          {#each round.options as family, i (family.name)}
            {@const right = cocktailStore.revealed && family.name === round.drink.family}
            {@const wrong = cocktailStore.revealed && !right && family.name === cocktailStore.picked}
            <button
              type="button"
              class="option-card"
              class:correct={right}
              class:wrong
              disabled={cocktailStore.revealed}
              onclick={() => pickFamily(family.name)}
            >
              <span class="key-badge">{i + 1}</span>
              <span class="option-body">
                <span class="option-name">{right ? '✓ ' : wrong ? '✗ ' : ''}{family.name}</span>
                <span class="muted">{family.template}</span>
              </span>
            </button>
          {/each}
        </div>
      {/if}

      {#if mode}
        <div class="answer-box">
          <input
            bind:this={input}
            bind:value={query}
            class="answer-input"
            type="text"
            aria-label="Your answer"
            autocomplete="off"
            spellcheck="false"
            placeholder={PLACEHOLDERS[mode]}
            role={mode === 'ratio' ? undefined : 'combobox'}
            aria-autocomplete={mode === 'ratio' ? undefined : 'list'}
            aria-expanded={mode === 'ratio' ? undefined : suggestions.length > 0}
            aria-controls={mode === 'ratio' ? undefined : 'cocktail-suggestions'}
            aria-activedescendant={suggestions[highlighted] ? `cocktail-option-${highlighted}` : undefined}
            oninput={() => {
              highlighted = 0;
              unknown = false;
            }}
            onkeydown={onInputKey}
          />
          {#if unknown}
            <span class="muted">Not in the list</span>
          {/if}
          {#if mode !== 'ratio'}
            <ul id="cocktail-suggestions" class="suggestions" role="listbox" aria-label="Suggestions" hidden={suggestions.length === 0}>
              {#each suggestions as s, i (s.value)}
                <!-- svelte-ignore a11y_click_events_have_key_events -- the combobox input handles the keys -->
                <li
                  id={`cocktail-option-${i}`}
                  role="option"
                  aria-selected={i === highlighted}
                  onpointerdown={(e) => e.preventDefault()}
                  onclick={() => choose(s.value)}
                >
                  {s.label}{#if s.via}<span class="muted"> ({s.via})</span>{/if}
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}

      {#if cocktailStore.buildResult}
        {@const result = cocktailStore.buildResult}
        <div class="result-pills">
          {#each result.hits as hit, i (i)}
            {#if hit.near}
              <span class="result-pill near">≈ {hit.given} (recipe: {hit.ingredient.name})</span>
            {:else}
              <span class="result-pill hit">✓ {hit.given}</span>
            {/if}
          {/each}
          {#each result.missed as ingredient (ingredient.name)}
            <span class="result-pill missed">＋ {ingredientLabel(ingredient)}</span>
          {/each}
          {#each result.extra as name, i (i)}
            <span class="result-pill extra">✗ {name}</span>
          {/each}
        </div>
      {/if}

      <div class="action-row">
        {#if cocktailStore.revealed}
          <button type="button" class="btn-submit" onclick={generateCocktailRound}>Next Round <kbd>Enter</kbd></button>
        {:else if round.kind !== 'sort'}
          <button type="button" class="btn-mini" onclick={showAnswer}>Show answer</button>
          {#if round.kind === 'build' && cocktailStore.stage === 'main'}
            <button type="button" class="btn-submit" disabled={cocktailStore.answers.length === 0} onclick={submitCocktailAnswer}>
              Check Answer <kbd>Enter</kbd>
            </button>
          {/if}
        {/if}
      </div>

      {#if cocktailStore.revealed}
        {#if round.kind === 'list'}
          <ul class="members">
            {#each familyMembers(round.family.name) as d (d.id)}
              {@const named = cocktailStore.answers.includes(d.id)}
              <li class:named>{named ? '✓ ' : ''}{d.name}</li>
            {/each}
          </ul>
        {:else}
          <div class="reveal-gallery">
            {#each revealedDrinks() as d (d.id)}
              {@render photo(d)}
            {/each}
          </div>
        {/if}
      {/if}
    {/if}
  </div>
{/if}

<style>
  .cocktail-bar {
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

  .bar-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .btn-primary {
    background: var(--accent);
    color: #0b0d12;
    border: none;
    border-radius: 6px;
    padding: 0.42rem 0.9rem;
    font-weight: 650;
    font-size: 0.84rem;
    cursor: pointer;
  }

  .btn-primary:hover {
    filter: brightness(1.08);
  }

  .btn-tag-toggle {
    background: var(--panel);
    color: var(--fg);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.38rem 0.72rem;
    font-size: 0.8rem;
    cursor: pointer;
  }

  .btn-tag-toggle.active {
    border-color: var(--accent);
    color: var(--accent);
  }

  .score-pill {
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.28rem 0.6rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--fg);
  }

  .tag-drawer {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.7rem 0.8rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .tag-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .tag-group-label {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    min-width: 4.5rem;
  }

  .tag-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.32rem;
    flex: 1;
  }

  .tag-chip {
    background: var(--panel);
    color: var(--muted);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 0.2rem 0.62rem;
    font-size: 0.76rem;
    cursor: pointer;
  }

  .tag-chip:hover {
    color: var(--fg);
    border-color: var(--muted);
  }

  .tag-chip.selected {
    background: color-mix(in srgb, var(--accent) 18%, var(--panel));
    border-color: var(--accent);
    color: var(--fg);
    font-weight: 600;
  }

  .tag-drawer-foot {
    display: flex;
    flex-wrap: wrap;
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
    padding: 0.22rem 0.55rem;
    font-size: 0.75rem;
    cursor: pointer;
  }

  .btn-mini:disabled {
    opacity: 0.45;
    cursor: default;
  }

  .cocktail-work {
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
    padding: 0.55rem 0.8rem;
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
    color: color-mix(in srgb, #e74c3c 75%, var(--fg));
    background: color-mix(in srgb, #e74c3c 10%, var(--panel));
  }

  .prompt-card {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 0.85rem 1rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .prompt-label {
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }

  .ingredient-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }

  .ing-pill {
    padding: 0.34rem 0.78rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--accent) 16%, var(--panel));
    border: 1px solid var(--accent);
    color: var(--fg);
    font-size: 0.92rem;
    font-weight: 600;
    text-transform: capitalize;
  }

  .option-card {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    text-align: left;
    padding: 0.62rem 0.8rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--fg);
    cursor: pointer;
    transition: border-color 0.12s, background 0.12s;
  }

  .option-card:hover:not(:disabled) {
    border-color: var(--muted);
  }

  .option-card.correct {
    border-color: #2ecc71;
    background: color-mix(in srgb, #2ecc71 12%, var(--bg));
  }

  .option-card.wrong {
    border-color: #e74c3c;
    background: color-mix(in srgb, #e74c3c 12%, var(--bg));
  }

  .option-card:disabled {
    cursor: default;
  }

  .btn-ico {
    margin-right: 0.3rem;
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

  .option-name {
    font-size: 0.94rem;
    font-weight: 600;
  }

  .action-row {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }

  .btn-submit {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    background: var(--accent);
    color: #0b0d12;
    border: none;
    border-radius: 6px;
    padding: 0.48rem 1rem;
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

  .reveal-gallery {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 22rem));
    justify-content: center;
    gap: 0.85rem;
    margin-top: 0.2rem;
  }

  .photo-card {
    margin: 0;
    border-radius: 8px;
    overflow: hidden;
    background: var(--bg);
    border: 1px solid var(--border);
    display: flex;
    flex-direction: column;
  }

  .photo-card img {
    width: 100%;
    aspect-ratio: 4 / 3;
    max-height: 17rem;
    object-fit: contain;
    display: block;
    background: var(--panel-alt);
  }

  .photo-fallback {
    aspect-ratio: 4 / 3;
    max-height: 17rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--panel);
    color: var(--muted);
    font-size: 0.92rem;
    font-weight: 600;
  }

  .photo-card figcaption {
    padding: 0.6rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .cap-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.4rem;
    font-size: 0.9rem;
  }

  kbd {
    font-family: inherit;
    font-size: 0.74rem;
    padding: 0.08rem 0.34rem;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--panel);
  }

  .segments {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }

  .btn-mini[aria-pressed='true'] {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 18%, var(--panel));
    font-weight: 650;
  }

  .muted {
    font-size: 0.78rem;
    color: var(--muted);
  }

  .drink-title {
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--fg);
  }

  .countdown {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .hint {
    align-self: flex-start;
  }

  button.removable {
    cursor: pointer;
    font-family: inherit;
  }

  .slot-empty {
    min-width: 3rem;
    padding: 0.34rem 0.78rem;
    border-radius: 999px;
    border: 1px dashed var(--muted);
    color: var(--muted);
    text-align: center;
  }

  .outgoing {
    text-decoration: line-through;
    border-color: #e74c3c;
    background: color-mix(in srgb, #e74c3c 14%, var(--panel));
  }

  .incoming {
    text-decoration: none;
    border-color: #2ecc71;
    background: color-mix(in srgb, #2ecc71 16%, var(--panel));
  }

  .change-slot {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.25rem 0.4rem;
    border-radius: 8px;
    border: 1px solid transparent;
  }
  .change-slot.current {
    border-color: var(--accent);
  }

  .candidate-grid {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .option-card.correct,
  .option-card.wrong {
    opacity: 1;
  }

  .option-body {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
  }

  .answer-box {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .answer-input {
    width: 100%;
    box-sizing: border-box;
    padding: 0.55rem 0.75rem;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--fg);
    font: inherit;
  }
  .answer-input:focus {
    outline: none;
    border-color: var(--accent);
  }

  .suggestions {
    list-style: none;
    margin: 0;
    padding: 0.25rem;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--panel);
  }
  .suggestions li {
    padding: 0.34rem 0.6rem;
    border-radius: 5px;
    cursor: pointer;
  }
  .suggestions li[aria-selected='true'] {
    background: color-mix(in srgb, var(--accent) 22%, var(--panel));
  }

  .result-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .result-pill {
    font-size: 0.82rem;
    padding: 0.14rem 0.55rem;
    border-radius: 4px;
    border: 1px solid var(--tone);
    background: color-mix(in srgb, var(--tone) 14%, var(--panel));
    color: var(--fg);
  }
  .result-pill.hit {
    --tone: #2ecc71;
  }
  .result-pill.near {
    --tone: #e67e22;
  }
  .result-pill.missed {
    --tone: #f1c40f;
  }
  .result-pill.extra {
    --tone: #e74c3c;
  }

  .recipe {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 0.8rem;
  }
  .recipe li {
    display: flex;
    justify-content: space-between;
    gap: 0.6rem;
  }

  .credit {
    font-size: 0.68rem;
    color: var(--muted);
    overflow-wrap: anywhere;
  }

  .members {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .members li {
    font-size: 0.82rem;
    padding: 0.16rem 0.55rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    color: var(--muted);
  }
  .members li.named {
    border-color: #2ecc71;
    color: var(--fg);
  }
</style>
