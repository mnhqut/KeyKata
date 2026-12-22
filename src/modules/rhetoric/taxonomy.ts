export type RhetoricFamily =
  | 'Rhythm & Emphasis'
  | 'Reasoning'
  | 'Framing & Challenge'
  | 'Openings'
  | 'Style'
  | 'Emotion (Pathos)'
  | 'Credibility & Endings';

export type RhetoricGenre = 'Speech' | 'Op-Ed' | 'Essay' | 'Work' | 'Talk' | 'Editorial';

export interface FamilyMeta {
  name: RhetoricFamily;
  code: string;
  icon: string;
  color: string;
}

export const RHETORIC_FAMILIES: readonly FamilyMeta[] = [
  { name: 'Rhythm & Emphasis', code: 'EMPH', icon: '🥁', color: '#f472b6' },
  { name: 'Reasoning', code: 'LOGOS', icon: '🧠', color: '#38bdf8' },
  { name: 'Framing & Challenge', code: 'CHALL', icon: '⚡', color: '#fb923c' },
  { name: 'Openings', code: 'HOOK', icon: '🪝', color: '#fbbf24' },
  { name: 'Style', code: 'STYLE', icon: '🎨', color: '#a78bfa' },
  { name: 'Emotion (Pathos)', code: 'PATHOS', icon: '❤️', color: '#f87171' },
  { name: 'Credibility & Endings', code: 'ETHOS/END', icon: '🏛️', color: '#34d399' },
];

export const FAMILY_BY_NAME: ReadonlyMap<RhetoricFamily, FamilyMeta> = new Map(
  RHETORIC_FAMILIES.map((f) => [f.name, f]),
);

export const RHETORIC_GENRES: readonly RhetoricGenre[] = ['Speech', 'Op-Ed', 'Essay', 'Work', 'Talk', 'Editorial'];

export const GENRE_ICONS: Readonly<Record<RhetoricGenre, string>> = {
  Speech: '🎙️',
  'Op-Ed': '📰',
  Essay: '📝',
  Work: '💼',
  Talk: '🎤',
  Editorial: '🗞️',
};

export interface RhetoricDeviceDef {
  id: string;
  code: string;
  name: string;
  family: RhetoricFamily;
  shortDef: string;
  example: string;
  misfireNote: string;
}

/** 30 high-signal rhetorical devices aligned with /rhetoric-detector. */
export const RHETORIC_DEVICES: readonly RhetoricDeviceDef[] = [
  // ─── 1. Rhythm & Emphasis (9) ─────────────────────────────────────────────
  {
    id: 'anaphora',
    code: 'EMPH-2',
    name: 'Anaphora',
    family: 'Rhythm & Emphasis',
    shortDef: 'Repeating the same opening word or phrase across successive clauses for momentum.',
    example: '“We shall fight on the beaches, we shall fight on the landing grounds, we shall fight in the fields.”',
    misfireNote: 'Misfires when repeated so many times it feels theatrical or pads weak ideas.',
  },
  {
    id: 'epistrophe',
    code: 'EMPH-3',
    name: 'Epistrophe',
    family: 'Rhythm & Emphasis',
    shortDef: 'Repeating the same closing word or phrase at the end of successive clauses.',
    example: '“Government of the people, by the people, for the people, shall not perish from the earth.”',
    misfireNote: 'Misfires when the repeated ending word is not the core point of the sentence.',
  },
  {
    id: 'tricolon',
    code: 'EMPH-5',
    name: 'Tricolon (Rule of Three)',
    family: 'Rhythm & Emphasis',
    shortDef: 'Three parallel clauses or items in a rhythmic sequence, ideally climbing in weight.',
    example: '“I came, I saw, I conquered.”',
    misfireNote: 'Misfires when padded with near-synonyms (“fast, quick, and rapid”) that add no new meaning.',
  },
  {
    id: 'antithesis',
    code: 'EMPH-7',
    name: 'Antithesis',
    family: 'Rhythm & Emphasis',
    shortDef: 'Placing two contrasting ideas in balanced, parallel grammar.',
    example: '“We have never had so much information at our fingertips, yet so little patience to absorb it.”',
    misfireNote: 'Misfires when the contrast is fake or forced rather than a real tension.',
  },
  {
    id: 'chiasmus',
    code: 'EMPH-8',
    name: 'Chiasmus',
    family: 'Rhythm & Emphasis',
    shortDef: 'Reversing the grammatical or word order of the first half in the second half (A–B / B–A).',
    example: '“Ask not what your country can do for you — ask what you can do for your country.”',
    misfireNote: 'Misfires when the reversal is merely clever wordplay that doesn’t sharpen the argument.',
  },
  {
    id: 'emphatic-short-sentence',
    code: 'EMPH-12',
    name: 'Emphatic Short Sentence',
    family: 'Rhythm & Emphasis',
    shortDef: 'A crisp, short sentence placed right after longer ones to land the core point.',
    example: '“After six months of committees, consultants, and slide decks, the new booking system never launched. Nobody owned it.”',
    misfireNote: 'Misfires when every sentence is choppy, removing the contrast that makes it land.',
  },
  {
    id: 'asyndeton-polysyndeton',
    code: 'EMPH-14/15',
    name: 'Asyndeton / Polysyndeton',
    family: 'Rhythm & Emphasis',
    shortDef: 'Omitting conjunctions for brisk speed (“a, b, c”) or repeating “and” for heavy accumulation.',
    example: '“We paid in time and money and trust and sleep.”',
    misfireNote: 'Misfires when the rhythm contradicts the mood (rushing a solemn point or dragging a trivial list).',
  },
  {
    id: 'anadiplosis',
    code: 'EMPH-21',
    name: 'Anadiplosis',
    family: 'Rhythm & Emphasis',
    shortDef: 'Starting a clause with the last word or phrase of the previous clause to build a chain.',
    example: '“Suffering produces perseverance; perseverance, character; and character, hope.”',
    misfireNote: 'Misfires when the chain stretches past 3–4 links or skips real causal logic.',
  },
  {
    id: 'hypophora',
    code: 'EMPH-25',
    name: 'Hypophora',
    family: 'Rhythm & Emphasis',
    shortDef: 'Asking a direct question and immediately answering it yourself to guide the reader.',
    example: '“Why did the launch stall? Because nobody was in charge of handing the design over to the testers.”',
    misfireNote: 'Misfires when the question is a softball nobody would actually ask.',
  },

  // ─── 2. Reasoning (5) ─────────────────────────────────────────────────────
  {
    id: 'concession-rebuttal',
    code: 'LOGOS-12/14',
    name: 'Concession + Rebuttal',
    family: 'Reasoning',
    shortDef: 'Granting a valid opposing point first before turning to show why your case still holds.',
    example: '“Remote work does make spontaneous mentoring harder. Yet that argues for structured mentorship, not five days in a cubicle.”',
    misfireNote: 'Misfires when the concession is token/sarcastic or the rebuttal ignores the point just conceded.',
  },
  {
    id: 'steelman',
    code: 'LOGOS-21',
    name: 'Steelman',
    family: 'Reasoning',
    shortDef: 'Restating the opposing argument in its strongest, fairest possible form before answering it.',
    example: '“The strongest case for school uniforms isn’t conformity — it’s that they take the daily pressure of expensive clothes off poorer kids.”',
    misfireNote: 'Misfires when it quietly slips into a straw man or leaves the strong case unanswered.',
  },
  {
    id: 'analogy',
    code: 'LOGOS-4',
    name: 'Analogy',
    family: 'Reasoning',
    shortDef: 'Mapping a familiar concrete case onto an unfamiliar or abstract issue to clarify structure.',
    example: '“Skipping a warm-up to save time is like skipping oil changes to save twenty minutes on a road trip.”',
    misfireNote: 'Misfires when the two things differ in the exact respect the argument depends on (false analogy).',
  },
  {
    id: 'distinction',
    code: 'LOGOS-26',
    name: 'Distinction (“X is not Y”)',
    family: 'Reasoning',
    shortDef: 'Splitting two commonly conflated concepts to clarify what is actually at issue.',
    example: '“Connection is not concentration, and activity is not progress.”',
    misfireNote: 'Misfires when the split is a hair-splitting quibble that doesn’t affect the conclusion.',
  },
  {
    id: 'exemplification',
    code: 'LOGOS-8',
    name: 'Exemplification',
    family: 'Reasoning',
    shortDef: 'Grounding an abstract claim in a concrete, specific, verifiable example.',
    example: '“Small defaults reshape behavior: in Austria, where everyone is an organ donor unless they opt out, nearly 100% of people are registered; in neighbouring Germany, where people must opt in, only about 12% are.”',
    misfireNote: 'Misfires when a single cherry-picked outlier is treated as universal proof.',
  },

  // ─── 3. Framing & Challenge (5) ───────────────────────────────────────────
  {
    id: 'reframing',
    code: 'CHALL-1',
    name: 'Reframing',
    family: 'Framing & Challenge',
    shortDef: 'Redefining the terms or lens of the debate (“This is not a cost problem; it is a trust problem”).',
    example: '“Curb ramps aren’t a special favor for wheelchair users — they help everyone pushing a stroller, a suitcase, or a delivery cart.”',
    misfireNote: 'Misfires when the new frame is loaded or indefensible rather than illuminating.',
  },
  {
    id: 'rhetorical-question',
    code: 'HOOK-1',
    name: 'Rhetorical Question',
    family: 'Framing & Challenge',
    shortDef: 'An unanswered question whose implied answer makes the argument’s point.',
    example: '“If we won’t invest in clean water today, when exactly will it get cheaper?”',
    misfireNote: 'Misfires when a skeptical reader can easily answer the opposite of what the writer intended.',
  },
  {
    id: 'prolepsis',
    code: 'CHALL-14',
    name: 'Prolepsis (Anticipating Objection)',
    family: 'Framing & Challenge',
    shortDef: 'Naming and disarming the reader’s likely objection before they have a chance to raise it.',
    example: '“You might worry that a four-day week means less gets done — in practice, companies in the UK trial kept revenue steady while sick days fell.”',
    misfireNote: 'Misfires when it raises a weak fake objection while ignoring the real elephant in the room.',
  },
  {
    id: 'reductio',
    code: 'CHALL-4',
    name: 'Reductio ad Absurdum',
    family: 'Framing & Challenge',
    shortDef: 'Applying an opponent’s own principle consistently until it produces an absurd conclusion.',
    example: '“If any tool that can be misused must be banned, we should start by outlawing kitchen knives and hammers.”',
    misfireNote: 'Misfires when the absurd consequence doesn’t actually follow from the opponent’s stated principle.',
  },
  {
    id: 'irony-understatement',
    code: 'STYLE-5/6',
    name: 'Irony / Understatement',
    family: 'Framing & Challenge',
    shortDef: 'Saying less than the facts warrant, or saying the opposite with dry restraint to expose absurdity.',
    example: '“Finding the venue double-booked on the morning of the wedding was, safe to say, a mild inconvenience.”',
    misfireNote: 'Misfires when tone is unclear and readers mistake irony for a literal claim or cheap sarcasm.',
  },

  // ─── 4. Openings (4) ──────────────────────────────────────────────────────
  {
    id: 'anecdotal-hook',
    code: 'HOOK-4',
    name: 'Anecdotal Hook',
    family: 'Openings',
    shortDef: 'Opening on one specific person, scene, or moment before zooming out to the broader claim.',
    example: '“At 6:14 a.m. in a dimly lit depot in Lyon, Maya scanned her fourth mislabeled crate of the week.”',
    misfireNote: 'Misfires when the story drags on too long or doesn’t connect cleanly to the thesis.',
  },
  {
    id: 'provocative-opening',
    code: 'HOOK-2',
    name: 'Provocative Opening',
    family: 'Openings',
    shortDef: 'Opening with a bold claim that directly challenges conventional wisdom.',
    example: '“Most brainstorming meetings don’t generate ideas — they quietly kill the best ones.”',
    misfireNote: 'Misfires when it’s pure clickbait that the rest of the piece fails to back up.',
  },
  {
    id: 'contrast-opening',
    code: 'HOOK-8',
    name: 'Contrast Opening',
    family: 'Openings',
    shortDef: 'Opening by juxtaposing two stark realities to establish immediate tension.',
    example: '“A smartphone in your pocket holds more computing power than Apollo 11 — yet it still takes three weeks to renew a library card.”',
    misfireNote: 'Misfires when the two halves aren’t meaningfully connected to the topic.',
  },
  {
    id: 'direct-address',
    code: 'HOOK-6',
    name: 'Direct Address (“Imagine...”)',
    family: 'Openings',
    shortDef: 'Pulling the reader directly into the scene with “you” or “imagine” to create immediacy.',
    example: '“Imagine opening your inbox on Monday morning to find every deadline moved up by a month.”',
    misfireNote: 'Misfires when the scenario feels contrived or presumes feelings the reader doesn’t share.',
  },

  // ─── 5. Style (2) ─────────────────────────────────────────────────────────
  {
    id: 'metaphor',
    code: 'STYLE-1',
    name: 'Metaphor',
    family: 'Style',
    shortDef: 'Describing one thing directly as another to make an abstract dynamic vivid and memorable.',
    example: '“A skipped repair is not a saving; it is a high-interest loan that grows every month you ignore it.”',
    misfireNote: 'Misfires when metaphors are mixed (“sailing through a minefield of bottlenecks”) or cliché.',
  },
  {
    id: 'sensory-imagery',
    code: 'PATHOS-2',
    name: 'Sensory Imagery',
    family: 'Style',
    shortDef: 'Concrete visual, auditory, or tactile details that replace vague abstractions.',
    example: '“Yellowed binders stacked four feet high, ink fading on carbon paper while the queue snaked into the rain.”',
    misfireNote: 'Misfires when purple prose decorates the page without advancing the argument.',
  },

  // ─── 6. Emotion / Pathos (2) ──────────────────────────────────────────────
  {
    id: 'humanisation',
    code: 'PATHOS-4',
    name: 'Humanisation (Group → Individual)',
    family: 'Emotion (Pathos)',
    shortDef: 'Translating an abstract statistic or large group into one concrete human story.',
    example: '“Behind that 4% error rate is a retired nurse waiting six months for a pension check sent to the wrong address.”',
    misfireNote: 'Misfires when emotional manipulation replaces evidence rather than illustrating it.',
  },
  {
    id: 'contrast-pathos',
    code: 'PATHOS-11',
    name: 'Contrast Pathos',
    family: 'Emotion (Pathos)',
    shortDef: 'Juxtaposing unequal fortunes or outcomes side by side so the reader feels the stakes.',
    example: '“While executives celebrated a record bonus quarter, night-shift clinics closed for lack of basic gauze.”',
    misfireNote: 'Misfires when the contrast relies on cherry-picked extremes without context.',
  },

  // ─── 7. Credibility & Endings (3) ─────────────────────────────────────────
  {
    id: 'admission-against-interest',
    code: 'ETHOS-12',
    name: 'Admission Against Interest',
    family: 'Credibility & Endings',
    shortDef: 'Conceding a fact or limitation that genuinely costs the speaker, earning high trust.',
    example: '“As the manager who pushed hardest for the open-plan office, I have to admit it cost us more focus than it saved in rent.”',
    misfireNote: 'Misfires when disguised as a humblebrag (“my biggest flaw is caring too much”).',
  },
  {
    id: 'callback',
    code: 'END-3',
    name: 'Callback',
    family: 'Credibility & Endings',
    shortDef: 'Returning to an earlier image, phrase, or scene in the closing to create satisfying closure.',
    example: '“Fix the handoff, and Maya won’t be scanning mislabeled crates at 6:14 a.m. next winter.”',
    misfireNote: 'Misfires when the callback feels tacked on without having been planted earlier.',
  },
  {
    id: 'clincher',
    code: 'END-1',
    name: 'Clincher',
    family: 'Credibility & Endings',
    shortDef: 'A concise, memorable final line that distills the entire argument into one lasting takeaway.',
    example: '“Good tools save keystrokes; great tools save attention.”',
    misfireNote: 'Misfires when the writer keeps rambling for two more sentences after the real ending.',
  },
];

export const DEVICE_BY_ID: ReadonlyMap<string, RhetoricDeviceDef> = new Map(
  RHETORIC_DEVICES.map((d) => [d.id, d]),
);
