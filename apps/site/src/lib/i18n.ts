import { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, type Locale, type Topic } from '@sx/shared';
import { t, type MessageKey } from '@sx/shared/i18n';

export { LOCALES, LOCALE_NAMES, DEFAULT_LOCALE, t };
export type { Locale, MessageKey };

export const SITE_URL = 'https://sidixhoxhaj.github.io';

/** Path of a page in a locale. `path` has no locale prefix: '/', '/writing/', '/writing/slug/'. */
export function localePath(locale: Locale, path = '/'): string {
  return `/${locale}${path === '/' ? '/' : path}`;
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
  return value ? String(new Date(value).getUTCFullYear()) : t(locale, 'about.present');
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
