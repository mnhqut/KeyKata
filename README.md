# KeyKata

A visual, keyboard-only trainer for keyboard skills: editor shortcuts, LaTeX, typing and more. Each exercise loops a demo of the expected input, replayed through a real simulator, and the user reproduces it. The full product spec and all design decisions are in [devDoc/ideas.md](devDoc/ideas.md) (§11).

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
│   ├── generator.ts       seeded PRNG, usefulness^α weighting, top-N pool, no back-to-back repeats, tiers
│   ├── exercise.ts        judges: KeysJudge (shortcuts, alternatives) and TextJudge (free typing, Backspace = error)
│   ├── stats.ts           per-item history, progressive reveal ladder, personal bests, session summary
│   ├── pack.ts            YAML content packs validated with Zod, pack hash
│   ├── settings.ts        demo speed, session length, export reminder (localStorage)
│   ├── storage.ts         IndexedDB (Dexie) append-only attempt log, JSON export/import, persistent storage
│   └── types.ts           SkillItem, SkillModule, Attempt
├── modules/
│   ├── index.ts           module and pack registry
│   ├── editor-text/       cursor, selection, deletion, clipboard, undo/redo, VS Code line commands (32 items)
│   └── latex/             KaTeX partial rendering, normalised matching (35 items)
├── ui/                    Keycaps (answer reference), Summary (end of session)
└── App.svelte             session and exercise loop: demo replay, reveal, input, feedback, attempt saving
e2e/                       Playwright tests driving the app with real key presses
devDoc/                    product spec and design decisions
```

## Adding a skill module

A module implements `SkillModule<S>` from `src/core/types.ts`:

- `answerKind`: `keys` for shortcuts (the answer is a KeySpec) or `text` for typed source (the answer is a string, and the module provides `matches`).
- `setupSchema`: a Zod schema for the item's starting state.
- `apply(state, input)`: a pure function. The same function drives the looping demo and the user's input, so the demo always shows real behaviour.
- `View`: a Svelte component that renders a state; `demo` tells it whether it is drawing the demo or the user's attempt.

Content goes in a YAML pack, registered in `src/modules/index.ts`.

## Not built yet

Typing module, statistics screen (uPlot), modes other than learning (review, blind, daily seed), Leitner weighting, usefulness slider and per-user overrides, mastery levels and streaks, command palette, Mac key variants, and the Tauri desktop wrapper. See §11 and §12 of [devDoc/ideas.md](devDoc/ideas.md).
