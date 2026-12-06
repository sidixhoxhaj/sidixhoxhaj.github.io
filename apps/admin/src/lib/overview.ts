import type { Tables } from '@sx/db';
import { hasUnpublishedChanges } from '@sx/shared';
import { supabase } from './supabase';

export type DeployRow = Tables<'deploys'>;

export interface PendingItem {
  kind: 'article' | 'project';
  id: string;
  title: string;
  /** Never published before: it goes live on the next deploy. */
  isNew: boolean;
  /** Published or draft right now. */
  status: 'draft' | 'published';
  updatedAt: string;
  href: string;
}

export interface OverviewData {
  articles: { total: number; published: number; drafts: number };
  projects: { total: number; published: number; drafts: number };
  skills: { overrides: number; featured: number };
  pending: PendingItem[];
  deploys: DeployRow[];
}

export const ACTIONS_URL = 'https://github.com/sidixhoxhaj/sidixhoxhaj.github.io/actions';

export function deployRunUrl(deploy: Pick<DeployRow, 'github_run_id'>): string | undefined {
  return deploy.github_run_id === null ? undefined : `${ACTIONS_URL}/runs/${String(deploy.github_run_id)}`;
}

/**
 * Unpublished changes = items for which `hasUnpublishedChanges` is true: published status but never
 * published, or edited after the last publish. Drafts that were never published are only drafts.
 */
export async function loadOverview(): Promise<OverviewData> {
  const [articles, projects, overrides, deploys] = await Promise.all([
    supabase
      .from('articles')
      .select('id, slug, status, updated_at, last_published_at, article_translations(locale, title)'),
    supabase.from('projects').select('id, slug, status, updated_at, last_published_at'),
    supabase.from('skill_overrides').select('featured'),
    supabase.from('deploys').select('*').order('created_at', { ascending: false }).limit(10),
  ]);
  if (articles.error) throw articles.error;
  if (projects.error) throw projects.error;
  if (overrides.error) throw overrides.error;
  if (deploys.error) throw deploys.error;

  const pending: PendingItem[] = [
    ...articles.data.filter(hasUnpublishedChanges).map((a): PendingItem => {
      const translations = a.article_translations;
      const title = (translations.find((t) => t.locale === 'en' && t.title) ?? translations.find((t) => t.title))
        ?.title;
      return {
        kind: 'article',
        id: a.id,
        title: title ?? a.slug,
        isNew: a.last_published_at === null,
        status: a.status,
        updatedAt: a.updated_at,
        href: `/articles/${a.id}`,
      };
    }),
    ...projects.data.filter(hasUnpublishedChanges).map((p): PendingItem => ({
      kind: 'project',
      id: p.id,
      title: p.slug,
      isNew: p.last_published_at === null,
      status: p.status,
      updatedAt: p.updated_at,
      href: `/projects/${p.id}`,
    })),
  ].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const count = (rows: { status: string }[]) => ({
    total: rows.length,
    published: rows.filter((r) => r.status === 'published').length,
    drafts: rows.filter((r) => r.status === 'draft').length,
  });
  return {
    articles: count(articles.data),
    projects: count(projects.data),
    skills: { overrides: overrides.data.length, featured: overrides.data.filter((o) => o.featured).length },
    pending,
    deploys: deploys.data,
  };
}
