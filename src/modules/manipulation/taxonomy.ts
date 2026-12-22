export type ManipulationFamily =
  | 'Reality & Blame Distortion'
  | 'Emotional Leverage'
  | 'Pressure & Social Engineering'
  | 'Conversation Control & Evasion';

export type ManipulationContext = 'Personal' | 'Work' | 'Scam' | 'Sales' | 'Politics' | 'Online';

export interface ManipulationFamilyMeta {
  name: ManipulationFamily;
  code: string;
  icon: string;
  color: string;
}

export const MANIPULATION_FAMILIES: readonly ManipulationFamilyMeta[] = [
  { name: 'Reality & Blame Distortion', code: 'DISTORT', icon: '🪞', color: '#f472b6' },
  { name: 'Emotional Leverage', code: 'LEVERAGE', icon: '🎭', color: '#f87171' },
  { name: 'Pressure & Social Engineering', code: 'PRESSURE', icon: '⏳', color: '#fb923c' },
  { name: 'Conversation Control & Evasion', code: 'CONTROL', icon: '🚧', color: '#38bdf8' },
];

export const MANIPULATION_FAMILY_BY_NAME: ReadonlyMap<ManipulationFamily, ManipulationFamilyMeta> = new Map(
  MANIPULATION_FAMILIES.map((f) => [f.name, f]),
);

export const MANIPULATION_CONTEXTS: readonly ManipulationContext[] = [
  'Personal',
  'Work',
  'Scam',
  'Sales',
  'Politics',
  'Online',
];

export const CONTEXT_ICONS: Readonly<Record<ManipulationContext, string>> = {
  Personal: '💬',
  Work: '💼',
  Scam: '🚨',
  Sales: '🏷️',
  Politics: '🏛️',
  Online: '🌐',
};

export interface ManipulationTacticDef {
  id: string;
  code: string;
  name: string;
  family: ManipulationFamily;
  shortDef: string;
  example: string;
  boundaryNote: string;
}

/** 24 high-signal manipulation & bad-faith tactics across 4 families. */
export const MANIPULATION_TACTICS: readonly ManipulationTacticDef[] = [
  // ─── 1. Reality & Blame Distortion (6) ────────────────────────────────────
  {
    id: 'gaslighting',
    code: 'DISTORT-1',
    name: 'Gaslighting',
    family: 'Reality & Blame Distortion',
    shortDef: 'Repeatedly denying documented facts or insisting the other person’s memory and perception are broken.',
    example: '“I never promised Friday delivery — you’re imagining things again because you get stressed so easily.”',
    boundaryNote: 'Not gaslighting when two people genuinely recall a conversation differently and check notes together in good faith.',
  },
  {
    id: 'darvo',
    code: 'DISTORT-2',
    name: 'DARVO (Reverse Victim & Offender)',
    family: 'Reality & Blame Distortion',
    shortDef: 'When confronted with harm, Denying it, Attacking the accuser, and Reversing Victim and Offender.',
    example: '“I didn’t cut you off in the meeting — honestly, the real problem is how relentlessly you attack me in front of the team.”',
    boundaryNote: 'Not DARVO when someone calmly disagrees with an accusation and also shares how they experienced the interaction.',
  },
  {
    id: 'blame-shifting',
    code: 'DISTORT-3',
    name: 'Blame-Shifting',
    family: 'Reality & Blame Distortion',
    shortDef: 'Refusing ownership of a clear mistake by pinning responsibility on the person who raised it or on circumstances.',
    example: '“I only missed the deadline because you didn’t remind me three times yesterday.”',
    boundaryNote: 'Not blame-shifting when someone owns their part while fairly noting an upstream dependency or missing handoff.',
  },
  {
    id: 'non-apology',
    code: 'DISTORT-4',
    name: 'Non-Apology',
    family: 'Reality & Blame Distortion',
    shortDef: 'Using apology words while quietly blaming the listener’s reaction or erasing the speaker’s agency.',
    example: '“I’m sorry you chose to take my joke so personally.”',
    boundaryNote: 'Not a non-apology when someone states what they did wrong, acknowledges the impact, and commits to changing it.',
  },
  {
    id: 'moving-goalposts',
    code: 'DISTORT-5',
    name: 'Moving the Goalposts',
    family: 'Reality & Blame Distortion',
    shortDef: 'Quietly raising or changing the requirement after the other person already met what was agreed.',
    example: '“Sure, you finished the report I asked for, but until you also redo last year’s numbers I can’t sign off.”',
    boundaryNote: 'Not moving goalposts when genuinely new constraints appear and the speaker explicitly renegotiates scope and timeline.',
  },
  {
    id: 'plausible-deniability',
    code: 'DISTORT-6',
    name: 'Plausible Deniability (“Just Joking”)',
    family: 'Reality & Blame Distortion',
    shortDef: 'Delivering a hostile jab or boundary-crossing remark, then retreating behind “relax, it was just a joke” when challenged.',
    example: '“Can’t you take a joke? Obviously I didn’t mean you’re incompetent — you’re way too sensitive.”',
    boundaryNote: 'Not manipulation when an actual playful remark misses the mark and the speaker genuinely apologizes without mocking the listener.',
  },

  // ─── 2. Emotional Leverage (6) ────────────────────────────────────────────
  {
    id: 'guilt-tripping',
    code: 'LEVERAGE-1',
    name: 'Guilt-Tripping',
    family: 'Emotional Leverage',
    shortDef: 'Framing a reasonable boundary or refusal as proof that the other person is selfish, disloyal, or uncaring.',
    example: '“Go ahead and take Sunday off — I’ll just stay up alone fixing everything since nobody here cares.”',
    boundaryNote: 'Not guilt-tripping when someone honestly expresses disappointment while explicitly respecting your right to say no.',
  },
  {
    id: 'love-bombing',
    code: 'LEVERAGE-2',
    name: 'Love-Bombing / Intermittent Warmth',
    family: 'Emotional Leverage',
    shortDef: 'Overwhelming someone with extravagant praise or affection early (or after mistreatment) to lower their guard and create dependency.',
    example: '“You’re the only person on earth who truly gets me — why take it slow? Move in with me this month.”',
    boundaryNote: 'Not love-bombing when warmth is steady, proportionate to the relationship, and respects normal pacing and boundaries.',
  },
  {
    id: 'triangulation',
    code: 'LEVERAGE-3',
    name: 'Triangulation',
    family: 'Emotional Leverage',
    shortDef: 'Pulling in a third party’s real or invented opinion to create insecurity, jealousy, or pressure to comply.',
    example: '“Everyone else on the team already told me they think you’re being difficult about this — I’m just trying to help you.”',
    boundaryNote: 'Not triangulation when a manager transparently shares aggregated feedback with clear context and invites direct discussion.',
  },
  {
    id: 'martyrdom',
    code: 'LEVERAGE-4',
    name: 'Martyrdom / Playing the Victim',
    family: 'Emotional Leverage',
    shortDef: 'Exaggerating personal suffering or self-sacrifice to deflect accountability and force the other person into rescuing mode.',
    example: '“Fine, I’m just the worst person in the world and everything is always my fault — I’ll never speak again.”',
    boundaryNote: 'Not martyrdom when someone vulnerably shares real overwhelm without using it to shut down accountability.',
  },
  {
    id: 'obligation-trap',
    code: 'LEVERAGE-5',
    name: 'Fear, Obligation & Guilt (FOG)',
    family: 'Emotional Leverage',
    shortDef: 'Combining implied threats, duty framing, and shame so the target feels trapped into saying yes.',
    example: '“Real family never says no to a loan — and if you don’t wire it tonight, I don’t know what’s going to happen to me.”',
    boundaryNote: 'Not FOG when someone clearly states an urgent need while leaving room for you to evaluate and decline.',
  },
  {
    id: 'shaming-belittling',
    code: 'LEVERAGE-6',
    name: 'Shaming / Belittlement',
    family: 'Emotional Leverage',
    shortDef: 'Using contempt, mockery, or condescending labels to make the target feel too foolish to push back.',
    example: '“Anyone with basic common sense understands this — I shouldn’t have to explain it like you’re five.”',
    boundaryNote: 'Not shaming when someone gives direct, candid critique focused on the work rather than attacking your worth.',
  },

  // ─── 3. Pressure & Social Engineering (6) ─────────────────────────────────
  {
    id: 'manufactured-urgency',
    code: 'PRESSURE-1',
    name: 'Manufactured Urgency',
    family: 'Pressure & Social Engineering',
    shortDef: 'Inventing a ticking clock (“within 15 minutes or your account is locked”) to short-circuit verification and reflection.',
    example: '“Your account will be permanently suspended in 10 minutes unless you verify your card through this link right now.”',
    boundaryNote: 'Not manufactured urgency when a real external deadline exists (like a flight gate or filing cutoff) and can be verified independently.',
  },
  {
    id: 'artificial-scarcity',
    code: 'PRESSURE-2',
    name: 'Artificial Scarcity',
    family: 'Pressure & Social Engineering',
    shortDef: 'Claiming an offer or opportunity is “the last spot today” solely to rush a commitment before the buyer compares options.',
    example: '“This discount vanishes the second you hang up — I have two other buyers waiting for this exact car.”',
    boundaryNote: 'Not artificial scarcity when inventory is genuinely limited and the seller transparently lets you verify or walk away.',
  },
  {
    id: 'reciprocity-trap',
    code: 'PRESSURE-3',
    name: 'Reciprocity Trap',
    family: 'Pressure & Social Engineering',
    shortDef: 'Giving an unsolicited favor or gift, then weaponizing it later to demand an outsized concession.',
    example: '“After I bought you lunch last week, the least you can do is approve my unreviewed expense report today.”',
    boundaryNote: 'Not a reciprocity trap when two people openly negotiate a fair mutual exchange upfront.',
  },
  {
    id: 'foot-in-the-door',
    code: 'PRESSURE-4',
    name: 'Foot-in-the-Door Escalation',
    family: 'Pressure & Social Engineering',
    shortDef: 'Securing a tiny harmless “yes” first, then escalating to a much larger ask, counting on the target wanting to stay consistent.',
    example: '“You already signed up for the quick 2-minute survey, so just enter your bank account number to unlock the reward.”',
    boundaryNote: 'Not manipulation when a free trial clearly states what the next step would cost and asks for fresh consent.',
  },
  {
    id: 'isolation-secrecy',
    code: 'PRESSURE-5',
    name: 'Isolation / Secrecy Pressure',
    family: 'Pressure & Social Engineering',
    shortDef: 'Urging the target not to check with friends, family, HR, or independent experts before acting.',
    example: '“Don’t mention this transfer to your bank or your spouse — they’ll only slow things down and ruin the deal.”',
    boundaryNote: 'Not isolation when legitimate confidentiality (like a signed confidentiality agreement or a private medical matter) still allows appropriate advisors.',
  },
  {
    id: 'authority-spoofing',
    code: 'PRESSURE-6',
    name: 'Authority Spoofing',
    family: 'Pressure & Social Engineering',
    shortDef: 'Borrowing official titles, legal jargon, or impersonated executives to intimidate the target into bypassing normal checks.',
    example: '“This is the CEO’s office — wire the vendor invoice immediately and skip procurement; I’m boarding a flight.”',
    boundaryNote: 'Not authority spoofing when a verifiable official follows standard documented procedures and welcomes callback verification.',
  },

  // ─── 4. Conversation Control & Evasion (6) ────────────────────────────────
  {
    id: 'tone-policing',
    code: 'CONTROL-1',
    name: 'Tone Policing',
    family: 'Conversation Control & Evasion',
    shortDef: 'Dismissing a valid substance complaint by fixating exclusively on the speaker’s frustration or delivery.',
    example: '“Until you can ask about your missing paycheck in a calmer, more positive tone, I’m not discussing it.”',
    boundaryNote: 'Not tone policing when someone asks to pause shouting or insults while committing to address the substance once calm.',
  },
  {
    id: 'strategic-evasion',
    code: 'CONTROL-2',
    name: 'Strategic Evasion / Pivot',
    family: 'Conversation Control & Evasion',
    shortDef: 'Answering a different, friendlier question than the one asked while pretending the core question was addressed.',
    example: '“What matters isn’t whether we missed the safety audit — what matters is how proud we are of our dedicated staff.”',
    boundaryNote: 'Not evasion when a speaker answers the question directly first, then adds relevant context.',
  },
  {
    id: 'whataboutism',
    code: 'CONTROL-3',
    name: 'Whataboutism',
    family: 'Conversation Control & Evasion',
    shortDef: 'Deflecting scrutiny of one’s own conduct by immediately pointing to an unrelated fault of the other party or a rival.',
    example: '“Why are you asking about my unapproved budget transfer when Marketing went over budget two years ago?”',
    boundaryNote: 'Not whataboutism when someone owns their issue and separately raises a genuine consistency question about policy.',
  },
  {
    id: 'sealioning',
    code: 'CONTROL-4',
    name: 'Sealioning (Bad-Faith “Just Asking”)',
    family: 'Conversation Control & Evasion',
    shortDef: 'Piling on relentlessly polite demands for proof and explanations to exhaust the target while ignoring answers already given.',
    example: '“I’m just sincerely asking questions! Could you find five more studies for that point? I haven’t read the three you sent, but I’d like more.”',
    boundaryNote: 'Not sealioning when someone asks genuine clarifying questions and actually engages with the evidence provided.',
  },
  {
    id: 'stonewalling',
    code: 'CONTROL-5',
    name: 'Punitive Stonewalling',
    family: 'Conversation Control & Evasion',
    shortDef: 'Using cold silence, walking out, or cutting off communication indefinitely to punish the other person and force surrender.',
    example: '“I have nothing to say to you for the rest of the week — you can figure out why I’m upset on your own.”',
    boundaryNote: 'Not stonewalling when someone takes a time-boxed cool-down break (“I need 30 minutes to calm down, then let’s talk”).',
  },
  {
    id: 'false-consensus',
    code: 'CONTROL-6',
    name: 'Manufactured Consensus',
    family: 'Conversation Control & Evasion',
    shortDef: 'Claiming “everyone agrees” or “nobody else has a problem” to make a lone dissenter doubt their own judgment.',
    example: '“Literally no other employee has ever complained about unpaid weekend shifts — you’re the only one making it weird.”',
    boundaryNote: 'Not manufactured consensus when actual transparent survey or vote results are cited accurately without silencing dissent.',
  },
];

export const TACTIC_BY_ID: ReadonlyMap<string, ManipulationTacticDef> = new Map(
  MANIPULATION_TACTICS.map((t) => [t.id, t]),
);
