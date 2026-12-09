import { copyFor, creatorCopy } from '@/creator/creator-copy';
import type { LanguageCode } from '@/strings';

const flags: Record<LanguageCode, string> = {
  de: '🇩🇪',
  en: '🇬🇧',
  fr: '🇫🇷',
  es: '🇪🇸',
  nl: '🇳🇱',
};

interface FlagLanguageMenuProps {
  value: LanguageCode;
  languages: readonly LanguageCode[];
  onChange: (language: LanguageCode) => void;
  id?: string;
  className?: string;
}

/**
 * The shared creator language menu lists full language names. This app shows
 * flags instead; every option keeps the full language name as its accessible
 * name, so screen readers still announce "Deutsch" rather than an emoji.
 */
export function FlagLanguageMenu({
  value, languages, onChange, id, className,
}: FlagLanguageMenuProps) {
  return (
    <label data-creator-language="" className={className}>
      <span className="sr-only">{copyFor(value).language}</span>
      <select
        id={id}
        disabled={false}
        aria-label={copyFor(value).language}
        value={value}
        onChange={event => {
          const selected = languages.find(language => language === event.currentTarget.value);
          if (selected) onChange(selected);
        }}
      >
        {languages.map(language => (
          <option key={language} value={language} lang={language} aria-label={creatorCopy[language].name}>
            {flags[language]}
          </option>
        ))}
      </select>
    </label>
  );
}
