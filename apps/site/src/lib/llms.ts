import { getArticles, getProjects, getSettingsText } from './content';
import { absoluteUrl, DEFAULT_LOCALE, localePath, t } from './i18n';
import { portableMarkdown } from './markdown';
import { getSkills } from './skills';

const en = DEFAULT_LOCALE;
const url = (path: string) => absoluteUrl(localePath(en, path));

/** llms.txt: a short map of the site with links to the Markdown copies. */
export async function llmsIndex(): Promise<string> {
  const [text, articles, skills, projects] = await Promise.all([
    getSettingsText(en),
    getArticles(en),
    getSkills(),
    getProjects(en),
  ]);
  return [
    '# Sidi Xhoxhaj',
    '',
    `> ${t(en, 'meta.homeDescription')}`,
    '',
    text.intro.replace(/\*/g, ''),
    '',
    'The site is also available in Dutch (/nl/), German (/de/) and Italian (/it/).',
    '',
    ...(articles.length > 0
      ? [
          '## Writing',
          '',
          ...articles.map((post) => `- [${post.title}](${url(`/writing/${post.slug}.md`)}): ${post.summary}`),
          '',
        ]
      : []),
    '## AI skills, agents and MCP servers',
    '',
    ...skills.map((skill) => `- [${skill.slug}](${url(`/ai/${skill.slug}.md`)}): ${skill.description}`),
    '',
    ...(projects.length > 0
      ? [
          '## Work',
          '',
          ...projects.map(
            (project) => `- [${project.name}](${url(`/work/${project.slug}/`)}): ${project.tagline.replace(/\*/g, '')}`,
          ),
          '',
        ]
      : []),
    '## Optional',
    '',
    `- [Career](${url('/career/')})`,
    `- [Everything in one file](${absoluteUrl('/llms-full.txt')})`,
    '',
  ].join('\n');
}

/** llms-full.txt: every English article and skill in full. */
export async function llmsFull(): Promise<string> {
  const [articles, skills] = await Promise.all([getArticles(en), getSkills()]);
  const parts = ['# Sidi Xhoxhaj: full content', '', `> ${t(en, 'meta.homeDescription')}`, ''];
  for (const post of articles) {
    parts.push(
      `## ${post.title}`,
      '',
      `${url(`/writing/${post.slug}/`)} · ${post.published_at.slice(0, 10)}`,
      '',
      `> ${post.summary}`,
      '',
      portableMarkdown(post.body_md, en),
      '',
    );
  }
  for (const skill of skills) {
    parts.push(`## Skill: ${skill.slug}`, '', url(`/ai/${skill.slug}/`), '', skill.sourceMd, '');
  }
  return parts.join('\n');
}
