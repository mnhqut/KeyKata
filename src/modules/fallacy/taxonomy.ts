import type { Technique, TechniqueGroup } from '../technique/types';

export const FALLACY_CATEGORIES: readonly TechniqueGroup[] = [
  { name: 'Attacks', icon: '🎯', color: '#f87171' },
  { name: 'Emotional', icon: '🔥', color: '#fb923c' },
  { name: 'Warrants', icon: '🏛️', color: '#fbbf24' },
  { name: 'Distraction', icon: '💨', color: '#a78bfa' },
  { name: 'Generalization', icon: '📊', color: '#38bdf8' },
  { name: 'Cause', icon: '⛓️', color: '#34d399' },
  { name: 'Presumption & Choices', icon: '⚖️', color: '#f472b6' },
  { name: 'Language & Burden', icon: '🗣️', color: '#94a3b8' },
];

export const FALLACY_DOMAINS: readonly { name: string; icon: string }[] = [
  { name: 'Work', icon: '💼' },
  { name: 'Politics', icon: '🏛️' },
  { name: 'Ads', icon: '📢' },
  { name: 'Social Media', icon: '💬' },
  { name: 'Science', icon: '🔬' },
  { name: 'Everyday', icon: '🏠' },
  { name: 'News', icon: '📰' },
];

export const FALLACIES: readonly Technique[] = [
  // Attacks
  {
    id: 'ad-hominem',
    name: 'Ad Hominem',
    group: 'Attacks',
    shortDef: 'Attacking the arguer instead of addressing the argument.',
    example: '“You can’t trust her budget proposal — she dresses terribly.”',
    note: 'Not a fallacy when the argument depends on trusting the person, e.g. a witness with a record of lying, or an expert paid by the company they defend.',
  },
  {
    id: 'tu-quoque',
    name: 'Tu Quoque (Whataboutism)',
    group: 'Attacks',
    shortDef: 'Dismissing criticism by pointing out the critic’s hypocrisy.',
    example: '“Why listen to your doctor about smoking when he smokes too?”',
    note: 'Not a fallacy when the reply shows the critic’s rule would condemn everyone, so the rule itself can’t be right.',
  },
  {
    id: 'genetic-fallacy',
    name: 'Genetic Fallacy',
    group: 'Attacks',
    shortDef: 'Judging a claim only by where it came from rather than on its merits.',
    example: '“That software idea came from an intern, so it can’t be good.”',
    note: 'Not a fallacy when the origin affects reliability, e.g. a source with a record of making up data.',
  },

  // Emotional
  {
    id: 'appeal-to-fear',
    name: 'Appeal to Fear',
    group: 'Emotional',
    shortDef: 'Using anxiety or scare tactics instead of evidence.',
    example: '“Buy this alarm today or your family won’t be safe tonight!”',
    note: 'Not a fallacy when the danger is real and backed by evidence, e.g. an engineer’s warning about a cracked dam.',
  },
  {
    id: 'appeal-to-pity',
    name: 'Appeal to Pity',
    group: 'Emotional',
    shortDef: 'Using sympathy or hardship as a substitute for relevant evidence.',
    example: '“Please don’t fail me — if I lose my scholarship, my parents will be devastated.”',
    note: 'Not a fallacy when hardship is what the decision is about, e.g. who gets emergency housing.',
  },
  {
    id: 'appeal-to-consequences',
    name: 'Appeal to Consequences',
    group: 'Emotional',
    shortDef: 'Deciding whether a claim is true by whether you’d like its consequences.',
    example: '“Climate forecasts can’t be true — if they were, we’d have to change our lifestyle.”',
    note: 'Not a fallacy when choosing what to do (a policy or plan), where consequences are exactly what matters.',
  },

  // Warrants
  {
    id: 'inappropriate-authority',
    name: 'Inappropriate Authority',
    group: 'Warrants',
    shortDef: 'Relying on someone who isn’t an expert on the topic, is quoted out of context, or has a stake in the answer.',
    example: '“This actor says the supplement cures insomnia, so it must work.”',
    note: 'Not a fallacy when citing a real expert in the field whose view matches what most experts think.',
  },
  {
    id: 'bandwagon',
    name: 'Bandwagon',
    group: 'Warrants',
    shortDef: 'Claiming something is true or good just because many people believe or do it.',
    example: '“Millions of people swear by this fad diet, so it has to be healthy.”',
    note: 'Not a fallacy when citing agreement among independent experts, or when popularity is the question (e.g. which language most users want).',
  },
  {
    id: 'appeal-to-tradition',
    name: 'Appeal to Tradition',
    group: 'Warrants',
    shortDef: 'Assuming something is right or better just because it has long been done that way.',
    example: '“We’ve run weekly 3-hour status meetings for 20 years, so we shouldn’t change them.”',
    note: 'Not a fallacy when a long track record is offered as some evidence that a practice works, not as proof.',
  },
  {
    id: 'appeal-to-nature',
    name: 'Appeal to Nature',
    group: 'Warrants',
    shortDef: 'Assuming “natural” means safe or good, and “unnatural” means harmful.',
    example: '“This herb is 100% natural, so it can’t have side effects.” (Arsenic is natural too.)',
    note: 'Not a fallacy when evidence shows how a specific natural property causes the benefit.',
  },

  // Distraction
  {
    id: 'straw-man',
    name: 'Straw Man',
    group: 'Distraction',
    shortDef: 'Twisting someone’s position into an extreme version that is easier to knock down.',
    example: '“You want a smaller defense budget? So you want to leave the country defenseless!”',
    note: 'Not a fallacy when the summary is accurate, or spells out what the position really implies.',
  },
  {
    id: 'red-herring',
    name: 'Red Herring',
    group: 'Distraction',
    shortDef: 'Switching to an unrelated topic as if that answered the original question.',
    example: '“Why worry about our product defects when our charity donations hit a record high?”',
    note: 'Not a fallacy when the speaker explains why another question has to be settled first.',
  },
  {
    id: 'moving-the-goalposts',
    name: 'Moving the Goalposts',
    group: 'Distraction',
    shortDef: 'Raising the bar once the evidence originally asked for has been provided.',
    example: '“Sure, the prototype hit 60 fps — now prove it runs on a 10-year-old phone too.”',
    note: 'Not a fallacy when openly fixing a standard that turned out to be mistaken, and saying why.',
  },

  // Generalization
  {
    id: 'hasty-generalization',
    name: 'Hasty Generalization',
    group: 'Generalization',
    shortDef: 'Drawing a broad rule from too few or untypical examples.',
    example: '“Two drivers from that city cut me off today — everyone there is a terrible driver.”',
    note: 'Not a fallacy when the sample is large and typical, or when one counterexample disproves an “all” or “no” claim.',
  },
  {
    id: 'cherry-picking',
    name: 'Cherry Picking',
    group: 'Generalization',
    shortDef: 'Showing only the evidence that supports a claim and hiding the rest.',
    example: '“Our app has five 5-star reviews!” (while hiding 400 one-star reviews).',
    note: 'Not a fallacy when the left-out data is genuinely faulty or irrelevant, or is openly acknowledged.',
  },
  {
    id: 'false-analogy',
    name: 'False Analogy',
    group: 'Generalization',
    shortDef: 'Comparing two things that differ in exactly the ways that matter to the conclusion.',
    example: '“Employees are like nails — you have to hit them on the head to get them moving.”',
    note: 'Not a fallacy when the two things are alike in the way that matters, and their differences don’t affect the point.',
  },
  {
    id: 'no-true-scotsman',
    name: 'No True Scotsman',
    group: 'Generalization',
    shortDef: 'Redefining a group on the spot to exclude an inconvenient counterexample.',
    example: '“No real programmer uses a mouse. Oh, she does? Well, then she’s not a real programmer.”',
    note: 'Not a fallacy when the group already had a clear definition, set in advance, that the person doesn’t meet.',
  },

  // Cause
  {
    id: 'post-hoc',
    name: 'Post Hoc (False Cause)',
    group: 'Cause',
    shortDef: 'Assuming that because B followed A (or goes along with A), A caused B.',
    example: '“I wore my lucky socks and our team won, so the socks caused the win.”',
    note: 'Not a fallacy when backed by a fair comparison, a known mechanism, or by ruling out other causes.',
  },
  {
    id: 'slippery-slope',
    name: 'Slippery Slope',
    group: 'Cause',
    shortDef: 'Claiming one step will inevitably trigger a chain reaction to an extreme disaster.',
    example: '“If we let students retake one quiz, soon nobody will study and civilization will collapse.”',
    note: 'Not a fallacy when each step in the chain is backed by evidence or a known mechanism.',
  },

  // Presumption & Choices
  {
    id: 'begging-the-question',
    name: 'Begging the Question',
    group: 'Presumption & Choices',
    shortDef: 'Using the conclusion, often reworded, as a reason for itself.',
    example: '“This news outlet is completely trustworthy because everything it reports is true.”',
    note: 'Not a fallacy when the reasons are independent facts, not a restatement of the conclusion.',
  },
  {
    id: 'complex-question',
    name: 'Complex (Loaded) Question',
    group: 'Presumption & Choices',
    shortDef: 'Asking a question that slips in an unproven assumption.',
    example: '“Have you stopped fudging the quarterly numbers yet?”',
    note: 'Not a fallacy when the assumption is already established or agreed by both sides.',
  },
  {
    id: 'false-dichotomy',
    name: 'False Dichotomy',
    group: 'Presumption & Choices',
    shortDef: 'Presenting only two options when other realistic ones exist.',
    example: '“Either we work 80-hour weeks or the company goes bankrupt.”',
    note: 'Not a fallacy when the two options really are the only ones, e.g. a number is even or odd.',
  },
  {
    id: 'nirvana-fallacy',
    name: 'Nirvana Fallacy',
    group: 'Presumption & Choices',
    shortDef: 'Rejecting a workable solution because it isn’t 100% perfect.',
    example: '“Seat belts don’t save 100% of crash victims, so wearing one is pointless.”',
    note: 'Not a fallacy when rejecting a flawed option because a better, realistic alternative is available.',
  },

  // Language & Burden
  {
    id: 'equivocation',
    name: 'Equivocation',
    group: 'Language & Burden',
    shortDef: 'Switching the meaning of a key word partway through an argument.',
    example: '“A feather is light; what is light cannot be dark; therefore a feather cannot be dark.”',
    note: 'Not a fallacy when the word keeps one meaning, or its different meanings are clearly separated.',
  },
  {
    id: 'motte-and-bailey',
    name: 'Motte-and-Bailey',
    group: 'Language & Burden',
    shortDef: 'Making a bold claim, retreating to a safe, obvious one when challenged, then going back to the bold one.',
    example: '“Homework should be banned.” Challenged: “I just mean some homework is busywork.” Next day: “So, ban homework.”',
    note: 'Not a fallacy when someone genuinely revises their claim and sticks to the revised version.',
  },
  {
    id: 'argument-from-ignorance',
    name: 'Argument from Ignorance',
    group: 'Language & Burden',
    shortDef: 'Claiming something is true because it hasn’t been disproved (or false because it hasn’t been proved).',
    example: '“Nobody has proven aliens didn’t build the pyramids, so they must have.”',
    note: 'Not a fallacy when a careful search would have found the evidence if it existed.',
  },
];
