import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const KEY_NAMES: Record<string, string> = { Ctrl: 'Control', '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown' };

/** Reads the answer keycaps (present in the DOM even when blurred) and presses them. */
async function pressAnswer(page: Page) {
  for (const chord of await page.locator('.answer .chord').all()) {
    const labels = await chord.locator('kbd').allTextContents();
    await page.keyboard.press(labels.map((l) => KEY_NAMES[l] ?? (l.length === 1 ? l.toLowerCase() : l)).join('+'));
  }
}

const feedback = (page: Page) => page.getByRole('status');

/** Selects a skill through the hierarchical top navigation menu. */
async function selectSkill(page: Page, ...path: string[]) {
  const nav = page.getByRole('navigation', { name: 'Skills' });
  if (path.length === 1) {
    await nav.getByRole('button', { name: path[0], exact: true }).click();
    return;
  }
  await nav.getByRole('button', { name: new RegExp(`^${path[0]}`) }).click();
  await nav.getByRole('menuitem', { name: path.at(-1)!, exact: true }).click();
}

test('editor shortcuts: correct answers advance, a wrong key explains itself', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText('1 / 20');
  await page.keyboard.press('F2');
  await expect(feedback(page)).toHaveText('✗ You pressed F2 — no effect');

  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await expect(feedback(page)).toHaveText('');
    await pressAnswer(page);
    await expect(feedback(page)).toHaveText(/✓/);
  }
});

for (const [name, leaf] of [
  ['LaTeX formulas', 'Formulas'],
  ['LaTeX symbols', 'Symbols'],
  ['LaTeX text', 'Text'],
]) {
  test(`${name}: typing the source completes the exercise`, async ({ page }) => {
    await page.goto('/');
    await selectSkill(page, 'LaTeX', leaf);
    for (let i = 1; i <= 2; i++) {
      await expect(page.locator('footer')).toContainText(`${i} / 20`);
      await expect(feedback(page)).toHaveText('');
      await page.keyboard.type(await page.locator('.answer .source').innerText());
      await expect(feedback(page)).toHaveText('✓ Correct');
    }
  });
}

for (const leaf of ['Goal Morph', 'Say it in Lean']) {
  test(`Lean ${leaf}: typing the answer completes the exercise`, async ({ page }) => {
    await page.goto('/');
    await selectSkill(page, 'Lean', leaf);
    for (let i = 1; i <= 2; i++) {
      await expect(page.locator('footer')).toContainText(`${i} / 20`);
      await expect(feedback(page)).toHaveText('');
      await page.keyboard.type(await page.locator('.answer .source').innerText());
      await expect(feedback(page)).toHaveText('✓ Correct');
    }
  });
}

for (const leaf of ['Count the matches', 'Be the rewriter', 'Reach the state', 'Find the matches']) {
  test(`Maude ${leaf}: typing the answer completes the exercise`, async ({ page }) => {
    await page.goto('/');
    await selectSkill(page, 'Maude', leaf);
    for (let i = 1; i <= 2; i++) {
      await expect(page.locator('footer')).toContainText(`${i} / 20`);
      await expect(feedback(page)).toHaveText('');
      await page.keyboard.type(await page.locator('.answer .source').innerText());
      await expect(feedback(page)).toHaveText('✓ Correct');
    }
  });
}

for (const leaf of ['Name the PO', 'Write the goal', 'Break it', 'Fix the model', 'Say it in Event-B', 'Glue it']) {
  test(`Event-B ${leaf}: typing the answer completes the exercise`, async ({ page }) => {
    await page.goto('/');
    await selectSkill(page, 'Event-B', leaf);
    for (let i = 1; i <= 2; i++) {
      await expect(page.locator('footer')).toContainText(`${i} / 20`);
      await expect(feedback(page)).toHaveText('');
      await page.keyboard.type(await page.locator('.answer .source').innerText());
      await expect(feedback(page)).toHaveText('✓ Correct');
    }
  });
}

test('pause chord and session summary', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText('1 / 20');
  await page.keyboard.press('Control+Alt+p');
  await expect(page.locator('footer')).toContainText('Paused');
  await page.keyboard.press('Control+Alt+p');

  await page.getByRole('button', { name: '20 items' }).click();
  await page.getByRole('button', { name: '50 items' }).click();
  await page.getByRole('button', { name: 'Endless' }).click();
  await expect(page.getByRole('button', { name: '10 items' })).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await expect(feedback(page)).toHaveText('');
    await pressAnswer(page);
    await expect(feedback(page)).toHaveText(/✓/);
  }
  await expect(page.getByRole('heading', { name: 'Session done' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('footer')).toContainText('1 / 10');
});

test('typing EN: a wrong character blocks until fixed', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Typing', 'English');
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await expect(feedback(page)).toHaveText('');
    const target = await page.locator('.stage.you .words').innerText();
    await page.keyboard.type('#');
    await expect(page.locator('.stage.you .typo')).toHaveText('✗ typed #');
    await page.keyboard.type(target);
    await expect(feedback(page)).toHaveText('✓ Correct');
  }
});

test('typing FR: composed characters (dead keys, input methods) are accepted', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Typing', 'French', 'Words');
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await expect(feedback(page)).toHaveText('');
    const target = await page.locator('.stage.you .words').innerText();
    // A dead-key sequence such as ^ then e ends in one compositionend carrying "ê".
    await page.locator('.ime-sink').evaluate((sink, text) => {
      for (const ch of text) sink.dispatchEvent(new CompositionEvent('compositionend', { data: ch, bubbles: true }));
    }, target);
    await expect(feedback(page)).toHaveText('✓ Correct');
  }
  await expect(page.locator('footer')).toContainText('4 / 20');
  await expect(feedback(page)).toHaveText('');
  // Accented text inserted without composition (Playwright sends non-US characters this way).
  await page.keyboard.type(await page.locator('.stage.you .words').innerText());
  await expect(feedback(page)).toHaveText('✓ Correct');
});

test('chords: playing every tone on the QWERTY piano completes, a wrong key is marked', async ({ page }) => {
  const { midiPc, parseNote, PIANO_KEYS, pitchClass } = await import('../src/modules/theory/music');
  const codeOfPc = (pc: number) => PIANO_KEYS.find((k) => midiPc(k.midi) === pc)!.code;
  await page.goto('/');
  await selectSkill(page, 'Music', 'Chords');
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await expect(feedback(page)).toHaveText('');
    const pcs = (await page.locator('.answer .source').innerText()).split(' ').map((n) => pitchClass(parseNote(n)));
    const wrongPc = [...Array(12).keys()].find((pc) => !pcs.includes(pc))!;
    await page.keyboard.press(codeOfPc(wrongPc));
    await expect(page.locator('.stage.you .typo')).toContainText('is not in');
    for (const pc of pcs) await page.keyboard.press(codeOfPc(pc));
    await expect(feedback(page)).toHaveText('✓ Correct');
  }
});

test('note reading: the staff note played on the piano completes, a wrong key is marked', async ({ page }) => {
  const { midiPc, parseNote, PIANO_KEYS, pitchClass } = await import('../src/modules/theory/music');
  const codeOfPc = (pc: number) => PIANO_KEYS.find((k) => midiPc(k.midi) === pc)!.code;
  await page.goto('/');
  await selectSkill(page, 'Music', 'Notes');
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await expect(feedback(page)).toHaveText('');
    const pc = pitchClass(parseNote((await page.locator('.answer .source').innerText()).replace(/\d$/, '')));
    await page.keyboard.press(codeOfPc((pc + 1) % 12));
    await expect(page.locator('.stage.you .typo')).toContainText('is not the note shown');
    await page.keyboard.press(codeOfPc(pc));
    await expect(feedback(page)).toHaveText('✓ Correct');
  }
});

test('ear training: wrong Enter guess is flagged and typing the answer completes', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Music', 'Ear');
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await expect(feedback(page)).toHaveText('');
    const answer = await page.locator('.answer .source').innerText();
    await page.keyboard.type('zzz');
    await page.keyboard.press('Enter');
    await expect(page.locator('.stage.you .typo')).toContainText('zzz');
    await page.keyboard.type(answer);
    await expect(feedback(page)).toHaveText('✓ Correct');
  }
});

test('hierarchical nav, Ctrl+Alt+M palette, and Linear Algebra sub-topics', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Linear Algebra', 'Simplex');
  await expect(page.locator('.breadcrumb')).toContainText('Linear Algebra');
  await expect(page.locator('.breadcrumb')).toContainText('Simplex');

  // Open quick-switcher via Ctrl+Alt+M and jump to Typing / French / Accents.
  await page.keyboard.press('Control+Alt+m');
  const input = page.getByPlaceholder(/Jump to skill/);
  await expect(input).toBeVisible();
  await input.fill('accents');
  await input.press('Enter');
  await expect(page.locator('.breadcrumb')).toContainText('Accents');
});

test('cuisine: Find the Dishes keyboard flow, tag filter, and photo reveal', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Cuisine', 'Find the Dishes');
  await expect(page.locator('.breadcrumb')).toContainText('Cuisine');
  await expect(page.locator('.breadcrumb')).toContainText('Find the Dishes');

  // Toggle tag filter drawer and filter by Italian (35 dishes).
  await page.getByRole('button', { name: /Tags: All/ }).click();
  await page.getByRole('button', { name: 'Italian', exact: true }).click();
  await expect(page.getByRole('button', { name: /Tags: 1 \(35\/500\)/ })).toBeVisible();

  // Generate a round, select option 1 via keyboard, and submit with Enter.
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.option-card')).toHaveCount(5);
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.reveal-gallery .photo-card').first()).toBeVisible();
});

const cocktailYaml = (file: string) => parse(readFileSync(new URL(`../src/modules/cocktail/${file}`, import.meta.url), 'utf8'));

test('cocktails: Build the Drink answered by keyboard only', async ({ page }) => {
  const { cocktails } = cocktailYaml('cocktails.yaml') as {
    cocktails: { name: string; ingredients: { name: string; optional?: boolean }[] }[];
  };
  await page.goto('/');
  await selectSkill(page, 'Cocktails', 'Build the Drink');
  await expect(page.getByRole('button', { name: 'Tags: All (194/194)' })).toBeVisible();

  await page.getByRole('button', { name: 'Generate' }).click();
  const input = page.locator('.answer-input');
  await expect(input).toBeFocused();
  const name = (await page.locator('.drink-title').innerText()).trim();
  const drink = cocktails.find((d) => d.name === name);
  if (!drink) throw new Error(`No recipe for ${name}`);
  for (const ingredient of drink.ingredients.filter((i) => !i.optional)) {
    await page.keyboard.type(ingredient.name);
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('');
  }
  await page.keyboard.press('Enter');
  await expect(page.locator('.banner.ok')).toBeVisible();
  await expect(page.locator('.reveal-gallery .photo-card').first()).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(page.locator('.banner.ok')).toBeHidden();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
});

test('cocktails: a wrong One Swap Away answer shows both drinks, and Family Sort takes number keys', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Cocktails', 'One Swap Away');
  await page.getByRole('button', { name: 'Generate' }).click();
  const input = page.locator('.answer-input');
  const wrong = page.locator('.banner.wrong');
  await expect(input).toBeFocused();

  // The round asks for a drink or for ingredients. Neither answer below is in any swap, so both are always wrong,
  // and each one finds no suggestion in the other kind of round.
  for (let i = 0; i < 6 && !(await wrong.isVisible()); i++) {
    await input.fill('Bloody Mary');
    await input.press('Enter');
    if (await wrong.isVisible()) break;
    await input.fill('tomato juice');
    await input.press('Enter');
  }
  await expect(wrong).toBeVisible();
  await expect(page.locator('.reveal-gallery .photo-card')).toHaveCount(2);

  await selectSkill(page, 'Cocktails', 'Family Template');
  await page.getByRole('button', { name: 'Sort', exact: true }).click();
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.option-card')).toHaveCount(5);
  await page.keyboard.press('1');
  await expect(page.locator('.banner')).toBeVisible();
});

test('fallacies: Spot the Fallacies and Guard Check keyboard flows', async ({ page }) => {
  await page.goto('/');
  await selectSkill(page, 'Fallacies', 'Spot the Fallacies');
  await expect(page.locator('.breadcrumb')).toContainText('Fallacies');
  await expect(page.locator('.breadcrumb')).toContainText('Spot the Fallacies');

  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.passage-text')).toBeVisible();
  await expect(page.locator('.options-grid .option-card')).toHaveCount(6);
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.banner')).toBeVisible();

  await selectSkill(page, 'Fallacies', 'Guard Check');
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.judge-prompt')).toBeVisible();
  await page.keyboard.press('1');
  await expect(page.locator('.judge-explain')).toBeVisible();
});

test('shareable #skill URL, Home Hub, How it works guide, and light/dark theme toggle', async ({ page }) => {
  await page.goto('/#skill=graphs-dijkstra');
  await expect(page.locator('.breadcrumb')).toContainText('Dijkstra');

  // Toggle "How it works" guide
  await page.getByRole('button', { name: /How it works/ }).click();
  await expect(page.getByRole('complementary', { name: /Guide for Dijkstra/ })).toBeVisible();

  // Toggle light theme
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  // Open Home Hub via KeyKata logo and jump to Cuisine
  await page.getByRole('button', { name: 'KeyKata', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to KeyKata' })).toBeVisible();
  await page.locator('.hub .skill-row', { hasText: 'Find the Dishes' }).click();
  await expect(page.locator('.breadcrumb')).toContainText('Find the Dishes');
  await expect(page).toHaveURL(/#skill=cuisine-match$/);
});

test('classroom challenge: seeded URL, QR modal, and Wordle-style scorecard', async ({ page }) => {
  await page.goto('/#skill=fallacy-guard&seed=42424&n=2&mode=practice');
  await expect(page.locator('.chal-badge')).toContainText('Challenge #42424');

  // Complete 2 seeded rounds
  await page.getByRole('button', { name: 'Generate' }).click();
  await page.keyboard.press('1');
  await page.getByRole('button', { name: /Next Round/ }).first().click();
  await page.keyboard.press('2');

  // Scorecard appears with Wordle-style summary
  await expect(page.locator('.score-preview')).toContainText('KeyKata 🏆 Guard Check #42424');
  await expect(page.getByRole('button', { name: /Copy Result/ })).toBeVisible();

  // Open Classroom Challenge QR modal from header
  await page.getByRole('button', { name: /Challenge/ }).click();
  await expect(page.getByRole('dialog', { name: 'Classroom Challenge' })).toBeVisible();
  await expect(page.getByRole('img', { name: /QR code/ })).toBeVisible();
});

test('rhetoric: Spot the Devices, 1-click definition, and Effective vs. Misfire', async ({ page }) => {
  await page.goto('/#skill=rhetoric-spot');
  await expect(page.locator('.breadcrumb')).toContainText('Rhetoric');
  await expect(page.locator('.breadcrumb')).toContainText('Spot the Devices');

  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.passage-text')).toBeVisible();
  await expect(page.locator('.options-grid .option-card')).toHaveCount(6);

  // Click ? button on first option to inspect 1-click definition
  await page.locator('.btn-def').first().click();
  await expect(page.locator('.def-card')).toBeVisible();

  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.banner')).toBeVisible();

  await selectSkill(page, 'Rhetoric', 'Effective vs. Misfire');
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.judge-prompt')).toBeVisible();
  await page.keyboard.press('1');
  await expect(page.locator('.judge-explain')).toBeVisible();
});

test('manipulation: Spot the Tactics, 1-click definition, and Manipulation vs. Boundary', async ({ page }) => {
  await page.goto('/#skill=manipulation-spot');
  await expect(page.locator('.breadcrumb')).toContainText('Manipulation');
  await expect(page.locator('.breadcrumb')).toContainText('Spot the Tactics');

  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.passage-text')).toBeVisible();
  await expect(page.locator('.options-grid .option-card')).toHaveCount(6);

  // Click ? button on first option to inspect 1-click definition & boundary note
  await page.locator('.btn-def').first().click();
  await expect(page.locator('.def-card')).toBeVisible();

  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.banner')).toBeVisible();

  await selectSkill(page, 'Manipulation', 'Manipulation vs. Boundary');
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('.judge-prompt')).toBeVisible();
  await page.keyboard.press('1');
  await expect(page.locator('.judge-explain')).toBeVisible();
});

test('attempt log from the previous database version is upgraded and counted on the Home Hub', async ({ page }) => {
  await page.route('**/blank', (route) => route.fulfill({ contentType: 'text/html', body: '' }));
  await page.goto('/blank');
  await page.evaluate(async () => {
    // Dexie stores version 2 as native version 20.
    const open = indexedDB.open('keykata', 20);
    open.onupgradeneeded = () => {
      const store = open.result.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
      for (const index of ['itemId', 'module', 'sessionId', 'tDone']) store.createIndex(index, index);
      const row = { itemId: 'x', sessionId: 's', tDone: 1, errors: 0, keystrokes: [] };
      store.add({ ...row, module: 'cuisine-match' });
      store.add({ ...row, module: 'cuisine-match' });
      store.add({ ...row, module: 'cuisine-match', errors: 2 });
      store.add(row); // no module: counts as editor-text
    };
    await new Promise((resolve) => (open.onsuccess = resolve));
    open.result.close();
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'KeyKata', exact: true }).click();
  const hub = page.locator('.hub');
  await expect(hub.locator('.skill-row', { hasText: 'Find the Dishes' }).locator('.stat-pill')).toHaveText('3 · 67%');
  await expect(hub.locator('.skill-row', { hasText: 'Text editing' }).locator('.stat-pill')).toHaveText('1 · 100%');
  await expect(hub.locator('.hub-total')).toHaveText('Lifetime: 4 completed items');
});
