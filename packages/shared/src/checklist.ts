import { isValidSlug } from './slug';
import { findPlaceholders } from './text';

export interface ChecklistTranslation {
  locale: string;
  title: string;
  summary: string;
  body_md: string;
  meta_description: string;
}

export interface ChecklistInput {
  slug: string;
  /** True when another article already uses the slug. */
  slugTaken: boolean;
  coverPath: string | null;
  /** English alt text of the cover image. */
  coverAlt: string;
  /** Every language that has any text; these are the languages that get published. */
  translations: ChecklistTranslation[];
}

export interface ChecklistItem {
  id: 'english' | 'text' | 'meta' | 'alt' | 'cover' | 'slug' | 'placeholders';
  label: string;
  ok: boolean;
  /** What is wrong, when not ok. */
  detail?: string;
}

/** Longest meta description search engines show in full. */
export const META_DESCRIPTION_MAX = 160;

/** Languages that have any text, so they count as being published. */
export function writtenTranslations<T extends ChecklistTranslation>(translations: T[]): T[] {
  return translations.filter((t) => [t.title, t.summary, t.body_md, t.meta_description].some((v) => v.trim() !== ''));
}

function list(locales: string[]): string {
  return locales.map((locale) => locale.toUpperCase()).join(', ');
}

/** Markdown images without alt text: ![](…). */
function imagesWithoutAlt(markdown: string): number {
  return Array.from(markdown.matchAll(/!\[([^\]]*)\]\([^)]*\)/g)).filter((match) => (match[1] ?? '').trim() === '')
    .length;
}

/**
 * The publish checklist from the writing workflow. Publish stays disabled while any item fails.
 */
export function publishChecklist(input: ChecklistInput): ChecklistItem[] {
  const written = writtenTranslations(input.translations);
  const english = written.find((t) => t.locale === 'en');
  const missingText = written.filter((t) => t.title.trim() === '' || t.summary.trim() === '').map((t) => t.locale);
  const longMeta = written.filter((t) => t.meta_description.length > META_DESCRIPTION_MAX).map((t) => t.locale);
  const missingAlt = written.filter((t) => imagesWithoutAlt(t.body_md) > 0).map((t) => t.locale);
  const placeholders = written.flatMap((t) =>
    [t.title, t.summary, t.body_md, t.meta_description]
      .flatMap(findPlaceholders)
      .map((p) => `${t.locale.toUpperCase()}: ${p}`),
  );
  const slugOk = isValidSlug(input.slug) && !input.slugTaken;

  return [
    {
      id: 'english',
      label: 'Written in English',
      ok: english !== undefined,
      ...(english ? {} : { detail: 'English is the default language and must be written first.' }),
    },
    {
      id: 'text',
      label: 'Title and summary in every language',
      ok: missingText.length === 0,
      ...(missingText.length ? { detail: `Missing in ${list(missingText)}.` } : {}),
    },
    {
      id: 'meta',
      label: `Meta description under ${String(META_DESCRIPTION_MAX)} characters`,
      ok: longMeta.length === 0,
      ...(longMeta.length ? { detail: `Too long in ${list(longMeta)}.` } : {}),
    },
    {
      id: 'cover',
      label: 'Cover image set',
      ok: input.coverPath !== null,
    },
    {
      id: 'alt',
      label: 'Every image has alt text',
      ok: missingAlt.length === 0 && (input.coverPath === null || input.coverAlt.trim() !== ''),
      ...(missingAlt.length || (input.coverPath !== null && input.coverAlt.trim() === '')
        ? {
            detail: [
              input.coverPath !== null && input.coverAlt.trim() === '' ? 'The cover has no English alt text.' : '',
              missingAlt.length ? `Images without alt text in ${list(missingAlt)}.` : '',
            ]
              .filter(Boolean)
              .join(' '),
          }
        : {}),
    },
    {
      id: 'slug',
      label: 'Slug is unique and lowercase',
      ok: slugOk,
      ...(slugOk
        ? {}
        : {
            detail: input.slugTaken ? 'Another article uses this slug.' : 'Use lowercase letters, digits and hyphens.',
          }),
    },
    {
      id: 'placeholders',
      label: 'No placeholder text in [square brackets]',
      ok: placeholders.length === 0,
      ...(placeholders.length ? { detail: placeholders.slice(0, 3).join(', ') } : {}),
    },
  ];
}
