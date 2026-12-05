import { unified, type MarkdownRenderer, type RemarkPlugin } from '@astrojs/markdown-remark';
import remarkDirective from 'remark-directive';
import type { Locale } from '@sx/shared';
import { absoluteUrl, localePath } from './i18n';
import { getSkills, type SkillView } from './skills';

/** ::skill{slug="ios-hig-design"} in article Markdown */
const SKILL_DIRECTIVE = /^::skill\{slug="([a-z0-9-]+)"\}\s*$/gm;

interface DirectiveNode {
  type: string;
  name?: string;
  attributes?: Record<string, string | null | undefined>;
  children?: DirectiveNode[];
  value?: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function skillCard(skill: SkillView | undefined, slug: string, locale: Locale): string {
  if (!skill) return '';
  return `<a class="skill-card not-prose" href="${localePath(locale, `/ai/${slug}/`)}"><span class="skill-card-name">${escapeHtml(skill.slug)}</span><span class="skill-card-desc">${escapeHtml(skill.description)}</span></a>`;
}

/** Replaces ::skill directives with a link card to the skill page. */
function remarkSkillCards(skills: SkillView[], locale: Locale): RemarkPlugin {
  return () => (tree) => {
    const visit = (node: DirectiveNode) => {
      const children = node.children ?? [];
      children.forEach((child, index) => {
        if (child.type === 'leafDirective' && child.name === 'skill') {
          const slug = child.attributes?.slug ?? '';
          children[index] = {
            type: 'html',
            value: skillCard(
              skills.find((s) => s.slug === slug),
              slug,
              locale,
            ),
          };
        } else if (
          child.type === 'textDirective' ||
          child.type === 'containerDirective' ||
          child.type === 'leafDirective'
        ) {
          // Unknown directives render as their plain text.
          children[index] = { type: 'text', value: `:${child.name ?? ''}` };
        } else {
          visit(child);
        }
      });
    };
    visit(tree as unknown as DirectiveNode);
  };
}

const renderers = new Map<Locale, Promise<MarkdownRenderer>>();

async function renderer(locale: Locale): Promise<MarkdownRenderer> {
  let existing = renderers.get(locale);
  if (!existing) {
    existing = getSkills().then((skills) =>
      unified({ remarkPlugins: [remarkDirective, remarkSkillCards(skills, locale)] }).createRenderer({
        syntaxHighlight: false,
      }),
    );
    renderers.set(locale, existing);
  }
  return existing;
}

export async function renderMarkdown(markdown: string, locale: Locale): Promise<string> {
  const { code } = await (await renderer(locale)).render(markdown);
  return code;
}

/** Slugs of the skills an article embeds, for related links. */
export function embeddedSkills(markdown: string): string[] {
  return Array.from(markdown.matchAll(SKILL_DIRECTIVE), (match) => match[1] ?? '');
}

/** Plain Markdown for .md copies and llms-full.txt: skill cards become links. */
export function portableMarkdown(markdown: string, locale: Locale): string {
  return markdown.replace(
    SKILL_DIRECTIVE,
    (_match, slug: string) => `[Skill: ${slug}](${absoluteUrl(localePath(locale, `/ai/${slug}/`))})`,
  );
}
