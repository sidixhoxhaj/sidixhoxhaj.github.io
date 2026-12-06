import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { parseSimpleFrontmatter, skillFrontmatterSchema, type SkillType } from '@sx/shared';
import { getSkillOverrides } from './content';
import { env } from './env';

export interface SkillView {
  slug: string;
  type: SkillType;
  category: string | undefined;
  description: string;
  featured: boolean;
  sortOrder: number;
  /** Folder in the repo, e.g. skills/screens-map */
  path: string;
  githubUrl: string;
  /** README body without its title, Install and Licence sections. */
  aboutMd: string;
  /** The README's start prompt, shown under Example prompts. */
  prompts: string[];
  /** File tree under the folder, e.g. ['SKILL.md', 'references/workflow.md'] */
  files: string[];
  /** Raw SKILL.md (or README.md for MCP servers) for the Markdown copy and llms-full.txt */
  sourceMd: string;
  sourceUrl: string;
  updatedAt: string | undefined;
  license: string | undefined;
}

const FOLDERS: Record<SkillType, string> = { skill: 'skills', agent: 'agents', mcp: 'mcp' };
const TYPE_ORDER: SkillType[] = ['skill', 'agent', 'mcp'];

interface RepoFile {
  path: string;
  read: () => Promise<string>;
}

interface RepoSource {
  label: string;
  branch: string;
  license: string | undefined;
  files: RepoFile[];
  updatedAt: (folder: string) => Promise<string | undefined>;
}

async function github<T>(path: string, accept = 'application/vnd.github+json'): Promise<T> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: accept,
      'User-Agent': 'sidixhoxhaj-site-build',
      ...(env.githubToken ? { Authorization: `Bearer ${env.githubToken}` } : {}),
    },
  });
  if (!response.ok) throw new Error(`GitHub ${path}: ${response.status} ${response.statusText}`);
  return (accept.endsWith('raw') ? response.text() : response.json()) as Promise<T>;
}

async function githubSource(repo: string): Promise<RepoSource> {
  const info = await github<{ default_branch: string; license: { spdx_id: string } | null }>(`/repos/${repo}`);
  const branch = env.skillsRef ?? info.default_branch;
  const tree = await github<{ tree: { path: string; type: string }[] }>(
    `/repos/${repo}/git/trees/${branch}?recursive=1`,
  );
  return {
    label: `github.com/${repo}`,
    branch,
    license: info.license?.spdx_id,
    files: tree.tree
      .filter((entry) => entry.type === 'blob')
      .map((entry) => ({
        path: entry.path,
        read: () =>
          github<string>(
            `/repos/${repo}/contents/${entry.path.split('/').map(encodeURIComponent).join('/')}?ref=${branch}`,
            'application/vnd.github.raw',
          ),
      })),
    updatedAt: async (folder) => {
      const commits = await github<{ commit: { committer: { date: string } } }[]>(
        `/repos/${repo}/commits?path=${encodeURIComponent(folder)}&per_page=1&sha=${branch}`,
      );
      return commits[0]?.commit.committer.date;
    },
  };
}

/** Test sample (SKILLS_FIXTURES=1), used by CI and the smoke tests. Never deployed. */
async function fixtureSource(): Promise<RepoSource> {
  // Builds run from apps/site; import.meta.url points into dist/ once bundled.
  const root = resolve(process.cwd(), 'tests/fixtures/ai-lab') + '/';
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return {
    label: 'tests/fixtures/ai-lab (test sample)',
    branch: 'main',
    license: 'MIT',
    files: entries
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const full = `${entry.parentPath}/${entry.name}`;
        return { path: full.slice(root.length), read: () => readFile(full, 'utf8') };
      }),
    updatedAt: () => Promise.resolve(undefined),
  };
}

async function source(): Promise<RepoSource> {
  if (process.env.SKILLS_FIXTURES === '1') return fixtureSource();
  try {
    return await githubSource(env.skillsRepo);
  } catch (error) {
    // Deploy builds must show the real repo; local builds go on without skills.
    if (process.env.CI) throw error;
    console.warn(`[skills] ${(error as Error).message}. Building without AI Lab items.`);
    return {
      label: 'none',
      branch: 'main',
      license: undefined,
      files: [],
      updatedAt: () => Promise.resolve(undefined),
    };
  }
}

/** Frontmatter and body of a Markdown file: strict YAML first, then the forgiving `key: value` reading. */
function readFrontmatter(markdown: string): { data: Record<string, unknown>; content: string } {
  try {
    const { frontmatter, content } = parseFrontmatter(markdown);
    return { data: frontmatter, content };
  } catch {
    return parseSimpleFrontmatter(markdown);
  }
}

/** Splits a README into its sections by level-2 heading. */
function sections(markdown: string): { heading: string; body: string }[] {
  const withoutTitle = markdown.replace(/^#\s.*\n+/, '');
  const parts = withoutTitle.split(/^## /m);
  const intro = parts.shift() ?? '';
  return [
    { heading: '', body: intro },
    ...parts.map((part) => {
      const newline = part.indexOf('\n');
      return { heading: part.slice(0, newline).trim(), body: part.slice(newline + 1) };
    }),
  ];
}

const HIDDEN_SECTIONS = /^(install|licen[cs]e|layout|start prompt)$/i;

function aboutFromReadme(readme: string): { aboutMd: string; prompts: string[] } {
  const parts = sections(readme);
  const prompt = parts.find((part) => /^start prompt$/i.test(part.heading));
  const code = prompt ? /```[^\n]*\n([\s\S]*?)```/.exec(prompt.body)?.[1]?.trim() : undefined;
  const aboutMd = parts
    .filter((part) => !HIDDEN_SECTIONS.test(part.heading))
    // The page already has a "What it does" heading; other README sections nest under it.
    .map((part) =>
      part.heading && !/^what it does$/i.test(part.heading) ? `### ${part.heading}\n${part.body}` : part.body,
    )
    .join('\n')
    .trim();
  return { aboutMd, prompts: code ? [code] : [] };
}

let cache: Promise<SkillView[]> | undefined;

/** Skills, agents and MCP servers from the skills repo, with overrides from the admin applied. */
export function getSkills(): Promise<SkillView[]> {
  cache ??= (async () => {
    const [repo, overrides] = await Promise.all([source(), getSkillOverrides()]);
    const skills: SkillView[] = [];

    for (const type of TYPE_ORDER) {
      const folder = FOLDERS[type];
      const manifest = type === 'mcp' ? 'README.md' : 'SKILL.md';
      const roots = repo.files
        .filter((file) => new RegExp(`^${folder}/[^/]+/${manifest}$`).test(file.path))
        .map((file) => file.path.slice(0, -manifest.length - 1));

      for (const path of roots) {
        const inFolder = repo.files.filter((file) => file.path.startsWith(`${path}/`));
        const manifestFile = inFolder.find((file) => file.path === `${path}/${manifest}`);
        if (!manifestFile) continue;
        const sourceMd = await manifestFile.read();
        const parsed = skillFrontmatterSchema.safeParse(readFrontmatter(sourceMd).data);
        if (!parsed.success || parsed.data.type !== type) {
          console.warn(`[skills] Skipping ${path}: frontmatter needs name, description and type: ${type}.`);
          continue;
        }
        const readme = type === 'mcp' ? sourceMd : await inFolder.find((f) => f.path === `${path}/README.md`)?.read();
        const { aboutMd, prompts } = aboutFromReadme(readFrontmatter(readme ?? '').content);
        const override = overrides.get(parsed.data.name);
        const base = repo.label.startsWith('github.com/')
          ? `https://${repo.label}`
          : `https://github.com/${env.skillsRepo}`;

        skills.push({
          slug: parsed.data.name,
          type,
          category: override?.category ?? parsed.data.category,
          description: parsed.data.description,
          featured: override?.featured ?? false,
          sortOrder: override?.sort_order ?? Number.MAX_SAFE_INTEGER,
          path,
          githubUrl: `${base}/tree/${repo.branch}/${path}`,
          aboutMd,
          prompts,
          files: inFolder.map((file) => file.path.slice(path.length + 1)).sort(),
          sourceMd,
          sourceUrl: `${base}/blob/${repo.branch}/${path}/${manifest}`,
          updatedAt: await repo.updatedAt(path).catch(() => undefined),
          license: repo.license,
        });
      }
    }

    console.info(`[skills] ${skills.length} items from ${repo.label}`);
    return skills.sort(
      (a, b) =>
        TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) ||
        a.sortOrder - b.sortOrder ||
        a.slug.localeCompare(b.slug),
    );
  })();
  return cache;
}

/** Install instructions per type, as the spec describes. */
export function installCommand(skill: Pick<SkillView, 'slug' | 'type'>): string {
  const repo = env.skillsRepo;
  const repoName = repo.split('/')[1] ?? repo;
  switch (skill.type) {
    case 'skill':
      return `npx skills add ${repo} --skill ${skill.slug}`;
    case 'agent':
      return `/plugin marketplace add ${repo} && /plugin install ${skill.slug}@${repoName}`;
    case 'mcp':
      return `npx -y @sidixhoxhaj/${skill.slug}`;
  }
}

export function mcpConfig(slug: string): string {
  return JSON.stringify({ mcpServers: { [slug]: { command: 'npx', args: ['-y', `@sidixhoxhaj/${slug}`] } } }, null, 2);
}

/** "skills/x" → an ASCII tree like the design's "What's inside" block. */
export function fileTree(slug: string, files: string[]): string {
  const lines = [`${slug}/`];
  const sorted = [...files].sort((a, b) => a.localeCompare(b));
  const seen = new Set<string>();
  sorted.forEach((file) => {
    const parts = file.split('/');
    parts.forEach((part, depth) => {
      const key = parts.slice(0, depth + 1).join('/');
      if (seen.has(key)) return;
      seen.add(key);
      const isDir = depth < parts.length - 1;
      lines.push(`${'│   '.repeat(depth)}├── ${part}${isDir ? '/' : ''}`);
    });
  });
  return lines.join('\n');
}
