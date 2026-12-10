import { test, expect } from '@playwright/test';

import { expectCreatorFooter } from '../creator/creator-footer-contract';
import { creatorCopy } from '../../src/creator/creator-copy';

test('Mobil bleiben Blattaktionen neben statt über dem Inhalt', async ({ page }) => {
  for (const [lang, width] of [['de', 320], ['fr', 390]] as const) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator('#language-switch').selectOption(lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.locator('.a4-add-block').click();
    const picker = page.getByRole('dialog');
    await picker.locator('.a4-block-type-choices button').first().click();
    const firstCategoryTitle = await page.evaluate(async (language) => {
      const response = await fetch(`/content/${language}/categories.json`);
      const categories = await response.json();
      return categories[0].title as string;
    }, lang);
    await picker.getByRole('button', { name: firstCategoryTitle, exact: true }).click();
    await picker.getByRole('checkbox').first().check();
    await picker.locator('.a4-block-done').click();
    await expect(page.locator('.a4-cat-heading')).toBeVisible();
    if (lang === 'fr') {
      await page.locator('.a4-cat-heading .sheet-inline-edit').click();
      await page.locator('.a4-cat-heading input').fill('PUBLICATION SUR LES RÉSEAUX SOCIAUX');
      await page.locator('.a4-cat-heading input').press('Enter');
    }

    const positions = await page.evaluate(() => {
      const box = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, right: x + width, bottom: y + height };
      };
      return {
        heading: box('.a4-cat-heading'), headingText: box('.a4-cat-heading .sheet-inline-text'),
        blockEdit: box('.a4-edit-block'),
        scale: box('.a4-scale-table'), header: box('.a4-header-fields'),
        headerEdit: box('.a4-edit-header'), footer: box('.a4-footer-fields'),
        footerEdit: box('.a4-edit-footer'), watermark: box('.a4-watermark'),
        language: box('.language-switcher'), menu: box('.header-info'),
      };
    });
    expect(positions.blockEdit.x).toBeGreaterThanOrEqual(positions.heading.x);
    expect(positions.blockEdit.right).toBeLessThanOrEqual(positions.heading.right + 1);
    expect(positions.headingText.right).toBeLessThanOrEqual(positions.blockEdit.x);
    expect(positions.scale.y).toBeGreaterThanOrEqual(positions.heading.bottom);
    expect(positions.headerEdit.bottom).toBeLessThanOrEqual(positions.header.bottom + 1);
    expect(positions.footerEdit.bottom).toBeLessThanOrEqual(positions.footer.bottom + 1);
    expect(positions.watermark.y).toBeGreaterThanOrEqual(positions.footer.bottom);
    expect(positions.menu.x - positions.language.right).toBeLessThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
});

for (const [lang, width] of [['de', 320], ['en', 360], ['fr', 390], ['es', 768], ['nl', 1440]] as const) {
  test(`Notenpunkte, Inhaltsseiten und PDF bei ${width}px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    await page.locator('#language-switch').selectOption(lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expectCreatorFooter(page, creatorCopy[lang].moreApps);
    const emptyPreview = page.locator('.a4-empty');
    await expect(emptyPreview).toBeVisible();
    await expect(page.locator('.a4-add-block')).toBeVisible();
    await page.locator('.a4-add-block').click();
    const areaPicker = page.getByRole('dialog');
    await expect(areaPicker).toBeVisible();
    await areaPicker.locator('.a4-block-type-choices button').first().click();
    const firstCategoryTitle = await page.evaluate(async () => {
      const response = await fetch(`/content/${document.documentElement.lang}/categories.json`);
      const categories = await response.json();
      return categories[0].title as string;
    });
    await areaPicker.getByRole('button', { name: firstCategoryTitle, exact: true }).click();
    const itemChecks = areaPicker.getByRole('checkbox');
    await itemChecks.nth(0).check();
    await itemChecks.nth(1).check();
    await areaPicker.locator('.a4-block-done').click();
    await page.locator('.a4-edit-block').first().click();
    await page.locator('#sheet-inspector select[id^="inspector-scale-"]').selectOption('notenpunkte_15');
    await page.locator('#sheet-inspector-close').click();
    for (const path of ['/help', '/examples', '/about', '/support', '/agb', '/privacy', '/imprint']) {
      await page.locator('.header-info [data-creator-menu-trigger]').click();
      await page.locator(`.header-info a[href="${lang === 'de' ? '' : `/${lang}`}${path === '/agb' ? '/help' : path}"]`).click();
      if (path === '/agb') await page.locator(`#content-page a[href="${lang === 'de' ? '' : `/${lang}`}/agb"]`).click();
      await expect(page.locator('#content-page h1')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await page.goBack();
      if (path === '/agb') await page.goBack();
    }
    if (width <= 900) await page.locator('#sheet-preview-toggle').click();
    const matrix = page.locator('.a4-grade-points');
    const columns = matrix.locator('thead .a4-scale-option-head');
    await expect(columns).toHaveText(Array.from({ length: 16 }, (_, i) => String(i)));
    const rows = matrix.locator('tbody tr');
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all()) {
      await expect(row.locator('.a4-scale-cell')).toHaveText(Array(16).fill('☐'));
      const lastHeading = await columns.last().boundingBox();
      const lastCell = await row.locator('.a4-scale-cell').last().boundingBox();
      expect(Math.abs(lastHeading!.x - lastCell!.x)).toBeLessThan(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.locator('.export-menu [data-creator-action-trigger]').click();
    const download = page.waitForEvent('download');
    await page.locator('[data-export-format="pdf-print"]:visible').click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  });
}

test('Weitere Apps öffnet sicher und erhält den Arbeitstitel bei 320/360 px', async ({ page }) => {
  // These CSS widths also represent 200% browser zoom from 640/720 physical px.
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    await page.locator('.a4-add-block').click();
    const picker = page.getByRole('dialog');
    await picker.locator('.a4-block-type-choices button').first().click();
    const categoryTitle = await page.evaluate(async () => {
      const response = await fetch(`/content/${document.documentElement.lang}/categories.json`);
      const categories = await response.json();
      return categories[0].title as string;
    });
    await picker.getByRole('button', { name: categoryTitle, exact: true }).click();
    await picker.getByRole('checkbox').first().check();
    await picker.locator('.a4-block-done').click();
    await page.locator('.a4-edit-document').click();
    await page.locator('[data-title-mode="custom"]').click();
    const title = `Lokaler Arbeitstitel ${width}px`;
    await page.locator('#document-title-custom').fill(title);
    await page.locator('#document-title-custom').blur();
    await page.locator('#sheet-inspector-close').click();
    await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText(title);

    const directory = page.getByRole('link', { name: 'Weitere Apps', exact: true });
    const popupPromise = page.waitForEvent('popup');
    await directory.click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL('https://haak3.de/apps-fur-die-schule/');
    await popup.close();

    await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText(title);
    await page.reload();
    await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText(title);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }

});

test('Browserdruck enthält auf Desktop und im mobilen Editor mehrere Seiten', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright PDF generation requires Chromium');
  const { PDFDocument } = await import('pdf-lib');
  const customItems = Array.from({ length: 80 }, (_, index) => ({
    id: `custom_print_${index}`, categoryId: 'allgemeine', custom: true,
    label: `Kriterium ${index + 1}: Eine nachvollziehbare und vollständige Begründung wird anhand eines konkreten Beispiels erläutert.`,
  }));
  const project = { format: 'feedbackbogen-generator', schemaVersion: 5, language: 'de',
    selectedItems: customItems.map(({ id, categoryId }) => ({ itemId: id, categoryId })),
    customItems, defaultScaleId: 'notenpunkte_15' };
  await page.goto('/');
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.project-menu [data-creator-action-trigger]').click();
  await page.locator('#config-load').click();
  await (await chooser).setFiles({ name: 'Druck.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) });
  await expect(page.locator('.a4-item')).toHaveCount(80);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.a4-page')).toBeVisible();
    await expect(page.locator('.mobile-tabs')).toBeHidden();
    const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true }));
    expect(pdf.getPageCount()).toBeGreaterThan(2);
  }
});

test('Suchtreffer sind ohne Aufklappen per Tastatur auswählbar', async ({ page }) => {
  await page.goto('/');
  await page.locator('.a4-add-block').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '+ Bewertungsbereich' }).click();
  const search = dialog.locator('input[type="search"]');
  await search.fill('Körpersprache');
  const areaChoice = dialog.getByRole('button').filter({ hasText: /Präsentation|Presentation|Présentation|Presentación|Presentatie/ }).first();
  await expect(areaChoice).toBeVisible();
  await areaChoice.focus();
  await page.keyboard.press('Enter');
  const hit = dialog.locator('.a4-block-item').filter({ hasText: 'Körpersprache' }).getByRole('checkbox');
  await expect(hit).toBeVisible();
  await hit.focus();
  await page.keyboard.press('Space');
  await expect(hit).toBeChecked();
  await dialog.locator('.a4-block-done').click();
  await expect(page.locator('.a4-item')).toContainText('Körpersprache');
});


test('Zurücksetzen lässt sich per Tastatur abbrechen und gibt den Fokus zurück', async ({page}) => {
  await page.goto('/');
  await page.locator('#language-switch').selectOption('de');
  await page.locator('.a4-add-block').click();
  const areaPicker = page.getByRole('dialog');
  await areaPicker.getByRole('button', { name: '+ Bewertungsbereich' }).click();
  await areaPicker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  await areaPicker.getByRole('checkbox').first().check();
  await areaPicker.getByRole('button', { name: 'Fertig' }).click();
  await page.locator('.project-menu [data-creator-action-trigger]').click();
  await page.locator('#config-reset').click();
  const dialog = page.locator('dialog[open][data-creator-dialog]');
  await expect(dialog).toHaveAccessibleName('Konfiguration zurücksetzen?');
  const cancel = dialog.getByRole('button', { name: 'Abbrechen', exact: true });
  await expect(cancel).toBeFocused();
  await cancel.press('Escape');
  await expect(dialog).toHaveCount(0);
  // The shared menu closes with its panel, so the focus returns to the menu trigger.
  await expect(page.locator('.project-menu [data-creator-action-trigger]')).toBeFocused();
});

test('Mischbogen hält die Skalentexte auf schmalen Bildschirmen in ihrer Spalte', async ({ page }) => {
  const scaleByCategory = { allgemeine: 'verbal_5', sachebene: 'punkte_10', sprachgebrauch: 'notenpunkte_15' };
  await page.setViewportSize({ width: 320, height: 850 });
  await page.addInitScript(scales => {
    const customItems = Object.keys(scales).map(categoryId => ({
      id: 'custom_' + categoryId, categoryId, custom: true, label: 'Ein ausführlich formuliertes Kriterium',
    }));
    localStorage.setItem('bbk:config', JSON.stringify({
      format: 'feedbackbogen-generator', schemaVersion: 5, language: 'de',
      selectedItems: customItems.map(({ id, categoryId }) => ({ itemId: id, categoryId })),
      customItems, scaleByCategory: scales, defaultScaleId: 'verbal_5',
    }));
  }, scaleByCategory);
  await page.goto('/');
  await page.locator('#sheet-preview-toggle').click();
  const tables = page.locator('.a4-scale-table');
  await expect(tables).toHaveCount(3);
  for (const table of await tables.all()) {
    const maxOffset = await table.evaluate(element => {
      const headings = Array.from(element.querySelectorAll('.a4-scale-option-head'));
      const cells = element.querySelector('tbody tr')!.querySelectorAll('.a4-scale-cell');
      return Math.max(...headings.map((heading, i) => {
        const box = heading.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(heading);
        return Math.max(Math.abs(box.x - cells[i].getBoundingClientRect().x),
          ...Array.from(range.getClientRects(), text => Math.max(box.left - text.left, text.right - box.right)));
      }));
    });
    expect(maxOffset).toBeLessThanOrEqual(1);
  }
});
