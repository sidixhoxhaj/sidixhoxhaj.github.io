// No imports: the Supabase Edge Functions load this file by relative path under Deno.

// Same values as DeployStatus in topics.ts, repeated so this file needs no imports (Deno).
type DeployStatus = 'queued' | 'running' | 'success' | 'failed';
export type DeployReason = 'content' | 'skills' | 'rebuild';

export const DEPLOY_REASONS: readonly DeployReason[] = ['content', 'skills', 'rebuild'];

/** A queued or running deploy blocks a new one. */
export function isDeployActive(status: DeployStatus): boolean {
  return status === 'queued' || status === 'running';
}

/** An open deploy older than this, with no GitHub run to follow, is treated as failed. */
export const DEPLOY_QUEUE_TIMEOUT_MS = 15 * 60_000;

export function isDeployStuck(deploy: { status: DeployStatus; created_at: string }, now: number = Date.now()): boolean {
  return isDeployActive(deploy.status) && now - Date.parse(deploy.created_at) > DEPLOY_QUEUE_TIMEOUT_MS;
}

/** Maps a GitHub Actions workflow run to our deploy status. */
export function deployStatusFromRun(run: { status: string; conclusion: string | null }): DeployStatus {
  switch (run.status) {
    case 'in_progress':
      return 'running';
    case 'completed':
      return run.conclusion === 'success' ? 'success' : 'failed';
    case 'queued':
    case 'waiting':
    case 'requested':
    case 'pending':
      return 'queued';
    default:
      // Unknown states: keep the deploy open rather than guess a result.
      return 'running';
  }
}

/** The run started for a deploy: its `run-name` contains the deploy id (see deploy-site.yml). */
export function findRunForDeploy<T extends { id: number; display_title?: string | null; name?: string | null }>(
  runs: readonly T[],
  deployId: string,
): T | undefined {
  return runs.find((run) => (run.display_title ?? '').includes(deployId) || (run.name ?? '').includes(deployId));
}

export type WaitingKind = 'article' | 'project' | 'settings' | 'experience' | 'media' | 'skills';

/**
 * Something that may need a deploy. `changedAt` is the moment that counts: `last_published_at` for
 * articles and projects (null when never published: it is not on the site and does not wait),
 * `updated_at` for settings, experience and skill overrides, `created_at` for media.
 */
export interface WaitingCandidate {
  kind: WaitingKind;
  id: string;
  label: string;
  changedAt: string | null;
}

/**
 * The candidates that changed after the last successful deploy started (`lastSuccessAt`, null when
 * there has been none: everything that has a date waits). Newest first. Separate from
 * `hasUnpublishedChanges`, which is about edits made after publishing.
 */
export function waitingToDeploy(
  candidates: readonly WaitingCandidate[],
  lastSuccessAt: string | null,
): WaitingCandidate[] {
  const since = lastSuccessAt === null ? Number.NEGATIVE_INFINITY : Date.parse(lastSuccessAt);
  return candidates
    .filter((c) => c.changedAt !== null && Date.parse(c.changedAt) > since)
    .sort((a, b) => Date.parse(b.changedAt ?? '') - Date.parse(a.changedAt ?? ''));
}
