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

function coffeeIcon(size: number, className?: string): ReactNode {
  return (
    <svg
      className={className}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3" />
    </svg>
  );
}

function externalLinkIcon(size = 16): ReactNode {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function platformIcon(href: string): ReactNode | null {
  const match = platformIcons.find(entry => href.includes(entry.host));
  return match ? match.icon : null;
}

function isFeedbackFormLink(href: string): boolean {
  return href.includes('haak3.atlassian.net/jira/software/form/');
}

function inlineContent(text: string, pageId?: ContentPageId): ReactNode[] {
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
    const feedbackLink = pageId === 'contact' && isFeedbackFormLink(href);
    const className = icon
      ? 'contact-profile-link'
      : feedbackLink
        ? 'contact-feedback-link'
        : undefined;
    nodes.push(
      <a
        key={start}
        className={className}
        href={href === '/agb' ? localizedPath('terms', currentLanguage) : targetHref}
        data-app-route={href === '/agb' ? 'terms' : undefined}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
      >
        {icon}
        {formattedText(match[1] ?? href)}
        {feedbackLink && externalLinkIcon(16)}
      </a>
    );
    last = start + match[0].length;
  }
  if (last < text.length) nodes.push(...formattedText(text.slice(last)));
  return nodes;
}

function markdownBlocks(
  markdown: string,
  fallbackTitle: string,
  includeTitleId = true,
  pageId?: ContentPageId
): ReactNode[] {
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
          {inlineContent(heading[2].trim(), pageId)}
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
            {inlineContent(lines[line].trimStart().replace(bulletPattern, ''), pageId)}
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
          {inlineContent(lines[line].trimEnd(), pageId)}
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

interface SupportPageData {
  title: string;
  heroHeading: string;
  coffeeLabel: string;
  coffeeHref: string;
  externalNote: string;
  description: string;
  otherHeading: string;
  otherDescription: string;
  otherLinks: { label: string; href: string }[];
  contactLine: string;
}

function parseSupportMarkdown(markdown: string): SupportPageData | null {
  const sections = markdown.replace(/\r\n/g, '\n').split(/(?=^##\s+)/m);
  if (sections.length !== 3) return null;

  const titleMatch = /^#\s+(.+)$/m.exec(sections[0]);
  const heroLines = sections[1].trim().split('\n').map(line => line.trim()).filter(Boolean);
  const otherLines = sections[2].trim().split('\n').map(line => line.trim()).filter(Boolean);
  if (!titleMatch || heroLines.length < 4 || otherLines.length < 4) return null;

  const heroHeadingMatch = /^##\s+(.+)$/.exec(heroLines[0]);
  const coffeeMatch = /^\[([^\]]+)\]\((https:\/\/www\.buymeacoffee\.com\/Haake)\)$/.exec(heroLines[1]);
  const otherHeadingMatch = /^##\s+(.+)$/.exec(otherLines[0]);
  if (!heroHeadingMatch || !coffeeMatch || !otherHeadingMatch) return null;

  const otherLinks: { label: string; href: string }[] = [];
  let contactLine = '';
  for (const line of otherLines.slice(2)) {
    const bulletMatch = /^-\s+\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(line);
    if (bulletMatch) {
      otherLinks.push({ label: bulletMatch[1], href: bulletMatch[2] });
    } else if (line.includes('mailto:apps@haak3.de')) {
      contactLine = line;
    }
  }
  if (otherLinks.length === 0 || !contactLine) return null;

  return {
    title: titleMatch[1].trim(),
    heroHeading: heroHeadingMatch[1].trim(),
    coffeeLabel: coffeeMatch[1].trim(),
    coffeeHref: coffeeMatch[2],
    externalNote: heroLines[2],
    description: heroLines.slice(3).join(' '),
    otherHeading: otherHeadingMatch[1].trim(),
    otherDescription: otherLines[1],
    otherLinks,
    contactLine,
  };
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
  const supportData = pageId === 'support' ? parseSupportMarkdown(markdown) : null;
  if (supportData) {
    return (
      <>
      <BackLink />
      <article
        className="content-page-card support-page__article"
        aria-labelledby="content-page-title"
      >
        <div className="support-page__hero">
          {coffeeIcon(28, 'support-page__icon')}
          <h1 id="content-page-title" tabIndex={-1}>
            {supportData.title}
          </h1>
          <h2>{supportData.heroHeading}</h2>
          <a
            className="support-page__action"
            href={supportData.coffeeHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            {coffeeIcon(20)}
            <span>{supportData.coffeeLabel}</span>
            {externalLinkIcon(16)}
          </a>
          <p className="support-page__external">{inlineContent(supportData.externalNote)}</p>
          <p>{inlineContent(supportData.description)}</p>
        </div>
        <section className="support-page__other" aria-labelledby="support-other-title">
          <h2 id="support-other-title">{supportData.otherHeading}</h2>
          <p>{inlineContent(supportData.otherDescription)}</p>
          <div className="support-page__links">
            {supportData.otherLinks.map(link => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{link.label}</span>
                {externalLinkIcon(16)}
              </a>
            ))}
          </div>
          <p className="support-page__contact">{inlineContent(supportData.contactLine)}</p>
        </section>
      </article>
      </>
    );
  }

  const exampleSections = pageId === 'examples' ? markdown.split(/(?=^##\s+)/m) : [];
  const exampleIds = ['presentation', 'podcast', 'project'] as const;
  const exampleSeparator = currentLanguage === 'fr' ? ' : ' : ': ';
  return (
    <>
    <BackLink />
    <article
      className={pageId === 'contact' ? 'content-page-card content-page-card--contact' : 'content-page-card'}
      aria-labelledby="content-page-title"
    >
      {pageId === 'examples' ? exampleSections.map((section, index) => (
        <Fragment key={index}>
          {markdownBlocks(section, strings.contentLinks[pageId], index === 0, pageId)}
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
      )) : markdownBlocks(markdown, strings.contentLinks[pageId], true, pageId)}
    </article>
    </>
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
