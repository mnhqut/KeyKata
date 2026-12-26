import type { SkillGuideData } from '../ui/SkillGuide.svelte';

/** Concise, intuitive guides shown via the collapsible "How it works" button for each skill. */
export const SKILL_GUIDES: Readonly<Record<string, SkillGuideData>> = {
  'editor-text': {
    summary:
      'Build muscle memory for universal text-editor shortcuts (cursor navigation, word selection, line editing, clipboard, and undo/redo).',
    steps: [
      'Watch the looping demo at the top to see how the cursor or text changes.',
      'Reproduce the exact same transformation in the lower editor using keyboard shortcuts.',
      'Press Tab any time to reveal or hide the expected key combination.',
    ],
    howToUse:
      'Pure keyboard — no mouse needed. Mistakes flash briefly and tell you what your key did so you can adjust immediately.',
  },
  latex: {
    summary: 'Practice typing common mathematical LaTeX formulas until fractions, sums, integrals, and Greek letters are automatic.',
    steps: [
      'Read the rendered formula in the top box.',
      'Type the LaTeX source directly; your live KaTeX preview updates as you type.',
      'Equivalent synonyms (like \\to and \\rightarrow) are accepted automatically.',
    ],
    howToUse: 'Press Tab to peek at the LaTeX source. Adjust Demo speed in the top bar if you want a slower walkthrough.',
  },
  'latex-symbols': {
    summary: 'Rapid-fire recall for individual LaTeX math symbols (Greek letters, arrows, set theory, logic, and relations).',
    steps: [
      'Identify the symbol shown in the top stage.',
      'Type its backslash command (e.g. \\alpha, \\subseteq, \\forall).',
      'Missed symbols automatically reappear more often.',
    ],
    howToUse: 'Press Tab to toggle the answer key if you get stuck.',
  },
  'latex-text': {
    summary: 'Drill LaTeX document markup — headings, lists, emphasis, citations, and environments.',
    steps: [
      'Look at the formatted HTML preview in the top stage.',
      'Type the matching LaTeX document command in the lower stage.',
    ],
    howToUse: 'Press Tab to toggle the source hint.',
  },
  'lean-goals': {
    summary: 'Learn Lean 4 tactics by watching what they do to a goal, then typing the one that makes the same change.',
    steps: [
      'Compare the goal before and after in the top box; new hypotheses and changed goals are highlighted.',
      'Read the hint, then type the tactic that turns one goal into the other.',
      'Symbols are typed as in the Lean VS Code extension (\\to becomes →); ASCII spellings (->, <-, /\\, \\/) also work.',
    ],
    howToUse:
      'No Enter needed: the answer is accepted as soon as it is complete, and spaces do not matter. Press Tab to see the keys to press.',
    tips: ['\\to →', '\\< ⟨', '\\> ⟩', '\\<- ←', '\\and ∧', '\\or ∨', '\\not ¬'],
  },
  'lean-say': {
    summary: 'Translate short English sentences into Lean 4 statements, from "n is even" to the definition of a limit.',
    steps: [
      'Read the sentence and what is given: those names are already declared.',
      'Type the statement in Lean. If a theorem with a hole ▢ is shown, type only what goes in the hole.',
      'Style does not matter: your own names for bound variables, a > b or b < a, and the order of =, ∧, ∨, + and * are all accepted.',
    ],
    howToUse:
      'No Enter needed. If you see "Means the same", your statement is right, but the exercise practises other words. Press Tab to see the keys to press.',
    tips: ['\\all ∀', '\\ex ∃', '\\to →', '\\and ∧', '\\iff ↔', '\\in ∈', '\\| ∣ (divides)', '\\le ≤', '\\ne ≠', '\\N ℕ, \\R ℝ'],
  },
  'maude-count': {
    summary:
      'Maude is a language that computes by rewriting terms. Before it can rewrite, it matches: it finds which parts of a term each variable of a pattern can stand for. Count how many ways that works.',
    steps: [
      'Read the module: it declares the constants, the operators and the variables. The text in [brackets] after an operator says how terms built with it may be regrouped.',
      'assoc: brackets do not matter, so a b c can be split after a or after b. comm: order does not matter. id: e means e is an empty element, so a variable may also stand for nothing.',
      'The command match PATTERN <=? TERM . asks for every way to give the variables values so that the pattern equals the term.',
    ],
    howToUse:
      'Type the number of matches. No Enter needed. A wrong number clears itself and shows the matches, so you can count them and try again. Press Tab to see the answer.',
    tips: ['assoc: regroup', 'comm: reorder', 'id: e: a variable may be empty (e)'],
  },
  'maude-rewrite': {
    summary:
      'Do by hand what Maude does for red (reduce): apply equations to a term, from left to right, until none applies.',
    steps: [
      'An equation eq [name] : LEFT = RIGHT . says that any part of a term that looks like LEFT can be replaced by RIGHT. A variable stands for any term of its sort.',
      'Each step replaces one part of the term using one equation. The result is the term to which no equation applies.',
      'Depending on the exercise, you type every step, only the result, or the label of the equation Maude uses first.',
    ],
    howToUse:
      'No Enter needed: an answer is accepted as soon as it is complete. When you type steps, any valid step is accepted, not only the one Maude would take. Maude needs spaces around operators, and so does this exercise. Press Tab to see the answer.',
  },
  'maude-reach': {
    summary:
      'Play Maude’s search: apply rules to a starting term, one at a time, until you reach the state the command asks for.',
    steps: [
      'A module has two kinds of statements. Equations (eq) simplify a term and should always give the same result. Rules (rl) are choices: different rules can lead to different states.',
      'Each rule has a label in [brackets]. A rule applies when its left side can be found in the current term.',
      'The command search START ARROW GOAL . asks for a way from the start to the goal. =>! wants a final state, =>* any number of steps, =>+ at least one.',
    ],
    howToUse:
      'Type the label of the rule to apply. No Enter needed. Any route to the goal is accepted, and Backspace undoes a step. Press Tab to see one route.',
  },
  'maude-match': {
    summary:
      'Find every way a pattern matches a term in Maude, and write each one as values for the variables.',
    steps: [
      'Read the module to see the operators. assoc lets a term be regrouped, comm lets it be reordered, and id: e lets a variable stand for the empty element e.',
      'The command match PATTERN <=? TERM . asks for every assignment of the variables that makes the pattern equal to the term.',
      'Write one match as X <- a ; Y <- b c.',
    ],
    howToUse:
      'Type one match after another. Each is accepted as soon as it is complete, with no Enter. The order of the matches and of the variables is free. Maude needs spaces around operators, and so does this exercise. Press Tab to see the answer.',
    tips: ['<- gives a variable its value', '; separates variables'],
  },
  'eventb-po': {
    summary:
      'Event-B is a method for modelling a system as variables, invariants (what must always be true) and events (how the variables may change), and proving that the events respect the invariants.',
    steps: [
      'A proof obligation is one statement that Rodin, the Event-B tool, asks you to prove about a model. If one is false, the model is wrong.',
      'Its name reads event/label/KIND: enter/inv2/INV asks whether the event enter keeps the invariant inv2.',
      'INV: the event keeps the invariant. GRD: the concrete guard implies the abstract one. SIM: the concrete action does what the abstract one does.',
      'WD: the formula has a meaning. FIS: the action can always pick a value. THM: the theorem follows from what comes before it.',
    ],
    howToUse:
      'One obligation of the machine fails: type its name. No Enter needed. The name of an obligation that holds clears itself, so you can type the next one; Enter clears any other name. Press Tab to see the answer.',
  },
  'eventb-goal': {
    summary: 'For a proof obligation, write the statement that has to be proved: its goal.',
    steps: [
      'A proof obligation is one statement to prove about a model. Its name reads event/label/KIND.',
      'INV: the event keeps the invariant, so the goal is the invariant with every variable replaced by its new value.',
      'GRD: the goal is the abstract guard. SIM: the goal says the concrete action does what the abstract one does. WD: the goal says a formula has a meaning. FIS: the goal says the action can pick a value. THM: the goal is the theorem.',
    ],
    howToUse:
      'Type the goal as Rodin writes it: replace the variables by their new values and do not simplify, so n + 1 <= d is not n < d. The order around = + and & does not matter. It is accepted as soon as it is complete. Press Tab to see the answer.',
    tips: ['<= ≤', '>= ≥', '/= ≠', ': ∈', '<: ⊆', '& ∧', 'or ∨', '=> ⇒', 'not ¬', '! ∀', '# ∃', '|-> ↦', '\\/ ∪', '/\\ ∩'],
  },
  'eventb-break': {
    summary:
      'Find a run of the machine that ends in a state where an invariant is false: a counterexample to the claim that the invariant always holds.',
    steps: [
      'A machine has variables, invariants that should always be true, and events that change the variables.',
      'INITIALISATION gives the first values. An event can run when all its guards (after where) are true, and then its actions (after then) change the variables.',
      'An event with parameters (after any) can run with any values that satisfy its guards.',
    ],
    howToUse:
      'Type the name of an event to run it, with no Enter. Type the parameters of an event like lend(b1,m2). Backspace on an empty line undoes a step. Any run that breaks an invariant is accepted. Press Tab to see one.',
  },
  'eventb-fix': {
    summary: 'A guard or an invariant is missing from a model: write it so that every proof obligation holds.',
    steps: [
      'A guard says when an event may run. An invariant says what is always true.',
      'The list under the model names the obligations Rodin cannot prove while ▢ is empty. A name reads event/label/KIND.',
      'INV: the event keeps the invariant. GRD: the concrete guard implies the abstract one. SIM, WD, FIS and THM: the action agrees with the abstract one, the formula has a meaning, the action can pick a value, the theorem follows.',
    ],
    howToUse:
      'Type the condition that goes in ▢. Any guard that means the same is accepted; it must be neither too weak nor too strong. The note says which state shows what is wrong. Press Tab to see one answer.',
    tips: ['<= ≤', '>= ≥', '/= ≠', ': ∈', '<: ⊆', '& ∧', 'or ∨', '=> ⇒', 'not ¬', 'mix & with or only with parentheses'],
  },
  'eventb-say': {
    summary: 'Translate an English sentence into Event-B: a condition, a value or an action.',
    steps: [
      'Sets and relations are the vocabulary: x : S says x is in S, and r : S <-> T says r is a set of pairs from S to T.',
      'r[s] is what the elements of s are related to, r~ is the inverse, dom(r) and ran(r) are the two sides.',
      'An action changes a variable: x := e gives it the value of e.',
    ],
    howToUse:
      'Type the formula in ASCII; it is shown with symbols. Any formula with the same meaning is accepted, as soon as it is complete: it is tried on many small examples. Press Tab to see one answer.',
    tips: [
      ': ∈',
      '<: ⊆',
      '|-> ↦',
      '<-> relation',
      '+-> partial function',
      '--> total function',
      '<| domain restriction',
      '<<| domain subtraction',
      '<+ override',
      '\\/ ∪',
      '/\\ ∩',
      '\\ set difference',
      '! ∀',
      '# ∃',
      '& and or need parentheses when mixed',
    ],
  },
  'eventb-glue': {
    summary:
      'A refinement is a more detailed machine for the same system: write the invariant that ties its variables to those of the machine it refines.',
    steps: [
      'The first machine is abstract. The second refines it and may replace its variables with others.',
      'The glue invariant says how the old variables follow from the new ones. Without it, Rodin cannot prove that the new events do what the old ones did.',
      'An obligation name reads event/label/KIND: INV keeps an invariant, GRD says the concrete guard implies the abstract one, SIM says the concrete action does what the abstract one does.',
    ],
    howToUse:
      'Type the invariant that goes in ▢. Any invariant is accepted that holds at the start, is kept by every event and lets every obligation hold. The note says which state shows what is wrong. Press Tab to see one answer.',
    tips: ['<= ≤', '>= ≥', ': ∈', '<: ⊆', '& ∧', 'or ∨', '=> ⇒', 'mix & with or only with parentheses'],
  },
  'typing-en': {
    summary: 'Accuracy-first English typing trainer that weights words toward the letter pairs (bigrams) where you are slowest.',
    steps: [
      'Type the shown words continuously; wrong characters block until corrected.',
      'KeyKata tracks your per-bigram speed and serves words that target your bottlenecks.',
    ],
    howToUse: 'Just start typing — no Enter needed between words.',
  },
  'typing-fr': {
    summary: 'French word typing with full dead-key and IME support for accented characters.',
    steps: [
      'Type the French words shown using your native keyboard layout or dead keys.',
      'Errors block until fixed so accuracy builds cleanly.',
    ],
    howToUse: 'Supports dead keys (e.g. ^ + e → ê) and compose keys seamlessly.',
  },
  'typing-fr-accents': {
    summary: 'Focused drill on French accented words (é, è, ê, à, ç, ô, û, ï) to eliminate hesitation on diacritics.',
    steps: [
      'Type each accented word accurately; wrong characters block until fixed.',
    ],
    howToUse: 'Great warm-up before full French typing sessions.',
  },
  chords: {
    summary: 'Learn to spell and play musical chords on a QWERTY piano keyboard with live audio feedback.',
    steps: [
      'See the chord name and notes in the top demo.',
      'Play every tone of the chord on the QWERTY piano keys below.',
    ],
    howToUse: 'Keys A–L (and W/E/T/Y/U for sharps) act as a piano. Press Tab to reveal the notes.',
  },
  notes: {
    summary: 'Sight-reading trainer: read notes on the musical staff and play them on the QWERTY piano.',
    steps: [
      'Identify the pitch shown on the treble/bass staff.',
      'Press the corresponding piano key on your keyboard.',
    ],
    howToUse: 'Press Tab to reveal the note name.',
  },
  ear: {
    summary: 'Train your ear to recognize musical intervals, chord qualities, scales, and short melodies by sound.',
    steps: [
      'Listen to the audio clip (replay anytime).',
      'Type the interval, chord, or scale name and press Enter.',
    ],
    howToUse: 'Confused pairs (like M3 vs m3) are tracked and drilled more frequently.',
  },
  'linear-algebra': {
    summary:
      'Gaussian elimination solves linear systems and finds matrix rank by reducing any matrix to Row Echelon Form (REF) or Reduced Row Echelon Form (RREF) using three elementary row operations.',
    steps: [
      'Pick the leftmost non-zero column and swap a non-zero pivot into the current row.',
      'Use Row Replace (Rᵢ ← Rᵢ + k·Rⱼ) to turn entries below the pivot into 0.',
      'Move down-right to the next pivot and repeat until all entries below pivots are 0 (REF).',
      'For RREF: scale each pivot row so the pivot is 1, then eliminate entries above each pivot.',
    ],
    howToUse:
      'Choose matrix size, goal (REF or RREF), and Demo or Practice, then click Generate. The computer handles exact fraction arithmetic so you focus purely on choosing row operations. In Practice mode, click Done when you think the matrix is reduced.',
    tips: [
      'Swap: R1 ↔ R2 · Scale: R1 ← (1/2)R1 · Replace: R2 ← R2 - 3R1',
      'Demo mode plays the next optimal step once; click Replay or adjust Demo speed in the top bar.',
    ],
  },
  'linear-algebra-simplex': {
    summary:
      'The Simplex method maximizes a linear objective subject to linear inequalities by walking along vertices of the feasible polytope until no variable can improve the objective.',
    steps: [
      'Read the bottom objective row: pick a column with a negative coefficient as the entering variable (most negative by standard rule).',
      'Compute the positive ratio RHS / entry for each constraint row; the smallest non-negative ratio picks the leaving pivot row.',
      'Pivot on that cell (scale row so pivot = 1, eliminate the rest of the column to 0).',
      'Repeat until the objective row has no negative entries — the solution is now optimal.',
    ],
    howToUse:
      'Pick tableau size and Demo or Practice, then click Generate. Click any valid pivot cell (or type the pivot) and the computer updates the tableau with exact fractions. Click Optimal when no negative entries remain in the objective row.',
    tips: [
      'Entering column = negative entry in bottom objective row.',
      'Leaving row = smallest non-negative (RHS ÷ column entry) with column entry > 0.',
    ],
  },
  'graphs-dijkstra': {
    summary:
      'Dijkstra’s algorithm finds the shortest path from a start node to every other node in a weighted graph with non-negative edge weights.',
    steps: [
      'Start with distance 0 at the source node and ∞ at all other nodes.',
      'Pick the unvisited node with the smallest tentative distance and settle (finalize) it.',
      'Relax its outgoing edges: if dist(u) + weight(u,v) < dist(v), update dist(v).',
      'Repeat until all reachable nodes are settled.',
    ],
    howToUse:
      'Choose Demo or Practice and click Generate. In Practice mode, click the next unvisited node with the smallest distance to settle it (distances update automatically), then click Done when finished.',
    tips: [
      'Always settle the unvisited node with the MINIMUM current distance.',
      'Settled nodes turn green; the active frontier shows tentative distances.',
    ],
  },
  'graphs-mst': {
    summary:
      'Minimum Spanning Tree (MST) connects all vertices of an undirected weighted graph with the smallest possible total edge weight and zero cycles. Compare Prim’s and Kruskal’s greedy strategies side by side.',
    steps: [
      'Prim’s: grow one connected tree from the start node by repeatedly adding the cheapest edge crossing from visited → unvisited.',
      'Kruskal’s: sort all edges globally from lightest to heaviest, and add each edge if it does not form a cycle.',
      'Stop once you have chosen V − 1 edges (all V vertices connected).',
    ],
    howToUse:
      'Toggle Prim or Kruskal, pick Demo or Practice, and click Generate. Click edges directly on the graph to add them to your MST; invalid or cycle-forming choices are explained immediately.',
    tips: [
      'Prim = cheapest edge touching the current tree.',
      'Kruskal = cheapest remaining edge anywhere that connects two separate components.',
    ],
  },
  'trees-avl': {
    summary:
      'AVL trees are self-balancing binary search trees that keep every node’s height difference (balance factor = height(left) − height(right)) in {−1, 0, +1}, guaranteeing O(log n) search.',
    steps: [
      'Check balance factors from the bottom up to find the lowest unbalanced node (|bf| = 2).',
      'Identify the imbalance shape: LL (left-left), RR (right-right), LR (left-right), or RL (right-left).',
      'Apply a single rotation for LL (Rotate Right) or RR (Rotate Left).',
      'Apply a double rotation for LR (Left on child, then Right) or RL (Right on child, then Left).',
    ],
    howToUse:
      'Pick Demo or Practice and click Generate. Select a node on the tree and click Rotate Left or Rotate Right to restore balance. Unbalanced nodes are highlighted when needed.',
    tips: [
      'LL → Right rotation · RR → Left rotation',
      'LR → Left on left child, then Right · RL → Right on right child, then Left',
    ],
  },
  'trees-rb': {
    summary:
      'Red-Black trees maintain approximate balance using node colors (Red/Black) so the longest root-to-leaf path is at most twice the shortest, ensuring O(log n) operations with fewer rotations than AVL.',
    steps: [
      'Find a Red-Red violation (a Red node with a Red parent).',
      'Case 1 (Red uncle): recolor parent & uncle Black, and grandparent Red (root always stays Black).',
      'Case 2 (Black uncle, triangle shape): rotate parent to turn it into a straight line.',
      'Case 3 (Black uncle, straight line): rotate grandparent and swap colors of old parent and grandparent.',
    ],
    howToUse:
      'Pick Demo or Practice and click Generate. Click any node on the tree to Recolor, Rotate Left, or Rotate Right until all Red-Black invariants hold, then click Done.',
    tips: [
      'Invariants: Root is Black · No Red parent with Red child · Equal Black-height on every path.',
    ],
  },
  'cube-basics': {
    summary:
      'Learn the foundational 3×3 Rubik’s Cube moves and short beginner-method sequences on an interactive 3D cube.',
    steps: [
      'Watch Demo mode to see how each face turn affects the stickers.',
      'Reproduce the sequence using the move buttons or by typing standard notation (e.g. R U R\' U\').',
    ],
    howToUse:
      'Pick Demo or Practice and click Generate. Drag the 3D cube to inspect any angle, click face buttons or type notation, and toggle the 2D top-layer badge anytime.',
    tips: [
      'R/L/U/D/F/B = 90° clockwise looking at that face.',
      'Prime (\') = counter-clockwise · 2 = 180° half-turn.',
    ],
  },
  'cube-triggers': {
    summary:
      'Master the 3- and 4-move “triggers” (Sexy Move, Sledgehammer, Sune, Inverse Sexy) that make up almost every speedcubing algorithm.',
    steps: [
      'Instead of memorizing 12 individual letters, chunk algorithms into 2–3 muscle-memory triggers.',
      'Watch the chunked Demo playback and repeat until each trigger feels like one fluid motion.',
    ],
    howToUse: 'Type the trigger moves or use the on-screen buttons. Toggle Hint/Answer if you forget a chunk.',
    tips: [
      'Sexy Move: (R U R\' U\') · Sledgehammer: (R\' F R F\')',
    ],
  },
  'cube-f2l': {
    summary:
      'Intuitive F2L (First Two Layers) solves a bottom corner and its matching middle-layer edge together as one pair instead of layer by layer.',
    steps: [
      'Locate the target white-corner + middle-edge pair in the top layer.',
      'Pair them up (or separate them if stuck together) without breaking already-solved slots.',
      'Insert the joined pair cleanly into its front-right slot.',
    ],
    howToUse:
      'Use Demo mode to watch the intuitive pairing + insertion, then switch to Practice to solve the F2L pair yourself.',
  },
  'cube-pll': {
    summary:
      '2-Sided PLL Recognition trains you to identify which of the 21 Last-Layer permutations you have by looking only at the Front and Right faces — no cube rotations required.',
    steps: [
      'Scan the Front and Right top-row stickers for headlights (two matching corner stickers) and 2×1 or 3×1 blocks.',
      'Use the pattern of headlights + blocks + opposite colors to name the exact PLL case (e.g. T, Jb, Ua, Y).',
    ],
    howToUse:
      'Click Generate, inspect only the Front & Right sides (or toggle the 2D badge to learn), and type the PLL case code (like T, Ua, Jb) + Enter.',
  },
  'cuisine-match': {
    summary:
      'Learn the ingredient structure of 500 iconic dishes across 17 world cuisines through set-intersection recall.',
    steps: [
      'Read the 2–3 prompt ingredients shown at the top.',
      'Select ALL candidate dishes (1–3 of the 5) that contain every listed ingredient.',
      'Submit to see the dish photos and a green/red ingredient breakdown for every near-miss.',
    ],
    howToUse:
      'Press keys 1–5 to toggle dishes, Enter to submit, and Enter/Space for the next round. Use the Tags button to filter by any cuisines or styles (e.g. Italian + Pasta). Click 📋 on any dish to copy its name.',
  },
  'cuisine-impostor': {
    summary:
      'Sharpen culinary accuracy by spotting the 1–2 “impostor” ingredients that do NOT belong in a classic dish (like cream in Carbonara or coconut milk in Pad Thai).',
    steps: [
      'Read the target dish name and its cuisine tags.',
      'Flag the 1–2 ingredients out of 6 that do not belong in the traditional recipe.',
      'Submit to see the dish photo and its authentic ingredient list.',
    ],
    howToUse: 'Press keys 1–6 to toggle impostors, Enter to check, and Enter/Space for the next round.',
  },
  'cuisine-reveal': {
    summary:
      'Identify a world dish as its ingredients are revealed one by one, ordered from most common (generic) to most distinctive (signature).',
    steps: [
      'Watch clues drop in at the Demo speed (or press Space to reveal the next clue early).',
      'As soon as you recognize the dish, press 1–5 to lock in your answer.',
    ],
    howToUse: 'Press 1–5 to guess immediately, Space for the next clue, and R to replay the reveal.',
  },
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
  'fallacy-spot': {
    summary:
      'Train real-world critical thinking by spotting logical fallacies (often 2–3 in a single passage) — and recognizing when an argument is actually valid.',
    steps: [
      'Read the short passage carefully (work emails, ads, tweets, debates, news).',
      'Select ALL fallacies committed (1–6), or press 0 if the reasoning is sound.',
      'On reveal, every fallacious clause highlights inline in its category color with the Problem and how to Fix it.',
    ],
    howToUse:
      'Switch between Demo (animated span-by-span breakdown) and Practice (keys 1–6, 0 for valid, Enter to submit). Click the ? button on any fallacy name at any time for a quick definition and example.',
    tips: [
      'Not every passage is fallacious — press 0 when the reasoning is valid.',
      'Click ? next to any fallacy name to inspect its definition and “not a fallacy when” guard.',
    ],
  },
  'fallacy-guard': {
    summary:
      'Many valid arguments superficially resemble fallacies. Guard Check trains the “not a fallacy when” rules so you stop over-flagging sound reasoning.',
    steps: [
      'Read the passage and the suspect fallacy (with its category).',
      'Ask: does the reasoning actually fail, or does the legitimate guard condition hold?',
      'Press 1 (Fallacy) or 2 (Valid — guard holds) to see the exact rule explained.',
    ],
    howToUse:
      'Press 1 or 2 (or click), then Enter/Space for the next round. Click ? next to the fallacy name if you need a quick refresher on its definition.',
    tips: [
      'Example guard: questioning a witness’s conflict of interest is NOT Ad Hominem.',
      'Example guard: citing relevant field consensus is NOT Bandwagon.',
    ],
  },
  'rhetoric-spot': {
    summary:
      'Recognize 30 high-signal rhetorical devices (Anaphora, Tricolon, Antithesis, Chiasmus, Concession + Rebuttal, Reframing, Prolepsis, Callback, and more) in speeches, essays, and work memos.',
    steps: [
      'Read the passage and look for deliberate craft doing a job (rhythm, contrast, framing, ethos, or closure).',
      'Select ALL rhetorical devices present (keys 1–6), or press 0 if it is plain expository prose.',
      'On reveal, each span highlights inline in its family color with its Job and Why it works.',
    ],
    howToUse:
      'Toggle Demo (step-by-step span highlights, R to replay) or Practice (1–6, 0 for plain prose, Enter to check). Click ? next to any device name for an instant definition, example, and misfire warning.',
    tips: [
      'Ordinary sentences are not devices — press 0 when the prose is purely expository.',
      'Use 🏆 Challenge in the header to run a seeded classroom round.',
      'Attribution: Cicero’s Philippics (Public Domain, Project Gutenberg #11080), UK Parliament Hansard (Open Parliament Licence v3.0), classic public-domain speeches, and original curated passages.',
    ],
  },
  'rhetoric-grade': {
    summary:
      'Rhetoric earns its place only when it serves the argument. Train your ear to distinguish an Effective device from an Overused or Misfiring one.',
    steps: [
      'Read the passage with the highlighted rhetorical device and its family badge.',
      'Ask: does the device clarify, prove, or move the reader — or is it padded, mixed, or easily refuted?',
      'Press 1 (Effective) or 2 (Overused / Misfire) to see the critique and a sharpened rewrite when it fails.',
    ],
    howToUse: 'Press 1 or 2 (or click), then Enter/Space for the next round. Click ? next to the device name anytime.',
    tips: [
      'Padded tricolon (“fast, quick, and rapid”) = Misfire.',
      'Rhetorical question with an easy opposing answer = Misfire.',
      'Attribution: original curated passages informed by /rhetoric-detector and contemporary essay craft.',
    ],
  },
  'manipulation-spot': {
    summary:
      'Recognize 24 high-signal manipulation & bad-faith tactics across 4 families (Reality & Blame Distortion, Emotional Leverage, Pressure & Social Engineering, Conversation Control & Evasion) — plus direct, healthy communication.',
    steps: [
      'Read the short message, dialogue, or pitch carefully.',
      'Select ALL manipulation tactics used (keys 1–6), or press 0 if the communication is direct and healthy.',
      'On reveal, each manipulative span highlights in its family color with How it works and a Grounded response.',
    ],
    howToUse:
      'Toggle Demo (animated span-by-span breakdown, R to replay) or Practice (1–6, 0 for healthy, Enter to check). Click ? next to any tactic name for an instant definition, example, and “not manipulation when” boundary note.',
    tips: [
      'Not every firm or uncomfortable message is manipulation — press 0 when the communication is direct and respectful.',
      'Filter by Context (Personal, Work, Scam, Sales, Politics, Online) or Family to drill specific situations.',
      'Attribution: Les Liaisons Dangereuses (Public Domain, PG #69891), US FTC Consumer Advice (Public Domain), UK Parliament Hansard (OPL v3.0), and original dialogues informed by MentalManip (ACL).',
    ],
  },
  'manipulation-boundary': {
    summary:
      'Avoid over-pathologizing ordinary conflict. Train the line between genuine manipulation (gaslighting, stonewalling, guilt-tripping, tone policing) and healthy boundaries or honest pushback.',
    steps: [
      'Read the passage and the suspect tactic (with its family badge).',
      'Ask: is the speaker steering emotions or reality in bad faith, or setting an honest, respectful boundary?',
      'Press 1 (Manipulation) or 2 (Healthy Boundary / Honest Pushback) to see the explanation and a healthy alternative when manipulative.',
    ],
    howToUse: 'Press 1 or 2 (or click), then Enter/Space for the next round. Click ? next to any tactic name anytime.',
    tips: [
      'Taking a time-boxed break (“I need 30 minutes, then let’s talk”) is a healthy boundary, NOT stonewalling.',
      'Sharing genuine disappointment while respecting your “no” is honesty, NOT guilt-tripping.',
      'Attribution: original modern vignettes and US FTC Consumer Advice (Public Domain) patterns.',
    ],
  },
};
