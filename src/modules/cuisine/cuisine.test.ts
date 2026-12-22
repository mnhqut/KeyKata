import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import { CUISINE_TAGS, DISHES, filterDishes, INGREDIENT_FREQ } from './catalog';
import {
  dishHasAll,
  evaluateImpostor,
  evaluateMatch,
  generateImpostorRound,
  generateMatchRound,
  generateRevealRound,
} from './engine';
import { cuisine } from './index';
import { cuisinePackData } from './pack';

describe('cuisine catalog', () => {
  it('contains exactly 500 unique dishes across 17 cuisines with valid Wikimedia images', () => {
    expect(DISHES).toHaveLength(500);
    const ids = new Set(DISHES.map((d) => d.id));
    expect(ids.size).toBe(500);

    const byCuisine = new Map<string, number>();
    for (const d of DISHES) {
      byCuisine.set(d.cuisine, (byCuisine.get(d.cuisine) ?? 0) + 1);
      expect(d.image).toMatch(/^https:\/\/.*wikimedia\.org\//);
      expect(d.tags).toContain(d.cuisine);
      expect(d.ingredients.length).toBeGreaterThanOrEqual(3);
      // Curated impostors must never overlap with authentic ingredients
      const real = new Set(d.ingredients);
      for (const imp of d.impostors) {
        expect(real.has(imp)).toBe(false);
      }
    }

    expect(CUISINE_TAGS).toHaveLength(17);
    for (const c of CUISINE_TAGS) {
      expect(byCuisine.get(c) ?? 0).toBeGreaterThanOrEqual(15);
    }
  });

  it('filters dishes with ANY (OR) and ALL (AND) tag modes', () => {
    expect(filterDishes([])).toHaveLength(500);
    const italian = filterDishes(['Italian']);
    expect(italian).toHaveLength(35);

    const italianOrJapanese = filterDishes(['Italian', 'Japanese'], false);
    expect(italianOrJapanese).toHaveLength(70);

    const italianPasta = filterDishes(['Italian', 'Pasta'], true);
    expect(italianPasta.length).toBeGreaterThanOrEqual(6);
    for (const d of italianPasta) {
      expect(d.tags).toContain('Italian');
      expect(d.tags).toContain('Pasta');
    }
  });
});

describe('cuisine engine', () => {
  it('generates valid Find the Dishes (match) rounds and evaluates selections accurately', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 40; i++) {
      const round = generateMatchRound(DISHES, rng);
      expect(round.candidates).toHaveLength(5);
      expect(new Set(round.candidates.map((d) => d.id)).size).toBe(5);
      expect(round.promptIngredients.length).toBeGreaterThanOrEqual(2);
      expect(round.correctIds.length).toBeGreaterThanOrEqual(1);
      expect(round.correctIds.length).toBeLessThanOrEqual(3);

      const correctSet = new Set(round.correctIds);
      for (const cand of round.candidates) {
        expect(dishHasAll(cand, round.promptIngredients)).toBe(correctSet.has(cand.id));
      }

      const perfect = evaluateMatch(round, correctSet);
      expect(perfect).toEqual({ correct: true, missedIds: [], extraIds: [] });

      const wrong = evaluateMatch(round, new Set());
      expect(wrong.correct).toBe(false);
      expect(wrong.missedIds).toEqual(round.correctIds);
    }
  });

  it('generates valid Spot the Impostor rounds and evaluates selections accurately', () => {
    const rng = mulberry32(1337);
    for (let i = 0; i < 40; i++) {
      const round = generateImpostorRound(DISHES, rng);
      expect(round.impostors.length).toBeGreaterThanOrEqual(1);
      expect(round.impostors.length).toBeLessThanOrEqual(2);
      expect(new Set(round.options).size).toBe(round.options.length);

      const realSet = new Set(round.dish.ingredients);
      const impSet = new Set(round.impostors);
      for (const opt of round.options) {
        if (impSet.has(opt)) {
          expect(realSet.has(opt)).toBe(false);
        } else {
          expect(realSet.has(opt)).toBe(true);
        }
      }

      expect(evaluateImpostor(round, impSet)).toEqual({
        correct: true,
        missed: [],
        falseAlarms: [],
      });
    }
  });

  it('generates valid Progressive Reveal rounds with clues ordered generic -> signature', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 30; i++) {
      const round = generateRevealRound(DISHES, rng);
      expect(round.candidates).toHaveLength(5);
      expect(new Set(round.candidates.map((d) => d.id)).size).toBe(5);
      expect(round.candidates.some((d) => d.id === round.dish.id)).toBe(true);
      expect(round.clues).toHaveLength(round.dish.ingredients.length);

      for (let j = 1; j < round.clues.length; j++) {
        const prevFreq = INGREDIENT_FREQ.get(round.clues[j - 1]) ?? 1;
        const currFreq = INGREDIENT_FREQ.get(round.clues[j]) ?? 1;
        expect(prevFreq).toBeGreaterThanOrEqual(currFreq);
      }
    }
  });

  it('loads all 3 cuisine pack topics through loadPackData', () => {
    for (const topic of ['match', 'impostor', 'reveal'] as const) {
      const pack = loadPackData(cuisine, cuisinePackData(topic));
      expect(pack.items).toHaveLength(1);
      expect(pack.items[0].setup.topic).toBe(topic);
    }
  });
});
