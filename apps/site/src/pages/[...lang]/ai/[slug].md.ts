import type { APIRoute, GetStaticPaths } from 'astro';
import { LOCALES, langParam } from '../../../lib/i18n';
import { getSkills } from '../../../lib/skills';

export const getStaticPaths: GetStaticPaths = async () => {
  const skills = await getSkills();
  return LOCALES.flatMap((lang) => skills.map((skill) => ({ params: { lang: langParam(lang), slug: skill.slug } })));
};

/** The skill's own SKILL.md (or README.md for MCP servers), unchanged. */
export const GET: APIRoute = async ({ params }) => {
  const skill = (await getSkills()).find((item) => item.slug === params.slug);
  if (!skill) return new Response(null, { status: 404 });
  return new Response(skill.sourceMd, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
