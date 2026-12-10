import fs from 'node:fs/promises';

import { test, expect } from '@playwright/test';

async function showSheet(page: import('@playwright/test').Page) {
  const toggle = page.locator('#sheet-preview-toggle');
  if (await toggle.getAttribute('aria-pressed') === 'true') await toggle.click();
}

async function clickProjectAction(page: import('@playwright/test').Page, selector: string) {
  const menu = page.locator('.project-menu');
  const trigger = menu.locator('[data-creator-action-trigger]');
  if (await trigger.getAttribute('aria-expanded') !== 'true') await trigger.click();
  await menu.locator(selector).click();
}

async function addSheetBlock(
  page: import('@playwright/test').Page,
  kind: 'area' | 'product',
  title: string,
  itemLabels: string[],
  searchTerm?: string
) {
  await showSheet(page);
  await page.locator('.a4-add-block').click();
  const dialog = page.locator('dialog.a4-block-dialog:visible');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: kind === 'area' ? '+ Bewertungsbereich' : '+ Produkt' }).click();
  if (searchTerm) await dialog.locator('input[type="search"]').fill(searchTerm);
  await dialog.getByRole('button', { name: title, exact: true }).click();
  for (const label of itemLabels) {
    const row = dialog.locator('.a4-block-item').filter({ hasText: label });
    await expect(row).toBeVisible();
    await row.locator('input[type="checkbox"]').check();
  }
  await dialog.locator('.a4-block-done').click();
}

async function openBlockInspector(page: import('@playwright/test').Page, title: string) {
  await showSheet(page);
  const section = page.locator('.a4-cat-section').filter({ has: page.locator('.a4-cat-heading', { hasText: title }) });
  await section.locator('.a4-edit-block').click();
  await expect(page.locator('#sheet-inspector')).toBeVisible();
}

async function openDocumentSettings(page: import('@playwright/test').Page) {
  await showSheet(page);
  await page.locator('.a4-edit-document').click();
  await expect(page.locator('.sheet-document-settings')).toBeVisible();
}

test.describe('Feedbackbogen-Generator E2E Click Test Suite', () => {
  test.beforeEach(async ({ page }) => {
    // Initialize once per isolated test tab so reloads exercise real persistence.
    await page.addInitScript(() => {
      if (window.sessionStorage.getItem('fbg:e2e-initialized') === '1') return;
      window.localStorage.clear();
      window.localStorage.setItem('bbk:onboarding-dismissed', '1');
      window.localStorage.setItem('bbk:lang', 'de');
      window.sessionStorage.setItem('fbg:e2e-initialized', '1');
    });

    await page.goto('/');
  });

  test('Document Title & Header Fields (Kopfdaten)', async ({ page }) => {
    await openDocumentSettings(page);
    const titleCustomOpt = page.locator('[data-title-mode="custom"]');
    await expect(titleCustomOpt).toBeVisible();
    await titleCustomOpt.click();

    // Enter a custom title
    const customTitleInput = page.locator('#document-title-custom');
    await expect(customTitleInput).toBeVisible();
    await customTitleInput.fill('Test Feedbackbogen-Titel');

    // Verify preview document title is updated
    const previewTitle = page.locator('.a4-title .sheet-inline-edit');
    await expect(previewTitle).toHaveText('Test Feedbackbogen-Titel');

    // Fill in a default header field (Name)
    const nameValueInput = page.locator('#kd-value-name');
    await expect(nameValueInput).toBeVisible();
    await nameValueInput.fill('Erika Mustermann');

    // Verify it is reflected in the preview
    const previewNameVal = page.locator(
      '.a4-hf-row:has-text("Name:") .a4-hf-value'
    );
    await expect(previewNameVal).toHaveText('Erika Mustermann');

    // Add a custom header field
    const addHeaderFieldBtn = page.locator('.add-header-field-btn');
    await addHeaderFieldBtn.click();

    // Verify there are now 5 header field rows
    const headerRows = page.locator('.header-field-row');
    await expect(headerRows).toHaveCount(5);

    // Edit the custom header field's label and value
    const lastRow = headerRows.nth(4);
    const lastLabelInput = lastRow.locator('input.kd-input').nth(0);
    const lastValueInput = lastRow.locator('input.kd-input').nth(1);
    await lastLabelInput.fill('Fachbereich');
    await lastValueInput.fill('Naturwissenschaften');

    // Verify custom header field is rendered in preview
    const previewCustomVal = page.locator(
      '.a4-hf-row:has-text("Fachbereich:") .a4-hf-value'
    );
    await expect(previewCustomVal).toHaveText('Naturwissenschaften');

    // Reorder header fields using keyboard shortcuts on drag handles
    const dragHandles = page.locator('.header-field-drag-handle');
    await expect(dragHandles).toHaveCount(5);

    // Focus on the last drag handle and press ArrowUp to move it up
    await dragHandles.nth(4).focus();
    await page.keyboard.press('ArrowUp');

    // Verify it moved up (row index 4 becomes index 3)
    const row3Label = headerRows.nth(3).locator('input.kd-input').nth(0);
    await expect(row3Label).toHaveValue('Fachbereich');

    // Remove the custom header field
    await lastRow.locator('.remove-header-field-btn').click();
    await expect(headerRows).toHaveCount(4);
  });

  test('Criteria Selection & Custom Criteria Items', async ({
    page,
  }) => {
    await expect(page.locator('#workspace-guide')).toBeVisible();
    await expect(page.locator('#workspace-guide li')).toHaveCount(3);
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe'], 'Rechtzeitige Abgabe');
    await expect(page.locator('#workspace-guide')).toBeVisible();
    const abgabeCb = page.locator('#sheet-inspector input[type="checkbox"]').first();
    await openBlockInspector(page, 'Allgemein');
    await expect(abgabeCb).toBeChecked();

    // Verify checked item appears in preview body
    const previewItems = page.locator('.a4-item');
    await expect(previewItems).toHaveCount(1);
    await expect(previewItems).toContainText('Rechtzeitige Abgabe');

    const scaleHeaders = page.locator('.a4-scale-opt-text');
    await expect(scaleHeaders).toHaveCount(5);
    const previewScaleBoxes = previewItems.first().locator('.a4-scale-cell .a4-cbox');
    await expect(previewScaleBoxes).toHaveCount(5);
    const firstBox = await previewScaleBoxes.nth(0).boundingBox();
    expect(firstBox).not.toBeNull();
    for (let index = 1; index < 5; index += 1) {
      const box = await previewScaleBoxes.nth(index).boundingBox();
      expect(box).not.toBeNull();
      expect(Math.abs(box!.y - firstBox!.y)).toBeLessThan(1);
      expect(box!.x).toBeGreaterThan(firstBox!.x);
    }

    // Add a custom criterion through the contextual inspector.
    const customItemInput = page.locator('#sheet-inspector input[aria-label]');
    await customItemInput.last().fill('Meine eigene Anforderung');
    await customItemInput.last().press('Enter');

    // Verify it is created and checked
    const customItemRow = page.locator('#sheet-inspector .item-checkbox-row').filter({ hasText: 'Meine eigene Anforderung' });
    const customItemCb = customItemRow.locator('input[type="checkbox"]');
    await expect(customItemCb).toBeChecked();
    await expect(previewItems).toHaveCount(2);
    await expect(previewItems.nth(1)).toContainText('Meine eigene Anforderung');

    // Delete one custom item
    await page.locator('#sheet-inspector .btn-icon.danger').click();
    await expect(previewItems).toHaveCount(1);
  });

  test('Category Scales & Weights', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await openBlockInspector(page, 'Allgemein');

    // Edit Category title
    const titleInput = page.locator('#sheet-inspector input[id^="inspector-title-input"]');
    await expect(titleInput).toBeVisible();
    await titleInput.fill('Allgemeine Kriterien');
    await titleInput.blur();

    // Change category weight
    const weightInput = page.locator('#sheet-inspector input[id^="inspector-weight-"]');
    await weightInput.fill('25');
    await weightInput.blur();

    // Change category scale (verbal Likert to Emojis (3 Stufen))
    const scaleSelect = page.locator('#sheet-inspector select[id^="inspector-scale-"]');
    await scaleSelect.selectOption('ascii_3');

    // Verify category header in preview displays new title and weight
    const previewCatHeading = page.locator('.a4-cat-heading');
    await expect(previewCatHeading).toContainText('Allgemeine Kriterien');
    await expect(previewCatHeading.locator('.a4-cat-meta')).toContainText('25 %');

    // Verify preview scale header is visible and shows ASCII scale labels
    const scaleHeaders = page.locator('.a4-scale-opt-text');
    await expect(scaleHeaders).toHaveCount(3);
    await expect(scaleHeaders.nth(0)).toHaveText(':(');
    await expect(scaleHeaders.nth(1)).toHaveText(':/');
    await expect(scaleHeaders.nth(2)).toHaveText(':)');

    // Switch to numeric scale and check range settings
    await scaleSelect.selectOption('punkte_10');
    const minInput = page.locator('#inspector-allgemeine-min');
    const maxInput = page.locator('#inspector-allgemeine-max');
    await expect(minInput).toBeVisible();
    await expect(maxInput).toBeVisible();

    await minInput.fill('2');
    await minInput.blur();
    await maxInput.fill('8');
    await maxInput.blur();

    // Verify the scale header reflects the new range (2-8)
    const scaleMinCell = page.locator('.a4-scale-opt-text').first();
    const scaleMaxCell = page.locator('.a4-scale-opt-text').last();
    await expect(scaleMinCell).toHaveText('2');
    await expect(scaleMaxCell).toHaveText('8');
  });

  test('Product Formats through the Sheet Builder', async ({ page }) => {
    await addSheetBlock(page, 'product', 'Podcast', ['Tempo']);
    await expect(page.locator('.a4-cat-section')).toContainText('Podcast');
    await openBlockInspector(page, 'Podcast');
    await expect(page.locator('#sheet-inspector input[type="checkbox"]').first()).toBeChecked();
    await expect.poll(() => page.evaluate(() => JSON.parse(window.localStorage.getItem('bbk:config')!).selectedProductFormats.length)).toBe(1);
  });

  test('Footer Toggles & Preview Modes', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await openDocumentSettings(page);

    // Footer fields are always visible (no collapsible section)
    // Verify default footer fields in preview
    const previewFooter = page.locator('.a4-footer-fields .a4-footer-field');
    await expect(previewFooter).toHaveCount(3); // Date, Signature, Grade

    // Disable Signature footer field (toggle chip)
    const signatureChip = page.locator('#footer-signature');
    await expect(signatureChip).toBeVisible();
    await expect(signatureChip).toHaveAttribute('aria-checked', 'true');
    await signatureChip.click();
    await expect(signatureChip).toHaveAttribute('aria-checked', 'false');

    // Verify Signature is removed from preview
    await expect(previewFooter).toHaveCount(2);

    // Test print preview modes: checklist vs full with scales
    const previewBodyItem = page.locator('.a4-item');
    await expect(previewBodyItem.locator('.a4-scale-cell .a4-cbox')).toHaveCount(5);

    // Switch to Checklist mode
    await page.locator('#sheet-inspector-close').click();
    const checklistTab = page.locator('.mode-tab[data-mode="checklist"]');
    await checklistTab.click();
    await expect(checklistTab).toHaveClass(/active/);
    await expect(checklistTab).toHaveAttribute('aria-pressed', 'true');

    // Verify scales are no longer visible, checkbox box is shown instead
    await expect(previewBodyItem.locator('.a4-scale-cell .a4-cbox')).toHaveCount(0);
    await expect(previewBodyItem.locator('.a4-cbox')).toBeVisible();
  });

  test('Undo / Redo & Toolbar actions', async ({ page }) => {
    await openDocumentSettings(page);
    // Action 1: Fill document title (segmented pill)
    await page.locator('[data-title-mode="custom"]').click();
    const customTitleInput = page.locator('#document-title-custom');
    await customTitleInput.fill('Undo Titel Test');
    await customTitleInput.blur();

    const previewTitle = page.locator('.a4-title .sheet-inline-edit');
    await expect(previewTitle).toHaveText('Undo Titel Test');

    // Click Undo button in action bar
    await page.locator('#sheet-inspector-close').click();
    const undoBtn = page.locator('#history-undo');
    await undoBtn.click();

    // Verify title is reverted
    await expect(previewTitle).toHaveText('Feedbackbogen');

    // Click Redo button in action bar
    const redoBtn = page.locator('#history-redo');
    await redoBtn.click();

    // Verify title is restored
    await expect(previewTitle).toHaveText('Undo Titel Test');

    // Revert using keyboard shortcuts (Control + z / Cmd + z)
    // Blur the input first so editing mode is not active
    await customTitleInput.blur();
    await page.keyboard.press('Control+z');
    await expect(previewTitle).toHaveText('Feedbackbogen');
  });

  test('Reset Configuration Workflow', async ({ page }) => {
    // Perform some changes
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await expect(page.locator('.a4-item')).toHaveCount(1);

    // Click Reset button in action bar
    await page.locator('.project-menu [data-creator-action-trigger]').click();
    const resetBtn = page.locator('#config-reset');
    await resetBtn.click();

    // Reset confirm modal should be open
    const modal = page.locator('.reset-confirm-modal');
    await expect(modal).toBeVisible();

    // Click Cancel (Abbrechen)
    const cancelBtn = modal.locator('button', { hasText: 'Abbrechen' });
    await cancelBtn.click();
    await expect(modal).not.toBeVisible();

    // Verify selection is still there
    await expect(page.locator('.a4-item')).toHaveCount(1);

    // Click Reset again and confirm
    await page.locator('.project-menu [data-creator-action-trigger]').click();
    await resetBtn.click();
    await expect(page.locator('.reset-confirm-modal')).toBeVisible();
    const confirmBtn = page.locator('button.reset-confirm-action');
    await confirmBtn.click();
    await expect(page.locator('.reset-confirm-modal')).not.toBeVisible();

    // Verify configuration was reset (selection empty)
    await expect(page.locator('.a4-item')).toHaveCount(0);
  });

  test('Export Menu Downloads Click Check', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);

    const expectedDownloads = [
      ['pdf-print', '.pdf'],
      ['pdf-fillable', '.pdf'],
      ['docx', '.docx'],
      ['xlsx', '.xlsx'],
      ['odt', '.odt'],
    ] as const;

    for (const [format, extension] of expectedDownloads) {
      await page.locator('.export-menu [data-creator-action-trigger]').click();
      const downloadPromise = page.waitForEvent('download');
      await page.locator(`.menu-item[data-export-format="${format}"]`).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(
        new RegExp(`\\${extension}$`)
      );
      const downloadPath = await download.path();
      expect(downloadPath).toBeTruthy();
      const downloadStat = await fs.stat(downloadPath!);
      expect(downloadStat.size).toBeGreaterThan(0);
    }
  });

  test('Config Import Through Toolbar', async ({ page }, testInfo) => {
    const configPath = testInfo.outputPath('import-config.json');
    await fs.writeFile(
      configPath,
      JSON.stringify({
        format: 'feedbackbogen-generator',
        schemaVersion: 5,
        language: 'de',
        selectedItems: [{ categoryId: 'allgemeine', itemId: 'abgabe' }],
        selectedProductFormats: [],
        scaleByCategory: {},
        scaleSettingsByCategory: {},
        defaultScaleId: 'verbal_5',
        documentTitle: { mode: 'custom', custom: 'Import Testbogen' },
        header: {
          fields: [
            { id: 'topic', label: 'Thema', value: 'Importiertes Thema' },
          ],
        },
        footerFields: { date: true, signature: true, grade: true },
        customItems: [],
        categoryOrder: ['allgemeine'],
        itemOrderByCategory: { allgemeine: ['abgabe'] },
        categoryTitleOverrides: {},
        customCategories: [],
        categoryWeights: {},
      }),
      'utf8'
    );

    const chooserPromise = page.waitForEvent('filechooser');
    page.once('dialog', (dialog) => dialog.accept());
    await clickProjectAction(page, '#config-load');
    const chooser = await chooserPromise;
    await chooser.setFiles(configPath);

    await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText('Import Testbogen');
    await expect(page.locator('.a4-item')).toContainText(
      'Rechtzeitige Abgabe'
    );
    await expect(page.locator('#config-message')).toHaveText(
      'Config geöffnet: 1 Kategorie und 1 Kriterium.'
    );
  });

  test('Export warns when selected category weights do not total 100', async ({
    page,
  }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await openBlockInspector(page, 'Allgemein');
    await page.locator('#sheet-inspector input[id^="inspector-weight-"]').fill('25');
    await page.locator('#sheet-inspector input[id^="inspector-weight-"]').blur();

    await page.locator('#sheet-inspector-close').click();
    await page.locator('.export-menu [data-creator-action-trigger]').click();
    const dialogPromise = new Promise<{ type: string; message: string }>(
      (resolve) => {
        page.once('dialog', async (dialog) => {
          const result = {
            type: dialog.type(),
            message: dialog.message(),
          };
          await dialog.dismiss();
          resolve(result);
        });
      }
    );
    await page.locator('.menu-item[data-export-format="docx"]').click();
    const dialog = await dialogPromise;
    expect(dialog.type).toBe('confirm');
    expect(dialog.message).toContain(
      'Die Summe der Gewichtungen beträgt 25 % statt 100 %.'
    );
  });

  test('Title length limit preserves the project across reload', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await openDocumentSettings(page);
    await page.locator('[data-title-mode="custom"]').click();
    const title = page.locator('#document-title-custom');
    await expect(title).toHaveAttribute('maxlength', '2000');
    await title.fill('x'.repeat(2001));
    await expect(title).toHaveValue('x'.repeat(2000));
    await title.blur();
    await page.reload();

    await expect(title).toHaveValue('x'.repeat(2000));
    await expect(page.locator('.a4-item')).toHaveCount(1);
    await expect(page.locator('.a4-item')).toContainText('Rechtzeitige Abgabe');
  });

  test('Keyboard criterion selection preserves focus in the inspector', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await openBlockInspector(page, 'Allgemein');
    const second = page.locator('#sheet-inspector .item-checkbox-row').filter({ hasText: 'Verwendung der vereinbarten Dateinamen' }).locator('input[type="checkbox"]');
    await second.focus();
    await expect(second).toBeFocused();
    await expect(second).not.toBeChecked();
    await page.keyboard.press('Space');
    await expect(second).toBeChecked();
    await expect(second).toBeFocused();
  });

  test('Successful custom criterion addition clears the live input', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await openBlockInspector(page, 'Allgemein');
    const custom = page.locator('#sheet-inspector input[aria-label]').last();
    await custom.fill('Eigenes Kriterium');
    await custom.press('Enter');
    await expect(custom).toHaveValue('');
    await expect(custom).toBeFocused();
    await expect(page.locator('.a4-item').last()).toContainText('Eigenes Kriterium');
  });

  test('Invalid imported category IDs preserve existing work', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await expect.poll(() => page.evaluate(() => JSON.parse(window.localStorage.getItem('bbk:config')!).selectedItems.length)).toBe(1);
    const original = await page.evaluate(() => window.localStorage.getItem('bbk:config')!);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    for (const id of ['custom_cat_"', 'constructor', '__proto__']) {
      const config = JSON.parse(original);
      config.customCategories = [{ id, title: 'Ungültige Kategorie' }];
      await page.locator('#config-message').evaluate((element) => { element.textContent = ''; });
      const chooserPromise = page.waitForEvent('filechooser');
      await clickProjectAction(page, '#config-load');
      await (await chooserPromise).setFiles({
        name: 'invalid-id.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(config)),
      });
      await expect(page.locator('#config-message')).toBeVisible();
      await expect(page.locator('#config-message')).toHaveClass(/config-message--errors/);
      await expect(page.locator('#config-message')).toContainText(
        'Die Config konnte nicht geöffnet werden.'
      );
      await expect(page.locator('#config-message button')).toHaveText(
        'Fehler kopieren'
      );
      await expect(page.locator('.a4-item')).toHaveCount(1);
      expect(await page.evaluate(() => window.localStorage.getItem('bbk:config'))).toBe(original);
    }
    expect(errors).toEqual([]);
  });

  test('Config language is applied when opening an AI-generated file', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(window.localStorage.getItem('bbk:config')!).selectedItems
              .length
        )
      )
      .toBe(1);
    const config = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('bbk:config')!)
    );
    config.language = 'en';
    config.documentTitle = { mode: 'custom', custom: 'AI feedback form' };

    const chooserPromise = page.waitForEvent('filechooser');
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('kann nicht rückgängig gemacht werden');
      await dialog.accept();
    });
    await clickProjectAction(page, '#config-load');
    const chooser = await chooserPromise;
    const loadPromise = page.waitForEvent('load');
    await chooser.setFiles({
      name: 'ai-config.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(config)),
    });
    await loadPromise;

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('.project-menu [data-creator-action-trigger]').click();
    await expect(page.locator('#config-load')).toContainText('Load config');
    await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText('AI feedback form');
    await expect(page.locator('#config-message')).toContainText(
      'Config opened:'
    );
  });

  test('Replacing existing work with a valid import requires confirmation', async ({ page }) => {
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    await expect.poll(() => page.evaluate(() => JSON.parse(window.localStorage.getItem('bbk:config')!).selectedItems.length)).toBe(1);
    const config = await page.evaluate(() => JSON.parse(window.localStorage.getItem('bbk:config')!));
    config.documentTitle = { mode: 'custom', custom: 'Bestätigter Import' };

    for (const accept of [false, true]) {
      const dialogPromise = page.waitForEvent('dialog');
      const chooserPromise = page.waitForEvent('filechooser');
      await clickProjectAction(page, '#config-load');
      await (await chooserPromise).setFiles({
        name: 'replace.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(config)),
      });
      const dialog = await dialogPromise;
      expect(dialog.type()).toBe('confirm');
      if (accept) await dialog.accept();
      else await dialog.dismiss();
      await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText(accept ? 'Bestätigter Import' : 'Feedbackbogen');
      await expect(page.locator('.a4-item')).toHaveCount(1);
    }
  });

  test('Undo groups typed header edits but keeps fields independent', async ({ page }) => {
    await openDocumentSettings(page);
    const name = page.locator('#kd-value-name');
    const topic = page.locator('#kd-value-topic');
    await name.pressSequentially('Erika', { delay: 10 });
    await topic.pressSequentially('Biologie', { delay: 10 });

    await page.locator('#sheet-inspector-close').click();
    await page.locator('#history-undo').click();
    await expect(topic).toHaveValue('');
    await expect(name).toHaveValue('Erika');
    await page.locator('#history-undo').click();
    await expect(name).toHaveValue('');
    await page.locator('#history-redo').click();
    await expect(name).toHaveValue('Erika');
    await expect(topic).toHaveValue('');
  });

  test('Support route opens directly and keeps its footer link localized', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/support');
    const support = page.locator('.app-footer [data-app-route="support"]');
    const coffee = page.locator('#content-page .support-page__action');

    for (const [locale, title, supportLabel, invitation, report, suggest] of [
      ['de', 'Unterstützen', 'Unterstützen', 'Wenn dir die App hilft, spendier mir einen Kaffee', 'Fehler melden', 'Funktion vorschlagen'],
      ['en', 'Support', 'Support', 'If the app helps you, buy me a coffee', 'Report a bug', 'Suggest a feature'],
      ['es', 'Apoyar', 'Apoyar', 'Si la aplicación te ayuda, invítame a un café', 'Notificar un error', 'Sugerir una función'],
      ['fr', 'Soutenir', 'Soutenir', 'Si l’application vous aide, offrez-moi un café', 'Signaler un problème', 'Proposer une fonctionnalité'],
      ['nl', 'Ondersteunen', 'Ondersteunen', 'Als de app je helpt, trakteer me op een koffie', 'Een fout melden', 'Een functie voorstellen'],
    ] as const) {
      if (locale !== 'de') await page.locator('#language-switch').selectOption(locale);
      await expect(page.locator('#content-page-title')).toHaveText(title);
      await expect(page.locator('.support-page__hero h2')).toHaveText(invitation);
      await expect(support).toHaveText(supportLabel);
      await expect(support).toHaveAttribute('aria-current', 'page');
      await expect(coffee).toHaveAttribute('href', 'https://www.buymeacoffee.com/Haake');
      await expect(coffee).toHaveAttribute('target', '_blank');
      await expect(coffee).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(coffee).toBeInViewport({ ratio: 1 });
      expect((await coffee.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await expect(page.locator('.support-page__external')).toContainText('Buy Me a Coffee');
      await expect(page.locator('#content-page a[href="mailto:apps@haak3.de"]')).toBeVisible();
      await expect(page.locator('#content-page a[href^="mailto:"]')).toHaveCount(1);
      await expect(page.locator('#content-page iframe, #content-page script')).toHaveCount(0);
      for (const [name, href] of [
        [report, 'https://haak3.atlassian.net/jira/software/form/69a50efc-0474-445e-8f01-66eb6b747cc1'],
        [suggest, 'https://haak3.atlassian.net/jira/software/form/50d4fc51-bff4-4e21-b46e-8fd987b90d24'],
      ]) {
        const form = page.locator('#content-page').getByRole('link', { name, exact: true });
        await expect(form).toHaveAttribute('href', href);
        await expect(form).toHaveAttribute('target', '_blank');
        await expect(form).toHaveAttribute('rel', 'noopener noreferrer');
      }
    }
    await expect(page.locator('.workspace')).toBeHidden();
  });

  test('Opening a local example protects existing work and imports its criteria', async ({ page }) => {
    await openDocumentSettings(page);
    await page.locator('[data-title-mode="custom"]').click();
    await page.locator('#document-title-custom').fill('Bestehende Arbeit');
    await page.locator('#sheet-inspector-close').click();
    await page.locator('.header-info [data-creator-menu-trigger]').click();
    await page.locator('.header-info a[href="/examples"]').click();
    await expect(page.locator('#content-page-title')).toBeFocused();
    page.once('dialog', (dialog) => dialog.dismiss());
    await page.locator('#open-example').click();
    await expect(page).toHaveURL(/examples$/);
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('#open-example').click();
    await expect(page.locator('.a4-item')).toHaveCount(3);
    await page.reload();
    await expect(page.locator('.a4-item')).toHaveCount(3);
  });

  test('Podcast and project examples open distinct editable starting sheets', async ({ page }) => {
    await page.goto('/examples');
    await expect(page.locator('[data-example]')).toHaveCount(3);
    await page.locator('[data-example="podcast"]').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.a4-item')).toHaveCount(5);
    await expect(page.locator('#a4-page')).toContainText('ausgewogener Anteil der einzelnen Sprecher');

    await page.goto('/examples');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('[data-example="project"]').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.a4-item')).toHaveCount(5);
    await expect(page.locator('#a4-page')).toContainText('Planungsunterlagen / Prozessdokumentation');
    await expect(page.locator('#a4-page')).not.toContainText('ausgewogener Anteil der einzelnen Sprecher');
  });

  for (const [lang, headings] of Object.entries({
    de: ['Hilfe', 'Beispiele', 'Über das Projekt', 'Hinweise zur Nutzung', 'Datenschutzerklärung', 'Impressum'],
    en: ['Help', 'Examples', 'About the project', 'Usage notes', 'Privacy notice', 'Legal notice'],
    fr: ['Aide', 'Exemples', 'À propos du projet', 'Conseils d’utilisation', 'Protection des données', 'Mentions légales'],
    es: ['Ayuda', 'Ejemplos', 'Acerca del proyecto', 'Indicaciones de uso', 'Política de privacidad', 'Aviso legal'],
    nl: ['Help', 'Voorbeelden', 'Over het project', 'Toelichting bij het gebruik', 'Privacyverklaring', 'Colofon'],
  })) {
    test(`opens localized content in ${lang} and preserves return navigation`, async ({ page }) => {
      await page.locator('#language-switch').selectOption(lang);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      for (const [index, route] of ['help', 'examples', 'about', 'terms', 'privacy', 'imprint'].entries()) {
        await page.locator('.header-info [data-creator-menu-trigger]').click();
        const link = page.locator(`.header-info [data-app-route="${route}"]`);
        await link.click();
        if (route === 'help') {
          const usageLink = page.locator(`#content-page a[href="${lang === 'de' ? '' : `/${lang}`}/agb"]`);
          await expect(usageLink).toHaveText(headings[3]);
        }
        if (route === 'terms') {
          await expect(page).toHaveURL(/\/agb$/);
          await expect(page.getByRole('link', { name: 'GPL-3.0-only', exact: true })).toHaveAttribute(
            'href', 'https://github.com/ChristianHaake/Feedbackbogen-Generator/blob/master/LICENSE'
          );
        }
        await expect(page.locator('#content-page h1')).toHaveText(headings[index]);
        await expect(page.locator('#content-page h1')).toBeFocused();
        await page.goBack();
        await expect(page.locator('.header-info [data-creator-menu-trigger]')).toBeFocused();
      }
    });
  }

  test('Header menu groups informational and legal routes, the footer stays compact', async ({ page }) => {
    await page.goto('/');
    const menu = page.locator('.header-info');
    await menu.locator('[data-creator-menu-trigger]').click();
    for (const [route, label] of [
      ['help', 'Hilfe'],
      ['contact', 'Kontakt'],
      ['examples', 'Beispiele'],
      ['about', 'Über das Projekt'],
      ['terms', 'Hinweise zur Nutzung'],
      ['privacy', 'Datenschutz'],
      ['imprint', 'Impressum'],
    ] as const) {
      await expect(menu.locator(`[data-app-route="${route}"]`)).toHaveCount(1);
      await expect(menu.locator(`[data-app-route="${route}"]`)).toHaveText(label);
    }
    await expect(menu.locator('nav')).toHaveCount(2);
    await expect(menu.locator('[data-creator-menu-trigger]')).toHaveAttribute('aria-expanded', 'true');
    const infoPanelId = await menu.locator('[data-creator-menu-trigger]').getAttribute('aria-controls');
    expect(infoPanelId).toBeTruthy();
    await expect(page.locator(`#${infoPanelId}`)).toHaveCount(1);
    await expect(menu.locator('nav').first().locator('[data-app-route="support"]')).toHaveCount(1);
    await expect(menu.locator('nav').last().locator('[data-app-route="terms"]')).toHaveCount(1);
    await expect(menu.locator('.header-info-separator')).toHaveCount(1);
    const footer = page.locator('.app-footer');
    await expect(footer.locator('[data-app-route]')).toHaveCount(1);
    await expect(footer.locator('[data-app-route="support"]')).toHaveText('Unterstützen');
    await expect(footer.locator('a[href*="github.com"]')).toHaveCount(1);
    await expect(footer.getByRole('navigation')).toHaveCount(1);
    await expect(footer.locator('a[href="https://haak3.de/apps-fur-die-schule/"]')).toHaveText('Weitere Apps');
  });

  test('Header menu closes on Escape and returns focus to the trigger', async ({ page }) => {
    await page.goto('/');
    const trigger = page.locator('.header-info [data-creator-menu-trigger]');
    await trigger.click();
    await expect(page.locator('.header-info [data-creator-menu-panel]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.header-info [data-creator-menu-panel]')).toHaveCount(0);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
  });

  test('Footer keeps support, Weitere Apps and GitHub reachable at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/');
    const footer = page.locator('.app-footer');
    const support = footer.locator('[data-app-route="support"]');
    await expect(support).toBeVisible();
    await expect(support).toHaveText('Unterstützen');
    expect((await support.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const moreApps = footer.locator('a[href="https://haak3.de/apps-fur-die-schule/"]');
    await expect(moreApps).toBeVisible();
    expect((await moreApps.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(footer.locator('a[href*="github.com"]')).toHaveCount(1);
  });

  test('Project action bar follows the standard order and keeps 44px targets', async ({ page }) => {
    await page.goto('/');
    const bar = page.locator('.action-bar--floating');
    const order = await bar.evaluate(element =>
      Array.from(element.querySelectorAll('.action-group')[0].children).map(child => child.id || child.getAttribute('class') || child.tagName.toLowerCase()));
    expect(order).toEqual(['action-menu project-menu', 'history-undo', 'history-redo', 'sheet-preview-toggle']);
    const undo = bar.locator('#history-undo');
    await expect(undo).toHaveAttribute('aria-label', 'Rückgängig');
    await expect(undo).toHaveAttribute('title', 'Rückgängig');
    await expect(undo).toBeDisabled();
    await expect(bar.locator('#history-redo')).toBeDisabled();
    for (const id of ['#history-undo', '#history-redo']) {
      const historyBox = (await bar.locator(id).boundingBox())!;
      expect(historyBox.width).toBeGreaterThanOrEqual(44);
      expect(historyBox.height).toBeGreaterThanOrEqual(44);
      await expect(bar.locator(id + ' span')).toHaveClass(/sr-only/);
    }
    const project = bar.locator('.project-menu');
    await project.locator('[data-creator-action-trigger]').click();
    const items = await project.locator('[data-creator-action-panel] > *').evaluateAll(nodes =>
      nodes.map(node => node.id || node.getAttribute('role') || node.tagName.toLowerCase()));
    expect(items).toEqual(['config-load', 'config-save', 'separator', 'config-reset']);
    await expect(project.locator('#config-load')).toContainText('Config laden');
    await expect(project.locator('#config-save')).toContainText('Config speichern');
    await expect(project.locator('#config-reset')).toContainText('Zurücksetzen');
    await expect(project.locator('#config-reset')).toHaveClass(/danger/);
    await page.keyboard.press('Escape');
    const trigger = bar.locator('.export-menu [data-creator-action-trigger]');
    expect((await trigger.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const exportPanelId = await trigger.getAttribute('aria-controls');
    expect(exportPanelId).toBeTruthy();
    await expect(bar.locator(`#${exportPanelId}`)).toHaveCount(1);
    const exportItem = bar.locator('.export-menu [data-creator-action-panel] .menu-item').first();
    expect((await exportItem.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(exportItem.locator('svg')).toHaveCount(1);
  });

  test('Help page offers separate error and feature forms', async ({ page }) => {
    await page.goto('/help');
    await expect(page.locator('#content-page a[href*="69a50efc-0474-445e-8f01-66eb6b747cc1"]')).toBeVisible();
    await expect(page.locator('#content-page a[href*="50d4fc51-bff4-4e21-b46e-8fd987b90d24"]')).toBeVisible();
    await expect(page.locator('#content-page a[href^="mailto:apps@haak3.de"]')).toHaveCount(1);
  });

  test('Support page shows the coffee action before the feedback forms at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/support');
    const coffee = page.locator('#content-page a[href="https://www.buymeacoffee.com/Haake"]');
    const bug = page.locator('#content-page a[href*="69a50efc-0474-445e-8f01-66eb6b747cc1"]');
    await expect(coffee).toBeVisible();
    await expect(bug).toBeVisible();
    const coffeeBox = (await coffee.boundingBox())!;
    expect(coffeeBox.y + coffeeBox.height).toBeLessThanOrEqual(720);
    expect((await bug.boundingBox())!.y).toBeGreaterThan(coffeeBox.y);
    expect(coffeeBox.height).toBeGreaterThanOrEqual(44);
  });

  test('Contact page is reachable from the header menu at 320px and lists the creator profiles', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.locator('.header-info [data-creator-menu-trigger]').click();
    const contact = page.locator('.header-info [data-app-route="contact"]');
    await expect(contact).toBeVisible();
    await contact.click();
    await expect(page).toHaveURL(/\/kontakt$/);
    await expect(page.locator('#content-page h1')).toHaveText('Kontakt');
    await expect(page.locator('#content-page a[href="mailto:apps@haak3.de"]')).toBeVisible();
    for (const [name, href] of [
      ['LinkedIn: Christian Haake', 'https://www.linkedin.com/in/christianhaake/'],
      ['Instagram: @_haake', 'https://www.instagram.com/_haake/'],
      ['Threads: @_haake', 'https://www.threads.com/@_haake'],
    ] as const) {
      const link = page.locator('#content-page').getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator('#content-page .contact-profile-link svg')).toHaveCount(3);
    await expect(page.locator('.workspace')).toBeHidden();
  });

  test('Contact page keeps the latest editor input when returning', async ({ page }) => {
    await openDocumentSettings(page);
    await page.locator('[data-title-mode="custom"]').click();
    await page.locator('#document-title-custom').fill('Kontakt-Test');
    await page.locator('#sheet-inspector-close').click();
    await page.locator('.header-info [data-creator-menu-trigger]').click();
    await page.locator('.header-info [data-app-route="contact"]').click();
    await expect(page.locator('#content-page h1')).toHaveText('Kontakt');
    await expect(page.locator('.workspace')).toBeHidden();
    await page.goBack();
    await expect(page.locator('#document-title-custom')).toHaveValue('Kontakt-Test');
  });

  test('Content Route Renders Markdown Page', async ({ page }) => {
    await page.goto('/help');

    await expect(page.locator('#content-page-title')).toHaveText('Hilfe');
    await expect(page.locator('.workspace')).toBeHidden();
  });

  test('Header keeps flag choices with full language names for screen readers', async ({ page }) => {
    await expect(page.locator('.language-switcher > span')).toHaveText('Sprache');
    await expect(page.locator('#language-switch')).toHaveAttribute('aria-label', 'Sprache');
    await expect(page.locator('#language-switch option')).toHaveText(['🇩🇪', '🇬🇧', '🇫🇷', '🇪🇸', '🇳🇱']);
    await expect(page.locator('#language-switch option').first()).toHaveAttribute('aria-label', 'Deutsch');
    await page.locator('.header-info [data-creator-menu-trigger]').click();
    await expect(page.locator('.header-info [data-creator-menu-panel] a').last()).toHaveAttribute('href', '/imprint');
    await expect(page.locator('.header-info a[href="/support"] svg')).toHaveCount(1);
    await expect(page.locator('#workspace-guide .workspace-guide-inner')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });

  test('Mobile Tabs Switch Panels', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#sheet-preview-toggle').click();
    await expect(page.locator('.preview-pane')).toBeVisible();

    await page.locator('.export-menu [data-creator-action-trigger]').click();
    await expect(page.locator('.export-menu [data-creator-action-panel]')).toBeVisible();
  });

  test('Workspace menus close outside and the actions follow the sheet', async ({ page }) => {
    await page.setViewportSize({ width: 1241, height: 720 });
    await page.reload();
    await expect(page.locator('.a4-page')).toBeVisible();
    await expect(page.locator('.workspace-guide-inner')).toBeVisible();
    await page.locator('.project-menu [data-creator-action-trigger]').click();
    await expect(page.locator('.project-menu [data-creator-action-panel]')).toBeVisible();
    await page.locator('.a4-feedback-line').first().click();
    await expect(page.locator('.project-menu [data-creator-action-panel]')).toHaveCount(0);

    await page.locator('.export-menu [data-creator-action-trigger]').click();
    await expect(page.locator('.export-menu [data-creator-action-panel]')).toBeVisible();
    await page.locator('.a4-feedback-line').first().click();
    await expect(page.locator('.export-menu [data-creator-action-panel]')).toHaveCount(0);

    await expect(page.locator('.brand__logo-wide')).toHaveAttribute('src', '/logo-wide.png');
    await expect(page.locator('.brand__logo-wide')).toBeVisible();
    await expect(page.locator('#workspace-guide li')).toHaveCount(3);
    await expect(page.locator('.action-bar--floating .project-menu')).toHaveCount(1);
    await expect(page.locator('.app-header .project-menu')).toHaveCount(0);
    const order = await page.evaluate(() => {
      const header = document.querySelector('.app-header')!;
      const guide = document.querySelector('#workspace-guide')!;
      const workspace = document.querySelector('.workspace')!;
      return Boolean(header.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING)
        && Boolean(guide.compareDocumentPosition(workspace) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order).toBe(true);
    await expect(page.locator('.app-header .header-info')).toHaveCount(1);
    await expect(page.locator('.workspace-controls .mode-switch')).toHaveCount(1);
    const positions = await page.evaluate(() => {
      const sheet = document.querySelector<HTMLElement>('.a4-page')!.getBoundingClientRect();
      const actions = document.querySelector<HTMLElement>('.action-bar--floating')!.getBoundingClientRect();
      return { gap: actions.top - sheet.bottom, sheetCenter: sheet.left + sheet.width / 2, actionsCenter: actions.left + actions.width / 2 };
    });
    expect(positions.gap).toBeGreaterThanOrEqual(16);
    expect(positions.gap).toBeLessThanOrEqual(40);
    expect(Math.abs(positions.sheetCenter - positions.actionsCenter)).toBeLessThan(2);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileGap = await page.evaluate(() =>
      document.querySelector<HTMLElement>('.action-bar--floating')!.getBoundingClientRect().top -
      document.querySelector<HTMLElement>('.a4-page')!.getBoundingClientRect().bottom
    );
    expect(mobileGap).toBeGreaterThanOrEqual(0);
    const mobileTitle = await page.evaluate(() => {
      const label = document.querySelector<HTMLElement>('.a4-title .sheet-inline-edit')!.getBoundingClientRect();
      const edit = document.querySelector<HTMLElement>('.a4-edit-document')!.getBoundingClientRect();
      return { overlaps: label.right > edit.left && label.left < edit.right && label.bottom > edit.top && label.top < edit.bottom };
    });
    expect(mobileTitle.overlaps).toBe(false);
  });

  test('Mobile 320px German layout has no clipped title segment or editor overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.reload();
    await page.locator('.header-info [data-creator-menu-trigger]').click();
    const menuBounds = await page.locator('.header-info [data-creator-menu-panel]').boundingBox();
    expect(menuBounds).not.toBeNull();
    expect(menuBounds!.x).toBeGreaterThanOrEqual(0);
    expect(menuBounds!.x + menuBounds!.width).toBeLessThanOrEqual(320);
    await page.locator('.header-info [data-creator-menu-trigger]').click();
    await openDocumentSettings(page);
    await expect(page.locator('.title-segment__opt')).toHaveCount(3);

    const metrics = await page.evaluate(() => {
      const titleButtons = Array.from(
        document.querySelectorAll<HTMLElement>('.title-segment__opt')
      ).map((element) => ({
        text: element.textContent?.trim(),
        clipped:
          element.scrollWidth > element.clientWidth + 1 ||
          element.scrollHeight > element.clientHeight + 1,
      }));
      const editor = document.querySelector<HTMLElement>('.editor-pane');
      return {
        titleButtons,
        bodyOverflow:
          Math.max(
            document.documentElement.scrollWidth,
            document.body.scrollWidth
          ) - window.innerWidth,
        editorOverflow: editor ? editor.scrollWidth - editor.clientWidth : 0,
      };
    });

    expect(metrics.bodyOverflow).toBeLessThanOrEqual(0);
    expect(metrics.editorOverflow).toBeLessThanOrEqual(0);
    expect(metrics.titleButtons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ text: 'Feedbackbogen', clipped: false }),
        expect.objectContaining({ text: 'Bewertungsbogen', clipped: false }),
        expect.objectContaining({ text: 'Benutzerdefiniert', clipped: false }),
      ])
    );
  });

  test('Sheet insertion actions fit narrow preview widths', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 840, height: 720 });
    await page.reload();

    const row = page.locator('.a4-sheet-builder').first();
    await expect(row).toBeVisible();

    const metrics = await row.evaluate((element) => {
      const buttons = Array.from(element.querySelectorAll<HTMLElement>('.a4-add-block'));
      const rowRect = element.getBoundingClientRect();
      const buttonRects = buttons.map(button => button.getBoundingClientRect());

      return {
        rowOverflow: element.scrollWidth - element.clientWidth,
        buttonRights: buttonRects.map(rect => rect.right),
        buttonCount: buttons.length,
        rowRight: rowRect.right,
        buttonClipped: buttons.some(button => button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1),
      };
    });

    expect(metrics.rowOverflow).toBeLessThanOrEqual(1);
    expect(metrics.buttonCount).toBe(1);
    expect(metrics.buttonRights.every(right => right <= metrics.rowRight + 1)).toBe(true);
    expect(metrics.buttonClipped).toBe(false);
  });

  test('Mobile preview fits A4 page without horizontal scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.reload();
    await page.locator('#sheet-preview-toggle').click();

    const metrics = await page.evaluate(() => {
      const preview = document.querySelector<HTMLElement>('.preview-pane-inner');
      const pageEl = document.querySelector<HTMLElement>('.a4-page');
      return {
        previewOverflow: preview ? preview.scrollWidth - preview.clientWidth : 0,
        pageRight: pageEl?.getBoundingClientRect().right ?? 0,
        viewport: window.innerWidth,
      };
    });

    expect(metrics.previewOverflow).toBeLessThanOrEqual(1);
    expect(metrics.pageRight).toBeLessThanOrEqual(metrics.viewport + 1);
  });

  test('Mobile primary controls meet minimum touch target size', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();

    const problems = await page.evaluate(() => {
      const selectors = [
        '#language-switch',
        '.a4-add-block',
        '.a4-edit-block',
        '#sheet-preview-toggle',
        '.title-segment__opt',
        '.btn-small',
        '.btn-icon',
        '.header-field-drag-handle',
        '.header-info [data-creator-menu-trigger]',
        '.bmc-link',
        '.github-link',
      ];
      return selectors.flatMap((selector) =>
        Array.from(document.querySelectorAll<HTMLElement>(selector))
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              (rect.width < 44 || rect.height < 44)
            );
          })
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return {
              selector,
              text: element.textContent?.trim() || element.getAttribute('aria-label'),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            };
          })
      );
    });

    expect(problems).toEqual([]);
  });
});

test.describe('Language Switching', () => {
  test('keeps title segment labels readable in German and Dutch', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const language of ['de', 'nl']) {
      await page.goto('/');
      await openDocumentSettings(page);
      await page.evaluate((languageCode) => {
        window.localStorage.clear();
        window.localStorage.setItem('bbk:onboarding-dismissed', '1');
        window.localStorage.setItem('bbk:lang', languageCode);
      }, language);
      await page.goto('/');

      await expect(page.locator('.title-segment__opt')).toHaveCount(3);

      const metrics = await page.evaluate(() => {
        const segment = document.querySelector<HTMLElement>('.title-segment');
        const buttons = Array.from(
          document.querySelectorAll<HTMLElement>('.title-segment__opt')
        ).map((button) => ({
          text: button.textContent?.trim(),
          clipped:
            button.scrollWidth > button.clientWidth + 1 ||
            button.scrollHeight > button.clientHeight + 1,
        }));

        return {
          display: segment ? getComputedStyle(segment).display : null,
          buttons,
        };
      });

      expect(['flex', 'grid']).toContain(metrics.display);
      expect(metrics.buttons).toHaveLength(3);
      expect(metrics.buttons.every(({ clipped }) => !clipped)).toBe(true);
    }
  });

  test.describe('catalog network failures', () => {
    test.use({ serviceWorkers: 'block' });

    test('missing locale catalogs preserve the current language and preview criteria', async ({ page }) => {
      await page.goto('/');
      await addSheetBlock(page, 'area', 'Präsentation', ['Körpersprache und Blickkontakt']);
      for (const file of ['categories.json', 'product-formats.json', 'scales.json']) {
        const pattern = '**/content/en/' + file;
        await page.route(pattern, route => route.abort());
        await page.locator('#language-switch').selectOption('en');
        await expect(page.locator('#language-switch')).toHaveValue('de');
        await expect(page.locator('#language-switch')).toBeEnabled();
        await expect(page.locator('.a4-item')).toContainText('Körpersprache');
        await expect(page.locator('html')).toHaveAttribute('lang', 'de');
        await page.unroute(pattern);
      }
      await page.locator('#language-switch').selectOption('en');
      await expect(page.locator('.a4-item')).toContainText('Body language');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
  });

  test('language changes preserve the project, drafts and undo when storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new Error('blocked'); };
    });
    await page.goto('/');
    await addSheetBlock(page, 'area', 'Allgemein', ['Rechtzeitige Abgabe']);
    for (const language of ['nl', 'fr', 'en']) {
      await page.locator('#language-switch').selectOption(language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('.a4-item')).toBeVisible();
    }
    await page.locator('#history-undo').click();
    await expect(page.locator('.a4-item')).toHaveCount(0);
  });

  test('switches UI and content JSON language', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.clear();
      window.localStorage.setItem('bbk:onboarding-dismissed', '1');
      window.localStorage.setItem('bbk:lang', 'de');
    });
    await page.goto('/');

    await page.locator('#language-switch').selectOption('en');
    await page.waitForLoadState('load');

    await expect(page.locator('.app-footer-note')).toHaveText(
      'Your feedback form is processed locally in your browser.'
    );
    await page.locator('.a4-add-block').click();
    await page.getByRole('dialog').locator('.a4-block-type-choices button').first().click();
    await expect(page.locator('.a4-block-dialog')).toContainText('General');
    await page.locator('.a4-block-dialog [aria-label="Close"]').click();
  });

  test('keeps English header field labels readable', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      window.localStorage.clear();
      window.localStorage.setItem('bbk:onboarding-dismissed', '1');
      window.localStorage.setItem('bbk:lang', 'en');
    });
    await page.goto('/');

    await openDocumentSettings(page);
    const metrics = await page.locator('#kd-label-learngroup').evaluate(
      (input) => {
        const label = input.closest('.kd-field')?.querySelector('label');
        return {
          clientWidth: input.clientWidth,
          scrollWidth: input.scrollWidth,
          labelText: label?.textContent?.trim(),
          labelVisible: label
            ? getComputedStyle(label).position !== 'absolute'
            : false,
        };
      }
    );

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.labelText).toBe('Field');
    expect(metrics.labelVisible).toBe(true);
  });
});
