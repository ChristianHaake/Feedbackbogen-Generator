import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const languages = ['de', 'en', 'fr', 'es', 'nl'];
const routes = ['', 'help', 'kontakt', 'examples', 'about', 'support', 'agb', 'privacy', 'imprint'];
const host = 'https://fbg.haak3.de';
const branch = process.env.CF_PAGES_BRANCH;
const noindex = process.env.SEO_NOINDEX === '1' || Boolean(branch && !['main', 'master'].includes(branch));
const routePath = (language, route) => `${language === 'de' ? '' : `/${language}`}${route ? `/${route}` : ''}` || '/';

for (const language of languages) {
  for (const route of routes) {
    const urlPath = routePath(language, route);
    const file = urlPath === '/' ? 'index.html' : `${urlPath.slice(1)}.html`;
    const html = await fs.readFile(path.join(dist, file), 'utf8');
    assert.match(html, new RegExp(`<html lang="${language}">`), file);
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, `${file}: exactly one static h1`);
    assert.match(html, /<meta name="description" content=".{30,}"/, file);
    assert.ok(html.includes(`<link rel="canonical" href="${host}${urlPath}" />`), `${file}: canonical`);
    assert.ok(html.includes(`<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}" />`), `${file}: robots`);
    for (const alternative of languages) {
      assert.ok(html.includes(`hreflang="${alternative}" href="${host}${routePath(alternative, route)}"`), `${file}: ${alternative} alternate`);
    }
  }
}

const sitemap = await fs.readFile(path.join(dist, 'sitemap.xml'), 'utf8');
assert.equal((sitemap.match(/<url>/g) ?? []).length, languages.length * routes.length);
assert.match(await fs.readFile(path.join(dist, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/fbg\.haak3\.de\/sitemap\.xml/);
assert.match(await fs.readFile(path.join(dist, '404.html'), 'utf8'), /name="robots" content="noindex"/);
assert.equal((await fs.readFile(path.join(root, 'wrangler.jsonc'), 'utf8')).includes('"not_found_handling": "404-page"'), true);
await assert.rejects(fs.access(path.join(dist, '_redirects')));
const headers = await fs.readFile(path.join(dist, '_headers'), 'utf8');
assert.equal((headers.match(/^\/\*$/gm) ?? []).length, 1, 'one global headers block');
assert.match(headers, /Content-Security-Policy:/, 'global security headers remain present');
if (noindex) assert.match(headers, /X-Robots-Tag: noindex, nofollow/);
console.log(`Verified ${languages.length * routes.length} SEO pages, sitemap and 404 configuration.`);
