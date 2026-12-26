import type { SkillGuideData } from '../../ui/SkillGuide.svelte';

export const cocktailGuides: Record<string, SkillGuideData> = {
  'cocktail-build': {
    summary:
      'Learn cocktail recipes from memory: 194 drinks in 13 families, 102 of them on the official list of the International Bartenders Association (IBA).',
    steps: [
      'Choose a level: Family + slots (most help), Slots only, Name only, or Name + ratio. Then press Generate.',
      'Type at least two letters of an ingredient, pick a suggestion with the arrow keys, and add it with Enter or Tab.',
      'When the list is complete, press Enter on the empty box to check it.',
      'At Name + ratio, a correct list is followed by the ratio (the proportions of the main ingredients) for drinks that have one.',
    ],
    howToUse:
      'Order of ingredients does not matter, and Backspace removes the last one. A similar bottle (bourbon for rye) is accepted and pointed out, and optional ingredients may be left out. Type a ratio such as 5:2:2 in the order shown; any scale works, so 50:20:20 is the same. Popular drinks appear more often and missed ones return sooner.',
  },
  'cocktail-swap': {
    summary:
      'Many cocktails are a famous drink with one ingredient changed. Learn these links and each recipe you know gives you several more.',
    steps: [
      'Press Generate. You either name the drink after a change (a Negroni with bourbon instead of gin is a Boulevardier) or say how to turn one drink into another.',
      'To describe a change, give what goes out first and then what comes in.',
      'Choose one of three difficulty levels. Turn on Chain to start each question from the last drink.',
    ],
    howToUse:
      'Type at least two letters, pick a suggestion with the arrow keys, and add it with Enter or Tab. The answer is checked as soon as it has the expected number of entries, and Backspace removes the last one. Popular drinks appear more often and missed ones return sooner.',
  },
  'cocktail-family': {
    summary:
      'Cocktails fall into families that share one template. Knowing the 13 templates makes a new recipe much easier to remember.',
    steps: [
      'Fill the slot: add the missing ingredient. Any ingredient that makes a real drink of that family counts.',
      'Sort: press 1 to 5 to choose the family of the drink.',
      'Name them: list drinks of a family before the 60 seconds run out.',
      'Choose one of these, or Mix for all three, then press Generate.',
    ],
    howToUse:
      'For typed answers, type at least two letters, pick a suggestion with the arrow keys, and add it with Enter or Tab. Popular drinks appear more often and missed ones return sooner.',
    tips: [
      'Sour: spirit + citrus + sweetener, sometimes with egg white or a herb (Daiquiri, Whiskey Sour).',
      'Daisy: a sour where a liqueur does the sweetening: spirit + citrus + liqueur (Margarita, Sidecar).',
      'Negroni: spirit + red bitter + vermouth.',
      'Old Fashioned: spirit + sugar + bitters.',
      'Highball: spirit + a long mixer such as soda or cola, sometimes with citrus.',
    ],
  },
};
