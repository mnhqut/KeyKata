import { isChallengeActiveFor, nextRoundRng, recordChallengeOutcome } from '../../core/challenge.svelte';
import { recordWorkspaceAttempt } from '../../core/storage';
import {
  evaluateSpot,
  filterPassages,
  findTechnique,
  generateJudgeRound,
  generateSpotRound,
  type Round,
} from './engine';
import type { Choice, Mode, Passage, Technique, TrainerConfig } from './types';

export type PlayMode = 'demo' | 'practice';

const toggled = (list: readonly string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];

/** State and rules of one "spot the technique" trainer. The control bar and the workspace share one instance. */
export class Trainer {
  readonly config: TrainerConfig;

  mode = $state<Mode>('spot');
  playMode = $state<PlayMode>('practice');
  groups = $state.raw<string[]>([]);
  settings = $state.raw<string[]>([]);
  showDrawer = $state(false);

  /** Counts generated rounds, so a view can react to each new one. */
  roundNumber = $state(0);
  round = $state.raw<Round | null>(null);
  selectedIds = $state.raw<string[]>([]);
  markedClean = $state(false);
  choice = $state<Choice | null>(null);
  revealed = $state(false);
  demoVisibleCount = $state(0);
  status = $state.raw<{ kind: 'ok' | 'wrong' | 'info'; text: string } | null>(null);

  streak = $state(0);
  solved = $state(0);
  attempts = $state(0);

  readonly basePool = $derived.by(() => this.config.passages.filter((p) => p.mode === this.mode));
  readonly pool = $derived.by(() =>
    filterPassages(this.basePool, this.config.techniques, this.groups, this.settings),
  );

  #lastPassageId: string | null = null;
  #weakness = new Map<string, number>();

  constructor(config: TrainerConfig) {
    this.config = config;
    this.#load();
  }

  get skillId(): string {
    return `${this.config.id}-${this.mode === 'spot' ? 'spot' : this.config.judgeTopic}`;
  }

  technique(id: string): Technique {
    return findTechnique(this.config.techniques, id);
  }

  setTopic(topic: string) {
    const mode: Mode = topic === 'spot' ? 'spot' : 'judge';
    if (mode === this.mode) return;
    this.mode = mode;
    this.round = null;
    this.#resetAnswer();
  }

  setPlayMode(playMode: PlayMode) {
    if (playMode === this.playMode) return;
    this.playMode = playMode;
    this.round = null;
    this.#resetAnswer();
    this.#save();
  }

  toggleGroup(name: string) {
    this.groups = toggled(this.groups, name);
    this.#save();
  }

  toggleSetting(name: string) {
    this.settings = toggled(this.settings, name);
    this.#save();
  }

  clearFilters() {
    this.groups = [];
    this.settings = [];
    this.#save();
  }

  nextRound() {
    const inChallenge = isChallengeActiveFor(this.skillId);
    const rng = nextRoundRng(this.skillId);
    if (inChallenge) this.playMode = 'practice';

    const filtered: Passage[] = inChallenge ? this.basePool : this.pool;
    const pool = filtered.length > 0 ? filtered : this.basePool;
    const generate = this.mode === 'spot' ? generateSpotRound : generateJudgeRound;
    this.round = generate(this.config, pool, rng, inChallenge ? undefined : this.#weakness, this.#lastPassageId);
    this.#lastPassageId = this.round.passage.id;
    this.roundNumber += 1;
    this.#resetAnswer();
    if (filtered.length === 0) {
      this.status = {
        kind: 'info',
        text: `No passages matched your filter — using all ${this.basePool.length} passages.`,
      };
    }
  }

  toggleOption(id: string) {
    if (this.round?.kind !== 'spot' || this.revealed) return;
    this.markedClean = false;
    this.selectedIds = toggled(this.selectedIds, id);
  }

  toggleClean() {
    if (this.round?.kind !== 'spot' || this.revealed) return;
    this.markedClean = !this.markedClean;
    if (this.markedClean) this.selectedIds = [];
  }

  /** Does nothing until something is selected. */
  submitSpot() {
    const round = this.round;
    if (round?.kind !== 'spot' || this.revealed) return;
    if (this.selectedIds.length === 0 && !this.markedClean) return;

    const { labels } = this.config;
    const { correct, missedIds, extraIds } = evaluateSpot(round, this.selectedIds, this.markedClean);
    this.#finish(correct, round.passage, round.correctIds);

    const count = round.correctIds.length;
    if (correct) {
      this.status = { kind: 'ok', text: count === 0 ? labels.spotClean : labels.spotExact(count) };
    } else if (count === 0) {
      this.status = { kind: 'wrong', text: labels.spotOverFlagged };
    } else {
      const names = (ids: string[]) => ids.map((id) => this.technique(id).name).join(', ');
      const parts: string[] = [];
      if (missedIds.length > 0) parts.push(`missed: ${names(missedIds)}`);
      if (extraIds.length > 0) parts.push(`not present: ${names(extraIds)}`);
      this.status = { kind: 'wrong', text: `✗ Not quite — ${parts.join(' · ')}.` };
    }
  }

  submitChoice(choice: Choice) {
    const round = this.round;
    if (round?.kind !== 'judge' || this.revealed) return;
    const correct = choice === round.answer;
    this.choice = choice;
    this.#finish(correct, round.passage, [round.suspect.id]);
    this.status = {
      kind: correct ? 'ok' : 'wrong',
      text: this.config.labels.judged(round.answer, correct, round.suspect),
    };
  }

  #finish(correct: boolean, passage: Passage, techniqueIds: readonly string[]) {
    this.revealed = true;
    this.demoVisibleCount = passage.findings.length;
    this.attempts += 1;
    recordChallengeOutcome(this.skillId, correct);
    void recordWorkspaceAttempt({ module: this.skillId, itemId: passage.id, correct });

    const misses = (id: string) => this.#weakness.get(id) ?? 0;
    if (correct) {
      this.solved += 1;
      this.streak += 1;
      this.#weakness.set(passage.id, Math.max(0, misses(passage.id) - 0.5));
    } else {
      this.streak = 0;
      for (const id of [passage.id, ...techniqueIds]) this.#weakness.set(id, misses(id) + 1);
    }
  }

  #resetAnswer() {
    this.selectedIds = [];
    this.markedClean = false;
    this.choice = null;
    this.revealed = false;
    this.demoVisibleCount = 0;
    this.status = null;
  }

  get #storageKey() {
    return `keykata.${this.config.id}.v1`;
  }

  #load() {
    const [groups, settings] = this.config.filterKeys;
    try {
      const saved = JSON.parse(localStorage.getItem(this.#storageKey) ?? '{}') as Record<string, unknown>;
      if (saved.playMode === 'demo') this.playMode = 'demo';
      this.groups = strings(saved[groups]);
      this.settings = strings(saved[settings]);
    } catch {
      // no storage, or unreadable: keep the defaults
    }
  }

  #save() {
    const [groups, settings] = this.config.filterKeys;
    try {
      localStorage.setItem(
        this.#storageKey,
        JSON.stringify({ playMode: this.playMode, [groups]: this.groups, [settings]: this.settings }),
      );
    } catch {
      // ignore storage quota / private mode
    }
  }
}
