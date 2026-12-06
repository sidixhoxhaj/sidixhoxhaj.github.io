// GET or POST: brings queued and running deploys up to date from GitHub, returns the latest 10.
import {
  deployStatusFromRun,
  findRunForDeploy,
  isDeployActive,
  isDeployStuck,
} from '../../../packages/shared/src/deploys.ts';
import { getRun, listRecentRuns, type GithubRun } from '../_shared/github.ts';
import { json, serveAdmin, type Db } from '../_shared/http.ts';

async function refresh(db: Db): Promise<string | undefined> {
  const { data: open, error } = await db
    .from('deploys')
    .select('*')
    .in('status', ['queued', 'running'])
    .order('created_at', { ascending: true });
  if (error) return 'Could not read the deploys';

  let recent: GithubRun[] | undefined;
  let warning: string | undefined;
  for (const deploy of open) {
    if (!isDeployActive(deploy.status)) continue;
    try {
      let run: GithubRun | undefined;
      if (deploy.github_run_id === null) {
        recent ??= await listRecentRuns();
        run = findRunForDeploy(recent, deploy.id);
      } else {
        run = await getRun(deploy.github_run_id);
      }
      if (!run) {
        // No run to follow: give up on a deploy that never started.
        if (isDeployStuck(deploy)) {
          await db
            .from('deploys')
            .update({ status: 'failed', finished_at: new Date().toISOString() })
            .eq('id', deploy.id);
        }
        continue;
      }
      const status = deployStatusFromRun(run);
      const done = status === 'success' || status === 'failed';
      if (status !== deploy.status || deploy.github_run_id !== run.id) {
        await db
          .from('deploys')
          .update({
            status,
            github_run_id: run.id,
            ...(done ? { finished_at: new Date().toISOString() } : {}),
          })
          .eq('id', deploy.id);
      }
    } catch (caught) {
      // GitHub unreachable or the token is wrong: keep the old state and say so.
      console.error('Status refresh failed:', caught instanceof Error ? caught.message : 'unknown');
      warning = 'Could not reach GitHub; showing the last known status';
    }
  }
  return warning;
}

Deno.serve(
  serveAdmin(['GET', 'POST'], async (req, db) => {
    const warning = await refresh(db);
    const { data: deploys, error } = await db
      .from('deploys')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    if (error) return json(req, { error: 'Could not read the deploys' }, 500);
    return json(req, { deploys, ...(warning ? { warning } : {}) });
  }),
);
