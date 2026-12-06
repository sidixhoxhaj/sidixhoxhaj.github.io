import type { APIRoute, GetStaticPaths } from 'astro';
import { getArticles } from '../../../lib/content';
import { absoluteUrl, LOCALES, localePath, langParam, localeFromParam } from '../../../lib/i18n';
import { portableMarkdown } from '../../../lib/markdown';

export const getStaticPaths: GetStaticPaths = async () => {
  const perLocale = await Promise.all(LOCALES.map(async (lang) => ({ lang, articles: await getArticles(lang) })));
  return perLocale.flatMap(({ lang, articles }) =>
    articles.map((post) => ({ params: { lang: langParam(lang), slug: post.slug } })),
  );
};

/** Plain Markdown copy of an article, for people and AI tools. */
export const GET: APIRoute = async ({ params }) => {
  const locale = localeFromParam(params.lang);
  const post = (await getArticles(locale)).find((item) => item.slug === params.slug);
  if (!post) return new Response(null, { status: 404 });
  const body = [
    `# ${post.title}`,
    '',
    `> ${post.summary}`,
    '',
    `By Sidi Xhoxhaj · ${post.published_at.slice(0, 10)} · ${absoluteUrl(localePath(locale, `/writing/${post.slug}/`))}`,
    '',
    portableMarkdown(post.body_md, locale),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
