/** Where a file of the media library is used. Pure, so the admin and tests share one definition. */
export type MediaUsageKind = 'article-cover' | 'article-body' | 'project-cover' | 'project-gallery' | 'site-photo';

export interface MediaUsage {
  kind: MediaUsageKind;
  /** Human label, e.g. "Cover of “Title”". */
  label: string;
  /** Admin route of the place that uses the file, if it has one. */
  href: string | undefined;
}

export interface MediaUsageSources {
  articles: { id: string; slug: string; title: string; cover_path: string | null }[];
  /** Body text per article and language. */
  translations: { article_id: string; locale: string; body_md: string }[];
  projects: { id: string; slug: string; cover_path: string | null; gallery_paths: string[] }[];
  sitePhotoPath: string | null;
}

/**
 * Every place that references the file at `path`: article and project covers, project galleries,
 * the site photo, and article bodies that contain the path or the public URL (which ends in it).
 */
export function mediaUsage(path: string, sources: MediaUsageSources): MediaUsage[] {
  const found: MediaUsage[] = [];
  const articleName = (id: string) => sources.articles.find((a) => a.id === id);

  for (const article of sources.articles) {
    if (article.cover_path === path) {
      found.push({ kind: 'article-cover', label: `Cover of “${article.title}”`, href: `/articles/${article.id}` });
    }
  }
  const inBody = new Set(sources.translations.filter((t) => t.body_md.includes(path)).map((t) => t.article_id));
  for (const id of inBody) {
    const article = articleName(id);
    if (article) {
      found.push({ kind: 'article-body', label: `Text of “${article.title}”`, href: `/articles/${article.id}` });
    }
  }
  for (const project of sources.projects) {
    if (project.cover_path === path) {
      found.push({ kind: 'project-cover', label: `Cover of project ${project.slug}`, href: `/projects/${project.id}` });
    }
    if (project.gallery_paths.includes(path)) {
      found.push({
        kind: 'project-gallery',
        label: `Gallery of project ${project.slug}`,
        href: `/projects/${project.id}`,
      });
    }
  }
  if (sources.sitePhotoPath === path) found.push({ kind: 'site-photo', label: 'Photo in Settings', href: '/settings' });
  return found;
}
