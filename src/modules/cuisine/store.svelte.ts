import { isChallengeActiveFor, nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import { DISHES, filterDishes, type Dish } from './catalog';
import {
  evaluateImpostor,
  evaluateMatch,
  generateImpostorRound,
  generateMatchRound,
  generateRevealRound,
  type CuisineRound,
  type CuisineTopic,
} from './engine';
import { loadCuisineSettings, saveCuisineSettings } from './settings';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadCuisineSettings();

export const cuisineStore = $state<{
  topic: CuisineTopic;
  selectedTags: string[];
  matchAllTags: boolean;
  showTagDrawer: boolean;
  round: number;
  activeRound: CuisineRound | null;
  selectedKeys: string[];
  revealed: boolean;
  revealClueCount: number;
  statusMsg: StatusBanner | null;
  streak: number;
  solvedCount: number;
  attemptCount: number;
  lastSeedId: string | null;
}>({
  topic: 'match',
  selectedTags: initial.tags,
  matchAllTags: initial.matchAll,
  showTagDrawer: false,
  round: 0,
  activeRound: null,
  selectedKeys: [],
  revealed: false,
  revealClueCount: 1,
  statusMsg: null,
  streak: 0,
  solvedCount: 0,
  attemptCount: 0,
  lastSeedId: null,
});

/** In-session miss counts per dish ID so missed dishes appear more often. */
const weaknessMap = new Map<string, number>();

function persist() {
  saveCuisineSettings({
    tags: cuisineStore.selectedTags,
    matchAll: cuisineStore.matchAllTags,
  });
}

export function activeDishPool(): Dish[] {
  return filterDishes(cuisineStore.selectedTags, cuisineStore.matchAllTags, DISHES);
}

export function setCuisineTopic(next: CuisineTopic) {
  if (next === cuisineStore.topic) return;
  cuisineStore.topic = next;
  cuisineStore.activeRound = null;
  cuisineStore.selectedKeys = [];
  cuisineStore.revealed = false;
  cuisineStore.statusMsg = null;
  cuisineStore.revealClueCount = 1;
}

export function toggleCuisineTag(tag: string) {
  const idx = cuisineStore.selectedTags.indexOf(tag);
  if (idx >= 0) {
    cuisineStore.selectedTags = cuisineStore.selectedTags.filter((t) => t !== tag);
  } else {
    cuisineStore.selectedTags = [...cuisineStore.selectedTags, tag];
  }
  persist();
}

export function clearCuisineTags() {
  cuisineStore.selectedTags = [];
  persist();
}

export function toggleMatchAllTags() {
  cuisineStore.matchAllTags = !cuisineStore.matchAllTags;
  persist();
}

export function toggleTagDrawer() {
  cuisineStore.showTagDrawer = !cuisineStore.showTagDrawer;
}

export function generateCuisineRound() {
  const skillId = `cuisine-${cuisineStore.topic}`;
  const inChallenge = isChallengeActiveFor(skillId);
  const rng = nextRoundRng(skillId);
  const pool = inChallenge ? DISHES : activeDishPool();
  const effectivePool = pool.length >= 5 || (cuisineStore.topic === 'impostor' && pool.length >= 1) ? pool : DISHES;
  const activeWeakness = inChallenge ? new Map<string, number>() : weaknessMap;

  let nextRound: CuisineRound;
  let seedId: string;
  if (cuisineStore.topic === 'match') {
    nextRound = generateMatchRound(effectivePool, rng, activeWeakness, cuisineStore.lastSeedId);
    seedId = nextRound.correctIds[0] ?? '';
  } else if (cuisineStore.topic === 'impostor') {
    nextRound = generateImpostorRound(effectivePool, rng, activeWeakness, cuisineStore.lastSeedId);
    seedId = nextRound.dish.id;
  } else {
    nextRound = generateRevealRound(effectivePool, rng, activeWeakness, cuisineStore.lastSeedId);
    seedId = nextRound.dish.id;
  }

  cuisineStore.round += 1;
  cuisineStore.activeRound = nextRound;
  cuisineStore.lastSeedId = seedId;
  cuisineStore.selectedKeys = [];
  cuisineStore.revealed = false;
  cuisineStore.revealClueCount = 1;
  cuisineStore.statusMsg =
    pool.length < 5 && cuisineStore.selectedTags.length > 0 && cuisineStore.topic !== 'impostor'
      ? {
          kind: 'info',
          text: `Only ${pool.length} dish${pool.length === 1 ? '' : 'es'} matched your tag filter (need 5) — using all ${DISHES.length} dishes.`,
        }
      : null;
}

export function toggleOptionKey(key: string) {
  if (!cuisineStore.activeRound || cuisineStore.revealed) return;
  if (cuisineStore.activeRound.kind === 'reveal') {
    submitRevealGuess(key);
    return;
  }
  if (cuisineStore.selectedKeys.includes(key)) {
    cuisineStore.selectedKeys = cuisineStore.selectedKeys.filter((k) => k !== key);
  } else {
    cuisineStore.selectedKeys = [...cuisineStore.selectedKeys, key];
  }
}

function recordOutcome(correct: boolean, dishIds: string[]) {
  cuisineStore.attemptCount += 1;
  const skillId = `cuisine-${cuisineStore.topic}`;
  recordChallengeOutcome(skillId, correct);
  void recordWorkspaceAttempt({
    module: skillId,
    itemId: dishIds[0] ?? `round-${cuisineStore.round}`,
    correct,
  });
  if (correct) {
    cuisineStore.solvedCount += 1;
    cuisineStore.streak += 1;
    for (const id of dishIds) {
      const prev = weaknessMap.get(id) ?? 0;
      if (prev > 0) weaknessMap.set(id, Math.max(0, prev - 0.5));
    }
  } else {
    cuisineStore.streak = 0;
    for (const id of dishIds) {
      weaknessMap.set(id, (weaknessMap.get(id) ?? 0) + 1);
    }
  }
}

export function submitCuisineAnswer() {
  const r = cuisineStore.activeRound;
  if (!r || cuisineStore.revealed) return;

  if (r.kind === 'match') {
    const selected = new Set(cuisineStore.selectedKeys);
    const res = evaluateMatch(r, selected);
    cuisineStore.revealed = true;
    recordOutcome(res.correct, r.correctIds);

    if (res.correct) {
      cuisineStore.statusMsg = {
        kind: 'ok',
        text: `✓ Exact match! Found all ${r.correctIds.length} dish${r.correctIds.length === 1 ? '' : 'es'}.`,
      };
    } else {
      const parts: string[] = [];
      if (res.missedIds.length > 0) {
        const names = res.missedIds.map((id) => r.candidates.find((d) => d.id === id)?.name ?? id);
        parts.push(`missed ${names.join(', ')}`);
      }
      if (res.extraIds.length > 0) {
        const names = res.extraIds.map((id) => r.candidates.find((d) => d.id === id)?.name ?? id);
        parts.push(`extra ${names.join(', ')}`);
      }
      cuisineStore.statusMsg = {
        kind: 'wrong',
        text: `✗ Not quite — ${parts.join('; ')}.`,
      };
    }
    return;
  }

  if (r.kind === 'impostor') {
    const selected = new Set(cuisineStore.selectedKeys);
    const res = evaluateImpostor(r, selected);
    cuisineStore.revealed = true;
    recordOutcome(res.correct, [r.dish.id]);

    if (res.correct) {
      cuisineStore.statusMsg = {
        kind: 'ok',
        text: `✓ Spotted ${r.impostors.length === 1 ? 'the impostor' : `all ${r.impostors.length} impostors`}: ${r.impostors.join(', ')}!`,
      };
    } else {
      const parts: string[] = [];
      if (res.missed.length > 0) parts.push(`missed impostor: ${res.missed.join(', ')}`);
      if (res.falseAlarms.length > 0) parts.push(`actually belongs: ${res.falseAlarms.join(', ')}`);
      cuisineStore.statusMsg = {
        kind: 'wrong',
        text: `✗ ${parts.join(' · ')}.`,
      };
    }
  }
}

export function submitRevealGuess(dishId: string) {
  const r = cuisineStore.activeRound;
  if (!r || r.kind !== 'reveal' || cuisineStore.revealed) return;
  const shown = cuisineStore.revealClueCount;
  const correct = dishId === r.dish.id;
  cuisineStore.selectedKeys = [dishId];
  cuisineStore.revealed = true;
  cuisineStore.revealClueCount = r.clues.length;
  recordOutcome(correct, [r.dish.id]);

  if (correct) {
    cuisineStore.statusMsg = {
      kind: 'ok',
      text: `✓ ${r.dish.name}! Recognized after ${shown} / ${r.clues.length} clue${shown === 1 ? '' : 's'}.`,
    };
  } else {
    const picked = r.candidates.find((d) => d.id === dishId)?.name ?? dishId;
    cuisineStore.statusMsg = {
      kind: 'wrong',
      text: `✗ You picked ${picked} — the dish was ${r.dish.name}.`,
    };
  }
}

export function advanceRevealClue() {
  const r = cuisineStore.activeRound;
  if (!r || r.kind !== 'reveal' || cuisineStore.revealed) return;
  if (cuisineStore.revealClueCount < r.clues.length) {
    cuisineStore.revealClueCount += 1;
  }
}
