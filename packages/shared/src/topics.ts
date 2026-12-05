export const TOPICS = ['ai', 'frontend', 'growth', 'ios'] as const;
export type Topic = (typeof TOPICS)[number];

export const PROJECT_KINDS = ['ios_app', 'saas', 'open_source', 'client'] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];

export const PUBLISH_STATUSES = ['draft', 'published'] as const;
export type PublishStatus = (typeof PUBLISH_STATUSES)[number];

export const DEPLOY_STATUSES = ['queued', 'running', 'success', 'failed'] as const;
export type DeployStatus = (typeof DEPLOY_STATUSES)[number];

/** Item types in the ai-lab repo, read from each item's frontmatter. */
export const SKILL_TYPES = ['skill', 'agent', 'mcp'] as const;
export type SkillType = (typeof SKILL_TYPES)[number];
