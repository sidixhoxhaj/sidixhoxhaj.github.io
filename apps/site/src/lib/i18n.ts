import { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, pagePath, type Locale, type Topic } from '@sx/shared';
import { t, type MessageKey } from '@sx/shared/i18n';

export { LOCALES, LOCALE_NAMES, DEFAULT_LOCALE, t };
export type { Locale, MessageKey };

export const SITE_URL = 'https://sidixhoxhaj.github.io';

/**
 * Path of a page in a locale. `path` has no locale prefix: '/', '/writing/', '/writing/slug/'.
 * English lives at the root ('/writing/'); the other languages get a prefix ('/nl/writing/').
 */
export function localePath(locale: Locale, path = '/'): string {
  return locale === DEFAULT_LOCALE ? path : `/${locale}${path}`;
}

/** The `[...lang]` route param of a locale: none for English, so its pages sit at the root. */
export function langParam(locale: Locale): string | undefined {
  return locale === DEFAULT_LOCALE ? undefined : locale;
}

/** The locale of a page from its `[...lang]` route param. */
export function localeFromParam(param: string | undefined): Locale {
  return (param ?? DEFAULT_LOCALE) as Locale;
}

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

/** The same page in every locale, for hreflang links and the language menu. */
export function alternates(path: string): { locale: Locale; href: string }[] {
  return LOCALES.map((locale) => ({ locale, href: localePath(locale, path) }));
}

const dateFormats = new Map<Locale, Intl.DateTimeFormat>();

export function formatDate(locale: Locale, value: string): string {
  let format = dateFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    dateFormats.set(locale, format);
  }
  return format.format(new Date(value));
}

export function formatYear(value: string | null, locale: Locale): string {
  return value ? String(new Date(value).getUTCFullYear()) : t(locale, 'career.present');
}

export function topicLabel(locale: Locale, topic: Topic): string {
  return t(locale, `topics.${topic}`);
}

export function minRead(locale: Locale, minutes: number): string {
  return t(locale, 'writing.minRead', { minutes: String(minutes) });
}

export function countLabel(locale: Locale, count: number): string {
  return t(locale, count === 1 ? 'ai.countOne' : 'ai.countOther', { count: String(count) });
}

/** "20 articles" under the Writing title on Home. */
export function articleCountLabel(locale: Locale, count: number): string {
  return t(locale, count === 1 ? 'home.articlesOne' : 'home.articlesOther', { count: String(count) });
}

/** "20 projects" under the Work title on Home. */
export function projectCountLabel(locale: Locale, count: number): string {
  return t(locale, count === 1 ? 'home.projectsOne' : 'home.projectsOther', { count: String(count) });
}

/** Locale-prefixed links to the site's sections and items, so URL shapes live in one place. */
export const paths = {
  home: (locale: Locale) => localePath(locale, '/'),
  ai: (locale: Locale, page = 1) => localePath(locale, pagePath('/ai/', page)),
  aiType: (locale: Locale, type: string, page = 1) => localePath(locale, pagePath(`/ai/type/${type}/`, page)),
  skill: (locale: Locale, slug: string) => localePath(locale, `/ai/${slug}/`),
  writing: (locale: Locale, page = 1) => localePath(locale, pagePath('/writing/', page)),
  writingTopic: (locale: Locale, topic: Topic, page = 1) =>
    localePath(locale, pagePath(`/writing/topic/${topic}/`, page)),
  article: (locale: Locale, slug: string) => localePath(locale, `/writing/${slug}/`),
  work: (locale: Locale, page = 1) => localePath(locale, pagePath('/work/', page)),
  workKind: (locale: Locale, kind: string, page = 1) => localePath(locale, pagePath(`/work/kind/${kind}/`, page)),
  project: (locale: Locale, slug: string) => localePath(locale, `/work/${slug}/`),
  career: (locale: Locale) => localePath(locale, '/career/'),
};

const SKILL_TYPE_KEYS = { skill: 'ai.typeSkill', agent: 'ai.typeAgent', mcp: 'ai.typeMcp' } as const;
const SKILL_FILTER_KEYS = { skill: 'ai.filterSkill', agent: 'ai.filterAgent', mcp: 'ai.filterMcp' } as const;

/** Plural label of a skill type for the AI Lab filters: "Skills", "Agents", "MCP servers". */
export function skillTypeFilterLabel(locale: Locale, type: keyof typeof SKILL_FILTER_KEYS): string {
  return t(locale, SKILL_FILTER_KEYS[type]);
}

/** "3 results" in the list search. */
export function resultsLabel(locale: Locale, count: number): string {
  return t(locale, count === 1 ? 'list.resultsOne' : 'list.resultsOther', { count: String(count) });
}

export function skillTypeLabel(locale: Locale, type: keyof typeof SKILL_TYPE_KEYS): string {
  return t(locale, SKILL_TYPE_KEYS[type]);
}

/** `lang` attribute for text that fell back to English, so screen readers switch voice. */
export function fallbackLang(item: { fallback: boolean; lang: Locale }): Locale | undefined {
  return item.fallback ? item.lang : undefined;
}

/** "Skill · Design": type plus optional category, shown above skill titles. */
export function skillKicker(
  locale: Locale,
  skill: { type: keyof typeof SKILL_TYPE_KEYS; category: string | undefined },
): string {
  const type = skillTypeLabel(locale, skill.type);
  return skill.category ? `${type} · ${skill.category}` : type;
}

/** Browser-tab title of a list page: "Writing", then "Writing · Page 2" for later pages. */
export function pageTitle(locale: Locale, title: string, page: number): string {
  return page > 1 ? `${title} · ${t(locale, 'pagination.page', { page: String(page) })}` : title;
}
