import {
  cleanSocialLinks,
  LOCALES,
  searchVerificationSchema,
  socialLinksSchema,
  type Locale,
  type SocialKey,
  type Tech,
} from '@sx/shared';
import { supabase } from './supabase';

/** Text of the site that differs per language: where each field appears is shown in Settings. */
export interface SiteTextFields {
  intro_md: string;
  now_items: string[];
  about_bio_md: string;
  ai_intro: string;
  writing_intro: string;
  work_intro: string;
  career_intro: string;
}

export interface SiteDraft {
  texts: Record<Locale, SiteTextFields>;
  social: Record<SocialKey, string>;
  allowAiCrawlers: boolean;
  google: string;
  bing: string;
  photoPath: string | null;
  photoAlt: Record<Locale, string>;
}

export function emptyText(): SiteTextFields {
  return {
    intro_md: '',
    now_items: [],
    about_bio_md: '',
    ai_intro: '',
    writing_intro: '',
    work_intro: '',
    career_intro: '',
  };
}

/** True when no field of the language has any text. */
export function isTextEmpty(text: SiteTextFields): boolean {
  const { now_items: items, ...lines } = text;
  return items.every((item) => item.trim() === '') && Object.values(lines).every((line) => line.trim() === '');
}

export function perLocale<T>(make: () => T): Record<Locale, T> {
  return { en: make(), nl: make(), de: make(), it: make() };
}

function throwIf(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

/** Loads the settings row, its translations and the alt text of the photo. */
export async function loadSiteDraft(): Promise<SiteDraft> {
  const [settings, translations] = await Promise.all([
    supabase.from('site_settings').select('*').single(),
    supabase.from('site_settings_translations').select('*'),
  ]);
  throwIf(settings.error);
  throwIf(translations.error);
  const row = settings.data;
  if (!row) throw new Error('The settings row is missing.');

  const texts = perLocale(emptyText);
  for (const item of translations.data ?? []) {
    if (!(LOCALES as readonly string[]).includes(item.locale)) continue;
    texts[item.locale] = {
      intro_md: item.intro_md,
      now_items: item.now_items,
      about_bio_md: item.about_bio_md,
      ai_intro: item.ai_intro,
      writing_intro: item.writing_intro,
      work_intro: item.work_intro,
      career_intro: item.career_intro,
    };
  }

  const social = socialLinksSchema.partial().safeParse(row.social_links).data ?? {};
  const verification = searchVerificationSchema.safeParse(row.search_verification).data ?? {};
  const photoAlt = perLocale(() => '');
  if (row.photo_path) {
    const media = await supabase.from('media').select('alt').eq('path', row.photo_path).maybeSingle();
    throwIf(media.error);
    const alt = (media.data?.alt ?? {}) as Partial<Record<Locale, string>>;
    for (const locale of LOCALES) photoAlt[locale] = alt[locale] ?? '';
  }

  return {
    texts,
    social: { linkedin: social.linkedin ?? '', github: social.github ?? '', x: social.x ?? '' },
    allowAiCrawlers: row.allow_ai_crawlers,
    google: verification.google ?? '',
    bing: verification.bing ?? '',
    photoPath: row.photo_path,
    photoAlt,
  };
}

/** Writes the text of one language (creates the row when the language has none yet). */
export async function saveSiteText(locale: Locale, text: SiteTextFields): Promise<void> {
  const { error } = await supabase.from('site_settings_translations').upsert({
    locale,
    ...text,
    now_items: text.now_items.map((item) => item.trim()).filter((item) => item !== ''),
  });
  throwIf(error);
}

/** Writes social links, search verification, the crawler switch and the photo (with its alt text). */
export async function saveSiteSettings(draft: SiteDraft): Promise<void> {
  const search: Record<string, string> = {};
  if (draft.google.trim()) search.google = draft.google.trim();
  if (draft.bing.trim()) search.bing = draft.bing.trim();
  const { error } = await supabase
    .from('site_settings')
    .update({
      social_links: cleanSocialLinks(draft.social),
      allow_ai_crawlers: draft.allowAiCrawlers,
      search_verification: search,
      photo_path: draft.photoPath,
    })
    .eq('id', true);
  throwIf(error);
  if (draft.photoPath) {
    const alt: Record<string, string> = {};
    for (const locale of LOCALES) if (draft.photoAlt[locale].trim()) alt[locale] = draft.photoAlt[locale].trim();
    const { data: updated, error: altError } = await supabase
      .from('media')
      .update({ alt })
      .eq('path', draft.photoPath)
      .select('path');
    throwIf(altError);
    if (!updated || updated.length === 0) throw new Error('The photo is not in the media index.');
  }
}

// --- Experience -----------------------------------------------------------------

export interface ExperienceDraft {
  id: string | null;
  company: string;
  /** "YYYY-MM", as a month input gives it. */
  start: string;
  /** "YYYY-MM"; empty for the current role. */
  end: string;
  current: boolean;
  stack: Tech[];
  texts: Record<Locale, { role: string; description: string }>;
}

export interface ExperienceEntry {
  id: string;
  company: string;
  start_date: string;
  end_date: string | null;
  sort_order: number;
  stack: Tech[];
  texts: Record<Locale, { role: string; description: string }>;
}

export function emptyExperienceDraft(): ExperienceDraft {
  return {
    id: null,
    company: '',
    start: '',
    end: '',
    current: true,
    stack: [],
    texts: perLocale(() => ({ role: '', description: '' })),
  };
}

export function toExperienceDraft(entry: ExperienceEntry): ExperienceDraft {
  return {
    id: entry.id,
    company: entry.company,
    start: entry.start_date.slice(0, 7),
    end: entry.end_date?.slice(0, 7) ?? '',
    current: entry.end_date === null,
    stack: entry.stack,
    texts: entry.texts,
  };
}

/** What is wrong with the draft, or undefined when it can be saved. */
export function experienceDraftError(draft: ExperienceDraft): string | undefined {
  if (draft.company.trim() === '') return 'Add the company.';
  if (!/^\d{4}-\d{2}$/.test(draft.start)) return 'Choose the start month.';
  if (!draft.current) {
    if (!/^\d{4}-\d{2}$/.test(draft.end)) return 'Choose the end month, or tick Current role.';
    if (draft.end < draft.start) return 'The end month is before the start month.';
  }
  if (draft.texts.en.role.trim() === '') return 'Add the English role. Other languages fall back to it.';
  return undefined;
}

export async function loadExperience(): Promise<ExperienceEntry[]> {
  const [rows, translations] = await Promise.all([
    supabase.from('experience').select('*').order('sort_order'),
    supabase.from('experience_translations').select('*'),
  ]);
  throwIf(rows.error);
  throwIf(translations.error);
  return (rows.data ?? []).map((row) => {
    const texts = perLocale(() => ({ role: '', description: '' }));
    for (const item of translations.data ?? []) {
      if (item.experience_id !== row.id || !(LOCALES as readonly string[]).includes(item.locale)) continue;
      texts[item.locale] = { role: item.role, description: item.description };
    }
    return {
      id: row.id,
      company: row.company,
      start_date: row.start_date,
      end_date: row.end_date,
      sort_order: row.sort_order,
      stack: row.stack as Tech[],
      texts,
    };
  });
}

/** Saves a role and its texts. New roles go to the end of the list. */
export async function saveExperience(draft: ExperienceDraft, nextSortOrder: number): Promise<void> {
  const values = {
    company: draft.company.trim(),
    start_date: `${draft.start}-01`,
    end_date: draft.current ? null : `${draft.end}-01`,
    stack: draft.stack,
  };
  let id = draft.id;
  if (id) {
    throwIf((await supabase.from('experience').update(values).eq('id', id)).error);
  } else {
    const { data, error } = await supabase
      .from('experience')
      .insert({ ...values, sort_order: nextSortOrder })
      .select('id')
      .single();
    throwIf(error);
    if (!data) throw new Error('The role was not created.');
    id = data.id;
  }
  const rows = LOCALES.filter(
    (locale) =>
      draft.id !== null || draft.texts[locale].role.trim() !== '' || draft.texts[locale].description.trim() !== '',
  ).map((locale) => ({
    experience_id: id,
    locale,
    role: draft.texts[locale].role.trim(),
    description: draft.texts[locale].description.trim(),
  }));
  if (rows.length > 0) throwIf((await supabase.from('experience_translations').upsert(rows)).error);
}

export async function deleteExperience(id: string): Promise<void> {
  throwIf((await supabase.from('experience').delete().eq('id', id)).error);
}

/** Moves a role one place and renumbers the list 0, 1, 2, … so no two roles share a position. */
export async function moveExperience(entries: ExperienceEntry[], id: string, direction: -1 | 1): Promise<void> {
  const from = entries.findIndex((entry) => entry.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= entries.length) return;
  const order = [...entries];
  const [moved] = order.splice(from, 1);
  if (!moved) return;
  order.splice(to, 0, moved);
  for (const [index, entry] of order.entries()) {
    if (entry.sort_order === index) continue;
    throwIf((await supabase.from('experience').update({ sort_order: index }).eq('id', entry.id)).error);
  }
}
