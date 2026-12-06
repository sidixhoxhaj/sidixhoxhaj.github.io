import { isValidSlug } from './slug';
import { findPlaceholders } from './text';

export interface ChecklistFeature {
  title: string;
  description: string;
}

export interface ProjectChecklistTranslation {
  locale: string;
  name: string;
  tagline: string;
  idea: string;
  role: string;
  next: string;
  features: ChecklistFeature[];
}

export interface ProjectChecklistImage {
  path: string;
  /** English alt text of the image. */
  alt: string;
}

export interface ProjectChecklistInput {
  slug: string;
  /** True when another project already uses the slug. */
  slugTaken: boolean;
  coverPath: string | null;
  /** The cover (when set) and every gallery image, with their English alt text. */
  images: ProjectChecklistImage[];
  /** Every language; the ones with any text are published. */
  translations: ProjectChecklistTranslation[];
}

export interface ProjectChecklistItem {
  id: 'english' | 'text' | 'cover' | 'alt' | 'slug' | 'placeholders';
  label: string;
  ok: boolean;
  detail?: string;
}

function texts(t: ProjectChecklistTranslation): string[] {
  return [t.name, t.tagline, t.idea, t.role, t.next, ...t.features.flatMap((f) => [f.title, f.description])];
}

/** Languages that have any text, so they count as being published. */
export function writtenProjectTranslations<T extends ProjectChecklistTranslation>(translations: T[]): T[] {
  return translations.filter((t) => texts(t).some((v) => v.trim() !== ''));
}

function list(locales: string[]): string {
  return locales.map((locale) => locale.toUpperCase()).join(', ');
}

/** The publish checklist for a project. Publish stays disabled while any item fails. */
export function projectChecklist(input: ProjectChecklistInput): ProjectChecklistItem[] {
  const written = writtenProjectTranslations(input.translations);
  const english = written.find((t) => t.locale === 'en');
  const missingText = written.filter((t) => t.name.trim() === '' || t.tagline.trim() === '').map((t) => t.locale);
  const missingAlt = input.images.filter((image) => image.alt.trim() === '').length;
  const placeholders = written.flatMap((t) =>
    texts(t)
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
      label: 'Name and tagline in every language',
      ok: missingText.length === 0,
      ...(missingText.length ? { detail: `Missing in ${list(missingText)}.` } : {}),
    },
    { id: 'cover', label: 'Cover image set', ok: input.coverPath !== null },
    {
      id: 'alt',
      label: 'Every image has English alt text',
      ok: missingAlt === 0,
      ...(missingAlt
        ? { detail: `${String(missingAlt)} ${missingAlt === 1 ? 'image has' : 'images have'} no English alt text.` }
        : {}),
    },
    {
      id: 'slug',
      label: 'Slug is unique and lowercase',
      ok: slugOk,
      ...(slugOk
        ? {}
        : {
            detail: input.slugTaken ? 'Another project uses this slug.' : 'Use lowercase letters, digits and hyphens.',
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
