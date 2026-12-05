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

function inlineContent(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Only the site's feedback address and explicit web links are linkified.
  const links =
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:apps@haak3\.de\?subject=Feedbackbogen-Generator%20Feedback|\/agb)\)|(https?:\/\/[^\s]+)/g;
  let last = 0;
  for (const match of text.matchAll(links)) {
    const start = match.index!;
    if (start > last) nodes.push(...formattedText(text.slice(last, start)));
    const href = match[2] ?? match[3];
    const germanLegalPage = /^https:\/\/fbg\.haak3\.de\/(agb|privacy|imprint)$/.exec(href);
    const targetHref = germanLegalPage ? `/${germanLegalPage[1]}` : href;
    const external = href.startsWith('http') && !germanLegalPage;
    nodes.push(
      <a
        key={start}
        href={href === '/agb' ? localizedPath('terms', currentLanguage) : targetHref}
        data-app-route={href === '/agb' ? 'terms' : undefined}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
      >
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
    <article className="content-page-card" aria-labelledby="content-page-title">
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
