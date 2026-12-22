import { isChallengeActiveFor, nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  filterRhetoricPassages,
  GRADE_RHETORIC_PASSAGES,
  SPOT_RHETORIC_PASSAGES,
  type RhetoricPassage,
} from './catalog';
import {
  evaluateRhetoricSpot,
  generateRhetoricGradeRound,
  generateRhetoricSpotRound,
  type RhetoricRound,
} from './engine';
import type { RhetoricTopic } from './model';
import { loadRhetoricSettings, saveRhetoricSettings, type RhetoricPlayMode } from './settings';
import { DEVICE_BY_ID } from './taxonomy';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadRhetoricSettings();

export const rhetoricStore = $state<{
  topic: RhetoricTopic;
  playMode: RhetoricPlayMode;
  selectedFamilies: string[];
  selectedGenres: string[];
  showFilterDrawer: boolean;
  round: number;
  activeRound: RhetoricRound | null;
  selectedIds: string[];
  markedPlain: boolean;
  gradeChoice: 'effective' | 'misfire' | null;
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
  selectedFamilies: initial.families,
  selectedGenres: initial.genres,
  showFilterDrawer: false,
  round: 0,
  activeRound: null,
  selectedIds: [],
  markedPlain: false,
  gradeChoice: null,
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
  saveRhetoricSettings({
    playMode: rhetoricStore.playMode,
    families: rhetoricStore.selectedFamilies,
    genres: rhetoricStore.selectedGenres,
  });
}

export function activeRhetoricPool(): RhetoricPassage[] {
  const base = rhetoricStore.topic === 'spot' ? SPOT_RHETORIC_PASSAGES : GRADE_RHETORIC_PASSAGES;
  return filterRhetoricPassages(base, rhetoricStore.selectedFamilies, rhetoricStore.selectedGenres);
}

export function setRhetoricTopic(next: RhetoricTopic) {
  if (next === rhetoricStore.topic) return;
  rhetoricStore.topic = next;
  rhetoricStore.activeRound = null;
  rhetoricStore.selectedIds = [];
  rhetoricStore.markedPlain = false;
  rhetoricStore.gradeChoice = null;
  rhetoricStore.revealed = false;
  rhetoricStore.demoVisibleCount = 0;
  rhetoricStore.statusMsg = null;
}

export function setRhetoricPlayMode(next: RhetoricPlayMode) {
  if (next === rhetoricStore.playMode) return;
  rhetoricStore.playMode = next;
  rhetoricStore.activeRound = null;
  rhetoricStore.selectedIds = [];
  rhetoricStore.markedPlain = false;
  rhetoricStore.gradeChoice = null;
  rhetoricStore.revealed = false;
  rhetoricStore.demoVisibleCount = 0;
  rhetoricStore.statusMsg = null;
  persist();
}

export function toggleFamilyFilter(fam: string) {
  if (rhetoricStore.selectedFamilies.includes(fam)) {
    rhetoricStore.selectedFamilies = rhetoricStore.selectedFamilies.filter((f) => f !== fam);
  } else {
    rhetoricStore.selectedFamilies = [...rhetoricStore.selectedFamilies, fam];
  }
  persist();
}

export function toggleGenreFilter(genre: string) {
  if (rhetoricStore.selectedGenres.includes(genre)) {
    rhetoricStore.selectedGenres = rhetoricStore.selectedGenres.filter((g) => g !== genre);
  } else {
    rhetoricStore.selectedGenres = [...rhetoricStore.selectedGenres, genre];
  }
  persist();
}

export function clearRhetoricFilters() {
  rhetoricStore.selectedFamilies = [];
  rhetoricStore.selectedGenres = [];
  persist();
}

export function toggleRhetoricFilterDrawer() {
  rhetoricStore.showFilterDrawer = !rhetoricStore.showFilterDrawer;
}

export function generateRhetoricRound() {
  const skillId = `rhetoric-${rhetoricStore.topic}`;
  const inChallenge = isChallengeActiveFor(skillId);
  const rng = nextRoundRng(skillId);
  if (inChallenge && rhetoricStore.playMode !== 'practice') {
    rhetoricStore.playMode = 'practice';
  }
  const base = rhetoricStore.topic === 'spot' ? SPOT_RHETORIC_PASSAGES : GRADE_RHETORIC_PASSAGES;
  const filtered = inChallenge ? base : activeRhetoricPool();
  const effectivePool = filtered.length > 0 ? filtered : base;
  const activeWeakness = inChallenge ? new Map<string, number>() : weaknessMap;

  const nextRound: RhetoricRound =
    rhetoricStore.topic === 'spot'
      ? generateRhetoricSpotRound(effectivePool, rng, activeWeakness, rhetoricStore.lastPassageId)
      : generateRhetoricGradeRound(effectivePool, rng, activeWeakness, rhetoricStore.lastPassageId);

  rhetoricStore.round += 1;
  rhetoricStore.activeRound = nextRound;
  rhetoricStore.lastPassageId = nextRound.passage.id;
  rhetoricStore.selectedIds = [];
  rhetoricStore.markedPlain = false;
  rhetoricStore.gradeChoice = null;
  rhetoricStore.revealed = false;
  rhetoricStore.demoVisibleCount = 0;
  rhetoricStore.statusMsg =
    filtered.length === 0
      ? {
          kind: 'info',
          text: `No passages matched your filter — using all ${base.length} passages.`,
        }
      : null;
}

export function toggleSpotDevice(id: string) {
  if (!rhetoricStore.activeRound || rhetoricStore.activeRound.kind !== 'spot' || rhetoricStore.revealed) return;
  rhetoricStore.markedPlain = false;
  if (rhetoricStore.selectedIds.includes(id)) {
    rhetoricStore.selectedIds = rhetoricStore.selectedIds.filter((x) => x !== id);
  } else {
    rhetoricStore.selectedIds = [...rhetoricStore.selectedIds, id];
  }
}

export function toggleSpotPlain() {
  if (!rhetoricStore.activeRound || rhetoricStore.activeRound.kind !== 'spot' || rhetoricStore.revealed) return;
  rhetoricStore.markedPlain = !rhetoricStore.markedPlain;
  if (rhetoricStore.markedPlain) {
    rhetoricStore.selectedIds = [];
  }
}

function recordOutcome(correct: boolean, passageId: string, deviceIds: string[]) {
  rhetoricStore.attemptCount += 1;
  const skillId = `rhetoric-${rhetoricStore.topic}`;
  recordChallengeOutcome(skillId, correct);
  void recordWorkspaceAttempt({
    module: skillId,
    itemId: passageId,
    correct,
  });
  if (correct) {
    rhetoricStore.solvedCount += 1;
    rhetoricStore.streak += 1;
    weaknessMap.set(passageId, Math.max(0, (weaknessMap.get(passageId) ?? 0) - 0.5));
  } else {
    rhetoricStore.streak = 0;
    weaknessMap.set(passageId, (weaknessMap.get(passageId) ?? 0) + 1);
    for (const did of deviceIds) {
      weaknessMap.set(did, (weaknessMap.get(did) ?? 0) + 1);
    }
  }
}

export function submitRhetoricSpotAnswer() {
  const r = rhetoricStore.activeRound;
  if (!r || r.kind !== 'spot' || rhetoricStore.revealed) return;

  const res = evaluateRhetoricSpot(r, new Set(rhetoricStore.selectedIds), rhetoricStore.markedPlain);
  rhetoricStore.revealed = true;
  rhetoricStore.demoVisibleCount = r.passage.findings.length;
  recordOutcome(res.correct, r.passage.id, r.correctIds);

  if (res.correct) {
    rhetoricStore.statusMsg = {
      kind: 'ok',
      text:
        r.correctIds.length === 0
          ? '✓ Correct — plain expository prose with no deliberate rhetorical devices.'
          : `✓ Exact match! Caught all ${r.correctIds.length} rhetorical device${r.correctIds.length === 1 ? '' : 's'}.`,
    };
  } else if (r.correctIds.length === 0) {
    rhetoricStore.statusMsg = {
      kind: 'wrong',
      text: '✗ Over-flagged — this passage is plain expository prose with no rhetorical device.',
    };
  } else {
    const parts: string[] = [];
    if (res.missedIds.length > 0) {
      const names = res.missedIds.map((id) => DEVICE_BY_ID.get(id)?.name ?? id);
      parts.push(`missed: ${names.join(', ')}`);
    }
    if (res.extraIds.length > 0) {
      const names = res.extraIds.map((id) => DEVICE_BY_ID.get(id)?.name ?? id);
      parts.push(`not present: ${names.join(', ')}`);
    }
    rhetoricStore.statusMsg = {
      kind: 'wrong',
      text: `✗ Not quite — ${parts.join(' · ')}.`,
    };
  }
}

export function submitRhetoricGradeChoice(choice: 'effective' | 'misfire') {
  const r = rhetoricStore.activeRound;
  if (!r || r.kind !== 'grade' || rhetoricStore.revealed) return;
  const correct = choice === r.grade;
  rhetoricStore.gradeChoice = choice;
  rhetoricStore.revealed = true;
  rhetoricStore.demoVisibleCount = r.passage.findings.length;
  recordOutcome(correct, r.passage.id, [r.target.id]);

  if (correct) {
    rhetoricStore.statusMsg = {
      kind: 'ok',
      text:
        r.grade === 'effective'
          ? `✓ Correct — this ${r.target.name} (${r.target.family}) is Effective!`
          : `✓ Correct — this ${r.target.name} (${r.target.family}) is Overused / Misfire.`,
    };
  } else {
    rhetoricStore.statusMsg = {
      kind: 'wrong',
      text:
        r.grade === 'effective'
          ? `✗ Actually Effective — this ${r.target.name} does its job well.`
          : `✗ Actually a Misfire — see why this ${r.target.name} weakens the passage.`,
    };
  }
}
