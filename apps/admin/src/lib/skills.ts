import { manifestName, readSkillManifest, skillRoots, type SkillType } from '@sx/shared';
import { supabase } from './supabase';

/** The repo the site reads its AI Lab from (SKILLS_REPO in the site build). */
export const SKILLS_REPO = 'sidixhoxhaj/ai-lab';
const TYPES: SkillType[] = ['skill', 'agent', 'mcp'];

export interface RepoSkill {
  slug: string;
  type: SkillType;
  description: string;
  /** Category from the item's own frontmatter. */
  category: string | undefined;
  url: string;
}

export interface SkillOverride {
  slug: string;
  featured: boolean;
  sort_order: number;
  category: string | null;
}

async function github<T>(path: string, raw = false): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json' },
  });
  if (!response.ok) {
    const limited = response.status === 403 || response.status === 429;
    throw new Error(
      limited
        ? 'GitHub rate limit reached. Wait a few minutes and press Sync again.'
        : `GitHub answered ${String(response.status)} ${response.statusText}.`,
    );
  }
  return (raw ? response.text() : response.json()) as Promise<T>;
}

/** Reads skills, agents and MCP servers from the public ai-lab repo, without a token. */
export async function fetchRepoSkills(): Promise<RepoSkill[]> {
  const info = await github<{ default_branch: string }>(`/repos/${SKILLS_REPO}`);
  const branch = info.default_branch;
  const tree = await github<{ tree: { path: string; type: string }[] }>(
    `/repos/${SKILLS_REPO}/git/trees/${branch}?recursive=1`,
  );
  const files = tree.tree.filter((entry) => entry.type === 'blob').map((entry) => entry.path);

  const found = await Promise.all(
    TYPES.flatMap((type) =>
      skillRoots(type, files).map(async (root): Promise<RepoSkill | undefined> => {
        const manifest = manifestName(type);
        const markdown = await github<string>(`/repos/${SKILLS_REPO}/contents/${root}/${manifest}?ref=${branch}`, true);
        const data = readSkillManifest(markdown, type);
        if (!data) return undefined;
        return {
          slug: data.name,
          type,
          description: data.description,
          category: data.category,
          url: `https://github.com/${SKILLS_REPO}/tree/${branch}/${root}`,
        };
      }),
    ),
  );
  const order = (type: SkillType) => TYPES.indexOf(type);
  return found
    .filter((item): item is RepoSkill => item !== undefined)
    .sort((a, b) => order(a.type) - order(b.type) || a.slug.localeCompare(b.slug));
}

export async function listOverrides(): Promise<SkillOverride[]> {
  const { data, error } = await supabase.from('skill_overrides').select('slug, featured, sort_order, category');
  if (error) throw error;
  return data;
}

export async function saveOverride(override: SkillOverride): Promise<void> {
  const { error } = await supabase.from('skill_overrides').upsert({
    ...override,
    category: override.category?.trim() ? override.category.trim() : null,
  });
  if (error) throw error;
}
