export type FallacyCategory =
  | 'Attacks'
  | 'Emotional'
  | 'Warrants'
  | 'Distraction'
  | 'Generalization'
  | 'Cause'
  | 'Presumption & Choices'
  | 'Language & Burden';

export type FallacyDomain = 'Work' | 'Politics' | 'Ads' | 'Social Media' | 'Science' | 'Everyday' | 'News';

export interface CategoryMeta {
  name: FallacyCategory;
  icon: string;
  color: string;
}

export const FALLACY_CATEGORIES: readonly CategoryMeta[] = [
  { name: 'Attacks', icon: '🎯', color: '#f87171' },
  { name: 'Emotional', icon: '🔥', color: '#fb923c' },
  { name: 'Warrants', icon: '🏛️', color: '#fbbf24' },
  { name: 'Distraction', icon: '💨', color: '#a78bfa' },
  { name: 'Generalization', icon: '📊', color: '#38bdf8' },
  { name: 'Cause', icon: '⛓️', color: '#34d399' },
  { name: 'Presumption & Choices', icon: '⚖️', color: '#f472b6' },
  { name: 'Language & Burden', icon: '🗣️', color: '#94a3b8' },
];

export const CATEGORY_BY_NAME: ReadonlyMap<FallacyCategory, CategoryMeta> = new Map(
  FALLACY_CATEGORIES.map((c) => [c.name, c]),
);

export const FALLACY_DOMAINS: readonly FallacyDomain[] = [
  'Work',
  'Politics',
  'Ads',
  'Social Media',
  'Science',
  'Everyday',
  'News',
];

export const DOMAIN_ICONS: Readonly<Record<FallacyDomain, string>> = {
  Work: '💼',
  Politics: '🏛️',
  Ads: '📢',
  'Social Media': '💬',
  Science: '🔬',
  Everyday: '🏠',
  News: '📰',
};

export interface FallacyDef {
  id: string;
  name: string;
  category: FallacyCategory;
  shortDef: string;
  example: string;
  guard: string;
}

export const FALLACIES: readonly FallacyDef[] = [
  // Attacks
  {
    id: 'ad-hominem',
    name: 'Ad Hominem',
    category: 'Attacks',
    shortDef: 'Attacking the arguer instead of addressing the argument.',
    example: '“You can’t trust her budget proposal — she dresses terribly.”',
    guard: 'Not a fallacy when credibility or conflict of interest bears directly on testimony or an authority claim.',
  },
  {
    id: 'tu-quoque',
    name: 'Tu Quoque (Whataboutism)',
    category: 'Attacks',
    shortDef: 'Dismissing criticism by pointing out the critic’s hypocrisy.',
    example: '“Why listen to your doctor about smoking when he smokes too?”',
    guard: 'Not a fallacy when showing the critic’s standard applies equally to everyone and proves too much.',
  },
  {
    id: 'genetic-fallacy',
    name: 'Genetic Fallacy',
    category: 'Attacks',
    shortDef: 'Judging a claim solely by its origin or history rather than its merits.',
    example: '“That software idea came from an intern, so it can’t be good.”',
    guard: 'Not a fallacy when the origin directly bears on reliability (e.g. a source with a record of fabricating data).',
  },

  // Emotional
  {
    id: 'appeal-to-fear',
    name: 'Appeal to Fear',
    category: 'Emotional',
    shortDef: 'Using anxiety or scare tactics instead of evidence.',
    example: '“Buy this alarm today or your family won’t be safe tonight!”',
    guard: 'Not a fallacy when citing a well-evidenced factual risk relevant to a safety or policy decision.',
  },
  {
    id: 'appeal-to-pity',
    name: 'Appeal to Pity',
    category: 'Emotional',
    shortDef: 'Using sympathy or hardship as a substitute for relevant evidence.',
    example: '“I deserve an A on this exam because I stayed up all week studying.”',
    guard: 'Not a fallacy when compassion or human suffering is directly relevant to the ethical/policy conclusion.',
  },
  {
    id: 'appeal-to-consequences',
    name: 'Appeal to Consequences',
    category: 'Emotional',
    shortDef: 'Judging a factual claim true or false because its consequences are desirable or undesirable.',
    example: '“Climate forecasts can’t be true — if they were, we’d have to change our lifestyle.”',
    guard: 'Not a fallacy when evaluating a policy choice where consequences are the actual decision criterion.',
  },

  // Warrants
  {
    id: 'inappropriate-authority',
    name: 'Inappropriate Authority',
    category: 'Warrants',
    shortDef: 'Citing an authority outside their field, out of context, or with a disqualifying bias.',
    example: '“This actor says the supplement cures insomnia, so it must work.”',
    guard: 'Not a fallacy when citing a relevant, credible expert representing broad field consensus.',
  },
  {
    id: 'bandwagon',
    name: 'Bandwagon',
    category: 'Warrants',
    shortDef: 'Claiming something is true or good simply because many people believe or do it.',
    example: '“Millions of people swear by this fad diet, so it has to be healthy.”',
    guard: 'Not a fallacy when citing independent expert consensus, or when popularity itself is the question.',
  },
  {
    id: 'appeal-to-tradition',
    name: 'Appeal to Tradition',
    category: 'Warrants',
    shortDef: 'Assuming something is right or better solely because it has long been done that way.',
    example: '“We’ve run weekly 3-hour status meetings for 20 years, so we shouldn’t change them.”',
    guard: 'Not a fallacy when longevity is offered only as modest evidence of workability alongside reasons.',
  },
  {
    id: 'appeal-to-nature',
    name: 'Appeal to Nature',
    category: 'Warrants',
    shortDef: 'Assuming “natural” means safe or good, and “unnatural” means harmful.',
    example: '“This herb is 100% natural, so it can’t have side effects.” (Arsenic is natural too.)',
    guard: 'Not a fallacy when an evidenced causal link connects the specific natural property to the outcome.',
  },

  // Distraction
  {
    id: 'straw-man',
    name: 'Straw Man',
    category: 'Distraction',
    shortDef: 'Distorting an opponent’s position into an extreme version to knock it down easily.',
    example: '“You want a smaller defense budget? So you want to leave the country defenseless!”',
    guard: 'Not a fallacy when accurately summarizing or drawing out what the stated position logically implies.',
  },
  {
    id: 'red-herring',
    name: 'Red Herring',
    category: 'Distraction',
    shortDef: 'Shifting to an unrelated topic and acting as if the original question was answered.',
    example: '“Why worry about our product defects when our charity donations hit a record high?”',
    guard: 'Not a fallacy when explicitly explaining why a prerequisite question must be settled first.',
  },
  {
    id: 'moving-the-goalposts',
    name: 'Moving the Goalposts',
    category: 'Distraction',
    shortDef: 'Dismissing requested evidence and demanding a new, stricter standard after the fact.',
    example: '“Sure, the prototype hit 60 fps — now prove it runs on a 10-year-old phone too.”',
    guard: 'Not a fallacy when openly correcting a mistaken initial standard and explaining why.',
  },

  // Generalization
  {
    id: 'hasty-generalization',
    name: 'Hasty Generalization',
    category: 'Generalization',
    shortDef: 'Drawing a broad rule from too few or unrepresentative examples.',
    example: '“Two drivers from that city cut me off today — everyone there is a terrible driver.”',
    guard: 'Not a fallacy when the sample is representative, or when one counterexample disproves a universal “all” claim.',
  },
  {
    id: 'cherry-picking',
    name: 'Cherry Picking',
    category: 'Generalization',
    shortDef: 'Presenting only supporting cases while hiding contradicting evidence.',
    example: '“Our app has five 5-star reviews!” (while hiding 400 one-star reviews).',
    guard: 'Not a fallacy when omitted data is genuinely irrelevant or openly acknowledged and addressed.',
  },
  {
    id: 'false-analogy',
    name: 'False Analogy',
    category: 'Generalization',
    shortDef: 'Comparing two things that differ in the exact ways that matter to the conclusion.',
    example: '“Employees are like nails — you have to hit them on the head to get them moving.”',
    guard: 'Not a fallacy when the relevant similarities are established and differences are immaterial.',
  },
  {
    id: 'no-true-scotsman',
    name: 'No True Scotsman',
    category: 'Generalization',
    shortDef: 'Redefining a group on the fly to exclude an inconvenient counterexample.',
    example: '“No real programmer uses a mouse. Oh, she does? Well, she’s not a *real* programmer.”',
    guard: 'Not a fallacy when the category already had an explicit, pre-stated definition the case fails.',
  },

  // Cause
  {
    id: 'post-hoc',
    name: 'Post Hoc (False Cause)',
    category: 'Cause',
    shortDef: 'Assuming that because B followed A (or correlated with A), A caused B.',
    example: '“I wore my lucky socks and our team won, so the socks caused the win.”',
    guard: 'Not a fallacy when supported by controlled comparison, mechanism, or ruling out confounders.',
  },
  {
    id: 'slippery-slope',
    name: 'Slippery Slope',
    category: 'Cause',
    shortDef: 'Claiming one step will inevitably trigger a chain reaction to an extreme disaster.',
    example: '“If we let students retake one quiz, soon nobody will study and civilization will collapse.”',
    guard: 'Not a fallacy when each link in the causal chain is backed by specific evidence or mechanism.',
  },

  // Presumption & Choices
  {
    id: 'begging-the-question',
    name: 'Begging the Question',
    category: 'Presumption & Choices',
    shortDef: 'Assuming the conclusion (often reworded) inside the premises.',
    example: '“This news outlet is completely trustworthy because everything it reports is true.”',
    guard: 'Not a fallacy when the premise provides independent content rather than restating the conclusion.',
  },
  {
    id: 'complex-question',
    name: 'Complex (Loaded) Question',
    category: 'Presumption & Choices',
    shortDef: 'Asking a question that smuggles in an unproven or controversial presupposition.',
    example: '“Have you stopped fudging the quarterly numbers yet?”',
    guard: 'Not a fallacy when the presupposition is already established or agreed upon by both sides.',
  },
  {
    id: 'false-dichotomy',
    name: 'False Dichotomy',
    category: 'Presumption & Choices',
    shortDef: 'Presenting only two extreme options when realistic middle or alternative options exist.',
    example: '“Either we work 80-hour weeks or the company goes bankrupt.”',
    guard: 'Not a fallacy when the two options are genuinely exhaustive (P or not-P, or constrained by a hard rule).',
  },
  {
    id: 'nirvana-fallacy',
    name: 'Nirvana Fallacy',
    category: 'Presumption & Choices',
    shortDef: 'Rejecting a workable solution because it isn’t 100% perfect.',
    example: '“Seat belts don’t save 100% of crash victims, so wearing one is pointless.”',
    guard: 'Not a fallacy when rejecting a flawed option because a demonstrably better realistic alternative exists.',
  },

  // Language & Burden
  {
    id: 'equivocation',
    name: 'Equivocation',
    category: 'Language & Burden',
    shortDef: 'Shifting the meaning of a key word mid-argument to reach an unwarranted conclusion.',
    example: '“A feather is light; what is light cannot be dark; therefore a feather cannot be dark.”',
    guard: 'Not a fallacy when the term is used consistently or different senses are explicitly distinguished.',
  },
  {
    id: 'motte-and-bailey',
    name: 'Motte-and-Bailey',
    category: 'Language & Burden',
    shortDef: 'Advancing a bold claim, retreating to a modest truism when challenged, then resuming the bold claim.',
    example: 'Claims “all math education is useless,” retreats to “budgets should be practical,” then repeats the bold claim.',
    guard: 'Not a fallacy when genuinely revising or clarifying one’s position and sticking to the revised claim.',
  },
  {
    id: 'argument-from-ignorance',
    name: 'Argument from Ignorance',
    category: 'Language & Burden',
    shortDef: 'Claiming something is true because it hasn’t been disproven (or false because it hasn’t been proven).',
    example: '“Nobody has proven aliens didn’t build the pyramids, so they must have.”',
    guard: 'Not a fallacy when thorough, well-designed searches would have found evidence if the claim were true.',
  },
];

export const FALLACY_BY_ID: ReadonlyMap<string, FallacyDef> = new Map(FALLACIES.map((f) => [f.id, f]));
