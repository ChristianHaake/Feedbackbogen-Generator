import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const origin = 'https://fbg.haak3.de';
const languages = ['de', 'en', 'fr', 'es', 'nl'];
const pages = {
  help: '/help', contact: '/kontakt', examples: '/examples', about: '/about', support: '/support',
  terms: '/agb', privacy: '/privacy', imprint: '/imprint',
};
const files = {
  help: 'help.md', contact: 'contact.md', examples: 'examples.md', about: 'about.md', support: 'support.md',
  terms: 'terms.md', privacy: 'privacy.md', imprint: 'imprint.md',
};
const home = JSON.parse(await fs.readFile(path.join(root, 'src/seo-home.json'), 'utf8'));
const fixedDescriptions = JSON.parse(await fs.readFile(path.join(root, 'src/seo-descriptions.json'), 'utf8'));
const footerLabels = {
  de: { help: 'Hilfe', contact: 'Kontakt', examples: 'Beispiele', about: 'Über das Projekt', support: 'Unterstützen', terms: 'Hinweise zur Nutzung', privacy: 'Datenschutz', imprint: 'Impressum', moreApps: 'Weitere Apps', legal: 'Rechtliches', information: 'Information' },
  en: { help: 'Help', contact: 'Contact', examples: 'Examples', about: 'About the project', support: 'Support', terms: 'Usage notes', privacy: 'Privacy', imprint: 'Legal notice', moreApps: 'More apps', legal: 'Legal', information: 'Information' },
  fr: { help: 'Aide', contact: 'Contact', examples: 'Exemples', about: 'À propos du projet', support: 'Soutenir', terms: 'Conseils d’utilisation', privacy: 'Confidentialité', imprint: 'Mentions légales', moreApps: 'Autres applications', legal: 'Mentions légales', information: 'Informations' },
  es: { help: 'Ayuda', contact: 'Contacto', examples: 'Ejemplos', about: 'Sobre el proyecto', support: 'Apoyar', terms: 'Indicaciones de uso', privacy: 'Privacidad', imprint: 'Aviso legal', moreApps: 'Más aplicaciones', legal: 'Información legal', information: 'Información' },
  nl: { help: 'Help', contact: 'Contact', examples: 'Voorbeelden', about: 'Over het project', support: 'Ondersteunen', terms: 'Toelichting bij het gebruik', privacy: 'Privacy', imprint: 'Colofon', moreApps: 'Meer apps', legal: 'Juridisch', information: 'Informatie' },
};
const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
const branch = process.env.CF_PAGES_BRANCH;
const noindex = process.env.SEO_NOINDEX === '1' || Boolean(branch && !['main', 'master'].includes(branch));

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function routePath(page, language) {
  const prefix = language === 'de' ? '' : `/${language}`;
  return page === 'home' ? prefix || '/' : `${prefix}${pages[page]}`;
}

function renderPlain(text) {
  return escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function renderInline(text, language) {
  const linkPattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:apps@haak3\.de(?:\?subject=[^\s)]*)?|\/agb)\)|(https?:\/\/[^\s]+)/g;
  let html = '';
  let last = 0;
  for (const match of text.matchAll(linkPattern)) {
    html += renderPlain(text.slice(last, match.index));
    const rawHref = match[2] ?? match[3];
    const germanLegalPage = /^https:\/\/fbg\.haak3\.de\/(agb|privacy|imprint)$/.exec(rawHref);
    const href = germanLegalPage ? `/${germanLegalPage[1]}` : rawHref === '/agb' ? routePath('terms', language) : rawHref;
    const label = match[1] ?? rawHref;
    const external = /^https?:/.test(href);
    html += `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${renderPlain(label)}</a>`;
    last = match.index + match[0].length;
  }
  return html + renderPlain(text.slice(last));
}

function renderMarkdown(markdown, language) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      blocks.push(`<h${heading[1].length}>${renderInline(heading[2], language)}</h${heading[1].length}>`);
      i++;
      continue;
    }
    if (/^-\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^-\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^-\s+/, ''), language)}</li>`);
        i++;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    const paragraph = [];
    while (i < lines.length && lines[i].trim() && !/^(?:#{1,3}\s+|-\s+)/.test(lines[i].trim())) {
      paragraph.push(renderInline(lines[i].trim(), language));
      i++;
    }
    blocks.push(`<p>${paragraph.join('<br>')}</p>`);
  }
  return blocks.join('\n');
}

function summary(markdown) {
  const paragraphs = markdown.split(/\n\s*\n/).map(part => part.trim());
  const text = paragraphs.find(part => part.length >= 100 && !/^(?:#|-\s)/.test(part))
    ?? paragraphs.find(part => part && !/^(?:#|-\s)/.test(part)) ?? '';
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').slice(0, 170);
}

function renderHead(base, { title, description, language, page }) {
  const canonical = `${origin}${routePath(page, language)}`;
  const alternates = languages.map(code => `<link rel="alternate" hreflang="${code}" href="${origin}${routePath(page, code)}" />`).join('\n    ');
  return base
    .replace('<html lang="de">', `<html lang="${language}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)} – Feedbackbogen-Generator</title>`)
    .replace('</head>', `    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}" />
    <link rel="canonical" href="${canonical}" />
    ${alternates}
    <link rel="alternate" hreflang="x-default" href="${origin}${routePath(page, 'de')}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
  </head>`);
}

async function writePage(page, language) {
  const route = routePath(page, language);
  let title;
  let description;
  let main;
  if (page === 'home') {
    title = home[language].title;
    description = home[language].description;
    main = `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><p><a href="${route}#workspace-preview">${escapeHtml(home[language].editorLink)}</a></p>`;
  } else {
    const source = path.join(root, 'content', language === 'de' ? '' : language, files[page]);
    const markdown = await fs.readFile(source, 'utf8');
    title = /^#\s+(.+)$/m.exec(markdown)?.[1] ?? page;
    description = fixedDescriptions[language][page] ?? (summary(markdown) || title);
    main = renderMarkdown(markdown, language);
  }
  const labels = footerLabels[language];
  const infoPages = ['help', 'contact', 'examples', 'about'];
  const legalPages = ['terms', 'privacy', 'imprint'];
  const infoLinks = infoPages.map(id => `<a href="${routePath(id, language)}">${escapeHtml(labels[id])}</a>`).join('');
  const legalLinks = legalPages.map(id => `<a href="${routePath(id, language)}">${escapeHtml(labels[id])}</a>`).join('');
  const body = `<div id="app">
<header class="seo-header"><a class="seo-brand" href="${routePath('home', language)}"><img src="/logo-wide.png" alt="Feedbackbogen-Generator" width="160" height="40" /><span class="seo-brand-name">Feedbackbogen-Generator</span></a></header>
<main class="seo-shell">${main}</main>
<footer class="seo-footer"><nav class="seo-footer-nav" aria-label="${escapeHtml(labels.information)}">${infoLinks}</nav><a class="seo-footer-support" href="${routePath('support', language)}">${escapeHtml(labels.support)}</a><a class="seo-footer-more-apps" href="https://haak3.de/apps-fur-die-schule/" target="_blank" rel="noopener noreferrer">${escapeHtml(labels.moreApps)}</a><div class="seo-footer-legal">${legalLinks}</div><a class="seo-footer-github" href="https://github.com/ChristianHaake/Feedbackbogen-Generator" target="_blank" rel="noopener noreferrer">GitHub</a><p class="seo-footer-attribution"><a href="https://haak3.de/">haak3</a></p></footer>
</div>`;
  const html = renderHead(template, { title, description, language, page }).replace('<div id="app"></div>', body);
  const output = route === '/' ? path.join(dist, 'index.html') : path.join(dist, `${route.slice(1)}.html`);
  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.writeFile(output, html);
}

for (const language of languages) {
  for (const page of ['home', ...Object.keys(pages)]) await writePage(page, language);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${languages.flatMap(language => ['home', ...Object.keys(pages)].map(page => `  <url><loc>${origin}${routePath(page, language)}</loc>${languages.map(code => `<xhtml:link rel="alternate" hreflang="${code}" href="${origin}${routePath(page, code)}" />`).join('')}</url>`)).join('\n')}\n</urlset>\n`;
await fs.writeFile(path.join(dist, 'sitemap.xml'), sitemap);
if (noindex) {
  const headersFile = path.join(dist, '_headers');
  const headers = await fs.readFile(headersFile, 'utf8');
  if (!headers.startsWith('/*\n')) throw new Error('Expected global security headers block');
  await fs.writeFile(headersFile, headers.replace('/*\n', '/*\n  X-Robots-Tag: noindex, nofollow\n'));
}
console.log(`Built ${languages.length * (Object.keys(pages).length + 1)} SEO pages${noindex ? ' with noindex' : ''}.`);
