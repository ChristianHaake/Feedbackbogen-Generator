import fs from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

async function picker(page: Page, title: string, product = false) {
  await page.locator('.a4-add-block').click();
  const dialog = page.locator('dialog.a4-block-dialog:visible');
  await dialog.getByRole('button', { name: product ? '+ Produkt' : '+ Bewertungsbereich', exact: true }).click();
  await dialog.getByRole('button', { name: title, exact: true }).click();
  return dialog;
}
async function add(page: Page, title: string, product = false) {
  const dialog = await picker(page, title, product);
  await dialog.locator('.a4-block-item input').first().check();
  await dialog.getByRole('button', { name: 'Fertig', exact: true }).click();
}
async function saved(page: Page) {
  await expect(page.locator('#persistence-status')).toHaveAttribute('data-state', 'saved');
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('audit-initialized')) return;
    localStorage.clear();
    localStorage.setItem('bbk:lang', 'de');
    sessionStorage.setItem('audit-initialized', '1');
  });
  await page.goto('/');
});

test('Produktentfernung bleibt nach Reload und echtem JSON-Rückimport gültig', async ({ page }) => {
  await add(page, 'Allgemein');
  await add(page, 'Podcast', true);
  await page.locator('.a4-cat-section').filter({ has: page.locator('.a4-cat-heading', { hasText: 'Podcast' }) }).locator('.a4-edit-block').click();
  await page.locator('#sheet-inspector input[id^="inspector-title-input-"]').fill('Mein Podcast');
  await page.locator('#sheet-inspector input[id^="inspector-title-input-"]').press('Enter');
  await page.locator('#sheet-inspector input[id^="inspector-weight-"]').fill('40');
  await page.locator('#sheet-inspector input[id^="inspector-weight-"]').press('Tab');
  await page.getByRole('button', { name: 'Block entfernen', exact: true }).click();
  await saved(page);
  await page.reload();
  await expect(page.locator('.recovery-notice')).toHaveCount(0);
  await expect(page.locator('.a4-cat-heading')).toHaveCount(1);
  await expect(page.locator('.a4-cat-heading')).toContainText('Allgemein');
  await page.locator('.project-menu [data-creator-action-trigger]').click();
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#config-save').click();
  const download = await downloadPromise;
  const file = await download.path();
  expect(file).toBeTruthy();
  const config = JSON.parse(await fs.readFile(file!, 'utf8'));
  expect(Object.keys(config.categoryWeights)).toHaveLength(0);
  expect(Object.keys(config.categoryTitleOverrides)).toHaveLength(0);
  await page.reload();
  await page.locator('.a4-title .sheet-inline-edit').click();
  await page.locator('.a4-title input').fill('Anderer Stand');
  await page.locator('.a4-title input').press('Enter');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('.project-menu [data-creator-action-trigger]').click();
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('#config-load').click();
  await (await chooserPromise).setFiles(file!);
  await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText('Feedbackbogen');
  await expect(page.locator('.a4-cat-heading')).toContainText('Allgemein');
  await expect(page.locator('.recovery-notice')).toHaveCount(0);
});

test('Umbenannte Kriterien bleiben bei erneuter Bereichsauswahl erhalten', async ({ page }) => {
  await add(page, 'Allgemein');
  await page.locator('.a4-item-text .sheet-inline-edit').click();
  await page.locator('.a4-item-text input').fill('Meine eigene Formulierung');
  await page.locator('.a4-item-text input').press('Enter');
  const dialog = await picker(page, 'Allgemein');
  await expect(dialog.getByRole('checkbox', { name: 'Meine eigene Formulierung', exact: true })).toBeChecked();
  await dialog.getByRole('checkbox', { name: 'Verwendung der vereinbarten Dateinamen und -pfade', exact: true }).check();
  await dialog.getByRole('button', { name: 'Fertig', exact: true }).click();
  await expect(page.locator('.a4-item-text')).toHaveCount(2);
  await expect(page.locator('.a4-body')).toContainText('Meine eigene Formulierung');
  await saved(page);
  await page.reload();
  await expect(page.locator('.a4-body')).toContainText('Meine eigene Formulierung');
});

test('Dialoginnenraum bleibt offen, echter Hintergrund schließt mit Fokusrückkehr', async ({ page }) => {
  await page.locator('.a4-edit-document').click();
  const dialog = page.locator('#sheet-editor-dialog');
  await dialog.click({ position: { x: 2, y: 2 } });
  await expect(dialog).toBeVisible();
  await page.mouse.click(1, 1);
  await expect(dialog).toBeHidden();
  await expect(page.locator('.a4-edit-document')).toBeFocused();
});

test('Tastatur öffnet immer nur ein Menü und Dialoge schließen Menüs', async ({ page }) => {
  const info = page.locator('.header-info [data-creator-menu-trigger]');
  const project = page.locator('.project-menu [data-creator-action-trigger]');
  const exports = page.locator('.export-menu [data-creator-action-trigger]');
  await info.focus();
  await info.press('Enter');
  await expect(page.locator('.header-info [data-creator-menu-panel]')).toBeVisible();
  await project.focus();
  await project.press('Enter');
  await expect(page.locator('.header-info [data-creator-menu-panel]')).toHaveCount(0);
  await exports.focus();
  await exports.press('Enter');
  await expect(page.locator('.project-menu [data-creator-action-panel]')).toHaveCount(0);
  await page.locator('.a4-edit-document').click();
  await expect(page.locator('[data-creator-menu-panel], [data-creator-action-panel]')).toHaveCount(0);
});

test('Dateiaktionen und Bogenart bleiben erreichbar, Speichern ist sichtbar', async ({ page }) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('.action-bar--floating .project-menu')).toBeVisible();
    await expect(page.locator('.workspace-controls .mode-switch')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await add(page, 'Allgemein');
  await saved(page);
  await expect(page.locator('#persistence-status')).toHaveText('Lokal gespeichert');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.project-menu')).toBeHidden();
  await expect(page.locator('#persistence-status')).toBeHidden();
});

test('Gesperrter Speicher zeigt einen sichtbaren Fehler und erhält die Bearbeitung', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('blocked', 'QuotaExceededError'); };
  });
  await page.reload();
  await add(page, 'Allgemein');
  await expect(page.locator('#persistence-status')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('.a4-item-text')).toHaveCount(1);
});

for (const method of ['keyboard', 'drag'] as const) {
  test(`Kriterium wechselt per ${method} den Block mit Undo und Wiederherstellung`, async ({ page }) => {
    await page.route('**/content/de/categories.json', async route => {
      const response = await route.fetch();
      const catalog = await response.json();
      catalog.find((category: { id: string }) => category.id === 'allgemeine').items[0].description = 'Beschreibung bleibt erhalten';
      await route.fulfill({ json: catalog });
    });
    await page.reload();
    await add(page, 'Allgemein');
    await add(page, 'Sachebene');
    const source = page.locator('.a4-cat-section').filter({ has: page.locator('.a4-cat-heading', { hasText: 'Allgemein' }) });
    const destination = page.locator('.a4-cat-section').filter({ has: page.locator('.a4-cat-heading', { hasText: 'Sachebene' }) });
    const label = (await source.locator('.a4-item-text .sheet-inline-edit').innerText()).trim();
    if (method === 'keyboard') await source.locator('.preview-order-handle').press('ArrowDown');
    else {
      const handle = source.locator('.preview-order-handle');
      const target = destination.locator('[data-preview-item]').first();
      // Reveal the destination first: scrolling the sheet changes the source
      // coordinates and can otherwise start a different block's category drag.
      await target.scrollIntoViewIfNeeded();
      const from = await handle.boundingBox();
      const to = await target.boundingBox();
      expect(from).not.toBeNull();
      expect(to).not.toBeNull();
      const start = { x: from!.x + from!.width / 2, y: from!.y + from!.height / 2 };
      const end = { x: to!.x + to!.width / 2, y: to!.y + to!.height / 2 };
      expect(await handle.evaluate((element, point) => element.contains(document.elementFromPoint(point.x, point.y)), start)).toBe(true);
      expect(await target.evaluate((element, point) => element.contains(document.elementFromPoint(point.x, point.y)), end)).toBe(true);
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end.x, end.y, { steps: 12 });
      // Native HTML dragover follows dragenter, including in Firefox.
      await page.mouse.move(end.x, end.y);
      await page.mouse.up();
    }
    await expect(destination.locator('.a4-item-text')).toHaveCount(2);
    await expect(destination).toContainText(label);
    await expect(destination.locator('.preview-order-handle').first()).toBeFocused();
    await page.locator('#history-undo').click();
    await expect(source.locator('.a4-item-text')).toHaveCount(1);
    await expect(destination.locator('.a4-item-text')).toHaveCount(1);
    await page.locator('#history-redo').click();
    await saved(page);
    await page.reload();
    await expect(destination.locator('.a4-item-text')).toHaveCount(2);
    await expect(destination).toContainText(label);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bbk:config')!));
    expect(stored.customItems).toEqual(expect.arrayContaining([expect.objectContaining({ label, description: 'Beschreibung bleibt erhalten' })]));
    await expect(page.locator('.recovery-notice')).toHaveCount(0);
  });
}
