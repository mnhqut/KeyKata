import { isChallengeActiveFor, nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import { DRINKS, drinkById, filterDrinks, type Drink } from './catalog';
import {
  evaluateBuild,
  evaluateChange,
  evaluateName,
  evaluateRatio,
  evaluateSlot,
  familyMembers,
  generateBuildRound,
  generateFamilyRound,
  generateSwapRound,
  linksFor,
  LIST_SECONDS,
  suggest,
  type BuildEvaluation,
  type CocktailRound,
  type CocktailTopic,
  type Suggestion,
} from './engine';
import { loadCocktailSettings, saveCocktailSettings, type CocktailSettings } from './settings';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

/** Raw state: the engine compares drinks by identity, which reactive proxies would break. Replace values, never mutate them. */
class CocktailStore {
  topic = $state.raw<CocktailTopic>('build');
  settings = $state.raw<CocktailSettings>(loadCocktailSettings());
  showTagDrawer = $state.raw(false);
  /** Increases with each new round. */
  round = $state.raw(0);
  activeRound = $state.raw<CocktailRound | null>(null);
  /** 'ratio' follows a correct ingredient list at the ratio level. */
  stage = $state.raw<'main' | 'ratio'>('main');
  /** Ingredient names (build, change, slot) or drink ids (name, list), in the order given. */
  answers = $state.raw<string[]>([]);
  /** Family chosen in a sort round. */
  picked = $state.raw<string | null>(null);
  revealed = $state.raw(false);
  buildResult = $state.raw<BuildEvaluation | null>(null);
  /** The drink made in a slot round, which may differ from the one it was built on. */
  slotMade = $state.raw<Drink | null>(null);
  hintShown = $state.raw(false);
  /** End time of a list round, in Date.now() terms. */
  deadline = $state.raw<number | null>(null);
  statusMsg = $state.raw<StatusBanner | null>(null);
  streak = $state.raw(0);
  solvedCount = $state.raw(0);
  attemptCount = $state.raw(0);
}

export const cocktailStore = new CocktailStore();

/** In-session miss counts per drink, so missed drinks return more often. */
const weakness = new Map<string, number>();
const RECENT = 4;
let recentIds: string[] = [];

function clearRound() {
  cocktailStore.stage = 'main';
  cocktailStore.answers = [];
  cocktailStore.picked = null;
  cocktailStore.revealed = false;
  cocktailStore.buildResult = null;
  cocktailStore.slotMade = null;
  cocktailStore.hintShown = false;
  cocktailStore.deadline = null;
  cocktailStore.statusMsg = null;
}

export function setCocktailTopic(next: CocktailTopic) {
  if (next === cocktailStore.topic) return;
  cocktailStore.topic = next;
  cocktailStore.activeRound = null;
  recentIds = [];
  clearRound();
}

export function updateCocktailSettings(patch: Partial<CocktailSettings>) {
  cocktailStore.settings = { ...cocktailStore.settings, ...patch };
  saveCocktailSettings(cocktailStore.settings);
}

export function toggleCocktailTag(tag: string) {
  const { tags } = cocktailStore.settings;
  updateCocktailSettings({ tags: tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag] });
}

export function activeDrinkPool(): Drink[] {
  return filterDrinks(cocktailStore.settings.tags, cocktailStore.settings.matchAll);
}

/** The drink a round is about: what gets repeated after a miss. */
function drinkOf(r: CocktailRound): Drink | null {
  if (r.kind === 'name' || r.kind === 'change') return r.link.to;
  return r.kind === 'list' ? null : r.drink;
}

export function generateCocktailRound() {
  const skillId = `cocktail-${cocktailStore.topic}`;
  const inChallenge = isChallengeActiveFor(skillId);
  const rng = nextRoundRng(skillId);
  // Challenge rounds must be the same for everyone, so personal settings and misses are ignored.
  const weak = inChallenge ? new Map<string, number>() : weakness;
  const { buildLevel, swapLevel, chain, familyKind } = cocktailStore.settings;
  const filtered = inChallenge ? [...DRINKS] : activeDrinkPool();
  const previous = cocktailStore.activeRound;
  const avoidId = inChallenge ? null : (recentIds[0] ?? null);

  let usedFallback = filtered.length === 0;
  let pool = usedFallback ? [...DRINKS] : filtered;
  let next: CocktailRound;
  if (cocktailStore.topic === 'build') {
    next = generateBuildRound(pool, inChallenge ? 'slots' : buildLevel, rng, weak, avoidId);
  } else if (cocktailStore.topic === 'swap') {
    const level = inChallenge ? 1 : swapLevel;
    let links = linksFor(pool, level);
    if (links.length === 0) {
      usedFallback = true;
      pool = [...DRINKS];
      links = linksFor(pool, level);
    }
    const from = !inChallenge && chain && previous && 'link' in previous ? previous.link.to.id : null;
    next = generateSwapRound(links, rng, weak, inChallenge ? [] : recentIds, from);
  } else {
    // List rounds run on a clock, which would make challenge scores depend on typing speed.
    const kinds = inChallenge ? (['slot', 'sort'] as const) : familyKind === 'mix' ? (['slot', 'sort', 'list'] as const) : [familyKind];
    next = generateFamilyRound(pool, kinds, rng, weak, avoidId);
  }

  clearRound();
  cocktailStore.round += 1;
  cocktailStore.activeRound = next;
  if (next.kind === 'list') cocktailStore.deadline = Date.now() + LIST_SECONDS * 1000;
  const about = drinkOf(next);
  if (about) recentIds = [about.id, ...recentIds].slice(0, RECENT);
  if (usedFallback) {
    cocktailStore.statusMsg = { kind: 'info', text: `No drink fits your tag filter here, so all ${DRINKS.length} drinks are used.` };
  }
}

function finish(correct: boolean, text: string, drinks: Drink[], itemId: string) {
  const skillId = `cocktail-${cocktailStore.topic}`;
  cocktailStore.revealed = true;
  cocktailStore.deadline = null;
  cocktailStore.statusMsg = { kind: correct ? 'ok' : 'wrong', text: `${correct ? '✓' : '✗'} ${text}` };
  cocktailStore.attemptCount += 1;
  recordChallengeOutcome(skillId, correct);
  void recordWorkspaceAttempt({ module: skillId, itemId, correct });
  if (correct) {
    cocktailStore.solvedCount += 1;
    cocktailStore.streak += 1;
  } else {
    cocktailStore.streak = 0;
  }
  for (const d of drinks) {
    const misses = weakness.get(d.id) ?? 0;
    weakness.set(d.id, correct ? Math.max(0, misses - 0.5) : misses + 1);
  }
}

/** What the text box is asking for now. */
export function answerMode(): 'ingredient' | 'drink' | 'ratio' | null {
  const r = cocktailStore.activeRound;
  if (!r || cocktailStore.revealed || r.kind === 'sort') return null;
  if (cocktailStore.stage === 'ratio') return 'ratio';
  return r.kind === 'name' || r.kind === 'list' ? 'drink' : 'ingredient';
}

export function currentSuggestions(query: string): Suggestion[] {
  const mode = answerMode();
  if (mode !== 'ingredient' && mode !== 'drink') return [];
  // One recipe never repeats an ingredient, and a listed drink counts once.
  return suggest(mode, query, 6 + cocktailStore.answers.length)
    .filter((s) => cocktailStore.activeRound?.kind === 'change' || !cocktailStore.answers.includes(s.value))
    .slice(0, 6);
}

export function addAnswer(value: string) {
  const r = cocktailStore.activeRound;
  if (!r || cocktailStore.revealed) return;
  cocktailStore.statusMsg = null;
  if (r.kind === 'list') {
    const d = drinkById(value);
    if (d.family !== r.family.name) {
      cocktailStore.statusMsg = { kind: 'info', text: `${d.name} is in ${d.family}, not ${r.family.name}.` };
      return;
    }
    cocktailStore.answers = [...cocktailStore.answers, value];
    submitCocktailAnswer();
    return;
  }
  cocktailStore.answers = [...cocktailStore.answers, value];
  if (r.kind !== 'build' && cocktailStore.answers.length >= answersNeeded(r)) submitCocktailAnswer();
}

function answersNeeded(r: CocktailRound): number {
  if (r.kind === 'list') return r.goal;
  return r.kind === 'change' ? r.link.remove.length + r.link.add.length : 1;
}

export function removeAnswer(index: number) {
  if (cocktailStore.revealed || cocktailStore.stage === 'ratio') return;
  // A drink already accepted in a list round stays accepted.
  if (cocktailStore.activeRound?.kind === 'list') return;
  cocktailStore.answers = cocktailStore.answers.filter((_, i) => i !== index);
}

function describeChange(remove: string[], add: string[]): string {
  if (remove.length === 0) return `add ${add.join(' and ')}`;
  if (add.length === 0) return `leave out ${remove.join(' and ')}`;
  return `${remove.join(' and ')} → ${add.join(' and ')}`;
}

/** Does nothing while the answer is incomplete, so a stray Enter does not cost the round. */
export function submitCocktailAnswer() {
  const r = cocktailStore.activeRound;
  if (r && cocktailStore.stage === 'main' && cocktailStore.answers.length >= answersNeeded(r)) judge();
}

/** Ends the round as it stands: the player gave up, or the time is over. */
export function showAnswer() {
  const r = cocktailStore.activeRound;
  if (r?.kind === 'build' && cocktailStore.stage === 'ratio' && !cocktailStore.revealed) {
    finish(false, `${r.drink.name} is ${r.drink.ratio}.`, [r.drink], r.drink.id);
  } else {
    judge();
  }
}

function judge() {
  const r = cocktailStore.activeRound;
  if (!r || cocktailStore.revealed) return;
  const given = cocktailStore.answers;

  if (r.kind === 'build') {
    const res = evaluateBuild(r.drink, given);
    cocktailStore.buildResult = res;
    if (!res.correct) {
      const text = res.otherDrink
        ? `That is a ${res.otherDrink.name}, not a ${r.drink.name}.`
        : `Not quite a ${r.drink.name}.`;
      finish(false, text, res.otherDrink ? [r.drink, res.otherDrink] : [r.drink], r.drink.id);
    } else if (r.level === 'ratio' && r.drink.ratio) {
      cocktailStore.stage = 'ratio';
      cocktailStore.statusMsg = { kind: 'info', text: 'Ingredients right. Now the ratio.' };
    } else {
      finish(true, `${r.drink.name}!`, [r.drink], r.drink.id);
    }
  } else if (r.kind === 'name') {
    const ok = evaluateName(r, given[0] ?? '');
    const change = describeChange(r.link.remove, r.link.add);
    const text = ok ? `${drinkById(given[0]).name}!` : `${r.link.from.name}, ${change}: ${r.link.to.name}.`;
    finish(ok, text, ok ? [r.link.to] : [r.link.to, r.link.from], r.link.to.id);
  } else if (r.kind === 'change') {
    const ok = evaluateChange(r, given);
    const text = `${r.link.from.name} to ${r.link.to.name}: ${describeChange(r.link.remove, r.link.add)}.`;
    finish(ok, text, ok ? [r.link.to] : [r.link.to, r.link.from], r.link.to.id);
  } else if (r.kind === 'slot') {
    const { correct, made } = evaluateSlot(r, given[0] ?? '');
    cocktailStore.slotMade = made;
    const text = made
      ? `${made.name}!${made !== r.drink ? ` (${r.hidden.name} would make a ${r.drink.name}.)` : ''}`
      : `The missing ingredient is ${r.hidden.name}: ${r.drink.name}.`;
    finish(correct, text, [r.drink], r.drink.id);
  } else if (r.kind === 'list') {
    const ok = given.length >= r.goal;
    const text = ok ? `${r.goal} ${r.family.name} drinks named.` : `${given.length} of ${r.goal} named.`;
    finish(ok, text, [], `family:${r.family.name}`);
  }
}

export function submitRatio(text: string) {
  const r = cocktailStore.activeRound;
  if (r?.kind !== 'build' || cocktailStore.stage !== 'ratio' || cocktailStore.revealed || !text.trim()) return;
  const ok = evaluateRatio(r.drink, text);
  finish(ok, ok ? `${r.drink.name}, ${r.drink.ratio}!` : `${r.drink.name} is ${r.drink.ratio}, not ${text.trim()}.`, [r.drink], r.drink.id);
}

export function pickFamily(name: string) {
  const r = cocktailStore.activeRound;
  if (r?.kind !== 'sort' || cocktailStore.revealed) return;
  cocktailStore.picked = name;
  const ok = name === r.drink.family;
  finish(ok, ok ? `${r.drink.name} is in ${name}.` : `${r.drink.name} is in ${r.drink.family}, not ${name}.`, [r.drink], r.drink.id);
}

/** Ends a list round when its time is up. */
export function checkDeadline() {
  if (cocktailStore.deadline !== null && Date.now() >= cocktailStore.deadline) showAnswer();
}

/** Drinks to show with photo and recipe after the answer. */
export function revealedDrinks(): Drink[] {
  const r = cocktailStore.activeRound;
  if (!r || !cocktailStore.revealed) return [];
  if (r.kind === 'name' || r.kind === 'change') return [r.link.from, r.link.to];
  if (r.kind === 'list') return familyMembers(r.family.name);
  if (r.kind === 'slot') return [cocktailStore.slotMade ?? r.drink];
  const other = r.kind === 'build' ? cocktailStore.buildResult?.otherDrink : null;
  return other ? [r.drink, other] : [r.drink];
}
