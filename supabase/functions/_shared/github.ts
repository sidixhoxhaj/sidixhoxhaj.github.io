const WORKFLOW = 'deploy-site.yml';

export interface GithubRun {
  id: number;
  status: string;
  conclusion: string | null;
  display_title?: string | null;
  name?: string | null;
}

export class GithubError extends Error {}

function config(): { token: string; repo: string } {
  const token = Deno.env.get('GH_DEPLOY_TOKEN');
  if (!token) throw new GithubError('The deploy token is not set up');
  return { token, repo: Deno.env.get('SITE_REPO') ?? 'sidixhoxhaj/sidixhoxhaj.github.io' };
}

async function github(path: string, init?: RequestInit): Promise<Response> {
  const { token } = config();
  return await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'sx-admin-deploy',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
}

/**
 * Starts the deploy workflow. Returns the run id when GitHub reports it (return_run_details) and
 * null on a plain 204; deploy-status then finds the run by the deploy id in its title.
 * Errors carry a safe message only: never the token, never GitHub's response body.
 */
export async function dispatchDeploy(deployId: string, reason: string): Promise<number | null> {
  const { repo } = config();
  let response: Response;
  try {
    response = await github(`/repos/${repo}/actions/workflows/${WORKFLOW}/dispatches`, {
      method: 'POST',
      body: JSON.stringify({ ref: 'main', inputs: { deploy_id: deployId, reason }, return_run_details: true }),
    });
  } catch {
    throw new GithubError('GitHub did not answer');
  }
  if (response.status === 204) return null;
  if (!response.ok) throw new GithubError(`GitHub refused the deploy (HTTP ${String(response.status)})`);
  try {
    const body = (await response.json()) as { workflow_run_id?: unknown };
    return typeof body.workflow_run_id === 'number' ? body.workflow_run_id : null;
  } catch {
    return null;
  }
}

/** One run by id; undefined when GitHub does not know it. */
export async function getRun(runId: number): Promise<GithubRun | undefined> {
  const { repo } = config();
  const response = await github(`/repos/${repo}/actions/runs/${String(runId)}`);
  if (response.status === 404) return undefined;
  if (!response.ok) throw new GithubError(`GitHub error (HTTP ${String(response.status)})`);
  return (await response.json()) as GithubRun;
}

/** Recent runs of the deploy workflow, newest first. */
export async function listRecentRuns(): Promise<GithubRun[]> {
  const { repo } = config();
  const response = await github(`/repos/${repo}/actions/workflows/${WORKFLOW}/runs?per_page=30`);
  if (!response.ok) throw new GithubError(`GitHub error (HTTP ${String(response.status)})`);
  const body = (await response.json()) as { workflow_runs?: GithubRun[] };
  return body.workflow_runs ?? [];
}
