import { createDbClient, MEDIA_BUCKET, type Database } from '@sx/db';
import {
  DEFAULT_LOCALE,
  articleSchema,
  articleTranslationSchema,
  experienceSchema,
  experienceTranslationSchema,
  mediaSchema,
  projectSchema,
  projectTranslationSchema,
  redirectSchema,
  siteSettingsSchema,
  siteSettingsTranslationSchema,
  skillOverrideSchema,
  type Article,
  type ArticleTranslation,
  type Locale,
  type Media,
  type Project,
  type ProjectFeature,
  type ProjectTranslation,
  type Redirect,
  type SkillOverride,
  type SocialLinks,
  type Tech,
} from '@sx/shared';
import { z } from 'zod';
import { env } from './env';

/** Text shown in a locale, or in English when that locale is not written yet. */
interface Localized {
  /** Language of the text actually shown. */
  lang: Locale;
  /** True when the English text stands in for the requested locale. */
  fallback: boolean;
}

export type ArticleView = Omit<Article, 'status' | 'created_at' | 'last_published_at'> &
  Omit<ArticleTranslation, 'article_id' | 'locale' | 'updated_at'> &
  Localized & { published_at: string };

export type ProjectView = Omit<Project, 'status' | 'created_at' | 'last_published_at'> &
  Omit<ProjectTranslation, 'project_id' | 'locale' | 'updated_at' | 'features'> &
  Localized & { features: ProjectFeature[] };

export interface ExperienceView extends Localized {
  id: string;
  company: string;
  start_date: string;
  end_date: string | null;
  role: string;
  description: string;
  stack: Tech[];
}

export interface SettingsView {
  social: SocialLinks;
  photoPath: string | null;
  allowAiCrawlers: boolean;
  searchVerification: { google?: string | undefined; bing?: string | undefined };
}

export interface SettingsTextView {
  intro: string;
  now: string[];
  bio: string;
  aiIntro: string;
  writingIntro: string;
  workIntro: string;
  careerIntro: string;
  /** Fields that fell back to English. */
  fallbackFields: Set<string>;
}

interface Snapshot {
  articles: Article[];
  articleTranslations: ArticleTranslation[];
  projects: Project[];
  projectTranslations: ProjectTranslation[];
  experience: z.infer<typeof experienceSchema>[];
  experienceTranslations: z.infer<typeof experienceTranslationSchema>[];
  settings: z.infer<typeof siteSettingsSchema>;
  settingsTranslations: z.infer<typeof siteSettingsTranslationSchema>[];
  skillOverrides: SkillOverride[];
  media: Media[];
  redirects: Redirect[];
}

type TableName = keyof Database['public']['Tables'];

async function select<T>(table: TableName, schema: z.ZodType<T>, query: (q: QueryBuilder) => QueryBuilder = (q) => q) {
  const client = createDbClient({ url: env.supabaseUrl, anonKey: env.supabaseAnonKey });
  const { data, error } = await query(client.from(table).select('*'));
  if (error) throw new Error(`Could not read ${table} from Supabase: ${error.message}`);
  return z.array(schema).parse(data);
}

interface QueryBuilder extends PromiseLike<{ data: unknown; error: { message: string } | null }> {
  order(column: string, options?: { ascending?: boolean }): QueryBuilder;
}

let snapshot: Promise<Snapshot> | undefined;

/** Reads every published row once per build. Fails the build if Supabase is unreachable. */
function load(): Promise<Snapshot> {
  snapshot ??= (async () => {
    const [
      articles,
      articleTranslations,
      projects,
      projectTranslations,
      experience,
      experienceTranslations,
      settingsRows,
      settingsTranslations,
      skillOverrides,
      media,
      redirects,
    ] = await Promise.all([
      select('articles', articleSchema, (q) => q.order('published_at', { ascending: false })),
      select('article_translations', articleTranslationSchema),
      select('projects', projectSchema, (q) => q.order('sort_order')),
      select('project_translations', projectTranslationSchema),
      select('experience', experienceSchema, (q) => q.order('sort_order')),
      select('experience_translations', experienceTranslationSchema),
      select('site_settings', siteSettingsSchema),
      select('site_settings_translations', siteSettingsTranslationSchema),
      select('skill_overrides', skillOverrideSchema),
      select('media', mediaSchema),
      select('redirects', redirectSchema),
    ]);
    const settings = settingsRows[0];
    if (!settings) throw new Error('site_settings has no row');
    return {
      articles,
      articleTranslations,
      projects,
      projectTranslations,
      experience,
      experienceTranslations,
      settings,
      settingsTranslations,
      skillOverrides,
      media,
      redirects,
    };
  })();
  return snapshot;
}

/** Picks the row for `locale`, else the English one. `written` decides whether a row counts. */
function pick<T extends { locale: Locale }>(
  rows: T[],
  locale: Locale,
  written: (row: T) => boolean,
): (T & Localized) | undefined {
  const own = rows.find((row) => row.locale === locale && written(row));
  if (own) return { ...own, lang: locale, fallback: false };
  const english = rows.find((row) => row.locale === DEFAULT_LOCALE && written(row));
  return english ? { ...english, lang: DEFAULT_LOCALE, fallback: locale !== DEFAULT_LOCALE } : undefined;
}

export async function getArticles(locale: Locale): Promise<ArticleView[]> {
  const { articles, articleTranslations } = await load();
  return articles.flatMap((article) => {
    const text = pick(
      articleTranslations.filter((row) => row.article_id === article.id),
      locale,
      (row) => row.title.trim() !== '',
    );
    if (!text || !article.published_at) return [];
    return [
      {
        id: article.id,
        slug: article.slug,
        topic: article.topic,
        featured: article.featured,
        cover_path: article.cover_path,
        published_at: article.published_at,
        updated_at: article.updated_at,
        title: text.title,
        summary: text.summary,
        body_md: text.body_md,
        meta_description: text.meta_description || text.summary,
        word_count: text.word_count,
        reading_minutes: text.reading_minutes,
        lang: text.lang,
        fallback: text.fallback,
      },
    ];
  });
}

/**
 * True when at least one article is published. While there are none, the site leaves out
 * everything about Writing: the nav link, the Home section, the Writing page and the RSS links.
 */
export async function hasArticles(): Promise<boolean> {
  return (await getArticles(DEFAULT_LOCALE)).length > 0;
}

/** True when at least one project is published. While there are none, Work is hidden the same way. */
export async function hasProjects(): Promise<boolean> {
  return (await getProjects(DEFAULT_LOCALE)).length > 0;
}

export async function getProjects(locale: Locale): Promise<ProjectView[]> {
  const { projects, projectTranslations } = await load();
  return projects.flatMap((project) => {
    const text = pick(
      projectTranslations.filter((row) => row.project_id === project.id),
      locale,
      (row) => row.name.trim() !== '',
    );
    if (!text) return [];
    return [
      {
        id: project.id,
        slug: project.slug,
        kind: project.kind,
        sort_order: project.sort_order,
        stack: project.stack,
        app_store_url: project.app_store_url,
        github_url: project.github_url,
        live_url: project.live_url,
        cover_path: project.cover_path,
        gallery_paths: project.gallery_paths,
        updated_at: project.updated_at,
        name: text.name,
        tagline: text.tagline,
        idea: text.idea,
        role: text.role,
        next: text.next,
        features: text.features,
        lang: text.lang,
        fallback: text.fallback,
      },
    ];
  });
}

export async function getExperience(locale: Locale): Promise<ExperienceView[]> {
  const { experience, experienceTranslations } = await load();
  return experience.flatMap((item) => {
    const text = pick(
      experienceTranslations.filter((row) => row.experience_id === item.id),
      locale,
      (row) => row.role.trim() !== '',
    );
    if (!text) return [];
    return [{ ...item, role: text.role, description: text.description, lang: text.lang, fallback: text.fallback }];
  });
}

export async function getSettings(): Promise<SettingsView> {
  const { settings } = await load();
  return {
    social: settings.social_links,
    photoPath: settings.photo_path,
    allowAiCrawlers: settings.allow_ai_crawlers,
    searchVerification: settings.search_verification,
  };
}

/** Per-field fallback: an empty field in a locale shows the English text. */
export async function getSettingsText(locale: Locale): Promise<SettingsTextView> {
  const { settingsTranslations } = await load();
  const own = settingsTranslations.find((row) => row.locale === locale);
  const english = settingsTranslations.find((row) => row.locale === DEFAULT_LOCALE);
  const fallbackFields = new Set<string>();

  function field(
    key: 'intro_md' | 'about_bio_md' | 'ai_intro' | 'writing_intro' | 'work_intro' | 'career_intro',
  ): string {
    const value = own?.[key] ?? '';
    if (value.trim() !== '') return value;
    if (locale !== DEFAULT_LOCALE && english?.[key]) fallbackFields.add(key);
    return english?.[key] ?? '';
  }
  function list(key: 'now_items') {
    const value = own?.[key];
    if (value && value.length > 0) return value;
    if (locale !== DEFAULT_LOCALE && english?.[key].length) fallbackFields.add(key);
    return english?.[key] ?? [];
  }

  return {
    intro: field('intro_md'),
    bio: field('about_bio_md'),
    aiIntro: field('ai_intro'),
    writingIntro: field('writing_intro'),
    workIntro: field('work_intro'),
    careerIntro: field('career_intro'),
    now: list('now_items'),
    fallbackFields,
  };
}

export async function getSkillOverrides(): Promise<Map<string, SkillOverride>> {
  const { skillOverrides } = await load();
  return new Map(skillOverrides.map((row) => [row.slug, row]));
}

export async function getRedirects(): Promise<Redirect[]> {
  return (await load()).redirects;
}

export interface ImageInfo {
  src: string;
  width: number;
  height: number;
  alt: string;
}

/** Public URL, size and alt text of a file in the media bucket. */
export async function getImage(path: string | null, locale: Locale): Promise<ImageInfo | undefined> {
  if (!path) return undefined;
  const { media } = await load();
  const row = media.find((item) => item.path === path);
  if (!row?.width || !row.height) return undefined;
  return {
    src: `${env.supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`,
    width: row.width,
    height: row.height,
    alt: row.alt[locale] ?? row.alt[DEFAULT_LOCALE] ?? '',
  };
}
