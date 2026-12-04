import { expect, test, type Page } from '@playwright/test';

const ids = ['abgabe', 'dateinamen', 'regeln'];
async function openPicker(page: Page, kind: 'area' | 'product') {
  await page.locator('.a4-add-block').click();
  const picker = page.getByRole('dialog');
  await picker.getByRole('button', { name: kind === 'area' ? '+ Bewertungsbereich' : '+ Produkt' }).click();
  return picker;
}
async function selectCriteria(page: Page) {
  await page.goto('/');
  const picker = await openPicker(page, 'area');
  await picker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  for (const id of ids) {
    const item = page.locator(`#cb-allgemeine-${id}`);
    const label = await item.locator('xpath=..').textContent();
    await picker.getByRole('checkbox', { name: label?.trim() ?? '' }).check();
  }
  await picker.getByRole('button', { name: 'Fertig' }).click();
}

const rows = (page: Page) => page.locator('#a4-page [data-preview-item]');
const handles = (page: Page) => page.locator('#a4-page .preview-order-handle');
async function expectOrder(page: Page, order: string[]) {
  await expect
    .poll(() =>
      rows(page).evaluateAll((nodes) =>
        nodes.map((n) => n.getAttribute('data-preview-item'))
      )
    )
    .toEqual(order);
}

test('Allgemeine Bereiche und Produkte lassen sich getrennt ins Blatt einfügen', async ({ page }) => {
  await page.goto('/');
  const itemRows = page.locator('#a4-page [data-preview-item]');

  const areaPicker = await openPicker(page, 'area');
  await expect(areaPicker).toBeVisible();
  await areaPicker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  await areaPicker.getByRole('checkbox').first().check();
  await areaPicker.locator('.a4-block-settings select').selectOption('notenpunkte_15');
  await areaPicker.locator('.a4-block-settings input[type="number"]').fill('30');
  await areaPicker.getByRole('button', { name: 'Fertig' }).click();
  await expect(itemRows).toHaveCount(1);
  await expect(page.locator('.a4-grade-points')).toHaveCount(1);
  await expect(page.locator('.a4-cat-heading').first()).toContainText('30 %');

  const productPicker = await openPicker(page, 'product');
  await expect(productPicker).toBeVisible();
  await productPicker.getByRole('button', { name: /Podcast/ }).click();
  await productPicker.getByRole('checkbox').first().check();
  await productPicker.getByRole('button', { name: 'Fertig' }).click();
  await expect(itemRows).toHaveCount(2);

  await expect(page.locator('.a4-cat-heading')).toHaveCount(2);
  await expect(page.locator('.workspace > .editor-pane')).toHaveCSS('display', 'contents');
  await expect(page.locator('.a4-cat-heading').nth(0)).toContainText('Allgemein');
  await expect(page.locator('.a4-cat-heading').nth(1)).toContainText('Podcast');
  await expect(page.locator('#sheet-inspector')).toBeHidden();
  await page.locator('.a4-edit-block').first().click();
  await expect(page.locator('#sheet-inspector .sheet-inspector:not(.sheet-inspector-empty)')).toBeVisible();

  await page.locator('#sheet-inspector-close').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.a4-add-block')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.a4-add-block')).toBeHidden();
  await expect(page.locator('#sheet-inspector')).toBeHidden();
  await expect(page.locator('#a4-page [data-preview-item]')).toHaveCount(2);
});

test('Mehrere Bewertungsbereiche lassen sich in einem Dialogdurchlauf hinzufügen', async ({ page }) => {
  await page.goto('/');
  const picker = await openPicker(page, 'area');
  await expect(picker.locator('.a4-area-picker')).toBeVisible();
  await picker.locator('.a4-area-categories').getByRole('button', { name: 'Allgemein' }).click();
  await picker.locator('.a4-area-items input[type="checkbox"]').first().check();
  await expect(picker.locator('.a4-area-configuration .a4-block-settings')).toBeVisible();
  await picker.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await expect(picker).toBeVisible();
  await expect(page.locator('.a4-cat-heading')).toContainText(['Allgemein']);
  await picker.locator('.a4-area-categories').getByRole('button', { name: 'Sachebene' }).click();
  await picker.locator('.a4-area-items input[type="checkbox"]').first().check();
  await picker.getByRole('button', { name: 'Fertig' }).click();
  await expect(picker).toBeHidden();
  await expect(page.locator('.a4-cat-heading')).toContainText(['Allgemein', 'Sachebene']);
});

test('Produktaktionen bleiben sichtbar und erlauben mehrere Formate', async ({ page }) => {
  await page.goto('/');
  const picker = await openPicker(page, 'product');
  await picker.getByRole('button', { name: 'Podcast', exact: true }).click();
  await picker.locator('.a4-product-configuration input[type="checkbox"]').first().check();
  await picker.locator('.a4-product-configuration').evaluate(element => { element.scrollTop = element.scrollHeight; });
  const positions = await picker.evaluate(dialog => {
    const frame = dialog.getBoundingClientRect();
    const actions = dialog.querySelector('.a4-block-dialog-actions')!.getBoundingClientRect();
    return { inside: actions.top >= frame.top && actions.bottom <= frame.bottom + 1 };
  });
  expect(positions.inside).toBe(true);
  await picker.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: 'Fotostory', exact: true }).click();
  await picker.locator('.a4-product-configuration input[type="checkbox"]').first().check();
  await picker.getByRole('button', { name: 'Fertig' }).click();
  await expect(picker).toBeHidden();
  await expect(page.locator('.a4-cat-heading')).toContainText(['Podcast', 'Fotostory']);
});

test('Produktgruppen ordnen die Formate, Suche findet gruppenübergreifend und Mobil bleibt einspaltig', async ({ page }) => {
  await page.goto('/');
  const picker = await openPicker(page, 'product');
  const groups = picker.locator('.a4-product-groups');
  await expect(groups.getByRole('button')).toHaveCount(7);
  const textProducts = picker.locator('.a4-product-result-group').filter({ hasText: 'Textprodukte' });
  const firstTwo = textProducts.locator('.a4-block-choice').first();
  const second = textProducts.locator('.a4-block-choice').nth(1);
  const firstBox = await firstTwo.boundingBox();
  const secondBox = await second.boundingBox();
  expect(firstBox && secondBox && secondBox.y > firstBox.y).toBeTruthy();

  await groups.getByRole('button', { name: 'Fotoprodukte' }).click();
  await expect(picker.getByRole('button', { name: 'Fotostory' })).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Podcast' })).toHaveCount(0);
  await picker.getByRole('searchbox').fill('Podcast');
  await expect(picker.getByRole('button', { name: 'Podcast' })).toBeVisible();
  await expect(groups.getByRole('button', { name: 'Alle Formate' })).toHaveAttribute('aria-pressed', 'true');
  await picker.getByRole('button', { name: 'Podcast' }).click();
  await expect(picker.getByRole('checkbox').first()).toBeVisible();
  await expect(picker.locator('.a4-product-picker--selected')).toBeVisible();
  expect(await picker.evaluate(dialog => {
    const heading = dialog.querySelector('.a4-block-dialog-head')!.getBoundingClientRect();
    return heading.top >= dialog.getBoundingClientRect().top - 1;
  })).toBe(true);

  await page.setViewportSize({ width: 320, height: 740 });
  await expect(groups).toBeHidden();
  await picker.locator('.a4-product-group-select select').selectOption({ label: 'Textprodukte' });
  await expect(picker.getByRole('button', { name: 'Eine Rede schreiben' })).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Podcast' })).toHaveCount(0);
  const mobileFirst = await picker.locator('.a4-product-results > .a4-block-choice').first().boundingBox();
  const mobileSecond = await picker.locator('.a4-product-results > .a4-block-choice').nth(1).boundingBox();
  expect(mobileFirst && mobileSecond && Math.abs(mobileFirst.x - mobileSecond.x) < 2 && mobileSecond.y > mobileFirst.y).toBeTruthy();
  expect(await picker.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('Verstellbarer Zahlenbereich wird im zweiten Dialogschritt übernommen', async ({ page }) => {
  await page.goto('/');
  const picker = await openPicker(page, 'area');
  await picker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  await picker.getByRole('checkbox').first().check();
  await picker.locator('.a4-block-settings select').selectOption('punkte_10');
  await picker.locator('.numeric-scale-range input').first().fill('2');
  await picker.locator('.numeric-scale-range input').last().fill('8');
  await picker.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('.a4-scale-opt-text').first()).toHaveText('2');
  await expect(page.locator('.a4-scale-opt-text').last()).toHaveText('8');
});

test('Einfügeposition, eigener Bereich und direkte Textbearbeitung bleiben nach Reload erhalten', async ({ page }) => {
  await page.goto('/');
  let picker = await openPicker(page, 'area');
  await picker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  await picker.getByRole('checkbox').first().check();
  await picker.locator('.a4-block-done').click();

  picker = await openPicker(page, 'area');
  await picker.getByRole('button', { name: 'Kategorie hinzufügen' }).click();
  await picker.locator('.a4-new-area input').first().fill('Eigener Bereich');
  await picker.locator('.a4-new-area input').last().fill('Mein erstes Kriterium');
  await picker.locator('.a4-block-done').click();
  await expect(page.locator('.a4-cat-heading').first()).toContainText('Allgemein');
  await expect(page.locator('.a4-cat-heading').last()).toContainText('Eigener Bereich');

  await page.locator('.a4-cat-heading').last().locator('.sheet-inline-edit').click();
  await page.locator('.a4-cat-heading').last().locator('input').fill('Überarbeiteter Bereich');
  await page.locator('.a4-cat-heading').last().locator('input').press('Enter');
  await expect(page.locator('.a4-cat-heading').last()).toContainText('Überarbeiteter Bereich');
  await page.locator('.a4-title .sheet-inline-edit').click();
  await page.locator('.a4-title input').fill('Mein Feedbackbogen');
  await page.locator('.a4-title input').press('Enter');
  await expect(page.locator('.a4-title')).toContainText('Mein Feedbackbogen');
  await page.locator('.a4-item-text .sheet-inline-edit').first().click();
  await page.locator('.a4-item-text input').fill('Überarbeitetes Kriterium');
  await page.locator('.a4-item-text input').press('Enter');
  await expect(page.locator('.a4-item-text').first()).toContainText('Überarbeitetes Kriterium');

  await page.reload();
  await expect(page.locator('.a4-cat-heading').last()).toContainText('Überarbeiteter Bereich');
  await expect(page.locator('.a4-title')).toContainText('Mein Feedbackbogen');
  await expect(page.locator('.a4-item-text').first()).toContainText('Überarbeitetes Kriterium');
});

test('Kriterien direkt auf dem Blatt ziehen, per Tastatur bewegen und rückgängig machen', async ({
  page,
}) => {
  await selectCriteria(page);
  const handle = handles(page).first();
  await handle.dragTo(rows(page).last(), { targetPosition: { x: 12, y: 20 } });
  await expectOrder(page, ['dateinamen', 'regeln', 'abgabe']);
  const moved = page.locator('[data-order-item="abgabe"]');
  await expect(moved).toBeFocused();
  await moved.press('ArrowUp');
  await expectOrder(page, ['dateinamen', 'abgabe', 'regeln']);
  await expect(moved).toBeFocused();
  await page.locator('#history-undo').click();
  await expectOrder(page, ['dateinamen', 'regeln', 'abgabe']);
  await page.locator('#history-redo').click();
  await expectOrder(page, ['dateinamen', 'abgabe', 'regeln']);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(localStorage.getItem('bbk:config') ?? '{}')
            .itemOrderByCategory?.allgemeine
      )
    )
    .toEqual(['dateinamen', 'abgabe', 'regeln']);
  await page.reload();
  await expectOrder(page, ['dateinamen', 'abgabe', 'regeln']);
  await page.emulateMedia({ media: 'print' });
  await expect(handles(page).first()).toBeHidden();
});

test('Bewertungsblöcke lassen sich am Blatt ziehen und per Tastatur umordnen', async ({ page }) => {
  await page.goto('/');
  for (const title of ['Allgemein', 'Sachebene']) {
    const picker = await openPicker(page, 'area');
    await picker.getByRole('button', { name: title, exact: true }).click();
    await picker.getByRole('checkbox').first().check();
    await picker.getByRole('button', { name: 'Fertig' }).click();
  }
  const sections = page.locator('.a4-cat-section');
  await expect(sections).toHaveCount(2);
  await sections.first().locator('.preview-category-handle').dragTo(
    sections.last().locator('.a4-cat-heading'),
    { targetPosition: { x: 20, y: 12 } }
  );
  await expect(sections.first()).toContainText('Sachebene');
  await expect(sections.last()).toContainText('Allgemein');
  await sections.last().locator('.preview-category-handle').press('ArrowUp');
  await expect(sections.first()).toContainText('Allgemein');
  await page.locator('#history-undo').click();
  await expect(sections.first()).toContainText('Sachebene');
});

test.describe('Auf Touchgeräten', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('Kriterium in der Checkliste direkt am Blatt nach oben verschieben', async ({
    page,
  }) => {
    await selectCriteria(page);
    await page.locator('[data-mode="checklist"]').tap();
    const item = page.locator('[data-order-item="regeln"]');
    await item.tap();
    const actions = page.locator('.preview-order-actions');
    await expect(
      actions.getByRole('button', { name: 'Kriterium nach unten verschieben' })
    ).toBeDisabled();
    await actions
      .getByRole('button', { name: 'Kriterium nach oben verschieben' })
      .tap();
    await expectOrder(page, ['abgabe', 'regeln', 'dateinamen']);
    await expect(item).toBeFocused();
    await expect(actions).toHaveCount(0);
  });
});
