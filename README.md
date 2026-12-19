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

## Not built yet

Vietnamese typing and the Telex trainer, a growing word pool for beginners (top-N widening with mastery), statistics screen (uPlot), modes other than learning (review, blind, daily seed), Leitner weighting, usefulness slider and per-user overrides, mastery levels and streaks, command palette, Mac key variants, and the Tauri desktop wrapper.
