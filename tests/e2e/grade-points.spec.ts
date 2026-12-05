import { expect, test } from '@playwright/test';

test('0–15 grade points can be the default for new blocks and survive reload', async ({ page }) => {
  await page.goto('/');
  await page.locator('.a4-edit-document').click();
  await page.locator('.scale-default-wrap summary').click();
  const defaultScale = page.locator('#default-scale');
  await expect(defaultScale.locator('option[value="notenpunkte_15"]'))
    .toHaveText('Notenpunkte (0–15)');
  await defaultScale.selectOption('notenpunkte_15');
  await page.locator('#sheet-inspector-close').click();

  await page.locator('.a4-add-block').click();
  const picker = page.locator('dialog.a4-block-dialog:visible');
  await picker.getByRole('button', { name: '+ Bewertungsbereich' }).click();
  await picker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  await picker.locator('.a4-block-item').filter({ hasText: 'Rechtzeitige Abgabe' })
    .getByRole('checkbox').check();
  await picker.locator('.a4-block-done').click();
  const matrix = page.locator('.a4-grade-points');
  await expect(matrix.locator('thead .a4-scale-option-head'))
    .toHaveText(Array.from({ length: 16 }, (_, index) => String(index)));

  await page.reload();
  await expect(page.locator('.a4-grade-points thead .a4-scale-option-head'))
    .toHaveText(Array.from({ length: 16 }, (_, index) => String(index)));
  await page.locator('.a4-edit-document').click();
  await page.locator('.scale-default-wrap summary').click();
  await expect(page.locator('#default-scale')).toHaveValue('notenpunkte_15');
});
