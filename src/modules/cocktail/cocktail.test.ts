import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../core/generator';
import { loadPackData } from '../../core/pack';
import {
  BASE_TAGS,
  DRINKS,
  drinkById,
  FAMILIES,
  filterDrinks,
  INGREDIENT_ALIASES,
  INGREDIENTS,
  LINKS,
  STYLE_TAGS,
} from './catalog';
import {
  drinksMadeOf,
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
  required,
  suggest,
} from './engine';
import { cocktail } from './index';
import { cocktailPackData } from './pack';

const names = (id: string) => required(drinkById(id)).map((i) => i.name);
const link = (from: string, to: string) => LINKS.find((l) => l.from.id === from && l.to.id === to)!;

describe('cocktail catalog', () => {
  it('has unique drinks whose family and tags are all known', () => {
    expect(new Set(DRINKS.map((d) => d.id)).size).toBe(DRINKS.length);
    const known = new Set([...FAMILIES.map((f) => f.name), ...BASE_TAGS, ...STYLE_TAGS]);
    for (const d of DRINKS) {
      expect(d.tags).toContain(d.family);
      for (const t of d.tags) expect(known, d.name).toContain(t);
    }
  });

  it('credits every photo', () => {
    for (const d of DRINKS.filter((x) => x.image)) {
      expect(d.image).toMatch(/^https:\/\/[a-z]+\.wikimedia\.org\//);
      expect(d.imageCredit, d.name).toBeTruthy();
      expect(d.imagePage, d.name).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });

  it('points every alias at a real ingredient, and hides none', () => {
    for (const [alias, name] of Object.entries(INGREDIENT_ALIASES)) {
      expect(INGREDIENTS, alias).toContain(name);
      expect(INGREDIENTS).not.toContain(alias);
    }
  });

  it('filters by any or all tags', () => {
    expect(filterDrinks([])).toHaveLength(DRINKS.length);
    const all = filterDrinks(['Gin', 'Sour'], true);
    expect(all.length).toBeGreaterThan(0);
    expect(all.length).toBeLessThan(filterDrinks(['Gin', 'Sour']).length);
  });
});

describe('build', () => {
  it('accepts every recipe as its own answer, in any order', () => {
    for (const d of DRINKS) {
      expect(evaluateBuild(d, names(d.id).reverse()), d.name).toMatchObject({ correct: true, missed: [], extra: [] });
    }
  });

  it('does not require optional ingredients but accepts them', () => {
    const sour = drinkById('whiskey-sour');
    expect(evaluateBuild(sour, ['bourbon', 'lemon juice', 'sugar']).correct).toBe(true);
    expect(evaluateBuild(sour, ['bourbon', 'lemon juice', 'sugar', 'egg white']).correct).toBe(true);
  });

  it('accepts a stand-in bottle and says so', () => {
    const res = evaluateBuild(drinkById('manhattan'), ['bourbon', 'sweet vermouth', 'angostura bitters']);
    expect(res.correct).toBe(true);
    expect(res.hits.filter((h) => h.near).map((h) => h.given)).toEqual(['bourbon']);
  });

  it.each([
    ['sidecar', ['gin', 'triple sec', 'lemon juice'], 'white-lady'],
    ['margarita', ['tequila', 'grand marnier', 'lime juice'], 'grand-margarita'],
  ])('recognises that %s was answered with another drink', (id, given, other) => {
    const res = evaluateBuild(drinkById(id), given);
    expect(res.correct).toBe(false);
    expect(res.otherDrink?.id).toBe(other);
  });

  it('reports what is missing and what is extra', () => {
    const res = evaluateBuild(drinkById('negroni'), ['gin', 'campari', 'cola']);
    expect(res.missed.map((i) => i.name)).toEqual(['sweet vermouth']);
    expect(res.extra).toEqual(['cola']);
  });

  it.each([
    ['5:2:2', true],
    ['50 20 20', true],
    ['2.5:1:1', true],
    ['5:2:3', false],
    ['5:2', false],
    ['abc', false],
    ['', false],
  ])('judges the Sidecar ratio %j as %s', (text, ok) => {
    expect(evaluateRatio(drinkById('sidecar'), text)).toBe(ok);
  });

  it('labels each ratio number with an ingredient', () => {
    for (const d of DRINKS.filter((x) => x.ratio)) {
      expect(d.ratioOf, d.name).toHaveLength(d.ratio!.split(':').length);
      expect(evaluateRatio(d, d.ratio!)).toBe(true);
    }
  });
});

describe('swap', () => {
  it('turns the first drink into the second for every link', () => {
    for (const l of LINKS) {
      expect(evaluateName({ kind: 'name', link: l }, l.to.id)).toBe(true);
      expect(evaluateChange({ kind: 'change', link: l }, [...l.remove, ...l.add])).toBe(true);
      // With "lemon or lime" recipes the kept half may be the other choice, so only fixed recipes are rebuilt here.
      if ([...l.from.ingredients, ...l.to.ingredients].some((i) => i.accept)) continue;
      const kept = names(l.from.id).filter((n) => !l.remove.includes(n));
      const res = evaluateBuild(l.to, [...kept, ...l.add]);
      expect([...res.missed, ...res.extra], `${l.from.name} to ${l.to.name}`).toEqual([]);
    }
  });

  it('accepts a twin with the same ingredients', () => {
    const round = { kind: 'name' as const, link: link('french-75', 'john-collins') };
    expect(evaluateName(round, 'gin-fizz')).toBe(true);
    expect(evaluateName(round, 'french-75')).toBe(false);
  });

  it('accepts recipe alternatives, keeps out and in apart, and ignores order within each side', () => {
    const whiskey = { kind: 'change' as const, link: link('negroni', 'boulevardier') };
    expect(evaluateChange(whiskey, ['gin', 'rye'])).toBe(true);
    expect(evaluateChange(whiskey, ['bourbon', 'gin'])).toBe(false);
    const two = { kind: 'change' as const, link: link('margarita', 'sidecar') };
    expect(evaluateChange(two, ['lime juice', 'tequila', 'lemon juice', 'cognac'])).toBe(true);
  });

  it('continues a chain and respects the difficulty', () => {
    const links = linksFor(DRINKS, 1);
    expect(links.every((l) => l.level === 1)).toBe(true);
    const rng = mulberry32(7);
    for (let i = 0; i < 20; i++) {
      expect(generateSwapRound(links, rng, new Map(), ['rusty-nail'], 'godfather').link).toMatchObject({
        from: { id: 'godfather' },
        to: { id: 'french-connection' },
      });
    }
  });
});

describe('family', () => {
  it('asks solvable slot and sort questions, and list goals the family can meet', () => {
    const rng = mulberry32(11);
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const r = generateFamilyRound(DRINKS, ['slot', 'sort', 'list'], rng);
      seen.add(r.kind);
      if (r.kind === 'slot') expect(evaluateSlot(r, r.hidden.name)).toEqual({ correct: true, made: r.drink });
      if (r.kind === 'sort') {
        expect(new Set(r.options).size).toBe(5);
        expect(r.options.map((f) => f.name)).toContain(r.drink.family);
      }
      if (r.kind === 'list') expect(familyMembers(r.family.name).length).toBeGreaterThanOrEqual(r.goal);
    }
    expect(seen).toEqual(new Set(['slot', 'sort', 'list']));
  });

  it('accepts another real drink of the same family', () => {
    const sidecar = drinkById('sidecar');
    const round = { kind: 'slot' as const, drink: sidecar, hidden: sidecar.ingredients[0] };
    expect(evaluateSlot(round, 'gin')).toMatchObject({ correct: true, made: { id: 'white-lady' } });
    expect(evaluateSlot(round, 'cola')).toEqual({ correct: false, made: null });
  });
});

describe('picking', () => {
  const count = (weakness: Map<string, number>) => {
    const rng = mulberry32(3);
    const n = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const { id } = generateBuildRound(DRINKS, 'name', rng, weakness).drink;
      n.set(id, (n.get(id) ?? 0) + 1);
    }
    return n;
  };

  it('shows popular drinks more often, and missed ones more again', () => {
    const mean = (n: Map<string, number>, w: number) => {
      const ds = DRINKS.filter((d) => d.weight === w);
      return ds.reduce((sum, d) => sum + (n.get(d.id) ?? 0), 0) / ds.length;
    };
    const base = count(new Map());
    for (const w of [2, 3, 4, 5]) expect(mean(base, w)).toBeGreaterThan(mean(base, w - 1));
    expect(mean(base, 5) / mean(base, 1)).toBeGreaterThan(5);
    expect(count(new Map([['negroni', 3]])).get('negroni')!).toBeGreaterThan(2 * base.get('negroni')!);
  });

  it('does not repeat the previous drink', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 300; i++) expect(generateBuildRound(DRINKS, 'name', rng, new Map(), 'negroni').drink.id).not.toBe('negroni');
  });
});

it('has no two drinks with the same recipe beyond the known twins', () => {
  // Mimosa is found only from Buck's Fizz: it allows prosecco or champagne, and is listed with prosecco.
  const twins = DRINKS.filter((d) => drinksMadeOf(names(d.id)).length > 1).map((d) => d.id);
  expect(new Set(twins)).toEqual(new Set(['john-collins', 'gin-fizz', 'bucks-fizz']));
});

describe('suggest', () => {
  it.each([
    ['ingredient', 'coint', 'triple sec'],
    ['ingredient', 'creme de mu', 'crème de mûre'],
    ['ingredient', 'verm', 'dry vermouth'],
    ['drink', 'cosmo', 'cosmopolitan'],
    ['drink', 'pina', 'pina-colada'],
    ['drink', 'bees', 'bees-knees'],
  ] as const)('finds %s %j', (what, query, value) => {
    expect(suggest(what, query).map((s) => s.value)).toContain(value);
  });

  it('puts an exact name first and shows nothing for one letter', () => {
    expect(suggest('ingredient', 'gin')[0].value).toBe('gin');
    expect(suggest('ingredient', 'g')).toEqual([]);
  });

  it('can reach every ingredient and drink by its full name', () => {
    for (const n of INGREDIENTS) expect(suggest('ingredient', n)[0].value, n).toBe(n);
    for (const d of DRINKS) expect(suggest('drink', d.name)[0].value, d.name).toBe(d.id);
  });
});

it('loads every topic through loadPackData', () => {
  for (const topic of ['build', 'swap', 'family'] as const) {
    expect(loadPackData(cocktail, cocktailPackData(topic)).items[0].setup.topic).toBe(topic);
  }
});
