import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import { fallacy } from '../fallacy';
import { fallacyPackData } from '../fallacy/pack';
import { fallacyTrainer } from '../fallacy/trainer';
import { manipulation } from '../manipulation';
import { manipulationPackData } from '../manipulation/pack';
import { manipulationTrainer } from '../manipulation/trainer';
import { rhetoric } from '../rhetoric';
import { rhetoricPackData } from '../rhetoric/pack';
import { rhetoricTrainer } from '../rhetoric/trainer';
import { evaluateSpot, filterPassages, generateJudgeRound, generateSpotRound, splitBySpans } from './engine';
import { Trainer } from './trainer.svelte';

const CASES = [
  {
    name: 'fallacy',
    config: fallacyTrainer.config,
    module: fallacy,
    packs: [fallacyPackData('spot'), fallacyPackData('guard')],
    group: 'Attacks',
    setting: 'Work',
  },
  {
    name: 'rhetoric',
    config: rhetoricTrainer.config,
    module: rhetoric,
    packs: [rhetoricPackData('spot'), rhetoricPackData('grade')],
    group: 'Rhythm & Emphasis',
    setting: 'Speech',
  },
  {
    name: 'manipulation',
    config: manipulationTrainer.config,
    module: manipulation,
    packs: [manipulationPackData('spot'), manipulationPackData('boundary')],
    group: 'Reality & Blame Distortion',
    setting: 'Work',
  },
];

describe.each(CASES)('$name', ({ config, module, packs, group, setting }) => {
  const techniqueIds = new Set(config.techniques.map((t) => t.id));
  const spot = config.passages.filter((p) => p.mode === 'spot');
  const judge = config.passages.filter((p) => p.mode === 'judge');

  it('has a consistent catalog', () => {
    expect(techniqueIds.size).toBe(config.techniques.length);
    expect(new Set(config.passages.map((p) => p.id)).size).toBe(config.passages.length);

    for (const p of config.passages) {
      const ids = p.findings.map((f) => f.technique);
      expect(new Set(ids).size, p.id).toBe(ids.length);
      for (const f of p.findings) {
        expect(techniqueIds.has(f.technique), p.id).toBe(true);
        expect(p.text.includes(f.span), p.id).toBe(true);
      }
      const segments = splitBySpans(p.text, p.findings);
      expect(segments.map((s) => s.text).join('')).toBe(p.text);
      expect(segments.filter((s) => s.finding).length, p.id).toBe(p.findings.length);
    }

    for (const p of judge) {
      expect(p.suspect && techniqueIds.has(p.suspect), p.id).toBe(true);
      expect([1, 2], p.id).toContain(p.answer);
      expect(p.verdictReason?.length, p.id).toBeGreaterThan(10);
    }
  });

  it('generates spot rounds with 6 unique options and evaluates them', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 40; i++) {
      const round = generateSpotRound(config, spot, rng);
      const optionIds = new Set(round.options.map((o) => o.id));
      expect(round.options).toHaveLength(6);
      expect(optionIds.size).toBe(6);
      for (const id of round.correctIds) expect(optionIds.has(id)).toBe(true);

      if (round.correctIds.length === 0) {
        expect(evaluateSpot(round, [], true).correct).toBe(true);
        expect(evaluateSpot(round, [round.options[0].id], false).correct).toBe(false);
      } else {
        expect(evaluateSpot(round, round.correctIds, false).correct).toBe(true);
        expect(evaluateSpot(round, [], true).correct).toBe(false);
      }
    }
  });

  it('generates judge rounds', () => {
    const rng = mulberry32(77);
    for (let i = 0; i < 30; i++) {
      const round = generateJudgeRound(config, judge, rng);
      expect(techniqueIds.has(round.suspect.id)).toBe(true);
      expect([1, 2]).toContain(round.answer);
    }
  });

  it('filters passages by group and by setting', () => {
    const inGroup = new Set(config.techniques.filter((t) => t.group === group).map((t) => t.id));
    const byGroup = filterPassages(spot, config.techniques, [group], []);
    expect(byGroup.length).toBeGreaterThan(0);
    expect(byGroup.every((p) => p.findings.some((f) => inGroup.has(f.technique)))).toBe(true);

    const bySetting = filterPassages(spot, config.techniques, [], [setting]);
    expect(bySetting.length).toBeGreaterThan(0);
    expect(bySetting.every((p) => p.setting === setting)).toBe(true);
  });

  it('loads both pack topics through loadPackData', () => {
    for (const [i, topic] of ['spot', config.judgeTopic].entries()) {
      const pack = loadPackData(module, packs[i]);
      expect(pack.items).toHaveLength(1);
      expect(pack.items[0].setup.topic).toBe(topic);
    }
  });

  describe('Trainer', () => {
    const [groupsKey, settingsKey] = config.filterKeys;
    const storageKey = `keykata.${config.id}.v1`;
    let stored: Map<string, string>;

    beforeEach(() => {
      stored = new Map();
      vi.stubGlobal('localStorage', {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      });
    });
    afterEach(() => vi.unstubAllGlobals());

    function spotRound(trainer: Trainer) {
      trainer.nextRound();
      const round = trainer.round;
      if (round?.kind !== 'spot') throw new Error('expected a spot round');
      return round;
    }

    it('keeps filters and play mode under its storage key and field names', () => {
      stored.set(storageKey, JSON.stringify({ playMode: 'demo', [groupsKey]: [group], [settingsKey]: [setting] }));
      const trainer = new Trainer(config);
      expect(trainer.playMode).toBe('demo');
      expect(trainer.groups).toEqual([group]);
      expect(trainer.settings).toEqual([setting]);

      trainer.setPlayMode('practice');
      trainer.toggleGroup(group);
      expect(JSON.parse(stored.get(storageKey)!)).toEqual({
        playMode: 'practice',
        [groupsKey]: [],
        [settingsKey]: [setting],
      });
    });

    it('counts correct and wrong answers', () => {
      const trainer = new Trainer(config);

      const first = spotRound(trainer);
      if (first.correctIds.length === 0) trainer.toggleClean();
      else first.correctIds.forEach((id) => trainer.toggleOption(id));
      trainer.submitSpot();
      expect([trainer.streak, trainer.solved, trainer.attempts]).toEqual([1, 1, 1]);
      expect(trainer.status?.kind).toBe('ok');
      expect(trainer.status?.text).toBe(
        first.correctIds.length === 0 ? config.labels.spotClean : config.labels.spotExact(first.correctIds.length),
      );

      const second = spotRound(trainer);
      if (second.correctIds.length === 0) trainer.toggleOption(second.options[0].id);
      else trainer.toggleClean();
      trainer.submitSpot();
      expect([trainer.streak, trainer.solved, trainer.attempts]).toEqual([0, 1, 2]);
      expect(trainer.status?.kind).toBe('wrong');
      expect(trainer.status?.text).toContain(
        second.correctIds.length === 0 ? config.labels.spotOverFlagged : 'missed: ',
      );
    });

    it('ignores an empty answer', () => {
      const trainer = new Trainer(config);
      spotRound(trainer);
      trainer.submitSpot();
      expect(trainer.attempts).toBe(0);
      expect(trainer.revealed).toBe(false);
      expect(trainer.status).toBeNull();
    });

    it('falls back to all passages when the filter matches nothing', () => {
      const trainer = new Trainer(config);
      trainer.toggleSetting('no such setting');
      expect(trainer.pool).toHaveLength(0);
      spotRound(trainer);
      expect(trainer.status).toEqual({
        kind: 'info',
        text: `No passages matched your filter — using all ${spot.length} passages.`,
      });
    });
  });
});
