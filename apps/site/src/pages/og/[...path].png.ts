import type { APIRoute, GetStaticPaths } from 'astro';
import { getArticles, getProjects } from '../../lib/content';
import { DEFAULT_LOCALE, LOCALES, t, topicLabel } from '../../lib/i18n';
import { renderOg, type OgInput } from '../../lib/og';
import { getSkills } from '../../lib/skills';

export const getStaticPaths: GetStaticPaths = async () => {
  const skills = await getSkills();
  const pages: { params: { path: string }; props: { eyebrow: string; title: string } }[] = [
    { params: { path: 'default' }, props: { eyebrow: '', title: t(DEFAULT_LOCALE, 'home.title') } },
  ];
  for (const locale of LOCALES) {
    const [articles, projects] = await Promise.all([getArticles(locale), getProjects(locale)]);
    for (const post of articles) {
      pages.push({
        params: { path: `${locale}/writing/${post.slug}` },
        props: { eyebrow: `${t(locale, 'nav.writing')} · ${topicLabel(locale, post.topic)}`, title: post.title },
      });
    }
    for (const project of projects) {
      pages.push({
        params: { path: `${locale}/work/${project.slug}` },
        props: { eyebrow: t(locale, `kinds.${project.kind}`), title: project.name },
      });
    }
    for (const skill of skills) {
      pages.push({
        params: { path: `${locale}/ai/${skill.slug}` },
        props: {
          eyebrow: t(locale, `ai.type${skill.type === 'mcp' ? 'Mcp' : skill.type === 'agent' ? 'Agent' : 'Skill'}`),
          title: skill.slug,
        },
      });
    }
  }
  return pages;
};

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg(props as OgInput);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
