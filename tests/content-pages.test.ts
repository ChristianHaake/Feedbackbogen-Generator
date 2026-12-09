import { describe, expect, it } from 'vitest';
import { createElement } from 'react';

import { contentPages, languageFromPath, localizedPath, routeFromPath, type ContentPageId } from '@/content-pages';
import { ContentPage, GeneratorShell } from '@/ui/react-shell';
import { renderView } from '@/ui/react-view';

function renderLayout() {
  const host = document.createElement('div');
  renderView(host, createElement(GeneratorShell, { onLanguageChange: () => undefined }));
  return host;
}

function renderContentPage(host: HTMLElement, pageId: ContentPageId, markdown: string) {
  renderView(host, createElement(ContentPage, { pageId, markdown }));
}

describe('help content page', () => {
  it('renders localized safe external Markdown links without enabling script links', () => {
    const container = document.createElement('div');
    renderContentPage(container, 'support', '# Unterstützen\n\n[Kaffee spendieren](https://www.buymeacoffee.com/Haake) [Unsafe](javascript:alert(1))');
    const link = container.querySelector<HTMLAnchorElement>('a[href="https://www.buymeacoffee.com/Haake"]')!;
    expect(link.textContent).toBe('Kaffee spendieren');
    expect(link.target).toBe('_blank');
    expect(link.rel).toBe('noopener noreferrer');
    expect(link.closest('p')!.textContent).toBe('Kaffee spendieren [Unsafe](javascript:alert(1))');
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it('registers and resolves the help route', () => {
    expect(contentPages.help).toEqual({ title: 'Hilfe', file: 'help.md', path: '/help' });
    expect(routeFromPath('/help')).toBe('help');
    expect(routeFromPath('/help/')).toBe('help');
  });

  it('registers and resolves the contact route', () => {
    expect(contentPages.contact).toEqual({ title: 'Kontakt', file: 'contact.md', path: '/kontakt' });
    expect(routeFromPath('/kontakt')).toBe('contact');
    expect(routeFromPath('/en/kontakt/')).toBe('contact');
    expect(localizedPath('contact', 'de')).toBe('/kontakt');
    expect(localizedPath('contact', 'fr')).toBe('/fr/kontakt');
  });

  it('keeps the content routes in the footer navigation and in the header menu', () => {
    const layout = renderLayout();
    const footer = layout.querySelector('.app-footer')!;
    const footerRoutes = Array.from(footer.querySelectorAll<HTMLAnchorElement>('[data-app-route]')).map(link => link.dataset.appRoute);
    expect(footerRoutes).toEqual(['support', 'help', 'contact', 'examples', 'about', 'terms', 'privacy', 'imprint']);
    const menuRoutes = Array.from(layout.querySelectorAll<HTMLAnchorElement>('#header-info-menu [data-app-route]')).map(link => link.dataset.appRoute);
    for (const route of ['help', 'contact', 'examples', 'about', 'terms', 'privacy', 'imprint', 'support']) {
      expect(menuRoutes).toContain(route);
    }
    expect(footer.querySelectorAll('nav')).toHaveLength(1);
    const moreApps = footer.querySelector<HTMLAnchorElement>('a.creator-more-apps')!;
    expect(moreApps.href).toBe('https://haak3.de/apps-fur-die-schule/');
    expect(moreApps.target).toBe('_blank');
    expect(moreApps.rel).toContain('noopener');
  });

  it('registers and resolves the support route', () => {
    expect(contentPages.support).toEqual({ title: 'Unterstützen', file: 'support.md', path: '/support' });
    expect(routeFromPath('/support')).toBe('support');
    expect(routeFromPath('/support/')).toBe('support');
  });

  it('keeps content and locale in stable URLs', () => {
    expect(localizedPath('generator', 'fr')).toBe('/fr');
    expect(localizedPath('help', 'fr')).toBe('/fr/help');
    expect(localizedPath('help', 'de')).toBe('/help');
    expect(languageFromPath('/fr/help')).toBe('fr');
    expect(languageFromPath('/help')).toBe('de');
    expect(routeFromPath('/fr/help/')).toBe('help');
  });

  it('renders content links in the header menu and support in the footer', () => {
    const layout = renderLayout();
    const menuLinks = Array.from(layout.querySelectorAll<HTMLAnchorElement>('#header-info-menu [data-app-route]'));

    expect(menuLinks.map((link) => link.textContent)).toEqual([
      'Hilfe',
      'Kontakt',
      'Beispiele',
      'Über das Projekt',
      'Unterstützen',
      'Hinweise zur Nutzung',
      'Datenschutz',
      'Impressum'
    ]);
    expect(layout.querySelector('.footer-identity .bmc-link')?.textContent).toBe('Unterstützen');
    const footerNavLinks = Array.from(layout.querySelectorAll<HTMLAnchorElement>('.app-footer .app-footer-nav [data-app-route]'));
    expect(footerNavLinks.map((link) => link.textContent)).toEqual(['Hilfe', 'Kontakt', 'Beispiele', 'Über das Projekt']);
    const footerLegalLinks = Array.from(layout.querySelectorAll<HTMLAnchorElement>('.app-footer .app-footer-legal [data-app-route]'));
    expect(footerLegalLinks.map((link) => link.textContent)).toEqual(['Hinweise zur Nutzung', 'Datenschutz', 'Impressum']);
    expect(menuLinks[0].href).toMatch(/\/help$/);
    expect(menuLinks[0].dataset.appRoute).toBe('help');

    const repoLink = layout.querySelector<HTMLAnchorElement>('.app-footer a[href*="github.com"]');
    expect(repoLink).not.toBeNull();
    expect(repoLink!.href).toMatch(/github\.com\/ChristianHaake\/Feedbackbogen-Generator$/);
    expect(repoLink!.target).toBe('_blank');
    expect(repoLink!.rel).toContain('noopener');
  });

  it('exposes the workflow action bar that routing toggles per route', () => {
    // main.ts queries '.action-bar' and toggles its `hidden` on route change;
    // this guards that selector contract (a mismatch crashes at load, not in unit tests).
    const layout = renderLayout();
    const actionBar = layout.querySelector('.action-bar');
    expect(actionBar).not.toBeNull();
    expect(layout.querySelector('#project-menu #config-save')).not.toBeNull();
    expect(layout.querySelector('.action-bar--floating #project-menu')).not.toBeNull();
    expect(layout.querySelector('.app-header #project-menu')).toBeNull();
    expect(layout.querySelector('.action-bar--floating #project-menu')).not.toBeNull();
    expect(layout.querySelector('.app-header #project-menu')).toBeNull();
    expect(actionBar!.querySelector('#sheet-preview-toggle')).not.toBeNull();
    expect(actionBar!.querySelector('#export-menu')).not.toBeNull();
  });

  it('links the header brand back to the generator route', () => {
    const brand = renderLayout().querySelector<HTMLAnchorElement>('.app-header .brand');
    expect(brand).not.toBeNull();
    expect(brand!.dataset.appRoute).toBe('generator');
  });
});

describe('Markdown rendering', () => {
  it('renders indented headings and consumes incomplete headings as text', () => {
    const container = document.createElement('div');
    renderContentPage(container, 'help', '   # Hilfe\n\n  ## Details\n\n#   \nWeiterer Text\n\n-   \nNach Liste');

    expect(container.querySelector('h1')?.textContent).toBe('Hilfe');
    expect(container.querySelector('h2')?.textContent).toBe('Details');
    expect(container.querySelector('p')?.textContent).toBe('#Weiterer Text');
    expect(container.querySelector('li')?.textContent).toBe('');
    expect(container.querySelector('p:last-child')?.textContent).toBe('Nach Liste');
  });

  it('renders raw HTML as text without creating executable elements', () => {
    const container = document.createElement('div');
    const raw = '<script>alert(1)</script>\n<img src=x onerror=alert(1)>';
    renderContentPage(container, 'help', `# Hilfe\n\n${raw}`);

    expect(container.querySelector('script, img, [onerror]')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('collapsible editor sections', () => {
  it('keeps legacy controls hidden and exposes document controls in the sheet inspector', () => {
    const layout = renderLayout();
    expect(layout.querySelector('.legacy-editor-controls')?.hasAttribute('hidden')).toBe(true);
    expect(layout.querySelector('#sheet-inspector')).not.toBeNull();
    expect(layout.querySelector('.sheet-document-settings #document-title-form')).not.toBeNull();
    expect(layout.querySelector('.sheet-document-settings #kopfdaten-form')).not.toBeNull();
    expect(layout.querySelector('.sheet-document-settings #footer-fields')).not.toBeNull();
  });

  it('leaves the mobile export block non-collapsible', () => {
    const exportPane = renderLayout().querySelector<HTMLElement>('.mobile-export-pane');
    expect(exportPane).not.toBeNull();
    expect(exportPane!.querySelector('.section-toggle')).toBeNull();
    expect(exportPane!.querySelector('[data-section-id]')).toBeNull();
  });
});
