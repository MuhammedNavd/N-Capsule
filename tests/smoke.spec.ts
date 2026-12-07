import { expect, test } from '@playwright/test';

const LEARN = '/#/n-capsule/learn/request-lifecycle/1';

test('lesson renders the diagram, brief and timeline', async ({ page }) => {
  await page.goto(LEARN);
  await expect(page.locator('.brief h2')).toHaveText('You press Enter');
  await expect(page.locator('.diagram .node')).toHaveCount(6);
  await expect(page.locator('.tl-item')).toHaveCount(10);
  await expect(page.locator('.timeline-head')).toContainText('Step 1 of 10');
});

test('course accordion keeps a single module open', async ({ page }) => {
  await page.goto(LEARN);
  const heads = page.locator('.module-head');
  await expect(heads.nth(0)).toHaveAttribute('aria-expanded', 'true');
  await expect(heads.nth(1)).toHaveAttribute('aria-expanded', 'false');

  await heads.nth(1).click();
  await expect(heads.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await expect(heads.nth(1)).toHaveAttribute('aria-expanded', 'true');

  await heads.nth(1).click();
  await expect(page.locator('.module-head[aria-expanded="true"]')).toHaveCount(0);
});

test('search palette traps focus, exposes the active option and restores focus', async ({ page }) => {
  await page.goto(LEARN);
  const search = page.getByRole('button', { name: 'Search lessons and concepts' });
  await search.focus();
  await page.keyboard.press('Control+k');

  const dialog = page.getByRole('dialog', { name: 'Search N-Capsule' });
  await expect(dialog).toBeVisible();
  const input = dialog.getByRole('textbox');
  await expect(input).toBeFocused();
  await input.fill('TLS');
  await expect(dialog.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');

  const activeId = await input.getAttribute('aria-activedescendant');
  expect(activeId).toBeTruthy();
  await expect(page.locator(`#${activeId}`)).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(search).toBeFocused();
});

test('explicit step clicks create history; Back returns to the first step', async ({ page }) => {
  await page.goto(LEARN);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.locator('.tl-item').nth(2).click();
  await expect(page.locator('.timeline-head')).toContainText('Step 3 of 10');

  await page.goBack();
  await expect(page.locator('.timeline-head')).toContainText('Step 1 of 10');
  await expect(page.locator('.brief h2')).toHaveText('You press Enter');
});

test('simulator is full-width at 1024 and shows the diagram first on phones', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto('/#/n-capsule/sim');
  const sim = page.locator('.sim');
  await expect(sim).toBeVisible();
  const box = await sim.boundingBox();
  const canvas = await page.locator('.sim-canvas').boundingBox();
  expect(box!.width).toBeGreaterThan(700);
  expect(canvas!.width).toBeGreaterThan(300);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const stage = await page.locator('.sim-right').boundingBox();
  const left = await page.locator('.sim-left').boundingBox();
  expect(stage!.y).toBeLessThan(left!.y);
});

test('mobile course drawer opens, lists lessons and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LEARN);
  await expect(page.locator('.sidebar')).toBeHidden();

  await page.getByRole('button', { name: 'Open course list' }).click();
  const sidebar = page.locator('.sidebar');
  await expect(sidebar).toBeVisible();
  await expect(sidebar.locator('.lesson-row').first()).toBeVisible();

  const steps = sidebar.locator('.step-list').first();
  await expect(steps).toBeVisible();
  await page.getByRole('button', { name: /Collapse steps for/ }).click();
  await expect(steps).toBeHidden();
  await page.getByRole('button', { name: /Expand steps for/ }).click();
  await expect(steps).toBeVisible();

  await page.getByRole('button', { name: 'Close course list' }).click();
  await expect(sidebar).toBeHidden();
});

test('compact mode at 1600x500 keeps a usable diagram without page scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 500 });
  await page.goto(LEARN);
  await expect(page.locator('.brief p')).toBeHidden();
  const canvas = await page.locator('.canvas-pane').boundingBox();
  expect(canvas!.height).toBeGreaterThan(150);
  const doc = await page.evaluate(() => [document.documentElement.scrollHeight, window.innerHeight]);
  expect(doc[0]).toBeLessThanOrEqual(doc[1] + 1);
});

test('tutor streams an answer and follows its step tool', async ({ page }) => {
  await page.route('**/api/tutor', async (route) => {
    const body =
      'data: {"type":"text","value":"DNS turns a name into an address."}\n\n' +
      'data: {"type":"tool","name":"goto_step","ok":true,"label":"Moved to How a Request Travels · TLS handshake","action":{"lessonId":"request-lifecycle","stepIndex":3}}\n\n' +
      'data: {"type":"done"}\n\n';
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'text/event-stream', 'x-tutor-remaining': '39' },
      body,
    });
  });

  await page.goto(LEARN);
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  await page.getByRole('textbox', { name: 'Your question' }).fill('What does DNS do?');
  await page.getByRole('button', { name: 'Send question' }).click();

  await expect(page.locator('.tutor-msg[data-role="assistant"]').last()).toContainText('DNS turns a name into an address.');
  await expect(page.locator('.tutor-msg[data-role="note"]')).toContainText('TLS handshake');
  await expect(page).toHaveURL(/request-lifecycle\/4/);
  await expect(page.locator('.tutor-foot')).toContainText('39 messages left today');

  await page.keyboard.press('Escape');
  await expect(page.locator('.tutor')).toHaveCount(0);
});
