import { MEDIA_BUCKET, type Tables } from '@sx/db';
import { LOCALES, mediaUsage, type Locale, type MediaUsage, type MediaUsageSources } from '@sx/shared';
import { supabase } from './supabase';

export interface MediaItem {
  id: string;
  path: string;
  width: number | null;
  height: number | null;
  createdAt: string;
  alt: Partial<Record<Locale, string>>;
  usage: MediaUsage[];
}

function readAlt(value: Tables<'media'>['alt']): MediaItem['alt'] {
  const alt: MediaItem['alt'] = {};
  if (typeof value === 'object' && !Array.isArray(value)) {
    for (const locale of LOCALES) {
      const text = value[locale];
      if (typeof text === 'string') alt[locale] = text;
    }
  }
  return alt;
}

/** Every file in the library, newest first, with the places that use it. */
export async function listMedia(): Promise<MediaItem[]> {
  const [media, articles, projects, settings] = await Promise.all([
    supabase.from('media').select('*').order('created_at', { ascending: false }),
    supabase.from('articles').select('id, slug, cover_path, article_translations(locale, title, body_md)'),
    supabase.from('projects').select('id, slug, cover_path, gallery_paths'),
    supabase.from('site_settings').select('photo_path').maybeSingle(),
  ]);
  if (media.error) throw media.error;
  if (articles.error) throw articles.error;
  if (projects.error) throw projects.error;
  if (settings.error) throw settings.error;

  const sources: MediaUsageSources = {
    articles: articles.data.map((a) => ({
      id: a.id,
      slug: a.slug,
      cover_path: a.cover_path,
      title:
        (
          a.article_translations.find((t) => t.locale === 'en' && t.title) ??
          a.article_translations.find((t) => t.title)
        )?.title ?? a.slug,
    })),
    translations: articles.data.flatMap((a) =>
      a.article_translations.map((t) => ({ article_id: a.id, locale: t.locale, body_md: t.body_md })),
    ),
    projects: projects.data,
    sitePhotoPath: settings.data?.photo_path ?? null,
  };
  return media.data.map((row) => ({
    id: row.id,
    path: row.path,
    width: row.width,
    height: row.height,
    createdAt: row.created_at,
    alt: readAlt(row.alt),
    usage: mediaUsage(row.path, sources),
  }));
}

export async function saveAlt(id: string, alt: MediaItem['alt']): Promise<void> {
  const clean = Object.fromEntries(Object.entries(alt).filter(([, text]) => text.trim() !== ''));
  const { error } = await supabase.from('media').update({ alt: clean }).eq('id', id);
  if (error) throw error;
}

/** Removes the stored file and its row. Callers check that the file is unused first. */
export async function deleteMedia(item: Pick<MediaItem, 'id' | 'path'>): Promise<void> {
  const { error: storageError } = await supabase.storage.from(MEDIA_BUCKET).remove([item.path]);
  if (storageError) throw storageError;
  const { error } = await supabase.from('media').delete().eq('id', item.id);
  if (error) throw error;
}
