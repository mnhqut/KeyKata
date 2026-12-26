/** One nameable technique: a fallacy, a rhetorical device or a manipulation tactic. */
export interface Technique {
  id: string;
  name: string;
  group: string;
  code?: string;
  shortDef: string;
  example: string;
  /** When the name does not apply, or when the technique backfires. */
  note: string;
}

export interface TechniqueGroup {
  name: string;
  icon: string;
  color: string;
}

export interface Finding {
  technique: string;
  /** Verbatim part of the passage text. */
  span: string;
  /** The two explanation lines; TrainerConfig.labels.findingLines names them. */
  lines: [string, string];
}

/** spot: name every technique in the passage. judge: a two-way verdict on one named technique. */
export type Mode = 'spot' | 'judge';

/** Which of the two judge buttons (keys 1 and 2). */
export type Choice = 1 | 2;

export interface Passage {
  id: string;
  mode: Mode;
  setting: string;
  source: string;
  text: string;
  findings: Finding[];
  /** Spot passages without findings: why nothing is there. */
  cleanReason?: string;
  suspect?: string;
  answer?: Choice;
  verdictReason?: string;
  rewrite?: string;
}

export interface TrainerConfig {
  /** Prefix of both skill ids and part of the localStorage key: never rename. */
  id: string;
  /** Suffix of the judge skill id, e.g. "guard" in "fallacy-guard": never rename. */
  judgeTopic: string;
  /** Names under which the group and setting filters are stored in localStorage. */
  filterKeys: [groups: string, settings: string];
  techniques: readonly Technique[];
  groups: readonly TechniqueGroup[];
  settings: readonly { name: string; icon: string }[];
  passages: readonly Passage[];
  /** Pick weight of passages with two or more findings. Seeded challenges depend on it. */
  multiFindingWeight: number;
  /** Judge rounds: highlight the findings before the learner answers. */
  highlightInJudge?: boolean;
  /** Judge rounds: list the findings after the answer. */
  findingsInJudge?: boolean;
  labels: {
    modes: Record<Mode, { icon: string; title: string; hint: string }>;
    demoHint: string;
    groups: string;
    settings: string;
    /** Start screen, e.g. "30 core rhetorical devices across 7 families · 230 passages loaded." */
    summary: (passageCount: number) => string;
    source: (source: string) => string;
    cleanOption: string;
    cleanTitle: string;
    cleanFallback: string;
    findingLines: [string, string];
    note: string;
    rewrite?: string;
    /** Text before and after the technique name in the judge question. */
    judgeQuestion: [string, string];
    choices: (t: Technique) => [string, string];
    /** The choice that is good news: its explanation is green. */
    goodChoice: Choice;
    verdictTitle: (answer: Choice, t: Technique) => string;
    /** Shown under the verdict explanation. */
    verdictRule?: (t: Technique) => string;
    spotExact: (count: number) => string;
    spotClean: string;
    spotOverFlagged: string;
    judged: (answer: Choice, correct: boolean, t: Technique) => string;
  };
}
