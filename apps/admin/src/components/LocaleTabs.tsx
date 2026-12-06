import { LOCALE_NAMES, LOCALES, type Locale } from '@sx/shared';
import { cn } from '../lib/utils';

interface LocaleTabsProps {
  locale: Locale;
  onChange: (locale: Locale) => void;
  /** Id of the element the tabs control. */
  panelId: string;
  /** Whether a language has text, shown as a dot. */
  written?: (locale: Locale) => boolean;
}

/** Language switcher: English, Nederlands, Deutsch, Italiano. */
export function LocaleTabs({ locale, onChange, panelId, written }: LocaleTabsProps) {
  return (
    <div role="tablist" aria-label="Language" className="flex flex-wrap gap-1 border-b border-card-border">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          id={`${panelId}-tab-${l}`}
          aria-selected={locale === l}
          aria-controls={panelId}
          onClick={() => {
            onChange(l);
          }}
          className={cn(
            '-mb-px flex min-h-11 cursor-pointer items-center gap-2 border-b-2 px-3 text-sm font-medium',
            locale === l ? 'border-ink text-ink' : 'border-transparent text-ink-muted hover:text-ink',
          )}
        >
          {written && (
            <span
              aria-hidden="true"
              className={cn('size-2 rounded-full', written(l) ? 'bg-accent-ink' : 'border border-rule bg-transparent')}
            />
          )}
          {LOCALE_NAMES[l]}
          {written && <span className="sr-only">{written(l) ? '(written)' : '(not written)'}</span>}
        </button>
      ))}
    </div>
  );
}
