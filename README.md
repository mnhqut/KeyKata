# KeyKata

A visual, keyboard-only trainer for keyboard skills: editor shortcuts, LaTeX, typing and more. Each exercise loops a demo of the expected input, replayed through a real simulator, and the user reproduces it.

## Run

```bash
npm install
npm run dev        # dev server
npm test           # unit tests (Vitest)
npm run test:e2e   # browser tests (Playwright; first run: npx playwright install chromium)
npm run check      # type check (svelte-check)
npm run build      # production build into dist/
```

In the app, `Tab` shows or hides the answer, `Ctrl+Alt+P` pauses, and `Enter` starts the next session from the summary screen. The app also pauses when the window loses focus.

## Layout

```text
src/
├── core/                  skill-agnostic engine
│   ├── keyspec.ts         KeySpec notation ("Ctrl+K Ctrl+S"), physical-key capture, AltGr handling, text capture
│   ├── generator.ts       seeded PRNG, usefulness^α × weakness weighting, template share, no back-to-back repeats, tiers
│   ├── exercise.ts        judges: KeysJudge (shortcuts, alternatives) and TextJudge (free typing, Backspace = error)
│   ├── stats.ts           per-item history, progressive reveal ladder, personal bests (per character for templates), summary
│   ├── pack.ts            YAML content packs validated with Zod, pack hash, template items
│   ├── template.ts        template items: {w} {W} {n} slots filled from the pack's own frequent words
│   ├── weakness.ts        per-bigram typing speed from the keystroke log; slow bigrams make items come up more
│   ├── settings.ts        demo speed, session length, export reminder (localStorage)
│   ├── storage.ts         IndexedDB (Dexie) append-only attempt log, JSON export/import, persistent storage
│   └── types.ts           SkillItem, SkillModule, Attempt
├── modules/
│   ├── index.ts           module and pack registry
│   ├── editor-text/       cursor, selection, deletion, clipboard, undo/redo, VS Code line commands (32 items)
│   ├── latex/             math mode: KaTeX partial rendering, normalised matching with synonyms (\le = \leq);
│   │                      formulas (≈310) and symbols (≈180) packs, generated from Math StackExchange posts
│   ├── latex-text/        document markup (sections, emphasis, lists, references) with a small HTML preview (42 items)
│   ├── lean/              Lean 4: Goal Morph (see a goal before and after, type the tactic; 65 items) and Say it in Lean
│   │                      (translate an English sentence into a statement; 300 items). Real Lean checks both packs offline
│   ├── maude/             Maude: Count the matches (50 items), Be the rewriter (53), Reach the state (34) and Find the
│   │                      matches (35). Real Maude computes the answers in the packs offline
│   ├── eventb/            Event-B: Name the PO (36 items), Write the goal (34), Break it (22), Fix the model (30), Say it in
│   │                      Event-B (81) and Glue it (15). Real Rodin generates and proves the obligations offline
│   ├── cocktail/          cocktails from memory: Build the Drink, One Swap Away and Family Template (194 drinks; recipes from
│   │                      the IBA official list and Wikipedia, CC BY-SA 4.0; photos from Wikimedia Commons, credited in the app)
│   └── typing/            errors block until fixed; English and French top 2000 words plus templates (generated
│                          from wordfreq, French glosses from Wiktionary) and a French accents pack balanced per character
├── ui/                    Keycaps (answer reference), Summary (end of session)
└── App.svelte             session and exercise loop: demo replay, reveal, input, feedback, attempt saving
e2e/                       Playwright tests driving the app with real key presses
```

## Adding a skill module

A module implements `SkillModule<S>` from `src/core/types.ts`:

- `answerKind`: `keys` for shortcuts (the answer is a KeySpec) or `text` for typed source (the answer is a string, and the module provides `matches`).
- `setupSchema`: a Zod schema for the item's starting state.
- `apply(state, input)`: a pure function. The same function drives the looping demo and the user's input, so the demo always shows real behaviour.
- `View`: a Svelte component that renders a state; `demo` tells it whether it is drawing the demo or the user's attempt.
- Optional for text modules: `prepare` (build the starting state from the answer), `isError` (default: Backspace counts as an error), `answerInView` (the view already shows the expected text, so there is no answer reference).

Content goes in a YAML pack. A skill in `src/modules/index.ts` pairs a module with one pack, so one module can back several skills (Typing EN, Typing FR, FR accents; LaTeX formulas and symbols).

A pack item has either `input` (fixed text) or, in text modules, `template` (text drawn when shown: `{w}` a frequent word of the pack, `{W}` the same capitalised, `{n}` a number). `templateShare` sets the share of picks that go to templates. `explain` is optional.

Text modules receive characters from key presses and, for dead keys and input methods, from a hidden focused textarea (`compositionend`).

## Rebuilding the Lean packs

The app never runs Lean. Two scripts run it offline and write the packs, so do not edit `goals.yaml` or `say.yaml` in `src/modules/lean/` by hand. Both scripts need [elan](https://github.com/leanprover/elan) (the Lean version manager) and Node 22.18 or later.

| Pack | Edit | Then run |
|---|---|---|
| Goal Morph | `scripts/lean/goals.src.yaml` | `node scripts/lean/build.mjs` |
| Say it in Lean | `scripts/lean/say.src.txt` | `node scripts/lean/build-say.mjs` |

The second script also needs a Lake project that has Mathlib; any existing one with a recent version works. Name its folder in `KEYKATA_MATHLIB`, either as an environment variable or in a `.env.local` file at the root of this repository:

```bash
KEYKATA_MATHLIB=/path/to/your/lean/project
```

To make one, follow [Using mathlib4 as a dependency](https://github.com/leanprover-community/mathlib4/wiki/Using-mathlib4-as-a-dependency). The packs were last built with Lean 4.37.

Lean checks that every answer is valid and that the accepted alternatives are equivalent to it. It cannot check that the English sentence says the same thing: `node scripts/lean/build-say.mjs --review pairs.md` also writes a checklist of all pairs for a person to read.

## Rebuilding the Maude packs

The app never runs Maude. A script runs it offline and writes the packs, so do not edit the YAML files in `src/modules/maude/` by hand. It needs [Maude](https://github.com/maude-lang/Maude) 3.5, either on your `PATH` or with its path in the `MAUDE` environment variable, and Node 22.18 or later.

```bash
node scripts/maude/build.mjs
```

You can follow the command with `reach`, `rewrite` or `match` to build only that part, and `--list` prints a summary. The sources are `reach.src.yaml`, `rewrite.src.yaml` and `match.src.yaml` in `scripts/maude/`, and the Maude modules they use are in `modules.maude` and `match.modules.maude`. Maude computes every answer, so nobody writes answers by hand. The hints still need a human reader, because Maude cannot check them.

## Rebuilding the Event-B packs

The app never runs Rodin. A script runs it offline and writes the packs, so do not edit the YAML files in `src/modules/eventb/` by hand. It needs `rossi`, `rodin-headless` and `eventb-animate` from the [Rossi project](https://github.com/eventb-rossi) on your `PATH`, and Node 22.18 or later.

```bash
node scripts/eventb/build.mjs
```

You can follow the command with `po`, `goal`, `break`, `fix`, `say` or `glue` to build only that part, and `--list` prints a summary. Each part has a source file, such as `fix.src.yaml`, in `scripts/eventb/`, and the models are in `scripts/eventb/models/`. Results from Rodin are cached in `node_modules/.cache/keykata-eventb/`, so only new or changed models take time.

The script refuses an item when its answer is wrong, when a listed alternative is not accepted, or when a listed mistake is. An obligation counts as false only if Rodin cannot prove it and a small counterexample exists. The app itself judges answers by trying them on small examples: a few elements per set and a short range of integers. A wrong answer that differs only on larger examples would therefore be accepted. The sentences and hints need a human reader.

## Not built yet

Vietnamese typing and the Telex trainer, a growing word pool for beginners (top-N widening with mastery), statistics screen (uPlot), modes other than learning (review, blind, daily seed), Leitner weighting, usefulness slider and per-user overrides, mastery levels and streaks, command palette, Mac key variants, and the Tauri desktop wrapper.
