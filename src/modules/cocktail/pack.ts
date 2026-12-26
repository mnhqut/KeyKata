import type { CocktailTopic } from './engine';

const EXPLAIN: Record<CocktailTopic, string> = {
  build: 'Type every ingredient of the drink',
  swap: 'Name the drink one swap away, or the swap between two drinks',
  family: 'Complete, sort and list drinks by family',
};

export function cocktailPackData(topic: CocktailTopic) {
  return {
    version: '1',
    items: [
      {
        id: `cocktail.${topic}.workspace`,
        tags: ['cocktail', topic],
        usefulness: 100,
        input: 'done',
        explain: EXPLAIN[topic],
        setup: { topic },
      },
    ],
  };
}
