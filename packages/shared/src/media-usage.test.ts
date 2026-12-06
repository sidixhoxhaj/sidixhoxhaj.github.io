import { describe, expect, it } from 'vitest';
import { mediaUsage, type MediaUsageSources } from './media-usage';

const sources: MediaUsageSources = {
  articles: [
    { id: 'a1', slug: 'one', title: 'One', cover_path: '2026/12/cover.png' },
    { id: 'a2', slug: 'two', title: 'Two', cover_path: null },
  ],
  translations: [
    {
      article_id: 'a2',
      locale: 'en',
      body_md: 'Text ![x](http://h/storage/v1/object/public/media/2026/12/inline.png)',
    },
    { article_id: 'a2', locale: 'nl', body_md: 'Tekst 2026/12/inline.png' },
    { article_id: 'a1', locale: 'en', body_md: 'nothing' },
  ],
  projects: [{ id: 'p1', slug: 'app', cover_path: '2026/12/pc.png', gallery_paths: ['2026/12/g.png'] }],
  sitePhotoPath: '2026/12/me.jpg',
};

describe('mediaUsage', () => {
  it('finds an article cover', () => {
    expect(mediaUsage('2026/12/cover.png', sources)).toEqual([
      { kind: 'article-cover', label: 'Cover of “One”', href: '/articles/a1' },
    ]);
  });
  it('finds a path or public URL in a body once per article', () => {
    const used = mediaUsage('2026/12/inline.png', sources);
    expect(used).toHaveLength(1);
    expect(used[0]).toMatchObject({ kind: 'article-body', href: '/articles/a2' });
  });
  it('finds project cover, gallery and the site photo', () => {
    expect(mediaUsage('2026/12/pc.png', sources)[0]?.kind).toBe('project-cover');
    expect(mediaUsage('2026/12/g.png', sources)[0]?.kind).toBe('project-gallery');
    expect(mediaUsage('2026/12/me.jpg', sources)[0]?.kind).toBe('site-photo');
  });
  it('returns nothing for an unused file', () => {
    expect(mediaUsage('2026/12/free.png', sources)).toEqual([]);
  });
});
