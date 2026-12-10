import { expect, test } from '@playwright/test';

test('all public routes return crawlable HTML with reciprocal language links', async ({ request }) => {
  const languages = ['de', 'en', 'fr', 'es', 'nl'];
  const routes = ['', 'help', 'kontakt', 'examples', 'about', 'support', 'agb', 'privacy', 'imprint'];
  const routePath = (language: string, route: string) =>
    `${language === 'de' ? '' : `/${language}`}${route ? `/${route}` : ''}` || '/';

  for (const language of languages) {
    for (const route of routes) {
      const path = routePath(language, route);
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()['content-type'], path).toContain('text/html');
      const html = await response.text();
      expect(html, path).toContain(`<html lang="${language}">`);
      expect((html.match(/<h1(?:\s|>)/g) ?? []).length, path).toBe(1);
      expect(html, path).toContain(`<link rel="canonical" href="https://fbg.haak3.de${path}" />`);
      for (const alternative of languages) {
        expect(html, `${path}: ${alternative}`).toContain(
          `hreflang="${alternative}" href="https://fbg.haak3.de${routePath(alternative, route)}"`
        );
      }
    }
  }

  for (const path of ['/actuator/trace', '/server.sh']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test('public content and metadata are available without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto(`${baseURL}/fr/examples`);
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('.seo-shell h1')).toHaveText('Exemples');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://fbg.haak3.de/fr/examples');
  await expect(page.locator('link[hreflang="de"]')).toHaveAttribute('href', 'https://fbg.haak3.de/examples');
  await expect(page.locator('.seo-shell h2')).toHaveCount(3);
  const missing = await page.goto(`${baseURL}/actuator/trace`);
  expect(missing?.status()).toBe(404);
  await context.close();
});

test('language choice changes the content URL and client metadata', async ({ page }) => {
  await page.goto('/');
  await page.locator('#language-switch').selectOption('en');
  await expect(page).toHaveURL(/\/en$/);
  await page.locator('.header-info [data-creator-menu-trigger]').click();
  await page.locator('.header-info [data-app-route="help"]').click();
  await expect(page).toHaveURL(/\/en\/help$/);
  await expect(page.locator('#content-page h1')).toHaveText('Help');
  await expect(page).toHaveTitle('Help – Feedbackbogen-Generator');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://fbg.haak3.de/en/help');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#content-page h1')).toHaveText('Help');
});

test('each language exposes three distinct example starts', async ({ page }) => {
  page.on('dialog', dialog => dialog.accept());
  for (const language of ['de', 'en', 'fr', 'es', 'nl']) {
    await page.goto(language === 'de' ? '/examples' : `/${language}/examples`);
    await expect(page.locator('#content-page [data-example]')).toHaveCount(3);
    for (const example of ['presentation', 'podcast', 'project']) {
      await expect(page.locator(`#content-page [data-example="${example}"]`)).toBeVisible();
    }
    await page.locator('#content-page [data-example="podcast"]').click();
    await expect(page).toHaveURL(language === 'de' ? /\/$/ : new RegExp(`/${language}$`));
    await expect(page.locator('.a4-item')).toHaveCount(5);
  }
});

test('German examples render emphasis and a separate action for each example', async ({ page, request }) => {
  const response = await request.get('/examples');
  const html = await response.text();
  expect(html).toContain('<strong>Körpersprache:</strong>');
  expect(html).not.toContain('**Körpersprache:**');

  await page.goto('/examples');
  await expect(page.locator('#content-page strong')).toContainText(['Körpersprache:', 'Einbezug des Publikums:', 'Sprachlicher Ausdruck:']);
  await expect(page.locator('#content-page [data-example]')).toHaveCount(3);
  await expect(page.locator('#content-page')).not.toContainText('**Körpersprache:**');
});

test('translated legal notices link to the German original and remain printable', async ({ page, request, browserName }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const language of ['en', 'fr', 'es', 'nl']) {
    for (const route of ['agb', 'privacy', 'imprint']) {
      const path = `/${language}/${route}`;
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(await response.text(), path).toContain(`href="/${route}"`);

      await page.goto(path);
      const notice = page.locator('#content-page h1 + p');
      await expect(notice).toBeVisible();
      await expect(notice.locator(`a[href="/${route}"]`)).toBeVisible();
      await expect(notice.locator(`a[href="/${route}"]`)).toHaveAccessibleName(/.+/);
      await expect(notice).toContainText(/AI|intelligence artificielle|inteligencia artificial|door AI/i);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path).toBe(true);
      await page.emulateMedia({ media: 'print' });
      await expect(notice).toBeVisible();
      if (browserName === 'chromium' && language === 'en' && route === 'agb') {
        const pdf = await page.pdf({ preferCSSPageSize: true });
        expect(pdf.length).toBeGreaterThan(1000);
      }
      await page.emulateMedia({ media: 'screen' });
    }
  }
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/en/privacy');
    await expect(page.locator('#content-page h1 + p a[href="/privacy"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px`).toBe(true);
  }
});
