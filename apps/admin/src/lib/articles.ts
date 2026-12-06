import type { Tables } from '@sx/db';
import { countWords, LOCALES, readingMinutes, writtenTranslations, type Locale, type Topic } from '@sx/shared';
import { supabase } from './supabase';

export type ArticleRow = Tables<'articles'>;
export type TranslationRow = Tables<'article_translations'>;

/** Text of one language in the editor. */
export interface ArticleText {
  title: string;
  summary: string;
  body_md: string;
  meta_description: string;
}

export const EMPTY_TEXT: ArticleText = { title: '', summary: '', body_md: '', meta_description: '' };

/** Everything the editor edits. */
export interface ArticleDraft {
  slug: string;
  topic: Topic;
  featured: boolean;
  /** yyyy-mm-dd, empty for "on publish". */
  publishDate: string;
  coverPath: string | null;
  /** Alt text of the cover per language (stored on the media row). */
  coverAlt: Partial<Record<Locale, string>>;
  text: Record<Locale, ArticleText>;
}

export interface ArticleListItem extends ArticleRow {
  title: string;
  /** Languages with a title. */
  languages: Locale[];
}

export interface LoadedArticle {
  row: ArticleRow;
  draft: ArticleDraft;
}

function emptyText(): Record<Locale, ArticleText> {
  return Object.fromEntries(LOCALES.map((locale) => [locale, { ...EMPTY_TEXT }])) as Record<Locale, ArticleText>;
}

export function emptyDraft(): ArticleDraft {
  return { slug: '', topic: 'ai', featured: false, publishDate: '', coverPath: null, coverAlt: {}, text: emptyText() };
}

export async function listArticles(): Promise<ArticleListItem[]> {
  const { data, error } = await supabase
    .from('articles')
    .select('*, article_translations(locale, title)')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data.map(({ article_translations: translations, ...row }) => ({
    ...row,
    title:
      (translations.find((t) => t.locale === 'en' && t.title) ?? translations.find((t) => t.title))?.title ?? row.slug,
    languages: LOCALES.filter((locale) => translations.some((t) => t.locale === locale && t.title.trim() !== '')),
  }));
}

export async function getArticle(id: string): Promise<LoadedArticle> {
  const { data, error } = await supabase.from('articles').select('*, article_translations(*)').eq('id', id).single();
  if (error) throw error;
  const { article_translations: translations, ...row } = data;
  const text = emptyText();
  for (const t of translations) {
    text[t.locale] = { title: t.title, summary: t.summary, body_md: t.body_md, meta_description: t.meta_description };
  }
  let coverAlt: ArticleDraft['coverAlt'] = {};
  if (row.cover_path) {
    const { data: media } = await supabase.from('media').select('alt').eq('path', row.cover_path).maybeSingle();
    coverAlt = (media?.alt ?? {}) as ArticleDraft['coverAlt'];
  }
  return {
    row,
    draft: {
      slug: row.slug,
      topic: row.topic,
      featured: row.featured,
      publishDate: row.published_at ? row.published_at.slice(0, 10) : '',
      coverPath: row.cover_path,
      coverAlt,
      text,
    },
  };
}

/** True when another article already uses this slug. */
export async function isSlugTaken(slug: string, exceptId: string | undefined): Promise<boolean> {
  let query = supabase.from('articles').select('id').eq('slug', slug);
  if (exceptId) query = query.neq('id', exceptId);
  const { data, error } = await query.limit(1);
  if (error) throw error;
  return data.length > 0;
}

function publishTimestamp(date: string): string | null {
  return date ? new Date(`${date}T09:00:00Z`).toISOString() : null;
}

/**
 * Saves the draft: the article row, the cover's alt text, and one translation row per written
 * language (a language emptied in the editor is removed). Returns the saved article row.
 */
export async function saveArticle(id: string | undefined, draft: ArticleDraft): Promise<ArticleRow> {
  const base = {
    slug: draft.slug,
    topic: draft.topic,
    featured: draft.featured,
    cover_path: draft.coverPath,
    ...(draft.publishDate ? { published_at: publishTimestamp(draft.publishDate) } : {}),
  };
  let articleId = id;
  if (articleId) {
    const { error } = await supabase.from('articles').update(base).eq('id', articleId);
    if (error) throw error;
  } else {
    const { data, error } = await supabase.from('articles').insert(base).select('id').single();
    if (error) throw error;
    articleId = data.id;
  }

  if (draft.coverPath) {
    const { error } = await supabase.from('media').update({ alt: draft.coverAlt }).eq('path', draft.coverPath);
    if (error) throw error;
  }

  const entries = LOCALES.map((locale) => ({ locale, ...draft.text[locale] }));
  const written = writtenTranslations(entries);
  if (written.length > 0) {
    const rows = written.map((t) => {
      const words = countWords(t.body_md);
      return { ...t, article_id: articleId, word_count: words, reading_minutes: readingMinutes(words) };
    });
    const { error } = await supabase.from('article_translations').upsert(rows);
    if (error) throw error;
  }
  const emptied = LOCALES.filter((locale) => !written.some((t) => t.locale === locale));
  if (emptied.length > 0) {
    const { error } = await supabase
      .from('article_translations')
      .delete()
      .eq('article_id', articleId)
      .in('locale', emptied);
    if (error) throw error;
  }
  return getArticleRow(articleId);
}

export async function getArticleRow(id: string): Promise<ArticleRow> {
  const { data, error } = await supabase.from('articles').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

/** Turns database errors into something Sidi can act on. */
export function saveErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (code === '23505') return 'Another article already uses this slug.';
  if (code === '42501') return 'Not allowed: your session is not an admin session. Log in again.';
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) return String(error.message);
  return 'Saving failed.';
}

export async function publishArticle(id: string, publishDate: string): Promise<void> {
  const { error } = await supabase.rpc('publish_article', {
    article_id: id,
    ...(publishDate ? { publish_date: publishTimestamp(publishDate) ?? undefined } : {}),
  });
  if (error) throw error;
}

/** Back to draft: the site drops it on the next deploy. */
export async function unpublishArticle(id: string): Promise<void> {
  const { error } = await supabase.from('articles').update({ status: 'draft' }).eq('id', id);
  if (error) throw error;
}

export async function deleteArticle(id: string): Promise<void> {
  const { error } = await supabase.from('articles').delete().eq('id', id);
  if (error) throw error;
}
