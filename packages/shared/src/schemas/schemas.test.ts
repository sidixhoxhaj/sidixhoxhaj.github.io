import { describe, expect, it } from 'vitest';
import { articleSchema, mediaPathSchema, skillFrontmatterSchema, socialLinksSchema } from './index';

describe('content schemas', () => {
  it('accepts an article row', () => {
    const row = {
      id: 'a271c1e0-0000-4000-8000-000000000001',
      slug: 'seed-published-article',
      topic: 'ai',
      status: 'published',
      featured: true,
      cover_path: '2026/12/0b6c1f9e-6c2e-4a8e-9a51-1f2d3c4b5a69.webp',
      published_at: '2026-12-03T10:00:00+00:00',
      created_at: '2026-12-03T10:00:00+00:00',
      updated_at: '2026-12-05T10:00:00+00:00',
      last_published_at: '2026-12-05T10:00:00+00:00',
    };
    expect(articleSchema.parse(row)).toEqual(row);
    expect(articleSchema.safeParse({ ...row, topic: 'cooking' }).success).toBe(false);
    expect(articleSchema.safeParse({ ...row, slug: 'Not A Slug' }).success).toBe(false);
  });

  it('only accepts media bucket paths', () => {
    expect(mediaPathSchema.safeParse('2026/12/0b6c1f9e-6c2e-4a8e-9a51-1f2d3c4b5a69.png').success).toBe(true);
    expect(mediaPathSchema.safeParse('../secrets.png').success).toBe(false);
    expect(mediaPathSchema.safeParse('2026/12/photo.gif').success).toBe(false);
  });

  it('only accepts http(s) social links', () => {
    expect(socialLinksSchema.safeParse({ linkedin: 'https://www.linkedin.com/in/sidixhoxhaj/' }).success).toBe(true);
    expect(socialLinksSchema.safeParse({ x: 'javascript:alert(1)' }).success).toBe(false);
  });

  it('reads skill frontmatter', () => {
    const parsed = skillFrontmatterSchema.parse({
      name: 'ios-hig-design',
      description: 'Designs SwiftUI screens.',
      type: 'skill',
      category: 'Design',
    });
    expect(parsed.type).toBe('skill');
    expect(skillFrontmatterSchema.safeParse({ name: 'x', description: 'y', type: 'plugin' }).success).toBe(false);
  });
});
