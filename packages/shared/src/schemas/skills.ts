import { z } from 'zod';
import { SKILL_TYPES } from '../topics';
import { slugSchema } from './common';

/**
 * Frontmatter of a SKILL.md (skills and agents) or an MCP server README.md
 * in the ai-lab repo. The site build reads these at build time.
 */
export const skillFrontmatterSchema = z.object({
  name: slugSchema,
  description: z.string().min(1),
  type: z.enum(SKILL_TYPES),
  category: z.string().min(1).optional(),
});

export type SkillFrontmatter = z.infer<typeof skillFrontmatterSchema>;
