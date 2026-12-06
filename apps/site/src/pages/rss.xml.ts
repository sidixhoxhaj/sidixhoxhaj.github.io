import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getArticles } from '../lib/content';
import { DEFAULT_LOCALE, localePath, SITE_URL, t } from '../lib/i18n';

/** English feed of every published article. */
export const GET: APIRoute = async () => {
  const articles = await getArticles(DEFAULT_LOCALE);
  return rss({
    title: 'Sidi Xhoxhaj',
    description: t(DEFAULT_LOCALE, 'meta.writingDescription'),
    site: SITE_URL,
    trailingSlash: true,
    customData: '<language>en</language>',
    items: articles.map((post) => ({
      title: post.title,
      description: post.summary,
      link: localePath(DEFAULT_LOCALE, `/writing/${post.slug}/`),
      pubDate: new Date(post.published_at),
      categories: [post.topic],
    })),
  });
};
