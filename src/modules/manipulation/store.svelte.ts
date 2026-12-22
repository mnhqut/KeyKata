import { isChallengeActiveFor, nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  BOUNDARY_MANIPULATION_PASSAGES,
  filterManipulationPassages,
  SPOT_MANIPULATION_PASSAGES,
  type ManipulationPassage,
} from './catalog';
import {
  evaluateManipulationSpot,
  generateManipulationBoundaryRound,
  generateManipulationSpotRound,
  type ManipulationRound,
} from './engine';
import type { ManipulationTopic } from './model';
import { loadManipulationSettings, saveManipulationSettings, type ManipulationPlayMode } from './settings';
import { TACTIC_BY_ID } from './taxonomy';

export interface StatusBanner {
  kind: 'ok' | 'wrong' | 'info';
  text: string;
}

const initial = loadManipulationSettings();

export const manipulationStore = $state<{
  topic: ManipulationTopic;
  playMode: ManipulationPlayMode;
  selectedFamilies: string[];
  selectedContexts: string[];
  showFilterDrawer: boolean;
  round: number;
  activeRound: ManipulationRound | null;
  selectedIds: string[];
  markedHealthy: boolean;
  boundaryChoice: 'manipulation' | 'healthy' | null;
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
  selectedContexts: initial.contexts,
  showFilterDrawer: false,
  round: 0,
  activeRound: null,
  selectedIds: [],
  markedHealthy: false,
  boundaryChoice: null,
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
  saveManipulationSettings({
    playMode: manipulationStore.playMode,
    families: manipulationStore.selectedFamilies,
    contexts: manipulationStore.selectedContexts,
  });
}

export function activeManipulationPool(): ManipulationPassage[] {
  const base =
    manipulationStore.topic === 'spot' ? SPOT_MANIPULATION_PASSAGES : BOUNDARY_MANIPULATION_PASSAGES;
  return filterManipulationPassages(base, manipulationStore.selectedFamilies, manipulationStore.selectedContexts);
}

export function setManipulationTopic(next: ManipulationTopic) {
  if (next === manipulationStore.topic) return;
  manipulationStore.topic = next;
  manipulationStore.activeRound = null;
  manipulationStore.selectedIds = [];
  manipulationStore.markedHealthy = false;
  manipulationStore.boundaryChoice = null;
  manipulationStore.revealed = false;
  manipulationStore.demoVisibleCount = 0;
  manipulationStore.statusMsg = null;
}

export function setManipulationPlayMode(next: ManipulationPlayMode) {
  if (next === manipulationStore.playMode) return;
  manipulationStore.playMode = next;
  manipulationStore.activeRound = null;
  manipulationStore.selectedIds = [];
  manipulationStore.markedHealthy = false;
  manipulationStore.boundaryChoice = null;
  manipulationStore.revealed = false;
  manipulationStore.demoVisibleCount = 0;
  manipulationStore.statusMsg = null;
  persist();
}

export function toggleManipulationFamilyFilter(fam: string) {
  if (manipulationStore.selectedFamilies.includes(fam)) {
    manipulationStore.selectedFamilies = manipulationStore.selectedFamilies.filter((f) => f !== fam);
  } else {
    manipulationStore.selectedFamilies = [...manipulationStore.selectedFamilies, fam];
  }
  persist();
}

export function toggleManipulationContextFilter(ctx: string) {
  if (manipulationStore.selectedContexts.includes(ctx)) {
    manipulationStore.selectedContexts = manipulationStore.selectedContexts.filter((c) => c !== ctx);
  } else {
    manipulationStore.selectedContexts = [...manipulationStore.selectedContexts, ctx];
  }
  persist();
}

export function clearManipulationFilters() {
  manipulationStore.selectedFamilies = [];
  manipulationStore.selectedContexts = [];
  persist();
}

export function toggleManipulationFilterDrawer() {
  manipulationStore.showFilterDrawer = !manipulationStore.showFilterDrawer;
}

export function generateManipulationRound() {
  const skillId = `manipulation-${manipulationStore.topic}`;
  const inChallenge = isChallengeActiveFor(skillId);
  const rng = nextRoundRng(skillId);
  if (inChallenge && manipulationStore.playMode !== 'practice') {
    manipulationStore.playMode = 'practice';
  }
  const base =
    manipulationStore.topic === 'spot' ? SPOT_MANIPULATION_PASSAGES : BOUNDARY_MANIPULATION_PASSAGES;
  const filtered = inChallenge ? base : activeManipulationPool();
  const effectivePool = filtered.length > 0 ? filtered : base;
  const activeWeakness = inChallenge ? new Map<string, number>() : weaknessMap;

  const nextRound: ManipulationRound =
    manipulationStore.topic === 'spot'
      ? generateManipulationSpotRound(effectivePool, rng, activeWeakness, manipulationStore.lastPassageId)
      : generateManipulationBoundaryRound(effectivePool, rng, activeWeakness, manipulationStore.lastPassageId);

  manipulationStore.round += 1;
  manipulationStore.activeRound = nextRound;
  manipulationStore.lastPassageId = nextRound.passage.id;
  manipulationStore.selectedIds = [];
  manipulationStore.markedHealthy = false;
  manipulationStore.boundaryChoice = null;
  manipulationStore.revealed = false;
  manipulationStore.demoVisibleCount = 0;
  manipulationStore.statusMsg =
    filtered.length === 0
      ? {
          kind: 'info',
          text: `No passages matched your filter — using all ${base.length} passages.`,
        }
      : null;
}

export function toggleSpotTactic(id: string) {
  if (!manipulationStore.activeRound || manipulationStore.activeRound.kind !== 'spot' || manipulationStore.revealed)
    return;
  manipulationStore.markedHealthy = false;
  if (manipulationStore.selectedIds.includes(id)) {
    manipulationStore.selectedIds = manipulationStore.selectedIds.filter((x) => x !== id);
  } else {
    manipulationStore.selectedIds = [...manipulationStore.selectedIds, id];
  }
}

export function toggleSpotHealthy() {
  if (!manipulationStore.activeRound || manipulationStore.activeRound.kind !== 'spot' || manipulationStore.revealed)
    return;
  manipulationStore.markedHealthy = !manipulationStore.markedHealthy;
  if (manipulationStore.markedHealthy) {
    manipulationStore.selectedIds = [];
  }
}

function recordOutcome(correct: boolean, passageId: string, tacticIds: string[]) {
  manipulationStore.attemptCount += 1;
  const skillId = `manipulation-${manipulationStore.topic}`;
  recordChallengeOutcome(skillId, correct);
  void recordWorkspaceAttempt({
    module: skillId,
    itemId: passageId,
    correct,
  });
  if (correct) {
    manipulationStore.solvedCount += 1;
    manipulationStore.streak += 1;
    weaknessMap.set(passageId, Math.max(0, (weaknessMap.get(passageId) ?? 0) - 0.5));
  } else {
    manipulationStore.streak = 0;
    weaknessMap.set(passageId, (weaknessMap.get(passageId) ?? 0) + 1);
    for (const tid of tacticIds) {
      weaknessMap.set(tid, (weaknessMap.get(tid) ?? 0) + 1);
    }
  }
}

export function submitManipulationSpotAnswer() {
  const r = manipulationStore.activeRound;
  if (!r || r.kind !== 'spot' || manipulationStore.revealed) return;

  const res = evaluateManipulationSpot(r, new Set(manipulationStore.selectedIds), manipulationStore.markedHealthy);
  manipulationStore.revealed = true;
  manipulationStore.demoVisibleCount = r.passage.findings.length;
  recordOutcome(res.correct, r.passage.id, r.correctIds);

  if (res.correct) {
    manipulationStore.statusMsg = {
      kind: 'ok',
      text:
        r.correctIds.length === 0
          ? '✓ Correct — direct, healthy communication with no manipulation tactics.'
          : `✓ Exact match! Caught all ${r.correctIds.length} manipulation tactic${r.correctIds.length === 1 ? '' : 's'}.`,
    };
  } else if (r.correctIds.length === 0) {
    manipulationStore.statusMsg = {
      kind: 'wrong',
      text: '✗ Over-flagged — this passage is direct, healthy communication.',
    };
  } else {
    const parts: string[] = [];
    if (res.missedIds.length > 0) {
      const names = res.missedIds.map((id) => TACTIC_BY_ID.get(id)?.name ?? id);
      parts.push(`missed: ${names.join(', ')}`);
    }
    if (res.extraIds.length > 0) {
      const names = res.extraIds.map((id) => TACTIC_BY_ID.get(id)?.name ?? id);
      parts.push(`not present: ${names.join(', ')}`);
    }
    manipulationStore.statusMsg = {
      kind: 'wrong',
      text: `✗ Not quite — ${parts.join(' · ')}.`,
    };
  }
}

export function submitManipulationBoundaryChoice(choice: 'manipulation' | 'healthy') {
  const r = manipulationStore.activeRound;
  if (!r || r.kind !== 'boundary' || manipulationStore.revealed) return;
  const correct = (choice === 'manipulation') === r.isManipulation;
  manipulationStore.boundaryChoice = choice;
  manipulationStore.revealed = true;
  manipulationStore.demoVisibleCount = r.passage.findings.length;
  recordOutcome(correct, r.passage.id, [r.suspect.id]);

  if (correct) {
    manipulationStore.statusMsg = {
      kind: 'ok',
      text: r.isManipulation
        ? `✓ Correct — this is ${r.suspect.name} (${r.suspect.family}).`
        : `✓ Correct — healthy boundary / honest pushback (NOT ${r.suspect.name}).`,
    };
  } else {
    manipulationStore.statusMsg = {
      kind: 'wrong',
      text: r.isManipulation
        ? `✗ Actually Manipulation — this is ${r.suspect.name}.`
        : `✗ Actually Healthy — this is honest pushback or a healthy boundary, not ${r.suspect.name}.`,
    };
  }
}
