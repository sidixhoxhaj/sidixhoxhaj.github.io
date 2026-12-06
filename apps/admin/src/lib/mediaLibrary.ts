import { MEDIA_BUCKET, type Tables } from '@sx/db';
import { LOCALES, mediaUsage, type Locale, type MediaUsage, type MediaUsageSources } from '@sx/shared';
import { supabase } from './supabase';

export interface MediaItem {
  id: string;
  path: string;
  width: number | null;
  height: number | null;
  createdAt: string;
  /** Bytes, from the storage object; null when storage could not tell. */
  size: number | null;
  mimeType: string;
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

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  svg: 'image/svg+xml',
};

/** Last part of a bucket path. */
export function fileName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

/** Size and type of each stored file, read one folder ({yyyy}/{mm}) at a time. Missing data is left out. */
async function readStorageInfo(
  paths: string[],
): Promise<Map<string, { size: number | null; mimeType: string | null }>> {
  const folders = [...new Set(paths.map((path) => path.slice(0, Math.max(path.lastIndexOf('/'), 0))))];
  const info = new Map<string, { size: number | null; mimeType: string | null }>();
  await Promise.all(
    folders.map(async (folder) => {
      const { data, error } = await supabase.storage.from(MEDIA_BUCKET).list(folder, { limit: 1000 });
      if (error) return;
      for (const object of data) {
        const meta = object.metadata as { size?: unknown; mimetype?: unknown } | null;
        info.set(`${folder}/${object.name}`, {
          size: typeof meta?.size === 'number' ? meta.size : null,
          mimeType: typeof meta?.mimetype === 'string' ? meta.mimetype : null,
        });
      }
    }),
  );
  return info;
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
  const storage = await readStorageInfo(media.data.map((row) => row.path));
  return media.data.map((row) => {
    const stored = storage.get(row.path);
    return {
      id: row.id,
      path: row.path,
      width: row.width,
      height: row.height,
      createdAt: row.created_at,
      size: stored?.size ?? null,
      mimeType: stored?.mimeType ?? MIME_BY_EXTENSION[row.path.split('.').pop() ?? ''] ?? 'image',
      alt: readAlt(row.alt),
      usage: mediaUsage(row.path, sources),
    };
  });
}

export type UsageFilter = 'all' | 'unused' | 'used';

/** "2026-12" for the month an item was uploaded in (local time). */
export function monthKey(createdAt: string): string {
  const date = new Date(createdAt);
  return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });

/** The months that have uploads, newest first, for the date filter. */
export function monthOptions(items: MediaItem[]): { value: string; label: string }[] {
  const keys = [...new Set(items.map((item) => monthKey(item.createdAt)))].sort().reverse();
  return keys.map((value) => {
    const [year, month] = value.split('-').map(Number);
    return { value, label: monthFormat.format(new Date(year ?? 1970, (month ?? 1) - 1, 1)) };
  });
}

/** "84 KB", "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
