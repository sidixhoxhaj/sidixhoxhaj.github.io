import type { SocialLinks } from '@sx/shared';
import { absoluteUrl, localePath, t, type Locale } from './i18n';

type JsonLd = Record<string, unknown>;

const PERSON_ID = `${absoluteUrl('/')}#person`;

export function person(social: SocialLinks, photo?: string): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Sidi Xhoxhaj',
    url: absoluteUrl('/en/'),
    jobTitle: 'Frontend Engineer',
    address: { '@type': 'PostalAddress', addressLocality: 'Haarlem', addressCountry: 'NL' },
    sameAs: Object.values(social).filter(Boolean),
    ...(photo ? { image: photo } : {}),
  };
}

export function breadcrumbs(locale: Locale, items: { name: string; path: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: t(locale, 'nav.home'), path: '/' }, ...items].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(localePath(locale, item.path)),
    })),
  };
}

export function article(input: {
  locale: Locale;
  lang: Locale;
  path: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  image: string;
  wordCount: number;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    inLanguage: input.lang,
    datePublished: input.publishedAt,
    dateModified: input.updatedAt,
    image: input.image,
    wordCount: input.wordCount,
    url: absoluteUrl(localePath(input.locale, input.path)),
    mainEntityOfPage: absoluteUrl(localePath(input.locale, input.path)),
    author: { '@type': 'Person', '@id': PERSON_ID, name: 'Sidi Xhoxhaj', url: absoluteUrl('/en/about/') },
  };
}

export function softwareSourceCode(input: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  repoUrl: string;
  license: string | undefined;
  updatedAt: string | undefined;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: input.name,
    description: input.description,
    url: absoluteUrl(localePath(input.locale, input.path)),
    codeRepository: input.repoUrl,
    ...(input.license ? { license: `https://spdx.org/licenses/${input.license}.html` } : {}),
    ...(input.updatedAt ? { dateModified: input.updatedAt } : {}),
    author: { '@type': 'Person', '@id': PERSON_ID, name: 'Sidi Xhoxhaj' },
  };
}

export function creativeWork(input: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  image: string;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: input.name,
    description: input.description,
    image: input.image,
    url: absoluteUrl(localePath(input.locale, input.path)),
    creator: { '@type': 'Person', '@id': PERSON_ID, name: 'Sidi Xhoxhaj' },
  };
}

/** Keeps titles under 60 characters, as the spec asks. */
export function pageTitle(title: string | undefined): string {
  const site = 'Sidi Xhoxhaj';
  if (!title) return site;
  const full = `${title} · ${site}`;
  if (full.length <= 60) return full;
  return title.length <= 60 ? title : `${title.slice(0, 57).trimEnd()}…`;
}

/** Keeps descriptions under 160 characters. */
export function metaDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= 160 ? clean : `${clean.slice(0, 157).trimEnd()}…`;
}
