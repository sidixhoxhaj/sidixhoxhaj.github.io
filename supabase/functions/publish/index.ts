// POST { reason: 'content' | 'skills' | 'rebuild' } starts the "Deploy site" workflow.
// Admins only (is_admin() with the caller's JWT); every write runs as the caller under RLS.
import { DEPLOY_REASONS, isDeployActive, type DeployReason } from '../../../packages/shared/src/deploys.ts';
import { dispatchDeploy, GithubError } from '../_shared/github.ts';
import { json, serveAdmin } from '../_shared/http.ts';

function parseReason(value: unknown): DeployReason | undefined {
  return DEPLOY_REASONS.find((reason) => reason === value);
}

Deno.serve(
  serveAdmin(['POST'], async (req, db, userId) => {
    const body = (await req.json().catch(() => ({}))) as { reason?: unknown };
    const reason = body.reason === undefined ? 'content' : parseReason(body.reason);
    if (!reason) return json(req, { error: 'Unknown reason' }, 400);

    const { data: active, error: activeError } = await db
      .from('deploys')
      .select('*')
      .in('status', ['queued', 'running'])
      .order('created_at', { ascending: false })
      .limit(1);
    if (activeError) return json(req, { error: 'Could not read the deploys' }, 500);
    const running = active.find((row) => isDeployActive(row.status));
    if (running) return json(req, { error: 'A deploy is already running', deploy: running }, 409);

    const { data: deploy, error: insertError } = await db
      .from('deploys')
      .insert({ triggered_by: userId, status: 'queued', reason })
      .select('*')
      .single();
    if (insertError) return json(req, { error: 'Could not record the deploy' }, 500);

    try {
      const runId = await dispatchDeploy(deploy.id, reason);
      const { data: updated, error: updateError } = await db
        .from('deploys')
        .update({ status: 'running', github_run_id: runId })
        .eq('id', deploy.id)
        .select('*')
        .single();
      return json(req, { deploy: updateError ? deploy : updated });
    } catch (error) {
      const message = error instanceof GithubError ? error.message : 'Could not start the deploy';
      console.error('Dispatch failed:', message);
      const { data: failed } = await db
        .from('deploys')
        .update({ status: 'failed', finished_at: new Date().toISOString() })
        .eq('id', deploy.id)
        .select('*')
        .single();
      return json(req, { error: message, deploy: failed ?? deploy }, 502);
    }
  }),
);
