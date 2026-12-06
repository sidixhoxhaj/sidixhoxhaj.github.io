import { DEFAULT_LOCALE, pageCount, TOPICS, type Topic } from '@sx/shared';
import { getArticles, getProjects, type ArticleView, type ProjectView } from './content';
import { langParam, LOCALES, type Locale } from './i18n';
import { getSkills, type SkillView } from './skills';

/** Items per page of every list; the pager shows only when there are more. */
export const PAGE_SIZE = 10;

export type ProjectKind = ProjectView['kind'];
export type SkillType = SkillView['type'];

const KIND_ORDER: ProjectKind[] = ['ios_app', 'saas', 'open_source', 'client'];
const TYPE_ORDER: SkillType[] = ['skill', 'agent', 'mcp'];

/**
 * Articles of the Writing list. The full list leads with the featured article (shown large on
 * page 1); a topic list holds every article on that topic.
 */
export async function writingList(
  locale: Locale,
  topic?: Topic,
): Promise<{ featured: ArticleView | undefined; items: ArticleView[] }> {
  const articles = await getArticles(locale);
  if (topic) return { featured: undefined, items: articles.filter((post) => post.topic === topic) };
  const featured = articles.find((post) => post.featured) ?? articles[0];
  return { featured, items: articles.filter((post) => post !== featured) };
}

export async function workList(locale: Locale, kind?: ProjectKind): Promise<ProjectView[]> {
  const projects = await getProjects(locale);
  return kind ? projects.filter((project) => project.kind === kind) : projects;
}

export async function aiList(type?: SkillType): Promise<SkillView[]> {
  const skills = await getSkills();
  return type ? skills.filter((skill) => skill.type === type) : skills;
}

/** Filters that have at least one item, in their usual order. */
export async function writingTopics(): Promise<Topic[]> {
  const articles = await getArticles(DEFAULT_LOCALE);
  return TOPICS.filter((topic) => articles.some((post) => post.topic === topic));
}

export async function workKinds(): Promise<ProjectKind[]> {
  const projects = await getProjects(DEFAULT_LOCALE);
  return KIND_ORDER.filter((kind) => projects.some((project) => project.kind === kind));
}

export async function aiTypes(): Promise<SkillType[]> {
  const skills = await getSkills();
  return TYPE_ORDER.filter((type) => skills.some((skill) => skill.type === type));
}

export async function writingPages(topic?: Topic): Promise<number> {
  return pageCount((await writingList(DEFAULT_LOCALE, topic)).items.length, PAGE_SIZE);
}

export async function workPages(kind?: ProjectKind): Promise<number> {
  return pageCount((await workList(DEFAULT_LOCALE, kind)).length, PAGE_SIZE);
}

export async function aiPages(type?: SkillType): Promise<number> {
  return pageCount((await aiList(type)).length, PAGE_SIZE);
}

/** Static paths for the `page/[page]` routes: every locale, pages 2 and up. */
export function laterPageParams(pages: number): { params: { lang: string | undefined; page: string } }[] {
  return LOCALES.flatMap((lang) =>
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      params: { lang: langParam(lang), page: String(i + 2) },
    })),
  );
}

/**
 * Static paths for filtered lists such as `/writing/topic/[topic]/[...page]`: every locale and
 * filter, page 1 at the filter's own path and later pages under `page/n`.
 */
export async function filteredPageParams<F extends string>(
  key: string,
  filters: F[],
  pages: (filter: F) => Promise<number>,
): Promise<{ params: Record<string, string | undefined> }[]> {
  const counts = await Promise.all(filters.map(pages));
  return LOCALES.flatMap((lang) =>
    filters.flatMap((filter, f) =>
      Array.from({ length: counts[f] ?? 1 }, (_, i) => ({
        params: { lang: langParam(lang), [key]: filter, page: i === 0 ? undefined : `page/${String(i + 1)}` },
      })),
    ),
  );
}

/** Page number from a `[...page]` param: undefined is page 1, "page/3" is page 3. */
export function pageFromParam(param: string | undefined): number {
  return param ? Number(param.replace('page/', '')) : 1;
}
