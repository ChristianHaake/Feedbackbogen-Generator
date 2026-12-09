import { Fragment, type ReactNode } from 'react';

import { strings } from '@/strings';
import type { ContentPageId } from '@/content-pages';
import { localizedPath } from '@/content-pages';
import { currentLanguage } from '@/strings';

const headingPattern = /^(#{1,3})\s+(.+)$/;
const bulletPattern = /^-\s+/;

function formattedText(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(/\*\*([^*]+)\*\*/g)) {
    if (match.index! > last) parts.push(text.slice(last, match.index));
    parts.push(<strong key={match.index}>{match[1]}</strong>);
    last = match.index! + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

const platformIcons: { host: string; icon: ReactNode }[] = [
  {
    host: 'linkedin.com',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" focusable="false">
        <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6.5 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.4c0-1.3-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21h-4V9Z" />
      </svg>
    ),
  },
  {
    host: 'instagram.com',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" focusable="false">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    host: 'threads.com',
    icon: (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" focusable="false">
        <circle cx="12" cy="12" r="4" />
        <path d="M16 12v1.5a3.5 3.5 0 0 1-7 0V12a3 3 0 0 1 6 0v2.5a1.5 1.5 0 0 1-3 0V12" />
      </svg>
    ),
  },
];

function platformIcon(href: string): ReactNode | null {
  const match = platformIcons.find(entry => href.includes(entry.host));
  return match ? match.icon : null;
}

function inlineContent(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Only the site's feedback address and explicit web links are linkified.
  const links =
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:apps@haak3\.de(?:\?subject=[^\s)]*)?|\/agb)\)|(https?:\/\/[^\s]+)/g;
  let last = 0;
  for (const match of text.matchAll(links)) {
    const start = match.index!;
    if (start > last) nodes.push(...formattedText(text.slice(last, start)));
    const href = match[2] ?? match[3];
    const germanLegalPage = /^https:\/\/fbg\.haak3\.de\/(agb|privacy|imprint)$/.exec(href);
    const targetHref = germanLegalPage ? `/${germanLegalPage[1]}` : href;
    const external = href.startsWith('http') && !germanLegalPage;
    const icon = platformIcon(href);
    nodes.push(
      <a
        key={start}
        className={icon ? 'contact-profile-link' : undefined}
        href={href === '/agb' ? localizedPath('terms', currentLanguage) : targetHref}
        data-app-route={href === '/agb' ? 'terms' : undefined}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
      >
        {icon}
        {formattedText(match[1] ?? href)}
      </a>
    );
    last = start + match[0].length;
  }
  if (last < text.length) nodes.push(...formattedText(text.slice(last)));
  return nodes;
}

function markdownBlocks(markdown: string, fallbackTitle: string, includeTitleId = true): ReactNode[] {
  const blocks: ReactNode[] = [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let hasTitle = false;
  let line = 0;
  while (line < lines.length) {
    const start = line;
    const trimmed = lines[line].trim();
    if (!trimmed) {
      line++;
      continue;
    }
    const heading = headingPattern.exec(trimmed);
    if (heading) {
      const Heading =
        heading[1].length === 1 ? 'h1' : heading[1].length === 2 ? 'h2' : 'h3';
      const id = !hasTitle && includeTitleId ? 'content-page-title' : undefined;
      hasTitle = true;
      blocks.push(
        <Heading key={start} id={id}>
          {inlineContent(heading[2].trim())}
        </Heading>
      );
      line++;
      continue;
    }
    if (bulletPattern.test(lines[line].trimStart())) {
      const items: ReactNode[] = [];
      while (
        line < lines.length &&
        bulletPattern.test(lines[line].trimStart())
      ) {
        items.push(
          <li key={line}>
            {inlineContent(lines[line].trimStart().replace(bulletPattern, ''))}
          </li>
        );
        line++;
      }
      blocks.push(<ul key={start}>{items}</ul>);
      continue;
    }
    const paragraph: ReactNode[] = [];
    while (
      line < lines.length &&
      lines[line].trim() &&
      !headingPattern.test(lines[line].trim()) &&
      !bulletPattern.test(lines[line].trimStart())
    ) {
      paragraph.push(
        <Fragment key={line}>
          {line > start && <br />}
          {inlineContent(lines[line].trimEnd())}
        </Fragment>
      );
      line++;
    }
    blocks.push(<p key={start}>{paragraph}</p>);
  }
  if (!hasTitle)
    blocks.unshift(
      <h1 key="title" id={includeTitleId ? 'content-page-title' : undefined}>
        {fallbackTitle}
      </h1>
    );
  return blocks;
}

function BackLink() {
  return (
    <a className="content-back-link" href={localizedPath('generator', currentLanguage)} data-app-route="generator">
      {strings.footer.backToApp(strings.appTitle)}
    </a>
  );
}

export function ContentPage({
  pageId,
  markdown,
}: {
  pageId: ContentPageId;
  markdown: string;
}) {
  const exampleSections = pageId === 'examples' ? markdown.split(/(?=^##\s+)/m) : [];
  const exampleIds = ['presentation', 'podcast', 'project'] as const;
  const exampleSeparator = currentLanguage === 'fr' ? ' : ' : ': ';
  return (
    <article
      className={pageId === 'contact' ? 'content-page-card content-page-card--contact' : 'content-page-card'}
      aria-labelledby="content-page-title"
    >
      <BackLink />
      {pageId === 'examples' ? exampleSections.map((section, index) => (
        <Fragment key={index}>
          {markdownBlocks(section, strings.contentLinks[pageId], index === 0)}
          {index > 0 && index <= exampleIds.length && (
            <button
              type="button"
              className="btn btn-primary"
              id={index === 1 ? 'open-example' : undefined}
              data-example={exampleIds[index - 1]}
            >
              {strings.contentLinks.openExample}{exampleSeparator}{/^##\s+(.+)$/m.exec(section)?.[1]}
            </button>
          )}
        </Fragment>
      )) : markdownBlocks(markdown, strings.contentLinks[pageId])}
    </article>
  );
}

export function ContentMessage({ error = false }: { error?: boolean }) {
  return (
    <article className="content-page-card">
      <p>
        {error
          ? strings.messages.contentPageLoadError
          : strings.messages.contentPageLoading}
      </p>
      {error && <BackLink />}
    </article>
  );
}
