import { parseSimpleFrontmatter } from './frontmatter';
import { skillFrontmatterSchema, type SkillFrontmatter } from './schemas/skills';

export const SKILL_FOLDERS = { skill: 'skills', agent: 'agents', mcp: 'mcp' } as const;

/** The file that describes an item: SKILL.md, or README.md for MCP servers. */
export function manifestName(type: keyof typeof SKILL_FOLDERS): string {
  return type === 'mcp' ? 'README.md' : 'SKILL.md';
}

/** Folders in a repo file list that hold an item of this type, e.g. `skills/screens-map`. */
export function skillRoots(type: keyof typeof SKILL_FOLDERS, filePaths: string[]): string[] {
  const manifest = manifestName(type);
  const folder = SKILL_FOLDERS[type];
  return filePaths
    .filter((path) => {
      const parts = path.split('/');
      return parts.length === 3 && parts[0] === folder && parts[2] === manifest;
    })
    .map((path) => path.slice(0, -manifest.length - 1));
}

/** Frontmatter of an item's manifest when it is valid and of the expected type, else undefined. */
export function readSkillManifest(markdown: string, type: keyof typeof SKILL_FOLDERS): SkillFrontmatter | undefined {
  const parsed = skillFrontmatterSchema.safeParse(parseSimpleFrontmatter(markdown).data);
  return parsed.success && parsed.data.type === type ? parsed.data : undefined;
}
