import type { Tables } from '@sx/db';
import { isDeployActive, waitingToDeploy, type DeployReason, type WaitingCandidate } from '@sx/shared';
import { supabase } from './supabase';

export type DeployRow = Tables<'deploys'>;

export const REPO_URL = 'https://github.com/sidixhoxhaj/sidixhoxhaj.github.io';
export const ACTIONS_URL = `${REPO_URL}/actions`;

export function deployRunUrl(deploy: Pick<DeployRow, 'github_run_id'>): string | undefined {
  return deploy.github_run_id === null ? undefined : `${ACTIONS_URL}/runs/${String(deploy.github_run_id)}`;
}

/** The deploy in progress, if any (the list is newest first). */
export function activeDeploy(deploys: readonly DeployRow[]): DeployRow | undefined {
  return deploys.find((d) => isDeployActive(d.status));
}

/** The message an Edge Function put in its JSON error body, or the client's own message. */
async function functionError(error: unknown): Promise<Error> {
  const context: unknown =
    typeof error === 'object' && error !== null && 'context' in error ? error.context : undefined;
  if (context instanceof Response) {
    const body = (await context.json().catch(() => null)) as { error?: unknown } | null;
    if (typeof body?.error === 'string') return new Error(body.error);
  }
  return error instanceof Error ? error : new Error('The deploy service did not answer.');
}

export interface DeployStatusResult {
  deploys: DeployRow[];
  warning?: string;
}

/** Brings open deploys up to date from GitHub (Edge Function `deploy-status`) and returns the latest 10. */
export async function fetchDeployStatus(): Promise<DeployStatusResult> {
  const result = await supabase.functions.invoke<DeployStatusResult>('deploy-status', { method: 'GET' });
  const error: unknown = result.error;
  if (error) throw await functionError(error);
  return result.data ?? { deploys: [] };
}

/** Starts the Deploy site workflow (Edge Function `publish`). */
export async function startDeploy(reason: DeployReason): Promise<DeployRow> {
  const result = await supabase.functions.invoke<{ deploy: DeployRow }>('publish', { body: { reason } });
  const error: unknown = result.error;
  if (error) throw await functionError(error);
  if (!result.data) throw new Error('The deploy service sent no answer.');
  return result.data.deploy;
}

export interface WaitingData {
  items: WaitingCandidate[];
  lastSuccessAt: string | null;
}

function latest(dates: (string | null | undefined)[]): string | null {
  const times = dates.filter((d): d is string => typeof d === 'string').map((d) => Date.parse(d));
  return times.length === 0 ? null : new Date(Math.max(...times)).toISOString();
}

/**
 * What changed after the last successful deploy started: published articles and projects (by
 * `last_published_at`), articles and projects taken back to draft after being live (by `updated_at`,
 * so the next deploy removes them from the site), and the site texts, experience, AI Lab overrides and media (by their
 * newest change, one entry each).
 */
export async function loadWaiting(): Promise<WaitingData> {
  const [articles, projects, settings, settingsText, experience, experienceText, overrides, media, success] =
    await Promise.all([
      supabase
        .from('articles')
        .select('id, slug, status, updated_at, last_published_at, article_translations(locale, title)')
        .not('last_published_at', 'is', null),
      supabase
        .from('projects')
        .select('id, slug, status, updated_at, last_published_at')
        .not('last_published_at', 'is', null),
      supabase.from('site_settings').select('updated_at'),
      supabase.from('site_settings_translations').select('updated_at'),
      supabase.from('experience').select('updated_at'),
      supabase.from('experience_translations').select('updated_at'),
      supabase.from('skill_overrides').select('updated_at'),
      supabase.from('media').select('created_at'),
      supabase
        .from('deploys')
        .select('created_at')
        .eq('status', 'success')
        .order('created_at', { ascending: false })
        .limit(1),
    ]);
  for (const result of [
    articles,
    projects,
    settings,
    settingsText,
    experience,
    experienceText,
    overrides,
    media,
    success,
  ]) {
    if (result.error) throw result.error;
  }
  const lastSuccessAt = success.data?.[0]?.created_at ?? null;

  const candidates: WaitingCandidate[] = [
    ...(articles.data ?? []).map((a): WaitingCandidate => {
      const t = a.article_translations;
      const title = (t.find((x) => x.locale === 'en' && x.title) ?? t.find((x) => x.title))?.title;
      const label = title ?? a.slug;
      return a.status === 'published'
        ? { kind: 'article', id: a.id, label, changedAt: a.last_published_at }
        : { kind: 'article', id: a.id, label: `${label} (taken offline)`, changedAt: a.updated_at };
    }),
    ...(projects.data ?? []).map((p): WaitingCandidate =>
      p.status === 'published'
        ? { kind: 'project', id: p.id, label: p.slug, changedAt: p.last_published_at }
        : { kind: 'project', id: p.id, label: `${p.slug} (taken offline)`, changedAt: p.updated_at },
    ),
    {
      kind: 'settings',
      id: 'settings',
      label: 'Site texts and settings',
      changedAt: latest([...(settings.data ?? []), ...(settingsText.data ?? [])].map((r) => r.updated_at)),
    },
    {
      kind: 'experience',
      id: 'experience',
      label: 'Experience',
      changedAt: latest([...(experience.data ?? []), ...(experienceText.data ?? [])].map((r) => r.updated_at)),
    },
    {
      kind: 'skills',
      id: 'skills',
      label: 'AI Lab featured, order and category',
      changedAt: latest((overrides.data ?? []).map((r) => r.updated_at)),
    },
    {
      kind: 'media',
      id: 'media',
      label: 'Media library',
      changedAt: latest((media.data ?? []).map((r) => r.created_at)),
    },
  ];
  return { items: waitingToDeploy(candidates, lastSuccessAt), lastSuccessAt };
}
