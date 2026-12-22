import { isChallengeActiveFor, nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import { filterPassages, GUARD_PASSAGES, SPOT_PASSAGES, type FallacyPassage } from './catalog';
import {
  evaluateSpot,
  generateGuardRound,
  generateSpotRound,
  type FallacyRound,
} from './engine';
import type { FallacyTopic } from './model';
import { loadFallacySettings, saveFallacySettings, type FallacyPlayMode } from './settings';
import { FALLACY_BY_ID } from './taxonomy';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadFallacySettings();

export const fallacyStore = $state<{
  topic: FallacyTopic;
  playMode: FallacyPlayMode;
  selectedCategories: string[];
  selectedDomains: string[];
  showFilterDrawer: boolean;
  round: number;
  activeRound: FallacyRound | null;
  selectedIds: string[];
  markedValid: boolean;
  guardChoice: 'fallacy' | 'valid' | null;
  revealed: boolean;
  demoVisibleCount: number;
  statusMsg: StatusBanner | null;
  streak: number;
  solvedCount: number;
  attemptCount: number;
  lastPassageId: string | null;
}>({
  topic: 'spot',
  playMode: initial.playMode,
  selectedCategories: initial.categories,
  selectedDomains: initial.domains,
  showFilterDrawer: false,
  round: 0,
  activeRound: null,
  selectedIds: [],
  markedValid: false,
  guardChoice: null,
  revealed: false,
  demoVisibleCount: 0,
  statusMsg: null,
  streak: 0,
  solvedCount: 0,
  attemptCount: 0,
  lastPassageId: null,
});

const weaknessMap = new Map<string, number>();

function persist() {
  saveFallacySettings({
    playMode: fallacyStore.playMode,
    categories: fallacyStore.selectedCategories,
    domains: fallacyStore.selectedDomains,
  });
}

export function activePassagePool(): FallacyPassage[] {
  const base = fallacyStore.topic === 'spot' ? SPOT_PASSAGES : GUARD_PASSAGES;
  return filterPassages(base, fallacyStore.selectedCategories, fallacyStore.selectedDomains);
}

export function setFallacyTopic(next: FallacyTopic) {
  if (next === fallacyStore.topic) return;
  fallacyStore.topic = next;
  fallacyStore.activeRound = null;
  fallacyStore.selectedIds = [];
  fallacyStore.markedValid = false;
  fallacyStore.guardChoice = null;
  fallacyStore.revealed = false;
  fallacyStore.demoVisibleCount = 0;
  fallacyStore.statusMsg = null;
}

export function setFallacyPlayMode(next: FallacyPlayMode) {
  if (next === fallacyStore.playMode) return;
  fallacyStore.playMode = next;
  fallacyStore.activeRound = null;
  fallacyStore.selectedIds = [];
  fallacyStore.markedValid = false;
  fallacyStore.guardChoice = null;
  fallacyStore.revealed = false;
  fallacyStore.demoVisibleCount = 0;
  fallacyStore.statusMsg = null;
  persist();
}

export function toggleCategoryFilter(cat: string) {
  if (fallacyStore.selectedCategories.includes(cat)) {
    fallacyStore.selectedCategories = fallacyStore.selectedCategories.filter((c) => c !== cat);
  } else {
    fallacyStore.selectedCategories = [...fallacyStore.selectedCategories, cat];
  }
  persist();
}

export function toggleDomainFilter(dom: string) {
  if (fallacyStore.selectedDomains.includes(dom)) {
    fallacyStore.selectedDomains = fallacyStore.selectedDomains.filter((d) => d !== dom);
  } else {
    fallacyStore.selectedDomains = [...fallacyStore.selectedDomains, dom];
  }
  persist();
}

export function clearFallacyFilters() {
  fallacyStore.selectedCategories = [];
  fallacyStore.selectedDomains = [];
  persist();
}

export function toggleFilterDrawer() {
  fallacyStore.showFilterDrawer = !fallacyStore.showFilterDrawer;
}

export function generateFallacyRound() {
  const skillId = `fallacy-${fallacyStore.topic}`;
  const inChallenge = isChallengeActiveFor(skillId);
  const rng = nextRoundRng(skillId);
  if (inChallenge && fallacyStore.playMode !== 'practice') {
    fallacyStore.playMode = 'practice';
  }
  const base = fallacyStore.topic === 'spot' ? SPOT_PASSAGES : GUARD_PASSAGES;
  const filtered = inChallenge ? base : activePassagePool();
  const effectivePool = filtered.length > 0 ? filtered : base;
  const activeWeakness = inChallenge ? new Map<string, number>() : weaknessMap;

  const nextRound: FallacyRound =
    fallacyStore.topic === 'spot'
      ? generateSpotRound(effectivePool, rng, activeWeakness, fallacyStore.lastPassageId)
      : generateGuardRound(effectivePool, rng, activeWeakness, fallacyStore.lastPassageId);

  fallacyStore.round += 1;
  fallacyStore.activeRound = nextRound;
  fallacyStore.lastPassageId = nextRound.passage.id;
  fallacyStore.selectedIds = [];
  fallacyStore.markedValid = false;
  fallacyStore.guardChoice = null;
  fallacyStore.revealed = false;
  fallacyStore.demoVisibleCount = 0;
  fallacyStore.statusMsg =
    filtered.length === 0
      ? {
          kind: 'info',
          text: `No passages matched your filter — using all ${base.length} passages.`,
        }
      : null;
}

export function toggleSpotFallacy(id: string) {
  if (!fallacyStore.activeRound || fallacyStore.activeRound.kind !== 'spot' || fallacyStore.revealed) return;
  fallacyStore.markedValid = false;
  if (fallacyStore.selectedIds.includes(id)) {
    fallacyStore.selectedIds = fallacyStore.selectedIds.filter((x) => x !== id);
  } else {
    fallacyStore.selectedIds = [...fallacyStore.selectedIds, id];
  }
}

export function toggleSpotValid() {
  if (!fallacyStore.activeRound || fallacyStore.activeRound.kind !== 'spot' || fallacyStore.revealed) return;
  fallacyStore.markedValid = !fallacyStore.markedValid;
  if (fallacyStore.markedValid) {
    fallacyStore.selectedIds = [];
  }
}

function recordOutcome(correct: boolean, passageId: string, fallacyIds: string[]) {
  fallacyStore.attemptCount += 1;
  const skillId = `fallacy-${fallacyStore.topic}`;
  recordChallengeOutcome(skillId, correct);
  void recordWorkspaceAttempt({
    module: skillId,
    itemId: passageId,
    correct,
  });
  if (correct) {
    fallacyStore.solvedCount += 1;
    fallacyStore.streak += 1;
    weaknessMap.set(passageId, Math.max(0, (weaknessMap.get(passageId) ?? 0) - 0.5));
  } else {
    fallacyStore.streak = 0;
    weaknessMap.set(passageId, (weaknessMap.get(passageId) ?? 0) + 1);
    for (const fid of fallacyIds) {
      weaknessMap.set(fid, (weaknessMap.get(fid) ?? 0) + 1);
    }
  }
}

export function submitSpotAnswer() {
  const r = fallacyStore.activeRound;
  if (!r || r.kind !== 'spot' || fallacyStore.revealed) return;

  const res = evaluateSpot(r, new Set(fallacyStore.selectedIds), fallacyStore.markedValid);
  fallacyStore.revealed = true;
  fallacyStore.demoVisibleCount = r.passage.findings.length;
  recordOutcome(res.correct, r.passage.id, r.correctIds);

  if (res.correct) {
    fallacyStore.statusMsg = {
      kind: 'ok',
      text:
        r.correctIds.length === 0
          ? '✓ Correct — no fallacy! This passage uses sound reasoning.'
          : `✓ Exact match! Caught all ${r.correctIds.length} fallac${r.correctIds.length === 1 ? 'y' : 'ies'}.`,
    };
  } else if (r.correctIds.length === 0) {
    fallacyStore.statusMsg = {
      kind: 'wrong',
      text: '✗ False alarm — this passage actually commits no fallacy (valid reasoning).',
    };
  } else {
    const parts: string[] = [];
    if (res.missedIds.length > 0) {
      const names = res.missedIds.map((id) => FALLACY_BY_ID.get(id)?.name ?? id);
      parts.push(`missed: ${names.join(', ')}`);
    }
    if (res.extraIds.length > 0) {
      const names = res.extraIds.map((id) => FALLACY_BY_ID.get(id)?.name ?? id);
      parts.push(`not present: ${names.join(', ')}`);
    }
    fallacyStore.statusMsg = {
      kind: 'wrong',
      text: `✗ Not quite — ${parts.join(' · ')}.`,
    };
  }
}

export function submitGuardChoice(choice: 'fallacy' | 'valid') {
  const r = fallacyStore.activeRound;
  if (!r || r.kind !== 'guard' || fallacyStore.revealed) return;
  const correct = (choice === 'fallacy') === r.isFallacy;
  fallacyStore.guardChoice = choice;
  fallacyStore.revealed = true;
  fallacyStore.demoVisibleCount = r.passage.findings.length;
  recordOutcome(correct, r.passage.id, [r.suspect.id]);

  if (correct) {
    fallacyStore.statusMsg = {
      kind: 'ok',
      text: r.isFallacy
        ? `✓ Correct — this genuinely commits ${r.suspect.name} (${r.suspect.category}).`
        : `✓ Correct — valid reasoning! The “not a fallacy when” guard for ${r.suspect.name} holds.`,
    };
  } else {
    fallacyStore.statusMsg = {
      kind: 'wrong',
      text: r.isFallacy
        ? `✗ This actually commits ${r.suspect.name} (${r.suspect.category}).`
        : `✗ Over-flagged! This is valid reasoning — the guard for ${r.suspect.name} holds.`,
    };
  }
}
