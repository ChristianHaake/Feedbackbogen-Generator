import fs from 'node:fs/promises';

import { expect, test } from '@playwright/test';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';

test('exported project imports again and document downloads contain its criterion', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('bbk:onboarding-dismissed', '1');
    localStorage.setItem('bbk:lang', 'de');
  });
  await page.goto('/');

  await page.locator('.a4-add-block').click();
  const picker = page.locator('dialog.a4-block-dialog:visible');
  await picker.getByRole('button', { name: '+ Bewertungsbereich' }).click();
  await picker.getByRole('button', { name: 'Allgemein', exact: true }).click();
  await picker.locator('.a4-block-item').filter({ hasText: 'Rechtzeitige Abgabe' })
    .getByRole('checkbox').check();
  await picker.locator('.a4-block-done').click();
  await expect(page.locator('.a4-item')).toContainText('Rechtzeitige Abgabe');

  await page.locator('.a4-edit-document').click();
  await page.locator('[data-title-mode="custom"]').click();
  await page.locator('#document-title-custom').fill('Dateitest Feedbackbogen');
  await page.locator('#kd-value-name').fill('Erika Mustermann');
  await page.locator('#sheet-inspector-close').click();

  await page.locator('.project-menu [data-creator-action-trigger]').click();
  const projectDownload = page.waitForEvent('download');
  await page.locator('#config-save').click();
  const project = await projectDownload;
  expect(project.suggestedFilename()).toMatch(/\.json$/);
  const projectPath = await project.path();
  expect(projectPath).toBeTruthy();
  const saved = JSON.parse(await fs.readFile(projectPath!, 'utf8'));
  expect(saved.format).toBe('feedbackbogen-generator');
  expect(saved.documentTitle.custom).toBe('Dateitest Feedbackbogen');
  expect(saved.selectedItems).toContainEqual({ categoryId: 'allgemeine', itemId: 'abgabe' });

  // Import the actual browser download in a fresh document, not a hand-built fixture.
  await page.goto('/');
  const chooserPromise = page.waitForEvent('filechooser');
  await page.locator('.project-menu [data-creator-action-trigger]').click();
  await page.locator('#config-load').click();
  const chooser = await chooserPromise;
  await chooser.setFiles(projectPath!);
  await expect(page.locator('.a4-title .sheet-inline-edit')).toHaveText('Dateitest Feedbackbogen');
  await expect(page.locator('.a4-item')).toContainText('Rechtzeitige Abgabe');
  await expect(page.locator('.a4-hf-row:has-text("Name:") .a4-hf-value'))
    .toHaveText('Erika Mustermann');

  for (const [format, extension] of [
    ['pdf-print', 'pdf'], ['pdf-fillable', 'pdf'], ['docx', 'docx'],
    ['xlsx', 'xlsx'], ['odt', 'odt'],
  ] as const) {
    await page.locator('.export-menu [data-creator-action-trigger]').click();
    const downloadPromise = page.waitForEvent('download');
    await page.locator(`[data-export-format="${format}"]:visible`).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`));
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const bytes = await fs.readFile(downloadPath!);
    expect(bytes.length).toBeGreaterThan(100);

    if (extension === 'pdf') {
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getPageCount()).toBeGreaterThan(0);
      if (format === 'pdf-fillable') expect(pdf.getForm().getFields().length).toBeGreaterThan(0);
      continue;
    }

    const archive = await JSZip.loadAsync(bytes);
    const contentPath = format === 'docx' ? 'word/document.xml'
      : format === 'xlsx' ? 'xl/worksheets/sheet1.xml' : 'content.xml';
    const contentFile = archive.file(contentPath);
    expect(contentFile, `${format}: ${contentPath}`).not.toBeNull();
    const content = await contentFile!.async('string');
    if (format === 'xlsx') {
      const allXml = await Promise.all(Object.entries(archive.files)
        .filter(([name]) => name.endsWith('.xml'))
        .map(([, file]) => file.async('string')));
      expect(allXml.join('\n')).toContain('Rechtzeitige Abgabe');
    } else {
      expect(content).toContain('Rechtzeitige Abgabe');
      expect(content).toContain('Dateitest Feedbackbogen');
    }
  }
});
