import { expect, test, type Page } from '@playwright/test';

const KEY_NAMES: Record<string, string> = { Ctrl: 'Control', '←': 'ArrowLeft', '→': 'ArrowRight', '↑': 'ArrowUp', '↓': 'ArrowDown' };

/** Reads the answer keycaps (present in the DOM even when blurred) and presses them. */
async function pressAnswer(page: Page) {
  for (const chord of await page.locator('.answer .chord').all()) {
    const labels = await chord.locator('kbd').allTextContents();
    await page.keyboard.press(labels.map((l) => KEY_NAMES[l] ?? (l.length === 1 ? l.toLowerCase() : l)).join('+'));
  }
}

const feedback = (page: Page) => page.getByRole('status');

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

test('latex: typing the source completes the exercise', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'LaTeX' }).click();
  for (let i = 1; i <= 2; i++) {
    await expect(page.locator('footer')).toContainText(`${i} / 20`);
    await page.keyboard.type(await page.locator('.answer .source').innerText());
    await expect(feedback(page)).toHaveText('✓ Correct');
  }
});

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
